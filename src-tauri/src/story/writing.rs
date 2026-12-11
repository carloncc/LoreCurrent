use super::*;

impl Project {
    pub fn validate_draft(&self, number: usize, draft: &ChapterDraft) -> Result<()> {
        field(&draft.title, 150, "章节标题")?;
        field(&draft.summary, 3000, "章节摘要")?;
        if draft.paragraphs.is_empty()
            || draft.paragraphs.len() > 300
            || draft.paragraphs.iter().any(|p| p.trim().is_empty())
            || draft.paragraphs.iter().map(String::len).sum::<usize>() > 130_000
        {
            return Err("章节正文为空、含空段落或超出保存上限。".into());
        }
        if draft.events.len() > 100 {
            return Err("单章记录的事件过多。".into());
        }
        let planned: Vec<_> = self
            .graph
            .main_path()
            .into_iter()
            .filter(|node| node.chapter == number)
            .map(|node| node.id.as_str())
            .collect();
        let reported: Vec<_> = draft
            .events
            .iter()
            .filter_map(|event| event.planned_id.as_deref())
            .collect();
        if planned.is_empty() || planned != reported {
            return Err("事件回填遗漏了本章主线事件，或顺序与连线不一致。".into());
        }
        let mut previous = 0;
        for event in &draft.events {
            field(&event.title, 100, "事件标题")?;
            field(&event.summary, 3000, "事件描述")?;
            if event.paragraph < previous || event.paragraph >= draft.paragraphs.len() {
                return Err("事件出处超出正文范围，或段落顺序错误。".into());
            }
            previous = event.paragraph;
        }
        for items in [&draft.character_state, &draft.open_threads] {
            if items.len() > 40 || items.iter().any(|item| item.chars().count() > 600) {
                return Err("人物状态或伏笔超出单章的记录上限。".into());
            }
        }
        Ok(())
    }

    pub fn commit_chapter(&mut self, number: usize, draft: ChapterDraft) -> Result<()> {
        if number != self.next_chapter() || number > self.input.target_chapters {
            return Err("此章已提交，或当前进度已发生变化。".into());
        }
        self.validate_draft(number, &draft)?;
        let version = id();
        let path = self.graph.main_path();
        let mut previous = path
            .iter()
            .rev()
            .find(|event| event.chapter < number)
            .map_or(START.to_owned(), |event| event.id.clone());
        let successor = path
            .iter()
            .find(|event| event.chapter > number)
            .map(|event| event.id.clone());
        let mut graph = self.graph.clone();
        let mut changes = Vec::new();
        let mut phase = path
            .iter()
            .find(|event| event.chapter == number)
            .map_or(String::new(), |event| event.phase.clone());
        // Replace only the selected links across this chapter. Candidate routes remain available.
        for row in &draft.events {
            let evidence = Evidence {
                chapter: number,
                version: version.clone(),
                paragraph: row.paragraph,
                observed: row.summary.clone(),
            };
            let mut created = false;
            let event_id = match &row.planned_id {
                Some(planned) => {
                    phase = graph.node(planned)?.phase.clone();
                    planned.clone()
                }
                None => {
                    let id = id();
                    graph.nodes.push(Event {
                        id: id.clone(),
                        title: row.title.clone(),
                        summary: row.summary.clone(),
                        phase: phase.clone(),
                        story_time: String::new(),
                        chapter: number,
                        origin: "ai".into(),
                        position: None,
                        evidence: None,
                    });
                    created = true;
                    id
                }
            };
            link_written(&mut graph, &previous, &event_id);
            let event = graph
                .nodes
                .iter_mut()
                .find(|event| event.id == event_id)
                .ok_or("找不到本章计划事件。")?;
            let before = event
                .evidence
                .as_ref()
                .map(|old| format!("段落 {} · {}", old.paragraph + 1, old.observed))
                .unwrap_or_default();
            let after = format!(
                "第 {number} 章 · 段落 {}\n{}",
                row.paragraph + 1,
                row.summary
            );
            event.evidence = Some(evidence);
            changes.push(Change::new(
                "ai",
                if created { "discover" } else { "record" },
                event.title.clone(),
                before,
                after,
                vec![event_id.clone()],
                None,
            ));
            previous = event_id;
        }
        if let Some(successor) = successor {
            link_written(&mut graph, &previous, &successor);
        }
        let chapter_version = ChapterVersion {
            id: version,
            at: now(),
            title: draft.title,
            paragraphs: draft.paragraphs,
            summary: draft.summary,
            character_state: draft.character_state,
            open_threads: draft.open_threads,
        };
        self.graph = graph;
        self.history.extend(changes);
        if let Some(chapter) = self
            .chapters
            .iter_mut()
            .find(|chapter| chapter.number == number)
        {
            chapter.versions.push(chapter_version);
            chapter.stale = false;
        } else {
            self.chapters.push(Chapter {
                number,
                stale: false,
                versions: vec![chapter_version],
            });
        }
        Ok(())
    }
}

fn link_written(graph: &mut Graph, from: &str, to: &str) {
    let mut found = false;
    // Superseded selected links are replaced. Existing candidates stay intact.
    graph
        .edges
        .retain(|edge| edge.from != from || !edge.selected || edge.to == to);
    for edge in graph
        .edges
        .iter_mut()
        .filter(|edge| edge.from == from && edge.to == to)
    {
        edge.selected = true;
        found = true;
    }
    if !found {
        graph.edges.push(Edge {
            from: from.into(),
            to: to.into(),
            selected: true,
        });
    }
}
