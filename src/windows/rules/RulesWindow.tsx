import { usePlanResult } from '../../lib/usePlanResult'

const WORD = { ok: 'OK', warn: 'CHECK', bad: 'NO' } as const

export function RulesWindow() {
  const { c } = usePlanResult()
  return (
    <div className="frr">
      {c.map(x => (
        <div key={x.key} className="frr-check-row">
          <span className={`frr-pill ${x.status}`}>{WORD[x.status]}</span>
          <div><div className="t">{x.label}</div><div className="d">{x.text}</div></div>
        </div>
      ))}
      <div className="frr-note">Apex Legacy PA rules as checked on Apex's help center (2026-11-28, micros 2026-12-07). Full rule sheet: FOCUS Apex Legacy Rules.
        Apex can change its rules: check their help center before you rely on a number.</div>
    </div>
  )
}
