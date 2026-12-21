import test from 'node:test';
import assert from 'node:assert/strict';
import {ArenaService} from '../server/authority.mjs';
import {startServer} from '../server/index.mjs';
import {OnlineSession} from '../dist/online-session.mjs';
import {WebSocket} from 'ws';
import {readFileSync} from 'node:fs';
function setup(){
 let id=0,now=0;
 const service=new ArenaService({code:()=>String(++id).padStart(6,'0'),now:()=>now,rng:()=>.43});
 const attach=()=>{const log=[];const c=service.connect(m=>log.push(m));return {c,log,send:m=>service.receive(c,m)};};
 return {service,attach,advance:ms=>now+=ms};
}
const create=(a,listed=false)=>a.send({type:'create',map:5,skin:0,listed});
const join=(a,r)=>a.send({type:'join',code:r.code,skin:7});
const ready=(a,v=true)=>a.send({type:'ready',ready:v});
const start=a=>a.send({type:'start'});
const lastRoom=a=>a.log.filter(m=>m.type==='room').at(-1);
test('Public listing exposes only open opted-in rooms, not private or full rooms',()=>{
 const t=setup(),a=t.attach(),b=t.attach(),c=t.attach();
 assert.ok(create(a));assert.ok(create(b,true));
 assert.deepEqual(t.service.listRooms(),[{code:b.c.room.code,map:5,players:1,capacity:2}]);
 assert.ok(join(c,b.c.room));assert.deepEqual(t.service.listRooms(),[]);
 assert.equal(b.c.room.game,null);
 c.send({type:'leave'});assert.equal(t.service.listRooms().length,1);
 assert.equal(t.service.listRooms()[0].code,b.c.room.code);
});
test('Only the host may start after both players explicitly ready; waiting is not a running match',()=>{
 const t=setup(),a=t.attach(),b=t.attach(),c=t.attach();
 create(a);const r=a.c.room;assert.equal(start(a),false);
 assert.ok(join(b,r));assert.equal(r.game,null);assert.equal(lastRoom(a).players,2);
 for(let i=0;i<80;i++)t.service.step(.05);
 assert.equal(r.game,null);assert.equal(r.tick,0);
 assert.equal(start(a),false);assert.equal(start(b),false);assert.equal(start(c),false);
 assert.equal(a.send({type:'input',seq:1,command:'guide'}),false);
 assert.equal(ready(a),true);assert.equal(ready(b),true);
 assert.deepEqual(lastRoom(a).roster.map(p=>p.ready),[true,true]);
 assert.equal(start(b),false);assert.equal(ready(b,false),true);assert.equal(start(a),false);
 assert.equal(ready(b),true);assert.equal(start(a),true);
 assert.equal(r.game.state,'running');assert.equal(r.game.time,150);
 assert.equal(r.game.players[1].skin,7);assert.equal(start(a),false);assert.equal(ready(a,false),false);
 assert.equal(a.log.filter(m=>m.type==='snapshot').length,1);
});
test('Ready commands reject spoofed team, malformed values and non-members',()=>{
 const t=setup(),a=t.attach(),b=t.attach();create(a);join(b,a.c.room);
 assert.equal(a.send({type:'ready',ready:true,team:1}),false);
 assert.equal(a.send({type:'ready',ready:'true'}),false);
 assert.equal(a.send({type:'start',team:0}),false);
 assert.deepEqual(a.c.room.ready,[false,false]);
});
test('Guest leave resets readiness, preserves host and allows replacement guest',()=>{
 const t=setup(),a=t.attach(),b=t.attach(),c=t.attach();create(a,true);const r=a.c.room;join(b,r);ready(a);ready(b);
 t.service.disconnect(b.c);
 assert.equal(a.c.room,r);assert.equal(r.game,null);assert.deepEqual(r.ready,[false,false]);
 assert.equal(lastRoom(a).roster[1],null);assert.equal(t.service.listRooms()[0].code,r.code);
 assert.ok(join(c,r));assert.equal(start(a),false);ready(a);ready(c);assert.ok(start(a));
});
test('Host leave or expiry closes waiting room for both users',()=>{
 const t=setup(),a=t.attach(),b=t.attach();create(a);join(b,a.c.room);
 t.service.disconnect(a.c);assert.equal(b.c.room,null);assert.equal(t.service.rooms.size,0);
 assert.equal(b.log.at(-1).reason,'host_left');
 create(b,true);t.advance(301000);t.service.step();assert.equal(b.c.room,null);assert.equal(b.log.at(-1).reason,'expired');
});
test('Room roster snapshots are detached and room visibility field validated',()=>{
 const t=setup(),a=t.attach(),b=t.attach();
 assert.equal(a.send({type:'create',map:0,skin:0,listed:'yes'}),false);
 create(a);join(b,a.c.room);const r=a.c.room;const m=t.service.roomInfo(r);m.roster[0].ready=true;m.roster[0].skin=7;
 assert.equal(r.ready[0],false);assert.equal(r.skins[0],0);
});
function wsClient(url){
 const ws=new WebSocket(url),messages=[],waiters=new Set();
 ws.on('message',d=>{const m=JSON.parse(d);messages.push(m);for(const w of [...waiters])w(m);});ws.on('error',()=>{});
 return {ws,send:m=>ws.send(JSON.stringify(m)),wait:pred=>new Promise((resolve,reject)=>{
  const found=messages.find(pred);if(found){resolve(found);return;}
  const timer=setTimeout(()=>{waiters.delete(fn);reject(new Error('Lobby message timeout'));},4000);
  const fn=m=>{if(pred(m)){clearTimeout(timer);waiters.delete(fn);resolve(m);}};waiters.add(fn);
 })};
}
test('Real HTTP room list and WebSocket ready/start flow share membership',async()=>{
 const s=await startServer({port:0});const root='http://127.0.0.1:'+s.address.port;
 let a,b;
 try{
  a=wsClient(root.replace('http:','ws:')+'/ws');b=wsClient(root.replace('http:','ws:')+'/ws');
  await Promise.all([a.wait(m=>m.type==='hello'),b.wait(m=>m.type==='hello')]);
  a.send({type:'create',map:4,skin:0,listed:true});const room=await a.wait(m=>m.type==='joined');
  const list=async()=>(await (await fetch(root+'/rooms')).json()).rooms;
  assert.deepEqual(await list(),[{code:room.code,map:4,players:1,capacity:2}]);
  b.send({type:'join',code:room.code,skin:7});await b.wait(m=>m.type==='room'&&m.players===2);
  assert.deepEqual(await list(),[]);
  b.send({type:'start'});await b.wait(m=>m.code==='HOST_ONLY');
  a.send({type:'start'});await a.wait(m=>m.code==='NOT_READY');
  a.send({type:'ready',ready:true});b.send({type:'ready',ready:true});
  await a.wait(m=>m.type==='room'&&m.roster?.every(p=>p?.ready));a.send({type:'start'});
  const [x,y]=await Promise.all([a.wait(m=>m.type==='snapshot'),b.wait(m=>m.type==='snapshot')]);
  assert.equal(x.state,'running');assert.deepEqual(x.hp,y.hp);assert.deepEqual(x.hp,[1500,1500]);
 }finally{a?.ws.terminate();b?.ws.terminate();await s.close();}
});
test('Client exposes ready and host start only in waiting state',()=>{
 const sent=[],listeners=new Map();
 class Socket{constructor(){this.readyState=1;}addEventListener(k,fn){listeners.set(k,fn);}send(s){sent.push(JSON.parse(s));}close(){this.readyState=3;}}
 const s=new OnlineSession({url:'ws://localhost/ws',WebSocketImpl:Socket});
 s.request({type:'create',map:0,skin:0,listed:true});listeners.get('open')();
 s.receive({type:'joined',code:'ABC123',team:0,map:0});
 s.receive({type:'room',code:'ABC123',state:'waiting',players:2,listed:true,roster:[{team:0,skin:0,ready:false},{team:1,skin:1,ready:true}]});
 assert.equal(s.startMatch(),false);assert.ok(s.setReady(true));
 s.receive({type:'room',code:'ABC123',state:'waiting',players:2,listed:true,roster:[{team:0,skin:0,ready:true},{team:1,skin:1,ready:true}]});
 assert.ok(s.startMatch());assert.deepEqual(sent.slice(-2),[{type:'ready',ready:true},{type:'start'}]);
 s.receive({type:'left',reason:'host_left'});assert.equal(s.room,null);assert.match(s.message,/방장/);assert.equal(s.startMatch(),false);
});
test('Lobby UI has required controls and explicit opt-in listing',()=>{
 const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
 assert.ok(html.includes('V0.2.2 · DAY 11'));
 for(const id of ['onlineListed','onlineRefresh','onlineRoomList','onlineReady','onlineStart','onlineMember0','onlineMember1'])assert.equal(html.split('id="'+id+'"').length-1,1);
 assert.match(html,/id="onlineListed" type="checkbox">/);
});
