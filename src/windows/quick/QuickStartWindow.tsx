import { EXIT_PRESETS, LEGACY_ACCOUNTS, instrumentOf, num, usd, usdS } from '../../lib/engine'
import { usePlanResult } from '../../lib/usePlanResult'
import { NumField, Row, Seg, Tile } from '../../components/ui'

const n0 = (v: number | null) => v ?? 0

/** The everyday screen: 4 inputs in, the trade card out. Everything else stays in the other windows. */
export function QuickStartWindow() {
  const { plan: p, set, a, s, st, c } = usePlanResult()
  const inst = instrumentOf(p.instrument)
  const bad = c.filter(x => x.status === 'bad')
  // trailing-cost and consistency notes are true at every high: they inform, they do not hold back a GO
  const warn = c.filter(x => x.status === 'warn' && x.key !== 'trail' && x.key !== 'cons')
  const notes = c.filter(x => x.status === 'warn' && (x.key === 'trail' || x.key === 'cons'))
  const verdict = bad.length ? 'bad' : warn.length ? 'warn' : 'ok'
  const px = (v: number | null) => (v == null ? '' : ` @ ${num(v)}`)
  return (
    <div className="frr">
      <div className="frr-note"><b>1</b> account &nbsp; <b>2</b> balances &nbsp; <b>3</b> entry and side &nbsp; <b>4</b> read the card. Fine-tune in Account and Risk / Exit Plan.</div>
      <Seg value={p.account} onChange={k => {
        const ac = LEGACY_ACCOUNTS.find(x => x.key === k)
        if (ac) set({ account: k, start: ac.start, dd: ac.dd, maxMinis: ac.maxMinis, microsPerMini: 1, goal: ac.dd + 100,
                      balance: ac.start, peak: ac.start, sodBalance: ac.start, fullUnlocked: false })
      }} options={LEGACY_ACCOUNTS.map(x => ({ key: x.key, label: x.key, title: x.label }))} />
      <div className="frr-fields">
        <NumField label="Balance now $" value={p.balance} step={50} onChange={v => set({ balance: n0(v) })} />
        <NumField label="Highest balance $" value={p.peak} step={50} onChange={v => set({ peak: n0(v) })} hint="open profit counts" />
        <NumField label="Entry price" value={p.entry} step={inst.tick} onChange={v => set({ entry: v })} hint="empty = points only" />
        {p.sizeMode === 'contracts'
          ? <NumField label={`Contracts (${inst.sym})`} value={p.contracts} min={1} onChange={v => set({ contracts: Math.max(1, n0(v)) })} hint={`limit ${a.cap}`} />
          : <NumField label="Stop (points)" value={p.stopPts} step={inst.tick} onChange={v => set({ stopPts: n0(v) })} />}
      </div>
      <Seg value={p.direction} onChange={v => set({ direction: v })} options={[{ key: 'long', label: 'LONG' }, { key: 'short', label: 'SHORT' }]} />
      <Seg value={p.exitPreset} onChange={k => { const x = EXIT_PRESETS.find(e => e.key === k); if (x) set({ exitPreset: k, r: [...x.r] }) }}
        options={EXIT_PRESETS.map(x => ({ key: x.key, label: `${x.label} ${x.r.join('/')}R`, title: x.note }))} />

      <div className={`frr-verdict ${verdict}`}>
        {verdict === 'ok' ? `GO: within every Apex Legacy limit${notes.length ? ` (${notes.length} note${notes.length > 1 ? 's' : ''} in Rule Check: ${notes.map(x => x.label).join(', ')})` : ''}`
          : verdict === 'bad' ? `NO: ${bad[0].label} - ${bad[0].text}`
          : `CHECK: ${warn.map(x => x.label).join(', ')} (see Apex Legacy Rule Check)`}
      </div>

      {s.ok ? (
        <>
          <div className="frr-tiles">
            <Tile l="Contracts" v={`${s.contracts} ${inst.sym}`} s={`risk ${usd(s.riskBudget)} of ${usd(a.buffer)} buffer`} />
            <Tile l="Stop" v={`${num(s.stopPts)} pts`} tone="neg" s={`${usd(s.lossUsd, true)} loss${px(s.stopPrice)}`} />
            {s.legs.map(l => <Tile key={l.n} l={`${l.label} (${l.qty})`} v={`+${num(l.pts)} pts`} tone="pos" s={`${usdS(l.usd)}${px(l.price)}`} />)}
            <Tile l="Full win" v={st ? usdS(st.fullWin) : '-'} tone="pos" s={st ? `1 : ${num(st.rrFull)} reward : risk` : ''} />
          </div>
          <div className="frr-rows">
            <Row k="Risk" v={usd(s.riskBudget, true)} m={s.riskMath} />
            <Row k="Stop" v={`${num(s.stopPts)} pts`} m={s.stopMath} />
            {s.legs.map(l => <Row key={l.n} k={l.label} v={`${num(l.pts)} pts${px(l.price)}`} m={l.math} />)}
            {s.legs.length > 1 && <Row k="After T1" v={p.beAfterT1 ? 'stop to breakeven' : 'stop stays'} />}
          </div>
        </>
      ) : <div className="frr-warnbox">{s.reason}</div>}
    </div>
  )
}
