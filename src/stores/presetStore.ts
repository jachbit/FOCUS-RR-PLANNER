import { create } from 'zustand'
import { DEFAULT_PLAN, LEGACY_ACCOUNTS, PLAN_PRESETS, PRESET_FIELDS, applyPreset, presetFieldsOf, type PresetFields } from '../lib/engine'
import { APP_VERSION } from '../lib/version'
import { usePlan } from './planStore'

// Plan presets, saved in this browser:
//  - the built-in Safe / Standard / Fast (lib/engine.ts PLAN_PRESETS): SAVE MY CHANGES keeps your version of one,
//    RESTORE DEFAULT drops it; they can never be renamed or deleted, so the tested plans are always there.
//  - your own named presets (DUPLICATE / SAVE AS NEW): rename, delete, save over them.
// EXPORT / IMPORT moves all of it to and from a .json file (backup, another browser, your trading partner).
const KEY = 'frr-presets-v1'            // your versions of the built-in presets
const KEY_MY = 'frr-my-presets-v1'      // your own named presets

export interface SavedPreset { fields: PresetFields; savedAt: string; note: string }
export interface MyPreset { id: string; account: string; name: string; fields: PresetFields; savedAt: string; note: string; from: string }
type Saved = Record<string, SavedPreset>

/** One row of the preset list: a built-in preset (with your saved version, if any) or one of yours. */
export interface PresetEntry {
  id: string; account: string; label: string; note: string; builtin: boolean
  fields: PresetFields; tested?: string; savedAt?: string; savedNote?: string; from?: string
}

function readJson<T>(key: string, fallback: T): T {
  try { const s = JSON.parse(localStorage.getItem(key) ?? 'null'); if (s && typeof s === 'object') return s as T } catch { /* fall through */ }
  return fallback
}
function writeJson(key: string, v: unknown) { try { localStorage.setItem(key, JSON.stringify(v)) } catch { /* private window */ } }

/** fields from a file or an older save: every preset field present (missing ones from the starting plan) */
function cleanFields(f: unknown): PresetFields {
  const base = presetFieldsOf(DEFAULT_PLAN)
  const src = (f && typeof f === 'object' ? f : {}) as Record<string, unknown>
  const out = { ...base } as Record<string, unknown>
  for (const k of PRESET_FIELDS) if (k in src && typeof src[k] === typeof (base as Record<string, unknown>)[k]) out[k] = src[k]
  return out as unknown as PresetFields
}

const newId = () => `my-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
const stamp = () => new Date().toISOString()

interface PresetState {
  saved: Saved
  mine: MyPreset[]
  entriesFor(account: string): PresetEntry[]
  entryById(id: string): PresetEntry | undefined
  /** null = the name is fine, else why not */
  nameProblem(account: string, name: string, exceptId?: string): string | null
  use(id: string): void
  saveCurrent(id: string, note: string): void
  restore(id: string): void
  duplicate(id: string, name: string, note: string): string
  saveAsNew(name: string, note: string, from: string): string
  rename(id: string, name: string): void
  remove(id: string): void
  exportJson(): string
  importJson(text: string): { mine: number; saved: number; replaced: number }
}

export const usePresets = create<PresetState>((set, get) => {
  const setSaved = (saved: Saved) => { writeJson(KEY, saved); set({ saved }) }
  const setMine = (mine: MyPreset[]) => { writeJson(KEY_MY, mine); set({ mine }) }
  return {
    saved: readJson<Saved>(KEY, {}),
    mine: readJson<MyPreset[]>(KEY_MY, []).filter(x => x && typeof x.id === 'string'),

    entriesFor(account) {
      const { saved, mine } = get()
      const built: PresetEntry[] = PLAN_PRESETS.filter(x => x.account === account).map(x => ({
        id: x.id, account: x.account, label: x.label, note: x.note, builtin: true, tested: x.tested,
        fields: saved[x.id]?.fields ?? x.fields, savedAt: saved[x.id]?.savedAt, savedNote: saved[x.id]?.note,
      }))
      const own: PresetEntry[] = mine.filter(x => x.account === account).map(x => ({
        id: x.id, account: x.account, label: x.name, note: x.from ? `Your preset, started from ${x.from}` : 'Your preset', builtin: false,
        fields: x.fields, savedAt: x.savedAt, savedNote: x.note, from: x.from,
      }))
      return [...built, ...own]
    },
    entryById(id) {
      const b = PLAN_PRESETS.find(x => x.id === id)
      const m = get().mine.find(x => x.id === id)
      const acct = b?.account ?? m?.account
      return acct ? get().entriesFor(acct).find(x => x.id === id) : undefined
    },
    nameProblem(account, name, exceptId) {
      const n = name.trim()
      if (!n) return 'Type a name.'
      if (n.length > 40) return 'Keep the name to 40 characters.'
      const clash = get().entriesFor(account).find(x => x.id !== exceptId && x.label.toLowerCase() === n.toLowerCase())
      return clash ? `${account} already has a preset called "${clash.label}".` : null
    },

    use(id) {
      const e = get().entryById(id)
      if (e) usePlan.getState().set(applyPreset(e, e.fields))
    },
    saveCurrent(id, note) {
      const fields = presetFieldsOf(usePlan.getState().plan)
      if (PLAN_PRESETS.some(x => x.id === id)) setSaved({ ...get().saved, [id]: { fields, savedAt: stamp(), note } })
      else setMine(get().mine.map(x => (x.id === id ? { ...x, fields, savedAt: stamp(), note: note || x.note } : x)))
      usePlan.getState().set({ planPreset: id })
    },
    restore(id) {
      const saved = { ...get().saved }
      delete saved[id]
      setSaved(saved)
    },
    duplicate(id, name, note) {
      const e = get().entryById(id)
      if (!e) return ''
      const nid = newId()
      setMine([...get().mine, { id: nid, account: e.account, name: name.trim(), fields: structuredClone(e.fields), savedAt: stamp(), note, from: e.label }])
      return nid
    },
    saveAsNew(name, note, from) {
      const p = usePlan.getState().plan
      const nid = newId()
      setMine([...get().mine, { id: nid, account: p.account, name: name.trim(), fields: presetFieldsOf(p), savedAt: stamp(), note, from }])
      usePlan.getState().set({ planPreset: nid })
      return nid
    },
    rename(id, name) { setMine(get().mine.map(x => (x.id === id ? { ...x, name: name.trim() } : x))) },
    remove(id) {
      setMine(get().mine.filter(x => x.id !== id))
      if (usePlan.getState().plan.planPreset === id) usePlan.getState().set({ planPreset: 'custom' })
    },

    exportJson() {
      return JSON.stringify({ app: 'F.O.C.U.S. RR Planner presets', version: APP_VERSION, exported: stamp(), saved: get().saved, mine: get().mine }, null, 2)
    },
    importJson(text) {
      let d: { app?: string; saved?: unknown; mine?: unknown }
      try { d = JSON.parse(text) } catch { throw new Error('This file is not a presets file (it is not JSON).') }
      if (!d || typeof d !== 'object' || !String(d.app ?? '').includes('RR Planner')) throw new Error('This file is not an RR Planner presets file (use one made with EXPORT).')
      const accounts = new Set(LEGACY_ACCOUNTS.map(a => a.key))
      const inSaved: Saved = {}
      for (const [id, v] of Object.entries((d.saved && typeof d.saved === 'object' ? d.saved : {}) as Record<string, SavedPreset>)) {
        if (PLAN_PRESETS.some(x => x.id === id) && v) inSaved[id] = { fields: cleanFields(v.fields), savedAt: String(v.savedAt ?? stamp()), note: String(v.note ?? '') }
      }
      const inMine: MyPreset[] = (Array.isArray(d.mine) ? d.mine : []).filter((x: MyPreset) => x && accounts.has(x.account) && typeof x.name === 'string' && x.name.trim())
        .map((x: MyPreset) => ({ id: typeof x.id === 'string' && x.id.startsWith('my-') ? x.id : newId(), account: x.account, name: x.name.trim().slice(0, 40),
          fields: cleanFields(x.fields), savedAt: String(x.savedAt ?? stamp()), note: String(x.note ?? ''), from: String(x.from ?? '') }))
      // same preset (same id, or the same name on the same account): the file's copy replaces this browser's
      let replaced = 0
      const mine = get().mine.filter(m => {
        const hit = inMine.some(x => x.id === m.id || (x.account === m.account && x.name.toLowerCase() === m.name.toLowerCase()))
        if (hit) replaced++
        return !hit
      })
      replaced += Object.keys(inSaved).filter(id => id in get().saved).length
      setMine([...mine, ...inMine])
      setSaved({ ...get().saved, ...inSaved })
      return { mine: inMine.length, saved: Object.keys(inSaved).length, replaced }
    },
  }
})

// another tab / pop-out changed the presets: pick it up
window.addEventListener('storage', e => {
  if (e.key === KEY) usePresets.setState({ saved: readJson<Saved>(KEY, {}) })
  if (e.key === KEY_MY) usePresets.setState({ mine: readJson<MyPreset[]>(KEY_MY, []) })
})

/** FOCUS_RR_Planner_Presets_YYYYMMDD_HHMMSS.json (local time, so no export overwrites another) */
export function presetsFileName(d = new Date()) {
  const z = (n: number) => String(n).padStart(2, '0')
  return `FOCUS_RR_Planner_Presets_${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}_${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}.json`
}

/** Ask for a name until it is fine (or cancelled). */
export function askName(question: string, suggestion: string, problem: (n: string) => string | null): string | null {
  let n: string | null = suggestion
  for (;;) {
    n = prompt(question, n ?? '')
    if (n === null) return null
    const why = problem(n)
    if (!why) return n.trim()
    alert(why)
  }
}

/** SAVE AS NEW (Plan Presets window and the Account and Risk picker): asks for a name and a note,
 *  saves the plan as it is now as one of your presets. Returns a message, or null if cancelled. */
export function promptSaveAsNew(): string | null {
  const plan = usePlan.getState().plan
  const st = usePresets.getState()
  if (!st.entriesFor(plan.account).length) { alert('Pick the 25K, 50K, 250K or 300K account first.'); return null }
  const inUse = st.entryById(plan.planPreset)
  const from = inUse?.label ?? 'your own plan'
  const name = askName(`Save the plan as it is now as a NEW ${plan.account} preset.
Name it (e.g. "${plan.account} Standard - edge 58"):`,
    `${inUse?.label ?? plan.account} - copy`, n => st.nameProblem(plan.account, n))
  if (name === null) return null
  const note = prompt('What changed or why (optional):', '')
  st.saveAsNew(name, (note ?? '').trim(), from)
  return `Saved "${name}".${inUse ? ` ${inUse.label} is unchanged.` : ''}`
}
