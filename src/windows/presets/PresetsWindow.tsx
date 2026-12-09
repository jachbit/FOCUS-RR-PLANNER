import { useMemo, useRef, useState } from 'react'
import { DEFAULT_PLAN, applyPreset, evaluate, num, pct, presetFieldsOf, simulate, usd, type Plan, type PresetFields } from '../../lib/engine'
import { usePlan } from '../../stores/planStore'
import { presetsFileName, usePresets, type PresetEntry } from '../../stores/presetStore'
import { Sec } from '../../components/ui'

const RUNS = 1500
const same = (a: PresetFields, b: PresetFields) => JSON.stringify(a) === JSON.stringify(b)

function summary(e: PresetEntry) {
  const f = e.fields
  const p = { ...DEFAULT_PLAN, ...applyPreset(e, f) } as Plan
  const { s } = evaluate(p)
  const odds = f.oddsMode === 'model' ? `model odds, edge ${num(f.edgeW)}%` : `your odds ${num(f.pT1)} / ${num(f.pT2)} / ${num(f.pT3)}%`
  const risk = f.riskMode === 'fixed' ? `${usd(f.riskFixed)} risk` : `${num(f.riskPct)}% of buffer`
  return { p, text: `${risk} - ${s.contracts} ${f.instrument}, ${num(s.stopPts)} pt stop - ${s.legs.map(l => `${l.label} ${num(l.r)}R`).join(' + ')} - ${odds}` }
}

/** Ask for a name until it is fine (or cancelled). */
function askName(question: string, suggestion: string, problem: (n: string) => string | null): string | null {
  let n: string | null = suggestion
  for (;;) {
    n = prompt(question, n ?? '')
    if (n === null) return null
    const why = problem(n)
    if (!why) return n.trim()
    alert(why)
  }
}

export function PresetsWindow() {
  const plan = usePlan(s => s.plan)
  const st = usePresets()
  const { saved, mine } = st
  const list = st.entriesFor(plan.account)
  const cur = presetFieldsOf(plan)
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  const rows = useMemo(() => list.map(e => {
    const sm = summary(e)
    return { e, text: sm.text, sim: simulate(sm.p, RUNS) }
  }), [plan.account, saved, mine])          // eslint-disable-line react-hooks/exhaustive-deps

  const inUseEntry = list.find(x => x.id === plan.planPreset)
  const doExport = () => {
    const blob = new Blob([st.exportJson()], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob); a.download = presetsFileName()
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000)
    setMsg(`Exported ${mine.length} of your presets and ${Object.keys(saved).length} saved versions to ${a.download} (your Downloads folder).`)
  }
  const doImport = async (file: File) => {
    try {
      const text = await file.text()
      const r = st.importJson(text)
      setMsg(`Imported ${r.mine} of your presets and ${r.saved} saved versions from ${file.name}${r.replaced ? ` (${r.replaced} with the same name replaced)` : ''}.`)
    } catch (err) { alert(err instanceof Error ? err.message : String(err)) }
  }
  const saveAsNew = () => {
    const from = inUseEntry?.label ?? 'your own plan'
    const name = askName(`Save the plan as it is now as a NEW ${plan.account} preset.\nName it (e.g. "${plan.account} Standard - edge 58"):`,
      `${inUseEntry?.label ?? plan.account} - copy`, n => st.nameProblem(plan.account, n))
    if (name === null) return
    const note = prompt('What changed or why (optional):', '')
    st.saveAsNew(name, (note ?? '').trim(), from)
    setMsg(`Saved "${name}". ${inUseEntry ? `${inUseEntry.label} is unchanged.` : ''}`)
  }

  if (!list.length) return (
    <div className="frr"><div className="frr-warnbox">Pick the 25K, 50K, 250K or 300K account (Account and Risk window) to see its plan presets.</div></div>
  )
  return (
    <div className="frr">
      <div className="frr-note"><b>USE</b> loads a preset; change anything in the other windows (risk, contracts, targets, edge or your own odds).
        Then <b>SAVE MY CHANGES</b> to update it, or <b>SAVE AS NEW</b> to keep the original and save your version under a new name.
        <b> DUPLICATE</b> copies a preset to a new name first. Built-in presets always have <b>RESTORE DEFAULT</b>.</div>
      <div className="frr-seg">
        <button className="btn sm" title="Save the plan as it is now as a new preset with your own name (the preset you started from stays as it is)" onClick={saveAsNew}>SAVE AS NEW</button>
        <button className="btn sm" title="Save all your presets and saved versions to a .json file (backup, another browser, your trading partner)" onClick={doExport}>EXPORT</button>
        <button className="btn sm" title="Load presets from a .json file made with EXPORT (same name = replaced)" onClick={() => fileRef.current?.click()}>IMPORT</button>
        <input ref={fileRef} type="file" accept=".json,application/json" style={{ display: 'none' }}
          onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void doImport(f) }} />
      </div>
      {msg && <div className="frr-note"><b>{msg}</b></div>}
      {rows.map(({ e, text, sim }) => {
        const inUse = plan.planPreset === e.id
        const changed = inUse && !same(cur, e.fields)
        const tag = e.builtin ? (e.savedAt ? ' (your version)' : '') : ' (my preset)'
        return (
          <div key={e.id} style={{ border: '1px solid var(--border, #3b4b66)', borderRadius: 6, padding: '6px 8px', margin: '8px 0' }}>
            <Sec>{e.label}{tag}{inUse ? (changed ? '  -  IN USE, CHANGED, NOT SAVED' : '  -  IN USE') : ''}</Sec>
            <div className="frr-note">{e.note}.</div>
            <div className="frr-rows">
              <div className="frr-row"><span className="k">Plan</span><span className="v" style={{ whiteSpace: 'normal' }}>{text}</span></div>
              <div className="frr-row"><span className="k">Simulated now</span>
                <span className={`v ${sim.pGoal >= 0.8 ? 'pos' : sim.pGoal < 0.6 ? 'neg' : ''}`}>reach goal {pct(sim.pGoal, 0)}, breach {pct(sim.pBust, 0)}</span>
                <span className="m">= {RUNS.toLocaleString()} simulated accounts from the start balance to the drawdown + $100 goal; median {Number.isFinite(sim.tradesMed) ? `${sim.tradesMed} trades / ${sim.daysMed} days` : '-'}</span></div>
              {e.tested && <div className="frr-row"><span className="k">Tested default</span><span className="v" style={{ whiteSpace: 'normal' }}>{e.tested}</span>
                <span className="m">= 5,000 runs at edge 55%, 2026-12-08</span></div>}
              {e.savedAt && <div className="frr-row"><span className="k">{e.builtin ? 'Your version' : 'Saved'}</span><span className="v" style={{ whiteSpace: 'normal' }}>
                {new Date(e.savedAt).toLocaleString()}{e.savedNote ? `: ${e.savedNote}` : ''}</span></div>}
            </div>
            <div className="frr-seg" style={{ marginTop: 4 }}>
              <button className={`btn sm${inUse ? ' on' : ''}`} title="Load this preset into every window (the balance goes back to the start balance)"
                onClick={() => { if (!changed || confirm(`Load ${e.label} again? Your unsaved changes are lost.`)) st.use(e.id) }}>USE</button>
              <button className="btn sm" disabled={!inUse || !changed} title={inUse ? `Save the plan as it is now INTO ${e.label}` : 'USE this preset first, then change it'}
                onClick={() => {
                  const note = prompt(`Save your changes INTO ${e.label}.\n(SAVE AS NEW at the top keeps ${e.label} as it is.)\nWhat changed or why (optional):`, '')
                  if (note !== null) { st.saveCurrent(e.id, note.trim()); setMsg(`Saved into ${e.label}.`) }
                }}>SAVE MY CHANGES</button>
              <button className="btn sm" title={`Copy ${e.label} to a new preset with your own name (${e.label} stays as it is)`}
                onClick={() => {
                  const name = askName(`Duplicate ${e.label}.\nName the copy:`, `${e.label} - copy`, n => st.nameProblem(e.account, n))
                  if (name === null) return
                  st.duplicate(e.id, name, '')
                  setMsg(`Made "${name}" from ${e.label}. USE it, change it, then SAVE MY CHANGES on it.`)
                }}>DUPLICATE</button>
              {e.builtin
                ? <button className="btn sm" disabled={!e.savedAt} title="Drop your version and go back to the tested default"
                    onClick={() => { if (confirm(`Restore the tested default for ${e.label}? Your saved version is removed.`)) { st.restore(e.id); if (inUse) st.use(e.id) } }}>RESTORE DEFAULT</button>
                : <>
                    <button className="btn sm" title="Give this preset another name"
                      onClick={() => { const n = askName(`Rename ${e.label} to:`, e.label, x => st.nameProblem(e.account, x, e.id)); if (n !== null) st.rename(e.id, n) }}>RENAME</button>
                    <button className="btn sm" title="Delete this preset (asks first)"
                      onClick={() => { if (confirm(`Delete your preset "${e.label}"? This cannot be undone (EXPORT first to keep a copy).`)) { st.remove(e.id); setMsg(`Deleted "${e.label}".`) } }}>DELETE</button>
                  </>}
            </div>
          </div>
        )
      })}
      <div className="frr-note">Presets are saved in this browser only. EXPORT now and then to keep a copy, or to move them to another browser or to your trading partner.
        Tested = Monte Carlo of each plan until it reaches the goal (drawdown + $100) or breaches the trailing threshold, at most 3 trades and 2 losses a day.
        With no edge (50%) no plan passes more than about 40%: the targets cannot make an edge, only use one.</div>
    </div>
  )
}
