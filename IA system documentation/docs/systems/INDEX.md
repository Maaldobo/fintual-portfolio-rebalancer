# Portfolio rebalancer systems

[Project overview](../../../README.md) · [Screen guides](../../../IA%20documentation/docs/INDEX.md) · [Test matrix](../../../docs/TEST_MATRIX.md) · [System registry](systems-registry.json)

Start with [portfolio planning](portfolio-planning.md) to review the exercise. The core runs entirely in memory. The optional simulator adds an editable market, a local HTTP server and JSON persistence.

| Question | Guide | Main entry point |
| --- | --- | --- |
| How does a price change turn a sale into a purchase? | [Portfolio planning](portfolio-planning.md) | [`Portfolio.rebalance()`](../../../src/portfolio.ts) |
| Why can the table still show a stock after I remove its target? | [Target removal](target-removal.md) | [`RemovalDraft`](../../../src/removal.ts) |
| Which updates persist, and how does a restart recover them? | [Workspace and HTTP API](workspace.md) | [`WorkspaceService`](../../../src/workspace-service.ts) |
| Why can a plan suggest a purchase that the simulator cannot fill? | [Simulated execution](simulated-execution.md) | [`simulateExecution()`](../../../src/simulated-execution.ts) |

## Follow one portfolio through the application

1. Start `npm run web` with a fresh data directory. Inspect the [seed](../../../src/web-service.ts). AAPL, MSFT, NVDA and AMZN are worth 1,500 in total at the opening prices.
2. [Remove NVDA](target-removal.md) and assign 30% to AAPL, 40% to MSFT and 30% to AMZN. Saving the draft leaves the two NVDA shares in the account.
3. [Review the fills](simulated-execution.md). Selling NVDA and part of AAPL frees 350 to buy AMZN and MSFT. At the original quotes, the account still totals 1,500 after confirmation.
4. [Change AAPL's price](workspace.md) from 200 to 400. The new value is 1,950. Existing shares, including the 2.25 AAPL shares left after execution, are unchanged by the quote edit.

If the timer changes a quote during this walkthrough, review the revised amounts before continuing. The [execution test](../../../test/execution.test.ts) fixes the initial prices for a reproducible comparison.

## Where to check the evidence

- [Assignment checklist](../../../docs/ASSIGNMENT_CHECKLIST.md) separates the core requirements from simulator features.
- [Planning scenarios](portfolio-planning.md#planning-scenarios) compare quantities and target weights across 13 fixtures. [Execution scenarios](../../../docs/EXECUTION_STRESS_REVIEW.md) track the stored results of four sequences of edits and fills.
- [Documentation review](../../../docs/sessions/SESSION-2026-12-22-portfolio-documentation.md) lists the checks performed, limitations and historical evidence. [Project knowledge base](../../../docs/project-knowledge-base.json) maps design decisions to their sources.
- [Snapshot recovery](../../../docs/sessions/SESSION-2026-12-22-snapshot-recovery.md) covers funding, receipt validation and duplicate revisions. [Editor and redistribution checks](../../../docs/sessions/SESSION-2026-12-22-editor-and-redistribution.md) cover the revised save flow and accepted API inputs.

## Iteration log

| Date | Application | Scope |
| --- | --- | --- |
| 2026-12-22 | v18 | Tied approval to one preview and validated redistribution methods on both workspace routes. |
| 2026-12-22 | v17 | Validated both snapshot families and checked the editor retry in two browser tabs. |
| 2026-12-22 | v16 | Traced the four systems from callers to storage, added runnable examples and distinguished planning from confirmed execution. |
