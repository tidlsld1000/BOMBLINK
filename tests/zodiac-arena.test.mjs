import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {ZodiacGame,GUARDIANS,MAX_HP,DURATION,WATER_LIFE,ELECTRIC_DPS,wall,key} from '../dist/zodiac-engine.mjs';
import {villageSnowSurface} from '../dist/winter.mjs';
import {startServer} from '../server/index.mjs';
const fresh=()=>{const g=new ZodiacGame({random:()=>.43,teamSize:6});g.start();return g;};
const advance=(g,s,control={})=>{for(let i=0;i<Math.round(s/.05);i++)g.step(.05,control);};
test('Twelve guardians start with 700 HP in two teams of six',()=>{
 const g=fresh();assert.equal(GUARDIANS.length,12);
 assert.deepEqual(g.totals(),[4200,4200]);assert.ok(g.players.every(p=>p.hp===MAX_HP&&!wall(p.x,p.y)));
 assert.ok(wall(11,5)&&!wall(12,5));assert.ok(wall(11,3)&&!wall(12,3));
});
test('Lightning appears every six seconds and is collected on contact',()=>{
 const g=fresh();advance(g,5.95);assert.equal(g.lightning.length,0);
 advance(g,.05);assert.equal(g.lightning.length,1);
 const l=g.lightning[0],p=g.players[0];p.x=l.x;p.y=l.y;g.collect(p);
 assert.equal(p.charged,true);assert.equal(g.lightning.length,0);
 advance(g,6);assert.ok(g.lightning.length>=1);
});
test('A kicked balloon consumes charge and wets six tiles for fifteen seconds',()=>{
 const g=fresh(),p=g.players[0];p.x=2;p.y=6;p.dir=1;p.charged=true;p.ammo=1;
 g.ai=()=>{};assert.ok(g.kick(0));assert.equal(p.charged,false);
 advance(g,1.1);assert.equal(g.water.size,6);
 for(const w of g.water.values()){assert.equal(w.electric,!wall(w.x,w.y));assert.ok(Math.abs(w.expires-g.elapsed-WATER_LIFE)<1);}
 advance(g,15);assert.equal(g.water.size,0);
});
test('Electricity follows connected wet tiles and damages every team at 30 HP per second',()=>{
 const g=fresh();g.ai=()=>{};
 const p=g.players[0],q=g.players[6];p.x=3;p.y=5;q.x=4;q.y=5;
 for(const [x,y] of [[3,5],[4,5],[4,6],[8,5]])g.water.set(key(x,y),{x,y,expires:15,electric:false});
 g.energize([[3,5]]);
 assert.equal(g.water.get(key(4,6)).electric,true);assert.equal(g.water.get(key(8,5)).electric,false);
 advance(g,1);assert.ok(Math.abs(p.hp-(700-ELECTRIC_DPS))<1e-6);assert.ok(Math.abs(q.hp-670)<1e-6);
 p.x=2;advance(g,1);assert.ok(Math.abs(p.hp-670)<1e-6);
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
test('Defaults to 1 vs 1 and supports every equal team size before play',()=>{
 const g=new ZodiacGame();assert.equal(g.teamSize,1);assert.deepEqual(g.totals(),[700,700]);
 for(let n=1;n<=6;n++){
  assert.ok(g.setTeamSize(n));assert.equal(g.players.filter(p=>p.active).length,n*2);
  assert.deepEqual(g.totals(),[700*n,700*n]);
 }
 g.start();assert.equal(g.setTeamSize(2),false);assert.equal(g.teamSize,6);
});
test('Castles supply balloons periodically and a guardian must collect one before throwing',()=>{
 const g=new ZodiacGame();g.start();g.ai=()=>{};const p=g.players[0];
 assert.equal(g.throwBall(0),false);assert.equal(g.supplies.length,2);
 const supply=g.supplies.find(s=>s.team===0);p.x=supply.x;p.y=supply.y;advance(g,.6);g.collect(p);assert.equal(p.ammo,1);
 assert.ok(g.throwBall(0));assert.equal(p.ammo,0);assert.equal(g.throwBall(0),false);
 advance(g,3.4);assert.ok(g.supplies.some(s=>s.team===0));
});
test('Electricity lasts five seconds and newly connected water inherits the remaining duration',()=>{
 const g=new ZodiacGame();g.start();g.ai=()=>{};
 g.impact({team:0,dx:1,dy:0,charge:true},13,4);
 const original=g.water.get(key(13,4)).electricUntil;assert.equal(original,5);
 advance(g,2);
 g.impact({team:0,dx:1,dy:0,charge:false},14,4);
 assert.equal(g.water.get(key(14,4)).electricUntil,original);
 const p=g.players[0];p.x=14;p.y=4;const hp=p.hp;advance(g,1);
 assert.ok(Math.abs(p.hp-(hp-30))<1e-6);
 advance(g,2.1);assert.equal(g.water.get(key(14,4)).electric,false);
 const after=p.hp;advance(g,1);assert.equal(p.hp,after);assert.ok(g.water.has(key(14,4)));
});
test('Balloon impact produces splash or shock events on an opponent tile',()=>{
 const g=new ZodiacGame();g.start();g.ai=()=>{};const p=g.players[0],enemy=g.players[6];
 p.x=5;p.y=0;p.dir=1;p.ammo=1;p.charged=true;enemy.x=15;enemy.y=0;
 const targets=g.throwTargets(0),index=targets.findIndex(t=>t.x===15);
 assert.ok(g.throwBall(0,index/(targets.length-1)));advance(g,.7);
 assert.ok(g.events.some(e=>e.type==='shock'&&e.x===15&&e.y===0));
 assert.equal(g.water.get(key(15,0)).electric,true);
});
test('Both teams throw only horizontally toward the opposite side regardless of facing',()=>{
 const g=new ZodiacGame();g.start();g.ai=()=>{};
 for(const [id,dir,dx] of [[0,0,1],[0,3,1],[6,1,-1],[6,2,-1]]){
  const p=g.players[id];p.dir=dir;p.ammo=1;p.throwCd=0;
  assert.ok(g.throwBall(id));const shot=g.shots.at(-1);
  assert.equal(shot.dx,dx);assert.equal(shot.dy,0);
 }
});
test('Both castles supply the field at four-second intervals',()=>{
 const g=new ZodiacGame();g.start();g.ai=()=>{};
 assert.deepEqual(g.supplies.map(s=>s.team),[0,1]);
 assert.ok(g.supplies.every(s=>!wall(s.x,s.y)));
 advance(g,4);
 assert.equal(g.supplies.filter(s=>s.team===0).length,2);
 assert.equal(g.supplies.filter(s=>s.team===1).length,2);
});
test('Water page exposes all six match choices and castle supply indicators',async()=>{
 const html=await readFile(new URL('../dist/water.html',import.meta.url),'utf8');
 for(let n=1;n<=6;n++)assert.match(html,new RegExp('data-team-size="'+n+'"'));
 assert.match(html,/id="blueSupply"/);assert.match(html,/id="greenSupply"/);
});
test('Charge sweeps from short to long and back while held',async()=>{
 const {chargePower}=await import('../dist/zodiac-engine.mjs');
 assert.equal(chargePower(0),0);assert.equal(chargePower(1.15),1);
 assert.ok(Math.abs(chargePower(1.725)-.5)<1e-9);assert.equal(chargePower(2.3),0);
});
test('Power selects the landing distance exclusively in enemy territory for both teams',()=>{
 const g=new ZodiacGame();g.start();g.ai=()=>{};
 for(const id of [0,6]){
  const p=g.players[id];const targets=g.throwTargets(id);
  assert.ok(targets.length>1);
  for(const power of [0,.25,.5,.75,1]){
   p.ammo=1;p.throwCd=0;assert.ok(g.throwBall(id,power));
   const shot=g.shots.at(-1),target=targets[Math.round(power*(targets.length-1))];
   assert.equal(shot.targetX,target.x);assert.equal(shot.targetY,p.y);
   assert.ok(id===0?shot.targetX>=12:shot.targetX<=10);
  }
 }
 advance(g,2);
 for(const w of g.water.values())assert.ok(w.x<=10||w.x>=12);
});
test('Splash cannot wet the thrower side, including when landing near the center',()=>{
 const g=new ZodiacGame();g.start();g.ai=()=>{};
 g.impact({team:0,dx:1,dy:0,charge:true},13,4);
 assert.ok([...g.water.values()].every(w=>w.x>=12));
 const before=g.water.size;g.impact({team:0,dx:1,dy:0},5,4);
 assert.equal(g.water.size,before);
 const p=g.players[0];p.x=23;p.y=0;p.ammo=1;
 assert.equal(g.throwBall(0,1),false);assert.equal(p.ammo,1);
});
test('Full-screen water page provides a charge meter and touch release control',async()=>{
 const html=await readFile(new URL('../dist/water.html',import.meta.url),'utf8');
 const css=await readFile(new URL('../dist/zodiac.css',import.meta.url),'utf8');
 const ui=await readFile(new URL('../dist/zodiac-game.mjs',import.meta.url),'utf8');
 assert.match(html,/id="powerTrack"/);assert.match(html,/id="touchKick"/);
 assert.match(css,/height:100dvh/);assert.match(ui,/releaseCharge\(\)/);
});
