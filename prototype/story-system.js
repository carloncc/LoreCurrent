(() => {
  const ROOT = "@story";
  const MAX_REFERENCE_PINS = 6;
  const MAX_PASSAGE = 6000;
  const categories = {
    character: ["人物", "Characters", { aliases: "别名|Aliases", identity: "身份|Identity", motivation: "动机|Motivation", rank: "等级|Rank", abilities: "能力|Abilities", faction: "所属势力|Faction", relationships: "人物关系|Relationships", firstAppearance: "首次登场|First appearance" }],
    location: ["地点", "Locations", { region: "区域|Region", atmosphere: "氛围|Atmosphere", terrain: "地形|Terrain", restrictions: "地点规则|Local rules", faction: "控制势力|Controlling faction", access: "进入方式|Access", resources: "资源|Resources" }],
    scene: ["剧情场景", "Scenes", { location: "发生地点|Location", viewpoint: "视角人物|Point of view", participants: "参与者|Participants", conflict: "冲突|Conflict", outcome: "结果|Outcome" }],
    faction: ["势力", "Factions", { goals: "目标|Goals", structure: "组织结构|Structure", members: "成员|Members", territory: "领地|Territory", resources: "资源|Resources", allies: "盟友|Allies", enemies: "敌对势力|Enemies" }],
    rule: ["世界规则与体系", "Rules & Systems", { progression: "成长体系|Progression", mechanics: "运行机制|Mechanics", cost: "代价|Cost", limits: "限制|Limits" }],
    item: ["物品", "Items", { origin: "来历|Origin", owner: "持有者|Owner", abilities: "用途|Abilities", limits: "限制|Limits" }],
    relationship: ["关系", "Relationships", { parties: "涉及对象|Parties", nature: "关系性质|Nature", stakes: "利害|Stakes", status: "关系状态|Status" }],
    foreshadow: ["伏笔", "Foreshadowing", { clue: "线索|Clue", payoff: "预期回收|Payoff", status: "回收状态|Status" }],
  };
  const linkKinds = { faction: ["faction"], location: ["location"], viewpoint: ["character"], participants: ["character"], members: ["character"], territory: ["location"], allies: ["faction"], enemies: ["faction"], owner: ["character", "faction"], parties: ["character", "faction"], relationships: ["character", "relationship"] };
  const id = () => globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2);
  const compare = (p, a, b) => p.phases.findIndex((v) => v.id === a.phase) - p.phases.findIndex((v) => v.id === b.phase) || a.day - b.day;
  const ordered = (p) => [...p.events].sort((a, b) => compare(p, a, b));
  const event = (p, key) => p.events.find((v) => v.id === key);
  const entry = (p, key) => p.bible.entries.find((v) => v.id === key);
  const makeEdge = (from, to, kind, selected = false) => ({ id: id(), from, to, kind, selected });
  const mainPath = (p, edges = p.graph.edges) => {
    const selected = new Map(edges.filter((edge) => edge.kind === "route" && edge.selected).map((edge) => [edge.from, edge.to]));
    const ids = new Set(p.events.map((item) => item.id));
    const path = [];
    const visited = new Set([ROOT]);
    let current = ROOT;
    while (true) {
      const next = selected.get(current);
      if (!next || visited.has(next) || !ids.has(next)) return path;
      path.push(next);
      visited.add(next);
      current = next;
    }
  };
  function sync(p) {
    const main = new Set(mainPath(p));
    for (const item of p.events) {
      item.track = main.has(item.id) ? "主线" : "候选";
      item.cause = p.graph.edges.find((edge) => edge.kind === "cause" && edge.to === item.id)?.from ?? "";
    }
  }
  function makeEntry(kind, name, summary = "", fields = {}) {
    return { id: id(), kind, name, summary, fields, links: {}, eventId: "", chapterId: "", archived: false };
  }
  function normalize(p) {
    p.language ??= "zh-CN";
    p.setupRevision ??= 0;
    p.bible ??= { version: 1, entries: [], changes: [], proposals: [] };
    if (!p.graph) {
      const items = ordered(p);
      const edges = [];
      let last = ROOT;
      for (const item of items) {
        if (event(p, item.cause) && item.cause !== item.id) edges.push(makeEdge(item.cause, item.id, "cause"));
        if (item.track === "主线") {
          edges.push(makeEdge(last, item.id, "route", true));
          last = item.id;
        } else {
          const parent = event(p, item.cause);
          edges.push(makeEdge(parent && compare(p, parent, item) <= 0 ? parent.id : last, item.id, "route"));
        }
      }
      p.graph = { version: 1, positions: p.legacyPositions ?? {}, edges };
      delete p.legacyPositions;
    }
    for (const item of p.events) item.bibleRefs ??= [];
    for (const chapter of p.chapters) chapter.revision ??= 0;
    if ((p.id === "rain-city-demo" || p.scenario === "rain-city") && !p.bible.seeded && !p.bible.entries.length) {
      const protagonist = makeEntry("character", "闻遥", "调查雨城的市政地图师。", { identity: "市政地图师", motivation: "证明雨夜之城的存在", rank: "实习地图师" });
      const city = makeEntry("location", "雨夜之城", "每次降雨时与临港重叠的旧城。", { access: "在第七声钟响后进入" });
      const guild = makeEntry("faction", "临港测绘局", "维护临港公共地图。", { goals: "保障城市坐标一致" });
      const rule = makeEntry("rule", "地标交换", "", { cost: "描绘一个旧城坐标会抹除一个现实地标" });
      const scene = makeEntry("scene", "雨中的测绘", "", { conflict: "地图上出现一条不存在的街" });
      const instrument = makeEntry("item", "临港基准图", "地图师用于测定坐标的公共基准图。");
      const relationship = makeEntry("relationship", "地图师与测绘局", "", { nature: "雇佣关系", status: "任职" });
      const clue = makeEntry("foreshadow", "第七声钟响", "", { clue: "正常报时只响六声", payoff: "发现旧城开启条件" });
      protagonist.links.faction = [guild.id];
      scene.links = { location: [city.id], viewpoint: [protagonist.id], participants: [protagonist.id] };
      instrument.links.owner = [guild.id];
      relationship.links.parties = [protagonist.id, guild.id];
      scene.eventId = "e1";
      scene.chapterId = "c1";
      p.bible.entries.push(protagonist, city, guild, rule, scene, instrument, relationship, clue);
      if (event(p, "e1")) event(p, "e1").bibleRefs = [protagonist.id, city.id, instrument.id, clue.id];
      if (event(p, "e2")) event(p, "e2").bibleRefs = [protagonist.id, rule.id, guild.id];
      if (event(p, "e4")) event(p, "e4").bibleRefs = [protagonist.id, rule.id];
      p.bible.seeded = true;
    }
    sync(p);
    return p;
  }
  function connectionError(p, from, to, kind, edges = p.graph.edges, replacement) {
    const a = from === ROOT ? null : (replacement?.id === from ? replacement : event(p, from));
    const b = replacement?.id === to ? replacement : event(p, to);
    if (!b || (!a && (from !== ROOT || kind !== "route"))) return "missing";
    if (from === to) return "self";
    if (edges.some((edge) => edge.from === from && edge.to === to && edge.kind === kind)) return "duplicate";
    const outgoing = new Map();
    for (const edge of edges) {
      const targets = outgoing.get(edge.from) ?? [];
      targets.push(edge.to);
      outgoing.set(edge.from, targets);
    }
    const pending = [to];
    const seen = new Set();
    while (pending.length) {
      const cur = pending.pop();
      if (cur === from) return "cycle";
      if (seen.has(cur)) continue;
      seen.add(cur);
      pending.push(...(outgoing.get(cur) ?? []));
    }
    if (a && compare(p, a, b) > 0) return "backward";
    return "";
  }
  function routePreview(p, target, via) {
    const choices = new Map();
    const visited = new Set();
    function walk(node) {
      if (node === ROOT) return true;
      if (visited.has(node)) return false;
      visited.add(node);
      const parents = p.graph.edges.filter((edge) => edge.kind === "route" && edge.to === node && (node !== target || !via || edge.id === via));
      parents.sort((a, b) => Number(b.selected) - Number(a.selected));
      for (const link of parents) {
        if (!walk(link.from)) continue;
        choices.set(link.from, link.id);
        return true;
      }
      return false;
    }
    if (!walk(target)) return null;
    const edges = p.graph.edges.map((edge) => choices.has(edge.from) && edge.kind === "route"
      ? { ...edge, selected: choices.get(edge.from) === edge.id } : edge);
    return { edges, before: mainPath(p), after: mainPath(p, edges) };
  }
  function affectedByRoute(p, preview) {
    let common = 0;
    while (common < preview.before.length && preview.before[common] === preview.after[common]) common++;
    const affected = new Set([...preview.before.slice(common), ...preview.after.slice(common)]);
    return p.chapters.filter((chapter) => chapter.eventIds.some((key) => affected.has(key)));
  }

  function phaseWindow(p, phase, exclude) {
    const index = p.phases.findIndex((value) => value.id === phase);
    if (index < 0) return null;
    let lower = 0;
    let upper = 99_999;
    for (const item of p.events) {
      if (item.id === exclude || item.phase === phase) continue;
      const phaseIndex = p.phases.findIndex((value) => value.id === item.phase);
      if (phaseIndex < index) lower = Math.max(lower, item.day);
      if (phaseIndex > index) upper = Math.min(upper, item.day);
    }
    return { lower, upper };
  }

  function insertEvent(p, item, opening) {
    const window = phaseWindow(p, item.phase);
    if (!window || !Number.isInteger(item.day) || item.day < window.lower || item.day > window.upper) return "phase";
    const parent = event(p, opening?.from);
    if (parent && compare(p, parent, item) > 0) return "backward";
    const before = mainPath(p);
    const wantMain = item.track === "主线";
    const preceding = before.map((key) => event(p, key)).filter((other) => compare(p, other, item) <= 0);
    const anchor = opening?.kind === "route" ? opening.from : preceding.at(-1)?.id ?? ROOT;
    if (wantMain && anchor !== ROOT && !before.includes(anchor)) return "candidate";
    const next = p.graph.edges.find((link) => link.kind === "route" && link.selected && link.from === anchor);
    if (wantMain && next && compare(p, item, event(p, next.to)) > 0) return "backward";
    p.events.push(item);
    if (wantMain && next) {
      next.selected = false;
      p.graph.edges.push(makeEdge(item.id, next.to, "route", true));
    }
    p.graph.edges.push(makeEdge(anchor, item.id, "route", wantMain));
    if (opening?.kind === "cause" && parent) p.graph.edges.push(makeEdge(parent.id, item.id, "cause"));
    if (opening?.position) p.graph.positions[item.id] = opening.position;
    sync(p);
    affectedByRoute(p, { before, after: mainPath(p) }).forEach(invalidate);
    return "";
  }
  function invalidate(chapter) {
    if (chapter.body?.trim() || chapter.reviewed) chapter.stale = true;
    chapter.reviewed = false;
    chapter.revision = (chapter.revision ?? 0) + 1;
  }
  function invalidateEvents(p, keys) {
    const touched = new Set(keys);
    for (const chapter of p.chapters) if (chapter.eventIds.some((key) => touched.has(key))) invalidate(chapter);
  }
  function associations(p, key) {
    const item = entry(p, key);
    const reverse = new Map();
    for (const other of p.bible.entries) {
      for (const ref of new Set(Object.values(other.links).flat())) {
        const users = reverse.get(ref) ?? [];
        users.push(other);
        reverse.set(ref, users);
      }
    }
    const related = reverse.get(key) ?? [];
    const keys = new Set([key]);
    const queue = [...related];
    for (let index = 0; index < queue.length; index++) {
      const other = queue[index];
      if (keys.has(other.id)) continue;
      keys.add(other.id);
      queue.push(...(reverse.get(other.id) ?? []));
    }
    const scenes = p.bible.entries.filter((other) => keys.has(other.id) && other.kind === "scene");
    const sceneEvents = new Set(scenes.map((scene) => scene.eventId));
    const sceneChapters = new Set(scenes.map((scene) => scene.chapterId));
    return {
      entries: related,
      events: p.events.filter((value) => value.id === item?.eventId || sceneEvents.has(value.id) || value.bibleRefs.some((ref) => keys.has(ref))),
      chapters: p.chapters.filter((chapter) => chapter.id === item?.chapterId || sceneChapters.has(chapter.id)),
    };
  }
  function invalidateEntry(p, key) {
    const references = associations(p, key);
    const events = new Set(references.events.map((value) => value.id));
    const chapters = new Set(references.chapters.map((value) => value.id));
    for (const chapter of p.chapters) {
      if (chapters.has(chapter.id) || chapter.eventIds.some((eventId) => events.has(eventId))) invalidate(chapter);
    }
  }
  const scenesAt = (p, key, chapterId) => p.bible.entries.filter((item) => item.kind === "scene" &&
    (item.eventId === key || (!item.eventId && chapterId && item.chapterId === chapterId)));
  const supportsChange = (chapter, change) =>
    Boolean(chapter?.eventIds.includes(change.eventId) && change.quote && chapter.body.includes(change.quote));
  const hasEvidence = (p, change) => supportsChange(p.chapters.find((chapter) => chapter.id === change.chapterId), change);

  function stateAt(p, key, branch, after = false) {
    const target = event(p, key);
    const path = branch ?? mainPath(p);
    const order = new Map(path.map((id, index) => [id, index]));
    const at = order.get(key);
    const earlier = (change) => {
      const index = order.get(change.eventId);
      if (index === undefined) return false;
      if (at !== undefined) return (index < at || (after && index === at)) && hasEvidence(p, change);
      return compare(p, event(p, change.eventId), target) < 0 && hasEvidence(p, change);
    };
    const changes = target ? p.bible.changes.filter(earlier).sort((a, b) => order.get(a.eventId) - order.get(b.eventId)) : [];
    return p.bible.entries.map((item) => {
      const fields = { ...item.fields };
      const links = { ...item.links };
      for (const change of changes) {
        if (change.entryId !== item.id) continue;
        fields[change.field] = change.after;
        if (linkKinds[change.field] && change.afterRefs) links[change.field] = change.afterRefs;
      }
      return { ...item, fields, links };
    });
  }
  function contextAt(p, key, chapterId, branch, after) {
    const scenes = scenesAt(p, key, chapterId);
    const explicit = new Set([...(event(p, key)?.bibleRefs ?? []), ...scenes.map((item) => item.id)]);
    const entries = stateAt(p, key, branch, after);
    const included = entries.filter((item) => (explicit.has(item.id) || (!item.archived && item.kind === "rule")));
    const queued = [...included];
    const seen = new Set(included.map((item) => item.id));
    const byId = new Map(entries.map((item) => [item.id, item]));
    for (let index = 0; index < queued.length; index++) {
      for (const ref of Object.values(queued[index].links).flat()) {
        if (seen.has(ref) || !byId.has(ref)) continue;
        seen.add(ref);
        queued.push(byId.get(ref));
      }
    }
    return queued;
  }
  function proposalError(p, proposal) {
    const chapter = p.chapters.find((value) => value.id === proposal.chapterId);
    const item = entry(p, proposal.entryId);
    if (!chapter || chapter.revision !== proposal.revision || !chapter.eventIds.includes(proposal.eventId) || !chapter.body.includes(proposal.quote)) return "stale";
    if (!item || item.archived || !Object.hasOwn(categories[item.kind][2], proposal.field)) return "invalid";
    const path = mainPath(p);
    if (!path.includes(proposal.eventId)) return "inactive";
    if (p.bible.changes.some((change) => change.eventId === proposal.eventId && change.entryId === proposal.entryId &&
        change.field === proposal.field && hasEvidence(p, change))) return "duplicate";
    const canonical = stateAt(p, proposal.eventId).find((value) => value.id === item.id);
    if ((canonical?.fields[proposal.field] ?? "") !== proposal.before) return "stale";
    if (proposal.beforeRefs && String(canonical?.links[proposal.field] ?? []) !== String(proposal.beforeRefs)) return "stale";
    if (proposal.afterRefs?.some((key) => !linkKinds[proposal.field]?.includes(entry(p, key)?.kind))) return "invalid";
    const later = p.bible.changes.some((change) => change.entryId === proposal.entryId && change.field === proposal.field &&
      path.indexOf(change.eventId) > path.indexOf(proposal.eventId) && hasEvidence(p, change));
    return later ? "stale" : "";
  }
  function proposalsFromReview(p, chapter, values) {
    const proposals = [];
    for (const value of (Array.isArray(values) ? values : []).slice(0, 12)) {
      if (!value || ["entryId", "eventId", "field", "before", "after", "quote"].some((field) => typeof value[field] !== "string")) continue;
      const proposal = { id: id(), chapterId: chapter.id, revision: chapter.revision, entryId: value.entryId, eventId: value.eventId, field: value.field,
        before: value.before.slice(0, 6000), after: value.after.trim().slice(0, 6000), quote: value.quote.trim().slice(0, 1000) };
      const kinds = linkKinds[value.field];
      if (Array.isArray(kinds)) {
        const canonical = stateAt(p, value.eventId).find((item) => item.id === value.entryId);
        const named = p.bible.entries.find((item) => kinds.includes(item.kind) && item.name === proposal.after);
        proposal.beforeRefs = [...(canonical?.links[value.field] ?? [])];
        proposal.afterRefs = [...new Set((Array.isArray(value.afterRefs) ? value.afterRefs : named ? [named.id] : [])
          .filter((key) => typeof key === "string" && kinds.includes(entry(p, key)?.kind)))];
      }
      if (proposal.quote && proposal.after && proposal.after !== proposal.before && !proposalError(p, proposal) &&
          !proposals.some((item) => item.entryId === proposal.entryId && item.eventId === proposal.eventId && item.field === proposal.field)) proposals.push(proposal);
    }
    return proposals;
  }
  function accept(p, proposal, date) {
    const error = proposalError(p, proposal);
    if (error) return error;
    const item = entry(p, proposal.entryId);
    p.bible.changes.push({ ...proposal, date, entryName: item.name });
    invalidateAfterChange(p, proposal);
    return "";
  }

  function invalidateAfterChange(p, change) {
    const path = mainPath(p);
    const position = path.indexOf(change.eventId);
    if (position === -1) return;
    const item = entry(p, change.entryId);
    const later = new Set(path.slice(position + 1));
    const associationsForEntry = associations(p, item.id);
    const uses = new Set(associationsForEntry.events.map((value) => value.id));
    for (const chapter of p.chapters) {
      const related = chapter.eventIds.some((key) => later.has(key) &&
        (uses.has(key) || item.kind === "rule" || contextAt(p, key, chapter.id, path).some((value) => value.id === item.id)));
      if (related || associationsForEntry.chapters.includes(chapter)) {
        if (chapter.id === change.chapterId) { if (chapter.body?.trim()) chapter.stale = true; chapter.reviewed = false; }
        else invalidate(chapter);
      }
    }
  }

  function revalidateEvidence(p, chapter, before) {
    for (const change of p.bible.changes) {
      if (change.chapterId === chapter.id && supportsChange(before, change) !== supportsChange(chapter, change)) {
        invalidateAfterChange(p, change);
      }
    }
  }

  function replaceBody(p, chapter, value) {
    if (chapter.body === value) return;
    const prior = { body: chapter.body, eventIds: chapter.eventIds };
    chapter.body = value;
    invalidate(chapter);
    revalidateEvidence(p, chapter, prior);
    for (const target of p.chapters) {
      const pin = target.referencePins?.find((reference) => reference.chapterId === chapter.id);
      if (pin && (!pin.excerpt || editorText(prior.body).includes(pin.excerpt) !== editorText(value).includes(pin.excerpt))) {
        invalidate(target);
      }
    }
  }

  const editorText = (text) => text.replace(/\r\n?/g, "\n");

  function chapterSources(p, chapter) {
    const index = p.chapters.indexOf(chapter);
    const active = new Set(p.events.filter((item) => item.track === "主线").map((item) => item.id));
    const onRoute = (source) => source.eventIds.every((key) => active.has(key));
    const recent = p.chapters.slice(Math.max(0, index - 8), index).flatMap((source, offset) => {
      if (!onRoute(source)) return [];
      return [{ title: source.title, number: Math.max(0, index - 8) + offset + 1,
        ending: source.body.slice(source === p.chapters[index - 1] ? -3500 : -520) }];
    });
    const options = p.chapters.slice(0, index).filter((source) => onRoute(source) && /\S/.test(source.body));
    const available = new Set(options);
    const numbered = new Map(p.chapters.map((source, at) => [source.id, { source, number: at + 1 }]));
    const pins = (chapter.referencePins ?? []).map((reference) => {
      const info = numbered.get(reference.chapterId);
      const result = { chapterId: reference.chapterId, title: info?.source.title, number: info?.number };
      if (!info || !available.has(info.source)) return { ...result, status: "unavailable" };
      const body = editorText(info.source.body);
      const excerpt = reference.excerpt || body;
      if (excerpt.length > MAX_PASSAGE) return { ...result, status: "oversize" };
      if (reference.excerpt && !body.includes(reference.excerpt)) return { ...result, status: "changed" };
      return { ...result, excerpt, status: "ready" };
    });
    return { recent, options, pins };
  }

  function rawOffset(text, editorOffset) {
    let raw = 0;
    for (let index = 0; index < editorOffset; index++, raw++) {
      if (text[raw] === "\r" && text[raw + 1] === "\n") raw++;
    }
    return raw;
  }

  function capturePassage(chapter, editor, start, end) {
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || start >= end || end > editor.length ||
        end - start > MAX_PASSAGE || editorText(chapter.body) !== editor) return null;
    const from = rawOffset(chapter.body, start);
    const to = rawOffset(chapter.body, end);
    const text = chapter.body.slice(from, to);
    return text.trim() ? { from, to, start, text, revision: chapter.revision } : null;
  }

  function applyPassage(chapter, selection, replacement) {
    if (!replacement.trim() || chapter.revision !== selection.revision ||
        chapter.body.slice(selection.from, selection.to) !== selection.text) return null;
    const leading = selection.text.match(/^\s*/)[0];
    const trailing = selection.text.match(/\s*$/)[0];
    return chapter.body.slice(0, selection.from) + leading + replacement.trim() + trailing + chapter.body.slice(selection.to);
  }

  function saveReview(p, chapter, items, changes, date, source) {
    chapter.reviewReport = { revision: chapter.revision, date, source, items: items.slice(0, 12) };
    p.bible.proposals = p.bible.proposals.filter((item) => item.chapterId !== chapter.id)
      .concat(proposalsFromReview(p, chapter, changes));
  }

  const currentReview = (chapter) => chapter.reviewReport?.revision === chapter.revision && chapter.reviewReport
    ? chapter.reviewReport : null;
  function modelEntries(records) {
    return (Array.isArray(records) ? records : []).slice(0, 100).flatMap((record) => {
      if (!record || !Object.hasOwn(categories, record.kind) || typeof record.name !== "string" || !record.name.trim()) return [];
      const fields = Object.fromEntries(Object.keys(categories[record.kind][2]).flatMap((field) =>
        typeof record.fields?.[field] === "string" ? [[field, record.fields[field].trim().slice(0, 6000)]] : []));
      return [{ key: typeof record.key === "string" ? record.key : "", rawLinks: record.links,
        item: makeEntry(record.kind, record.name.trim().slice(0, 140), typeof record.summary === "string" ? record.summary.trim().slice(0, 6000) : "", fields) }];
    });
  }
  function materialize(records, existing = []) {
    const prepared = modelEntries(records).filter(({ item }, index, all) => ![...existing, ...all.slice(0, index).map((value) => value.item)]
      .some((old) => old.kind === item.kind && old.name.toLowerCase() === item.name.toLowerCase()));
    const byKey = new Map(prepared.filter(({ key }) => key).map(({ key, item }) => [key, item]));
    for (const item of existing) {
      byKey.set(item.id, item);
      if (!byKey.has(item.name)) byKey.set(item.name, item);
    }
    for (const { item, rawLinks } of prepared) {
      for (const key of Object.keys(categories[item.kind][2]).filter((field) => linkKinds[field])) {
        if (!Array.isArray(rawLinks?.[key])) continue;
        const linked = rawLinks[key].map((ref) => byKey.get(ref)).filter((ref) => ref && ref.id !== item.id && linkKinds[key].includes(ref.kind));
        item.links[key] = [...new Set(linked.map((ref) => ref.id))];
      }
    }
    return { entries: prepared.map(({ item }) => item), byKey };
  }

  function chapterReadiness(p, chapter, active) {
    if (chapter.eventIds.some((key) => active ? !active.has(key) : event(p, key)?.track !== "主线")) return "inactive";
    return chapter.eventIds.length || chapter.beat?.trim() ? "ready" : "empty";
  }

  function draftableChapters(p, chapters) {
    const waiting = new Set(p.queue.filter((job) => ["queued", "running"].includes(job.status)).map((job) => job.chapterId));
    const active = new Set(p.events.filter((item) => item.track === "主线").map((item) => item.id));
    return chapters.filter((chapter) => !waiting.has(chapter.id) && chapterReadiness(p, chapter, active) === "ready");
  }

  function unwrittenDrafts(p) {
    return draftableChapters(p, p.chapters.filter((chapter) => !chapter.body.trim()));
  }

  function nextDraft(projects) {
    for (const owner of projects) {
      if (owner.queuePaused) continue;
      const job = owner.queue.find((item) => item.status === "queued");
      if (job) return { owner, job };
    }
    return null;
  }

  function cancelWaitingDrafts(p) {
    let canceled = 0;
    for (const job of p.queue) {
      if (job.status !== "queued") continue;
      job.status = "stopped";
      canceled++;
    }
    return canceled;
  }

  const searchText = (text) => String(text ?? "").normalize("NFKC").toLowerCase();
  const searchTerms = (query) => searchText(query).split(/\s+/).filter(Boolean);
  const matchesSearch = (terms, ...fields) => {
    if (!terms.length) return true;
    const text = searchText(fields.join(" "));
    return terms.every((term) => text.includes(term));
  };

  function milestoneChapters(eventId, parts, count) {
    if (!Array.isArray(parts) || parts.length !== count || parts.some((part) =>
      typeof part?.title !== "string" || !part.title.trim() || typeof part.beat !== "string" || !part.beat.trim())) {
      throw new Error("章纲不完整，请重新规划。");
    }
    return parts.map((part, index) => ({
      id: id(), title: part.title.trim().slice(0, 140), beat: part.beat.trim().slice(0, 4000),
      eventIds: [eventId], milestonePart: { eventId, index: index + 1, total: count },
      body: "", reviewed: false, revision: 0,
    }));
  }

  const isRecord = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value);
  const validId = (value) => typeof value === "string" && value.length > 0 && value.length < 200 &&
    ![ROOT, "__proto__", "constructor", "prototype"].includes(value);
  const isText = (value) => typeof value === "string";
  const optionalText = (value) => value === undefined || isText(value);
  const badArchive = () => { throw new Error("这不是有效的 LoreCurrent 作品备份。"); };
  const brokenRefs = () => { throw new Error("备份包含失效的引用，无法恢复。"); };

  function indexed(values, limit, check) {
    if (!Array.isArray(values) || values.length > limit) badArchive();
    const byId = new Map();
    for (const value of values) {
      if (!isRecord(value) || !validId(value.id) || byId.has(value.id) || !check(value)) badArchive();
      byId.set(value.id, value);
    }
    return byId;
  }

  function checkRefs(keys, ids, filter = () => true) {
    if (!Array.isArray(keys) || keys.length > ids.size || keys.some((key) => !ids.has(key) || !filter(ids.get(key)))) brokenRefs();
  }

  function checkArchiveGraph(graph, events) {
    if (!isRecord(graph) || !isRecord(graph.positions)) badArchive();
    const edges = indexed(graph.edges, 50_000, (edge) => ["route", "cause"].includes(edge.kind) &&
      optionalText(edge.from) && optionalText(edge.to) && (edge.selected === undefined || typeof edge.selected === "boolean"));
    const outgoing = new Map();
    const degree = new Map([[ROOT, 0], ...[...events.keys()].map((key) => [key, 0])]);
    const choices = new Set();
    const keys = new Set();
    for (const edge of edges.values()) {
      if (!degree.has(edge.from) || !events.has(edge.to) || (edge.from === ROOT && edge.kind === "cause")) brokenRefs();
      const key = JSON.stringify([edge.kind, edge.from, edge.to]);
      if (keys.has(key)) brokenRefs();
      keys.add(key);
      if (edge.kind === "route" && edge.selected) {
        if (choices.has(edge.from)) brokenRefs();
        choices.add(edge.from);
      }
      const targets = outgoing.get(edge.from) ?? [];
      targets.push(edge.to);
      outgoing.set(edge.from, targets);
      degree.set(edge.to, degree.get(edge.to) + 1);
    }
    const queue = [...degree].filter(([, count]) => !count).map(([key]) => key);
    for (let index = 0; index < queue.length; index++) {
      for (const target of outgoing.get(queue[index]) ?? []) {
        degree.set(target, degree.get(target) - 1);
        if (!degree.get(target)) queue.push(target);
      }
    }
    if (queue.length !== degree.size) brokenRefs();
    for (const [key, position] of Object.entries(graph.positions)) {
      if (!events.has(key) || !isRecord(position) || !Number.isFinite(position.x) || !Number.isFinite(position.y)) brokenRefs();
    }
  }

  function readArchive(json, copyId) {
    let p;
    try { p = JSON.parse(json); } catch { badArchive(); }
    if (!isRecord(p) || !isText(p.title) || !p.title.trim()) badArchive();
    if ([p.archiveVersion, p.graph?.version, p.bible?.version].some((version) => version !== undefined && version !== 1)) {
      throw new Error("这份备份需要更新版本的 LoreCurrent。");
    }
    if (!["title", "genre", "premise", "brief", "roles", "rules", "setting"].every((key) => optionalText(p[key])) ||
      (p.queuePaused !== undefined && typeof p.queuePaused !== "boolean") ||
      (p.language !== undefined && !["zh-CN", "en"].includes(p.language)) ||
      (p.chapterWords !== undefined && (!Number.isInteger(p.chapterWords) || p.chapterWords < 200 || p.chapterWords > 20_000)) ||
      (p.targetLength !== undefined && (!Number.isInteger(p.targetLength) || p.targetLength < 200 || p.targetLength > 20_000_000))) badArchive();
    const phases = indexed(p.phases, 10_000, (phase) => isText(phase.title));
    if (!phases.size) badArchive();
    const events = indexed(p.events, 20_000, (item) => isText(item.title) && optionalText(item.summary) && phases.has(item.phase) &&
      Number.isInteger(item.day) && item.day >= 0 && item.day <= 99_999 && optionalText(item.type) && optionalText(item.track) && optionalText(item.cause));
    const chapters = indexed(p.chapters, 20_000, (chapter) => isText(chapter.title) && isText(chapter.body) && optionalText(chapter.beat) &&
      (chapter.reviewReport === undefined || (isRecord(chapter.reviewReport) && Array.isArray(chapter.reviewReport.items) &&
        chapter.reviewReport.items.length <= 12 && chapter.reviewReport.items.every((item) => isRecord(item) && isText(item.label)))));
    for (const chapter of chapters.values()) {
      checkRefs(chapter.eventIds, events);
      if (chapter.referencePins === undefined) continue;
      if (!Array.isArray(chapter.referencePins) || chapter.referencePins.length > MAX_REFERENCE_PINS) badArchive();
      const references = new Set();
      for (const reference of chapter.referencePins) {
        if (!isRecord(reference) || !optionalText(reference.excerpt) || (reference.excerpt?.length ?? 0) > MAX_PASSAGE) badArchive();
        if (!chapters.has(reference.chapterId) || reference.chapterId === chapter.id || references.has(reference.chapterId)) brokenRefs();
        references.add(reference.chapterId);
      }
    }
    if (p.graph !== undefined) checkArchiveGraph(p.graph, events);
    if (p.bible !== undefined) {
      if (!isRecord(p.bible)) badArchive();
      const entries = indexed(p.bible.entries, 20_000, (item) => Object.hasOwn(categories, item.kind) &&
        isText(item.name) && optionalText(item.summary) && isRecord(item.fields) && isRecord(item.links) &&
        Object.values(item.fields).every(isText));
      for (const item of entries.values()) {
        for (const [field, refs] of Object.entries(item.links)) {
          if (!Object.hasOwn(linkKinds, field)) brokenRefs();
          checkRefs(refs, entries, (target) => linkKinds[field].includes(target.kind));
        }
        if (item.eventId && !events.has(item.eventId) || item.chapterId && !chapters.has(item.chapterId)) brokenRefs();
      }
      for (const item of events.values()) checkRefs(item.bibleRefs ?? [], entries);
      for (const key of ["changes", "proposals"]) {
        const value = indexed(p.bible[key], 30_000, (change) =>
          [change.field, change.before, change.after, change.quote].every(isText));
        for (const change of value.values()) {
          const item = entries.get(change.entryId);
          if (!item || !Object.hasOwn(categories[item.kind][2], change.field) || !events.has(change.eventId)) brokenRefs();
          if (key === "proposals" && !chapters.has(change.chapterId)) brokenRefs();
          if (change.afterRefs) checkRefs(change.afterRefs, entries);
          if (change.beforeRefs) checkRefs(change.beforeRefs, entries);
        }
      }
    } else if ([...events.values()].some((item) => item.bibleRefs?.length)) brokenRefs();
    indexed(p.versions ?? [], 50_000, (version) => isText(version.body) && isText(version.chapterTitle) &&
      isText(version.label) && optionalText(version.chapterId) && optionalText(version.date));
    indexed(p.queue ?? [], 50_000, (job) => isText(job.chapterTitle) && isText(job.output) &&
      ["queued", "running", "done", "stopped", "failed"].includes(job.status));
    p.queue ??= [];
    p.versions ??= [];
    p.id = copyId;
    p.updated = new Date().toISOString();
    for (const job of p.queue) if (["queued", "running"].includes(job.status)) job.status = "stopped";
    return normalize(p);
  }

  Object.assign(globalThis, { loreStory: { ROOT, MAX_REFERENCE_PINS, MAX_PASSAGE, categories, linkKinds, compare, ordered, entry, makeEdge, makeEntry, normalize, mainPath, sync, connectionError, routePreview, affectedByRoute, phaseWindow, insertEvent, invalidate, invalidateEvents, associations, invalidateEntry, scenesAt, stateAt, contextAt, proposalsFromReview, proposalError, accept, materialize, chapterReadiness, milestoneChapters, readArchive, hasEvidence, revalidateEvidence, replaceBody, saveReview, currentReview, draftableChapters, unwrittenDrafts, nextDraft, cancelWaitingDrafts, searchTerms, matchesSearch, chapterSources, capturePassage, applyPassage } });
})();
