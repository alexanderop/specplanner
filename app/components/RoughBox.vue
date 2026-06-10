<script setup lang="ts">
import rough from 'roughjs'

const props = withDefaults(defineProps<{
  stroke?: string
  strokeWidth?: number
  fill?: string
  fillStyle?: string
  roughness?: number
  dash?: boolean
  /** extra offset rectangles drawn behind, for the "stack of cards" look */
  stack?: number
  shape?: 'rect' | 'ellipse'
}>(), {
  stroke: '#e6e6e6',
  strokeWidth: 1.5,
  fill: undefined,
  fillStyle: 'hachure',
  roughness: 1.6,
  dash: false,
  stack: 0,
  shape: 'rect',
})

const el = ref<HTMLElement>()
const svgEl = ref<SVGSVGElement>()
// fixed per instance so the sketch doesn't re-jitter on every redraw
const seed = Math.floor(Math.random() * 2 ** 31) + 1

let ro: ResizeObserver | undefined
let raf = 0

function draw() {
  const host = el.value
  const svg = svgEl.value
  if (!host || !svg) return
  const w = host.clientWidth
  const h = host.clientHeight
  if (w < 4 || h < 4) return

  svg.replaceChildren()
  const overhang = props.stack * 7
  svg.setAttribute('width', String(w + overhang))
  svg.setAttribute('height', String(h + overhang))
  svg.setAttribute('viewBox', `0 0 ${w + overhang} ${h + overhang}`)

  const rc = rough.svg(svg)
  const pad = 3
  const opts = {
    stroke: props.stroke,
    strokeWidth: props.strokeWidth,
    roughness: props.roughness,
    seed,
    ...(props.fill ? { fill: props.fill, fillStyle: props.fillStyle, hachureGap: 7, fillWeight: 0.8 } : {}),
    ...(props.dash ? { strokeLineDash: [9, 7] } : {}),
  }

  // stacked sheets behind (drawn back to front)
  for (let i = props.stack; i >= 1; i--) {
    const off = i * 7
    svg.appendChild(rc.rectangle(pad + off, pad + off, w - pad * 2, h - pad * 2, {
      stroke: props.stroke,
      strokeWidth: props.strokeWidth,
      roughness: props.roughness,
      seed: seed + i,
      fill: '#121212',
      fillStyle: 'solid',
    }))
  }

  if (props.shape === 'ellipse') {
    svg.appendChild(rc.ellipse(w / 2, h / 2, w - pad * 2, h - pad * 2, opts))
  } else {
    svg.appendChild(rc.rectangle(pad, pad, w - pad * 2, h - pad * 2, opts))
  }
}

function scheduleDraw() {
  cancelAnimationFrame(raf)
  raf = requestAnimationFrame(draw)
}

onMounted(() => {
  draw()
  ro = new ResizeObserver(scheduleDraw)
  if (el.value) ro.observe(el.value)
})

onUnmounted(() => {
  ro?.disconnect()
  cancelAnimationFrame(raf)
})

watch(() => [props.stroke, props.fill, props.fillStyle, props.dash, props.stack, props.strokeWidth, props.shape], scheduleDraw)
</script>

<template>
  <div ref="el" class="rough-box">
    <svg ref="svgEl" class="rough-svg" aria-hidden="true" />
    <div class="rough-content">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.rough-box {
  position: relative;
}

.rough-svg {
  position: absolute;
  top: 0;
  left: 0;
  overflow: visible;
  pointer-events: none;
}

.rough-content {
  position: relative;
  height: 100%;
  display: flex;
  flex-direction: column;
}
</style>
