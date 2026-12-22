import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {animalStyle,drawAnimalCore} from '../dist/animals.mjs';
import {coreDamage,coreStepTime,teamColors} from '../dist/engine.mjs';

test('Animal tiers have distinct names, sizes, damage and speed',()=>{
 const styles=[0,1,2].map(animalStyle);
 assert.deepEqual(styles.map(s=>s.name),['토끼','늑대','호랑이']);
 assert.deepEqual(styles.map(s=>s.damage),[50,80,150]);
 assert.deepEqual([0,1,2].map(level=>coreDamage({level})),[50,80,150]);
 assert.ok(styles[0].scale<styles[1].scale&&styles[1].scale<styles[2].scale);
 const times=[0,1,2].map(level=>coreStepTime({level}));
 assert.ok(times[0]>times[1]&&times[1]>times[2]);
 assert.equal(animalStyle(99),styles[0]);
});
function render(level,dir,moving,phase=0){
 let balance=0;const calls=[],colors=new Set();
 const c=new Proxy({save(){balance++},restore(){balance--}},{
  get(o,k){return o[k]??((...args)=>calls.push([k,...args]));},
  set(o,k,v){if(k==='fillStyle'||k==='strokeStyle')colors.add(v);o[k]=v;return true;}
 });
 drawAnimalCore(c,30,30,level,teamColors[0],dir,phase,moving);
 assert.equal(balance,0);return {calls,colors};
}
test('All animal directions render with team color and four animated legs',()=>{
 for(const level of [0,1,2])for(let dir=0;dir<4;dir++)for(const moving of [false,true]){
  const {colors}=render(level,dir,moving);
  assert.ok(colors.has(animalStyle(level).coat));assert.ok(colors.has(teamColors[0]));
 }
 for(const level of [0,1,2])for(const dir of [0,1,2,3]){
  assert.notDeepEqual(render(level,dir,true,.25).calls,render(level,dir,true,.75).calls);
  assert.deepEqual(render(level,dir,false,.25).calls,render(level,dir,false,.75).calls);
 }
});
test('Animal legends and both game renderers use the new sprites',()=>{
 const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
 const html=read('../dist/classic.html');
 for(const level of [0,1,2])assert.equal(html.split('data-animal-level="'+level+'"').length-1,1);
 assert.match(read('../dist/game.mjs'),/from '\.\/animals\.mjs'/);
 assert.match(read('../dist/online-lab.mjs'),/from '\.\/animals\.mjs'/);
});
