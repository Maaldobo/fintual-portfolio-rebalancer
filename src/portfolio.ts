import { D } from "./decimal.ts";
import { RemovalDraft } from "./removal.ts";
import { prepareInputs, capturePrices } from "./collections.ts";
import type { Collections } from "./collections.ts";
import { valueHoldings } from "./valuation.ts";
import { planTrades } from "./rebalance.ts";
import type { Allocation, Position, RebalancePlan } from "./types.ts";

export { Stock } from "./stock.ts";
export type { Position, Allocation, Trade, RebalancePlan } from "./types.ts";

/** Configurable positions/targets and refreshable quotes; only proposes trades. */
export class Portfolio {
  #inputs: Collections;
  #revision = 0;
  #cash = new D(0);
  #parseCash(value: string) {
    if(typeof value!=="string" || !/^(?:0|[1-9]\d{0,11})(?:\.\d{1,16})?$/.test(value)) throw new Error("Invalid cash balance");
    return new D(value);
  }

  constructor(stocks: readonly Position[], allocated: readonly Allocation[], cash = "0") {
    this.#inputs = prepareInputs(stocks, allocated);
    this.#cash = this.#parseCash(cash);
  }

  /** Replace all positions and targets together; invalid changes preserve the old configuration. */
  configure(stocks: readonly Position[], allocated: readonly Allocation[], cash?: string): void {
    const nextCash = cash === undefined ? this.#cash : this.#parseCash(cash);
    const nextInputs = prepareInputs(stocks, allocated);
    this.#inputs = nextInputs;
    this.#cash = nextCash;
    this.#revision++;
  }

  /** Copy the editable structure without replacing either role's live quote. */
  configuration(): { positions: Position[]; allocations: Allocation[]; cash: string } {
    const { sources, holdings, allocated } = this.#inputs;
    return {
      cash: this.#cash.toFixed(),
      positions: Array.from(holdings, ([symbol, shares]) => ({
        stock: sources.positions.get(symbol)!, shares: shares.toFixed(),
      })),
      allocations: Array.from(allocated, ([symbol, percentage]) => ({
        stock: sources.allocations.get(symbol)!, percentage: percentage.toFixed(),
      })),
    };
  }

  /** Persist one validated quote per symbol, including targets we don't own yet. */
  snapshot() {
    const { sources, holdings, allocated } = this.#inputs;
    const prices = capturePrices(sources);
    return {
      cash: this.#cash.toFixed(),
      positions: Array.from(prices, ([symbol, price]) => ({
        symbol, price: price.toFixed(), shares: holdings.get(symbol)?.toFixed() ?? "0",
      })),
      allocations: Array.from(allocated, ([symbol, percentage]) => ({
        symbol, percentage: percentage.toFixed(),
      })),
    };
  }

  beginRemoval(symbols: readonly string[]): RemovalDraft {
    const revision = this.#revision;
    const config = this.configuration();
    return new RemovalDraft(config.allocations, symbols, targets => {
      if (revision !== this.#revision) throw new Error("Stale draft: configuration changed; start again");
      // Validate before dropping a target that could itself have conflicting quotes.
      capturePrices(this.#inputs.sources);
      this.configure(config.positions, targets);
    });
  }

  rebalance(): RebalancePlan {
    const prices = capturePrices(this.#inputs.sources);
    const { values, totalValue } = valueHoldings(prices, this.#inputs.holdings);
    return planTrades(prices, values, this.#inputs.allocated, totalValue.plus(this.#cash));
  }
}
