import { EXIT_PRESETS, modelOdds, num, pct, reachChain } from '../../lib/engine'
import { usePlanResult } from '../../lib/usePlanResult'
import { Check, NumField, Row, Sec, Seg } from '../../components/ui'

const n0 = (v: number | null) => v ?? 0
const NAMES = ['T1', 'T2', 'Runner']

export function ExitsWindow() {
  const { plan: p, set, s } = usePlanResult()
  const reach = reachChain(p)
  const model = modelOdds(p.edgeW, p.r)
  const preset = EXIT_PRESETS.find(x => x.key === p.exitPreset)
  const setR = (i: number, v: number) => { const r = [...p.r]; r[i] = v; set({ r, exitPreset: 'custom' }) }
  const setQ = (i: number, v: number) => { const q = [...p.qty]; q[i] = Math.max(1, v); set({ qty: q }) }
  const used = new Set(s.legs.map(l => l.src))
  return (
    <div className="frr">
      <Sec>Scale-out plan</Sec>
      <Seg value={p.exitPreset} onChange={k => { const x = EXIT_PRESETS.find(e => e.key === k); if (x) set({ exitPreset: k, r: [...x.r] }) }}
        options={[...EXIT_PRESETS.map(x => ({ key: x.key, label: `${x.label} ${x.r.join(' / ')}R`, title: x.note })), { key: 'custom', label: 'Custom' }]} />
      {preset && <div className="frr-note">{preset.note}.</div>}
      <div className="frr-fields">
        {p.r.map((r, i) => (
          <NumField key={i} label={`${NAMES[i]} (R)${used.has(i) ? '' : ' - not used'}`} value={r} step={0.25} onChange={v => setR(i, n0(v))} />
        ))}
      </div>
      <div className="frr-note">R = your stop distance. 1.5R on a 25 pt stop = 37.5 pts. With {s.contracts} contract{s.contracts === 1 ? '' : 's'} the plan
        uses {s.legs.map(l => l.label).join(' + ') || 'no targets'}{s.contracts < p.r.length ? ' (fewer contracts than targets: T1 and the runner come first)' : ''}.</div>
      <Check value={p.beAfterT1} onChange={v => set({ beAfterT1: v })} label="Move the stop to breakeven after T1 fills" />
      <Check value={p.qtyAuto} onChange={v => set({ qtyAuto: v, qty: s.legs.map(l => l.qty).concat([1, 1, 1]).slice(0, 3) })}
        label="Split contracts across the targets automatically" />
      {!p.qtyAuto && (
        <div className="frr-fields">
          {s.legs.map((l, i) => <NumField key={i} label={`${l.label} contracts`} value={p.qty[i] ?? 1} min={1} onChange={v => setQ(i, n0(v))} />)}
        </div>
      )}
      {!p.qtyAuto && p.qty.slice(0, s.legs.length).reduce((a, b) => a + b, 0) !== s.contracts &&
        <div className="frr-warnbox">The target contracts must add up to {s.contracts}; using the automatic split until they do.</div>}

      <Sec>Odds</Sec>
      <Seg value={p.oddsMode} onChange={v => set({ oddsMode: v })} options={[
        { key: 'model', label: 'From my edge (model)', title: 'One number, your edge; each target gets its own odds (a farther target is reached less often)' },
        { key: 'manual', label: 'My own odds', title: 'Type the hit rates from your trade log' }]} />
      {p.oddsMode === 'model' ? <>
        <div className="frr-fields">
          <NumField label="Edge: +1R before -1R %" value={p.edgeW} step={1} onChange={v => set({ edgeW: Math.min(95, Math.max(5, n0(v))) })}
            hint="50 = no edge" />
        </div>
        <div className="frr-rows">
          {model.math.map((m, i) => <Row key={i} k={i === 0 ? `${NAMES[0]} (from entry)` : `${NAMES[i]} once the one before is hit`} v={pct([model.pT1, model.pT2, model.pT3][i] / 100)} m={m} />)}
        </div>
        <button className="btn sm" title="Copy these odds into My own odds, to edit them from your trade log"
          onClick={() => set({ oddsMode: 'manual', pT1: Math.round(model.pT1), pT2: Math.round(model.pT2), pT3: Math.round(model.pT3) })}>Copy to my own odds</button>
      </> : (
        <div className="frr-fields">
          <NumField label="Reach T1 %" value={p.pT1} onChange={v => set({ pT1: n0(v) })} step={5} />
          <NumField label="Then reach T2 %" value={p.pT2} onChange={v => set({ pT2: n0(v) })} step={5} hint="once T1 is hit" />
          <NumField label="Then reach runner %" value={p.pT3} onChange={v => set({ pT3: n0(v) })} step={5} hint="once T2 is hit" />
        </div>
      )}
      <div className="frr-rows">
        {reach.map((x, i) => <Row key={i} k={`Chance to reach ${NAMES[i]}`} v={pct(x.p)} m={x.math} />)}
      </div>
      <div className="frr-note">{p.oddsMode === 'model'
        ? 'Edge = how often price reaches +1R before your 1R stop on your setups. Start at 55% and change it as your trade log grows (Trade Logger MFE / Pivot Stats).'
        : 'Use your trade log: T1 % = trades whose best price (MFE) reached T1, and so on. Keep each number "once the one before is hit".'}</div>

      <Sec>Entry (optional, for prices)</Sec>
      <Seg value={p.direction} onChange={v => set({ direction: v })} options={[{ key: 'long', label: 'Long' }, { key: 'short', label: 'Short' }]} />
      <div className="frr-fields">
        <NumField label="Entry price" value={p.entry} step={0.25} onChange={v => set({ entry: v })} hint={p.entry == null ? 'empty = points only' : `stop ${num(s.stopPrice ?? 0)}`} />
      </div>
    </div>
  )
}
