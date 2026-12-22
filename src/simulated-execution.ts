import { D,nonNegativeDecimal } from "./decimal.ts";
import type { RebalancePlan } from "./types.ts";
import type { Quote } from "./mock-market.ts";

export interface ExecutionTrade {
 symbol:string;side:"BUY"|"SELL";shares:string;price:string;notional:string;
}
interface Holdings {positions:{symbol:string;shares:string}[];cash:string}

/** Synthetic fills at reviewed quotes; floor final shares and retain every residual unit as cash.
 * The core plan stays non-mutating. No broker, fees, spread or market orders are involved.
 */
export function simulateExecution(account:Holdings,market:readonly Quote[],plan:RebalancePlan){
 const quotes=new Map(market.map(q=>[q.symbol,new D(q.price)]));
 const targetValues=new Map(plan.trades.map(t=>[t.symbol,new D(t.targetValue)]));
 const original=new Map(account.positions.map(p=>[p.symbol,new D(p.shares)]));
 const symbols=new Set([...original.keys(),...targetValues.keys()]);
 const positions:{symbol:string;shares:string}[]=[];const trades:ExecutionTrade[]=[];
 let spent=new D(0),balance=new D(account.cash);
 for(const symbol of symbols){
  const price=quotes.get(symbol);if(!price)throw Error(`Missing quote: ${symbol}`);
  const before=original.get(symbol)??new D(0);
  const value=targetValues.get(symbol)??before.times(price);
  const after=value.div(price).toDecimalPlaces(8,D.ROUND_DOWN);
  nonNegativeDecimal(after.toFixed(),"Acciones resultantes");
  if(after.gt(0))positions.push({symbol,shares:after.toFixed()});
  spent=spent.plus(after.times(price));
  const difference=after.minus(before);
  if(difference.isZero())continue;
  const notional=difference.abs().times(price);
  balance=balance.minus(difference.times(price));
  trades.push({symbol,side:difference.gt(0)?"BUY":"SELL",shares:difference.abs().toFixed(),price:price.toFixed(),notional:notional.toFixed()});
 }
 const cash=new D(plan.totalValue).minus(spent);
 if(cash.lt(0)||!cash.eq(balance))throw Error("La simulación no conserva el valor del portafolio.");
 positions.sort((a,b)=>a.symbol.localeCompare(b.symbol));
 trades.sort((a,b)=>a.side===b.side?a.symbol.localeCompare(b.symbol):a.side==="SELL"?-1:1);
 return{positions,cash:cash.toFixed(),trades,totalValue:plan.totalValue};
}
