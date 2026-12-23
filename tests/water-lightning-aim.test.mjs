import test from 'node:test';
import assert from 'node:assert/strict';
import {ZodiacGame,targetForPower} from '../dist/zodiac-engine.mjs';
import {shootingStarAt} from '../dist/winter.mjs';

test('A lightning pickup alone can be fired and is consumed, for both teams',()=>{
 for(const id of [0,6]){
  const g=new ZodiacGame({random:()=>.4});g.start();g.ai=()=>{};
  const p=g.players[id];p.ammo=0;p.charged=false;g.lightning.push({x:p.x,y:p.y,expires:30});
  g.collect(p);assert.equal(p.charged,true);assert.equal(p.ammo,0);
  const expected=targetForPower(g.throwTargets(id),.64);
  assert.equal(g.throwBall(id,.64),true);
  const shot=g.shots.at(-1);assert.equal(shot.lightningOnly,true);assert.equal(shot.charge,true);
  assert.deepEqual([shot.targetX,shot.targetY],[expected.x,expected.y]);
  assert.equal(p.ammo,0);assert.equal(p.charged,false);
  for(let t=0;t<3;t+=.05)g.step(.05);
  assert.ok(g.water.get(`${expected.x},${expected.y}`)?.electric);
 }
});
test('Both pickups are consumed together; empty inventory cannot fire',()=>{
 const g=new ZodiacGame();g.start();const p=g.players[0];p.ammo=1;p.charged=true;
 assert.ok(g.throwBall(0));assert.equal(p.ammo,0);assert.equal(p.charged,false);
 assert.equal(g.shots[0].lightningOnly,false);p.throwCd=0;assert.equal(g.throwBall(0),false);
});
test('Displayed aim and fired destination use the same target at boundaries',()=>{
 for(const id of [0,6])for(const power of [0,.01,.1,.25,.499,.5,.501,.75,.99,1]){
  const g=new ZodiacGame();g.start();const p=g.players[id];p.ammo=1;
  const target=targetForPower(g.throwTargets(id),power);
  assert.ok(g.throwBall(id,power));assert.deepEqual([g.shots[0].targetX,g.shots[0].targetY],[target.x,target.y]);
 }
});
test('A shooting star appears alone for a short period and respects reduced motion',()=>{
 assert.equal(shootingStarAt(4.9,1200),null);
 assert.ok(shootingStarAt(5.5,1200));assert.equal(shootingStarAt(6.3,1200),null);
 assert.ok(shootingStarAt(17.5,1200));assert.equal(shootingStarAt(17.5,1200,true),null);
});

test('A bot can throw lightning without a balloon',()=>{
 const g=new ZodiacGame();g.start();const p=g.players[6],enemy=g.players[0];
 p.ammo=0;p.charged=true;p.y=enemy.y=7;p.moveCd=0;p.throwCd=0;
 g.ai(p);assert.equal(g.shots.length,1);assert.equal(g.shots[0].lightningOnly,true);
});
