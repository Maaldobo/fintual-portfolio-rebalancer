# Fintual assignment checklist

The [Software Engineer posting](https://jobs.lever.co/fintual/9c863695-5fdd-40f3-a907-fc8db1227036) asks for a small portfolio model. The first six rows cover the implementation. The last two cover how it is shared.

| ID | Requirement | Evidence |
| --- | --- | --- |
| E01 | A simple portfolio class | [Portfolio](../src/portfolio.ts) coordinates quotes, valuation and planning. Run `npm run demo` without starting a server. |
| E02 | A collection of stocks | [Position and Allocation](../src/types.ts) separate current quantities from target weights. |
| E03 | A method that receives the latest price | [Stock.currentPrice](../src/stock.ts) validates and stores each quote. [Repricing tests](../test/price-changes.test.ts) verify the next plan uses it. |
| E04 | A target stock allocation | [Input validation](../src/collections.ts) checks unique symbols per collection and a total of 100%. [Examples](../IA%20system%20documentation/docs/systems/portfolio-planning.md#planning-scenarios) include different symbol counts and weights. |
| E05 | Identify sales and purchases | [planTrades](../src/rebalance.ts) compares current and target values. It returns direction, amounts and indicative quantities, leaving holdings unchanged. |
| E06 | Explain the design and calculations | The [README](../README.md) walks through two sets of prices for the same holdings. The [planning guide](../IA%20system%20documentation/docs/systems/portfolio-planning.md), code comments and [test matrix](TEST_MATRIX.md) document assumptions and edge cases. |
| E07 | Share conversations when using an LLM | [Collaboration record](AI_COLLABORATION.md) and [edited dialogue](AI_CONVERSATION.md). The dialogue is an edited selection through v15 with paraphrased requests from Mario. The README discloses additional assistance in the current revision. |
| E08 | Supply a GitHub repository URL | The [application form](https://jobs.lever.co/fintual/9c863695-5fdd-40f3-a907-fc8db1227036/apply) requests the repository link. Reviewers need access to the repository. |

## Scope of the checks

`npm run check` runs static type checking and 189 automated tests. The [18 storage cases added in v17](TEST_MATRIX.md) check historical funding, receipt consistency and recovery across both JSON formats. The [two-tab editor check](sessions/SESSION-2026-12-22-editor-retry.md) is separate from this count. The [ten regression tests added in v16](TEST_MATRIX.md) cover distinct quote sources, removal and persistence, decimal settings before import, and the labels used for unchanged positions.

The mock market, local JSON storage, browser interface and confirmed simulated executions extend the assignment. The [execution scenarios](EXECUTION_STRESS_REVIEW.md) distinguish automated checks from browser observations. The included examples use synthetic inputs and assume fractional holdings in one currency.
