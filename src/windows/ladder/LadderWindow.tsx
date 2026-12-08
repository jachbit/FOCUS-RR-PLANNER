import { instrumentOf, num, usd, usdS } from '../../lib/engine'
import { usePlanResult } from '../../lib/usePlanResult'
import { Tile } from '../../components/ui'

export function LadderWindow() {
  const { plan: p, s, st } = usePlanResult()
  const inst = instrumentOf(p.instrument)
  const px = (v: number | null) => (v == null ? '-' : num(v))
  return (
    <div className="frr">
      <div className="frr-tiles">
        <Tile l="Contracts" v={`${s.contracts} ${inst.sym}`} s={`$${inst.pv * s.contracts} per point`} />
        <Tile l="Stop" v={`${num(s.stopPts)} pts`} s={`${s.stopTicks} ticks`} />
        <Tile l="Risk" v={usd(s.lossUsd)} tone="neg" s="incl. fees" />
        <Tile l="Full win" v={st ? usdS(st.fullWin) : '-'} tone="pos" s="every target hit" />
        <Tile l="Reward : risk" v={st ? `${num(st.rrFull)} : 1` : '-'} s="full win / risk" />
      </div>
      <table className="frr-tbl">
        <thead><tr><th>Level</th><th className="n">Contracts</th><th className="n">R</th><th className="n">Points</th><th className="n">Ticks</th><th className="n">Price</th><th className="n">$</th><th>Math</th></tr></thead>
        <tbody>
          <tr><td>Entry ({p.direction})</td><td className="n">{s.contracts}</td><td className="n">0</td><td className="n">0</td><td className="n">0</td><td className="n">{px(p.entry)}</td><td className="n">-</td><td className="m">{p.entry == null ? 'enter a price in Exit Plan to see prices' : ''}</td></tr>
          <tr><td className="neg">Stop</td><td className="n">{s.contracts}</td><td className="n">-1</td><td className="n neg">-{num(s.stopPts)}</td><td className="n">{s.stopTicks}</td><td className="n">{px(s.stopPrice)}</td><td className="n neg">{usd(-s.stopUsd, true)}</td><td className="m">{s.stopMath}</td></tr>
          {s.legs.map(l => (
            <tr key={l.n}><td className="pos">{l.label}</td><td className="n">{l.qty}</td><td className="n">{num(l.r)}</td><td className="n pos">+{num(l.pts)}</td><td className="n">{Math.round(l.pts / inst.tick)}</td>
              <td className="n">{px(l.price)}</td><td className="n pos">{usdS(l.usd, true)}</td><td className="m">{l.math}</td></tr>
          ))}
        </tbody>
      </table>
      <div className="frr-note">
        {s.legs.length > 1 && <>After <b>{s.legs[0].label}</b> fills: {p.beAfterT1 ? <>move the stop on the other {s.contracts - s.legs[0].qty} to <b>breakeven</b> (entry) so the trade can no longer lose.</> : <>the stop stays where it is.</>} </>}
        {s.legs.length > 1 && <>The <b>runner</b> can also trail its stop (20 EMA or ATR) instead of a fixed target; this planner counts it at its target.</>}
      </div>
    </div>
  )
}
