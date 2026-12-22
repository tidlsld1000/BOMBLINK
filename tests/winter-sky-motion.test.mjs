import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {sceneSnowflakes,drawSceneSnowfall,ChristmasMusic,JINGLE_MELODY} from '../dist/winter.mjs';

test('Snow crosses from the sky into the field in the same coordinates',()=>{
 const first=sceneSnowflakes(0),later=sceneSnowflakes(20);
 assert.equal(first.skyHeight,440);
 assert.ok(first.flakes.some(f=>f.y<440));
 assert.ok(first.flakes.some(f=>f.y>=440));
 assert.ok(first.flakes.some(f=>f.y<440&&later.flakes.find(g=>g.phase===f.phase).y>=440));
 assert.deepEqual(sceneSnowflakes(0,true),sceneSnowflakes(20,true));
 const ys=[];
 const c=new Proxy({}, {get:(o,k)=>o[k]??(k==='ellipse'?((x,y)=>ys.push(y)):(()=>{})),set:(o,k,v)=>(o[k]=v,true)});
 drawSceneSnowfall(c,0,false,1200,720,'sky');
 assert.ok(ys.every(y=>y>=-9&&y<=449));ys.length=0;
 drawSceneSnowfall(c,0,false,1200,720,'field');
 assert.ok(ys.every(y=>y>=-9&&y<=729));
});

test('The smiling crescent wears a hat and one meteor is present',async()=>{
 const svg=await readFile(new URL('../dist/winter-sky.svg',import.meta.url),'utf8');
 const html=await readFile(new URL('../dist/classic.html',import.meta.url),'utf8');
 const css=await readFile(new URL('../dist/style.css',import.meta.url),'utf8');
 assert.match(svg,/Santa hat/);assert.match(svg,/pompom/);
 assert.equal((html.match(/class="shooting-star"/g)??[]).length,1);
 assert.match(css,/prefers-reduced-motion:reduce/);
});

test('Jingle Bells loops on the beat with continuous accompaniment',()=>{
 const param=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}});
 const ctx={state:'running',currentTime:0,destination:{},createGain(){return {gain:param(),connect(x){return x},disconnect(){}}},createOscillator(){return {frequency:param(),connect(x){return x},start(){},stop(){},disconnect(){}}}};
 const music=new ChristmasMusic(),notes=[],chords=[];
 music.bell=(note,time,duration,amp)=>(amp===.23?notes:chords).push({note,time,duration});
 try{
  music.start(ctx);
  const beat=60/112;
  for(let i=1;i<=3500;i++){ctx.currentTime=i*.02;music.tick()}
  const n=JINGLE_MELODY.length;
  assert.ok(notes.length>2*n);
  assert.ok(Math.abs(notes[n].time-notes[0].time-64*beat)<1e-8);
  assert.ok(chords.some(c=>c.time>notes[n].time));
 }finally{music.stop()}
 assert.equal(music.timer,null);
});
