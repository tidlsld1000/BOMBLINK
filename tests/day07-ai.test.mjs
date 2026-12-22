import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Game,DIFFICULTIES,coreDamage} from '../dist/engine.mjs';

function fresh(opts={}){
 const g=new Game({difficulty:2,mode:'ai',characterAbilities:true,rng:()=>.43,...opts});
 g.start();g.spawnClock=g.itemClock=g.aiClock=9999;return g;
}
function core(g,x,y,team,dir=1,level=0){
 const c={id:++g.nextId,x,y,px:x,py:y,team,dir,manual:1,waypoint:null,life:25,level,conversions:level*50,wait:.38,blockedTurns:0};
 g.cores.push(c);return c;
}
function moveAI(g,x,y){Object.assign(g.players[1],{x,y,px:x,py:y,move:0});}

test('Three AI difficulty profiles preserve fair game rules',()=>{
 assert.deepEqual(DIFFICULTIES.map(d=>d.tactics),[0,1,2]);
 assert.deepEqual(DIFFICULTIES.map(d=>d.horizon),[1,2,3]);
 assert.ok(DIFFICULTIES[0].rate>DIFFICULTIES[1].rate&&DIFFICULTIES[1].rate>DIFFICULTIES[2].rate);
 for(let difficulty=0;difficulty<3;difficulty++){
  const g=fresh({difficulty,skin:7,enemySkin:7});
  assert.deepEqual(g.players[0].ability,g.players[1].ability);
  assert.deepEqual(g.hp,[1500,1500]);
 }
});
test('Forecast reads visible gates without mutating match state',()=>{
 const g=fresh(),c=core(g,7,4,0);
 g.gates.set('8,4',{x:8,y:4,team:1,dir:0,life:14});
 const before=JSON.stringify([g.cores,[...g.gates],g.hp,g.stats,g.events]);
 const tiles=g.aiForecast(c,3);
 assert.deepEqual(tiles.slice(0,3),[{x:7,y:4,step:0,team:0},{x:8,y:4,step:1,team:0},{x:8,y:3,step:2,team:1}]);
 assert.equal(JSON.stringify([g.cores,[...g.gates],g.hp,g.stats,g.events]),before);
});
test('Hard AI ranks the large bear above a non-imminent basic bear',()=>{
 const g=fresh();moveAI(g,8,4);
 const basic=core(g,10,4,0,1,0),large=core(g,8,3,0,1,2);
 assert.equal(coreDamage(large),70);assert.equal(g.aiThreats()[0],large);
 g.players[1].pulse=1;g.enemyAI();
 assert.equal(g.gates.get('8,3')?.team,1);
 assert.equal(basic.team,0);assert.equal(large.team,0);
});
test('Hard AI uses Frost full legal pulse range, not a fixed radius',()=>{
 const g=fresh({enemySkin:5});const c=core(g,8,4,0,1,2);
 const p=g.players[1];assert.equal(p.ability.pulseRange,4);
 g.enemyAI();
 assert.equal(c.team,1);assert.equal(c.level,2);assert.equal(p.pulse,p.ability.pulseCooldown);
});
test('Normal pulse uses close threats and easy AI does not pulse',()=>{
 for(const difficulty of [0,1]){
  const g=fresh({difficulty}),c=core(g,10,4,0);
  g.enemyAI();
  assert.equal(c.team,difficulty===1?1:0);
  assert.equal(g.players[1].pulse,difficulty===1?g.players[1].ability.pulseCooldown:0);
 }
});
test('Hard intercept uses real gate energy and captures only on actual core advance',()=>{
 const g=fresh(),p=g.players[1],c=core(g,10,4,0);
 p.pulse=1;const energy=p.energy;g.enemyAI();
 assert.equal(p.energy,energy-1);assert.equal(g.gates.get('10,4')?.team,1);
 assert.equal(c.team,0);
 assert.ok(g.advance(c));assert.equal(c.team,1);assert.equal(c.conversions,1);
});
test('Hard AI counter-gate protects an approaching friendly core',()=>{
 const g=fresh();moveAI(g,8,4);
 core(g,8,4,1,3,1);
 g.gates.set('7,4',{x:7,y:4,team:0,dir:1,life:14});
 const energy=g.players[1].energy;g.enemyAI();
 assert.equal(g.gates.get('7,4')?.team,1);
 assert.equal(g.players[1].energy,energy-1);
});
test('Hard AI obtains battery only by reaching the item',()=>{
 const g=fresh({enemySkin:7}),p=g.players[1];
 p.energy=0;g.items.push({x:11,y:4,type:'battery',life:10});
 g.enemyAI();assert.equal(p.x,11);assert.equal(p.energy,p.ability.maxEnergy);assert.equal(g.items.length,0);
});
test('AI chooses defence under pressure, attack when behind late',()=>{
 const g=fresh();assert.equal(g.aiStance(),'balanced');
 g.time=20;g.hp[1]=1000;assert.equal(g.aiStance(),'attack');
 g.hp[1]=300;assert.equal(g.aiStance(),'defend');
});
test('Hard AI uses legal straight dash; normal AI walks the same corridor',()=>{
 for(const difficulty of [1,2]){
  const g=fresh({difficulty}),p=g.players[1];g.time=20;g.hp[1]=1000;
  g.enemyAI();
  assert.equal(p.x,difficulty===2?9:11);
  assert.equal(p.dash,difficulty===2?p.ability.dashCooldown:0);
 }
});
test('AI does not act in local, practice, paused or ended games',()=>{
 for(const [mode,state] of [['practice','running'],['local','running'],['ai','paused'],['ai','ended']]){
  const g=fresh({mode});core(g,10,4,0);g.state=state;
  const before=JSON.stringify([g.players,g.cores,g.stats,g.hp,[...g.gates]]);
  g.enemyAI();
  assert.equal(JSON.stringify([g.players,g.cores,g.stats,g.hp,[...g.gates]]),before);
 }
});
test('AI difficulty labels and Day07 release visible',()=>{
 const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
 assert.match(html,/V0\.2\.\d+ · DAY \d+/);
 for(const s of ['쉬움 · 기본 추적','보통 · 예측 방어','어려움 · 전술 AI'])assert.ok(html.includes(s));
});
