# Editor approval and redistribution · 2026-12-22

[Editor guide](../../IA%20documentation/docs/components/screens/PortfolioEditor.md) · [HTTP contract](../../IA%20system%20documentation/docs/systems/workspace.md#http-reference) · [Test matrix](../TEST_MATRIX.md) · [Original findings](SESSION-2026-12-22-portfolio-documentation.md)

**Findings 1 and 2 closed in v18.** The [v17 recovery changes](SESSION-2026-12-22-snapshot-recovery.md) addressed finding 3. This follow-up covers the browser editor and the two workspace routes for previewing and saving a portfolio.

## Finding 1 · Keep approval tied to the reviewed proposal

The [earlier browser run](SESSION-2026-12-22-editor-retry.md) showed that the editor could send a new revision with approval from an older preview. A poll arrived during a pending save. The editor ignored the update while busy, then reconstructed the request from the current state on retry.

In `ed61eb2` the [editor](../../web/portfolio-ui.js) retains the preview request with its revision, resolved name, funding and final weights. It checks the revision again at the point of saving. A revision change clears the review even while a save is pending. A failed request returns to allocation with the draft intact and requests another preview. The user must open the new review and approve it before retrying.

### Two-tab verification on `4b7c60c`

This check used the real integrated browser, the local [HTTP server](../../web/server.ts) and an empty data directory. A temporary wrapper delayed only the first save until 9.5 seconds after a price edit. The browser kept its normal five-second polling interval. Quotes, responses, file writes and screen controls came from the application. The delay reproduced the request order without changing the shipped server.

Weights in this table follow AAPL, MSFT, NVDA and AMZN.

| Action | Observed result |
| --- | --- |
| In tab A, choose **Ajustar**, rename the portfolio to `QA stale preview` and review 30%, 30%, 15% and 25%. Confirm and save at revision 0. | The review showed 1,500. The initial saved weights were 25%, 35%, 15% and 25%. |
| While that request is pending, change AAPL from 200 to 400 in tab B. | Revision 1 valued three AAPL shares 600 higher, bringing the portfolio to 2,100. A poll returned tab A to allocation. Review stayed disabled while the save was pending. |
| Release the first request after the poll. | The server rejected revision 0 with HTTP 400 after 9,770 ms. The revision 1 file retained the original name and weights. The editor preserved the draft and requested a fresh preview of revision 1. |
| Select **Revisar portafolio** again. | The review showed 2,100 and the edited weights. The confirmation was unchecked and **Guardar portafolio en JSON** was disabled. |
| Check the box, save and reload. | The revision 1 request returned HTTP 200. Revision 2 contained the new name and 30%, 30%, 15% and 25%. The reloaded total was 2,100. |
| As a control, approve another preview without saving. In tab B restore AAPL to 200. | Revision 3 returned tab A to allocation. The next review showed 1,500, an unchecked box and a disabled save button. Cancel preserved the saved targets. |

The request log contained exactly two save attempts with a successful revision 1 preview between them. The three JSON files held the same share counts (3, 1, 2 and 2), zero cash and no execution receipt. Recalculating the totals from stored prices and shares gave 2,100, 2,100 and 1,500.

## Finding 2 · Validate the redistribution method

In `4b7c60c` the [workspace service](../../src/workspace-service.ts) validates the method before it builds a preview or saves an account. Removing a saved target requires `manual` or `proportional`. Other requests may omit the field. Invalid values return HTTP 400 without changing the workspace or writing a file.

As an additional browser check, removing NVDA at revision 3 left 85% assigned. Review stayed disabled until **Balancear en proporción** converted the edited weights into 35.29411765% AAPL, 35.29411765% MSFT and 29.4117647% AMZN. The browser submitted `manual` with those weights for preview. Cancelling left revision 3 unchanged.

## Regression evidence

| Cases | Baseline `28134cf` | Fixed `4b7c60c` |
| --- | --- | --- |
| [T190–T194, editor](../../test/editor-retry.test.ts) | 4 failed, 1 passed | 5 passed |
| [T195–T199, HTTP](../../test/redistribution-http.test.ts) | 3 failed, 2 passed | 5 passed |

Run `node --test test/editor-retry.test.ts test/redistribution-http.test.ts` for the ten cases. Run `npm run check` for TypeScript and all 199 automated tests. The editor suite loads the real editor with [Node module hooks](https://nodejs.org/download/release/v24.15.0/docs/api/module.html#moduleregisterhooksoptions), controlled form elements and [mock timers](https://nodejs.org/download/release/v24.15.0/docs/api/test.html#class-mocktimers). The HTTP tests use a loopback server and temporary files. The two-tab run is separate from the automated count.

## Limits and follow-up

An interrupted response may follow a successful write. Inspect the current portfolio before resubmitting, especially when creating an account. Each API caller is responsible for showing its user a fresh review. The server validates revision, input and confirmation but cannot prove what a separate client displayed. Repeat the two-tab check if the editor's polling or save sequence changes.
