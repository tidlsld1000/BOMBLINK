import test from 'node:test';
import assert from 'node:assert/strict';
import {ZodiacGame,WIDTH,HEIGHT,wall,enemyTerritory,blastSize,flightPoint,ITEM_TYPES} from '../dist/zodiac-engine.mjs';
import {actionPhase,ITEM_STYLE} from '../dist/zodiac-animation.mjs';
const fresh=(random=()=>.4)=>{const g=new ZodiacGame({random});g.start();g.ai=()=>{};return g;};
const advance=(g,s)=>{for(let i=0;i<Math.round(s/.05);i++)g.step(.05);};
test('Every valid landing produces a complete enemy-side rectangle at every size',()=>{
 const g=fresh();
 for(const team of [0,1])for(let size of [2,4,5,6,7])for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
  if(wall(x,y)||!enemyTerritory(team,x))continue;
  g.water.clear();g.impact({team,size,charge:false},x,y);
  assert.equal(g.water.size,size*(size+1));
  const cells=[...g.water.values()],xs=cells.map(c=>c.x),ys=cells.map(c=>c.y);
  assert.equal(Math.max(...xs)-Math.min(...xs)+1,size);
  assert.equal(Math.max(...ys)-Math.min(...ys)+1,size+1);
  assert.ok(cells.every(c=>c.x>=0&&c.x<WIDTH&&c.y>=0&&c.y<HEIGHT&&enemyTerritory(team,c.x)));
 }
});
test('Fists stack up to seven, refresh and expire; throws snapshot size',()=>{
 const g=fresh(),p=g.players[0];
 for(let n=1;n<=6;n++){g.applyItem(p,'fist');assert.equal(blastSize(p,g.elapsed),Math.min(7,3+n));}
 p.ammo=1;assert.ok(g.throwBall(0));assert.equal(g.shots[0].size,7);
 advance(g,20.05);assert.equal(blastSize(p,g.elapsed),2);
 g.applyItem(p,'fist');assert.equal(blastSize(p,g.elapsed),4);
});
test('Shoes and blue capsules modify movement and expire',()=>{
 const g=fresh(),p=g.players[0];p.x=4;p.y=2;
 g.applyItem(p,'shoes');assert.ok(g.move(0,1));assert.ok(Math.abs(p.moveCd-.11/1.3)<1e-8);
 g.applyItem(p,'blue');p.moveCd=0;const x=p.x;assert.ok(g.move(0,1));assert.equal(p.x,x-1);
 g.random=()=>.9;g.applyItem(p,'blue');p.moveCd=0;assert.ok(g.move(0,1));
 assert.ok(Math.abs(p.moveCd-.11/1.3/.6)<1e-8);
 advance(g,10.05);p.moveCd=0;assert.ok(g.move(0,1));assert.ok(Math.abs(p.moveCd-.11/1.3)<1e-8);advance(g,5);p.moveCd=0;assert.ok(g.move(0,1));assert.ok(Math.abs(p.moveCd-.11)<1e-8);
});
test('Balloon buff grants three throws per supply for ten seconds',()=>{
 const g=fresh(),p=g.players[0];g.applyItem(p,'balloon');const supply=g.supplies.find(s=>s.team===0);p.x=supply.x;p.y=supply.y;
 advance(g,.6);g.collect(p);assert.equal(p.ammo,3);
 assert.ok(g.throwBall(0));assert.equal(p.ammo,2);p.throwCd=0;assert.ok(g.throwBall(0));assert.equal(p.ammo,1);p.throwCd=0;assert.ok(g.throwBall(0));assert.equal(p.ammo,0);
 p.ammo=3;advance(g,10);assert.equal(p.ammo,1);
});
test('Cannon targets the opposing team and red capsule grants two distinct effects',()=>{
 const g=fresh(),p=g.players[0],enemy=g.players[6];
 g.applyItem(p,'cannon');assert.equal(enemy.hp,550);
 const calls=[],apply=g.applyItem.bind(g);g.applyItem=(p,t)=>{if(t!=='red')calls.push(t);apply(p,t);};
 apply(p,'red');assert.equal(calls.length,2);assert.notEqual(calls[0],calls[1]);
 assert.ok(calls.every(t=>['shoes','potion','balloon'].includes(t)));
});
test('Santa crosses the garden every ten seconds and drops one item for each team',()=>{
 const g=new ZodiacGame({random:()=>.4,map:'garden'});g.start();g.ai=()=>{};advance(g,9.95);assert.equal(g.flight,null);assert.equal(g.items.length,0);
 advance(g,.05);assert.ok(g.flight);assert.ok(flightPoint(g.flight,0).x<0);
 advance(g,2);assert.equal(g.items.length,2);assert.deepEqual(g.items.map(i=>i.team),[0,1]);
 assert.ok(g.items.every(i=>ITEM_TYPES.includes(i.type)&&!wall(i.x,i.y,0,'garden')));
 advance(g,2.05);assert.equal(g.flight,null);
 advance(g,8);assert.equal(g.items.length,4);
 assert.equal(Object.keys(ITEM_STYLE).length,6);
});
test('Throw poses are attached to the throwing guardian and expire',()=>{
 const g=fresh();g.players[0].ammo=1;g.throwBall(0);
 assert.equal(actionPhase(g.actions,0,0),0);assert.equal(actionPhase(g.actions,6,0),null);
 advance(g,.75);assert.equal(actionPhase(g.actions,0,g.elapsed),null);
});
test('Movement interpolates at constant speed and turns from the current visual position',async()=>{
 const {visualPosition}=await import('../dist/zodiac-engine.mjs');
 const g=fresh(),p=g.players[0];p.x=4;p.y=2;
 assert.ok(g.move(0,1));assert.deepEqual(visualPosition(p,0),{x:4,y:2});
 const mid=visualPosition(p,.055);assert.ok(Math.abs(mid.x-4.5)<1e-8);
 assert.deepEqual(visualPosition(p,.11),{x:5,y:2});
 advance(g,.25);assert.ok(g.move(0,2));
 assert.deepEqual(visualPosition(p,g.elapsed),{x:5,y:2});
 assert.ok(Math.abs(visualPosition(p,g.elapsed+.055).y-2.5)<1e-8);
});
test('Each castle visits all six field regions before repeating and caps supplies',()=>{
 const g=fresh();g.ai=()=>{};g.supplies=[];g.supplyZones=[[],[]];
 const zones=[new Set(),new Set()];
 for(let i=0;i<6;i++)for(const team of [0,1]){
  assert.ok(g.spawnSupply(team));const s=g.supplies.at(-1);
  const local=team?23-s.x:s.x;zones[team].add((local<4?0:local<8?1:2)+3*Math.floor(s.y/7));
 }
 assert.deepEqual(zones.map(s=>s.size),[6,6]);
 for(let i=0;i<12;i++)g.spawnSupply(0);
 assert.equal(g.supplies.filter(s=>s.team===0).length,8);
 assert.equal(new Set(g.supplies.map(s=>s.x+','+s.y)).size,g.supplies.length);
});
