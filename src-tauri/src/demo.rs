use crate::story::*;

const BEATS: &[(usize, &str, &str, &str)] = &[
    (1, "午夜第十三响", "修钟匠林未在废弃钟楼听见第十三声钟响，广场上的居民同时忘记了昨天。", "第十三声钟响的时候，林未正在给一块停了二十年的怀表上弦。他等齿轮落下，却先听见窗外的水声。广场干着，卖花人把一束早已枯萎的铃兰递给客人，说昨天订的花今天才到。客人问，昨天是哪一天。卖花人愣了一下，低头去看账本，那里只剩一行湿透的纸。"),
    (1, "逆走的怀表", "林未发现怀表开始倒走，表盖里刻着姐姐林澄留下的警告。", "柜台上的怀表忽然走了。秒针倒退一格，又退一格，细小的机械声盖过了窗外的人声。林未掀开表盖，指甲碰到以前从未摸过的刻痕。四个字，是姐姐写票据时惯用的小楷：别对时间。林澄失踪那天，惟一留下的东西就是这块表。"),
    (2, "潮汐地库", "林未循着表针进入潮汐地库，找到用骨瓷瓶封存的昨日记忆。", "钟楼地下的台阶只在退潮时露出来。林未沿着墙上新鲜的水线下去，每走一级，表针便往回跳一次。地库里没有箱子，只有一层层骨瓷瓶。离他最近的那一只上写着卖花人的名字，瓶身暖得像有人刚松开手。"),
    (2, "守潮人的证词", "守潮人阿徊承认钟楼在用居民的记忆延缓海水，并交给林未写有林澄名字的潮账。", "阿徊坐在最后一排架子旁，没有点灯。他把潮账推过来，说这座城很久以前就该沉了。最初他们只取一首童谣，后来是一次晚饭、半个夏天。林未翻到最后，看见姐姐的名字被划过两遍。他问她是不是还活着。阿徊说，我只负责记账。"),
    (3, "钟摆之间", "林未在第二次第十三响前卡住钟摆，为城里争取时间，并找到了林澄留在钟里的声音。", "钟摆越过他耳边，带起的风掀了怀表的盖。林未把修表刀楔进齿轮，刀柄烫得他握不住。钟声迟了一息。正是那一息里，他听见姐姐叫他小未。她的声音从铜壁内侧传来，像小时候隔着门嘱咐他锁好窗。"),
    (3, "归还昨天", "林未放出被封存的记忆，城里人记起昨日，一起撤往高地。钟楼随涨潮沉下。", "他们把瓶子逐一捧到台阶上。有人想起晚归的女儿，有人想起一把忘了带走的伞，卖花人终于记起是谁订的铃兰。海水漫上广场之前，林未听见有人敲开了通向高地的门。后来整座钟楼沉了下去。怀表仍旧走着，这一次，秒针朝前。"),
];

pub fn project() -> Result<Project> {
    let mut project = Project::new(ProjectInput {
        title: "回潮钟楼".into(), genre: "幻想悬疑".into(),
        premise: "一座靠记忆延缓涨潮的港口里，修钟匠在午夜听见第十三声钟响，发现失踪的姐姐曾给他留下一块倒走的怀表。".into(),
        target_chapters: 0, chapter_words: 1200, demo: true,
    })?;
    project.save_world(world(), false, "ai")?;
    Ok(project)
}

pub fn world() -> World {
    World {
        setting: "退潮时显露石阶的港城白汀。全城只有旧钟楼掌握潮汐，街坊却以为它只是报时。故事始于一场异常干燥的午夜。".into(),
        rules: "钟楼借走一段记忆，就能把下一次大潮延后。借走的记忆封在骨瓷瓶里，打开瓶子便会归还。第十三响表示新一轮借取开始。".into(),
        characters: "林未：修钟匠，想弄清姐姐失踪的原因。\n林澄：记录潮账的前任守潮人，曾试图停止借取。\n阿徊：现任守潮人，熟知规则，选择优先保住港城。".into(),
        conflict: "林未必须在下一次钟响前决定：用又一轮遗忘保住港城，还是让大家记起过去、共同承担涨潮的后果。".into(),
        perspective: "以林未的第三人称限知视角书写。气氛克制，悬念由具体物件与人物选择推进。".into(),
    }
}

pub fn graph() -> Result<Graph> {
    let mut graph = Graph::default();
    let mut path = vec![START.to_owned()];
    let timeline_labels = [
        ("白汀异响", "午夜"),
        ("白汀异响", "钟响之后"),
        ("追查潮账", "第一次退潮"),
        ("追查潮账", "地库相遇"),
        ("追查潮账", "第二次钟响之前"),
        ("归还昨日", "涨潮时"),
    ];
    for (&(_, title, summary, _), (phase, time)) in BEATS.iter().zip(timeline_labels) {
        path.push(graph.add(
            path.last().unwrap(),
            EventInput {
                title: title.into(),
                summary: summary.into(),
                phase: phase.into(),
                story_time: time.into(),
            },
            "plan",
            None,
        )?);
    }
    for (from, to, phase, title, summary) in [
        (
            1,
            3,
            "白汀异响",
            "追随失忆的信差",
            "林未跟踪反复敲同一扇门的信差，从他的邮袋里找到潮汐地库的地址。",
        ),
        (
            3,
            5,
            "追查潮账",
            "从潮账找破绽",
            "林未避开阿徊，从潮账每一页相同的签名推断林澄留在钟楼里。",
        ),
    ] {
        let branch = graph.add(
            &path[from],
            EventInput {
                title: title.into(),
                summary: summary.into(),
                phase: phase.into(),
                story_time: String::new(),
            },
            "plan",
            None,
        )?;
        graph.connect(&branch, &path[to])?;
    }
    Ok(graph)
}

pub fn chapter_breaks(project: &Project) -> Vec<String> {
    let path = project.unassigned_timeline();
    path.iter()
        .enumerate()
        .filter(|(index, event)| {
            path.get(index + 1)
                .is_none_or(|next| event.phase != next.phase)
        })
        .map(|(_, event)| event.id.clone())
        .collect()
}

pub fn suggestions(phase: &str, previous: &str) -> Vec<EventInput> {
    vec![
        EventInput { title: "迟到的证人".into(), summary: format!("「{previous}」发生后，林未找到一位记得钟响的人。对方交出一张旧潮汐表，却故意隐瞒自己在现场。"), phase:phase.into(), ..EventInput::default() },
        EventInput { title: "空瓶上的名字".into(), summary: format!("「{previous}」让林未改变了计划。他沿着水迹找到自己的标记瓶，发现瓶子早已是空的。"), phase:phase.into(), ..EventInput::default() },
    ]
}

pub fn chapter(project: &Project, number: usize) -> ChapterDraft {
    let mut paragraphs = Vec::new();
    let mut events = Vec::new();
    for node in project
        .graph
        .main_path()
        .into_iter()
        .filter(|node| node.chapter == number)
    {
        let paragraph = paragraphs.len();
        let text = BEATS.iter().find(|(_, title, summary, _)| node.title == *title && node.summary == *summary)
            .map_or_else(|| format!("{}\n林未站了一会儿，听见远处传来沉重的钟声。他记住了刚才的每一个细节。等海水漫过下一级石阶，再要回头就来不及了。", node.summary), |(_, _, _, prose)| (*prose).to_owned());
        paragraphs.push(text);
        events.push(ObservedEvent {
            planned_id: Some(node.id.clone()),
            title: node.title.clone(),
            summary: node.summary.clone(),
            paragraph,
        });
        if number == 1
            && node.title == "逆走的怀表"
            && !project
                .graph
                .nodes
                .iter()
                .any(|event| event.title == "柜台上的铜屑")
        {
            paragraphs.push("表壳落下一点蓝绿的铜屑。林未用一张空白收条包住它，塞进外套内袋。隔着一层布，他仍能闻见浅浅的咸味。".into());
            events.push(ObservedEvent {
                planned_id: None,
                title: "柜台上的铜屑".into(),
                summary: "林未收起从旧怀表掉落的蓝绿色铜屑。".into(),
                paragraph: paragraphs.len() - 1,
            });
        }
    }
    let title = events
        .first()
        .map_or("潮声".into(), |event| event.title.clone());
    let summary = events
        .iter()
        .map(|event| event.summary.as_str())
        .collect::<Vec<_>>()
        .join(" ");
    ChapterDraft {
        title,
        paragraphs,
        summary,
        events,
        character_state: vec![match number {
            1 => "林未持有林澄留下的倒走怀表。",
            2 => "林未得知钟楼借取记忆的代价。",
            _ => "港城居民已知记忆与大潮的真相。",
        }
        .into()],
        open_threads: if number < 3 {
            vec!["林澄的去向和钟楼的关系还待揭晓。".into()]
        } else {
            Vec::new()
        },
    }
}
