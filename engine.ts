import { Decimal } from "decimal.js";
import { z } from "zod";
export const names = {
  fx: "Cambiar USD a DOP",
  share: "Aportar a la cooperativa",
  loan: "Préstamo sobre acciones",
  percent: "Préstamo por % de acciones",
  margin: "Margen por % de BTC",
  pay: "Pagar margen",
  cd: "Abrir certificado",
  cost: "Gasto adicional",
  btc: "Comprar BTC",
  shock: "Variación de BTC",
};
const number = z.number().min(0).max(1e7).multipleOf(0.01);
const rate = number.max(100),
  day = number.int().min(1),
  term = day.max(120);
const action = z
  .object({
    kind: z.enum(Object.keys(names) as (keyof typeof names)[]),
    at: day.max(240),
    every: z.literal([0, 1, 2]),
    amount: z.number().min(-100).max(1e7).multipleOf(0.01),
    term,
    apr: rate,
    group: number.int(),
  })
  .refine((a) =>
    a.kind === "shock"
      ? a.amount <= 100
      : a.amount > 0 &&
        (!["percent", "margin"].includes(a.kind) || a.amount <= 100),
  );
export type Action = z.infer<typeof action>;
export const schema = z
  .object({
    start: z.iso.date().min(10),
    months: term,
    first: day.max(27),
    last: day.max(31),
    fx: number.min(0.01).max(1000),
    salary: number,
    dop: number,
    usd: number,
    btc: number,
    shares: number,
    living: number,
    existing: number,
    cap: number,
    fee: rate,
    limit: rate,
    warning: rate,
    stress: rate,
    stressFx: number.min(0.01).max(1000),
    actions: z.array(action).max(500),
  })
  .refine((s) => s.first < s.last && s.start >= "1900" && s.start < "9900");
export type Scenario = z.infer<typeof schema>;
export const make = (
  kind: Action["kind"],
  amount: number,
  at = 1,
  every: Action["every"] = 0,
  term = 3,
  apr = 10,
): Action => ({ kind, amount, at, every, term, apr, group: 0 });
export const demo: Scenario = {
  start: "2026-01-01",
  months: 6,
  first: 15,
  last: 31,
  fx: 60,
  salary: 600,
  dop: 25000,
  usd: 100,
  btc: 800,
  shares: 50000,
  living: 17000,
  existing: 4000,
  cap: 22000,
  fee: 1,
  limit: 50,
  warning: 70,
  stress: 40,
  stressFx: 54,
  actions: [
    make("fx", 450, 1, 1),
    make("btc", 45, 1, 1),
    make("share", 5000),
    make("percent", 60, 1, 0, 3, 12),
    make("margin", 30),
    make("cd", 35000, 1, 0, 3, 8),
    make("cd", 12000, 3, 0, 2, 8),
    make("pay", 500, 5),
    make("shock", -15, 6),
  ],
};
export function dates(s: Scenario) {
  const d = new Date(s.start + "T00:00Z"),
    out: string[] = [];
  for (let m = d.getUTCMonth(); out.length < s.months * 2; m++) {
    const y = d.getUTCFullYear(),
      end = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    for (const day of [s.first, Math.min(end, s.last)]) {
      const date = new Date(Date.UTC(y, m, day)).toISOString().slice(0, 10);
      if (date >= s.start && out.length < s.months * 2) out.push(date);
    }
  }
  return out;
}
const round = (n: Decimal) => n.round().toNumber();
const cents = (n: number) => round(new Decimal(n).times(100));
const mul = (n: number, f: number, div = 1) =>
  round(new Decimal(n).times(f).div(div));
export const fmt = (n: number) =>
  (n / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
export function simulate(
  s: Scenario,
  mode: "base" | "stress" | "free" = "base",
) {
  const fx = mode === "stress" ? s.stressFx : s.fx,
    local = (n: number) => mul(n, fx);
  let dop = cents(s.dop),
    usd = cents(s.usd),
    btc = cents(s.btc),
    shares = cents(s.shares),
    margin = 0,
    marginRate = 0,
    service = 0,
    month = "",
    pledge = 0;
  let cds: { principal: number; due: number; interest: number }[] = [],
    plan: { principal: number; interest: number; due: number }[] = [];
  const blocked = new Set<number>();
  function balances(period: number) {
    const locked = cds.reduce((v, c) => v + c.principal, 0),
      loan = plan.reduce((v, p) => v + p.principal, 0),
      cash = dop + local(usd),
      assets = cash + local(btc) + shares + locked,
      debt =
        loan +
        local(margin) +
        plan.reduce((t, p) => t + (p.due <= period ? p.interest : 0), 0);
    return {
      dop,
      usd,
      btc,
      shares,
      locked,
      pledge,
      loan,
      margin,
      cash,
      assets,
      debt,
      net: assets - debt,
    };
  }
  const calendar = dates(s);
  return calendar.map((date, index) => {
    const i = index + 1,
      opening = balances(index),
      logs: string[] = [],
      warnings: string[] = [],
      gaps: string[] = [];
    if (month !== date.slice(0, 7)) {
      month = date.slice(0, 7);
      service = 0;
    }
    function spend(amount: number, label: string, dollar = false) {
      const gap = amount - (dollar ? usd : dop);
      if (gap > 0) {
        const msg =
          label + " · faltan " + fmt(gap) + (dollar ? " USD" : " DOP");
        warnings.push(msg);
        gaps.push(msg);
        return false;
      }
      if (dollar) usd -= amount;
      else dop -= amount;
      logs.push(label + " −" + fmt(amount) + (dollar ? " USD" : " DOP"));
      return true;
    }
    if (i === 2 && mode === "stress") {
      btc -= mul(btc, s.stress, 100);
      logs.push("Estrés BTC −" + s.stress + "%");
    }
    const interest = mul(margin, marginRate, 2400);
    margin += interest;
    if (interest)
      logs.push("Interés de margen +" + fmt(interest) + " USD de deuda");
    usd += cents(s.salary);
    logs.push("Salario +" + fmt(cents(s.salary)) + " USD");
    cds = cds.filter((c) => {
      if (c.due !== i) return true;
      dop += c.principal + c.interest;
      logs.push(
        "Vence certificado +" +
          fmt(c.principal) +
          " e interés +" +
          fmt(c.interest) +
          " DOP",
      );
      return false;
    });
    const active = s.actions.filter(
      (a) => i === a.at || (a.every && i > a.at && (i - a.at) % a.every === 0),
    );
    const seen = new Set<number>();
    for (const a of active) {
      const { kind: k, amount: n, group: g } = a,
        label = names[k],
        v = cents(n);
      if (mode === "free" && ["loan", "percent", "margin", "pay"].includes(k))
        continue;
      if (g && !seen.has(g)) {
        seen.add(g);
        if (plan.length || margin) blocked.add(g);
      }
      if (g && blocked.has(g)) {
        warnings.push(
          label + " omitido · ciclo bloqueado por deuda o fallo previo",
        );
        continue;
      }
      const before = warnings.length;
      switch (k) {
        case "fx":
          if (spend(v, label, true)) {
            const gross = local(v),
              fee = mul(gross, s.fee, 100);
            dop += gross - fee;
            logs.push(
              "Cambio +" +
                fmt(gross - fee) +
                " DOP netos · comisión " +
                fmt(fee) +
                " DOP",
            );
          }
          break;
        case "share":
          if (spend(v, label)) shares += v;
          break;
        case "cost":
          spend(v, label);
          break;
        case "btc":
          if (spend(v, label, true)) btc += v;
          break;
        case "shock":
          if (btc + mul(btc, n, 100) > 1e12) {
            warnings.push(
              "Variación omitida · valor BTC fuera del rango del simulador",
            );
            break;
          }
          btc += mul(btc, n, 100);
          logs.push("BTC " + n + "%");
          break;
        case "cd":
          if (spend(v, label))
            cds.push({
              principal: v,
              due: i + 2 * a.term,
              interest: mul(v, cents(a.apr) * a.term, 120000),
            });
          break;
        case "loan":
        case "percent": {
          const p = k === "loan" ? v : mul(shares, n, 100);
          if (plan.length || !p || p > shares) {
            warnings.push(
              label + " rechazado · deuda activa o garantía insuficiente",
            );
            break;
          }
          pledge = p;
          dop += p;
          logs.push(label + " +" + fmt(p) + " DOP de deuda");
          let left = p;
          for (let m = 1; m <= a.term; m++) {
            const principal = mul(left, 1, a.term - m + 1);
            plan.push({
              principal,
              interest: mul(left, a.apr, 1200),
              due: i + 2 * m,
            });
            left -= principal;
          }
          break;
        }
        case "margin": {
          const p = mul(btc, n, 100);
          if (margin || !p || n > s.limit || p > 1e10) {
            warnings.push(
              "Margen rechazado · deuda activa, sin BTC o límite excedido (LTV o 100 millones USD)",
            );
            break;
          }
          margin = p;
          usd += p;
          marginRate = a.apr;
          logs.push(label + " +" + fmt(p) + " USD de deuda");
          break;
        }
        case "pay": {
          const p = Math.min(v, margin);
          if (!p) warnings.push("Pago omitido · sin margen");
          else {
            service += local(p);
            if (spend(p, label, true)) margin -= p;
          }
          break;
        }
      }
      if (g && warnings.length > before) blocked.add(g);
    }
    if (s.living) spend(cents(s.living), "Gastos básicos");
    if (Number(date.slice(-2)) > s.first && s.existing) {
      service += cents(s.existing);
      spend(cents(s.existing), "Cuota existente");
    }
    plan = plan.filter((p) => {
      if (p.due > i) return true;
      if (
        p.due === i ||
        (date.slice(0, 7) !== calendar[p.due - 1].slice(0, 7) &&
          date.slice(0, 7) !== calendar[index - 1]?.slice(0, 7))
      )
        service += p.principal + p.interest;
      return !spend(
        p.principal + p.interest,
        "Cuota · capital " + fmt(p.principal) + " + interés " + fmt(p.interest),
      );
    });
    if (!plan.length) pledge = 0;
    if (service > cents(s.cap))
      warnings.push(
        "Tope mensual superado por " + fmt(service - cents(s.cap)) + " DOP",
      );
    if (margin && (!btc || margin * 100 >= btc * s.warning))
      warnings.push(
        "Alerta LTV · " +
          (btc ? ((100 * margin) / btc).toFixed(1) + "%" : "sin garantía"),
      );
    const closing = balances(i);
    return {
      ...closing,
      opening,
      date,
      i,
      logs,
      warnings,
      gaps,
      service,
      plan,
      cds,
    };
  });
}
