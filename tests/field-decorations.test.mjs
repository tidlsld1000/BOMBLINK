import test from 'node:test';
import assert from 'node:assert/strict';
import {WIDTH,HEIGHT,OBSTACLES,gardenTile,wall} from '../dist/zodiac-engine.mjs';
test('Each map has two mirrored one-tile Christmas trees and two Santa statues',()=>{
 for(const type of ['christmas','santa']){
  const glacier=OBSTACLES.filter(o=>o.type===type);
  assert.equal(glacier.length,2);assert.ok(glacier.every(o=>o.w===1&&o.h===1&&wall(o.x,o.y)));
  const garden=[];
  for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++)if(gardenTile(x,y)===type){
   garden.push({x,y});assert.ok(wall(x,y,0,'garden'));
  }
  assert.equal(garden.length,2);
  assert.equal(garden[0].y,garden[1].y);assert.equal(garden[0].x+garden[1].x,WIDTH-1);
 }
});
