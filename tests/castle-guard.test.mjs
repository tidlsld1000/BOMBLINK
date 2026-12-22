import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,CASTLE_MAX_HP,CASTLE_GUARD_THRESHOLD,CASTLE_GUARD_SECONDS,coreStepTime} from '../dist/engine.mjs';
const fresh=()=>{const g=new Game({mode:'local'});g.start();g.spawnClock=1000;g.itemClock=1000;return g;};
test('Each castle guards after 200 actual damage for two seconds',()=>{
 for(const victim of [0,1]){
  const g=fresh(),attacker=1-victim;
  assert.equal(CASTLE_MAX_HP,700);assert.equal(CASTLE_GUARD_THRESHOLD,200);assert.equal(CASTLE_GUARD_SECONDS,2);
  for(let i=0;i<4;i++)assert.equal(g.damageCastle(victim,50,attacker,0,0),50);
  assert.equal(g.hp[victim],500);assert.equal(g.invulnerable[victim],2);
  assert.equal(g.invulnerable[attacker],0);
  assert.equal(g.damageCastle(victim,150,attacker,0,0),0);assert.equal(g.stats[attacker].damage,200);
  for(let i=0;i<10;i++)g.step(.1);assert.ok(Math.abs(g.invulnerable[victim]-1)<1e-9);
  for(let i=0;i<10;i++)g.step(.1);assert.equal(g.damageCastle(victim,50,attacker,0,0),50);
  assert.equal(g.damageSinceGuard[victim],50);
 }
});
test('Shields and immunity do not charge guard; lightning respects immunity',()=>{
 const g=fresh();g.shields[1]=1;
 assert.equal(g.damageCastle(1,150,0,0,0),0);assert.equal(g.damageSinceGuard[1],0);
 g.damageCastle(1,100,0,0,0);g.damageCastle(1,100,0,0,0);
 const p=g.players[0];g.items=[{x:p.x,y:p.y,type:'lightning'}];g.collect(p);
 assert.equal(g.hp[1],500);assert.equal(g.damageSinceGuard[1],0);
});
test('A lethal hit ends the match and overshoot starts a single guard',()=>{
 const g=fresh();g.damageCastle(1,150,0,0,0);g.damageCastle(1,80,0,0,0);
 assert.equal(g.hp[1],470);assert.equal(g.invulnerable[1],2);assert.equal(g.damageSinceGuard[1],0);
 const h=fresh();h.hp[1]=30;assert.equal(h.damageCastle(1,50,0,0,0),30);
 h.step(.1);assert.equal(h.state,'ended');assert.equal(h.winner,0);
});
test('Upgrades shorten the remaining movement interval',()=>{
 const g=fresh(),c={team:0,level:0,conversions:49,life:10,wait:.19,x:4,y:4};
 g.capture(c,1);assert.equal(c.level,1);assert.ok(Math.abs(c.wait/coreStepTime(c)-.5)<1e-9);
 c.conversions=99;g.capture(c,0);assert.equal(c.level,2);
 assert.ok(Math.abs(c.wait/coreStepTime(c)-.5)<1e-9);
});
