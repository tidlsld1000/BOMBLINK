import test from 'node:test';
import assert from 'node:assert/strict';
import {drawChimneySmoke} from '../dist/village-scene.mjs';
import {VILLAGE_LIFE_SPEED} from '../dist/village-life.mjs';

test('Chimney smoke rises, drifts and respects reduced motion',()=>{
 const chimneys=[{x:100,y:200,scale:.6},{x:400,y:190,scale:.8}];
 function positions(t,reduced){
  const points=[],gradient={addColorStop(){}};
  const c={createRadialGradient:()=>gradient,beginPath(){},ellipse:(...v)=>points.push(v),fill(){}};
  drawChimneySmoke(c,chimneys,t,reduced);return points;
 }
 assert.equal(VILLAGE_LIFE_SPEED,.7);
 assert.equal(positions(0,false).length,22);
 assert.notDeepEqual(positions(0,false),positions(2,false));
 assert.deepEqual(positions(0,true),positions(2,true));
 assert.ok(positions(1,false).every(([,y])=>y<200));
});
