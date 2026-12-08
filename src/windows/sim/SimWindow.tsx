import { useDeferredValue, useMemo } from 'react'
import { num, pct, simulate, usd, type SimResult } from '../../lib/engine'
import { usePlan } from '../../stores/planStore'
import { Seg, Tile } from '../../components/ui'

const COLORS = { goal: '#22c55e', bust: '#ef4444', stall: '#fbbf24' }

function Paths({ r }: { r: SimResult }) {
  const W = 800, H = 230, L = 62, R = 10, T = 10, B = 24
  const paths = r.paths
  const maxN = Math.max(2, ...paths.map(p => p.eq.length))
  const ys = paths.flatMap(p => p.eq)
  const lo = Math.min(r.startThreshold, ...ys), hi = Math.max(r.goalBalance, ...ys)
  const x = (i: number) => L + (i / (maxN - 1)) * (W - L - R)
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo || 1)) * (H - T - B)
  const hline = (v: number, color: string, label: string) => (
    <g key={label}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke={color} strokeWidth={1.5} strokeDasharray="6 4" />
      <text x={L - 4} y={y(v) + 4} textAnchor="end">{usd(v)}</text><text x={W - R - 4} y={y(v) - 4} textAnchor="end">{label}</text></g>
  )
  return (
    <svg className="frr-svg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
      {paths.map((p, k) => (
        <polyline key={k} fill="none" stroke={COLORS[p.end]} strokeOpacity={0.75} strokeWidth={1.3}
          points={p.eq.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')} />
      ))}
      {hline(r.goalBalance, COLORS.goal, 'goal')}
      {hline(r.startThreshold, COLORS.bust, 'threshold today')}
      <text x={L} y={H - 6}>trade 0</text>
      <text x={W - R} y={H - 6} textAnchor="end">trade {maxN - 1}</text>
    </svg>
  )
}

export function SimWindow() {
  const plan = useDeferredValue(usePlan(s => s.plan))
  const set = usePlan.getState().set
  const r = useMemo(() => simulate(plan), [plan])
  const range = (a: number, b: number, c: number) => (Number.isFinite(a) ? `${num(a, 0)} (${num(b, 0)} to ${num(c, 0)})` : '-')
  return (
    <div className="frr">
      <div className="frr-tiles">
        <Tile l="Reach the goal" v={pct(r.pGoal, 0)} tone="pos" s={`${r.goal.toLocaleString()} of ${r.runs.toLocaleString()} accounts`} />
        <Tile l="Breach the threshold" v={pct(r.pBust, 0)} tone={r.pBust > 0 ? 'neg' : undefined} s={`${r.bust.toLocaleString()} accounts`} />
        <Tile l="Run out of room" v={pct(r.pStall, 0)} s="risk left < 1 contract at your smallest stop" />
        <Tile l="Trades to goal" v={range(r.tradesMed, r.tradesP10, r.tradesP90)} s="middle (10% to 90%)" />
        <Tile l="Days to goal" v={range(r.daysMed, r.daysP10, r.daysP90)} s={`${plan.maxTradesDay} trades / ${plan.maxLossesDay} losses a day`} />
      </div>
      <Paths r={r} />
      <div className="frr-legend">
        <span><i style={{ background: COLORS.goal }} />reached the goal</span>
        <span><i style={{ background: COLORS.bust }} />breached</span>
        <span><i style={{ background: COLORS.stall }} />out of room</span>
        <span>{r.paths.length} of {r.runs.toLocaleString()} accounts drawn</span>
      </div>
      <Seg value={String(plan.simRuns)} onChange={v => set({ simRuns: Number(v) })}
        options={[1000, 5000, 10000].map(n => ({ key: String(n), label: `${n.toLocaleString()} runs` }))} />
      <div className="frr-note">Each simulated account trades this plan again and again from today's balance. Every trade ends one of the ways in the Outcomes window,
        picked at random with your odds. The threshold trails the best open profit and stops at {usd(plan.start + plan.netBuffer)}.
        {plan.riskMode === 'pct' ? ' Risk is re-sized from the buffer before every trade.' : ' Risk stays fixed.'} A day ends after {plan.maxTradesDay} trades
        or {plan.maxLossesDay} losses{plan.dayProfitStop > 0 ? ` or ${usd(plan.dayProfitStop)} profit` : ''}. Results depend on the odds you enter: they are not a forecast.</div>
    </div>
  )
}
