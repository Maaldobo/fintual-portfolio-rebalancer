import { writeFile } from "node:fs/promises";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { Portfolio, Stock } from "../src/portfolio.ts";
import { removalFlow } from "../src/removal-flow.ts";

const assets = [new Stock("AAPL","200"),new Stock("MSFT","400"),new Stock("NVDA","100"),new Stock("AMZN","150")];
const portfolio = new Portfolio(assets.map((stock,i)=>({stock,shares:["3","1","2","2"][i]!})),
  assets.map((stock,i)=>({stock,percentage:["25","35","15","25"][i]!})));
const ui = createInterface({ input:stdin,output:stdout });
try {
  console.log("Objetivo inicial: AAPL 25%, MSFT 35%, NVDA 15%, AMZN 25%. Guardar actualiza esta sesión en memoria; no ejecuta órdenes.");
  const path = process.argv[2] ?? "portfolio-config.json";
  console.log(`Archivo nuevo de destino: ${path}. No se sobrescriben archivos existentes.`);
  const saved = await removalFlow(portfolio, q=>ui.question(q), async data=>{ await writeFile(path,JSON.stringify(data,null,2)+"\n",{flag:"wx"}); });
  console.log(saved ? "Configuración guardada en esta sesión." : "Cancelado; configuración original conservada.");
  console.log(JSON.stringify(portfolio.rebalance(),null,2));
} finally { ui.close(); }
