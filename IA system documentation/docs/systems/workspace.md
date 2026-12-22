# Workspace, quotes and local storage

[Systems](INDEX.md) · [Target removal](target-removal.md) · [Simulated execution](simulated-execution.md)

The workspace owns one market and a list of portfolios. A quote change revalues every account holding the symbol. A target change affects only one account. Both changes advance the same workspace revision, so either can invalidate a pending review.

## Follow a quote through the system

This data flow follows the current browser application. Arrows represent requests or data passed between layers.

```mermaid
flowchart TD
    Editor["Market editor"] -->|POST price or percentage| Server["Local HTTP server"]
    Server -->|editQuote| Service["WorkspaceService"]
    Timer["Timer or due workspace read"] -->|tick| Service
    Service -->|validate or simulate| Quotes["Mock market"]
    Quotes -->|revised quotes| Candidate["Candidate workspace"]
    Candidate -->|validate and write| Disk["New workspace JSON"]
    Disk -->|successful write| Active["Active revision"]
    Active -->|positions, targets, cash and prices| Core["Portfolio.rebalance()"]
    Core -->|account values and plans| State["Workspace response"]
    State -->|accept| Views["Home, market and account views"]
```

The [market editor](../../../web/market-ui.js) uses the [shared JSON client](../../../web/common.js). The [server](../../../web/server.ts) routes requests to [WorkspaceService](../../../src/workspace-service.ts). It uses [quoteUpdate or simulateMarket](../../../src/mock-market.ts), builds a [Portfolio](../../../src/portfolio.ts) for each account and sums its total in decimal arithmetic. The [browser coordinator](../../../web/app.js) ignores responses older than its current revision. It polls every five seconds and also accepts the response to an edit immediately.

## Run a clean workspace

Run `npm run web` from the project root. Use the exact `http://127.0.0.1:port` address printed by the server. The default port is assigned by the operating system. Set `PORT` to request a specific one. The default storage folder is `data/` under the project root. To inspect the seed without touching existing portfolios, start a second instance with a separate folder.

```sh
# POSIX shell
PORTFOLIO_DATA_DIR="$(mktemp -d)" npm run web
```

```powershell
# PowerShell in a fresh terminal
$env:PORTFOLIO_DATA_DIR = Join-Path ([IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString())
npm.cmd run web
```

Stop the process with Ctrl+C. Retain the directory path if you want to reopen that workspace. Run only one server per data directory. Revision checks compare with in-memory state and do not coordinate independent processes.

## HTTP reference

The [router](../../../web/server.ts) accepts a `Host` matching `127.0.0.1:<port>`. If an `Origin` is present it must equal `http://` followed by that host. For POST requests send exactly `Content-Type: application/json`. Use JSON numbers for revisions, JSON booleans for confirmations and **strings for prices, quantities, funds and percentages**.

| Method and path | Request | Successful response and effects |
| --- | --- | --- |
| `GET /api/workspace` | None | Current revision, total, market, server clock, next simulation time and portfolio views. Runs a due market tick first. |
| `POST /api/market/edit` | `revision`, `symbol`, `kind` of `price` or `percent`, `value` | Updates a single quote and returns the revalued workspace. |
| `POST /api/market/simulate` | `revision` | Simulates all ten quotes and resets the ten-minute deadline. |
| `POST /api/workspace/preview` | Portfolio draft | Returns `revision` and a candidate `portfolio`. Does not write a file. |
| `POST /api/workspace/save` | Draft plus `confirmed: true` | Rebuilds the candidate, saves a revision and returns the workspace. |
| `POST /api/workspace/rebalance/preview` | `revision` and portfolio `id` | Returns `before`, `after` and executable trades for review. |
| `POST /api/workspace/rebalance/execute` | `revision`, `id` and `confirmed: true` | Recomputes and applies fills, records a receipt and returns the workspace. |

The workspace endpoints use [Draft and Account](../../../src/workspace-service.ts). The three older routes `GET /api/state`, `POST /api/preview` and `POST /api/save` operate on the separate [single-portfolio service](../../../src/web-service.ts). They use a different revision and removal policy contract. The current editor uses the workspace routes.

### Create or adjust

The [editor](../../../web/portfolio-ui.js) binds confirmation to the reviewed values and revision. If a save fails or a newer revision arrives, obtain a fresh preview and ask for confirmation again. Direct clients must implement their own review step. The server can check the revision and `confirmed: true` but cannot verify what a client displayed. See the [verification notes](../../../docs/sessions/SESSION-2026-12-22-editor-and-redistribution.md).

For a new portfolio, omit `id`. Use the revision from the last read. This body creates a preview when the workspace is still at revision 0.

```json
{
  "revision": 0,
  "name": "Two holdings",
  "funds": "1000",
  "allocations": [
    { "symbol": "AAPL", "percentage": "60" },
    { "symbol": "MSFT", "percentage": "40" }
  ]
}
```

At the seed prices of 200 and 400, the result holds three AAPL shares and one MSFT share. Creation rounds each final quantity down to eight places and keeps any remainder in cash. Empty name and funds produce defaults independently. For a direct client, copy the preview's `portfolio.name` and `portfolio.initialFunds` into `name` and `funds` when saving, then add `confirmed: true`. Leave out the preview ID for a new account. The server prepares the draft again, so blank inputs can generate different values.

For an adjustment, include the existing account ID and the **complete** target list. Omit `funds` or send the unchanged original string. Adjusting preserves existing holdings and cash. If an old target is absent, supply `redistribution`. Both preview and save accept only `manual` or `proportional` whenever this field is present. An unsupported value returns HTTP 400 without writing a revision. See [how the two policies differ](target-removal.md). A saved target of zero can coexist with a positive holding until [execution](simulated-execution.md).

### Market timing and validation

The [market](../../../src/mock-market.ts) provides ten synthetic stocks. A percentage edit accepts values greater than −100 and at most +1,000, with up to eight fractional digits. It rounds the new price to eight decimal places using half-even rounding and rejects a result of zero. A simulation draws a change between −1,000 and +1,000 basis points per quote, replacing a zero draw with +1. An individual edit preserves the existing deadline.

The server checks the deadline every second and on workspace reads. A due tick simulates one update and sets the next deadline ten minutes ahead. The countdown in the browser is an estimate. Closing the server stops the timer.

## Persistence and recovery

1. Startup reads matching `portfolio-<revision>-<uuid>.json` files through the legacy service. With no matching legacy files, it uses the four-stock seed worth 1,500.
2. The workspace scans matching `workspace-<revision>-<uuid>.json` files, checks each and selects the highest revision stored **inside** the documents. With no workspace file, it initializes revision 0 from the legacy account. Subsequent legacy edits do not synchronize into a saved workspace.
3. A confirmed change or market update validates the next state and writes a new file with exclusive creation before replacing the active in-memory state. A snapshot stores schema 1, revision, market, portfolios and the next deadline. Rows, plans and portfolio totals are derived at read time.

The [snapshot reader](../../../src/snapshot-store.ts) validates **every matching file**, including older ones. The internal revision must be a safe integer starting at 1 for stored legacy portfolios or 0 for workspaces. Gaps are allowed. Two files in the same family cannot claim the same revision, even if the numbers in their filenames differ. The error identifies both files. A legacy portfolio and a workspace may share a revision.

The [workspace validator](../../../src/workspace-model.ts) runs during recovery and before a new snapshot is written.

| Field | Required checks |
| --- | --- |
| Header and market | Schema 1, a nonnegative safe integer deadline and ten distinct canonical stock symbols. Each quote needs a nonblank name and positive current and previous prices. |
| Portfolios | At least one account, distinct nonblank IDs, nonblank names up to 80 characters, valid holdings and targets, and nonnegative cash with up to 12 integer and 16 fractional digits. A legacy portfolio file may omit cash, which defaults to zero. Explicit `null` is invalid. |
| `initialFunds` | New accounts require a positive decimal string with up to 12 integer and eight fractional digits. For the imported `legacy` account, the starting value can be zero or use up to 26 integer and 16 fractional digits because it includes the combined value of ten positions and cash. Repricing leaves this value unchanged. |
| `lastRebalance`, when present | The execution time and source revision must be nonnegative safe integers. The source precedes the saved revision. The receipt must contain at least one trade, with at most one `BUY` or `SELL` per market symbol. |
| Each fill | Shares and price are positive decimal strings with up to 12 integer and eight fractional digits each. The recorded notional must equal their exact product, with up to 24 integer and 16 fractional digits. |

The validator reverses the trades using their recorded prices. It subtracts purchased shares and restores the cash spent. It adds sold shares back and removes the proceeds. Reconstructed quantities and the resulting cash must fall within their allowed nonnegative ranges. A later change to market prices or target weights does not invalidate a receipt. These checks establish internal consistency only. They cannot authenticate a file or independently verify the original deposit.

The write uses [Node's exclusive file flag](https://nodejs.org/download/release/v24.15.0/docs/api/fs.html#file-system-flags). It prevents overwriting that filename. A crash can still leave an incomplete file. There is no automatic pruning or cross-process locking. A long-running instance can accumulate many snapshots.

| Symptom | What to do |
| --- | --- |
| A save fails with HTTP 400 | Read the error and check the revision and redistribution method. For a stale revision, wait for the new preview or fetch the current state and preview the draft again. Review and confirm before submitting. If the response was interrupted, inspect the stored state first. |
| HTTP 403, 404, 413 or 415 | Check host and origin, exact method and path, the 16,384-character body limit and the exact JSON content type, respectively. |
| Startup fails on a stored file | Stop the server. Preserve the original directory. In a copy, isolate the damaged file and verify the restored revision, balances and targets before using the copy. An older file with invalid JSON or failing a validation check can block loading a newer one. |
| Two files claim the same revision | Keep both originals. Compare their contents with a trusted backup or confirmed activity in a separate copy. Resolve the conflict there and verify the restored balances before restarting. Filename order and modification time do not determine the winner. |
| New quotes cannot be saved | Check the resulting price and the directory's write permissions. A failed automatic tick logs the error and leaves the existing deadline in place. |

[Recovery tests](../../../test/storage-validation.test.ts) cover both file families. The [recovery review](../../../docs/sessions/SESSION-2026-12-22-snapshot-recovery.md) includes precision and restart examples. [Workspace tests](../../../test/workspace.test.ts) cover timing, shared quotes, funding, restart and stale drafts. [Legacy tests](../../../test/web.test.ts) check the separate save path. [Adjustment regressions](../../../test/adjustment-regression.test.ts) protect imported funding with more than eight fractional digits.
