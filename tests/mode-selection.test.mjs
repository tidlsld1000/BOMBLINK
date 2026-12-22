import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {startServer} from '../server/index.mjs';
const exec=promisify(execFile);
test('Game selector links to both playable pages and each has navigation',async()=>{
 const server=await startServer({port:0}),base='http://127.0.0.1:'+server.address.port;
 try{
  const hub=await (await fetch(base)).text();
  for(const page of ['classic.html','water.html']){
   assert.ok(hub.includes('href="'+page+'"'));
   const r=await fetch(base+'/'+page);assert.equal(r.status,200);
   const html=await r.text();assert.match(html,/aria-label="게임 선택"/);assert.match(html,/aria-current="page"/);
  }
  assert.match(await (await fetch(base+'/classic.html')).text(),/src="game\.mjs\?v=047"/);
  assert.match(await (await fetch(base+'/water.html')).text(),/src="zodiac-game\.mjs(?:\?[^"]*)?"/);
  for(const asset of ['mode-select.css','classic-preview.svg'])assert.equal((await fetch(base+'/'+asset)).status,200);
 }finally{await server.close();}
});
test('Pages build contains both games with relative links',async()=>{
 const out=await mkdtemp(join(tmpdir(),'bomblink-pages-test-'));
 try{
  await exec(process.execPath,['tools/build-pages.mjs',out],{cwd:new URL('..',import.meta.url)});
  for(const name of ['index.html','classic.html','water.html','mode-select.css','classic-preview.svg','game.mjs','zodiac-game.mjs'])
   assert.ok((await readFile(join(out,name))).length>0,name);
  const classic=await readFile(join(out,'classic.html'),'utf8');
  assert.doesNotMatch(classic,/data-mode="online"/);
 }finally{await rm(out,{recursive:true,force:true});}
});
