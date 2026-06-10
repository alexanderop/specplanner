<script setup lang="ts">
import draggable from 'vuedraggable'
import { BLOCK_PRESETS, type BlockPreset } from '~/composables/usePipeline'

const {
  pipeline,
  customPresets,
  stats,
  loadedFromUrl,
  fullJson,
  insertStep,
  removeStep,
  moveStep,
  loadTemplate,
  clearAll,
  savePreset,
  removePreset,
  applyJson,
  copyShareUrl,
} = usePipeline()

const copied = ref(false)
let copyTimer: ReturnType<typeof setTimeout> | undefined

async function onShare() {
  const ok = await copyShareUrl()
  if (!ok) return
  copied.value = true
  clearTimeout(copyTimer)
  copyTimer = setTimeout(() => (copied.value = false), 2000)
}

/* ── insert picker ───────────────────────────────────── */
const pickerOpen = ref(false)
const insertAt = ref<number | undefined>(undefined)

function openPicker(index?: number) {
  insertAt.value = index
  pickerOpen.value = true
}

function pick(preset?: BlockPreset) {
  insertStep(insertAt.value, preset)
  pickerOpen.value = false
}

/* ── json view / edit ────────────────────────────────── */
const jsonOpen = ref(false)
const jsonDraft = ref('')
const jsonError = ref('')
const jsonCopied = ref(false)
let jsonCopyTimer: ReturnType<typeof setTimeout> | undefined

function openJson() {
  jsonDraft.value = fullJson.value
  jsonError.value = ''
  jsonOpen.value = true
}

function applyJsonDraft() {
  const error = applyJson(jsonDraft.value)
  if (error) {
    jsonError.value = error
    return
  }
  jsonOpen.value = false
}

async function copyJson() {
  try {
    await navigator.clipboard.writeText(jsonDraft.value)
    jsonCopied.value = true
    clearTimeout(jsonCopyTimer)
    jsonCopyTimer = setTimeout(() => (jsonCopied.value = false), 2000)
  } catch { /* clipboard unavailable */ }
}

function onKeydown(e: KeyboardEvent) {
  if (e.key !== 'Escape') return
  pickerOpen.value = false
  jsonOpen.value = false
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => {
  clearTimeout(copyTimer)
  clearTimeout(jsonCopyTimer)
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <div class="canvas">
    <header class="masthead">
      <div class="mast-line">
        <h1 class="logo">SpecPlanner <span class="logo-pencil">✏️</span></h1>
        <div class="mast-meta">
          <span v-if="loadedFromUrl" class="ink-amber">↩ restored from link</span>
          <span v-else class="ink-green">⛁ autosaved in this browser</span>
        </div>
      </div>
      <p class="tagline">sketch your AFK coding pipeline left to right · share the link · go for a walk</p>
    </header>

    <div class="toolbar">
      <input
        v-model="pipeline.name"
        class="pipeline-name"
        placeholder="pipeline name…"
        spellcheck="false"
      >
      <div class="stats">
        <span class="stat">phases <b class="ink-green">{{ stats.total }}</b></span>
        <span class="stat">afk <b class="ink-green">{{ stats.afk }}</b></span>
        <span class="stat">hitl <b class="ink-amber">{{ stats.hitl }}</b></span>
        <span class="stat">agents <b class="stat-blue">{{ stats.agents }}</b></span>
      </div>
      <div class="actions">
        <button class="btn btn-green" @click="openPicker()">+ add phase</button>
        <button class="btn btn-green" @click="loadTemplate">⟳ template</button>
        <button class="btn btn-red" @click="clearAll">⊘ new</button>
        <button class="btn btn-blue" @click="openJson">{ } json</button>
        <button class="btn btn-blue" :class="{ 'is-copied': copied }" @click="onShare">
          {{ copied ? '✓ link copied!' : '⤴ share url' }}
        </button>
      </div>
    </div>

    <main class="board">
      <RoughBox v-if="pipeline.steps.length === 0" class="empty" stroke="#909296" dash>
        <p class="empty-title ink-green">empty canvas</p>
        <p>
          <button class="link-btn" @click="openPicker()">+ add your first phase</button>
          or
          <button class="link-btn" @click="loadTemplate">⟳ sketch the AFK template</button>
        </p>
      </RoughBox>

      <div v-else class="flow">
        <div class="rail-cap">
          <span class="cap-label ink-green">ticket<br>in</span>
          <RoughArrow color="#69db7c" />
        </div>

        <draggable
          v-model="pipeline.steps"
          item-key="id"
          handle=".handle"
          ghost-class="ghost"
          animation="180"
          class="step-list"
        >
          <template #item="{ element, index }">
            <div class="step-slot">
              <button
                class="insert-btn"
                title="insert phase here"
                @click="openPicker(index)"
              >+</button>
              <StepCard
                :step="element"
                :index="index"
                :is-first="index === 0"
                :is-last="index === pipeline.steps.length - 1"
                @remove="removeStep(element.id)"
                @move="delta => moveStep(element.id, delta)"
                @save-preset="savePreset(element)"
              />
              <TaskFan
                v-if="element.tasks.length"
                :tasks="element.tasks"
                @remove="i => element.tasks.splice(i, 1)"
              />
              <RoughArrow
                v-else
                class="connector"
                :color="element.mode === 'AFK' ? '#69db7c' : '#ffa94d'"
              />
            </div>
          </template>
        </draggable>

        <RoughBox class="add-tile-box" stroke="#909296" dash>
          <button class="add-tile" @click="openPicker()">
            <span class="add-plus">+</span>
            <span>add<br>phase</span>
          </button>
        </RoughBox>

        <div class="rail-cap">
          <RoughArrow color="#69db7c" />
          <span class="cap-label ink-green">pr<br>out</span>
        </div>
      </div>
    </main>

    <footer class="legend">
      <span><i class="dot dot-afk" /> AFK — agent runs alone</span>
      <span><i class="dot dot-hitl" /> HITL — human judgment</span>
      <span><i class="dot dot-fan" /> job node — phase fans out to parallel subtasks, then joins</span>
      <span class="legend-hint">autosaves to indexeddb · share url carries everything — pipeline + presets</span>
    </footer>

    <!-- phase picker -->
    <Transition name="picker">
      <div v-if="pickerOpen" class="picker-overlay" @click.self="pickerOpen = false">
        <RoughBox class="picker" stroke="#69db7c" :roughness="1.8">
          <header class="picker-head">
            <h2 class="picker-title ink-green">
              insert phase
              <template v-if="insertAt !== undefined"> @ position {{ insertAt + 1 }}</template>
              <template v-else> @ end</template>
            </h2>
            <button class="picker-close" @click="pickerOpen = false">esc ✕</button>
          </header>
          <div class="picker-grid">
            <button
              v-for="preset in BLOCK_PRESETS"
              :key="preset.title"
              class="picker-block"
              :class="preset.mode === 'AFK' ? 'is-afk' : 'is-hitl'"
              @click="pick(preset)"
            >
              <span class="pb-head">
                <span class="pb-mode">{{ preset.mode === 'AFK' ? '🤖 afk' : '🧑 hitl' }}</span>
                <span v-if="preset.tasks.length" class="pb-fanout">⫘ ×{{ preset.tasks.length }}</span>
              </span>
              <span class="pb-title">{{ preset.title }}</span>
              <span class="pb-tool">{{ preset.tool }}</span>
            </button>
            <button class="picker-block is-custom" @click="pick()">
              <span class="pb-head"><span class="pb-mode">＋</span></span>
              <span class="pb-title">Custom Phase</span>
              <span class="pb-tool">blank card</span>
            </button>
          </div>

          <template v-if="customPresets.length">
            <h3 class="picker-subtitle ink-blue">your presets <span class="picker-subhint">saved in this browser · ☆ on any card adds more</span></h3>
            <div class="picker-grid">
              <button
                v-for="preset in customPresets"
                :key="preset.title"
                class="picker-block is-saved"
                :class="preset.mode === 'AFK' ? 'is-afk' : 'is-hitl'"
                @click="pick(preset)"
              >
                <span class="pb-head">
                  <span class="pb-mode">{{ preset.mode === 'AFK' ? '🤖 afk' : '🧑 hitl' }}</span>
                  <span
                    class="pb-delete"
                    role="button"
                    title="delete preset"
                    @click.stop="removePreset(preset.title)"
                  >✕</span>
                </span>
                <span class="pb-title">{{ preset.title }}</span>
                <span class="pb-tool">{{ preset.tool || '—' }}</span>
              </button>
            </div>
          </template>
        </RoughBox>
      </div>
    </Transition>

    <!-- full json view / edit -->
    <Transition name="picker">
      <div v-if="jsonOpen" class="picker-overlay" @click.self="jsonOpen = false">
        <RoughBox class="picker json-modal" stroke="#4dabf7" :roughness="1.8">
          <header class="picker-head">
            <h2 class="picker-title ink-blue">full json</h2>
            <button class="picker-close" @click="jsonOpen = false">esc ✕</button>
          </header>
          <p class="json-hint">the whole object — pipeline + your presets. edit it, hit apply, or copy it out.</p>
          <textarea
            v-model="jsonDraft"
            class="json-editor"
            spellcheck="false"
          />
          <p v-if="jsonError" class="json-error">⚠ {{ jsonError }}</p>
          <footer class="json-actions">
            <button class="btn btn-blue" @click="copyJson">{{ jsonCopied ? '✓ copied!' : '⧉ copy' }}</button>
            <button class="btn btn-green" @click="applyJsonDraft">✓ apply</button>
          </footer>
        </RoughBox>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.canvas {
  max-width: 1480px;
  margin: 0 auto;
  padding: 28px 24px 60px;
}

.masthead {
  animation: boot-in 0.4s ease-out both;
}

.mast-line {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.logo {
  font-family: var(--font-display);
  font-size: 54px;
  font-weight: 700;
  letter-spacing: 1px;
  margin: 0;
  line-height: 1;
  color: var(--text);
}

.logo-pencil {
  font-size: 36px;
}

.mast-meta {
  font-size: 14px;
  color: var(--text-dim);
}

.tagline {
  margin: 6px 0 0;
  font-size: 14px;
  color: var(--text-dim);
  font-weight: 300;
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 18px;
  flex-wrap: wrap;
  margin: 24px 0 26px;
  animation: boot-in 0.4s 0.1s ease-out both;
}

.pipeline-name {
  flex: 1;
  min-width: 220px;
  background: transparent;
  border: none;
  border-bottom: 1.5px dashed var(--text-dim);
  color: var(--text);
  font-family: var(--font-display);
  font-size: 32px;
  font-weight: 600;
  padding: 0 0 3px;
}

.pipeline-name:focus {
  outline: none;
  border-bottom-color: var(--afk);
}

.stats {
  display: flex;
  gap: 16px;
  font-size: 13px;
  color: var(--text-dim);
}

.stat b {
  font-family: var(--font-display);
  font-size: 24px;
  font-weight: 600;
  margin-left: 5px;
  vertical-align: -2px;
}

.stat-blue {
  color: var(--blue);
}

.actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.btn {
  background: transparent;
  border: 1.5px solid;
  border-radius: var(--sketchy);
  font-size: 13.5px;
  font-weight: 700;
  padding: 6px 16px;
  transition: background 0.15s, transform 0.15s;
}

.btn:hover {
  transform: rotate(-1deg) scale(1.03);
}

.btn-green {
  border-color: var(--afk-dim);
  color: var(--afk);
}

.btn-green:hover {
  background: var(--afk-faint);
}

.btn-red {
  border-color: rgba(255, 135, 135, 0.5);
  color: var(--danger);
}

.btn-red:hover {
  background: rgba(255, 135, 135, 0.1);
}

.btn-blue {
  border-color: var(--blue-dim);
  color: var(--blue);
}

.btn-blue:hover {
  background: var(--blue-faint);
}

.btn-blue.is-copied {
  background: var(--blue-faint);
}

/* ── horizontal flow ─────────────────────────────────── */
.board {
  animation: boot-in 0.4s 0.2s ease-out both;
}

.flow {
  display: flex;
  align-items: stretch;
  overflow-x: auto;
  padding: 16px 4px 36px;
  scrollbar-color: rgba(144, 146, 150, 0.5) transparent;
}

.rail-cap {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
  padding: 0 4px;
}

.cap-label {
  font-family: var(--font-display);
  font-size: 24px;
  font-weight: 600;
  line-height: 0.9;
  text-align: center;
}

.step-list {
  display: flex;
  align-items: stretch;
}

.step-slot {
  position: relative;
  display: flex;
  align-items: stretch;
}

.step-slot > .connector {
  align-self: center;
  margin: 0 2px;
}

.insert-btn {
  position: absolute;
  left: -16px;
  top: 50%;
  transform: translateY(-50%);
  z-index: 5;
  width: 30px;
  height: 30px;
  padding: 0;
  background: var(--bg);
  border: 1.5px solid var(--text-dim);
  border-radius: 50% 45% 55% 48% / 48% 55% 45% 52%;
  color: var(--text-dim);
  font-size: 17px;
  font-weight: 700;
  line-height: 1;
  opacity: 0;
  transition: opacity 0.15s, border-color 0.15s, color 0.15s, transform 0.15s;
}

.step-slot:hover .insert-btn,
.insert-btn:focus-visible {
  opacity: 1;
}

.insert-btn:hover {
  border-color: var(--blue);
  color: var(--blue);
  transform: translateY(-50%) rotate(8deg) scale(1.1);
}

.add-tile-box {
  flex-shrink: 0;
  width: 112px;
  align-self: stretch;
  min-height: 220px;
}

.add-tile {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  background: transparent;
  border: none;
  color: var(--text-dim);
  font-size: 13px;
  line-height: 1.4;
  width: 100%;
  transition: color 0.15s;
}

.add-tile:hover {
  color: var(--afk);
}

.add-plus {
  font-family: var(--font-display);
  font-size: 44px;
  font-weight: 600;
  line-height: 1;
}

.ghost {
  opacity: 0.35;
  outline: 1.5px dashed var(--blue);
}

.empty {
  text-align: center;
  color: var(--text-dim);
}

.empty :deep(.rough-content) {
  padding: 56px 24px;
  align-items: center;
}

.empty-title {
  font-family: var(--font-display);
  font-size: 34px;
  font-weight: 600;
  margin: 0 0 6px;
}

.link-btn {
  background: none;
  border: none;
  color: var(--blue);
  text-decoration: underline wavy;
  text-underline-offset: 3px;
  font-size: inherit;
  font-family: inherit;
  padding: 0;
}

.legend {
  display: flex;
  gap: 28px;
  flex-wrap: wrap;
  margin-top: 24px;
  font-size: 12.5px;
  color: var(--text-dim);
}

.legend-hint {
  margin-left: auto;
  opacity: 0.8;
}

.dot {
  display: inline-block;
  width: 9px;
  height: 9px;
  margin-right: 6px;
  border-radius: 50% 45% 55% 48% / 48% 55% 45% 52%;
}

.dot-afk { background: var(--afk); }
.dot-hitl { background: var(--hitl); }
.dot-fan { background: var(--blue); }

/* ── picker modal ────────────────────────────────────── */
.picker-overlay {
  position: fixed;
  inset: 0;
  z-index: 100;
  background: rgba(8, 8, 8, 0.75);
  backdrop-filter: blur(2px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.picker {
  width: min(880px, 100%);
  max-height: 82vh;
  background: var(--bg-panel);
}

.picker :deep(.rough-content) {
  padding: 22px 26px 26px;
  overflow-y: auto;
}

.picker-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.picker-title {
  font-family: var(--font-display);
  font-size: 34px;
  font-weight: 600;
  margin: 0;
}

.picker-close {
  background: transparent;
  border: 1.5px solid rgba(144, 146, 150, 0.5);
  border-radius: var(--sketchy);
  color: var(--text-dim);
  font-size: 12px;
  padding: 4px 12px;
}

.picker-close:hover {
  color: var(--danger);
  border-color: var(--danger);
}

.picker-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(245px, 1fr));
  gap: 12px;
}

.picker-block {
  display: flex;
  flex-direction: column;
  gap: 4px;
  text-align: left;
  background: var(--bg);
  border: 1.5px solid rgba(144, 146, 150, 0.35);
  border-radius: var(--sketchy);
  padding: 12px 16px;
  transition: border-color 0.15s, transform 0.15s;
}

.picker-block:hover {
  transform: rotate(-0.8deg) translateY(-2px);
}

.picker-block.is-afk:hover {
  border-color: var(--afk);
}

.picker-block.is-hitl:hover {
  border-color: var(--hitl);
}

.picker-block.is-custom:hover {
  border-color: var(--blue);
}

.pb-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.pb-mode {
  font-size: 11px;
  font-weight: 700;
  padding: 1px 9px;
  border: 1.5px solid;
  border-radius: var(--sketchy);
}

.is-afk .pb-mode { color: var(--afk); border-color: var(--afk-dim); }
.is-hitl .pb-mode { color: var(--hitl); border-color: var(--hitl-dim); }
.is-custom .pb-mode { color: var(--blue); border-color: var(--blue-dim); }

.pb-fanout {
  font-size: 12px;
  font-weight: 700;
  color: var(--blue);
}

.pb-title {
  color: var(--text);
  font-family: var(--font-display);
  font-size: 22px;
  font-weight: 600;
  margin-top: 2px;
  line-height: 1.1;
}

.pb-tool {
  color: var(--text-dim);
  font-size: 11.5px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.picker-subtitle {
  font-family: var(--font-display);
  font-size: 26px;
  font-weight: 600;
  margin: 20px 0 10px;
}

.picker-subhint {
  font-family: var(--font-body);
  font-size: 12px;
  font-weight: 400;
  color: var(--text-dim);
  margin-left: 10px;
}

.pb-delete {
  font-size: 12px;
  font-weight: 700;
  color: var(--text-dim);
  padding: 0 4px;
}

.pb-delete:hover {
  color: var(--danger);
}

/* ── json modal ──────────────────────────────────────── */
.json-modal :deep(.rough-content) {
  display: flex;
  flex-direction: column;
}

.json-hint {
  margin: 0 0 10px;
  font-size: 12.5px;
  color: var(--text-dim);
}

.json-editor {
  flex: 1;
  min-height: 44vh;
  background: var(--bg);
  border: 1.5px solid rgba(144, 146, 150, 0.35);
  border-radius: var(--sketchy);
  color: var(--text);
  font-family: ui-monospace, 'SF Mono', Menlo, monospace;
  font-size: 12px;
  line-height: 1.55;
  padding: 12px 14px;
  resize: vertical;
  white-space: pre;
}

.json-editor:focus {
  outline: none;
  border-color: var(--blue-dim);
}

.json-error {
  margin: 10px 0 0;
  font-size: 12.5px;
  color: var(--danger);
}

.json-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 12px;
}

.picker-enter-active,
.picker-leave-active {
  transition: opacity 0.18s ease;
}

.picker-enter-from,
.picker-leave-to {
  opacity: 0;
}
</style>
