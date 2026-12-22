import type { Decimal } from "decimal.js";
import { D, nonNegativeDecimal } from "./decimal.ts";
import { Stock } from "./stock.ts";
import type { Allocation, Position } from "./types.ts";

export interface Collections {
  readonly sources: {
    readonly positions: ReadonlyMap<string, Stock>;
    readonly allocations: ReadonlyMap<string, Stock>;
  };
  readonly holdings: ReadonlyMap<string, Decimal>;
  readonly allocated: ReadonlyMap<string, Decimal>;
}

/** Copy structural inputs; retain Stock references for future quote updates. */
export function collectInputs(stocks: readonly Position[], targets: readonly Allocation[]): Collections {
  // A symbol can have a distinct live Stock in each role, even at the same price.
  const positions = new Map<string, Stock>();
  const allocations = new Map<string, Stock>();
  const holdings = new Map<string, Decimal>();
  const allocated = new Map<string, Decimal>();
  for (const { stock, shares } of stocks) {
    if (!(stock instanceof Stock)) throw new Error("Expected a Stock quote");
    if (holdings.has(stock.symbol)) throw new Error(`Duplicate holding: ${stock.symbol}`);
    positions.set(stock.symbol, stock);
    holdings.set(stock.symbol, nonNegativeDecimal(shares, "Shares"));
  }
  let total = new D(0);
  for (const { stock, percentage } of targets) {
    if (!(stock instanceof Stock)) throw new Error("Expected a Stock quote");
    if (allocated.has(stock.symbol)) throw new Error(`Duplicate allocation: ${stock.symbol}`);
    allocations.set(stock.symbol, stock);
    const weight = nonNegativeDecimal(percentage, "Percentage");
    if (weight.gt(100)) throw new Error("Percentage must not exceed 100");
    allocated.set(stock.symbol, weight);
    total = total.plus(weight);
  }
  if (!total.eq(100)) throw new Error("Allocations must total exactly 100%");
  return { sources: { positions, allocations }, holdings, allocated };
}

/** Capture every quote once per call; reject different prices for one symbol. */
export function capturePrices(sources: Collections["sources"]): ReadonlyMap<string, Decimal> {
  const prices = new Map<string, Decimal>();
  for (const [symbol, stock] of sources.positions) {
    prices.set(symbol, new D(stock.priceSnapshot()));
  }
  for (const [symbol, stock] of sources.allocations) {
    if (sources.positions.get(symbol) === stock) continue;
    const price = new D(stock.priceSnapshot());
    const previous = prices.get(symbol);
    if (previous !== undefined && !previous.eq(price)) throw new Error(`Conflicting prices for ${symbol}`);
    prices.set(symbol, price);
  }
  return prices;
}

/** Build and validate a complete replacement before it can become active. */
export function prepareInputs(stocks: readonly Position[], targets: readonly Allocation[]): Collections {
  const inputs = collectInputs(stocks, targets);
  capturePrices(inputs.sources);
  return inputs;
}
