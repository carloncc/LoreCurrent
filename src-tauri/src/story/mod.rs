use serde::{Deserialize, Serialize};
use std::{
    collections::HashSet,
    time::{SystemTime, UNIX_EPOCH},
};
use uuid::Uuid;

pub const START: &str = "start";
pub type Result<T> = std::result::Result<T, String>;

pub fn id() -> String {
    Uuid::new_v4().to_string()
}
pub fn now() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis() as u64
}

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct World {
    pub setting: String,
    pub rules: String,
    pub characters: String,
    pub conflict: String,
    pub perspective: String,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProjectInput {
    pub title: String,
    pub premise: String,
    pub genre: String,
    #[serde(default)]
    pub target_chapters: usize,
    pub chapter_words: usize,
    pub demo: bool,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Project {
    pub id: String,
    #[serde(flatten)]
    pub input: ProjectInput,
    pub world: World,
    pub world_confirmed: bool,
    pub graph: Graph,
    #[serde(default = "legacy_chapter_plan")]
    pub chapter_plan_ready: bool,
    pub chapters: Vec<Chapter>,
    pub history: Vec<Change>,
    pub job: Job,
    pub updated_at: u64,
    #[serde(default)]
    pub revision: u64,
}

#[derive(Clone, Debug, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Graph {
    pub nodes: Vec<Event>,
    pub edges: Vec<Edge>,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Event {
    pub id: String,
    pub title: String,
    pub summary: String,
    #[serde(default)]
    pub phase: String,
    #[serde(default)]
    pub story_time: String,
    #[serde(default)]
    pub chapter: usize,
    pub origin: String,
    pub position: Option<Position>,
    pub evidence: Option<Evidence>,
}

#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize)]
pub struct Position {
    pub x: f64,
    pub y: f64,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Evidence {
    pub chapter: usize,
    pub version: String,
    pub paragraph: usize,
    pub observed: String,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Edge {
    pub from: String,
    pub to: String,
    pub selected: bool,
}

#[derive(Clone, Debug, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EventInput {
    pub title: String,
    pub summary: String,
    #[serde(default)]
    pub phase: String,
    #[serde(default)]
    pub story_time: String,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum GraphEdit {
    Add {
        from: String,
        event: EventInput,
        position: Option<Position>,
        #[serde(default, rename = "insertOnMain")]
        insert_on_main: bool,
    },
    Update {
        id: String,
        event: EventInput,
    },
    Connect {
        from: String,
        to: String,
    },
    Select {
        from: String,
        to: String,
    },
    RemoveEdge {
        from: String,
        to: String,
    },
    RemoveEvent {
        id: String,
    },
    Move {
        id: String,
        position: Position,
    },
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Chapter {
    pub number: usize,
    pub stale: bool,
    pub versions: Vec<ChapterVersion>,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ChapterVersion {
    pub id: String,
    pub at: u64,
    pub title: String,
    pub paragraphs: Vec<String>,
    pub summary: String,
    pub character_state: Vec<String>,
    pub open_threads: Vec<String>,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ChapterDraft {
    pub title: String,
    pub paragraphs: Vec<String>,
    pub summary: String,
    pub character_state: Vec<String>,
    pub open_threads: Vec<String>,
    pub events: Vec<ObservedEvent>,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ObservedEvent {
    pub planned_id: Option<String>,
    pub title: String,
    pub summary: String,
    pub paragraph: usize,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Change {
    pub id: String,
    pub at: u64,
    pub actor: String,
    pub action: String,
    pub label: String,
    pub before: String,
    pub after: String,
    pub event_ids: Vec<String>,
    pub affected_from: Option<usize>,
}

#[derive(Clone, Debug, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Job {
    pub status: JobStatus,
    pub next: usize,
    pub message: String,
    pub run_id: String,
    pub rewrite_from: Option<usize>,
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum JobStatus {
    #[default]
    Idle,
    Running,
    Pausing,
    Paused,
    Interrupted,
    Failed,
    Complete,
}

impl JobStatus {
    pub fn active(self) -> bool {
        matches!(self, Self::Running | Self::Pausing)
    }
}

pub(crate) fn field(value: &str, limit: usize, label: &str) -> Result<()> {
    let count = value.trim().chars().count();
    if count == 0 || count > limit {
        return Err(format!("{label}需填写 1–{limit} 个字符。"));
    }
    Ok(())
}

fn legacy_chapter_plan() -> bool {
    true
}

impl Project {
    pub fn new(mut input: ProjectInput) -> Result<Self> {
        field(&input.title, 80, "书名")?;
        field(&input.premise, 8000, "故事构思")?;
        field(&input.genre, 50, "题材")?;
        if !(300..=6000).contains(&input.chapter_words) {
            return Err("建议章长需在 300–6000 字之间。".into());
        }
        input.target_chapters = 0;
        Ok(Self {
            id: id(),
            input,
            world: World::default(),
            world_confirmed: false,
            graph: Graph::default(),
            chapter_plan_ready: false,
            chapters: vec![],
            history: vec![],
            job: Job {
                next: 1,
                ..Job::default()
            },
            updated_at: now(),
            revision: 0,
        })
    }

    pub fn check_editable(&self) -> Result<()> {
        if self.job.status.active() {
            return Err("请先暂停写作，再修改设定或事件。".into());
        }
        Ok(())
    }

    pub fn save_world(&mut self, world: World, confirm: bool, actor: &str) -> Result<()> {
        self.check_editable()?;
        if confirm {
            for (label, value) in [
                ("背景", &world.setting),
                ("世界规则", &world.rules),
                ("主要人物", &world.characters),
                ("核心冲突", &world.conflict),
                ("叙事视角", &world.perspective),
            ] {
                field(value, 8000, label)?;
            }
        }
        let changed = self.world != world;
        if !changed && self.world_confirmed == confirm {
            return Ok(());
        }
        let affected = if changed && !self.chapters.is_empty() {
            Some(1)
        } else {
            None
        };
        let description = |value: &World, confirmed| {
            format!(
                "{}\n背景：{}\n规则：{}\n人物：{}\n冲突：{}\n视角：{}",
                if confirmed { "已确认" } else { "草稿" },
                value.setting,
                value.rules,
                value.characters,
                value.conflict,
                value.perspective
            )
        };
        let change = Change::new(
            actor,
            "world",
            "世界观",
            description(&self.world, self.world_confirmed),
            description(&world, confirm),
            vec![],
            affected,
        );
        self.world = world;
        self.world_confirmed = confirm;
        if changed {
            self.invalidate_chapter_plan(affected);
        }
        self.history.push(change);
        Ok(())
    }

    pub fn mark_stale(&mut self, from: Option<usize>) {
        if let Some(start) = from {
            for chapter in &mut self.chapters {
                if chapter.number >= start {
                    chapter.stale = true;
                }
            }
            self.job = Job {
                next: self.next_chapter(),
                ..Job::default()
            };
        }
    }

    pub fn stale_from(&self) -> Option<usize> {
        self.chapters
            .iter()
            .filter(|c| {
                c.stale && (!self.chapter_plan_ready || c.number <= self.input.target_chapters)
            })
            .map(|c| c.number)
            .min()
    }

    pub fn next_chapter(&self) -> usize {
        self.chapters
            .iter()
            .take_while(|chapter| !chapter.stale)
            .count()
            + 1
    }

    pub fn record(&mut self, change: Change) {
        self.history.push(change);
    }

    pub fn export(&self, markdown: bool) -> Result<String> {
        let mut parts = vec![format!(
            "{}{}",
            if markdown { "# " } else { "" },
            self.input.title
        )];
        for chapter in self.chapters.iter().take_while(|chapter| !chapter.stale) {
            if let Some(version) = chapter.versions.last() {
                parts.push(format!(
                    "{}第 {} 章　{}\n\n{}",
                    if markdown { "## " } else { "" },
                    chapter.number,
                    version.title,
                    version.paragraphs.join("\n\n")
                ));
            }
        }
        if parts.len() == 1 {
            return Err("还没有可导出的连续有效章节。".into());
        }
        Ok(parts.join("\n\n") + "\n")
    }
}

impl Change {
    pub fn new(
        actor: &str,
        action: &str,
        label: impl Into<String>,
        before: String,
        after: String,
        event_ids: Vec<String>,
        affected_from: Option<usize>,
    ) -> Self {
        Self {
            id: id(),
            at: now(),
            actor: actor.into(),
            action: action.into(),
            label: label.into(),
            before,
            after,
            event_ids,
            affected_from,
        }
    }
}

pub mod graph;
mod layout;
#[cfg(test)]
mod tests;
mod writing;
