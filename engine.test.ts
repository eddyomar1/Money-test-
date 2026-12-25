import test from "node:test";
import assert from "node:assert/strict";
import { simulate, schema, demo, make, type Action } from "./engine.ts";
const plain = {
  ...demo,
  dop: 1000,
  usd: 0,
  btc: 0,
  shares: 1000,
  existing: 0,
  living: 0,
  salary: 0,
  actions: [],
};
const run = (...actions: Action[]) => simulate({ ...plain, actions });
test("cash to shares or CD preserves wealth", () => {
  const [r] = run(make("share", 500), make("cd", 500));
  assert.equal(r.net, 200000);
  assert.equal(r.cash, 0);
});
test("borrowing is neutral and reconciles odd cents", () => {
  const rows = run(make("loan", 1000, 1, 0, 3, 12)),
    r = rows[0];
  assert.equal(r.assets - r.opening.assets, r.debt);
  assert.equal(r.net, r.opening.net);
  assert.deepEqual(
    r.plan.map((p) => p.interest),
    [1000, 667, 333],
  );
  assert.equal(rows[6].debt, 0);
  assert.equal(rows[6].dop, 98000);
});
test("locked until maturity with simple interest", () => {
  const rows = run(make("cd", 1000, 1, 0, 1, 12), make("cost", 25, 2));
  assert.equal(rows[1].locked, 100000);
  assert.match(rows.find((r) => r.gaps.length)!.gaps[0], /25.00 DOP/);
  assert.equal(rows[2].dop, 101000);
});
test("monthly cap includes existing installments", () => {
  const rows = simulate({
    ...plain,
    existing: 100,
    cap: 400,
    actions: [make("loan", 1000)],
  });
  assert.ok(rows[3].warnings.some((w) => w.includes("Tope")));
});
test("FX fee and BTC mark", () => {
  const rows = simulate({
    ...plain,
    usd: 100,
    actions: [make("fx", 50), make("btc", 25, 1, 1), make("shock", -50, 2)],
  });
  assert.equal(rows[0].dop, 397000);
  assert.equal(rows[1].btc, 2500);
  assert.equal(rows[1].usd, 0);
});
test("blocked restart cannot fund itself", () => {
  const rows = run(
    make("loan", 500),
    { ...make("loan", 500, 2), group: 1 },
    { ...make("cd", 1000, 2), group: 1 },
  );
  assert.equal(rows[1].warnings.length, 2);
  assert.equal(rows[1].locked, 0);
});
test("margin capitalizes interest then repays", () => {
  const rows = simulate({
    ...plain,
    btc: 1000,
    usd: 5,
    actions: [make("margin", 50, 1, 0, 3, 12), make("pay", 600, 2)],
  });
  assert.equal(rows[0].net, rows[0].opening.net);
  assert.equal(rows[1].usd, 250);
  assert.equal(rows[1].margin, 0);
});
test("serialization and accounting across variants", () => {
  assert.deepEqual(schema.parse(JSON.parse(JSON.stringify(demo))), demo);
  for (const mode of ["free", "base", "stress"] as const) {
    const rows = simulate(demo, mode);
    rows.forEach((r, i) => {
      assert.equal(r.net, r.assets - r.debt);
      if (i) assert.equal(r.opening.net, rows[i - 1].net);
      if (mode === "free") assert.equal(r.debt, 0);
    });
  }
});
test("unpaid principal and accrued interest remain liabilities", () => {
  const rows = run(make("loan", 1000, 1, 0, 1, 12), make("cost", 2000));
  assert.equal(rows[2].debt, 101000);
  assert.equal(rows[2].net, rows[3].opening.net);
  assert.equal(rows[3].service, 101000);
});
test("demo reveals ceiling and unfunded comparison", () => {
  assert.equal(simulate(demo).at(-1)?.net, 32007440);
  assert.equal(simulate(demo).find((r) => r.warnings.length)?.i, 5);
  assert.match(simulate(demo, "free")[0].gaps[0], /5,270.00/);
});
