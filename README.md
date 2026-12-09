# F.O.C.U.S.© RR Planner

Futures risk-to-reward trade planner for **Apex Legacy PA** accounts. Jachbit 2026.

**Live page:** https://jachbit.github.io/FOCUS-RR-PLANNER/ (the **Cheat Sheet** button on the page opens the 1-page guide).

Pick the account, the risk per trade (% of the trailing-drawdown buffer or a fixed $), the contracts or the stop,
and a scale-out plan (T1 / T2 / runner in R). The page shows every number with its math:

- **Plan Presets** (v1.2.0): Safe / Standard / Fast plans for the 25K, 50K, 250K and 300K Legacy PAs, picked by a Monte Carlo sweep
  (17,568 plans x 1,000 runs, edge 50 / 55 / 60%). **USE** loads one, change it in the other windows, **SAVE MY CHANGES** keeps your
  version in this browser (with a note), **RESTORE DEFAULT** brings back the tested plan. Also a Safe / Standard / Fast picker in Account and Risk.
  v1.3.0: **DUPLICATE** a preset or **SAVE AS NEW** to keep the original and save your version under your own name (RENAME, DELETE);
  your presets also show in the Account and Risk picker, which has its own **SAVE AS NEW** button (v1.3.1). **EXPORT** saves every preset to `FOCUS_RR_Planner_Presets_YYYYMMDD_HHMMSS.json`
  and **IMPORT** loads one back (same name = replaced): a backup, or a way to move presets to another browser or a trading partner.
- **Quick Start** (the everyday screen): account, balance now, highest balance, entry, LONG / SHORT, plan -> a GO / CHECK / NO card with contracts, stop and target prices.
- **Account and Risk**: safety net, trailing threshold, buffer, goal left, half / full contract limit (micros 1:1).
- **Exit Plan**: Conservative 1/2/3R, Balanced 1.5/2.5/4R, Aggressive 2/3/5R or your own; breakeven after T1; odds **from my edge** (model: each target gets its own odds from one number, the chance of +1R before -1R) or **my own odds** from a trade log.
- **Scale-Out Ladder**: stop and targets in points, ticks, price and $.
- **Outcomes and Expectancy**: every way the trade ends, its chance, P/L and what it does to the trailing buffer; average per trade; T1 hit rate to break even; trades to goal.
- **Plan Comparison**: the three presets side by side.
- **Path to Goal**: Monte Carlo of thousands of accounts trading the plan until goal, breach or out of room.
- **Apex Legacy Rule Check**: contract limit, 30% open-loss, 5:1, losses to breach, daily cutoff, 30% consistency.
- **PDF Plan**: one F.O.C.U.S. plan sheet (`FOCUS_RR_PLANNER_<SYM>_<ACCOUNT>_<YYYYMMDD_HHMMSS>.pdf`).

Static page: no server, no credentials. The plan is saved in your browser only.

## Cheat sheet
- 1-page PDF: `guide\make_cheatsheet.bat` (also copies `public\FOCUS_RR_Planner_CheatSheet.pdf` for the page; then `npm run build`) (or `python guide\generate_cheatsheet.py`) -> `guide\FOCUS_RR_Planner_CheatSheet_<timestamp>.pdf`; older copies move to `guide\superceded PDF`.

## Run
- `start.bat` -> http://localhost:8142 (builds on first run).
- Develop: `npm run dev` (port 8142). Build: `npm run build` (writes `docs\`). Engine tests: `npm test`.
- GitHub Pages: publish the repo with Pages set to the `/docs` folder of `main`.

Trading is risky. Personal research only, not financial advice. Apex rules were checked on Apex's help center
(2026-11-28; micros 2026-12-07) and can change.

Window shell adapted from Edge Scanner dashboard-v2 (MIT, see LICENSE-edge-scanner.txt / NOTICE-edge-scanner.txt) via F.O.C.U.S. Futures Edge.

© 2026 Jachbit. All rights reserved. linktr.ee/jachbit
