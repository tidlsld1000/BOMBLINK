import test from 'node:test';
import assert from 'node:assert/strict';
import {ZodiacGame,WIDTH,HEIGHT,wall,glacierTile} from '../dist/zodiac-engine.mjs';
import {startServer} from '../server/index.mjs';
const advance=(g,seconds)=>{for(let i=0;i<Math.round(seconds/.05);i++)g.step(.05)};
test('Glacier wall is one tile wide and still separates both teams',()=>{
 for(let y=0;y<HEIGHT;y++){
  assert.ok(glacierTile(11,y));assert.ok(wall(11,y,0,'glacier'));
  assert.equal(glacierTile(12,y),false);assert.equal(wall(12,y,0,'glacier'),false);
  assert.ok(wall(11,y,0,'garden')&&wall(12,y,0,'garden'));
 }
});
test('One of nine monsters emerges every 15 seconds and gives each team one item',()=>{
 const g=new ZodiacGame({random:()=>.4});g.start();g.ai=()=>{};
 advance(g,14.95);assert.equal(g.monster,null);assert.equal(g.items.filter(i=>i.from?.x===11.5).length,0);
 const types=[];
 for(let event=0;event<5;event++){
  advance(g,.05);assert.ok(g.monster);types.push(g.monster.kind);
  assert.equal(g.monsterCount,event+1);
  advance(g,2);const recent=g.items.filter(i=>i.from?.x===11.5&&i.at>event*15+16.9);
  assert.deepEqual(recent.map(i=>i.team),[0,1]);
  assert.ok(recent.every(i=>i.from.x===11.5&&i.from.y===9));
  if(event<4)advance(g,12.95);
 }
 assert.equal(new Set(types).size,5);
});
test('Pausing freezes the monster clock',()=>{
 const g=new ZodiacGame();g.start();g.ai=()=>{};advance(g,14);g.pause();advance(g,5);
 assert.ok(g.elapsed<15);assert.equal(g.monster,null);g.pause();advance(g,1);assert.ok(g.monster);
});
test('New monster asset is served',async()=>{
 const s=await startServer({port:0});try{
  const r=await fetch(`http://127.0.0.1:${s.address.port}/winter-monsters-v050.png`);
  assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/^image\/png/);
 }finally{await s.close()}
});
