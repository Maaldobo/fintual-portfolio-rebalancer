import {el,money} from '/common.js';
export function homeUI(root,getState){
 return {render(){const state=getState();root.querySelector('#wallet-total').textContent=money(state.totalValue)+' u.m.';root.querySelector('#wallet-count').textContent=`${state.portfolios.length} portafolio${state.portfolios.length===1?'':'s'}`;
 root.querySelector('#market-tiles').replaceChildren(...state.market.map(q=>{const card=el('article',undefined,'market-tile');const top=el('div',undefined,'quote-heading');top.append(el('strong',q.symbol),el('span','MOCK','quote-tag'));const change=(Number(q.price)/Number(q.previousPrice)-1)*100;card.append(top,el('p',money(q.price)+' u.m.','quote-price'),el('p',`${change>=0?'+':''}${change.toFixed(2)}%`,change<0?'quote-change sell':'quote-change buy'));return card;}));}};
}
