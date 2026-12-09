import type { ComponentType } from 'react'
import type { WindowConfig, WindowType } from '../types'
import { QuickStartWindow } from './quick/QuickStartWindow'
import { AccountWindow } from './account/AccountWindow'
import { ExitsWindow } from './exits/ExitsWindow'
import { LadderWindow } from './ladder/LadderWindow'
import { OutcomesWindow } from './outcomes/OutcomesWindow'
import { CompareWindow } from './compare/CompareWindow'
import { SimWindow } from './sim/SimWindow'
import { RulesWindow } from './rules/RulesWindow'
import { PresetsWindow } from './presets/PresetsWindow'

export interface WindowDef {
  title: string
  icon: string
  component: ComponentType<{ win: WindowConfig }>
  settings?: ComponentType<{ win: WindowConfig; onChange(patch: Partial<WindowConfig>): void }>
  useSubtitle?(win: WindowConfig): string | undefined
  help?: string
}

export const WINDOW_REGISTRY: Record<WindowType, WindowDef> = {
  quick: { title: 'Quick Start', icon: '▶', component: QuickStartWindow,
    help: 'The everyday screen. 1 pick the account, 2 type your balance now and your highest balance (open profit counts), 3 type the entry price and pick LONG or SHORT, 4 read the card: GO / CHECK / NO, contracts, stop and target prices with the math. Everything here is shared with the other windows.' },
  account: { title: 'Account and Risk', icon: '⛨', component: AccountWindow,
    help: 'Start here. Pick the Apex Legacy account, enter the balance and your highest balance (open profit counts), then the risk per trade (% of the buffer or a fixed $) and the contracts or the stop. Every other window follows these numbers.' },
  exits: { title: 'Exit Plan', icon: '⤴', component: ExitsWindow,
    help: 'How you take profit: targets in R (1R = your stop distance), the breakeven move after T1, and your odds of reaching each target. Odds are your own estimate until you have a trade log.' },
  ladder: { title: 'Scale-Out Ladder', icon: '☰', component: LadderWindow,
    help: 'The trade on one screen: stop and each target in points, ticks, price (when an entry is entered) and dollars, with the math.' },
  outcomes: { title: 'Outcomes and Expectancy', icon: '◎', component: OutcomesWindow,
    help: 'Every way the trade can end, its chance, its P/L and what it does to your trailing-drawdown buffer. Then the average per trade, the T1 hit rate you need to break even, and trades to the goal.' },
  compare: { title: 'Plan Comparison', icon: '▦', component: CompareWindow,
    help: 'Conservative, Balanced and Aggressive targets (and yours) side by side with the same account, risk and odds.' },
  sim: { title: 'Path to Goal (Simulation)', icon: '⇗', component: SimWindow,
    help: 'Thousands of simulated accounts trade this plan until they reach the goal, breach the trailing threshold, or run out of room. Shows the chance of each and how many trades and days it takes.' },
  presets: { title: 'Plan Presets', icon: '\u2605', component: PresetsWindow,
    help: 'Safe / Standard / Fast plans for the 25K, 50K, 250K and 300K Legacy PAs, picked by Monte Carlo. USE loads one, change it in the other windows, SAVE MY CHANGES keeps your version (this browser), RESTORE DEFAULT goes back to the tested plan. Update them as your trade stats come in.' },
  rules: { title: 'Apex Legacy Rule Check', icon: '✓', component: RulesWindow,
    help: 'Checks the plan against the Apex Legacy PA rules: half / full contract limit (micros 1:1), 30% open-loss rule, 5:1 stop-to-target cap, losses before breach, daily loss and the 30% consistency rule for payouts.' },
}

export const WINDOW_SIZES: Record<WindowType, { minW?: number; minH?: number; maxH?: number }> = {
  quick: { minW: 300, minH: 220 },
  account: { minW: 280, minH: 200 },
  exits: { minW: 300, minH: 200 },
  ladder: { minW: 420, minH: 140 },
  outcomes: { minW: 420, minH: 160 },
  compare: { minW: 460, minH: 140 },
  sim: { minW: 420, minH: 260 },
  rules: { minW: 280, minH: 140 },
  presets: { minW: 340, minH: 200 },
}

export const WINDOW_ORDER: WindowType[] = ['quick', 'presets', 'account', 'exits', 'ladder', 'outcomes', 'compare', 'sim', 'rules']
