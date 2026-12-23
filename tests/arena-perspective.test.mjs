import test from 'node:test';
import assert from 'node:assert/strict';
import {projectPoint,unprojectPoint,drawProjectedSurface} from '../dist/arena-perspective.mjs';
import {startServer} from '../server/index.mjs';

test('Ground projection preserves grid coordinates across the field',()=>{
 const w=1152,h=672;
 for(let y=0;y<=h;y+=48)for(let x=0;x<=w;x+=48){
  const screen=projectPoint(x,y,w,h),world=unprojectPoint(screen.x,screen.y,w,h);
  assert.ok(Math.abs(x-world.x)<1e-8&&Math.abs(y-world.y)<1e-8,`${x},${y}`);
 }
 assert.ok(projectPoint(0,0,w,h).scale<projectPoint(0,h,w,h).scale);
});
test('Ground strips cover the whole projected field',()=>{
 const calls=[],ctx={drawImage(...a){calls.push(a)}};
 drawProjectedSurface(ctx,{},1152,672);
 assert.equal(calls[0][2],0);assert.equal(calls.at(-1)[2]+calls.at(-1)[4],672);
 for(let i=1;i<calls.length;i++)assert.ok(calls[i][6]<=calls[i-1][6]+calls[i-1][8]);
});
test('The server exposes the new assets with image MIME types',async()=>{
 const server=await startServer({port:0});
 try{
  for(const name of ['winter-six-houses.png','winter-characters.png','castle-winter-blue.png','castle-winter-green.png']){
   const r=await fetch(`http://127.0.0.1:${server.address.port}/${name}`);
   assert.equal(r.status,200,name);assert.match(r.headers.get('content-type'),/^image\/png/,name);
  }
 }finally{await server.close();}
});
