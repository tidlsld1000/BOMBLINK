import test from 'node:test';
import assert from 'node:assert/strict';
import {glacierFrameEdges} from '../dist/glacier-frame.mjs';
import {ZodiacGame,WIDTH,HEIGHT} from '../dist/zodiac-engine.mjs';

test('Decorative frame follows every edge and does not add field cells',()=>{
 const edges=glacierFrameEdges(WIDTH*48,HEIGHT*48,48);
 assert.equal(edges.filter(e=>e.side==='top').length,WIDTH);
 assert.equal(edges.filter(e=>e.side==='bottom').length,WIDTH);
 assert.equal(edges.filter(e=>e.side==='left').length,HEIGHT);
 assert.equal(edges.filter(e=>e.side==='right').length,HEIGHT);
 for(const e of edges){
  if(e.side==='top')assert.ok(e.dy<0);
  if(e.side==='bottom')assert.ok(e.dy>0);
  if(e.side==='left')assert.ok(e.dx<0);
  if(e.side==='right')assert.ok(e.dx>0);
 }
});
test('A visible monster does not block player movement or add damage',()=>{
 const g=new ZodiacGame();g.start();g.ai=()=>{};const p=g.players[0];
 Object.assign(p,{x:5,y:9,moveCd:0});g.monster={kind:0,start:0,dropped:true};
 const health=p.hp;assert.equal(g.move(0,1),true);assert.equal(p.x,6);assert.equal(p.hp,health);
});
