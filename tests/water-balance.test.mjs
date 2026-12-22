import test from 'node:test';
import assert from 'node:assert/strict';
import {ZodiacGame,BASE_MOVE_SECONDS,blastSize,waterLife,wall} from '../dist/zodiac-engine.mjs';
import {readFile} from 'node:fs/promises';
test('Player moves approximately twice as fast at 60 fps',()=>{
 const g=new ZodiacGame();g.start();g.ai=()=>{};const p=g.players[0];p.x=3;p.y=7;
 let moves=0;
 for(let i=0;i<600;i++){
  const x=p.x;g.step(1/60,{dir:p.x===3?1:3});if(p.x!==x)moves++;
 }
 assert.equal(BASE_MOVE_SECONDS,.11);
 assert.ok(moves>=85&&moves<=92,'moves in ten seconds: '+moves);
});
test('All blast sizes have the requested lifetimes and persist without shortening',()=>{
 const g=new ZodiacGame();g.start();g.ai=()=>{};const p=g.players[0];
 assert.deepEqual([3,4,5,6,7].map(waterLife),[15,20,25,30,35]);
 assert.equal(blastSize(p,0),3);
 for(let n=1;n<=4;n++){g.applyItem(p,'fist');assert.equal(blastSize(p,0),3+n);}
 g.impact({team:0,size:7,charge:true},16,7);
 assert.equal(g.water.size,49);
 const tile=g.water.get('16,7');assert.equal(tile.expires,35);
 g.impact({team:0,size:3,charge:false},16,7);assert.equal(g.water.get('16,7').expires,35);
 assert.ok([...g.water.values()].filter(w=>wall(w.x,w.y)).every(w=>!w.electric));
});
test('Water page uses a single village panorama',async()=>{
 const html=await readFile(new URL('../dist/water.html',import.meta.url),'utf8');
 const ui=await readFile(new URL('../dist/zodiac-game.mjs',import.meta.url),'utf8');
 assert.match(html,/winter-festival-village.webp/);assert.match(ui,/drawVillageBackdrop/);
 assert.doesNotMatch(ui,/Mirror adjacent landscape/);
});
