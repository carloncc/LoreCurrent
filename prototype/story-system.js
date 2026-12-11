(() => {
  const ROOT = "@story";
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
    if (p.id === "rain-city-demo" && !p.bible.seeded && !p.bible.entries.length) {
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
    const related = p.bible.entries.filter((other) => Object.values(other.links).some((keys) => keys.includes(key)));
    const keys = new Set([key, ...related.map((other) => other.id)]);
    return {
      entries: related,
      events: p.events.filter((value) => value.id === item?.eventId || related.some((other) => other.eventId === value.id) || value.bibleRefs.some((ref) => keys.has(ref))),
      chapters: p.chapters.filter((chapter) => chapter.id === item?.chapterId || related.some((other) => other.chapterId === chapter.id)),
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
  function stateAt(p, key, branch) {
    const target = event(p, key);
    const path = branch ?? mainPath(p);
    const order = new Map(path.map((id, index) => [id, index]));
    const at = order.get(key);
    const earlier = (change) => {
      const index = order.get(change.eventId);
      if (index === undefined) return false;
      return at !== undefined ? index < at : compare(p, event(p, change.eventId), target) < 0;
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
  function contextAt(p, key, chapterId, branch) {
    const scenes = scenesAt(p, key, chapterId);
    const explicit = new Set([...(event(p, key)?.bibleRefs ?? []), ...scenes.map((item) => item.id)]);
    const entries = stateAt(p, key, branch);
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
    if (p.bible.changes.some((change) => change.eventId === proposal.eventId && change.entryId === proposal.entryId && change.field === proposal.field)) return "duplicate";
    const canonical = stateAt(p, proposal.eventId).find((value) => value.id === item.id);
    if ((canonical?.fields[proposal.field] ?? "") !== proposal.before) return "stale";
    if (proposal.beforeRefs && String(canonical?.links[proposal.field] ?? []) !== String(proposal.beforeRefs)) return "stale";
    if (proposal.afterRefs?.some((key) => !linkKinds[proposal.field]?.includes(entry(p, key)?.kind))) return "invalid";
    const later = p.bible.changes.some((change) => change.entryId === proposal.entryId && change.field === proposal.field &&
      path.indexOf(change.eventId) > path.indexOf(proposal.eventId));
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
    const path = mainPath(p);
    const later = new Set(path.slice(path.indexOf(proposal.eventId) + 1));
    const associationsForEntry = associations(p, item.id);
    const uses = new Set(associationsForEntry.events.map((value) => value.id));
    for (const chapter of p.chapters) {
      const related = chapter.eventIds.some((key) => later.has(key) &&
        (uses.has(key) || item.kind === "rule" || contextAt(p, key, chapter.id, path).some((value) => value.id === item.id)));
      if (related || associationsForEntry.chapters.includes(chapter)) {
        if (chapter.id === proposal.chapterId) { if (chapter.body?.trim()) chapter.stale = true; chapter.reviewed = false; }
        else invalidate(chapter);
      }
    }
    return "";
  }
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
  Object.assign(globalThis, { loreStory: { ROOT, categories, linkKinds, compare, ordered, entry, makeEdge, makeEntry, normalize, mainPath, sync, connectionError, routePreview, affectedByRoute, invalidate, invalidateEvents, associations, invalidateEntry, scenesAt, stateAt, contextAt, proposalsFromReview, proposalError, accept, materialize } });
})();
