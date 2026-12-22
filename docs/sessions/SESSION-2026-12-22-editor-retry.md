# Portfolio editor retry after a price change · 2026-12-22

[Screen guide](../../IA%20documentation/docs/INDEX.md) · [Portfolio editor](../../IA%20documentation/docs/components/screens/PortfolioEditor.md) · [Earlier documentation review](SESSION-2026-12-22-portfolio-documentation.md)

> **Closed in v18.** The [repeat browser check](SESSION-2026-12-22-editor-and-redistribution.md) verified fresh approval after a rejected save. The sections below describe the original failure on `43f6b9d`.

**Finding 1 reproduced in a real browser. Medium priority.** A user could retry a rejected save while viewing the old portfolio value. The retry submitted the latest revision with the earlier confirmation. In this run it saved new target weights without a fresh review. The price change accounted for the entire increase in portfolio value. Saving the targets did not execute any trades.

## Test conditions

The check used two tabs in the integrated browser, one local server running the application at commit `43f6b9d` on `main`, and an isolated directory containing synthetic data. A test wrapper held only the first `POST /api/workspace/save` until about 9.5 seconds after the other tab changed a quote. This let the editor receive the new revision through its normal five-second polling cycle before the server handled the pending save.

The application code, preview and save handlers, market edits and JSON writes were real. The delay controlled the order of events. It does not measure how frequently this happens without an injected delay. The [earlier review](SESSION-2026-12-22-portfolio-documentation.md) used simulated controls and responses and established only that the editor sent a retry.

## Reproduction and observed results

All lists of weights below follow AAPL, MSFT, NVDA and AMZN in that order.

| Step | Action | Observation |
| --- | --- | --- |
| 1 | Open the initial portfolio in tab A and the market in tab B. | Revision 0 held three AAPL shares at 200. The portfolio was worth 1,500 with saved weights of 25%, 35%, 15% and 25%. |
| 2 | In tab A, choose **Ajustar**, set the name to `QA stale preview` and enter 30%, 30%, 15% and 25%. Select **Revisar portafolio**, check the confirmation box and click **Guardar portafolio en JSON**. Hold this first save as described above. | Tab A reviewed and submitted revision 0 at a value of 1,500. |
| 3 | In tab B, change AAPL from 200 to 400 and select **Aplicar**. Let tab A poll before releasing the first save. | The quote edit created revision 1. The additional value was 3 × (400 − 200) = 600, bringing the total to 2,100. |
| 4 | Observe tab A after the server rejects the first save. | The request returned HTTP 400 after 9,849 ms. Tab A displayed revision 1, but the preview still showed 1,500. The confirmation box remained checked and the save button was enabled. |
| 5 | Click save again without reopening the editor, requesting another preview or checking the box again. | The retry sent `revision: 1` and `confirmed: true` without an intervening preview of revision 1. HTTP 200 returned revision 2. |
| 6 | Inspect the revision 2 workspace JSON and reload the portfolio. | The saved targets were 30%, 30%, 15% and 25%. Revaluing the stored holdings at the saved prices gave 2,100, matching the reloaded view. |

## Control with no save pending

At revision 2, tab A opened a fresh preview and checked the confirmation box without submitting a save. Tab B returned AAPL from 400 to 200. Tab A received revision 3, returned to allocation editing and obtained a new preview. Selecting **Revisar portafolio** again showed a cleared checkbox and a disabled save button. The control draft was cancelled.

## Why the retry succeeds

The [browser coordinator](../../web/app.js) accepts a newer workspace revision and calls the [editor](../../web/portfolio-ui.js) to render it. During a pending save, `changed()` returns early because `busy` is true. The failure handler displays the error, then `progress()` can enable saving with the old proposal and checked box. The next call to `body()` reads `getState().revision` instead of the revision that the user reviewed.

The [workspace service](../../src/workspace-service.ts) rejected the outdated first request. The retry passed its revision check because the request now contained the latest revision. The service has no evidence that the user saw a proposal for that revision.

## Workaround and regression criteria

After a failed save, cancel the draft, inspect the latest workspace and reopen the portfolio. Reapply any unsaved edits and confirm the new preview.

The proposed correction is to bind the save to the reviewed proposal's revision, invalidate approval on failure or revision change and require a fresh preview and confirmation before retrying. Repeat both runs after a fix. The stale request must leave the saved targets unchanged, and the editor must block a second save until the user has reviewed and approved revision 1. The control should continue to clear approval when no save is pending.
