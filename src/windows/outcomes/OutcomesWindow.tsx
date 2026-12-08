import { num, pct, usd, usdS } from '../../lib/engine'
import { usePlanResult } from '../../lib/usePlanResult'
import { Row, Tile, tone } from '../../components/ui'

export function OutcomesWindow() {
  const { o, st, a } = usePlanResult()
  if (!st) return <div className="frr"><div className="frr-warnbox">No trade fits this risk: see Account and Risk.</div></div>
  return (
    <div className="frr">
      <div className="frr-tiles">
        <Tile l="Average per trade" v={usdS(st.ev)} tone={tone(st.ev)} s="with your odds" />
        <Tile l="T1 hit rate to break even" v={pct(st.beT1, 0)} s="at or above = profitable" />
        <Tile l="Trades to goal" v={Number.isFinite(st.tradesAtEv) ? num(st.tradesAtEv, 0) : 'never'} s={`at the average, ${usd(a.goalLeft)} left`} />
        <Tile l="Full wins to goal" v={num(st.fullWinsToGoal, 1)} s="best case" />
        <Tile l="Average buffer change" v={usdS(st.evBuffer)} tone={tone(st.evBuffer)} s="per trade, from today" />
      </div>
      <table className="frr-tbl">
        <thead><tr><th>How the trade ends</th><th className="n">Chance</th><th className="n">P/L</th><th className="n">Best open</th><th className="n">Buffer change</th><th>Math</th></tr></thead>
        <tbody>
          {o.map(x => (
            <tr key={x.key}>
              <td>{x.label}</td>
              <td className="n" title={x.probMath}>{pct(x.prob)}</td>
              <td className={`n ${tone(x.pnl) ?? ''}`}>{usdS(x.pnl, true)}</td>
              <td className="n">{x.peakGain ? usdS(x.peakGain, true) : '-'}</td>
              <td className={`n ${tone(x.bufferChange) ?? ''}`}>{usdS(x.bufferChange, true)}</td>
              <td className="m">{x.math}<br />chance: {x.probMath}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="frr-note"><b>Buffer change</b> is from today's balance and highest balance. The Apex threshold trails your <b>highest open profit</b>:
        at your highest balance, a trade that reaches T1 and comes back to breakeven still costs buffer, because the threshold rose with the best open profit.
        Below your highest balance, wins win back buffer until you pass the old high.</div>
      <div className="frr-rows">
        <Row k="Average per trade" v={usdS(st.ev, true)} m={st.evMath} tone={tone(st.ev)} />
        <Row k="T1 hit rate to break even" v={pct(st.beT1)} m={st.beMath} />
        <Row k="Reward : risk (full win)" v={`1 : ${num(st.rrFull)}`} m={st.rrMath} />
        <Row k="Full wins to goal" v={num(st.fullWinsToGoal, 2)} m={st.fullWinsMath} />
        <Row k="Trades to goal at the average" v={Number.isFinite(st.tradesAtEv) ? num(st.tradesAtEv, 1) : 'never'} m={st.tradesMath} />
        <Row k="Full stops to breach" v={String(st.lossesToBust)} m={st.bustMath} />
      </div>
    </div>
  )
}
