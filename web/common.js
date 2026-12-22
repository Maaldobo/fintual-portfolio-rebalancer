import {pieData} from '/presentation.mjs';
export const colors=['#385fca','#8253b8','#d99d28','#229a86','#bd5f80','#6479a5','#487c4d','#af6b27','#5b9cbd','#8c6f58'];
export const money=value=>new Intl.NumberFormat('es-MX',{maximumFractionDigits:4}).format(Number(value));
export async function api(path,data){const r=await fetch(path,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{});const body=await r.json();if(!r.ok)throw Error(body.error);return body;}
export function el(tag,text,className){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(className)n.className=className;return n;}
export function pie(container,entries,catalog){container.replaceChildren();const ring=el('div',undefined,'pie');const legend=el('ul');let at=0;const parts=[];const labels=[];
 for(const entry of pieData(entries)){const weight=entry.percentage;const i=catalog.findIndex(q=>q.symbol===entry.symbol);const color=i<0?'#8c95a6':colors[i%colors.length];parts.push(`${color} ${at}% ${at+weight}%`);at+=weight;if(!entry.showLabel)continue;const li=el('li');const dot=el('span',undefined,'dot');dot.style.background=color;const label=`${entry.symbol} · ${entry.display}%`;li.append(dot,document.createTextNode(label));legend.append(li);labels.push(label);}
 ring.style.background=parts.length?`conic-gradient(${parts.join(',')})`:'#e4e9f2';ring.setAttribute('role','img');ring.setAttribute('aria-label',labels.join(', ')||'Sin distribución');container.className='pie-wrap';container.append(ring,legend);
}

export function activeFlow(root,flow){
 const main=root.closest('main');
 if(flow){root.dataset.flow=flow;main.dataset.workflow=flow;}else{delete root.dataset.flow;delete main.dataset.workflow;}
 main.querySelector('#new-portfolio').disabled=!!flow;
}
