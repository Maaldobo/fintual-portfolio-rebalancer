import { D, nonNegativeDecimal, parseCash, positivePrice } from "./decimal.ts";
import { Portfolio, Stock } from "./portfolio.ts";
import type { Quote } from "./mock-market.ts";
import type { ExecutionTrade } from "./simulated-execution.ts";
import { isCounter, isRecord } from "./snapshot-store.ts";

export interface Target { symbol: string; percentage: string }
export interface Account {
  id: string;
  name: string;
  initialFunds: string;
  cash: string;
  positions: { symbol: string; shares: string }[];
  allocations: Target[];
  lastRebalance?: { executedAt: number; sourceRevision: number; trades: ExecutionTrade[] };
}
export interface Workspace {
  schema: 1;
  revision: number;
  market: Quote[];
  portfolios: Account[];
  nextSimulationAt: number;
}

type Holdings = Pick<Account, "positions" | "allocations" | "cash">;

export function workspacePortfolio(account: Holdings, market: readonly Quote[]): Portfolio {
  const stocks = new Map(market.map(q => [q.symbol, new Stock(q.symbol, q.price)]));
  function stock(symbol: string): Stock {
    const result = stocks.get(symbol);
    if (!result) throw Error(`Símbolo desconocido: ${symbol}`);
    return result;
  }
  return new Portfolio(
    account.positions.map(p => ({ stock: stock(p.symbol), shares: p.shares })),
    account.allocations.map(a => ({ stock: stock(a.symbol), percentage: a.percentage })),
    account.cash,
  );
}

function nonBlank(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

// Up to ten positions, each with a 12-digit price and quantity, plus cash.
// It can be zero, exceed a new deposit's limit and retain 16 fractional places.
const importedFunds = /^(?:0|[1-9]\d{0,25})(?:\.\d{1,16})?$/;
const fillAmount = /^(?:0|[1-9]\d{0,23})(?:\.\d{1,16})?$/;

function validateReceipt(
  receipt: unknown, revision: number, market: ReadonlySet<string>, holdings: Holdings,
): void {
  if (!isRecord(receipt) || !isCounter(receipt.executedAt) ||
      !isCounter(receipt.sourceRevision) || receipt.sourceRevision >= revision ||
      !Array.isArray(receipt.trades) || receipt.trades.length === 0) {
    throw Error("Invalid execution receipt");
  }

  // Repricing and target edits leave quantities and cash unchanged. Reverse
  // the latest fills using their original prices to check the prior balances.
  const positions = new Map(holdings.positions.map(p => [p.symbol, p.shares]));
  let priorCash = new D(holdings.cash);
  const traded = new Set<string>();
  for (const trade of receipt.trades) {
    if (!isRecord(trade) || !nonBlank(trade.symbol) || !market.has(trade.symbol) ||
        traded.has(trade.symbol) || (trade.side !== "BUY" && trade.side !== "SELL") ||
        typeof trade.shares !== "string" || typeof trade.price !== "string" ||
        typeof trade.notional !== "string" || !fillAmount.test(trade.notional)) {
      throw Error("Invalid execution trade");
    }
    const shares = nonNegativeDecimal(trade.shares, "Executed shares");
    const price = positivePrice(trade.price);
    const amount = shares.times(price);
    if (shares.isZero() || !amount.eq(trade.notional)) {
      throw Error("Invalid execution amount");
    }
    const current = new D(positions.get(trade.symbol) ?? "0");
    const buy = trade.side === "BUY";
    const priorShares = buy ? current.minus(shares) : current.plus(shares);
    nonNegativeDecimal(priorShares.toFixed(), "Pre-execution shares");
    priorCash = buy ? priorCash.plus(amount) : priorCash.minus(amount);
    traded.add(trade.symbol);
  }
  parseCash(priorCash.toFixed());
}

export function validateWorkspace(data: unknown): asserts data is Workspace {
  if (!isRecord(data) || data.schema !== 1 || !isCounter(data.revision) ||
      !isCounter(data.nextSimulationAt) || !Array.isArray(data.market) || data.market.length !== 10 ||
      !Array.isArray(data.portfolios) || data.portfolios.length === 0) {
    throw Error("Invalid workspace header");
  }

  const symbols = new Set<string>();
  for (const quote of data.market) {
    if (!isRecord(quote) || !nonBlank(quote.symbol) || !nonBlank(quote.name) ||
        typeof quote.price !== "string" || typeof quote.previousPrice !== "string" ||
        new Stock(quote.symbol, quote.price).symbol !== quote.symbol || symbols.has(quote.symbol)) {
      throw Error("Invalid market quote");
    }
    positivePrice(quote.previousPrice);
    symbols.add(quote.symbol);
  }

  const ids = new Set<string>();
  for (const account of data.portfolios) {
    if (!isRecord(account) || !nonBlank(account.id) || ids.has(account.id) ||
        !nonBlank(account.name) || account.name.length > 80 ||
        typeof account.initialFunds !== "string" || typeof account.cash !== "string" ||
        !Array.isArray(account.positions) || !Array.isArray(account.allocations)) {
      throw Error("Invalid portfolio metadata");
    }
    ids.add(account.id);
    if (account.id === "legacy" ? !importedFunds.test(account.initialFunds)
        : !nonNegativeDecimal(account.initialFunds, "Initial funds").gt(0)) {
      throw Error("Invalid initial funds");
    }
    // The core checks market membership, duplicates, decimals, cash and the target sum.
    const holdings = { positions: account.positions, allocations: account.allocations, cash: account.cash };
    workspacePortfolio(holdings, data.market);
    if (account.lastRebalance !== undefined) {
      validateReceipt(account.lastRebalance, data.revision, symbols, holdings);
    }
  }
}
