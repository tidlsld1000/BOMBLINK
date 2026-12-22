import test from 'node:test';
import assert from 'node:assert/strict';
import {drawCastle3D} from '../dist/castle.mjs';
import {BASE_AREAS} from '../dist/engine.mjs';
function recorder(){
 const calls=[],colors=new Set();
 const c={};
 for(const method of ['save','restore','translate','scale','beginPath','closePath','moveTo','lineTo','fill','stroke','fillRect','strokeRect'])
  c[method]=(...args)=>{for(const v of args)assert.ok(Number.isFinite(v));calls.push([method,...args]);};
 Object.defineProperty(c,'fillStyle',{set:v=>colors.add(v)});
 return {c,calls,colors};
}
test('Both castles draw projected geometry with balanced canvas state',()=>{
 for(const team of [0,1]){
  const {c,calls}=recorder();drawCastle3D(c,BASE_AREAS[team],team,60,1500,1500,true);
  assert.equal(calls.filter(a=>a[0]==='save').length,calls.filter(a=>a[0]==='restore').length);
  assert.ok(calls.filter(a=>a[0]==='lineTo').length>200);
  assert.equal(calls.some(a=>a[0]==='scale'&&a[1]===-1),team===1);
 }
});
test('Castle team palettes and health bars remain distinct',()=>{
 const a=recorder(),b=recorder();drawCastle3D(a.c,BASE_AREAS[0],0,60,750,1500);drawCastle3D(b.c,BASE_AREAS[1],1,60,1500,1500);
 assert.ok(a.colors.has('#286bd0')||a.colors.has('#398ff0'));
 assert.ok(b.colors.has('#249a62')||b.colors.has('#45c782'));
 const bar=x=>x.calls.filter(v=>v[0]==='fillRect').at(-1);
 assert.equal(bar(a)[3]*2,bar(b)[3]);
});
