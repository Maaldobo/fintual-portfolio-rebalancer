// Display validation uses integer units; financial calculations remain on the server.
const SCALE=100000000n,TOTAL=10000000000n;
// A draft may exceed 100%; only a complete 100% allocation can be saved.
function parse(v){if(typeof v!=="string"||!/^(?:0|[1-9]\d{0,11})(?:\.\d{1,8})?$/.test(v))throw Error("Corrige los porcentajes inválidos antes de balancear.");const [a,b=""]=v.split('.');return BigInt(a)*SCALE+BigInt(b.padEnd(8,'0'));}
function text(n){const s=n.toString().padStart(9,'0');return(s.slice(0,-8)+'.'+s.slice(-8)).replace(/0+$/,'').replace(/\.$/,'');}
export function allocationProgress(rows){try{const assigned=rows.reduce((s,r)=>s+parse(r.percentage),0n);return{valid:assigned===TOTAL&&rows.length>0,assigned:text(assigned),remaining:text(assigned<TOTAL?TOTAL-assigned:0n),excess:text(assigned>TOTAL?assigned-TOTAL:0n),invalid:false};}catch{return{valid:false,assigned:"—",remaining:"—",excess:"—",invalid:true};}}

/** Normalize current draft weights, not saved targets. Largest remainders make 100% exact. */
export function proportionalAllocation(rows){
 if(!rows.length)throw Error('Agrega al menos una acción para balancear.');
 if(new Set(rows.map(r=>r.symbol)).size!==rows.length)throw Error('No se permiten símbolos duplicados.');
 const weighted=rows.map(r=>({symbol:r.symbol,weight:parse(r.percentage)}));
 const sum=weighted.reduce((s,r)=>s+r.weight,0n);
 if(sum===0n)throw Error('Asigna al menos un porcentaje mayor que cero para balancear.');
 const next=weighted.map(r=>({...r,value:r.weight*TOTAL/sum,remainder:r.weight*TOTAL%sum}));
 let left=TOTAL-next.reduce((s,r)=>s+r.value,0n);
 const priority=[...next].sort((a,b)=>a.remainder===b.remainder?(a.symbol<b.symbol?-1:a.symbol>b.symbol?1:0):a.remainder>b.remainder?-1:1);
 for(const row of priority){if(left===0n)break;row.value++;left--;}
 return next.map(r=>({symbol:r.symbol,percentage:text(r.value)}));
}
