import { mkdtempSync,writeFileSync,readdirSync,readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { WorkspaceService } from "../src/workspace-service.ts";
import { runStressCase,stressCases } from "../examples/execution-stress.ts";
const directory=mkdtempSync(join(tmpdir(),'fintual-stress-snapshots-'));
const service=new WorkspaceService(directory,{now:()=>100000});
const snapshots=stressCases.map((scenario,index)=>{
 const r=runStressCase(service,index);const file=readdirSync(directory).find(n=>n.startsWith(`workspace-${r.executed.revision}-`))!;
 const persisted=JSON.parse(readFileSync(join(directory,file),'utf8'));
 const after=r.executed.portfolios[0]!;
 return{id:scenario.id,name:scenario.name,shocks:scenario.shocks,
  beforePriceChanges:r.previous.portfolios[0]!.totalValue,
  beforeExecution:r.reviewed.before.totalValue,afterExecution:after.totalValue,
  conserved:r.reviewed.before.totalValue===after.totalValue,allocations:after.allocations,
  trades:r.reviewed.trades,positions:after.positions,cash:after.cash,rows:after.rows,
  persisted};
});
writeFileSync(new URL('../docs/EXECUTION_STRESS_SNAPSHOTS.json',import.meta.url),JSON.stringify({synthetic:true,clock:100000,snapshots},null,2)+'\n');
console.log(JSON.stringify(snapshots.map(({id,beforePriceChanges,beforeExecution,afterExecution,cash})=>({id,beforePriceChanges,beforeExecution,afterExecution,cash})),null,2));
