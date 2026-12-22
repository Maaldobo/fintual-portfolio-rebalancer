import { Decimal } from "decimal.js";
import { Portfolio, Stock } from "../src/portfolio.ts";
const ReportDecimal = Decimal.clone({ precision: 80 });

const priceCases = [
  { id: "balanced", title: "Sin cambios", meta: "100", aapl: "100", explanation: "La cartera permanece en 40/60 y no requiere operaciones." },
  { id: "meta-rally", title: "META sube 900%", meta: "1000", aapl: "100", explanation: "META pasa a valer diez veces más; se vende su excedente y se compra AAPL." },
  { id: "meta-crash", title: "META cae 99%", meta: "1", aapl: "100", explanation: "El peso de META cae; el objetivo fijo exige comprar META y vender parte de AAPL." },
  { id: "opposite-shocks", title: "META +900%, AAPL -99%", meta: "1000", aapl: "1", explanation: "Los movimientos opuestos concentran casi todo el valor en META; se propone una venta grande de META." },
  { id: "uniform-rally", title: "Ambas suben 900%", meta: "1000", aapl: "1000", explanation: "El valor total crece diez veces, pero el peso relativo sigue en 40/60: no hay operaciones." },
  { id: "reversed-shocks", title: "META -99%, AAPL +900%", meta: "1", aapl: "1000", explanation: "Ahora el excedente está en AAPL; se invierte la dirección respecto al caso de subida de META." },
  { id: "near-zero", title: "META casi a cero", meta: "0.00000001", aapl: "100", explanation: "El precio mínimo admitido produce una cantidad teórica muy grande de META; el importe sigue limitado por el capital. No se simula liquidez real." },
] as const;

export function createScenarioPortfolio() {
  const meta = new Stock("META");
  const aapl = new Stock("AAPL");
  meta.currentPrice("100"); aapl.currentPrice("100");
  const portfolio = new Portfolio(
    [{ stock: meta, shares: "4" }, { stock: aapl, shares: "6" }],
    [{ stock: meta, percentage: "40" }, { stock: aapl, percentage: "60" }],
  );
  return { meta, aapl, portfolio };
}

export interface ScenarioAsset {
  readonly symbol: string;
  readonly price: string;
  readonly shares: string;
  readonly percentage: string;
}
export interface Scenario {
  readonly id: string;
  readonly title: string;
  readonly explanation: string;
  readonly assets: readonly ScenarioAsset[];
  readonly latestPrices: Readonly<Record<string, string>>;
}

export const priceScenarios: readonly Scenario[] = priceCases.map(item => ({
  id: item.id, title: item.title, explanation: item.explanation,
  assets: [{ symbol: "META", price: "100", shares: "4", percentage: "40" },
    { symbol: "AAPL", price: "100", shares: "6", percentage: "60" }],
  latestPrices: { META: item.meta, AAPL: item.aapl },
}));
const fourAssets: readonly ScenarioAsset[] = [
  { symbol: "AAPL", price: "200", shares: "3", percentage: "25" },
  { symbol: "MSFT", price: "400", shares: "1", percentage: "35" },
  { symbol: "NVDA", price: "100", shares: "2", percentage: "15" },
  { symbol: "AMZN", price: "150", shares: "2", percentage: "25" },
];
export const customScenarios: readonly Scenario[] = [
  { id: "single-stock", title: "Un símbolo, objetivo 100%", explanation: "Todo el capital está en una sola acción; ya cumple su objetivo.",
    assets: [{ symbol: "MSFT", price: "400", shares: "2.5", percentage: "100" }], latestPrices: {} },
  { id: "three-decimal-weights", title: "Tres símbolos, pesos y cantidades decimales", explanation: "Objetivo 12.5/37.5/50 con cantidades 5/1.25/5. Los pesos son parámetros y no dependen de META/AAPL.",
    assets: [{ symbol: "AAA", price: "10", shares: "5", percentage: "12.5" },
      { symbol: "BBB", price: "20", shares: "1.25", percentage: "37.5" },
      { symbol: "CCC", price: "5", shares: "5", percentage: "50" }], latestPrices: {} },
  { id: "four-custom", title: "Cuatro símbolos, distribución 25/35/15/25", explanation: "Cartera de 1,500 con cuatro precios y cantidades diferentes. Se vende el exceso de AAPL y se compran los otros tres símbolos.", assets: fourAssets, latestPrices: {} },
  { id: "four-custom-shock", title: "Cuatro símbolos con shocks distintos", explanation: "Sobre la distribución 25/35/15/25, AAPL cae 90%, MSFT sube 900%, NVDA cae 99% y AMZN mantiene precio. El capital y cada objetivo se recalculan.", assets: fourAssets,
    latestPrices: { AAPL: "20", MSFT: "4000", NVDA: "1", AMZN: "150" } },
  { id: "five-with-zero-target", title: "Cinco símbolos, uno con objetivo cero", explanation: "Se liquida EEE; sus ventas y las de AAA financian los nuevos importes de CCC y DDD. BBB ya está equilibrada.",
    assets: ["AAA", "BBB", "CCC", "DDD", "EEE"].map((symbol, i) => ({ symbol,
      price: ["10", "20", "25", "50", "100"][i]!, shares: ["10", "5", "4", "2", "1"][i]!,
      percentage: ["10", "20", "30", "40", "0"][i]! })), latestPrices: {} },
  { id: "eight-custom", title: "Ocho símbolos con cantidades distintas", explanation: "Cada símbolo tiene una cantidad diferente. La distribución 5/10/15/20/5/10/15/20 se recibe como datos y suma 100.",
    assets: Array.from({ length: 8 }, (_, i) => ({ symbol: `STK${i+1}`, price: "10", shares: String(i+1),
      percentage: ["5", "10", "15", "20", "5", "10", "15", "20"][i]! })), latestPrices: {} },
];
export const scenarios: readonly Scenario[] = [...priceScenarios, ...customScenarios];

/** Generic report runner: every symbol, quantity, quote and target comes from scenario data. */
export function runScenario(scenario: Scenario) {
  const stocks = new Map(scenario.assets.map(a => [a.symbol, new Stock(a.symbol, a.price)]));
  const portfolio = new Portfolio(
    scenario.assets.map(a => ({ stock: stocks.get(a.symbol)!, shares: a.shares })),
    scenario.assets.map(a => ({ stock: stocks.get(a.symbol)!, percentage: a.percentage })),
  );
  const before = portfolio.rebalance();
  for (const [symbol, price] of Object.entries(scenario.latestPrices)) {
    const stock = stocks.get(symbol);
    if (!stock) throw new Error(`Unknown scenario symbol: ${symbol}`);
    stock.currentPrice(price);
  }
  const after = portfolio.rebalance();
  const positions = scenario.assets.map(a => {
    const price = stocks.get(a.symbol)!.priceSnapshot();
    const value = new ReportDecimal(price).times(a.shares);
    const weight = new ReportDecimal(after.totalValue).isZero() ? new ReportDecimal(0) : value.times(100).div(after.totalValue);
    return { symbol: a.symbol, shares: a.shares, price, targetPercentage: a.percentage,
      currentValue: value.toFixed(), currentPercentage: weight.toFixed(6),
      driftPercentagePoints: weight.minus(a.percentage).toFixed(6),
      targetValue: new ReportDecimal(after.totalValue).times(a.percentage).div(100).toFixed() };
  });
  return { id: scenario.id, title: scenario.title, explanation: scenario.explanation,
    baseline: { prices: Object.fromEntries(scenario.assets.map(a => [a.symbol, a.price])),
      shares: Object.fromEntries(scenario.assets.map(a => [a.symbol, a.shares])), plan: before },
    latestPrices: Object.fromEntries(positions.map(p => [p.symbol, p.price])), positions, plan: after };
}
