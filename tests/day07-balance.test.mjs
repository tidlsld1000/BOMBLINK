import test from 'node:test';
import assert from 'node:assert/strict';
import {
    Game,maps,DIFFICULTIES,CASTLE_MAX_HP
} from '../dist/engine.mjs';

function rng(seed){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}

test('Difficulty benchmark: reproducible matches on all arenas',()=>{
 const results=[];

 for(let difficulty=0;difficulty<DIFFICULTIES.length;difficulty++){
  const result={
   difficulty:['Easy','Normal','Hard'][difficulty],
   matches:0,wins:0,draws:0,losses:0,
   damage:0,captures:0,items:0
  };

  for(let map=0;map<maps.length;map++)
  for(const seed of [17,39,77]){

   const skin=seed%8;
   const g=new Game({
    map,difficulty,mode:'ai',
    duration:150,rng:rng(seed),
    skin,enemySkin:skin,
    characterAbilities:true
   });

   assert.deepEqual(
    g.players[0].ability,
    g.players[1].ability
   );

   g.start();

   for(let tick=0;tick<1600&&g.state==='running';tick++){
    const p=g.players[0];
    const d=(Math.floor(tick/5)+seed)%4;

    if(tick%7===0){
     g.aim(0,d);
     g.guide(0);
    }

    if(tick%3===0&&p.move===0){
     g.move(0,d,tick%13===0&&p.dash===0);
    }

    if(tick%11===0)g.pulse(0);

    g.step(.1);

    assert.ok(g.hp.every(
     h=>Number.isFinite(h)&&h>=0&&h<=CASTLE_MAX_HP
    ));

    assert.ok(g.players.every(
     p=>g.open(p.x,p.y,true)&&
     p.energy>=0&&p.energy<=p.ability.maxEnergy
    ));

    assert.equal(
     new Set(g.cores.map(c=>c.x+','+c.y)).size,
     g.cores.length
    );

    assert.ok(g.cores.every(
     c=>g.open(c.x,c.y,true)
    ));
   }

   assert.equal(g.state,'ended');
   assert.ok([-1,0,1].includes(g.winner));

   result.matches++;

   if(g.winner===1)result.wins++;
   else if(g.winner===-1)result.draws++;
   else result.losses++;

   result.damage+=g.stats[1].damage;
   result.captures+=g.stats[1].captures;
   result.items+=g.stats[1].items;
  }

  results.push(result);
 }

 assert.equal(
  results.reduce((sum,r)=>sum+r.matches,0),DIFFICULTIES.length*maps.length*3
 );

 for(const r of results){
  assert.equal(r.wins+r.draws+r.losses,r.matches);
 }

 assert.ok(results.every(r=>r.damage>0&&r.captures>0));
 for(let i=1;i<DIFFICULTIES.length;i++){
  assert.ok(DIFFICULTIES[i].rate<DIFFICULTIES[i-1].rate);
  assert.ok(DIFFICULTIES[i].react<DIFFICULTIES[i-1].react);
  assert.ok(DIFFICULTIES[i].tactics>DIFFICULTIES[i-1].tactics);
 }

 console.table(results);
});