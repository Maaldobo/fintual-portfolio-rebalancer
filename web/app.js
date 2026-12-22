import {homeUI} from "/home-ui.js";
import {api} from '/common.js';import {marketUI} from '/market-ui.js';import {portfolioUI} from '/portfolio-ui.js';
const $=id=>document.getElementById(id);let state=null,clock=0;
function notify(text,error=false){$('global-status').textContent=text;$('global-status').className=error?'error':'';}
function accept(next){if(state&&next.revision<state.revision)return;const changed=!state||next.revision!==state.revision;state=next;clock=Date.now();$('workspace-revision').textContent=`Revisión ${state.revision}`;market.render();home.render();if(changed)portfolios.render();}
const home=homeUI($("home-overview"),()=>state);
const market=marketUI($('market-module'),()=>state,accept,notify);const portfolios=portfolioUI($('portfolios-module'),()=>state,accept,notify);
function page(view){document.querySelector('main').dataset.view=view;$('home-overview').hidden=view!=='home';$('market-module').hidden=view!=='market';$('portfolios-module').hidden=view==='market';for(const name of ['home','market','portfolios'])$('show-'+name).setAttribute('aria-pressed',String(view===name));}
$('show-home').onclick=()=>page('home');$('home-market-details').onclick=()=>page('market');$('show-market').onclick=()=>page('market');$('show-portfolios').onclick=()=>page('portfolios');$('new-portfolio').onclick=()=>{if(!state)return;page('portfolios');portfolios.open();};
async function refresh(){try{accept(await api('/api/workspace'));}catch(e){notify(e.message,true);}}
setInterval(refresh,5000);setInterval(()=>{if(!state)return;const remaining=Math.max(0,state.nextSimulationAt-state.serverNow-(Date.now()-clock));const seconds=Math.ceil(remaining/1000);$('next-simulation').textContent=`Simulación automática cada 10 min · próxima en ${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;},1000);
refresh();
