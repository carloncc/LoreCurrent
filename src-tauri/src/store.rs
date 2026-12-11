use crate::story::{now, JobStatus, Project, Result};
use rusqlite::{params, Connection, OptionalExtension};
use serde::{Deserialize, Serialize};
use std::{
    path::Path,
    sync::{Mutex, MutexGuard},
};

#[derive(Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Settings {
    pub base_url: String,
    pub model: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProjectCard {
    id: String,
    title: String,
    genre: String,
    demo: bool,
    written: usize,
    target_chapters: usize,
}

pub struct Store(Mutex<Connection>);

fn db_error(error: rusqlite::Error) -> String {
    format!("无法读取或保存本地作品：{error}")
}
fn data_error(error: serde_json::Error) -> String {
    format!("无法读取或保存作品数据：{error}")
}

impl Store {
    pub fn open(path: &Path) -> Result<Self> {
        let connection = Connection::open(path).map_err(db_error)?;
        connection.execute_batch("PRAGMA journal_mode=WAL; PRAGMA busy_timeout=3000;
            CREATE TABLE IF NOT EXISTS projects (id TEXT PRIMARY KEY, updated_at INTEGER NOT NULL, data TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS settings (id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS workbench (id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL);").map_err(db_error)?;
        let store = Self(Mutex::new(connection));
        for project in store.projects()? {
            if project.job.status.active() {
                store.update(&project.id, |current| {
                    current.job.status = JobStatus::Interrupted;
                    current.job.next = current.next_chapter();
                    current.job.message = "上次写作中断，已保存的章节可继续使用。".into();
                    Ok(())
                })?;
            }
        }
        Ok(store)
    }

    fn lock(&self) -> Result<MutexGuard<'_, Connection>> {
        self.0.lock().map_err(|_| "本地作品存储暂时不可用。".into())
    }

    pub fn projects(&self) -> Result<Vec<Project>> {
        let connection = self.lock()?;
        let mut query = connection
            .prepare("SELECT data FROM projects ORDER BY updated_at DESC, id")
            .map_err(db_error)?;
        let rows = query
            .query_map([], |row| row.get::<_, String>(0))
            .map_err(db_error)?;
        rows.map(|row| serde_json::from_str(&row.map_err(db_error)?).map_err(data_error))
            .collect()
    }

    pub fn cards(&self) -> Result<Vec<ProjectCard>> {
        Ok(self
            .projects()?
            .into_iter()
            .map(|project| ProjectCard {
                written: project
                    .chapters
                    .iter()
                    .take_while(|chapter| !chapter.stale)
                    .count(),
                id: project.id,
                title: project.input.title,
                genre: project.input.genre,
                demo: project.input.demo,
                target_chapters: project.input.target_chapters,
            })
            .collect())
    }

    pub fn insert(&self, project: &Project) -> Result<()> {
        let value = serde_json::to_string(project).map_err(data_error)?;
        self.lock()?
            .execute(
                "INSERT INTO projects(id, updated_at, data) VALUES (?1, ?2, ?3)",
                params![project.id, project.updated_at as i64, value],
            )
            .map_err(db_error)?;
        Ok(())
    }

    fn read(connection: &Connection, id: &str) -> Result<Project> {
        let row = connection
            .query_row("SELECT data FROM projects WHERE id=?1", [id], |row| {
                row.get::<_, String>(0)
            })
            .optional()
            .map_err(db_error)?
            .ok_or("找不到这部作品。")?;
        serde_json::from_str(&row).map_err(data_error)
    }

    pub fn get(&self, id: &str) -> Result<Project> {
        let connection = self.lock()?;
        Self::read(&connection, id)
    }

    pub fn update(
        &self,
        id: &str,
        change: impl FnOnce(&mut Project) -> Result<()>,
    ) -> Result<Project> {
        let mut connection = self.lock()?;
        let transaction = connection.transaction().map_err(db_error)?;
        let mut project = Self::read(&transaction, id)?;
        change(&mut project)?;
        project.updated_at = now();
        project.revision += 1;
        let data = serde_json::to_string(&project).map_err(data_error)?;
        transaction
            .execute(
                "UPDATE projects SET updated_at=?2, data=?3 WHERE id=?1",
                params![id, project.updated_at as i64, data],
            )
            .map_err(db_error)?;
        transaction.commit().map_err(db_error)?;
        Ok(project)
    }

    pub fn settings(&self) -> Result<Settings> {
        let value = self
            .lock()?
            .query_row("SELECT data FROM settings WHERE id=1", [], |row| {
                row.get::<_, String>(0)
            })
            .optional()
            .map_err(db_error)?;
        value.map_or_else(
            || Ok(Settings::default()),
            |data| serde_json::from_str(&data).map_err(data_error),
        )
    }

    pub fn write_settings(&self, settings: &Settings) -> Result<()> {
        let data = serde_json::to_string(settings).map_err(data_error)?;
        self.lock()?.execute("INSERT INTO settings(id, data) VALUES (1, ?1) ON CONFLICT(id) DO UPDATE SET data=excluded.data", [data]).map_err(db_error)?;
        Ok(())
    }

    pub fn read_workbench(&self) -> Result<Option<serde_json::Value>> {
        let raw = self
            .lock()?
            .query_row("SELECT data FROM workbench WHERE id=1", [], |row| {
                row.get::<_, String>(0)
            })
            .optional()
            .map_err(db_error)?;
        raw.map(|value| serde_json::from_str(&value).map_err(data_error))
            .transpose()
    }

    pub fn write_workbench(&self, workspace: &serde_json::Value) -> Result<()> {
        let data = serde_json::to_string(workspace).map_err(data_error)?;
        if data.len() > 100_000_000 {
            return Err("本地工作台超过存储上限。请先导出作品备份。".into());
        }
        self.lock()?.execute(
            "INSERT INTO workbench(id, data) VALUES (1, ?1) ON CONFLICT(id) DO UPDATE SET data=excluded.data",
            [data],
        ).map_err(db_error)?;
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{demo, story};

    #[test]
    fn workbench_storage_keeps_legacy_projects_and_provider_settings() {
        let store = Store::open(Path::new(":memory:")).unwrap();
        let legacy = demo::project().unwrap();
        store.insert(&legacy).unwrap();
        let provider = Settings {
            base_url: "https://example.invalid/v1".into(),
            model: "local-test".into(),
        };
        store.write_settings(&provider).unwrap();
        assert!(store.read_workbench().unwrap().is_none());
        let workspace = serde_json::json!({"projects":[{"id":"new-book","queue":[{"status":"queued"}]}],"settings":{"motion":false}});
        store.write_workbench(&workspace).unwrap();
        assert_eq!(store.read_workbench().unwrap(), Some(workspace));
        assert_eq!(store.get(&legacy.id).unwrap().id, legacy.id);
        assert_eq!(store.settings().unwrap().model, "local-test");
    }

    #[test]
    fn an_interrupted_run_resumes_after_the_last_committed_chapter() {
        let folder = std::env::temp_dir().join(format!("novel-studio-test-{}", story::id()));
        std::fs::create_dir(&folder).unwrap();
        let path = folder.join("studio.sqlite");
        let project = demo::project().unwrap();
        {
            let store = Store::open(&path).unwrap();
            store.insert(&project).unwrap();
            store
                .update(&project.id, |book| {
                    book.world_confirmed = true;
                    book.graph = demo::graph()?;
                    book.assign_chapters(&demo::chapter_breaks(book), 1200)?;
                    let draft = demo::chapter(book, 1);
                    book.commit_chapter(1, draft)?;
                    book.job.status = JobStatus::Running;
                    book.job.next = 2;
                    Ok(())
                })
                .unwrap();
            let rolled_back = store.update(&project.id, |book| {
                book.commit_chapter(2, demo::chapter(book, 2))?;
                Err("simulated failure before commit".into())
            });
            assert!(rolled_back.is_err());
        }
        let store = Store::open(&path).unwrap();
        let recovered = store.get(&project.id).unwrap();
        assert_eq!(recovered.job.status, JobStatus::Interrupted);
        assert_eq!(recovered.next_chapter(), 2);
        assert_eq!(recovered.chapters.len(), 1);
        assert!(recovered
            .graph
            .main_path()
            .iter()
            .filter(|event| event.chapter == 2)
            .all(|event| event.evidence.is_none()));
        store
            .update(&project.id, |book| {
                book.commit_chapter(2, demo::chapter(book, 2))
            })
            .unwrap();
        let saved = store.get(&project.id).unwrap();
        assert_eq!(saved.chapters[0].versions.len(), 1);
        assert_eq!(saved.chapters[1].versions.len(), 1);
        drop(store);
        std::fs::remove_dir_all(folder).unwrap();
    }
}
