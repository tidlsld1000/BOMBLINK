import test from 'node:test';
import assert from 'node:assert/strict';
import {referencePoint,referenceFit,monsterVisualPhase,debrisTriangles,projectReferenceSurface,REF_WIDTH,REF_HEIGHT} from '../dist/reference-arena.mjs';
import {ZodiacGame,WIDTH,HEIGHT} from '../dist/zodiac-engine.mjs';
test('Reference scenery and play coordinates share one centered perspective',()=>{
 assert.equal(referencePoint(11.5,0).x,836);
 assert.equal(referencePoint(11.5,16).x,836);
 assert.ok(referencePoint(0,0).x>referencePoint(0,16).x);
 assert.ok(referencePoint(24,0).x<referencePoint(24,16).x);
 for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH-1;x++){
  assert.ok(referencePoint(x+.5,y+.5).x<referencePoint(x+1.5,y+.5).x);
  assert.ok(referencePoint(x+.5,y+.5).y<referencePoint(x+.5,y+1.5).y);
 }
});
test('The entire arena fits into desktop and mobile canvases',()=>{
 for(const [w,h] of [[1920,850],[360,640],[1280,520]]){
  const f=referenceFit(w,h);
  assert.ok(f.x>=-1e-7&&f.y>=-1e-7);
  assert.ok(f.x+f.scale*REF_WIDTH<=w+1e-7&&f.y+f.scale*REF_HEIGHT<=h+1e-7);
 }
});
test('Projected water and aim marker have identical row bounds',()=>{
 const calls=[];projectReferenceSurface({drawImage:(...args)=>calls.push(args)}, {width:24*48,height:16*48});
 assert.equal(calls.length,384);
 for(let i=0;i<calls.length;i+=2){
  const l=calls[i],r=calls[i+1];assert.equal(l[5]+l[7],836);assert.equal(r[5],836);assert.equal(l[6],r[6]);assert.ok(l[8]>0);
 }
});
test('Monster grows for two seconds, dances, bursts, then is removed',()=>{
 assert.equal(monsterVisualPhase(-.01),null);
 assert.equal(monsterVisualPhase(0).grow,0);
 assert.equal(monsterVisualPhase(1).grow,.5);
 assert.equal(monsterVisualPhase(2).grow,1);
 assert.equal(monsterVisualPhase(3.99).burst,false);
 assert.equal(monsterVisualPhase(4).burst,true);
 assert.ok(monsterVisualPhase(4.6).fade<.2);
 assert.equal(monsterVisualPhase(4.7),null);
});
test('Spinning ice shards have 3D face depths and disappear after the effect',()=>{
 const t=debrisTriangles(.7,836,610);
 assert.equal(t.length,38*8);
 assert.ok(t.every(f=>f.p.length===3&&f.p.every(p=>p.length===3)&&Number.isFinite(f.depth)));
 assert.ok(t.every((f,i)=>!i||f.depth>=t[i-1].depth));
 assert.equal(debrisTriangles(2.1,836,610).length,0);
 assert.ok(debrisTriangles(4.3,836,610).length>0);
});
test('Optional fourth-wall spawn drops items at its actual position and does not change collision',()=>{
 const g=new ZodiacGame({random:()=>.4});assert.equal(g.monsterRow,9);
 assert.equal(g.setMonsterRow(3),true);g.start();g.ai=()=>{};
 assert.equal(g.setMonsterRow(9),false);const wallBefore=g.isWall(11,3);
 for(let i=0;i<340;i++)g.step(.05);
 assert.equal(g.monster.row,3);
 assert.equal(g.monster.dropped,true);
 const items=g.items.filter(i=>i.from?.x===11.5);
 assert.deepEqual(items.map(i=>i.team),[0,1]);assert.ok(items.every(i=>i.from.y===3));
 assert.equal(g.isWall(11,3),wallBefore);assert.equal(g.isWall(10,3),false);
 g.reset();assert.equal(g.monsterRow,3);
});
