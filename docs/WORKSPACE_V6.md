# Workspace v6 · Features and verification

| Request | Implementation | Evidence |
| --- | --- | --- |
| Ten mock stocks | The catalog lists ten symbols with a name, previous price and current price for each. | Catalog tests checked unique symbols and positive prices. |
| Simulate every 10 minutes | A server timer tracks a deadline saved with the workspace. | A controlled clock showed no update at 599999 ms and an update at 600000 ms. |
| Simulate gains and losses on demand | The button applies a change in the range -10% to +10% to each price and resets the timer. | Controlled random values produced changes in both directions and left the original input unchanged. |
| Set a price | A price must be positive and within the accepted range. | A price of 300 replaced 200. The service rejected zero, negative values and `NaN`. |
| Apply a percentage change | The service uses `decimal.js` to apply a signed relative change. | +10% took 200 → 220. A change of -25% took 200 → 150. |
| Create a portfolio with a name and funds | Each portfolio has its own ID. The service validates the name and funds. | The portfolio retained the full 1000 in funds. Multiple portfolios persisted. |
| Generate defaults for blank fields | The app generates a name and selects an integer amount between 1000 and 10000. | Defaults worked independently and stayed fixed through confirmation. |
| Display active portfolios | Each card shows the name, current value, current allocation pie chart, target and cash balance. | The service valued every portfolio using shared quotes. |
| Show allocation progress | Indicators track the exact assigned, remaining and excess percentages. | At 50% assigned, 50% remained. At 110%, the excess was 10%. Decimal sums were exact. |
| Require 100% | Both the form and the core validate the distribution. | Checks rejected incomplete and excessive totals, duplicates and invalid symbols. |
| Adjust portfolios | Edits change the name or targets while retaining the ID, holdings and cash. | Tests verified that the portfolio identity and quantities stayed the same. |
| Remove targets | The user chooses how to redistribute the released weight. The portfolio retains its holdings. | Both manual and proportional redistribution worked. Omitting the choice blocked the change. |
| Restore state on restart | A snapshot stores the market and all portfolios. | A new service instance recovered the same data. |
| Support v5 | The service imports the previous JSON file and leaves it in place. | The previous file remained identical. |
| Preserve funds during allocation | The service truncates share counts to 8 decimal places and retains the exact remainder as cash. | At an AAPL price of 333, funds of 1000 bought 3.003003 shares and left 0.000001 in cash. |

## Verification at release

All 117 automated tests and the TypeScript check passed. The suite retained the previous 93 tests and added 24 cases. The HTTP test created accounts, simulated the market and changed a quote. A controlled clock tested the timing without a real ten-minute wait. The four new JavaScript modules also passed syntax checks.

The visual walkthrough of v6 **remained incomplete**. Computer Use detected Chrome but could not activate its window after recovery. The recovery procedure ended that attempt. A request to display the app through `open_in_codex` remained queued, so visibility was unconfirmed. Screenshots from v5 cover the previous version and provide no visual evidence for v6.

## Behavior and limits

- All prices and funds are synthetic. Creation simulates an initial investment. Subsequent target adjustments leave holdings unchanged.
- Each card's pie chart shows the current composition by value, including cash. The editor shows the target allocation and a slice for any unassigned weight. The chart rounds percentages for display. Validation uses scaled integers, and monetary calculations use `decimal.js`.
- Cash retains the rounding remainder. Every portfolio needs at least one investment target. Users cannot select a 100% cash target.
- The timer runs while the server is active. If the saved deadline has passed on restart, the server simulates one update and schedules the next deadline. It does not replay missed updates.
- Saves and quote changes share a workspace revision. The service rejects stale proposals, and the interface requests a fresh proposal when prices change.
- Each save creates a new snapshot in `data/`. Files accumulate without a retention policy or guaranteed recovery from a partial write. The application runs locally in a single process with no public network access.
- Existing portfolios have read-only initial funding. Current value depends on holdings, cash and prices. Later deposits and withdrawals were outside the scope of this release.
