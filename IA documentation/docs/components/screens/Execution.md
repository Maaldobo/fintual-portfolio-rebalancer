# Simulated execution

[Screen index](../../INDEX.md) · [Home](Home.md) · [Market](Market.md) · [Portfolio editor](PortfolioEditor.md)

Select **Rebalancear simulado** on a portfolio card to review how the saved targets would change its holdings. The simulation uses local quotes and writes a workspace snapshot after confirmation. It never submits orders to a broker.

## Review a complete example

Start with the [initial portfolio](../../../../src/web-service.ts) at its original quotes. In **Ajustar**, remove NVDA and save targets of 30% AAPL, 40% MSFT and 30% AMZN. The account still holds its two NVDA shares. At this point, only the targets have changed.

**Operaciones** (trades) requests `POST /api/workspace/rebalance/preview` with the portfolio ID and workspace revision. The [execution panel](../../../../web/execution-ui.js) displays the proposed quantities, prices and monetary amounts. **Resultado** (result) then compares holdings and cash and charts the projected distribution.

| Symbol | Price | Before | Trade | Amount | After | Final weight |
| --- | ---: | ---: | --- | ---: | ---: | ---: |
| AAPL | 200 | 3 | Sell 0.75 | 150 | 2.25 | 30% |
| NVDA | 100 | 2 | Sell 2 | 200 | 0 | 0% |
| AMZN | 150 | 2 | Buy 1 | 150 | 3 | 30% |
| MSFT | 400 | 1 | Buy 0.5 | 200 | 1.5 | 40% |

Sales fund the 350 in purchases. Cash remains zero and the portfolio is worth 1,500 before and after execution at these quotes. For other prices, [simulateExecution()](../../../../src/simulated-execution.ts) rounds **final share counts** down to eight decimals and keeps the residual as cash. A small planned monetary adjustment may produce no executable share change.

## Confirm or discard

**Confirmar** summarizes the number of buys and sells, totals, residual cash and reviewed revision. Tick the checkbox and select **Confirmar y ejecutar simulación**. The browser sends only `id`, `revision` and `confirmed: true` to `POST /api/workspace/rebalance/execute`.

The [workspace service](../../../../src/workspace-service.ts) recomputes the trades at the submitted revision, records the latest receipt in `lastRebalance` and writes the updated workspace before returning it. The browser refreshes the cards from that response.

| Situation | Next action |
| --- | --- |
| No executable quantity changes | The review cannot advance. Close it without creating another receipt. |
| A quote or saved configuration changes | Use **Volver a calcular** to request a fresh preview. Any newer workspace revision invalidates the old proposal. |
| You go back or cancel | Going back clears the checkbox. **Cancelar rebalanceo** closes the review without executing. |
| Execution returns an error | Check the latest holdings before recalculating. The panel discards the proposal and returns to the first step. |

[Execution tests](../../../../test/execution.test.ts) cover this example, stale revisions, duplicate submissions, failed persistence, receipt recovery and value conservation. [Stress tests](../../../../test/execution-stress.test.ts) combine symbol changes and price shocks. Neither suite substitutes for checking the rendered chart in a browser.
