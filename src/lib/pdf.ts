// F.O.C.U.S. RR Planner plan sheet. White page, LIGHT_GREY section bands with navy text + navy left bar
// and underline (no accent fills), 3-line footer, timestamped file name; pattern copied from
// FOCUS-TRADE-SUMMARY pdfReport(). jsPDF fonts are Latin-1 only: every string goes through L1().
import { jsPDF } from 'jspdf'
import { applyPlugin, type CellInput, type RowInput, type UserOptions } from 'jspdf-autotable'

// the package is UMD: its default export does not survive the bundler, so attach it to jsPDF instead
applyPlugin(jsPDF)
import { EXIT_PRESETS, evaluate, instrumentOf, num, pct, simulate, usd, usdS, withExits, type Plan, oddsOf } from './engine'
import { usePresets } from '../stores/presetStore'
import { APP_VERSION } from './version'

const L1 = (s: string) => String(s).replace(/[→]/g, '->').replace(/[–—−]/g, '-').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[^\x00-\xff]/g, '')
const NAVY: [number, number, number] = [0, 43, 92], GREY: [number, number, number] = [68, 68, 68], LIGHT: [number, number, number] = [240, 240, 240]
const MID: [number, number, number] = [190, 190, 190], BLACK: [number, number, number] = [0, 0, 0]
const GREEN: [number, number, number] = [21, 128, 61], RED: [number, number, number] = [185, 28, 28]

export function stamp(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`
}

export function makePlanPdf(p: Plan): void {
  const { a, s, o, st, c } = evaluate(p)
  const sim = simulate(p)
  const inst = instrumentOf(p.instrument)
  const doc = new jsPDF({ unit: 'mm', format: 'letter' })
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight()
  const acct = p.account === 'custom' ? `Custom ${usd(p.start)} account` : `Apex Legacy ${p.account} PA`
  const pre = usePresets.getState().entryById(p.planPreset)
  const exitName = pre && pre.account === p.account ? `${pre.label} plan -` : EXIT_PRESETS.find(x => x.key === p.exitPreset)?.label ?? 'Custom'
  const od = oddsOf(p)
  const oddsTxt = `T1 ${num(od.pT1, 1)}%, then T2 ${num(od.pT2, 1)}%, then runner ${num(od.pT3, 1)}%` + (p.oddsMode === 'model' ? `, model from a ${num(p.edgeW)}% edge` : ', your own odds')
  const subtitle = `${acct} - ${s.contracts} ${inst.sym} - ${exitName} ${p.r.join(' / ')}R - risk ${p.riskMode === 'pct' ? `${num(p.riskPct)}% of buffer` : usd(p.riskFixed)}`
  const nowTxt = new Date().toLocaleString('en-US', { timeZone: 'America/New_York', month: 'numeric', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' ET'
  const pc = (x: number): [number, number, number] => (Math.abs(x) < 0.005 ? BLACK : x > 0 ? GREEN : RED)

  doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.setTextColor(...NAVY)
  doc.text(L1('F.O.C.U.S.© RR Planner - Futures Trade Plan'), 12, 16)
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...GREY)
  const by = doc.splitTextToSize(L1(`Jachbit 2026 · ${nowTxt} · v${APP_VERSION} · ${subtitle}`), W - 24)
  doc.text(by, 12, 22)
  let y = 22 + by.length * 4
  doc.setDrawColor(...MID); doc.setLineWidth(0.4); doc.line(12, y, W - 12, y); y += 7

  // headline numbers
  const big = (label: string, value: string, color: [number, number, number], x: number) => {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(...GREY); doc.text(L1(label), x, y)
    doc.setFontSize(17); doc.setTextColor(...color); doc.text(L1(value), x, y + 8)
  }
  const colW = (W - 24) / 4
  big('RISK PER TRADE', usd(s.lossUsd, true), RED, 12)
  big('FULL WIN', st ? usdS(st.fullWin, true) : '-', GREEN, 12 + colW)
  big('AVERAGE PER TRADE', st ? usdS(st.ev, true) : '-', st ? pc(st.ev) : BLACK, 12 + 2 * colW)
  big('REACH THE GOAL', pct(sim.pGoal, 0), BLACK, 12 + 3 * colW)
  y += 15

  const sec = (t: string): RowInput => [{ content: L1(t), colSpan: 3, styles: { fillColor: LIGHT, textColor: NAVY, fontStyle: 'bold', fontSize: 9.5 } } as CellInput]
  const kv = (k: string, v: string, m: string, color?: [number, number, number]): RowInput => [
    { content: L1(k), styles: { fontStyle: 'bold' } }, { content: L1(v), styles: { fontStyle: 'bold', textColor: color ?? BLACK } }, L1(m ? `= ${m}` : '')]
  const body: RowInput[] = []
  const secRows = new Set<number>()
  const pushSec = (t: string) => { secRows.add(body.length); body.push(sec(t)) }

  pushSec('Account - every number with its math')
  body.push(kv('Safety net', usd(a.safetyNet), a.math.safetyNet))
  body.push(kv('Trailing threshold', usd(a.threshold), a.math.threshold))
  body.push(kv('Buffer', usd(a.buffer), a.math.buffer))
  body.push(kv('Goal left', usd(a.goalLeft), a.math.goalLeft))
  body.push(kv('Contract limit', `${a.cap} ${inst.sym}`, a.math.cap))

  pushSec('Risk and size')
  body.push(kv('Risk budget', usd(s.riskBudget, true), s.riskMath))
  body.push(kv('Contracts', `${s.contracts} ${inst.sym}`, s.contractsMath))
  body.push(kv('Stop', `${num(s.stopPts)} pts (${s.stopTicks} ticks)`, s.stopMath))
  body.push(kv('Loss if stopped', usd(s.lossUsd, true), s.lossMath, RED))

  pushSec(`Scale-out ladder (${p.direction}${p.entry != null ? ` from ${num(p.entry)}` : ''})`)
  body.push(kv('Stop', `-${num(s.stopPts)} pts${s.stopPrice != null ? ` @ ${num(s.stopPrice)}` : ''}`, `${s.contracts} contracts, ${usd(-s.stopUsd, true)}`, RED))
  s.legs.forEach(l => body.push(kv(`${l.label} (${l.qty} ct)`, `+${num(l.pts)} pts${l.price != null ? ` @ ${num(l.price)}` : ''}`, l.math, GREEN)))
  if (s.legs.length > 1) body.push(kv('After T1', p.beAfterT1 ? 'stop to breakeven' : 'stop unchanged', p.beAfterT1 ? 'the trade can no longer lose money' : ''))

  pushSec(`Outcomes (chance: ${oddsTxt})`)
  o.forEach(x => body.push(kv(`${x.label} (${pct(x.prob)})`, usdS(x.pnl, true), `${x.math}; buffer change ${usdS(x.bufferChange, true)} (best open ${usdS(x.peakGain, true)})`, pc(x.pnl))))
  if (st) {
    body.push(kv('Average per trade', usdS(st.ev, true), st.evMath, pc(st.ev)))
    body.push(kv('T1 rate to break even', pct(st.beT1), st.beMath))
    body.push(kv('Full wins to goal', num(st.fullWinsToGoal, 2), st.fullWinsMath))
    body.push(kv('Trades to goal (average)', Number.isFinite(st.tradesAtEv) ? num(st.tradesAtEv, 1) : 'never', st.tradesMath))
    body.push(kv('Full stops to breach', String(st.lossesToBust), st.bustMath))
  }

  pushSec(p.oddsMode === 'model' ? 'Plan comparison (same account and risk; odds from the edge for each row)' : 'Plan comparison (same account, risk, odds)')
  for (const x of EXIT_PRESETS) {
    const r = evaluate(withExits(p, x.r))
    const sm = simulate(withExits(p, x.r), 1500)
    body.push(kv(`${x.label} ${x.r.join(' / ')}R`, r.st ? `${usd(r.st.fullWin)} full win` : '-',
      r.st ? `${r.s.legs.map(l => `${l.label} ${num(l.pts)} pts`).join(', ')}; average ${usdS(r.st.ev)} per trade; ${num(r.st.fullWinsToGoal, 1)} full wins to goal; reach goal ${pct(sm.pGoal, 0)}` : ''))
  }

  pushSec(`Path to goal: ${sim.runs.toLocaleString()} simulated accounts`)
  body.push(kv('Reach the goal', pct(sim.pGoal, 1), `${sim.goal} of ${sim.runs} accounts reached ${usd(sim.goalBalance)}`, GREEN))
  body.push(kv('Breach the threshold', pct(sim.pBust, 1), `${sim.bust} accounts`, RED))
  body.push(kv('Run out of room', pct(sim.pStall, 1), `${sim.stall} accounts: risk left too small for 1 contract at a ${num(p.minStopPts)} pt stop`))
  if (Number.isFinite(sim.tradesMed)) {
    body.push(kv('Trades to goal', num(sim.tradesMed, 0), `middle of the accounts that made it; 10% to 90%: ${num(sim.tradesP10, 0)} to ${num(sim.tradesP90, 0)}`))
    body.push(kv('Days to goal', num(sim.daysMed, 0), `${p.maxTradesDay} trades or ${p.maxLossesDay} losses a day; 10% to 90%: ${num(sim.daysP10, 0)} to ${num(sim.daysP90, 0)}`))
  }

  pushSec('Apex Legacy rule check')
  c.forEach(x => body.push(kv(x.label, x.status === 'ok' ? 'OK' : x.status === 'warn' ? 'CHECK' : 'NO', x.text, x.status === 'ok' ? GREEN : x.status === 'warn' ? [161, 98, 7] : RED)))

  ;(doc as unknown as { autoTable(o: UserOptions): void }).autoTable({
    startY: y, body,
    margin: { left: 12, right: 12, top: 14, bottom: 26 },
    theme: 'grid',
    styles: { font: 'helvetica', fontSize: 8, textColor: [34, 34, 34], cellPadding: 1.5, lineColor: [215, 215, 215], lineWidth: 0.1, overflow: 'linebreak', valign: 'top' },
    alternateRowStyles: { fillColor: [252, 252, 252] },
    columnStyles: { 0: { cellWidth: 42 }, 1: { cellWidth: 36 }, 2: { cellWidth: 'auto' } },
    didDrawCell: d => {
      if (d.section === 'body' && secRows.has(d.row.index) && d.column.index === 0) {
        doc.setFillColor(...NAVY); doc.rect(d.cell.x, d.cell.y, 1.2, d.cell.height, 'F')
        doc.setDrawColor(...NAVY); doc.setLineWidth(0.4); doc.line(d.cell.x, d.cell.y + d.cell.height, W - 12, d.cell.y + d.cell.height)
      }
    },
    didDrawPage: () => {
      const pg = doc.getCurrentPageInfo().pageNumber
      doc.setDrawColor(...MID); doc.setLineWidth(0.3); doc.line(12, H - 20, W - 12, H - 20)
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.setTextColor(...GREY)
      doc.text(L1(`F.O.C.U.S.©  |  Jachbit 2026  |  RR Planner v${APP_VERSION}  |  ${subtitle}`), W / 2, H - 15.5, { align: 'center', maxWidth: W - 40 })
      doc.setTextColor(...NAVY); doc.text(`Page ${pg}`, W - 12, H - 15.5, { align: 'right' })
      doc.setFont('helvetica', 'bold'); doc.setFontSize(6.5); doc.setTextColor(...BLACK)
      doc.text('John 3:16   |   1 John 3:16   |   Matt 6:33   |   Jer 33:3   |   Prov 3:5-6   |   Prov 27:17', W / 2, H - 11, { align: 'center' })
      doc.setFont('helvetica', 'normal'); doc.setFontSize(6); doc.setTextColor(...GREY)
      doc.text(L1('© 2026 Jachbit. All rights reserved. May not be copied or shared without express written consent of the publisher.  linktr.ee/jachbit  ·  Trading is risky: personal research, not financial advice.'), W / 2, H - 7, { align: 'center', maxWidth: W - 24 })
    },
  })
  doc.save(`FOCUS_RR_PLANNER_${inst.sym}_${p.account}_${stamp()}.pdf`)
}
