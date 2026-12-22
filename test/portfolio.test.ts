import assert from "node:assert/strict";
import { test } from "node:test";
import { Decimal } from "decimal.js";
import { Portfolio, Stock } from "../src/portfolio.ts";
import type { Allocation, Position, RebalancePlan } from "../src/portfolio.ts";

const D = Decimal.clone({ precision: 80 });
const meta = new Stock("META", "300");
const aapl = new Stock("AAPL", "200");
const allocation: Allocation[] = [
  { stock: meta, percentage: "40" }, { stock: aapl, percentage: "60" },
];

function assertSelfFinancing(plan: RebalancePlan): void {
  let cash = new D(0);
  for (const trade of plan.trades) {
    cash = cash.plus(new D(trade.notional).times(trade.side === "SELL" ? 1 : -1));
    const postValue = new D(trade.currentValue).plus(
      new D(trade.notional).times(trade.side === "BUY" ? 1 : -1),
    );
    assert.equal(postValue.toFixed(), trade.targetValue);
  }
  assert.equal(cash.toFixed(), "0", "Sells must fund buys without external cash");
}

test("plans the requested 40/60 allocation by value, not by number of shares", () => {
  const plan = new Portfolio(
    [{ stock: meta, shares: "2" }, { stock: aapl, shares: "2" }], allocation,
  ).rebalance();
  assert.equal(plan.totalValue, "1000");
  assert.deepEqual(plan.trades, [
    { symbol: "AAPL", side: "BUY", currentPrice: "200", currentValue: "400",
      targetValue: "600", notional: "200", estimatedShares: "1" },
    { symbol: "META", side: "SELL", currentPrice: "300", currentValue: "600",
      targetValue: "400", notional: "200", estimatedShares: "0.666666666666666666666667" },
  ]);
  assertSelfFinancing(plan);
});

test("an already balanced portfolio generates no trades", () => {
  const first = new Stock("FIRST", "100");
  const second = new Stock("SECOND", "100");
  assert.deepEqual(new Portfolio(
    [{ stock: first, shares: "4" }, { stock: second, shares: "6" }],
    [{ stock: first, percentage: "40" }, { stock: second, percentage: "60" }],
  ).rebalance(), { totalValue: "1000", trades: [] });
});

test("sells an off-target holding and buys an unheld target", () => {
  const old = new Stock("OLD", "10");
  const fresh = new Stock("NEW", "5");
  const plan = new Portfolio(
    [{ stock: old, shares: "10" }], [{ stock: fresh, percentage: "100" }],
  ).rebalance();
  assert.deepEqual(plan.trades.map(t => [t.symbol, t.side, t.notional]),
    [["NEW", "BUY", "100"], ["OLD", "SELL", "100"]]);
  assertSelfFinancing(plan);
});

test("supports fractional holdings and decimal prices without binary-float dust", () => {
  const one = new Stock("ONE", "0.1");
  const two = new Stock("TWO", "0.2");
  const plan = new Portfolio(
    [{ stock: one, shares: "1.5" }, { stock: two, shares: "0.75" }],
    [{ stock: one, percentage: "50" }, { stock: two, percentage: "50" }],
  ).rebalance();
  assert.deepEqual(plan, { totalValue: "0.3", trades: [] });
});

test("accepts decimal percentages that total exactly 100", () => {
  const stocks = ["ONE", "TWO", "THREE"].map(s => new Stock(s, "1"));
  const plan = new Portfolio(
    [{ stock: stocks[0]!, shares: "10" }],
    stocks.map((stock, i) => ({ stock, percentage: ["33.33", "33.33", "33.34"][i]! })),
  ).rebalance();
  assertSelfFinancing(plan);
  assert.deepEqual(plan.trades.map(t => t.targetValue), ["3.333", "3.334", "3.333"]);
});

test("zero capital needs no trades, including an empty holdings collection", () => {
  assert.deepEqual(new Portfolio([], allocation).rebalance(), { totalValue: "0", trades: [] });
  assert.deepEqual(new Portfolio([{ stock: meta, shares: "0" }], allocation).rebalance(),
    { totalValue: "0", trades: [] });
});

test("zero-percent target liquidates its holding", () => {
  const plan = new Portfolio([{ stock: meta, shares: "1" }],
    [{ stock: meta, percentage: "0" }, { stock: aapl, percentage: "100" }]).rebalance();
  assert.equal(plan.trades.find(t => t.symbol === "META")?.side, "SELL");
  assertSelfFinancing(plan);
});

test("snapshots inputs and is deterministic without executing trades", () => {
  const holdings: Position[] = [{ stock: meta, shares: "2" }, { stock: aapl, shares: "2" }];
  const targets = allocation.map(a => ({ ...a }));
  const portfolio = new Portfolio(holdings, targets);
  const original = portfolio.rebalance();
  holdings[0] = { stock: meta, shares: "900" };
  targets[0]!.percentage = "1";
  assert.deepEqual(portfolio.rebalance(), original);
  assert.deepEqual(portfolio.rebalance(), original);
  const reversed = new Portfolio(
    [{ stock: aapl, shares: "2" }, { stock: meta, shares: "2" }], [...allocation].reverse(),
  );
  assert.deepEqual(reversed.rebalance(), original);
});

test("normalizes symbols and treats equivalent quote strings as the same price", () => {
  const original = new Stock(" meta ", "300.00");
  assert.equal(original.symbol, "META");
  assert.equal(original.priceSnapshot(), "300");
  assert.equal(new Portfolio([{ stock: original, shares: "1" }],
    [{ stock: meta, percentage: "100" }]).rebalance().trades.length, 0);
});

for (const value of ["0", "-1", "NaN", "Infinity", "1e3", "01", "", " 10", "1.000000001",
  "1000000000000"]) {
  test(`rejects invalid price ${JSON.stringify(value)}`, () => {
    assert.throws(() => new Stock("BAD", value));
  });
}

for (const value of ["-1", "NaN", "Infinity", "1e3", "1.000000001"]) {
  test(`rejects invalid holdings ${JSON.stringify(value)}`, () => {
    assert.throws(() => new Portfolio([{ stock: meta, shares: value }], allocation));
  });
}

for (const value of ["-1", "101", "NaN", "Infinity", "1e2", "0.000000001"]) {
  test(`rejects invalid allocation ${JSON.stringify(value)}`, () => {
    assert.throws(() => new Portfolio([], [{ stock: meta, percentage: value }]));
  });
}

test("rejects invalid symbols and runtime number inputs", () => {
  for (const symbol of ["", " ", "META!", "A".repeat(16)]) {
    assert.throws(() => new Stock(symbol, "1"));
  }
  assert.throws(() => new Stock("META", 0.1 as unknown as string));
});

test("rejects duplicate holdings, duplicate targets and conflicting quotes", () => {
  assert.throws(() => new Portfolio(
    [{ stock: meta, shares: "1" }, { stock: meta, shares: "2" }], allocation), /Duplicate holding/);
  assert.throws(() => new Portfolio([], [
    { stock: meta, percentage: "50" }, { stock: meta, percentage: "50" },
  ]), /Duplicate allocation/);
  assert.throws(() => new Portfolio(
    [{ stock: meta, shares: "1" }],
    [{ stock: new Stock("META", "301"), percentage: "100" }],
  ), /Conflicting prices/);
});

test("rejects missing or incomplete targets rather than inventing cash weights", () => {
  for (const allocated of [[], [{ stock: meta, percentage: "99.99" }],
    [{ stock: meta, percentage: "100" }, { stock: aapl, percentage: "0.01" }]]) {
    assert.throws(() => new Portfolio([], allocated), /total exactly 100/);
  }
});

test("preserves value and targets over 100 deterministic portfolio scenarios", () => {
  for (let n = 1; n <= 100; n++) {
    const a = new Stock("A", String(n));
    const b = new Stock("B", "7.13");
    const c = new Stock("C", "0.07");
    const plan = new Portfolio(
      [{ stock: a, shares: "3.125" }, { stock: b, shares: String(n + 1) }],
      [{ stock: a, percentage: String(n) }, { stock: c, percentage: String(100 - n) }],
    ).rebalance();
    assertSelfFinancing(plan);
    for (const trade of plan.trades) {
      assert(new D(trade.notional).gt(0));
      assert(new D(trade.targetValue).gte(0));
    }
  }
});

test("keeps its decimal context independent of a caller's global settings", () => {
  const previousPrecision = Decimal.precision;
  try {
    Decimal.set({ precision: 2 });
    const first = new Stock("ONE", "17.31");
    const second = new Stock("TWO", "29.17");
    const plan = new Portfolio(
      [{ stock: first, shares: "3.125" }, { stock: second, shares: "2.5" }],
      [{ stock: first, percentage: "37.125" }, { stock: second, percentage: "62.875" }],
    ).rebalance();
    assert.equal(plan.totalValue, "127.01875");
    assertSelfFinancing(plan);
  } finally {
    Decimal.set({ precision: previousPrecision });
  }
});

test("preserves exact finite-decimal targets at the input magnitude bounds", () => {
  const a = new Stock("A", "999999999999.99999999");
  const b = new Stock("B", "999999999999.99999999");
  const c = new Stock("C", "999999999999.99999999");
  const plan = new Portfolio(
    [{ stock: a, shares: "999999999999.99999999" },
      { stock: b, shares: "999999999999.99999999" }],
    [{ stock: a, percentage: "33.33333333" },
      { stock: b, percentage: "33.33333333" },
      { stock: c, percentage: "33.33333334" }],
  ).rebalance();
  // Independent integer oracle: scale(price)=scale(shares)=1e8,
  // scale(percentage / 100)=1e10; therefore the target has scale 1e26.
  const scaled = (2n * 99999999999999999999n ** 2n * 3333333333n).toString().padStart(27, "0");
  const expected = (scaled.slice(0, -26) + "." + scaled.slice(-26)).replace(/0+$/, "").replace(/\.$/, "");
  assert.equal(plan.trades.find(t => t.symbol === "A")?.targetValue, expected);
  assertSelfFinancing(plan);
});
