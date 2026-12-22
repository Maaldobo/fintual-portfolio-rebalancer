# Simulated rebalancing · v9

1. **Rebalancear simulado** (Simulate rebalancing) on a portfolio card requests a proposal from the server without writing data.
2. The review lists sales first, followed by purchases. Each row shows the symbol, quantity, price and amount the simulator would use. The view also compares quantities before and after execution and shows the remaining cash and projected allocation chart.
3. The confirmation box starts unchecked. Execution remains disabled until the user checks it. **Cancelar** (Cancel) discards the proposal.
4. The server requires `confirmed=true` and the same workspace revision. It recalculates trades from its own data and ignores any quantities or prices the client submits as fills.
5. The server prepares and validates the complete state, then writes a new JSON file before replacing the active state. It returns the updated holdings, valuation, distribution and `lastRebalance` receipt.
6. The interface refreshes the quantity and percentage table, pie chart, cash balance and combined portfolio value. Reloading restores the same data.

## Arithmetic and scope

`Portfolio.rebalance` produces a plan. The `simulated-execution` module divides each target value by its price and truncates the resulting share count to eight decimal places. The difference between the final and previous share counts determines the quantity traded.

The simulator subtracts the final invested value from the starting portfolio value to obtain closing cash. It checks that the result exactly matches `opening cash + sales − purchases`. The simulator keeps any rounding remainder in cash, so the total stays constant at unchanged prices with no fees.

Rounding share counts to the permitted precision can leave a small difference between actual and target weights. The interface rounds percentages for display. The simulator uses decimal arithmetic for monetary amounts. If all remaining differences fall below executable precision, the simulator skips execution and writes no new JSON file. The model excludes brokers, live orders, commissions, spreads, slippage and partial fills.

## Evidence at release

All 135 tests and the type check passed. Eleven new regression cases covered previews without writes, confirmation, JSON persistence and restart, quote and configuration changes, empty and duplicate executions, write failures, residual cash, new targets and isolation between portfolios. One test used an independent `BigInt` calculation to verify value conservation across 100 scenarios.

In the integrated browser, revision 15 retained the saved targets of 30% AAPL, 40% MSFT, 10% NVDA and 20% AMZN. Canceling preserved revision 15 and all quantities. Confirmation produced revision 16. Portfolio value was `1604.4474099300000000` both before and after execution, with `0.0000022354310307` in residual cash.

| Symbol | Shares after execution |
| --- | ---: |
| AAPL | 1.8993663 |
| AMZN | 2.37074519 |
| MSFT | 1.9631095 |
| NVDA | 1.3014389 |

The table and pie chart updated, and reloading preserved the results. A fresh review with unchanged inputs showed no executable trades and disabled confirmation. The review checked the saved data against the JSON file for revision 16 and its receipt.

The full-page capture and final viewport capture provided usable visual evidence. Two initial crops contained capture artifacts and were excluded from the layout review. The walkthrough used the browser's current width and did not establish behavior on a physical device. It did not repeat every form from earlier versions. Publication remained pending.
