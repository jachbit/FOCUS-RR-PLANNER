import { useState } from 'react'
import { INSTRUMENTS, LEGACY_ACCOUNTS, instrumentOf, num, usd } from '../../lib/engine'
import { usePlanResult } from '../../lib/usePlanResult'
import { Check, NumField, Row, Sec, Seg } from '../../components/ui'
import { promptSaveAsNew, usePresets } from '../../stores/presetStore'

const n0 = (v: number | null) => v ?? 0

export function AccountWindow() {
  const { plan: p, set, a, s } = usePlanResult()
  const inst = instrumentOf(p.instrument)
  const presets = usePresets()
  const plist = presets.entriesFor(p.account)
  const [savedMsg, setSavedMsg] = useState('')
  return (
    <div className="frr">
      <Sec>Account</Sec>
      <Seg value={p.account} onChange={k => {
        const ac = LEGACY_ACCOUNTS.find(x => x.key === k)
        if (!ac) { set({ account: 'custom' }); return }
        set({ account: k, start: ac.start, dd: ac.dd, maxMinis: ac.maxMinis, microsPerMini: 1, goal: ac.dd + 100,
              balance: ac.start, peak: ac.start, sodBalance: ac.start, fullUnlocked: false })
      }} options={[...LEGACY_ACCOUNTS.map(x => ({ key: x.key, label: x.key, title: `${x.label}: ${usd(x.dd)} trailing drawdown, ${x.maxMinis} contracts` })), { key: 'custom', label: 'Custom' }]} />
      {plist.length > 0 && <>
        <Seg value={plist.some(x => x.id === p.planPreset) ? p.planPreset : 'custom'} onChange={k => { if (k !== 'custom') presets.use(k) }}
          options={[...plist.map(x => ({ key: x.id, label: x.builtin ? x.label.replace(`${x.account} `, '') : x.label,
            title: `${x.label}: ${x.note}.${x.tested ? ` Tested: ${x.tested}` : ''}${x.savedNote ? ` Note: ${x.savedNote}` : ''}` })), { key: 'custom', label: 'Own plan' }]} />
        <div className="frr-seg">
          <button className="btn sm" title="Save the plan as it is now as a new preset with your own name (the preset you started from stays as it is)"
            onClick={() => { const m = promptSaveAsNew(); if (m) setSavedMsg(m) }}>SAVE AS NEW</button>
        </div>
        {savedMsg && <div className="frr-note"><b>{savedMsg}</b></div>}
        <div className="frr-note">Plan preset: loads risk, size, targets and odds. SAVE AS NEW keeps your changes under your own name.
          Duplicate, rename, delete, export and import: + Add Window, then Plan Presets.</div>
      </>}
      <div className="frr-fields">
        <NumField label="Start balance $" value={p.start} onChange={v => set({ start: n0(v), account: 'custom' })} step={1000} />
        <NumField label="Trailing drawdown $" value={p.dd} onChange={v => set({ dd: n0(v), account: 'custom' })} step={100} />
        <NumField label="Max contracts (minis)" value={p.maxMinis} onChange={v => set({ maxMinis: n0(v), account: 'custom' })} />
        <NumField label="Micros per mini" value={p.microsPerMini} onChange={v => set({ microsPerMini: Math.max(1, n0(v)) })}
          hint="Apex Legacy: 1 (micros count 1:1)" />
        <NumField label="Current balance $" value={p.balance} onChange={v => set({ balance: n0(v) })} step={50} />
        <NumField label="Highest balance $" value={p.peak} onChange={v => set({ peak: n0(v) })} step={50}
          hint="incl. open profit (sets the threshold)" />
        <NumField label="Start-of-day balance $" value={p.sodBalance} onChange={v => set({ sodBalance: n0(v) })} step={50}
          hint="for the 30% open-loss rule" />
        <NumField label="Profit goal $" value={p.goal} onChange={v => set({ goal: n0(v) })} step={100}
          hint={`drawdown + $100 = ${usd(p.dd + 100)} locks it`} />
      </div>
      <Check value={p.fullUnlocked} onChange={v => set({ fullUnlocked: v })}
        label={<>Full size unlocked (a day closed above {usd(a.safetyNet)})</>} />
      <div className="frr-rows">
        <Row k="Safety net" v={usd(a.safetyNet)} m={a.math.safetyNet} />
        <Row k="Trailing threshold" v={usd(a.threshold)} m={a.math.threshold} />
        <Row k="Buffer (room to lose)" v={usd(a.buffer)} m={a.math.buffer} tone={a.buffer <= 0 ? 'neg' : undefined} />
        <Row k="Goal left" v={usd(a.goalLeft)} m={a.math.goalLeft} />
        <Row k="Contract limit" v={`${a.cap} ${inst.sym}`} m={a.math.cap} />
      </div>

      <Sec>Risk per trade</Sec>
      <Seg value={p.riskMode} onChange={v => set({ riskMode: v })} options={[
        { key: 'pct', label: '% of buffer', title: 'Risk shrinks as the buffer shrinks, so a losing streak slows down' },
        { key: 'fixed', label: 'Fixed $' }]} />
      <div className="frr-fields">
        {p.riskMode === 'pct'
          ? <NumField label="Risk % of buffer" value={p.riskPct} onChange={v => set({ riskPct: n0(v) })} step={1} />
          : <NumField label="Risk $ per trade" value={p.riskFixed} onChange={v => set({ riskFixed: n0(v) })} step={10} />}
      </div>
      <div className="frr-rows"><Row k="Risk budget" v={usd(s.riskBudget, true)} m={s.riskMath} /></div>

      <Sec>Instrument and size</Sec>
      <Seg value={p.instrument} onChange={v => set({ instrument: v })}
        options={INSTRUMENTS.map(i => ({ key: i.sym, label: i.sym, title: `${i.name}: $${i.pv} per point, ${i.tick} tick` }))} />
      <Seg value={p.sizeMode} onChange={v => set({ sizeMode: v })} options={[
        { key: 'contracts', label: 'I pick contracts -> stop', title: 'The stop is whatever the risk allows on that many contracts (the white paper way)' },
        { key: 'stop', label: 'I pick the stop -> contracts', title: 'Stop from the chart or ATR; contracts = risk / stop $' }]} />
      <div className="frr-fields">
        {p.sizeMode === 'contracts'
          ? <NumField label={`Contracts (${inst.sym})`} value={p.contracts} onChange={v => set({ contracts: Math.max(1, n0(v)) })} min={1} />
          : <NumField label="Stop (points)" value={p.stopPts} onChange={v => set({ stopPts: n0(v) })} step={inst.tick} />}
        <NumField label="Smallest stop (pts)" value={p.minStopPts} onChange={v => set({ minStopPts: n0(v) })} step={inst.tick}
          hint="below it: fewer contracts" />
        <NumField label={`Fees per ${inst.sym} round trip $`} value={p.fees[inst.sym] ?? 0} step={0.05}
          onChange={v => set({ fees: { ...p.fees, [inst.sym]: n0(v) } })} />
      </div>
      <div className="frr-rows">
        <Row k="Contracts" v={`${s.contracts} ${inst.sym}`} m={s.contractsMath} />
        <Row k="Stop" v={`${num(s.stopPts)} pts (${s.stopTicks} ticks)`} m={s.stopMath} />
        <Row k="Loss if stopped" v={usd(s.lossUsd, true)} m={s.lossMath} tone="neg" />
      </div>
      {!s.ok && <div className="frr-warnbox">{s.reason}</div>}

      <Sec>Day rules</Sec>
      <div className="frr-fields">
        <NumField label="Max trades per day" value={p.maxTradesDay} onChange={v => set({ maxTradesDay: Math.max(1, n0(v)) })} min={1} />
        <NumField label="Stop after losses" value={p.maxLossesDay} onChange={v => set({ maxLossesDay: Math.max(1, n0(v)) })} min={1} />
        <NumField label="Stop after profit $ (0 off)" value={p.dayProfitStop} onChange={v => set({ dayProfitStop: n0(v) })} step={50} />
      </div>
    </div>
  )
}
