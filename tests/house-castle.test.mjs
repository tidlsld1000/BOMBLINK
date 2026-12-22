import test from 'node:test';
import assert from 'node:assert/strict';
import {HOUSE_SCALE,houseDisplayBounds} from '../dist/house-castle.mjs';
test('Houses preserve aspect ratio at one and a half times the fitted size and anchor to each outer edge',()=>{
 const left=houseDisplayBounds({x:0,y:5,w:2,h:4},0,48,1100/716);
 const right=houseDisplayBounds({x:22,y:5,w:2,h:4},1,48,1100/566);
 assert.equal(HOUSE_SCALE,1.5);assert.equal(left.width,144);assert.equal(right.width,144);
 assert.equal(left.x,0);assert.equal(right.x+right.width,24*48);
 assert.equal(left.y+left.height,9*48);assert.equal(right.y+right.height,9*48);
 assert.ok(Math.abs(left.width/left.height-1100/716)<1e-9);
 assert.ok(Math.abs(right.width/right.height-1100/566)<1e-9);
});
