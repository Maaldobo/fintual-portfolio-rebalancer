import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtempSync,readdirSync,readFileSync,writeFileSync,rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
import { WorkspaceService } from "../src/workspace-service.ts";
import { marketSeed,simulateMarket,quoteUpdate,INTERVAL_MS } from "../src/mock-market.ts";
import { allocationProgress } from "../web/allocation.mjs";
import { Portfolio,Stock } from "../src/portfolio.ts";
import { decode,encode } from "../src/web-service.ts";
import { createApp } from "../web/server.ts";
import { distributionRows } from "../web/distribution.mjs";
const dir=()=>mkdtempSync(join(tmpdir(),"fintual-workspace-"));
const targets=[{symbol:"AAPL",percentage:"50"},{symbol:"MSFT",percentage:"50"}];
const draft=(revision=0)=>({revision,name:"Prueba",funds:"1000",allocations:targets,confirmed:true});

test("removed targets remain visible at zero beside retained holdings after JSON reload",()=>{
 const path=dir();const s=new WorkspaceService(path);s.save(draft());
 const p=s.state().portfolios.find(p=>p.name==="Prueba")!;
 s.save({...draft(1),id:p.id,allocations:[{symbol:"MSFT",percentage:"100"}],redistribution:"manual"});
 const restored=new WorkspaceService(path).state().portfolios.find(a=>a.id===p.id)!;
 assert.deepEqual(distributionRows(restored),[
  {symbol:"AAPL",currentPercentage:"50.00",targetPercentage:"0"},
  {symbol:"MSFT",currentPercentage:"50.00",targetPercentage:"100"}
 ]);
 assert.equal(restored.plan.trades.find(t=>t.symbol==="AAPL")!.side,"SELL");
 assert.deepEqual(restored.positions,p.positions);
});
test("saved custom targets include symbols not yet held without changing quantities",()=>{
 const s=new WorkspaceService(dir());s.save(draft());const p=s.state().portfolios.find(p=>p.name==="Prueba")!;
 const next=s.save({...draft(1),id:p.id,redistribution:"manual",allocations:[{symbol:"MSFT",percentage:"33.33333333"},{symbol:"AMD",percentage:"66.66666667"}]});
 const updated=next.portfolios.find(a=>a.id===p.id)!;
 assert.deepEqual(distributionRows(updated),[
  {symbol:"AAPL",currentPercentage:"50.00",targetPercentage:"0"},
  {symbol:"MSFT",currentPercentage:"50.00",targetPercentage:"33.33333333"},
  {symbol:"AMD",currentPercentage:"0.00",targetPercentage:"66.66666667"}
 ]);
 assert.deepEqual(updated.positions,p.positions);
 assert.equal(updated.plan.trades.find(t=>t.symbol==="AMD")!.side,"BUY");
});
test("market simulation passes updated quotes through Stock.currentPrice before returning valuations",t=>{
 const s=new WorkspaceService(dir(),{random:()=>.75});const before=s.state();
 const spy=t.mock.method(Stock.prototype,"currentPrice");const next=s.simulate(before.revision);
 for(const q of next.market)assert(spy.mock.calls.some(c=>(c.this as Stock).symbol===q.symbol&&c.arguments[0]===q.price));
 assert.equal(next.portfolios[0]!.totalValue,"1575");
 assert.deepEqual(next.portfolios[0]!.positions,before.portfolios[0]!.positions);
});
test("manual HTTP price shocks return revalued portfolios and targets without waiting for polling",async t=>{
 const server=createApp(dir());server.listen(0,"127.0.0.1");await once(server,"listening");t.after(()=>server.close());
 const a=server.address();assert(a&&typeof a!=="string");const base=`http://127.0.0.1:${a.port}`;
 const post=async(path:string,data:unknown)=>{const response=await fetch(base+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});assert.equal(response.status,200);return response.json();};
 await post("/api/workspace/save",draft());
 const up=await post("/api/market/edit",{revision:1,symbol:"AAPL",kind:"percent",value:"100"});
 assert.equal(up.portfolios.find((p:any)=>p.name==="Prueba").totalValue,"1500");
 const down=await post("/api/market/edit",{revision:2,symbol:"MSFT",kind:"percent",value:"-75"});
 const p=down.portfolios.find((p:any)=>p.name==="Prueba");assert.equal(p.totalValue,"1125");
 assert.deepEqual(distributionRows(p).map(r=>[r.currentPercentage,r.targetPercentage]),[["88.89","50"],["11.11","50"]]);
 assert.equal((await fetch(base+"/distribution.mjs")).status,200);
});

test("market has ten distinct positive mock quotes",()=>{const q=marketSeed();assert.equal(q.length,10);assert.equal(new Set(q.map(q=>q.symbol)).size,10);assert(q.every(q=>Number(q.price)>0));});
test("manual quote edits support price and signed percentage",()=>{const q=marketSeed()[0]!;assert.equal(quoteUpdate(q,"price","300").price,"300");assert.equal(quoteUpdate(q,"percent","+10").price,"220");assert.equal(quoteUpdate(q,"percent","-25").price,"150");assert.equal(q.price,"200");});
test("invalid quote edits are rejected",()=>{const q=marketSeed()[0]!;for(const v of ["0","-1","NaN","Infinity"])assert.throws(()=>quoteUpdate(q,"price",v));for(const v of ["-100","-101","NaN","1001"])assert.throws(()=>quoteUpdate(q,"percent",v));});
test("market simulation produces both rises and falls without mutating source",()=>{let i=0;const q=marketSeed();const next=simulateMarket(q,()=>i++%2===0?0:.9999);assert(Number(next[0]!.price)<Number(q[0]!.price));assert(Number(next[1]!.price)>Number(q[1]!.price));assert.equal(q[0]!.price,"200");});
test("automatic simulation fires at ten minutes, not before",()=>{let now=0;const s=new WorkspaceService(dir(),{now:()=>now,random:()=>.75});const initial=s.state();now=INTERVAL_MS-1;assert.equal(s.tick(),false);assert.equal(s.state().revision,0);now=INTERVAL_MS;assert.equal(s.tick(),true);assert.equal(s.state().revision,1);assert.equal(s.state().nextSimulationAt,INTERVAL_MS*2);assert.equal(s.tick(),false);assert.notEqual(s.state().market[0]!.price,initial.market[0]!.price);});
test("manual simulation resets the next ten-minute deadline",()=>{let now=100;const s=new WorkspaceService(dir(),{now:()=>now,random:()=>.5});now=500;s.simulate(0);assert.equal(s.state().nextSimulationAt,500+INTERVAL_MS);});
test("create portfolio persists name, funds and initial simulated positions",()=>{const path=dir();const s=new WorkspaceService(path);const result=s.save(draft());assert.equal(result.portfolios.length,2);const p=result.portfolios.find(p=>p.name==="Prueba")!;assert.equal(p.initialFunds,"1000");assert.equal(p.totalValue,"1000");assert.equal(p.cash,"0");assert.deepEqual(p.positions,[{symbol:"AAPL",shares:"2.5"},{symbol:"MSFT",shares:"1.25"}]);assert.equal(readdirSync(path).length,1);});
test("blank names and funds generate defaults for review",()=>{const s=new WorkspaceService(dir(),{random:()=>0});const p=s.preview({revision:0,name:"  ",funds:"",allocations:targets});assert.match(p.portfolio.name,/^Portafolio-/);assert.equal(p.portfolio.initialFunds,"1000");assert.equal(s.state().portfolios.length,1);});
test("previewed random defaults can be kept stable when saving",()=>{const s=new WorkspaceService(dir(),{random:()=>.5});const p=s.preview({revision:0,allocations:targets}).portfolio;const next=s.save({...draft(),name:p.name,funds:p.initialFunds});const saved=next.portfolios.find(a=>a.name===p.name)!;assert.equal(saved.initialFunds,p.initialFunds);});
test("blank fields default independently and explicit zero funds are rejected",()=>{const s=new WorkspaceService(dir(),{random:()=>0});assert.equal(s.preview({...draft(),name:"",funds:"2000"}).portfolio.initialFunds,"2000");assert.equal(s.preview({...draft(),name:"Mi cartera",funds:""}).portfolio.name,"Mi cartera");for(const funds of ["0","-1","NaN","  "]){if(funds.trim())assert.throws(()=>s.preview({...draft(),funds}));}});
test("fractional share rounding retains residual cash and all funding",()=>{const s=new WorkspaceService(dir());s.editQuote({revision:0,symbol:"AAPL",kind:"price",value:"333"});const p=s.preview({...draft(1),allocations:[{symbol:"AAPL",percentage:"100"}]}).portfolio;assert.equal(p.positions[0]!.shares,"3.003003");assert.equal(p.cash,"0.000001");assert.equal(p.totalValue,"1000");});
test("core includes cash in total and planned purchases",()=>{const a=new Stock("AAA","10");const p=new Portfolio([{stock:a,shares:"1"}],[{stock:a,percentage:"100"}],"5");assert.equal(p.rebalance().totalValue,"15");assert.equal(p.rebalance().trades[0]!.notional,"5");assert.throws(()=>p.configure([], [{stock:a,percentage:"100"}],"-1"));assert.equal(p.rebalance().totalValue,"15");});
test("new allocations reject incomplete, excessive, duplicate or unknown targets without writing",()=>{const path=dir();const s=new WorkspaceService(path);for(const allocations of [[{symbol:"AAPL",percentage:"90"}],[{symbol:"AAPL",percentage:"101"}],[{symbol:"NOPE",percentage:"100"}],[{symbol:"AAPL",percentage:"50"},{symbol:"AAPL",percentage:"50"}]])assert.throws(()=>s.save({...draft(),allocations}));assert.equal(readdirSync(path).length,0);});
test("a shared market quote revalues every exposed portfolio, preserving shares",()=>{const s=new WorkspaceService(dir());s.save(draft());const before=s.state();const next=s.editQuote({revision:1,symbol:"AAPL",kind:"percent",value:"10"});assert.equal(next.portfolios.find(p=>p.name==="Prueba")!.totalValue,"1050");assert.equal(next.portfolios.find(p=>p.id==="legacy")!.totalValue,"1560");assert.deepEqual(next.portfolios.map(p=>p.positions),before.portfolios.map(p=>p.positions));});
test("multiple portfolios and market changes survive process restart",()=>{const path=dir();const s=new WorkspaceService(path);s.save(draft());s.save({...draft(1),name:"Segundo",funds:"2000"});s.editQuote({revision:2,symbol:"MSFT",kind:"price",value:"500"});const restored=new WorkspaceService(path);assert.deepEqual(restored.state().portfolios,s.state().portfolios);assert.deepEqual(restored.state().market,s.state().market);});
test("legacy saved configuration is imported without deleting legacy JSON",()=>{const path=dir();const legacy={revision:2,positions:[{symbol:"AAPL",price:"200",shares:"1"}],allocations:[{symbol:"AAPL",percentage:"100"}]};const file=join(path,"portfolio-2-aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa.json");writeFileSync(file,JSON.stringify(legacy));const s=new WorkspaceService(path);assert.equal(s.state().portfolios[0]!.totalValue,"200");assert.equal(readFileSync(file,"utf8"),JSON.stringify(legacy));});
test("adjusting existing targets preserves shares and portfolio identity",()=>{const s=new WorkspaceService(dir());s.save(draft());const p=s.state().portfolios.find(p=>p.name==="Prueba")!;const result=s.save({...draft(1),id:p.id,name:"Renombrado",allocations:[{symbol:"AAPL",percentage:"25"},{symbol:"MSFT",percentage:"75"}]});assert.equal(result.portfolios.length,2);const updated=result.portfolios.find(a=>a.id===p.id)!;assert.equal(updated.name,"Renombrado");assert.deepEqual(updated.positions,p.positions);});
test("removing a target requires an explicit percentage redistribution decision",()=>{const s=new WorkspaceService(dir());s.save(draft());const p=s.state().portfolios.find(p=>p.name==="Prueba")!;const input={...draft(1),id:p.id,allocations:[{symbol:"MSFT",percentage:"100"}]};assert.throws(()=>s.save(input),/repartir/);const result=s.save({...input,redistribution:"manual"});assert.equal(result.portfolios.find(a=>a.id===p.id)!.positions.length,2);});
test("proportional target removal uses the core and totals 100 percent",()=>{const s=new WorkspaceService(dir());const preview=s.preview({revision:0,id:"legacy",allocations:[{symbol:"AAPL",percentage:"25"},{symbol:"MSFT",percentage:"35"},{symbol:"AMZN",percentage:"25"}],redistribution:"proportional"});assert.deepEqual(preview.portfolio.allocations.map(a=>a.percentage),["29.41176471","41.17647059","29.4117647"]);});
test("stale proposals after market changes cannot be saved",()=>{const s=new WorkspaceService(dir());s.simulate(0);assert.throws(()=>s.save(draft()),/cambiaron/);});
test("storage failure leaves both portfolios and market unchanged",()=>{const path=dir();const s=new WorkspaceService(path);const before=s.state();rmdirSync(path);writeFileSync(path,"occupied",{flag:"wx"});assert.throws(()=>s.save(draft()));assert.deepEqual(s.state().portfolios,before.portfolios);assert.deepEqual(s.state().market,before.market);});
test("percentage counter distinguishes missing, exact, excess and invalid inputs",()=>{assert.deepEqual(allocationProgress([{percentage:"25"},{percentage:"25"}]),{valid:false,assigned:"50",remaining:"50",excess:"0",invalid:false});assert.equal(allocationProgress([{percentage:"33.33"},{percentage:"33.33"},{percentage:"33.34"}]).valid,true);assert.equal(allocationProgress([{percentage:"70"},{percentage:"40"}]).excess,"10");assert.equal(allocationProgress([{percentage:"-1"}]).invalid,true);assert.equal(allocationProgress([]).valid,false);});
test("new HTTP modules create, simulate, adjust prices and reload the workspace",async t=>{const server=createApp(dir());server.listen(0,"127.0.0.1");await once(server,"listening");t.after(()=>server.close());const a=server.address();assert(a&&typeof a!=="string");const base=`http://127.0.0.1:${a.port}`;const post=(path:string,data:unknown)=>fetch(base+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
 const state=await(await fetch(base+"/api/workspace")).json();assert.equal(state.market.length,10);assert.equal((await post("/api/workspace/save",draft())).status,200);assert.equal((await post("/api/market/simulate",{revision:1})).status,200);assert.equal((await post("/api/market/edit",{revision:2,symbol:"AMD",kind:"price",value:"90"})).status,200);const next=await(await fetch(base+"/api/workspace")).json();assert.equal(next.portfolios.length,2);assert.equal(next.market.find((q:any)=>q.symbol==="AMD").price,"90");
});

test("cash survives legacy serialization and decoding",()=>{const a=new Stock("AAPL","200");const p=new Portfolio([{stock:a,shares:"1"}],[{stock:a,percentage:"100"}],"0.000001");const data=encode(p,1);assert.equal(data.cash,"0.000001");assert.deepEqual(decode(data).rebalance(),p.rebalance());});

test("home total is the sum of current portfolio values rather than initial funding",()=>{const s=new WorkspaceService(dir());assert.equal(s.state().totalValue,"1500");s.save(draft());assert.equal(s.state().totalValue,"2500");const next=s.editQuote({revision:1,symbol:"AAPL",kind:"percent",value:"10"});assert.equal(next.totalValue,"2610");assert.equal(next.portfolios[0]!.totalValue,"1560");assert.equal(next.portfolios[1]!.totalValue,"1050");});
test("home total preserves exact decimal sums and residual cash",()=>{const s=new WorkspaceService(dir());s.save({...draft(),funds:"1000.1"});s.save({...draft(1),name:"Otra",funds:"1000.2"});assert.equal(s.state().totalValue,"3500.3");assert.deepEqual(s.state().portfolios.map(p=>p.totalValue),["1500","1000.1","1000.2"]);});
test("initial home serves total, quote cards and portfolios in requested order",async t=>{const server=createApp(dir());server.listen(0,"127.0.0.1");await once(server,"listening");t.after(()=>server.close());const a=server.address();assert(a&&typeof a!=="string");const base=`http://127.0.0.1:${a.port}`;const html=await(await fetch(base)).text();assert(html.includes('data-view="home"'));assert(html.indexOf('id="wallet-total"')<html.indexOf('id="market-tiles"'));assert(html.indexOf('id="market-tiles"')<html.indexOf('id="portfolios-module"'));assert.equal((await fetch(base+"/home-ui.js")).status,200);});

