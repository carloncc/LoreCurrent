<script setup lang="ts">
import { computed, ref } from 'vue'
import { ArrowRight, BookOpen, Check, CircleDot, GitBranch, Maximize, Minus, Plus, Waypoints } from 'lucide-vue-next'
import { ConnectionLineType, Handle, MarkerType, Position as HandlePosition, VueFlow, useVueFlow, type Connection, type Node, type Edge, type OnConnectStartParams } from '@vue-flow/core'
import '@vue-flow/core/dist/style.css'
import '@vue-flow/core/dist/theme-default.css'
import { START, edgeId, mainPath, type Graph, type Position } from './types'

const props = defineProps<{ graph: Graph; disabled: boolean; selectedNode: string; selectedEdge: string; staleChapters: number[]; currentVersions: Record<number, string | undefined> }>()
const emit = defineEmits<{
  selectNode: [id: string]; selectEdge: [id: string]; connect: [from: string, to: string];
  add: [from: string, position?: Position]; move: [id: string, position: Position]; plan: []
}>()

const flow = useVueFlow('story-canvas')
const zoom = ref(0.94)
let connecting: string | undefined
const path = computed(() => mainPath(props.graph))
const activeLinks = computed(() => {
  let previous = START
  return new Set(path.value.map(node => {
    const key = `${previous}:${node.id}`
    previous = node.id
    return key
  }))
})

const nodes = computed<Node[]>(() => {
  const pathIndexes = new Map(path.value.map((node, i) => [node.id, i]))
  const alternatives = new Map<number, number>()
  const branchAnchor = new Map(props.graph.edges.filter(edge => pathIndexes.has(edge.from)).map(edge => [edge.to, pathIndexes.get(edge.from)! + 1]))
  const phaseStart = new Map<string, number>()
  const positioned: Node[] = [{ id: START, type: 'start', position: { x: 32, y: 165 }, draggable: false, selectable: false, data: {} }]
  for (const [index, node] of path.value.entries()) {
    if (node.phase === path.value[index - 1]?.phase) continue
    if (!phaseStart.has(node.phase)) phaseStart.set(node.phase, index)
    const position = node.position ?? { x: 207 + index * 252, y: 130 }
    positioned.push({ id: `phase-${node.id}`, type: 'phase', position: { x: position.x, y: position.y - 46 }, draggable: false, selectable: false, connectable: false, focusable: false, data: { title: node.phase || '故事主线' } })
  }
  for (const node of props.graph.nodes) {
    const mainIndex = pathIndexes.get(node.id)
    let position = node.position
    if (!position && mainIndex !== undefined) position = { x: 207 + mainIndex * 252, y: 130 }
    if (!position) {
      const anchor = branchAnchor.get(node.id) ?? phaseStart.get(node.phase) ?? 0
      const slot = alternatives.get(anchor) ?? 0
      alternatives.set(anchor, slot + 1)
      position = { x: 207 + anchor * 252 + 32, y: 319 + slot * 140 }
    }
    positioned.push({ id: node.id, type: 'event', position, data: {
      event: node, main: mainIndex !== undefined, ordinal: (mainIndex ?? 0) + 1,
      stale: node.evidence && props.staleChapters.includes(node.evidence.chapter),
      currentEvidence: node.evidence && props.currentVersions[node.evidence.chapter] === node.evidence.version,
    } })
  }
  return positioned
})

const edges = computed<Edge[]>(() => props.graph.edges.map(edge => {
  const id = edgeId(edge)
  const main = activeLinks.value.has(id)
  const selected = props.selectedEdge === id
  const color = selected || main ? '#6256cc' : '#4c887e'
  return { id, source: edge.from, target: edge.to, type: 'smoothstep', zIndex: main ? 1 : 0,
    markerEnd: { type: MarkerType.ArrowClosed, color, width: 16, height: 16 },
    style: { stroke: color, strokeWidth: selected ? 3 : 2.15, strokeDasharray: main ? undefined : '5 5' },
    focusable: true, updatable: false, interactionWidth: 20,
  }
}))

function startConnection(params: OnConnectStartParams) {
  connecting = params.handleType === 'source' ? params.nodeId : undefined
}
function connect(connection: Connection) {
  connecting = undefined
  emit('connect', connection.source, connection.target)
}
function endConnection(event?: MouseEvent | TouchEvent) {
  const source = connecting
  connecting = undefined
  if (!source || !event || props.disabled || (event.target instanceof Element && !event.target.closest('.vue-flow__pane'))) return
  const point = 'changedTouches' in event ? event.changedTouches[0] : event
  if (point) emit('add', source, flow.screenToFlowCoordinate({ x: point.clientX, y: point.clientY }))
}

function jumpEvent(id: string) {
  const target = nodes.value.find(node => node.id === id)
  if (!target) return
  void flow.setCenter(target.position.x + 110, target.position.y + 65, { zoom: Math.max(zoom.value, 0.8), duration: 200 })
  emit('selectNode', target.id)
}

defineExpose({ jumpEvent })
</script>

<template>
  <div class="canvas-body">
    <VueFlow id="story-canvas" :nodes="nodes" :edges="edges" :default-viewport="{ x: 12, y: 35, zoom: 0.94 }"
      :nodes-draggable="!disabled" :nodes-connectable="!disabled" :min-zoom="0.24" :max-zoom="1.75"
      :only-render-visible-elements="graph.nodes.length > 100"
      :delete-key-code="null" :pan-on-scroll="true" :zoom-on-scroll="false" :zoom-on-double-click="false"
      :connection-line-options="{ type: ConnectionLineType.SmoothStep, style: { stroke: '#6256cc', strokeWidth: 2 } }"
      @connect-start="startConnection" @connect="connect" @connect-end="endConnection"
      @node-click="({ node }) => emit('selectNode', node.id)" @edge-click="({ edge }) => emit('selectEdge', edge.id)"
      @node-drag-stop="({ node }) => emit('move', node.id, node.position)" @move="({ flowTransform }) => zoom = flowTransform.zoom">
      <template #node-start>
        <div class="start-node" :class="{ 'node-selected': selectedNode === START }">
          <CircleDot :size="15" /><span>故事起点</span>
          <Handle type="source" :position="HandlePosition.Right" />
        </div>
      </template>
      <template #node-phase="{ data }">
        <div class="chapter-marker"><span>{{ data.title }}</span><i /></div>
      </template>
      <template #node-event="{ data }">
        <div class="story-node" :class="{ 'node-branch': !data.main, 'node-selected': selectedNode === data.event.id }">
          <Handle type="target" :position="HandlePosition.Left" />
          <div class="node-eyebrow">
            <span v-if="data.main" class="node-index">{{ String(data.ordinal).padStart(2, '0') }}</span>
            <GitBranch v-else :size="14" />
            <span v-if="data.stale" class="node-status stale">待重写</span>
            <span v-else-if="data.currentEvidence" class="node-status written"><Check :size="12" /> 已写入</span>
            <span v-else-if="data.event.evidence" class="node-status">旧稿出处</span>
            <span v-else-if="!data.main" class="node-status">候选走向</span>
            <span v-else class="node-status node-time">{{ data.event.storyTime || '主线' }}</span>
          </div>
          <strong>{{ data.event.title }}</strong>
          <p>{{ data.event.summary }}</p>
          <Handle type="source" :position="HandlePosition.Right" />
        </div>
      </template>
    </VueFlow>
    <div v-if="!graph.nodes.length" class="canvas-empty">
      <Waypoints :size="31" :stroke-width="1.4" />
      <h3>从全书的第一件事开始</h3>
      <p>可以从故事起点拉线添加事件，也可以请 AI 起草全书走向。</p>
      <button class="button button-accent" :disabled="disabled" @click="emit('plan')">AI 起草时间线 <ArrowRight :size="15" /></button>
    </div>
    <div class="canvas-controls" aria-label="画布缩放">
      <button class="icon-button" aria-label="缩小画布" title="缩小" @click="flow.zoomOut({ duration: 150 })"><Minus :size="16" /></button>
      <span>{{ Math.round(zoom * 100) }}%</span>
      <button class="icon-button" aria-label="放大画布" title="放大" @click="flow.zoomIn({ duration: 150 })"><Plus :size="16" /></button>
      <i />
      <button class="icon-button" aria-label="查看全部事件" title="查看全部事件" @click="flow.fitView({ padding: 0.13, maxZoom: 1, duration: 200 })"><Maximize :size="16" /></button>
    </div>
    <div class="canvas-key"><span><i class="key-main" />主线</span><span><i class="key-branch" />候选分支</span><span><BookOpen :size="13" /> {{ path.length }} 个主线事件</span></div>
  </div>
</template>
