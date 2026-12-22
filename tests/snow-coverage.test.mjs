import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Game,FESTIVAL_MAP,MATCH_DURATION} from '../dist/engine.mjs';
import {sceneSnowflakes,villageSnowSurface,drawVillageAccumulation} from '../dist/winter.mjs';
import {ArenaService} from '../server/authority.mjs';

test('Snow rises monotonically and covers the village by 90 seconds',()=>{
 assert.equal(MATCH_DURATION,90);
 for(let x=0;x<=1200;x+=20){
  const levels=[0,.25,.5,.75,1].map(p=>villageSnowSurface(x,p));
  for(let i=1;i<levels.length;i++)assert.ok(levels[i]<levels[i-1]);
  assert.ok(levels[0]>440);assert.ok(levels[4]<125);
 }
 const g=new Game({map:FESTIVAL_MAP,mode:'practice'});g.start();g.spawnClock=1000;g.itemClock=1000;
 for(let i=0;i<899;i++)g.step(.1);
 assert.equal(g.state,'running');const elapsed=g.elapsed;g.pause();g.step(.1);assert.equal(g.elapsed,elapsed);g.pause();
 for(let i=0;i<3;i++)g.step(.1);
 assert.equal(g.state,'ended');assert.equal(g.elapsed,90);assert.equal(g.time,0);assert.equal(g.endReason,'snowfall');
});
test('Snow coverage has no initial layer and draws a textured bank as it rises',()=>{
 let fills=0;const gradient={addColorStop(){}};
 const c=new Proxy({createLinearGradient(){return gradient},fill(){fills++}},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
 drawVillageAccumulation(c,0);assert.equal(fills,0);
 drawVillageAccumulation(c,.5);assert.ok(fills>100);
 assert.ok(sceneSnowflakes(0).flakes.length>300);
});
test('Right tree has two stockings and lights',async()=>{
 const html=await readFile(new URL('../dist/classic.html',import.meta.url),'utf8');
 assert.equal((html.match(/class="stocking"/g)??[]).length,2);
 assert.match(html,/class="tree-lights"/);assert.match(html,/id="villageSnow"/);
});
test('Online snowfall ends authoritatively and records a normal completed match',()=>{
 let records=[];
 const service=new ArenaService({code:()=>'ABC123',rng:()=>.43,recordResult:r=>records.push(r)});
 const a=service.connect(()=>{},{id:'a',nickname:'Alpha'}),b=service.connect(()=>{},{id:'b',nickname:'Beta'});
 service.receive(a,{type:'create',map:FESTIVAL_MAP,skin:0});
 service.receive(b,{type:'join',code:'ABC123',skin:1});
 service.receive(a,{type:'ready',ready:true});service.receive(b,{type:'ready',ready:true});service.receive(a,{type:'start'});
 const r=a.room;assert.equal(r.game.duration,90);
 r.game.elapsed=89.95;r.game.time=.05;service.step(.1);
 assert.equal(r.game.state,'ended');assert.equal(r.endReason,'snowfall');
 assert.equal(service.snapshot(r).endReason,'snowfall');assert.equal(records.length,1);assert.equal(records[0].reason,'match_complete');
});
