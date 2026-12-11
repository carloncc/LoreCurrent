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
  const events = Array.from({ length: 640 }, (_, i) => ({
    id: 'river-' + i, title: 'Ferry Chronicle ' + i, phase: String(Math.floor(i / 80)), day: i * 3, track: '主线', cause: '',
  }))
  const chapters = Array.from({ length: 400 }, (_, i) => ({
    id: 'chapter-' + i, eventIds: [events[i].id, ...(i < 240 ? [events[400 + i].id] : [])], body: '',
  }))
  const project = story.normalize({ phases, events, chapters })
  assert.equal(story.mainPath(project).length, 640)
  assert.equal(project.chapters.filter((chapter) => chapter.eventIds.length === 2).length, 240)
  assert.equal(project.graph.edges.some((edge) => edge.kind === 'cause'), false)
})

test('English labels retain escaped writer-authored text', () => {
  const { markup } = globalThis.loreLocale
  assert.equal(markup('<h2>作品库</h2><p>&#20316;&#21697;&#24211;</p>', 'en'), '<h2>Library</h2><p>&#20316;&#21697;&#24211;</p>')
})
