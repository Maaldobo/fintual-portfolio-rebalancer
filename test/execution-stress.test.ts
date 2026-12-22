import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtempSync,readdirSync,readFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { WorkspaceService } from "../src/workspace-service.ts";
import { runStressCase,stressCases } from "../examples/execution-stress.ts";
import { distributionRows } from "../web/distribution.mjs";
const scaled=(s:string,n:number)=>{const[a,b='']=s.split('.');assert(b.length<=n);return BigInt(a!+b.padEnd(n,'0'));};
type State=ReturnType<WorkspaceService['state']>;
const oracleValue=(p:State['portfolios'][number],state:State)=>p.positions.reduce((sum,x)=>sum+scaled(x.shares,8)*scaled(state.market.find(q=>q.symbol===x.symbol)!.price,8),scaled(p.cash,16));

for(let index=0;index<stressCases.length;index++)test(`stress ${stressCases[index]!.id}: ${stressCases[index]!.name}`,()=>{
 const path=mkdtempSync(join(tmpdir(),'fintual-stress-'));const service=new WorkspaceService(path,{now:()=>100000});
 for(let i=0;i<index;i++)runStressCase(service,i);
 const r=runStressCase(service,index);const before=r.reviewed.before,after=r.executed.portfolios[0]!;
 // Changing targets never changes shares or cash, even when removing held symbols.
 assert.deepEqual(r.configured.portfolios[0]!.positions,r.previous.portfolios[0]!.positions);
 assert.equal(r.configured.portfolios[0]!.cash,r.previous.portfolios[0]!.cash);
 assert.deepEqual(before.positions,r.previous.portfolios[0]!.positions);
 const beforeState={...r.executed,portfolios:[before]};
 const value=oracleValue(before,beforeState);assert.equal(scaled(before.totalValue,16),value);
 assert.equal(oracleValue(after,r.executed),value);assert.equal(scaled(after.totalValue,16),value);
 assert.equal(scaled(r.executed.totalValue,16),value);
 // Independent BigInt floor oracle; no decimal.js or implementation trade algorithm.
 let expectedSpent=0n;const expected=new Map<string,bigint>();
 for(const target of after.allocations){const price=scaled(r.executed.market.find(q=>q.symbol===target.symbol)!.price,8);const qty=value*scaled(target.percentage,8)/(price*10000000000n);expected.set(target.symbol,qty);expectedSpent+=qty*price;}
 for(const p of after.positions)assert.equal(scaled(p.shares,8),expected.get(p.symbol)??0n);
 for(const [symbol,qty] of expected)assert.equal(scaled(after.positions.find(p=>p.symbol===symbol)?.shares??'0',8),qty);
 assert.equal(scaled(after.cash,16),value-expectedSpent);assert(scaled(after.cash,16)>=0n);
 assert.deepEqual(after.positions,r.reviewed.after.positions);assert.equal(after.cash,r.reviewed.after.cash);
 assert.deepEqual(after.lastRebalance!.trades,r.reviewed.trades);
 // Each displayed row is grounded in the persisted quantity and current quote.
 for(const row of after.rows){const expectedValue=scaled(row.shares,8)*scaled(row.price,8);assert.equal(scaled(row.value,16),expectedValue);}
 for(const row of distributionRows(after)){const position=after.rows.find(p=>p.symbol===row.symbol);const v=position?scaled(position.value,16):0n;const percent=Number(v)*100/Number(value);assert(Math.abs(Number(row.currentPercentage)-percent)<=0.005000001);}
 const file=readdirSync(path).find(n=>n.startsWith(`workspace-${r.executed.revision}-`))!;
 const disk=JSON.parse(readFileSync(join(path,file),'utf8'));
 assert.deepEqual(disk.portfolios[0].positions,after.positions);assert.equal(disk.portfolios[0].cash,after.cash);assert.deepEqual(disk.portfolios[0].allocations,after.allocations);assert.deepEqual(disk.market,r.executed.market);
 assert.deepEqual(new WorkspaceService(path,{now:()=>100000}).state().portfolios,r.executed.portfolios);
 const heldBefore=new Set(before.positions.map(p=>p.symbol));
 for(const p of after.positions)if(!heldBefore.has(p.symbol))assert(r.reviewed.trades.some(t=>t.symbol===p.symbol&&t.side==='BUY'));
 for(const p of before.positions)if(!after.allocations.some(t=>t.symbol===p.symbol&&t.percentage!=='0')){assert(!after.positions.some(a=>a.symbol===p.symbol));assert(r.reviewed.trades.some(t=>t.symbol===p.symbol&&t.side==='SELL'&&t.shares===p.shares));}
});
