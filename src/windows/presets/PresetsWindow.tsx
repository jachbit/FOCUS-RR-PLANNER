import { useMemo } from 'react'
import { DEFAULT_PLAN, applyPreset, evaluate, num, pct, presetFieldsOf, simulate, usd, type Plan, type PlanPreset, type PresetFields } from '../../lib/engine'
import { usePlan } from '../../stores/planStore'
import { presetsFor, usePresets } from '../../stores/presetStore'
import { Sec } from '../../components/ui'

const RUNS = 1500
const same = (a: PresetFields, b: PresetFields) => JSON.stringify(a) === JSON.stringify(b)

function summary(f: PresetFields, pr: PlanPreset) {
  const p = { ...DEFAULT_PLAN, ...applyPreset(pr, f) } as Plan
  const { s } = evaluate(p)
  const odds = f.oddsMode === 'model' ? `model odds, edge ${num(f.edgeW)}%` : `your odds ${num(f.pT1)} / ${num(f.pT2)} / ${num(f.pT3)}%`
  const risk = f.riskMode === 'fixed' ? `${usd(f.riskFixed)} risk` : `${num(f.riskPct)}% of buffer`
  return { p, s, text: `${risk} - ${s.contracts} ${f.instrument}, ${num(s.stopPts)} pt stop - ${s.legs.map(l => `${l.label} ${num(l.r)}R`).join(' + ')} - ${odds}` }
}

export function PresetsWindow() {
  const plan = usePlan(s => s.plan)
  const { saved, fieldsOf, use, saveCurrent, restore } = usePresets()
  const list = presetsFor(plan.account)
  const cur = presetFieldsOf(plan)
  const rows = useMemo(() => list.map(pr => {
    const f = fieldsOf(pr)
    const sm = summary(f, pr)
    return { pr, f, ...sm, sim: simulate(sm.p, RUNS) }
  }), [plan.account, saved])          // eslint-disable-line react-hooks/exhaustive-deps

  if (!list.length) return (
    <div className="frr"><div className="frr-warnbox">Pick the 25K, 50K, 250K or 300K account (Account and Risk window) to see its plan presets.</div></div>
  )
  return (
    <div className="frr">
      <div className="frr-note">Each preset is a starting point. <b>USE</b> loads it; change anything in the other windows (risk, contracts,
        targets, the edge or your own odds in Exit Plan); then <b>SAVE MY CHANGES</b> keeps your version in this browser.
        <b> RESTORE</b> brings back the tested default. Update them as your trade stats come in.</div>
      {rows.map(({ pr, f, text, sim }) => {
        const mine = saved[pr.id]
        const inUse = plan.planPreset === pr.id
        const changed = inUse && !same(cur, f)
        return (
          <div key={pr.id} style={{ border: '1px solid var(--border, #3b4b66)', borderRadius: 6, padding: '6px 8px', margin: '8px 0' }}>
            <Sec>{pr.label}{mine ? ' (your version)' : ''}{inUse ? (changed ? '  -  IN USE, CHANGED, NOT SAVED' : '  -  IN USE') : ''}</Sec>
            <div className="frr-note">{pr.note}.</div>
            <div className="frr-rows">
              <div className="frr-row"><span className="k">Plan</span><span className="v" style={{ whiteSpace: 'normal' }}>{text}</span></div>
              <div className="frr-row"><span className="k">Simulated now</span>
                <span className={`v ${sim.pGoal >= 0.8 ? 'pos' : sim.pGoal < 0.6 ? 'neg' : ''}`}>reach goal {pct(sim.pGoal, 0)}, breach {pct(sim.pBust, 0)}</span>
                <span className="m">= {RUNS.toLocaleString()} simulated accounts from the start balance to the drawdown + $100 goal; median {Number.isFinite(sim.tradesMed) ? `${sim.tradesMed} trades / ${sim.daysMed} days` : '-'}</span></div>
              <div className="frr-row"><span className="k">Tested default</span><span className="v" style={{ whiteSpace: 'normal' }}>{pr.tested}</span>
                <span className="m">= 5,000 runs at edge 55%, 2026-12-08</span></div>
              {mine && <div className="frr-row"><span className="k">Your version</span><span className="v" style={{ whiteSpace: 'normal' }}>
                saved {new Date(mine.savedAt).toLocaleString()}{mine.note ? `: ${mine.note}` : ''}</span></div>}
            </div>
            <div className="frr-seg" style={{ marginTop: 4 }}>
              <button className={`btn sm${inUse ? ' on' : ''}`} title="Load this preset into every window (the balance goes back to the start balance)"
                onClick={() => { if (!changed || confirm(`Load ${pr.label} again? Your unsaved changes are lost.`)) use(pr) }}>USE</button>
              <button className="btn sm" disabled={!inUse || !changed} title={inUse ? 'Keep the plan as it is now as your version of this preset' : 'USE this preset first, then change it'}
                onClick={() => {
                  const note = prompt(`Save your changes to ${pr.label}.\nWhat changed or why (optional, e.g. "edge 58% from 120 logged trades"):`, '')
                  if (note !== null) saveCurrent(pr, note.trim())
                }}>SAVE MY CHANGES</button>
              <button className="btn sm" disabled={!mine} title="Drop your version and go back to the tested default"
                onClick={() => { if (confirm(`Restore the tested default for ${pr.label}? Your saved version is removed.`)) { restore(pr); if (inUse) use(pr) } }}>RESTORE DEFAULT</button>
            </div>
          </div>
        )
      })}
      <div className="frr-note">Tested = Monte Carlo of each plan until it reaches the goal (drawdown + $100) or breaches the trailing threshold,
        at most 3 trades and 2 losses a day. With no edge (50%) no plan passes more than about 40%: the targets cannot make an edge, only use one.</div>
    </div>
  )
}
