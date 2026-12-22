import test from 'node:test';
import assert from 'node:assert/strict';
import {readdir,readFile} from 'node:fs/promises';
import {startServer} from '../server/index.mjs';
import {runMultiplayerCheck} from '../tools/multiplayer-check.mjs';

test('HTTP server serves every browser module, including Day 12 imports',async()=>{
 const server=await startServer({port:0}),root='http://127.0.0.1:'+server.address.port;
 try{
  const dist=new URL('../dist/',import.meta.url),files=await readdir(dist);
  const modules=files.filter(name=>name.endsWith('.mjs'));
  for(const name of ['touch-controls.mjs','audio-settings.mjs','visual-effects.mjs'])assert.ok(modules.includes(name));
  for(const name of modules){
   const response=await fetch(root+'/'+name);
   assert.equal(response.status,200,name);assert.match(response.headers.get('content-type'),/javascript/,name);
   assert.equal(await response.text(),await readFile(new URL(name,dist),'utf8'),name);
  }
  for(const name of ['/server/index.mjs','/server/accounts.mjs','/data/bomblink.sqlite','/.env'])assert.equal((await fetch(root+name)).status,404,name);
 }finally{await server.close();}
});

test('Six real rooms keep snapshots isolated and recover after disconnect',async()=>{
 const report=await runMultiplayerCheck({rooms:6,durationMs:900});
 assert.equal(report.passed,true);assert.equal(report.clients,12);assert.equal(report.remainingRooms,0);
 assert.ok(report.matchedSnapshots>=12);assert.ok(report.acknowledgements>=12);
 assert.ok(report.receivedBytes>0);assert.ok(report.ackLatencyMs.p95>=0);
});

test('Load check rejects invalid or unbounded settings before starting',async()=>{
 await assert.rejects(runMultiplayerCheck({rooms:0}),/rooms must/);
 await assert.rejects(runMultiplayerCheck({rooms:17}),/rooms must/);
 await assert.rejects(runMultiplayerCheck({durationMs:100000}),/durationMs must/);
});

test('Simulated full matches record once and expired rooms release members',async()=>{
 const {ArenaService}=await import('../server/authority.mjs');
 let now=0,id=0;const records=[];
 const service=new ArenaService({now:()=>now,code:()=> (++id).toString(16).toUpperCase().padStart(6,'0'),rng:()=>.43,recordResult:r=>records.push(r)});
 const rooms=[];
 for(let i=0;i<4;i++){
  const a=service.connect(()=>{},{id:'a'+i,nickname:'A'+i}),b=service.connect(()=>{},{id:'b'+i,nickname:'B'+i});
  assert.ok(service.receive(a,{type:'create',map:i,skin:0}));const room=a.room;
  assert.ok(service.receive(b,{type:'join',code:room.code,skin:1}));
  service.receive(a,{type:'ready',ready:true});service.receive(b,{type:'ready',ready:true});
  assert.ok(service.receive(a,{type:'start'}));rooms.push({room,a,b});
 }
 for(let i=0;i<3100;i++){now+=50;service.step(.05);}
 assert.ok(rooms.every(({room})=>room.game.state==='ended'&&room.recordStatus==='recorded'));
 assert.equal(records.length,4);assert.equal(new Set(records.map(r=>r.id)).size,4);
 assert.ok(records.every(r=>r.reason==='match_complete'&&[-1,0,1].includes(r.winner)));
 service.step(.05);assert.equal(records.length,4);
 now+=61000;service.step(.05);assert.equal(service.rooms.size,0);
 assert.ok(rooms.every(({a,b})=>a.room===null&&b.room===null));
});
