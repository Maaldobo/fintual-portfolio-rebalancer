import assert from "node:assert/strict";
import { test } from "node:test";
import { Portfolio, Stock } from "../src/portfolio.ts";
import { removalFlow } from "../src/removal-flow.ts";
import { decode, encode } from "../src/web-service.ts";
import type { Document } from "../src/web-service.ts";

function fixture() {
  const held = new Stock("A", "10");
  const target = new Stock("A", "10");
  const b = new Stock("B", "10");
  const portfolio = new Portfolio(
    [{ stock: held, shares: "1" }, { stock: b, shares: "1" }],
    [{ stock: b, percentage: "50" }, { stock: target, percentage: "50" }],
  );
  return { portfolio, held, target };
}

test("configuration preserves quote identity and order for each role", () => {
  const { portfolio, held, target } = fixture();
  const { positions, allocations } = portfolio.configuration();
  assert.strictEqual(positions[0]!.stock, held);
  assert.strictEqual(allocations[1]!.stock, target);
  portfolio.configure(positions, allocations);
  target.currentPrice("20");
  assert.throws(() => portfolio.rebalance(), /Conflicting prices for A/);
});

for (const policy of [{ kind: "proportional" }, { kind: "custom", percentages: { A: "100" } }] as const) {
  test(`${policy.kind} removal rejects divergent quotes before commit and allows retry`, () => {
    const { portfolio, held, target } = fixture();
    const draft = portfolio.beginRemoval(["B"]);
    draft.redistribute(policy);
    target.currentPrice("20");
    assert.throws(() => draft.commit(true), /Conflicting prices for A/);
    assert.equal(draft.preview().closed, false);
    assert.deepEqual(portfolio.configuration().allocations.map(a => a.percentage), ["50", "50"]);
    held.currentPrice("20");
    draft.commit(true);
    assert.equal(portfolio.rebalance().trades.find(t => t.symbol === "A")!.estimatedShares, "0.5");
  });

  test(`${policy.kind} removal keeps the surviving target quote live after commit`, () => {
    const { portfolio, held, target } = fixture();
    const draft = portfolio.beginRemoval(["B"]);
    draft.redistribute(policy);
    draft.commit(true);
    target.currentPrice("20");
    assert.throws(() => portfolio.rebalance(), /Conflicting prices for A/);
    held.currentPrice("20");
    const plan = portfolio.rebalance();
    assert.equal(plan.totalValue, "30");
    assert.deepEqual(plan.trades.map(t => [t.symbol, t.side, t.currentPrice, t.estimatedShares]),
      [["A", "BUY", "20", "0.5"], ["B", "SELL", "10", "1"]]);
  });
}

test("removing a target cannot silently discard its conflicting quote", () => {
  const { portfolio, target, held } = fixture();
  const draft = portfolio.beginRemoval(["A"]);
  draft.redistribute({ kind: "proportional" });
  target.currentPrice("20");
  assert.throws(() => draft.commit(true), /Conflicting prices for A/);
  held.currentPrice("20");
  draft.commit(true);
  target.currentPrice("50");
  assert.equal(portfolio.rebalance().totalValue, "30", "only the held quote remains active");
});

test("encoding rejects a price conflict before merging sources into one JSON row", () => {
  const { portfolio, target, held } = fixture();
  target.currentPrice("20");
  assert.throws(() => encode(portfolio, 1), /Conflicting prices for A/);
  held.currentPrice("20");
  const saved = encode(portfolio, 1);
  assert.equal(saved.positions.length, 2);
  assert.deepEqual(decode(saved).rebalance(), portfolio.rebalance());
});

test("interactive removal saves prices for unheld targets and preserves exact cash", async () => {
  const a = new Stock("A", "10");
  const c = new Stock("C", "12");
  const portfolio = new Portfolio([{ stock: a, shares: "2" }],
    [{ stock: a, percentage: "80" }, { stock: c, percentage: "20" }], "0.0000000000000001");
  const replies = ["A", "si", "proporcional", "si"];
  let json = "";
  await removalFlow(portfolio, async () => replies.shift()!, async data => { json = JSON.stringify(data); });
  const saved: Document = { revision: 1, ...JSON.parse(json) };
  assert.deepEqual(saved.positions.find(p => p.symbol === "C"), { symbol: "C", shares: "0", price: "12" });
  assert.equal(saved.cash, "0.0000000000000001");
  assert.deepEqual(decode(saved).rebalance(), portfolio.rebalance());
});
