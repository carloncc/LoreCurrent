use super::*;
use std::collections::HashMap;

impl Project {
    pub fn invalidate_chapter_plan(&mut self, affected: Option<usize>) {
        self.chapter_plan_ready = false;
        self.mark_stale(affected);
        let first_unwritten = self.next_chapter();
        for event in &mut self.graph.nodes {
            if event.chapter >= first_unwritten {
                event.chapter = 0;
            }
        }
        self.job = Job {
            next: first_unwritten,
            ..Job::default()
        };
    }

    pub fn unassigned_timeline(&self) -> Vec<&Event> {
        let start = self.next_chapter();
        self.graph
            .main_path()
            .into_iter()
            .filter(|event| event.chapter == 0 || event.chapter >= start)
            .collect()
    }

    pub fn assign_chapters(&mut self, ends: &[String], words: usize) -> Result<()> {
        self.check_editable()?;
        if !(300..=6000).contains(&words) {
            return Err("建议章长需在 300–6000 字之间。".into());
        }
        if !self.world_confirmed || self.graph.main_path().is_empty() {
            return Err("请先在时间线上选出一条正文主线。".into());
        }
        let start = self.next_chapter();
        let events = self.unassigned_timeline();
        let mut sizes = ends.iter();
        let mut end = sizes.next();
        let mut chapter = start;
        let mut assignments = HashMap::new();
        for event in events {
            if end.is_none() {
                return Err("拆章结果遗漏了主线事件。".into());
            }
            assignments.insert(event.id.clone(), chapter);
            if end == Some(&event.id) {
                chapter += 1;
                end = sizes.next();
            }
        }
        if end.is_some() {
            return Err("拆章结果未按主线顺序覆盖每个事件。".into());
        }
        let mut graph = self.graph.clone();
        for event in &mut graph.nodes {
            if let Some(&number) = assignments.get(&event.id) {
                event.chapter = number;
            } else if event.chapter >= start {
                event.chapter = 0;
            }
        }
        graph.validate_plan(chapter - 1)?;
        self.graph = graph;
        self.input.target_chapters = chapter - 1;
        self.input.chapter_words = words;
        self.chapter_plan_ready = true;
        self.job = Job {
            next: start,
            ..Job::default()
        };
        let layout = self
            .graph
            .main_path()
            .iter()
            .filter(|event| event.chapter >= start)
            .map(|event| format!("第 {} 章 · {}", event.chapter, event.title))
            .collect::<Vec<_>>()
            .join("\n");
        self.record(Change::new(
            "ai",
            "chapterLayout",
            "根据时间线安排章节",
            String::new(),
            layout,
            ends.to_vec(),
            self.stale_from(),
        ));
        Ok(())
    }
}
