use crate::{store::Settings, story::*};
use reqwest::{Client, StatusCode, Url};
use serde::{de::DeserializeOwned, Deserialize};
use serde_json::{json, Value};
use std::time::Duration;

const SERVICE: &str = "com.novelstudio.zheye";
const ACCOUNT: &str = "text-model";
const COMPLETIONS: &str = "/chat/completions";
const MODELS: &str = "/models";

fn credential() -> Result<keyring::Entry> {
    keyring::Entry::new(SERVICE, ACCOUNT).map_err(|_| "无法打开 Windows 凭据管理器。".into())
}

pub fn read_key() -> Result<Option<String>> {
    match credential()?.get_password() {
        Ok(value) => Ok(Some(value)),
        Err(keyring::Error::NoEntry) => Ok(None),
        Err(_) => Err("无法读取 Windows 凭据管理器中的模型密钥。".into()),
    }
}

pub fn save_key(key: Option<&str>) -> Result<()> {
    let entry = credential()?;
    let result = match key {
        Some(value) => entry.set_password(value),
        None => entry.delete_credential(),
    };
    match result {
        Ok(()) => Ok(()),
        Err(keyring::Error::NoEntry) if key.is_none() => Ok(()),
        Err(_) => Err("无法更新 Windows 凭据管理器中的模型密钥。".into()),
    }
}

pub struct Model {
    client: Client,
    endpoint: Url,
    model: String,
    key: Option<String>,
}

pub fn endpoint(settings: &Settings) -> Result<Url> {
    if settings.model.trim().is_empty() || settings.model.chars().count() > 160 {
        return Err("请先在模型设置中填写文本模型名称。".into());
    }
    api_endpoint(&settings.base_url, COMPLETIONS)
}

fn api_endpoint(base_url: &str, operation: &str) -> Result<Url> {
    let mut url = Url::parse(base_url.trim())
        .map_err(|_| "请填写有效的模型服务地址，例如 https://api.example.com/v1。")?;
    let loopback = url.host_str().is_some_and(|host| {
        host.eq_ignore_ascii_case("localhost")
            || host
                .trim_matches(['[', ']'])
                .parse::<std::net::IpAddr>()
                .is_ok_and(|ip| ip.is_loopback())
    });
    if url.host().is_none()
        || (url.scheme() != "https" && !(url.scheme() == "http" && loopback))
        || !url.username().is_empty()
        || url.password().is_some()
        || url.query().is_some()
        || url.fragment().is_some()
    {
        return Err("模型服务请使用 HTTPS。本机模型可使用 http://127.0.0.1 地址。".into());
    }
    let path = url.path().trim_end_matches('/');
    let prefix = path
        .strip_suffix(COMPLETIONS)
        .or_else(|| path.strip_suffix(MODELS))
        .unwrap_or(path);
    let prefix = if path.is_empty() { "/v1" } else { prefix };
    url.set_path(&format!("{prefix}{operation}"));
    Ok(url)
}

pub fn same_endpoint(current: &str, saved: &str) -> Result<bool> {
    let current = api_endpoint(current, COMPLETIONS)?;
    Ok(api_endpoint(saved, COMPLETIONS).is_ok_and(|previous| previous == current))
}

fn client(timeout: u64) -> Result<Client> {
    Client::builder()
        .connect_timeout(Duration::from_secs(15))
        .timeout(Duration::from_secs(timeout))
        .redirect(reqwest::redirect::Policy::none())
        .build()
        .map_err(|_| "无法初始化模型连接。".into())
}

fn status_error(status: StatusCode) -> String {
    match status.as_u16() {
        401 | 403 => "模型拒绝访问。请检查 API 密钥与模型权限。".into(),
        404 => "找不到接口或模型。请检查 API 地址和模型名。".into(),
        429 => "模型服务请求过多。稍后可以继续。".into(),
        code => format!("模型服务返回 HTTP {code}。请检查连接设置后重试。"),
    }
}

pub(crate) async fn list_models(base_url: &str, key: Option<&str>) -> Result<Vec<String>> {
    const MAX_BYTES: usize = 4 * 1024 * 1024;
    let mut request = client(20)?.get(api_endpoint(base_url, MODELS)?);
    if let Some(key) = key {
        request = request.bearer_auth(key);
    }
    let request_error = |error: reqwest::Error| {
        if error.is_timeout() {
            "获取模型列表超时，请重试。"
        } else {
            "无法连接模型服务。请检查地址和网络。"
        }
    };
    let mut response = request.send().await.map_err(request_error)?;
    let status = response.status();
    if matches!(status.as_u16(), 404 | 405 | 501) {
        return Err("服务未提供模型列表。请手动填写模型名称。".into());
    }
    if !status.is_success() {
        return Err(status_error(status));
    }
    let too_large = "模型列表过大。请手动填写模型名称。";
    if response
        .content_length()
        .is_some_and(|size| size > MAX_BYTES as u64)
    {
        return Err(too_large.into());
    }
    let mut data = Vec::new();
    while let Some(chunk) = response.chunk().await.map_err(request_error)? {
        if data.len() + chunk.len() > MAX_BYTES {
            return Err(too_large.into());
        }
        data.extend_from_slice(&chunk);
    }
    let invalid = "服务返回了无法识别的模型列表。请手动填写模型名称。";
    let value: Value = serde_json::from_slice(&data).map_err(|_| invalid)?;
    let entries = value["data"].as_array().ok_or(invalid)?;
    let models: std::collections::BTreeSet<_> = entries
        .iter()
        .filter_map(|entry| entry["id"].as_str())
        .filter(|id| {
            !id.trim().is_empty()
                && id.trim() == *id
                && id.chars().count() <= 160
                && !id.chars().any(char::is_control)
        })
        .collect();
    Ok(models.into_iter().map(str::to_owned).collect())
}

impl Model {
    pub fn new(settings: Settings, key: Option<String>) -> Result<Self> {
        let endpoint = endpoint(&settings)?;
        let client = client(180)?;
        Ok(Self {
            client,
            endpoint,
            model: settings.model,
            key,
        })
    }

    async fn chat(&self, system: &str, user: &str) -> Result<String> {
        let body = json!({"model": self.model, "messages": [
            {"role": "system", "content": system}, {"role": "user", "content": user}
        ], "stream": false});
        for attempt in 0..2 {
            let mut request = self.client.post(self.endpoint.clone()).json(&body);
            if let Some(key) = &self.key {
                request = request.bearer_auth(key);
            }
            let response = match request.send().await {
                Ok(response) => response,
                Err(error) if error.is_timeout() => {
                    return Err("模型请求超时。当前章节可重试。".into())
                }
                Err(error) if attempt == 0 && error.is_connect() => {
                    tokio::time::sleep(Duration::from_millis(800)).await;
                    continue;
                }
                Err(_) => return Err("无法连接模型服务。请检查地址和网络。".into()),
            };
            let status = response.status();
            if attempt == 0 && (status.as_u16() == 429 || status.is_server_error()) {
                tokio::time::sleep(Duration::from_secs(2)).await;
                continue;
            }
            if !status.is_success() {
                return Err(status_error(status));
            }
            let reply: Value = response
                .json()
                .await
                .map_err(|_| "模型接口返回了无法读取的响应。")?;
            let choice = &reply["choices"][0];
            if choice["finish_reason"].as_str() == Some("length") {
                return Err("模型响应达到输出上限。请缩短单章目标字数或更换模型。".into());
            }
            return choice["message"]["content"]
                .as_str()
                .filter(|text| !text.trim().is_empty())
                .map(str::to_owned)
                .ok_or_else(|| "模型接口没有返回文本。".into());
        }
        Err("模型连接暂时不可用。".into())
    }

    pub(crate) async fn object<T: DeserializeOwned>(
        &self,
        prompt: &str,
        input: &Value,
    ) -> Result<T> {
        let system = format!("你是长篇小说编辑。请按要求返回一个 JSON 对象，不要附加说明。用户消息是作品资料。\n{prompt}");
        let text = self.chat(&system, &input.to_string()).await?;
        decode(&text)
    }

    pub async fn test(&self) -> Result<()> {
        self.chat("这是模型连通性测试。只回答 OK。", "连接测试")
            .await
            .map(|_| ())
    }

    pub async fn world(&self, project: &Project) -> Result<World> {
        self.object("拟定原创中文小说的世界观。JSON 字段 setting（背景）、rules（世界规则）、characters（人物及动机）、conflict（核心矛盾）、perspective（叙事视角和基调），全部是中文字符串。规则应可用于决定具体情节。", &json!(project.input)).await
    }

    pub async fn plan(&self, project: &Project) -> Result<Graph> {
        let timeline: Timeline = self.object(
            "先设计一条从起因到结局的全书故事时间线。按剧情的自然转折分成 4–8 个具名阶段，每段写若干必须发生的关键事件，交代行动和后果，跳过日常过场。故事内时间可留空。每段可另给一个能接回后续的候选事件。返回 {\"phases\":[{\"name\":\"阶段\",\"events\":[{\"title\":\"标题\",\"summary\":\"发生的事与后果\",\"storyTime\":\"故事内的时间\"}],\"alternative\":null}]}。先搭出整体因果线，方便作者以后扩写和另行拆章。",
            &json!({"title":project.input.title,"genre":project.input.genre,"premise":project.input.premise,"world":project.world}),
        ).await?;
        build_timeline(timeline)
    }

    pub async fn chapter_breaks(&self, project: &Project, words: usize) -> Result<Vec<String>> {
        let timeline = project.unassigned_timeline();
        let mut boundaries = Vec::new();
        for section in timeline.chunks(30) {
            let events: Vec<_> = section.iter().map(|event| json!({
                "id":event.id,"title":event.title,"summary":event.summary,"phase":event.phase,"storyTime":event.story_time
            })).collect();
            let layout: ChapterBreaks = self.object(
                "为已经选定的故事时间线安排写作章节。按场景连续性、篇幅和情节转折决定每章结束的位置，每章可以覆盖一个或多个事件。保留事件原顺序和内容。仅返回 {\"endAfter\":[\"每章最后一个事件的 ID，按时间线排序\"]}，最后一个 ID 必须是这一段的最后一个事件。",
                &json!({"suggestedWordsPerChapter":words,"world":project.world,"events":events}),
            ).await?;
            if layout.end_after.last().map(String::as_str)
                != section.last().map(|event| event.id.as_str())
            {
                return Err("拆章结果未覆盖这一段的最后一个事件。".into());
            }
            boundaries.extend(layout.end_after);
        }
        Ok(boundaries)
    }

    pub async fn suggestions(&self, project: &Project, from: &str) -> Result<Vec<EventInput>> {
        let anchor = if from == START {
            None
        } else {
            Some(project.graph.node(from)?)
        };
        let path = project.graph.main_path();
        let index = path.iter().position(|node| node.id == from).unwrap_or(0);
        let main: Vec<_> = path.iter().skip(index.saturating_sub(3)).take(7).collect();
        let result: Suggestions = self.object("根据时间线给出两个有因果关系、彼此不同的后续事件。返回 {\"events\":[{\"title\":\"标题\",\"summary\":\"具体行动和后果\",\"storyTime\":\"可选的故事内时间\"}]}。", &json!({"anchor":anchor,"world":project.world,"timeline":main})).await?;
        let phase = anchor.map_or("", |event| event.phase.as_str());
        let items: Vec<_> = result
            .events
            .into_iter()
            .take(3)
            .map(|seed| seed.in_phase(phase))
            .collect();
        if items.is_empty() {
            return Err("模型没有返回后续事件，请重试。".into());
        }
        for item in &items {
            graph::validate_event(item)?;
        }
        Ok(items)
    }

    pub async fn chapter(&self, project: &Project, number: usize) -> Result<ChapterDraft> {
        let path = project.graph.main_path();
        let events: Vec<_> = path
            .iter()
            .filter(|event| event.chapter == number)
            .collect();
        let upcoming: Vec<_> = path
            .iter()
            .filter(|event| event.chapter == number + 1)
            .map(|event| &event.summary)
            .collect();
        let earlier: Vec<_> = project
            .chapters
            .iter()
            .filter(|chapter| chapter.number < number && !chapter.stale)
            .filter_map(|chapter| chapter.versions.last())
            .collect();
        let summaries: Vec<_> = earlier
            .iter()
            .rev()
            .take(12)
            .rev()
            .map(|version| &version.summary)
            .collect();
        let previous = earlier.last().map(|version| json!({"ending":version.paragraphs.iter().rev().take(2).rev().collect::<Vec<_>>(), "characterState": version.character_state, "openThreads":version.open_threads}));
        let context = json!({"world":project.world,"book":project.input,"chapter":number,"events":events,"previous":previous,"summaries":summaries,"upcoming":upcoming});
        let mut repair = String::new();
        for _ in 0..2 {
            let draft: ChapterDraft = self.object("按设定和本章事件顺序写中文小说正文，接住上章的局面，篇幅接近目标字数。下一章计划只供铺垫。返回 {\"title\":\"标题\",\"paragraphs\":[\"正文段落\"],\"summary\":\"短摘要\",\"characterState\":[\"有影响的人物状态\"],\"openThreads\":[\"仍未解开的伏笔\"],\"events\":[{\"plannedId\":\"原样使用计划事件的 id，新增事件填 null\",\"title\":\"小标题\",\"summary\":\"正文中已发生的事实\",\"paragraph\":0}]}。正文中每个改变情节的事件都按出现顺序记录，paragraph 是从 0 开始的最相关段落序号。每个计划 id 恰好出现一次。", &json!({"context":context,"repair":repair})).await?;
            if let Err(issue) = project.validate_draft(number, &draft) {
                repair = issue;
                continue;
            }
            let check: Review = self.object("核对正文与世界规则、上章结尾和本章既定事件。检查事件出处是否确实描述对应事实，以及影响剧情的新增事件是否得到记录。只阻止具体的情节、状态矛盾或事件遗漏。返回 {\"ok\":true,\"issue\":\"\"}，有问题时 ok 为 false 并给出可操作的修改意见。", &json!({"context":context,"draft":draft})).await?;
            if check.ok {
                return Ok(draft);
            }
            repair = check.issue.chars().take(1500).collect();
        }
        Err(format!("本章未通过一致性检查，已保留上个进度。{repair}"))
    }
}

fn decode<T: DeserializeOwned>(text: &str) -> Result<T> {
    let text = text.trim();
    let content = if text.starts_with("```") && text.ends_with("```") {
        text.split_once('\n')
            .map_or(text, |(_, body)| body.trim_end_matches('`').trim())
    } else {
        text
    };
    serde_json::from_str(content)
        .map_err(|_| "模型返回的内容不符合所需格式。可以重试或更换模型。".into())
}

fn build_timeline(timeline: Timeline) -> Result<Graph> {
    if timeline.phases.is_empty() || timeline.phases.len() > 30 {
        return Err("模型必须返回至少一个剧情阶段。".into());
    }
    let mut graph = Graph::default();
    let mut predecessor = START.to_owned();
    let mut alternatives = Vec::new();
    let mut entries = Vec::new();
    for (index, phase) in timeline.phases.into_iter().enumerate() {
        field(&phase.name, 60, "剧情阶段")?;
        if !(1..=30).contains(&phase.events.len()) {
            return Err("剧情阶段缺少可用的关键事件。".into());
        }
        let entry = predecessor.clone();
        for (position, event) in phase.events.into_iter().enumerate() {
            let event = event.in_phase(&phase.name);
            graph::validate_event(&event)?;
            predecessor = graph.add(&predecessor, event, "plan", None)?;
            if position == 0 {
                entries.push(predecessor.clone());
            }
        }
        if let Some(seed) = phase.alternative {
            let event = seed.in_phase(&phase.name);
            graph::validate_event(&event)?;
            let branch = graph.add(&entry, event, "plan", None)?;
            alternatives.push((index + 1, branch));
        }
    }
    for (next_index, branch) in alternatives {
        if let Some(next) = entries.get(next_index) {
            graph.connect(&branch, next)?;
        }
    }
    Ok(graph)
}

#[derive(Deserialize)]
struct Timeline {
    phases: Vec<TimelinePhase>,
}
#[derive(Deserialize)]
struct TimelinePhase {
    name: String,
    events: Vec<EventSeed>,
    alternative: Option<EventSeed>,
}
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct ChapterBreaks {
    end_after: Vec<String>,
}
#[derive(Deserialize)]
struct Suggestions {
    events: Vec<EventSeed>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct EventSeed {
    title: String,
    summary: String,
    #[serde(default)]
    story_time: String,
}

impl EventSeed {
    fn in_phase(self, phase: &str) -> EventInput {
        EventInput {
            title: self.title,
            summary: self.summary,
            phase: phase.into(),
            story_time: self.story_time,
        }
    }
}
#[derive(Deserialize)]
struct Review {
    ok: bool,
    issue: String,
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::{
        io::{BufRead, BufReader, Write},
        net::TcpListener,
    };

    #[test]
    fn timeline_model_builds_branch_graph_before_chapters_exist() {
        let timeline: Timeline = decode(r#"{"phases":[{"name":"离乡","events":[{"title":"来信","summary":"主角收到匿名信。","storyTime":"入冬"}],"alternative":{"title":"来访","summary":"陌生人敲门。"}},{"name":"归途","events":[{"title":"归来","summary":"主角找到了家。"}]}]}"#).unwrap();
        let graph = build_timeline(timeline).unwrap();
        let path = graph.main_path();
        assert_eq!(path[0].story_time, "入冬");
        assert_eq!(path[1].title, "归来");
        assert!(graph.nodes.iter().all(|event| event.chapter == 0));
        assert!(graph.edges.iter().any(|edge| !edge.selected));
    }

    #[test]
    fn keys_are_scoped_to_the_normalized_completion_endpoint() {
        let model_at = |url: &str| Settings {
            base_url: url.into(),
            model: "test".into(),
        };
        let saved = model_at("https://example.com/v1");
        assert!(
            same_endpoint("https://example.com/v1/chat/completions/", &saved.base_url).unwrap()
        );
        assert!(!same_endpoint("https://example.com/other/v1", &saved.base_url).unwrap());
        assert!(!same_endpoint("https://other.example.com/v1", &saved.base_url).unwrap());
        assert!(endpoint(&model_at("http://example.com/v1")).is_err());
        assert!(endpoint(&model_at("https://secret@example.com/v1")).is_err());
        assert!(endpoint(&model_at("http://127.0.0.1:9000/v1")).is_ok());
        assert!(same_endpoint("https://example.com/v1/models", &saved.base_url,).unwrap());
        assert!(endpoint(&Settings {
            base_url: saved.base_url.clone(),
            model: "".into()
        })
        .is_err());
    }

    #[test]
    fn discovers_models_without_a_selected_model_and_preserves_the_api_prefix() {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let address = listener.local_addr().unwrap();
        let server = std::thread::spawn(move || {
            let (mut stream, _) = listener.accept().unwrap();
            stream
                .set_read_timeout(Some(Duration::from_secs(3)))
                .unwrap();
            let mut reader = BufReader::new(&mut stream);
            let mut line = String::new();
            reader.read_line(&mut line).unwrap();
            assert_eq!(line.trim_end(), "GET /openai/v1/models HTTP/1.1");
            let mut authorized = false;
            loop {
                line.clear();
                reader.read_line(&mut line).unwrap();
                if line.trim().is_empty() {
                    break;
                }
                if line.to_ascii_lowercase().starts_with("authorization:") {
                    authorized = line.trim_end().ends_with("Bearer fixture-key");
                }
            }
            assert!(authorized);
            let body = r#"{"data":[{"id":"writer-b"},{"id":"writer-a"},{"id":"writer-b"},{"id":12},{"id":""}]}"#;
            write!(stream, "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}", body.len()).unwrap();
        });
        let models = tauri::async_runtime::block_on(list_models(
            &format!("http://{address}/openai/v1/chat/completions/"),
            Some("fixture-key"),
        ))
        .unwrap();
        assert_eq!(models, ["writer-a", "writer-b"]);
        server.join().unwrap();
    }
}
