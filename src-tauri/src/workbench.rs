use crate::{
    provider,
    story::{field, Project, Result},
    Studio,
};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use tauri::{AppHandle, State};
use tauri_plugin_dialog::DialogExt;

#[derive(Serialize)]
pub(crate) struct WorkbenchArchive {
    workspace: Option<Value>,
    legacy: Vec<Project>,
}

#[tauri::command]
pub(crate) fn load_workbench(state: State<'_, Studio>) -> Result<WorkbenchArchive> {
    let workspace = state.store.read_workbench()?;
    let legacy = if workspace.is_none() {
        state.store.projects()?
    } else {
        Vec::new()
    };
    Ok(WorkbenchArchive { workspace, legacy })
}

#[tauri::command]
pub(crate) fn save_workbench(state: State<'_, Studio>, workspace: Value) -> Result<()> {
    if !workspace["projects"].is_array() || !workspace["settings"].is_object() {
        return Err("工作台数据格式无效。".into());
    }
    state.store.write_workbench(&workspace)
}

#[derive(Deserialize, Serialize)]
pub(crate) struct StoryDraft {
    title: String,
    genre: String,
    brief: String,
    setting: String,
    rules: String,
    roles: String,
    phases: Vec<DraftPhase>,
    bible: Vec<Value>,
}

#[derive(Deserialize, Serialize)]
struct StorySetup {
    title: String,
    genre: String,
    brief: String,
    setting: String,
    rules: String,
    roles: String,
    entries: Vec<Value>,
}

#[derive(Deserialize)]
struct StoryTimeline {
    phases: Vec<DraftPhase>,
}

#[derive(Deserialize, Serialize)]
struct DraftPhase {
    title: String,
    events: Vec<DraftEvent>,
}

#[derive(Deserialize, Serialize)]
struct DraftEvent {
    title: String,
    summary: String,
    day: Option<u32>,
    kind: Option<String>,
    #[serde(default)]
    candidate: bool,
    #[serde(default)]
    key: String,
    #[serde(default)]
    refs: Vec<String>,
    #[serde(default)]
    causes: Vec<String>,
    #[serde(default)]
    after: String,
}

impl StoryDraft {
    fn validate(&self) -> Result<()> {
        for (value, limit, label) in [
            (&self.title, 100, "作品名"),
            (&self.genre, 120, "题材"),
            (&self.brief, 2500, "作品简报"),
            (&self.setting, 6000, "世界观"),
            (&self.rules, 6000, "世界规则"),
            (&self.roles, 6000, "角色设定"),
        ] {
            field(value, limit, label)?;
        }
        if !(3..=16).contains(&self.phases.len()) {
            return Err("模型至少应规划三个故事阶段。请重试生成。".into());
        }
        for phase in &self.phases {
            field(&phase.title, 100, "阶段名称")?;
            if phase.events.len() > 28 || !phase.events.iter().any(|event| !event.candidate) {
                return Err("每个阶段需要包含主线事件。请重试生成。".into());
            }
            for event in &phase.events {
                field(&event.title, 140, "事件标题")?;
                field(&event.summary, 3000, "事件描述")?;
                if event.day.is_some_and(|day| day > 99_999) {
                    return Err("模型给出的事件时间超出可编辑范围。".into());
                }
            }
        }
        Ok(())
    }
}

#[tauri::command]
pub(crate) async fn generate_story(
    state: State<'_, Studio>,
    premise: String,
    tone: String,
    language: Option<String>,
) -> Result<StoryDraft> {
    field(&premise, 12000, "故事灵感")?;
    generate_story_using(&provider(&state)?, &premise, &tone, language.as_deref()).await
}

const BIBLE_SCHEMA: &str = r#"Each entry is {key,kind,name,summary,fields,links}. Use unique short keys. Supported kinds and field keys: character (aliases,identity,motivation,rank,abilities,faction,relationships,firstAppearance); location (region,atmosphere,terrain,restrictions,faction,access,resources); scene (location,viewpoint,participants,conflict,outcome); faction (goals,structure,members,territory,resources,allies,enemies); rule (progression,mechanics,cost,limits); item (origin,owner,abilities,limits); relationship (parties,nature,stakes,status); foreshadow (clue,payoff,status). Field values are text. For references, use links, an object mapping the relevant field to an array of entry keys or supplied existing entry IDs. Only refer to actual entries."#;

fn in_language(instruction: &str, language: Option<&str>) -> String {
    let name = if language == Some("en") {
        "English"
    } else {
        "Simplified Chinese (zh-CN)"
    };
    format!("{instruction}\nWrite every human-readable field in {name}. Keep JSON keys, enum codes, IDs and verbatim quotations unchanged.")
}

async fn generate_story_using(
    model: &crate::model::Model,
    premise: &str,
    tone: &str,
    language: Option<&str>,
) -> Result<StoryDraft> {
    let setup: StorySetup = model.object(
        &in_language(&format!("Design an original novel based on the premise. Return {{title,genre,brief,setting,rules,roles,entries}}. The first six fields are text. Supply concrete characters, locales, factions, rules and key scenes in entries, with other categories when they serve the story. Define motivations, stakes, and costs. {BIBLE_SCHEMA}"), language),
        &json!({"premise": premise.trim(), "tone": tone.chars().take(1200).collect::<String>()}),
    ).await?;
    if setup.entries.is_empty() || setup.entries.len() > 100 {
        return Err("模型未返回有效的结构化设定。请重试生成。".into());
    }
    let context = json!({"premise": premise.trim(), "setting": setup, "tone": tone.chars().take(1200).collect::<String>()});
    check_context(&context)?;
    let timeline: StoryTimeline = model.object(
        &in_language("Plan this entire original novel using the supplied story bible. Return {phases:[{title,events:[{key,title,summary,day,kind,candidate,refs,causes,after}]}]}. Give 3 to 16 named phases in story-time order, normally 4 to 8, with 2 to 5 milestones and at least one main event per phase. Each event describes an action and consequence, with a unique key and a story day (0–99999 or null). kind is one of setup, clue, turn, payoff. candidate is true for an alternate branch. refs holds relevant bible keys (including scenes), causes holds only earlier event keys that directly cause this event, and after is the earlier route anchor for a candidate, or an empty string. Order alone does not establish causality. Do not plan chapters.", language),
        &context,
    ).await?;
    let result = StoryDraft {
        title: setup.title,
        genre: setup.genre,
        brief: setup.brief,
        setting: setup.setting,
        rules: setup.rules,
        roles: setup.roles,
        phases: timeline.phases,
        bible: setup.entries,
    };
    result.validate()?;
    Ok(result)
}

#[derive(Deserialize)]
struct BibleProposal {
    entries: Vec<Value>,
}

#[tauri::command]
pub(crate) async fn propose_bible(
    state: State<'_, Studio>,
    context: Value,
    kind: String,
) -> Result<Vec<Value>> {
    check_context(&context)?;
    if !matches!(
        kind.as_str(),
        "all"
            | "character"
            | "location"
            | "scene"
            | "faction"
            | "rule"
            | "item"
            | "relationship"
            | "foreshadow"
    ) {
        return Err("设定类型无效。".into());
    }
    let proposal: BibleProposal = provider(&state)?.object(
        &in_language(&format!("Return {{entries}} with up to 12 original structured records of category {kind} (all categories allowed when all). Extract supported facts from the legacy notes first. Use the written premise to fill out draft records for author approval. Avoid duplicates of existing entries. {BIBLE_SCHEMA}"), context["language"].as_str()),
        &context,
    ).await?;
    Ok(proposal.entries.into_iter().take(12).collect())
}

fn check_context(context: &Value) -> Result<()> {
    if !context.is_object() || context.to_string().len() > 1_000_000 {
        return Err("作品上下文过长，请缩短设定或当前章节后再试。".into());
    }
    Ok(())
}

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct ChapterBoundary {
    title: String,
    end_after: String,
}

#[derive(Deserialize)]
struct ChapterProposal {
    chapters: Vec<ChapterBoundary>,
}

#[tauri::command]
pub(crate) async fn propose_chapters(
    state: State<'_, Studio>,
    brief: String,
    words: usize,
    events: Vec<Value>,
    language: Option<String>,
) -> Result<Vec<ChapterBoundary>> {
    if events.is_empty() || events.len() > 3000 || !(200..=20000).contains(&words) {
        return Err("请提供需要编排的主线事件，并检查单章目标字数。".into());
    }
    let model = provider(&state)?;
    let mut boundaries = Vec::new();
    for group in events.chunks(35) {
        let context = json!({"brief": brief, "words": words, "events": group});
        check_context(&context)?;
        let plan: ChapterProposal = model.object(
            &in_language(r#"Group the supplied events into chapters at natural scene breaks, preserving their order. Return {"chapters":[{"title":"chapter title","endAfter":"ID of the last event in this chapter"}]}. The last chapter must cover the last event; never skip or repeat events."#, language.as_deref()),
            &context,
        ).await?;
        let mut cursor = 0;
        for part in plan.chapters {
            field(&part.title, 140, "章节标题")?;
            let offset = group[cursor..]
                .iter()
                .position(|event| event["id"].as_str() == Some(&part.end_after))
                .ok_or("拆章顺序无效或包含重复事件，请重试。")?;
            cursor += offset + 1;
            boundaries.push(part);
        }
        if cursor != group.len() {
            return Err("拆章结果没有覆盖所有待分配事件，请重试。".into());
        }
    }
    Ok(boundaries)
}

#[derive(Deserialize)]
struct Manuscript {
    body: String,
}

#[tauri::command]
pub(crate) async fn generate_manuscript(
    state: State<'_, Studio>,
    request_id: String,
    context: Value,
) -> Result<String> {
    field(&request_id, 100, "任务编号")?;
    check_context(&context)?;
    let model = provider(&state)?;
    let task = {
        let mut drafting = state.drafting.lock().map_err(|_| "无法启动生成任务。")?;
        if drafting.contains_key(&request_id) {
            return Err("这个生成任务已在运行。".into());
        }
        let task = tokio::spawn(async move {
            let draft: Manuscript = model.object(
                &in_language(r#"Write the current chapter. Return {"body":"manuscript"}. Follow the listed reading order, including flashbacks. Keep the event-specific canon and scenes consistent with the state at each event's story time. Treat the previous chapters as reader context, not evidence that later story state applies in a flashback. Cover referenced events and use next events only for setup. Follow the length target, separate paragraphs with blank lines and omit the title and commentary."#, context["language"].as_str()),
                &context,
            ).await?;
            field(&draft.body, 100_000, "章节正文")?;
            Ok(draft.body.trim().to_owned())
        });
        drafting.insert(request_id.clone(), task.abort_handle());
        task
    };
    let result = task.await;
    state
        .drafting
        .lock()
        .map_err(|_| "无法更新生成任务。")?
        .remove(&request_id);
    result.unwrap_or_else(|error| {
        Err(if error.is_cancelled() {
            "生成已取消。".into()
        } else {
            "生成任务意外中断，可重新排队。".into()
        })
    })
}

#[tauri::command]
pub(crate) fn cancel_manuscript(state: State<'_, Studio>, request_id: String) -> Result<()> {
    if let Some(task) = state
        .drafting
        .lock()
        .map_err(|_| "无法取消生成任务。")?
        .get(&request_id)
    {
        task.abort();
    }
    Ok(())
}

#[derive(Deserialize, Serialize)]
pub(crate) struct ReviewItem {
    label: String,
    tone: String,
}

#[derive(Deserialize, Serialize)]
pub(crate) struct ReviewReport {
    items: Vec<ReviewItem>,
    #[serde(default)]
    changes: Vec<Value>,
}

#[tauri::command]
pub(crate) async fn review_manuscript(
    state: State<'_, Studio>,
    context: Value,
) -> Result<ReviewReport> {
    check_context(&context)?;
    let report: ReviewReport = provider(&state)?.object(
        &in_language(r#"Review the novel manuscript against the scenes, event-specific canon, world rules and reading order. Cite details for conflicts or omissions. Return {"items":[{"label":"finding","tone":"ok or note"}],"changes":[{"entryId":"existing ID","eventId":"existing event ID","field":"actual bible field key","before":"exact supplied canon value or empty","after":"new field value","quote":"exact contiguous passage from the manuscript","afterRefs":["existing linked entry ID, if relevant"]}]}. Use the novel's writing language for before and after values and the review language for findings. Propose changes only when the manuscript establishes a new fact at that event (rank, affiliation, possession, relationship, etc.). Do not infer unstated changes. At most 12 of each; use an empty array when none are justified."#, context["reviewLanguage"].as_str().or(context["language"].as_str())),
        &context,
    ).await?;
    let items: Vec<_> = report
        .items
        .into_iter()
        .take(12)
        .filter_map(|item| {
            let label: String = item.label.trim().chars().take(1000).collect();
            (!label.is_empty()).then(|| ReviewItem {
                label,
                tone: if item.tone == "ok" { "ok" } else { "note" }.into(),
            })
        })
        .collect();
    if items.is_empty() {
        return Err("模型没有返回可用的核对结果，请重试。".into());
    }
    Ok(ReviewReport {
        items,
        changes: report.changes.into_iter().take(12).collect(),
    })
}

#[tauri::command]
pub(crate) async fn export_workbench(
    app: AppHandle,
    title: String,
    format: String,
    content: String,
    language: Option<String>,
) -> Result<Option<String>> {
    let english = language.as_deref() == Some("en");
    let filter = match format.as_str() {
        "md" => "Markdown",
        "txt" => {
            if english {
                "UTF-8 Text"
            } else {
                "UTF-8 文本"
            }
        }
        "json" => {
            if english {
                "Story Data"
            } else {
                "作品资料"
            }
        }
        _ => return Err("请选 Markdown、TXT 或 JSON 格式。".into()),
    };
    if content.len() > 100_000_000 {
        return Err("导出内容过大。".into());
    }
    let name: String = title
        .chars()
        .map(|ch| {
            if ch.is_control() || matches!(ch, '<' | '>' | ':' | '"' | '/' | '\\' | '|' | '?' | '*')
            {
                '_'
            } else {
                ch
            }
        })
        .take(100)
        .collect();
    let name = name.trim_matches([' ', '.']);
    let name = if name.is_empty() {
        if english {
            "Untitled Novel"
        } else {
            "未命名小说"
        }
    } else {
        name
    };
    let selected = app
        .dialog()
        .file()
        .set_title(if english {
            "Export Novel"
        } else {
            "导出小说"
        })
        .set_file_name(format!("{name}.{format}"))
        .add_filter(filter, &[&format])
        .blocking_save_file();
    let Some(selected) = selected else {
        return Ok(None);
    };
    let mut path = selected
        .into_path()
        .map_err(|_| "请选择一个本地文件位置。")?;
    if path.extension().is_none() {
        path.set_extension(&format);
    }
    std::fs::write(&path, content).map_err(|error| format!("保存导出文件失败：{error}"))?;
    Ok(Some(path.to_string_lossy().into_owned()))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{model::Model, store::Settings};
    use std::{
        io::{BufRead, BufReader, Read, Write},
        net::TcpListener,
        time::Duration,
    };

    #[test]
    fn real_completion_request_produces_a_valid_story_draft() {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let address = listener.local_addr().unwrap();
        let responder = std::thread::spawn(move || {
            for stage in 0..2 {
                let (mut stream, _) = listener.accept().unwrap();
                stream
                    .set_read_timeout(Some(Duration::from_secs(3)))
                    .unwrap();
                let mut reader = BufReader::new(&mut stream);
                let mut line = String::new();
                reader.read_line(&mut line).unwrap();
                assert!(line.starts_with("POST /v1/chat/completions "));
                let mut length = 0;
                loop {
                    line.clear();
                    reader.read_line(&mut line).unwrap();
                    if line.trim().is_empty() {
                        break;
                    }
                    if let Some((key, value)) = line.split_once(':') {
                        if key.eq_ignore_ascii_case("content-length") {
                            length = value.trim().parse().unwrap();
                        }
                    }
                }
                let mut body = vec![0; length];
                reader.read_exact(&mut body).unwrap();
                let request: Value = serde_json::from_slice(&body).unwrap();
                assert_eq!(request["model"], "fixture-model");
                assert!(request["messages"][0]["content"]
                    .as_str()
                    .unwrap()
                    .contains("English"));
                assert!(request["messages"][1]["content"]
                    .as_str()
                    .unwrap()
                    .contains("潮汐钟"));
                let phases = ["入城","寻钟","归岸"].map(|title| json!({
                "title":title,"events":[{"title": title, "summary":"守钟者留下记号", "day":null}]
            }));
                let setup = json!({
                    "title":"潮痕","genre":"奇幻","brief":"寻找一座走失的钟","setting":"岛城",
                    "rules":"落潮才能开门","roles":"守钟者",
                    "entries": [{"key":"bellkeeper","kind":"character","name":"Bellkeeper"}]
                });
                if stage == 1 {
                    assert!(request["messages"][1]["content"]
                        .as_str()
                        .unwrap()
                        .contains("bellkeeper"));
                }
                let story = if stage == 0 {
                    setup
                } else {
                    json!({ "phases": phases })
                };
                let response = json!({"choices":[{"message":{"content":story.to_string()},"finish_reason":"stop"}]}).to_string();
                write!(stream, "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}", response.len(), response).unwrap();
            }
        });
        let model = Model::new(
            Settings {
                base_url: format!("http://{address}/v1"),
                model: "fixture-model".into(),
            },
            None,
        )
        .unwrap();
        let result = tauri::async_runtime::block_on(generate_story_using(
            &model,
            "一个走失的潮汐钟",
            "克制",
            Some("en"),
        ))
        .unwrap();
        assert_eq!(result.title, "潮痕");
        assert_eq!(result.phases.len(), 3);
        assert_eq!(result.bible[0]["key"], "bellkeeper");
        responder.join().unwrap();
    }
}
