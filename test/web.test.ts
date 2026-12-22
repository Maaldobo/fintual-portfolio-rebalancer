import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtempSync, readdirSync, readFileSync, mkdirSync, writeFileSync, rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
import { WebService } from "../src/web-service.ts";
import { createApp } from "../web/server.ts";
import { LatestPreview } from "../web/reactivity.mjs";
const directory=()=>mkdtempSync(join(tmpdir(),"fintual-web-"));
const manual=(revision=0)=>({revision,removed:["NVDA"],policy:{kind:"custom" as const,percentages:{AAPL:"30",MSFT:"40",AMZN:"30"}},confirmed:true});
test("web preview uses real core without changing active state or files",()=>{
 const dir=directory();const s=new WebService(dir);const before=s.state();const p=s.preview(manual());assert.deepEqual(s.state(),before);assert.equal(readdirSync(dir).length,0);
 assert.deepEqual(p.plan.trades.map(t=>[t.symbol,t.side,t.notional]),[["AAPL","SELL","150"],["AMZN","BUY","150"],["MSFT","BUY","200"],["NVDA","SELL","200"]]);
});
test("web save creates a real JSON and restores the same state after restart",()=>{
 const dir=directory();const s=new WebService(dir);const result=s.save(manual());assert.equal(result.configuration.revision,1);assert(result.lastFile);
 const disk=JSON.parse(readFileSync(join(dir,result.lastFile),"utf8"));assert.deepEqual(disk,result.configuration);assert.equal(disk.positions.length,4);assert.equal(disk.allocations.length,3);
 assert.deepEqual(new WebService(dir).state(),result);
});
test("invalid or unconfirmed saves never write a JSON",()=>{
 const dir=directory();const s=new WebService(dir);assert.throws(()=>s.save({...manual(),confirmed:false}));assert.throws(()=>s.save({...manual(),policy:{kind:"custom",percentages:{AAPL:"1",MSFT:"1",AMZN:"1"}}}));assert.equal(readdirSync(dir).length,0);assert.equal(s.state().configuration.revision,0);
});
test("stale browser revisions cannot overwrite a successful save",()=>{
 const dir=directory();const s=new WebService(dir);s.save(manual());assert.throws(()=>s.save(manual()),/cambió/);assert.equal(readdirSync(dir).length,1);
});
test("failed JSON write does not change active state",()=>{
 const dir=directory();const data=join(dir,"data");const s=new WebService(data);const before=s.state();
 // Remove an empty, test-created directory only, then replace it with a file.
 rmdirSync(data);writeFileSync(data,"occupied",{flag:"wx"});assert.throws(()=>s.save(manual()));assert.deepEqual(s.state(),before);
});
test("latest preview ignores out-of-order responses",async()=>{
 const controller=new LatestPreview();let first!:(v:string)=>void;const results:string[]=[];
 const pending=controller.run(()=>new Promise<string>(resolve=>{first=resolve;}),v=>results.push(v),()=>assert.fail());
 await controller.run(async()=>"new",v=>results.push(v),()=>assert.fail());first("old");await pending;assert.deepEqual(results,["new"]);
});
test("cancelling a preview suppresses its late result and error",async()=>{
 const controller=new LatestPreview();let reject!:(error:Error)=>void;const events:string[]=[];
 const pending=controller.run(()=>new Promise<string>((_,r)=>{reject=r;}),()=>events.push("applied"),()=>events.push("error"));controller.invalidate();reject(Error("obsolete"));await pending;assert.deepEqual(events,[]);
});
test("invalid latest preview is reported instead of reusing an older valid state",async()=>{
 const c=new LatestPreview();const events:string[]=[];await c.run(async()=>{throw Error("invalid");},()=>events.push("valid"),()=>events.push("invalid"));assert.deepEqual(events,["invalid"]);
});
test("HTTP workflow validates, previews, saves and reloads actual JSON",async t=>{
 const dir=directory();const server=createApp(dir);server.listen(0,"127.0.0.1");await once(server,"listening");t.after(()=>server.close());const address=server.address();assert(address&&typeof address!=="string");const base=`http://127.0.0.1:${address.port}`;
 const post=(path:string,data:unknown,origin?:string)=>fetch(base+path,{method:"POST",headers:{"Content-Type":"application/json",...(origin?{Origin:origin}:{})},body:JSON.stringify(data)});
 assert.equal((await fetch(base)).status,200);assert.equal((await fetch(base+"/app.js")).status,200);
 assert.equal((await post("/api/save",manual(),"https://untrusted.example")).status,403);
 assert.equal((await post("/api/preview",{...manual(),policy:{kind:"custom",percentages:{AAPL:"25",MSFT:"35",AMZN:"25"}}})).status,400);
 assert.equal((await post("/api/preview",manual())).status,200);assert.equal(readdirSync(dir).length,0);
 const saved=await(await post("/api/save",manual())).json();assert.equal(saved.configuration.revision,1);
 const current=await(await fetch(base+"/api/state")).json();assert.deepEqual(current,saved);assert.equal(readdirSync(dir).length,1);
});
