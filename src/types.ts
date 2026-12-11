export type Position = { x: number; y: number }
export type World = { setting: string; rules: string; characters: string; conflict: string; perspective: string }
export type ProjectInput = { title: string; genre: string; premise: string; targetChapters: number; chapterWords: number; demo: boolean }
export type ProjectCard = Pick<ProjectInput, 'title' | 'genre' | 'demo' | 'targetChapters'> & { id: string; written: number }
export type EventInput = { title: string; summary: string; phase: string; storyTime: string }
export type Evidence = { chapter: number; version: string; paragraph: number; observed: string }
export type StoryEvent = EventInput & { id: string; chapter: number; origin: string; position: Position | null; evidence: Evidence | null }
export type StoryEdge = { from: string; to: string; selected: boolean }
export type Graph = { nodes: StoryEvent[]; edges: StoryEdge[] }
export type GraphEdit =
  | { type: 'add'; from: string; event: EventInput; position?: Position; insertOnMain?: boolean }
  | { type: 'update'; id: string; event: EventInput }
  | { type: 'connect' | 'select' | 'removeEdge'; from: string; to: string }
  | { type: 'removeEvent'; id: string }
  | { type: 'move'; id: string; position: Position }
export type ChapterVersion = { id: string; at: number; title: string; paragraphs: string[]; summary: string; characterState: string[]; openThreads: string[] }
export type Chapter = { number: number; stale: boolean; versions: ChapterVersion[] }
export type Change = { id: string; at: number; actor: string; action: string; label: string; before: string; after: string; eventIds: string[]; affectedFrom: number | null }
export type JobStatus = 'idle' | 'running' | 'pausing' | 'paused' | 'interrupted' | 'failed' | 'complete'
export type Job = { status: JobStatus; next: number; message: string; runId: string; rewriteFrom: number | null }
export type Project = ProjectInput & { id: string; world: World; worldConfirmed: boolean; graph: Graph; chapterPlanReady: boolean; chapters: Chapter[]; history: Change[]; job: Job; updatedAt: number; revision: number }
export type ModelSettings = { baseUrl: string; model: string; hasKey: boolean }

export const START = 'start'
export const edgeId = (edge: StoryEdge) => `${edge.from}:${edge.to}`

export function mainPath(graph: Graph): StoryEvent[] {
  const byId = new Map(graph.nodes.map(node => [node.id, node]))
  const next = new Map(graph.edges.filter(edge => edge.selected).map(edge => [edge.from, edge.to]))
  const path: StoryEvent[] = []
  let target = next.get(START)
  while (target && path.length < graph.nodes.length) {
    const node = byId.get(target)
    if (!node) break
    path.push(node)
    target = next.get(node.id)
  }
  return path
}
