# Simulated execution under extreme prices · v10

**All four scenarios preserved the portfolio’s value at the execution prices.** The v10 review used the [workspace service](../src/workspace-service.ts) with synthetic quotes and isolated storage. It added four regression tests, a snapshot generator and documentation. No changes to the application or its calculations were needed. Type checking and all 139 tests passed at that release, including the previous 135. See the [current test matrix](TEST_MATRIX.md) for subsequent releases.

Market movements can change a portfolio’s value between scenarios. To measure conservation, compare the values immediately before and after execution at identical quotes. Both totals include cash. All amounts below use the same synthetic currency.

| Case | Change to the portfolio and market | Before execution | After execution | Ending cash included in total |
| --- | --- | ---: | ---: | ---: |
| S01 | Add AMD, remove NVDA and apply opposing price shocks | 6504 | 6504 | 0 |
| S02 | Remove the newly acquired AMD position and redistribute its target proportionally | 13996.608 | 13996.608 | 0 |
| S03 | Add NVDA and TSLA with fractional target weights and extreme quotes | 72633.64764 | 72633.64764 | 0.00000995 |
| S04 | Remove AAPL and reverse selected price movements while carrying forward the previous cash balance | 121080.2906186772 | 121080.2906186772 | 0.00002442444 |

## How the tests check the result

The [four automated tests](../test/execution-stress.test.ts) each start with a new temporary directory and replay the [preceding scenarios](../examples/execution-stress.ts) in order. An independent `BigInt` calculation sums each position’s shares times its price and adds cash. It computes target quantities by rounding down to eight decimal places, independently of `decimal.js`. The tests check value conservation, nonnegative quantities, residual cash, full sales of excluded holdings, purchases of new symbols and recovery from JSON.

Changing target weights leaves holdings and cash unchanged until execution. The tests compare the preview with the resulting positions, cash and receipt. They check the saved positions, weights, cash and market quotes, then reopen the workspace and compare the restored portfolios. They also check displayed percentages against position values. The [simulator](../src/simulated-execution.ts) calculates trades from unrounded amounts.

To rerun the checks without replacing the [saved snapshots](EXECUTION_STRESS_SNAPSHOTS.json), run `node --test test/execution-stress.test.ts`. The tests independently exercise the scenarios and their temporary JSON files. To deliberately regenerate the saved snapshots, run `node scripts/execution-stress.ts` and review the changes.

## Browser walkthroughs for S01 and S02

**S01 · Manual redistribution.** A separate instance used isolated QA storage. In the browser, the reviewer added AMD, removed NVDA, chose manual redistribution and applied price changes of +900% to AAPL, −99% to MSFT and +400% to AMD. Confirmation produced revision 5. It held 0.9756 AAPL, 2.168 AMD, 6.504 AMZN and 569.1 MSFT shares. The total was 6504 with zero cash. NVDA disappeared from both the holdings and the chart.

**S02 · Proportional redistribution.** The reviewer removed AMD, chose proportional redistribution, applied −99% to AMD and +900% to AMZN, and confirmed the rebalance. Revision 9 held 2.624364 AAPL, 1.749576 AMZN and 1530.879 MSFT shares. Their weights were 37.5%, 18.75% and 43.75%, respectively. The total was 13996.608 with zero cash. AMD disappeared from the holdings and chart. Reloading preserved the result.

The browser export included only the visible total, table rows, legend and conic gradient used for the pie chart. An offline comparison of those observations with the QA JSON and automated snapshots for revisions 5 and 9 confirmed the quantities, targets, balance and pie slice boundaries. The QA files also agreed with the automated snapshots on receipts and market data. The visible state matched after reload.

## Limits of the evidence

Only S01 and S02 received full browser walkthroughs. The first screenshot captured the entire S01 portfolio. The second captured part of the S02 viewport. A further full-page capture timed out and provided no evidence. The findings rely on the recorded DOM and JSON comparisons. S03 and S04 have automated checks for calculations and persistence only.

The reviewer closed the original test tab and stopped its server. The normal instance remained separate, and the QA checks left its storage unchanged. The review covered no live financial services, brokers or physical devices. The project remained unpublished and the application had not been submitted at that point.
