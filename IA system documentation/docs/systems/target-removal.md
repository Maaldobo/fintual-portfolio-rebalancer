# Removing a target

[Systems](INDEX.md) · [Portfolio planning](portfolio-planning.md) · [Workspace](workspace.md)

Removing a target changes the desired allocation. The portfolio keeps any shares already held. The next plan proposes selling those shares, and only a separate [simulated execution](simulated-execution.md) changes the holdings.

## Reproduce a removal

From the project root, run `npm run remove -- new-portfolio.json` with an unused output filename. The [CLI example](../../../examples/remove-symbols.ts) starts with a fixed portfolio worth 1,500. Its prompts are in Spanish. Enter each response separately.

| Prompt | Response | Effect |
| --- | --- | --- |
| Remove and confirm | `NVDA`, then `si` | Release 15 percentage points from the target allocation. |
| Choose a method | `manual` | Enter final weights for the three remaining symbols. |
| Set AAPL, MSFT and AMZN | `30`, `40`, `30` | Review a proposed allocation totaling 100%. |
| Save | `si` | Write a new JSON file with four positions and three targets. |

Compare the resulting plan with the [recorded example](../../../docs/snapshots/removal-custom.json). Before confirmation, the plan still proposes buying 25 worth of NVDA. After confirmation, its two shares at 100 each carry a zero target. Selling 200 of NVDA and 150 of AAPL would fund purchases of 200 of MSFT and 150 of AMZN. The total stays at 1,500 at these quotes.

## Draft lifecycle

1. [`Portfolio.beginRemoval(symbols)`](../../../src/portfolio.ts) captures the current configuration revision. Select one or more distinct existing targets and leave at least one target. `preview()` lists the removed symbols, released percentage, surviving targets and draft state.
2. [`RemovalDraft.redistribute(policy)`](../../../src/removal.ts) requires an explicit choice even when the released weight is zero. An invalid correction clears the previous proposal. Check `ready` and `closed` before attempting to save.
3. `commit(true)` verifies the revision and checks all original quotes, including the target being removed. If quotes disagree, align them and retry the open draft. If the configuration changed, start a new draft. A successful commit replaces the targets and preserves quantities and cash.

To abandon the proposal at any point before a successful commit, call `cancel()`. Both cancellation and a successful commit close the draft permanently.

| Policy | How to supply weights |
| --- | --- |
| `{ kind: "custom", percentages: { AAPL: "30", MSFT: "40", AMZN: "30" } }` | Supply the final percentages for exactly the surviving symbols. They must total 100. |
| `{ kind: "proportional" }` | Scale the remaining weights to 100%. Compute whole units of 0.00000001 percentage points, then distribute spare units by largest remainder, breaking ties by symbol. If all surviving weights are zero, choose custom weights. |

For the same NVDA removal, proportional redistribution gives AAPL **29.41176471%**, MSFT **41.17647059%** and AMZN **29.4117647%**. Together they total exactly 100%.

## How callers save

- **CLI.** [`removalFlow`](../../../src/removal-flow.ts) prompts for the selection, policy and final confirmation. It passes a snapshot to the optional persistence callback after committing in memory. If the write fails, it restores the previous positions and allocations and propagates the error. The CLI refuses to overwrite an existing file.
- **Browser.** The [editor](../../../web/portfolio-ui.js) sends the proposed allocation to the [workspace service](../../../src/workspace-service.ts). The proportional option uses saved weights and starts newly added symbols at zero. Balancing the currently edited weights runs [in the browser](../../../web/allocation.mjs) and submits the result as `manual`. The service checks the workspace revision and requires confirmation to save.

**Workspace API validation.** The [workspace service](../../../src/workspace-service.ts) accepts only `manual` and `proportional` for `redistribution`. The field is required when a saved target disappears and optional otherwise. Both preview and save return HTTP 400 for unknown strings, blank values, `null` or other JSON types. The browser converts its local `current-proportional` option to `manual` with explicit weights. [HTTP tests](../../../test/redistribution-http.test.ts) check rejection without writes and both accepted methods across a restart.

[Removal tests](../../../test/removal.test.ts) exercise cancellation, correction, stale drafts and persistence failures. [Quote tests](../../../test/quote-sources.test.ts) verify retries. [Workspace](../../../test/workspace.test.ts) and [allocation tests](../../../test/proportional-allocation.test.ts) distinguish saved weights from edited weights.
