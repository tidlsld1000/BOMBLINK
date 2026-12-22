import test from 'node:test';
import assert from 'node:assert/strict';
import {drawVillageLife} from '../dist/village-life.mjs';
import {WinterGroove} from '../dist/winter-groove.mjs';
import {startServer} from '../server/index.mjs';

function pose(t,reduced=false){
 const positions=[],gradient={addColorStop(){}};
 const c=new Proxy({
  translate:(...v)=>positions.push(v),
  createRadialGradient:()=>gradient
 },{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
 drawVillageLife(c,1200,t,reduced);return positions;
}
test('Village characters move across the scene and respect reduced motion',()=>{
 assert.notDeepEqual(pose(0),pose(2));
 assert.deepEqual(pose(0,true),pose(12,true));
 const xs=Array.from({length:60},(_,i)=>pose(i).map(([x])=>x)).flat().filter(x=>x>0&&x<1200);
 assert.ok(Math.min(...xs)<100&&Math.max(...xs)>1100);
});
test('Original music schedules, adjusts volume and stops without external players',()=>{
 const m=new WinterGroove(),events=[];
 const param=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}});
 const node=()=>({connect(x){return x},disconnect(){},start(){events.push('start')},stop(){}});
 m.ctx={state:'running',currentTime:0,destination:{},
  createGain:()=>({...node(),gain:param()}),
  createOscillator:()=>({...node(),frequency:param()}),
  createBufferSource:node,
  createBiquadFilter:()=>({...node(),frequency:param()})
 };
 m.noise={};
 try{
  m.sync('ready');assert.equal(m.bus,null);
  m.sync('running',true,.5);assert.ok(events.length>0);assert.equal(m.bus.gain.value,.115);
  m.sync('running',true,0);assert.equal(m.bus,null);assert.equal(m.timer,null);
  m.sync('paused');assert.equal(m.wanted,false);
 }finally{m.stop();}
});
test('Both games serve local animation and music modules',async()=>{
 const server=await startServer({port:0});
 try{
  const base='http://127.0.0.1:'+server.address.port;
  for(const name of ['village-life.mjs','winter-groove.mjs'])assert.equal((await fetch(base+'/'+name)).status,200);
  for(const page of ['water.html','classic.html']){
   const html=await (await fetch(base+'/'+page)).text();assert.doesNotMatch(html,/youtube/i);
  }
 }finally{await server.close();}
});
