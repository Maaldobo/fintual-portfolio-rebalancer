import type { Stock } from "./stock.ts";

export interface Position {
  readonly stock: Stock;
  readonly shares: string;
}
export interface Allocation {
  readonly stock: Stock;
  /** Percent, not a proportion: "40" means 40%. */
  readonly percentage: string;
}
export interface Trade {
  readonly symbol: string;
  readonly side: "BUY" | "SELL";
  readonly currentPrice: string;
  readonly currentValue: string;
  readonly targetValue: string;
  /** Positive monetary value in the common currency of all quotes. */
  readonly notional: string;
  /** Indicative fractional shares, rounded to 24 significant decimal digits. */
  readonly estimatedShares: string;
}
export interface RebalancePlan {
  readonly totalValue: string;
  readonly trades: readonly Trade[];
}
