import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtempSync,readdirSync,readFileSync,rmdirSync,writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
import { WorkspaceService } from "../src/workspace-service.ts";
import { createApp } from "../web/server.ts";
import { Portfolio,Stock } from "../src/portfolio.ts";
import { simulateExecution } from "../src/simulated-execution.ts";
const dir=()=>mkdtempSync(join(tmpdir(),"fintual-execution-"));
function configured(path=dir()){
 const s=new WorkspaceService(path);s.save({revision:0,id:"legacy",allocations:[{symbol:"AAPL",percentage:"30"},{symbol:"MSFT",percentage:"40"},{symbol:"AMZN",percentage:"30"}],redistribution:"manual",confirmed:true});return s;
}
test("execution preview shows actual buys, sells and final holdings without writing or mutating",()=>{
 const path=dir(),s=configured(path),before=s.state(),files=readdirSync(path);
 const p=s.previewExecution({revision:1,id:"legacy"});
 assert.deepEqual(p.trades.map(t=>[t.symbol,t.side,t.shares,t.notional]),[["AAPL","SELL","0.75","150"],["NVDA","SELL","2","200"],["AMZN","BUY","1","150"],["MSFT","BUY","0.5","200"]]);
 assert.deepEqual(p.after.positions,[{symbol:"AAPL",shares:"2.25"},{symbol:"AMZN",shares:"3"},{symbol:"MSFT",shares:"1.5"}]);
 assert.equal(p.after.totalValue,p.before.totalValue);assert.equal(p.after.cash,"0");assert.deepEqual(s.state().portfolios,before.portfolios);assert.deepEqual(readdirSync(path),files);
});
test("confirmed execution persists final holdings, residual cash and receipt and survives restart",()=>{
 const path=dir(),s=configured(path),proposal=s.previewExecution({revision:1,id:"legacy"});
 const result=s.executeRebalance({revision:1,id:"legacy",confirmed:true});const p=result.portfolios[0]!;
 assert.equal(result.revision,2);assert.deepEqual(p.positions,proposal.after.positions);assert.equal(p.totalValue,"1500");assert.equal(p.plan.trades.length,0);
 assert.equal(p.initialFunds,"1500");assert.deepEqual(p.allocations,proposal.before.allocations);assert.deepEqual(p.lastRebalance!.trades,proposal.trades);assert.equal(p.lastRebalance!.sourceRevision,1);
 const file=readdirSync(path).find(n=>n.startsWith('workspace-2-'))!;const json=JSON.parse(readFileSync(join(path,file),'utf8'));
 assert.deepEqual(json.portfolios[0].positions,p.positions);assert.deepEqual(new WorkspaceService(path).state().portfolios,result.portfolios);
});
test("execution requires explicit confirmation and rejects nonexistent portfolio without writes",()=>{
 const path=dir(),s=configured(path),files=readdirSync(path),before=s.state().portfolios;
 assert.throws(()=>s.executeRebalance({revision:1,id:"legacy"}),/Confirma/);
 assert.throws(()=>s.executeRebalance({revision:1,id:"legacy",confirmed:false}),/Confirma/);
 assert.throws(()=>s.previewExecution({revision:1,id:"missing"}),/inexistente/);
 assert.deepEqual(readdirSync(path),files);assert.deepEqual(s.state().portfolios,before);
});
test("price changes invalidate a reviewed execution and require a fresh preview",()=>{
 const s=configured();s.previewExecution({revision:1,id:"legacy"});s.editQuote({revision:1,symbol:"AAPL",kind:"percent",value:"100"});const before=s.state();
 assert.throws(()=>s.executeRebalance({revision:1,id:"legacy",confirmed:true}),/cambiaron/);assert.deepEqual(s.state().portfolios,before.portfolios);
 const next=s.previewExecution({revision:2,id:"legacy"});assert.equal(next.before.totalValue,"2100");assert.equal(next.after.totalValue,"2100");
});
test("allocation edits invalidate execution and the new target is used after reviewing again",()=>{
 const s=configured();s.previewExecution({revision:1,id:"legacy"});s.save({revision:1,id:"legacy",allocations:[{symbol:"MSFT",percentage:"100"}],redistribution:"manual",confirmed:true});
 assert.throws(()=>s.executeRebalance({revision:1,id:"legacy",confirmed:true}),/cambiaron/);
 const next=s.executeRebalance({revision:2,id:"legacy",confirmed:true});assert.deepEqual(next.portfolios[0]!.positions,[{symbol:"MSFT",shares:"3.75"}]);
});
test("duplicate execution and already balanced plans never create another JSON",()=>{
 const path=dir(),s=configured(path);s.executeRebalance({revision:1,id:"legacy",confirmed:true});const files=readdirSync(path);
 assert.throws(()=>s.executeRebalance({revision:1,id:"legacy",confirmed:true}),/cambiaron/);
 assert.throws(()=>s.executeRebalance({revision:2,id:"legacy",confirmed:true}),/No hay operaciones/);assert.deepEqual(readdirSync(path),files);
});
test("failed execution persistence leaves holdings, cash, receipt and revision unchanged",()=>{
 const path=dir(),data=join(path,'data'),s=new WorkspaceService(data);const before=s.state();rmdirSync(data);writeFileSync(data,'occupied');
 assert.throws(()=>s.executeRebalance({revision:0,id:"legacy",confirmed:true}));assert.deepEqual(s.state().portfolios,before.portfolios);assert.equal(s.state().revision,before.revision);
});
test("fractional execution retains exact rounding cash and becomes a no-op at the same prices",()=>{
 const s=configured();s.editQuote({revision:1,symbol:"MSFT",kind:"price",value:"333"});const proposal=s.previewExecution({revision:2,id:"legacy"});
 assert(proposal.after.cash!=="0");const result=s.executeRebalance({revision:2,id:"legacy",confirmed:true});assert.equal(result.portfolios[0]!.totalValue,proposal.before.totalValue);
 assert.equal(s.previewExecution({revision:3,id:"legacy"}).trades.length,0);assert.throws(()=>s.executeRebalance({revision:3,id:"legacy",confirmed:true}),/No hay operaciones/);
});
test("execution buys a new target, sells excluded holdings and preserves other portfolios",()=>{
 const s=configured();s.save({revision:1,name:"Otra",funds:"1000",allocations:[{symbol:"NVDA",percentage:"100"}],confirmed:true});const other=s.state().portfolios[1]!;
 s.save({revision:2,id:"legacy",allocations:[{symbol:"AMD",percentage:"100"}],redistribution:"manual",confirmed:true});
 const next=s.executeRebalance({revision:3,id:"legacy",confirmed:true});assert.deepEqual(next.portfolios[0]!.positions,[{symbol:"AMD",shares:"12.5"}]);assert.deepEqual(next.portfolios[1],other);
});
test("independent fixed-point oracle verifies exact value conservation over 100 execution scenarios",()=>{
 const scaled=(s:string,n:number)=>{const[a,b='']=s.split('.');assert(b.length<=n);return BigInt(a!+b.padEnd(n,'0'));};
 for(let i=1;i<=100;i++){
  const priceA=String(i*17+1),priceB=i%2?'0.00000003':String(i*29+3);const a=new Stock('AAA',priceA),b=new Stock('BBB',priceB);
  const holdings={positions:[{symbol:'AAA',shares:'3.12345678'},{symbol:'BBB',shares:'4.00000001'}],cash:'0.0000000000000001'};
  const core=new Portfolio([{stock:a,shares:holdings.positions[0]!.shares},{stock:b,shares:holdings.positions[1]!.shares}],[{stock:a,percentage:'33.33333333'},{stock:b,percentage:'66.66666667'}],holdings.cash);
  const market=[{symbol:'AAA',price:priceA,previousPrice:priceA,name:'A'},{symbol:'BBB',price:priceB,previousPrice:priceB,name:'B'}];
  const next=simulateExecution(holdings,market,core.rebalance());
  const value=(p:typeof holdings)=>p.positions.reduce((sum,x)=>sum+scaled(x.shares,8)*scaled(market.find(q=>q.symbol===x.symbol)!.price,8),scaled(p.cash,16));
  assert.equal(value(next),value(holdings));assert(scaled(next.cash,16)>=0n);assert(next.positions.every(p=>!p.shares.includes('.')||p.shares.split('.')[1]!.length<=8));
 }
});
test("HTTP review, rejection, confirmed execution and reload use real JSON and ignore injected fills",async t=>{
 const path=dir(),s=configured(path),server=createApp(path);server.listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>server.close());const a=server.address();assert(a&&typeof a!=='string');const base=`http://127.0.0.1:${a.port}`;
 const post=(route:string,body:unknown)=>fetch(base+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 const p=await(await post('/api/workspace/rebalance/preview',{revision:1,id:'legacy'})).json();assert.equal(p.trades.length,4);
 assert.equal((await post('/api/workspace/rebalance/execute',{revision:1,id:'legacy'})).status,400);
 const result=await(await post('/api/workspace/rebalance/execute',{revision:1,id:'legacy',confirmed:true,positions:[],cash:'999999'})).json();assert.deepEqual(result.portfolios[0].positions,p.after.positions);
 const restored=await(await fetch(base+'/api/workspace')).json();assert.deepEqual(restored.portfolios,result.portfolios);assert.equal(new WorkspaceService(path).state().revision,2);
 assert.equal((await fetch(base+'/execution-ui.js')).status,200);assert.equal(s.state().revision,1);
});
