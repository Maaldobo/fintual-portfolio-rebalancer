# Selected stocks and search · v11

Mario asked to keep selected stocks visible and replace the checklist for adding stocks with a search field that waits until the user pauses typing. In v11 the shared creation and adjustment form showed only the selected stocks, their existing weights and a **Quitar** (remove) button for each row. The search used the local catalog of ten mock stocks. It required no additional quote API.

## Search and removal

The search matched symbols and names regardless of case, spacing or accents. It excluded selected stocks and ranked exact symbol matches first. It cleared old results while the user typed, waited 250 ms after the last edit and canceled the timer when the user selected a stock or closed the editor.

New stocks started at 0%. Restoring a removed stock brought back its previous draft weight. Removing an original target still required the user to decide how to redistribute its weight. The assigned, remaining and excess indicators and the confirmation step stayed unchanged.

A visual review found that an old validation message could remain after removing a symbol. Invalidating the draft now cleared that message. Removing NVDA showed 90% assigned and 10% remaining, with no stale message claiming a valid 100% allocation. On narrow screens, the table appeared before the pie chart.

## Verification

Six new tests covered symbol and name matching, accents, exclusion and restoration of selected stocks, empty queries, missing results, exact match priority, the 250 ms debounce and cancellation. The tests used simulated timers as described in the [official Node.js documentation](https://nodejs.org/docs/latest-v24.x/api/test.html#class-mocktimers). Browser interactions did not serve as timing measurements.

The integrated browser check started with AAPL, MSFT, NVDA and AMZN at 30/40/10/20. The reviewer searched for AMD and added it with weight 0. Searching for Tesla returned TSLA. Removing NVDA prompted a redistribution decision, and adding it back restored its weight of 10. Searching for the already selected AAPL prevented a duplicate. Removing AMD and canceling kept revision 34 unchanged. The walkthrough saved no adjustments and executed no trades.

The final observation showed four selected stocks, zero selection checkboxes and Tesla as an available result. The screenshot documented the observed narrow screen. Physical device behavior remained untested. The editor stayed open for review with the original selection and Tesla query. This version remained unpublished and had no recorded final approval from the candidate.
