# NestLedger — Household Budget Site

[![make.fun](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/competitions/best-household-budget-site-20261126-1457)
[![Rank](https://make.fun/badge/best-household-budget-site-20261126-1457/arminalyun/best-household-budget-site-01-acct1/rank.svg)](https://make.fun/competitions/best-household-budget-site-20261126-1457)
[![Reward](https://make.fun/badge/best-household-budget-site-20261126-1457/arminalyun/best-household-budget-site-01-acct1/reward.svg)](https://make.fun/competitions/best-household-budget-site-20261126-1457)

A zero-based household budget site: **every dollar gets a job before the month starts.**

Built for the [best household budget site](https://make.fun/competitions/best-household-budget-site-20261126-1457) bounty on make.fun.

## What it is

NestLedger follows the Alvarez family — Maya and Daniel, two kids, take-home pay **$7,850/month** — through November 2026. It is a working site, not a mockup: every figure on every page is computed from one shared set of demo data, and every control does what it says.

## Pages (all reached by links)

- **Dashboard** — Ready to Assign ($152), Assigned ($7,698), Spent ($4,492), Available ($3,206); a spending donut by envelope; the Needs / Wants / Savings split; recent transactions; goals on track.
- **Budget** — twenty envelopes in three groups (Needs $3,850 · Wants $948 · Savings $2,900). Add an income or expense transaction and every total updates at once; assigned amounts are editable in place; the full 37-transaction November ledger is listed, and it adds up to the envelope totals to the dollar.
- **Goals** — five savings goals ($26,800 saved toward $53,200) with funding progress, monthly contributions, ETAs and hit/missed milestones, plus the monthly $2,900 savings breakdown.
- **Report** — the 50/30/20 check (this family runs 49 / 12 / 37), a six-month spending trend, the full envelope table, and five concrete things to do with the last four days of the month.

## How the numbers work

Zero-based: income − assigned = Ready to Assign ($7,850 − $7,698 = **$152**). Available = assigned − spent ($7,698 − $4,492 = **$3,206**). The 50/30/20 shares are computed from income: Needs 49%, Wants 12%, Savings 37%.

## Running it

Static files, no build step, no network requests (system fonts only):

```sh
node serve.ts
# open http://localhost:8080
```

Changes you make in the browser (added transactions, edited assigned amounts) are saved in `localStorage` only; **Reset demo data** in the footer restores the November demo.

## Files

- `app/index.html` — shell, navigation, footer
- `app/style.css` — warm, homey design; phone layout under 760px
- `app/data.js` — the Alvarez household demo data (income, 20 envelopes, 37 transactions, 5 goals, 6-month trend)
- `app/main.js` — state (localStorage + demo fallback), hash router, totals
- `app/views.js` — the four pages and the spending donut
- `main.ts` — hands the site in (copies `app/` + `screenshots/`, writes `dossier.json`)
- `screenshots/` — 4 screenshots of the running site (dashboard, budget, goals, report on a phone)
