import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { Portfolio, Stock } from "./portfolio.ts";
import { D } from "./decimal.ts";
import { isCounter, isRecord, latestSnapshot } from "./snapshot-store.ts";
import type { Redistribution } from "./removal.ts";
export interface Document { revision:number; cash?:string; positions:{symbol:string;shares:string;price:string}[];allocations:{symbol:string;percentage:string}[] }
export interface Change { revision:number;removed:string[];policy:Redistribution;confirmed?:boolean }
export function decode(data:Document):Portfolio {
 const stocks=new Map(data.positions.map(p=>[p.symbol,new Stock(p.symbol,p.price)]));
 for(const a of data.allocations)if(!stocks.has(a.symbol))throw Error("Missing quote for target");
 return new Portfolio(data.positions.map(p=>({stock:stocks.get(p.symbol)!,shares:p.shares})),data.allocations.map(a=>({stock:stocks.get(a.symbol)!,percentage:a.percentage})),data.cash??"0");
}
export function encode(p:Portfolio,revision:number):Document {
 const {cash,positions,allocations}=p.snapshot();
 return {revision,...(cash==="0"?{}:{cash}),positions,allocations};
}
export function seed():Document{return {revision:0,positions:[{symbol:"AAPL",price:"200",shares:"3"},{symbol:"MSFT",price:"400",shares:"1"},{symbol:"NVDA",price:"100",shares:"2"},{symbol:"AMZN",price:"150",shares:"2"}],allocations:[{symbol:"AAPL",percentage:"25"},{symbol:"MSFT",percentage:"35"},{symbol:"NVDA",percentage:"15"},{symbol:"AMZN",percentage:"25"}]};}
function validateDocument(value: unknown): asserts value is Document {
  if (!isRecord(value) || !isCounter(value.revision) || value.revision < 1 ||
      !Array.isArray(value.positions) || !Array.isArray(value.allocations) ||
      (value.cash !== undefined && typeof value.cash !== "string")) {
    throw Error("Invalid portfolio document");
  }
  decode({
    revision: value.revision, positions: value.positions, allocations: value.allocations,
    ...(value.cash === undefined ? {} : { cash: value.cash }),
  });
}

export class WebService {
 #portfolio:Portfolio;#revision:number;#directory:string;#lastFile:string|null=null;
 constructor(directory:string){
  this.#directory=directory;mkdirSync(directory,{recursive:true});
  const saved = latestSnapshot(directory, "portfolio", validateDocument);
  const data = saved?.data ?? seed();
  this.#lastFile = saved?.file ?? null;
  this.#portfolio=decode(data);this.#revision=data.revision;
 }
 state(){return this.#view(this.#portfolio);}
 #view(portfolio:Portfolio){const configuration=encode(portfolio,this.#revision);const plan=portfolio.rebalance();return{configuration,plan,lastFile:this.#lastFile,rows:configuration.positions.map(p=>({ ...p,currentValue:new D(p.price).times(p.shares).toFixed(),percentage:configuration.allocations.find(a=>a.symbol===p.symbol)?.percentage??"0" }))};}
 #candidate(change:Change){
  if(change.revision!==this.#revision)throw Error("La configuración cambió. Recarga antes de guardar.");
  if(!Array.isArray(change.removed)||!change.removed.every(s=>typeof s==="string"))throw Error("Selecciona símbolos válidos.");
  if(!change.policy||!["custom","proportional"].includes(change.policy.kind))throw Error("Selecciona cómo repartir el porcentaje.");
  const candidate=decode(encode(this.#portfolio,this.#revision));const draft=candidate.beginRemoval(change.removed);const freed=draft.preview().freedPercentage;draft.redistribute(change.policy);draft.commit(true);return{candidate,freed};
 }
 preview(change:Change){const {candidate,freed}=this.#candidate(change);return{...this.#view(candidate),freedPercentage:freed};}
 save(change:Change){
  if(change.confirmed!==true)throw Error("Confirma el guardado.");
  const {candidate}=this.#candidate(change);const next=this.#revision+1;const file=`portfolio-${next}-${randomUUID()}.json`;
  if (!isCounter(next)) throw Error("Invalid stored revision");
  // Synchronous exclusive write succeeds before active state changes. No network orders.
  writeFileSync(join(this.#directory,file),JSON.stringify(encode(candidate,next),null,2)+"\n",{flag:"wx"});
  this.#portfolio=candidate;this.#revision=next;this.#lastFile=file;return this.state();
 }
}
