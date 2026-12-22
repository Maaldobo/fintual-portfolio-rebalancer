# From a proposed trade to a simulated holding

[Systems](INDEX.md) · [Planning](portfolio-planning.md) · [Workspace API](workspace.md)

A plan describes how much value to move. Execution changes quantities. The difference matters whenever a target value cannot be represented with eight decimal places of shares.

## Walk through the seed account

Use a fresh [workspace](workspace.md) with the original quotes. The seed has a total value of 1,500. Remove NVDA and choose the manual split below. Send this draft to `POST /api/workspace/preview`, review it and send the same draft with `"confirmed": true` to `POST /api/workspace/save`.

```json
{
  "revision": 0,
  "id": "legacy",
  "redistribution": "manual",
  "allocations": [
    { "symbol": "AAPL", "percentage": "30" },
    { "symbol": "MSFT", "percentage": "40" },
    { "symbol": "AMZN", "percentage": "30" }
  ]
}
```

The saved account at revision 1 still holds all four symbols. Request `POST /api/workspace/rebalance/preview` with `{"revision":1,"id":"legacy"}`. The preview shows the following trades at unchanged prices.

| Symbol | Price | Held | Target | Simulated trade | Amount | Final shares | Final value |
| --- | ---: | ---: | ---: | --- | ---: | ---: | ---: |
| AAPL | 200 | 3 | 30% | Sell 0.75 | 150 | 2.25 | 450 |
| NVDA | 100 | 2 | 0% | Sell 2 | 200 | 0 | 0 |
| AMZN | 150 | 2 | 30% | Buy 1 | 150 | 3 | 450 |
| MSFT | 400 | 1 | 40% | Buy 0.5 | 200 | 1.5 | 600 |

Sales fund 350 of purchases. Cash stays at zero. The final values sum to 1,500. To apply this example in the simulator, send `{"revision":1,"id":"legacy","confirmed":true}` to `POST /api/workspace/rebalance/execute`. The result is revision 2 with three holdings. A second preview at these prices has no trades. If AAPL then doubles to 400, the new total is 1,950. That increase comes from repricing the 2.25 remaining shares.

## What happens on confirmation

This sequence shows the requests and writes in the [browser](../../../web/execution-ui.js), [HTTP router](../../../web/server.ts), [workspace service](../../../src/workspace-service.ts) and [fill calculation](../../../src/simulated-execution.ts). The router delegates each operation to the service. The diagram follows a successful review.

```mermaid
sequenceDiagram
    participant UI as Execution panel
    participant WS as Workspace service
    participant Calc as Fill calculation
    participant Disk as Local JSON
    UI->>WS: Preview account at revision r
    WS->>Calc: Holdings, market and fresh plan
    Calc-->>WS: Quantities, trades and cash
    WS-->>UI: Before and after views at r
    UI->>WS: Confirm account at r
    WS->>WS: Check revision and rebuild plan
    WS->>Calc: Recompute fills
    Calc-->>WS: Checked result
    WS->>Disk: Create snapshot for r + 1
    WS-->>UI: Return committed workspace
```

The interface requires review and an explicit checkbox. The service checks the revision and confirmation, then recomputes the proposed trades from its own data. It does not store a preview token or accept caller-supplied fills. A direct client is responsible for showing the preview to its user.

## Rounding and conservation

For each symbol, [simulateExecution](../../../src/simulated-execution.ts) uses the target value on the plan, or the original position value when the plan has no trade for that symbol.

1. Divide the target value by the quoted price. Round the **final share count** down to eight decimal places.
2. Subtract the old quantity. A positive difference buys shares, a negative difference sells them and zero produces no fill. The fill amount is the absolute quantity change multiplied by the price.
3. Compute cash as the original total minus the value of the final positions. Independently update the old cash by subtracting purchases and adding sales. Reject a negative balance or a mismatch between the two calculations.

For example, allocating 100 in cash to a stock priced at 3 produces 33.33333333 shares worth 99.99999999 and leaves 0.00000001 in cash. The next ideal plan may still propose spending that remainder. The executable quantity cannot increase at the same price. The service rejects an empty execution without creating another receipt.

## Recovery and verification

- Cancel before confirmation to leave the account untouched. If another account, price or target changes, request a fresh preview at the latest workspace revision.
- The receipt under `lastRebalance` stores `executedAt`, `sourceRevision` and trades. It describes the latest simulated execution for that account. An interrupted response calls for reading the active revision and receipt before retrying.
- [Execution tests](../../../test/execution.test.ts) cover the seed example, stale revisions, empty fills, failure to write and an independent fixed-point check over 100 scenarios. The [stress cases](../../../docs/EXECUTION_STRESS_REVIEW.md) combine changing symbols with large price moves. Compare totals immediately before and after execution using the **same quotes**.

All fills are synthetic. The simulator models neither broker settlement nor trading costs.
