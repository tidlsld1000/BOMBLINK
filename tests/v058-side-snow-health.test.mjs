import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {sideSnowGeometry,drawReferenceSideSnow,selectedHealthState,LOW_HP} from '../dist/arena-finish-v058.mjs';
import {SLEIGH_REINDEER,drawSantaSleigh} from '../dist/winter.mjs';
import {PLAYER_ART_SCALE} from '../dist/water-visual-style.mjs';
import {ZodiacGame,MAX_HP,castleTile,wall} from '../dist/zodiac-engine.mjs';
const src=f=>readFileSync(new URL('../dist/'+f,import.meta.url),'utf8');
function mock(){const calls=[],gradient={addColorStop:(...v)=>calls.push(['stop',...v])};const c=new Proxy({createLinearGradient:()=>gradient},{get:(o,k)=>o[k]??((...a)=>calls.push([k,...a])),set:(o,k,v)=>(calls.push([k,v]),o[k]=v,true)});return {calls,c};}
test('Snow grows progressively down both sides from the village to the lower edges',()=>{
 for(const side of [0,1]){
  assert.equal(sideSnowGeometry(0,side).points.length,0);
  const a=sideSnowGeometry(.25,side),b=sideSnowGeometry(.5,side),d=sideSnowGeometry(1,side);
  assert.ok(a.end>282&&b.end>a.end&&d.end===941);
  assert.ok(d.points.some(p=>p.y>850));
  assert.ok(d.points.every(p=>side?p.x>=1672-180:p.x<=180));
  assert.ok(side?d.points.at(-1).x<1672:d.points.at(-1).x>0);
 }
 const q=mock();drawReferenceSideSnow(q.c,.6);assert.equal(q.calls.filter(x=>x[0]==='clip').length,2);
 assert.ok(q.calls.filter(x=>x[0]==='stop').every(x=>/^#[0-9a-f]{6}$/i.test(x[2])));
 assert.match(src('zodiac-game.mjs'),/drawImage\(referenceSideSnow/);
});
test('Water sleigh uses two visible independently paced reindeer with the existing gift sack',()=>{
 assert.equal(SLEIGH_REINDEER.length,2);
 assert.ok(SLEIGH_REINDEER[1].x-SLEIGH_REINDEER[0].x>=80);
 assert.notEqual(SLEIGH_REINDEER[0].phase,SLEIGH_REINDEER[1].phase);
 const {calls,c}=mock();drawSantaSleigh(c,1);
 for(const r of SLEIGH_REINDEER)assert.ok(calls.some(x=>x[0]==='translate'&&x[1]===r.x&&x[2]===r.y));
 assert.match(src('winter.mjs'),/santa\(c,true\)/);
});
test('Selected HP warning fires only on threshold crossing or selecting a different critical guardian',()=>{
 assert.equal(LOW_HP,300);const g=new ZodiacGame();
 const state=(hp,match='running',previous=null,id=0)=>selectedHealthState({id,hp},match,previous);
 const normal=state(700);assert.equal(normal.percent,100);assert.equal(normal.trigger,false);
 const almost=state(301,'running',normal);assert.equal(almost.critical,false);
 const critical=state(300,'running',almost);assert.equal(critical.critical,true);assert.equal(critical.trigger,true);
 assert.equal(critical.display,300);assert.equal(state(275,'running',critical).trigger,false);
 assert.equal(state(275,'paused',critical).trigger,false);
 assert.equal(state(299,'running',critical,1).trigger,true);
 assert.equal(state(0,'ended',critical).critical,false);
 assert.equal(state(700,'ready',critical).critical,false);
 assert.equal(state(-3).percent,0);assert.equal(state(750).percent,100);assert.equal(g.players[0].hp,700);
});
test('Personal HP HUD has every 100 mark from zero to 700 and a reduced-motion alternative',()=>{
 const html=src('water.html'),css=src('zodiac.css'),ui=src('zodiac-game.mjs');
 const ticks=html.match(/class="my-hp-ticks"[^>]*>(.*?)<\/div>/s)[1];
 assert.deepEqual([...ticks.matchAll(/<span>(\d+)<\/span>/g)].map(x=>+x[1]),[0,100,200,300,400,500,600,700]);
 assert.match(html,/id="myHpTrack"[^>]*aria-valuemax="700"/);
 assert.match(ui,/selectedHealthState\(chosen,game.state,previousHealth\)/);
 assert.match(css,/animation:low-hp-shake/);assert.match(css,/prefers-reduced-motion:reduce[^}]*hp-shake canvas/);
});
test('Player artwork fits the gate silhouette without changing hit or castle collision rules',()=>{
 assert.equal(PLAYER_ART_SCALE,.5);assert.equal(MAX_HP,700);
 assert.ok(182*PLAYER_ART_SCALE<=91);
 assert.equal(castleTile(1,8),true);assert.equal(wall(1,8,10,'glacier'),true);
 assert.match(src('zodiac-game.mjs'),/winter-front-wall-v058.png/);
});
