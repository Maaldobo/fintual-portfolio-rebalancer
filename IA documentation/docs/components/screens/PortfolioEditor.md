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

The editor waits 160 ms after eligible edits before posting to `/api/workspace/preview`. [LatestPreview](../../../../web/reactivity.mjs) ignores superseded responses. The editor retains the revision, resolved name, initial funds and allocations shown during review. The confirmed `POST /api/workspace/save` uses those values. The [workspace service](../../../../src/workspace-service.ts) checks the revision and rebuilds the proposal before writing it.

**A new revision clears approval, including while a save is pending.** If the save fails, the editor preserves the draft and returns to **Distribución**. Wait for the refreshed preview and select **Revisar portafolio**. Check the updated value and targets and tick the box again. This also applies to a failed request at the same revision. If the response was interrupted, check whether the changes were already saved before retrying.

In the [two-tab verification](../../../../docs/sessions/SESSION-2026-12-22-editor-and-redistribution.md), AAPL moved from 200 to 400 during a delayed save. The server rejected the old revision. The updated review showed 2,100 instead of 1,500 and required new confirmation. [Editor regression tests](../../../../test/editor-retry.test.ts) also cover a failed connection and generated defaults.

[Search tests](../../../../test/quote-search.test.ts), [allocation tests](../../../../test/proportional-allocation.test.ts), [adjustment tests](../../../../test/adjustment-regression.test.ts) and [workspace tests](../../../../test/workspace.test.ts) cover the input rules and persistence examples above.
