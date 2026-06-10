import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string'
import { useIDBKeyval } from '@vueuse/integrations/useIDBKeyval'

export type StepMode = 'AFK' | 'HITL'

export interface PipelineStep {
  id: string
  title: string
  mode: StepMode
  tool: string
  notes: string
  /** named subtasks — when non-empty the phase fans out to parallel jobs and fans back in */
  tasks: string[]
}

export interface PipelineState {
  name: string
  steps: PipelineStep[]
}

export interface BlockPreset {
  title: string
  mode: StepMode
  tool: string
  notes: string
  tasks: string[]
}

const MAX_TASKS = 16

let nextId = 1
const makeId = () => `s${Date.now().toString(36)}${(nextId++).toString(36)}`

export const BLOCK_PRESETS: BlockPreset[] = [
  {
    title: 'Spec Interview',
    mode: 'HITL',
    tool: 'Claude Code (interview mode)',
    notes: 'AI interviews YOU, one question at a time. Output: PRD in docs/. Judgment lives here — a flawed spec cascades into thousands of bad lines.',
    tasks: [],
  },
  {
    title: 'Slice into Verticals',
    mode: 'AFK',
    tool: 'Claude Code',
    notes: 'Break PRD into vertical slices: UI + API + test each, independently shippable. Never horizontal (frontend/backend/tests) — those block each other.',
    tasks: [],
  },
  {
    title: 'Ralph Loop + TDD',
    mode: 'AFK',
    tool: 'while loop + claude headless',
    notes: 'Fresh context per iteration. red → green → refactor → commit → tick box. One worktree per slice, run in parallel.',
    tasks: ['slice 1', 'slice 2', 'slice 3', 'slice 4'],
  },
  {
    title: 'Refactor Pass',
    mode: 'AFK',
    tool: '/simplify (Opus subagent)',
    notes: 'The step LLMs always skip. Duplication, dead code, anys, naming — fix one offender at a time, tests stay green, no behaviour change.',
    tasks: [],
  },
  {
    title: 'Agentic QA',
    mode: 'AFK',
    tool: 'agent-browser',
    notes: 'Drive the real UI: happy path + negative paths. Screenshot every state, write markdown report. Tests pass ≠ user can finish the flow.',
    tasks: [],
  },
  {
    title: 'Dev Review',
    mode: 'HITL',
    tool: 'human + git diff',
    notes: 'Read the diff, read the test names, run it locally 10 min. Bar: "would I have shipped this myself."',
    tasks: [],
  },
  {
    title: 'Business UAT',
    mode: 'HITL',
    tool: 'preview URL',
    notes: 'The person who co-wrote the PRD clicks through. They find the thing the agent could never know to check.',
    tasks: [],
  },
  {
    title: 'Lint Backpressure',
    mode: 'AFK',
    tool: 'eslint + tsc --strict',
    notes: 'Every shortcut the agent takes, ban with a rule. If types/lint don\'t break when something is wrong, the agent doesn\'t know it\'s wrong.',
    tasks: [],
  },
  {
    title: 'Parallel Worktrees',
    mode: 'AFK',
    tool: 'git worktree + sandbox',
    notes: 'One isolated worktree + branch per slice. Sandboxed — YOLO mode without a sandbox is how you lose your home folder.',
    tasks: ['wt: slice 1', 'wt: slice 2', 'wt: slice 3', 'wt: slice 4'],
  },
  {
    title: 'Strategy Anchor',
    mode: 'HITL',
    tool: 'STRATEGY.md (ce-strategy)',
    notes: 'A short, durable doc at repo root: target problem, approach, who it serves, key metrics. Ideation, spec, and plan all read it as grounding. Skip it and every downstream agent optimizes hard for the wrong thing.',
    tasks: [],
  },
  {
    title: 'Ideation Pass',
    mode: 'AFK',
    tool: 'Claude Code (ce-ideate)',
    notes: 'Before committing to one idea, have the AI generate and critique a ranked set — including the surprising directions you would never have asked for. Then pick one to spec. Brainstorming the first idea you had is how you build the wrong thing well.',
    tasks: [],
  },
  {
    title: 'Implementation Plan',
    mode: 'HITL',
    tool: 'Claude Code (writing-plans)',
    notes: 'Turn the spec into bite-sized TDD tasks clear enough for a junior with zero context and no taste to follow: files to touch, how to test, commit points. You sign off before "go". No plan and the agent quietly invents the architecture for you.',
    tasks: [],
  },
  {
    title: 'Systematic Debugging',
    mode: 'AFK',
    tool: 'Claude Code (ce-debug)',
    notes: 'When something breaks: reproduce it, trace to root cause, THEN fix. No fixes before root cause — symptom patches mask the real bug and breed two more behind it.',
    tasks: [],
  },
  {
    title: 'Multi-Agent Code Review',
    mode: 'AFK',
    tool: 'parallel reviewer subagents',
    notes: 'Spawn reviewers with different personas, each on fresh context — never your session history. Merge and dedup the findings, gate by confidence. One reviewer sees what the author rationalized away; four catch the pattern, not just the bug.',
    tasks: ['correctness', 'security', 'performance', 'tests'],
  },
  {
    title: 'Verification Gate',
    mode: 'AFK',
    tool: 'run the actual commands',
    notes: 'Before any "done": run the full test/build/lint command fresh and read the output. Evidence before claims. "It should pass" is not "it passes" — that gap is exactly where regressions ship.',
    tasks: [],
  },
  {
    title: 'Finish the Branch',
    mode: 'AFK',
    tool: 'git + gh',
    notes: 'Tests green → open the PR, write the description from the diff, tear down the worktree. The mechanical close-out the agent always forgets, leaving a graveyard of stale branches and orphaned worktrees.',
    tasks: [],
  },
  {
    title: 'Compound the Learnings',
    mode: 'AFK',
    tool: 'Claude Code (ce-compound)',
    notes: 'While context is fresh, write down what was hard and how you solved it → docs/solutions/, and fold new vocabulary into CONCEPTS.md. The whole point: the next agent never re-learns this from scratch. This is the step that makes unit N+1 cheaper than unit N.',
    tasks: [],
  },
  {
    title: 'Product Pulse',
    mode: 'HITL',
    tool: 'ce-product-pulse',
    notes: 'A time-windowed report on what users actually hit — usage, errors, latency, followups. Read-side truth that feeds the next strategy update. Closes the loop: real signal in, sharper next cycle out.',
    tasks: [],
  },
]

function defaultPipeline(): PipelineState {
  return {
    name: 'AFK Coding Pipeline',
    steps: BLOCK_PRESETS.slice(0, 6).map(p => ({ id: makeId(), ...p, tasks: [...p.tasks] })),
  }
}

/* ── sanitizers — single source of truth for untrusted input (url, json editor, idb) ── */

function sanitizeStep(raw: unknown): PipelineStep | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  return {
    id: makeId(),
    title: typeof r.title === 'string' ? r.title : '',
    mode: r.mode === 'HITL' ? 'HITL' : 'AFK',
    tool: typeof r.tool === 'string' ? r.tool : '',
    notes: typeof r.notes === 'string' ? r.notes : '',
    tasks: Array.isArray(r.tasks)
      ? r.tasks.filter((t): t is string => typeof t === 'string').slice(0, MAX_TASKS)
      : [],
  }
}

function sanitizeState(raw: unknown): PipelineState | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  if (!Array.isArray(r.steps)) return null
  return {
    name: typeof r.name === 'string' ? r.name : 'Untitled Pipeline',
    steps: r.steps.map(sanitizeStep).filter((s): s is PipelineStep => s !== null),
  }
}

function sanitizePreset(raw: unknown): BlockPreset | null {
  const step = sanitizeStep(raw)
  if (!step || !step.title) return null
  const { id: _id, ...preset } = step
  return preset
}

function sanitizePresets(raw: unknown): BlockPreset[] {
  if (!Array.isArray(raw)) return []
  return raw.map(sanitizePreset).filter((p): p is BlockPreset => p !== null)
}

/* ── share url codec ─────────────────────────────────── */

interface SharePayload {
  pipeline: PipelineState
  presets: BlockPreset[]
}

/** legacy pre-v2 hash format */
interface CompactState {
  n: string
  /** 5th slot: number (legacy subagent count) or string[] (named subtasks) */
  s: [string, 0 | 1, string, string, (number | string[])?][]
}

function serialize(pipeline: PipelineState, presets: BlockPreset[]): string {
  const payload = {
    v: 2,
    pipeline: {
      name: pipeline.name,
      steps: pipeline.steps.map(({ id: _id, ...rest }) => rest),
    },
    presets,
  }
  return compressToEncodedURIComponent(JSON.stringify(payload))
}

function parseLegacyTasks(value: number | string[] | undefined): string[] {
  if (Array.isArray(value)) return value.filter(t => typeof t === 'string').slice(0, MAX_TASKS)
  if (typeof value === 'number' && value > 1) {
    return Array.from({ length: Math.min(value, MAX_TASKS) }, (_, i) => `job ${i + 1}`)
  }
  return []
}

function deserialize(encoded: string): SharePayload | null {
  try {
    const json = decompressFromEncodedURIComponent(encoded)
    if (!json) return null
    const parsed = JSON.parse(json) as Record<string, unknown>

    if (parsed.v === 2) {
      const pipeline = sanitizeState(parsed.pipeline)
      if (!pipeline) return null
      return { pipeline, presets: sanitizePresets(parsed.presets) }
    }

    // legacy compact format
    const compact = parsed as unknown as CompactState
    if (!Array.isArray(compact.s)) return null
    return {
      pipeline: {
        name: typeof compact.n === 'string' ? compact.n : 'Untitled Pipeline',
        steps: compact.s.map(([title, mode, tool, notes, tasks]) => ({
          id: makeId(),
          title: title ?? '',
          mode: mode === 1 ? 'HITL' : 'AFK',
          tool: tool ?? '',
          notes: notes ?? '',
          tasks: parseLegacyTasks(tasks),
        })),
      },
      presets: [],
    }
  } catch {
    return null
  }
}

/* ── store (singleton — app is ssr:false) ────────────── */

function createPipelineStore() {
  const fromUrl
    = import.meta.client && window.location.hash.startsWith('#p=')
      ? deserialize(window.location.hash.slice(3))
      : null

  const { data: pipeline, isFinished: pipelineLoaded } = useIDBKeyval<PipelineState>(
    'specplanner:pipeline',
    fromUrl?.pipeline ?? defaultPipeline(),
    { deep: true },
  )

  const { data: customPresets, isFinished: presetsLoaded } = useIDBKeyval<BlockPreset[]>(
    'specplanner:custom-presets',
    [],
    { deep: true },
  )

  const restored = computed(() => pipelineLoaded.value && presetsLoaded.value)
  const loadedFromUrl = ref(fromUrl !== null)

  // a shared link beats whatever this browser had saved — and carries its presets along
  if (fromUrl) {
    const stop = watch(restored, (done) => {
      if (!done) return
      pipeline.value = fromUrl.pipeline
      for (const preset of fromUrl.presets) {
        if (!customPresets.value.some(p => p.title === preset.title)) {
          customPresets.value.push(preset)
        }
      }
      nextTick(() => stop())
    }, { immediate: true })
  }

  if (import.meta.client) {
    watch(
      [pipeline, customPresets],
      ([state, presets]) => {
        if (!state) return
        history.replaceState(null, '', `#p=${serialize(state, presets ?? [])}`)
      },
      { deep: true },
    )
  }

  function makeStep(preset?: BlockPreset): PipelineStep {
    return {
      id: makeId(),
      title: preset?.title ?? 'New Phase',
      mode: preset?.mode ?? 'AFK',
      tool: preset?.tool ?? '',
      notes: preset?.notes ?? '',
      tasks: preset ? [...preset.tasks] : [],
    }
  }

  /** insert at index (or append when index is omitted / out of range) */
  function insertStep(index?: number, preset?: BlockPreset) {
    const step = makeStep(preset)
    const steps = pipeline.value.steps
    if (index === undefined || index < 0 || index >= steps.length) {
      steps.push(step)
    } else {
      steps.splice(index, 0, step)
    }
  }

  function removeStep(id: string) {
    pipeline.value.steps = pipeline.value.steps.filter(s => s.id !== id)
  }

  function moveStep(id: string, delta: -1 | 1) {
    const steps = pipeline.value.steps
    const from = steps.findIndex(s => s.id === id)
    const to = from + delta
    if (from < 0 || to < 0 || to >= steps.length) return
    const [step] = steps.splice(from, 1)
    steps.splice(to, 0, step!)
  }

  function loadTemplate() {
    pipeline.value = defaultPipeline()
  }

  function clearAll() {
    pipeline.value = { name: 'Untitled Pipeline', steps: [] }
  }

  /* ── custom presets ──────────────────────────────────── */

  /** snapshot a phase into the picker — overwrites a preset with the same title */
  function savePreset(step: PipelineStep) {
    const preset: BlockPreset = {
      title: step.title || 'Untitled Phase',
      mode: step.mode,
      tool: step.tool,
      notes: step.notes,
      tasks: [...step.tasks],
    }
    const existing = customPresets.value.findIndex(p => p.title === preset.title)
    if (existing >= 0) {
      customPresets.value.splice(existing, 1, preset)
    } else {
      customPresets.value.push(preset)
    }
  }

  function removePreset(title: string) {
    customPresets.value = customPresets.value.filter(p => p.title !== title)
  }

  /* ── full json view / edit ───────────────────────────── */

  const fullJson = computed(() =>
    JSON.stringify({ pipeline: pipeline.value, customPresets: customPresets.value }, null, 2),
  )

  /** apply edited json — accepts the full export shape or a bare pipeline; returns an error message or null */
  function applyJson(text: string): string | null {
    let parsed: unknown
    try {
      parsed = JSON.parse(text)
    } catch (e) {
      return e instanceof Error ? e.message : 'invalid json'
    }
    const root = parsed as Record<string, unknown>
    const state = sanitizeState(root.pipeline ?? root)
    if (!state) return 'expected { pipeline: { name, steps: [...] } } or { name, steps: [...] }'
    pipeline.value = state
    if (root.customPresets !== undefined) {
      customPresets.value = sanitizePresets(root.customPresets)
    }
    return null
  }

  async function copyShareUrl(): Promise<boolean> {
    try {
      history.replaceState(null, '', `#p=${serialize(pipeline.value, customPresets.value)}`)
      await navigator.clipboard.writeText(window.location.href)
      return true
    } catch {
      return false
    }
  }

  const stats = computed(() => {
    const steps = pipeline.value?.steps ?? []
    const afk = steps.filter(s => s.mode === 'AFK').length
    const agents = steps.reduce(
      (sum, s) => sum + (s.mode === 'AFK' ? Math.max(1, s.tasks.length) : 0),
      0,
    )
    return { total: steps.length, afk, hitl: steps.length - afk, agents }
  })

  return {
    pipeline,
    customPresets,
    stats,
    restored,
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
  }
}

let store: ReturnType<typeof createPipelineStore> | null = null

export function usePipeline() {
  if (!store) store = createPipelineStore()
  return store
}
