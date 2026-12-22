# Create or adjust a portfolio

[Screen index](../../INDEX.md) · [Home](Home.md) · [Market](Market.md) · [Simulated execution](Execution.md)

**Nuevo portafolio** creates simulated holdings from initial funds. **Ajustar** changes a portfolio’s name and targets while preserving its holdings and cash. To sell a removed holding, save the new targets and review a separate simulated execution.

## Follow the three steps

1. **Datos** (details). Enter a name of up to 80 characters and a positive deposit with up to eight decimal places. On creation, a blank name or amount uses a generated value shown before saving. Existing funds are read-only. The [details validator](../../../../web/presentation.mjs) preserves historical amounts such as `1.0000000200000001` during adjustment.
2. **Distribución** (allocation). Creation starts with four equal weights. Adjustment starts with saved targets. [Search](../../../../web/quote-search.mjs) waits 250 ms after typing, matches symbols or company names locally and excludes selected symbols. **Quitar** removes a row. **Repartido**, **Por repartir** and **Exceso** show the assigned, missing and excess weights. An incomplete allocation can show an unassigned pie slice. Excess or invalid inputs suppress the preview pie.
3. **Confirmar** (confirmation). **Revisar portafolio** requires a valid preview and exactly 100% assigned. Check the name, funds, targets and proposed trades, tick the confirmation box and select **Guardar portafolio en JSON**. Going back clears confirmation. **Cancelar** discards the draft.

## Choose how to redistribute a removed target

Removing a previously saved target requires a decision. The [editor](../../../../web/portfolio-ui.js) offers three ways to make that choice.

| Choice | Basis for the new weights | Request to the server |
| --- | --- | --- |
| **Definir nuevos porcentajes manualmente** | Enter the final percentages yourself. | `manual` with explicit weights |
| **Repartir proporcionalmente** | The server rescales the remaining **saved** targets. Newly added symbols start at zero. | `proportional` |
| **Balancear según los porcentajes actuales** | The browser rescales the **edited** weights, including any changes made before removal. | `manual` with the calculated weights |

For example, remove NVDA from the initial targets of 25% AAPL, 35% MSFT, 15% NVDA and 25% AMZN. Using the saved proportions produces 29.41176471%, 41.17647059% and 29.41176470% for AAPL, MSFT and AMZN. If you first change the remaining rows to 20, 30 and 0, balancing the edited weights produces 40%, 60% and 0%.

**Balancear en proporción** beside the selected stocks uses those same edited weights whenever the sum falls short or runs over. The [allocation helper](../../../../web/allocation.mjs) distributes rounding remainders in units of 0.00000001 percentage points, breaking ties by symbol. A zero sum has no proportions to preserve. Enter a positive weight first.

## Preview, save and retry

The editor waits 160 ms after eligible edits before posting to `/api/workspace/preview`. [LatestPreview](../../../../web/reactivity.mjs) ignores superseded responses. A new workspace revision normally triggers another preview. Only a confirmed `POST /api/workspace/save` writes the portfolio. The [workspace service](../../../../src/workspace-service.ts) validates the submitted revision and recalculates the proposal.

**After a failed save, choose Cancelar, check the latest portfolio and reopen Ajustar.** Reapply any unsaved changes and review the updated values before confirming. If the workspace changed while the save was pending, the editor can keep the old confirmation checked and enable saving again. Retrying immediately can submit the latest revision with the previous approval.

The [two-tab browser check](../../../../docs/sessions/SESSION-2026-12-22-editor-retry.md) confirmed this behavior with a deliberately delayed first save. The preview still showed 1,500 when the workspace was worth 2,100. The retry saved the edited targets without a new preview or confirmation. Reloading confirmed the change. In the control run, a price change with no save pending cleared the confirmation as expected.

[Search tests](../../../../test/quote-search.test.ts), [allocation tests](../../../../test/proportional-allocation.test.ts), [adjustment tests](../../../../test/adjustment-regression.test.ts) and [workspace tests](../../../../test/workspace.test.ts) cover the input rules and persistence examples above.
