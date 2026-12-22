import assert from 'node:assert/strict';
import {test} from 'node:test';
import {pieData,detailsError} from '../web/presentation.mjs';
test('cash rounding to zero is excluded from labels without changing the denominator or input',()=>{
 const entries=[{symbol:'AAPL',value:'100'},{symbol:'Saldo',value:'0.00000039265941467'}];const copy=structuredClone(entries);const data=pieData(entries);
 assert.equal(data[1]!.showLabel,false);assert.equal(data[1]!.display,'0.00');assert(data[1]!.percentage>0);assert(data[0]!.percentage<100);
 assert(Math.abs(data.reduce((s,r)=>s+r.percentage,0)-100)<1e-12);assert.deepEqual(entries,copy);
});
test('cash with a visible percentage and all-cash portfolios retain their labels',()=>{
 assert.equal(pieData([{symbol:'AAPL',value:'9999'},{symbol:'Saldo',value:'1'}])[1]!.showLabel,true);
 assert.deepEqual(pieData([{symbol:'Saldo',value:'100'}]),[{symbol:'Saldo',percentage:100,display:'100.00',showLabel:true}]);
});
test('only cash labels are suppressed at zero display precision, selected stocks remain labelled',()=>{
 const data=pieData([{symbol:'AAPL',value:'100'},{symbol:'NVDA',value:'0.00000001'}]);assert.equal(data[1]!.display,'0.00');assert.equal(data[1]!.showLabel,true);
});
test('zero or negative cash never produces a negative zero percentage label',()=>{
 assert.deepEqual(pieData([{symbol:'Saldo',value:'-0.000000001'},{symbol:'AAPL',value:'100'}]).map(r=>r.symbol),['AAPL']);
 assert.deepEqual(pieData([{symbol:'Saldo',value:'0'}]),[]);
});
test('details step accepts blank automatic defaults but blocks malformed funds independently of distribution',()=>{
 for(const value of ['','0.00000001','1000','1500.25',' 1500 '])assert.equal(detailsError('Prueba',value),'');
 for(const value of ['0','0.00000000','-1','1e3','NaN','Infinity','1,000','1.000000001','1000000000000'])assert.notEqual(detailsError('Prueba',value),'');
 assert.notEqual(detailsError('X'.repeat(81),'1000'),'');
});
