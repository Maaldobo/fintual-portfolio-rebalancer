import type { Decimal } from "decimal.js";
import { D } from "./decimal.ts";

/** Value fixed share counts with captured quotes, including unheld target stocks. */
export function valueHoldings(prices: ReadonlyMap<string, Decimal>, holdings: ReadonlyMap<string, Decimal>) {
  const values = new Map<string, Decimal>();
  let totalValue = new D(0);
  for (const [symbol, price] of prices) {
    const value = price.times(holdings.get(symbol) ?? 0);
    values.set(symbol, value);
    totalValue = totalValue.plus(value);
  }
  return { values, totalValue };
}
