import { create } from 'zustand'
import { PLAN_PRESETS, applyPreset, presetFieldsOf, type PlanPreset, type PresetFields } from '../lib/engine'
import { usePlan } from './planStore'

// Your own versions of the plan presets (Safe / Standard / Fast per account), saved in this browser.
// A preset you never saved uses the tested default in lib/engine.ts; RESTORE drops your version.
const KEY = 'frr-presets-v1'

export interface SavedPreset { fields: PresetFields; savedAt: string; note: string }
type Saved = Record<string, SavedPreset>

function read(): Saved {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Saved | null
    if (s && typeof s === 'object') return s
  } catch { /* fall through */ }
  return {}
}
function write(s: Saved) { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* private window */ } }

interface PresetState {
  saved: Saved
  /** the preset's fields: your saved version, else the tested default */
  fieldsOf(pr: PlanPreset): PresetFields
  use(pr: PlanPreset): void
  saveCurrent(pr: PlanPreset, note: string): void
  restore(pr: PlanPreset): void
}

export const usePresets = create<PresetState>((set, get) => ({
  saved: read(),
  fieldsOf(pr) { return get().saved[pr.id]?.fields ?? pr.fields },
  use(pr) { usePlan.getState().set(applyPreset(pr, get().fieldsOf(pr))) },
  saveCurrent(pr, note) {
    const saved = { ...get().saved, [pr.id]: { fields: presetFieldsOf(usePlan.getState().plan), savedAt: new Date().toISOString(), note } }
    write(saved); set({ saved })
    usePlan.getState().set({ planPreset: pr.id })
  },
  restore(pr) {
    const saved = { ...get().saved }
    delete saved[pr.id]
    write(saved); set({ saved })
  },
}))

// another tab / pop-out saved a preset: pick it up
window.addEventListener('storage', e => { if (e.key === KEY) usePresets.setState({ saved: read() }) })

export const presetsFor = (account: string) => PLAN_PRESETS.filter(x => x.account === account)
export const presetById = (id: string) => PLAN_PRESETS.find(x => x.id === id)
