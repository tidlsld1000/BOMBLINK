import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Game,maps,FESTIVAL_MAP,arenaSize,baseAreasFor,DIRS} from '../dist/engine.mjs';
import {drawFestivalGround,drawFestivalWalls} from '../dist/festival.mjs';

test('Festival expands both axes and preserves the original maps',()=>{
 const m=maps[FESTIVAL_MAP];assert.equal(FESTIVAL_MAP,6);
 assert.deepEqual(arenaSize(m),{width:20,height:12});
 assert.equal(m.winterTheme,'festival');assert.equal(maps[0].width,undefined);
 const g=new Game({map:FESTIVAL_MAP});
 assert.equal(g.walls.size,m.walls.length);
 for(const [x,y] of m.walls){
  assert.ok(x>=0&&x<20&&y>=0&&y<12);assert.equal(g.baseTeam(x,y),-1);
  assert.ok(g.walls.has((19-x)+','+y));
 }
 for(const a of baseAreasFor(m))assert.equal(a.w*a.h,6);
});
test('All walkable festival tiles are reachable by both teams',()=>{
 const g=new Game({map:FESTIVAL_MAP,mode:'local'});g.start();
 for(const p of g.players)for(let y=0;y<g.height;y++)for(let x=0;x<g.width;x++)
  if(g.open(x,y,true))assert.notEqual(g.path(p.x,p.y,x,y,true),null,`${p.team}: ${x},${y}`);
 assert.ok(g.open(17,3,true));assert.ok(g.open(10,10,true));
});
test('Festival gates rotate in team order and supplies retain their effects',()=>{
 const g=new Game({map:FESTIVAL_MAP,mode:'local'});g.start();
 for(let t=0;t<2;t++){
  const p=g.players[t];Object.assign(p,{x:2,y:3,cooldown:0,energy:5});
  const dirs=[];
  for(let i=0;i<4;i++){p.cooldown=0;assert.ok(g.guide(t));dirs.push(g.gates.get('2,3').dir)}
  assert.deepEqual(dirs,t===0?[0,1,2,3]:[0,3,2,1]);
  g.hp[t]=500;g.hp[1-t]=500;
  for(const type of ['skate','lightning','spanner']){g.items=[{x:p.x,y:p.y,type}];g.collect(p)}
  assert.equal(p.speedLevel,1);assert.equal(g.hp[t],650);assert.equal(g.hp[1-t],400);
 }
});
test('Festival artwork draws finite coordinates and does not mutate the map',()=>{
 const m=maps[FESTIVAL_MAP],before=JSON.stringify(m);
 let calls=0;const gradient={addColorStop(){}};
 const c=new Proxy({createLinearGradient(){return gradient}},{get:(o,k)=>o[k]??((...args)=>{
  calls++;for(const a of args)if(typeof a==='number')assert.ok(Number.isFinite(a));
 }),set:(o,k,v)=>(o[k]=v,true)});
 drawFestivalGround(c,m.width,m.height);drawFestivalWalls(c,m.walls);
 assert.ok(calls>1000);assert.equal(JSON.stringify(m),before);
});
test('Single-player keyboard uses arrows and Space; local controls remain available',()=>{
 const ui=readFileSync(new URL('../dist/game.mjs',import.meta.url),'utf8');
 assert.match(ui,/options.mode!=='local'&&k in P1\)return/);
 assert.match(ui,/k===' '\)\{action\('place'\)/);
 assert.match(ui,/arrowup:0,arrowright:1,arrowdown:2,arrowleft:3/);
});
