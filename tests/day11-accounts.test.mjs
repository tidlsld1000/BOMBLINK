import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {AccountStore} from '../server/accounts.mjs';
import {ArenaService} from '../server/authority.mjs';
import {startServer} from '../server/index.mjs';
import {WebSocket} from 'ws';
const pass='test-only-password-2026';
const credentials=(nickname,password=pass)=>({nickname,password});
test('Account validation, case-insensitive unique nickname and salted password hashing',async()=>{
 const s=new AccountStore();
 try{
  await assert.rejects(s.register('A',pass),{code:'BAD_CREDENTIALS'});
  await assert.rejects(s.register('bad<script>',pass),{code:'BAD_CREDENTIALS'});
  await assert.rejects(s.register('BearA','short'),{code:'BAD_CREDENTIALS'});
  const a=await s.register('BearA',pass),b=await s.register('곰돌이B',pass);
  await assert.rejects(s.register('beara',pass),{code:'NAME_TAKEN'});
  const rows=s.db.prepare('SELECT salt,password_hash FROM accounts').all();
  assert.notEqual(rows[0].salt,rows[1].salt);assert.notEqual(rows[0].password_hash,rows[1].password_hash);
  assert.ok(rows.every(r=>r.password_hash.length===128&&!r.password_hash.includes(pass)));
  assert.deepEqual(await s.login('beara',pass),a);assert.deepEqual(await s.login('곰돌이B',pass),b);
  await assert.rejects(s.login('BearA','different-password-2026'),{code:'LOGIN_FAILED'});
  await assert.rejects(s.login('nonexistent',pass),{code:'LOGIN_FAILED'});
  assert.deepEqual(s.profile(a.id),{nickname:'BearA',wins:0,losses:0,draws:0,points:0,games:0,winRate:0});
 }finally{s.close();}
});
test('Session tokens are opaque, hashed in memory, revocable and expire',async()=>{
 let now=1000;const s=new AccountStore(':memory:',{now:()=>now});
 try{
  const user=await s.register('SessionA',pass),one=s.createSession(user),two=s.createSession(user);
  assert.match(one,/^[a-f0-9]{64}$/);assert.notEqual(one,two);assert.equal(s.sessions.has(one),false);
  assert.deepEqual(s.resolve(one),user);s.revoke(one);assert.equal(s.resolve(one),null);assert.deepEqual(s.resolve(two),user);
  now+=12*60*60*1000;assert.equal(s.resolve(two),null);assert.equal(s.resolve('forged'),null);
 }finally{s.close();}
});
test('SQLite record persistence, duplicate prevention, points, win rate and ranking after restart',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'bomblink-account-')),path=join(dir,'test.sqlite');let s=new AccountStore(path);
 try{
  const a=await s.register('RankA',pass),b=await s.register('RankB',pass),unused=await s.register('RankC',pass);
  const first={id:'m1',players:[a.id,b.id],winner:0,reason:'match_complete'};
  s.recordMatch(first);s.recordMatch(first);
  assert.throws(()=>s.recordMatch({...first,winner:1}),/Conflicting/);
  s.recordMatch({id:'m2',players:[a.id,b.id],winner:-1,reason:'match_complete'});
  s.recordMatch({id:'m3',players:[a.id,b.id],winner:1,reason:'disconnect'});
  assert.throws(()=>s.recordMatch({id:'m4',players:[a.id,a.id],winner:0,reason:'match_complete'}));
  assert.equal(s.db.prepare('SELECT COUNT(*) AS n FROM matches').get().n,3);
  s.close();s=new AccountStore(path);
  assert.deepEqual(s.profile(a.id),{nickname:'RankA',wins:1,losses:1,draws:1,points:4,games:3,winRate:33.3});
  assert.equal(s.profile(b.id).points,4);assert.equal(s.profile(unused.id).games,0);
  assert.deepEqual(s.ranking().map(x=>[x.rank,x.nickname,x.points]),[[1,'RankA',4],[2,'RankB',4]]);
  assert.deepEqual(await s.login('RankA',pass),a);
 }finally{s.close();rmSync(dir,{recursive:true,force:true});}
});
function fixture(users,recordResult){
 let code=0;const s=new ArenaService({code:()=>String(++code).padStart(6,'0'),now:()=>0,rng:()=>.4,recordResult});
 const make=user=>{const log=[],c=s.connect(m=>log.push(m),user);return {c,log,send:m=>s.receive(c,m)};};
 const [a,b]=users.map(make);
 const start=()=>{
  assert.ok(a.send({type:'create',map:0,skin:0}));
  assert.ok(b.send({type:'join',code:a.c.room.code,skin:1}));
  assert.ok(a.send({type:'ready',ready:true}));assert.ok(b.send({type:'ready',ready:true}));assert.ok(a.send({type:'start'}));return a.c.room;
 };
 return {s,a,b,start,make};
}
test('Server records a completed match once and rejects forged results',()=>{
 const records=[],t=fixture([{id:'1',nickname:'One'},{id:'2',nickname:'Two'}],r=>records.push(r)),r=t.start();
 assert.equal(r.recordStatus,'pending');
 assert.equal(t.a.send({type:'result',winner:0}),false);
 assert.equal(records.length,0);r.game.hp[0]=0;t.s.step();t.s.step();
 assert.equal(records.length,1);assert.equal(records[0].winner,1);assert.deepEqual(records[0].players,['1','2']);assert.equal(r.recordStatus,'recorded');
 t.s.disconnect(t.a.c);assert.equal(records.length,1);
});
test('Disconnect records one forfeit, guest games and server shutdown do not count',()=>{
 const records=[],users=[{id:'1',nickname:'One'},{id:'2',nickname:'Two'}];
 const t=fixture(users,r=>records.push(r)),r=t.start();t.s.disconnect(t.b.c);assert.equal(records.length,1);assert.equal(records[0].reason,'disconnect');assert.equal(records[0].winner,0);
 const guest=fixture([users[0],null],r=>records.push(r)),g=guest.start();g.game.hp[0]=0;guest.s.step();assert.equal(g.recordStatus,'unranked');assert.equal(records.length,1);
 const shutdown=fixture(users,r=>records.push(r)),v=shutdown.start();shutdown.s.shuttingDown=true;shutdown.s.disconnect(shutdown.a.c);assert.equal(v.recordStatus,'unranked');assert.equal(records.length,1);
});
test('Same account cannot occupy multiple seats or rooms',()=>{
 const u={id:'1',nickname:'One'},t=fixture([u,u],()=>{});
 assert.ok(t.a.send({type:'create',map:0,skin:0}));
 assert.equal(t.b.send({type:'join',code:t.a.c.room.code,skin:1}),false);assert.equal(t.b.log.at(-1).code,'ACCOUNT_IN_ROOM');
 assert.equal(t.b.send({type:'create',map:0,skin:1}),false);
 t.a.send({type:'leave'});assert.ok(t.b.send({type:'create',map:0,skin:1}));
});
function socket(url,cookie,origin){
 const ws=new WebSocket(url,{headers:{Cookie:cookie},origin}),messages=[],listeners=new Set();
 ws.on('error',()=>{});ws.on('message',d=>{const m=JSON.parse(d);messages.push(m);for(const fn of [...listeners])fn(m);});
 return {ws,send:m=>ws.send(JSON.stringify(m)),wait:pred=>new Promise((resolve,reject)=>{
  const found=messages.find(pred);if(found){resolve(found);return;}
  const timer=setTimeout(()=>{listeners.delete(fn);reject(new Error('timeout'));},5000);
  const fn=m=>{if(pred(m)){clearTimeout(timer);listeners.delete(fn);resolve(m);}};listeners.add(fn);
 })};
}
test('Local HTTP registration, login, origin checking, cookie revocation and no internal fields',async()=>{
 const s=await startServer({port:0}),root='http://127.0.0.1:'+s.address.port;
 const post=(path,body,origin=root,cookie)=>fetch(root+'/api/'+path,{method:'POST',headers:{'Content-Type':'application/json',Origin:origin,...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)});
 try{
  assert.equal((await post('register',credentials('HttpBear'),'http://unrelated.invalid')).status,403);
  const r=await post('register',credentials('HttpBear'));assert.equal(r.status,201);
  const cookie=r.headers.get('set-cookie');assert.match(cookie,/HttpOnly/);assert.match(cookie,/SameSite=Strict/);
  const result=await r.json();assert.equal(result.user.nickname,'HttpBear');assert.equal('password_hash' in result.user,false);assert.equal('id' in result.user,false);
  const pair=cookie.split(';')[0];const me=async c=>(await (await fetch(root+'/api/me',{headers:c?{Cookie:c}:{}})).json()).user;
  assert.equal((await me(pair)).nickname,'HttpBear');assert.equal(await me(),null);
  const log=await post('login',credentials('httpbear'),root,pair);assert.equal(log.status,200);const fresh=log.headers.get('set-cookie').split(';')[0];assert.notEqual(pair,fresh);assert.equal(await me(pair),null);
  assert.equal((await post('logout',{},root,fresh)).status,200);assert.equal(await me(fresh),null);
  const malicious=await fetch(root+'/server/accounts.mjs');assert.equal(malicious.status,404);
  assert.equal((await fetch(root+'/data/bomblink.sqlite')).status,404);
 }finally{await s.close();}
});
test('Two authenticated WebSockets persist server-confirmed result and expose only nicknames',async()=>{
 const s=await startServer({port:0}),root='http://127.0.0.1:'+s.address.port,wsurl=root.replace('http:','ws:')+'/ws';
 let a,b;
 async function register(nickname){
  const r=await fetch(root+'/api/register',{method:'POST',headers:{Origin:root,'Content-Type':'application/json'},body:JSON.stringify(credentials(nickname))});
  assert.equal(r.status,201);return r.headers.get('set-cookie').split(';')[0];
 }
 try{
  const [ca,cb]=await Promise.all([register('WebBearA'),register('WebBearB')]);
  a=socket(wsurl,ca,root);b=socket(wsurl,cb,root);
  await Promise.all([a.wait(m=>m.type==='hello'),b.wait(m=>m.type==='hello')]);
  a.send({type:'create',map:0,skin:0});const joined=await a.wait(m=>m.type==='joined');
  b.send({type:'join',code:joined.code,skin:7});
  const roster=await a.wait(m=>m.type==='room'&&m.players===2);
  assert.equal(roster.ranked,true);assert.deepEqual(roster.roster.map(p=>p.nickname),['WebBearA','WebBearB']);
  assert.ok(roster.roster.every(p=>!('id' in p)&&!('password' in p)));
  a.send({type:'ready',ready:true});b.send({type:'ready',ready:true});await a.wait(m=>m.type==='room'&&m.roster?.every(p=>p?.ready));
  a.send({type:'start'});await a.wait(m=>m.type==='snapshot'&&m.state==='running');
  b.ws.close();const ended=await a.wait(m=>m.type==='snapshot'&&m.state==='ended');assert.equal(ended.recordStatus,'recorded');
  const rankings=(await (await fetch(root+'/api/ranking')).json()).ranking;
  assert.deepEqual(rankings.map(r=>[r.nickname,r.wins,r.losses,r.points]),[['WebBearA',1,0,3],['WebBearB',0,1,0]]);
 }finally{a?.ws.terminate();b?.ws.terminate();await s.close();}
});
test('Account UI controls, no password persistence in browser storage, database ignored',()=>{
 const html=readFileSync(new URL('../dist/classic.html',import.meta.url),'utf8'),ui=readFileSync(new URL('../dist/accounts.mjs',import.meta.url),'utf8');
 assert.match(html,/V0\.2\.\d+ · DAY \d+/);for(const id of ['accountDialog','accountForm','accountNickname','accountPassword','accountLogin','accountRegister','accountLogout','accountRanking'])assert.equal(html.split('id="'+id+'"').length-1,1);
 assert.ok(!ui.includes('localStorage'));assert.ok(!ui.includes('sessionStorage'));assert.ok(readFileSync(new URL('../.gitignore',import.meta.url),'utf8').includes('/data/'));
});
