import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { WorkspaceService } from "../src/workspace-service.ts";
import { WebService } from "../src/web-service.ts";
export function createApp(directory:string){
 const service=new WebService(directory);
 const workspace=new WorkspaceService(directory);
 const timer=setInterval(()=>{try{workspace.tick();}catch(error){console.error("Mock market tick failed:",(error as Error).message);}},1000);timer.unref();
 const server=createServer(async(req,res)=>{
  const json=(status:number,value:unknown)=>{res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"});res.end(JSON.stringify(value));};
  const host=req.headers.host;
  if(!host||!/^127\.0\.0\.1:\d+$/.test(host)){json(403,{error:"Invalid host"});return;}
  if(req.headers.origin && req.headers.origin!==`http://${host}`){json(403,{error:"Invalid origin"});return;}
  res.setHeader("Content-Security-Policy","default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; frame-ancestors 'none'");
  try{
   if(req.method==="GET"&&req.url==="/api/workspace"){workspace.tick();json(200,workspace.state());return;}
   if(req.method==="GET"&&req.url==="/api/state"){json(200,service.state());return;}
   if(req.method==="POST"&&["/api/preview","/api/save","/api/workspace/preview","/api/workspace/save","/api/market/edit","/api/market/simulate","/api/workspace/rebalance/preview","/api/workspace/rebalance/execute"].includes(req.url??"")){
    if(req.headers["content-type"]!=="application/json"){json(415,{error:"JSON required"});return;}
    let text="";for await(const chunk of req){text+=chunk;if(text.length>16384){json(413,{error:"Body too large"});return;}}
    const input=JSON.parse(text);
    const result=req.url==="/api/workspace/rebalance/preview"?workspace.previewExecution(input):req.url==="/api/workspace/rebalance/execute"?workspace.executeRebalance(input):req.url==="/api/workspace/preview"?workspace.preview(input):req.url==="/api/workspace/save"?workspace.save(input):req.url==="/api/market/edit"?workspace.editQuote(input):req.url==="/api/market/simulate"?workspace.simulate(input.revision):req.url==="/api/save"?service.save(input):service.preview(input);
    json(200,result);return;
   }
   const files:Record<string,[string,string]>={"/presentation.mjs":["presentation.mjs","text/javascript"],"/":["index.html","text/html"],"/app.js":["app.js","text/javascript"],"/reactivity.mjs":["reactivity.mjs","text/javascript"],"/style.css":["style.css","text/css"],"/allocation.mjs":["allocation.mjs","text/javascript"],"/market-ui.js":["market-ui.js","text/javascript"],"/portfolio-ui.js":["portfolio-ui.js","text/javascript"],"/common.js":["common.js","text/javascript"],"/home-ui.js":["home-ui.js","text/javascript"],"/distribution.mjs":["distribution.mjs","text/javascript"],"/execution-ui.js":["execution-ui.js","text/javascript"],"/quote-search.mjs":["quote-search.mjs","text/javascript"]};
   const file=files[req.url??""];if(req.method==="GET"&&file){res.writeHead(200,{"Content-Type":file[1]+"; charset=utf-8","Cache-Control":"no-store"});res.end(readFileSync(new URL(file[0],import.meta.url)));return;}
   json(404,{error:"Not found"});
  }catch(error){json(400,{error:(error as Error).message});}
 });
 server.on("close",()=>clearInterval(timer));
 return server;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const directory=process.env.PORTFOLIO_DATA_DIR??fileURLToPath(new URL("../data/",import.meta.url));
 const server=createApp(directory);server.listen(Number(process.env.PORT??0),"127.0.0.1",()=>{const address=server.address();if(address&&typeof address!=="string")console.log(`http://127.0.0.1:${address.port}`);});
}
