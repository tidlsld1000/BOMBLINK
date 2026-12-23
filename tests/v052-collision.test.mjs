import test from 'node:test';
import assert from 'node:assert/strict';
import {ZodiacGame,MAX_HP,HEIGHT} from '../dist/zodiac-engine.mjs';
import {readFile} from 'node:fs/promises';

test('Players can overlap, cross one another, and AI can route through them',()=>{
 const g=new ZodiacGame({teamSize:2});g.start();g.ai=()=>{};
 const a=g.players[0],b=g.players[1];Object.assign(a,{x:4,y:5,moveCd:0});Object.assign(b,{x:5,y:5,moveCd:0});
 assert.equal(g.move(a.id,1),true);assert.deepEqual([a.x,a.y],[b.x,b.y]);
 assert.equal(g.move(b.id,3),true);assert.deepEqual([b.x,b.y],[4,5]);
 Object.assign(a,{x:4,y:5,moveCd:0});Object.assign(b,{x:5,y:5,moveCd:0});
 assert.equal(g.route(a,(x,y)=>x===6&&y===5),1);
});
test('Walls remain solid while all active players start at 700 HP',()=>{
 const g=new ZodiacGame({teamSize:6});g.start();g.ai=()=>{};
 assert.equal(MAX_HP,700);assert.equal(HEIGHT,16);
 assert.ok(g.players.every(p=>p.hp===700));
 const p=g.players[0];Object.assign(p,{x:10,y:5,moveCd:0});assert.equal(g.move(p.id,1),false);
});
test('Water mode opts out of castle health bars; player bars have seven segments',async()=>{
 const game=await readFile(new URL('../dist/zodiac-game.mjs',import.meta.url),'utf8');
 const css=await readFile(new URL('../dist/zodiac.css',import.meta.url),'utf8');
 assert.match(game,/drawCastle3D\(c,castleArea\(team\),team,T,0,0\)/);
 assert.match(game,/for\(let i=1;i<7;i\+\+\)/);
 assert.match(css,/100% \/ 7/);
});
