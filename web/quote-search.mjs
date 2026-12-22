const normalize=value=>value.normalize('NFD').replace(/\p{Diacritic}/gu,'').trim().replace(/\s+/g,' ').toLowerCase();
export function searchQuotes(catalog,selected,query){
 const text=normalize(query);if(!text)return[];
 return catalog.filter(q=>!selected.has(q.symbol)&&(normalize(q.symbol).includes(text)||normalize(q.name).includes(text)))
  .sort((a,b)=>Number(normalize(b.symbol)===text)-Number(normalize(a.symbol)===text)||a.symbol.localeCompare(b.symbol));
}
export function debounceSearch(callback,delay=250){
 let timer;
 return{run(){clearTimeout(timer);timer=setTimeout(callback,delay);},cancel(){clearTimeout(timer);}};
}
