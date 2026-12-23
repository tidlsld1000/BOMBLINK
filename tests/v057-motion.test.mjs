import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ZodiacGame,MONSTER_COUNT,MONSTER_ORDER} from '../dist/zodiac-engine.mjs';
import {guardianMotion,danceMotion,spriteFrame,paintMotionFrame,paintDanceFrame,drawCrescent} from '../dist/arena-motion-v057.mjs';
import {EXTRA_MONSTER_BOUNDS,PLAYER_MOTION_BOUNDS} from '../dist/arena-assets-v057.mjs';
import {monsterVisualPhase} from '../dist/reference-arena.mjs';
const source=f=>readFileSync(new URL('../dist/'+f,import.meta.url),'utf8');
function mock(){const calls=[];const c=new Proxy({}, {get:(o,k)=>o[k]??((...a)=>calls.push([k,...a])),set:(o,k,v)=>(calls.push([k,v]),o[k]=v,true)});return {calls,c};}
test('Nine monsters alternate new and existing species across every five-spawn match',()=>{
 assert.equal(MONSTER_COUNT,9);assert.equal(new Set(MONSTER_ORDER).size,9);
 for(let offset=0;offset<9;offset++){
  const kinds=Array.from({length:5},(_,i)=>MONSTER_ORDER[(offset+i)%9]);
  assert.equal(new Set(kinds).size,5);assert.ok(kinds.filter(k=>k>=5).length>=2);
 }
 const g=new ZodiacGame({random:()=>.4});g.start();g.ai=()=>{};
 for(let i=0;i<300;i++)g.step(.05);
 assert.ok(g.monster);assert.equal(g.monster.dance,'zero-two');
 assert.ok(g.monster.kind>=0&&g.monster.kind<9);
});
test('All dances last exactly two seconds, burst at four and disappear at 4.7',()=>{
 for(const style of ['zero-two','shuffle','bounce']){
  assert.equal(danceMotion(1.99,style).active,false);
  assert.equal(danceMotion(2.2,style).active,true);
  assert.equal(danceMotion(3.99,style).active,true);
  assert.equal(danceMotion(4,style).active,false);
  assert.notEqual(danceMotion(2.2,style).hip,danceMotion(2.4,style).hip);
  assert.equal(danceMotion(3,style,true).active,false);
 }
 assert.equal(monsterVisualPhase(4).burst,true);assert.equal(monsterVisualPhase(4.7),null);
});
test('Moving guardians alternate actual contact sprites, walk/run and shock overrides the gait',()=>{
 const p={id:0,team:0,dir:1,motion:{at:0,duration:1},speedUntil:0};
 assert.equal(guardianMotion(p,.03).row,0);assert.equal(guardianMotion(p,.16).row,1);
 assert.equal(guardianMotion(p,.03).state,'walk');
 p.speedUntil=1;assert.equal(guardianMotion(p,.03).state,'run');
 p.dir=3;assert.equal(guardianMotion(p,.03).flip,true);
 assert.equal(guardianMotion(p,.03,true).row,2);assert.equal(guardianMotion(p,.03,true).state,'shock');
 assert.equal(guardianMotion(p,2).state,'idle');assert.equal(guardianMotion(p,.03,true,true).shake,0);
});
test('Each atlas crop is valid; motion draws distinct leg and upper-body parts, dance draws smooth warped strips',()=>{
 assert.equal(EXTRA_MONSTER_BOUNDS.length,4);assert.equal(PLAYER_MOTION_BOUNDS.length,12);
 for(const [x,y,x1,y1] of [...EXTRA_MONSTER_BOUNDS,...PLAYER_MOTION_BOUNDS])assert.ok(x>=0&&y>=0&&x1>x&&y1>y&&x1<=1&&y1<=1);
 const sheet={complete:true,naturalWidth:1448,naturalHeight:1086},frame=spriteFrame(sheet,PLAYER_MOTION_BOUNDS,4,3,0,0);
 const {calls,c}=mock();assert.ok(paintMotionFrame(c,frame,0,0,100,guardianMotion({id:0,team:0,dir:1,motion:{at:0,duration:1}},.1)));
 assert.equal(calls.filter(x=>x[0]==='drawImage').length,3);
 const d=mock();paintDanceFrame(d.c,frame,0,0,300,danceMotion(2.2,'zero-two'));
 assert.equal(d.calls.filter(x=>x[0]==='drawImage').length,18);
});
test('New scene, crescent, shock expression and atlas integration are wired',()=>{
 const s=source('zodiac-game.mjs');assert.match(s,/winter-reference-arena-v057.png/);assert.match(s,/winter-player-motion-v057.png/);assert.match(s,/winter-monsters-extra-v057.png/);assert.match(s,/drawCrescent\(c,1075,41,26\)/);assert.match(s,/fillText\('앗따거!'/);assert.match(s,/extraAtlas:extraMonsters/);
 const {calls,c}=mock();drawCrescent(c,100,50,25);assert.equal(calls.filter(x=>x[0]==='bezierCurveTo').length,2);
});
