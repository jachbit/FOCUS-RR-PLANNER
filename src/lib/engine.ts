// F.O.C.U.S. RR Planner engine: pure functions, no DOM, so scripts/verify_engine.ts runs it in Node.
// Every value carries its worked math (CLAUDE.md rule 16). Text is plain ASCII so the PDF (jsPDF,
// Latin-1 fonts) prints it as-is.
//
// Apex Legacy PA rules used here come from FOCUS-APEX-LEGACY-RULES (checked on Apex's help center
// 2026-11-28, micros re-checked 2026-12-07): trailing threshold follows the PEAK UNREALIZED balance and
// stops at start + $100; half the max contracts until an end-of-day balance closes above
// start + drawdown + $100; micros count 1:1 against the limit; open loss <= 30% of start-of-day profit
// (or of the drawdown while profit is below it); stop <= 5x target; 30% consistency for payouts.

export interface Instrument { sym: string; name: string; pv: number; tick: number; micro: boolean }
export const INSTRUMENTS: Instrument[] = [
  { sym: 'MNQ', name: 'Micro Nasdaq-100', pv: 2, tick: 0.25, micro: true },
  { sym: 'MES', name: 'Micro S&P 500', pv: 5, tick: 0.25, micro: true },
  { sym: 'NQ', name: 'E-mini Nasdaq-100', pv: 20, tick: 0.25, micro: false },
  { sym: 'ES', name: 'E-mini S&P 500', pv: 50, tick: 0.25, micro: false },
]
export const instrumentOf = (sym: string) => INSTRUMENTS.find(i => i.sym === sym) ?? INSTRUMENTS[0]

export interface AccountPreset { key: string; label: string; start: number; dd: number; maxMinis: number }
export const LEGACY_ACCOUNTS: AccountPreset[] = [
  { key: '25K', label: 'Apex Legacy 25K PA', start: 25000, dd: 1500, maxMinis: 4 },
  { key: '50K', label: 'Apex Legacy 50K PA', start: 50000, dd: 2500, maxMinis: 10 },
  { key: '250K', label: 'Apex Legacy 250K PA', start: 250000, dd: 6500, maxMinis: 27 },
  { key: '300K', label: 'Apex Legacy 300K PA', start: 300000, dd: 7500, maxMinis: 35 },
]

export interface ExitPreset { key: string; label: string; r: number[]; note: string }
export const EXIT_PRESETS: ExitPreset[] = [
  { key: 'conservative', label: 'Conservative', r: [1, 2, 3], note: 'Highest win rate; takes more trades to reach the goal' },
  { key: 'balanced', label: 'Balanced', r: [1.5, 2.5, 4], note: 'Best mix of protection and runner upside' },
  { key: 'aggressive', label: 'Aggressive', r: [2, 3, 5], note: 'Fastest on paper; more trades stopped at breakeven before T1' },
]

export type RiskMode = 'pct' | 'fixed'
export type SizeMode = 'contracts' | 'stop'
export type OddsMode = 'model' | 'manual'

export interface Plan {
  // account
  account: string                 // LEGACY_ACCOUNTS key or 'custom'
  start: number; dd: number; maxMinis: number; microsPerMini: number; netBuffer: number
  balance: number; peak: number; sodBalance: number
  fullUnlocked: boolean
  goal: number                    // profit target in $ above the start balance
  // trade
  instrument: string
  direction: 'long' | 'short'
  entry: number | null
  riskMode: RiskMode; riskPct: number; riskFixed: number
  sizeMode: SizeMode; contracts: number; stopPts: number
  minStopPts: number              // smallest stop you will trade: below it, fewer contracts (or no trade)
  fees: Record<string, number>    // round trip per contract
  // exits
  exitPreset: string              // EXIT_PRESETS key or 'custom'
  r: number[]                     // target R multiples, the last one is the runner
  qtyAuto: boolean; qty: number[]
  beAfterT1: boolean
  // odds: 'manual' = your own estimates below; 'model' = worked out per target from your edge (modelOdds)
  oddsMode: OddsMode
  edgeW: number                   // % chance price goes +1R before -1R (50 = no edge)
  pT1: number; pT2: number; pT3: number      // % chance to reach T1; T2 once T1 is hit; T3 once T2 is hit
  planPreset: string              // preset id last used (PLAN_PRESETS or one of yours, stores/presetStore.ts), or 'custom'
  // day rules
  maxTradesDay: number; maxLossesDay: number; dayProfitStop: number
  simRuns: number
}

export const DEFAULT_PLAN: Plan = {
  account: '25K', start: 25000, dd: 1500, maxMinis: 4, microsPerMini: 1, netBuffer: 100,
  balance: 25000, peak: 25000, sodBalance: 25000, fullUnlocked: false, goal: 1600,
  instrument: 'MNQ', direction: 'long', entry: null,
  riskMode: 'pct', riskPct: 10, riskFixed: 150,
  sizeMode: 'contracts', contracts: 2, stopPts: 25, minStopPts: 10,
  fees: { MNQ: 1.3, MES: 1.3, NQ: 4, ES: 4 },
  exitPreset: 'balanced', r: [1.5, 2.5, 4], qtyAuto: true, qty: [1, 1, 1], beAfterT1: true,
  oddsMode: 'manual', edgeW: 55,
  pT1: 50, pT2: 60, pT3: 45,
  planPreset: 'custom',
  maxTradesDay: 3, maxLossesDay: 2, dayProfitStop: 0,
  simRuns: 5000,
}

// ── formatting (ASCII only) ────────────────────────────────────────────────
export const num = (v: number, d = 2) => (Number.isFinite(v) ? String(+v.toFixed(d)) : '-')
export const usd = (v: number, cents = false) => {
  if (!Number.isFinite(v)) return '-'
  const s = Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 })
  return `${v < 0 ? '-' : ''}$${s}`
}
export const usdS = (v: number, cents = false) => (v > 0 ? '+' : '') + usd(v, cents)
export const pct = (v: number, d = 1) => (Number.isFinite(v) ? `${+(v * 100).toFixed(d)}%` : '-')
export const roundTick = (pts: number, tick: number) => Math.round(pts / tick + 1e-9) * tick
export const floorTick = (pts: number, tick: number) => Math.floor(pts / tick + 1e-9) * tick

// ── sizing ────────────────────────────────────────────────────────────────
export interface Level { label: string; value: number; math: string }

export interface AccountState {
  lock: number; safetyNet: number; peak: number; threshold: number; buffer: number; trailingStopped: boolean
  minisAllowed: number; cap: number; goalBalance: number; goalLeft: number
  math: Record<'threshold' | 'buffer' | 'cap' | 'goalLeft' | 'safetyNet', string>
}

export function accountState(p: Plan, balance = p.balance, peakIn = p.peak): AccountState {
  const inst = instrumentOf(p.instrument)
  const lock = p.start + p.netBuffer
  const safetyNet = p.start + p.dd + p.netBuffer
  const peak = Math.max(peakIn, p.start, balance)
  const trail = peak - p.dd
  const threshold = Math.min(trail, lock)
  const buffer = balance - threshold
  const minisAllowed = p.fullUnlocked ? p.maxMinis : Math.floor(p.maxMinis / 2)
  const cap = inst.micro ? minisAllowed * p.microsPerMini : minisAllowed
  const goalBalance = p.start + p.goal
  const goalLeft = goalBalance - balance
  return {
    lock, safetyNet, peak, threshold, buffer, trailingStopped: trail >= lock, minisAllowed, cap, goalBalance, goalLeft,
    math: {
      safetyNet: `${usd(p.start)} start + ${usd(p.dd)} drawdown + ${usd(p.netBuffer)} = ${usd(safetyNet)}`,
      threshold: trail >= lock
        ? `stopped trailing: peak ${usd(peak)} - ${usd(p.dd)} = ${usd(trail)} is past ${usd(p.start)} + ${usd(p.netBuffer)}, so it stays at ${usd(lock)}`
        : `peak ${usd(peak)} - ${usd(p.dd)} drawdown = ${usd(threshold)} (trails your highest balance incl. open profit)`,
      buffer: `${usd(balance)} balance - ${usd(threshold)} threshold = ${usd(buffer)}`,
      cap: `${p.fullUnlocked ? 'full' : 'half'} size: ${p.fullUnlocked ? p.maxMinis : `${p.maxMinis} / 2 = ${minisAllowed}`} mini${minisAllowed === 1 ? '' : 's'}`
        + (inst.micro ? ` x ${p.microsPerMini} micro per mini = ${cap} ${inst.sym}` : ` = ${cap} ${inst.sym}`),
      goalLeft: `${usd(p.start)} + ${usd(p.goal)} goal = ${usd(goalBalance)} - ${usd(balance)} balance = ${usd(goalLeft)}`,
    },
  }
}

export interface Leg { n: number; src: number; reach: number; label: string; r: number; qty: number; pts: number; usd: number; price: number | null; math: string }
export interface Outcome { key: string; label: string; prob: number; pnl: number; peakGain: number; bufferChange: number; math: string; probMath: string }

export interface Sizing {
  riskBudget: number; riskMath: string
  contracts: number; contractsMath: string
  stopPts: number; stopMath: string; stopTicks: number
  stopUsd: number; feesUsd: number; lossUsd: number; lossMath: string
  stopPrice: number | null
  legs: Leg[]
  ok: boolean; reason: string
}

/** Split C contracts over N targets: the remainder goes to the first targets (bank early). */
export function autoQty(c: number, n: number): number[] {
  const base = Math.floor(c / n), rem = c - base * n
  return Array.from({ length: n }, (_, i) => base + (i < rem ? 1 : 0))
}

export function size(p: Plan, buffer: number): Sizing {
  const inst = instrumentOf(p.instrument)
  const fee = p.fees[inst.sym] ?? 0
  const riskBudget = p.riskMode === 'pct' ? (buffer * p.riskPct) / 100 : p.riskFixed
  const riskMath = p.riskMode === 'pct'
    ? `${num(p.riskPct)}% x ${usd(buffer)} buffer = ${usd(riskBudget, true)}`
    : `fixed ${usd(p.riskFixed)} per trade`
  let contracts: number, stopPts: number, contractsMath: string, stopMath: string
  if (p.sizeMode === 'contracts') {
    const want = Math.max(0, Math.floor(p.contracts))
    contracts = want
    const stopFor = (c: number) => (c > 0 ? floorTick(riskBudget / (c * inst.pv), inst.tick) : 0)
    // the risk has shrunk: trade fewer contracts rather than a stop smaller than your minimum
    while (contracts > 1 && stopFor(contracts) < p.minStopPts) contracts--
    const raw = contracts > 0 ? riskBudget / (contracts * inst.pv) : 0
    stopPts = stopFor(contracts)
    contractsMath = contracts === want ? `you set ${contracts} ${inst.sym}`
      : `you set ${want}, but ${usd(riskBudget, true)} / (${want} x $${inst.pv}) = ${num(stopFor(want))} pts is under your ${num(p.minStopPts)} pt minimum stop -> ${contracts} ${inst.sym}`
    stopMath = `${usd(riskBudget, true)} / (${contracts} x $${inst.pv}/pt) = ${num(raw, 3)} pts`
      + (Math.abs(raw - stopPts) > 1e-9 ? ` -> ${num(stopPts)} pts (down to the ${inst.tick} tick)` : '')
  } else {
    stopPts = roundTick(Math.max(0, p.stopPts), inst.tick)
    const per = stopPts * inst.pv
    const raw = per > 0 ? riskBudget / per : 0
    contracts = Math.floor(raw + 1e-9)
    stopMath = `you set ${num(stopPts)} pts`
    contractsMath = `${usd(riskBudget, true)} / (${num(stopPts)} pts x $${inst.pv}/pt = ${usd(per, true)} per contract) = ${num(raw)} -> ${contracts} (whole contracts, down)`
  }
  const stopUsd = contracts * stopPts * inst.pv
  const feesUsd = contracts * fee
  const lossUsd = stopUsd + feesUsd
  const lossMath = `${contracts} x ${num(stopPts)} pts x $${inst.pv} = ${usd(stopUsd, true)} + fees ${contracts} x ${usd(fee, true)} = ${usd(lossUsd, true)}`
  const sign = p.direction === 'long' ? 1 : -1
  const stopPrice = p.entry != null ? p.entry - sign * stopPts : null

  // targets: the first N-1 targets plus the runner (the last R), N = min(targets, contracts)
  // 1 contract = T1 only
  const n = Math.min(p.r.length, contracts)
  const src = n <= 0 ? [] : n === 1 ? [0] : n === p.r.length ? p.r.map((_, i) => i) : [...p.r.slice(0, n - 1).map((_, i) => i), p.r.length - 1]
  const rs = src.map(i => p.r[i])
  const reachAll = reachChain(p)
  const manual = !p.qtyAuto && p.qty.slice(0, n).reduce((a, b) => a + b, 0) === contracts && p.qty.slice(0, n).every(q => q >= 1)
  const qty = manual ? p.qty.slice(0, n) : autoQty(contracts, n)
  const legs: Leg[] = rs.map((r, i) => {
    const pts = roundTick(r * stopPts, inst.tick)
    const last = i === rs.length - 1
    const label = last && rs.length > 1 ? 'Runner' : `T${i + 1}`
    const u = pts * inst.pv * qty[i]
    return {
      n: i + 1, src: src[i], reach: reachAll[src[i]].p, label, r, qty: qty[i], pts, usd: u,
      price: p.entry != null ? p.entry + sign * pts : null,
      math: `${num(r)}R x ${num(stopPts)} pts = ${num(pts)} pts x $${inst.pv} x ${qty[i]} = ${usd(u, true)}`,
    }
  })
  let ok = true, reason = ''
  if (contracts < 1) { ok = false; reason = `The risk ${usd(riskBudget, true)} is too small for 1 ${inst.sym} at this stop.` }
  else if (stopPts < Math.max(inst.tick, p.sizeMode === 'contracts' ? p.minStopPts : 0)) {
    ok = false; reason = `Out of room: ${usd(riskBudget, true)} on 1 ${inst.sym} is a ${num(stopPts)} pt stop, under your ${num(p.minStopPts)} pt minimum. No trade.`
  }
  return { riskBudget, riskMath, contracts, contractsMath, stopPts, stopMath, stopTicks: Math.round(stopPts / inst.tick), stopUsd, feesUsd, lossUsd, lossMath, stopPrice, legs, ok, reason }
}

// ── model odds: price as a random walk with a drift set by your edge ──────────
// Chance to go up a before down b (in R):  (e^(k b) - 1) / (e^(k b) - e^(-k a)); no edge (k = 0): b / (a + b).
// k comes from the edge W = chance of +1R before -1R. Breakeven after T1 means the stop sits at the entry:
//   T1: up r1 before down 1R;  T2 once T1: up r2-r1 before down r1;  runner once T2: up r3-r2 before down r2.
// The same edge gives a far target LOWER odds than a near one, which typed odds do not do on their own.
const hitUp = (k: number, a: number, b: number) =>
  a <= 0 ? 1 : Math.abs(k) < 1e-9 ? b / (a + b) : (Math.exp(k * b) - 1) / (Math.exp(k * b) - Math.exp(-k * a))
export function kappaFor(edgeW: number): number {
  const w = Math.min(99, Math.max(1, edgeW)) / 100
  if (Math.abs(w - 0.5) < 1e-12) return 0
  let lo = -10, hi = 10
  for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (hitUp(m, 1, 1) < w) lo = m; else hi = m }
  return (lo + hi) / 2
}
export interface ModelOdds { pT1: number; pT2: number; pT3: number; math: string[] }
export function modelOdds(edgeW: number, r: number[]): ModelOdds {
  const k = kappaFor(edgeW)
  const [r1 = 1, r2 = r1, r3 = r2] = r
  const pT1 = 100 * hitUp(k, r1, 1), pT2 = 100 * hitUp(k, r2 - r1, r1), pT3 = 100 * hitUp(k, r3 - r2, r2)
  return {
    pT1, pT2, pT3,
    math: [
      `edge ${num(edgeW)}%: up ${num(r1)}R before the 1R stop = ${num(pT1, 1)}%`,
      `from T1, stop at breakeven: up ${num(r2 - r1)}R more before ${num(r1)}R back = ${num(pT2, 1)}%`,
      `from T2, stop at breakeven: up ${num(r3 - r2)}R more before ${num(r2)}R back = ${num(pT3, 1)}%`,
    ],
  }
}
/** The odds the plan uses: your own, or the model's for these targets. */
export function oddsOf(p: Plan): { pT1: number; pT2: number; pT3: number } {
  return p.oddsMode === 'model' ? modelOdds(p.edgeW, p.r) : { pT1: p.pT1, pT2: p.pT2, pT3: p.pT3 }
}

/** Chance to reach each target: T1 = pT1, T2 = pT1 x pT2, T3 = pT1 x pT2 x pT3 (pT2, pT3 are 'once the one before is hit'). */
export function reachChain(p: Plan): { p: number; math: string }[] {
  const od = oddsOf(p)
  const c = [od.pT1, od.pT2, od.pT3].map(x => Math.min(100, Math.max(0, x)))
  const out: { p: number; math: string }[] = []
  let prob = 1, parts: string[] = []
  for (let i = 0; i < p.r.length; i++) {
    const ci = c[Math.min(i, 2)]
    prob *= ci / 100; parts = [...parts, `${num(ci, 1)}%`]
    out.push({ p: prob, math: parts.length > 1 ? `${parts.join(' x ')} = ${pct(prob)}` : `${parts[0]}` })
  }
  return out
}

/** Buffer after a trade, from today's balance and highest balance: the threshold follows the best open
 *  equity (only if it beats the old peak) and stops at start + $100. Below your peak, a win restores buffer. */
export function bufferAfter(p: Plan, balance: number, peak: number, pnl: number, peakGain: number) {
  const lock = p.start + p.netBuffer
  const thr0 = Math.min(Math.max(peak, p.start, balance) - p.dd, lock)
  const peak1 = Math.max(peak, p.start, balance, balance + peakGain)
  const thr1 = Math.min(peak1 - p.dd, lock)
  return (balance + pnl - thr1) - (balance - thr0)
}

/** The ways one trade can end: stopped, or T1..Tk filled and the rest out at breakeven (or the stop).
 *  bufferChange is from the plan's balance and highest balance (the sim uses pnl and peakGain itself). */
export function outcomes(p: Plan, s: Sizing): Outcome[] {
  const inst = instrumentOf(p.instrument)
  if (!s.ok) return []
  const bc = (pnl: number, peakGain: number) => bufferAfter(p, p.balance, p.peak, pnl, peakGain)
  const L = s.legs
  const out: Outcome[] = []
  const pStop = 1 - L[0].reach
  out.push({
    key: 'stop', label: 'Stopped out', prob: pStop, pnl: -s.lossUsd, peakGain: 0, bufferChange: bc(-s.lossUsd, 0),
    math: `-(${s.lossMath})`,
    probMath: `100% - ${pct(L[0].reach)} reach ${L[0].label} = ${pct(pStop)}`,
  })
  for (let k = 1; k <= L.length; k++) {
    const filled = L.slice(0, k)
    const realized = filled.reduce((a, l) => a + l.usd, 0)
    const restQty = s.contracts - filled.reduce((a, l) => a + l.qty, 0)
    const restLoss = restQty > 0 && !p.beAfterT1 ? -restQty * s.stopPts * inst.pv : 0
    const pnl = realized + restLoss - s.feesUsd
    // highest open equity: price at target k with every contract not yet closed still open
    const peakGain = L.slice(0, k - 1).reduce((a, l) => a + l.usd, 0) + L[k - 1].pts * inst.pv * L.slice(k - 1).reduce((a, l) => a + l.qty, 0)
    const reach = L[k - 1].reach, next = k < L.length ? L[k].reach : 0
    const prob = reach - next
    const label = k === L.length ? (L.length > 1 ? 'Full win (all targets)' : 'Target hit') : `${filled.map(l => l.label).join(' + ')} then ${p.beAfterT1 ? 'breakeven' : 'stop'}`
    const parts = filled.map(l => usd(l.usd, true))
    const math = `${parts.join(' + ')}${restLoss ? ` - ${usd(-restLoss, true)} (${restQty} left stopped)` : restQty ? ` + $0 (${restQty} out at breakeven)` : ''} - ${usd(s.feesUsd, true)} fees = ${usdS(pnl, true)}`
    out.push({
      key: `t${k}`, label, prob, pnl, peakGain, bufferChange: bc(pnl, peakGain), math,
      probMath: k < L.length ? `${pct(reach)} reach ${L[k - 1].label} - ${pct(next)} reach ${L[k].label} = ${pct(prob)}` : `${pct(reach)} reach ${L[k - 1].label}`,
    })
  }
  return out
}

export interface Stats {
  ev: number; evMath: string; evBuffer: number
  fullWin: number; avgWinGivenT1: number; beT1: number; beMath: string
  rrFull: number; rrMath: string
  fullWinsToGoal: number; fullWinsMath: string
  tradesAtEv: number; tradesMath: string
  lossesToBust: number; bustMath: string
}

export function stats(s: Sizing, o: Outcome[], a: AccountState): Stats | null {
  if (!o.length) return null
  const ev = o.reduce((t, x) => t + x.prob * x.pnl, 0)
  const evBuffer = o.reduce((t, x) => t + x.prob * x.bufferChange, 0)
  const fullWin = o[o.length - 1].pnl
  const wins = o.slice(1)
  const pWin = wins.reduce((t, x) => t + x.prob, 0)
  const avgWinGivenT1 = pWin > 0 ? wins.reduce((t, x) => t + x.prob * x.pnl, 0) / pWin : 0
  const L = s.lossUsd
  const beT1 = avgWinGivenT1 > 0 ? L / (L + avgWinGivenT1) : NaN
  return {
    ev, evBuffer, fullWin, avgWinGivenT1, beT1,
    evMath: o.map(x => `${pct(x.prob, 0)} x ${usdS(x.pnl)}`).join(' + ') + ` = ${usdS(ev, true)} per trade`,
    beMath: `risk ${usd(L, true)} / (${usd(L, true)} + ${usd(avgWinGivenT1, true)} average result once T1 is hit) = ${pct(beT1)}`,
    rrFull: fullWin / L,
    rrMath: `${usd(fullWin, true)} full win / ${usd(L, true)} risk = 1 : ${num(fullWin / L)}`,
    fullWinsToGoal: a.goalLeft / fullWin,
    fullWinsMath: `${usd(a.goalLeft)} goal left / ${usd(fullWin, true)} = ${num(a.goalLeft / fullWin)} full wins`,
    tradesAtEv: ev > 0 ? a.goalLeft / ev : Infinity,
    tradesMath: ev > 0 ? `${usd(a.goalLeft)} / ${usd(ev, true)} average per trade = ${num(a.goalLeft / ev, 1)} trades` : 'average result is not positive: the goal is never reached on average',
    lossesToBust: Math.max(0, Math.floor((a.buffer - 1e-9) / L)),
    bustMath: `${usd(a.buffer)} buffer / ${usd(L, true)} per full stop = ${num(a.buffer / L)} -> ${Math.max(0, Math.floor((a.buffer - 1e-9) / L))} full stops before the account is breached`,
  }
}

// ── Apex Legacy rule checks ─────────────────────────────────────────────────
export interface Check { key: string; label: string; status: 'ok' | 'warn' | 'bad'; text: string }

export function checks(p: Plan, s: Sizing, a: AccountState, st: Stats | null, o: Outcome[] = []): Check[] {
  const inst = instrumentOf(p.instrument)
  const out: Check[] = []
  out.push(s.contracts <= a.cap
    ? { key: 'cap', label: 'Contract limit', status: 'ok', text: `${s.contracts} ${inst.sym} is within ${a.math.cap}.` }
    : { key: 'cap', label: 'Contract limit', status: 'bad', text: `${s.contracts} ${inst.sym} is OVER ${a.math.cap}. Apex removes the extra profit and adds 8 days before a payout.${p.fullUnlocked ? '' : ` Full size opens the session after an end-of-day balance above ${usd(a.safetyNet)}.`}` })
  const sodProfit = p.sodBalance - p.start
  const base = sodProfit < p.dd ? p.dd : sodProfit
  const maePct = sodProfit >= 2 * (p.dd + p.netBuffer) ? 50 : 30
  const mae = (base * maePct) / 100
  out.push({
    key: 'mae', label: `${maePct}% open-loss rule`, status: s.stopUsd <= mae ? 'ok' : 'bad',
    text: `Max open loss ${maePct}% x ${usd(base)} (${sodProfit < p.dd ? 'drawdown, start-of-day profit is below it' : 'start-of-day profit'}) = ${usd(mae)}. Your stop is ${usd(s.stopUsd, true)}${s.stopUsd <= mae ? ': OK.' : ': TOO WIDE.'}`,
  })
  const t1 = s.legs[0]
  if (t1) {
    const ratio = s.stopPts / t1.pts
    out.push({ key: 'rr', label: '5:1 risk-reward cap', status: ratio <= 5 ? 'ok' : 'bad',
      text: `Stop ${num(s.stopPts)} pts / first target ${num(t1.pts)} pts = ${num(ratio)} : 1 (limit 5 : 1).` })
  }
  if (st) {
    out.push({ key: 'bust', label: 'Room for losses', status: st.lossesToBust >= 5 ? 'ok' : st.lossesToBust >= 3 ? 'warn' : 'bad', text: st.bustMath + '.' })
    const dayLoss = p.maxLossesDay * s.lossUsd
    out.push({ key: 'day', label: 'Daily loss cutoff', status: dayLoss <= a.buffer / 3 ? 'ok' : 'warn',
      text: `${p.maxLossesDay} losses x ${usd(s.lossUsd, true)} = ${usd(dayLoss, true)} worst day = ${pct(dayLoss / a.buffer, 0)} of the ${usd(a.buffer)} buffer${dayLoss <= a.buffer / 3 ? '.' : ' (over a third: a bad day costs a lot of room).'}` })
    const dayCap = 0.3 * p.goal
    const bestDay = p.maxTradesDay * st.fullWin
    out.push({ key: 'cons', label: '30% consistency (payouts)', status: bestDay <= dayCap ? 'ok' : 'warn',
      text: `For a ${usd(p.goal)} total, no day may be over 30% x ${usd(p.goal)} = ${usd(dayCap)}. ${p.maxTradesDay} full wins in a day = ${usd(bestDay)}${bestDay <= dayCap ? ': OK.' : `: stop for the day near ${usd(dayCap)}, or the payout needs more total profit (best day / 0.30).`}` })
    const costly = o.slice(1).filter(x => x.pnl > 0 && x.bufferChange < 0)
    if (costly.length) {
      const x = costly[0]
      out.push({ key: 'trail', label: 'Trailing drawdown cost', status: 'warn',
        text: `"${x.label}" is a ${usdS(x.pnl, true)} win but costs ${usd(-x.bufferChange, true)} of buffer: the threshold already rose with the ${usdS(x.peakGain, true)} best open profit. Wins only grow the buffer when you are below your highest balance.` })
    }
  }
  if (!s.ok) out.unshift({ key: 'size', label: 'Sizing', status: 'bad', text: s.reason })
  return out
}

// ── everything at once ─────────────────────────────────────────────────────
export interface Result { a: AccountState; s: Sizing; o: Outcome[]; st: Stats | null; c: Check[] }
export function evaluate(p: Plan): Result {
  const a = accountState(p)
  const s = size(p, a.buffer)
  const o = outcomes(p, s)
  const st = stats(s, o, a)
  return { a, s, o, st, c: checks(p, s, a, st, o) }
}

// ── plan presets: Safe / Standard / Fast per Apex Legacy account ─────────────
// Picked 2026-12-08 from a Monte Carlo sweep (17,568 plans x 1,000 runs: MNQ / NQ, every contract count up to
// half size, risk 5-20% of the drawdown, 48 ladders, stop 15-60 pts, model odds at edge 50 / 55 / 60%).
// Goal = drawdown + $100 (the safety net that unlocks full size). 'tested' = this engine's simulate(), 5,000 runs, edge 55%. They are starting points: change them and
// SAVE in the Plan Presets window as your trade stats come in (stores/presetStore.ts keeps your version).
export type PresetTier = 'safe' | 'standard' | 'fast'
export const PRESET_FIELDS = ['instrument', 'riskMode', 'riskPct', 'riskFixed', 'sizeMode', 'contracts', 'stopPts', 'minStopPts',
  'r', 'qtyAuto', 'qty', 'beAfterT1', 'oddsMode', 'edgeW', 'pT1', 'pT2', 'pT3', 'maxTradesDay', 'maxLossesDay', 'dayProfitStop'] as const
export type PresetFields = Pick<Plan, typeof PRESET_FIELDS[number]>
export interface PlanPreset { id: string; account: string; tier: PresetTier; label: string; note: string; tested: string; fields: PresetFields }

const TIER_LABEL: Record<PresetTier, string> = { safe: 'Safe', standard: 'Standard', fast: 'Fast' }
function preset(account: string, tier: PresetTier, instrument: string, riskPctDD: number, contracts: number, r: number[], tested: string, note: string): PlanPreset {
  const ac = LEGACY_ACCOUNTS.find(a => a.key === account)!
  const od = modelOdds(55, r)
  return {
    id: `${account}-${tier}`, account, tier, label: `${account} ${TIER_LABEL[tier]}`, note, tested,
    fields: {
      instrument, riskMode: 'fixed', riskPct: 10, riskFixed: Math.round((riskPctDD / 100) * ac.dd), sizeMode: 'contracts', contracts,
      stopPts: 25, minStopPts: 15, r, qtyAuto: true, qty: [1, 1, 1], beAfterT1: true,
      oddsMode: 'model', edgeW: 55, pT1: Math.round(od.pT1), pT2: Math.round(od.pT2), pT3: Math.round(od.pT3),
      maxTradesDay: 3, maxLossesDay: 2, dayProfitStop: Math.round(0.3 * (ac.dd + 100)),
    },
  }
}
const SAFE = 'Smallest risk: highest pass rate, takes the most trades'
const STD = 'Middle risk: fewer trades, still a high pass rate'
const FAST = 'Bigger risk: the fewest trades, but about 1 in 4 accounts breach'
export const PLAN_PRESETS: PlanPreset[] = [
  preset('25K', 'safe', 'MNQ', 5, 2, [2, 3.5, 6.5], 'pass 96%, bust 4%, median 51 trades / 20 days', SAFE + '. 2 contracts (half size) = T1 + runner'),
  preset('25K', 'standard', 'MNQ', 10, 2, [1, 2.5, 5.5], 'pass 81%, bust 19%, median 32 trades / 13 days', STD + '. The white paper $150 risk on 2 MNQ'),
  preset('50K', 'safe', 'MNQ', 5, 2, [2, 3.5, 6.5], 'pass 96%, bust 4%, median 48 trades / 19 days', SAFE),
  preset('50K', 'standard', 'MNQ', 10, 3, [1, 1.5, 4.5], 'pass 79%, bust 21%, median 40 trades / 15 days', STD),
  preset('50K', 'fast', 'MNQ', 15, 4, [1.5, 3, 6], 'pass 70%, bust 30%, median 14 trades / 7 days', FAST),
  preset('250K', 'safe', 'MNQ', 5, 3, [2, 3.5, 6.5], 'pass 96%, bust 4%, median 49 trades / 19 days', SAFE),
  preset('250K', 'standard', 'MNQ', 7.5, 6, [1, 2.5, 5.5], 'pass 89%, bust 11%, median 50 trades / 18 days', STD + ' (7.5% beat 10% here)'),
  preset('250K', 'fast', 'NQ', 15, 2, [0.5, 2, 5], 'pass 75%, bust 25%, median 28 trades / 11 days', FAST + '. 2 NQ = T1 + runner'),
  preset('300K', 'safe', 'MNQ', 5, 4, [2, 3.5, 6.5], 'pass 96%, bust 4%, median 55 trades / 21 days', SAFE),
  preset('300K', 'standard', 'MNQ', 7.5, 6, [1, 2.5, 5.5], 'pass 89%, bust 11%, median 50 trades / 18 days', STD + ' (7.5% beat 10% here)'),
  preset('300K', 'fast', 'NQ', 15, 2, [0.5, 2, 5], 'pass 75%, bust 25%, median 28 trades / 11 days', FAST + '. 2 NQ = T1 + runner'),
]
/** A preset's fields plus the account it belongs to, starting fresh at the start balance. */
export function applyPreset(pr: { id: string; account: string; fields: PresetFields }, fields: PresetFields = pr.fields): Partial<Plan> {
  const ac = LEGACY_ACCOUNTS.find(a => a.key === pr.account)!
  return {
    account: ac.key, start: ac.start, dd: ac.dd, maxMinis: ac.maxMinis, microsPerMini: 1, goal: ac.dd + 100,
    balance: ac.start, peak: ac.start, sodBalance: ac.start, fullUnlocked: false,
    ...structuredClone(fields), exitPreset: 'custom', planPreset: pr.id,
  }
}
/** The plan's current values for the preset fields (what SAVE stores). */
export function presetFieldsOf(p: Plan): PresetFields {
  return Object.fromEntries(PRESET_FIELDS.map(k => [k, structuredClone(p[k])])) as unknown as PresetFields
}

/** The same account and sizing with another exit preset (for the comparison window). */
export function withExits(p: Plan, r: number[]): Plan { return { ...p, r, exitPreset: 'custom', qtyAuto: true } }

// ── Monte Carlo: trades until the goal, or until the trailing threshold is hit ──
/** stall = out of room: the risk left is too small for your minimum stop on 1 contract */
export interface SimPath { eq: number[]; thr: number[]; end: 'goal' | 'bust' | 'stall' }
export interface SimResult {
  runs: number; goal: number; bust: number; stall: number
  pGoal: number; pBust: number; pStall: number
  tradesMed: number; tradesP10: number; tradesP90: number
  daysMed: number; daysP10: number; daysP90: number
  paths: SimPath[]
  goalBalance: number; startThreshold: number; lock: number
}

function mulberry32(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const q = (xs: number[], f: number) => (xs.length ? xs[Math.min(xs.length - 1, Math.floor(f * xs.length))] : NaN)

export function simulate(p: Plan, runs = p.simRuns, keepPaths = 40, seed = 20261207, maxTrades = 400): SimResult {
  const rnd = mulberry32(seed)
  const a0 = accountState(p)
  // fixed-$ risk sizes the same every trade: compute the outcomes once
  const fixed = p.riskMode === 'fixed' ? outcomes(p, size(p, a0.buffer)) : null
  const cache = new Map<number, Outcome[]>()
  const outAt = (buffer: number) => {
    if (fixed) return fixed
    const k = Math.round(buffer)
    let o = cache.get(k)
    if (!o) { o = outcomes(p, size(p, k)); cache.set(k, o) }
    return o
  }
  const tradesDone: number[] = [], daysDone: number[] = []
  const paths: SimPath[] = []
  let goal = 0, bust = 0, stall = 0
  for (let r = 0; r < runs; r++) {
    let bal = p.balance, peak = Math.max(p.peak, p.start, p.balance)
    let thr = Math.min(peak - p.dd, a0.lock)
    let trades = 0, day = 1, tDay = 0, lDay = 0, pnlDay = 0
    const keep = r < keepPaths
    const eq = keep ? [bal] : [], th = keep ? [thr] : []
    let end: SimPath['end'] = 'stall'
    while (trades < maxTrades) {
      if (bal >= a0.goalBalance) { end = 'goal'; break }
      if (bal <= thr) { end = 'bust'; break }
      const o = outAt(bal - thr)
      if (!o.length) { end = 'stall'; break }
      let x = rnd(), pick = o[o.length - 1]
      for (const oc of o) { if (x < oc.prob) { pick = oc; break } x -= oc.prob }
      peak = Math.max(peak, bal + pick.peakGain)
      thr = Math.min(peak - p.dd, a0.lock)
      bal += pick.pnl
      trades++; tDay++; pnlDay += pick.pnl
      if (pick.pnl < 0) lDay++
      if (keep) { eq.push(bal); th.push(thr) }
      if (tDay >= p.maxTradesDay || lDay >= p.maxLossesDay || (p.dayProfitStop > 0 && pnlDay >= p.dayProfitStop)) {
        day++; tDay = 0; lDay = 0; pnlDay = 0
      }
    }
    if (end === 'stall' && bal <= thr) end = 'bust'
    if (end === 'goal') { goal++; tradesDone.push(trades); daysDone.push(tDay === 0 ? day - 1 : day) }
    else if (end === 'bust') bust++
    else stall++
    if (keep) paths.push({ eq, thr: th, end })
  }
  tradesDone.sort((x, y) => x - y); daysDone.sort((x, y) => x - y)
  return {
    runs, goal, bust, stall, pGoal: goal / runs, pBust: bust / runs, pStall: stall / runs,
    tradesMed: q(tradesDone, 0.5), tradesP10: q(tradesDone, 0.1), tradesP90: q(tradesDone, 0.9),
    daysMed: q(daysDone, 0.5), daysP10: q(daysDone, 0.1), daysP90: q(daysDone, 0.9),
    paths, goalBalance: a0.goalBalance, startThreshold: a0.threshold, lock: a0.lock,
  }
}
