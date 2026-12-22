import { mkdirSync,readdirSync,readFileSync,writeFileSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { D,nonNegativeDecimal } from "./decimal.ts";
import { Portfolio,Stock } from "./portfolio.ts";
import { marketSeed,quoteUpdate,simulateMarket,INTERVAL_MS } from "./mock-market.ts";
import type { Quote } from "./mock-market.ts";
import { WebService } from "./web-service.ts";
import { simulateExecution } from "./simulated-execution.ts";
import type { ExecutionTrade } from "./simulated-execution.ts";
export interface Target{symbol:string;percentage:string}
export interface Account{id:string;name:string;initialFunds:string;cash:string;positions:{symbol:string;shares:string}[];allocations:Target[];lastRebalance?:{executedAt:number;sourceRevision:number;trades:ExecutionTrade[]}}
export interface Workspace{schema:1;revision:number;market:Quote[];portfolios:Account[];nextSimulationAt:number}
export interface Draft{revision:number;id?:string;name?:string;funds?:string;allocations:Target[];redistribution?:"manual"|"proportional";confirmed?:boolean}
const clone=<T>(x:T):T=>structuredClone(x);
export class WorkspaceService{
 #data:Workspace;#dir:string;#now:()=>number;#random:()=>number;
 constructor(dir:string,options:{now?:()=>number;random?:()=>number}={}){
  this.#dir=dir;this.#now=options.now??Date.now;this.#random=options.random??Math.random;mkdirSync(dir,{recursive:true});
  const files=readdirSync(dir).filter(n=>/^workspace-\d+-[0-9a-f-]+\.json$/.test(n));let saved:Workspace|undefined;
  for(const f of files){const d=JSON.parse(readFileSync(join(dir,f),"utf8")) as Workspace;this.#validate(d);if(!saved||d.revision>saved.revision)saved=d;}
  if(saved)this.#data=saved;
  else{const legacy=new WebService(dir).state();const market=marketSeed();for(const p of legacy.configuration.positions){const q=market.find(q=>q.symbol===p.symbol);if(q)q.price=q.previousPrice=p.price;else throw Error("Símbolo histórico fuera del mercado mock");}
   this.#data={schema:1,revision:0,market,portfolios:[{id:"legacy",name:"Portafolio inicial",initialFunds:legacy.plan.totalValue,cash:legacy.configuration.cash??"0",positions:legacy.configuration.positions.map(({symbol,shares})=>({symbol,shares})),allocations:legacy.configuration.allocations}],nextSimulationAt:this.#now()+INTERVAL_MS};
  }
 }
 #validate(d:Workspace){if(d.schema!==1||!Number.isSafeInteger(d.revision)||d.revision<0||!Number.isFinite(d.nextSimulationAt)||d.market.length!==10||new Set(d.market.map(q=>q.symbol)).size!==10||new Set(d.portfolios.map(p=>p.id)).size!==d.portfolios.length)throw Error("Archivo de espacio inválido");for(const q of d.market)quoteUpdate(q,"price",q.price);for(const p of d.portfolios)this.#core(p,d.market);}
 #core(account:Account,market:readonly Quote[]){const stocks=new Map(market.map(q=>[q.symbol,new Stock(q.symbol,q.price)]));const stock=(s:string)=>{const value=stocks.get(s);if(!value)throw Error(`Símbolo desconocido: ${s}`);return value;};return new Portfolio(account.positions.map(p=>({stock:stock(p.symbol),shares:p.shares})),account.allocations.map(a=>({stock:stock(a.symbol),percentage:a.percentage})),account.cash);}
 #view(account:Account){const core=this.#core(account,this.#data.market);const plan=core.rebalance();const rows=account.positions.map(p=>{const price=this.#data.market.find(q=>q.symbol===p.symbol)!.price;return{...p,price,value:new D(price).times(p.shares).toFixed()};});return{...clone(account),totalValue:plan.totalValue,rows,plan};}
 state(){const portfolios=this.#data.portfolios.map(p=>this.#view(p));const totalValue=portfolios.reduce((sum,p)=>sum.plus(p.totalValue),new D(0)).toFixed();return{revision:this.#data.revision,totalValue,market:clone(this.#data.market),nextSimulationAt:this.#data.nextSimulationAt,serverNow:this.#now(),portfolios};}
 #commit(next:Workspace){next.revision=this.#data.revision+1;this.#validate(next);writeFileSync(join(this.#dir,`workspace-${next.revision}-${randomUUID()}.json`),JSON.stringify(next,null,2)+"\n",{flag:"wx"});this.#data=next;}
 #check(revision:number){if(revision!==this.#data.revision)throw Error("Los datos cambiaron. Revisa la propuesta actualizada antes de guardar.");}
 #prepare(input:Draft):Account{
  this.#check(input.revision);if(!Array.isArray(input.allocations)||!input.allocations.length)throw Error("Selecciona al menos una acción.");
  const existing=input.id?this.#data.portfolios.find(p=>p.id===input.id):undefined;if(input.id&&!existing)throw Error("Portafolio inexistente.");
  let name=(input.name??"").trim();if(!name)name=existing?.name??`Portafolio-${randomUUID().slice(0,6).toUpperCase()}`;if(name.length>80)throw Error("El nombre admite hasta 80 caracteres.");
  const account:Account=existing?clone(existing):{id:randomUUID(),name,initialFunds:(input.funds??"").trim()||String(1000+Math.floor(this.#random()*9001)),cash:"0",positions:[],allocations:[]};account.name=name;
  if(existing&&input.funds?.trim()&&input.funds!==existing.initialFunds)throw Error("Los fondos iniciales no se editan; el monto actual depende de las cotizaciones.");
  let targets=clone(input.allocations);
  // Never silently redistribute an explicitly removed target.
  if(existing){const removed=existing.allocations.filter(a=>!targets.some(b=>b.symbol===a.symbol)).map(a=>a.symbol);
   if(removed.length){if(!input.redistribution)throw Error("Elige cómo repartir el porcentaje liberado al quitar acciones.");
    if(input.redistribution==="proportional"){
     const expanded=clone(existing);expanded.allocations=[...existing.allocations,...targets.filter(t=>!existing.allocations.some(a=>a.symbol===t.symbol)).map(t=>({symbol:t.symbol,percentage:"0"}))];
     const core=this.#core(expanded,this.#data.market);const draft=core.beginRemoval(removed);draft.redistribute({kind:"proportional"});targets=draft.preview().allocations;
    }
   }
  }
  account.allocations=targets;
  if(!existing){const funds=nonNegativeDecimal(account.initialFunds,"Fondos");if(!funds.gt(0))throw Error("Los fondos deben ser mayores que cero.");
   // Validate all symbols and targets before any allocation arithmetic.
   this.#core({...account,positions:[],cash:funds.toFixed()},this.#data.market);
   let spent=new D(0);account.positions=targets.map(t=>{const q=this.#data.market.find(q=>q.symbol===t.symbol)!;const shares=funds.times(t.percentage).div(100).div(q.price).toDecimalPlaces(8,D.ROUND_DOWN);nonNegativeDecimal(shares.toFixed(),"Acciones");spent=spent.plus(shares.times(q.price));return{symbol:t.symbol,shares:shares.toFixed()};});
   account.cash=funds.minus(spent).toFixed();
  }
  this.#core(account,this.#data.market);return account;
 }
 preview(input:Draft){return{revision:this.#data.revision,portfolio:this.#view(this.#prepare(input))};}
 previewExecution(input:{revision:number;id:string}){
  this.#check(input.revision);const account=this.#data.portfolios.find(p=>p.id===input.id);if(!account)throw Error("Portafolio inexistente.");
  const before=this.#view(account);const execution=simulateExecution(account,this.#data.market,before.plan);
  const after=this.#view({...account,positions:execution.positions,cash:execution.cash});
  return{revision:this.#data.revision,id:account.id,before,after,trades:execution.trades};
 }
 executeRebalance(input:{revision:number;id:string;confirmed?:boolean}){
  if(input.confirmed!==true)throw Error("Confirma la ejecución simulada.");
  // Re-derive server-side from the reviewed revision: never trust client-supplied fills.
  const proposal=this.previewExecution(input);if(!proposal.trades.length)throw Error("No hay operaciones ejecutables con la precisión de ocho decimales.");
  const next=clone(this.#data);const account=next.portfolios.find(p=>p.id===input.id)!;
  account.positions=proposal.after.positions;account.cash=proposal.after.cash;
  account.lastRebalance={executedAt:this.#now(),sourceRevision:input.revision,trades:proposal.trades};
  this.#commit(next);return this.state();
 }
 save(input:Draft){if(input.confirmed!==true)throw Error("Confirma el guardado.");const account=this.#prepare(input);const next=clone(this.#data);const i=next.portfolios.findIndex(p=>p.id===account.id);if(i<0)next.portfolios.push(account);else next.portfolios[i]=account;this.#commit(next);return this.state();}
 editQuote(input:{revision:number;symbol:string;kind:"price"|"percent";value:string}){this.#check(input.revision);if(!["price","percent"].includes(input.kind))throw Error("Edición de precio inválida");const next=clone(this.#data);const i=next.market.findIndex(q=>q.symbol===input.symbol);if(i<0)throw Error("Símbolo desconocido");next.market[i]=quoteUpdate(next.market[i]!,input.kind,input.value);this.#commit(next);return this.state();}
 simulate(revision:number){this.#check(revision);const next=clone(this.#data);next.market=simulateMarket(next.market,this.#random);next.nextSimulationAt=this.#now()+INTERVAL_MS;this.#commit(next);return this.state();}
 tick(){if(this.#now()<this.#data.nextSimulationAt)return false;this.simulate(this.#data.revision);return true;}
}
