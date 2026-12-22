import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtempSync,writeFileSync,readFileSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {WorkspaceService} from '../src/workspace-service.ts';
import {detailsError} from '../web/presentation.mjs';

function migrated(){
 const directory=mkdtempSync(join(tmpdir(),'fintual-adjustment-'));
 writeFileSync(join(directory,'portfolio-1-aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa.json'),JSON.stringify({
  revision:1,positions:[{symbol:'AAPL',price:'1.00000001',shares:'1.00000001'}],allocations:[{symbol:'AAPL',percentage:'100'}]
 }));
 return{directory,service:new WorkspaceService(directory)};
}

test('adjustment accepts exact migrated readonly funds and persists them without rounding',()=>{
 const {directory,service}=migrated();const before=service.state().portfolios[0]!;
 // Multiplying two valid eight-decimal inputs produces this exact sixteen-decimal value.
 assert.equal(before.initialFunds,'1.0000000200000001');
 assert.equal(detailsError('Historical portfolio',before.initialFunds,'adjust'),'');
 const input={revision:0,id:before.id,name:'Historical portfolio',funds:before.initialFunds,allocations:before.allocations};
 const preview=service.preview(input);assert.equal(preview.portfolio.initialFunds,before.initialFunds);
 const saved=service.save({...input,confirmed:true});const after=saved.portfolios[0]!;
 assert.equal(after.name,'Historical portfolio');assert.equal(after.initialFunds,before.initialFunds);
 assert.equal(after.totalValue,before.totalValue);assert.equal(after.cash,before.cash);assert.deepEqual(after.positions,before.positions);
 const file=readdirSync(directory).find(name=>name.startsWith('workspace-'))!;
 const stored=JSON.parse(readFileSync(join(directory,file),'utf8'));
 assert.equal(stored.portfolios[0].initialFunds,'1.0000000200000001');
 assert.deepEqual(new WorkspaceService(directory).state().portfolios[0],after);
});

test('creation still rejects historical precision as a new deposit and other invalid funds',()=>{
 for(const funds of ['1.0000000200000001','0','-1','NaN','1e3','1.000000001'])assert.notEqual(detailsError('New',funds,'create'),'');
 assert.equal(detailsError('New','1000.12345678','create'),'');assert.equal(detailsError('','','create'),'');
 const {service}=migrated();assert.throws(()=>service.preview({revision:0,name:'New',funds:'1.0000000200000001',allocations:[{symbol:'AAPL',percentage:'100'}]}),/plain decimal/);
});

test('adjustment still validates the name and the server rejects changed historical funds without writing',()=>{
 const {directory,service}=migrated();const before=service.state();const account=before.portfolios[0]!;
 assert.notEqual(detailsError('X'.repeat(81),account.initialFunds,'adjust'),'');
 const files=readdirSync(directory);
 assert.throws(()=>service.save({revision:0,id:account.id,name:account.name,funds:'1',allocations:account.allocations,confirmed:true}),/no se editan/);
 assert.deepEqual(service.state().portfolios,before.portfolios);assert.deepEqual(readdirSync(directory),files);
});
