(() => {
  "use strict";

  const $ = (selector, parent = document) => parent.querySelector(selector);
  const html = (value) => String(value ?? "").replace(/[&<>"'\p{Script=Han}]/gu, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char] ?? `&#${char.codePointAt(0)};`);
  const uid = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const S = globalThis.loreStory;
  const locale = globalThis.loreLocale;
  const interfaceLanguage = () => state.settings.locale ?? locale.detect();
  const t = (label) => locale.translate(label, interfaceLanguage());
  const local = (zh, en) => interfaceLanguage() === "en" ? en : zh;
  const letterCount = (value, language = project()?.language) => {
    const text = String(value ?? "");
    return language === "en" ? [...text.matchAll(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu)].length : [...text.replace(/\s/g, "")].length;
  };
  const formatCount = (value) => value.toLocaleString(interfaceLanguage());
  const now = () => new Date().toISOString();
  const dateText = (date) => new Date(date).toLocaleString(interfaceLanguage(), { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  const native = globalThis.loreCurrentNative;
  const asset = globalThis.loreCurrentAssets ?? ((name) => "./assets/sky-blue/" + name);
  const types = ["转折", "伏笔", "回收", "铺垫"];
  const timelinePhases = [
    { id: "opening", title: "开端 · 雨夜开门" },
    { id: "middle", title: "中段 · 地图的代价" },
    { id: "ending", title: "终局 · 留下坐标" },
  ];
  const starterText = "雨落下之前，临港的钟楼还稳稳立在市政地图中央。\n\n闻遥是在第三遍核对基准点时发现错误的。两条平行街道之间理应只隔着一面防潮墙，墨线却在纸上分开，腾出三毫米宽的缝隙。她把尺子横过来，又量了一次。\n\n缝里有一条街。\n\n她合上地图，听见窗外第七声钟响。沿着窗台往下看，防潮墙的位置多了一排陌生的路灯。最远的一盏还没有亮，灯下站着一个提伞的人。";
  const samplePromotion = "纪舟把新的铜牌推到闻遥面前，说：「从今晚起，你就是测绘局的高级地图师。」";
  const storage = native ? "lorecurrent-desktop-recovery-v1" : "lorecurrent-local-prototype-v1";

  function sampleProject(id = "rain-city-demo") {
    return {
      id, title: "雨城残图", genre: "奇幻悬疑", demo: true, scenario: "rain-city",
      premise: "一座城市只在雨夜出现，而唯一见过它的人是一位地图师。",
      brief: "地图师闻遥试图证明雨夜之城的存在，却发现她每画下一条街，现实中就会消失一个路标。",
      setting: "故事发生在临港城。旧城沿雨线重叠于现世，干燥的白昼里，所有入口都藏在无名小巷。",
      rules: "雨夜第七声钟响后，旧城入口开启。每描绘一处旧城坐标，现实中的一处对应地标就会从公共记录中消失。雨停后，未完成的地图只保留一条路。",
      roles: "闻遥 · 市政地图师，习惯用坐标解决不确定性。\n纪舟 · 钟楼看守，坚持让旧城留在雨里。\n阿檐 · 旧城引路人，只记得画在地图上的事。",
      phases: timelinePhases.map((phase) => ({ ...phase })),
      events: [
        ["opening", 1, "首次见到雨夜之城", "转折", "主线", "", "闻遥在例行测绘中第一次看见雨城的街灯。"],
        ["opening", 2, "钟楼从地图上消失", "伏笔", "主线", "e1", "新画下的旧街坐标让现实中的钟楼失去公共记录。"],
        ["opening", 4, "遇见引路人阿檐", "铺垫", "主线", "e2", "阿檐准确说出闻遥尚未画下的街名。"],
        ["middle", 7, "地图会交换地标", "转折", "主线", "e2", "闻遥验证了地图交换规则；临港城失去旧渡口。"],
        ["middle", 11, "藏起第二份地图", "铺垫", "主线", "e4", "纪舟把对照图藏入钟楼基座，两份图开始指向不同的城。"],
        ["middle", 14, "旧城引路人失踪", "转折", "主线", "e5", "阿檐的名字被从两份地图上抹去。"],
        ["middle", 15, "让钟楼看守背叛闻遥", "转折", "候选", "e5", "可选分支：纪舟故意送出错误地图，保护现实中的住户。"],
        ["ending", 21, "雨停前归还旧渡口", "回收", "主线", "e6", "闻遥用最后一个可替换的坐标归还现实中的旧渡口。"],
        ["ending", 25, "留下两城共有的路", "回收", "主线", "e8", "她放弃证明整座城，保留一条两城都认得的路。"],
      ].map(([phase, day, title, type, track, cause, summary], i) => ({ id: "e" + (i + 1), phase, day, title, type, track, cause, summary })),
      chapters: [
        { id: "c1", title: "消失的钟楼", eventIds: ["e2", "e1"], body: starterText, reviewed: false },
        { id: "c2", title: "雨里的第一张图", eventIds: ["e3", "e4"], body: "", reviewed: false },
        { id: "c3", title: "第二份地图", eventIds: ["e5", "e6"], body: "", reviewed: false },
        { id: "c4", title: "雨停之前", eventIds: ["e8", "e9"], body: "", reviewed: false },
      ],
      queue: [], versions: [
        { id: "v1", chapterId: "c1", chapterTitle: "消失的钟楼", body: starterText, label: "初稿", date: now() },
      ],
      updated: now(),
    };
  }

  function fromPremise(premise, language) {
    if (language !== "en" && premise.includes("雨夜") && premise.includes("地图师")) {
      const draft = sampleProject(uid());
      draft.premise = premise;
      return draft;
    }
    const english = language === "en";
    const firstClause = premise.split(/[,!.，。！、；\n]/)[0].trim();
    const title = firstClause && Array.from(firstClause).length <= (english ? 55 : 12) ? firstClause : english ? "Untitled Novel" : "未命名小说";
    const phases = [
      { id: "opening", title: "开端 · 打破常态" },
      { id: "middle", title: "中段 · 冲突升级" },
      { id: "ending", title: "终局 · 面对代价" },
    ];
    const events = [
      { id: "e1", phase: "opening", day: 1, title: "导火事件", type: "转折", track: "主线", cause: "", summary: "确定哪个变化会迫使主角采取行动。" },
      { id: "e2", phase: "middle", day: 10, title: "关键抉择", type: "转折", track: "主线", cause: "", summary: "给主角两个有代价的选项，确定改变局势的选择。" },
      { id: "e3", phase: "ending", day: 20, title: "冲突收束", type: "回收", track: "主线", cause: "", summary: "回收一处能回应开端的伏笔，并写明结局造成的新常态。" },
    ];
    if (english) {
      ["Opening", "Escalation", "Resolution"].forEach((title, index) => { phases[index].title = title; });
      [["Inciting incident", "Decide what forces the protagonist to act."], ["Pivotal choice", "Give the protagonist two choices with real costs."],
        ["Resolution", "Pay off an early clue and establish the new normal."]].forEach(([title, summary], index) => Object.assign(events[index], { title, summary }));
    }
    return { id: uid(), title, premise, genre: "", brief: premise, offline: true, language,
      setting: english ? "Define the era, main locations, and the ordinary world at the start." : "标明故事发生的时代、主要地点，以及故事开始前的日常秩序。",
      rules: english ? "Describe the rule most central to the plot, when it applies, and the price of breaking it." : "写明最影响剧情的一条规则，它的适用条件与违反它的代价。",
      roles: english ? "Protagonist · immediate goal and deeper motive\nKey relationship · who helps or stands in the way" : "主角 · 眼前的目标与内在动机\n关键关系 · 谁会阻碍或帮助主角",
      phases, events,
      chapters: [{ id: uid(), title: english ? "Opening" : "开篇", eventIds: ["e1"], body: "", reviewed: false }],
      versions: [], queue: [], updated: now(),
    };
  }

  function readStorage() {
    try {
      const raw = JSON.parse(localStorage.getItem(storage) ?? "null");
      if (Array.isArray(raw?.projects) && raw.projects.length && raw.settings) return raw;
    } catch { /* The prototype also runs in browsers that block file storage. */ }
    return { projects: [sampleProject()], active: "rain-city-demo", settings: { words: 3200, tone: "节奏克制，具体可感", motion: true } };
  }

  let state = readStorage();
  const project = () => state.projects.find((entry) => entry.id === state.active) ?? state.projects[0];
  let route = "home";
  let editingSetup = false;
  let selectedEvent = "";
  let editingEvent = "";
  let selectedChapter = "";
  let timelinePhase = "all";
  let timelineTrack = "all";
  let eventQuery = "";
  let chapterQuery = "";
  let chapterFilter = "all";
  let noticeTimer;
  let storageWarning = false;
  let saveTimer;
  let savePending = false;
  let writeQueue = Promise.resolve();
  let modelConfigured = false;
  let checkingReview = false;
  let splittingChapters = false;
  let chapterProposal = null;
  let importOffer = null;
  let scheduledTask = null;
  let bibleKind = "character";
  let bibleSelected = "";
  let bibleQuery = "";
  let bibleArchived = false;
  let bibleEditing = false;
  let dirtyForm = "";
  let bibleBusy = false;
  let bibleOffer = null;
  let branchOffer = null;
  let eventOpening = null;
  let edgeKind = "route";
  let canvasCleanup;
  let canvasFocus = "";
  let phaseOffer = null;
  let phaseBusy = false;
  let passageOffer = null;
  const viewports = new Map();

  const start = $("#start");
  const studio = $("#studio");
  const view = $("#work-view");
  const workflow = $("#workflow");
  const dialog = $("#studio-dialog");
  const composer = $("#composer");
  const idea = $("#idea");
  const generate = $("#generate");
  const status = $("#composer-status");
  const offlineStart = $('[data-action="offline-start"]');
  const motion = $("#motion-toggle");
  const settingFields = ["title", "genre", "brief", "setting", "rules", "roles"];

  const paths = {
    plus: '<path d="M8 3v10M3 8h10"/>',
    arrow: '<path d="M3 8h10M9 4l4 4-4 4"/>',
    overview: '<rect x="2.5" y="2.5" width="4" height="4" rx=".7"/><rect x="9.5" y="2.5" width="4" height="4" rx=".7"/><rect x="2.5" y="9.5" width="4" height="4" rx=".7"/><rect x="9.5" y="9.5" width="4" height="4" rx=".7"/>',
    library: '<path d="M2 4.5h4l1.5 1.4H14v6.7H2z"/>',
    book: '<path d="M8 4.8C6.5 3.5 4.6 3.5 2 3.8v8.1c2.6-.3 4.5-.3 6 1 1.5-1.3 3.4-1.3 6-1V3.8c-2.6-.3-4.5-.3-6 1v8.1"/>',
    setup: '<rect x="3" y="2.7" width="10" height="10.8" rx="1.1"/><path d="M5.6 6.2h4.8m-4.8 3.2h4.8"/>',
    timeline: '<path d="M5 2v12M5 5h6M5 8h8M5 11h5"/><path d="M2 5h.1M2 8h.1M2 11h.1"/>',
    chapters: '<path d="M4 4h10M4 8h10M4 12h10M1.8 4h.1M1.8 8h.1M1.8 12h.1"/>',
    queue: '<circle cx="8" cy="8" r="5.5"/><path d="M8 5v3l2 1"/>',
    editor: '<path d="m10 4 2 2M3 13l2.8-.6 7.1-7.1a1.4 1.4 0 0 0-2-2l-7.1 7.1z"/>',
    versions: '<path d="M3 8a5 5 0 1 1 1.6 3.7M3 4.8V8h3.2M8 5.3V8l1.8 1.2"/>',
    settings: '<path d="M3 4h10M3 8h10M3 12h10"/><path d="M6 2.7v2.6M10 6.7v2.6M7 10.7v2.6"/>',
    up: '<path d="M8 13V3M4.5 6.5 8 3l3.5 3.5"/>',
    down: '<path d="M8 3v10m-3.5-3.5L8 13l3.5-3.5"/>',
  };
  const icon = (name) => `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] ?? ""}</svg>`;
  const creationViews = [["setup", "故事设定"], ["bible", "设定库"], ["timeline", "整书时间线"], ["chapters", "章节编排"], ["editor", "正文与审阅"]];
  const sectionArtwork = {
    library: "story-settings",
    overview: "story-overview",
    setup: "story-settings",
    bible: "story-settings",
    timeline: "whole-book-timeline",
    chapters: "chapter-sequence",
    editor: "manuscript-review",
    queue: "generation-queue",
    versions: "manuscript-export",
    settings: "studio-preferences",
  };
  const artwork = (name) => `<img src="${html(asset(name + ".png"))}" width="192" height="192" alt="" decoding="async">`;
  const utilityViews = [["overview", "作品总览"], ["queue", "生成任务"], ["versions", "版本与导出"], ["settings", "工作台设置"]];
  const statusLabel = { queued: "排队中", running: "生成中", done: "已完成", stopped: "已取消", failed: "失败" };
  const chip = (label, tone = "") => `<span class="chip ${tone}">${html(label)}</span>`;
  const uiChip = (label, tone) => chip(t(label), tone);
  const nav = (to, name, style = "", symbol = "") => `<button type="button" class="tool ${style}" data-route="${to}">${symbol ? icon(symbol) : ""}${t(name)}</button>`;
  const action = (key, name, { style = "", id = "", symbol = "", label = "", disabled = false } = {}) =>
    `<button type="button" class="tool ${style}" data-action="${key}" data-id="${html(id)}"${label ? ` aria-label="${html(t(label))}"` : ""}${disabled ? " disabled" : ""}>${symbol ? icon(symbol) : ""}${t(name)}</button>`;
  const option = (value, label, current) => `<option value="${html(value)}"${value === current ? " selected" : ""}>${html(label)}</option>`;
  const textField = (name, label, value, { tall = false, required = false, multiline = false } = {}) =>
    `<label class="field"><span>${t(label)}</span>${multiline
      ? `<textarea name="${name}"${tall ? ' class="tall"' : ""}${required ? " required" : ""}>${html(value)}</textarea>`
      : `<input name="${name}" value="${html(value)}"${required ? " required" : ""}>`}</label>`;
  const selectField = (name, label, items) => `<label class="field"><span>${t(label)}</span><select name="${name}">${items}</select></label>`;
  const submit = (label, form = "") => `<button type="submit" class="tool primary"${form ? ` form="${form}"` : ""}>${t(label)}</button>`;
  const empty = (message) => `<p class="empty">${html(t(message))}</p>`;
  const getEvent = (p, id) => p.events.find((entry) => entry.id === id);
  const getChapter = (p, id) => p.chapters.find((entry) => entry.id === id);
  const chapterWords = (p) => p.chapterWords || state.settings.words;
  const lengthUnit = (p) => p.language === "en" ? local("词", "words") : local("字", "characters");
  const countText = (count, unit) => formatCount(count) + (unit ? " " + unit : "");
  const phaseName = (p, id) => p.phases.find((entry) => entry.id === id)?.title ?? "未分阶段";
  const orderedEvents = (p) => [...p.events].sort((a, b) =>
    p.phases.findIndex((phase) => phase.id === a.phase) - p.phases.findIndex((phase) => phase.id === b.phase) || a.day - b.day);
  const dayText = (day) => local(`第 ${String(day).padStart(2, "0")} 日`, `Day ${formatCount(day)}`);

  function notify(message) {
    const box = $("#studio-notice");
    clearTimeout(noticeTimer);
    box.hidden = false;
    box.textContent = t(message);
    noticeTimer = setTimeout(() => { box.hidden = true; }, 2800);
  }

  function persist(edited) {
    if (edited) edited.updated = now();
    state.savedAt = Math.max(Date.now(), (state.savedAt || 0) + 1);
    try { localStorage.setItem(storage, JSON.stringify(state)); }
    catch {
      if (!native && !storageWarning) {
        storageWarning = true;
        notify("浏览器未允许文件存储。关闭页面前，可以在「版本与导出」保存作品。");
      }
    }
    if (native) {
      savePending = true;
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => {
        void flushWorkspace().catch(() => notify("本地数据库保存失败。请稍后重试或导出备份。"));
      }, 250);
    }
  }

  function flushWorkspace() {
    clearTimeout(saveTimer);
    if (!native || !savePending) return writeQueue;
    const workspace = structuredClone(state);
    savePending = false;
    writeQueue = writeQueue.catch(() => {}).then(() => native.invoke("save_workbench", { workspace })).catch((error) => {
      savePending = true;
      throw error;
    });
    return writeQueue;
  }

  async function loadWorkspace() {
    const { workspace, legacy } = await native.invoke("load_workbench");
    const useRecovery = Number(state.savedAt || 0) > Number(workspace?.savedAt || 0);
    if (workspace && !useRecovery) state = workspace;
    if (!workspace) {
      const known = new Set(state.projects.map((entry) => entry.id));
      state.projects.push(...native.importLegacyProjects(legacy).filter((entry) => !known.has(entry.id)));
    }
    const needsMigration = state.projects.some((item) => !item.graph || !item.bible || !item.language);
    state.projects.forEach(S.normalize);
    if (needsMigration || useRecovery || !workspace) {
      persist();
      await flushWorkspace();
    }
  }

  function setMotion() {
    $("#ambient").toggleAttribute("data-paused", !state.settings.motion);
    motion.setAttribute("aria-pressed", String(state.settings.motion));
    motion.title = t(state.settings.motion ? "暂停背景动效" : "播放背景动效");
  }

  function head(title, description, actions = "", crumb = "") {
    const sectionMark = sectionArtwork[route];
    return `<header class="page-head">
      <div class="page-identity">
        ${sectionMark ? `<span class="section-mark">${artwork(sectionMark)}</span>` : ""}
        <div>${crumb ? `<p class="crumb">${html(t(crumb))}</p>` : ""}<h1 tabindex="-1">${html(title === project()?.title ? title : t(title))}</h1><p class="subtitle">${html(t(description))}</p></div>
      </div>
      ${actions ? `<div class="toolbar"><span id="unsaved-note" class="hint" role="status" hidden>${t("有未保存的编辑")}</span>${actions}</div>` : ""}
    </header>`;
  }

  function openProject(id, destination = "overview") {
    if (!confirmDiscardEdits()) return;
    state.active = id;
    selectedEvent = "";
    editingEvent = "";
    selectedChapter = "";
    timelinePhase = "all";
    timelineTrack = "all";
    eventQuery = "";
    chapterQuery = "";
    chapterFilter = "all";
    bibleSelected = "";
    bibleQuery = "";
    persist();
    navigate(destination);
  }

  function navigate(next) {
    if (!confirmDiscardEdits()) return false;
    clearTimeout(noticeTimer);
    $("#studio-notice").hidden = true;
    route = next;
    bibleEditing = false;
    editingSetup = false;
    editingEvent = "";
    start.hidden = next !== "home";
    studio.hidden = next === "home";
    document.body.toggleAttribute("data-studio", next !== "home");
    render();
    window.scrollTo(0, 0);
    if (next !== "home") $("h1", view)?.focus({ preventScroll: true });
    return true;
  }

  function render() {
    if (dirtyForm) return;
    canvasCleanup?.();
    canvasCleanup = undefined;
    const p = project();
    if (route === "home") return;
    const shelf = route === "library";
    studio.toggleAttribute("data-shelf", shelf);
    workflow.hidden = shelf;
    if (!shelf) {
      const currentUtility = utilityViews.find(([id]) => id === route)?.[0] ?? "";
      workflow.innerHTML = `<div class="workflow-story">
        <span class="workflow-book">${icon("book")}</span><strong title="${html(p.title)}">${html(p.title)}</strong>
      </div><div class="workflow-tabs">${creationViews.map(([id, title]) =>
        `<button type="button" class="nav-item" data-route="${id}"${id === route ? ' aria-current="page"' : ""}>${icon(id === "bible" ? "book" : id)}${t(title)}</button>`,
      ).join("")}</div><select id="workflow-tools" class="tool" aria-label="${t("更多工具")}">
        ${option("", t("更多工具"), currentUtility)}
        ${utilityViews.map(([id, title]) => option(id, t(title), currentUtility)).join("")}
      </select>`;
    }
    const scrollRegions = route === "timeline" ? [".phase-tabs", ".phase-grid"] :
      route === "editor" ? [".editor-tabs"] : route === "chapters" ? [".chapter-outline .status-list"] : [];
    const scrollPositions = scrollRegions.map((selector) => {
      const region = $(selector, view);
      return { selector, left: region?.scrollLeft, top: region?.scrollTop, filter: region?.dataset.filter };
    });
    const screens = { library, overview, setup, bible, timeline, chapters, queue, editor, versions, settings };
    view.innerHTML = localizeView(screens[route](p));
    if (route === "timeline" && $("#story-canvas", view)) mountStoryCanvas(p);
    if (route === "editor") {
      const box = $("#chapter-body", view);
      if (box) box.value = getChapter(p, box.dataset.chapter)?.body ?? "";
    }
    for (const { selector, left, top, filter } of scrollPositions) {
      const region = $(selector, view);
      if (region && region.dataset.filter === filter && (left || top)) region.scrollTo(left, top);
    }
  }

  const localizeView = (source) => locale.markup(source, interfaceLanguage());

  function localizeShell() {
    document.documentElement.lang = interfaceLanguage();
    document.title = local("序澜 · LoreCurrent", "LoreCurrent");
    locale.existing($(".window-bar"), interfaceLanguage());
    locale.existing(start, interfaceLanguage());
    locale.existing(workflow, interfaceLanguage(), false);
    $("#interface-language").value = interfaceLanguage();
    setMotion();
  }

  function library() {
    const sorted = [...state.projects].sort((a, b) => b.updated.localeCompare(a.updated));
    return head("作品库", "从已有作品继续，或写下一段新灵感。",
      action("import-project", "导入作品") + action("home", "新建作品", { style: "primary", symbol: "plus" }))
      + `<section class="library-shelf" aria-label="最近编辑的作品">
        <div class="shelf-heading"><h2>最近编辑</h2><p class="hint">${sorted.length} 部作品</p></div>
        <div class="project-grid">${sorted.map((p, index) =>
          `<button type="button" class="project-open" data-action="open-project" data-id="${html(p.id)}">
            <span class="project-jacket" data-cover="${index % 3}"><span class="jacket-book">${artwork(sectionArtwork.setup)}</span></span>
            <span class="project-description">
              ${p.genre ? `<span class="project-genre">${chip(p.genre)}</span>` : ""}
              <span class="project-title"><strong>${html(p.title)}</strong></span>
              <span class="project-premise muted">${html(p.brief || p.premise)}</span>
              <span class="hint">${p.chapters.length} 章 · ${dateText(p.updated)}</span>
              <span class="project-continue">继续创作 ${icon("arrow")}</span>
            </span>
          </button>`).join("")}</div>
      </section>`;
  }

  function overview(p) {
    const main = p.events.filter((event) => event.track === "主线").length;
    const notes = p.chapters.reduce((total, entry) => total + letterCount(entry.body), 0);
    const pending = p.queue.filter((row) => row.status === "queued" || row.status === "running").length;
    const finished = p.chapters.filter((chapter) => chapter.reviewed).length;
    const metric = (title, count, symbol) => `<div class="metric"><dt>${icon(symbol)}${t(title)}</dt><dd>${count}</dd></div>`;
    return head(p.title, "查看全书创作进度和下一步。", nav("timeline", "打开整书时间线", "primary", "arrow"), "作品总览")
      + `<div class="overview-grid">
        <section class="card overview-lead">
          <div>${chip(p.genre || t("题材待定"))}<h2>作品简报</h2><p>${html(p.brief)}</p></div>
          <div>${nav("setup", "编辑简报与设定", "", "setup")}</div>
        </section>
        <section class="card progress-card"><h2>创作进度</h2>
          <div class="progress-caption"><strong>${finished} / ${p.chapters.length} 章已审阅</strong></div>
          <progress value="${finished}" max="${p.chapters.length || 1}" aria-label="已审阅章节"></progress>
          <dl class="metrics">${metric("主线事件", formatCount(main), "timeline")}${metric("规划章节", formatCount(p.chapters.length), "chapters")}${metric("正文字符", countText(notes, lengthUnit(p)), "editor")}${metric("运行中", formatCount(pending), "queue")}</dl>
        </section>
        ${p.targetLength ? `<section class="card pad">
          <h2>${t("篇幅规划")}</h2><dl class="metrics">
            ${metric("全书目标", countText(p.targetLength, lengthUnit(p)), "book")}
            ${metric("预计章节数", formatCount(Math.ceil(p.targetLength / chapterWords(p))), "chapters")}
            ${metric("每章目标", countText(chapterWords(p), lengthUnit(p)), "editor")}
            ${metric("篇幅进度", new Intl.NumberFormat(interfaceLanguage(), { style: "percent", maximumFractionDigits: 1 }).format(notes / p.targetLength), "overview")}
          </dl>
          <p class="hint">${t("预计章节数按目标篇幅计算，主线事件数由整书时间线决定。")}</p>
        </section>` : ""}
        <section class="card"><div class="card-title"><h2>故事阶段</h2>${nav("timeline", "查看时间线", "compact")}</div><div class="status-list">
            ${p.phases.map((phase) => `<div class="item-line"><strong>${html(phase.title)}</strong><span class="hint">${p.events.filter((item) => item.phase === phase.id && item.track === "主线").length} 个主线事件</span></div>`).join("")}
          </div></section>
          <section class="card"><div class="card-title"><h2>章节进度</h2>${nav("chapters", "打开编排", "compact")}</div><div class="status-list">
            ${p.chapters.slice(0, 4).map((chapter, i) => `<div class="item-line"><strong>${i + 1}. ${html(chapter.title)}</strong>${uiChip(chapter.reviewed ? "已审阅" : chapter.stale ? "待复核" : chapter.body ? "有正文" : "待生成", chapter.reviewed ? "done" : "")}</div>`).join("") || empty("还没有章节。")}
          </div></section>
      </div>`;
  }

  function setup(p) {
    const actions = editingSetup
      ? action("cancel-setup", "取消", { style: "quiet" }) + submit("保存设定", "story-settings")
      : nav("bible", "打开设定库", "", "book") + action("edit-setup", "编辑设定", { style: "primary", symbol: "editor" });
    return head("故事设定", "作品简报、世界规则和关键角色。", actions)
      + `<div class="setup-layout">
        ${editingSetup ? setupFields(p) : setupDraft(p)}
        <aside class="card setup-context" aria-label="创作记录">
          <div class="card-title"><h2>创作记录</h2>${uiChip("本地草案")}</div>
          <div class="context-notes">
            <h3>原始灵感</h3><blockquote>${html(p.premise)}</blockquote>
            <h3>故事结构</h3><p class="hint">${p.phases.length} 个故事阶段 · ${p.events.length} 个时间线事件</p>
            ${selectField("project-language", "写作语言", languageChoices(p.language))}
      ${nav("timeline", "查看整书时间线", "", "arrow")}
          </div>
        </aside>
      </div>`;
  }

  function setupDraft(p) {
    return `<article class="card setup-draft">
      <section class="draft-brief">
        <div class="draft-heading"><h2>作品简报</h2>${p.genre ? chip(p.genre) : ""}</div>
        <p class="draft-title">${html(p.title)}</p>
        <p class="draft-text">${html(p.brief)}</p>
      </section>
      <section class="draft-world">
        <h2>世界与角色</h2>
        <div class="draft-world-grid">
          <section><h3>时空与地点</h3><p class="draft-text">${html(p.setting || t("待补充"))}</p></section>
          <section><h3>世界规则与代价</h3><p class="draft-text">${html(p.rules || t("待补充"))}</p></section>
          <section><h3>关键角色与关系</h3><p class="draft-text">${html(p.roles || t("待补充"))}</p></section>
        </div>
      </section>
    </article>`;
  }

  function setupFields(p) {
    return `<form id="story-settings" class="card setup-content" data-form="settings-world">
      <section class="setup-section"><header><h2>作品简报</h2><p class="hint">定下作品名称、题材和冲突。</p></header><div class="stack">
        <div class="field-row">${textField("title", "作品名", p.title, { required: true })}${textField("genre", "题材与基调", p.genre)}</div>
        ${textField("brief", "一句话简介与主要冲突", p.brief, { multiline: true, tall: true, required: true })}
        <div class="field-row">
          <label class="field"><span>${t("全书目标（选填）")} · ${lengthUnit(p)}</span><input name="targetLength" type="number" min="200" max="20000000" value="${html(p.targetLength)}"></label>
          <label class="field"><span>${t("作品单章目标（选填）")} · ${lengthUnit(p)}</span><input name="chapterWords" type="number" min="200" max="20000" value="${html(p.chapterWords)}" placeholder="${state.settings.words}"></label>
        </div>
      </div></section>
      <section class="setup-section"><header><h2>世界与角色</h2><p class="hint">明确影响剧情的规则和人物关系。</p></header><div class="stack">
        <div class="field-row">${textField("setting", "时空与地点", p.setting, { multiline: true })}
        ${textField("rules", "世界规则与代价", p.rules, { multiline: true })}</div>
        ${textField("roles", "关键角色与关系", p.roles, { multiline: true, tall: true })}
      </div></section>
    </form>`;
  }

  const categoryName = (kind) => local(S.categories[kind][0], S.categories[kind][1]);
  const fieldName = (kind, field) => {
    const [zh, en] = S.categories[kind][2][field].split("|");
    return local(zh, en);
  };
  const languageChoices = (current) => option("zh-CN", "简体中文", current) + option("en", "English", current);
  const referenceLink = (actionKey, id, title) => `<button class="reference-link" type="button" data-action="${actionKey}" data-id="${html(id)}">${html(title)}${icon("arrow")}</button>`;
  const bibleLink = (item) => referenceLink("open-bible", item.id, item.name);
  const linkedNames = (p, keys) => keys.map((key) => S.entry(p, key)).filter(Boolean).map(bibleLink).join("");
  const bibleMatch = (entry) => {
    const query = bibleQuery.trim().toLowerCase();
    return entry.kind === bibleKind && (bibleArchived || !entry.archived) &&
      (!query || [entry.name, entry.summary, ...Object.values(entry.fields)].join(" ").toLowerCase().includes(query));
  };

  function setDirtyForm(name = "") {
    dirtyForm = name;
    const note = $("#unsaved-note", view);
    if (note) note.hidden = !name;
  }

  function confirmDiscardEdits() {
    if (dirtyForm && !globalThis.confirm(t("有未保存的编辑。要放弃并继续吗？"))) return false;
    setDirtyForm();
    return true;
  }

  function bibleList(entries) {
    return entries.map((entry) => `<button type="button" class="bible-row" data-action="bible-select" data-id="${html(entry.id)}"${bibleSelected === entry.id ? ' aria-current="true"' : ""}>
      <span class="bible-row-mark">${icon(entry.kind === "scene" ? "timeline" : "book")}</span>
      <span><strong>${html(entry.name)}</strong><small>${html(entry.summary)}</small></span>
      ${entry.archived ? chip(t("已归档")) : icon("arrow")}</button>`).join("") || empty("没有符合条件的设定。");
  }

  function bible(p) {
    const entries = p.bible.entries.filter(bibleMatch);
    const active = S.entry(p, bibleSelected);
    return head("设定库", "管理角色、世界与剧情场景，并查看它们在全书中的引用。",
      action("new-bible", "新建设定", { style: "primary", symbol: "plus" }), "故事设定")
      + `<div class="bible-tabs" role="group" aria-label="${t("设定类型")}">${Object.keys(S.categories).map((kind) => `<button class="tool" type="button" data-action="bible-kind" data-id="${kind}" aria-pressed="${bibleKind === kind}">${categoryName(kind)}<span>${formatCount(p.bible.entries.filter((entry) => entry.kind === kind && !entry.archived).length)}</span></button>`).join("")}</div>
      <div class="bible-layout">
        <section class="card bible-catalog">
          <div class="card-title"><h2>${categoryName(bibleKind)}</h2></div>
          <input class="bible-search" type="search" value="${html(bibleQuery)}" aria-label="${t("搜索设定")}" placeholder="${t("搜索设定")}">
          <div class="bible-toolbar toolbar">
            ${action("generate-bible", bibleBusy ? "生成中" : "AI 草案", { id: bibleKind, disabled: bibleBusy })}
            ${!p.bible.entries.length ? action("generate-bible", "提取旧设定", { id: "all", disabled: bibleBusy }) : ""}
            <label class="inline-check"><input id="bible-archived" type="checkbox"${bibleArchived ? " checked" : ""}> ${t("显示已归档")}</label>
          </div>
          <div id="bible-list">${bibleList(entries)}</div>
        </section>
        <section class="card bible-detail" aria-label="${t("设定详情")}">
          ${bibleEditing ? bibleForm(p, active) : active ? bibleReading(p, active) : empty("选择左侧条目以查看设定，或新建一张设定卡。")}
        </section>
      </div>`;
  }

  function bibleForm(p, active) {
    const kind = active?.kind ?? bibleKind;
    const fields = Object.keys(S.categories[kind][2]);
    return `<h2>${active ? t("编辑设定") : t("新建设定")} · ${categoryName(kind)}</h2>
      <form class="stack" data-form="bible-entry" data-id="${html(active?.id)}">
        ${textField("name", "名称", active?.name, { required: true })}
        ${textField("summary", "简介", active?.summary, { multiline: true })}
        <div class="bible-fields">${fields.map((field) => {
          const choices = p.bible.entries.filter((entry) => entry.id !== active?.id && linkTypesForField(field, entry, active));
          return `<div>${textField("field-" + field, fieldName(kind, field), active?.fields[field], { multiline: true })}
            ${choices.length ? `<details class="bible-link-picker"${active?.links[field]?.length ? " open" : ""}><summary>${t("关联设定")}</summary>
              ${choices.map((item) => `<label class="inline-check"><input type="checkbox" name="link-${field}" value="${html(item.id)}"${active?.links[field]?.includes(item.id) ? " checked" : ""}> ${html(item.name)}</label>`).join("")}</details>` : ""}</div>`;
        }).join("")}</div>
        ${kind === "scene" ? `<div class="bible-fields">
          ${selectField("eventId", "关联事件", option("", t("未关联"), active?.eventId) + orderedEvents(p).map((event) => option(event.id, event.title, active?.eventId)).join(""))}
          ${selectField("chapterId", "关联章节", option("", t("未关联"), active?.chapterId) + p.chapters.map((chapter) => option(chapter.id, chapter.title, active?.chapterId)).join(""))}</div>` : ""}
        <div class="toolbar">${submit("保存设定")}${action("cancel-bible", "取消", { style: "quiet" })}</div>
      </form>`;
  }

  function linkTypesForField(field, item, active) {
    return S.linkKinds[field]?.includes(item.kind) && (!item.archived || active?.links[field]?.includes(item.id));
  }

  function bibleReading(p, item) {
    const uses = S.associations(p, item.id);
    const usedChapters = p.chapters.filter((chapter) => uses.chapters.includes(chapter) ||
      chapter.eventIds.some((key) => uses.events.some((event) => event.id === key)));
    const history = p.bible.changes.filter((change) => change.entryId === item.id).slice().reverse();
    const active = new Set(S.mainPath(p));
    const known = Object.keys(S.categories[item.kind][2]).filter((field) => item.fields[field] || item.links[field]?.length);
    return `<div class="card-title"><div><p class="hint">${categoryName(item.kind)}${item.archived ? " · " + t("已归档") : ""}</p><h2>${html(item.name)}</h2></div>
      <div class="toolbar">${action("edit-bible", "编辑", { symbol: "editor" })}${action("archive-bible", item.archived ? "恢复归档" : "归档", { id: item.id, style: "quiet" })}</div></div>
      ${item.summary ? `<p class="bible-summary">${html(item.summary)}</p>` : ""}
      <dl class="bible-facts">${known.map((field) => `<div><dt>${fieldName(item.kind, field)}</dt><dd>${html(item.fields[field])}${linkedNames(p, item.links[field] ?? [])}</dd></div>`).join("")}</dl>
      <h3>${t("引用位置")}</h3>
      ${uses.entries.length || uses.events.length || usedChapters.length ? `<div class="bible-uses">${uses.entries.map(bibleLink).join("")}${uses.events.map((event) => referenceLink("open-event", event.id, event.title)).join("")}${usedChapters.map((chapter) => referenceLink("open-reference-chapter", chapter.id, chapter.title)).join("")}</div>` : empty("暂无引用。")}
      ${history.length ? `<h3>${t("正史变更记录")}</h3><div class="canon-history">${history.map((change) =>
        `<article><strong>${fieldName(item.kind, change.field)}</strong> ${uiChip(!S.hasEvidence(p, change) ? "证据已变动" : active.has(change.eventId) ? "主线生效" : "分支记录")}
          <p>${html(change.before || "—")} → ${html(change.after)}</p><blockquote>${html(change.quote)}</blockquote>
          <small>${dateText(change.date)} · ${html(getChapter(p, change.chapterId)?.title)} · ${html(getEvent(p, change.eventId)?.title)}</small></article>`).join("")}</div>` : ""}`;
  }

  async function proposeBible(p, kind) {
    if (bibleBusy || !confirmDiscardEdits()) return;
    if (!native || !modelConfigured) return notify("请在模型设置中配置 AI 服务后再生成。");
    bibleBusy = true;
    bibleEditing = false;
    render();
    try {
      const context = { language: p.language, premise: p.premise, brief: p.brief, setting: p.setting, rules: p.rules, roles: p.roles,
        existing: p.bible.entries.map(({ id, kind, name }) => ({ id, kind, name })) };
      const records = await native.invoke("propose_bible", { context, kind });
      if (project() !== p || route !== "bible") return;
      const candidates = S.materialize(records.filter((record) => kind === "all" || record.kind === kind), p.bible.entries).entries;
      if (!candidates.length) return notify("AI 没有返回新的有效设定。");
      bibleOffer = { projectId: p.id, candidates };
      showDialog("审核 AI 设定草案", `<form class="stack" data-form="bible-proposal"><p class="hint">${t("选择要加入设定库的条目。")}</p>
        ${candidates.map((entry) => `<label class="bible-proposal"><input type="checkbox" name="entry" value="${html(entry.id)}" checked><span><strong>${html(entry.name)}</strong> · ${categoryName(entry.kind)}
          <small>${html(entry.summary)}</small>${Object.entries(entry.fields).map(([key, v]) => `<small>${fieldName(entry.kind, key)} · ${html(v)}</small>`).join("")}</span></label>`).join("")}
        <div class="toolbar">${submit("添加所选设定")}</div></form>`);
    } catch (error) { notify(displayError(error)); }
    finally {
      bibleBusy = false;
      if (route === "bible" && !bibleEditing) render();
    }
  }

  function timelineActions(mode) {
    return (globalThis.loreCurrentCanvas ? action("timeline-mode", mode === "list" ? "切换画布" : "切换列表", { id: mode === "list" ? "canvas" : "list" }) : "")
      + action("propose-phase", "补充阶段事件", { disabled: phaseBusy })
      + action("new-event", "添加事件", { style: "primary", symbol: "plus" });
  }

  function timelineCanvas(p) {
    const active = getEvent(p, selectedEvent) ?? getEvent(p, S.mainPath(p)[0]) ?? orderedEvents(p)[0];
    if (active) selectedEvent = active.id;
    return head("整书时间线", "拖动事件整理全书结构，连接故事路线或直接因果。", timelineActions("canvas")) + timelineSearch(p)
      + `<div class="timeline-layout graph-layout">
        <section class="card canvas-board">
          <div class="canvas-toolbar">
            <div class="track-switch" role="group" aria-label="${t("连接类型")}">${[["route", "故事路线"], ["cause", "直接因果"]].map(([id, label]) =>
              `<button type="button" data-action="graph-kind" data-id="${id}" aria-pressed="${id === edgeKind}">${t(label)}</button>`).join("")}</div>
            <span class="hint">${t(edgeKind === "route" ? "实线为主线，虚线为候选。" : "紫色连线表示直接因果。")}</span>
            <select class="tool compact" id="canvas-phase" aria-label="${t("定位阶段")}">
              ${option("", t("定位阶段"), "") + p.phases.map((phase) => option(phase.id, phase.title)).join("")}
            </select>
            ${action("manage-phases", "管理阶段", { style: "compact quiet" })}
          </div>
          <div id="story-canvas"></div>
          <p class="hint canvas-hint">${t("从节点右侧拖到另一节点以连接，拖到空白处新建后续事件。")}</p>
        </section>
        <aside class="card event-inspector" aria-label="${t("事件详情")}" data-mode="${active && editingEvent === active.id ? "edit" : "read"}">
          ${active ? (editingEvent === active.id ? eventDetails(p, active) : eventReading(p, active)) : empty("添加一个事件后即可查看它的时间与因果。")}
        </aside>
      </div>`;
  }

  const graphError = (error) => ({
    missing: "连接端点无效。", self: "事件不能连接到自身。", duplicate: "这条连接已存在。",
    cycle: "这条连接会形成循环。", backward: "连接不能逆着故事时间。", stale: "证据或设定已变动，请重新核对。",
    inactive: "此事件不在当前主线上。", invalid: "找不到可更新的设定字段。",
    phase: "故事日序超出该阶段与相邻阶段的时间范围。", candidate: "从候选事件创建的后续事件应先保存为候选。",
  })[error] ?? "操作失败，请重试。";

  function mountStoryCanvas(p) {
    const main = S.mainPath(p);
    const chronological = orderedEvents(p);
    const nodes = [{ id: S.ROOT, type: "root", position: { x: 24, y: 90 }, draggable: false, selectable: false, data: { title: t("故事起点") } }];
    for (const [index, item] of chronological.entries()) {
      const rank = main.indexOf(item.id);
      const position = p.graph.positions[item.id] ?? { x: 214 + (rank < 0 ? index : rank) * 242, y: rank < 0 ? 245 + (index % 3) * 120 : 48 };
      nodes.push({ id: item.id, type: "event", position: { ...position }, data: {
        title: item.title, summary: item.summary, main: rank >= 0, current: selectedEvent === item.id,
        meta: dayText(item.day) + " · " + phaseName(p, item.phase),
      } });
    }
    const mainSet = new Set(main);
    const edges = p.graph.edges.filter((edge) => edge.kind === edgeKind).map((edge) => {
      const primary = edge.selected && (edge.from === S.ROOT || mainSet.has(edge.from)) && mainSet.has(edge.to);
      const color = edge.kind === "cause" ? "#7857ba" : primary ? "#227be0" : "#6b91b4";
      return { id: edge.id, source: edge.from, target: edge.to, type: "smoothstep", interactionWidth: 22,
        style: { stroke: color, strokeWidth: primary ? 2.8 : 2.1, strokeDasharray: edge.kind === "route" && !primary ? "6 5" : undefined } };
    });
    const focus = canvasFocus;
    canvasFocus = "";
    canvasCleanup = globalThis.loreCurrentCanvas($("#story-canvas", view), {
      nodes, edges, kind: edgeKind, viewport: viewports.get(p.id), focus,
      labels: { canvas: t("整书时间线"), fit: t("适应画布"), zoomIn: t("放大"), zoomOut: t("缩小") },
      onViewport: (viewport) => viewports.set(p.id, { ...viewport }),
      onPick: (key) => {
        if (!confirmDiscardEdits()) return;
        selectedEvent = key;
        editingEvent = "";
        render();
      },
      onLinkPick: (key) => showEdge(p, key),
      onLink: (from, to) => {
        const problem = S.connectionError(p, from, to, edgeKind);
        if (problem) return notify(graphError(problem));
        if (!confirmDiscardEdits()) return;
        p.graph.edges.push(S.makeEdge(from, to, edgeKind));
        if (edgeKind === "cause") S.invalidateEvents(p, [to]);
        S.sync(p);
        persist(p);
        render();
      },
      onAdd: (from, position) => editNewEvent({ from, position, kind: edgeKind }),
      onPosition: (id, position) => {
        if (id === S.ROOT) return;
        p.graph.positions[id] = { x: position.x, y: position.y };
        persist(p);
      },
    });
  }

  function matchingEvents(p) {
    const terms = S.searchTerms(eventQuery);
    if (!terms.length) return [];
    const phaseTitles = new Map(p.phases.map((phase) => [phase.id, phase.title]));
    return orderedEvents(p).filter((event) => S.matchesSearch(terms, event.title, event.summary, phaseTitles.get(event.phase), dayText(event.day)));
  }

  function timelineHits(p) {
    const matches = matchingEvents(p);
    if (!matches.length) return empty("没有符合搜索条件的事件。");
    return matches.slice(0, 12).map((item) =>
      `<button class="search-result" type="button" data-action="reveal-event" data-id="${html(item.id)}">
        <strong>${html(item.title)}</strong><small>${dayText(item.day)} · ${html(phaseName(p, item.phase))}</small></button>`).join("")
      + (matches.length > 12 ? `<p class="hint">${t("可输入更多关键字缩小范围。")}</p>` : "");
  }

  function timelineSearch(p) {
    const searching = Boolean(eventQuery.trim());
    return `<form class="timeline-search" data-form="event-search">
      <label class="sr-only" for="event-search">${t("搜索事件")}</label>
      <input class="bible-search" id="event-search" type="search" value="${html(eventQuery)}" autocomplete="off" aria-controls="event-results" placeholder="${t("按事件标题、描述或阶段查找")}">
      <div class="card timeline-results" id="event-results" role="region" aria-label="${t("事件搜索结果")}"${searching ? "" : " hidden"}>${searching ? timelineHits(p) : ""}</div>
    </form>`;
  }

  function revealEvent(p, id) {
    if (!getEvent(p, id) || !confirmDiscardEdits()) return;
    selectedEvent = canvasFocus = id;
    editingEvent = "";
    timelinePhase = timelineTrack = "all";
    eventQuery = "";
    if (route === "timeline") {
      render();
      $('.event-row[aria-current="true"]', view)?.focus();
    } else {
      navigate("timeline");
    }
  }

  function showEdge(p, key) {
    const edge = p.graph.edges.find((value) => value.id === key);
    if (!edge) return;
    const source = getEvent(p, edge.from)?.title ?? t("故事起点");
    const target = getEvent(p, edge.to)?.title;
    const inMain = edge.kind === "route" && edge.selected && S.mainPath(p).includes(edge.to) &&
      (S.mainPath(p).indexOf(edge.from) + 1 === S.mainPath(p).indexOf(edge.to));
    showDialog(edge.kind === "cause" ? "直接因果" : "故事路线",
      `<p>${html(source)} → ${html(target)}</p><div class="toolbar">
        ${edge.kind === "route" && !inMain ? action("adopt-edge", "预览这条路线", { id: edge.id, style: "primary" }) : ""}
        ${!inMain ? action("remove-graph-edge", "删除连接", { id: edge.id }) : ""}</div>`);
  }

  function previewBranch(p, key, via) {
    const preview = S.routePreview(p, key, via);
    if (!preview) return notify("先把候选事件连到故事起点或主线。");
    branchOffer = { id: p.id, key, via, signature: JSON.stringify(p.graph.edges) };
    const affected = S.affectedByRoute(p, preview);
    const next = new Set(preview.after);
    const canonical = S.stateAt(p, key, preview.after);
    const showPath = (path) => path.map((item) => `<li>${html(getEvent(p, item)?.title)}</li>`).join("");
    showDialog("预览主线路线", `<div class="branch-preview">
      <section><h3>${t("当前主线")}</h3><ol>${showPath(preview.before)}</ol></section>
      <section><h3>${t("采纳后的路线")}</h3><ol>${showPath(preview.after)}</ol></section></div>
      <h3>${t("受影响的章节")}</h3>${affected.length ? `<ul>${affected.map((chapter) => `<li>${html(chapter.title)} ${chip(t(chapter.eventIds.some((id) => !next.has(id)) ? "含非主线事件" : "待复核"))}</li>`).join("")}</ul>` : empty("没有受影响的章节。")}
      ${p.bible.changes.length ? `<details><summary>${t("候选事件发生前的设定")}</summary>${canonical.filter((item) => p.bible.changes.some((change) => change.entryId === item.id)).map((item) => `<p><strong>${html(item.name)}</strong> · ${html(Object.values(item.fields).filter(Boolean).join(" / "))}</p>`).join("")}</details>` : ""}
      <div class="toolbar">${action("confirm-branch", "采纳路线", { style: "primary" })}</div>`);
  }

  function timeline(p) {
    if (globalThis.loreCurrentCanvas && state.settings.timelineView !== "list") return timelineCanvas(p);
    const events = orderedEvents(p);
    const byTrack = events.filter((event) => timelineTrack === "all" || event.track === timelineTrack);
    const shown = byTrack.filter((event) => timelinePhase === "all" || event.phase === timelinePhase);
    const active = shown.find((entry) => entry.id === selectedEvent) ?? shown[0];
    if (active) selectedEvent = active.id;
    const mainCount = events.filter((event) => event.track === "主线").length;
    return head("整书时间线", "按故事发生顺序梳理阶段、事件和因果。", timelineActions("list")) + timelineSearch(p)
      + `<div class="timeline-layout">
        <section class="card event-board" aria-label="时间线事件">
      <div class="phase-picker">
        <div class="phase-tabs" role="group" aria-label="故事阶段">
        <button class="stage-tab stage-all" type="button" data-action="filter-phase" data-id="all" aria-pressed="${timelinePhase === "all"}">
          <span class="stage-icon">${icon("timeline")}</span><span><strong>全书</strong><small>${p.phases.length} 个阶段</small></span>
        </button>
        ${p.phases.map((phase, i) => {
          const days = events.filter((event) => event.phase === phase.id).map((event) => event.day);
          const range = days.length > 1 && days[0] !== days.at(-1) ? `第 ${days[0]} – ${days.at(-1)} 日` : days.length ? dayText(days[0]) : "待添加事件";
          return `<button class="stage-tab" type="button" data-action="filter-phase" data-id="${html(phase.id)}" aria-pressed="${timelinePhase === phase.id}">
            <span class="stage-index">${String(i + 1).padStart(2, "0")}</span>
            <span><strong title="${html(phase.title)}">${html(phase.title)}</strong><small>${range}</small></span>
          </button>`;
        }).join("")}
        </div>
        <div class="stage-settings">${action("manage-phases", "管理阶段", { style: "compact quiet", symbol: "settings" })}</div>
      </div>
          <div class="timeline-tools">
            <h2>故事事件</h2>
            <div class="track-switch" role="group" aria-label="筛选事件">
              ${[["all", "全部", events.length], ["主线", "主线", mainCount], ["候选", "候选", events.length - mainCount]]
                .map(([id, label, count]) => `<button type="button" data-action="filter-track" data-id="${id}" aria-pressed="${timelineTrack === id}">${label}<span>${count}</span></button>`).join("")}
            </div>
          </div>
          <div class="phase-grid" data-filter="${html(timelinePhase)}:${html(timelineTrack)}">${p.phases.map((phase, i) => {
            const items = shown.filter((event) => event.phase === phase.id);
            if (!items.length) return "";
            return `<section class="phase"><div class="phase-head"><h3><span>${String(i + 1).padStart(2, "0")}</span>${html(phase.title)}</h3><span class="hint">${items.length} 个事件</span></div>
              <div class="event-list">${items.map((event) => `<button class="event-row" type="button" data-action="select-event" data-id="${html(event.id)}" data-track="${html(event.track)}"${active?.id === event.id ? ' aria-current="true"' : ""}>
                <time class="event-date">${dayText(event.day)}</time><span class="event-pin" aria-hidden="true"></span>
                <span class="event-label"><strong>${html(event.title)}</strong><small>${html(event.summary)}</small></span>${uiChip(event.track === "候选" ? "候选" : event.type, event.track === "候选" ? "candidate" : "")}
              </button>`).join("")}</div></section>`;
          }).join("") || empty("没有符合筛选条件的事件。")}</div>
        </section>
        <aside class="card event-inspector" aria-label="事件详情" data-mode="${active && editingEvent === active.id ? "edit" : "read"}">
          ${active ? (editingEvent === active.id ? eventDetails(p, active) : eventReading(p, active)) : '<div class="empty">添加一个事件后即可查看它的时间与因果。</div>'}
        </aside>
      </div>`;
  }

  function eventReading(p, event) {
    const causes = p.graph.edges.filter((edge) => edge.to === event.id && edge.kind === "cause").map((edge) => getEvent(p, edge.from)).filter(Boolean);
    const refs = new Set([...event.bibleRefs, ...S.scenesAt(p, event.id).map((item) => item.id)]);
    const uses = p.chapters.filter((chapter) => chapter.eventIds.includes(event.id));
    const tone = event.track === "候选" ? "candidate" : "main";
    return `<div class="event-reading-lead">
      <div class="event-reading-date"><span>${dayText(event.day)}</span>${uiChip(event.track, tone)}</div>
      <h2>${html(event.title)}</h2>
      <p>${html(event.summary || t("这个事件还没有描述。"))}</p>
    </div>
    <dl class="event-reading-facts">
      <div><dt>阶段</dt><dd>${html(phaseName(p, event.phase))}</dd></div>
      <div><dt>类型</dt><dd>${html(t(event.type))}</dd></div>
      <div><dt>${t("前置事件")}</dt><dd>${causes.length ? causes.map((cause) => referenceLink("open-cause", cause.id, cause.title)).join("") : t("无直接前置")}</dd></div>
      <div><dt>${t("引用设定")}</dt><dd>${linkedNames(p, [...refs]) || t("未关联")}</dd></div>
      <div><dt>章节引用</dt><dd>${uses.length ? uses.map((chapter) => `<button class="reference-link" type="button" data-action="open-reference-chapter" data-id="${html(chapter.id)}">${html(chapter.title)}${icon("arrow")}</button>`).join("") : "尚未分配"}</dd></div>
    </dl>
    <div class="event-reading-actions toolbar">
      ${action("edit-event", "编辑事件", { id: event.id, symbol: "editor" })}
      ${event.track === "候选" ? action("adopt-event", "预览这条路线", { id: event.id, style: "primary" }) : ""}
      ${event.track === "主线" ? action("plan-milestone", "规划多章", { id: event.id }) : ""}
      ${action("connect-from", "添加连接", { id: event.id, style: "quiet" })}
    </div>`;
  }

  function eventDetails(p, event) {
    const uses = p.chapters.filter((chapter) => chapter.eventIds.includes(event.id));
    return `<div class="card-title"><div><h2>事件详情</h2><p class="hint">${dayText(event.day)} · ${html(t(event.type))}</p></div>${uiChip(event.track, event.track === "候选" ? "candidate" : "main")}</div><form class="stack inspector-form" data-form="event" data-id="${html(event.id)}">
      ${textField("title", "事件标题", event.title, { required: true })}
      ${selectField("phase", "故事阶段", p.phases.map((phase) => option(phase.id, phase.title, event.phase)).join(""))}
      <div class="field-row">
        <label class="field"><span>故事日序</span><input name="day" type="number" min="0" max="99999" value="${event.day}" required></label>
        ${selectField("type", "事件类型", types.map((type) => option(type, t(type), event.type)).join(""))}
      </div>
      ${textField("summary", "发生了什么", event.summary, { multiline: true })}
      <details class="bible-link-picker"${event.bibleRefs.length ? " open" : ""}><summary>${t("引用设定")}</summary>
        ${p.bible.entries.filter((item) => !item.archived || event.bibleRefs.includes(item.id)).map((item) =>
          `<label class="inline-check"><input type="checkbox" name="bibleRefs" value="${html(item.id)}"${event.bibleRefs.includes(item.id) ? " checked" : ""}> ${html(item.name)} · ${categoryName(item.kind)}</label>`).join("") || empty("暂无设定。")}
      </details>
      <p class="hint event-links">${icon("chapters")}${uses.length ? `引用于 ${html(uses.map((chapter) => chapter.title).join("、"))}` : "尚未分配到章节"}</p>
      <div class="card-actions">${submit("保存事件")}${action("cancel-event-edit", "取消", { style: "quiet" })}</div>
    </form>`;
  }

  function activeChapter(p) {
    const chapter = getChapter(p, selectedChapter) ?? p.chapters[0];
    selectedChapter = chapter?.id ?? "";
    return chapter;
  }

  function chapterTitle(chapter, index, isCurrent) {
    return `<button type="button" data-action="select-chapter" data-id="${html(chapter.id)}" class="chapter-item"${isCurrent ? ' aria-current="true"' : ""}>
      <span class="chapter-index">${String(index + 1).padStart(2, "0")}</span><strong>${html(chapter.title)}</strong></button>`;
  }

  const chapterFilters = [
    ["all", "全部"], ["empty", "待生成"], ["draft", "有正文"], ["stale", "待复核"], ["approved", "已审阅"],
  ];

  function chapterRows(p, current) {
    const terms = S.searchTerms(chapterQuery);
    return p.chapters.map((entry, index) => {
      if (chapterFilter !== "all") {
        const stage = entry.stale ? "stale" : entry.reviewed ? "approved" : entry.body.trim() ? "draft" : "empty";
        if (chapterFilter !== stage) return "";
      }
      if (!S.matchesSearch(terms, String(index + 1).padStart(2, "0"), entry.title, entry.beat)) return "";
      return `<div class="item-line chapter-line">
        ${chapterTitle(entry, index, current === entry.id)}
        <div class="toolbar">
          ${action("chapter-up", "", { id: entry.id, style: "compact quiet", symbol: "up", label: "上移 " + entry.title, disabled: index === 0 })}
          ${action("chapter-down", "", { id: entry.id, style: "compact quiet", symbol: "down", label: "下移 " + entry.title, disabled: index === p.chapters.length - 1 })}
        </div></div>`;
    }).join("") || empty(p.chapters.length ? "没有符合筛选条件的章节。" : "先新增一章，再从时间线选择要讲述的事件。");
  }

  function updateChapterRows() {
    const p = project();
    const rows = $("#chapter-outline-rows", view);
    if (rows) {
      rows.innerHTML = chapterRows(p, activeChapter(p)?.id);
      rows.scrollLeft = 0;
    }
  }

  function chapters(p) {
    const chapter = activeChapter(p);
    const main = orderedEvents(p).filter((event) => event.track === "主线" || chapter?.eventIds.includes(event.id));
    return head("章节编排", "按读者看到的顺序安排章节，并从整书时间线引用事件。",
      action("split-chapters", splittingChapters ? "拆章中…" : "自动拆章", { disabled: splittingChapters })
      + action("plan-milestone", "规划多章", { disabled: splittingChapters })
      + action("batch-draft", "生成未写章节")
      + action("new-chapter", "新增章节", { style: "primary", symbol: "plus" }))
      + `<div class="chapters-layout">
        <section class="card chapter-outline"><div class="card-title"><h2>章节目录 ${uiChip(`${p.chapters.length} 章`)}</h2>
          <div class="chapter-filters">
            <input class="bible-search" id="chapter-search" type="search" aria-label="${t("搜索章节")}" placeholder="${t("按章号、标题或章纲查找")}" value="${html(chapterQuery)}">
            <select class="tool compact" id="chapter-filter" aria-label="${t("章节状态")}" >
              ${chapterFilters.map(([value, label]) => option(value, t(label), chapterFilter)).join("")}
            </select>
          </div>
        </div><div class="status-list" id="chapter-outline-rows">${chapterRows(p, chapter?.id)}</div></section>
        ${chapter ? `<form class="card chapter-work" data-form="chapter" data-id="${html(chapter.id)}">
          <section class="chapter-sequence" aria-label="章节详情">
            <div class="card-title"><h2>章节详情</h2>${uiChip(`${chapter.eventIds.length} 个事件引用`)}${chapter.stale ? uiChip("待复核", "candidate") : ""}</div>
            <div class="chapter-name-field">${textField("title", "章节标题", chapter.title, { required: true })}</div>
            <div class="chapter-name-field">${textField("beat", "章纲", chapter.beat, { multiline: true })}
              <p class="hint">${t("章纲可单独用于生成，也可以限定本章在某个里程碑中讲述的部分。")}</p></div>
            <div class="chapter-order">
              <h3>章内叙述顺序</h3>
              <div class="status-list reference-order">${chapter.eventIds.map((id, index) => {
                const event = getEvent(p, id);
                if (!event) return "";
                return `<div class="item-line"><strong>${index + 1}. ${html(event.title)}</strong><div class="toolbar">
                  ${action("reference-up", "", { id, style: "compact quiet", symbol: "up", label: "提前讲述 " + event.title, disabled: index === 0 })}
                  ${action("reference-down", "", { id, style: "compact quiet", symbol: "down", label: "延后讲述 " + event.title, disabled: index === chapter.eventIds.length - 1 })}</div></div>`;
              }).join("") || '<p class="hint">保存事件引用后可调整章内顺序。</p>'}</div>
            </div>
          </section>
          <section class="chapter-sources" aria-label="引用时间线事件">
            <div class="card-title"><h3>引用时间线事件</h3></div>
            <div class="event-checks">${main.map((event) => `<label><input name="events" value="${html(event.id)}" type="checkbox"${chapter.eventIds.includes(event.id) ? " checked" : ""}><span>${dayText(event.day)}　${html(event.title)}${event.track !== "主线" ? chip(t("含非主线事件"), "candidate") : ""}</span></label>`).join("")}</div>
          </section>
          <div class="card-actions chapter-actions">
            ${action("chapter-sources", "本章参考资料", { id: chapter.id })}
            ${action("enqueue", "生成初稿", { id: chapter.id })}${submit("保存编排")}</div>
        </form>` : '<section class="card"><p class="empty">添加章节后，可以将时间线事件编排成读者阅读顺序。</p></section>'}
      </div>`;
  }

  function queue(p) {
    const counts = ["running", "queued", "done", "failed", "stopped"].map((kind) => ({ kind, count: p.queue.filter((job) => job.status === kind).length }));
    return head("生成任务", "跟踪章节初稿的生成与交付。",
      nav("chapters", "返回章节编排", "", "chapters")
      + action("toggle-queue", p.queuePaused ? "继续队列" : "暂停队列", { style: p.queuePaused ? "primary" : "" })
      + action("cancel-waiting", "取消待生成任务", { disabled: !counts[1].count, style: "quiet" }))
      + `<div class="queue-layout">
      <dl class="queue-counts" aria-label="生成任务状态">${counts.map(({ kind, count }) => `<div class="card"><dt><i data-kind="${kind}"></i>${statusLabel[kind]}</dt><dd>${count}</dd></div>`).join("")}</dl>
      <section class="card"><div class="card-title"><h2>章节生成队列</h2>${p.queuePaused ? uiChip("队列已暂停", "candidate") : uiChip(localDraft(p) ? (native ? "离线模板" : "本地模拟") : "AI 生成")}</div>
      ${p.queuePaused ? `<p class="hint paused-queue-note">${t(counts[0].count ? "当前任务会完成，后续任务等待继续。" : "等待中的任务会在继续队列后生成。")}</p>` : ""}
      <div class="status-list">
        ${[...p.queue].reverse().map((job) => {
          const chapter = getChapter(p, job.chapterId);
          return `<div class="item-line job-line"><span class="job-symbol" aria-hidden="true">${icon("queue")}</span><div class="job-details"><strong>${html(chapter?.title || job.chapterTitle)}</strong><small>初稿 · ${dateText(job.date)}</small>${job.error ? `<small>${html(t(job.error))}</small>` : ""}</div><div class="toolbar">
            ${uiChip(statusLabel[job.status], job.status)}
            ${job.status === "done" ? action("task-result", "查看生成稿", { id: job.id, style: "compact" })
              : ["stopped", "failed"].includes(job.status) ? action("retry-job", "重新排队", { id: job.id, style: "compact" })
              : action("stop-job", "取消任务", { id: job.id, style: "compact" })}
          </div></div>`;
        }).join("") || `<div class="queue-empty"><h3>暂时没有生成任务</h3><p class="hint">选定章节和引用事件后，即可生成初稿。</p>${nav("chapters", "前往章节编排", "primary", "arrow")}</div>`}
      </div></section><aside class="card pad stack generation-context">
        <div><h2>生成依据</h2><p class="hint">使用该章引用的事件与当前设定。已有正文时，生成稿留在对应任务中。</p></div>
        <dl><dt>每章目标</dt><dd>${countText(chapterWords(p), lengthUnit(p))}</dd><dt>写作偏好</dt><dd>${html(state.settings.tone)}</dd></dl>
        <div>${nav("settings", "调整默认值", "compact", "settings")}</div>
      </aside></div>`;
  }

  function editor(p) {
    const chapter = activeChapter(p);
    if (!chapter) return head("正文与审阅", "先建立一章，再开始写作。", nav("chapters", "章节编排", "primary"));
    return head("正文与审阅", "核对稿件里的情节和时间线引用。", nav("versions", "版本与导出", "", "versions"))
      + `<div class="editor-pane">
        <nav class="card editor-tabs" aria-label="选择章节">
          ${p.chapters.map((entry, i) => chapterTitle(entry, i, entry.id === chapter.id)).join("")}
        </nav>
        <section class="card editor-paper">
          <div class="manuscript">
            <p class="hint">第 ${p.chapters.indexOf(chapter) + 1} 章</p>
            <h2>${html(chapter.title)}</h2>
            <textarea id="chapter-body" data-chapter="${html(chapter.id)}" aria-label="章节正文" spellcheck="false" placeholder="在这里写下正文，或从章节编排页发起生成。">${html(chapter.body)}</textarea>
          </div>
          <div class="editor-foot">
            <span class="hint"><span id="chapter-count">${formatCount(letterCount(chapter.body))}</span> ${local(p.language === "en" ? "词 · 本地保存" : "字符 · 本地保存", p.language === "en" ? "words · Saved Locally" : "characters · Saved Locally")}</span>
            <div class="toolbar">
              ${action("chapter-sources", "本章参考资料", { id: chapter.id, style: "compact" })}
              ${action("edit-passage", "改写选区", { id: chapter.id, style: "compact", disabled: !chapter.body.trim() })}
              ${action("snapshot", "保存版本", { id: chapter.id, style: "compact" })}
            </div>
          </div>
        </section>
        ${reviewPanel(p, chapter)}
      </div>`;
  }

  function reviewPanel(p, chapter) {
    const report = S.currentReview(chapter);
    return `<aside class="card pad stack review-panel" aria-label="正文审阅">
          <h2>审阅</h2>
          <div class="toolbar">${action("run-review", checkingReview ? "核对中…" : "核对正文", { id: chapter.id, style: "compact primary", disabled: checkingReview })}${chapter.reviewed ? chip(t("已审阅"), "done") : chapter.stale ? chip(t("待复核"), "candidate") : ""}</div>
          ${report ? `<p class="hint">${t(report.source === "local" ? "本地核对" : "AI 核对")} · ${dateText(report.date)}</p>
            <ul class="review-list">${report.items.map(({ label, tone }) => `<li data-level="${html(tone)}">${html(report.source === "local" ? t(label) : label)}</li>`).join("")}</ul>`
            : `<p class="hint">${t(chapter.reviewReport ? "正文或设定已变动，请重新核对。" : "核对正文是否覆盖所引用事件，并检查写作一致性。")}</p>`}
          <h3>章节引用</h3>
          ${chapter.eventIds.map((id) => getEvent(p, id)).filter(Boolean).map((event) => `<p class="hint">${dayText(event.day)}　${html(event.title)}</p>`).join("") || '<p class="hint">本章尚未引用时间线事件。</p>'}
          ${canonProposals(p, chapter)}
          ${action("approve-draft", "标记审阅通过", { id: chapter.id, style: "compact", disabled: !chapter.body.trim() || chapter.reviewed || !writableChapter(p, chapter) })}
        </aside>`;
  }

  function canonProposals(p, chapter) {
    const proposals = p.bible.proposals.filter((item) => item.chapterId === chapter.id);
    if (!proposals.length) return "";
    return `<h3>${t("正史变更建议")}</h3><div class="canon-history">${proposals.map((proposal) => {
      const item = S.entry(p, proposal.entryId);
      const error = S.proposalError(p, proposal);
      return `<article><strong>${html(item?.name)} · ${item ? fieldName(item.kind, proposal.field) : ""}</strong>
        <p>${html(proposal.before || "—")} → ${html(proposal.after)}</p><blockquote>${html(proposal.quote)}</blockquote>
        <p class="hint">${html(chapter.title)} · ${html(getEvent(p, proposal.eventId)?.title)}</p>
        ${error ? `<p class="hint">${t(graphError(error))}</p>` : ""}
        <div class="toolbar">${action("approve-canon", "确认变更", { id: proposal.id, disabled: Boolean(error) })}${action("reject-canon", "舍弃建议", { id: proposal.id, style: "quiet" })}</div></article>`;
    }).join("")}</div>`;
  }

  function versions(p) {
    return head("版本与导出", "保存过的正文可逐版查看。导出按当前章节阅读顺序排列。",
      action("import-project", "导入作品") + nav("editor", "返回正文", "", "editor"))
      + `<div class="archive-layout stack">
        <section class="card export-card">
          <div class="card-title"><h2>导出作品</h2></div>
          <div class="export-options">${[["md", "Markdown", "保留章节标题和段落"], ["txt", "纯文本", "适合复制或导入编辑器"], ["json", "作品资料", "包含设定、事件与版本"]].map(([id, title, summary]) =>
            `<button class="export-option" type="button" data-action="export" data-id="${id}">
              <span class="file-tag">${id.toUpperCase()}</span><span><strong>${title}</strong><small>${summary}</small></span>${icon("down")}
            </button>`).join("")}</div>
        </section>
        <section class="card"><div class="card-title"><h2>正文版本</h2>${uiChip(`${p.versions.length} 个版本`)}</div><div class="status-list version-history">
          ${[...p.versions].reverse().map((entry) => `<div class="item-line version-line">
            <span class="version-pin" aria-hidden="true"></span><div class="version-data"><strong>${html(entry.chapterTitle)} · ${html(t(entry.label))}</strong><small>${dateText(entry.date)} · ${formatCount(letterCount(entry.body))} ${local(p.language === "en" ? "词" : "字符", p.language === "en" ? "words" : "chars")}</small></div>
            <div class="toolbar">${action("view-version", "查看", { id: entry.id, style: "compact" })}${action("restore-version", "恢复", { id: entry.id, style: "compact" })}</div>
          </div>`).join("") || empty("在正文页点击「保存版本」，即可在这里对照和恢复。")}
        </div></section>
      </div>`;
  }

  function settings() {
    return head("工作台设置", "统一配置生成参数与界面偏好。", nav("overview", "返回总览", "", "overview"))
      + `<form class="settings-layout" data-form="preferences">
        <section class="card settings-section">
          <header><h2>写作默认值</h2><p class="hint">新任务自动采用这些偏好。</p></header>
          <div class="stack settings-controls">
            <label class="field"><span>每章目标字数</span><input type="number" name="words" min="200" max="20000" step="100" value="${state.settings.words}" required></label>
            ${textField("tone", "默认写作偏好", state.settings.tone)}
          </div>
        </section>
        <section class="card settings-section">
          <header><h2>界面偏好</h2><p class="hint">背景动效只出现在首页，并跟随系统的减少动态效果设置。</p></header>
          <div class="stack">
            <label class="setting-toggle"><span>首页背景动效</span><input type="checkbox" name="motion" role="switch"${state.settings.motion ? " checked" : ""}><i aria-hidden="true"></i></label>
            ${native ? `<div>${action("model-settings", "打开模型设置", { symbol: "settings" })}</div>` : ""}
          </div>
        </section>
        <div class="setup-actions toolbar">${submit("保存工作台设置")}</div>
      </form>`;
  }

  function snapshot(p, chapter, label) {
    if (!chapter.body.trim()) return false;
    p.versions.push({ id: uid(), chapterId: chapter.id, chapterTitle: chapter.title, label, body: chapter.body, date: now() });
    return true;
  }

  function unassignedEvents(p) {
    const used = new Set(p.chapters.filter((entry) => !entry.provisional).flatMap((entry) => entry.eventIds));
    return S.mainPath(p).map((key) => getEvent(p, key)).filter((event) => !used.has(event.id));
  }

  async function offerChapters(p) {
    if (splittingChapters) return;
    const events = unassignedEvents(p);
    if (!events.length) return notify("主线事件都已编排到章节。");
    if (!localDraft(p) && !modelConfigured) {
      void openModelSettings();
      return;
    }
    splittingChapters = true;
    render();
    try {
      const parts = localDraft(p)
        ? events.flatMap((event, index) => !events[index + 1] || event.phase !== events[index + 1].phase || (index + 1) % 3 === 0
          ? [{ title: event.title, endAfter: event.id }] : [])
        : await native.invoke("propose_chapters", { brief: p.brief, events, words: chapterWords(p), language: p.language });
      if (p.id !== project().id || route !== "chapters") return;
      const eventIds = events.map((event) => event.id);
      let cursor = 0;
      const planned = parts.map((part) => {
        const boundary = eventIds.indexOf(part.endAfter, cursor) + 1;
        if (boundary <= cursor) throw new Error("拆章结果的事件顺序无效。");
        const chapter = { id: uid(), title: part.title, beat: part.beat ?? "", eventIds: eventIds.slice(cursor, boundary), body: "", reviewed: false, revision: 0 };
        cursor = boundary;
        return chapter;
      });
      if (cursor !== events.length) throw new Error("拆章结果未覆盖所有待分配事件。");
      chapterProposal = { projectId: p.id, eventIds, chapters: planned };
      showDialog("章节草案", `<div class="stack">
        <p class="hint">把 ${events.length} 个待编排的主线事件拆成 ${planned.length} 章。应用后可以继续调整章节和叙述顺序。</p>
        <ol class="chapter-preview">${planned.map((part) => `<li><strong>${html(part.title)}</strong> · ${part.eventIds.length} 个事件</li>`).join("")}</ol>
        <div class="toolbar">${action("apply-chapters", "应用章节草案", { style: "primary" })}</div>
      </div>`);
    } catch (error) {
      notify(displayError(error));
    } finally {
      splittingChapters = false;
      if (route === "chapters") render();
    }
  }

  function editMilestone(p, current) {
    if (splittingChapters) return;
    const path = S.mainPath(p).map((key) => getEvent(p, key));
    if (!path.length) return notify("请先在整书时间线上添加主线事件。");
    showDialog("围绕里程碑规划多章", `<form class="stack" data-form="milestone-plan">
      ${selectField("event", "主线里程碑", path.map((item) => option(item.id, item.title, current)).join(""))}
      <label class="field"><span>${t("规划章数")}</span><input name="count" type="number" min="2" max="24" value="3" required></label>
      ${textField("direction", "章纲方向（选填）", "", { multiline: true })}
      <p class="hint">${t("多章共用一个事件引用，每章都有自己的章纲。")}</p>
      <div class="toolbar">${submit("生成章节草案")}</div>
    </form>`);
  }

  function milestoneContext(p, item, direction) {
    return {
      title: p.title, brief: p.brief, language: p.language, words: chapterWords(p), direction,
      event: { title: item.title, day: item.day, summary: item.summary, canon: S.contextAt(p, item.id) },
      relatedChapters: p.chapters.filter((chapter) => chapter.eventIds.includes(item.id)).slice(-12)
        .map((chapter) => ({ title: chapter.title, beat: chapter.beat })),
    };
  }

  function offlineMilestone(p, item, count, direction) {
    const english = p.language === "en";
    return Array.from({ length: count }, (_, index) => {
      const last = index === count - 1;
      const title = english ? [item.title, String(index + 1)].join(" · ") : `${item.title} · 第 ${index + 1} 节`;
      const beat = english
        ? last ? `Dramatize the outcome and its immediate consequences. ${item.summary}` : index === 0
          ? "Introduce the viewpoint character’s immediate goal and the first obstacle." : "Give the viewpoint character a new obstacle and a choice with a cost."
        : last ? `写出事件的结果和随之发生的变化。${item.summary}` : index === 0
          ? "用场景交代视角人物的眼前目标，并让第一次阻碍出现。" : "增加一个具体阻碍，让视角人物做出有代价的选择。";
      return { title, beat: [beat, direction].filter(Boolean).join("\n") };
    });
  }

  async function offerMilestone(p, key, count, direction, form) {
    if (splittingChapters) return;
    const item = getEvent(p, key);
    if (item?.track !== "主线" || !Number.isInteger(count) || count < 2 || count > 24) {
      return notify("每个里程碑可一次规划 2 至 24 章。");
    }
    if (!localDraft(p) && !modelConfigured) {
      void openModelSettings();
      return;
    }
    splittingChapters = true;
    form.querySelector('[type="submit"]').disabled = true;
    form.setAttribute("aria-busy", "true");
    const context = milestoneContext(p, item, direction);
    try {
      const raw = localDraft(p) ? offlineMilestone(p, item, count, direction)
        : await native.invoke("expand_milestone", { context, count });
      if (project() !== p || !dialog.open || !form.isConnected) return;
      const planned = S.milestoneChapters(item.id, raw, count);
      chapterProposal = { projectId: p.id, sourceEvent: item.id, direction, context: JSON.stringify(context), chapters: planned };
      const last = p.chapters.findLast((chapter) => chapter.eventIds.includes(item.id));
      showDialog("章节草案", `<form class="stack" data-form="milestone-adopt">
        <p>${html(item.title)}</p>
        <ol class="chapter-preview">${planned.map((part) => `<li><strong>${html(part.title)}</strong><p class="hint">${html(part.beat)}</p></li>`).join("")}</ol>
        ${selectField("after", "插入位置", option("", t("目录末尾"), last?.id ?? "") +
          p.chapters.map((chapter) => option(chapter.id, chapter.title, last?.id)).join(""))}
        <div class="toolbar">${submit("应用章节草案")}</div>
      </form>`);
    } catch (error) {
      notify(displayError(error));
    } finally {
      splittingChapters = false;
      form.removeAttribute("aria-busy");
      form.querySelector('[type="submit"]').disabled = false;
      if (route === "chapters" && !dialog.open) render();
    }
  }

  function openDraft(title, body, confirm = "") {
    const preview = `<section><h3>正文</h3><p>${html(body || "此版本没有正文。")}</p></section>${confirm}`;
    showDialog(title, preview);
  }

  function addTasks(p, chapters) {
    const batch = S.draftableChapters(p, chapters);
    if (!batch.length) {
      if (chapters.some((chapter) => chapter.eventIds.length && !writableChapter(p, chapter))) notify("请先调整章节中的非主线事件。");
      else {
        if (chapters.some((chapter) => p.queue.some((job) => job.chapterId === chapter.id && ["queued", "running"].includes(job.status)))) navigate("queue");
        notify("请选择已写章纲或关联主线事件、且尚未排队的章节。");
      }
      return false;
    }
    if (!localDraft(p) && !modelConfigured) {
      notify("请在模型设置中配置 AI 服务后再生成。");
      void openModelSettings();
      return false;
    }
    for (const chapter of batch) {
      delete chapter.provisional;
      p.queue.push({ id: uid(), chapterId: chapter.id, chapterTitle: chapter.title, date: now(), status: "queued", output: "" });
    }
    persist(p);
    navigate("queue");
    runQueue();
    return true;
  }

  const selectedBatchText = (count) => local(`已选 ${formatCount(count)} 章`, `${formatCount(count)} selected`);

  function offerBatch(p) {
    const batch = S.unwrittenDrafts(p);
    if (!batch.length) return notify("没有可以入队的未写章节。");
    const numbers = new Map(p.chapters.map((chapter, index) => [chapter.id, index + 1]));
    showDialog("选择要生成的章节", `<form class="stack" data-form="batch-queue" data-id="${html(p.id)}">
      <div class="toolbar batch-toolbar">
        <label class="inline-check"><input id="batch-all" type="checkbox" checked> ${t("全选")}</label>
        <span class="hint" id="batch-count" role="status">${selectedBatchText(batch.length)}</span>
      </div>
      <div class="batch-choices">
        ${batch.map((chapter) => `<label><input type="checkbox" name="chapters" value="${html(chapter.id)}" checked>
          <span><strong>${html(t(`第 ${numbers.get(chapter.id)} 章`))} · ${html(chapter.title)}</strong>
          ${chapter.beat ? `<small>${html(chapter.beat)}</small>` : ""}</span></label>`).join("")}
      </div><p class="status" id="batch-feedback" role="status"></p><div class="toolbar">${submit("加入生成队列")}</div></form>`);
  }

  function buildDraft(p, chapter) {
    const first = chapter.eventIds.map((id) => getEvent(p, id)).filter(Boolean);
    if (!chapter.beat?.trim() && isRainCity(p) && p.language === "zh-CN" && first[0]?.id === "e3") {
      const scene = "阿檐撑伞等在木桥边，雨线切开了灯光。\n\n「你把桥画得太直了。」他指着闻遥手中的图，「等到雨停，它会照你画的样子回去。」\n\n闻遥本能地要反驳，却看见刻在桥墩上的渡口号悄然湮去。她把新坐标收在掌心，第一次认真想过：如果图是对的，消失的又是什么？";
      return first.some((event) => event.id === "e4") ? `${scene}\n\n旧渡口没了，方才靠岸的船被孤零零地留在雨里。\n\n${samplePromotion}` : scene;
    }
    return [chapter.beat || p.brief, ...(chapter.milestonePart && chapter.milestonePart.index < chapter.milestonePart.total
      ? [] : first.map((entry) => entry.summary || entry.title))].filter(Boolean).join("\n\n");
  }

  const isRainCity = (p) => p.scenario === "rain-city" || p.id === "rain-city-demo";
  const localDraft = (p) => !native || p.demo || (p.offline && !modelConfigured);
  const writableChapter = (p, chapter) => S.chapterReadiness(p, chapter) === "ready";

  function chapterContext(p, chapter, includeBody = false, sources = S.chapterSources(p, chapter)) {
    const index = p.chapters.indexOf(chapter);
    const pickEvents = (entry) => (entry?.eventIds ?? []).map((id) => getEvent(p, id)).filter(Boolean);
    const previous = sources.recent.map(({ title, ending }) => ({ title, ending }));
    const pinnedReferences = sources.pins.filter((pin) => pin.status === "ready").map(({ number, title, excerpt }) => ({ number, title, excerpt }));
    const events = pickEvents(chapter);
    const continuity = events.length ? null : p.chapters.slice(0, index).flatMap(pickEvents).findLast((event) => event.track === "主线");
    const continuityCanon = events.length ? [] : continuity
      ? S.contextAt(p, continuity.id, chapter.id, undefined, true)
      : S.contextAt(p, undefined, chapter.id);
    return {
      book: p.title, genre: p.genre, brief: p.brief, setting: p.setting, rules: p.rules, roles: p.roles,
      chapter: { number: index + 1, title: chapter.title, beat: chapter.beat ?? "", milestonePart: chapter.milestonePart },
      language: p.language, words: chapterWords(p), tone: state.settings.tone, setupRevision: p.setupRevision,
      events: events.map((event) => ({ ...event, canon: S.contextAt(p, event.id, chapter.id) })), previous, continuityCanon,
      nextEvents: pickEvents(p.chapters[index + 1]).map((event) => event.summary),
      ...(pinnedReferences.length ? { pinnedReferences } : {}),
      ...(includeBody ? { body: chapter.body, reviewLanguage: interfaceLanguage(), revision: chapter.revision } : {}),
    };
  }

  const referenceTitle = (number, title) => number ? `${t(`第 ${number} 章`)} · ${title}` : t("原章节");
  const referenceProblem = {
    unavailable: "这个来源已不在可用前文中。",
    changed: "原文已修改，请重新固定片段。",
    oversize: "正文太长，请固定其中一段。",
  };

  function referenceCanon(p, entries) {
    return entries.map((item) => {
      const facts = Object.keys(S.categories[item.kind][2]).map((key) => {
        const names = (item.links[key] ?? []).map((id) => S.entry(p, id)?.name).filter(Boolean);
        const details = [item.fields[key], ...names].filter(Boolean).join(" · ");
        return details ? `<dt>${html(fieldName(item.kind, key))}</dt><dd>${html(details)}</dd>` : "";
      }).join("");
      return `<div class="reference-fact"><strong>${html(item.name)}</strong> <span class="hint">${html(categoryName(item.kind))}</span>
        ${item.summary ? `<p>${html(item.summary)}</p>` : ""}${facts ? `<dl>${facts}</dl>` : ""}</div>`;
    }).join("") || empty("没有关联设定。");
  }

  function showChapterSources(p, chapter) {
    const sources = S.chapterSources(p, chapter);
    const context = chapterContext(p, chapter, false, sources);
    const before = sources.recent.filter((source) => source.ending.trim());
    const numbers = new Map(p.chapters.map((source, index) => [source.id, index + 1]));
    showDialog("本章参考资料", `<div class="stack draft-references">
      <div><strong>${html(referenceTitle(context.chapter.number, chapter.title))}</strong>
        <p class="hint">${t("固定的资料随章节保存，有效的片段会进入生成请求。")}</p></div>
      <section class="reference-section">
        <h3>${t("已固定的前文")}</h3>
        ${sources.pins.map((pin) => `<div class="reference-pin">
          <div>${pin.status === "ready" ? `<details><summary>${html(referenceTitle(pin.number, pin.title))}</summary><p class="reference-quote">${html(pin.excerpt)}</p></details>`
            : `<strong>${html(referenceTitle(pin.number, pin.title))}</strong><p class="hint">${t(referenceProblem[pin.status])}</p>`}</div>
          ${action("remove-source-pin", "移除固定", { id: pin.chapterId, style: "compact quiet" })}
        </div>`).join("") || empty("还没有固定前文。")}
        ${sources.options.length ? `<form data-form="source-pin" data-id="${html(chapter.id)}" class="stack source-form">
          ${selectField("source", "选一章作为参考", option("", t("选择前文"), "") +
            sources.options.map((source) => option(source.id, referenceTitle(numbers.get(source.id), source.title))).join(""))}
          <label class="field" id="source-excerpt-field" hidden><span>${t("前文预览，可选中片段")}</span>
            <textarea id="source-passage" rows="5" spellcheck="false" readonly></textarea></label>
          <p class="hint">${t("可固定整章短文或选区。每章最多固定 6 个来源。")}</p>
          <p class="status" id="source-feedback" role="status"></p>
          <div class="toolbar"><button type="submit" id="source-pin-submit" class="tool primary" disabled>${t("固定到本章")}</button></div>
        </form>` : ""}
      </section>
      <section class="reference-section">
        <h3>${t("自动参考资料")}</h3>
        <details><summary>${t("前文片段")} · ${formatCount(before.length)}</summary>
          ${before.map((source) => `<div class="reference-fact"><strong>${html(referenceTitle(source.number, source.title))}</strong><p class="reference-quote">${html(source.ending)}</p></div>`).join("") || empty("暂无可用的前文片段。")}</details>
        <details><summary>${t("事件发生时的设定")}</summary>
          ${context.events.length ? context.events.map((event) => `<div class="reference-event"><strong>${dayText(event.day)} · ${html(event.title)}</strong>
            ${event.summary ? `<p>${html(event.summary)}</p>` : ""}${referenceCanon(p, event.canon)}</div>`).join("") : referenceCanon(p, context.continuityCanon)}</details>
        <details><summary>${t("作品信息与写作要求")}</summary>
          ${[["作品简报", context.brief], ["时空与地点", context.setting], ["世界规则与代价", context.rules],
            ["关键角色与关系", context.roles], ["章纲", context.chapter.beat], ["写作偏好", context.tone],
            ["每章目标字数", countText(context.words, lengthUnit(p))], ["后续事件提示", context.nextEvents.filter(Boolean).join("\n")]]
            .filter(([, value]) => Boolean(value)).map(([label, value]) => `<div class="reference-fact"><strong>${t(label)}</strong><p class="reference-quote">${html(value)}</p></div>`).join("")}
        </details>
      </section>
    </div>`);
    dialog.dataset.sourceChapter = chapter.id;
  }

  function pinChapterSource(p, chapter, form, id) {
    const note = $("#source-feedback", form);
    const source = S.chapterSources(p, chapter).options.find((item) => item.id === id);
    if (!source) { note.textContent = t("请从本章之前选一个可用来源。"); return; }
    const textarea = $("#source-passage", form);
    const excerpt = textarea.value.slice(textarea.selectionStart, textarea.selectionEnd).trim();
    const body = source.body.replace(/\r\n?/g, "\n");
    if (excerpt && !body.includes(excerpt)) { note.textContent = t(referenceProblem.changed); return; }
    if ((excerpt || body).length > S.MAX_PASSAGE) { note.textContent = t(referenceProblem.oversize); return; }
    const pins = (chapter.referencePins ?? []).filter((item) => item.chapterId !== id);
    if (pins.length >= S.MAX_REFERENCE_PINS) { note.textContent = t("已固定 6 个来源。请先移除一个。"); return; }
    if (chapter.referencePins?.some((item) => item.chapterId === id && (item.excerpt ?? "") === excerpt)) {
      showChapterSources(p, chapter);
      return;
    }
    chapter.referencePins = [...pins, { chapterId: id, ...(excerpt ? { excerpt } : {}) }];
    S.invalidate(chapter);
    persist(p);
    render();
    showChapterSources(p, chapter);
  }

  function offerPassageEdit(p, chapter) {
    const box = $("#chapter-body", view);
    if (!box || box.dataset.chapter !== chapter.id) return;
    const selection = S.capturePassage(chapter, box.value, box.selectionStart, box.selectionEnd);
    if (!selection) return notify("请选中一段正文，最多 6000 个字符。");
    passageOffer = { projectId: p.id, chapterId: chapter.id, selection };
    showDialog("改写选区", `<form class="stack" data-form="revise-passage" data-id="${html(chapter.id)}">
      <blockquote class="reference-quote passage-sample">${html(selection.text)}</blockquote>
      <label class="field"><span>${t("改写要求")}</span><textarea name="direction" rows="3" maxlength="1200" required placeholder="${t("例如：让对话更克制，保留钥匙这条线索。")}"></textarea></label>
      <p class="status" id="passage-feedback" role="status"></p>
      <div class="toolbar">${submit("生成改写预览")}</div>
    </form>`);
  }

  async function proposePassageEdit(p, chapter, direction, form) {
    const offer = passageOffer;
    if (!offer || offer.projectId !== p.id || offer.chapterId !== chapter.id) return;
    const note = $("#passage-feedback", form);
    if (!native || !modelConfigured) { note.textContent = t("请在模型设置中配置 AI 服务后再生成。"); return; }
    if (S.applyPassage(chapter, offer.selection, offer.selection.text) === null) {
      note.textContent = t("正文或参考资料已变动，请重新生成改写。");
      return;
    }
    if (!direction) { note.textContent = t("请填写改写要求。"); return; }
    const context = chapterContext(p, chapter);
    const signature = JSON.stringify(context);
    const { from, to, text } = offer.selection;
    const button = $('button[type="submit"]', form);
    button.disabled = true;
    note.textContent = t("正在改写选区…");
    try {
      const replacement = await native.invoke("revise_passage", {
        context: { ...context, surrounding: { before: chapter.body.slice(Math.max(0, from - 1400), from), after: chapter.body.slice(to, to + 1400) } },
        selection: text.replace(/\r\n?/g, "\n"), direction,
      });
      if (passageOffer !== offer || project() !== p || !dialog.open || !form.isConnected) return;
      if (S.applyPassage(chapter, offer.selection, replacement) === null || JSON.stringify(chapterContext(p, chapter)) !== signature) {
        note.textContent = t("正文或参考资料已变动，请重新生成改写。");
        return;
      }
      if (replacement.trim() === text.trim()) { note.textContent = t("模型返回的文字与原选区相同。"); return; }
      Object.assign(offer, { replacement, signature });
      showDialog("确认选区改写", `<div class="stack">
        <div class="passage-comparison"><section><h3>${t("原选区")}</h3><p class="reference-quote">${html(text)}</p></section>
          <section><h3>${t("建议改写")}</h3><p class="reference-quote">${html(replacement)}</p></section></div>
        <p class="hint">${t("应用时只替换选中的文字，并保留改写前的版本。")}</p>
        <p id="passage-result-feedback" class="status" role="status"></p>
        <div class="toolbar">${action("apply-passage", "应用到选区", { style: "primary" })}</div>
      </div>`);
    } catch (error) {
      if (form.isConnected && dialog.open) note.textContent = displayError(error);
    } finally {
      if (form.isConnected) button.disabled = false;
    }
  }

  async function contextFingerprint(serialized) {
    const crypto = globalThis.crypto?.subtle;
    if (!crypto) return serialized;
    const digest = await crypto.digest("SHA-256", new TextEncoder().encode(serialized));
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  }

  async function adoptGeneratedDraft(p, task, chapter) {
    if (!writableChapter(p, chapter)) return notify("该生成稿对应旧的章节或设定，请重新生成。");
    const revision = chapter.revision;
    const context = JSON.stringify(chapterContext(p, chapter));
    if ((task.contextFingerprint && task.contextFingerprint !== await contextFingerprint(context)) ||
        (task.context && JSON.stringify(task.context) !== context) ||
        chapter.revision !== revision || JSON.stringify(chapterContext(p, chapter)) !== context) {
      return notify("该生成稿对应旧的章节或设定，请重新生成。");
    }
    if (project() !== p || !dialog.open) return;
    snapshot(p, chapter, "采用生成稿前备份");
    S.replaceBody(p, chapter, task.output);
    snapshot(p, chapter, "采用生成稿");
    selectedChapter = chapter.id;
    dialog.close();
    persist(p);
    navigate("editor");
  }

  async function runQueue() {
    if (scheduledTask) return;
    const next = S.nextDraft(state.projects);
    if (!next) return;
    const { owner, job } = next;
    const remote = !localDraft(owner);
    const requestId = uid();
    scheduledTask = { id: job.id, projectId: owner.id, remote, requestId };
    job.status = "running";
    persist(owner);
    if (route === "queue" && owner.id === project().id) render();
    const chapter = getChapter(owner, job.chapterId);
    try {
      if (!chapter) throw new Error("找不到关联章节。");
      if (!writableChapter(owner, chapter)) throw new Error(S.chapterReadiness(owner, chapter) === "inactive"
        ? "请先调整章节中的非主线事件。" : "请先写章纲或关联主线事件。");
      const context = chapterContext(owner, chapter);
      const serialized = JSON.stringify(context);
      const output = remote
        ? await native.invoke("generate_manuscript", { requestId, context })
        : await new Promise((resolve) => setTimeout(() => resolve(buildDraft(owner, chapter)), 700));
      if (scheduledTask?.requestId !== requestId || job.status !== "running") return;
      const fingerprint = await contextFingerprint(serialized);
      if (scheduledTask?.requestId !== requestId || job.status !== "running") return;
      if (!writableChapter(owner, chapter) || JSON.stringify(chapterContext(owner, chapter)) !== serialized) {
        throw new Error("生成期间章节或设定已变更，请重新生成。");
      }
      job.output = output;
      job.contextFingerprint = fingerprint;
      delete job.context;
      job.status = "done";
      if (!chapter.body.trim()) {
        S.replaceBody(owner, chapter, output);
        chapter.stale = false;
        snapshot(owner, chapter, "生成初稿");
      }
    } catch (error) {
      if (scheduledTask?.requestId !== requestId || job.status !== "running") return;
      job.status = "failed";
      job.error = errorMessage(error);
    } finally {
      if (scheduledTask?.requestId !== requestId) return;
      scheduledTask = null;
      persist(owner);
      if (route === "queue" && owner.id === project().id) render();
      void runQueue();
    }
  }

  function inspect(p, chapter) {
    const body = chapter.body.trim();
    const items = [];
    if (!body) items.push({ label: "正文为空。先写一段正文，再核对事件。", tone: "note" });
    else {
      const paras = body.split(/\n\s*\n/).length;
      items.push({ label: paras > 1 ? `已识别 ${paras} 段正文。` : "正文只有一个段落，可检查断句与换行。", tone: paras > 1 ? "ok" : "note" });
      for (const id of chapter.eventIds) {
        const event = getEvent(p, id);
        if (!event) continue;
        const key = event.title.replace(/[首次遇见让从上消失]/g, "").slice(0, 2);
        const match = key.length > 1 && body.includes(key);
        items.push({ label: match ? `「${event.title}」在正文中有词语线索。` : `请人工核对「${event.title}」是否已落实。`, tone: match ? "ok" : "note" });
      }
    }
    const changes = [];
    if (isRainCity(p) && chapter.eventIds.includes("e4") && body.includes(samplePromotion)) {
      const item = S.contextAt(p, "e4", chapter.id).find((entry) => entry.kind === "character" && entry.name === "闻遥");
      if (item) changes.push({ entryId: item.id, eventId: "e4", field: "rank", before: item.fields.rank ?? "",
        after: "高级地图师", quote: samplePromotion });
    }
    S.saveReview(p, chapter, items, changes, now(), "local");
  }

  const errorMessage = (error) => typeof error === "string" ? error : error?.message || "操作失败，请重试。";
  const displayError = (error) => t(errorMessage(error));

  async function checkManuscript(p, chapter) {
    if (checkingReview) return;
    if (!writableChapter(p, chapter)) return notify(S.chapterReadiness(p, chapter) === "inactive"
      ? "请先调整章节中的非主线事件。" : "请先写章纲或关联主线事件。");
    if (localDraft(p) || !chapter.body.trim()) {
      inspect(p, chapter);
      persist(p);
      render();
      return;
    }
    const context = chapterContext(p, chapter, true);
    checkingReview = true;
    render();
    try {
      const { items, changes } = await native.invoke("review_manuscript", { context });
      if (JSON.stringify(chapterContext(p, chapter, true)) === JSON.stringify(context)) {
        S.saveReview(p, chapter, items, changes, now(), "model");
        persist(p);
        if (p.id === project().id && chapter.id === selectedChapter) {
          notify("正文核对结果已更新。");
        }
      }
    } catch (error) {
      notify(displayError(error));
    } finally {
      checkingReview = false;
      const panel = $(".review-panel", view);
      if (route === "editor" && panel) {
        const current = activeChapter(project());
        if (current) {
          panel.outerHTML = localizeView(reviewPanel(project(), current));
        }
      }
    }
  }

  async function exportProject(p, format) {
    const chunks = p.chapters.map((chapter, index) => {
      const heading = p.language === "en" ? `Chapter ${index + 1} · ${chapter.title}` : `第 ${index + 1} 章　${chapter.title}`;
      return `${format === "md" ? "## " : ""}${heading}\n\n${chapter.body}`;
    });
    const title = format === "md" ? "# " + p.title : p.title;
    const content = format === "json" ? JSON.stringify({ ...p, archiveVersion: 1 }, null, 2) : [title, ...chunks].join("\n\n");
    if (native) {
      try {
        const path = await native.invoke("export_workbench", { title: p.title, format, content, language: interfaceLanguage() });
        if (path) notify("作品文件已导出。");
      } catch (error) {
        notify(displayError(error));
      }
      return;
    }
    const url = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${p.title.replace(/[<>:"/\\|?*]/g, "_")}.${format}`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify("作品文件已导出。");
  }

  function chooseArchive() {
    importOffer = null;
    const picker = document.createElement("input");
    picker.type = "file";
    picker.accept = ".json,application/json";
    picker.hidden = true;
    document.body.append(picker);
    picker.addEventListener("cancel", () => picker.remove(), { once: true });
    picker.addEventListener("change", async () => {
      const file = picker.files[0];
      picker.remove();
      if (!file) return;
      if (file.size > 100_000_000) return notify("作品备份超过 100 MB。");
      try {
        importOffer = S.readArchive(await file.text(), uid());
        showDialog("恢复作品备份", `<div class="stack">
          <p><strong>${html(importOffer.title)}</strong></p>
          <p class="hint">${local(
            `${formatCount(importOffer.phases.length)} 个阶段 · ${formatCount(importOffer.events.length)} 个事件 · ${formatCount(importOffer.chapters.length)} 章`,
            `${formatCount(importOffer.phases.length)} phases · ${formatCount(importOffer.events.length)} events · ${formatCount(importOffer.chapters.length)} chapters`,
          )}</p>
          <p>${t("备份会恢复为独立作品，原作品仍在作品库。")}</p>
          <div class="toolbar">${action("confirm-import", "恢复为新作品", { style: "primary" })}</div>
        </div>`);
      } catch (error) {
        notify(displayError(error));
      }
    }, { once: true });
    picker.click();
  }

  function reorder(items, index, offset) {
    const target = index + offset;
    if (index < 0 || target < 0 || target >= items.length) return false;
    [items[index], items[target]] = [items[target], items[index]];
    return true;
  }

  function applyChapterPlan(p, chapter, form) {
    if (!form.reportValidity()) return false;
    const data = new FormData(form);
    const title = String(data.get("title") ?? "").trim();
    if (!title) {
      notify("请填写章节标题。");
      return false;
    }
    const checked = data.getAll("events").filter((id) => getEvent(p, id));
    const ordered = chapter.eventIds.filter((id) => checked.includes(id));
    ordered.push(...checked.filter((id) => !ordered.includes(id)));
    const beat = String(data.get("beat") ?? "").trim();
    const prior = { body: chapter.body, eventIds: chapter.eventIds };
    const referencesChanged = String(ordered) !== String(prior.eventIds);
    const changed = title !== chapter.title || beat !== (chapter.beat ?? "") || referencesChanged;
    chapter.title = title;
    chapter.beat = beat;
    chapter.eventIds = ordered;
    if (referencesChanged) delete chapter.milestonePart;
    if (changed) {
      S.invalidate(chapter);
      if (referencesChanged) S.revalidateEvidence(p, chapter, prior);
      delete chapter.provisional;
    }
    setDirtyForm();
    return true;
  }

  function showDialog(title, body) {
    delete dialog.dataset.sourceChapter;
    $("#dialog-content").innerHTML = localizeView(`<div class="result-header"><h2 id="studio-dialog-title">${html(title.includes(" · ") ? title : t(title))}</h2><form method="dialog"><button class="result-close" type="submit">取消</button></form></div>${body}`);
    if (!dialog.open) dialog.showModal();
    $("input, textarea", dialog)?.focus();
  }

  async function openModelSettings() {
    if (!native) return;
    try {
      const config = await native.invoke("read_settings");
      modelConfigured = Boolean(config.baseUrl && config.model);
      showDialog("模型设置", `<form class="stack" data-form="model">
        ${textField("baseUrl", "OpenAI 兼容服务地址", config.baseUrl, { required: true })}
        <label class="field"><span>API 密钥</span><input name="key" type="password" autocomplete="off" maxlength="2000" placeholder="${config.hasKey ? "已存储，留空沿用" : "本机无密钥服务可留空"}"></label>
        ${config.hasKey ? '<label class="hint"><input name="clearKey" type="checkbox"> 清除已存储的密钥</label>' : ""}
        <div class="model-discovery">
          <label class="field"><span>可用模型</span><select id="provider-models" disabled>${option("", t("请选择模型"), "")}</select></label>
          <button id="refresh-models" class="tool" type="button">刷新模型列表</button>
        </div>
        <p id="model-list-note" class="hint" role="status"></p>
        ${textField("model", "模型名称（可手动输入）", config.model, { required: true })}
        <p class="hint">模型请求会将相关设定或正文发送给所配置的服务。密钥存放在 Windows 凭据管理器。</p>
        <p id="connection-note" class="status" role="status"></p>
        <div class="toolbar"><button class="tool" type="submit" value="test">测试连接</button>${submit("保存模型设置")}</div>
      </form>`);
      wireModelPicker($('[data-form="model"]', dialog), config.baseUrl);
    } catch (error) {
      notify(displayError(error));
    }
  }

  function wireModelPicker(form, savedUrl) {
    const url = $('[name="baseUrl"]', form);
    const secret = $('[name="key"]', form);
    const clearKey = $('[name="clearKey"]', form);
    const input = $('[name="model"]', form);
    const select = $("#provider-models", form);
    const refresh = $("#refresh-models", form);
    const note = $("#model-list-note", form);
    let revision = 0;
    let timer;
    let keyAddress = url.value.trim();
    const active = (request) => revision === request && form.isConnected && dialog.open;
    const placeholder = () => option("", t("请选择模型"), "");
    const sync = () => { select.value = [...select.options].some((item) => item.value === input.value.trim()) ? input.value.trim() : ""; };

    function clearList() {
      revision++;
      clearTimeout(timer);
      select.disabled = true;
      select.innerHTML = placeholder();
      refresh.disabled = false;
      note.textContent = "";
    }

    async function fetchModels() {
      clearList();
      const request = revision;
      const baseUrl = url.value.trim();
      if (!active(request) || !baseUrl) return;
      const key = secret.value.trim() || null;
      refresh.disabled = true;
      note.textContent = t("正在获取模型列表…");
      try {
        const models = await native.invoke("discover_models", { baseUrl, key, clearKey: Boolean(clearKey?.checked) });
        if (!active(request)) return;
        select.innerHTML = placeholder() + models.map((model) => option(model, model)).join("");
        select.disabled = models.length === 0;
        sync();
        note.textContent = models.length
          ? local(`已获取 ${formatCount(models.length)} 个模型。`, `Found ${formatCount(models.length)} models.`)
          : t("服务未返回可用模型。请手动填写模型名称。");
      } catch (error) {
        if (active(request)) note.textContent = displayError(error);
      } finally {
        if (active(request)) refresh.disabled = false;
      }
    }

    function schedule(event) {
      clearList();
      const baseUrl = url.value.trim();
      if (event?.target === secret) keyAddress = baseUrl;
      if (!baseUrl) return;
      const hasTypedKey = Boolean(secret.value.trim()) && !clearKey?.checked;
      const localService = /^https?:\/\/(?:localhost|127\.\d+\.\d+\.\d+|\[::1\])(?=[:/]|$)/i.test(baseUrl);
      if (hasTypedKey ? keyAddress !== baseUrl : baseUrl !== savedUrl && !localService) {
        note.textContent = t("填写当前服务的密钥后自动获取，也可以点击刷新。");
        return;
      }
      timer = setTimeout(fetchModels, 650);
    }

    url.addEventListener("input", schedule);
    secret.addEventListener("input", schedule);
    clearKey?.addEventListener("change", schedule);
    input.addEventListener("input", sync);
    refresh.addEventListener("click", () => { if (url.reportValidity()) void fetchModels(); });
    select.addEventListener("change", () => { if (select.value) input.value = select.value; });
    dialog.addEventListener("close", () => { clearList(); secret.value = ""; }, { once: true });
    if (url.value.trim()) void fetchModels();
  }

  async function updateModel(form, data, testing) {
    const buttons = [...form.querySelectorAll('button[type="submit"]')];
    const note = $("#connection-note", form);
    for (const button of buttons) button.disabled = true;
    note.textContent = t(testing ? "正在测试连接…" : "正在保存…");
    const settings = { baseUrl: String(data.get("baseUrl")).trim(), model: String(data.get("model")).trim() };
    const key = String(data.get("key") || "").trim() || null;
    try {
      await native.invoke(testing ? "test_model" : "write_settings", { settings, key, clearKey: data.has("clearKey") });
      if (testing) note.textContent = t("连接成功。");
      else {
        modelConfigured = true;
        if (route === "home") status.textContent = "";
        form.reset();
        dialog.close();
        notify("模型设置已保存。");
      }
    } catch (error) {
      note.textContent = displayError(error);
    } finally {
      for (const button of buttons) button.disabled = false;
    }
  }

  function fromModel(premise, draft, language) {
    let day = 0;
    const phases = [];
    const events = [];
    const records = [];
    const graph = { version: 1, edges: [], positions: {} };
    const bible = S.materialize(draft.bible);
    if (!bible.entries.length) throw new Error("模型未返回有效的结构化设定。请重试生成。");
    const byKey = new Map();
    const kinds = { setup: "铺垫", clue: "伏笔", turn: "转折", payoff: "回收" };
    for (const group of draft.phases) {
      const phase = { id: uid(), title: group.title };
      phases.push(phase);
      for (const entry of group.events) {
        const event = {
          id: uid(), phase: phase.id, title: entry.title, summary: entry.summary,
          day: Math.min(99999, Math.max(day, entry.day ?? (day + 1))),
          type: kinds[entry.kind] ?? (types.includes(entry.kind) ? entry.kind : "铺垫"),
          track: entry.candidate ? "候选" : "主线", cause: "",
          bibleRefs: [...new Set((entry.refs ?? []).map((key) => bible.byKey.get(key)?.id).filter(Boolean))],
        };
        day = event.day;
        records.push([event, entry]);
        events.push(event);
      }
    }
    const { title, genre, brief, setting, rules, roles } = draft;
    const opener = events.find((event) => event.track === "主线");
    const chapters = [{ id: uid(), title: language === "en" ? "Opening" : "开篇", eventIds: opener ? [opener.id] : [], body: "", reviewed: false, provisional: true }];
    const p = { id: uid(), title, genre, premise, brief, setting, rules, roles, phases, events, chapters, graph, language,
      bible: { version: 1, entries: bible.entries, changes: [], proposals: [] }, queue: [], versions: [], updated: now() };
    let previous = S.ROOT;
    for (const [event, entry] of records) {
      const anchor = entry.candidate ? byKey.get(entry.after)?.id ?? previous : previous;
      graph.edges.push(S.makeEdge(anchor, event.id, "route", !entry.candidate));
      if (!entry.candidate) previous = event.id;
      for (const key of entry.causes ?? []) {
        const source = byKey.get(key);
        if (source && !S.connectionError(p, source.id, event.id, "cause")) graph.edges.push(S.makeEdge(source.id, event.id, "cause"));
      }
      if (entry.key && !byKey.has(entry.key)) byKey.set(entry.key, event);
    }
    for (const item of p.bible.entries.filter((item) => item.kind === "scene")) {
      item.eventId = events.find((event) => event.bibleRefs.includes(item.id))?.id ?? "";
    }
    return S.normalize(p);
  }

  async function createFromIdea(useOffline) {
    if (generate.disabled) return;
    const premise = idea.value.trim();
    if (!premise) {
      composer.setAttribute("data-invalid", "");
      idea.setAttribute("aria-invalid", "true");
      status.textContent = t("先写下一点故事灵感。");
      idea.focus();
      return;
    }
    if (native && !useOffline && !modelConfigured) {
      status.textContent = t("请先配置模型，也可以用离线模板开始。");
      offlineStart.hidden = false;
      void openModelSettings();
      return;
    }
    generate.disabled = true;
    offlineStart.disabled = true;
    idea.readOnly = true;
    composer.setAttribute("aria-busy", "true");
    status.textContent = t("正在准备简报与世界观草案…");
    $("#generate-label").textContent = t("生成中");
    $("#spinner").hidden = false;
    try {
      const language = $("#new-story-language").value;
      const draft = native && !useOffline
        ? fromModel(premise, await native.invoke("generate_story", { premise, tone: state.settings.tone, language }), language)
        : S.normalize(fromPremise(premise, language));
      state.projects.push(draft);
      if (route === "home") {
        idea.value = "";
        status.textContent = "";
        openProject(draft.id, "setup");
      } else {
        persist(draft);
        render();
        notify("新草案已保存到作品库。");
      }
    } catch (error) {
      status.textContent = displayError(error);
      if (route !== "home") notify(displayError(error));
      offlineStart.hidden = false;
    } finally {
      generate.disabled = false;
      offlineStart.disabled = false;
      idea.readOnly = false;
      composer.removeAttribute("aria-busy");
      $("#generate-label").textContent = t("生成设定");
      $("#spinner").hidden = true;
    }
  }

  function editNewEvent(opening = null) {
    const p = project();
    eventOpening = opening;
    const parent = getEvent(p, opening?.from);
    const phase = parent?.phase ?? (timelinePhase === "all" ? p.phases[0].id : timelinePhase);
    const phaseIndex = (id) => p.phases.findIndex((item) => item.id === id);
    const index = phaseIndex(phase);
    const lower = Math.max(0, ...p.events.filter((event) => phaseIndex(event.phase) <= index).map((event) => event.day));
    const upper = Math.min(99999, ...p.events.filter((event) => phaseIndex(event.phase) > index).map((event) => event.day));
    const day = opening && parent ? Math.min(parent.day + 1, upper) : Math.min(lower + 1, upper);
    showDialog("添加事件", `<form data-form="new-event" class="stack">
      ${textField("title", "事件标题", "", { required: true })}
      ${selectField("phase", "故事阶段", p.phases.map((item) => option(item.id, item.title, phase)).join(""))}
      <label class="field"><span>故事日序</span><input type="number" name="day" min="0" max="99999" value="${day}" required></label>
      ${selectField("track", "故事线", option("主线", t("主线事件"), opening ? "候选" : timelineTrack) + option("候选", t("候选分支"), opening ? "候选" : timelineTrack))}
      ${textField("summary", "事件内容", "", { multiline: true })}
      <div class="toolbar">${submit("添加到时间线")}</div></form>`);
  }

  function editPhases(p) {
    showDialog("管理故事阶段", `<form data-form="phases" class="stack">
      ${p.phases.map((phase, i) => textField("phase-" + phase.id, "阶段 " + (i + 1), phase.title, { required: true })).join("")}
      ${textField("phase-new", "新增阶段名称（选填）", "")}
      <div class="toolbar">${submit("保存阶段")}</div>
    </form>`);
  }

  function phaseFits(p, phase, day, excluded) {
    const window = S.phaseWindow(p, phase, excluded);
    return window && day >= window.lower && day <= window.upper;
  }

  function phaseContext(p, phase, direction) {
    const items = orderedEvents(p);
    const window = S.phaseWindow(p, phase.id);
    const references = items.filter((item) => item.phase === phase.id);
    const linked = new Set(references.flatMap((item) => item.bibleRefs));
    const withRules = p.bible.entries.filter((entry) => linked.has(entry.id) || !entry.archived && entry.kind === "rule");
    const supplemental = p.bible.entries.filter((entry) => !entry.archived && !withRules.includes(entry)).slice(0, 24);
    return {
      title: p.title, brief: p.brief, language: p.language, direction, phase: phase.title,
      minDay: window.lower, maxDay: window.upper,
      existing: references.map(({ id, title, summary, day }) => ({ id, title, summary, day })),
      bible: [...withRules, ...supplemental].map(({ id, kind, name, summary }) => ({ id, kind, name, summary })),
    };
  }

  async function proposePhase(p, phaseId, count, direction, form) {
    const phase = p.phases.find((item) => item.id === phaseId);
    if (!phase || phaseBusy) return;
    if (!native || !modelConfigured) {
      notify("请在模型设置中配置 AI 服务后再生成。");
      if (native) void openModelSettings();
      return;
    }
    phaseBusy = true;
    form.querySelector('[type="submit"]').disabled = true;
    const context = phaseContext(p, phase, direction);
    try {
      const raw = await native.invoke("propose_phase_events", { context, count });
      if (project() !== p || !dialog.open || !form.isConnected) return;
      const titles = new Set(context.existing.map((item) => item.title.toLowerCase()));
      const suggested = [];
      for (const item of raw) {
        const day = item.day ?? context.minDay;
        const title = item.title.trim();
        if (!title || titles.has(title.toLowerCase()) || day < context.minDay || day > context.maxDay) continue;
        titles.add(title.toLowerCase());
        suggested.push({ id: uid(), title, summary: item.summary, day, phase: phase.id, cause: "",
          type: { setup: "铺垫", clue: "伏笔", turn: "转折", payoff: "回收" }[item.kind] ?? "铺垫",
          track: item.candidate ? "候选" : "主线", bibleRefs: [...new Set(item.refs.filter((id) => S.entry(p, id)))] });
      }
      if (!suggested.length) return notify("AI 没有返回新的有效事件。");
      phaseOffer = { projectId: p.id, phaseId, direction, context: JSON.stringify(context), suggested };
      showDialog("审核阶段事件草案", `<form class="stack" data-form="phase-adopt">
        <p>${html(phase.title)}</p>
        ${suggested.map((item) => `<div class="bible-proposal"><input type="checkbox" name="event" value="${html(item.id)}" aria-label="${html(item.title)}" checked>
          <div><strong>${html(item.title)}</strong><small>${dayText(item.day)} · ${html(item.summary)}</small>
            ${selectField("track-" + item.id, "故事线", option("主线", t("主线事件"), item.track) + option("候选", t("候选分支"), item.track))}
          </div></div>`).join("")}
        <div class="toolbar">${submit("添加所选事件")}</div></form>`);
    } catch (error) {
      notify(displayError(error));
    } finally {
      phaseBusy = false;
      form.querySelector('[type="submit"]').disabled = false;
    }
  }

  function submitForm(form, submitter) {
    const p = project();
    const data = new FormData(form);
    const value = (key) => String(data.get(key) ?? "").trim();
    switch (form.dataset.form) {
      case "source-pin": {
        const chapter = getChapter(p, form.dataset.id);
        if (chapter && dialog.dataset.sourceChapter === chapter.id) pinChapterSource(p, chapter, form, value("source"));
        break;
      }
      case "revise-passage": {
        const chapter = getChapter(p, form.dataset.id);
        if (chapter) void proposePassageEdit(p, chapter, value("direction"), form);
        break;
      }
      case "event-search": {
        const match = matchingEvents(p)[0];
        if (match) revealEvent(p, match.id);
        break;
      }
      case "batch-queue": {
        if (form.dataset.id !== p.id) break;
        const selected = new Set(data.getAll("chapters"));
        if (!selected.size) {
          $("#batch-feedback", form).textContent = t("请至少选择一章。");
          break;
        }
        const eligible = S.unwrittenDrafts(p).filter((chapter) => selected.has(chapter.id));
        if (!eligible.length) {
          $("#batch-feedback", form).textContent = t("没有可以入队的未写章节。");
          break;
        }
        if (addTasks(p, eligible)) {
          dialog.close();
          if (eligible.length < selected.size) notify("已入队。部分章节已写作或已在队列中。");
        }
        break;
      }
      case "model":
        void updateModel(form, data, submitter?.value === "test");
        break;
      case "settings-world": {
        if (!value("title") || !value("brief")) return notify("请填写作品名和简介。");
        for (const key of ["targetLength", "chapterWords"]) {
          const length = value(key);
          if (length) p[key] = Number(length);
          else delete p[key];
        }
        if (settingFields.some((field) => p[field] !== value(field))) {
          p.setupRevision++;
          p.chapters.forEach(S.invalidate);
        }
        for (const field of settingFields) p[field] = value(field);
        setDirtyForm();
        persist(p);
        editingSetup = false;
        render();
        $('[data-action="edit-setup"]', view)?.focus({ preventScroll: true });
        notify("简报与设定已保存。");
        break;
      }
      case "new-event": {
        if (!value("title")) return notify("请为事件填写标题。");
        if (!confirmDiscardEdits()) break;
        const event = { id: uid(), title: value("title"), day: Number(value("day")), phase: value("phase"),
          type: "铺垫", track: value("track"), cause: "", summary: value("summary"), bibleRefs: [] };
        const error = S.insertEvent(p, event, eventOpening);
        if (error) return notify(graphError(error));
        eventOpening = null;
        selectedEvent = event.id;
        editingEvent = "";
        if (timelinePhase !== "all") timelinePhase = event.phase;
        if (timelineTrack !== "all") timelineTrack = event.track;
        dialog.close();
        persist(p);
        render();
        notify("事件已加入时间线。");
        break;
      }
      case "phase-proposal":
        void proposePhase(p, value("phase"), Number(value("count")), value("direction"), form);
        break;
      case "phase-adopt": {
        const draft = phaseOffer;
        if (draft?.projectId !== p.id) break;
        const phase = p.phases.find((item) => item.id === draft.phaseId);
        if (!phase || JSON.stringify(phaseContext(p, phase, draft.direction)) !== draft.context) return notify("时间线已变动，请重新预览。");
        const picked = new Set(data.getAll("event"));
        const accepted = draft.suggested.filter((item) => picked.has(item.id)).sort((a, b) => a.day - b.day);
        if (!accepted.length) return notify("请至少选择一个新条目。");
        if (!confirmDiscardEdits()) break;
        const added = [];
        for (const item of accepted) {
          item.track = value("track-" + item.id) === "候选" ? "候选" : "主线";
          if (!S.insertEvent(p, item)) added.push(item);
        }
        if (!added.length) return notify("所选事件无法接入当前时间线。");
        selectedEvent = canvasFocus = added[0].id;
        timelinePhase = phase.id;
        timelineTrack = "all";
        phaseOffer = null;
        dialog.close();
        persist(p);
        render();
        notify(added.length === accepted.length ? "所选事件已加入时间线。" : "部分事件已加入，其余事件与时间线冲突。");
        break;
      }
      case "event": {
        const event = getEvent(p, form.dataset.id);
        if (!event || !value("title")) return;
        const newPhase = value("phase");
        const newDay = Number(value("day"));
        if (!phaseFits(p, newPhase, newDay, event.id)) return notify("故事日序超出该阶段与相邻阶段的时间范围。");
        const updated = { ...event, title: value("title"), phase: newPhase, type: value("type"), summary: value("summary"), day: newDay,
          bibleRefs: data.getAll("bibleRefs").filter((key) => S.entry(p, key)) };
        if (newDay !== event.day || newPhase !== event.phase) {
          const backward = p.graph.edges.some((link) => {
            if (link.from !== event.id && link.to !== event.id) return false;
            const before = link.from === event.id ? updated : getEvent(p, link.from);
            const after = link.to === event.id ? updated : getEvent(p, link.to);
            return before && after && S.compare(p, before, after) > 0;
          });
          if (backward) return notify(graphError("backward"));
        }
        if (JSON.stringify(updated) !== JSON.stringify(event)) {
          Object.assign(event, updated);
          S.invalidateEvents(p, [event.id, ...p.graph.edges.filter((edge) => edge.kind === "cause" && edge.from === event.id).map((edge) => edge.to)]);
        }
        setDirtyForm();
        if (timelinePhase !== "all") timelinePhase = newPhase;
        editingEvent = "";
        persist(p);
        render();
        notify("事件已保存。");
        break;
      }
      case "graph-connect": {
        const [from, to, kind] = [value("from"), value("to"), value("kind")];
        const error = S.connectionError(p, from, to, kind);
        if (error) return notify(graphError(error));
        if (!confirmDiscardEdits()) break;
        p.graph.edges.push(S.makeEdge(from, to, kind));
        if (kind === "cause") S.invalidateEvents(p, [to]);
        S.sync(p);
        dialog.close();
        persist(p);
        render();
        break;
      }
      case "bible-entry": {
        if (!value("name")) return;
        let item = S.entry(p, form.dataset.id);
        const kind = item?.kind ?? bibleKind;
        if (p.bible.entries.some((old) => old !== item && old.kind === kind && old.name.toLowerCase() === value("name").toLowerCase())) {
          return notify("同类型设定中已有这个名称。");
        }
        const fields = {};
        const links = {};
        for (const key of Object.keys(S.categories[kind][2])) {
          if (value("field-" + key)) fields[key] = value("field-" + key);
          const checked = data.getAll("link-" + key).filter((ref) => {
            const target = S.entry(p, ref);
            return target && target !== item && linkTypesForField(key, target, item);
          });
          if (checked.length) links[key] = checked;
        }
        if (!item) {
          item = S.makeEntry(kind, value("name"));
          p.bible.entries.push(item);
        } else { S.invalidateEntry(p, item.id); }
        Object.assign(item, { name: value("name"), summary: value("summary"), fields, links,
          eventId: kind === "scene" ? getEvent(p, value("eventId"))?.id ?? "" : "",
          chapterId: kind === "scene" ? getChapter(p, value("chapterId"))?.id ?? "" : "" });
        S.invalidateEntry(p, item.id);
        if (kind === "rule") p.chapters.forEach(S.invalidate);
        bibleSelected = item.id;
        bibleEditing = false;
        setDirtyForm();
        bibleQuery = "";
        persist(p);
        render();
        notify("设定已保存。");
        break;
      }
      case "bible-proposal": {
        if (bibleOffer?.projectId !== p.id) break;
        const accepted = bibleOffer.candidates.filter((item) => data.getAll("entry").includes(item.id) &&
          !p.bible.entries.some((old) => item.kind === old.kind && item.name.toLowerCase() === old.name.toLowerCase()));
        if (!accepted.length) return notify("请至少选择一个新条目。");
        const allowed = new Set([...p.bible.entries, ...accepted].map((item) => item.id));
        for (const item of accepted) {
          for (const field of Object.keys(item.links)) item.links[field] = item.links[field].filter((key) => allowed.has(key));
        }
        p.bible.entries.push(...accepted);
        if (accepted.some((item) => item.kind === "rule")) p.chapters.forEach(S.invalidate);
        bibleOffer = null;
        dialog.close();
        bibleKind = accepted[0].kind;
        bibleSelected = accepted[0].id;
        bibleQuery = "";
        persist(p);
        render();
        notify("所选设定已保存。");
        break;
      }
      case "phases": {
        if (p.phases.some((phase) => !value("phase-" + phase.id))) return notify("阶段名称不能为空。");
        if (!confirmDiscardEdits()) break;
        for (const phase of p.phases) phase.title = value("phase-" + phase.id);
        if (value("phase-new")) p.phases.push({ id: uid(), title: value("phase-new") });
        dialog.close();
        persist(p);
        render();
        notify("故事阶段已保存。");
        break;
      }
      case "new-chapter": {
        if (!value("title")) return notify("请填写章节标题。");
        if (!confirmDiscardEdits()) break;
        const chapter = { id: uid(), title: value("title"), beat: value("beat"), eventIds: [], body: "", reviewed: false, revision: 0 };
        p.chapters.push(chapter);
        selectedChapter = chapter.id;
        dialog.close();
        persist(p);
        render();
        notify("章节已添加。");
        break;
      }
      case "milestone-plan":
        void offerMilestone(p, value("event"), Number(value("count")), value("direction"), form);
        break;
      case "milestone-adopt": {
        const plan = chapterProposal;
        if (!plan || plan.projectId !== p.id || !plan.sourceEvent) break;
        const item = getEvent(p, plan.sourceEvent);
        if (item?.track !== "主线" || JSON.stringify(milestoneContext(p, item, plan.direction)) !== plan.context) {
          return notify("时间线或章纲已变动，请重新规划。");
        }
        const after = value("after");
        const index = after ? p.chapters.findIndex((chapter) => chapter.id === after) : p.chapters.length - 1;
        if (after && index === -1) return notify("找不到插入位置。");
        if (!confirmDiscardEdits()) break;
        p.chapters.splice(index + 1, 0, ...plan.chapters);
        p.chapters.slice(index + 1 + plan.chapters.length, index + 2 + plan.chapters.length).forEach(S.invalidate);
        selectedChapter = plan.chapters[0].id;
        chapterProposal = null;
        dialog.close();
        persist(p);
        navigate("chapters");
        notify("章节草案已应用。");
        break;
      }
      case "chapter": {
        const chapter = getChapter(p, form.dataset.id);
        if (!chapter || !applyChapterPlan(p, chapter, form)) return;
        persist(p);
        render();
        notify("章节编排已保存。");
        break;
      }
      case "preferences": {
        state.settings.words = Number(value("words"));
        state.settings.tone = value("tone");
        state.settings.motion = data.has("motion");
        setDirtyForm();
        setMotion();
        persist();
        notify("工作台设置已保存。");
        break;
      }
    }
  }

  const editorReplacingActions = new Set([
    "bible-kind", "bible-select", "new-bible", "cancel-bible", "cancel-setup", "timeline-mode", "graph-kind",
    "filter-phase", "filter-track", "select-event", "cancel-event-edit", "open-reference-chapter",
    "confirm-branch", "remove-graph-edge", "split-chapters", "apply-chapters", "select-chapter", "chapter-up", "chapter-down", "edit-chapter",
  ]);

  function handleAction(key, id) {
    const p = project();
    if (editorReplacingActions.has(key) && !confirmDiscardEdits()) return;
    switch (key) {
      case "chapter-sources": {
        const chapter = getChapter(p, id);
        if (!chapter) break;
        if (dirtyForm) return notify("先保存编排，再查看本章参考资料。");
        showChapterSources(p, chapter);
        break;
      }
      case "remove-source-pin": {
        const chapter = getChapter(p, dialog.dataset.sourceChapter);
        if (!chapter?.referencePins?.some((item) => item.chapterId === id)) break;
        chapter.referencePins = chapter.referencePins.filter((item) => item.chapterId !== id);
        S.invalidate(chapter);
        persist(p);
        render();
        showChapterSources(p, chapter);
        break;
      }
      case "edit-passage": {
        const chapter = getChapter(p, id);
        if (chapter) offerPassageEdit(p, chapter);
        break;
      }
      case "apply-passage": {
        const offer = passageOffer;
        const chapter = offer && getChapter(p, offer.chapterId);
        if (!chapter || offer.projectId !== p.id || !offer.signature) break;
        const body = S.applyPassage(chapter, offer.selection, offer.replacement);
        if (body === null || JSON.stringify(chapterContext(p, chapter)) !== offer.signature) {
          $("#passage-result-feedback", dialog).textContent = t("正文或参考资料已变动，请重新生成改写。");
          break;
        }
        const scroll = $("#chapter-body", view)?.scrollTop ?? 0;
        snapshot(p, chapter, "局部改写前");
        S.replaceBody(p, chapter, body);
        delete chapter.provisional;
        snapshot(p, chapter, "局部改写");
        passageOffer = null;
        dialog.close();
        persist(p);
        render();
        const box = $("#chapter-body", view);
        if (box) {
          box.focus({ preventScroll: true });
          box.setSelectionRange(offer.selection.start, offer.selection.start);
          box.scrollTop = scroll;
        }
        notify("选区已更新，已保存改写前版本。");
        break;
      }
      case "home":
        navigate("home");
        if (route === "home") idea.focus();
        break;
      case "model-settings": void openModelSettings(); break;
      case "offline-start": void createFromIdea(true); break;
      case "open-project": openProject(id); break;
      case "import-project": chooseArchive(); break;
      case "confirm-import": {
        if (!importOffer) break;
        const imported = importOffer;
        importOffer = null;
        state.projects.push(imported);
        dialog.close();
        openProject(imported.id);
        void flushWorkspace().then(() => notify("作品备份已恢复。")).catch(() => notify("本地数据库保存失败。请稍后重试或导出备份。"));
        break;
      }
      case "open-bible": {
        const item = S.entry(p, id);
        if (!item || !confirmDiscardEdits()) break;
        bibleKind = item.kind;
        bibleSelected = id;
        bibleQuery = "";
        if (item.archived) bibleArchived = true;
        navigate("bible");
        break;
      }
      case "bible-kind":
      case "bible-select":
      case "new-bible":
      case "edit-bible":
      case "cancel-bible": {
        if (key === "bible-kind" && Object.hasOwn(S.categories, id)) {
          bibleKind = id;
          bibleSelected = "";
          bibleQuery = "";
        }
        if (key === "bible-select") bibleSelected = id;
        if (key === "new-bible") bibleSelected = "";
        bibleEditing = key === "new-bible" || key === "edit-bible";
        render();
        if (bibleEditing) $('.bible-detail input[name="name"]', view)?.focus();
        break;
      }
      case "archive-bible": {
        const item = S.entry(p, id);
        if (!item) break;
        item.archived = !item.archived;
        S.invalidateEntry(p, id);
        if (item.kind === "rule") p.chapters.forEach(S.invalidate);
        if (item.archived && !bibleArchived) bibleSelected = "";
        persist(p);
        render();
        break;
      }
      case "generate-bible": void proposeBible(p, id); break;
      case "timeline-mode":
        state.settings.timelineView = id;
        timelinePhase = "all";
        timelineTrack = "all";
        persist();
        render();
        break;
      case "graph-kind":
        edgeKind = id;
        render();
        break;
      case "connect-from": {
        const from = getEvent(p, id);
        if (!from) break;
        showDialog("添加连接", `<form class="stack" data-form="graph-connect">
          ${selectField("kind", "连接类型", option("route", t("故事路线"), edgeKind) + option("cause", t("直接因果"), edgeKind))}
          ${selectField("from", "起始节点", option(S.ROOT, t("故事起点"), id) + orderedEvents(p).map((event) => option(event.id, event.title, id)).join(""))}
          ${selectField("to", "目标事件", orderedEvents(p).filter((event) => event.id !== id).map((event) => option(event.id, event.title)).join(""))}
          <div class="toolbar">${submit("添加连接")}</div></form>`);
        break;
      }
      case "remove-graph-edge": {
        const edge = p.graph.edges.find((item) => item.id === id);
        if (!edge) break;
        const before = S.mainPath(p);
        p.graph.edges = p.graph.edges.filter((item) => item !== edge);
        S.affectedByRoute(p, { before, after: S.mainPath(p) }).forEach(S.invalidate);
        if (edge.kind === "cause") S.invalidateEvents(p, [edge.to]);
        S.sync(p);
        dialog.close();
        persist(p);
        render();
        break;
      }
      case "edit-setup":
        editingSetup = true;
        render();
        $("#story-settings input", view)?.focus({ preventScroll: true });
        break;
      case "cancel-setup":
        editingSetup = false;
        render();
        $('[data-action="edit-setup"]', view)?.focus({ preventScroll: true });
        break;
      case "filter-phase":
      case "filter-track": {
        if (key === "filter-phase") timelinePhase = id;
        else timelineTrack = id;
        editingEvent = "";
        render();
        view.querySelector(`button[data-action="${key}"][aria-pressed="true"]`)?.focus({ preventScroll: true });
        break;
      }
      case "select-event":
        selectedEvent = id;
        editingEvent = "";
        render();
        view.querySelector('[aria-current="true"]')?.focus({ preventScroll: true });
        break;
      case "edit-event":
        editingEvent = id;
        render();
        $(".inspector-form input[name='title']", view)?.focus({ preventScroll: true });
        break;
      case "cancel-event-edit":
        editingEvent = "";
        render();
        $("[data-action='edit-event']", view)?.focus({ preventScroll: true });
        break;
      case "open-cause":
      case "open-event":
      case "reveal-event":
        revealEvent(p, id);
        break;
      case "open-reference-chapter":
        selectedChapter = id;
        navigate("chapters");
        break;
      case "new-event": editNewEvent(); break;
      case "propose-phase": {
        const activePhase = getEvent(p, selectedEvent)?.phase ?? p.phases[0].id;
        showDialog("补充阶段事件", `<form class="stack" data-form="phase-proposal">
          ${selectField("phase", "故事阶段", p.phases.map((phase) => option(phase.id, phase.title, activePhase)).join(""))}
          <label class="field"><span>${t("事件数量")}</span><input name="count" type="number" min="1" max="12" value="4" required></label>
          ${textField("direction", "补充方向（选填）", "", { multiline: true })}
          <div class="toolbar">${submit("生成事件草案")}</div></form>`);
        break;
      }
      case "manage-phases": editPhases(p); break;
      case "adopt-event": previewBranch(p, id); break;
      case "adopt-edge": {
        const link = p.graph.edges.find((edge) => edge.id === id);
        if (link) previewBranch(p, link.to, link.id);
        break;
      }
      case "confirm-branch": {
        if (!branchOffer || branchOffer.id !== p.id || branchOffer.signature !== JSON.stringify(p.graph.edges)) return notify("时间线已变动，请重新预览。");
        const preview = S.routePreview(p, branchOffer.key, branchOffer.via);
        if (!preview) break;
        S.affectedByRoute(p, preview).forEach(S.invalidate);
        p.graph.edges = preview.edges;
        S.sync(p);
        selectedEvent = branchOffer.key;
        branchOffer = null;
        timelineTrack = "all";
        dialog.close();
        persist(p);
        render();
        notify("主线路线已更新。");
        break;
      }
      case "new-chapter":
        showDialog("新增章节", `<form data-form="new-chapter" class="stack">
          ${textField("title", "章节标题", "", { required: true })}
          ${textField("beat", "章纲", "", { multiline: true })}<div class="toolbar">${submit("新增章节")}</div>
        </form>`);
        break;
      case "split-chapters": void offerChapters(p); break;
      case "plan-milestone": editMilestone(p, id); break;
      case "apply-chapters": {
        if (chapterProposal?.projectId !== p.id || chapterProposal.sourceEvent) break;
        if (JSON.stringify(unassignedEvents(p).map((entry) => entry.id)) !== JSON.stringify(chapterProposal.eventIds)) {
          dialog.close();
          chapterProposal = null;
          return notify("时间线已变动。请重新生成章节草案。");
        }
        p.chapters = p.chapters.filter((chapter) => !chapter.provisional || chapter.body.trim());
        p.chapters.push(...chapterProposal.chapters);
        selectedChapter = chapterProposal.chapters[0].id;
        chapterProposal = null;
        dialog.close();
        persist(p);
        render();
        notify("章节草案已应用。");
        break;
      }
      case "batch-draft": {
        const form = $('[data-form="chapter"]', view);
        const chapter = activeChapter(p);
        if (dirtyForm && form && chapter) {
          if (!applyChapterPlan(p, chapter, form)) break;
          persist(p);
          render();
        }
        offerBatch(p);
        break;
      }
      case "select-chapter":
        selectedChapter = id;
        render();
        $('[aria-current="true"]', view)?.focus({ preventScroll: true });
        break;
      case "chapter-up":
      case "chapter-down": {
        const old = p.chapters.findIndex((chapter) => chapter.id === id);
        if (reorder(p.chapters, old, key === "chapter-up" ? -1 : 1)) {
          p.chapters.slice(Math.max(0, old - 1), old + 3).forEach(S.invalidate);
          selectedChapter = id;
          persist(p);
          render();
          notify("章节阅读顺序已调整。");
        }
        break;
      }
      case "reference-up":
      case "reference-down": {
        const chapter = activeChapter(p);
        const form = $('[data-form="chapter"]', view);
        if (!chapter || !form || !applyChapterPlan(p, chapter, form)) break;
        if (reorder(chapter.eventIds, chapter.eventIds.indexOf(id), key === "reference-up" ? -1 : 1)) S.invalidate(chapter);
        persist(p);
        render();
        break;
      }
      case "enqueue": {
        const chapter = getChapter(p, id);
        const form = $('[data-form="chapter"]', view);
        if (!chapter) break;
        if (dirtyForm && form) {
          if (!applyChapterPlan(p, chapter, form)) break;
          persist(p);
          render();
        }
        addTasks(p, [chapter]);
        break;
      }
      case "toggle-queue":
        p.queuePaused = !p.queuePaused;
        persist(p);
        render();
        if (!p.queuePaused) void runQueue();
        break;
      case "cancel-waiting": {
        const count = p.queue.filter((job) => job.status === "queued").length;
        if (!count || !globalThis.confirm(local(`取消 ${formatCount(count)} 个待生成任务？`, `Cancel ${formatCount(count)} waiting jobs?`))) break;
        S.cancelWaitingDrafts(p);
        persist(p);
        render();
        notify("已取消待生成任务。");
        break;
      }
      case "stop-job": {
        const task = p.queue.find((entry) => entry.id === id);
        if (!task || !["queued", "running"].includes(task.status)) break;
        if (scheduledTask?.id === id && scheduledTask.projectId === p.id) {
          if (scheduledTask.remote) {
            void native.invoke("cancel_manuscript", { requestId: scheduledTask.requestId }).catch(() => {});
          }
          scheduledTask = null;
        }
        task.status = "stopped";
        persist(p);
        render();
        runQueue();
        notify("已取消生成任务。");
        break;
      }
      case "retry-job": {
        const task = p.queue.find((entry) => entry.id === id && ["stopped", "failed"].includes(entry.status));
        if (!task) break;
        if (p.queue.some((entry) => entry.chapterId === task.chapterId && ["running", "queued"].includes(entry.status))) {
          return notify("该章已有一个待完成的生成任务。");
        }
        task.status = "queued";
        delete task.error;
        task.date = now();
        persist(p);
        render();
        runQueue();
        break;
      }
      case "task-result": {
        const task = p.queue.find((entry) => entry.id === id && entry.status === "done");
        if (!task) break;
        const chapter = getChapter(p, task.chapterId);
        openDraft(task.chapterTitle + " · 生成稿", task.output, chapter ? `<div class="toolbar">
          ${action("edit-chapter", "打开章节正文", { id: chapter.id })}
          ${chapter.body.trim() !== task.output.trim() ? action("use-generated-draft", "采用生成稿", { id, style: "primary" }) : ""}
        </div>` : "");
        break;
      }
      case "use-generated-draft": {
        const task = p.queue.find((entry) => entry.id === id && entry.status === "done");
        const chapter = task && getChapter(p, task.chapterId);
        if (!task?.output.trim() || !chapter) break;
        void adoptGeneratedDraft(p, task, chapter).catch((error) => notify(displayError(error)));
        break;
      }
      case "edit-chapter":
        selectedChapter = id;
        dialog.close();
        navigate("editor");
        break;
      case "run-review": {
        const chapter = getChapter(p, id);
        if (!chapter) break;
        void checkManuscript(p, chapter);
        break;
      }
      case "approve-draft": {
        const chapter = getChapter(p, id);
        if (!chapter?.body.trim() || !writableChapter(p, chapter)) break;
        chapter.reviewed = true;
        chapter.stale = false;
        persist(p);
        render();
        notify("已标记为审阅通过。");
        break;
      }
      case "approve-canon":
      case "reject-canon": {
        const proposal = p.bible.proposals.find((item) => item.id === id);
        if (!proposal) break;
        if (key === "approve-canon") {
          const error = S.accept(p, proposal, now());
          if (error) return notify(graphError(error));
        }
        p.bible.proposals = p.bible.proposals.filter((item) => item !== proposal);
        persist(p);
        render();
        if (key === "approve-canon") notify("设定变更已写入正史。");
        break;
      }
      case "snapshot": {
        const chapter = getChapter(p, id);
        if (!chapter || !snapshot(p, chapter, "手动保存")) return notify("正文为空，暂时没有可保存的版本。");
        persist(p);
        notify("已保存正文版本。");
        break;
      }
      case "view-version":
      case "restore-version": {
        const item = p.versions.find((entry) => entry.id === id);
        if (!item) break;
        openDraft(item.chapterTitle + " · " + item.label, item.body, key === "restore-version"
          ? `<p class="status">恢复前会保留当前正文的副本。</p><div class="toolbar">${action("confirm-restore", "恢复此版本", { id, style: "primary" })}</div>`
          : "");
        break;
      }
      case "confirm-restore": {
        const item = p.versions.find((entry) => entry.id === id);
        const chapter = item && getChapter(p, item.chapterId);
        if (!chapter) break;
        snapshot(p, chapter, "恢复前备份");
        S.replaceBody(p, chapter, item.body);
        selectedChapter = chapter.id;
        persist(p);
        dialog.close();
        navigate("editor");
        notify("已恢复所选版本。");
        break;
      }
      case "export":
        if (["md", "txt", "json"].includes(id)) exportProject(p, id);
        break;
    }
  }

  async function initialize() {
    localizeShell();
    if (native) {
      generate.disabled = true;
      try {
        const [, value] = await Promise.all([loadWorkspace(), native.invoke("read_settings").catch(() => null)]);
        modelConfigured = Boolean(value?.baseUrl && value?.model);
      } catch (error) {
        status.textContent = displayError(error);
        return;
      }
      native.onSave(async () => {
        if (!confirmDiscardEdits()) return false;
        await flushWorkspace();
        return true;
      });
      generate.disabled = false;
    }
    state.projects.forEach(S.normalize);
    localizeShell();
    $("#new-story-language").value = interfaceLanguage();
    offlineStart.hidden = false;
    motion.addEventListener("click", () => {
      state.settings.motion = !state.settings.motion;
      setMotion();
      persist();
    });
    document.addEventListener("click", (event) => {
      const control = event.target.closest("button");
      if (!control) return;
      if (control.dataset.route) {
        navigate(control.dataset.route);
      } else if (control.dataset.action) handleAction(control.dataset.action, control.dataset.id);
    });
    document.addEventListener("submit", (event) => {
      if (!event.target.matches("[data-form]")) return;
      event.preventDefault();
      submitForm(event.target, event.submitter);
    });
    workflow.addEventListener("change", (event) => {
      if (event.target.id === "workflow-tools" && event.target.value && !navigate(event.target.value)) {
        event.target.value = utilityViews.some(([id]) => id === route) ? route : "";
      }
    });
    $("#interface-language").addEventListener("change", (event) => {
      if (!confirmDiscardEdits()) { event.target.value = interfaceLanguage(); return; }
      state.settings.locale = event.target.value;
      bibleEditing = false;
      localizeShell();
      $("#generate-label").textContent = t(generate.disabled ? "生成中" : "生成设定");
      status.textContent = "";
      persist();
      render();
    });
    view.addEventListener("change", (event) => {
      if (event.target.id === "canvas-phase" && event.target.value) {
        const p = project();
        const matches = orderedEvents(p).filter((item) => item.phase === event.target.value);
        const item = matches.find((item) => item.track === "主线") ?? matches[0];
        if (!item) return notify("待添加事件");
        if (!confirmDiscardEdits()) { event.target.value = ""; return; }
        selectedEvent = canvasFocus = item.id;
        editingEvent = "";
        render();
      }
      if (event.target.id === "chapter-filter") {
        chapterFilter = event.target.value;
        updateChapterRows();
      }
      if (event.target.name === "project-language") {
        const p = project();
        if (p.language !== event.target.value) {
          p.language = event.target.value;
          p.setupRevision++;
          p.chapters.forEach(S.invalidate);
          persist(p);
          notify("作品写作语言已更新。");
        }
      }
      if (event.target.id === "bible-archived") {
        bibleArchived = event.target.checked;
        $("#bible-list", view).innerHTML = bibleList(project().bible.entries.filter(bibleMatch));
      }
    });
    dialog.addEventListener("change", (event) => {
      const sourceForm = event.target.closest('form[data-form="source-pin"]');
      if (sourceForm && event.target.name === "source") {
        const p = project();
        const chapter = getChapter(p, sourceForm.dataset.id);
        const source = chapter && S.chapterSources(p, chapter).options.find((item) => item.id === event.target.value);
        $("#source-excerpt-field", sourceForm).hidden = !source;
        $("#source-passage", sourceForm).value = source?.body ?? "";
        $("#source-pin-submit", sourceForm).disabled = !source;
        $("#source-feedback", sourceForm).textContent = "";
        return;
      }
      const form = event.target.closest('form[data-form="batch-queue"]');
      if (!form) return;
      const boxes = [...form.querySelectorAll('input[name="chapters"]')];
      const selectAll = $("#batch-all", form);
      if (event.target === selectAll) {
        for (const box of boxes) box.checked = selectAll.checked;
      }
      const count = boxes.filter((box) => box.checked).length;
      selectAll.checked = count === boxes.length;
      selectAll.indeterminate = count > 0 && count < boxes.length;
      $("#batch-count", form).textContent = selectedBatchText(count);
      $("#batch-feedback", form).textContent = "";
    });
    dialog.addEventListener("close", () => { passageOffer = null; });
    view.addEventListener("input", (event) => {
      const edited = event.target.closest("form[data-form]")?.dataset.form;
      if (["settings-world", "bible-entry", "event", "chapter", "preferences"].includes(edited)) setDirtyForm(edited);
      if (event.target.id === "event-search") {
        eventQuery = event.target.value;
        const results = $("#event-results", view);
        results.hidden = !eventQuery.trim();
        results.innerHTML = results.hidden ? "" : timelineHits(project());
      }
      if (event.target.id === "chapter-search") {
        chapterQuery = event.target.value;
        updateChapterRows();
      }
      if (event.target.matches(".bible-catalog .bible-search")) {
        bibleQuery = event.target.value;
        $("#bible-list", view).innerHTML = bibleList(project().bible.entries.filter(bibleMatch));
      }
      if (!event.target.matches("#chapter-body")) return;
      const p = project();
      const chapter = getChapter(p, event.target.dataset.chapter);
      if (!chapter) return;
      const hadReport = Boolean(S.currentReview(chapter));
      S.replaceBody(p, chapter, event.target.value);
      delete chapter.provisional;
      $("#chapter-count").textContent = formatCount(letterCount(chapter.body));
      const approve = $('[data-action="approve-draft"]', view);
      if (approve) approve.disabled = !chapter.body.trim() || !writableChapter(p, chapter);
      const rewrite = $('[data-action="edit-passage"]', view);
      if (rewrite) rewrite.disabled = !chapter.body.trim();
      const panel = $(".review-panel", view);
      if (panel && (hadReport || panel.querySelector(".chip.done, .canon-history button:not([disabled])"))) {
        panel.outerHTML = localizeView(reviewPanel(p, chapter));
      }
      persist(p);
    });
    idea.addEventListener("input", () => {
      composer.removeAttribute("data-invalid");
      idea.removeAttribute("aria-invalid");
      if (!generate.disabled) status.textContent = "";
    });
    idea.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" || !(event.ctrlKey || event.metaKey) || event.isComposing || event.keyCode === 229) return;
      event.preventDefault();
      if (!generate.disabled) composer.requestSubmit();
    });
    composer.addEventListener("submit", (event) => {
      event.preventDefault();
      void createFromIdea(false);
    });
    for (const saved of state.projects) {
      for (const task of saved.queue) {
        if (task.status === "running") task.status = "queued";
      }
    }
    void runQueue();
  }

  void initialize();
})();
