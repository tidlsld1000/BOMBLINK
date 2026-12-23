import test from 'node:test';
import assert from 'node:assert/strict';
import {ZodiacGame,HEIGHT,SUPPLY_INTERVAL,blastSize} from '../dist/zodiac-engine.mjs';
import {speakShock} from '../dist/shock-voice.mjs';
const tick=(g,s)=>{for(let i=0;i<Math.round(s/.05);i++)g.step(.05)};

test('The extra row is reachable and the ice wall covers all sixteen rows',()=>{
 const g=new ZodiacGame();assert.equal(HEIGHT,16);
 assert.equal(g.isWall(5,0),false);assert.equal(g.isWall(5,15),false);
 for(let y=0;y<HEIGHT;y++)assert.equal(g.isWall(11,y),true);
});
test('Balloon production scales exactly with team size per team',()=>{
 const counts=[];
 for(const n of [1,2,3,4,5,6]){
  const g=new ZodiacGame({teamSize:n});g.start();g.ai=()=>{};
  const c=[0,0];g.spawnSupply=team=>{c[team]++;return true};tick(g,8.05);counts.push(c);
 }
 for(let i=0;i<6;i++)assert.deepEqual(counts[i],[3*(i+1),3*(i+1)]);
 assert.ok(SUPPLY_INTERVAL>0);
});
test('Potion stacks refresh 20 seconds and cap at 7 by 8',()=>{
 const g=new ZodiacGame();g.start();g.ai=()=>{};const p=g.players[0];
 assert.equal(blastSize(p,0),2);
 for(const width of [4,5,6,7,7]){g.applyItem(p,'potion');assert.equal(blastSize(p,g.elapsed),width);}
 tick(g,19);g.applyItem(p,'potion');tick(g,1.1);assert.equal(blastSize(p,g.elapsed),7);
 tick(g,19);assert.equal(blastSize(p,g.elapsed),2);
});
test('Cannon damages every living opponent exactly 150 and leaves allies untouched',()=>{
 const g=new ZodiacGame({teamSize:6});g.start();const p=g.players[0];g.applyItem(p,'cannon');
 assert.ok(g.players.filter(q=>q.team===1).every(q=>q.hp===550));
 assert.ok(g.players.filter(q=>q.team===0).every(q=>q.hp===700));
 assert.equal(g.events.filter(e=>e.type==='cannon').length,1);
});
test('Santa and the monster each drop once per team on their own schedule',()=>{
 const g=new ZodiacGame({random:()=>.4});g.start();g.ai=()=>{};
 tick(g,12.05);assert.equal(g.items.length,2);assert.ok(g.items.every(i=>i.from.x!==11.5));
 tick(g,2.95);assert.ok(g.monster);assert.equal(g.monster.dropped,false);
 tick(g,1.95);assert.equal(g.monster.dropped,false);tick(g,.05);assert.equal(g.monster.dropped,true);
 const drops=g.items.filter(i=>i.from.x===11.5);assert.deepEqual(drops.map(i=>i.team),[0,1]);
 tick(g,2.75);assert.equal(g.monster,null);
});
test('Shock voice uses Korean speech, respects mute, busy state and cooldown',()=>{
 const heard=[],synth={speaking:false,getVoices:()=>[{lang:'ko-KR'}],speak:u=>heard.push(u)};
 class U{constructor(text){this.text=text}}
 const args={synth,Utterance:U,enabled:true,active:true,now:4,last:0};
 assert.equal(speakShock(args),4);assert.equal(heard[0].lang,'ko-KR');assert.match(heard[0].text,/따거/);
 assert.equal(speakShock({...args,now:5,last:4}),4);
 assert.equal(speakShock({...args,enabled:false}),0);
 assert.equal(speakShock({...args,synth:{...synth,speaking:true}}),0);
 assert.equal(speakShock({...args,synth:null}),0);
});
