import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {startServer} from '../server/index.mjs';

test('Winter backdrop has four stars and one crescent and is scoped to the festival',async()=>{
 const sky=await readFile(new URL('../dist/winter-sky.svg',import.meta.url),'utf8');
 const html=await readFile(new URL('../dist/classic.html',import.meta.url),'utf8');
 const ui=await readFile(new URL('../dist/game.mjs',import.meta.url),'utf8');
 assert.equal((sky.match(/<use href="#star"/g)??[]).length,4);
 assert.equal((sky.match(/id="crescent"/g)??[]).length,1);
 assert.match(html,/id="winterBackdrop"/);
 assert.match(ui,/winterBackdrop'\)\.hidden=game\.map\.winterTheme!=='festival'/);
});

test('Winter scenery assets are served with the correct media types',async()=>{
 const server=await startServer({port:0}),root='http://127.0.0.1:'+server.address.port;
 try{
  for(const [name,type] of [['winter-village.webp','image/webp'],['winter-sky.svg','image/svg+xml']]){
   const response=await fetch(root+'/'+name);
   assert.equal(response.status,200);
   assert.ok(response.headers.get('content-type').startsWith(type));
   const actual=Buffer.from(await response.arrayBuffer());
   const expected=await readFile(new URL('../dist/'+name,import.meta.url));
   assert.deepEqual(actual,expected);
   if(name.endsWith('.webp')){assert.equal(actual.toString('ascii',0,4),'RIFF');assert.equal(actual.toString('ascii',8,12),'WEBP');}
  }
 }finally{await server.close();}
});
