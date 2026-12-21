import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {WebSocketServer,WebSocket} from 'ws';
import {ArenaService} from './authority.mjs';

const DIST=fileURLToPath(new URL('../dist/',import.meta.url));
const assets=new Map([
 ['/','index.html'],['/index.html','index.html'],['/style.css','style.css'],
 ['/engine.mjs','engine.mjs'],['/game.mjs','game.mjs'],['/winter.mjs','winter.mjs'],['/bear.mjs','bear.mjs'],
 ['/online-session.mjs','online-session.mjs'],['/online-lab.html','online-lab.html'],['/online-lab.mjs','online-lab.mjs'],['/online-lab.css','online-lab.css']
]);
const MIME={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',mjs:'text/javascript; charset=utf-8'};
function sameOrigin(req){
 if(!req.headers.origin)return true; // local CLI test clients
 try{const u=new URL(req.headers.origin);return ['http:','https:'].includes(u.protocol)&&u.host===req.headers.host;}
 catch{return false;}
}
function reply(res,status,content,type='text/plain; charset=utf-8'){
 res.writeHead(status,{'Content-Type':type,'X-Content-Type-Options':'nosniff','Cache-Control':'no-store'});res.end(content);
}
export async function startServer({host='127.0.0.1',port=8080,service=new ArenaService()}={}){
 const server=http.createServer(async(req,res)=>{
  if(req.method!=='GET'){reply(res,405,'Method not allowed');return;}
  let path;try{path=new URL(req.url,'http://localhost').pathname;}catch{reply(res,400,'Bad request');return;}
  if(path==='/health'){reply(res,200,JSON.stringify({status:'ok',protocol:1,rooms:service.rooms.size}), 'application/json');return;}
  if(path==='/rooms'){reply(res,200,JSON.stringify({rooms:service.listRooms()}),'application/json; charset=utf-8');return;}
  const asset=assets.get(path);if(!asset){reply(res,404,'Not found');return;}
  try{const content=await readFile(join(DIST,asset));reply(res,200,content,MIME[asset.split('.').at(-1)]);}catch{reply(res,404,'Not found');}
 });
 server.headersTimeout=10000;server.requestTimeout=10000;
 const wss=new WebSocketServer({noServer:true,maxPayload:1024,perMessageDeflate:false});
 server.on('upgrade',(req,socket,head)=>{
  if(req.url!=='/ws'||!sameOrigin(req)||service.clients.size>=service.maxClients){
   socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');return;
  }
  wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,req));
 });
 wss.on('connection',ws=>{
  ws.alive=true;ws.on('pong',()=>{ws.alive=true;});
  ws.on('error',()=>ws.terminate());
  const c=service.connect(msg=>{
   if(ws.readyState===WebSocket.OPEN){
    if(ws.bufferedAmount>256*1024){ws.terminate();return;}
    ws.send(JSON.stringify(msg));
   }
  });
  if(!c){ws.close(1013,'Server full');return;}
  ws.on('message',(data,isBinary)=>{
   if(isBinary){ws.close(1003,'Text only');return;}
   let m;try{m=JSON.parse(data.toString('utf8'));}catch{m=null;}
   service.receive(c,m);
  });
  ws.on('close',()=>service.disconnect(c));
 });
 await new Promise((resolve,reject)=>{
  server.once('error',reject);server.listen(port,host,()=>{server.removeListener('error',reject);resolve();});
 });
 const clock=setInterval(()=>service.step(.05),50);
 const heartbeat=setInterval(()=>{for(const ws of wss.clients){if(!ws.alive){ws.terminate();continue;}ws.alive=false;ws.ping();}},15000);
 let closing=null;
 return {server,service,address:server.address(),close(){
  if(closing)return closing;
  clearInterval(clock);clearInterval(heartbeat);
  for(const ws of wss.clients)ws.terminate();
  closing=new Promise(resolve=>{wss.close(()=>server.close(()=>resolve()));});
  return closing;
 }};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const host=process.env.HOST||'127.0.0.1';
 const port=Number(process.env.PORT||8080);
 if(!Number.isInteger(port)||port<1||port>65535)throw new Error('PORT must be 1..65535');
 const instance=await startServer({host,port});
 console.log('BOMBLINK online prototype: http://'+host+':'+instance.address.port+'/');
 console.log('Local/LAN test only. Public TLS, accounts and abuse protection are not implemented.');
 for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>instance.close().then(()=>process.exit(0)));
}
