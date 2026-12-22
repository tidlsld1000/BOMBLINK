import test from 'node:test';
import assert from 'node:assert/strict';
import {createVillageLayout} from '../dist/village-scene.mjs';
import {ZodiacGame,SUPPLY_INTERVAL,THROW_COOLDOWN} from '../dist/zodiac-engine.mjs';

test('Village has four distinct houses in separate randomized slots',()=>{
 let seed=17;const random=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};
 const a=createVillageLayout(random),b=createVillageLayout(random);
 assert.equal(a.length,4);assert.equal(new Set(a.map(h=>h.id)).size,4);
 assert.equal(new Set(a.map(h=>Math.floor(h.x*4))).size,4);
 assert.ok(a.every(h=>h.x>0&&h.x<1&&h.scale>=.88&&h.scale<=1));
 assert.notDeepEqual(a,b);
});
test('Castle supplies and throw cooldown are 1.5 times faster',()=>{
 assert.equal(SUPPLY_INTERVAL,4/1.5);assert.equal(THROW_COOLDOWN,1.25/1.5);
 const g=new ZodiacGame();g.start();g.ai=()=>{};
 const p=g.players[0];p.ammo=1;assert.ok(g.throwBall(0));
 assert.equal(p.throwCd,THROW_COOLDOWN);
 assert.deepEqual(g.nextSupply,[SUPPLY_INTERVAL,SUPPLY_INTERVAL]);
 for(let t=0;t<2.7;t+=.05)g.step(.05);
 assert.ok(g.nextSupply[0]>5);
});
