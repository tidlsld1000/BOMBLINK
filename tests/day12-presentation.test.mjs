import test from 'node:test';
import assert from 'node:assert/strict';
import {arenaScaleFor,fitArena,ImpactEffects} from '../dist/visual-effects.mjs';
import {readAudioSettings,saveAudioSettings,SoundEffects} from '../dist/audio-settings.mjs';
import {ChristmasMusic} from '../dist/winter.mjs';

test('arena resolution is bounded and keeps logical coordinates',()=>{
 assert.equal(arenaScaleFor(0,3),1);assert.equal(arenaScaleFor(400,3),1.5);
 assert.equal(arenaScaleFor(1400,2),2);assert.equal(arenaScaleFor(800,1),1);
 const canvas={width:900,height:540},transforms=[],ctx={setTransform(...v){transforms.push(v)}};
 assert.equal(fitArena(canvas,ctx,1.5),true);assert.deepEqual(canvas,{width:1350,height:810});
 assert.equal(fitArena(canvas,ctx,1.5),false);assert.deepEqual(transforms.at(-1),[1.5,0,0,1.5,0,0]);
});
test('impact effects expire, are bounded and respect reduced motion',()=>{
 const effects=new ImpactEffects(),event={type:'hit',x:2,y:3};
 assert.equal(effects.add(event,'red',true),false);assert.equal(effects.add({...event,x:NaN},'red'),false);
 for(let i=0;i<40;i++)effects.add(event,'red');assert.equal(effects.effects.length,32);
 const arcs=[],ctx={save(){},restore(){},beginPath(){},arc(...a){arcs.push(a)},stroke(){}};
 effects.draw(ctx,.1);assert.equal(arcs[0][0],150);assert.equal(arcs[0][1],210);
 effects.draw(ctx,1);assert.equal(effects.effects.length,0);
});
test('audio preferences round trip, clamp values and tolerate unavailable storage',()=>{
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 assert.deepEqual(readAudioSettings(storage),{muted:false,music:1,effects:1});
 assert.equal(saveAudioSettings({muted:true,music:.35,effects:5},storage),true);
 assert.deepEqual(readAudioSettings(storage),{muted:true,music:.35,effects:1});
 const unavailable={getItem(){throw Error()},setItem(){throw Error()}};
 assert.equal(readAudioSettings(unavailable).music,1);assert.equal(saveAudioSettings({},unavailable),false);
});
function audioContext(){
 const param=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}});
 const c={state:'running',currentTime:0,destination:{},createGain(){return {gain:param(),connect(x){return x},disconnect(){}}},createOscillator(){return {frequency:param(),connect(x){return x},start(){},stop(){},disconnect(){}}}};return c;
}
test('sound effects limit simultaneous voices and release them on stop',()=>{
 const c=audioContext(),fx=new SoundEffects();assert.equal(fx.play(c,440,.1,'sine',0),false);
 for(let i=0;i<12;i++)assert.equal(fx.play(c),true);
 assert.equal(fx.play(c),false);fx.stop();assert.equal(fx.voices.size,0);
 c.state='suspended';assert.equal(fx.play(c),false);
});
test('music level updates while playing and is retained on restart',()=>{
 const c=audioContext(),music=new ChristmasMusic();music.setVolume(.5);music.start(c);
 assert.equal(music.bus.gain.value,.12);music.setVolume(0);assert.equal(music.bus.gain.value,0);
 music.stop();music.start(c);assert.equal(music.bus.gain.value,0);music.stop();
});
