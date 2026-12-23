import test from 'node:test';
import assert from 'node:assert/strict';
import {WIDTH,HEIGHT,OBSTACLES,gardenTile,wall} from '../dist/zodiac-engine.mjs';
test('The garden retains mirrored Christmas trees and Santa statues',()=>{
 for(const type of ['christmas','santa']){
  const garden=[];
  for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++)if(gardenTile(x,y)===type){
   garden.push({x,y});assert.ok(wall(x,y,0,'garden'));
  }
  assert.equal(garden.length,2);
  assert.equal(garden[0].y,garden[1].y);assert.equal(garden[0].x+garden[1].x,WIDTH-1);
 }
});
