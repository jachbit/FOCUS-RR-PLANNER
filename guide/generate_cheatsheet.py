"""
F.O.C.U.S.(c) RR Planner - 1-page cheat sheet | Jachbit 2026
Built from _TEMPLATES/jachbit_cheatsheet_template.py (v1.0). Run: python generate_cheatsheet.py (or make_cheatsheet.bat).
Must print "Total pages: 1". Worked numbers match src/lib/engine.ts for the starting plan
(25K Legacy, 10% of a $1,500 buffer, 2 MNQ, Balanced 1.5/2.5/4R, $1.30 fees) - re-check them if the defaults change.
"""

from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
    HRFlowable, KeepTogether
)
from datetime import datetime
import os

# ── Brand Colors — orange intentionally NOT used for any fill/rule in this template ──
NAVY       = colors.Color(0.0,   0.168627, 0.360784)    # rgb(0, 43, 92)
DARK_GREY  = colors.Color(0.266667, 0.266667, 0.266667) # rgb(68, 68, 68)
BLACK      = colors.black
WHITE      = colors.white
LIGHT_GREY = colors.Color(0.94, 0.94, 0.94)   # table header bg only
MID_GREY   = colors.Color(0.82, 0.82, 0.82)   # rule lines — header, footer, section box, tables
ROW_ALT    = colors.Color(0.97, 0.97, 0.97)   # table row alt — very subtle
GREEN_DARK = colors.Color(0.05, 0.38, 0.15)   # data highlight only (e.g. "good" values)
AMBER_DARK = colors.Color(0.50, 0.28, 0.02)   # data highlight only (e.g. "caution" values)
RED_DARK   = colors.Color(0.55, 0.10, 0.02)   # data highlight only (e.g. "bad" values)

# ── Page Geometry — tight margins, designed to hold everything on 1 page ──────────────
PAGE_W, PAGE_H = letter
MARGIN_L = MARGIN_R = 40.0
MARGIN_T = 40.0
MARGIN_B = 50.0
FOOTER_H = 32.0   # footer band height — must be tall enough for all 3 footer lines
CONTENT_W = PAGE_W - MARGIN_L - MARGIN_R

# ── Style Factory ─────────────────────────────────────────────────────────────
def S(name, **kw):
    d = dict(fontName="Helvetica", fontSize=7.5, leading=10.5,
             textColor=BLACK, spaceAfter=0, spaceBefore=0)
    d.update(kw)
    return ParagraphStyle(name, **d)

CTIT_S = S("ct", fontName="Helvetica-Bold", fontSize=16, textColor=NAVY, leading=20, alignment=TA_CENTER)
CSUB_S = S("cs", fontSize=8.5, textColor=NAVY, leading=11, alignment=TA_CENTER)
DISC_S = S("ds", fontName="Helvetica-Oblique", fontSize=6.5, textColor=DARK_GREY, leading=9, alignment=TA_CENTER)
SEC_S  = S("sc", fontName="Helvetica-Bold", fontSize=8, textColor=NAVY, leading=10)
BODY_S = S("bd", fontSize=7.5, textColor=BLACK, leading=10.5)
BUL_S  = S("bl", fontSize=7.5, textColor=BLACK, leading=10.5, leftIndent=8)
TH_S   = S("th", fontName="Helvetica-Bold", fontSize=6.8, textColor=NAVY, leading=9, alignment=TA_CENTER)
TD_S   = S("td", fontSize=6.8, textColor=BLACK, leading=9, alignment=TA_CENTER)
TD_L   = S("tl", fontSize=6.8, textColor=BLACK, leading=9, alignment=TA_LEFT)
TD_B   = S("tb", fontName="Helvetica-Bold", fontSize=6.8, textColor=NAVY, leading=9, alignment=TA_LEFT)
TD_G   = S("tg", fontName="Helvetica-Bold", fontSize=6.8, textColor=GREEN_DARK, leading=9, alignment=TA_LEFT)
TD_A   = S("ta", fontName="Helvetica-Bold", fontSize=6.8, textColor=AMBER_DARK, leading=9, alignment=TA_LEFT)
TD_R   = S("tr", fontName="Helvetica-Bold", fontSize=6.8, textColor=RED_DARK,   leading=9, alignment=TA_LEFT)

DATE_STR = datetime.now().strftime("%Y-%m-%d")
NOW_STR  = datetime.now().strftime("%Y-%m-%d %H:%M")

APP_VERSION = "1.3.1"   # keep in step with src/lib/version.ts
PROJECT_TITLE = f"F.O.C.U.S.© — RR Planner v{APP_VERSION}  ·  Cheat Sheet"

# ── Page count verification — MUST print "Total pages: 1" after build() ───────────────
_page_count = {"n": 0}

# ── Page Header / Footer — thin rule lines only, no fills, no orange ──────────────────
def on_page(canvas, doc):
    _page_count["n"] += 1
    canvas.saveState()

    # Header: navy bold title, grey date, thin MID_GREY rule below — no fills
    canvas.setFillColor(NAVY)
    canvas.setFont("Helvetica-Bold", 8)
    canvas.drawString(MARGIN_L, PAGE_H - 17, PROJECT_TITLE)
    canvas.setFont("Helvetica", 7)
    canvas.setFillColor(DARK_GREY)
    canvas.drawRightString(PAGE_W - MARGIN_R, PAGE_H - 17, f"Jachbit 2026  |  {DATE_STR}")
    canvas.setStrokeColor(MID_GREY)
    canvas.setLineWidth(0.5)
    canvas.line(MARGIN_L, PAGE_H - 21, PAGE_W - MARGIN_R, PAGE_H - 21)

    # Footer: thin MID_GREY rule, then 3 lines — label+page, Bible verses, copyright
    canvas.setStrokeColor(MID_GREY)
    canvas.setLineWidth(0.4)
    canvas.line(MARGIN_L, FOOTER_H, PAGE_W - MARGIN_R, FOOTER_H)

    canvas.setFillColor(DARK_GREY)
    canvas.setFont("Helvetica", 6)
    canvas.drawCentredString(PAGE_W / 2, 23, "F.O.C.U.S.©  |  For personal research only — not financial advice.")
    canvas.setFillColor(NAVY)
    canvas.setFont("Helvetica-Bold", 6)
    canvas.drawRightString(PAGE_W - MARGIN_R, 23, f"Page {doc.page}")

    canvas.setFillColor(BLACK)
    canvas.setFont("Helvetica-Bold", 5.5)
    canvas.drawCentredString(PAGE_W / 2, 13,
        "John 3:16 | 1 John 3:16 | Matt 6:33 | Jer 33:3 | Prov 3:5-6 | Prov 27:17")

    canvas.setFillColor(DARK_GREY)
    canvas.setFont("Helvetica", 5)
    canvas.drawCentredString(PAGE_W / 2, 4,
        "© 2026 Jachbit. All rights reserved. May not be copied or shared without express written consent.  linktr.ee/jachbit")

    canvas.restoreState()

# ── Reusable Helpers ──────────────────────────────────────────────────────────
def sp(n=4):
    """Vertical spacer."""
    return Spacer(1, n)

def section_bar(text):
    """
    Section header (rule locked 2026-08-04) — 1-cell Table: LIGHT_GREY band, NAVY bold text,
    NAVY left bar (3pt) + NAVY underline (0.8pt), 0.4pt MID_GREY box. No orange, no accent fill.
    """
    t = Table([[Paragraph(text, SEC_S)]], colWidths=[CONTENT_W])
    t.setStyle(TableStyle([
        ("BACKGROUND",    (0,0), (-1,-1), LIGHT_GREY),
        ("LINEBEFORE",    (0,0), (0,0),   3, NAVY),
        ("LINEBELOW",     (0,0), (-1,-1), 0.8, NAVY),
        ("BOX",           (0,0), (-1,-1), 0.4, MID_GREY),
        ("TOPPADDING",    (0,0), (-1,-1), 2),
        ("BOTTOMPADDING", (0,0), (-1,-1), 2),
        ("LEFTPADDING",   (0,0), (-1,-1), 6),
    ]))
    return t

def grey_rule():
    """Thin grey divider rule — use between major blocks."""
    return HRFlowable(width=CONTENT_W, thickness=0.6, color=MID_GREY, spaceAfter=4, spaceBefore=2)

def std_table(data, col_w, has_header=True):
    """
    Standard compact table: LIGHT_GREY header row (navy text), alternating white/ROW_ALT,
    MID_GREY grid lines and header-underline. No orange anywhere.
    """
    base = [
        ("TOPPADDING",    (0,0), (-1,-1), 2.5),
        ("BOTTOMPADDING", (0,0), (-1,-1), 2.5),
        ("LEFTPADDING",   (0,0), (-1,-1), 4),
        ("RIGHTPADDING",  (0,0), (-1,-1), 4),
        ("VALIGN",        (0,0), (-1,-1), "MIDDLE"),
        ("ROWBACKGROUNDS",(0,1), (-1,-1), [WHITE, ROW_ALT]),
        ("GRID",          (0,0), (-1,-1), 0.3, MID_GREY),
        ("BOX",           (0,0), (-1,-1), 0.6, MID_GREY),
    ]
    if has_header:
        base += [
            ("BACKGROUND", (0,0), (-1,0), LIGHT_GREY),
            ("LINEBELOW",  (0,0), (-1,0), 0.5, MID_GREY),
        ]
    t = Table(data, colWidths=col_w)
    t.setStyle(TableStyle(base))
    return t

def bullet(text):
    return Paragraph(f"•  {text}", BUL_S)

# ── Build Function ────────────────────────────────────────────────────────────
from pdf_superseded import retire_older


def P(t, st=None):
    return Paragraph(t, st or TD_L)


def table(rows, widths, header=True):
    data = [[P(c, TH_S) for c in rows[0]]] + [[P(c) for c in r] for r in rows[1:]] if header else [[P(c) for c in r] for r in rows]
    t = std_table(data, [CONTENT_W * w for w in widths], has_header=header)
    t.setStyle(TableStyle([("TOPPADDING", (0, 0), (-1, -1), 1.6), ("BOTTOMPADDING", (0, 0), (-1, -1), 1.6)]))
    return t


def build():
    ts = datetime.now().strftime("%Y%m%d_%H%M%S")
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), f"FOCUS_RR_Planner_CheatSheet_{ts}.pdf")
    doc = SimpleDocTemplate(out, pagesize=letter, leftMargin=MARGIN_L, rightMargin=MARGIN_R,
                            topMargin=MARGIN_T, bottomMargin=MARGIN_B,
                            title="F.O.C.U.S.© — RR Planner Cheat Sheet", author="Jachbit 2026")
    st = []
    st.append(sp(2))
    st.append(Paragraph("F.O.C.U.S.©", CSUB_S))
    st.append(Paragraph("RR Planner  ·  Cheat Sheet", CTIT_S))
    st.append(Paragraph(f"{NOW_STR}  ·  Jachbit 2026  ·  v{APP_VERSION}  ·  Futures risk-to-reward planner for Apex Legacy PA accounts  ·  "
                        "For personal research only, not financial advice", DISC_S))
    st.append(sp(3))
    st.append(grey_rule())

    st.append(section_bar("EVERY DAY: THE QUICK START WINDOW (4 STEPS)"))
    st.append(sp(3))
    st.append(table([
        ["Step", "Do this", "Why"],
        ["1  Account", "Click 25K / 50K / 250K / 300K (once).", "Sets start, drawdown, contract limit and the $1,600-type goal (drawdown + $100)."],
        ["2  Balances", "Type <b>Balance now</b> and <b>Highest balance</b> (open profit counts).", "Apex trails the drawdown from your highest balance: this sets the threshold and the buffer."],
        ["3  Entry + side", "Type the entry price, click LONG or SHORT; pick Conservative / Balanced / Aggressive.", "Turns points into the stop and target prices to put in your NT8 bracket."],
        ["4  Read the card", "<b>GO</b> (green) = take it at this size. <b>CHECK</b> (amber) = read the warning. <b>NO</b> (red) = not at this size.", "Contracts, stop, T1 / T2 / runner in pts, price and $, with the math under each."],
    ], [0.13, 0.44, 0.43]))
    st.append(sp(2))

    st.append(section_bar("THE WINDOWS  (+ Add Window brings back any you close; Reset layout puts them back)"))
    st.append(sp(3))
    st.append(table([
        ["Window", "Use it for", "When"],
        ["Quick Start", "Balance, entry, side, plan in; GO / CHECK / NO, contracts, stop and target prices out.", "Every trade"],
        ["Plan Presets", "Safe / Standard / Fast per account: <b>USE</b>, change, <b>SAVE MY CHANGES</b> or <b>SAVE AS NEW</b> (own name; also in Account); <b>DUPLICATE</b>, <b>RENAME</b>, <b>DELETE</b>; <b>EXPORT</b> / <b>IMPORT</b> .json.", "Pick a plan; after new stats"],
        ["Account and Risk", "Start-of-day balance, risk (% of buffer or fixed $), contracts or stop first, smallest stop, fees, day rules.", "Once a day"],
        ["Exit Plan", "Targets in R (1R = stop distance), breakeven after T1, odds: <b>from my edge</b> (model) or <b>my own odds</b>.", "When you change the plan"],
        ["Scale-Out Ladder", "Stop and each target in points, ticks, price and $.", "Every trade"],
        ["Outcomes", "Each way the trade ends: chance, P/L, buffer change; average per trade, T1 rate to break even.", "Testing a plan"],
        ["Plan Comparison", "Conservative vs Balanced vs Aggressive with the same account, risk and odds.", "Testing a plan"],
        ["Path to Goal", "5,000 simulated accounts: % reaching the goal, breaching, running out of room; trades and days.", "Testing a plan"],
        ["Apex Legacy Rule Check", "Contract limit, 30% open loss, 5:1, losses to breach, daily cutoff, 30% consistency. PDF Plan (top bar) prints it all.", "Every trade (via the card)"],
    ], [0.2, 0.6, 0.2]))
    st.append(sp(2))

    st.append(section_bar("THE MATH - WORKED EXAMPLE (25K LEGACY, 2 MNQ, BALANCED 1.5 / 2.5 / 4R)"))
    st.append(sp(3))
    st.append(table([
        ["Value", "Formula", "Example"],
        ["Threshold", "highest balance - drawdown (stops at start + $100)", "$25,000 - $1,500 = <b>$23,500</b>"],
        ["Buffer", "balance - threshold", "$25,000 - $23,500 = <b>$1,500</b>"],
        ["Risk", "risk % x buffer  (or your fixed $)", "10% x $1,500 = <b>$150</b>"],
        ["Stop (contracts first)", "risk / (contracts x $ per point), down to the tick", "$150 / (2 x $2) = <b>37.5 pts</b>"],
        ["Targets", "R x stop pts x $ per point x contracts at that target", "T1 1.5 x 37.5 = 56.25 pts = $112.50; Runner 4 x 37.5 = 150 pts = $300"],
        ["Loss if stopped", "contracts x stop x $/pt + fees", "2 x 37.5 x $2 + 2 x $1.30 = <b>$152.60</b>"],
        ["Full win", "all targets - fees", "$112.50 + $300 - $2.60 = <b>$409.90</b>  (1 : 2.69)"],
        ["Average per trade", "sum of (chance x P/L) over every way the trade ends", "50% x -$153 + 37% x $110 + 14% x $410 = <b>+$19</b>"],
    ], [0.19, 0.43, 0.38]))
    st.append(sp(2))

    st.append(section_bar("PLAN PRESETS  (Monte Carlo, edge 55%, goal = drawdown + $100; risk / size / targets: reach goal %, median trades)"))
    st.append(sp(3))
    st.append(table([
        ["Account", "Safe (5% of DD)", "Standard", "Fast (15% of DD)"],
        ["25K", "$75, 2 MNQ, T1 2R + runner 6.5R: <b>96%</b>, 51", "$150, 2 MNQ, T1 1R + runner 5.5R: <b>81%</b>, 32", "none: no faster than Standard"],
        ["50K", "$125, 2 MNQ, 2R + 6.5R: <b>96%</b>, 48", "$250, 3 MNQ, 1 / 1.5 / 4.5R: <b>79%</b>, 40", "$375, 4 MNQ, 1.5 / 3 / 6R: <b>70%</b>, 14"],
        ["250K", "$325, 3 MNQ, 2 / 3.5 / 6.5R: <b>96%</b>, 49", "$488 (7.5%), 6 MNQ, 1 / 2.5 / 5.5R: <b>89%</b>, 50", "$975, 2 NQ, 0.5R + runner 5R: <b>75%</b>, 28"],
        ["300K", "$375, 4 MNQ, 2 / 3.5 / 6.5R: <b>96%</b>, 55", "$563 (7.5%), 6 MNQ, 1 / 2.5 / 5.5R: <b>89%</b>, 50", "$1,125, 2 NQ, 0.5R + runner 5R: <b>75%</b>, 28"],
    ], [0.1, 0.3, 0.32, 0.28]))
    st.append(bullet("<b>Edge</b> = how often price reaches +1R before your 1R stop. The model gives each target its own odds: up a before down b = "
                     "(e^kb - 1) / (e^kb - e^-ka). <b>At 50% no plan passes over ~40%</b>: targets cannot make an edge."))
    st.append(bullet("<b>Update presets:</b> USE one, set the edge (or My own odds from the Trade Logger MFE), SAVE AS NEW with a name and note (the tested preset stays). EXPORT after each update: presets live in this browser only. "
                     "<b>Bad stretch:</b> edge 50-52%. <b>Drawdown test:</b> balance $24,300 / highest $25,000 = $800 buffer: size shrinks with it."))
    st.append(sp(2))

    st.append(section_bar("APEX LEGACY PA RULES IT CHECKS  (help center, checked 2026-11-28; micros 2026-12-07)"))
    st.append(sp(3))
    st.append(table([
        ["Rule", "25K example", "Card shows"],
        ["Half size until an EOD balance closes above the safety net; micros count 1:1", "2 NQ or 2 MNQ; 4 after $26,600", "NO if over"],
        ["Open loss max 30% of start-of-day profit (of the drawdown while profit is lower)", "30% x $1,500 = $450", "NO if stop $ is over"],
        ["Stop no more than 5x the first target", "37.5 / 56.25 = 0.67 : 1", "NO if over 5 : 1"],
        ["30% consistency (payouts): no day over 30% of the profit since the last payout", "30% x $1,600 = $480 a day", "CHECK if your day can pass it"],
    ], [0.52, 0.3, 0.18]))
    st.append(sp(2))

    doc.build(st, onFirstPage=on_page, onLaterPages=on_page)
    print(f"PDF generated: {out}")
    print(f"Total pages: {_page_count['n']}")
    if _page_count["n"] != 1:
        print("WARNING: cheat sheet must be exactly 1 page - trim content and re-run.")
    moved = retire_older(out)
    if moved:
        print("Moved to 'superceded PDF':", ", ".join(moved))
    # fixed-name copy for the web page's Cheat Sheet button (public\ -> docs\ on npm run build)
    import shutil
    web = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "FOCUS_RR_Planner_CheatSheet.pdf")
    shutil.copyfile(out, web)
    print(f"Web copy: {web}")
    return out


if __name__ == "__main__":
    build()
