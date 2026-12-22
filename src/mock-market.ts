import { D, positivePrice } from "./decimal.ts";
export interface Quote { symbol:string; name:string; price:string; previousPrice:string }
export const INTERVAL_MS=10*60*1000;
export function marketSeed():Quote[]{
 return [["AAPL","Apple","200"],["MSFT","Microsoft","400"],["NVDA","NVIDIA","100"],["AMZN","Amazon","150"],["GOOGL","Alphabet","175"],["META","Meta","500"],["TSLA","Tesla","250"],["NFLX","Netflix","600"],["AMD","AMD","120"],["BABA","Alibaba","80"]].map(([symbol,name,price])=>({symbol:symbol!,name:name!,price:price!,previousPrice:price!}));
}
export function quoteUpdate(quote:Quote,kind:"price"|"percent",value:string):Quote {
 let next;
 if(kind==="price")next=positivePrice(value);
 else{
  if(typeof value!=="string"||!/^[+-]?(?:0|[1-9]\d{0,3})(?:\.\d{1,8})?$/.test(value))throw Error("Introduce una variación porcentual válida.");
  const percent=new D(value);if(percent.lte(-100)||percent.gt(1000))throw Error("La variación debe ser mayor que -100% y como máximo 1000%.");
  next=new D(quote.price).times(percent.div(100).plus(1)).toDecimalPlaces(8,D.ROUND_HALF_EVEN);positivePrice(next.toFixed());
 }
 return {...quote,previousPrice:quote.price,price:next.toFixed()};
}
export function simulateMarket(quotes:readonly Quote[],random= Math.random):Quote[]{return quotes.map(q=>{
 const value=Math.floor(random()*2001)-1000;const basis=value===0?1:value;return quoteUpdate(q,"percent",new D(basis).div(100).toFixed());
});}
