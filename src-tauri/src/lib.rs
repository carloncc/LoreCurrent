mod demo;
mod model;
mod store;
mod story;
mod workbench;

use serde::Serialize;
use std::{
    fs::{File, OpenOptions},
    sync::Mutex,
    time::Duration,
};
use store::{ProjectCard, Settings, Store};
use story::*;
use tauri::{AppHandle, Emitter, Manager, State};
use tauri_plugin_dialog::DialogExt;

struct Studio {
    store: Store,
    _lock: File,
    settings_lock: Mutex<()>,
    drafting: Mutex<std::collections::HashMap<String, tokio::task::AbortHandle>>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ModelSettings {
    #[serde(flatten)]
    settings: Settings,
    has_key: bool,
}

#[tauri::command]
fn list_projects(state: State<'_, Studio>) -> Result<Vec<ProjectCard>> {
    state.store.cards()
}

#[tauri::command]
fn open_project(state: State<'_, Studio>, project_id: String) -> Result<Project> {
    state.store.get(&project_id)
}

#[tauri::command]
fn create_project(state: State<'_, Studio>, input: ProjectInput) -> Result<Project> {
    let project = if input.demo {
        demo::project()?
    } else {
        Project::new(input)?
    };
    state.store.insert(&project)?;
    Ok(project)
}

fn provider(state: &Studio) -> Result<model::Model> {
    let _guard = state
        .settings_lock
        .lock()
        .map_err(|_| "暂时无法读取模型设置。")?;
    model::Model::new(state.store.settings()?, model::read_key()?)
}

#[tauri::command]
fn read_settings(state: State<'_, Studio>) -> Result<ModelSettings> {
    let _guard = state
        .settings_lock
        .lock()
        .map_err(|_| "暂时无法读取模型设置。")?;
    Ok(ModelSettings {
        settings: state.store.settings()?,
        has_key: model::read_key()?.is_some(),
    })
}

#[tauri::command]
fn write_settings(
    state: State<'_, Studio>,
    settings: Settings,
    key: Option<String>,
    clear_key: bool,
) -> Result<ModelSettings> {
    let _guard = state
        .settings_lock
        .lock()
        .map_err(|_| "暂时无法保存模型设置。")?;
    let saved_settings = state.store.settings()?;
    model::endpoint(&settings)?;
    let same_endpoint = model::same_endpoint(&settings.base_url, &saved_settings.base_url)?;
    let previous = model::read_key()?;
    let selected = if clear_key {
        None
    } else {
        key.or_else(|| previous.clone().filter(|_| same_endpoint))
    };
    let changed = selected != previous;
    if let Some(value) = selected.as_ref() {
        if value.len() > 2000 || value.trim().is_empty() {
            return Err("API 密钥格式无效。".into());
        }
    }
    if changed {
        model::save_key(selected.as_deref())?;
    }
    if let Err(error) = state.store.write_settings(&settings) {
        if changed {
            model::save_key(previous.as_deref())?;
        }
        return Err(error);
    }
    Ok(ModelSettings {
        settings,
        has_key: selected.is_some(),
    })
}

#[tauri::command]
async fn test_model(
    state: State<'_, Studio>,
    settings: Settings,
    key: Option<String>,
    clear_key: bool,
) -> Result<()> {
    let key = candidate_key(&state, &settings.base_url, key, clear_key)?;
    model::Model::new(settings, key)?.test().await
}

fn candidate_key(
    state: &Studio,
    base_url: &str,
    key: Option<String>,
    clear_key: bool,
) -> Result<Option<String>> {
    if clear_key {
        return Ok(None);
    }
    if let Some(value) = key {
        if value.len() > 2000 || value.trim().is_empty() || value.chars().any(char::is_control) {
            return Err("API 密钥格式无效。".into());
        }
        return Ok(Some(value));
    }
    let _guard = state
        .settings_lock
        .lock()
        .map_err(|_| "暂时无法读取模型设置。")?;
    if model::same_endpoint(base_url, &state.store.settings()?.base_url)? {
        model::read_key()
    } else {
        Ok(None)
    }
}

#[tauri::command]
async fn discover_models(
    state: State<'_, Studio>,
    base_url: String,
    key: Option<String>,
    clear_key: bool,
) -> Result<Vec<String>> {
    let key = candidate_key(&state, &base_url, key, clear_key)?;
    model::list_models(&base_url, key.as_deref()).await
}

#[tauri::command]
async fn propose_world(state: State<'_, Studio>, project_id: String) -> Result<World> {
    let project = state.store.get(&project_id)?;
    project.check_editable()?;
    if project.input.demo {
        return Ok(demo::world());
    }
    provider(&state)?.world(&project).await
}

#[tauri::command]
fn save_world(
    state: State<'_, Studio>,
    project_id: String,
    world: World,
    confirm: bool,
) -> Result<Project> {
    state.store.update(&project_id, |project| {
        project.save_world(world, confirm, "author")
    })
}

#[tauri::command]
async fn generate_plan(state: State<'_, Studio>, project_id: String) -> Result<Project> {
    let book = state.store.get(&project_id)?;
    book.check_editable()?;
    if !book.world_confirmed || !book.graph.nodes.is_empty() {
        return Err("确认世界观后，可为空白时间线起草全书主线。".into());
    }
    let graph = if book.input.demo {
        demo::graph()?
    } else {
        provider(&state)?.plan(&book).await?
    };
    state.store.update(&project_id, |project| {
        if project.revision != book.revision {
            return Err("作品已被修改，请重新起草时间线。".into());
        }
        let ids = graph.nodes.iter().map(|event| event.id.clone()).collect();
        project.record(Change::new(
            "ai",
            "plan",
            "起草全书时间线",
            String::new(),
            graph
                .nodes
                .iter()
                .map(|event| format!("{} · {}：{}", event.phase, event.title, event.summary))
                .collect::<Vec<_>>()
                .join("\n"),
            ids,
            None,
        ));
        project.graph = graph;
        project.chapter_plan_ready = false;
        Ok(())
    })
}

#[tauri::command]
async fn arrange_chapters(
    state: State<'_, Studio>,
    project_id: String,
    words: usize,
) -> Result<Project> {
    let book = state.store.get(&project_id)?;
    book.check_editable()?;
    if !(300..=6000).contains(&words) {
        return Err("建议章长需在 300–6000 字之间。".into());
    }
    if !book.world_confirmed || book.graph.main_path().is_empty() {
        return Err("请先在时间线上选出一条正文主线。".into());
    }
    let ends = if book.input.demo {
        demo::chapter_breaks(&book)
    } else if book.unassigned_timeline().is_empty() {
        Vec::new()
    } else {
        provider(&state)?.chapter_breaks(&book, words).await?
    };
    state.store.update(&project_id, |project| {
        if project.revision != book.revision {
            return Err("时间线已修改，请按新走向重新拆章。".into());
        }
        project.assign_chapters(&ends, words)
    })
}

#[tauri::command]
fn edit_graph(state: State<'_, Studio>, project_id: String, edit: GraphEdit) -> Result<Project> {
    state
        .store
        .update(&project_id, |project| project.edit_graph(edit))
}

#[tauri::command]
async fn suggest_events(
    state: State<'_, Studio>,
    project_id: String,
    from: String,
) -> Result<Vec<EventInput>> {
    let project = state.store.get(&project_id)?;
    project.check_editable()?;
    if !project.world_confirmed {
        return Err("请先确认世界观。".into());
    }
    let (title, phase) = if from == START {
        ("故事起点", "")
    } else {
        let node = project.graph.node(&from)?;
        (node.title.as_str(), node.phase.as_str())
    };
    if project.input.demo {
        return Ok(demo::suggestions(phase, title));
    }
    provider(&state)?.suggestions(&project, &from).await
}

fn require_run(project: &Project, run_id: &str) -> Result<()> {
    if project.job.run_id != run_id || !project.job.status.active() {
        return Err("当前写作任务已结束。".into());
    }
    Ok(())
}

async fn write_chapters(
    app: &AppHandle,
    project_id: &str,
    run_id: &str,
    model: Option<model::Model>,
) -> Result<()> {
    let state = app.state::<Studio>();
    loop {
        let snapshot = state.store.get(project_id)?;
        require_run(&snapshot, run_id)?;
        if snapshot.job.status == JobStatus::Pausing {
            state.store.update(project_id, |project| {
                require_run(project, run_id)?;
                project.job.status = JobStatus::Paused;
                project.job.message = "写作已暂停。".into();
                Ok(())
            })?;
            let _ = app.emit("project-progress", project_id);
            return Ok(());
        }
        let number = snapshot.job.next;
        let draft = if let Some(provider) = &model {
            provider.chapter(&snapshot, number).await?
        } else {
            tokio::time::sleep(Duration::from_millis(650)).await;
            demo::chapter(&snapshot, number)
        };
        let saved = state.store.update(project_id, |project| {
            require_run(project, run_id)?;
            project.commit_chapter(number, draft)?;
            project.job.next = project.next_chapter();
            if number == project.input.target_chapters {
                project.job.status = JobStatus::Complete;
                project.job.message = "全部章节已写完。".into();
                project.job.rewrite_from = None;
            } else if project.job.status == JobStatus::Pausing {
                project.job.status = JobStatus::Paused;
                project.job.message = format!("第 {number} 章已保存，写作已暂停。");
            } else {
                project.job.message = format!("正在写作和检查第 {} 章", project.job.next);
            }
            Ok(())
        })?;
        let _ = app.emit("project-progress", project_id);
        if !saved.job.status.active() {
            return Ok(());
        }
    }
}

#[tauri::command]
fn start_writing(
    app: AppHandle,
    state: State<'_, Studio>,
    project_id: String,
    confirm_from: Option<usize>,
) -> Result<Project> {
    let snapshot = state.store.get(&project_id)?;
    let model = if snapshot.input.demo {
        None
    } else {
        Some(provider(&state)?)
    };
    let run_id = id();
    let started = state.store.update(&project_id, |project| {
        project.check_editable()?;
        if !project.world_confirmed {
            return Err("请先确认世界观。".into());
        }
        if !project.chapter_plan_ready {
            return Err("请先从当前时间线拆出正文章节。".into());
        }
        project.graph.validate_plan(project.input.target_chapters)?;
        let next = project.next_chapter();
        if next > project.input.target_chapters {
            return Err("所有章节均已写完。".into());
        }
        if project.stale_from().is_some()
            && project.job.rewrite_from.is_none()
            && confirm_from != Some(next)
        {
            return Err(format!("请先确认从第 {next} 章开始重写。"));
        }
        project.job = Job {
            status: JobStatus::Running,
            next,
            message: format!("正在写作和检查第 {next} 章"),
            run_id: run_id.clone(),
            rewrite_from: project.job.rewrite_from.or(project.stale_from()),
        };
        Ok(())
    })?;
    tauri::async_runtime::spawn(async move {
        if let Err(error) = write_chapters(&app, &project_id, &run_id, model).await {
            let _ = app.state::<Studio>().store.update(&project_id, |project| {
                require_run(project, &run_id)?;
                project.job.status = JobStatus::Failed;
                project.job.message = error;
                Ok(())
            });
            let _ = app.emit("project-progress", &project_id);
        }
    });
    Ok(started)
}

#[tauri::command]
fn pause_writing(state: State<'_, Studio>, project_id: String) -> Result<Project> {
    state.store.update(&project_id, |project| {
        if project.job.status == JobStatus::Running {
            project.job.status = JobStatus::Pausing;
            project.job.message = "当前章节保存后暂停。".into();
        }
        Ok(())
    })
}

#[tauri::command]
async fn export_book(
    app: AppHandle,
    state: State<'_, Studio>,
    project_id: String,
    markdown: bool,
) -> Result<Option<String>> {
    let project = state.store.get(&project_id)?;
    let content = project.export(markdown)?;
    let extension = if markdown { "md" } else { "txt" };
    let title = project
        .input
        .title
        .replace(['<', '>', ':', '"', '/', '\\', '|', '?', '*'], "_");
    let selected = app
        .dialog()
        .file()
        .set_title("导出小说")
        .set_file_name(format!("{title}.{extension}"))
        .add_filter(
            if markdown { "Markdown" } else { "UTF-8 文本" },
            &[extension],
        )
        .blocking_save_file();
    let Some(selected) = selected else {
        return Ok(None);
    };
    let mut path = selected
        .into_path()
        .map_err(|_| "请选择一个本地文件位置。")?;
    if path.extension().is_none() {
        path.set_extension(extension);
    }
    std::fs::write(&path, content).map_err(|error| format!("保存导出文件失败：{error}"))?;
    Ok(Some(path.to_string_lossy().into_owned()))
}

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let directory = match std::env::var_os("LORECURRENT_DATA_DIR") {
                Some(path) => std::path::PathBuf::from(path),
                None => app.path().app_local_data_dir()?,
            };
            std::fs::create_dir_all(&directory)?;
            let lock = OpenOptions::new()
                .create(true)
                .truncate(false)
                .read(true)
                .write(true)
                .open(directory.join("studio.lock"))?;
            lock.try_lock()
                .map_err(|_| std::io::Error::other("序澜已经在运行。"))?;
            let store =
                Store::open(&directory.join("studio.sqlite3")).map_err(std::io::Error::other)?;
            app.manage(Studio {
                store,
                _lock: lock,
                settings_lock: Mutex::new(()),
                drafting: Mutex::new(std::collections::HashMap::new()),
            });
            let config = &app.config().app.windows[0];
            tauri::WebviewWindowBuilder::from_config(app, config)?.build()?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            list_projects,
            open_project,
            create_project,
            read_settings,
            write_settings,
            test_model,
            discover_models,
            propose_world,
            save_world,
            generate_plan,
            arrange_chapters,
            edit_graph,
            suggest_events,
            start_writing,
            pause_writing,
            export_book,
            workbench::load_workbench,
            workbench::save_workbench,
            workbench::generate_story,
            workbench::propose_bible,
            workbench::propose_phase_events,
            workbench::propose_chapters,
            workbench::expand_milestone,
            workbench::generate_manuscript,
            workbench::revise_passage,
            workbench::cancel_manuscript,
            workbench::review_manuscript,
            workbench::export_workbench
        ])
        .run(tauri::generate_context!())
        .expect("could not start Novel Studio");
}
