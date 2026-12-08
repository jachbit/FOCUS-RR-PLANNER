# FOCUS-RR-PLANNER - project rules (extends the global CLAUDE.md)

- Static Vite/React/zustand page (window shell cloned from FOCUS-FUTURES-EDGE dashboard). No server, no credentials: GitHub Pages-ready from `docs\` (vite outDir, base './').
- Port 8142 (start.bat serves docs\ with python http.server; `npm run dev` also uses 8142).
- All math lives in `src/lib/engine.ts` (pure, ASCII strings, every value has its worked math). `npm test` runs `scripts/verify_engine.ts` (white-paper numbers + Apex Legacy rules). Run it after every engine change.
- Apex Legacy rules: micros count 1:1 against the contract limit (Apex Legacy Evaluation Rules page, checked 2026-12-07; the user's accounts are ALL Legacy). Half size until an EOD balance closes above start + DD + $100. Threshold trails peak unrealized equity, stops at start + $100. Source sheet: FOCUS-APEX-LEGACY-RULES (kept separate on purpose; link later).
- PDF: `src/lib/pdf.ts`, jsPDF + autotable (applyPlugin; the UMD default export breaks in the bundle). Latin-1 only: every string through L1(). White page, light-grey section bands, navy text/left bar, 3-line footer, timestamped name.
- Bump `APP_VERSION` in `src/lib/version.ts` on every change; rebuild (`npm run build`) so docs\ matches src\.
- Cheat sheet: `guide/generate_cheatsheet.py` (from _TEMPLATES cheat sheet template; must print "Total pages: 1"; APP_VERSION there matches src/lib/version.ts; worked numbers are the starting plan - re-check if defaults change). Timestamped output stays in guide\; it also copies a fixed-name FOCUS_RR_Planner_CheatSheet.pdf to public\ (the page's Cheat Sheet button), which the build puts in docs\ - regenerate the cheat sheet BEFORE npm run build.
- Quick Start window: GO / CHECK / NO from the rule checks; the 'trail' and 'cons' warnings are notes only and never block GO.
- Storage keys: frr-plan-v1, frr-layout-v2 (v1 before Quick Start), frr-theme; pop-out channel frr-popout-<port>.
- GitHub: own public repo jachbit/FOCUS-RR-PLANNER (nested .git in this folder, branch main); Pages = main /docs -> https://jachbit.github.io/FOCUS-RR-PLANNER/ . GoatCounter (jachbit-fftp) counts only on jachbit.github.io. Listed in FOCUS-Projects.
