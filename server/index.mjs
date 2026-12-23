import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {WebSocketServer,WebSocket} from 'ws';
import {ArenaService} from './authority.mjs';
import {AccountStore,AccountError} from './accounts.mjs';

const DIST=fileURLToPath(new URL('../dist/',import.meta.url));
const assets=new Map([
 ['/arena-finish-v058.mjs','arena-finish-v058.mjs'],['/winter-front-wall-v058.png','winter-front-wall-v058.png'],['/arena-assets-v057.mjs','arena-assets-v057.mjs'],['/arena-motion-v057.mjs','arena-motion-v057.mjs'],['/winter-player-motion-v057.png','winter-player-motion-v057.png'],['/winter-monsters-extra-v057.png','winter-monsters-extra-v057.png'],['/winter-reference-arena-v057.png','winter-reference-arena-v057.png'],['/water-visual-style.mjs','water-visual-style.mjs'],['/reference-arena.mjs','reference-arena.mjs'],['/winter-reference-arena.png','winter-reference-arena.png'],['/winter-reference-floor.png','winter-reference-floor.png'],['/winter-reference-crater.png','winter-reference-crater.png'],['/winter-reference-preview.html','winter-reference-preview.html'],
 ['/','index.html'],['/index.html','index.html'],['/classic.html','classic.html'],['/water.html','water.html'],['/mode-select.css','mode-select.css'],['/classic-preview.svg','classic-preview.svg'],['/style.css','style.css'],
 ['/glacier-frame.mjs','glacier-frame.mjs'],['/ice-floor-v053.png','ice-floor-v053.png'],['/shock-voice.mjs','shock-voice.mjs'],['/arena-perspective.mjs','arena-perspective.mjs'],['/winter-monsters-v050.png','winter-monsters-v050.png'],['/winter-six-houses.png','winter-six-houses.png'],['/winter-village-v049.png','winter-village-v049.png'],['/winter-characters.png','winter-characters.png'],['/castle-winter-blue.png','castle-winter-blue.png'],['/castle-winter-green.png','castle-winter-green.png'],['/village-scene.mjs','village-scene.mjs'],['/winter-festival-village.webp','winter-festival-village.webp'],['/garden-arena.mjs','garden-arena.mjs'],['/glacier-arena.mjs','glacier-arena.mjs'],['/zodiac-animation.mjs','zodiac-animation.mjs'],['/water-surface.mjs','water-surface.mjs'],['/zodiac.css','zodiac.css'],['/zodiac-game.mjs','zodiac-game.mjs'],['/zodiac-engine.mjs','zodiac-engine.mjs'],['/zodiac-guardians.webp','zodiac-guardians.webp'],
 ['/winter-glacier-village.webp','winter-glacier-village.webp'],['/winter-village.webp','winter-village.webp'],['/winter-sky.svg','winter-sky.svg'],
 ['/house-castle.mjs','house-castle.mjs'],['/house-blue.webp','house-blue.webp'],['/house-green.webp','house-green.webp'],
 ['/festival.mjs','festival.mjs'],['/castle.mjs','castle.mjs'],['/engine.mjs','engine.mjs'],['/game.mjs','game.mjs'],['/winter.mjs','winter.mjs'],['/animals.mjs','animals.mjs'],
 ['/accounts.mjs','accounts.mjs'],['/touch-controls.mjs','touch-controls.mjs'],
 ['/winter-groove.mjs','winter-groove.mjs'],['/village-life.mjs','village-life.mjs'],['/village-people.webp','village-people.webp'],['/audio-settings.mjs','audio-settings.mjs'],['/visual-effects.mjs','visual-effects.mjs'],
 ['/online-session.mjs','online-session.mjs'],['/online-lab.html','online-lab.html'],['/online-lab.mjs','online-lab.mjs'],['/online-lab.css','online-lab.css']
]);
const MIME={png:'image/png',webp:'image/webp',svg:'image/svg+xml',html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',mjs:'text/javascript; charset=utf-8'};
function sameOrigin(req){
 if(!req.headers.origin)return true; // local CLI test clients
 try{const u=new URL(req.headers.origin);return ['http:','https:'].includes(u.protocol)&&u.host===req.headers.host;}
 catch{return false;}
}
function reply(res,status,content,type='text/plain; charset=utf-8'){
 res.writeHead(status,{'Content-Type':type,'X-Content-Type-Options':'nosniff','Cache-Control':'no-store'});res.end(content);
}
const COOKIE='bomblink_session';
function token(req){return (req.headers.cookie??'').match(/(?:^|;\s*)bomblink_session=([a-f0-9]{64})(?:;|$)/)?.[1]??null;}
function localAccountRequest(req){
 const ip=req.socket.remoteAddress;
 if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(ip))return false;
 return /^(?:localhost|127\.0\.0\.1|\[::1\])(?::[0-9]{1,5})?$/i.test(req.headers.host??'');
}
function sessionCookie(value,maxAge){return COOKIE+'='+value+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+maxAge;}
function json(res,status,value){reply(res,status,JSON.stringify(value),'application/json; charset=utf-8');}
async function readJSON(req){
 if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']??''))throw new AccountError('BAD_REQUEST',415);
 if(Number(req.headers['content-length'])>2048){req.resume();throw new AccountError('BODY_TOO_LARGE',413);}
 let size=0,parts=[];for await(const chunk of req){size+=chunk.length;if(size>2048){req.destroy();throw new AccountError('BODY_TOO_LARGE',413);}parts.push(chunk);}
 let value;try{value=JSON.parse(Buffer.concat(parts).toString('utf8'));}catch{throw new AccountError('BAD_REQUEST');}return value;
}
export async function startServer({host='127.0.0.1',port=8080,service=new ArenaService(),accounts=new AccountStore()}={}){
 service.recordResult=result=>accounts.recordMatch(result);
 const authRate=new Map();
 function allowAuth(req){
  const key=req.socket.remoteAddress,now=Date.now();let bucket=authRate.get(key);
  if(!bucket||now-bucket.since>=60000){bucket={since:now,count:0};authRate.set(key,bucket);}
  return ++bucket.count<=12;
 }
 let wss;
 function revoke(old){if(!old)return;accounts.revoke(old);for(const ws of wss?.clients??[])if(ws.accountToken===old)ws.close(1008,'Session ended');}
 async function accountRoute(req,res,path){
  if(!localAccountRequest(req)){json(res,403,{error:'LOCAL_ONLY'});return;}
  if(req.method==='GET'){
   if(path==='/api/me'){const user=accounts.resolve(token(req));json(res,200,{user:user?accounts.profile(user.id):null});return;}
   if(path==='/api/ranking'){json(res,200,{ranking:accounts.ranking()});return;}
   json(res,404,{error:'NOT_FOUND'});return;
  }
  if(req.method!=='POST'||!['/api/register','/api/login','/api/logout'].includes(path)){json(res,405,{error:'METHOD'});return;}
  if(req.headers.origin!=='http://'+req.headers.host){json(res,403,{error:'ORIGIN'});return;}
  if(path!=='/api/logout'&&!allowAuth(req)){req.resume();json(res,429,{error:'AUTH_RATE'});return;}
  try{
   const m=await readJSON(req);
   if(path==='/api/logout'){
    if(!m||typeof m!=='object'||Array.isArray(m)||Object.keys(m).length)throw new AccountError('BAD_REQUEST');
    revoke(token(req));res.setHeader('Set-Cookie',sessionCookie('',0));json(res,200,{user:null});return;
   }
   if(!m||typeof m!=='object'||Array.isArray(m)||Object.keys(m).length!==2||!Object.hasOwn(m,'nickname')||!Object.hasOwn(m,'password'))throw new AccountError('BAD_REQUEST');
   const user=path.endsWith('/register')?await accounts.register(m.nickname,m.password):await accounts.login(m.nickname,m.password);
   revoke(token(req));const fresh=accounts.createSession(user);
   res.setHeader('Set-Cookie',sessionCookie(fresh,43200));json(res,path.endsWith('/register')?201:200,{user:accounts.profile(user.id)});
  }catch(e){if(!res.destroyed)json(res,e instanceof AccountError?e.status:500,{error:e instanceof AccountError?e.code:'SERVER_ERROR'});}
 }

 const server=http.createServer(async(req,res)=>{
  let path;try{path=new URL(req.url,'http://localhost').pathname;}catch{reply(res,400,'Bad request');return;}
  if(path.startsWith('/api/')){try{await accountRoute(req,res,path);}catch{if(!res.destroyed)json(res,500,{error:'SERVER_ERROR'});}return;}
  if(req.method!=='GET'){reply(res,405,'Method not allowed');return;}
  if(path==='/health'){reply(res,200,JSON.stringify({status:'ok',protocol:1,rooms:service.rooms.size}), 'application/json');return;}
  if(path==='/rooms'){reply(res,200,JSON.stringify({rooms:service.listRooms()}),'application/json; charset=utf-8');return;}
  const asset=assets.get(path);if(!asset){reply(res,404,'Not found');return;}
  try{const content=await readFile(join(DIST,asset));reply(res,200,content,MIME[asset.split('.').at(-1)]);}catch{reply(res,404,'Not found');}
 });
 server.headersTimeout=10000;server.requestTimeout=10000;
 wss=new WebSocketServer({noServer:true,maxPayload:1024,perMessageDeflate:false});
 server.on('upgrade',(req,socket,head)=>{
  const auth=token(req);
  if(req.url!=='/ws'||!sameOrigin(req)||service.clients.size>=service.maxClients||(auth&&(!localAccountRequest(req)||!req.headers.origin||!accounts.resolve(auth)))){
   socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');return;
  }
  wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,req));
 });
 wss.on('connection',(ws,req)=>{
  ws.accountToken=token(req);const user=accounts.resolve(ws.accountToken);
  ws.alive=true;ws.on('pong',()=>{ws.alive=true;});
  ws.on('error',()=>ws.terminate());
  const c=service.connect(msg=>{
   if(ws.readyState===WebSocket.OPEN){
    if(ws.bufferedAmount>256*1024){ws.terminate();return;}
    ws.send(JSON.stringify(msg));
   }
  },user);
  if(!c){ws.close(1013,'Server full');return;}
  ws.on('message',(data,isBinary)=>{
   if(ws.accountToken&&!accounts.resolve(ws.accountToken)){ws.close(1008,'Session expired');return;}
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
 const heartbeat=setInterval(()=>{for(const ws of wss.clients){if(!ws.alive||ws.accountToken&&!accounts.resolve(ws.accountToken)){ws.terminate();continue;}ws.alive=false;ws.ping();}},15000);
 let closing=null;
 return {server,service,accounts,address:server.address(),close(){
  if(closing)return closing;
  service.shuttingDown=true;clearInterval(clock);clearInterval(heartbeat);
  for(const ws of wss.clients)ws.terminate();
  closing=new Promise(resolve=>{wss.close(()=>server.close(()=>{accounts.close();resolve();}));});
  return closing;
 }};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const host=process.env.HOST||'127.0.0.1';
 const port=Number(process.env.PORT||8080);
 if(!Number.isInteger(port)||port<1||port>65535)throw new Error('PORT must be 1..65535');
 const accounts=new AccountStore(fileURLToPath(new URL('../data/bomblink.sqlite',import.meta.url)));
 const instance=await startServer({host,port,accounts});
 console.log('BOMBLINK online prototype: http://'+host+':'+instance.address.port+'/');
 console.log('Local/LAN guest test only. Account login is loopback-only HTTP; public HTTPS/WSS deployment is not implemented.');
 for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>instance.close().then(()=>process.exit(0)));
}
