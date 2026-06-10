<script setup lang="ts">
import type { PipelineStep } from '~/composables/usePipeline'

const props = defineProps<{
  step: PipelineStep
  index: number
  isFirst: boolean
  isLast: boolean
}>()

const emit = defineEmits<{
  remove: []
  move: [delta: -1 | 1]
  savePreset: []
}>()

const isAfk = computed(() => props.step.mode === 'AFK')
const hasFanout = computed(() => props.step.tasks.length > 0)

const strokeColor = computed(() => (isAfk.value ? '#69db7c' : '#ffa94d'))
const fillColor = computed(() => (isAfk.value ? 'rgba(105, 219, 124, 0.16)' : 'rgba(255, 169, 77, 0.16)'))

function toggleMode() {
  props.step.mode = props.step.mode === 'AFK' ? 'HITL' : 'AFK'
}

function addTask() {
  if (props.step.tasks.length >= 16) return
  props.step.tasks.push(`job ${props.step.tasks.length + 1}`)
}
</script>

<template>
  <RoughBox
    class="step-card"
    :class="isAfk ? 'is-afk' : 'is-hitl'"
    :stroke="strokeColor"
    :fill="fillColor"
    fill-style="hachure"
  >
    <header class="card-head">
      <span class="step-no">{{ index + 1 }}.</span>
      <button
        class="mode-badge"
        :title="step.mode === 'AFK' ? 'Agent runs this alone — click to make it human-in-the-loop' : 'Human judgment required — click to hand it to the agent'"
        @click="toggleMode"
      >
        {{ step.mode === 'AFK' ? '🤖 AFK' : '🧑 HITL' }}
      </button>
    </header>

    <input
      v-model="step.title"
      class="title-input"
      placeholder="phase name…"
      spellcheck="false"
    >

    <div class="tasks-row" :class="{ 'is-fanout': hasFanout }">
      <span class="field-label">subtasks</span>
      <span class="task-count">{{ hasFanout ? step.tasks.length : '—' }}</span>
      <button class="task-add" :disabled="step.tasks.length >= 16" @click="addTask">+ fan out</button>
      <span v-if="hasFanout" class="fanout-badge">⫘ parallel → joins</span>
      <span v-else class="fanout-note">runs as one</span>
    </div>

    <div class="card-row">
      <label class="field-label">tool</label>
      <input
        v-model="step.tool"
        class="tool-input"
        placeholder="claude code, agent-browser…"
        spellcheck="false"
      >
    </div>

    <textarea
      v-model="step.notes"
      class="notes-input"
      placeholder="what happens here, exit criteria, open questions…"
      rows="4"
      spellcheck="false"
    />

    <footer class="card-foot">
      <span class="handle" title="drag to reorder">⠿</span>
      <button class="ctl" title="save this phase as a reusable preset" @click="emit('savePreset')">☆ preset</button>
      <span class="foot-spacer" />
      <button class="ctl" :disabled="isFirst" title="move left" @click="emit('move', -1)">←</button>
      <button class="ctl" :disabled="isLast" title="move right" @click="emit('move', 1)">→</button>
      <button class="ctl ctl-del" title="delete phase" @click="emit('remove')">✕</button>
    </footer>
  </RoughBox>
</template>

<style scoped>
.step-card {
  width: 320px;
  flex-shrink: 0;
  animation: boot-in 0.35s ease-out both;
}

.step-card :deep(.rough-content) {
  padding: 14px 18px;
}

.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.step-no {
  font-family: var(--font-display);
  font-size: 28px;
  line-height: 1;
  color: var(--text-dim);
}

.is-afk .step-no { color: var(--afk-dim); }
.is-hitl .step-no { color: var(--hitl-dim); }

.mode-badge {
  background: transparent;
  border: 1.5px solid;
  border-radius: var(--sketchy);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.5px;
  padding: 3px 12px;
  transition: background 0.15s;
}

.is-afk .mode-badge {
  border-color: var(--afk-dim);
  color: var(--afk);
}

.is-hitl .mode-badge {
  border-color: var(--hitl-dim);
  color: var(--hitl);
}

.is-afk .mode-badge:hover { background: var(--afk-faint); }
.is-hitl .mode-badge:hover { background: var(--hitl-faint); }

.title-input {
  width: 100%;
  background: transparent;
  border: none;
  border-bottom: 1.5px dashed transparent;
  color: var(--text);
  font-family: var(--font-display);
  font-size: 27px;
  font-weight: 600;
  padding: 4px 0 2px;
  margin-top: 2px;
}

.title-input:hover,
.title-input:focus {
  border-bottom-color: var(--text-dim);
  outline: none;
}

.tasks-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
  padding: 4px 10px;
  border: 1.5px dashed rgba(144, 146, 150, 0.45);
  border-radius: var(--sketchy-alt);
}

.tasks-row.is-fanout {
  border-color: var(--blue-dim);
  background: var(--blue-faint);
}

.task-count {
  font-family: var(--font-display);
  font-size: 22px;
  font-weight: 600;
  min-width: 18px;
  text-align: center;
  color: var(--text);
}

.is-fanout .task-count {
  color: var(--blue);
}

.task-add {
  background: transparent;
  border: 1.5px solid rgba(144, 146, 150, 0.5);
  border-radius: var(--sketchy);
  color: var(--text);
  font-size: 11.5px;
  font-weight: 700;
  padding: 1px 10px;
}

.task-add:hover:not(:disabled) {
  border-color: var(--blue);
  color: var(--blue);
}

.task-add:disabled {
  opacity: 0.3;
  cursor: default;
}

.fanout-badge {
  margin-left: auto;
  font-size: 11px;
  font-weight: 700;
  color: var(--blue);
}

.fanout-note {
  margin-left: auto;
  font-size: 11px;
  color: var(--text-dim);
}

.field-label {
  font-size: 11px;
  letter-spacing: 1px;
  color: var(--text-dim);
}

.card-row {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin-top: 10px;
}

.tool-input {
  flex: 1;
  background: transparent;
  border: none;
  border-bottom: 1.5px dashed rgba(77, 171, 247, 0.4);
  color: var(--blue);
  font-size: 13px;
  padding: 2px 0;
  min-width: 0;
}

.tool-input:focus {
  outline: none;
  border-bottom-color: var(--blue);
}

.notes-input {
  display: block;
  width: 100%;
  margin-top: 10px;
  background: rgba(255, 255, 255, 0.04);
  border: 1.5px solid rgba(144, 146, 150, 0.3);
  border-radius: var(--sketchy);
  color: var(--text-dim);
  font-size: 12.5px;
  line-height: 1.5;
  padding: 8px 12px;
  resize: vertical;
  flex: 1;
}

.notes-input:focus {
  outline: none;
  border-color: var(--text-dim);
  color: var(--text);
}

.card-foot {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 10px;
}

.handle {
  font-size: 15px;
  color: var(--text-dim);
  cursor: grab;
  user-select: none;
}

.handle:active {
  cursor: grabbing;
}

.foot-spacer {
  flex: 1;
}

.ctl {
  background: transparent;
  border: 1.5px solid rgba(144, 146, 150, 0.4);
  border-radius: var(--sketchy);
  color: var(--text-dim);
  font-size: 12px;
  padding: 2px 9px;
  transition: color 0.15s, border-color 0.15s;
}

.ctl:hover:not(:disabled) {
  color: var(--text);
  border-color: var(--text);
}

.ctl:disabled {
  opacity: 0.3;
  cursor: default;
}

.ctl-del:hover:not(:disabled) {
  color: var(--danger);
  border-color: var(--danger);
}
</style>
