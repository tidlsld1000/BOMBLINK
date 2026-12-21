import test from 'node:test';
import assert from 'node:assert/strict';
import {WebSocket} from 'ws';
import {startServer} from '../server/index.mjs';

function client(url,options={}){
 const ws=new WebSocket(url,options),messages=[],listeners=new Set();
 ws.on('message',data=>{const msg=JSON.parse(data);messages.push(msg);for(const fn of [...listeners])fn(msg);});
 ws.on('error',()=>{});
 const wait=(predicate,timeout=4000)=>new Promise((resolve,reject)=>{
  const known=messages.find(predicate);if(known){resolve(known);return;}
  const timer=setTimeout(()=>{listeners.delete(fn);reject(new Error('Message timeout'));},timeout);
  const fn=msg=>{if(predicate(msg)){clearTimeout(timer);listeners.delete(fn);resolve(msg);}};listeners.add(fn);
 });
 return {ws,wait,messages,send:m=>ws.send(JSON.stringify(m))};
}
test('Real WebSocket clients receive shared authority state from a local server',async()=>{
 const server=await startServer({port:0});
 const url='http://127.0.0.1:'+server.address.port;
 let a,b;
 try{
  const health=await fetch(url+'/health');assert.equal((await health.json()).status,'ok');
  assert.equal((await fetch(url+'/online-lab.html')).status,200);
  assert.equal((await fetch(url+'/server/index.mjs')).status,404);
  assert.equal((await fetch(url+'/.env')).status,404);
  a=client(url.replace('http:','ws:')+'/ws',{origin:url});
  b=client(url.replace('http:','ws:')+'/ws',{origin:url});
  await Promise.all([a.wait(m=>m.type==='hello'),b.wait(m=>m.type==='hello')]);
  a.send({type:'create',map:4,skin:0});
  const created=await a.wait(m=>m.type==='joined');
  b.send({type:'join',code:created.code,skin:1});
  assert.equal((await b.wait(m=>m.type==='joined')).team,1);
  a.send({type:'ready',ready:true});b.send({type:'ready',ready:true});
  await a.wait(m=>m.type==='room'&&m.roster?.every(p=>p?.ready));a.send({type:'start'});
  const first=await a.wait(m=>m.type==='snapshot');
  assert.equal(first.map,4);assert.equal(first.state,'running');
  a.send({type:'input',seq:1,command:'move',dir:1});
  assert.ok((await a.wait(m=>m.type==='ack'&&m.seq===1)).applied);
  const [sa,sb]=await Promise.all([a.wait(m=>m.type==='snapshot'&&m.players[0].x===3),b.wait(m=>m.type==='snapshot'&&m.players[0].x===3)]);
  assert.equal(sa.tick,sb.tick);assert.deepEqual(sa.players,sb.players);
  b.send({type:'input',seq:1,command:'move',dir:3,team:0});
  assert.equal((await b.wait(m=>m.type==='error'&&m.code==='BAD_INPUT')).code,'BAD_INPUT');
  b.ws.close();
  const ended=await a.wait(m=>m.type==='snapshot'&&m.state==='ended');
  assert.equal(ended.winner,0);assert.equal(ended.endReason,'disconnect');
 }finally{a?.ws.terminate();b?.ws.terminate();await server.close();}
});
test('Cross-origin browser handshake is rejected',async()=>{
 const server=await startServer({port:0});
 try{
  await new Promise((resolve,reject)=>{
   const ws=new WebSocket('ws://127.0.0.1:'+server.address.port+'/ws',{origin:'https://unrelated.invalid'});
   ws.once('open',()=>{ws.terminate();reject(new Error('Unexpected origin acceptance'));});
   ws.once('error',err=>{try{assert.match(err.message,/403/);resolve();}catch(e){reject(e);}});
  });
 }finally{await server.close();}
});
