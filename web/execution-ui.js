import {api,el,money,pie,activeFlow} from '/common.js';
import {LatestPreview} from '/reactivity.mjs';

export function executionUI(root,getState,accept,notify){
 const panel=root.querySelector('#execution-review'),details=panel.querySelector('#execution-details');
 const result=panel.querySelector('#execution-result'),summary=panel.querySelector('#execution-summary');
 const confirm=panel.querySelector('#confirm-execution'),execute=panel.querySelector('#execute-rebalance');
 const refresh=panel.querySelector('#refresh-execution'),cancel=panel.querySelector('#cancel-execution'),error=panel.querySelector('#execution-error');
 const latest=new LatestPreview();let id=null,proposal=null,busy=false,stage=0;
 const valid=()=>!!proposal&&proposal.revision===getState().revision&&proposal.trades.length>0;
 function controls(){
  confirm.disabled=busy||!valid();execute.disabled=busy||!valid()||!confirm.checked||stage!==2;refresh.disabled=busy;cancel.disabled=busy;
  for(const name of ['execution-next-result','execution-next-confirm'])panel.querySelector('#'+name).disabled=busy||!valid();
  for(const name of ['execution-back-operations','execution-back-result'])panel.querySelector('#'+name).disabled=busy;
 }
 function setStage(next){
  stage=next;confirm.checked=false;
  ['operations','result','confirm'].forEach((name,i)=>{panel.querySelector('#execution-'+name+'-step').hidden=i!==stage;});
  for(const step of panel.querySelectorAll('[data-execution-step]')){
   if(Number(step.dataset.executionStep)===stage)step.setAttribute('aria-current','step');else step.removeAttribute('aria-current');
  }controls();
 }
 function close(){latest.invalidate();id=null;proposal=null;panel.hidden=true;confirm.checked=false;if(root.dataset.flow==='execution')activeFlow(root,null);}
 function table(headers,rows){const box=el('div',undefined,'table-scroll'),table=el('table'),head=el('tr');headers.forEach(h=>head.append(el('th',h)));table.append(head);for(const values of rows){const row=el('tr');values.forEach(v=>row.append(el('td',v)));table.append(row);}box.append(table);return box;}
 function show(){details.replaceChildren();result.replaceChildren();summary.replaceChildren();if(!proposal)return;const {before,after,trades}=proposal;
  details.append(el('p',`${before.name} · Revisión ${proposal.revision} · Valor actual: ${money(before.totalValue)} u.m.`));
  if(trades.length)details.append(table(['Acción','Operación','Cantidad','Precio · u.m.','Importe · u.m.'],trades.map(t=>[t.symbol,t.side==='SELL'?'Vender':'Comprar',t.shares,t.price,t.notional])));
  else details.append(el('p','No hay operaciones ejecutables con la precisión de ocho decimales.'));
  const symbols=new Set([...before.positions,...after.positions].map(p=>p.symbol));
  result.append(table(['Acción','Cantidad anterior','Cantidad posterior'],[...symbols].map(s=>[s,before.positions.find(p=>p.symbol===s)?.shares??'0',after.positions.find(p=>p.symbol===s)?.shares??'0'])));
  result.append(el('p',`Saldo anterior: ${before.cash} u.m. · Saldo posterior: ${after.cash} u.m. El saldo conserva el residuo del redondeo.`));
  const chart=el('div');pie(chart,[...after.rows.map(p=>({symbol:p.symbol,value:p.value})),{symbol:'Saldo',value:after.cash}],getState().market);result.append(el('h3','Distribución después de la simulación'),chart);
  summary.append(el('strong',after.name),el('p',`${trades.filter(t=>t.side==='BUY').length} compras y ${trades.filter(t=>t.side==='SELL').length} ventas simuladas.`),el('p',`Valor anterior: ${money(before.totalValue)} u.m. · Valor posterior: ${money(after.totalValue)} u.m.`),el('p',`Saldo posterior: ${after.cash} u.m. · Revisión ${proposal.revision}`),el('p','Al confirmar se actualizarán las tenencias, la tabla, el gráfico y el JSON.'));
 }
 function load(){latest.invalidate();proposal=null;setStage(0);details.replaceChildren(el('p','Calculando compras y ventas…'));result.replaceChildren();summary.replaceChildren();error.textContent='';controls();
  latest.run(()=>api('/api/workspace/rebalance/preview',{id,revision:getState().revision}),value=>{if(value.revision!==getState().revision){error.textContent='Los precios o la configuración cambiaron. Vuelve a calcular y confirmar el plan.';details.replaceChildren();controls();return;}proposal=value;show();controls();},e=>{error.textContent=e.message;details.replaceChildren();controls();});
 }
 function open(accountId){id=accountId;panel.hidden=false;activeFlow(root,'execution');panel.querySelector('#execution-title').textContent='Rebalancear simulado';load();panel.scrollIntoView({behavior:'smooth',block:'start'});}
 panel.querySelector('#execution-next-result').onclick=()=>{if(!busy&&valid())setStage(1);};
 panel.querySelector('#execution-next-confirm').onclick=()=>{if(!busy&&valid())setStage(2);};
 panel.querySelector('#execution-back-operations').onclick=()=>{if(!busy)setStage(0);};
 panel.querySelector('#execution-back-result').onclick=()=>{if(!busy)setStage(1);};
 confirm.onchange=controls;refresh.onclick=load;cancel.onclick=()=>{if(busy)return;close();notify('Rebalanceo cancelado. No se cambiaron tenencias ni JSON.');};
 execute.onclick=async()=>{if(busy||!valid()||!confirm.checked||stage!==2)return;busy=true;controls();
  try{const next=await api('/api/workspace/rebalance/execute',{id,revision:proposal.revision,confirmed:true});close();accept(next);notify('Rebalanceo simulado ejecutado y guardado en JSON. Tenencias, tabla y gráfico actualizados.');}
  catch(e){latest.invalidate();proposal=null;setStage(0);error.textContent=e.message+' Vuelve a calcular y revisar el plan.';}
  finally{busy=false;controls();}
 };
 function render(){if(proposal&&proposal.revision!==getState().revision){latest.invalidate();proposal=null;setStage(0);details.replaceChildren();result.replaceChildren();summary.replaceChildren();error.textContent='Los precios o la configuración cambiaron. Vuelve a calcular y confirmar el plan.';}controls();}
 return{open,close,render};
}
