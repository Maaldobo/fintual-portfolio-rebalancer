export function pieData(entries:readonly {symbol:string;value:string}[]):{symbol:string;percentage:number;display:string;showLabel:boolean}[];
export function detailsError(name:string,funds:string,mode?:'create'|'adjust'):string;
