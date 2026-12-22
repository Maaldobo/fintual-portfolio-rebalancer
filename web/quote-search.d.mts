export function searchQuotes<T extends {symbol:string;name:string}>(catalog:readonly T[],selected:ReadonlySet<string>,query:string):T[];
export function debounceSearch(callback:()=>void,delay?:number):{run():void;cancel():void};
