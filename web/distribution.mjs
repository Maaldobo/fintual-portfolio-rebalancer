// Display-only percentages. Monetary values and trade planning come from the server.
export function distributionRows(account) {
 const targets=new Map(account.allocations.map(a=>[a.symbol,a.percentage]));
 const holdings=new Map(account.rows.map(a=>[a.symbol,a.value]));
 const symbols=new Set([...holdings.keys(),...targets.keys()]);
 const total=Number(account.totalValue);
 return [...symbols].map(symbol=>({
  symbol,
  currentPercentage:total>0?(Number(holdings.get(symbol)??'0')/total*100).toFixed(2):'0.00',
  targetPercentage:targets.get(symbol)??'0'
 }));
}
