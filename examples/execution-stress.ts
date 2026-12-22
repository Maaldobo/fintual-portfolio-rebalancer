import { WorkspaceService } from "../src/workspace-service.ts";
import type { Target } from "../src/workspace-service.ts";
export const stressCases=[
 {id:'S01',name:'Agregar AMD y quitar NVDA; shocks opuestos',allocations:[{symbol:'AAPL',percentage:'30'},{symbol:'MSFT',percentage:'35'},{symbol:'AMZN',percentage:'15'},{symbol:'AMD',percentage:'20'}],redistribution:'manual',shocks:[{symbol:'AAPL',kind:'percent',value:'900'},{symbol:'MSFT',kind:'percent',value:'-99'},{symbol:'AMD',kind:'percent',value:'400'}]},
 {id:'S02',name:'Quitar AMD adquirido y repartir proporcionalmente',allocations:[{symbol:'AAPL',percentage:'30'},{symbol:'MSFT',percentage:'35'},{symbol:'AMZN',percentage:'15'}],redistribution:'proportional',shocks:[{symbol:'AMD',kind:'percent',value:'-99'},{symbol:'AMZN',kind:'percent',value:'900'}]},
 {id:'S03',name:'Agregar NVDA y TSLA con pesos decimales y cotizaciones extremas',allocations:[{symbol:'AAPL',percentage:'20'},{symbol:'MSFT',percentage:'33.33333333'},{symbol:'AMZN',percentage:'26.66666667'},{symbol:'NVDA',percentage:'10'},{symbol:'TSLA',percentage:'10'}],redistribution:'manual',shocks:[{symbol:'MSFT',kind:'percent',value:'1000'},{symbol:'NVDA',kind:'price',value:'0.03'},{symbol:'TSLA',kind:'percent',value:'1000'},{symbol:'AMZN',kind:'percent',value:'-99'}]},
 {id:'S04',name:'Quitar AAPL y revertir shocks con residuo',allocations:[{symbol:'MSFT',percentage:'40'},{symbol:'AMZN',percentage:'30'},{symbol:'NVDA',percentage:'20'},{symbol:'TSLA',percentage:'10'}],redistribution:'manual',shocks:[{symbol:'MSFT',kind:'percent',value:'-99.9'},{symbol:'NVDA',kind:'percent',value:'1000'}]},
] satisfies {id:string;name:string;allocations:Target[];redistribution:'manual'|'proportional';shocks:{symbol:string;kind:'price'|'percent';value:string}[]}[];

/** Replay in an isolated caller-owned directory. Uses actual persistence and execution code. */
export function runStressCase(service:WorkspaceService,index:number){
 const scenario=stressCases[index];if(!scenario)throw Error('Unknown stress case');
 const previous=service.state();
 const configured=service.save({revision:previous.revision,id:'legacy',allocations:scenario.allocations,redistribution:scenario.redistribution,confirmed:true});
 for(const shock of scenario.shocks)service.editQuote({revision:service.state().revision,...shock});
 const reviewed=service.previewExecution({revision:service.state().revision,id:'legacy'});
 const executed=service.executeRebalance({revision:reviewed.revision,id:'legacy',confirmed:true});
 return{scenario,previous,configured,reviewed,executed};
}
