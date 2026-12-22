# Mock market

[Screen index](../../INDEX.md) · [Home](Home.md) · [Portfolio editor](PortfolioEditor.md) · [Simulated execution](Execution.md)

Open **Mercado mock** from the navigation bar or **Ver mercado completo** from Home. All portfolios share the same ten synthetic quotes. Changing a price revalues every exposed portfolio without changing the number of shares held.

## Change one quote

Choose a mode, enter the value and select **Aplicar**. These examples each start with AAPL at 200.

| Mode | Input | New price | Rule |
| --- | --- | ---: | --- |
| **Precio** (price) | `220` | 220 | Supply the new positive price directly. |
| **Variación %** (percentage change) | `+10` | 220 | Apply the percentage to the current price. |
| **Variación %** | `-25` | 150 | Enter a signed decimal without a percent sign. |

[Quote validation](../../../../src/mock-market.ts) accepts percentage changes greater than −100% and up to +1,000%, with up to eight fractional digits. It rounds the resulting price to eight decimal places using half-even rounding. The [price validator](../../../../src/decimal.ts) rejects zero, including a result rounded to zero. Direct prices use plain decimal strings with up to 12 integer and eight fractional digits.

The [market table](../../../../web/market-ui.js) sends `revision`, `symbol`, `kind` and `value` to `POST /api/market/edit`. It disables the button while the request is pending. Success clears the field and updates the workspace immediately. Failure leaves the input available for correction. A percentage uses the quote current at submission, so check the row again if the price moved while you were typing.

## Move the entire market

**Simular subidas y bajadas** posts the current revision to `/api/market/simulate`. The simulator draws changes between −10% and +10% in steps of 0.01 percentage points. A zero draw becomes +0.01%. Each symbol keeps its old price as the reference for the latest change.

The [server](../../../../web/server.ts) checks the simulation deadline every second and on workspace reads. A full simulation resets the ten-minute deadline. An individual quote edit leaves it unchanged. The [browser countdown](../../../../web/app.js) uses server timestamps and the elapsed time since the last accepted response. Another tab can see the new revision on its next poll.

## Recover from a rejected update

If the revision changed, wait for the latest workspace, check the new price and retry only if the change still makes sense. The [workspace service](../../../../src/workspace-service.ts) checks the revision before committing. Successful updates invalidate older rebalance previews.

[Workspace tests](../../../../test/workspace.test.ts) exercise invalid inputs, the ten-minute boundary with a controlled clock, immediate HTTP revaluation and reload. The clock test does not establish a real browser refresh deadline.
