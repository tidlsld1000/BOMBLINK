import test from 'node:test';
import assert from 'node:assert/strict';
import {JINGLE_MELODY,ChristmasMusic,snowfallPositions,flightPosition,drawWinterGround,drawWinterWalls,drawCastleSnow,drawSnowfall,drawFestiveFlight} from '../dist/winter.mjs';
import {maps,Game,CASTLE_MAX_HP} from '../dist/engine.mjs';
test('snow moves continuously within field, reduced motion static',()=>{
 const a=snowfallPositions(0),b=snowfallPositions(15);
 assert.equal(a.length,85);assert.notDeepEqual(a,b);
 for(const f of b)assert.ok(f.x>=0&&f.x<900&&f.y>=0&&f.y<540);
 assert.deepEqual(snowfallPositions(0,true),snowfallPositions(15,true));
});
test('Santa flight advances, wraps, and supports reduced motion',()=>{
 assert.ok(flightPosition(1).x>flightPosition(0).x);
 for(let t=0;t<100;t++)assert.ok(flightPosition(t).x>=-160&&flightPosition(t).x<1060);
 assert.deepEqual(flightPosition(0,true),flightPosition(20,true));
});
test('winter painting supports every existing map without mutating its rules',()=>{
 const c=new Proxy({},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
 for(let i=0;i<maps.length;i++){
  const before=JSON.stringify(maps[i]),g=new Game({map:i});
  drawWinterGround(c,maps[i]);drawWinterWalls(c,maps[i].walls,12,maps[i]);
  drawCastleSnow(c,0,180,120,12);drawSnowfall(c,12);drawFestiveFlight(c,12);
  assert.equal(JSON.stringify(maps[i]),before);
  assert.deepEqual(g.hp,[CASTLE_MAX_HP,CASTLE_MAX_HP]);
 }
});
test('Jingle Bells begins with identifiable traditional chorus and loops',()=>{
 assert.deepEqual(JINGLE_MELODY.slice(0,6),[[64,1],[64,1],[64,2],[64,1],[64,1],[64,2]]);
 assert.equal(JINGLE_MELODY.at(-1)[0],60);
 assert.ok(JINGLE_MELODY.every(([n,d])=>Number.isFinite(n)&&d>0));
});
function mockContext(){
 const param=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}});
 const ctx={state:'running',currentTime:0,destination:{},oscillators:[],gains:[]};
 ctx.createGain=()=>{const gain={gain:param(),connect(x){this.dest=x;return x},disconnect(){this.disconnected=true}};ctx.gains.push(gain);return gain};
 ctx.createOscillator=()=>{const osc={frequency:param(),connect(x){return x},disconnect(){this.disconnected=true},start(t){this.started=t},stop(t){this.stopped=t??true}};ctx.oscillators.push(osc);return osc};
 return ctx;
}
test('music schedules bell notes once, stops and releases bus on mute or pause',()=>{
 const ctx=mockContext(),music=new ChristmasMusic();
 music.start(ctx);music.tick();assert.equal(ctx.oscillators.length,6);
 const firstBus=music.bus;music.start(ctx);music.tick();assert.equal(ctx.oscillators.length,6);
 assert.ok(ctx.oscillators.every(o=>o.started>=0));
 for(let i=1;i<640;i++){ctx.currentTime=i*.1;music.tick();}
 assert.ok(ctx.oscillators.length>100);
 music.stop();assert.equal(music.active,false);assert.equal(music.voices.size,0);assert.ok(firstBus.disconnected);
 const n=ctx.oscillators.length;music.tick();assert.equal(ctx.oscillators.length,n);
 music.start(ctx);music.tick();assert.ok(ctx.oscillators.length>n);
 music.stop();ctx.state='suspended';music.start(ctx);assert.equal(music.active,false);
});
