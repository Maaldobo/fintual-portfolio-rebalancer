import { Portfolio, Stock } from "./portfolio.ts";

const meta = new Stock("META");
const aapl = new Stock("AAPL");
meta.currentPrice("300");
aapl.currentPrice("200");
const portfolio = new Portfolio(
  [{ stock: meta, shares: "2" }, { stock: aapl, shares: "2" }],
  [{ stock: meta, percentage: "40" }, { stock: aapl, percentage: "60" }],
);

console.log(JSON.stringify(portfolio.rebalance(), null, 2));
