<script setup lang="ts">
import { ref } from 'vue'
import { CircleDot, GitBranch, Maximize, Minus, Plus } from 'lucide-vue-next'
import { Handle, MarkerType, Position, VueFlow, useVueFlow, type Connection, type Node, type Edge, type OnConnectStartParams, type ViewportTransform, type XYPosition } from '@vue-flow/core'
import '@vue-flow/core/dist/style.css'
import '@vue-flow/core/dist/theme-default.css'

const props = defineProps<{
  nodes: Node[]
  edges: Edge[]
  kind: 'route' | 'cause'
  viewport?: ViewportTransform
  focus?: string
  labels: Record<string, string>
  onPick: (id: string) => void
  onLink: (from: string, to: string) => void
  onLinkPick: (id: string) => void
  onAdd: (from: string, position: XYPosition) => void
  onPosition: (id: string, position: XYPosition) => void
  onViewport: (viewport: ViewportTransform) => void
}>()
const flow = useVueFlow('lorecurrent-event-canvas')
const zoom = ref(props.viewport?.zoom ?? 0.82)
let connecting: string | null = null
let origin: XYPosition | null = null
let focused = false

function start(params: OnConnectStartParams) {
  connecting = params.handleType === 'source' ? params.nodeId ?? null : null
}

function rememberPointer(event: PointerEvent) {
  origin = { x: event.clientX, y: event.clientY }
}

function connect(connection: Connection) {
  connecting = null
  props.onLink(connection.source, connection.target)
}

function end(event?: MouseEvent | TouchEvent) {
  const from = connecting
  connecting = null
  if (!from || !event || !(event.target instanceof Element) || !event.target.closest('.vue-flow__pane') ||
      event.target.closest('.vue-flow__handle, .vue-flow__node, .vue-flow__edge')) return
  const point = 'changedTouches' in event ? event.changedTouches[0] : event
  if (!point || (origin && Math.hypot(point.clientX - origin.x, point.clientY - origin.y) < 22)) return
  props.onAdd(from, flow.screenToFlowCoordinate({ x: point.clientX, y: point.clientY }))
}

function moved(viewport: ViewportTransform) {
  zoom.value = viewport.zoom
  props.onViewport(viewport)
}

function focusRequestedNode() {
  const node = props.nodes.find((item) => item.id === props.focus)
  if (focused || !node) return
  focused = true
  void flow.setCenter(node.position.x + 100, node.position.y + 47, { zoom: Math.max(zoom.value, 0.72) })
}

const arrows = props.edges.map((edge) => ({
  ...edge,
  markerEnd: { type: MarkerType.ArrowClosed, color: String(edge.style && 'stroke' in edge.style ? edge.style.stroke : '#277ee2'), width: 18, height: 18 },
}))
</script>

<template>
  <div class="event-canvas" :aria-label="labels.canvas" @pointerdown.capture="rememberPointer">
    <VueFlow id="lorecurrent-event-canvas" :nodes="nodes" :edges="arrows"
      :default-viewport="viewport ?? { x: 18, y: 20, zoom: 0.82 }" :min-zoom="0.18" :max-zoom="1.8"
      :delete-key-code="null" :zoom-on-double-click="false" :only-render-visible-elements="nodes.length > 100"
      @connect-start="start" @connect="connect" @connect-end="end"
      @node-click="({ node }) => node.type !== 'root' && onPick(node.id)" @edge-click="({ edge }) => onLinkPick(edge.id)"
      @node-drag-stop="({ nodes: dragged }) => dragged.forEach(({ id, position }) => onPosition(id, position))"
      @nodes-initialized="focusRequestedNode"
      @move="({ flowTransform }) => moved(flowTransform)">
      <template #node-root="{ data }">
        <div class="canvas-root">
          <CircleDot :size="16" /> {{ data.title }}
          <Handle type="source" :position="Position.Right" :connectable="kind === 'route'" />
        </div>
      </template>
      <template #node-event="{ data, id }">
        <article class="canvas-card" :class="{ 'is-candidate': !data.main, 'is-current': data.current }">
          <Handle type="target" :position="Position.Left" />
          <span class="canvas-meta"><GitBranch v-if="!data.main" :size="13" />{{ data.meta }}</span>
          <button type="button" class="nodrag" @click.stop="onPick(id)">{{ data.title }}</button>
          <p>{{ data.summary }}</p>
          <Handle type="source" :position="Position.Right" />
        </article>
      </template>
    </VueFlow>
    <div class="canvas-zoom">
      <button type="button" :title="labels.fit" :aria-label="labels.fit" @click="flow.fitView({ padding: 0.16, maxZoom: 1, duration: 180 })"><Maximize :size="15" /></button>
      <button type="button" :title="labels.zoomOut" :aria-label="labels.zoomOut" @click="flow.zoomOut()"><Minus :size="15" /></button>
      <span>{{ Math.round(zoom * 100) }}%</span>
      <button type="button" :title="labels.zoomIn" :aria-label="labels.zoomIn" @click="flow.zoomIn()"><Plus :size="15" /></button>
    </div>
  </div>
</template>
