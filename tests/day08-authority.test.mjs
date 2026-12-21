import test from 'node:test';
import assert from 'node:assert/strict';
import {ArenaService} from '../server/authority.mjs';

function make(opts={}){
 let id=0,time=0;
 const service=new ArenaService({code:()=>String(++id).padStart(6,'0'),now:()=>time,rng:()=>.43,...opts});
 const attach=()=>{const log=[];const c=service.connect(m=>log.push(m));return {c,log};};
 const a=attach(),b=attach();
 return {service,attach,a,b,advance:n=>{time+=n;}};
}
function match(t,map=0){
 const {service,a,b}=t;assert.ok(service.receive(a.c,{type:'create',map,skin:0}));
 const code=a.c.room.code;assert.ok(service.receive(b.c,{type:'join',code,skin:7}));
 assert.ok(service.receive(a.c,{type:'ready',ready:true}));assert.ok(service.receive(b.c,{type:'ready',ready:true}));assert.ok(service.receive(a.c,{type:'start'}));
 return a.c.room;
}
test('Server assigns two identities and starts a server-owned local game',()=>{
 const t=make(),r=match(t,5);
 assert.equal(t.a.c.team,0);assert.equal(t.b.c.team,1);assert.equal(r.game.map.eng,'CANDY CANE SQUARE');
 assert.equal(r.game.mode,'local');assert.equal(r.game.state,'running');assert.deepEqual(r.game.hp,[1500,1500]);
 assert.equal(r.game.players[1].ability.maxEnergy,6);
 assert.ok(t.b.log.some(m=>m.type==='snapshot'&&m.map===5));
});
test('Room validates bounds, membership, capacity and join codes',()=>{
 const t=make();
 assert.equal(t.service.receive(t.a.c,{type:'create',map:99,skin:0}),false);
 assert.equal(t.service.receive(t.a.c,{type:'create',map:0,skin:-1}),false);
 assert.equal(t.service.receive(t.b.c,{type:'join',code:'FFFFFF',skin:0}),false);
 const r=match(t);
 const third=t.attach();
 assert.equal(t.service.receive(third.c,{type:'join',code:r.code,skin:1}),false);
 assert.equal(t.service.receive(t.a.c,{type:'create',map:0,skin:0}),false);
 assert.equal(r.members.filter(Boolean).length,2);
});
test('Commands cannot spoof team, HP, coordinates or replay sequence',()=>{
 const t=make(),r=match(t),g=r.game;
 assert.equal(t.service.receive(t.a.c,{type:'input',seq:1,command:'move',dir:1,team:1}),false);
 assert.equal(t.service.receive(t.a.c,{type:'input',seq:1,command:'move',dir:1,x:12,y:4}),false);
 assert.equal(t.service.receive(t.a.c,{type:'snapshot',hp:[1500,0]}),false);
 assert.equal(t.service.receive(t.a.c,{type:'input',seq:1,command:'move',dir:4}),false);
 assert.equal(t.service.receive(t.a.c,{type:'input',seq:1,command:'move',dir:1}),true);
 assert.equal(g.players[0].x,3);assert.equal(g.players[1].x,12);assert.deepEqual(g.hp,[1500,1500]);
 assert.equal(t.service.receive(t.a.c,{type:'input',seq:1,command:'move',dir:1}),false);
 assert.equal(g.players[0].x,3);
});
test('No inputs before match and no forged non-member commands',()=>{
 const t=make();
 t.service.receive(t.a.c,{type:'create',map:0,skin:0});
 assert.equal(t.service.receive(t.a.c,{type:'input',seq:1,command:'guide'}),false);
 t.service.receive(t.b.c,{type:'join',code:t.a.c.room.code,skin:0});
 const stranger=t.attach();
 assert.equal(t.service.receive(stranger.c,{type:'input',seq:1,command:'pulse'}),false);
});
test('Server respects energy, movement, gates and cooldowns',()=>{
 const t=make(),r=match(t),g=r.game,p=g.players[1];
 t.service.receive(t.b.c,{type:'input',seq:1,command:'guide'});
 assert.equal(p.energy,5);assert.equal(g.gates.get('12,4').team,1);
 t.service.receive(t.b.c,{type:'input',seq:2,command:'guide'});assert.equal(p.energy,5);
 t.service.receive(t.b.c,{type:'input',seq:3,command:'dash'});assert.equal(p.x,9);assert.ok(p.dash>0);
 const x=p.x;t.service.receive(t.b.c,{type:'input',seq:4,command:'dash'});assert.equal(p.x,x);
 assert.deepEqual(g.hp,[1500,1500]);
});
test('Server ticks, spawns, ends match and publishes detached snapshots',()=>{
 const t=make(),r=match(t);const first=t.service.snapshot(r);
 first.hp[0]=0;first.players[0].ability.maxEnergy=100;
 assert.deepEqual(r.game.hp,[1500,1500]);assert.equal(r.game.players[0].ability.maxEnergy,5);
 for(let i=0;i<30;i++)t.service.step(.05);
 assert.ok(r.game.time<149);assert.ok(r.game.cores.length>0);
 assert.ok(t.a.log.some(m=>m.type==='snapshot'&&m.tick>=20));
 r.game.hp[1]=0;t.service.step(.05);
 assert.equal(r.game.state,'ended');assert.equal(r.game.winner,0);assert.equal(r.endReason,'match_complete');
});
test('Disconnect ends running match with surviving member as winner',()=>{
 const t=make(),r=match(t);
 t.service.disconnect(t.a.c);
 assert.equal(r.game.state,'ended');assert.equal(r.game.winner,1);
 assert.equal(t.b.log.filter(m=>m.type==='snapshot').at(-1).endReason,'disconnect');
 assert.equal(t.service.receive(t.b.c,{type:'input',seq:1,command:'guide'}),false);
 t.advance(61000);t.service.step();
 assert.equal(t.service.rooms.size,0);assert.equal(t.b.c.room,null);
});
test('Waiting room expiry and limits prevent unlimited rooms or clients',()=>{
 const t=make({maxRooms:1,maxClients:2});
 t.service.receive(t.a.c,{type:'create',map:0,skin:0});
 assert.equal(t.service.receive(t.b.c,{type:'create',map:0,skin:0}),false);
 assert.equal(t.attach().c,null);
 t.advance(301000);t.service.step();assert.equal(t.service.rooms.size,0);
 assert.equal(t.a.c.room,null);
});
test('Rate limit silently drops excess input and resets after one second',()=>{
 const t=make();match(t);t.advance(1000);
 for(let i=1;i<=35;i++)t.service.receive(t.a.c,{type:'input',seq:i,command:'aim',dir:1});
 assert.equal(t.a.c.lastSeq,30);
 t.advance(1000);
 assert.equal(t.service.receive(t.a.c,{type:'input',seq:36,command:'aim',dir:2}),true);
 assert.equal(t.a.c.lastSeq,36);
});
