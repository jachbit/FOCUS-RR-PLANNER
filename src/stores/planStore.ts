import { create } from 'zustand'
import { DEFAULT_PLAN, type Plan } from '../lib/engine'
import { POPOUT } from '../lib/popout'

// The one trade plan every window reads. Saved in this browser (no server, works on GitHub Pages).
const KEY = 'frr-plan-v1'

function read(): Plan {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Plan> | null
    if (s && typeof s === 'object') return { ...DEFAULT_PLAN, ...s, fees: { ...DEFAULT_PLAN.fees, ...(s.fees ?? {}) } }
  } catch { /* fall through */ }
  return DEFAULT_PLAN
}

function save(p: Plan) {
  if (POPOUT) return            // only the main page saves (lib/popout.ts); pop-outs send their changes there
  try { localStorage.setItem(KEY, JSON.stringify(p)) } catch { /* private window */ }
}

interface PlanState {
  plan: Plan
  set(patch: Partial<Plan>): void
  reset(): void
}

export const usePlan = create<PlanState>(set => ({
  plan: read(),
  set(patch) { set(s => ({ plan: { ...s.plan, ...patch } })) },
  reset() { set({ plan: DEFAULT_PLAN }) },
}))

usePlan.subscribe(s => save(s.plan))
