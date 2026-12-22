# Implementation history

These notes describe each release at the time of its review. Earlier test totals, interface layouts and verification limits belong to their respective releases. The [README](../README.md) describes the current API. The [test matrix](TEST_MATRIX.md) also records the v4 removal cases and the intermediate releases covered by separate reviews.

## v17 → v18

- The [editor](../web/portfolio-ui.js) submits the previewed revision and resolved values. A failure or revision change clears approval and preserves editable inputs.
- The [workspace service](../src/workspace-service.ts) rejects invalid redistribution methods before preview or save. Removing a target still requires a choice.
- [T190–T199](TEST_MATRIX.md) bring the automated suite to 199 tests. The [two-tab check](sessions/SESSION-2026-12-22-editor-and-redistribution.md) also verified the rejected save, refreshed preview, explicit approval and persisted targets in a real browser.

## v16 → v17

- The [snapshot reader](../src/snapshot-store.ts) rejects malformed files and repeated revisions before startup can select a saved state. Legacy portfolios and workspaces have independent revision sequences.
- The [workspace model](../src/workspace-model.ts) checks historical funding, reverses the latest recorded fills at execution prices to verify prior balances and preserves valid legacy precision.
- [T172–T189](TEST_MATRIX.md) bring the suite to 189 tests. The [browser retry check](sessions/SESSION-2026-12-22-editor-retry.md) confirmed an open editor issue under controlled latency.

## v15.2 → v16

- The [core](../src/collections.ts) retains each position’s and target’s quote source. If two sources disagree on the price of a symbol, planning, removal confirmation and export stop until the quotes match.
- The CLI and the single-portfolio web service share the [same representation of quantities and prices](../src/portfolio.ts). Each unpurchased target is saved with zero shares and a valid quote.
- The [arithmetic module](../src/decimal.ts) initializes its own decimal context even when the host changes the exponent limits of `decimal.js` before importing the module.
- Tables for portfolios with no trades now show each symbol and its value. The JSON examples retain their original amounts.
- The [matrix](TEST_MATRIX.md) includes ten new regression tests. The [v15 review](FINAL_REVIEW_V15.md) and [v14 step-by-step flows](WIZARD_V14.md) document the intermediate changes.

---

## v12 → v13

- The **Balancear en proporción** button originally appeared beside **Revisar portafolio** when the weights were below or above 100%.
- Users could explicitly scale the weights they had entered to exactly 100% at eight decimal places. This action did not save the portfolio.
- A zero total or invalid input blocked normalization and displayed a message. The progress indicator showed temporary excess allocations.
- Removing a target distinguished the proportions currently entered from the saved proportions, using the existing persistence contract.
- Eight new regression tests brought the total to 153. All passed, as did type checking. The browser walkthrough covered deficits, excess weights, zeros, removal and confirmation.

---

## v11 → v12

- The **Repartido**, **Por repartir** and **Exceso** indicators moved below the pie chart and its legend in **Distribución propuesta**.
- The same indicator block remained visible during review and returned to the chart when editing resumed.
- Checks covered syntax, browser placement, live updates and confirmation. The latest 145-test result came from the preceding v11 audit.
- A new view kept the original tab and its draft intact. No portfolio changes were saved and the project remained unpublished.

---

## v10 → v11

- The review rechecked the assignment checklist and updated the documentation to guide reviewers through the core before the extensions.
- The editor showed selected stocks and a **Quitar** button. Users could search by symbol or company name with a 250 ms debounce. The selector excluded duplicates.
- Six regression tests brought the total to 145. All passed along with type checking. The visual walkthrough left the stored portfolio unchanged.
- Invalidating a proposal cleared the previous validity status. On narrow screens, the table appeared before the chart.
- The AI log and the visible dialogue were updated through that release. Final approval and publication remained pending.

---

## v9 → v10

- Four sequential regression cases covered symbol additions, removals and price changes as large as +1000% and −99.9%. An independent `BigInt` calculation checked quantities and value conservation.
- The snapshots recorded purchases, sales, positions, cash and the JSON written to disk. They could be regenerated explicitly.
- Browser walkthroughs of S01 and S02 used isolated data. The table, legend and pie sectors agreed with JSON, and reloading preserved the result.
- Type checking and all 139 tests passed. The application and its arithmetic remained unchanged. The project was not published.

---

## v8 → v9

- Each portfolio gained a button to review the simulated buys and sells, resulting holdings, cash and pie chart.
- Execution required confirmation. Cancellation wrote nothing. The simulator rejected stale reviews and plans without quantity changes.
- A separate simulator supported share counts with up to eight decimal places and preserved the exact portfolio value by retaining the remainder as cash.
- The application saved the holdings and latest receipt in JSON, updated the display immediately and recovered the result on reload.
- Eleven new tests brought the total to 135. All passed along with type checking. A browser walkthrough covered cancellation, confirmation, execution and reload.
- The active portfolio table gained share counts. This release added no dependencies, executed no real trades and remained unpublished.

---

## v7 → v8

- A dynamic table compared current and target weights, including positions with a 0% target and targets without shares.
- The interface clarified that adjusting weights preserves quantities and proposes trades.
- Four new regression tests brought the total to 124. All passed along with type checking.
- The integrated browser showed four target rows and recalculated values after a manual simulation. The review could not reproduce the reported repricing failure.
- The final screenshot showed no overlap. The configuration and earlier versions were preserved. The project remained unpublished.

---

## v6 → v7

- Following the reference layout, the home page placed the total above compact quote cards and a vertical list of portfolios.
- The server summed current portfolio values using exact decimal arithmetic. The total included cash and reflected changes in market prices.
- The detailed market and portfolio views remained available.
- Three new regression tests brought the total to 120 passing tests. The integrated browser review covered the home page and navigation to the market. The private review file retained a screenshot.
- The review left holdings unchanged. The project remained unpublished.

---

## v5 → v6

- A shared market of ten simulated stocks supported a workspace with multiple portfolios.
- Users could wait for the server’s ten-minute update, simulate prices manually or edit a quote by price or percentage.
- The creation and adjustment forms tracked exact assigned, remaining and excess percentages. Saving required confirmation.
- The application generated a random name or initial funding only for blank fields and kept the proposed values stable through review.
- New portfolios received simulated holdings to eight decimal places and an explicit residual cash balance. The core accepted optional cash and preserved previous results when cash was zero.
- Portfolio cards displayed the current allocation as a pie chart alongside the value, cash and targets. Changing a price updated valuations while preserving share counts.
- A single snapshot contained the market and the portfolios. Migration preserved the original v5 data. The service rejected saves against stale revisions.
- All 117 tests passed, including the 93 previous cases and 24 new tests. The browser activation tool failed, leaving the v6 visual review pending. Older screenshots were kept with their original versions.
- The release added no dependencies. The project remained unpublished and the application had not been submitted.

---

## v4 → v5

- A custom interface in `web/` connected to the core classes through `web-service.ts` and local HTTP endpoints.
- Tables and pie charts used the same server response. The browser avoided duplicating the financial calculations.
- JSON persistence added revision checks, exclusive file creation and recovery. Cancellation discarded the draft without writing a file.
- Editing or cancelling invalidated the preview. The interface ignored out-of-order responses and blocked invalid saves.
- All 93 tests passed. Eight visual checks in Chrome included private screenshots and a comparison of the file hash before and after cancellation.
- The core, CLI, snapshots and original exercise constraints stayed in place. This release added no runtime dependencies.
- The project remained unpublished and the application had not been submitted.

---

## v2 → v3

- `Portfolio.configure` accepted all positions and targets together. It validated the replacement before applying it and retained the active configuration on failure. The caller could add or remove declared symbols and change quantities and weights.
- `prepareInputs` applied the same validations to the constructor and `configure`. The rebalancing formula stayed the same.
- The scenario runner and renderer accepted lists of assets, allowing reports with any number of symbols. Six custom cases joined the original seven price scenarios.
- Tests covered 1, 3, 4, 5, 8 and 100 symbols, decimal weights, fractional quantities, valid and invalid configuration changes, and isolation from external mutations.
- All 64 tests passed. The release included 13 snapshots and a matrix covering every test run. The 100 portfolios and 200 quote updates still counted as two tests.
- No repositories were published and the application had not been submitted.

---

## v1 → v2

### Quote contract

**Historical v1 syntax.** Calling `currentPrice()` without an argument only worked in v1.

```ts
const meta = new Stock("META", "300");
meta.currentPrice(); // Read the price supplied to the constructor.
```

**Syntax introduced in v2.** The following excerpt assumes that `portfolio` holds the same `Stock` instance by the time of the second update.

```ts
const meta = new Stock("META");
meta.currentPrice("300"); // Accept and validate the latest quote.
meta.priceSnapshot();     // Read the quote without changing it.
// At this point, construct the portfolio with this Stock instance.
meta.currentPrice("3000");
portfolio.rebalance();    // Recalculate at 3000 with the original quantities.
```

The constructor passes its optional initial price through `currentPrice`. Since v2, `currentPrice` requires an argument. Use `priceSnapshot()` to read the quote. The symbol stays fixed, and each update must pass validation before replacing the previous price.

### Separation of responsibilities

The original file was split into seven modules named `decimal.ts`, `stock.ts`, `types.ts`, `collections.ts`, `valuation.ts`, `rebalance.ts` and `portfolio.ts`. The portfolio module re-exported `Stock` and the public types to preserve existing imports. Private maps copied quantities and weights but retained live `Stock` references so future price updates could be observed. Each plan checked quote consistency again.

### Tests and examples

The 36 original tests kept their coverage and adapted to the new quote reader. The 14 additions included seven snapshot tests and seven checks for the quote contract, errors, price reversals, conflicts, 200 updates against an independent calculation and a target without shares. All 50 tests and type checking passed. An existing conservation test also covered 100 portfolios.

The seven snapshots covered a balanced portfolio, META +900%, META −99%, opposite price shocks, a proportional rally, reversed shocks and the minimum price. Regeneration was explicit. Running tests left fixtures unchanged. An independent `BigInt` calculation verified the financial results without using `decimal.js`.

### Conversation records

This release added `AI_CONVERSATION.md` with the exported visible exercise dialogue, its cutoff and declared redactions. `AI_COLLABORATION.md` retained the earlier history and summarized authorship, changes and checks for v2. Tool use was summarized. The [current dialogue](AI_CONVERSATION.md) identifies the selected exchanges and editorial paraphrases.

### Limits at the time

This release added no trade execution, network quotes, UI or dependencies. The caller was responsible for consistent, up-to-date quotes. Plans left share counts unchanged. The project remained unpublished.
