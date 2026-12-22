// Presentation only. Keep the exact values in the workspace and JSON.
export function pieData(entries){
 const total=entries.reduce((sum,e)=>sum+Number(e.value),0);
 return entries.filter(e=>Number(e.value)>0).map(e=>{
  const percentage=total>0?Number(e.value)/total*100:0;
  const display=percentage.toFixed(2);
  return{symbol:e.symbol,percentage,display,showLabel:e.symbol!=='Saldo'||display!=='0.00'};
 });
}
export function detailsError(name,funds,mode='create'){
 if(name.trim().length>80)return 'El nombre admite hasta 80 caracteres.';
 // Historical funds are immutable and may be the exact product of two eight-decimal inputs.
 // The server checks that adjustment never changes this stored value.
 if(mode==='adjust')return '';
 const value=funds.trim();if(!value)return '';
 if(!/^(?:0|[1-9]\d{0,11})(?:\.\d{1,8})?$/.test(value)||!/[1-9]/.test(value))return 'Ingresa fondos mayores que cero, con hasta ocho decimales.';
 return '';
}
