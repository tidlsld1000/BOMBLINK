import test from 'node:test';
import assert from 'node:assert/strict';
import {ZodiacGame,WIDTH,HEIGHT,DURATION,DIRECTIONS,gardenTile,wall} from '../dist/zodiac-engine.mjs';
import {readFile} from 'node:fs/promises';
import {startServer} from '../server/index.mjs';

test('Garden is selectable before play and persists through reset',()=>{
 const g=new ZodiacGame({teamSize:6});
 assert.equal(g.map,'glacier');assert.ok(g.setMap('garden'));
 assert.ok(g.players.every(p=>!g.isWall(p.x,p.y)));
 g.start();assert.equal(g.setMap('glacier'),false);
 g.reset();assert.equal(g.map,'garden');assert.equal(g.teamSize,6);
 assert.equal(g.setMap('unknown'),false);
});
test('Permanent tree divider and yellow walls match collision at all times',()=>{
 for(let y=0;y<HEIGHT;y++){
  for(const x of [11,12]){
   assert.equal(gardenTile(x,y),'tree');
   for(const t of [0,45,DURATION])assert.ok(wall(x,y,t,'garden'));
  }
  for(let x=0;x<WIDTH;x++)assert.equal(gardenTile(x,y),gardenTile(WIDTH-1-x,y));
 }
 assert.equal(gardenTile(6,3),'block');assert.ok(wall(6,3,0,'garden'));
 const g=new ZodiacGame({map:'garden'});g.start();
 for(let y=0;y<HEIGHT;y++){Object.assign(g.players[0],{x:10,y,moveCd:0});assert.equal(g.move(0,1),false);}
});
test('Each side remains connected around the walls',()=>{
 for(const team of [0,1]){
  const queue=[[team?20:3,7]],seen=new Set(queue.map(([x,y])=>x+','+y));
  for(let i=0;i<queue.length;i++)for(const [dx,dy] of DIRECTIONS){
   const x=queue[i][0]+dx,y=queue[i][1]+dy,k=x+','+y;
   if(!wall(x,y,0,'garden')&&!seen.has(k)){seen.add(k);queue.push([x,y]);}
  }
  for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
   if((team?x>=13:x<=10)&&!wall(x,y,0,'garden'))assert.ok(seen.has(x+','+y));
  }
 }
});
test('Garden supplies avoid walls and the map selector and art are served',async()=>{
 const g=new ZodiacGame({map:'garden'});
 for(let i=0;i<60;i++){g.spawnSupply(i%2);g.spawnLightning();}
 assert.ok([...g.supplies,...g.lightning].every(p=>!g.isWall(p.x,p.y)));
 const server=await startServer({port:0});
 try{
  const base='http://127.0.0.1:'+server.address.port;
  assert.match(await (await fetch(base+'/water.html')).text(),/value="garden"/);
  assert.equal((await fetch(base+'/garden-arena.mjs')).status,200);
  assert.match(await readFile(new URL('../dist/zodiac-game.mjs',import.meta.url),'utf8'),/drawGardenBlock/);
 }finally{await server.close();}
});
