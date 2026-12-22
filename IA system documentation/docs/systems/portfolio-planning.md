# Portfolio planning

[Systems](INDEX.md) · [Target removal](target-removal.md) · [Simulated execution](simulated-execution.md)

[`Portfolio.rebalance()`](../../../src/portfolio.ts) answers one question. At the latest supplied prices, how much of each stock should the portfolio buy or sell to reach its target weights? It returns a [`RebalancePlan`](../../../src/types.ts) and leaves all share counts, quotes and cash unchanged.

## Read a plan

Run `npm run demo` from the project root. The [example](../../../src/example.ts) holds two shares each of AAPL and META, with zero cash. The two positions have equal share counts but different market values.

| Symbol | Price | Current value | Target weight | Target value | Proposed trade | Estimated shares |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| AAPL | 200 | 400 | 60% | 600 | Buy 200 | 1 |
| META | 300 | 600 | 40% | 400 | Sell 200 | 0.666666666666666666666667 |

The excess value of META funds the AAPL purchase. The exact amount to sell is 200. Dividing it by 300 produces a repeating decimal, so the plan reports an estimate of the share quantity. Use `notional` for monetary comparisons.

## From quotes to trades

1. [Capture prices](../../../src/collections.ts) for the union of holdings and targets. A single `Stock` instance shared across both lists is read once. Separate instances for the same symbol must agree on price.
2. [Value each holding](../../../src/valuation.ts) as `shares × price`. An unheld target starts with zero shares. Add cash to the sum of the holdings to obtain `totalValue`.
3. [Compare values](../../../src/rebalance.ts) using `targetValue = totalValue × percentage / 100`. A holding absent from the targets gets zero weight. A positive `targetValue − currentValue` produces a buy. A negative difference produces a sale. Zero produces no trade.
4. Return the absolute difference as `notional` and divide by the captured price for `estimatedShares`, rounded to 24 significant digits. Trades are sorted by symbol for display. A portfolio already at target or with zero capital returns an empty list.

With one currency, fractional shares and no trading costs, planned purchases equal planned sales plus starting cash. A price change can change the total between plans. The optional [simulator](simulated-execution.md) has a separate rounding policy for the quantities it can actually fill.

## Configure, reprice and export

| Operation | Contract and recovery |
| --- | --- |
| [`Stock.currentPrice(lastAvailablePrice)`](../../../src/stock.ts) | Supply a positive decimal string. Set the first price before constructing the portfolio. An invalid update preserves the previous quote. The caller controls freshness. Recalculate after changing prices. Earlier plans retain their original values. |
| `new Portfolio(positions, allocations, cash?)` | Provide `{ stock, shares }` and `{ stock, percentage }` records. Symbols are trimmed and uppercased. Each symbol may appear once per list. Weights must sum to exactly 100. Cash defaults to `"0"`. |
| `configure(positions, allocations, cash?)` | Replace both lists together. Omit cash to keep its current balance. A failed replacement leaves the prior configuration active. |
| `configuration()` | Returns editable copies of quantities and weights that retain live stock references. Prefer one stock object per symbol. If two sources disagree, align their prices before retrying planning or export. |
| `snapshot()` | Returns plain data with one checked price per symbol, including zero shares for unheld targets. The caller handles persistence. The [workspace](workspace.md) maintains its own shared market and revision. |

The [decimal parser](../../../src/decimal.ts) accepts unsigned plain decimal strings with up to 12 integer digits and eight fractional digits for quotes, shares and weights. Cash accepts up to 16 fractional digits. The project sets an 80-significant-digit calculation context with half-even rounding.

## Planning scenarios

Each link opens the underlying JSON. Amounts in the last two columns are monetary values. The first seven cases start with four META and six AAPL shares priced at 100, with target weights of 40% and 60%. Each row starts from its own baseline.

| Scenario | Initial → repriced total | Sell | Buy |
| --- | ---: | --- | --- |
| [Unchanged prices](../../../docs/snapshots/balanced.json) | 1000 → 1000 | None | None |
| [META up 900%](../../../docs/snapshots/meta-rally.json) | 1000 → 4600 | META 2160 | AAPL 2160 |
| [META down 99%](../../../docs/snapshots/meta-crash.json) | 1000 → 604 | AAPL 237.6 | META 237.6 |
| [META up 900%, AAPL down 99%](../../../docs/snapshots/opposite-shocks.json) | 1000 → 4006 | META 2397.6 | AAPL 2397.6 |
| [Both up 900%](../../../docs/snapshots/uniform-rally.json) | 1000 → 10000 | None | None |
| [META down 99%, AAPL up 900%](../../../docs/snapshots/reversed-shocks.json) | 1000 → 6004 | AAPL 2397.6 | META 2397.6 |
| [META near zero](../../../docs/snapshots/near-zero.json) | 1000 → 600.00000004 | AAPL 239.999999976 | META 239.999999976 |
| [One symbol at 100%](../../../docs/snapshots/single-stock.json) | 1000 → 1000 | None | None |
| [Three fractional weights](../../../docs/snapshots/three-decimal-weights.json) | 100 → 100 | AAA 37.5 | BBB 12.5, CCC 25 |
| [Four stocks at 25/35/15/25](../../../docs/snapshots/four-custom.json) | 1500 → 1500 | AAPL 225 | AMZN 75, MSFT 125, NVDA 25 |
| [Same targets after repricing](../../../docs/snapshots/four-custom-shock.json) | 1500 → 4362 | MSFT 2473.3 | AAPL 1030.5, AMZN 790.5, NVDA 652.3 |
| [Five symbols, EEE at 0%](../../../docs/snapshots/five-with-zero-target.json) | 500 → 500 | AAA 50, EEE 100 | CCC 50, DDD 100 |
| [Eight unequal positions](../../../docs/snapshots/eight-custom.json) | 360 → 360 | STK5 32, STK6 24, STK7 16, STK8 8 | STK1 8, STK2 16, STK3 24, STK4 32 |

A uniform rise leaves relative weights unchanged. In the META rally, the four shares are now worth 4,000. Their target is 40% of 4,600, or 1,840. The difference of 2,160 funds the AAPL purchase. A near-zero quote can imply a very large quantity even though the purchase amount stays bounded. This model assumes fractional shares and does not model available liquidity.

The [scenario definitions](../../../examples/scenarios.ts) drive the [generated report](../../../docs/SNAPSHOTS.md). When fixtures change, compare these amounts with `plan.trades` in the linked files. The table describes planned trades only.

## Verify the behavior

[Portfolio tests](../../../test/portfolio.test.ts) cover direction, conservation and input limits. [Repricing tests](../../../test/price-changes.test.ts) check 200 deterministic updates against an independent integer calculation. [Configuration tests](../../../test/custom-configurations.test.ts) cover replacement and rollback. [Quote tests](../../../test/quote-sources.test.ts) cover conflicts across roles and export.
