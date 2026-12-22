import {detailsError} from '/presentation.mjs';
import {api,el,money,pie,activeFlow} from '/common.js';
import {allocationProgress,proportionalAllocation} from '/allocation.mjs';
import {LatestPreview} from '/reactivity.mjs';
import {distributionRows} from '/distribution.mjs';
import {executionUI} from '/execution-ui.js';
import {searchQuotes,debounceSearch} from '/quote-search.mjs';
export function portfolioUI(root,getState,accept,notify){
 const execution=executionUI(root,getState,accept,notify);
 let draft=null,proposal=null,timer,editing=false,reviewing=false,busy=false,stage='details';const latest=new LatestPreview();const form=root.querySelector('#portfolio-form');
 const name=form.querySelector('#portfolio-name'),funds=form.querySelector('#portfolio-funds'),rows=form.querySelector('#allocation-rows'),method=form.querySelector('#redistribution');
 const confirm=form.querySelector('#confirm-portfolio'),save=form.querySelector('#save-portfolio'),review=form.querySelector('#review-portfolio');
 const balance=form.querySelector('#balance-proportional');
 const search=form.querySelector('#stock-search'),results=form.querySelector('#stock-search-results'),searchStatus=form.querySelector('#stock-search-status');
 const searchDebounce=debounceSearch(renderMatches);
 search.oninput=()=>{results.replaceChildren();searchStatus.textContent=search.value.trim()?'Buscando acciones…':'Escribe un símbolo o nombre para agregar una acción.';searchDebounce.run();};
 function setStage(next){
  stage=next;reviewing=next==='review';confirm.checked=false;
  form.querySelector('#editor-inputs').hidden=reviewing;
  form.querySelector('#portfolio-details-step').hidden=next!=='details';
  form.querySelector('#portfolio-allocation-step').hidden=next!=='allocation';
  form.querySelector('#portfolio-review-step').hidden=!reviewing;
  for(const step of form.querySelectorAll('[data-portfolio-step]')){
   if(step.dataset.portfolioStep===next)step.setAttribute('aria-current','step');else step.removeAttribute('aria-current');
  }
 }
 function renderMatches(){results.replaceChildren();if(!draft)return;const matches=searchQuotes(getState().market,draft.selected,search.value);
  searchStatus.textContent=!search.value.trim()?'Escribe un símbolo o nombre para agregar una acción.':matches.length?`${matches.length} ${matches.length===1?'acción disponible':'acciones disponibles'}`:'Sin coincidencias entre las acciones disponibles. Las seleccionadas ya están en la tabla.';
  for(const quote of matches){const item=el('li');const add=el('button',`Agregar ${quote.symbol} · ${quote.name}`);add.type='button';add.disabled=reviewing||busy;add.onclick=()=>{if(!draft||reviewing||busy||draft.selected.has(quote.symbol))return;draft.selected.add(quote.symbol);draft.weights[quote.symbol]??='0';draft.redistribution=null;searchDebounce.cancel();search.value='';renderRows();renderMatches();changed();};item.append(add);results.append(item);}
 }
 function renderRows(){rows.replaceChildren();for(const quote of getState().market.filter(q=>draft.selected.has(q.symbol))){
  const row=el('tr');row.dataset.row=quote.symbol;const name=el('td');name.append(el('strong',quote.symbol),el('small',quote.name));
  const price=el('td',money(quote.price));price.dataset.price=quote.symbol;const percent=el('td');const input=el('input');input.type='text';input.inputMode='decimal';input.value=draft.weights[quote.symbol]??'0';input.setAttribute('aria-label',`Objetivo ${quote.symbol}`);percent.append(input);
  const action=el('td');const remove=el('button','Quitar');remove.type='button';remove.setAttribute('aria-label',`Quitar ${quote.symbol}`);remove.onclick=()=>{if(reviewing||busy)return;draft.selected.delete(quote.symbol);draft.redistribution=null;renderRows();renderMatches();changed();};action.append(remove);row.append(name,price,percent,action);rows.append(row);
  input.oninput=()=>{draft.weights[quote.symbol]=input.value.trim();changed();};
 }form.querySelector('#selected-empty').hidden=draft.selected.size>0;}
 function selected(){return getState().market.filter(q=>draft.selected.has(q.symbol)).map(q=>({symbol:q.symbol,percentage:draft.weights[q.symbol]??'0'}));}
 function removed(){return draft.original.filter(a=>!draft.selected.has(a.symbol));}
 function currentProposal(){return proposal!==null&&proposal.revision===getState().revision;}
 function progress(){if(!draft)return;const progressBlock=form.querySelector('.distribution-progress'),progressSlot=form.querySelector(reviewing?'#review-progress':'#allocation-progress-slot');if(progressBlock.parentElement!==progressSlot)progressSlot.append(progressBlock);const p=allocationProgress(selected());form.querySelector('#assigned').textContent=p.assigned+'%';form.querySelector('#remaining').textContent=p.remaining+'%';form.querySelector('#excess').textContent=p.excess+'%';form.querySelector('#progress-bar').style.width=(p.invalid?0:Math.min(100,Number(p.assigned)))+'%';
 const missing=removed();form.querySelector('#removed-notice').hidden=!missing.length;form.querySelector('#released').textContent=missing.map(a=>`${a.symbol} ${a.percentage}%`).join(' + ');method.value=draft.redistribution??'';
 const ready=!busy&&currentProposal()&&p.valid;
 review.disabled=reviewing||!ready;
 confirm.disabled=!reviewing||!ready;
 save.disabled=confirm.disabled||!confirm.checked;
 balance.hidden=p.valid||selected().length===0||reviewing;let balanceReason='Ajustar a 100% según los porcentajes actuales.';let canBalance=true;try{proportionalAllocation(selected());}catch(error){canBalance=false;balanceReason=error.message;}balance.disabled=busy||!canBalance;balance.title=balanceReason;form.querySelector('#balance-help').textContent=balance.hidden?'':canBalance?'Ajusta los porcentajes actuales a 100% manteniendo su proporción.':balanceReason;
 for(const controls of rows.querySelectorAll('tr')){controls.querySelector('input[type=text]').disabled=reviewing||busy||draft.redistribution==='proportional';controls.querySelector('button').disabled=reviewing||busy;}
 search.disabled=reviewing||busy;for(const button of results.querySelectorAll('button'))button.disabled=reviewing||busy;
 name.readOnly=reviewing||busy;funds.readOnly=reviewing||busy||!!draft.id;method.disabled=reviewing||busy;for(const id of ['cancel-portfolio','back-to-details','back-to-edit','continue-allocation'])form.querySelector('#'+id).disabled=busy;
 const canDraw=!p.invalid&&Number(p.excess)===0&&selected().length;const entries=canDraw?selected().map(a=>({symbol:a.symbol,value:a.percentage})):[];if(canDraw&&Number(p.remaining)>0)entries.push({symbol:'Por repartir',value:p.remaining});pie(form.querySelector('#draft-pie'),entries,getState().market);
 }
 function body(){return{revision:getState().revision,...(draft.id?{id:draft.id}:{}),name:name.value.trim()||draft.generatedName||'',funds:funds.value.trim()||draft.generatedFunds||'',allocations:selected(),...(draft.redistribution?{redistribution:draft.redistribution==='current-proportional'?'manual':draft.redistribution}:{})};}
 function showPlan(){const box=form.querySelector('#preview-details');box.replaceChildren();if(!proposal)return;const p=proposal.portfolio;box.append(el('p',`${p.name} · Fondos iniciales ${money(p.initialFunds)} u.m. · Valor actual ${money(p.totalValue)} u.m. · Saldo ${p.cash} u.m.`));box.append(el('p','Objetivos: '+p.allocations.map(a=>`${a.symbol} ${a.percentage}%`).join(' · ')));const table=el('table');const head=el('tr');['Acción','Operación','Importe','Valor objetivo'].forEach(s=>head.append(el('th',s)));table.append(head);for(const trade of p.plan.trades){const row=el('tr');[trade.symbol,trade.side==='BUY'?'Comprar':'Vender',trade.notional,trade.targetValue].forEach(s=>row.append(el('td',s)));table.append(row);}if(!p.plan.trades.length)box.append(el('p','La distribución actual ya coincide con el objetivo.'));else{const scroll=el('div',undefined,'table-scroll');scroll.append(table);box.append(scroll);}}
 function invalidate(){latest.invalidate();clearTimeout(timer);proposal=null;setStage(reviewing?'allocation':stage);showPlan();progress();}
 function changed(){
  if(!draft)return;
  // A poll can arrive before the pending save responds. Revoke approval immediately.
  invalidate();
  if(busy){
   form.querySelector('#form-status').textContent='Los datos cambiaron. Esperando la respuesta del guardado…';
   return;
  }
  form.querySelector('#form-error').textContent='';form.querySelector('#form-status').textContent='';const p=allocationProgress(selected());if(removed().length&&!draft.redistribution){form.querySelector('#form-error').textContent='Elige cómo repartir el porcentaje liberado.';return;}
 if(!p.valid && draft.redistribution!=='proportional'){form.querySelector('#form-status').textContent='Completa la distribución hasta 100% para revisar y guardar.';return;}
 if(!selected().length){form.querySelector('#form-error').textContent='Debe quedar al menos una acción.';return;}
 form.querySelector('#form-status').textContent='Calculando con las cotizaciones vigentes…';
 timer=setTimeout(()=>{const input=body();latest.run(()=>api('/api/workspace/preview',input),result=>{if(!draft)return;
 if(result.revision!==input.revision||result.revision!==getState().revision){
  throw Error('Los datos cambiaron. Vuelve a revisar el portafolio.');
 }
 // Store exactly what the user will review, including server-generated defaults.
 const {name:reviewedName,initialFunds,allocations}=result.portfolio;
 proposal={...result,input:{...input,name:reviewedName,funds:initialFunds,allocations}};
 draft.generatedName=result.portfolio.name;draft.generatedFunds=result.portfolio.initialFunds;name.placeholder=`Se usará: ${draft.generatedName}`;funds.placeholder=`Se usarán: ${draft.generatedFunds}`;
 if(draft.redistribution==='proportional'){for(const a of result.portfolio.allocations){draft.weights[a.symbol]=a.percentage;const field=rows.querySelector(`[data-row="${a.symbol}"] input[type=text]`);if(field)field.value=a.percentage;}}
 form.querySelector('#form-status').textContent='Distribución válida: 100%. Revisa antes de confirmar.';showPlan();progress();},error=>{proposal=null;form.querySelector('#form-error').textContent=error.message;form.querySelector('#form-status').textContent='No se guardaron cambios.';progress();});},160);
 }
 function open(id){execution.close();latest.invalidate();clearTimeout(timer);const account=id?getState().portfolios.find(p=>p.id===id):null;draft={id,selected:new Set(account?account.allocations.map(a=>a.symbol):getState().market.slice(0,4).map(a=>a.symbol)),weights:Object.fromEntries(account?account.allocations.map(a=>[a.symbol,a.percentage]):getState().market.map((q,i)=>[q.symbol,i<4?'25':'0'])),original:account?.allocations??[],redistribution:null,generatedName:'',generatedFunds:''};editing=true;busy=false;proposal=null;setStage('details');form.hidden=false;activeFlow(root,'portfolio');form.querySelector('#form-title').textContent=account?'Ajustar portafolio':'Crear nuevo portafolio';name.value=account?.name??'';funds.value=account?.initialFunds??'';name.placeholder='En blanco: nombre aleatorio';funds.placeholder='En blanco: 1,000–10,000 u.m. aleatorias';funds.readOnly=!!account;
 searchDebounce.cancel();search.value='';renderRows();renderMatches();
 method.value='';form.querySelector('#form-error').textContent='';changed();form.scrollIntoView({behavior:'smooth',block:'start'});
 }
 function close(){searchDebounce.cancel();latest.invalidate();clearTimeout(timer);draft=null;proposal=null;editing=false;reviewing=false;form.hidden=true;activeFlow(root,null);notify('Edición cancelada. Los portafolios y archivos guardados permanecen intactos.');}
 function balanceCurrent(){if(!draft||busy||reviewing)return;try{const normalized=proportionalAllocation(selected());for(const a of normalized){draft.weights[a.symbol]=a.percentage;rows.querySelector(`[data-row="${a.symbol}"] input`).value=a.percentage;}draft.redistribution=removed().length?'current-proportional':null;changed();notify('Porcentajes balanceados a 100%. Revisa la propuesta antes de guardar.');}catch(error){form.querySelector('#form-error').textContent=error.message;progress();}}
 balance.onclick=balanceCurrent;method.onchange=()=>{if(method.value==='current-proportional'){balanceCurrent();return;}draft.redistribution=method.value||null;changed();};name.oninput=changed;funds.oninput=changed;confirm.onchange=progress;
 form.querySelector('#cancel-portfolio').onclick=()=>{if(!busy)close();};
 form.querySelector('#continue-allocation').onclick=()=>{
  if(busy)return;const error=detailsError(name.value,funds.value,draft.id?'adjust':'create');form.querySelector('#form-error').textContent=error;
  if(error)return;setStage('allocation');progress();
 };
 form.querySelector('#back-to-details').onclick=()=>{if(busy)return;setStage('details');progress();};
 form.querySelector('#back-to-edit').onclick=()=>{if(busy)return;setStage('allocation');progress();};
 review.onclick=()=>{
  if(busy||reviewing||!currentProposal()||!allocationProgress(selected()).valid)return;
  searchDebounce.cancel();
  form.querySelector('#form-error').textContent='';
  setStage('review');
  progress();
 };
 save.onclick=async()=>{
  if(busy||!reviewing||!confirm.checked)return;
  if(!currentProposal()){changed();return;}
  const input={...proposal.input,confirmed:true};
  busy=true;
  progress();
  let next;
  try{
   next=await api('/api/workspace/save',input);
  }catch(error){
   // Keep the draft, but require a fresh preview and explicit approval on every retry.
   busy=false;
   changed();
   form.querySelector('#form-error').textContent=error.message+' Verifica la cartera antes de volver a confirmar.';
   return;
  }
  busy=false;
  latest.invalidate();
  clearTimeout(timer);
  draft=null;
  proposal=null;
  editing=false;
  form.hidden=true;
  activeFlow(root,null);
  accept(next);
  notify('Portafolio guardado en JSON. Las tarjetas reflejan la configuración vigente.');
 };
 function render(){execution.render();const state=getState();const cards=root.querySelector('#portfolio-cards');cards.replaceChildren();root.querySelector('#portfolio-count').textContent=`${state.portfolios.length} ${state.portfolios.length===1?"activo":"activos"}`;
 for(const account of state.portfolios){const card=el('article',undefined,'portfolio-card');const header=el('div',undefined,'card-heading');header.append(el('h3',account.name));const edit=el('button','Ajustar');edit.onclick=()=>open(account.id);const actions=el('div',undefined,'buttons');const rebalance=el('button','Rebalancear simulado','primary');rebalance.onclick=()=>{if(draft)close();execution.open(account.id);};actions.append(edit,rebalance);header.append(actions);card.append(header,el('p',money(account.totalValue)+' u.m.','amount'),el('p',`Fondos iniciales ${money(account.initialFunds)} · Saldo ${account.cash} u.m.`,'small'));const chart=el('div');pie(chart,[...account.rows.map(p=>({symbol:p.symbol,value:p.value})),{symbol:'Saldo',value:account.cash}],state.market);card.append(el('h4','Distribución actual'),chart);const comparison=el('div',undefined,'target-comparison table-scroll');const table=el('table');table.setAttribute('aria-label',`Distribución actual y objetivo de ${account.name}`);const head=el('tr');['Acción','Cantidad','Actual','Objetivo'].forEach(label=>head.append(el('th',label)));table.append(head);for(const item of distributionRows(account)){const row=el('tr');[item.symbol,account.positions.find(p=>p.symbol===item.symbol)?.shares??'0',item.currentPercentage+'%',item.targetPercentage+'%'].forEach(value=>row.append(el('td',value)));table.append(row);}comparison.append(table);card.append(el('h4','Objetivo guardado'),comparison,el('p','Cambiar el objetivo no ejecuta compras ni ventas. Una tenencia con objetivo 0% permanece hasta ejecutar su venta.','small target-note'));cards.append(card);}
 if(draft){for(const quote of state.market){const cell=rows.querySelector(`[data-price="${quote.symbol}"]`);if(cell)cell.textContent=money(quote.price);}changed();}
 }
 return{render,open,editing:()=>editing};
}
