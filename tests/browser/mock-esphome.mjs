// Isolated ESPHome HTTP/SSE simulator. No proxy, RF, secrets or real device targets.
import http from "node:http";
import {readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";

export const ids=Object.freeze({
  salon:"cover/Volet Salon", cuisine:"cover/Volet Cuisine", solo:"cover/Volet Solo",
  gate:"cover/Volet trompeur", garage:"cover/Garage", window:"cover/Fenetre",
  unknown:"cover/Type inconnu", light:"light/Lampe", tech:"switch/Mode technique"
});
const suffix="|99000:0:0:0:0";
export function coverMarker(id,kind,subtype,klass,group=false,status="seen",observation="not_closed",evidence=suffix){
  const value="hioc-cover-v2:"+kind+":"+subtype+":"+klass+":"+(group?"group":"solo")+":"+status+":"+observation+(status==="seen"?evidence:"");
  return {id:"text_sensor/"+id.slice(6)+" HIOC Cover Kind",value,state:value};
}
export function fixture(){
  const entities=Object.values(ids).map(id=>({
    id,name:id.split("/").at(-1),state:id.startsWith("cover/")?"OPEN":"OFF",
    ...(id.startsWith("cover/")?{position:0.6,current_operation:"IDLE"}:{})
  }));
  return [...entities,
    coverMarker(ids.salon,"roller_shutter",0,"shutter",true),
    coverMarker(ids.cuisine,"roller_shutter",0,"shutter",true),
    coverMarker(ids.solo,"roller_shutter",0,"shutter"),
    coverMarker(ids.gate,"gate_opener",58,"gate",false,"seen","closed"),
    coverMarker(ids.garage,"garage_opener",58,"garage"),
    coverMarker(ids.window,"window_opener",0,"window"),
    {id:"text_sensor/Lampe HIOC Load Kind",value:"hioc-load-v1:light:0:seen"+suffix,state:"hioc-load-v1:light:0:seen"+suffix},
    {id:"sensor/Passerelle RAM libre",value:102400,state:"102400 B"},
    {id:"sensor/Volet Salon RSSI",value:-61,state:"-61 dBm"},
    {id:"switch/Recover System Key",state:"OFF"},
    {id:"text_sensor/Last Pairing Result",value:"SYNTHETIC_PRIVATE_SENTINEL",state:"SYNTHETIC_PRIVATE_SENTINEL"}
  ];
}
const html='<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Simulation</title><style>body::before{content:"SIMULATION LOCALE — AUCUN MOTEUR REEL";display:block;text-align:center;padding:8px;background:#ffe5a0;color:#332400;font: bold 13px system-ui}</style></head><body><script type="module" src="/dashboard.mjs"></script></body></html>';

export async function startMock(port=0,initial=fixture()){
  const source=await readFile(new URL("../../config/examples/io-web-dashboard.mjs",import.meta.url));
  const clients=new Set(),sockets=new Set(),entities=new Map(initial.map(e=>[e.id,e]));
  const posts=[],allowed=new Set(Object.values(ids).flatMap(id=>{
    const prefix="/"+id.split("/").map(encodeURIComponent).join("/");
    return (id.startsWith("cover/")?["open","close","stop","set"]:["turn_on","turn_off"]).map(a=>prefix+"/"+a);
  }));
  allowed.add("/button/Volet%20trompeur%20Pedestrian%20Position/press");
  let available=true,uptime=100,onPost=()=>200,metadataAvailable=true;
  const marker=id=>/^text_sensor\/(?:[^/]+\/)?[^/]+ HIOC (?:Cover|Load) Kind$/.test(id);
  function broadcast(event,data){
    for(const res of clients)if(!res.destroyed)res.write("event: "+event+"\ndata: "+JSON.stringify(data)+"\n\n");
  }
  const server=http.createServer((req,res)=>{
    // Only predetermined resources are served; never interpret a URL as a file or upstream host.
    const url=new URL(req.url,"http://127.0.0.1");
    res.setHeader("Cache-Control","no-store");
    if(req.method==="GET"&&url.pathname==="/"){
      res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"});res.end(html);return;
    }
    if(req.method==="GET"&&url.pathname==="/dashboard.mjs"){
      res.writeHead(200,{"Content-Type":"text/javascript; charset=utf-8"});res.end(source);return;
    }
    if(req.method==="GET"&&url.pathname==="/hioc/metadata"){
      if(!available||!metadataAvailable){res.writeHead(503);res.end();return}
      const entries=[...entities.values()].filter(e=>marker(e.id)).map(e=>({id:e.id,state:e.state??e.value}));
      res.writeHead(200,{"Content-Type":"application/json"});res.end(JSON.stringify({schema:1,entries}));return;
    }
    if(req.method==="GET"&&url.pathname==="/events"){
      if(!available){res.writeHead(204);res.end();return}
      res.writeHead(200,{"Content-Type":"text/event-stream","Connection":"keep-alive","X-Accel-Buffering":"no"});
      res.write("retry: 250\n\n");
      clients.add(res);res.on("close",()=>clients.delete(res));
      res.write("event: ping\ndata: "+JSON.stringify({uptime})+"\n\n");
      for(const value of entities.values())if(!marker(value.id))res.write("event: state\ndata: "+JSON.stringify(value)+"\n\n");
      return;
    }
    if(req.method==="POST"){
      req.resume();posts.push(url.pathname+url.search);
      if(!available||!allowed.has(url.pathname)){res.writeHead(404);res.end();return}
      // A mock HTTP acceptance is not a simulated movement. Tests explicitly inject observations.
      const status=onPost(url.pathname+url.search);
      res.writeHead(status);res.end();return;
    }
    res.writeHead(404);res.end();
  });
  server.on("connection",socket=>{sockets.add(socket);socket.on("close",()=>sockets.delete(socket))});
  await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(port,"127.0.0.1",resolve)});
  const timer=setInterval(()=>{uptime++;broadcast("ping",{uptime})},1000);
  return {
    url:"http://127.0.0.1:"+server.address().port,posts,
    setPostHandler(fn){onPost=fn},
    emit(e){entities.set(e.id,{...entities.get(e.id),...e});if(!marker(e.id))broadcast("state",e)},
    setMetadataAvailable(value){metadataAvailable=value},
    emitPublic(e){broadcast("state",e)},
    ping(n){uptime=n;broadcast("ping",{uptime})},
    disconnect(){available=false;for(const res of clients)res.end();clients.clear()},
    resume(){available=true},
    async close(){clearInterval(timer);for(const res of clients)res.end();for(const socket of sockets)socket.destroy();await new Promise(resolve=>server.close(resolve))}
  };
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const mock=await startMock(8765);
  console.log("SIMULATION UNIQUEMENT : "+mock.url+" — aucune commande reelle.");
  process.on("SIGINT",async()=>{await mock.close();process.exitCode=0});
  process.on("SIGTERM",async()=>{await mock.close();process.exitCode=0});
}

