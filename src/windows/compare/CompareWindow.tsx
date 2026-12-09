import { useMemo } from 'react'
import { EXIT_PRESETS, evaluate, num, pct, simulate, usd, usdS, withExits } from '../../lib/engine'
import { usePlan } from '../../stores/planStore'
import { tone } from '../../components/ui'

const RUNS = 1500

export function CompareWindow() {
  const plan = usePlan(s => s.plan)
  const rows = useMemo(() => {
    const list = EXIT_PRESETS.map(x => ({ key: x.key, label: `${x.label} (${x.r.join(' / ')}R)`, plan: withExits(plan, x.r) }))
    if (!EXIT_PRESETS.some(x => x.r.join() === plan.r.join())) list.push({ key: 'yours', label: `Your plan (${plan.r.join(' / ')}R)`, plan })
    return list.map(x => ({ ...x, res: evaluate(x.plan), sim: simulate(x.plan, RUNS) }))
  }, [plan])
  const cur = plan.r.join()
  return (
    <div className="frr">
      <table className="frr-tbl">
        <thead><tr><th>Plan</th><th>Targets (pts, $)</th><th className="n">Full win</th><th className="n">Full wins to goal</th><th className="n">Average / trade</th>
          <th className="n">Trades to goal</th><th className="n">T1 rate to break even</th><th className="n">Reach goal</th></tr></thead>
        <tbody>
          {rows.map(x => {
            const { s, st } = x.res
            return (
              <tr key={x.key} className={x.plan.r.join() === cur ? 'hl' : ''}>
                <td>{x.label}</td>
                <td className="m">{s.legs.map(l => `${l.label} ${num(l.pts)} (${usd(l.usd)})`).join(', ') || '-'}</td>
                <td className="n pos">{st ? usd(st.fullWin) : '-'}</td>
                <td className="n">{st ? num(st.fullWinsToGoal, 1) : '-'}</td>
                <td className={`n ${st ? tone(st.ev) ?? '' : ''}`}>{st ? usdS(st.ev) : '-'}</td>
                <td className="n">{st && Number.isFinite(st.tradesAtEv) ? num(st.tradesAtEv, 0) : 'never'}</td>
                <td className="n">{st ? pct(st.beT1, 0) : '-'}</td>
                <td className="n">{pct(x.sim.pGoal, 0)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      {plan.oddsMode === 'model'
        ? <div className="frr-note">Odds come from your {num(plan.edgeW)}% edge, worked out for each row's own targets: a farther target is reached less often.</div>
        : <div className="frr-warnbox">Every row uses the same odds (Exit Plan window). In a real market a farther target is reached less often,
          so the aggressive plan looks better here than it trades. Switch Exit Plan to "From my edge" to give each row its own odds.</div>}
      <div className="frr-note">Same account, risk, contracts and stop for every row; only the targets change. <b>Reach goal</b> = share of {RUNS.toLocaleString()} simulated
        accounts that hit the {usd(plan.goal)} goal (Simulation window for details).</div>
    </div>
  )
}
