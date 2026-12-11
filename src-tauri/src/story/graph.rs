use super::*;
use std::collections::HashMap;

fn event_label(event: &Event) -> String {
    [
        &event.phase,
        &event.story_time,
        &event.title,
        &event.summary,
    ]
    .into_iter()
    .filter(|value| !value.is_empty())
    .map(String::as_str)
    .collect::<Vec<_>>()
    .join("\n")
}

impl Graph {
    pub fn node(&self, id: &str) -> Result<&Event> {
        self.nodes
            .iter()
            .find(|node| node.id == id)
            .ok_or_else(|| "找不到这个事件。".into())
    }

    pub fn main_path(&self) -> Vec<&Event> {
        let chosen: HashMap<_, _> = self
            .edges
            .iter()
            .filter(|edge| edge.selected)
            .map(|edge| (edge.from.as_str(), edge.to.as_str()))
            .collect();
        let nodes: HashMap<_, _> = self
            .nodes
            .iter()
            .map(|node| (node.id.as_str(), node))
            .collect();
        let mut path = Vec::new();
        let mut source = START;
        while let Some(target) = chosen.get(source) {
            let Some(event) = nodes.get(target) else {
                break;
            };
            if path.len() == self.nodes.len() {
                break;
            }
            path.push(*event);
            source = &event.id;
        }
        path
    }

    fn reaches(&self, from: &str, target: &str) -> bool {
        let mut visited = HashSet::new();
        let mut remaining = vec![from];
        while let Some(node) = remaining.pop() {
            if node == target {
                return true;
            }
            if visited.insert(node) {
                remaining.extend(
                    self.edges
                        .iter()
                        .filter(|edge| edge.from == node)
                        .map(|edge| edge.to.as_str()),
                );
            }
        }
        false
    }

    pub fn connect(&mut self, from: &str, to: &str) -> Result<()> {
        if self.reaches(to, from) {
            return Err("这条连线会让事件形成循环。".into());
        }
        if from != START {
            self.node(from)?;
        }
        self.node(to)?;
        if self
            .edges
            .iter()
            .any(|edge| edge.from == from && edge.to == to)
        {
            return Err("这两个事件已经连在一起。".into());
        }
        let selected = !self
            .edges
            .iter()
            .any(|edge| edge.from == from && edge.selected);
        self.edges.push(Edge {
            from: from.into(),
            to: to.into(),
            selected,
        });
        Ok(())
    }

    pub fn add(
        &mut self,
        from: &str,
        input: EventInput,
        origin: &str,
        position: Option<Position>,
    ) -> Result<String> {
        let id = id();
        self.nodes.push(Event {
            id: id.clone(),
            title: input.title,
            summary: input.summary,
            phase: input.phase,
            story_time: input.story_time,
            chapter: 0,
            origin: origin.into(),
            position,
            evidence: None,
        });
        if let Err(error) = self.connect(from, &id) {
            self.nodes.pop();
            return Err(error);
        }
        Ok(id)
    }

    pub fn validate_plan(&self, chapters: usize) -> Result<()> {
        let mut previous = 0;
        for event in self.main_path() {
            if event.chapter == 0 || event.chapter < previous || event.chapter > previous + 1 {
                return Err("章节安排与当前时间线不一致，请重新拆章。".into());
            }
            previous = event.chapter;
        }
        if previous == 0 || previous != chapters {
            return Err("请先根据时间线安排章节。".into());
        }
        Ok(())
    }

    fn edge_label(&self, from: &str, to: &str) -> Result<String> {
        let source = if from == START {
            "故事起点"
        } else {
            &self.node(from)?.title
        };
        Ok(format!("{source} → {}", self.node(to)?.title))
    }

    fn select(&mut self, from: &str, to: &str) -> Result<()> {
        if !self
            .edges
            .iter()
            .any(|edge| edge.from == from && edge.to == to)
        {
            return Err("找不到这条连线。".into());
        }
        for edge in self.edges.iter_mut().filter(|edge| edge.from == from) {
            edge.selected = edge.to == to;
        }
        Ok(())
    }

    fn update(&mut self, id: &str, event: EventInput) -> Result<()> {
        let node = self
            .nodes
            .iter_mut()
            .find(|node| node.id == id)
            .ok_or("找不到这个事件。")?;
        node.title = event.title;
        node.summary = event.summary;
        node.phase = event.phase;
        node.story_time = event.story_time;
        Ok(())
    }

    pub fn remove_edge(&mut self, from: &str, to: &str) -> Result<()> {
        let index = self
            .edges
            .iter()
            .position(|edge| edge.from == from && edge.to == to)
            .ok_or("找不到这条连线。")?;
        self.edges.remove(index);
        Ok(())
    }
}

pub fn validate_event(event: &EventInput) -> Result<()> {
    field(&event.title, 100, "事件标题")?;
    field(&event.summary, 3000, "事件描述")?;
    if event.phase.chars().count() > 60 || event.story_time.chars().count() > 80 {
        return Err("剧情阶段最多 60 字，故事时间最多 80 字。".into());
    }
    Ok(())
}

impl Project {
    pub fn edit_graph(&mut self, edit: GraphEdit) -> Result<()> {
        self.check_editable()?;
        if !self.world_confirmed {
            return Err("请先确认世界观。".into());
        }
        if let GraphEdit::Move { id, position } = edit {
            if !position.x.is_finite() || !position.y.is_finite() {
                return Err("无效的画布位置。".into());
            }
            self.graph
                .nodes
                .iter_mut()
                .find(|event| event.id == id)
                .ok_or("找不到这个事件。")?
                .position = Some(position);
            return Ok(());
        }
        let mut graph = self.graph.clone();
        let (action, label, before, after, event_ids) = match edit {
            GraphEdit::Add {
                from,
                event,
                position,
                insert_on_main,
            } => {
                validate_event(&event)?;
                let successor = graph
                    .edges
                    .iter()
                    .find(|edge| edge.from == from && edge.selected)
                    .map(|edge| edge.to.clone());
                let id = graph.add(&from, event, "author", position)?;
                let event = graph.node(&id)?;
                let title = event.title.clone();
                let description = event_label(event);
                if let Some(next) = successor.filter(|_| insert_on_main) {
                    let before = graph.edge_label(&from, &next)?;
                    graph.connect(&id, &next)?;
                    graph.select(&from, &id)?;
                    let after = format!(
                        "{description}\n{}\n{}",
                        graph.edge_label(&from, &id)?,
                        graph.edge_label(&id, &next)?
                    );
                    ("insert", title, before, after, vec![from, id, next])
                } else {
                    ("add", title, String::new(), description, vec![from, id])
                }
            }
            GraphEdit::Update { id, event } => {
                validate_event(&event)?;
                let before = event_label(graph.node(&id)?);
                graph.update(&id, event)?;
                let after = event_label(graph.node(&id)?);
                if before == after {
                    return Ok(());
                }
                (
                    "edit",
                    graph.node(&id)?.title.clone(),
                    before,
                    after,
                    vec![id],
                )
            }
            GraphEdit::Connect { from, to } => {
                let label = graph.edge_label(&from, &to)?;
                graph.connect(&from, &to)?;
                (
                    "connect",
                    label.clone(),
                    String::new(),
                    label,
                    vec![from, to],
                )
            }
            GraphEdit::Select { from, to } => {
                let previous = graph
                    .edges
                    .iter()
                    .find(|edge| edge.from == from && edge.selected)
                    .map(|edge| edge.to.clone());
                if previous.as_deref() == Some(&to) {
                    return Ok(());
                }
                let before = previous
                    .as_ref()
                    .map(|target| graph.edge_label(&from, target))
                    .transpose()?
                    .unwrap_or_default();
                let after = graph.edge_label(&from, &to)?;
                graph.select(&from, &to)?;
                let ids = [Some(from), previous, Some(to)]
                    .into_iter()
                    .flatten()
                    .collect();
                ("select", after.clone(), before, after, ids)
            }
            GraphEdit::RemoveEdge { from, to } => {
                let label = graph.edge_label(&from, &to)?;
                graph.remove_edge(&from, &to)?;
                (
                    "disconnect",
                    label.clone(),
                    label,
                    String::new(),
                    vec![from, to],
                )
            }
            GraphEdit::RemoveEvent { id } => {
                let node = graph.node(&id)?;
                let label = node.title.clone();
                let mut before = event_label(node);
                let mut ids = vec![id.clone()];
                for edge in graph
                    .edges
                    .iter()
                    .filter(|edge| edge.from == id || edge.to == id)
                {
                    before.push_str(&format!("\n{}", graph.edge_label(&edge.from, &edge.to)?));
                    ids.push(if edge.to == id {
                        edge.from.clone()
                    } else {
                        edge.to.clone()
                    });
                }
                graph.nodes.retain(|node| node.id != id);
                graph.edges.retain(|edge| edge.from != id && edge.to != id);
                ("remove", label, before, String::new(), ids)
            }
            GraphEdit::Move { .. } => unreachable!(),
        };
        let old = self.graph.main_path();
        let new = graph.main_path();
        let offset = old
            .iter()
            .zip(&new)
            .take_while(|(left, right)| {
                left.id == right.id
                    && left.title == right.title
                    && left.summary == right.summary
                    && left.phase == right.phase
                    && left.story_time == right.story_time
            })
            .count();
        let changed = offset != old.len() || offset != new.len();
        let affected = old
            .get(offset)
            .into_iter()
            .chain(new.get(offset))
            .map(|event| event.chapter)
            .filter(|number| *number > 0)
            .min()
            .filter(|from| {
                self.chapters
                    .last()
                    .is_some_and(|chapter| chapter.number >= *from)
            });
        self.graph = graph;
        if changed {
            self.invalidate_chapter_plan(affected);
        }
        self.record(Change::new(
            "author", action, label, before, after, event_ids, affected,
        ));
        Ok(())
    }
}
