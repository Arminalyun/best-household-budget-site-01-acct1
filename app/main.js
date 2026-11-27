// NestLedger app shell: state (localStorage, demo fallback), hash router, money helpers.
import { DEMO } from "./data.js";
import { renderDashboard, renderBudget, renderGoals, renderReport } from "./views.js";

const STORAGE_KEY = "nestledger-v1";

export const fmt = (n) =>
  "$" + Math.round(n).toLocaleString("en-US");
export const fmtSigned = (n) =>
  (n < 0 ? "−$" : "+$") + Math.abs(Math.round(n)).toLocaleString("en-US");
export const pct = (part, whole) =>
  whole ? Math.round((part / whole) * 100) + "%" : "0%";

function clone(o) { return JSON.parse(JSON.stringify(o)); }

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (s && Array.isArray(s.envelopes) && Array.isArray(s.transactions)) return s;
    }
  } catch (_) { /* storage unavailable: demo data below */ }
  return clone(DEMO);
}

export function saveState(state) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) { /* ignore */ }
}

export function resetState() {
  try { localStorage.removeItem(STORAGE_KEY); } catch (_) { /* ignore */ }
  return clone(DEMO);
}

// Derived totals — every figure on every page comes from these.
export function totals(state) {
  const income = state.income.reduce((a, i) => a + i.amount, 0);
  const assigned = state.envelopes.reduce((a, e) => a + e.assigned, 0);
  const spent = state.envelopes.reduce((a, e) => a + e.spent, 0);
  const available = assigned - spent;
  const ready = income - assigned;
  const byGroup = {};
  for (const e of state.envelopes) {
    byGroup[e.group] ??= { assigned: 0, spent: 0 };
    byGroup[e.group].assigned += e.assigned;
    byGroup[e.group].spent += e.spent;
  }
  return { income, assigned, spent, available, ready, byGroup };
}

export function groupTotals(state, group) {
  const list = state.envelopes.filter((e) => e.group === group);
  return {
    assigned: list.reduce((a, e) => a + e.assigned, 0),
    spent: list.reduce((a, e) => a + e.spent, 0),
    available: list.reduce((a, e) => a + e.assigned - e.spent, 0),
  };
}

let state = loadState();

function route() {
  const hash = location.hash.replace(/^#\/?/, "") || "";
  const app = document.getElementById("app");
  document.querySelectorAll("[data-nav]").forEach((a) => {
    const key = a.dataset.nav;
    const on = (hash === "" && key === "dashboard") || hash === key;
    a.classList.toggle("active", on);
  });
  if (hash === "budget") app.innerHTML = renderBudget(state);
  else if (hash === "goals") app.innerHTML = renderGoals(state);
  else if (hash === "report") app.innerHTML = renderReport(state);
  else app.innerHTML = renderDashboard(state);
  wirePage();
}

function wirePage() {
  const form = document.getElementById("tx-form");
  if (form) {
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const msg = document.getElementById("tx-msg");
      const kind = form.elements.kind.value;
      const amount = Math.round(Number(form.elements.amount.value) * 100) / 100;
      if (!amount || amount <= 0) { msg.textContent = "Enter an amount above $0."; return; }
      const date = form.elements.date.value || new Date().toISOString().slice(0, 10);
      const note = (form.elements.note.value || "").trim() || "Added transaction";
      if (kind === "income") {
        state.income.push({ id: "inc-" + Date.now(), date, source: note, amount });
        msg.textContent = `Income added: ${fmt(amount)} — Ready to Assign is now ${fmt(totals(state).ready)}.`;
      } else {
        const envId = form.elements.envelope.value;
        const env = state.envelopes.find((e) => e.id === envId);
        if (!env) { msg.textContent = "Pick an envelope."; return; }
        env.spent = Math.round((env.spent + amount) * 100) / 100;
        state.transactions.push({ id: "t" + Date.now(), date, envelope: envId, payee: note, amount });
        const avail = env.assigned - env.spent;
        msg.textContent = `Spent ${fmt(amount)} from ${env.name} — ${fmt(Math.max(avail, 0))} left in that envelope${avail < 0 ? " (over by " + fmt(-avail) + ")" : ""}.`;
      }
      saveState(state);
      form.reset();
      setTimeout(route, 900);
    });
  }
  const assignInputs = document.querySelectorAll("[data-assign]");
  assignInputs.forEach((input) => {
    input.addEventListener("change", () => {
      const env = state.envelopes.find((e) => e.id === input.dataset.assign);
      if (!env) return;
      const v = Math.max(0, Math.round(Number(input.value) || 0));
      env.assigned = v;
      saveState(state);
      route();
    });
  });
}

document.getElementById("reset-demo").addEventListener("click", () => {
  state = resetState();
  route();
});

window.addEventListener("hashchange", route);
route();
