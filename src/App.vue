<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { invoke } from '@tauri-apps/api/core'
import { listen, type UnlistenFn } from '@tauri-apps/api/event'
import { ArrowDownToLine, ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, ChevronRight, CircleDot, Clock3, Feather, GitBranch, Layers3, LibraryBig, LoaderCircle, Network, Pause, Play, Plus, Settings2, Sparkles, Trash2, X } from 'lucide-vue-next'
import StoryCanvas from './StoryCanvas.vue'
import { START, edgeId, mainPath, type Change, type EventInput, type Evidence, type GraphEdit, type ModelSettings, type Position, type Project, type ProjectCard, type ProjectInput, type StoryEdge, type World } from './types'

type Page = 'world' | 'plot' | 'read' | 'history'
type Modal = 'new' | 'settings' | 'add' | 'branch' | 'arrange' | 'rewrite' | 'export' | 'remove' | null
const emptyWorld = (): World => ({ setting: '', rules: '', characters: '', conflict: '', perspective: '' })
const newInput = (): ProjectInput => ({ title: '', genre: '幻想悬疑', premise: '', targetChapters: 0, chapterWords: 1800, demo: false })
const worldFields: { key: keyof World; name: string; placeholder: string; icon: typeof BookOpen }[] = [
  { key: 'setting', name: '故事背景', placeholder: '故事发生在什么地方？这里的日常是什么样？', icon: Layers3 },
  { key: 'rules', name: '世界规则', placeholder: '约束人物行动的规则，以及违背规则的代价。', icon: CircleDot },
  { key: 'characters', name: '主要人物', placeholder: '人物想得到什么？他们之间是什么关系？', icon: LibraryBig },
  { key: 'conflict', name: '核心冲突', placeholder: '哪一个矛盾推动故事向前？', icon: GitBranch },
  { key: 'perspective', name: '叙事视角', placeholder: '谁在观察故事？正文是什么基调？', icon: Feather },
]
const pages = [{ id: 'world', label: '世界观', icon: Layers3 }, { id: 'plot', label: '时间线', icon: Network }, { id: 'read', label: '章节与正文', icon: BookOpen }, { id: 'history', label: '历史', icon: Clock3 }] as const
const project = ref<Project>()
const library = ref<ProjectCard[]>([])
const page = ref<Page>('world')
const modal = ref<Modal>(null)
const modalDialog = ref<HTMLDialogElement>()
const busy = ref('')
const toast = ref<{ text: string; error: boolean }>()
let toastTimer: ReturnType<typeof setTimeout>
let unlisten: UnlistenFn | undefined
const world = ref<World>(emptyWorld())
const canvas = ref<InstanceType<typeof StoryCanvas>>()
const selectedNode = ref(START)
const selectedEdge = ref('')
const eventForm = ref<EventInput>({ title: '', summary: '', phase: '', storyTime: '' })
const suggestedWords = ref(1800)
const addFrom = ref(START)
const addPosition = ref<Position>()
const insertOnMain = ref(false)
const hasFollowingEvent = computed(() => project.value?.graph.edges.some(edge => edge.from === addFrom.value && edge.selected))
const suggestions = ref<EventInput[]>([])
const chapterNumber = ref(1)
const versionId = ref('')
const highlight = ref<number>()
const historyFilter = ref('')
const input = ref(newInput())
const settings = ref<ModelSettings>({ baseUrl: '', model: '', hasKey: false })
const savedBase = ref('')
const apiKey = ref('')
const clearKey = ref(false)
const connectionNote = ref('')

const path = computed(() => project.value ? mainPath(project.value.graph) : [])
const timelinePhases = computed(() => {
  const phases: { id: string; label: string; count: number }[] = []
  for (const event of path.value) {
    const label = event.phase.trim() || '未命名阶段'
    const previous = phases.at(-1)
    if (previous?.label === label) previous.count += 1
    else phases.push({ id: event.id, label, count: 1 })
  }
  return phases
})
const node = computed(() => project.value?.graph.nodes.find(event => event.id === selectedNode.value))
const edge = computed(() => project.value?.graph.edges.find(edge => edgeId(edge) === selectedEdge.value))
const outgoing = computed(() => project.value?.graph.edges.filter(edge => edge.from === (selectedNode.value || START)) ?? [])
const active = computed(() => ['running', 'pausing'].includes(project.value?.job.status ?? ''))
const staleChapters = computed(() => project.value?.chapters.filter(chapter => chapter.stale).map(chapter => chapter.number) ?? [])
const staleFrom = computed(() => staleChapters.value.find(number => !project.value?.chapterPlanReady || number <= project.value.targetChapters))
const readyChapters = computed(() => project.value?.chapters.filter(chapter => !chapter.stale).length ?? 0)
const chapterCount = computed(() => Math.max(project.value?.chapterPlanReady ? project.value.targetChapters : 0, project.value?.chapters.at(-1)?.number ?? 0))
const currentVersions = computed(() => Object.fromEntries(project.value?.chapters.filter(chapter => !chapter.stale).map(chapter => [chapter.number, chapter.versions.at(-1)?.id]) ?? []))
const chapterEvents = computed(() => path.value.filter(event => event.chapter === chapterNumber.value))
const chapter = computed(() => project.value?.chapters.find(chapter => chapter.number === chapterNumber.value))
const version = computed(() => chapter.value?.versions.find(version => version.id === versionId.value) ?? chapter.value?.versions.at(-1))
const eventHistory = computed(() => [...(project.value?.history ?? [])].reverse().filter(change => !historyFilter.value || change.eventIds.includes(historyFilter.value)))
const worldReady = computed(() => Object.values(world.value).every(value => value.trim()))
const selectedIsMain = computed(() => path.value.some(event => event.id === selectedNode.value))
const writeLabel = computed(() => {
  if (project.value?.job.status === 'pausing') return '正在暂停'
  if (active.value) return '暂停写作'
  if (!project.value?.chapterPlanReady || !project.value.targetChapters) return '按时间线拆章'
  if (staleFrom.value && !project.value?.job.rewriteFrom) return '预览重写'
  if (readyChapters.value === project.value?.targetChapters) return '已完成'
  if (project.value?.job.status === 'failed') return '重试写作'
  return readyChapters.value || project.value?.job.status === 'paused' ? '继续写作' : '开始写作'
})
const canWrite = computed(() => Boolean(project.value?.worldConfirmed && path.value.length && (
  active.value || !project.value.chapterPlanReady || !project.value.targetChapters || staleFrom.value || readyChapters.value < project.value.targetChapters
)))
const branchPreview = computed(() => {
  if (!project.value || !edge.value) return []
  const { graph } = project.value
  const chosen = edge.value
  return mainPath({ nodes: graph.nodes, edges: graph.edges.map(link => link.from === chosen.from ? { ...link, selected: link.to === chosen.to } : link) })
})
const dateFormat = new Intl.DateTimeFormat('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
const formatDate = (time: number) => dateFormat.format(time)
const chapterLabel = (number: number) => String(number).padStart(2, '0')

function notify(text: string, error = false) {
  clearTimeout(toastTimer)
  toast.value = { text, error }
  toastTimer = setTimeout(() => { toast.value = undefined }, error ? 8500 : 4000)
}
async function task<T>(label: string, run: () => Promise<T>): Promise<T | undefined> {
  if (busy.value) return
  busy.value = label
  try { return await run() } catch (error) { notify(String(error), true) } finally { busy.value = '' }
}
function accept(book: Project) {
  if (book.id === project.value?.id && book.revision >= project.value.revision) project.value = book
}
async function loadLibrary() { library.value = await invoke<ProjectCard[]>('list_projects') }
async function openProject(id: string) {
  project.value = await invoke<Project>('open_project', { projectId: id })
  world.value = { ...project.value.world }
  localStorage.setItem('last-project', id)
  page.value = project.value.worldConfirmed ? 'plot' : 'world'
  chapterNumber.value = 1
  versionId.value = ''
  historyFilter.value = ''
  selectNode(START)
}
onMounted(async () => {
  try {
    unlisten = await listen<string>('project-progress', ({ payload }) => {
      if (project.value?.id === payload) {
        void invoke<Project>('open_project', { projectId: payload }).then(accept).catch(error => notify(String(error), true))
      }
    })
    await loadLibrary()
    const saved = localStorage.getItem('last-project')
    const id = library.value.find(entry => entry.id === saved)?.id ?? library.value[0]?.id
    if (id) await openProject(id)
  } catch (error) { notify(String(error), true) }
})
onUnmounted(() => { unlisten?.(); clearTimeout(toastTimer) })

watch(modal, async value => {
  await nextTick()
  if (value && !modalDialog.value?.open) modalDialog.value?.showModal()
  if (!value && modalDialog.value?.open) modalDialog.value.close()
})
function go(target: Page) {
  if (target === 'plot' && !project.value?.worldConfirmed) return
  page.value = target
  if (target === 'history') historyFilter.value = ''
}
function selectNode(id: string) {
  if (id.startsWith('phase-')) return
  selectedNode.value = id
  selectedEdge.value = ''
  const selected = project.value?.graph.nodes.find(node => node.id === id)
  if (selected) eventForm.value = { title: selected.title, summary: selected.summary, phase: selected.phase, storyTime: selected.storyTime }
}
function selectEdge(id: string) { selectedNode.value = ''; selectedEdge.value = id }
function eventName(id: string) { return id === START ? '故事起点' : project.value?.graph.nodes.find(node => node.id === id)?.title ?? '已移除事件' }
function chapterName(number: number) {
  return project.value?.chapters.find(chapter => chapter.number === number)?.versions.at(-1)?.title
    ?? path.value.find(event => event.chapter === number)?.title ?? `第 ${number} 章`
}
function chapterStatus(number: number) {
  if (staleChapters.value.includes(number)) return '待重写'
  if (project.value?.chapters.some(c => c.number === number)) return '已写入'
  if (active.value && project.value?.job.next === number) return '写作中'
  return path.value.some(event => event.chapter === number) ? '已规划' : '待规划'
}
function openChapter(number: number, evidence?: Evidence) {
  chapterNumber.value = number
  versionId.value = evidence?.version ?? ''
  highlight.value = evidence?.paragraph
  page.value = 'read'
  if (evidence) void nextTick(() => document.getElementById(`paragraph-${evidence.paragraph}`)?.scrollIntoView({ block: 'center' }))
}
function pickChapter(number: number) {
  chapterNumber.value = number
  openChapter(number)
}

function newProject() { input.value = newInput(); modal.value = 'new' }
async function create(demo: boolean) {
  await task('正在创建作品', async () => {
    const book = await invoke<Project>('create_project', { input: { ...input.value, demo } })
    await openProject(book.id)
    await loadLibrary()
    modal.value = null
  })
}
async function openSettings() {
  await task('正在读取设置', async () => {
    settings.value = await invoke<ModelSettings>('read_settings')
    savedBase.value = settings.value.baseUrl
    apiKey.value = ''; clearKey.value = false; connectionNote.value = ''; modal.value = 'settings'
  })
}
async function configure(test: boolean) {
  connectionNote.value = ''
  await task(test ? '正在连接模型' : '正在保存设置', async () => {
    const args = { settings: { baseUrl: settings.value.baseUrl.trim(), model: settings.value.model.trim() }, key: apiKey.value.trim() || null, clearKey: clearKey.value }
    if (test) {
      await invoke('test_model', args)
      connectionNote.value = '模型已成功返回文本。'
    } else {
      settings.value = await invoke<ModelSettings>('write_settings', args)
      apiKey.value = ''; clearKey.value = false; modal.value = null
      notify('模型设置已保存。')
    }
  })
}
async function proposeWorld() {
  if (!project.value) return
  const id = project.value.id
  await task('AI 正在起草世界观', async () => { world.value = await invoke<World>('propose_world', { projectId: id }) })
}
async function saveWorld(confirm: boolean) {
  if (!project.value) return
  const id = project.value.id
  await task(confirm ? '正在确认世界观' : '正在保存世界观', async () => {
    const book = await invoke<Project>('save_world', { projectId: id, world: { ...world.value }, confirm })
    accept(book)
    if (!confirm) { notify('世界观草稿已保存。'); return }
    page.value = 'plot'
    if (book.demo && !book.graph.nodes.length) accept(await invoke<Project>('generate_plan', { projectId: id }))
  })
}
async function generatePlan() {
  if (!project.value) return
  const id = project.value.id
  await task('AI 正在起草全书时间线', async () => accept(await invoke<Project>('generate_plan', { projectId: id })))
}
function openAdd(from: string, position?: Position) {
  if (active.value || busy.value) return
  const previous = project.value?.graph.nodes.find(node => node.id === from)
  addFrom.value = from
  addPosition.value = position
  insertOnMain.value = false
  eventForm.value = { title: '', summary: '', phase: previous?.phase ?? '', storyTime: '' }
  suggestions.value = []
  modal.value = 'add'
}
function closeModal() {
  if (busy.value) return
  if (modal.value === 'add') selectNode(selectedNode.value || START)
  modal.value = null
}
async function suggest() {
  if (!project.value) return
  const id = project.value.id
  await task('AI 正在推演后续', async () => {
    suggestions.value = await invoke<EventInput[]>('suggest_events', { projectId: id, from: addFrom.value })
  })
}
async function edit(change: GraphEdit) {
  if (!project.value) return
  const id = project.value.id
  return task('正在保存时间线', async () => {
    const book = await invoke<Project>('edit_graph', { projectId: id, edit: change })
    accept(book)
    return book
  })
}
async function addEvent() {
  const book = await edit({ type: 'add', from: addFrom.value, event: { ...eventForm.value }, position: addPosition.value, insertOnMain: insertOnMain.value })
  if (book) { modal.value = null; selectNode(book.graph.nodes.at(-1)?.id ?? START) }
}
async function saveEvent() {
  const book = await edit({ type: 'update', id: selectedNode.value, event: { ...eventForm.value } })
  if (book) notify('事件修改已保存。')
}
async function applyBranch() {
  if (edge.value && await edit({ type: 'select', from: edge.value.from, to: edge.value.to })) modal.value = null
}
async function removeSelection() {
  const link = edge.value
  const change: GraphEdit = link ? { type: 'removeEdge', from: link.from, to: link.to } : { type: 'removeEvent', id: selectedNode.value }
  if (await edit(change)) { modal.value = null; selectNode(START) }
}
async function write(confirmFrom?: number) {
  if (!project.value) return
  const id = project.value.id
  if (active.value) {
    await task('正在暂停', async () => accept(await invoke<Project>('pause_writing', { projectId: id })))
    return
  }
  if (!project.value.chapterPlanReady || !project.value.targetChapters) {
    suggestedWords.value = project.value.chapterWords
    modal.value = 'arrange'
    return
  }
  if (staleFrom.value && !project.value.job.rewriteFrom && confirmFrom === undefined) { modal.value = 'rewrite'; return }
  await task('正在启动写作', async () => {
    accept(await invoke<Project>('start_writing', { projectId: id, confirmFrom: confirmFrom ?? null }))
    modal.value = null
  })
}
async function arrangeChapters() {
  if (!project.value) return
  const id = project.value.id
  await task('正在按时间线拆章', async () => {
    const book = await invoke<Project>('arrange_chapters', { projectId: id, words: suggestedWords.value })
    accept(book)
    modal.value = null
    openChapter(Math.min(book.targetChapters, book.job.next))
    notify(`已按主线安排 ${book.targetChapters} 章。`)
  })
}
async function exportBook(markdown: boolean) {
  if (!project.value) return
  const id = project.value.id
  await task('正在导出', async () => {
    const file = await invoke<string | null>('export_book', { projectId: id, markdown })
    modal.value = null
    if (file) notify(`小说已导出到 ${file}`)
  })
}

function actionLabel(change: Change) {
  return ({ plan: '起草时间线', chapterLayout: '拆章', add: '新增事件', insert: '插入主线', edit: '修改事件', remove: '移除事件', connect: '连接事件', disconnect: '移除连线', select: '切换走向', discover: '补记事件', record: '关联正文', world: '保存世界观' } as Record<string, string>)[change.action] ?? change.action
}
</script>

<template>
  <div class="studio">
    <header class="topbar">
      <div class="brand" aria-label="折页小说创作台"><span class="brand-symbol"><Layers3 :size="20" :stroke-width="1.7" /></span><span>折页</span></div>
      <div class="book-picker" v-if="project"><BookOpen :size="15" /><select aria-label="切换作品" :value="project.id" :disabled="!!busy" @change="task('正在打开作品', () => openProject(($event.target as HTMLSelectElement).value))"><option v-for="book in library" :key="book.id" :value="book.id">{{ book.title }}</option></select><ChevronDown :size="13" /></div>
      <nav v-if="project" class="top-tabs" aria-label="创作步骤">
        <button v-for="tab in pages" :key="tab.id" :class="{ current: page === tab.id }" :disabled="tab.id === 'plot' && !project.worldConfirmed || !!busy" :aria-current="page === tab.id ? 'page' : undefined" @click="go(tab.id)"><component :is="tab.icon" :size="16" />{{ tab.label }}</button>
      </nav>
      <div class="top-actions">
        <button class="icon-button gear" aria-label="模型设置" title="模型设置" :disabled="!!busy" @click="openSettings"><Settings2 :size="18" /></button>
        <button v-if="project" class="button button-outline export-button" :disabled="!readyChapters || !!busy" @click="modal = 'export'"><ArrowDownToLine :size="16" />导出</button>
        <button v-if="project && project.worldConfirmed" class="button button-accent write-button" :disabled="!canWrite || !!busy || project.job.status === 'pausing'" @click="write()"><Pause v-if="active" :size="15" /><Play v-else :size="15" />{{ writeLabel }}</button>
      </div>
    </header>

    <div v-if="project" class="workspace" :class="{ 'with-inspector': page === 'plot' }">
      <aside class="sidebar">
        <div class="sidebar-top"><span><LibraryBig :size="16" /> 作品</span><button class="icon-button" aria-label="新建作品" title="新建作品" :disabled="!!busy" @click="newProject"><Plus :size="17" /></button></div>
        <div class="book-card"><span class="book-cover"><BookOpen :size="20" :stroke-width="1.4" /></span><div><strong>{{ project.title }}</strong><small>{{ project.demo ? '原创演示 · ' : '' }}{{ project.genre }}</small></div></div>
        <template v-if="page === 'plot'">
          <div class="sidebar-section"><span>全书阶段</span><span class="chapter-count">{{ timelinePhases.length }} 段</span></div>
          <ol class="chapter-list timeline-phase-list">
            <li v-for="(phase, index) in timelinePhases" :key="phase.id"><button @click="canvas?.jumpEvent(phase.id)">
              <span class="chapter-number">{{ chapterLabel(index + 1) }}</span><span class="chapter-item"><strong>{{ phase.label }}</strong><small>{{ phase.count }} 个主线事件</small></span><ChevronRight :size="13" />
            </button></li>
            <li v-if="!timelinePhases.length" class="sidebar-note">在时间线上添加关键事件，再串成正文主线。</li>
          </ol>
        </template>
        <template v-else>
        <div class="sidebar-section"><span>章节</span><span v-if="chapterCount" class="chapter-count">{{ readyChapters }} / {{ chapterCount }}</span></div>
        <ol class="chapter-list">
          <li v-if="!chapterCount" class="sidebar-note">先制作时间线，确定走向后再拆章。</li>
          <li v-for="number in chapterCount" :key="number"><button :class="{ chosen: chapterNumber === number }" @click="pickChapter(number)">
            <span class="chapter-number">{{ chapterLabel(number) }}</span><span class="chapter-item"><strong>{{ chapterName(number) }}</strong><small>{{ chapterStatus(number) }}</small></span><ChevronRight :size="13" />
          </button></li>
        </ol>
        </template>
        <div class="sidebar-bottom"><span class="local-dot" /> 本地保存</div>
      </aside>

      <main v-if="page === 'world'" class="world-page">
        <div class="world-inner">
          <div class="world-heading"><div class="world-heading-text"><div class="page-kicker"><Layers3 :size="16" /> {{ project.genre }} <span v-if="project.worldConfirmed" class="hero-chip"><Check :size="12" /> 世界观已确认</span></div><h1>{{ project.title }}</h1><p>{{ project.premise }}</p></div><dl v-if="path.length" class="world-metrics"><div><dt>剧情阶段</dt><dd>{{ timelinePhases.length }}</dd></div><div><dt>主线事件</dt><dd>{{ path.length }}</dd></div></dl></div>
          <div class="world-toolbar"><h2>故事设定</h2><button class="button button-outline" :disabled="active || !!busy" @click="proposeWorld"><Sparkles :size="16" /> AI 起草世界观</button></div>
          <div class="world-fields">
            <label v-for="field in worldFields" :key="field.key" class="world-field" :class="{ wide: field.key === 'characters' }"><span><component :is="field.icon" :size="15" /> {{ field.name }}</span><textarea v-model="world[field.key]" maxlength="8000" :placeholder="field.placeholder" :disabled="active || !!busy" /></label>
          </div>
          <div class="world-footer"><p><span class="local-dot" /> {{ active ? '写作暂停后可以修改设定。' : '确认设定后，在全书时间线上安排剧情。' }}</p><div><button class="button button-outline" :disabled="active || !!busy" @click="saveWorld(false)">保存草稿</button><button class="button button-accent" :disabled="!worldReady || active || !!busy" @click="saveWorld(true)">确认世界观 <ArrowRight :size="16" /></button></div></div>
        </div>
      </main>

      <main v-else-if="page === 'plot'" class="plot-page">
        <div class="plot-header"><div><div class="page-kicker"><BookOpen :size="14" /> {{ project.title }}</div><h1>全书时间线</h1></div><div class="plot-tools"><button class="button button-outline" :disabled="active || !!busy" @click="openAdd(node?.id ?? path.at(-1)?.id ?? START)"><Plus :size="16" /> 新增事件</button></div></div>
        <StoryCanvas ref="canvas" :key="project.id" :graph="project.graph" :disabled="active || !!busy" :selected-node="selectedNode" :selected-edge="selectedEdge" :stale-chapters="staleChapters" :current-versions="currentVersions"
          @select-node="selectNode" @select-edge="selectEdge" @connect="(from, to) => edit({ type: 'connect', from, to })"
          @add="openAdd" @move="(id, position) => edit({ type: 'move', id, position })" @plan="generatePlan" />
        <div class="job-footer" :class="{ failed: project.job.status === 'failed' }"><LoaderCircle v-if="active" class="spin" :size="15" /><span v-else class="local-dot" /><span>{{ project.job.message || (staleFrom ? `第 ${staleFrom} 章起待重新安排` : '拖动事件端点串起先后顺序，从左侧跳转到任一阶段。') }}</span><span class="job-count">{{ project.chapterPlanReady && project.targetChapters ? `${readyChapters} / ${project.targetChapters} 章已写入` : `${path.length} 个主线事件` }}</span></div>
      </main>

      <main v-else-if="page === 'read'" class="document-page" :key="`${project.id}-${chapterNumber}`">
        <div class="document-inner">
          <div class="page-kicker"><BookOpen :size="16" /> 正文 <span v-if="chapter?.stale" class="chip chip-warn">待重写</span></div>
          <div class="document-heading"><h1>{{ chapterCount ? `第 ${chapterNumber} 章` : '章节安排' }}<span v-if="version"> · {{ version.title }}</span></h1><select v-if="chapter?.versions.length" :value="version?.id" aria-label="稿件版本" @change="versionId = ($event.target as HTMLSelectElement).value; highlight = undefined"><option v-for="(draft, index) in chapter.versions" :key="draft.id" :value="draft.id">{{ index === chapter.versions.length - 1 && !chapter.stale ? '当前稿' : `第 ${index + 1} 稿` }} · {{ formatDate(draft.at) }}</option></select></div>
          <section v-if="chapterEvents.length && (!version || chapter?.stale)" class="chapter-preview"><h2>本章采用的事件</h2><ol class="route-preview"><li v-for="event in chapterEvents" :key="event.id"><span>{{ event.storyTime || event.phase || '主线' }}</span>{{ event.title }}</li></ol></section>
          <template v-if="version">
            <p v-for="(text, index) in version.paragraphs" :id="`paragraph-${index}`" :key="`${version.id}-${index}`" class="prose" :class="{ 'source-paragraph': highlight === index }">{{ text }}</p>
            <details class="chapter-notes"><summary>章节摘要、人物状态与伏笔</summary><p>{{ version.summary }}</p><ul><li v-for="item in [...version.characterState, ...version.openThreads]" :key="item">{{ item }}</li></ul></details>
          </template>
          <div v-else class="empty-document"><BookOpen :size="30" /><h2>{{ chapterCount ? '本章还没有正文' : '先制作全书时间线' }}</h2><button class="button button-outline" :disabled="!project.worldConfirmed" @click="go('plot')">返回时间线 <ArrowRight :size="15" /></button></div>
          <div v-if="chapterCount" class="chapter-nav"><button class="button button-outline" :disabled="chapterNumber === 1" @click="openChapter(chapterNumber - 1)"><ArrowLeft :size="15" /> 上一章</button><button class="button button-outline" :disabled="chapterNumber === chapterCount" @click="openChapter(chapterNumber + 1)">下一章 <ArrowRight :size="15" /></button></div>
        </div>
      </main>

      <main v-else class="document-page">
        <div class="document-inner"><div class="page-kicker"><Clock3 :size="16" /> 历史</div><div class="document-heading"><h1>修改记录</h1><button v-if="historyFilter" class="button button-outline" @click="historyFilter = ''">查看全部</button></div>
          <p v-if="historyFilter" class="muted">{{ eventName(historyFilter) }}</p>
          <div v-if="!eventHistory.length" class="empty-document"><Clock3 :size="28" /><p>这里会记录世界观、事件和连线的修改。</p></div>
          <details v-for="change in eventHistory" :key="change.id" class="history-card"><summary><span class="chip" :class="{ 'chip-green': change.actor === 'ai' }">{{ change.actor === 'ai' ? 'AI' : '作者' }}</span><span><strong>{{ change.label }}</strong><small>{{ actionLabel(change) }} <template v-if="change.affectedFrom">· 第 {{ change.affectedFrom }} 章起待重写</template></small></span><time>{{ formatDate(change.at) }}</time></summary>
            <div class="history-diff"><div v-if="change.before"><small>修改前</small><p>{{ change.before }}</p></div><div v-if="change.after"><small>修改后</small><p>{{ change.after }}</p></div></div>
          </details>
        </div>
      </main>

      <aside v-if="page === 'plot'" class="inspector">
        <div class="inspector-heading"><Network :size="16" /><strong>{{ edge ? '连线详情' : '事件详情' }}</strong></div>
        <div v-if="node" class="inspector-content">
          <div class="inspector-meta"><span :class="['chip', selectedIsMain ? 'chip-accent' : 'chip-green']">{{ selectedIsMain ? '故事主线' : '候选事件' }}</span><span v-if="node.chapter && project.chapterPlanReady" class="chip">编入第 {{ node.chapter }} 章</span></div>
          <label class="field">事件标题<input v-model="eventForm.title" maxlength="100" :disabled="active || !!busy" /></label>
          <label class="field">事件描述<textarea v-model="eventForm.summary" maxlength="3000" rows="5" :disabled="active || !!busy" /></label>
          <label class="field">剧情阶段<input v-model="eventForm.phase" maxlength="60" placeholder="例如：白汀异响" :disabled="active || !!busy" /></label>
          <label class="field">故事时间<input v-model="eventForm.storyTime" maxlength="80" placeholder="例如：入冬第三日 · 午夜" :disabled="active || !!busy" /></label>
          <div class="inspector-actions"><button class="button button-accent" :disabled="active || !!busy || !eventForm.title.trim() || !eventForm.summary.trim()" @click="saveEvent">保存事件</button><button class="icon-button" aria-label="移除事件" title="移除事件" :disabled="active || !!busy" @click="modal = 'remove'"><Trash2 :size="16" /></button></div>
          <div v-if="node.evidence" class="inspector-section"><h3>{{ currentVersions[node.evidence.chapter] === node.evidence.version ? '正文出处' : '历史稿出处' }}</h3><p>{{ node.evidence.observed }}</p><button class="button button-outline" @click="openChapter(node.evidence.chapter, node.evidence)"><BookOpen :size="15" /> 打开第 {{ node.evidence.chapter }} 章 · 段落 {{ node.evidence.paragraph + 1 }}</button></div>
          <div class="inspector-section"><h3>后续走向</h3><button v-for="link in outgoing" :key="edgeId(link)" class="link-row" @click="selectEdge(edgeId(link))"><span :class="{ 'local-dot': link.selected }" /><span>{{ eventName(link.to) }}</span><ChevronRight :size="13" /></button><button class="button button-outline" :disabled="active || !!busy" @click="openAdd(node.id)"><Plus :size="15" /> 新增后续</button></div>
          <button class="button button-quiet" @click="historyFilter = node.id; page = 'history'"><Clock3 :size="15" /> 查看事件历史</button>
        </div>
        <div v-else-if="edge" class="inspector-content">
          <span class="chip" :class="edge.selected ? 'chip-accent' : 'chip-green'">{{ edge.selected ? '已选走向' : '候选分支' }}</span>
          <div class="edge-route"><strong>{{ eventName(edge.from) }}</strong><ArrowRight :size="17" /><strong>{{ eventName(edge.to) }}</strong></div>
          <button v-if="!edge.selected" class="button button-accent" :disabled="active || !!busy" @click="modal = 'branch'">预览切换</button>
          <button class="button button-outline" :disabled="active || !!busy" @click="modal = 'remove'"><Trash2 :size="15" /> 移除连线</button>
        </div>
        <div v-else class="inspector-content start-inspector"><span class="inspector-badge"><CircleDot :size="24" :stroke-width="1.4" /></span><h2>故事起点</h2><p>从起点拖出连线，或选中画布上的事件查看详情和正文出处。</p><div class="inspector-section" v-if="outgoing.length"><h3>第一件事</h3><button v-for="link in outgoing" :key="edgeId(link)" class="link-row" @click="selectEdge(edgeId(link))"><span :class="{ 'local-dot': link.selected }" /><span>{{ eventName(link.to) }}</span><ChevronRight :size="13" /></button></div><button class="button button-outline" :disabled="active || !!busy" @click="openAdd(START)"><Plus :size="15" /> 从起点新增</button></div>
      </aside>
    </div>

    <main v-else class="empty-studio"><span class="brand-symbol"><Layers3 :size="29" /></span><h1>折页</h1><p>小说创作台</p><button class="button button-accent" :disabled="!!busy" @click="newProject"><Plus :size="16" /> 新建作品</button></main>

    <dialog ref="modalDialog" class="studio-dialog" @cancel.prevent="closeModal" @click.self="closeModal">
      <div v-if="modal" class="dialog-body">
        <button class="icon-button dialog-close" aria-label="关闭" :disabled="!!busy" @click="closeModal"><X :size="19" /></button>
        <form v-if="modal === 'new'" @submit.prevent="create(false)"><div class="page-kicker"><LibraryBig :size="16" /> 作品</div><h2>新建小说</h2><label class="field">书名<input v-model="input.title" required maxlength="80" placeholder="给故事起个名字" /></label><label class="field">故事构思<textarea v-model="input.premise" required maxlength="8000" rows="4" placeholder="一个人物、一个冲突，或想写下的第一个场景" /></label><div class="form-row timeline-fields"><label class="field">题材<input v-model="input.genre" required maxlength="50" /></label><label class="field">建议章长<input v-model.number="input.chapterWords" required type="number" min="300" max="6000" /></label></div><div class="dialog-actions"><button type="button" class="button button-outline" :disabled="!!busy" @click="create(true)">新建演示作品</button><button class="button button-accent" :disabled="!!busy">创建作品 <ArrowRight :size="15" /></button></div></form>
        <form v-else-if="modal === 'settings'" @submit.prevent="configure(false)"><div class="page-kicker"><Settings2 :size="16" /> 生成配置</div><h2>模型设置</h2><p class="muted">使用支持 OpenAI Chat Completions 的文本模型。测试连接会发送一次简短请求。</p><label class="field">API 地址<input v-model="settings.baseUrl" required placeholder="https://api.example.com/v1" /></label><label class="field">模型名称<input v-model="settings.model" required maxlength="160" placeholder="服务商提供的模型 ID" /></label><label class="field">API 密钥<input v-model="apiKey" type="password" autocomplete="new-password" :disabled="clearKey" :placeholder="settings.hasKey && settings.baseUrl.trim() === savedBase ? '已保存，留空继续使用' : '请输入此服务的密钥，本机模型可留空'" /></label><label v-if="settings.hasKey" class="checkbox"><input v-model="clearKey" type="checkbox" /> 移除已保存的密钥</label><p v-if="connectionNote" class="connection-note"><Check :size="15" /> {{ connectionNote }}</p><div class="dialog-actions"><button type="button" class="button button-outline" :disabled="!!busy || !settings.baseUrl || !settings.model" @click="configure(true)">测试连接</button><button class="button button-accent" :disabled="!!busy">保存设置</button></div></form>
        <form v-else-if="modal === 'add'" @submit.prevent="addEvent"><div class="page-kicker"><GitBranch :size="16" /> {{ eventName(addFrom) }}</div><h2>新增后续事件</h2><label class="field">事件标题<input v-model="eventForm.title" required maxlength="100" placeholder="发生了什么？" /></label><label class="field">事件描述<textarea v-model="eventForm.summary" required maxlength="3000" rows="4" placeholder="人物的行动、冲突或造成的变化" /></label><div class="form-row timeline-fields"><label class="field">剧情阶段<input v-model="eventForm.phase" maxlength="60" placeholder="可选，例如：白汀异响" /></label><label class="field">故事时间<input v-model="eventForm.storyTime" maxlength="80" placeholder="可选，例如：钟响之后" /></label></div><div v-if="suggestions.length" class="suggestions"><button v-for="idea in suggestions" :key="idea.title" type="button" @click="eventForm = { ...idea }"><strong>{{ idea.title }}</strong><span>{{ idea.summary }}</span><ChevronRight :size="15" /></button></div><div class="dialog-actions"><button type="button" class="button button-outline" :disabled="!!busy" @click="suggest"><Sparkles :size="15" /> AI 推荐后续</button><button class="button button-accent" :disabled="!!busy">加入时间线</button></div></form>
        <template v-else-if="modal === 'branch'"><div class="page-kicker"><GitBranch :size="16" /> 候选分支</div><h2>切换故事走向</h2><p class="muted">应用后，正文按以下顺序生成。已写章节受影响时会标记为待重写。</p><ol class="route-preview"><li v-for="event in branchPreview" :key="event.id"><span>{{ event.storyTime || event.phase || '主线' }}</span>{{ event.title }}</li></ol><div class="dialog-actions"><button class="button button-outline" @click="closeModal">返回</button><button class="button button-accent" :disabled="!!busy" @click="applyBranch">采用此走向</button></div></template>
        <form v-else-if="modal === 'arrange'" @submit.prevent="arrangeChapters"><div class="page-kicker"><Feather :size="16" /> 章节安排</div><h2>按时间线拆章</h2><p class="muted">根据选定的故事走向、情节转折和建议篇幅确定章末位置。拆好后先预览每章采用的事件。</p><label class="field">建议每章字数<input v-model.number="suggestedWords" required type="number" min="300" max="6000" /></label><div class="dialog-actions"><button type="button" class="button button-outline" @click="closeModal">返回</button><button class="button button-accent" :disabled="!!busy"><Sparkles :size="15" /> 拆章并预览</button></div></form>
        <template v-else-if="modal === 'rewrite'"><div class="page-kicker"><Feather :size="16" /> 章节重写</div><h2>从第 {{ staleFrom }} 章重新写作</h2><p class="muted">第 {{ staleFrom }} 章起将按新的时间线和章节安排写作。旧稿仍可从正文的版本菜单查看。</p><div class="dialog-actions"><button class="button button-outline" @click="closeModal">返回</button><button class="button button-accent" :disabled="!!busy" @click="write(staleFrom)"><Play :size="15" /> 确认重写</button></div></template>
        <template v-else-if="modal === 'export'"><div class="page-kicker"><ArrowDownToLine :size="16" /> 导出</div><h2>导出小说正文</h2><p class="muted">当前可导出第 1 至 {{ readyChapters }} 章。</p><div class="dialog-actions"><button class="button button-outline" :disabled="!!busy" @click="exportBook(true)">Markdown (.md)</button><button class="button button-accent" :disabled="!!busy" @click="exportBook(false)">UTF-8 文本 (.txt)</button></div></template>
        <template v-else><div class="page-kicker"><Trash2 :size="16" /> 时间线</div><h2>{{ edge ? '移除这条连线？' : '移除这个事件？' }}</h2><p class="muted">这次修改会写入历史，受影响的正文版本仍可查看。</p><div class="dialog-actions"><button class="button button-outline" @click="closeModal">返回</button><button class="button button-accent" :disabled="!!busy" @click="removeSelection">确认移除</button></div></template>
      </div>
      <div v-if="busy" class="dialog-busy" role="status"><LoaderCircle class="spin" :size="14" />{{ busy }}</div>
      <div v-if="toast && modal" class="dialog-notice" :class="{ 'error-toast': toast.error }" role="status">{{ toast.text }}</div>
    </dialog>
    <div v-if="busy && !modal" class="task-indicator" role="status"><LoaderCircle class="spin" :size="15" />{{ busy }}</div>
    <div v-if="toast && !modal" class="toast" :class="{ 'error-toast': toast.error }" role="status"><span>{{ toast.text }}</span><button class="icon-button" aria-label="关闭提示" @click="toast = undefined"><X :size="15" /></button></div>
  </div>
</template>
