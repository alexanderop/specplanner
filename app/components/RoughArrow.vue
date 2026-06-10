<script setup lang="ts">
import rough from 'roughjs'

const props = withDefaults(defineProps<{
  width?: number
  height?: number
  color?: string
}>(), {
  width: 48,
  height: 26,
  color: '#909296',
})

const svgEl = ref<SVGSVGElement>()
const seed = Math.floor(Math.random() * 2 ** 31) + 1

function draw() {
  const svg = svgEl.value
  if (!svg) return
  svg.replaceChildren()
  const w = props.width
  const y = props.height / 2
  const rc = rough.svg(svg)
  const opts = { stroke: props.color, strokeWidth: 1.5, roughness: 1.4, seed }
  svg.appendChild(rc.line(2, y, w - 5, y, opts))
  svg.appendChild(rc.line(w - 5, y, w - 14, y - 6, opts))
  svg.appendChild(rc.line(w - 5, y, w - 14, y + 6, opts))
}

onMounted(draw)
watch(() => props.color, draw)
</script>

<template>
  <svg
    ref="svgEl"
    class="rough-arrow"
    :width="width"
    :height="height"
    :viewBox="`0 0 ${width} ${height}`"
    aria-hidden="true"
  />
</template>

<style scoped>
.rough-arrow {
  overflow: visible;
  flex-shrink: 0;
}
</style>
