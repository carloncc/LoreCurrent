import assert from 'node:assert/strict'
import test from 'node:test'
import '../prototype/story-system.js'
import '../prototype/studio-locale.js'

const story = globalThis.loreStory

function riverNovel() {
  const phases = [{ id: 'river', title: 'The Dry Season' }]
  const events = [
    { id: 'oath', day: 1, track: '主线' },
    { id: 'trial', day: 8, track: '主线', cause: 'oath' },
    { id: 'desertion', day: 9, track: '候选', cause: 'oath' },
    { id: 'crossing', day: 20, track: '主线' },
  ].map((event) => ({ phase: 'river', cause: '', ...event }))
  const quote = 'The ferrymaster pressed the captain’s seal into Mira’s hand.'
  const chapters = [
    { id: 'flashback', eventIds: ['crossing', 'oath'], body: 'Mira recalled her oath.', reviewed: true },
    { id: 'promotion', eventIds: ['trial'], body: quote, reviewed: true },
  ]
  const project = story.normalize({ phases, events, chapters, legacyPositions: { oath: { x: 40, y: 90 } } })
  const captain = story.makeEntry('character', 'Mira', '', { rank: 'Pilot' })
  const ferry = story.makeEntry('location', 'Ferry','The last crossing before the estuary.')
  const scene = story.makeEntry('scene', 'Cross the River')
  scene.eventId = 'crossing'
  scene.links.viewpoint = [captain.id]
  scene.links.location = [ferry.id]
  project.bible.entries.push(captain, ferry, scene)
  events[0].bibleRefs.push(captain.id)
  return { project, captain, scene, quote }
}

test('migration preserves direct causes, event positions and independent chapter order', () => {
  const { project } = riverNovel()
  assert.deepEqual(story.mainPath(project), ['oath', 'trial', 'crossing'])
  assert.deepEqual(project.graph.positions.oath, { x: 40, y: 90 })
  assert.equal(project.graph.edges.filter((edge) => edge.kind === 'cause').length, 2)
  assert.equal(project.events.at(-1).cause, '')
  assert.deepEqual(project.chapters[0].eventIds, ['crossing', 'oath'])
  const reloaded = story.normalize(JSON.parse(JSON.stringify(project)))
  assert.deepEqual(reloaded, project)
})

test('author-confirmed changes apply at story time and stay isolated across branches', () => {
  const { project, captain, quote } = riverNovel()
  const [flashback, promotion] = project.chapters
  const proposal = { entryId: captain.id, eventId: 'trial', field: 'rank', before: 'Pilot', after: 'Captain', quote }
  assert.deepEqual(story.proposalsFromReview(project, promotion, [{ ...proposal, quote: 'invented' }]), [])
  const [change] = story.proposalsFromReview(project, promotion, [proposal, proposal])
  assert.equal(story.stateAt(project, 'crossing')[0].fields.rank, 'Pilot')
  assert.equal(story.accept(project, change, '2026-12-11'), '')
  assert.equal(story.accept(project, change, '2026-12-11'), 'duplicate')
  assert.equal(flashback.reviewed, false)
  assert.equal(flashback.stale, true)
  const rankAt = (key, path) => story.contextAt(project, key, flashback.id, path).find((item) => item.id === captain.id).fields.rank
  assert.deepEqual(flashback.eventIds.map((key) => rankAt(key)), ['Captain', 'Pilot'])

  project.graph.edges.push(story.makeEdge('desertion', 'crossing', 'route', true))
  const alternate = story.routePreview(project, 'desertion')
  assert.deepEqual(alternate.after, ['oath', 'desertion', 'crossing'])
  assert.equal(rankAt('crossing', alternate.after), 'Pilot')
  assert.equal(rankAt('crossing'), 'Captain')
  assert.deepEqual(story.affectedByRoute(project, alternate).map((chapter) => chapter.id), ['flashback', 'promotion'])
  project.graph.edges = alternate.edges
  story.sync(project)
  assert.equal(project.events.find((event) => event.id === 'trial').track, '候选')
  assert.deepEqual(promotion.eventIds, ['trial'])
  assert.equal(project.bible.changes.length, 1)
})

test('stale quotations and invalid graph links cannot be applied', () => {
  const { project, captain, quote } = riverNovel()
  const chapter = project.chapters[1]
  const [change] = story.proposalsFromReview(project, chapter, [
    { entryId: captain.id, eventId: 'trial', field: 'rank', before: 'Pilot', after: 'Captain', quote },
  ])
  story.invalidate(chapter)
  assert.equal(story.accept(project, change, '2026-12-11'), 'stale')
  assert.equal(story.connectionError(project, 'oath', 'oath', 'route'), 'self')
  assert.equal(story.connectionError(project, 'oath', 'trial', 'route'), 'duplicate')
  assert.equal(story.connectionError(project, 'crossing', 'oath', 'cause'), 'cycle')
  assert.equal(story.connectionError(project, 'desertion', 'trial', 'cause'), 'backward')
})

test('a long outline keeps milestones and chapters independent', () => {
  const phases = Array.from({ length: 8 }, (_, i) => ({ id: String(i) }))
  const events = Array.from({ length: 96 }, (_, i) => ({
    id: 'river-' + i, title: 'Ferry Chronicle ' + i, phase: String(Math.floor(i / 12)), day: i * 3, track: '主线', cause: '',
  }))
  const targetLength = 2_400_000
  const chapterWords = 3_000
  const chapters = Array.from({ length: targetLength / chapterWords }, (_, i) => ({
    id: 'chapter-' + i, eventIds: i % 5 === 0 ? [] : [events[Math.floor(i * events.length / 800)].id],
    beat: 'Explore a new choice in the crossing.', body: '',
  }))
  const project = story.normalize({ phases, events, chapters, targetLength, chapterWords })
  assert.equal(story.mainPath(project).length, 96)
  assert.equal(project.chapters.length, 800)
  assert.equal(project.chapters.filter((chapter) => !chapter.eventIds.length).length, 160)
  assert.equal(project.chapters.filter((chapter) => story.chapterReadiness(project, chapter) === 'ready').length, 800)
  assert.equal(project.graph.edges.some((edge) => edge.kind === 'cause'), false)
})

test('English labels retain escaped writer-authored text', () => {
  const { markup } = globalThis.loreLocale
  assert.equal(markup('<h2>作品库</h2><p>&#20316;&#21697;&#24211;</p>', 'en'), '<h2>Library</h2><p>&#20316;&#21697;&#24211;</p>')
})

test('a JSON backup restores canon, canvas and drafts without restarting queued jobs', () => {
  const { project, captain, quote } = riverNovel()
  Object.assign(project, { id: 'river-test', title: 'The Ferry Chronicle', queue: [
    { id: 'job1', chapterId: 'promotion', chapterTitle: 'Promotion', status: 'running', output: 'Working draft' },
  ], versions: [{ id: 'v1', chapterId: 'promotion', chapterTitle: 'Promotion', body: quote, label: 'Draft', date: '2026-12-11' }] })
  project.events.forEach((event) => { event.title = event.id })
  project.chapters.forEach((chapter) => { chapter.title = chapter.id })
  const [change] = story.proposalsFromReview(project, project.chapters[1], [
    { entryId: captain.id, eventId: 'trial', field: 'rank', before: 'Pilot', after: 'Captain', quote },
  ])
  assert.equal(story.accept(project, change, '2026-12-11'), '')
  project.chapters[1].referencePins = [{ chapterId: 'flashback', excerpt: 'her oath.' }]
  const restored = story.readArchive(JSON.stringify(project), 'copied-project')
  assert.equal(restored.id, 'copied-project')
  assert.equal(restored.queue[0].status, 'stopped')
  assert.equal(restored.queue[0].output, 'Working draft')
  assert.deepEqual(restored.graph, project.graph)
  assert.deepEqual(restored.versions, project.versions)
  assert.deepEqual(restored.bible.changes, project.bible.changes)
  assert.deepEqual(restored.chapters[1].referencePins, project.chapters[1].referencePins)
  assert.equal(project.queue[0].status, 'running')

  const invalid = { ...project, graph: { ...project.graph, edges: [{ id: 'foreign', from: '@story', to: 'missing', kind: 'route' }] } }
  assert.throws(() => story.readArchive(JSON.stringify(invalid), 'copy'), /引用/)
  assert.throws(() => story.readArchive(JSON.stringify({ ...project, archiveVersion: 2 }), 'copy'), /版本/)
})

test('a chapter can draft from its own beats or share an existing milestone', () => {
  const { project } = riverNovel()
  assert.equal(story.chapterReadiness(project, { eventIds: [], beat: 'Mira meets the Ferrymaster.' }), 'ready')
  assert.equal(story.chapterReadiness(project, { eventIds: ['trial'], beat: 'The first attempt fails.' }), 'ready')
  assert.equal(story.chapterReadiness(project, { eventIds: ['desertion'], beat: 'A rejected version.' }), 'inactive')
  assert.equal(story.chapterReadiness(project, { eventIds: [], beat: ' ' }), 'empty')
  const planned = story.milestoneChapters('crossing', [
    { title: 'Low Water', beat: 'Find the ferry.' },
    { title: 'The Fare', beat: 'Negotiate with the pilot.' },
    { title: 'The Crossing', beat: 'Take the ferry to its destination.' },
  ], 3)
  assert.equal(planned.length, 3)
  assert.equal(new Set(planned.map((chapter) => chapter.id)).size, 3)
  assert.deepEqual(planned.map((chapter) => chapter.eventIds), [['crossing'], ['crossing'], ['crossing']])
  assert.deepEqual(planned.map((chapter) => chapter.beat), ['Find the ferry.', 'Negotiate with the pilot.', 'Take the ferry to its destination.'])
  assert.throws(() => story.milestoneChapters('crossing', [{ title: 'No beat' }], 1), /章纲/)
})

test('saved reviews follow the current revision and changed evidence suspends canon', () => {
  const { project, captain, quote } = riverNovel()
  const [later, source] = project.chapters
  story.saveReview(project, source, [{ label: 'Mira accepts the seal.', tone: 'ok' }], [
    { entryId: captain.id, eventId: 'trial', field: 'rank', before: 'Pilot', after: 'Captain', quote },
  ], '2026-12-11', 'model')
  const [proposal] = project.bible.proposals
  assert.equal(story.accept(project, proposal, '2026-12-11'), '')
  assert.equal(story.currentReview(source).items[0].label, 'Mira accepts the seal.')
  assert.equal(story.currentReview(JSON.parse(JSON.stringify(source))).source, 'model')
  assert.equal(story.stateAt(project, 'crossing')[0].fields.rank, 'Captain')
  later.reviewed = true
  later.stale = false
  story.replaceBody(project, source, 'The ferrymaster kept the seal.')
  assert.equal(story.currentReview(source), null)
  assert.equal(story.stateAt(project, 'crossing')[0].fields.rank, 'Pilot')
  assert.equal(project.bible.changes.length, 1)
  assert.equal(later.reviewed, false)
  assert.equal(later.stale, true)
})

test('inserting a milestone preserves the existing route and never invents a cause', () => {
  const { project } = riverNovel()
  const item = { id: 'lost-map', phase: 'river', day: 5, track: '主线', cause: '', bibleRefs: [] }
  assert.equal(story.insertEvent(project, item), '')
  assert.deepEqual(story.mainPath(project), ['oath', 'lost-map', 'trial', 'crossing'])
  assert.deepEqual(project.events.filter((event) => event.cause).map((item) => item.cause), ['oath', 'oath'])
  assert.equal(story.insertEvent(project, { ...item, id: 'invalid', day: -1 }), 'phase')
  assert.equal(story.insertEvent(project, { ...item, id: 'alternate-late', day: 12, track: '候选' }), '')
  assert.deepEqual(story.mainPath(project), ['oath', 'lost-map', 'trial', 'crossing'])
})

test('linked faction changes invalidate a chapter that references a scene through its location', () => {
  const { project, scene } = riverNovel()
  const faction = story.makeEntry('faction', 'The Boatkeepers')
  story.entry(project, scene.links.location[0]).links.faction = [faction.id]
  project.bible.entries.push(faction)
  story.invalidateEntry(project, faction.id)
  assert.equal(project.chapters[0].stale, true)
  assert.equal(project.chapters[1].reviewed, true)
})

test('batch drafting offers only ready unwritten chapters in reading order', () => {
  const { project } = riverNovel()
  project.chapters.push(
    { id: 'beat-only', eventIds: [], beat: 'Meet the ferrymaster', body: '' },
    { id: 'off-route', eventIds: ['desertion'], body: '' },
    { id: 'already-queued', eventIds: ['crossing'], body: '' },
    { id: 'last', eventIds: ['trial'], body: '  ' },
  )
  project.queue = [{ chapterId: 'already-queued', status: 'queued' }]
  assert.deepEqual(story.unwrittenDrafts(project).map(({ id }) => id), ['beat-only', 'last'])
})

test('paused projects keep their waiting jobs while other projects can keep drafting', () => {
  const paused = { id: 'first', queuePaused: true, queue: [{ id: 'x', status: 'running' }, { id: 'y', status: 'queued' }] }
  const ready = { id: 'second', queue: [{ id: 'z', status: 'queued' }] }
  assert.equal(story.nextDraft([paused, ready]).job.id, 'z')
  assert.equal(story.nextDraft([paused]), null)
  paused.queuePaused = false
  assert.equal(story.nextDraft([paused, ready]).job.id, 'y')
  assert.equal(story.cancelWaitingDrafts(paused), 1)
  assert.deepEqual(paused.queue.map(({ status }) => status), ['running', 'stopped'])
})

test('search matches mixed-width chapter numbers and terms across title and outline', () => {
  const terms = story.searchTerms('０３ Mira　渡口')
  assert.equal(story.matchesSearch(terms, '03', 'MIRA crosses at dusk', '守住渡口'), true)
  assert.equal(story.matchesSearch(terms, '04', 'Mira crosses at dusk', '守住渡口'), false)
  assert.deepEqual(story.searchTerms('    '), [])
})

test('an old passage can be pinned beyond the recent-eight chapter window', () => {
  const { project } = riverNovel()
  const chapters = Array.from({ length: 12 }, (_, index) => ({
    id: `ref-${index}`, title: `Chapter ${index + 1}`, eventIds: ['oath'], body: index === 0
      ? 'The bell had two clappers.\r\nMira remembered.' : 'Ordinary chapter.',
  }))
  project.chapters = chapters
  const current = chapters[11]
  current.referencePins = [{ chapterId: chapters[0].id, excerpt: 'two clappers.\nMira' }]
  const refs = story.chapterSources(project, current)
  assert.equal(refs.recent.length, 8)
  assert.equal(refs.recent.some((source) => source.title === chapters[0].title), false)
  assert.equal(refs.pins[0].excerpt, 'two clappers.\nMira')
  assert.equal(refs.pins[0].status, 'ready')
  chapters[0].body = 'Mira replaced the clapper.'
  assert.equal(story.chapterSources(project, current).pins[0].status, 'changed')
  chapters[0].eventIds = ['desertion']
  assert.equal(story.chapterSources(project, current).pins[0].status, 'unavailable')
})

test('passage proposals preserve original offsets, line endings and other occurrences', () => {
  const body = '岸边🙂\r\n白鹭。\r\n白鹭。\r\n远处'
  const editor = body.replaceAll('\r\n', '\n')
  const start = editor.lastIndexOf('白鹭。')
  const chapter = { body, revision: 7 }
  const selection = story.capturePassage(chapter, editor, start, start + '白鹭。'.length)
  assert.equal(selection.text, '白鹭。')
  assert.equal(story.applyPassage(chapter, selection, '黑鹭。'), '岸边🙂\r\n白鹭。\r\n黑鹭。\r\n远处')
  assert.equal(story.applyPassage({ ...chapter, revision: 8 }, selection, '黑鹭。'), null)
  assert.equal(story.capturePassage(chapter, editor + 'x', start, start + 3), null)
  assert.equal(story.capturePassage(chapter, editor, 0, 0), null)
})
