import { mkdirSync, writeFileSync } from "node:fs";
import { scenarios, runScenario } from "../examples/scenarios.ts";

const directory = new URL("../docs/snapshots/", import.meta.url);
mkdirSync(directory, { recursive: true });
const reports = scenarios.map(runScenario);
for (const report of reports) {
  writeFileSync(new URL(`${report.id}.json`, directory), JSON.stringify(report, null, 2) + "\n");
}
const lines = ["# Snapshots de los casos probados", "",
  "Datos sintéticos; una sola moneda. Cada caso declara sus símbolos, cantidades y porcentajes. Los siete shocks iniciales parten de 4 META y 6 AAPL a precio 100 y objetivo 40/60; los seis casos adicionales usan de uno a ocho símbolos y otras distribuciones. Se calcula sin ejecutar operaciones.", "",
  "Los porcentajes mostrados se redondean a seis decimales; los importes del plan se conservan. Una compra tras una caída es consecuencia del objetivo fijo y de los supuestos del ejercicio, no una evaluación del riesgo de ese activo.", "",
  "Regeneración explícita: `npm run snapshots`. Las pruebas comparan estos archivos con la ejecución y un oráculo BigInt; `npm test` no actualiza los snapshots.", ""];
for (const report of reports) {
  lines.push(`## ${report.title}`, "", report.explanation, "", `Objetivos: ${report.positions.map(p => `${p.symbol} ${p.targetPercentage}%`).join(", ")}.`, "",
    `Valor total: **${report.baseline.plan.totalValue} → ${report.plan.totalValue}**.`, "",
    "| Acción | Precio inicial → nuevo | Cantidad conservada | Valor nuevo | Peso nuevo | Objetivo | Desviación (pp) |",
    "| --- | --- | ---: | ---: | ---: | ---: | ---: |");
  for (const p of report.positions) lines.push(`| ${p.symbol} | ${report.baseline.prices[p.symbol]} → ${p.price} | ${p.shares} | ${p.currentValue} | ${p.currentPercentage}% | ${p.targetPercentage}% | ${p.driftPercentagePoints} |`);
  lines.push("", "| Acción | Decisión | Importe | Cantidad estimada | Valor objetivo tras el plan |",
    "| --- | --- | ---: | ---: | ---: |");
  for (const t of report.plan.trades) lines.push(`| ${t.symbol} | ${t.side} | ${t.notional} | ${t.estimatedShares} | ${t.targetValue} |`);
  if (!report.plan.trades.length) {
    for (const position of report.positions) {
      lines.push(`| ${position.symbol} | Mantener | 0 | 0 | ${position.targetValue} |`);
    }
  }
  lines.push("", `[Snapshot JSON completo](snapshots/${report.id}.json)`, "");
}
writeFileSync(new URL("../docs/SNAPSHOTS.md", import.meta.url), lines.join("\n") + "\n");
console.log(`Wrote ${reports.length} JSON snapshots and docs/SNAPSHOTS.md. Review them before accepting a baseline.`);
