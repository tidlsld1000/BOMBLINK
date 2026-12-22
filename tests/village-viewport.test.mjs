import test from 'node:test';
import assert from 'node:assert/strict';
import {drawVillageBackdrop} from '../dist/village-scene.mjs';
import {readFile} from 'node:fs/promises';
test('Village fills the viewport and accumulated snow is composited',async()=>{
 const draws=[],gradient={addColorStop(){}};
 const c={createLinearGradient:()=>gradient,fillRect(){},drawImage:(...args)=>draws.push(args),beginPath(){},ellipse(){},fill(){}};
 const image={complete:true,naturalWidth:1600,naturalHeight:588};
 drawVillageBackdrop(c,image,2500,0,true);
 assert.ok(draws.some(a=>a[0]===image&&a.length===5&&a[1]===0&&a[3]===2500));
 const ui=await readFile(new URL('../dist/zodiac-game.mjs',import.meta.url),'utf8');
 assert.match(ui,/sky\.drawImage\(snowLayer,0,0,sceneUnits,440\)/);
 const svg=await readFile(new URL('../dist/winter-sky.svg',import.meta.url),'utf8');
 assert.match(svg,/viewBox="0 0 1200 120"/);
});
