<script setup lang="ts">
import rough from 'roughjs'

const props = withDefaults(defineProps<{
  tasks: string[]
  color?: string
}>(), {
  color: '#4dabf7',
})

const emit = defineEmits<{
  remove: [index: number]
}>()

const el = ref<HTMLElement>()
const svgEl = ref<SVGSVGElement>()
const nodesEl = ref<HTMLElement>()
const seed = Math.floor(Math.random() * 2 ** 31) + 1

/* horizontal room reserved on each side for the fan arrows */
const ZONE = 56

let ro: ResizeObserver | undefined
let raf = 0

function arrowHead(rc: ReturnType<typeof rough.svg>, svg: SVGSVGElement, x: number, y: number, angle: number, opts: object) {
  const back = angle + Math.PI
  for (const spread of [-0.45, 0.45]) {
    svg.appendChild(rc.line(
      x, y,
      x + 9 * Math.cos(back + spread),
      y + 9 * Math.sin(back + spread),
      opts,
    ))
  }
}

function draw() {
  const host = el.value
  const svg = svgEl.value
  const nodes = nodesEl.value
  if (!host || !svg || !nodes) return
  const w = host.clientWidth
  const h = host.clientHeight
  if (w < 10 || h < 10) return

  svg.replaceChildren()
  svg.setAttribute('width', String(w))
  svg.setAttribute('height', String(h))
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`)

  const rc = rough.svg(svg)
  const midY = h / 2
  const baseOpts = { stroke: '#909296', strokeWidth: 1.3, roughness: 1.1 }

  const nodeEls = nodes.querySelectorAll<HTMLElement>('.fan-node')
  nodeEls.forEach((node, i) => {
    const y = node.offsetTop + node.offsetHeight / 2

    // fan out: previous phase → job node
    const outOpts = { ...baseOpts, seed: seed + i }
    const ox1 = 2
    const ox2 = ZONE - 4
    svg.appendChild(rc.line(ox1, midY, ox2, y, outOpts))
    arrowHead(rc, svg, ox2, y, Math.atan2(y - midY, ox2 - ox1), outOpts)

    // fan in: job node → next phase
    const inOpts = { ...baseOpts, seed: seed + 1000 + i }
    const ix1 = w - ZONE + 4
    const ix2 = w - 2
    svg.appendChild(rc.line(ix1, y, ix2, midY, inOpts))
    arrowHead(rc, svg, ix2, midY, Math.atan2(midY - y, ix2 - ix1), inOpts)
  })
}

function scheduleDraw() {
  cancelAnimationFrame(raf)
  raf = requestAnimationFrame(draw)
}

onMounted(() => {
  nextTick(scheduleDraw)
  ro = new ResizeObserver(scheduleDraw)
  if (el.value) ro.observe(el.value)
})

onUnmounted(() => {
  ro?.disconnect()
  cancelAnimationFrame(raf)
})

watch(() => props.tasks.length, () => nextTick(scheduleDraw))

function onInput(index: number, event: Event) {
  // eslint-disable-next-line vue/no-mutating-props -- tasks is a reactive slice of pipeline state
  props.tasks[index] = (event.target as HTMLInputElement).value
}
</script>

<template>
  <div ref="el" class="fan">
    <svg ref="svgEl" class="fan-svg" aria-hidden="true" />
    <span class="fan-label fan-label-out">fan out</span>
    <span class="fan-label fan-label-in">fan in</span>
    <div ref="nodesEl" class="fan-nodes">
      <div v-for="(task, i) in tasks" :key="i" class="fan-node">
        <RoughBox
          class="node-shape"
          shape="ellipse"
          :stroke="color"
          :fill="`rgba(77, 171, 247, 0.18)`"
          :roughness="1.3"
        >
          <input
            :value="task"
            class="node-input"
            placeholder="job…"
            spellcheck="false"
            @input="onInput(i, $event)"
          >
        </RoughBox>
        <button class="node-del" title="remove subtask" @click="emit('remove', i)">✕</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.fan {
  position: relative;
  display: flex;
  align-items: center;
  padding: 0 56px;
  flex-shrink: 0;
  align-self: stretch;
}

.fan-svg {
  position: absolute;
  inset: 0;
  overflow: visible;
  pointer-events: none;
}

.fan-label {
  position: absolute;
  top: 6px;
  font-size: 11px;
  color: var(--text-dim);
  white-space: nowrap;
}

.fan-label-out {
  left: 2px;
}

.fan-label-in {
  right: 2px;
}

.fan-nodes {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 12px;
  padding: 24px 0;
}

.fan-node {
  position: relative;
}

.node-shape {
  width: 130px;
  height: 46px;
}

.node-shape :deep(.rough-content) {
  align-items: center;
  justify-content: center;
}

.node-input {
  width: 100px;
  background: transparent;
  border: none;
  color: var(--text);
  font-family: var(--font-body);
  font-size: 12.5px;
  text-align: center;
}

.node-input:focus {
  outline: none;
  border-bottom: 1.5px dashed var(--blue);
}

.node-del {
  position: absolute;
  top: -4px;
  right: 2px;
  width: 20px;
  height: 20px;
  padding: 0;
  background: var(--bg);
  border: 1.5px solid rgba(144, 146, 150, 0.5);
  border-radius: 50% 45% 55% 48% / 48% 55% 45% 52%;
  color: var(--text-dim);
  font-size: 10px;
  line-height: 1;
  opacity: 0;
  transition: opacity 0.15s, color 0.15s, border-color 0.15s;
}

.fan-node:hover .node-del,
.node-del:focus-visible {
  opacity: 1;
}

.node-del:hover {
  color: var(--danger);
  border-color: var(--danger);
}
</style>
