# Historical verification checklists

[Current assignment checklist](ASSIGNMENT_CHECKLIST.md) · [Test matrix](TEST_MATRIX.md)

Each section records the checks performed for that release. Counts, outstanding reviews and descriptions of the interface belong to the stated version.

## v6 · Three modules and allocation guidance

- [x] Simulate ten stock prices on demand or every ten minutes. Allow direct price and percentage edits.
- [x] Create portfolios with a name and initial funding. Show generated defaults for blank fields before confirmation.
- [x] Display multiple active portfolios with current values, allocation charts and targets using the same market.
- [x] Show assigned, missing and excess percentages during creation and adjustment.
- [x] Require a valid, confirmed proposal totaling 100% before saving.
- [x] Ask how to redistribute removed weights. Retain rounding differences as cash.
- [x] Persist the workspace and import the previous JSON without deleting it.
- [x] Check TypeScript, run 117 passing tests and check JavaScript module syntax.
- [ ] Complete a visual walkthrough and screenshots for v6. Chrome would not activate after recovery.
- [ ] Obtain Mario’s review and permission to publish.

The original exercise remained covered. Mario requested the three additional modules. See the [v6 workspace review](WORKSPACE_V6.md) for their scope.

## v5 · Integrated version for local review

- [x] Connect the tables and pie charts to the TypeScript core.
- [x] Refresh proposals on edits and ignore outdated responses.
- [x] Support manual and proportional redistribution with explicit review and confirmation.
- [x] Save JSON and restore it on restart or reload.
- [x] Observe cancellation from editing and confirmation. Verify the file retained the same SHA-256 digest.
- [x] Check TypeScript and pass 93 automated tests. Observe the Chrome walkthrough separately.
- [x] Update both AI records through the preparation checkpoint.
- [ ] Obtain Mario’s final review and approval.
- [ ] Publish to GitHub and verify the application link.

The v5 review treated E01–E07 as covered locally, with the conversation ready for review. E08 remained pending until approval to publish. The [browser report](WEB_REVIEW.md) distinguishes test evidence from its limits. The earlier console-only notes describe previous releases.

## v4 · Assisted removal

The CLI added confirmed selection, an explicit redistribution choice, preview and final save confirmation. Saving used exclusive file creation. Type checking and 84 tests passed, including 20 new tests. One removal snapshot joined the 13 existing market and configuration snapshots. See the [test matrix](TEST_MATRIX.md) and [README](../README.md).

The interface at this stage ran in the console. `configure` replaced inputs programmatically. `beginRemoval` and `removalFlow` supported guided interaction. Publication remained pending.

## v3 · 2026-12-18

This release supported variable symbol counts, independent quantities and custom percentages. `configure` validated the full replacement and preserved the active configuration on error. Six custom snapshots and eight additional tests covered configuration, scale and manually calculated results. TypeScript checks and all 64 tests passed. The [matrix](TEST_MATRIX.md) records the executed inventory and 13 snapshots.

E01–E06 remained covered. For E03 the price method continued to accept the latest quote explicitly. The visible dialogue for E07 reached the v3 checkpoint before packaging. E08 awaited approval and publication. No publication or application submission occurred.

## v2 · Fintual exercise

The local review on 2026-12-18 used the full [assignment](https://jobs.lever.co/fintual/9c863695-5fdd-40f3-a907-fc8db1227036). The v2 code awaited approval and publication.

| ID | Request | Local status | Evidence at v2 |
| --- | --- | --- | --- |
| E01 | A simple Portfolio class | Met | `src/portfolio.ts` coordinated capture, valuation and planning with separate functions. Simplicity was a design judgment. |
| E02 | A stock collection | Met | `Position[]` paired each stock with a quantity. `collectInputs` preserved quote sources and copied quantities. |
| E03 | A current price method receiving the last price | Fixed and tested | `Stock.currentPrice(lastAvailablePrice: string)` validated and stored the price. Tests covered receiving, updating and missing prices, plus preserving the last valid value on rejection. `priceSnapshot()` handled reads. |
| E04 | A collection of target percentages | Met | `Allocation[]` and a private copy enforced a total of 100. Examples used 40/60. |
| E05 | Identify buys and sells for rebalancing | Met under stated assumptions | `Portfolio.rebalance` used current quotes and target minus current value. Independent integer arithmetic checked direction, total, amounts, conservation and limits on sales under large price movements. |
| E06 | Documentation and comments | Met | README, module comments, annotated snapshots and [change notes](CHANGES.md). |
| E07 | Share conversations when using an LLM | Ready for review | The v2 dialogue covered 21 visible messages, including three from Mario. The collaboration record distinguished tool summaries and authorship. Internal paths and references were redacted. The v2 review called for including later messages before sharing another release. |
| E08 | Provide a GitHub link when applying | Awaiting authorization | Code and ZIP existed locally. There was no remote repository or submission. |

### Additional requests from Mario

- [x] Accept the latest price through a method and use it on the next plan for the same portfolio.
- [x] Separate decimal arithmetic, stock, types, collections and price capture, valuation, rebalancing and orchestration into modules.
- [x] Test sharp price changes and their effect on the distribution.
- [x] Deliver seven JSON snapshots describing prices, quantities, actual weights, drift in percentage points and proposed trades.
- [x] Complete the recovered dialogue and preserve findings and decisions without retroactive attribution.
- [x] Show the changes from v1 and retain its ZIP.
- [x] Check types and run the suite. All 50 tests passed with no failures or skips.
- [ ] Obtain Mario’s review and approval for v2.
- [ ] Publish to GitHub and verify the link.

The assignment estimated about one hour. The review made no claim about elapsed implementation time. TypeScript, decimal.js and the tests were project choices. The 100 deterministic portfolios and 200 repricings ran inside two tests.

### Model limits at v2

The model assumed a single currency, fractional shares, zero fees and no execution. The calculated share count was indicative. Price shocks were synthetic. Decimal inputs were bounded. The calculation context used 80 digits and rounded estimated shares to 24 significant digits. The caller supplied fresh, time-consistent prices. Conflicting quotes for one symbol stopped planning.

A near-zero price could imply a very large purchase quantity funded by sales. This illustrated a theoretical limit of the model. The tests established program behavior only. They did not establish market liquidity, financial execution or acceptance of the application.
