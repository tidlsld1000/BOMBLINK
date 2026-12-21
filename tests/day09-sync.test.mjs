import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ArenaService} from '../server/authority.mjs';
import {OnlineView,OnlineSession} from '../dist/online-session.mjs';

function fixture(){
 const service=new ArenaService({code:()=>'ABC123',now:()=>0,rng:()=>.42});
 const al=[],bl=[],a=service.connect(m=>al.push(m)),b=service.connect(m=>bl.push(m));
 service.receive(a,{type:'create',map:0,skin:0});service.receive(b,{type:'join',code:'ABC123',skin:7});
 service.receive(a,{type:'ready',ready:true});service.receive(b,{type:'ready',ready:true});service.receive(a,{type:'start'});
 return {service,a,b,al,bl,r:a.room,g:a.room.game};
}
test('Online mouse commands are validated and remain server authoritative',()=>{
 const {service,a,b,g}=fixture();
 assert.equal(service.receive(a,{type:'input',seq:1,command:'target',x:15,y:4}),false);
 assert.equal(service.receive(a,{type:'input',seq:1,command:'target',x:4,y:4,team:1}),false);
 assert.equal(service.receive(a,{type:'input',seq:1,command:'target',x:4,y:4}),true);
 assert.deepEqual(g.players[0].target,{x:4,y:4});assert.equal(g.players[1].target,null);
 for(let i=0;i<12;i++)service.step(.05);
 assert.equal(g.players[0].x,4);assert.equal(g.players[1].x,12);
 assert.equal(service.receive(b,{type:'input',seq:1,command:'place',x:11,y:4}),true);
 assert.equal(g.gates.get('11,4').team,1);
 assert.equal(g.players[1].energy,5);
 service.receive(b,{type:'input',seq:2,command:'place',x:4,y:4});
 assert.equal(g.gates.has('4,4'),false);assert.equal(g.players[1].energy,5);
});
test('Snapshots contain display state, pending spawns and sequenced server events',()=>{
 const {service,a,al,r,g}=fixture();
 service.receive(a,{type:'input',seq:1,command:'guide'});service.step(.05);service.step(.05);
 const s=al.filter(m=>m.type==='snapshot').at(-1);
 assert.ok(s.elapsed>0);assert.deepEqual(s.spawnPending,g.spawnPending);
 assert.ok(s.events.some(e=>e.type==='gate'&&e.eventId===1));
 const next=service.snapshot(r);assert.deepEqual(s.events,next.events);
 next.events[0].text='tampered';assert.notEqual(r.eventLog[0].text,'tampered');
});
test('Online view rejects stale states and deduplicates events',()=>{
 const {service,a,al,g}=fixture();
 const view=new OnlineView('ABC123'),initial=al.find(m=>m.type==='snapshot');
 assert.ok(view.accept(initial,100));assert.equal(view.mode,'online');assert.equal(view.hp[0],1500);
 service.receive(a,{type:'input',seq:1,command:'guide'});service.step(.05);service.step(.05);
 const next=al.filter(m=>m.type==='snapshot').at(-1);
 assert.ok(view.accept(next,200));assert.equal(view.events.length,1);
 assert.equal(view.accept(initial,201),false);assert.equal(view.accept(next,202),false);
 service.step(.05);service.step(.05);
 assert.ok(view.accept(al.filter(m=>m.type==='snapshot').at(-1),300));assert.equal(view.events.length,1);
 assert.equal(view.renderLag(350),.05);assert.equal(view.renderLag(900),.1);
 const hp=g.hp[0];view.hp[0]=0;assert.equal(g.hp[0],hp);
});
test('Both clients accept same-tick terminal snapshot on disconnect',()=>{
 const {service,a,b,al,r}=fixture(),view=new OnlineView(r.code);
 const initial=al.find(m=>m.type==='snapshot');assert.ok(view.accept(initial,0));
 service.disconnect(b);const ended=al.filter(m=>m.type==='snapshot').at(-1);
 assert.equal(ended.tick,initial.tick);assert.ok(view.accept(ended,1));assert.equal(view.state,'ended');assert.equal(view.winner,0);
 assert.equal(view.accept(initial,2),false);
});
test('Client input messages carry no team, sequence is monotonic and hold movement throttled',()=>{
 const sent=[],listeners=new Map();let now=0;
 class FakeSocket{
  constructor(){this.readyState=0;}
  addEventListener(k,fn){listeners.set(k,fn);}
  send(s){sent.push(JSON.parse(s));}
  close(){this.readyState=3;}
 }
 const session=new OnlineSession({url:'ws://localhost/ws',WebSocketImpl:FakeSocket,now:()=>now});
 const {al}=fixture();
 session.request({type:'join',code:'ABC123',skin:7});
 session.socket.readyState=1;listeners.get('open')();
 session.receive({type:'joined',code:'ABC123',team:1,map:0});
 session.receive(al.find(m=>m.type==='snapshot'));
 assert.equal(session.team,1);
 assert.ok(session.command('move',{dir:3}));assert.equal(session.command('move',{dir:3}),false);
 now=120;assert.ok(session.command('move',{dir:3}));assert.ok(session.command('place',{x:11,y:4}));
 assert.deepEqual(sent.slice(1),[
  {type:'input',seq:1,command:'move',dir:3},
  {type:'input',seq:2,command:'move',dir:3},
  {type:'input',seq:3,command:'place',x:11,y:4}
 ]);
 session.close();assert.equal(session.command('move',{dir:3}),false);
});
test('Original UI contains online room controls, retains offline modes and excludes local simulation online',()=>{
 const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
 const ui=readFileSync(new URL('../dist/game.mjs',import.meta.url),'utf8');
 assert.ok(html.includes('V0.2.1 · DAY 10'));
 for(const id of ['onlinePanel','onlineCreate','onlineJoin','onlineCode','onlineLeave','onlineStatus','onlineTeam'])assert.equal(html.split('id="'+id+'"').length-1,1);
 for(const mode of ['ai','local','practice','online'])assert.ok(html.includes('data-mode="'+mode+'"'));
 assert.ok(ui.includes('if(!isOnline())game.step(dt)'));
 assert.ok(ui.includes("online.command('target',{x,y})"));
 assert.ok(ui.includes('game.canGuide(localTeam())'));
});
