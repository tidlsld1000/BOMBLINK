import test from 'node:test';
import assert from 'node:assert/strict';
import {YouTubeMusic,VIDEO_ID} from '../dist/youtube-music.mjs';

test('Requested YouTube video follows match, mute, volume and visibility',async()=>{
 const calls=[],doc={hidden:false};
 let events;
 const target={setVolume:v=>calls.push(['volume',v]),playVideo:()=>calls.push(['play']),pauseVideo:()=>calls.push(['pause']),seekTo:(...v)=>calls.push(['seek',...v])};
 const win={location:{origin:'https://example.com'},YT:{
  PlayerState:{PLAYING:1,PAUSED:2,ENDED:0},
  Player:class{constructor(id,options){assert.equal(id,'youtubeMusicPlayer');assert.equal(options.videoId,VIDEO_ID);events=options.events;return target;}}
 }};
 const music=new YouTubeMusic({win,doc});
 music.sync('ready');assert.equal(music.player,null);
 music.sync('running',true,.4);await new Promise(resolve=>setImmediate(resolve));
 events.onReady({target});assert.deepEqual(calls,[['volume',40],['play']]);
 events.onStateChange({data:0,target});assert.deepEqual(calls.slice(-2),[['seek',0,true],['play']]);
 music.sync('paused');assert.deepEqual(calls.at(-1),['pause']);
 music.sync('running');assert.deepEqual(calls.at(-1),['play']);
 doc.hidden=true;music.sync('running');assert.deepEqual(calls.at(-1),['pause']);
 doc.hidden=false;music.sync('running',false);assert.equal(music.wanted,false);
});
test('Autoplay and embedding failures are reported',async()=>{
 const messages=[];let events;
 const win={location:{origin:'https://example.com'},YT:{PlayerState:{},Player:class{constructor(id,opts){events=opts.events;}}}};
 const music=new YouTubeMusic({win,doc:{hidden:false},onStatus:s=>messages.push(s)});
 music.sync('running');await new Promise(resolve=>setImmediate(resolve));
 events.onAutoplayBlocked();assert.match(messages.at(-1),/재생 버튼/);
 events.onError();assert.match(messages.at(-1),/YouTube/);
});
