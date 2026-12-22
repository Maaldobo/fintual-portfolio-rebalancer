import assert from "node:assert/strict";
import { test } from "node:test";
import { searchQuotes,debounceSearch } from "../web/quote-search.mjs";
const catalog=[{symbol:'MSFT',name:'Microsoft'},{symbol:'AMD',name:'Advanced Micro Devices'},{symbol:'META',name:'Meta Platforms'},{symbol:'TEST',name:'Compañía Tecnológica'}];
test("stock search matches symbols and company names without case or accents",()=>{
 assert.deepEqual(searchQuotes(catalog,new Set(),' msFt ').map(q=>q.symbol),['MSFT']);
 assert.deepEqual(searchQuotes(catalog,new Set(),'micro').map(q=>q.symbol),['AMD','MSFT']);
 assert.deepEqual(searchQuotes(catalog,new Set(),'COMPANIA tecnologica').map(q=>q.symbol),['TEST']);
});
test("stock search excludes selected symbols and allows removed symbols to return",()=>{
 const selected=new Set(['AMD','MSFT']);assert.deepEqual(searchQuotes(catalog,selected,'micro'),[]);
 selected.delete('AMD');assert.deepEqual(searchQuotes(catalog,selected,'micro').map(q=>q.symbol),['AMD']);
});
test("stock search handles blank and missing results without mutating catalog or selection",()=>{
 const selected=new Set(['META']),before=structuredClone(catalog);for(const q of ['','   ','unknown'])assert.deepEqual(searchQuotes(catalog,selected,q),[]);
 assert.deepEqual(catalog,before);assert.deepEqual([...selected],['META']);
});
test("stock search places an exact symbol before matches by name",()=>{
 const values=[{symbol:'AAA',name:'MSFT Supplier'},{symbol:'MSFT',name:'Microsoft'}];assert.deepEqual(searchQuotes(values,new Set(),'msft').map(q=>q.symbol),['MSFT','AAA']);
});
test("stock search debounce waits 250 ms after the last input and applies only the latest query",t=>{
 t.mock.timers.enable({apis:['setTimeout']});let query='m';const seen:string[]=[];const search=debounceSearch(()=>seen.push(query));
 search.run();t.mock.timers.tick(200);query='msft';search.run();t.mock.timers.tick(249);assert.deepEqual(seen,[]);t.mock.timers.tick(1);assert.deepEqual(seen,['msft']);t.mock.timers.tick(1000);assert.deepEqual(seen,['msft']);
});
test("stock search cancellation suppresses pending results when closing or selecting",t=>{
 t.mock.timers.enable({apis:['setTimeout']});let calls=0;const search=debounceSearch(()=>calls++);search.run();search.cancel();t.mock.timers.tick(1000);assert.equal(calls,0);search.run();t.mock.timers.tick(250);assert.equal(calls,1);
});
