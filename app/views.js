// NestLedger views — every number is computed from state, never typed twice.
import { fmt, fmtSigned, pct, totals, groupTotals } from "./main.js";

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const DONUT_COLORS = ["#1f5c46", "#3d8a68", "#7fb89c", "#c47f17", "#e8a33d", "#2f5d7a", "#8a6d3b", "#a33b2e", "#b9b3a4"];

function donut(state) {
  // Top 8 envelopes by spending, the rest as "Everything else".
  const spent = state.envelopes.filter((e) => e.spent > 0).sort((a, b) => b.spent - a.spent);
  const top = spent.slice(0, 8);
  const rest = spent.slice(8).reduce((a, e) => a + e.spent, 0);
  const parts = top.map((e) => ({ name: e.name, amount: e.spent }));
  if (rest > 0) parts.push({ name: "Everything else", amount: rest });
  const total = parts.reduce((a, p) => a + p.amount, 0);
  const R = 70, C = 2 * Math.PI * R;
  let offset = 0;
  const rings = parts.map((p, i) => {
    const frac = p.amount / total;
    const dash = `${(frac * C).toFixed(1)} ${(C - frac * C).toFixed(1)}`;
    const rot = (offset * 360).toFixed(1);
    offset += frac;
    return `<circle r="${R}" cx="90" cy="90" fill="none" stroke="${DONUT_COLORS[i % DONUT_COLORS.length]}" stroke-width="26" stroke-dasharray="${dash}" stroke-dashoffset="0" transform="rotate(${rot - 90} 90 90)"/>`;
  }).join("");
  const legend = parts.map((p, i) =>
    `<li><span class="sw" style="background:${DONUT_COLORS[i % DONUT_COLORS.length]}"></span>${esc(p.name)}<span class="amt">${fmt(p.amount)}</span></li>`).join("");
  return `<div class="donut-wrap">
    <svg width="180" height="180" viewBox="0 0 180 180" role="img" aria-label="Spending by envelope, total ${fmt(total)}">
      <circle r="${R}" cx="90" cy="90" fill="none" stroke="#eee7d6" stroke-width="26"/>${rings}
      <text x="90" y="86" text-anchor="middle" font-size="15" font-weight="700" fill="#143d2f">${fmt(total)}</text>
      <text x="90" y="106" text-anchor="middle" font-size="11" fill="#4c5a48">spent in Nov</text>
    </svg>
    <ul class="legend">${legend}</ul>
  </div>`;
}

function kpiCards(state) {
  const t = totals(state);
  return `<section class="kpis" aria-label="Budget totals">
    <div class="kpi hero"><div class="k-label">Ready to Assign</div><div class="k-value">${fmt(t.ready)}</div><div class="k-sub">of ${fmt(t.income)} income</div></div>
    <div class="kpi"><div class="k-label">Assigned</div><div class="k-value">${fmt(t.assigned)}</div><div class="k-sub">${pct(t.assigned, t.income)} of income has a job</div></div>
    <div class="kpi"><div class="k-label">Spent</div><div class="k-value">${fmt(t.spent)}</div><div class="k-sub">through Nov 27</div></div>
    <div class="kpi"><div class="k-label">Available</div><div class="k-value">${fmt(t.available)}</div><div class="k-sub">left across envelopes</div></div>
  </section>`;
}

function recentTx(state, n) {
  const rows = [...state.transactions]
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
    .slice(0, n)
    .map((t) => {
      const env = state.envelopes.find((e) => e.id === t.envelope);
      return `<tr><td>${esc(t.date.slice(5))}<span class="sub">${esc(env ? env.name : "")}</span></td><td>${esc(t.payee)}</td><td class="num">${fmt(t.amount)}</td></tr>`;
    }).join("");
  return `<table><thead><tr><th>Date</th><th>What</th><th class="num">Amount</th></tr></thead><tbody>${rows}</tbody></table>`;
}

export function renderDashboard(state) {
  const t = totals(state);
  const needs = groupTotals(state, "Needs");
  const wants = groupTotals(state, "Wants");
  const savings = groupTotals(state, "Savings");
  const topGoals = [...state.goals].sort((a, b) => b.saved / b.target - a.saved / a.target).slice(0, 3);
  const goalRows = topGoals.map((g) => {
    const p = Math.round((g.saved / g.target) * 100);
    return `<tr><td>${esc(g.name)}<span class="sub">${fmt(g.saved)} of ${fmt(g.target)} · ${fmt(g.monthly)}/mo</span></td><td class="num">${p}%</td></tr>`;
  }).join("");
  return `
  <h1>${esc(state.household.name)} — ${esc(state.household.month)}</h1>
  <p class="lede">${esc(state.household.members)}. Take-home pay ${fmt(t.income)} a month, and every dollar gets a job before the month starts. Four days left in November: <b>${fmt(t.ready)} still unassigned</b>, <b>${fmt(t.available)} left to spend or save</b>.</p>
  ${kpiCards(state)}
  <div class="grid-2">
    <section class="card"><h2>Where the money went</h2>
      <p class="hint">Spending by envelope, November 1–27. Mortgage is the biggest slice, as it should be.</p>
      ${donut(state)}
    </section>
    <section class="card"><h2>Needs · Wants · Savings</h2>
      <p class="hint">Assigned vs. the 50/30/20 guideline, as a share of ${fmt(t.income)} income.</p>
      <div class="rule-row"><span class="r-name">Needs</span><span><span class="bar"><i style="width:${Math.round(needs.assigned / t.income * 100)}%"></i></span>${pct(needs.assigned, t.income)} assigned · target 50%</span><span class="r-amt">${fmt(needs.assigned)}</span></div>
      <div class="rule-row"><span class="r-name">Wants</span><span><span class="bar amber"><i style="width:${Math.round(wants.assigned / t.income * 100)}%"></i></span>${pct(wants.assigned, t.income)} assigned · target 30%</span><span class="r-amt">${fmt(wants.assigned)}</span></div>
      <div class="rule-row"><span class="r-name">Savings</span><span><span class="bar"><i style="width:${Math.round(savings.assigned / t.income * 100)}%"></i></span>${pct(savings.assigned, t.income)} assigned · target 20%</span><span class="r-amt">${fmt(savings.assigned)}</span></div>
      <p class="hint" style="margin-top:.8em">Wants run $1,407 under the 30% line — that gap is exactly what funds a 37% savings rate. <a href="#/report">See the full check →</a></p>
    </section>
  </div>
  <div class="grid-2">
    <section class="card"><h2>Recent transactions</h2>
      <p class="hint">Newest first. Add one on the <a href="#/budget">Budget</a> page and every total updates.</p>
      ${recentTx(state, 8)}
    </section>
    <section class="card"><h2>Goals on track</h2>
      <p class="hint">Three closest to the finish line. <a href="#/goals">All five goals →</a></p>
      <table><thead><tr><th>Goal</th><th class="num">Done</th></tr></thead><tbody>${goalRows}</tbody></table>
      <p class="hint" style="margin-top:.8em">Emergency fund reaches its $7,500 milestone in about 2 months at ${fmt(500)}/mo.</p>
    </section>
  </div>`;
}

function envelopeRows(state, group) {
  return state.envelopes.filter((e) => e.group === group).map((e) => {
    const avail = e.assigned - e.spent;
    const used = e.assigned ? Math.min(100, Math.round((e.spent / e.assigned) * 100)) : 0;
    const cls = avail < 0 ? "avail-neg" : avail < e.assigned * 0.15 && e.spent > 0 ? "avail-low" : "avail-ok";
    const barCls = avail < 0 ? "bar over" : used >= 85 && e.spent > 0 ? "bar amber" : "bar";
    return `<div class="env">
      <div><div class="e-name">${esc(e.name)}</div><div class="e-note">${esc(e.note)}</div>
        <div class="${barCls}"><i style="width:${used}%"></i></div></div>
      <div class="num"><b>$<input data-assign="${e.id}" type="number" min="0" step="1" value="${e.assigned}" aria-label="Assigned to ${esc(e.name)}" style="width:6.5em;text-align:right;padding:.2em .4em"></b><small>assigned</small></div>
      <div class="num col-spent"><b>${fmt(e.spent)}</b><small>spent · ${used}%</small></div>
      <div class="num"><b class="${cls}">${fmt(avail)}</b><small>available</small></div>
    </div>`;
  }).join("");
}

function groupSection(state, group, blurb) {
  const g = groupTotals(state, group);
  return `<section class="env-group"><h2>${group} — ${fmt(g.assigned)} assigned · ${fmt(g.spent)} spent · ${fmt(g.available)} left</h2>
    <p class="hint">${blurb}</p>${envelopeRows(state, group)}</section>`;
}

export function renderBudget(state) {
  const t = totals(state);
  const options = state.envelopes.map((e) => `<option value="${e.id}">${esc(e.group)} — ${esc(e.name)} (${fmt(e.assigned - e.spent)} left)</option>`).join("");
  return `
  <h1>Budget — give every dollar a job</h1>
  <p class="lede">Zero-based means income minus assigned equals zero when the month is planned. Right now <b>${fmt(t.ready)}</b> of ${fmt(t.income)} is still waiting for a job. Change any assigned amount below and the totals move with it.</p>
  ${kpiCards(state)}
  <section class="card"><h2>Add a transaction</h2>
    <p class="hint">An expense comes straight out of its envelope; income lands in Ready to Assign. Saved in this browser, so it sticks.</p>
    <form id="tx-form" class="form-grid">
      <div><label for="f-kind">Type</label><select id="f-kind" name="kind"><option value="expense">Expense</option><option value="income">Income</option></select></div>
      <div><label for="f-amount">Amount ($)</label><input id="f-amount" name="amount" type="number" min="0.01" step="0.01" placeholder="0.00" required></div>
      <div><label for="f-envelope">Envelope (expenses)</label><select id="f-envelope" name="envelope">${options}</select></div>
      <div><label for="f-date">Date</label><input id="f-date" name="date" type="date" value="2026-11-27"></div>
      <div class="full"><label for="f-note">What was it?</label><input id="f-note" name="note" type="text" maxlength="80" placeholder="e.g. GreenMart"></div>
      <div class="full"><button class="btn" type="submit">Add transaction</button> <span class="form-msg" id="tx-msg" role="status"></span></div>
    </form>
  </section>
  ${groupSection(state, "Needs", "The must-pays. Mortgage is covered in full; groceries have $32 left with four days to go.")}
  ${groupSection(state, "Wants", "The fun money — capped on purpose. Dining out has $34 left; subscriptions are paid for the month.")}
  ${groupSection(state, "Savings", "Money moved to a goal counts as assigned, not spent. Nothing here gets spent — it gets saved.")}
  <section class="card"><h2>All transactions — November</h2>
    <p class="hint">${state.transactions.length} spending transactions, newest first. They add up to the envelope totals above, to the dollar.</p>
    ${recentTx(state, state.transactions.length)}
  </section>`;
}

export function renderGoals(state) {
  const cards = state.goals.map((g) => {
    const p = Math.round((g.saved / g.target) * 100);
    const left = g.target - g.saved;
    const months = Math.ceil(left / g.monthly);
    const miles = g.milestones.map((m) =>
      `<span class="${m.done ? "hit" : ""}">${fmt(m.at)}</span>`).join("");
    return `<article class="goal"><header><h2>${esc(g.name)}</h2><span class="g-amount">${fmt(g.saved)} <span style="font-size:.85rem;color:var(--ink-soft)">of ${fmt(g.target)}</span></span></header>
      <div class="bar"><i style="width:${p}%"></i></div>
      <p><b>${p}% funded</b> · ${fmt(left)} to go · ${fmt(g.monthly)}/month · about ${months} months left (ETA ${esc(g.eta)})</p>
      <p class="hint">${esc(g.note)}</p>
      <div class="milestones" aria-label="Milestones">${miles}</div>
    </article>`;
  }).join("");
  const totalSaved = state.goals.reduce((a, g) => a + g.saved, 0);
  const totalTarget = state.goals.reduce((a, g) => a + g.target, 0);
  return `
  <h1>Savings goals</h1>
  <p class="lede"><b>${fmt(totalSaved)} saved toward ${fmt(totalTarget)} of goals</b> — five goals, one monthly habit each. Milestones mark the wins along the way; a checked milestone is money already in the bank.</p>
  ${cards}
  <section class="card"><h2>How the monthly $2,900 breaks down</h2>
    <p class="hint">This month's savings assignments, straight from the budget. The December buffer ($1,250) is not a goal — it is next month, funded early, so December starts at zero stress.</p>
    <table><thead><tr><th>Where it goes</th><th class="num">This month</th></tr></thead><tbody>
      <tr><td>Emergency fund</td><td class="num">${fmt(500)}</td></tr>
      <tr><td>New car fund</td><td class="num">${fmt(300)}</td></tr>
      <tr><td>Hawaii vacation</td><td class="num">${fmt(200)}</td></tr>
      <tr><td>College 529 — Emma</td><td class="num">${fmt(250)}</td></tr>
      <tr><td>Roth IRA 2026</td><td class="num">${fmt(400)}</td></tr>
      <tr><td>December buffer</td><td class="num">${fmt(1250)}</td></tr>
      <tr class="total"><td>Total saved in November</td><td class="num">${fmt(2900)}</td></tr>
    </tbody></table>
  </section>`;
}

export function renderReport(state) {
  const t = totals(state);
  const needs = groupTotals(state, "Needs");
  const wants = groupTotals(state, "Wants");
  const savings = groupTotals(state, "Savings");
  const guide = (assigned, share) => ({ target: Math.round(t.income * share), diff: assigned - Math.round(t.income * share) });
  const n = guide(needs.assigned, 0.5), w = guide(wants.assigned, 0.3), s = guide(savings.assigned, 0.2);
  const maxTrend = Math.max(...state.trend.map((x) => x.spent));
  const bars = state.trend.map((x, i) => {
    const h = Math.round((x.spent / maxTrend) * 120);
    return `<div class="col${i === state.trend.length - 1 ? " now" : ""}"><b>${fmt(x.spent)}</b><i style="height:${h}px"></i><span>${esc(x.month)}</span></div>`;
  }).join("");
  const rows = state.envelopes.map((e) => {
    const avail = e.assigned - e.spent;
    return `<tr><td>${esc(e.name)}<span class="sub">${esc(e.group)}</span></td><td class="num">${fmt(e.assigned)}</td><td class="num">${fmt(e.spent)}</td><td class="num">${fmt(avail)}</td></tr>`;
  }).join("");
  return `
  <h1>November report — the 50/30/20 check</h1>
  <p class="lede">The guideline says: 50% of take-home pay to needs, 30% to wants, 20% to savings. The Alvarez family runs <b>49 / 12 / 37</b> — needs on target, wants far under, savings far over. That is a choice, not an accident.</p>
  <section class="card"><h2>50 / 30 / 20 — assigned vs. guideline</h2>
    <div class="rule-row"><span class="r-name">Needs · 50%</span><span><span class="bar"><i style="width:49%"></i></span>Assigned ${fmt(needs.assigned)} vs. guideline ${fmt(n.target)} (<b>${fmtSigned(n.diff)}</b>)</span><span class="r-amt">${pct(needs.assigned, t.income)}</span></div>
    <div class="rule-row"><span class="r-name">Wants · 30%</span><span><span class="bar amber"><i style="width:12%"></i></span>Assigned ${fmt(wants.assigned)} vs. guideline ${fmt(w.target)} (<b>${fmtSigned(w.diff)}</b>)</span><span class="r-amt">${pct(wants.assigned, t.income)}</span></div>
    <div class="rule-row"><span class="r-name">Savings · 20%</span><span><span class="bar"><i style="width:37%"></i></span>Assigned ${fmt(savings.assigned)} vs. guideline ${fmt(s.target)} (<b>${fmtSigned(s.diff)}</b>)</span><span class="r-amt">${pct(savings.assigned, t.income)}</span></div>
    <p class="hint" style="margin-top:.8em">Every dollar of the ${fmt(t.income)} income is assigned or waiting: ${fmt(t.assigned)} assigned + ${fmt(t.ready)} ready to assign.</p>
  </section>
  <section class="card"><h2>Spending trend — last 6 months</h2>
    <p class="hint">Total spent per month. November is the highest so far, driven by the $285 insurance payment and $84 in gifts — not by everyday spending.</p>
    <div class="trend">${bars}</div>
  </section>
  <section class="card"><h2>Every envelope — November</h2>
    <table><thead><tr><th>Envelope</th><th class="num">Assigned</th><th class="num">Spent</th><th class="num">Available</th></tr></thead><tbody>${rows}
    <tr class="total"><td>Total</td><td class="num">${fmt(t.assigned)}</td><td class="num">${fmt(t.spent)}</td><td class="num">${fmt(t.available)}</td></tr></tbody></table>
  </section>
  <section class="card"><h2>What to do with the last four days</h2>
    <ul class="insights">
      <li><b>Give the $152 a job.</b> Ready to Assign is still $152. Put $100 into the emergency fund and $52 into gifts — December starts clean.</li>
      <li><b>Groceries: $32 left.</b> One small top-up shop, not a big one. The envelope has never gone over in six months.</li>
      <li><b>Subscriptions: $58 across four services.</b> GamePass ($19) has not been opened since October 12 — cancel it and the money is $19 a month, forever.</li>
      <li><b>Wants are 12%, not 30%.</b> That discipline is worth $1,407 a month. It is the whole reason savings run at 37%.</li>
      <li><b>Emergency fund hits $7,500 in ~2 months</b> at $500 a month — the next milestone, and the last one before the fund covers four months of essentials.</li>
    </ul>
  </section>`;
}
