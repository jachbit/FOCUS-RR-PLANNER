// Checks the engine against the white paper ("3 MNQ", $150 risk) and the Apex Legacy rules.
// Run: npm test   (node --experimental-strip-types scripts/verify_engine.ts)
import { DEFAULT_PLAN, PLAN_PRESETS, applyPreset, evaluate, modelOdds, presetFieldsOf, reachChain, simulate, withExits, type Plan } from '../src/lib/engine.ts'

let fails = 0
const eq = (name: string, got: number, want: number, tol = 1e-6) => {
  const ok = Math.abs(got - want) <= tol
  if (!ok) fails++
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}: ${got}${ok ? '' : ` (want ${want})`}`)
}
const is = (name: string, ok: boolean) => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`) }

// White paper: $150 fixed, 3 MNQ, no fees, full size (paper ignores the half-size rule)
const paper: Plan = { ...DEFAULT_PLAN, riskMode: 'fixed', riskFixed: 150, sizeMode: 'contracts', contracts: 3, fees: { MNQ: 0 }, fullUnlocked: true }
const paperWins: Record<string, [number[], number[], number, number]> = {
  conservative: [[1, 2, 3], [25, 50, 75], 300, 5.333],
  balanced: [[1.5, 2.5, 4], [37.5, 62.5, 100], 400, 4],
  aggressive: [[2, 3, 5], [50, 75, 125], 500, 3.2],
}
for (const [k, [r, pts, full, wins]] of Object.entries(paperWins)) {
  const res = evaluate(withExits(paper, r))
  eq(`${k} stop pts`, res.s.stopPts, 25)
  pts.forEach((x, i) => eq(`${k} T${i + 1} pts`, res.s.legs[i].pts, x))
  eq(`${k} full win $`, res.st!.fullWin, full)
  eq(`${k} full wins to $1,600`, +res.st!.fullWinsToGoal.toFixed(3), wins)
}
// balanced: T1 then BE = $75, T1+T2 then BE = $200 (paper's "locked in $200")
const b = evaluate(withExits(paper, [1.5, 2.5, 4]))
eq('balanced T1 then BE', b.o[1].pnl, 75)
eq('balanced T1+T2 then BE', b.o[2].pnl, 200)
eq('balanced stop', b.o[0].pnl, -150)
// trailing cost: price hit T1 (+37.5 x $2 x 3 = $225 open) then 2 back to BE: buffer -$150
eq('T1 then BE peak open', b.o[1].peakGain, 225)
eq('T1 then BE buffer change', b.o[1].bufferChange, -150)
eq('full win buffer change', b.o[3].bufferChange, 0)
const probSum = b.o.reduce((t, x) => t + x.prob, 0)
eq('outcome odds add to 100%', +probSum.toFixed(9), 1)

// below the old high, a win wins back buffer: balance 24,600, high 25,000 -> buffer 1,100; full win +400 -> 1,500
const below = evaluate({ ...withExits(paper, [1.5, 2.5, 4]), balance: 24600, peak: 25000, sodBalance: 24600 })
eq('below peak: buffer', below.a.buffer, 1100)
eq('below peak: full win buffer change', below.o[3].bufferChange, 400)
eq('below peak: T1 then BE buffer change', below.o[1].bufferChange, 75)

// Apex Legacy 25K: half size = 2 contracts (micros 1:1) until unlocked
const d = evaluate(DEFAULT_PLAN)
eq('25K threshold', d.a.threshold, 23500)
eq('25K buffer', d.a.buffer, 1500)
eq('25K safety net', d.a.safetyNet, 26600)
eq('25K half-size cap MNQ', d.a.cap, 2)
eq('10% of buffer risk', d.s.riskBudget, 150)
eq('2 MNQ stop', d.s.stopPts, 37.5)
eq('2 contracts -> T1 + Runner', d.s.legs.length, 2)
eq('runner R is the last R (4R)', d.s.legs[1].r, 4)
is('3 MNQ before unlock is flagged', evaluate({ ...DEFAULT_PLAN, contracts: 3 }).c.find(c => c.key === 'cap')!.status === 'bad')
is('3 MNQ after unlock is OK', evaluate({ ...DEFAULT_PLAN, contracts: 3, fullUnlocked: true }).c.find(c => c.key === 'cap')!.status === 'ok')
// stop-first sizing: $150 / (25 pts x $2) = 3 contracts
const sf = evaluate({ ...DEFAULT_PLAN, sizeMode: 'stop', stopPts: 25 })
eq('stop 25 -> contracts', sf.s.contracts, 3)
// trailing stops at start + $100
const locked = evaluate({ ...DEFAULT_PLAN, balance: 26800, peak: 26900 })
eq('threshold locks at start + 100', locked.a.threshold, 25100)

// simulation sanity: 100% T1 / T2 / T3 -> every run reaches the goal in ceil(1600 / 400) = 4 trades
const sure = simulate({ ...paper, r: [1.5, 2.5, 4], pT1: 100, pT2: 100, pT3: 100 }, 200)
eq('sure-win sim: goal rate', sure.pGoal, 1)
eq('sure-win sim: trades', sure.tradesMed, 4)
const never = simulate({ ...paper, r: [1.5, 2.5, 4], pT1: 0 }, 200)
eq('never-win sim: bust rate', never.pBust, 1)
const real = simulate(DEFAULT_PLAN, 3000)
is(`default sim adds up (goal ${real.goal} + bust ${real.bust} + stall ${real.stall} = ${real.runs})`, real.goal + real.bust + real.stall === real.runs)
console.log(`default sim: P(goal) ${(real.pGoal * 100).toFixed(1)}%  P(bust) ${(real.pBust * 100).toFixed(1)}%  median trades ${real.tradesMed}  median days ${real.daysMed}`)

// model odds: no edge = b / (a + b) (gambler's ruin); the same edge gives a far target lower odds
const m50 = modelOdds(50, [1, 2, 3])
eq('model 50%: T1 1R before 1R stop', m50.pT1, 50, 1e-6)
eq('model 50%: T2 once T1 (1R up / 1R back)', m50.pT2, 50, 1e-6)
eq('model 50%: runner once T2 (1R up / 2R back)', m50.pT3, 200 / 3, 1e-6)
eq('model 55%: +1R before -1R is the edge', modelOdds(55, [1, 2, 3]).pT1, 55, 1e-6)
is('model 55%: T1 at 2R is reached less often than at 1R', modelOdds(55, [2, 3, 4]).pT1 < modelOdds(55, [1, 2, 3]).pT1)
is('manual odds still used when oddsMode = manual', reachChain({ ...DEFAULT_PLAN, pT1: 70 })[0].p === 0.7)

// plan presets: every one is inside the Apex rules and its simulation matches the tested numbers (+- 4 points)
for (const pr of PLAN_PRESETS) {
  const pp: Plan = { ...DEFAULT_PLAN, ...applyPreset(pr) }
  const res = evaluate(pp)
  const bad = res.c.filter(c => c.status === 'bad').map(c => c.key)
  is(`${pr.id}: no rule broken [${bad}]`, bad.length === 0 && res.s.ok)
  const want = Number(/pass (\d+)%/.exec(pr.tested)![1]) / 100
  eq(`${pr.id}: pass rate vs tested ${pr.tested.split(',')[0]}`, +simulate(pp, 3000).pGoal.toFixed(3), want, 0.04)
  is(`${pr.id}: SAVE round trip keeps every field`, JSON.stringify(presetFieldsOf({ ...pp })) === JSON.stringify(pr.fields))
}

console.log(fails ? `\n${fails} FAILED` : '\nALL PASS')
process.exit(fails ? 1 : 0)
