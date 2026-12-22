# Test matrix · v18

**All 199 automated tests passed in v18.** Seven of the ten new cases failed on v17. Three controls passed on both versions. The [verification notes](sessions/SESSION-2026-12-22-editor-and-redistribution.md) include a separate two-tab browser check.

Run `npm run check` from the project root to check types and run the suite. Each row identifies one test by its name in the test runner. The four stress test names retain their original Spanish scenario titles. The [execution review](EXECUTION_STRESS_REVIEW.md) describes those scenarios in English.

## v18 · Editor approval and redistribution

| ID | Regression test | Source |
| --- | --- | --- |
| T190 | `a quote poll during a rejected save requires a new preview and approval before retry` | [editor-retry.test.ts](../test/editor-retry.test.ts) |
| T191 | `a failed request also clears approval when the workspace revision stays the same` | [editor-retry.test.ts](../test/editor-retry.test.ts) |
| T192 | `a stale reviewed revision cannot be upgraded at click time before rendering` | [editor-retry.test.ts](../test/editor-retry.test.ts) |
| T193 | `a price change without a pending save returns the editor to allocation` | [editor-retry.test.ts](../test/editor-retry.test.ts) |
| T194 | `creation submits the reviewed name and generated funds even if controls change silently` | [editor-retry.test.ts](../test/editor-retry.test.ts) |
| T195 | `HTTP preview rejects missing or unknown redistribution on removal` | [redistribution-http.test.ts](../test/redistribution-http.test.ts) |
| T196 | `HTTP save rejects missing or unknown redistribution without writing a snapshot` | [redistribution-http.test.ts](../test/redistribution-http.test.ts) |
| T197 | `HTTP redistribution is optional without removal but must be valid if supplied` | [redistribution-http.test.ts](../test/redistribution-http.test.ts) |
| T198 | `HTTP manual removal keeps the submitted weights through restart` | [redistribution-http.test.ts](../test/redistribution-http.test.ts) |
| T199 | `HTTP proportional removal uses saved weights through restart` | [redistribution-http.test.ts](../test/redistribution-http.test.ts) |

## v17 · Snapshot recovery

**All 189 automated tests passed in v17.** The 18 new cases cover JSON recovery. On the v16 baseline, 14 failed and four compatibility checks passed. The [recovery review](sessions/SESSION-2026-12-22-snapshot-recovery.md) records the comparison. The [browser retry](sessions/SESSION-2026-12-22-editor-retry.md) is a separate manual check.

| ID | Regression test | Source |
| --- | --- | --- |
| T172 | `restore rejects missing, negative, numeric or malformed historical funding` | [storage-validation.test.ts](../test/storage-validation.test.ts) |
| T173 | `restore preserves zero and large sixteen-place historical funding after legacy import` | [storage-validation.test.ts](../test/storage-validation.test.ts) |
| T174 | `restore rejects invalid workspace timing and account metadata` | [storage-validation.test.ts](../test/storage-validation.test.ts) |
| T175 | `restore validates the previous price and name of every market quote` | [storage-validation.test.ts](../test/storage-validation.test.ts) |
| T176 | `restore rejects malformed receipt timestamps and impossible source revisions` | [storage-validation.test.ts](../test/storage-validation.test.ts) |
| T177 | `restore rejects empty receipts, duplicate fills and unsupported symbols or sides` | [storage-validation.test.ts](../test/storage-validation.test.ts) |
| T178 | `restore rejects invalid fill quantities, prices and inexact monetary amounts` | [storage-validation.test.ts](../test/storage-validation.test.ts) |
| T179 | `restore keeps a historical execution receipt after repricing and editing targets` | [storage-validation.test.ts](../test/storage-validation.test.ts) |
| T180 | `a corrupt older workspace blocks restoration even when the latest revision is valid` | [storage-validation.test.ts](../test/storage-validation.test.ts) |
| T181 | `restore rejects duplicate workspace revisions even below a later revision` | [storage-validation.test.ts](../test/storage-validation.test.ts) |
| T182 | `duplicate legacy revisions block both the original service and workspace migration` | [storage-validation.test.ts](../test/storage-validation.test.ts) |
| T183 | `legacy cash may be omitted but cannot be null or an invalid decimal` | [storage-validation.test.ts](../test/storage-validation.test.ts) |
| T184 | `new account snapshots keep the positive eight-place deposit rule` | [storage-validation.test.ts](../test/storage-validation.test.ts) |
| T185 | `duplicate internal revisions fail even when filenames have different numbers` | [storage-validation.test.ts](../test/storage-validation.test.ts) |
| T186 | `revision gaps and the same revision in separate snapshot families are valid` | [storage-validation.test.ts](../test/storage-validation.test.ts) |
| T187 | `startup identifies the invalid file without exposing its raw contents` | [storage-validation.test.ts](../test/storage-validation.test.ts) |
| T188 | `restore rejects receipts implying negative prior holdings or cash` | [storage-validation.test.ts](../test/storage-validation.test.ts) |
| T189 | `restore accepts a full exit even when later quotes have changed` | [storage-validation.test.ts](../test/storage-validation.test.ts) |

## v16 · Quote handling, decimals and snapshot labels

**All 171 automated tests passed in v16.** The ten new regression tests failed against v15.2 and passed after the fixes. The other 161 tests retain their original IDs.

| ID | Regression test | Source |
| --- | --- | --- |
| T162 | `portfolio arithmetic ignores exponent limits set before import` | [decimal-isolation.test.ts](../test/decimal-isolation.test.ts) |
| T163 | `configuration preserves quote identity and order for each role` | [quote-sources.test.ts](../test/quote-sources.test.ts) |
| T164 | `proportional removal rejects divergent quotes before commit and allows retry` | [quote-sources.test.ts](../test/quote-sources.test.ts) |
| T165 | `proportional removal keeps the surviving target quote live after commit` | [quote-sources.test.ts](../test/quote-sources.test.ts) |
| T166 | `custom removal rejects divergent quotes before commit and allows retry` | [quote-sources.test.ts](../test/quote-sources.test.ts) |
| T167 | `custom removal keeps the surviving target quote live after commit` | [quote-sources.test.ts](../test/quote-sources.test.ts) |
| T168 | `removing a target cannot silently discard its conflicting quote` | [quote-sources.test.ts](../test/quote-sources.test.ts) |
| T169 | `encoding rejects a price conflict before merging sources into one JSON row` | [quote-sources.test.ts](../test/quote-sources.test.ts) |
| T170 | `interactive removal saves prices for unheld targets and preserves exact cash` | [quote-sources.test.ts](../test/quote-sources.test.ts) |
| T171 | `balanced Markdown snapshots list each held symbol and its unchanged value` | [snapshot-labels.test.ts](../test/snapshot-labels.test.ts) |

T162 changes the host’s exponent limits before importing the portfolio module. T163–T170 check quote identity, conflicts after configuration, removal confirmation and retry, and persistence of targets with zero shares. T171 compares the tables for balanced portfolios with their JSON fixtures.

## Release history

Each section below records the tests introduced in that release and the cumulative total at that time. Browser walkthroughs are separate from the automated counts. The [JSON inventory](TEST_INVENTORY.json) covers v13 through T153. This matrix covers T001–T199.

---

### v15 · 161 tests passed

Three [regression tests](../test/adjustment-regression.test.ts) cover historical funding amounts. T159 failed on v14 before the fix. All three passed after the correction. The [v15 review](FINAL_REVIEW_V15.md) also records a separate browser walkthrough of the form.

| ID | Test added | Result |
| --- | --- | --- |
| T159 | `adjustment accepts exact migrated readonly funds and persists them without rounding` | Passed |
| T160 | `creation still rejects historical precision as a new deposit and other invalid funds` | Passed |
| T161 | `adjustment still validates the name and the server rejects changed historical funds without writing` | Passed |

---

### v14 · 158 tests passed

Five [presentation tests](../test/presentation.test.ts) cover cash labels and the first step of the form. The [browser walkthrough](WIZARD_V14.md) used isolated data and compared the results against saved JSON.

| ID | Test added | Result |
| --- | --- | --- |
| T154 | `cash rounding to zero is excluded from labels without changing the denominator or input` | Passed |
| T155 | `cash with a visible percentage and all-cash portfolios retain their labels` | Passed |
| T156 | `only cash labels are suppressed at zero display precision, selected stocks remain labelled` | Passed |
| T157 | `zero or negative cash never produces a negative zero percentage label` | Passed |
| T158 | `details step accepts blank automatic defaults but blocks malformed funds independently of distribution` | Passed |

---

### v13 · 153 tests passed

Eight [allocation tests](../test/proportional-allocation.test.ts) cover proportional balancing of the weights currently entered. Saving still requires a total of 100% and explicit confirmation. The [v13 walkthrough](NORMALIZE_ALLOCATION_V13.md) covered deficits, excess weights, a zero total, removal after editing weights and the original button position beside **Revisar portafolio**.

| ID | Test added | Result |
| --- | --- | --- |
| T146 | `proportional balancing fills a missing percentage using current weights` | Passed |
| T147 | `proportional balancing reduces excess including individual weights over 100` | Passed |
| T148 | `proportional balancing retains zero weights and handles the smallest decimal weights` | Passed |
| T149 | `proportional balancing resolves rounding ties by symbol and totals exactly 100` | Passed |
| T150 | `proportional balancing rejects zero totals invalid values empty selections and duplicates` | Passed |
| T151 | `proportional balancing leaves input untouched and preserves already complete allocations` | Passed |
| T152 | `independent bounds verify 100 normalized weight sets sum exactly 100 with sub-unit rounding error` | Passed |
| T153 | `balancing after target removal uses edited weights and waits for explicit confirmed persistence` | Passed |

---

### v11 · 145 tests passed

Six [search tests](../test/quote-search.test.ts) cover matching and debouncing. The [editor walkthrough](SEARCH_EDITOR_V11.md) checked the initial selection, symbol and name search, adding a stock, removing and restoring it, and cancelling without saving. See the [assignment checklist](ASSIGNMENT_CHECKLIST.md) for the exercise requirements.

| ID | Test added | Result |
| --- | --- | --- |
| T140 | `stock search matches symbols and company names without case or accents` | Passed |
| T141 | `stock search excludes selected symbols and allows removed symbols to return` | Passed |
| T142 | `stock search handles blank and missing results without mutating catalog or selection` | Passed |
| T143 | `stock search places an exact symbol before matches by name` | Passed |
| T144 | `stock search debounce waits 250 ms after the last input and applies only the latest query` | Passed |
| T145 | `stock search cancellation suppresses pending results when closing or selecting` | Passed |

---

### v10 · 139 tests passed

Four [stress tests](../test/execution-stress.test.ts) combine changes to the symbol list with price shocks. An independent `BigInt` calculation checks quantities and value. The tests compare the saved JSON with the simulation and reload the portfolio. For S01 and S02, a browser review also compared the table, legend and pie slice boundaries against JSON. S03 and S04 have automated checks only. See the [execution review](EXECUTION_STRESS_REVIEW.md) for the results and limitations.

| ID | Test added | Result |
| --- | --- | --- |
| T136 | `stress S01: Agregar AMD y quitar NVDA; shocks opuestos` | Passed |
| T137 | `stress S02: Quitar AMD adquirido y repartir proporcionalmente` | Passed |
| T138 | `stress S03: Agregar NVDA y TSLA con pesos decimales y cotizaciones extremas` | Passed |
| T139 | `stress S04: Quitar AAPL y revertir shocks con residuo` | Passed |

---

### v9 · 135 tests passed

Eleven [execution tests](../test/execution.test.ts) cover the simulator, HTTP routes, persistence and restart. One test compares 100 scenarios against an independent `BigInt` calculation. The browser walkthrough covered cancellation, confirmation, execution, the updated table and pie chart, reload and a disabled repeat execution when no trades remained. Automated tests covered stale quotes, stale configurations and write failures. The reviewer did not manipulate the clock or storage to induce failures in the browser.

| ID | Test added | Result |
| --- | --- | --- |
| T125 | `execution preview shows actual buys, sells and final holdings without writing or mutating` | Passed |
| T126 | `confirmed execution persists final holdings, residual cash and receipt and survives restart` | Passed |
| T127 | `execution requires explicit confirmation and rejects nonexistent portfolio without writes` | Passed |
| T128 | `price changes invalidate a reviewed execution and require a fresh preview` | Passed |
| T129 | `allocation edits invalidate execution and the new target is used after reviewing again` | Passed |
| T130 | `duplicate execution and already balanced plans never create another JSON` | Passed |
| T131 | `failed execution persistence leaves holdings, cash, receipt and revision unchanged` | Passed |
| T132 | `fractional execution retains exact rounding cash and becomes a no-op at the same prices` | Passed |
| T133 | `execution buys a new target, sells excluded holdings and preserves other portfolios` | Passed |
| T134 | `independent fixed-point oracle verifies exact value conservation over 100 execution scenarios` | Passed |
| T135 | `HTTP review, rejection, confirmed execution and reload use real JSON and ignore injected fills` | Passed |

---

### v8 · 124 tests passed

Type checking passed. Four [regression tests](../test/workspace.test.ts) joined the previous 120 to cover target weights and repricing. The browser review checked the 0% target for NVDA and the changes to portfolio value, allocation and the overall total after pressing **Simular subidas y bajadas**. The review did not measure latency distributions or cover the mobile UI.

| ID | Test added | Result |
| --- | --- | --- |
| T121 | `removed targets remain visible at zero beside retained holdings after JSON reload` | Passed |
| T122 | `saved custom targets include symbols not yet held without changing quantities` | Passed |
| T123 | `market simulation passes updated quotes through Stock.currentPrice before returning valuations` | Passed |
| T124 | `manual HTTP price shocks return revalued portfolios and targets without waiting for polling` | Passed |

---

### v7 · 120 tests passed

Three [workspace tests](../test/workspace.test.ts) check the aggregate value and home page. The browser review confirmed the summary, ten quotes and stacked portfolios. The displayed total matched the current portfolio value. Opening the full market view left the data unchanged.

| ID | Test added | Result |
| --- | --- | --- |
| T118 | `home total is the sum of current portfolio values rather than initial funding` | Passed |
| T119 | `home total preserves exact decimal sums and residual cash` | Passed |
| T120 | `initial home serves total, quote cards and portfolios in requested order` | Passed |

This walkthrough covered the home page and market navigation. The v6 creation and adjustment walkthrough was still pending.

---
### v6 · 117 tests passed

Type checking passed. The previous 93 tests remained in place, and 24 [workspace tests](../test/workspace.test.ts) added coverage for the market, scheduling, portfolios, funding, cash, allocation progress, migration and HTTP API. The v6 interface was implemented, but Chrome failed to activate for the visual walkthrough. The v5 screenshots cover the earlier interface only.

| ID | Test added | Result |
| --- | --- | --- |
| T094 | `market has ten distinct positive mock quotes` | Passed |
| T095 | `manual quote edits support price and signed percentage` | Passed |
| T096 | `invalid quote edits are rejected` | Passed |
| T097 | `market simulation produces both rises and falls without mutating source` | Passed |
| T098 | `automatic simulation fires at ten minutes, not before` | Passed |
| T099 | `manual simulation resets the next ten-minute deadline` | Passed |
| T100 | `create portfolio persists name, funds and initial simulated positions` | Passed |
| T101 | `blank names and funds generate defaults for review` | Passed |
| T102 | `previewed random defaults can be kept stable when saving` | Passed |
| T103 | `blank fields default independently and explicit zero funds are rejected` | Passed |
| T104 | `fractional share rounding retains residual cash and all funding` | Passed |
| T105 | `core includes cash in total and planned purchases` | Passed |
| T106 | `new allocations reject incomplete, excessive, duplicate or unknown targets without writing` | Passed |
| T107 | `a shared market quote revalues every exposed portfolio, preserving shares` | Passed |
| T108 | `multiple portfolios and market changes survive process restart` | Passed |
| T109 | `legacy saved configuration is imported without deleting legacy JSON` | Passed |
| T110 | `adjusting existing targets preserves shares and portfolio identity` | Passed |
| T111 | `removing a target requires an explicit percentage redistribution decision` | Passed |
| T112 | `proportional target removal uses the core and totals 100 percent` | Passed |
| T113 | `stale proposals after market changes cannot be saved` | Passed |
| T114 | `storage failure leaves both portfolios and market unchanged` | Passed |
| T115 | `percentage counter distinguishes missing, exact, excess and invalid inputs` | Passed |
| T116 | `new HTTP modules create, simulate, adjust prices and reload the workspace` | Passed |
| T117 | `cash survives legacy serialization and decoding` | Passed |

See [v6 features and limitations](WORKSPACE_V6.md) for the status at that release.

---
### v5 · 93 automated tests passed

Type checking and all 93 tests passed with no failures or skips. Nine [web tests](../test/web.test.ts) joined the 84 existing cases. The automated count excludes the separate Chrome walkthrough.

| ID | Test added | Result |
| --- | --- | --- |
| T085 | `web preview uses real core without changing active state or files` | Passed |
| T086 | `web save creates a real JSON and restores the same state after restart` | Passed |
| T087 | `invalid or unconfirmed saves never write a JSON` | Passed |
| T088 | `stale browser revisions cannot overwrite a successful save` | Passed |
| T089 | `failed JSON write does not change active state` | Passed |
| T090 | `latest preview ignores out-of-order responses` | Passed |
| T091 | `cancelling a preview suppresses its late result and error` | Passed |
| T092 | `invalid latest preview is reported instead of reusing an older valid state` | Passed |
| T093 | `HTTP workflow validates, previews, saves and reloads actual JSON` | Passed |

The [browser review](WEB_REVIEW.md) records the observed workflow, save and cancellation.

---
### v4 · 84 tests passed

Type checking and all 84 tests passed with no failures or skips. This release added 20 [interactive removal and persistence tests](../test/removal.test.ts) to the existing 64.

| ID | Test added | Result |
| --- | --- | --- |
| T065 | `removal cannot save before choosing redistribution` | Passed |
| T066 | `proportional redistribution preserves all capital and sells the removed target` | Passed |
| T067 | `custom redistribution accepts explicit remaining weights` | Passed |
| T068 | `save requires explicit confirmation even after valid redistribution` | Passed |
| T069 | `cancellation discards a resolved draft and prevents later saves` | Passed |
| T070 | `invalid custom weights block saving and preserve active allocation` | Passed |
| T071 | `invalid correction invalidates an earlier resolved proposal` | Passed |
| T072 | `multiple removals combine released percentages` | Passed |
| T073 | `removing a zero-weight target still requires an explicit policy` | Passed |
| T074 | `removing all targets or unknown/repeated selections is rejected` | Passed |
| T075 | `zero remaining weights require a custom distribution` | Passed |
| T076 | `stale drafts cannot overwrite a newer configuration` | Passed |
| T077 | `sequential removals use the current redistributed percentages` | Passed |
| T078 | `a single remaining target gets 100 percent` | Passed |
| T079 | `interactive removal asks before removing, redistributing and saving` | Passed |
| T080 | `interactive cancellation before removal leaves everything unchanged` | Passed |
| T081 | `interactive cancellation after redistribution leaves everything unchanged` | Passed |
| T082 | `interactive invalid weights prompt correction before saving` | Passed |
| T083 | `failed persistence restores the previous configuration` | Passed |
| T084 | `persistence receives remaining targets and all still-owned positions` | Passed |

The interactive flow asks for confirmation before removal, prompts for a redistribution policy and asks for confirmation again before saving. The CLI creates a new JSON file exclusively. If the write fails, the previous configuration is restored. Removing a target leaves the shares in the portfolio until sold.

`configure` replaces the full configuration programmatically. The assisted flow uses `beginRemoval` and `removalFlow` through `npm run remove`. Saving a configuration leaves trades unexecuted.

The v3 matrix below groups the original 64 tests into 33 scenarios. Those tests and the 20 removal cases form the v4 suite.

---
### v3 · 64 tests passed

Local verification on 2026-12-18 passed type checking and all 64 tests with no failures or skips. Some rows group related cases or several invalid inputs. Two tests account for the 100 portfolio scenarios and 200 price updates.

All inputs are synthetic. The planner accepts a configurable number of symbols, quantities and target weights. The 40/60 split is one example. Target weights must total exactly 100%. Functional coverage reached 100 symbols. The tests did not establish a performance benchmark or an upper capacity limit.

`configure(positions, allocations)` validates the entire replacement before changing the active configuration. The caller supplies current positions. Calling `configure` neither trades nor deposits cash. Keep a holding in `positions` after removing its target so that `rebalance()` can propose its sale.

#### Functional cases

The outcomes below all passed. Buy and sell amounts are monetary values. The plans describe proposed trades and leave the holdings unchanged.

| Case | Behavior | Input or variation | Expected and observed result | Tests |
| --- | --- | --- | --- | --- |
| M01 | One stock | 2.5 MSFT shares at 100% weight | Value 1,000. No trades. | T001 |
| M02 | Three stocks with fractional weights | AAA/BBB/CCC quantities 5/1.25/5 and weights 12.5/37.5/50 | Value 100. Sell 37.5 of AAA and buy 12.5 of BBB and 25 of CCC. | T002 |
| M03 | Four custom targets | AAPL/MSFT/NVDA/AMZN weights 25/35/15/25 | Value 1,500. Sell 225 of AAPL. Buy 125 of MSFT, 25 of NVDA and 75 of AMZN. | T003, T007 |
| M04 | Four distinct price changes | AAPL −90%, MSFT +900%, NVDA −99%, AMZN unchanged | Value 4,362. Target amounts of 1,090.5/1,526.7/654.3/1,090.5 preserve the total. | T004 |
| M05 | Five stocks with one zero target | Weights 10/20/30/40/0 | Value 500. Sell all of EEE. BBB is already on target. | T005 |
| M06 | Eight different quantities | 1 to 8 shares at 10 each, weights 5/10/15/20/5/10/15/20 | Value 360. Purchases and sales each total 80. | T006 |
| M07 | 100 symbols | 1 to 100 shares at 1 each, target weight 1% each | Value 5,050. Each target equals 50.5, verified with `BigInt`. | T008 |
| M08 | Add a symbol | `configure` adds 10 shares of CCC with new weights of 20/30/50 | Value 250. Sell 50 of AAA and 25 of BBB. Buy 75 of CCC. | T009 |
| M09 | Change a share count | AAA changes from 10 to 100 shares. BBB stays at 5. | Value 1,100. The new count replaces the old count. Sell 450 of AAA and buy 450 of BBB. | T010 |
| M10 | Change targets twice | 50/50 → 25/75 → 0/100 | Each side trades 50 in the first plan and 100 in the second. The first plan stays unexecuted. | T011 |
| M11 | Reject an invalid replacement | Eight attempts including weights of 99 or 101, a negative weight, a duplicate holding, a negative quantity, a missing price, conflicting quotes and a duplicate target | Each attempt throws an error and preserves the previous configuration. | T012 |
| M12 | Replace the entire portfolio | Only 20 shares of CCC at 5, assigned 100% | Value 100. Further changes to AAA or BBB quotes have no effect. | T013 |
| M13 | Copy share counts and weights | Modify caller-owned arrays or objects after construction or reconfiguration | The portfolio retains its own quantities and weights. | T014, T022 |
| M14 | Basic example and balanced portfolio | 2 META at 300 and 2 AAPL at 200 with targets of 40/60, then a separate balanced case | Sell 200 of META and buy 200 of AAPL. The balanced case yields no trades. | T015, T016 |
| M15 | Add or remove a target | A holding without a target, a target without shares and an explicit zero weight | Sell excluded holdings and buy new targets using the latest quotes. | T017, T021, T064 |
| M16 | Fractional inputs | Fractional shares, prices of 0.1 and 0.2, weights of 33.33/33.33/33.34 | The plan preserves exact amounts and total value within the supported input range. | T018, T019 |
| M17 | Zero capital | Empty holdings or zero shares with valid targets | Value zero. No trades. | T020 |
| M18 | Equivalent symbols and prices | Whitespace, lowercase symbols, quotes of `300` and `300.00` | Symbols normalize and equivalent quotes agree. | T023 |
| M19 | Invalid prices or symbols | Zero, negative, `NaN`, `Infinity`, exponent notation, leading zero, empty string, whitespace, excessive precision or magnitude, invalid symbol or numeric input | Validation rejects the input before calculation. | T024, T025, T026, T027, T028, T029, T030, T031, T032, T033, T045 |
| M20 | Invalid quantities | Negative, `NaN`, `Infinity`, exponent notation or excessive precision | Validation rejects the position. | T034, T035, T036, T037, T038 |
| M21 | Invalid weights and totals | Negative, over 100, `NaN`, `Infinity`, exponent notation, excessive precision, empty targets or a total below or above 100% | The planner rejects the input without rescaling weights or assigning cash. | T039, T040, T041, T042, T043, T044, T047 |
| M22 | Duplicates or conflicting quotes | Duplicate inputs or conflicting updates to separate objects for the same symbol | Planning fails for ambiguous inputs. Once the quotes agree, it succeeds again. | T046, T062 |
| M23 | Conservation across 100 portfolios | 100 deterministic combinations of holdings and weights | Total purchases equal total sales. Current value plus purchases or minus sales equals target value. | T048 |
| M24 | Isolation and maximum precision | Alter the global `decimal.js` context and use maximum permitted input magnitudes | The tested global settings do not change results. `BigInt` confirms the target value. | T049, T050 |
| M25 | Unchanged prices | Prices 100/100, quantities 4/6, targets 40/60 | Value 1,000. No trades. | T051 |
| M26 | One price surges | META 100 → 1,000 with AAPL at 100 | Value 4,600. Sell 2,160 of META and buy 2,160 of AAPL. | T052 |
| M27 | One price falls | META 100 → 1 with AAPL at 100 | Value 604. Buy 237.6 of META and sell 237.6 of AAPL. | T053 |
| M28 | Opposite price shocks in both directions | Prices 1000/1 and 1/1000 with unchanged quantities | The buy and sell sides switch. Each trade is worth 2,397.6 in both cases. | T054, T056 |
| M29 | Both prices rise proportionally | Both prices move from 100 to 1,000 | Value 10,000. Weights stay at 40/60. No trades. | T055 |
| M30 | Near-zero price | META at 0.00000001 and AAPL at 100 | The large estimated share count costs 239.999999976, fully funded by the sale. | T057 |
| M31 | Missing or updated price | Supply a price through `currentPrice`, submit an invalid update or omit the quote | A valid price replaces the old quote. Invalid updates preserve it. A missing price prevents planning. | T058, T059, T060 |
| M32 | Successive quotes | Rally → crash → recovery without executing trades | A fresh plan uses the latest quotes. Prior plans and quantities remain unchanged. | T061 |
| M33 | 200 deterministic price updates | 200 pairs of prices for the same portfolio | Total, targets, trade direction and amounts agree with `BigInt`. Each sale stays within the holding’s value. | T063 |

#### v3 test inventory

The IDs follow the order observed in the v3 TAP run. The names match the test runner output.

| ID | Source | Exact test name | Result |
| --- | --- | --- | --- |
| T001 | [test/custom-configurations.test.ts](../test/custom-configurations.test.ts) | `custom snapshot: single-stock` | Passed |
| T002 | [test/custom-configurations.test.ts](../test/custom-configurations.test.ts) | `custom snapshot: three-decimal-weights` | Passed |
| T003 | [test/custom-configurations.test.ts](../test/custom-configurations.test.ts) | `custom snapshot: four-custom` | Passed |
| T004 | [test/custom-configurations.test.ts](../test/custom-configurations.test.ts) | `custom snapshot: four-custom-shock` | Passed |
| T005 | [test/custom-configurations.test.ts](../test/custom-configurations.test.ts) | `custom snapshot: five-with-zero-target` | Passed |
| T006 | [test/custom-configurations.test.ts](../test/custom-configurations.test.ts) | `custom snapshot: eight-custom` | Passed |
| T007 | [test/custom-configurations.test.ts](../test/custom-configurations.test.ts) | `four custom symbols produce independently calculated trade amounts` | Passed |
| T008 | [test/custom-configurations.test.ts](../test/custom-configurations.test.ts) | `100 different symbols and 1 percent targets are accepted` | Passed |
| T009 | [test/custom-configurations.test.ts](../test/custom-configurations.test.ts) | `configure adds a third symbol with its quantity and a custom distribution` | Passed |
| T010 | [test/custom-configurations.test.ts](../test/custom-configurations.test.ts) | `configure replaces quantities instead of accumulating the previous position` | Passed |
| T011 | [test/custom-configurations.test.ts](../test/custom-configurations.test.ts) | `configure changes custom percentages including a zero target` | Passed |
| T012 | [test/custom-configurations.test.ts](../test/custom-configurations.test.ts) | `failed reconfiguration preserves all previous holdings and targets` | Passed |
| T013 | [test/custom-configurations.test.ts](../test/custom-configurations.test.ts) | `replacement configuration stops reading symbols no longer supplied` | Passed |
| T014 | [test/custom-configurations.test.ts](../test/custom-configurations.test.ts) | `configure copies supplied quantities and percentages` | Passed |
| T015 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `plans the requested 40/60 allocation by value, not by number of shares` | Passed |
| T016 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `an already balanced portfolio generates no trades` | Passed |
| T017 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `sells an off-target holding and buys an unheld target` | Passed |
| T018 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `supports fractional holdings and decimal prices without binary-float dust` | Passed |
| T019 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `accepts decimal percentages that total exactly 100` | Passed |
| T020 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `zero capital needs no trades, including an empty holdings collection` | Passed |
| T021 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `zero-percent target liquidates its holding` | Passed |
| T022 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `snapshots inputs and is deterministic without executing trades` | Passed |
| T023 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `normalizes symbols and treats equivalent quote strings as the same price` | Passed |
| T024 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `rejects invalid price "0"` | Passed |
| T025 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `rejects invalid price "-1"` | Passed |
| T026 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `rejects invalid price "NaN"` | Passed |
| T027 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `rejects invalid price "Infinity"` | Passed |
| T028 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `rejects invalid price "1e3"` | Passed |
| T029 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `rejects invalid price "01"` | Passed |
| T030 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `rejects invalid price ""` | Passed |
| T031 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `rejects invalid price " 10"` | Passed |
| T032 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `rejects invalid price "1.000000001"` | Passed |
| T033 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `rejects invalid price "1000000000000"` | Passed |
| T034 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `rejects invalid holdings "-1"` | Passed |
| T035 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `rejects invalid holdings "NaN"` | Passed |
| T036 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `rejects invalid holdings "Infinity"` | Passed |
| T037 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `rejects invalid holdings "1e3"` | Passed |
| T038 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `rejects invalid holdings "1.000000001"` | Passed |
| T039 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `rejects invalid allocation "-1"` | Passed |
| T040 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `rejects invalid allocation "101"` | Passed |
| T041 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `rejects invalid allocation "NaN"` | Passed |
| T042 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `rejects invalid allocation "Infinity"` | Passed |
| T043 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `rejects invalid allocation "1e2"` | Passed |
| T044 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `rejects invalid allocation "0.000000001"` | Passed |
| T045 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `rejects invalid symbols and runtime number inputs` | Passed |
| T046 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `rejects duplicate holdings, duplicate targets and conflicting quotes` | Passed |
| T047 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `rejects missing or incomplete targets rather than inventing cash weights` | Passed |
| T048 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `preserves value and targets over 100 deterministic portfolio scenarios` | Passed |
| T049 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `keeps its decimal context independent of a caller's global settings` | Passed |
| T050 | [test/portfolio.test.ts](../test/portfolio.test.ts) | `preserves exact finite-decimal targets at the input magnitude bounds` | Passed |
| T051 | [test/price-changes.test.ts](../test/price-changes.test.ts) | `updated quote snapshot: balanced` | Passed |
| T052 | [test/price-changes.test.ts](../test/price-changes.test.ts) | `updated quote snapshot: meta-rally` | Passed |
| T053 | [test/price-changes.test.ts](../test/price-changes.test.ts) | `updated quote snapshot: meta-crash` | Passed |
| T054 | [test/price-changes.test.ts](../test/price-changes.test.ts) | `updated quote snapshot: opposite-shocks` | Passed |
| T055 | [test/price-changes.test.ts](../test/price-changes.test.ts) | `updated quote snapshot: uniform-rally` | Passed |
| T056 | [test/price-changes.test.ts](../test/price-changes.test.ts) | `updated quote snapshot: reversed-shocks` | Passed |
| T057 | [test/price-changes.test.ts](../test/price-changes.test.ts) | `updated quote snapshot: near-zero` | Passed |
| T058 | [test/price-changes.test.ts](../test/price-changes.test.ts) | `currentPrice receives and replaces the last available quote` | Passed |
| T059 | [test/price-changes.test.ts](../test/price-changes.test.ts) | `invalid price updates leave the previous valid quote untouched` | Passed |
| T060 | [test/price-changes.test.ts](../test/price-changes.test.ts) | `a portfolio cannot use a stock with no available price` | Passed |
| T061 | [test/price-changes.test.ts](../test/price-changes.test.ts) | `the same portfolio reacts to a rally, a crash and a recovery without executing trades` | Passed |
| T062 | [test/price-changes.test.ts](../test/price-changes.test.ts) | `later conflicting quotes fail instead of using a stale duplicate symbol` | Passed |
| T063 | [test/price-changes.test.ts](../test/price-changes.test.ts) | `200 deterministic repricings agree with an independent BigInt oracle` | Passed |
| T064 | [test/price-changes.test.ts](../test/price-changes.test.ts) | `an unheld target uses its refreshed price to estimate the buy quantity` | Passed |

#### Evidence and limits in v3

- The tests compare 13 JSON snapshots with the plans produced by the implementation. An independent `BigInt` calculation also checks custom quantities and target percentages.
- Running the tests leaves the snapshots unchanged. Review regenerated snapshots before accepting them.
- A previous plan never changes the next plan automatically. In v3, quantities changed only when the caller supplied an updated set of positions.
- The v3 scope excluded live quotes, timestamp-based freshness checks, multiple currencies, fees, whole-share constraints, liquidity, execution and persistence. Later releases introduced JSON persistence and simulated execution.
- The AI dialogue and implementation log were kept separate. No publication or application submission occurred at this stage.
