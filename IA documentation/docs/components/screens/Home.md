# Home and active portfolios

[Screen index](../../INDEX.md) · [Market](Market.md) · [Portfolio editor](PortfolioEditor.md) · [Simulated execution](Execution.md)

**Inicio** answers two questions. What are the portfolios worth at the latest simulated prices, and how do the holdings compare with the saved targets?

## Read the dashboard

| Area | What it shows | Source |
| --- | --- | --- |
| **Valor actual de tu cartera** | The sum of all current portfolio values, including uninvested cash. Initial funding stays separate. | [WorkspaceService.state()](../../../../src/workspace-service.ts) |
| **Así se mueve el mercado** | Ten synthetic quotes. Each percentage measures the change from that symbol’s previous price. | [homeUI.render()](../../../../web/home-ui.js) |
| **Portafolios activos** | Each card shows a current-value pie and a table comparing actual weights with saved targets. | [portfolioUI.render()](../../../../web/portfolio-ui.js) and [distributionRows()](../../../../web/distribution.mjs) |

The table includes both holdings and targets. A symbol with shares but no target has a target of 0%. A new target can have zero shares until execution. The table’s current percentages use the full portfolio value, including cash, so the stock rows alone can add up to less than 100%.

The [chart helper](../../../../web/presentation.mjs) hides a positive **Saldo** (cash) label when it rounds to 0.00%. Cash still contributes to the chart, portfolio value and saved balance. [Display formatting](../../../../web/common.js) shows up to four decimal places for totals. Adding rounded card values by hand can therefore produce a small discrepancy.

## Trace a change in value

In a fresh workspace, before any market movement, the [initial portfolio](../../../../src/web-service.ts) holds three AAPL shares at 200. Add a second portfolio with 1,000 monetary units split equally between AAPL and MSFT. Raise AAPL by 10% in **Mercado mock**.

| Portfolio | AAPL shares | Before | After |
| --- | ---: | ---: | ---: |
| Initial | 3 | 1,500 | 1,560 |
| New | 2.5 | 1,000 | 1,050 |
| **Total** | **5.5** | **2,500** | **2,610** |

The price rose by 20 per share. The entire gain of 110 comes from repricing the same 5.5 shares.

## Refresh and verification

[app.js](../../../../web/app.js) loads `GET /api/workspace` on startup and polls every five seconds. It also accepts responses from successful edits immediately. Older revisions are ignored. Home and market tiles refresh on accepted responses, while portfolio cards refresh when the revision changes. If a read fails, the status area reports the error and the previous figures remain visible. Check the revision before relying on them.

[Workspace tests](../../../../test/workspace.test.ts) cover the example, decimal totals, retained positions and initial HTML order. [Presentation tests](../../../../test/presentation.test.ts) cover label visibility. These checks do not measure browser painting time.
