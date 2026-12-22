# Portfolio rebalancer

A TypeScript solution to [Fintual’s Software Engineer exercise](https://jobs.lever.co/fintual/9c863695-5fdd-40f3-a907-fc8db1227036). Given current holdings, quotes and target weights, `Portfolio.rebalance()` returns the trades needed to reach the target. It leaves the holdings unchanged.

[Stock](src/stock.ts) · [Portfolio](src/portfolio.ts) · [Trade calculation](src/rebalance.ts) · [Assignment checklist](docs/ASSIGNMENT_CHECKLIST.md) · [AI collaboration](docs/AI_COLLABORATION.md) · [Edited dialogue](docs/AI_CONVERSATION.md)

[Planning and execution](IA%20system%20documentation/docs/systems/INDEX.md) · [Simulator screens](IA%20documentation/docs/INDEX.md) · [HTTP API and recovery](IA%20system%20documentation/docs/systems/workspace.md) · [Change history](CHANGELOG.md)

## Run the exercise

Use Node.js 24.12 or newer within the 24.x line and npm. Run these commands from the project root.

```sh
npm ci --ignore-scripts
npm run demo
npm run check
```

The demo runs [src/example.ts](src/example.ts) directly. [Node's built-in TypeScript support](https://nodejs.org/download/release/v24.15.0/docs/api/typescript.html#type-stripping) strips erasable types. Run `npm run typecheck` for the separate compiler check. The combined `npm run check` command checks TypeScript and runs **199 automated tests**. The core needs no server, API key or live price feed.

## Example

```ts
import { Portfolio, Stock } from "./src/portfolio.ts";

const meta = new Stock("META");
const aapl = new Stock("AAPL");
meta.currentPrice("300");
aapl.currentPrice("200");

const portfolio = new Portfolio(
  [{ stock: meta, shares: "2" }, { stock: aapl, shares: "2" }],
  [{ stock: meta, percentage: "40" }, { stock: aapl, percentage: "60" }],
);

const plan = portfolio.rebalance();
```

Two shares of each stock give the portfolio a value of 1,000. The target weights apply to that value. A 40% target for META means keeping 400 of its current 600.

| Stock | Current value | Target | Target value | Action | Indicative shares |
| --- | ---: | ---: | ---: | --- | ---: |
| META | 600 | 40% | 400 | Sell 200 | ≈ 0.666667 |
| AAPL | 400 | 60% | 600 | Buy 200 | 1 |

A new quote can reverse the direction of both trades.

```ts
meta.currentPrice("100");
const nextPlan = portfolio.rebalance();
```

The holdings still contain two shares each. The new total is 600, with targets of 240 for META and 360 for AAPL. The new plan buys 40 of META and sells 40 of AAPL. The previous plan still describes the original quotes.

## How it works

1. [Collect positions and targets](src/collections.ts). Each symbol may occur once in each collection. Weights must add up to exactly 100%. A held symbol omitted from the targets gets a weight of zero. An unheld target starts with zero shares.
2. [Value the holdings](src/valuation.ts). Each call captures the latest quotes supplied by the caller. The total equals the sum of shares multiplied by price for each symbol, plus any uninvested cash.
3. [Compare current and target values](src/rebalance.ts). The difference is `total × percentage / 100 − current value`. A positive amount means buy, a negative amount means sell and zero produces no trade. Results are sorted by symbol for reproducibility.

With zero cash, sales fund purchases exactly. With positive cash, purchases exceed sales by the cash available. [Independent integer checks](test/price-changes.test.ts) cover repricing with zero cash. A [positive-cash example](test/workspace.test.ts) verifies that a holding worth 10 and cash of 5 yield a total of 15 and a purchase of 5. Calculation takes linear time in the number of symbols. Sorting the output brings the worst case to O(n log n) time and O(n) space.

### Quotes and configuration

`Stock.currentPrice(value)` validates and stores a positive decimal price. An invalid update leaves the last valid quote intact. The caller supplies a coherent set of prices and controls their freshness.

`Portfolio.configure(positions, allocations, cash?)` validates the complete replacement before applying it. `configuration()` copies quantities and weights while preserving each live stock reference. If a position and its target use distinct objects for the same symbol, conflicting quotes block planning, removal confirmation and export. Once the quotes agree, the caller can retry. [Regression tests](test/quote-sources.test.ts)

`snapshot()` returns plain data for storage. It records one checked quote per symbol, including zero shares for a target that has yet to be purchased. Removing a target retains owned shares until a sale takes place.

### Assumptions and precision

The exercise assumes a single currency, fractional shares, no shorts, no leverage and no fees, taxes or slippage. A zero-capital portfolio with valid targets needs no trades.

| Input | Accepted values |
| --- | --- |
| Prices and new deposits | Positive decimal strings, up to 8 fractional digits |
| Shares and target percentages | Nonnegative decimal strings, up to 8 fractional digits. Each weight is at most 100 |
| Cash balance | Nonnegative decimal string, up to 16 fractional digits. Defaults to zero |

These inputs allow up to 12 integer digits. The core rejects exponent notation and binary floating-point inputs. Multiplying an eight-decimal quantity by an eight-decimal quote can produce a sixteen-decimal balance.

[decimal.js](https://mikemcl.github.io/decimal.js/#clone) lets the calculation retain fractional monetary amounts without rounding to cents. Its [private context](src/decimal.ts) starts from library defaults with 80 significant digits and half-even rounding, even when a host program changed its own exponent limits before import. The monetary amount (`notional`) is authoritative. Dividing by the price can give a repeating decimal, so `estimatedShares` is rounded to 24 significant digits.

## Verification

- The [test matrix](docs/TEST_MATRIX.md) maps test IDs to the behaviors they check. The [price tests](test/price-changes.test.ts) compare 200 deterministic repricings against a separate BigInt calculation.
- The [13 planning scenarios](IA%20system%20documentation/docs/systems/portfolio-planning.md#planning-scenarios) show how price shocks and custom weights change the plan. The [generated tables](docs/SNAPSHOTS.md) retain their original Spanish labels. `Mantener` means hold.
- The [four execution scenarios](docs/EXECUTION_STRESS_REVIEW.md) combine symbol changes and extreme price movements. Conservation is checked immediately before and after execution at the same quotes. Changing market prices can change the portfolio's value.

Normal tests read the saved examples. Only run the following commands to deliberately regenerate them. Review the resulting changes before accepting a new baseline.

```sh
npm run snapshots
node examples/removal-snapshots.ts
node scripts/execution-stress.ts
```

## Optional simulator

Run `npm run web` and open the local URL printed by the server. The interface is in Spanish. The simulator uses synthetic quotes and never contacts a broker.

- **Market.** Ten stocks share a mock market. Change an individual price by amount or percentage, simulate all prices at once or wait for the ten-minute update. All portfolio values use the same quotes.
- **Create and adjust.** Enter a name and funds or review the generated defaults. Search by symbol or company name. The editor shows assigned, missing and excess percentages. **Balancear en proporción** scales the entered weights to 100% using largest remainders. Removing a target requires a [redistribution choice](IA%20system%20documentation/docs/systems/target-removal.md). Saving an adjustment changes the targets and preserves the holdings.
- **Rebalancear simulado.** Review quantities, cash and the resulting distribution before confirming. New quotes or edits invalidate a pending review. The server recomputes the trades, rounds final quantities down to eight decimals and keeps the residual in cash. A tiny cash label can disappear at 0.00% while the amount still counts toward the total. A second execution with no quantity changes cannot create another receipt.
- **Storage.** The server writes a new JSON under `data/` before accepting a change. It checks matching snapshots on startup and restores the highest workspace revision. Startup stops on invalid JSON, inconsistent funding or receipts, or a repeated internal revision within a file family. The [recovery review](docs/sessions/SESSION-2026-12-22-snapshot-recovery.md) explains how to inspect the files safely. [The storage guide](IA%20system%20documentation/docs/systems/workspace.md#persistence-and-recovery) lists the fields checked. Historical funding stays read-only at its original precision. Set `PORTFOLIO_DATA_DIR` to choose a separate data directory.

For a standalone console example, run `npm run remove -- new-portfolio.json`. Choose a target to remove, redistribute the weight and confirm. The command creates a new file and refuses to overwrite an existing one. The CLI and the web workspace store separate configurations.

[Portfolio editor](IA%20documentation/docs/components/screens/PortfolioEditor.md) · [Target removal](IA%20system%20documentation/docs/systems/target-removal.md) · [Execution example](IA%20system%20documentation/docs/systems/simulated-execution.md) · [Removal data](docs/snapshots/removal-custom.json)

**After a failed save**, the editor keeps your draft, returns to allocation and clears your approval. Check the latest saved state if the connection dropped. Select **Revisar portafolio**, verify the new value and targets, then confirm again. The [two-tab check](docs/sessions/SESSION-2026-12-22-editor-and-redistribution.md) verified that a price change from 200 to 400 prevented approval at 1,500 from carrying over to 2,100.

## AI assistance

Mario defined the requirements and requested verification of the implementation. Codex assisted with design, code, tests, documentation and subsequent corrections. The two development records describe work through v15.

- [Collaboration record](docs/AI_COLLABORATION.md) describes decisions, responsibilities and checks.
- [Edited development dialogue](docs/AI_CONVERSATION.md) contains selected exchanges in Spanish. Historical references to local files and screenshots are redacted and may be unavailable.

Subsequent AI-assisted work covered quote handling, decimal isolation, snapshot labels, storage validation, editor retries, redistribution checks and the English documentation. The [test matrix](docs/TEST_MATRIX.md) identifies the corresponding regression tests.
