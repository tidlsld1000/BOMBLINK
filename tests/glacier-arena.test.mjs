import test from 'node:test';
import assert from 'node:assert/strict';
import {ZodiacGame,WIDTH,HEIGHT,DURATION,OBSTACLES,obstacleAt,glacierTile,glacierStrength,wall,DIRECTIONS} from '../dist/zodiac-engine.mjs';
import {startServer} from '../server/index.mjs';
test('Ice guardians, decorated trees and houses have solid symmetric footprints',()=>{
 assert.deepEqual(new Set(OBSTACLES.map(o=>o.type)),new Set(['christmas','santa','house']));
 for(const o of OBSTACLES){
  const mirror=OBSTACLES.find(q=>q.type===o.type&&q.x===WIDTH-o.x-o.w&&q.y===o.y);
  assert.ok(mirror);
  for(let y=o.y;y<o.y+o.h;y++)for(let x=o.x;x<o.x+o.w;x++){
   assert.equal(obstacleAt(x,y),o);assert.ok(wall(x,y));
  }
 }
 const g=new ZodiacGame({teamSize:6});
 assert.ok(g.players.filter(p=>p.active).every(p=>!wall(p.x,p.y)));
});
test('The glacier seals every crossing until the end and melts gradually',()=>{
 for(let y=0;y<HEIGHT;y++)for(const x of [11,12]){
  assert.ok(glacierTile(x,y));
  for(const time of [0,30,60,89.99])assert.ok(wall(x,y,time));
  assert.equal(wall(x,y,DURATION),false);
 }
 assert.equal(glacierStrength(0),1);assert.equal(glacierStrength(45),.5);
 assert.equal(glacierStrength(DURATION),0);assert.equal(glacierStrength(100),0);
});
test('Each team can reach every free tile in its own half without crossing the glacier',()=>{
 for(const team of [0,1]){
  const start={x:team?20:3,y:7},queue=[start],seen=new Set([start.x+','+start.y]);
  for(let i=0;i<queue.length;i++)for(const [dx,dy] of DIRECTIONS){
   const x=queue[i].x+dx,y=queue[i].y+dy,k=x+','+y;
   if(!wall(x,y)&&!seen.has(k)){seen.add(k);queue.push({x,y});}
  }
  for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
   if(wall(x,y))continue;
   assert.equal(seen.has(x+','+y),team?x>=13:x<=10,'tile '+x+','+y);
  }
  assert.ok(queue.some(p=>p.y===0)&&queue.some(p=>p.y===HEIGHT-1));
 }
});
test('Movement cannot cross the center even at the former openings',()=>{
 const g=new ZodiacGame();g.start();g.ai=()=>{};
 const p=g.players[0];
 for(let y=0;y<HEIGHT;y++){
  p.x=10;p.y=y;p.moveCd=0;assert.equal(g.move(0,1),false);
 }
});
test('New glacier art and larger village background are served',async()=>{
 const server=await startServer({port:0});
 try{
  const root='http://127.0.0.1:'+server.address.port;
  for(const name of ['glacier-arena.mjs','winter-glacier-village.webp','village-scene.mjs']){
   const r=await fetch(root+'/'+name);assert.equal(r.status,200,name);assert.ok((await r.arrayBuffer()).byteLength>100);
  }
  const html=await (await fetch(root+'/water.html')).text();assert.match(html,/winter-glacier-village.webp/);
 }finally{await server.close();}
});
