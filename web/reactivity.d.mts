export class LatestPreview { invalidate(): number; run<T>(task:()=>Promise<T>,apply:(value:T)=>void,reject:(error:unknown)=>void):Promise<void>; }
