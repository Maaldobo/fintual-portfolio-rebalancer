# Home and aggregate portfolio value · v7

Mario's reference image guided the layout of three blocks.

1. A summary at the top shows the combined value and the number of portfolios.
2. Ten mock stock cards show the current price and latest percentage change.
3. A vertical list shows each portfolio's value and current allocation chart.

**Inicio** (Home) became the default view. **Mis portafolios** (My portfolios) retained the previous portfolio module, and **Mercado mock** (Mock market) kept the quote editing and simulation table. On wide screens the ten quotes fit in two rows. The layout adapts to narrower screens. The design followed the block arrangement in the reference image and retained the application's visual style.

## Calculation

The server computes `totalValue` as the exact decimal sum of `portfolios[].totalValue`. Each portfolio already includes the current value of its holdings and uninvested cash. Historical deposits and figures rounded in the browser play no part in the sum. The interface formats the server's result.

## Verification at release

All 120 tests and the type check passed. Two portfolios worth 1500 and 1000 totaled 2500. After an increase in AAPL's price, their values rose to 1560 and 1050 for a total of 2610. The sum `1500 + 1000.1 + 1000.2` remained exactly `3500.3`.

In the integrated browser, the total of 1498.8983 matched the only portfolio on screen. Navigation to the market and back to **Inicio** worked. A full capture recorded the home view at a width of 815 px. No portfolios were created or adjusted during this review. It covered neither mobile devices nor all outstanding interactions from v6.

The application's **Revisión** indicator tracks the state of the data. The code package has its own version number.
