use super::*;

fn sample() -> Project {
    let mut project = Project::new(ProjectInput {
        title: "Test".into(),
        premise: "Premise".into(),
        genre: "Mystery".into(),
        target_chapters: 3,
        chapter_words: 600,
        demo: true,
    })
    .unwrap();
    project.world_confirmed = true;
    for number in 1..=3 {
        let from = project
            .graph
            .main_path()
            .last()
            .map_or(START.to_string(), |node| node.id.clone());
        project
            .edit_graph(GraphEdit::Add {
                from,
                event: EventInput {
                    title: format!("Beat {number}"),
                    summary: "A choice".into(),
                    ..EventInput::default()
                },
                position: None,
                insert_on_main: false,
            })
            .unwrap();
    }
    project
}

fn break_after_each_event(project: &mut Project) {
    let ends: Vec<_> = project
        .unassigned_timeline()
        .into_iter()
        .map(|event| event.id.clone())
        .collect();
    project.assign_chapters(&ends, 600).unwrap();
}

#[test]
fn timeline_is_authored_before_chapters_and_chapters_take_variable_events() {
    let mut project = sample();
    assert_eq!(project.input.target_chapters, 0);
    assert!(project
        .graph
        .main_path()
        .iter()
        .all(|event| event.chapter == 0));
    let ids: Vec<_> = project
        .graph
        .main_path()
        .iter()
        .map(|event| event.id.clone())
        .collect();
    assert!(project.assign_chapters(&[ids[1].clone()], 800).is_err());
    assert!(!project.chapter_plan_ready);
    project
        .assign_chapters(&[ids[1].clone(), ids[2].clone()], 800)
        .unwrap();
    assert_eq!(project.input.target_chapters, 2);
    assert_eq!(
        project
            .graph
            .main_path()
            .iter()
            .map(|event| event.chapter)
            .collect::<Vec<_>>(),
        vec![1, 1, 2]
    );
}

fn draft(project: &Project, number: usize) -> ChapterDraft {
    ChapterDraft {
        title: format!("Chapter {number}"),
        paragraphs: vec!["First paragraph".into(), "Second paragraph".into()],
        summary: "A choice is made".into(),
        character_state: vec!["Has a key".into()],
        open_threads: vec!["What does it open?".into()],
        events: project
            .graph
            .main_path()
            .into_iter()
            .filter(|event| event.chapter == number)
            .map(|event| ObservedEvent {
                planned_id: Some(event.id.clone()),
                title: event.title.clone(),
                summary: event.summary.clone(),
                paragraph: 0,
            })
            .collect(),
    }
}

#[test]
fn rejects_cycles_and_only_affects_written_main_path() {
    let mut project = sample();
    break_after_each_event(&mut project);
    let path: Vec<_> = project
        .graph
        .main_path()
        .into_iter()
        .map(|event| event.id.clone())
        .collect();
    assert!(project
        .edit_graph(GraphEdit::Connect {
            from: path[0].clone(),
            to: path[0].clone()
        })
        .is_err());
    for number in 1..=3 {
        project
            .commit_chapter(number, draft(&project, number))
            .unwrap();
    }
    project
        .edit_graph(GraphEdit::Add {
            from: path[0].clone(),
            event: EventInput {
                title: "Other route".into(),
                summary: "Hide the key".into(),
                ..EventInput::default()
            },
            position: None,
            insert_on_main: false,
        })
        .unwrap();
    let candidate = project.graph.nodes.last().unwrap().id.clone();
    assert_eq!(project.stale_from(), None);
    project
        .edit_graph(GraphEdit::Connect {
            from: candidate.clone(),
            to: path[2].clone(),
        })
        .unwrap();
    project
        .edit_graph(GraphEdit::Select {
            from: path[0].clone(),
            to: candidate,
        })
        .unwrap();
    assert_eq!(project.stale_from(), Some(2));
    assert!(!project.chapter_plan_ready);
    assert_eq!(project.chapters[1].versions.len(), 1);
    assert!(!project.export(false).unwrap().contains("Chapter 2"));
    break_after_each_event(&mut project);
    project.commit_chapter(2, draft(&project, 2)).unwrap();
    assert_eq!(project.chapters[1].versions.len(), 2);
    assert_eq!(project.next_chapter(), 3);
}

#[test]
fn chapter_commit_rejects_partial_report_and_inserts_new_event_with_evidence() {
    let mut project = sample();
    break_after_each_event(&mut project);
    let mut invalid = draft(&project, 1);
    invalid.events[0].paragraph = invalid.paragraphs.len();
    assert!(project.commit_chapter(1, invalid).is_err());
    assert!(project.chapters.is_empty());
    let mut valid = draft(&project, 1);
    valid.events.push(ObservedEvent {
        planned_id: None,
        title: "Lost the key".into(),
        summary: "The key sinks".into(),
        paragraph: 1,
    });
    project.commit_chapter(1, valid).unwrap();
    let path = project.graph.main_path();
    assert_eq!(path[1].title, "Lost the key");
    assert_eq!(path[1].evidence.as_ref().unwrap().paragraph, 1);
    assert_eq!(
        path[1].evidence.as_ref().unwrap().version,
        project.chapters[0].versions[0].id
    );
    assert_eq!(path[2].chapter, 2);
    assert!(project.commit_chapter(1, draft(&project, 1)).is_err());
}
