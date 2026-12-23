import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PLAYER_ART_SCALE,PICKUP_ART_SCALE,SANTA_ART_SCALE,REFERENCE_SNOW_FINAL_SURFACE,electricPulse} from '../dist/water-visual-style.mjs';
import {drawReferenceWater} from '../dist/reference-arena.mjs';
import {drawWaterSurface} from '../dist/water-surface.mjs';
import {drawSupplyItem,drawArenaSanta} from '../dist/zodiac-animation.mjs';
import {drawVillageAccumulation,villageSnowSurface} from '../dist/winter.mjs';
const source=path=>readFileSync(new URL('../dist/'+path,import.meta.url),'utf8');
function mock(){
 const calls=[],ctx=new Proxy({createLinearGradient(){return {addColorStop:(...a)=>calls.push(['stop',...a])}}},{get(o,k){return k in o?o[k]:(...a)=>calls.push([k,...a]);},set(o,k,v){calls.push([k,v]);o[k]=v;return true;}});
 return {calls,ctx};
}
test('Players are 50% of their v0.5.5 art size with unchanged simulator coordinates',()=>{
 assert.equal(PLAYER_ART_SCALE,.5);
 assert.match(source('zodiac-game.mjs'),/182\)\*q.scale\*PLAYER_ART_SCALE/);
 assert.match(source('zodiac-game.mjs'),/PLAYER_DISPLAY_SCALE=2\*PLAYER_ART_SCALE/);
});
test('All dropped item types scale uniformly around their pickup center by 1.5',()=>{
 assert.equal(PICKUP_ART_SCALE,1.5);
 for(const type of ['shoes','potion','balloon','cannon','blue','red']){
  const {calls,ctx}=mock();drawSupplyItem(ctx,{type,x:3},100,200,.5);
  assert.ok(calls.some(c=>c[0]==='scale'&&c[1]===3&&c[2]===3),type);
 }
 assert.match(source('zodiac-game.mjs'),/19\*target.scale\*PICKUP_ART_SCALE/);
 assert.match(source('zodiac-game.mjs'),/16\*q.scale\*PICKUP_ART_SCALE/);
});
test('Snow accumulation composites at full opacity and finishes above village roof lines',()=>{
 assert.match(source('zodiac-game.mjs'),/c.globalAlpha=1;c.drawImage\(referenceSnow/);
 assert.match(source('zodiac-game.mjs'),/REFERENCE_SNOW_FINAL_SURFACE,true/);
 for(let x=0;x<=1200;x+=20)assert.ok(villageSnowSurface(x,1,310,REFERENCE_SNOW_FINAL_SURFACE)<20);
 const {calls,ctx}=mock();drawVillageAccumulation(ctx,.5,1672,310,REFERENCE_SNOW_FINAL_SURFACE,true);
 const stops=calls.filter(c=>c[0]==='stop');assert.equal(stops.length,4);assert.ok(stops.every(c=>/^#[a-f\d]{6}$/i.test(c[2])));
});
test('Electricity pulses smoothly in yellow, is steady with reduced motion, and leaves normal water blue',()=>{
 assert.equal(electricPulse(0,true),electricPulse(10,true));assert.ok(electricPulse(.15625)>.8);assert.ok(electricPulse(.46875)<.35);
 for(const draw of [(c,w,t)=>drawReferenceWater(c,w,t),(c,w,t)=>drawWaterSurface(c,w,t,null,null)]){
  const wet=new Map([['3,4',{x:3,y:4,electric:true}],['4,4',{x:4,y:4,electric:false}]]);
  const {calls,ctx}=mock();draw(ctx,wet,.15625);
  assert.ok(calls.some(c=>c[0]==='fillStyle'&&String(c[1]).startsWith('rgba(255,213,25,')));
  assert.ok(calls.some(c=>c[0]==='strokeStyle'&&c[1]==='#fffce0'));
  const dry=mock();draw(dry.ctx,new Map([['4,4',{x:4,y:4,electric:false}]]),.15625);
  assert.ok(!dry.calls.some(c=>String(c[1]).startsWith('rgba(255,213,25,')));
 }
});
test('Santa and reindeer use 150% visual scale, with tied sack only on water-mode sleigh',()=>{
 assert.equal(SANTA_ART_SCALE,1.5);
 assert.match(source('zodiac-game.mjs'),/q.scale\*SANTA_ART_SCALE,q.scale\*SANTA_ART_SCALE/);
 assert.match(source('zodiac-animation.mjs'),/scale=\(\.72\+depth\*\.32\)\*SANTA_ART_SCALE/);
 assert.match(source('winter.mjs'),/santa\(c,true\)/);
 assert.match(source('winter.mjs'),/if\(withSack\)/);
});
