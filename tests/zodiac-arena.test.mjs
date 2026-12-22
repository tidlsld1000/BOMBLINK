import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {ZodiacGame,GUARDIANS,MAX_HP,DURATION,WATER_LIFE,ELECTRIC_DPS,wall,key} from '../dist/zodiac-engine.mjs';
import {villageSnowSurface} from '../dist/winter.mjs';
import {startServer} from '../server/index.mjs';
const fresh=()=>{const g=new ZodiacGame({random:()=>.43});g.start();return g;};
const advance=(g,s,control={})=>{for(let i=0;i<Math.round(s/.05);i++)g.step(.05,control);};
test('Twelve guardians start with 700 HP in two teams of six',()=>{
 const g=fresh();assert.equal(GUARDIANS.length,12);
 assert.deepEqual(g.totals(),[4200,4200]);assert.ok(g.players.every(p=>p.hp===MAX_HP&&!wall(p.x,p.y)));
 assert.ok(wall(11,5)&&wall(12,5));assert.ok(!wall(11,3)&&!wall(12,3));
});
test('Lightning appears every six seconds and is collected on contact',()=>{
 const g=fresh();advance(g,5.95);assert.equal(g.lightning.length,0);
 advance(g,.05);assert.equal(g.lightning.length,1);
 const l=g.lightning[0],p=g.players[0];p.x=l.x;p.y=l.y;g.pickup(p);
 assert.equal(p.charged,true);assert.equal(g.lightning.length,0);
 advance(g,6);assert.ok(g.lightning.length>=1);
});
test('A kicked balloon consumes charge and wets four tiles for fifteen seconds',()=>{
 const g=fresh(),p=g.players[0];p.x=2;p.y=6;p.dir=1;p.charged=true;
 g.ai=()=>{};assert.ok(g.kick(0));assert.equal(p.charged,false);
 advance(g,1);assert.equal(g.water.size,4);
 for(const w of g.water.values()){assert.equal(w.electric,true);assert.ok(Math.abs(w.expires-g.elapsed-WATER_LIFE)<1);}
 advance(g,15);assert.equal(g.water.size,0);
});
test('Electricity follows connected wet tiles and damages every team at 30 HP per second',()=>{
 const g=fresh();g.ai=()=>{};
 const p=g.players[0],q=g.players[6];p.x=4;p.y=5;q.x=5;q.y=5;
 for(const [x,y] of [[4,5],[5,5],[5,6],[8,5]])g.water.set(key(x,y),{x,y,expires:15,electric:false});
 g.energize([[4,5]]);
 assert.equal(g.water.get(key(5,6)).electric,true);assert.equal(g.water.get(key(8,5)).electric,false);
 advance(g,1);assert.ok(Math.abs(p.hp-(700-ELECTRIC_DPS))<1e-6);assert.ok(Math.abs(q.hp-670)<1e-6);
 p.x=3;advance(g,1);assert.ok(Math.abs(p.hp-670)<1e-6);
});
test('Snow ends at 90 seconds and the final snow line stays near the mountain foot',()=>{
 const g=fresh();g.ai=()=>{};advance(g,DURATION);
 assert.equal(g.state,'ended');assert.equal(g.reason,'snowfall');assert.equal(g.winner,null);
 for(let x=0;x<=1200;x+=20){const y=villageSnowSurface(x,1,440,175);assert.ok(y>150&&y<200);}
});
test('New game assets are served and wired into the page',async()=>{
 const server=await startServer({port:0});const root='http://127.0.0.1:'+server.address.port;
 try{
  const html=await (await fetch(root+'/water.html')).text();assert.match(html,/zodiac-game.mjs/);assert.match(html,/십이지 수전/);
  for(const f of ['zodiac.css','zodiac-game.mjs','zodiac-engine.mjs','zodiac-guardians.webp']){
   const r=await fetch(root+'/'+f);assert.equal(r.status,200,f);assert.ok((await r.arrayBuffer()).byteLength>100);
  }
  const art=await readFile(new URL('../dist/zodiac-guardians.webp',import.meta.url));assert.equal(art.toString('ascii',8,12),'WEBP');
 }finally{await server.close();}
});
