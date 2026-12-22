import assert from "node:assert/strict";
import { test } from "node:test";
import { Decimal } from "decimal.js";

// Node runs each test file in a separate process. Load the portfolio only after
// its host has configured decimal.js, so we exercise clone creation itself.
test("portfolio arithmetic ignores exponent limits set before import", async () => {
  const previous = { maxE: Decimal.maxE, minE: Decimal.minE };
  try {
    Decimal.set({ maxE: 4, minE: -4 });
    const { Portfolio, Stock } = await import("../src/portfolio.ts");
    const a = new Stock("A", "10000");
    const b = new Stock("B", "10");
    const portfolio = new Portfolio([{ stock: a, shares: "10" }],
      [{ stock: a, percentage: "50" }, { stock: b, percentage: "50" }]);
    const plan = portfolio.rebalance();
    assert.equal(plan.totalValue, "100000");
    assert.deepEqual(plan.trades.map(t => [t.side, t.notional, t.estimatedShares]),
      [["SELL", "50000", "5"], ["BUY", "50000", "5000"]]);
    a.currentPrice("0.00000001");
    assert.equal(portfolio.rebalance().totalValue, "0.0000001");
    assert.deepEqual([Decimal.maxE, Decimal.minE], [4, -4]);
  } finally {
    Decimal.set(previous);
  }
});
