import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtempSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {allocationProgress,proportionalAllocation} from '../web/allocation.mjs';
import {WorkspaceService} from '../src/workspace-service.ts';
const pair=(a:string,b:string)=>[{symbol:'AAA',percentage:a},{symbol:'BBB',percentage:b}];
test('proportional balancing fills a missing percentage using current weights',()=>{
 assert.deepEqual(proportionalAllocation(pair('20','30')),pair('40','60'));
 assert.equal(allocationProgress(pair('20','30')).remaining,'50');
});
test('proportional balancing reduces excess including individual weights over 100',()=>{
 assert.deepEqual(proportionalAllocation(pair('60','90')),pair('40','60'));
 assert.deepEqual(proportionalAllocation(pair('120','80')),pair('60','40'));
 assert.equal(allocationProgress(pair('120','80')).assigned,'200');assert.equal(allocationProgress(pair('120','80')).excess,'100');assert.equal(allocationProgress(pair('120','80')).valid,false);
});
test('proportional balancing retains zero weights and handles the smallest decimal weights',()=>{
 assert.deepEqual(proportionalAllocation([...pair('0.00000001','0.00000001'),{symbol:'CCC',percentage:'0'}]),[...pair('50','50'),{symbol:'CCC',percentage:'0'}]);
});
test('proportional balancing resolves rounding ties by symbol and totals exactly 100',()=>{
 const rows=['CCC','AAA','BBB'].map(symbol=>({symbol,percentage:'1'}));const result=proportionalAllocation(rows);
 assert.deepEqual(result.map(r=>r.percentage),['33.33333333','33.33333334','33.33333333']);assert.equal(allocationProgress(result).assigned,'100');
 const reversed=proportionalAllocation([...rows].reverse());for(const r of result)assert.equal(reversed.find(x=>x.symbol===r.symbol)!.percentage,r.percentage);
});
test('proportional balancing rejects zero totals invalid values empty selections and duplicates',()=>{
 assert.throws(()=>proportionalAllocation([]));assert.throws(()=>proportionalAllocation(pair('0','0')),/mayor que cero/);
 for(const v of ['','-1','NaN','Infinity','1e2','00','0.000000001','1000000000000'])assert.throws(()=>proportionalAllocation(pair(v,'10')));
 assert.throws(()=>proportionalAllocation([{symbol:'AAA',percentage:'20'},{symbol:'AAA',percentage:'30'}]),/duplicados/);
});
test('proportional balancing leaves input untouched and preserves already complete allocations',()=>{
 const rows=[{symbol:'AAA',percentage:'25'},{symbol:'BBB',percentage:'35'},{symbol:'CCC',percentage:'15'},{symbol:'DDD',percentage:'25'}],before=structuredClone(rows);
 const result=proportionalAllocation(rows);assert.deepEqual(result,before);assert.deepEqual(rows,before);assert.notEqual(result,rows);
});
test('independent bounds verify 100 normalized weight sets sum exactly 100 with sub-unit rounding error',()=>{
 const units=(s:string)=>{const[a,b='']=s.split('.');return BigInt(a!)*100000000n+BigInt(b.padEnd(8,'0'));};
 for(let n=1;n<=100;n++){
  const rows=Array.from({length:n%10+1},(_,i)=>({symbol:`S${i}`,percentage:String((n*37+i*19)%500+(i===0?1:0))}));const sum=rows.reduce((s,r)=>s+BigInt(r.percentage),0n);const result=proportionalAllocation(rows);
  assert.equal(result.reduce((s,r)=>s+units(r.percentage),0n),10000000000n);
  for(let i=0;i<rows.length;i++){const deviation=units(result[i]!.percentage)*sum-BigInt(rows[i]!.percentage)*10000000000n;assert((deviation<0n?-deviation:deviation)<sum);}
 }
});
test('balancing after target removal uses edited weights and waits for explicit confirmed persistence',()=>{
 const path=mkdtempSync(join(tmpdir(),'fintual-normalize-'));const s=new WorkspaceService(path);const before=s.state();
 const allocations=proportionalAllocation([{symbol:'AAPL',percentage:'40'},{symbol:'MSFT',percentage:'40'},{symbol:'AMZN',percentage:'40'}]);
 // UI sends resolved draft weights as manual, instead of recomputing from saved weights.
 const input={revision:0,id:'legacy',allocations,redistribution:'manual' as const};
 const preview=s.preview(input);assert.deepEqual(preview.portfolio.allocations,allocations);assert.deepEqual(preview.portfolio.positions,before.portfolios[0]!.positions);assert.equal(readdirSync(path).length,0);
 assert.throws(()=>s.save(input),/Confirma/);const saved=s.save({...input,confirmed:true});assert.deepEqual(saved.portfolios[0]!.allocations,allocations);assert.deepEqual(saved.portfolios[0]!.positions,before.portfolios[0]!.positions);
 assert.deepEqual(new WorkspaceService(path).state().portfolios[0]!.allocations,allocations);
});
