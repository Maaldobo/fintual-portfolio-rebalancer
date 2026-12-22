import type { Decimal } from "decimal.js";
import type { RebalancePlan, Trade } from "./types.ts";

/** Pure allocation comparison; a negative difference means sell excess value. */
export function planTrades(
  prices: ReadonlyMap<string, Decimal>, values: ReadonlyMap<string, Decimal>,
  allocated: ReadonlyMap<string, Decimal>, totalValue: Decimal,
): RebalancePlan {
  const trades: Trade[] = [];
  for (const [symbol, price] of prices) {
    const currentValue = values.get(symbol)!;
    const targetValue = totalValue.times(allocated.get(symbol) ?? 0).div(100);
    const difference = targetValue.minus(currentValue);
    if (difference.isZero()) continue;
    const notional = difference.abs();
    trades.push({
      symbol, side: difference.gt(0) ? "BUY" : "SELL", currentPrice: price.toFixed(),
      currentValue: currentValue.toFixed(), targetValue: targetValue.toFixed(),
      notional: notional.toFixed(),
      estimatedShares: notional.div(price).toSignificantDigits(24).toFixed(),
    });
  }
  // Alphabetic output order does not prescribe broker execution order.
  trades.sort((a, b) => a.symbol < b.symbol ? -1 : a.symbol > b.symbol ? 1 : 0);
  return { totalValue: totalValue.toFixed(), trades };
}
