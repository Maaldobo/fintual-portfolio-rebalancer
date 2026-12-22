import assert from "node:assert/strict";
import { test } from "node:test";
import { Portfolio, Stock } from "../src/portfolio.ts";
import { removalFlow } from "../src/removal-flow.ts";
function fixture(weights=["25","35","15","25"]) {
  const stocks=["AAPL","MSFT","NVDA","AMZN"].map(s=>new Stock(s,"100"));
  const positions=stocks.map(stock=>({stock,shares:"1"}));
  const targets=stocks.map((stock,i)=>({stock,percentage:weights[i]!}));
  return { stocks,positions,targets,portfolio:new Portfolio(positions,targets) };
}
test("removal cannot save before choosing redistribution",()=>{
  const {portfolio}=fixture();const before=portfolio.rebalance();const d=portfolio.beginRemoval(["NVDA"]);
  assert.equal(d.preview().freedPercentage,"15");assert.equal(d.preview().ready,false);
  assert.throws(()=>d.commit(true),/redistribute/);assert.deepEqual(portfolio.rebalance(),before);
});
test("proportional redistribution preserves all capital and sells the removed target",()=>{
  const {portfolio}=fixture();const d=portfolio.beginRemoval(["NVDA"]);d.redistribute({kind:"proportional"});
  assert.deepEqual(d.preview().allocations.map(a=>a.percentage),["29.41176471","41.17647059","29.4117647"]);
  d.commit(true);const p=portfolio.rebalance();assert.equal(p.totalValue,"400");
  assert.equal(p.trades.find(t=>t.symbol==="NVDA")?.notional,"100");
  assert.equal(p.trades.find(t=>t.symbol==="NVDA")?.side,"SELL");
});
test("custom redistribution accepts explicit remaining weights",()=>{
 const {portfolio}=fixture();const d=portfolio.beginRemoval(["NVDA"]);
 d.redistribute({kind:"custom",percentages:{AAPL:"30",MSFT:"40",AMZN:"30"}});d.commit(true);
 assert.deepEqual(portfolio.configuration().allocations.map(a=>a.percentage),["30","40","30"]);
});
test("save requires explicit confirmation even after valid redistribution",()=>{
 const {portfolio}=fixture();const before=portfolio.rebalance();const d=portfolio.beginRemoval(["NVDA"]);d.redistribute({kind:"proportional"});
 assert.throws(()=>d.commit(false),/confirmation/);assert.deepEqual(portfolio.rebalance(),before);
});
test("cancellation discards a resolved draft and prevents later saves",()=>{
 const {portfolio}=fixture();const before=portfolio.rebalance();const d=portfolio.beginRemoval(["NVDA"]);d.redistribute({kind:"proportional"});d.cancel();
 assert.throws(()=>d.commit(true),/closed/);assert.deepEqual(portfolio.rebalance(),before);
});
test("invalid custom weights block saving and preserve active allocation",()=>{
 const {portfolio}=fixture();const before=portfolio.rebalance();
 for(const percentages of [{AAPL:"30",MSFT:"40",AMZN:"29"},{AAPL:"-1",MSFT:"51",AMZN:"50"},{AAPL:"101",MSFT:"0",AMZN:"0"},{AAPL:"50",MSFT:"50"},{AAPL:"30",MSFT:"40",AMZN:"30",NVDA:"0"}]) {
 const d=portfolio.beginRemoval(["NVDA"]);assert.throws(()=>d.redistribute({kind:"custom",percentages}));assert.throws(()=>d.commit(true));assert.deepEqual(portfolio.rebalance(),before);
 }
});
test("invalid correction invalidates an earlier resolved proposal",()=>{
 const {portfolio}=fixture();const d=portfolio.beginRemoval(["NVDA"]);d.redistribute({kind:"proportional"});
 assert.throws(()=>d.redistribute({kind:"custom",percentages:{AAPL:"1",MSFT:"1",AMZN:"1"}}));assert.equal(d.preview().ready,false);assert.throws(()=>d.commit(true));
});
test("multiple removals combine released percentages",()=>{
 const {portfolio}=fixture();const d=portfolio.beginRemoval(["NVDA","AMZN"]);assert.equal(d.preview().freedPercentage,"40");
 d.redistribute({kind:"custom",percentages:{AAPL:"40",MSFT:"60"}});d.commit(true);
 assert.equal(portfolio.rebalance().trades.filter(t=>t.side==="SELL"&&["NVDA","AMZN"].includes(t.symbol)).length,2);
});
test("removing a zero-weight target still requires an explicit policy",()=>{
 const {portfolio}=fixture(["25","50","0","25"]);const d=portfolio.beginRemoval(["NVDA"]);assert.equal(d.preview().freedPercentage,"0");assert.throws(()=>d.commit(true));
 d.redistribute({kind:"proportional"});d.commit(true);
});
test("removing all targets or unknown/repeated selections is rejected",()=>{
 const {portfolio}=fixture();for(const symbols of [[],["NOPE"],["NVDA","nvda"],["AAPL","MSFT","NVDA","AMZN"]])assert.throws(()=>portfolio.beginRemoval(symbols));
});
test("zero remaining weights require a custom distribution",()=>{
 const {portfolio}=fixture(["100","0","0","0"]);const d=portfolio.beginRemoval(["AAPL"]);assert.throws(()=>d.redistribute({kind:"proportional"}),/zero/);
 d.redistribute({kind:"custom",percentages:{MSFT:"50",NVDA:"25",AMZN:"25"}});d.commit(true);
});
test("stale drafts cannot overwrite a newer configuration",()=>{
 const {portfolio,positions,targets}=fixture();const d=portfolio.beginRemoval(["NVDA"]);d.redistribute({kind:"proportional"});portfolio.configure(positions,targets);assert.throws(()=>d.commit(true),/Stale/);
});
test("sequential removals use the current redistributed percentages",()=>{
 const {portfolio}=fixture();const a=portfolio.beginRemoval(["NVDA"]);a.redistribute({kind:"custom",percentages:{AAPL:"30",MSFT:"40",AMZN:"30"}});a.commit(true);
 const b=portfolio.beginRemoval(["AMZN"]);assert.equal(b.preview().freedPercentage,"30");b.redistribute({kind:"custom",percentages:{AAPL:"45",MSFT:"55"}});b.commit(true);
 assert.deepEqual(portfolio.configuration().allocations.map(a=>a.percentage),["45","55"]);
});
test("a single remaining target gets 100 percent",()=>{
 const {portfolio}=fixture();const d=portfolio.beginRemoval(["AAPL","NVDA","AMZN"]);d.redistribute({kind:"proportional"});d.commit(true);assert.equal(portfolio.configuration().allocations[0]!.percentage,"100");
});
async function scripted(answers:string[]) { const {portfolio}=fixture();const before=portfolio.rebalance();const questions:string[]=[];const saved=await removalFlow(portfolio,async q=>{questions.push(q);assert(answers.length);return answers.shift()!;});assert.equal(answers.length,0);return{portfolio,before,questions,saved}; }
test("interactive removal asks before removing, redistributing and saving",async()=>{
 const r=await scripted(["NVDA","si","manual","30","40","30","si"]);assert(r.saved);assert(r.questions[1]!.includes("Confirmas quitar"));assert(r.questions[2]!.includes("15 puntos"));assert(r.questions.at(-1)!.includes("Guardar"));assert.equal(r.portfolio.configuration().allocations.length,3);
});
test("interactive cancellation before removal leaves everything unchanged",async()=>{
 const r=await scripted(["NVDA","no"]);assert(!r.saved);assert.deepEqual(r.portfolio.rebalance(),r.before);
});
test("interactive cancellation after redistribution leaves everything unchanged",async()=>{
 const r=await scripted(["NVDA","si","proporcional","no"]);assert(!r.saved);assert.deepEqual(r.portfolio.rebalance(),r.before);
});
test("interactive invalid weights prompt correction before saving",async()=>{
 const r=await scripted(["NVDA","si","manual","1","1","1","","manual","30","40","30","si"]);assert(r.saved);assert(r.questions.some(q=>q.includes("No se puede guardar")));
});

test("failed persistence restores the previous configuration",async()=>{
 const {portfolio}=fixture();const before=portfolio.rebalance();const answers=["NVDA","si","proporcional","si"];
 await assert.rejects(removalFlow(portfolio,async()=>answers.shift()!,async()=>{throw new Error("File exists");}),/File exists/);
 assert.deepEqual(portfolio.rebalance(),before);
});
test("persistence receives remaining targets and all still-owned positions",async()=>{
 const {portfolio}=fixture();const answers=["NVDA","si","manual","30","40","30","si"];let saved:any;
 assert(await removalFlow(portfolio,async()=>answers.shift()!,async data=>{saved=data;}));
 assert.equal(saved.positions.length,4);assert.equal(saved.allocations.length,3);assert(!saved.allocations.some((a:any)=>a.symbol==="NVDA"));
});
