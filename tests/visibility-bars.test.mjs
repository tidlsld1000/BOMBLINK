import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {drawCastle3D} from '../dist/castle.mjs';
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
test('Castle health bars use twice the previous width and height and scale with health',()=>{
 const rectangles=[];
 const ctx=new Proxy({}, {get:(o,k)=>k==='fillRect'?(...args)=>rectangles.push(args):(o[k]??(()=>{})),set:(o,k,v)=>(o[k]=v,true)});
 drawCastle3D(ctx,{x:0,y:0,w:2,h:3},0,32,100,700);
 assert.ok(rectangles.some(r=>r.join(',')==='10,170,100,8'));
 const fill=rectangles.find(r=>r[0]===12&&r[1]===172);
 assert.equal(fill[3],4);assert.ok(Math.abs(fill[2]-96/7)<1e-9);
});
test('Water player bars and both scoreboards have enlarged health indicators',()=>{
 const game=read('../dist/zodiac-game.mjs');
 assert.match(game,/PLAYER_DISPLAY_SCALE=2\*PLAYER_ART_SCALE/);
 assert.match(game,/rounded\(c,x-40,barY,80,10/);
 assert.match(game,/76\*Math.min\(1,p.hp\/MAX_HP\),6,3,'#f04444'/);
 assert.match(read('../dist/zodiac.css'),/\.health i,\.green \.health i\{background:#f04444\}/);
 assert.match(read('../dist/zodiac.css'),/\.health\{height:8px\}/);
 assert.match(read('../dist/style.css'),/\.scoreboard \.hp\{height:22px\}/);
});
