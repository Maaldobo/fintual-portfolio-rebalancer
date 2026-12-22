import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Portfolio, Stock } from "../src/portfolio.ts";
import { createScenarioPortfolio, runScenario, priceScenarios as scenarios } from "../examples/scenarios.ts";
import type { RebalancePlan } from "../src/portfolio.ts";

// Independent integer oracle, with fixed 1e8 price and 1e10 target-value scales.
function scaledPrice(text: string): bigint {
  const [integer, fraction = ""] = text.split(".");
  return BigInt(integer!) * 100000000n + BigInt(fraction.padEnd(8, "0"));
}
function plain(value: bigint, places: number): string {
  const sign = value < 0n ? "-" : "";
  const digits = (value < 0n ? -value : value).toString().padStart(places + 1, "0");
  return sign + (digits.slice(0, -places) + "." + digits.slice(-places)).replace(/0+$/, "").replace(/\.$/, "");
}
function assertIntegerOracle(plan: RebalancePlan, meta: string, aapl: string): void {
  const holdings = [{ symbol: "META", price: meta, shares: 4n, weight: 40n },
    { symbol: "AAPL", price: aapl, shares: 6n, weight: 60n }];
  const total = holdings.reduce((sum, p) => sum + scaledPrice(p.price) * p.shares, 0n);
  assert.equal(plan.totalValue, plain(total, 8));
  let buy = 0n; let sell = 0n; let expectedCount = 0;
  for (const p of holdings) {
    const current = scaledPrice(p.price) * p.shares * 100n;
    const target = total * p.weight;
    const difference = target - current;
    const trade = plan.trades.find(t => t.symbol === p.symbol);
    if (difference === 0n) { assert.equal(trade, undefined); continue; }
    expectedCount++;
    assert(trade);
    assert.equal(trade.side, difference > 0n ? "BUY" : "SELL");
    assert.equal(trade.currentPrice, p.price);
    assert.equal(trade.currentValue, plain(current, 10));
    assert.equal(trade.targetValue, plain(target, 10));
    const notional = difference < 0n ? -difference : difference;
    assert.equal(trade.notional, plain(notional, 10));
    assert(difference > 0n || notional <= current, "Never sell more than the current holding value");
    if (difference > 0n) buy += notional; else sell += notional;
  }
  assert.equal(plan.trades.length, expectedCount);
  assert.equal(buy, sell);
}

for (const scenario of scenarios) {
  test(`updated quote snapshot: ${scenario.id}`, () => {
    const result = runScenario(scenario);
    assertIntegerOracle(result.plan, scenario.latestPrices.META!, scenario.latestPrices.AAPL!);
    const snapshot = JSON.parse(readFileSync(new URL(`../docs/snapshots/${scenario.id}.json`, import.meta.url), "utf8"));
    assert.deepEqual(result, snapshot, "Recorded snapshot must match; review changes before regenerating");
  });
}

test("currentPrice receives and replaces the last available quote", () => {
  const stock = new Stock("META");
  assert.throws(() => stock.priceSnapshot(), /Missing price/);
  assert.equal(stock.currentPrice("100.00"), "100");
  assert.equal(stock.currentPrice("1000"), "1000");
  assert.equal(stock.priceSnapshot(), "1000");
});

test("invalid price updates leave the previous valid quote untouched", () => {
  const stock = new Stock("META", "100");
  for (const value of ["0", "-1", "NaN", "Infinity", "1e5", "0.000000001", "1000000000000", undefined, 10]) {
    assert.throws(() => stock.currentPrice(value as string));
    assert.equal(stock.priceSnapshot(), "100");
  }
});

test("a portfolio cannot use a stock with no available price", () => {
  const stock = new Stock("UNPRICED");
  assert.throws(() => new Portfolio([], [{ stock, percentage: "100" }]), /Missing price/);
});

test("the same portfolio reacts to a rally, a crash and a recovery without executing trades", () => {
  const { meta, aapl, portfolio } = createScenarioPortfolio();
  const baseline = portfolio.rebalance();
  meta.currentPrice("1000");
  const rally = portfolio.rebalance();
  assert.equal(rally.trades.find(t => t.symbol === "META")?.side, "SELL");
  assertIntegerOracle(rally, "1000", "100");
  meta.currentPrice("1"); aapl.currentPrice("1000");
  const crash = portfolio.rebalance();
  assert.equal(crash.trades.find(t => t.symbol === "META")?.side, "BUY");
  assertIntegerOracle(crash, "1", "1000");
  assert.equal(rally.totalValue, "4600", "Previously returned plans are independent of later quotes");
  meta.currentPrice("100"); aapl.currentPrice("100");
  assert.deepEqual(portfolio.rebalance(), baseline, "Share counts were never changed by planning");
});

test("later conflicting quotes fail instead of using a stale duplicate symbol", () => {
  const holding = new Stock("META", "100");
  const target = new Stock("META", "100");
  const portfolio = new Portfolio([{ stock: holding, shares: "4" }], [{ stock: target, percentage: "100" }]);
  holding.currentPrice("1000");
  assert.throws(() => portfolio.rebalance(), /Conflicting prices/);
  target.currentPrice("1000");
  assert.deepEqual(portfolio.rebalance(), { totalValue: "4000", trades: [] });
});

test("200 deterministic repricings agree with an independent BigInt oracle", () => {
  const { meta, aapl, portfolio } = createScenarioPortfolio();
  let seed = 48721;
  for (let i = 0; i < 200; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const m = String(seed + 1);
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const a = String(seed + 1);
    meta.currentPrice(m); aapl.currentPrice(a);
    assertIntegerOracle(portfolio.rebalance(), m, a);
  }
});


test("an unheld target uses its refreshed price to estimate the buy quantity", () => {
  const old = new Stock("OLD", "10");
  const fresh = new Stock("NEW", "5");
  const portfolio = new Portfolio([{ stock: old, shares: "10" }], [{ stock: fresh, percentage: "100" }]);
  const first = portfolio.rebalance();
  assert.equal(first.trades.find(t => t.symbol === "NEW")?.estimatedShares, "20");
  fresh.currentPrice("1000");
  const next = portfolio.rebalance();
  assert.equal(next.totalValue, "100", "An unheld asset does not change current portfolio value");
  assert.equal(next.trades.find(t => t.symbol === "NEW")?.notional, "100");
  assert.equal(next.trades.find(t => t.symbol === "NEW")?.estimatedShares, "0.1");
});
