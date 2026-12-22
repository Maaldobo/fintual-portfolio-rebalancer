export function allocationProgress(rows:readonly {percentage:string}[]):{valid:boolean;assigned:string;remaining:string;excess:string;invalid:boolean};
export function proportionalAllocation(rows:readonly {symbol:string;percentage:string}[]):{symbol:string;percentage:string}[];
