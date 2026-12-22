import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Portfolio, Stock } from "../src/portfolio.ts";
import type { RebalancePlan } from "../src/portfolio.ts";
import { customScenarios, runScenario } from "../examples/scenarios.ts";

interface OracleAsset { symbol: string; price: string; shares: string; percentage: string }
// Independent fixed-point BigInt reference: price/quantity/percentage each have scale 1e8.
function units(text: string): bigint {
  const [integer, fraction = ""] = text.split(".");
  return BigInt(integer!) * 100000000n + BigInt(fraction.padEnd(8, "0"));
}
function plain(n: bigint, places: number): string {
  const text = n.toString().padStart(places + 1, "0");
  return (text.slice(0, -places) + "." + text.slice(-places)).replace(/0+$/, "").replace(/\.$/, "");
}
function assertOracle(plan: RebalancePlan, assets: readonly OracleAsset[]): void {
  const current = assets.map(a => units(a.price) * units(a.shares)); // scale 1e16
  const total = current.reduce((a, b) => a + b, 0n);
  assert.equal(plan.totalValue, plain(total, 16));
  assert.equal(assets.reduce((sum, a) => sum + units(a.percentage), 0n), 10000000000n);
  let purchases = 0n; let sales = 0n; let count = 0;
  for (const [i, asset] of assets.entries()) {
    const target = total * units(asset.percentage); // scale 1e26
    const held = current[i]! * 10000000000n;
    const difference = target - held;
    const trade = plan.trades.find(t => t.symbol === asset.symbol);
    if (difference === 0n) { assert.equal(trade, undefined); continue; }
    count++;
    assert(trade);
    assert.equal(trade.side, difference > 0n ? "BUY" : "SELL");
    assert.equal(trade.currentPrice, plain(units(asset.price), 8));
    assert.equal(trade.currentValue, plain(held, 26));
    assert.equal(trade.targetValue, plain(target, 26));
    const amount = difference < 0n ? -difference : difference;
    assert.equal(trade.notional, plain(amount, 26));
    if (difference > 0n) purchases += amount;
    else { sales += amount; assert(amount <= held); }
  }
  assert.equal(count, plan.trades.length);
  assert.equal(purchases, sales);
}
for (const scenario of customScenarios) {
  test(`custom snapshot: ${scenario.id}`, () => {
    const report = runScenario(scenario);
    assertOracle(report.plan, scenario.assets.map(a => ({ ...a, price: scenario.latestPrices[a.symbol] ?? a.price })));
    const expected = JSON.parse(readFileSync(new URL(`../docs/snapshots/${scenario.id}.json`, import.meta.url), "utf8"));
    assert.deepEqual(report, expected);
  });
}

test("four custom symbols produce independently calculated trade amounts", () => {
  const report = runScenario(customScenarios.find(s => s.id === "four-custom")!);
  assert.equal(report.plan.totalValue, "1500");
  assert.deepEqual(report.plan.trades.map(t => [t.symbol, t.side, t.notional, t.targetValue]), [
    ["AAPL", "SELL", "225", "375"], ["AMZN", "BUY", "75", "375"],
    ["MSFT", "BUY", "125", "525"], ["NVDA", "BUY", "25", "225"],
  ]);
});

test("100 different symbols and 1 percent targets are accepted", () => {
  const assets = Array.from({ length: 100 }, (_, i) => ({ symbol: `S${String(i).padStart(3, "0")}`,
    price: "1", shares: String(i+1), percentage: "1" }));
  const stocks = assets.map(a => new Stock(a.symbol, a.price));
  const portfolio = new Portfolio(assets.map((a,i) => ({ stock: stocks[i]!, shares: a.shares })),
    assets.map((a,i) => ({ stock: stocks[i]!, percentage: a.percentage })));
  assertOracle(portfolio.rebalance(), assets);
  assert.equal(portfolio.rebalance().totalValue, "5050");
});

function fixture() {
  const a = new Stock("AAA", "10"); const b = new Stock("BBB", "20");
  const holdings = [{ stock: a, shares: "10" }, { stock: b, shares: "5" }];
  const targets = [{ stock: a, percentage: "50" }, { stock: b, percentage: "50" }];
  return { a, b, holdings, targets, portfolio: new Portfolio(holdings, targets) };
}

test("configure adds a third symbol with its quantity and a custom distribution", () => {
  const { a, b, holdings, portfolio } = fixture();
  const c = new Stock("CCC", "5");
  portfolio.configure([...holdings, { stock: c, shares: "10" }],
    [{ stock: a, percentage: "20" }, { stock: b, percentage: "30" }, { stock: c, percentage: "50" }]);
  assertOracle(portfolio.rebalance(), [
    { symbol: "AAA", price: "10", shares: "10", percentage: "20" },
    { symbol: "BBB", price: "20", shares: "5", percentage: "30" },
    { symbol: "CCC", price: "5", shares: "10", percentage: "50" },
  ]);
  assert.equal(portfolio.rebalance().totalValue, "250");
});

test("configure replaces quantities instead of accumulating the previous position", () => {
  const { a, b, targets, portfolio } = fixture();
  portfolio.configure([{ stock: a, shares: "100" }, { stock: b, shares: "5" }], targets);
  const plan = portfolio.rebalance();
  assert.equal(plan.totalValue, "1100");
  assert.deepEqual(plan.trades.map(t => [t.symbol, t.side, t.notional]),
    [["AAA", "SELL", "450"], ["BBB", "BUY", "450"]]);
});

test("configure changes custom percentages including a zero target", () => {
  const { a, b, holdings, portfolio } = fixture();
  portfolio.configure(holdings, [{ stock: a, percentage: "25" }, { stock: b, percentage: "75" }]);
  assert.deepEqual(portfolio.rebalance().trades.map(t => [t.symbol, t.side, t.notional]),
    [["AAA", "SELL", "50"], ["BBB", "BUY", "50"]]);
  portfolio.configure(holdings, [{ stock: a, percentage: "0" }, { stock: b, percentage: "100" }]);
  assert.deepEqual(portfolio.rebalance().trades.map(t => [t.symbol, t.side, t.notional]),
    [["AAA", "SELL", "100"], ["BBB", "BUY", "100"]]);
});

test("failed reconfiguration preserves all previous holdings and targets", () => {
  const { a, b, holdings, targets, portfolio } = fixture();
  const baseline = portfolio.rebalance();
  const cases = [
    () => portfolio.configure(holdings, [{ stock: a, percentage: "99" }]),
    () => portfolio.configure(holdings, [{ stock: a, percentage: "101" }]),
    () => portfolio.configure(holdings, [{ stock: a, percentage: "-1" }, { stock: b, percentage: "101" }]),
    () => portfolio.configure([...holdings, holdings[0]!], targets),
    () => portfolio.configure([{ stock: a, shares: "-1" }], targets),
    () => portfolio.configure(holdings, [{ stock: new Stock("UNPRICED"), percentage: "100" }]),
    () => portfolio.configure(holdings, [{ stock: new Stock("AAA", "11"), percentage: "100" }]),
    () => portfolio.configure(holdings, [{ stock: a, percentage: "50" }, { stock: a, percentage: "50" }]),
  ];
  for (const apply of cases) { assert.throws(apply); assert.deepEqual(portfolio.rebalance(), baseline); }
});

test("replacement configuration stops reading symbols no longer supplied", () => {
  const { a, b, portfolio } = fixture();
  const c = new Stock("CCC", "5");
  portfolio.configure([{ stock: c, shares: "20" }], [{ stock: c, percentage: "100" }]);
  a.currentPrice("999999"); b.currentPrice("1");
  assert.deepEqual(portfolio.rebalance(), { totalValue: "100", trades: [] });
});

test("configure copies supplied quantities and percentages", () => {
  const { a, b, portfolio } = fixture();
  const holdings = [{ stock: a, shares: "10" }, { stock: b, shares: "5" }];
  const targets = [{ stock: a, percentage: "25" }, { stock: b, percentage: "75" }];
  portfolio.configure(holdings, targets);
  const before = portfolio.rebalance();
  holdings[0]!.shares = "999"; targets[0]!.percentage = "1";
  assert.deepEqual(portfolio.rebalance(), before);
});
