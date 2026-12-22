import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,CASTLE_MAX_HP,SPEED_MAX_LEVEL,SPEED_PER_LEVEL,SUPPLY_TYPES} from '../dist/engine.mjs';
import {flightPosition} from '../dist/winter.mjs';
const fresh=(opts={})=>{const g=new Game({mode:'local',...opts});g.start();return g;};
function take(g,team,type){const p=g.players[team];g.items.push({x:p.x,y:p.y,type,life:14});g.collect(p);}
test('Blue and green plates start up and rotate in opposite directions',()=>{
 for(const team of [0,1]){
  const g=fresh(),p=g.players[team];Object.assign(p,{x:7,y:4,dir:2});
  for(const dir of team===0?[0,1,2,3,0]:[0,3,2,1,0]){
   p.cooldown=0;assert.equal(g.guide(team),true);assert.equal(g.gates.get('7,4').dir,dir);
  }
  assert.equal(p.energy,4);
 }
});
test('Blocked directions are skipped for both teams',()=>{
 for(const team of [0,1]){
  const g=fresh(),p=g.players[team];Object.assign(p,{x:2,y:2});
  assert.equal(g.guide(team),true);assert.equal(g.gates.get('2,2').dir,0);
  p.cooldown=0;assert.equal(g.guide(team),true);assert.equal(g.gates.get('2,2').dir,team===0?2:3);
 }
});
test('Skates increase only the collector speed and cap at three levels',()=>{
 for(const team of [0,1]){
  const g=fresh({characterAbilities:true}),p=g.players[team],other=g.players[1-team],base=p.ability.moveTime,otherTime=other.ability.moveTime;
  for(let i=1;i<=5;i++){take(g,team,'skate');const level=Math.min(i,SPEED_MAX_LEVEL);
   assert.equal(p.speedLevel,level);assert.equal(p.ability.moveTime,base/(1+SPEED_PER_LEVEL*level));}
  assert.equal(other.ability.moveTime,otherTime);assert.equal(other.speedLevel,0);
 }
});
test('Lightning and spanner affect the correct castle and clamp values',()=>{
 for(const team of [0,1]){
  const g=fresh();g.hp=[500,500];take(g,team,'lightning');assert.equal(g.hp[1-team],400);assert.equal(g.hp[team],500);
  take(g,team,'spanner');assert.equal(g.hp[team],650);
  g.hp[team]=1490;take(g,team,'spanner');assert.equal(g.hp[team],CASTLE_MAX_HP);
  g.hp[1-team]=25;take(g,team,'lightning');assert.equal(g.hp[1-team],0);
  g.step(.1);assert.equal(g.state,'ended');assert.equal(g.winner,team);
 }
});
test('Santa drops only over the field and falling supplies cannot be collected',()=>{
 const g=fresh({rng:()=>.4});g.elapsed=0;assert.equal(g.spawnItem(),true);
 const item=g.items[0];assert.ok(SUPPLY_TYPES.includes(item.type));assert.equal(item.x,Math.floor(flightPosition(0).x/60));
 const p=g.players[0];Object.assign(p,{x:item.x,y:item.y});g.collect(p);assert.equal(g.items.length,1);
 g.spawnClock=1000;g.itemClock=1000;for(let i=0;i<13;i++)g.step(.1);
 assert.equal(g.items.length,0);assert.equal(g.stats[0].items,1);
 g.elapsed=10;assert.equal(g.spawnItem(),false);
});
test('All supply types can be dropped and no legacy items are spawned',()=>{
 for(const [v,type] of [[.01,'skate'],[.4,'lightning'],[.9,'spanner']]){
  const g=fresh({rng:()=>v});assert.equal(g.spawnItem(),true);assert.equal(g.items[0].type,type);
 }
});
