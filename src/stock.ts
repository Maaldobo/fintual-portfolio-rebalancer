import type { Decimal } from "decimal.js";
import { positivePrice } from "./decimal.ts";

/** A stock identity with the latest quote supplied by the caller. */
export class Stock {
  readonly symbol: string;
  #price: Decimal | undefined;

  constructor(symbol: string, initialPrice?: string) {
    if (typeof symbol !== "string" || !/^[A-Z0-9][A-Z0-9.-]{0,14}$/.test(symbol.trim().toUpperCase())) {
      throw new Error("Invalid stock symbol");
    }
    this.symbol = symbol.trim().toUpperCase();
    if (initialPrice !== undefined) this.currentPrice(initialPrice);
    // Public identity is fixed; private quote updates remain possible in JavaScript.
    Object.freeze(this);
  }

  /** Receive the last available price; invalid updates preserve the last good quote. */
  currentPrice(lastAvailablePrice: string): string {
    const validated = positivePrice(lastAvailablePrice);
    this.#price = validated;
    return validated.toFixed();
  }

  /** Read-only access for a synchronous rebalance snapshot. */
  priceSnapshot(): string {
    if (this.#price === undefined) throw new Error(`Missing price: ${this.symbol}`);
    return this.#price.toFixed();
  }
}
