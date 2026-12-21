export const W=15,H=9;
export const CASTLE_MAX_HP=1500;
export const UPGRADE_THRESHOLD=50, SUPER_UPGRADE_THRESHOLD=100, CORE_DAMAGE=14, UPGRADED_DAMAGE=42, SUPER_UPGRADED_DAMAGE=70, CORE_LIFETIME=25;
export const coreDamage=c=>c.level===2?SUPER_UPGRADED_DAMAGE:c.level===1?UPGRADED_DAMAGE:CORE_DAMAGE;
export function coreTraffic(game){return {waiting:game.cores.filter(c=>(c.blockedTurns??0)>0).length,pending:game.spawnPending.filter(Boolean).length};}
export const DIRS=[[0,-1],[1,0],[0,1],[-1,0]];
export const DIR_NAMES=['위','오른쪽','아래','왼쪽'];
export const teamColors=['#55e8e1','#ff8b68'];
export const skins=[
 {name:'볼트',eng:'VOLT',color:'#f6b74a',type:0},{name:'아쿠아',eng:'AQUA',color:'#64b9ff',type:1},
 {name:'모스',eng:'MOSS',color:'#92e175',type:2},{name:'노바',eng:'NOVA',color:'#b99aff',type:3},
 {name:'플레어',eng:'FLARE',color:'#ff795c',type:4},{name:'프로스트',eng:'FROST',color:'#d3f3ff',type:5},
 {name:'섀도',eng:'SHADOW',color:'#8c99c1',type:6},{name:'스파크',eng:'SPARK',color:'#f4e85b',type:7}
];
const mirror=(a)=>[...a,...a.map(([x,y])=>[W-1-x,y])];
export const maps=[
 {name:'오비트 도크',eng:'ORBIT DOCK',desc:'상단·중앙·하단 개방 전장',color:'#54d7dc',ground:'#14282d',walls:mirror([[3,1],[3,2],[3,6],[3,7],[5,3],[5,5]])},
 {name:'프리즘 정원',eng:'PRISM GARDEN',desc:'중앙 장벽을 돌아가는 교차로',color:'#99df8d',ground:'#213529',walls:[...mirror([[3,2],[3,6],[5,1],[5,7],[6,3],[6,5]]),[7,4]]},
 {name:'네온 협곡',eng:'NEON CANYON',desc:'좁은 갈림길을 선점하는 맵',color:'#c49dff',ground:'#2b243d',walls:[...mirror([[3,0],[3,1],[3,3],[3,4],[3,5],[3,7],[3,8],[5,2],[5,6]]),[7,0],[7,1],[7,7],[7,8]]},
 {name:'솔라 파운드리',eng:'SOLAR FOUNDRY',desc:'네 개의 기둥과 열린 중앙 전장',color:'#f4b86b',ground:'#352b22',walls:mirror([[4,1],[5,1],[4,2],[5,2],[4,6],[5,6],[4,7],[5,7],[3,2]])},
 {name:'스노우 빌리지',eng:'SNOW VILLAGE',desc:'넓은 광장과 눈 덮인 골목',color:'#76bbd6',ground:'#dbeef6',winterTheme:'village',walls:[...mirror([[3,1],[4,1],[3,7],[4,7],[5,2],[5,6],[6,3],[6,5]]),[7,0],[7,8]]},
 {name:'캔디 케인 광장',eng:'CANDY CANE SQUARE',desc:'지그재그 통로와 교차 랠리',color:'#e87e98',ground:'#fae7eb',winterTheme:'candy',walls:[...mirror([[3,0],[3,1],[3,3],[3,5],[3,7],[3,8],[5,1],[5,2],[5,6],[5,7],[6,4]]),[7,2],[7,6]]}
];
// Six tiles per castle, with three outward-facing spawn ports.
export const BASE_AREAS=[{x:0,y:3,w:2,h:3},{x:13,y:3,w:2,h:3}];
export const BASES=[[1,4],[13,4]];
export const baseTeam=(x,y)=>BASE_AREAS.findIndex(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h);
export const SPAWN_ROWS=[4,3,5];
export const DIFFICULTIES=[{name:'쉬움',rate:0.62,react:0.85},{name:'보통',rate:0.34,react:0.45},{name:'어려움',rate:0.19,react:0.18}];
const key=(x,y)=>x+','+y;
const dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
export class Game {
 constructor(opts={}) {
  this.characterAbilities=opts.characterAbilities===true;
  this.map=maps[opts.map??0]??maps[0];this.walls=new Set(this.map.walls.map(([x,y])=>key(x,y)));
  this.mode=opts.mode??'ai';this.difficulty=DIFFICULTIES[opts.difficulty??1]??DIFFICULTIES[1];this.duration=opts.duration??150;
  this.time=this.duration;this.elapsed=0;this.state='ready';this.winner=null;this.gates=new Map();this.cores=[];this.items=[];this.events=[];this.floating=[];
  this.hp=[CASTLE_MAX_HP,CASTLE_MAX_HP];this.shields=[0,0];this.stats=[{damage:0,captures:0,gates:0,items:0},{damage:0,captures:0,gates:0,items:0}];
  this.players=[this.makePlayer(0,opts.skin??0),this.makePlayer(1,opts.enemySkin??3)];
  this.spawnClock=1.1;this.spawnIndex=[0,0];this.spawnPending=[false,false];this.spawnSerial=[0,0];this.itemClock=8;this.aiClock=0;this.nextId=0;this.rng=opts.rng??Math.random;this.corePriority=opts.corePriority===0||opts.corePriority===1?opts.corePriority:Number(this.rng()>=0.5);
 }
 makePlayer(team,skin){const ability=getCharacterAbility(skin,this.characterAbilities);return {team,skin,ability,x:team===0?2:12,y:4,px:team===0?2:12,py:4,dir:team===0?1:3,energy:ability.maxEnergy,regen:0,cooldown:0,dash:0,pulse:0,shield:0,move:0,target:null};}
 isBase(x,y){return baseTeam(x,y)!==-1}
 open(x,y,player=false){return x>=0&&y>=0&&x<W&&y<H&&!this.walls.has(key(x,y))&&(!player||!this.isBase(x,y))}
 // Shared four-neighbour pathfinding. All walkable map tiles may be traversed.
 findPath(x,y,goal,canEnter,order=[0,1,2,3]){
  if(goal(x,y))return [];
  const q=[{x,y,path:[]}],seen=new Set([key(x,y)]);
  for(let i=0;i<q.length;i++){const n=q[i];for(const d of order){const [dx,dy]=DIRS[d],nx=n.x+dx,ny=n.y+dy,k=key(nx,ny);
   if(!canEnter(nx,ny)||seen.has(k))continue;const p=[...n.path,d];if(goal(nx,ny))return p;
   seen.add(k);q.push({x:nx,y:ny,path:p});
  }}return null;
 }
 path(x,y,tx,ty,player=false){
  if(!this.open(tx,ty,player))return null;
  return this.findPath(x,y,(a,b)=>a===tx&&b===ty,(a,b)=>this.open(a,b,player));
 }
 pathToBase(x,y,team){
  // A bomb may hit any castle tile; never use the other castle as a shortcut.
  const order=team===1?[1,0,2,3]:[3,0,2,1];
  return this.findPath(x,y,(a,b)=>baseTeam(a,b)===team,(a,b)=>this.open(a,b)&&(baseTeam(a,b)===-1||baseTeam(a,b)===team),order);
 }
 pathToWaypoint(c){
  const w=c.waypoint;if(!w||c.x===w.x&&c.y===w.y)return null;
  const order=c.team===0?[0,1,2,3]:[0,3,2,1];
  return this.findPath(c.x,c.y,(a,b)=>a===w.x&&b===w.y,(a,b)=>this.open(a,b,true),order);
 }
 automaticRoute(c){return this.pathToWaypoint(c)??this.pathToBase(c.x,c.y,1-c.team)}
 // Direction prediction is also used by AI to intercept vertically moving bombs.
 plannedDir(c){const gate=this.gates.get(key(c.x,c.y));if(gate)return gate.dir;
  if(c.manual===0)return this.automaticRoute(c)?.[0]??c.dir;
  const [dx,dy]=DIRS[c.dir];return this.open(c.x+dx,c.y+dy)?c.dir:this.pathToBase(c.x,c.y,1-c.team)?.[0]??c.dir;
 }
 start(){if(this.state==='ready')this.state='running'}
 pause(){if(this.state==='running')this.state='paused';else if(this.state==='paused')this.state='running'}
 emit(type,x,y,team,text=''){this.events.push({type,x,y,team,text});if(this.events.length>70)this.events.shift()}
 move(team,d,dash=false){
  if(this.state!=='running')return false;const p=this.players[team];if(!p||d<0||d>3||!Number.isInteger(d))return false;
  p.dir=d;if(p.move>0)return false;const [dx,dy]=DIRS[d];let x=p.x+dx,y=p.y+dy;if(!this.open(x,y,true))return false;
  if(dash&&p.dash<=0){for(let i=0;i<p.ability.dashDistance-1;i++){if(!this.open(x+dx,y+dy,true))break;x+=dx;y+=dy;}p.dash=p.ability.dashCooldown;this.emit('dash',x,y,team,'대시');}
  p.px=p.x;p.py=p.y;p.x=x;p.y=y;p.move=p.ability.moveTime;this.collect(p);return true;
 }
 aim(team,d){if(d>=0&&d<4&&Number.isInteger(d))this.players[team].dir=d}
 setTarget(team,x,y){const p=this.players[team];if(this.state==='running'&&this.open(x,y,true))p.target={x,y}}
 place(team,x=this.players[team].x,y=this.players[team].y,d=this.players[team].dir){
  if(this.state!=='running')return false;const p=this.players[team];if(!this.open(x,y,true)||!Number.isInteger(d)||d<0||d>3||p.cooldown>0||p.energy<1||Math.abs(p.x-x)+Math.abs(p.y-y)>2)return false;
  const [dx,dy]=DIRS[d]; if(!this.open(x+dx,y+dy))return false;
  const k=key(x,y),old=this.gates.get(k);if(old?.team===team&&old.dir===d&&old.life>2)return false;
  p.energy-=1;p.cooldown=0.18;this.gates.set(k,{x,y,dir:d,team,life:p.ability.gateLife});this.stats[team].gates++;this.emit('gate',x,y,team,'유도 발판 '+DIR_NAMES[d]);return true;
 }
 // Space / Enter: install in facing direction, or rotate an existing friendly plate.
 guide(team){
  if(this.state!=='running')return false;const p=this.players[team];if(p.cooldown>0)return false;
  const tile=key(p.x,p.y),old=this.gates.get(tile);
  if(old?.team!==team)return this.place(team,p.x,p.y,p.dir);
  // Refresh an almost-expired plate without changing its direction, so long rallies remain possible.
  if(old.life<=2&&p.energy>0&&old.dir===p.dir)return this.place(team,p.x,p.y,p.dir);
  let d=-1;if(p.dir!==old.dir){const [dx,dy]=DIRS[p.dir];if(this.open(p.x+dx,p.y+dy))d=p.dir;}
  if(d===-1)for(let i=1;i<=3;i++){const nd=(old.dir+i)%4,[dx,dy]=DIRS[nd];if(this.open(p.x+dx,p.y+dy)){d=nd;break;}}
  if(d===-1)return false;
  old.dir=d;p.dir=d;p.cooldown=.18;this.emit('gate',p.x,p.y,team,'유도 발판 '+DIR_NAMES[d]+' 방향');return true;
 }
 canGuide(team){const p=this.players[team];return this.state==='running'&&(p.energy>0||this.gates.get(key(p.x,p.y))?.team===team)}
 pulse(team){
  if(this.state!=='running')return false;const p=this.players[team];if(p.pulse>0)return false;
  const near=this.cores.filter(c=>c.team!==team&&dist(c,p)<=p.ability.pulseRange).sort((a,b)=>dist(a,p)-dist(b,p));if(!near.length){this.emit('notice',p.x,p.y,team,'범위 내 상대 코어 없음');return false;}
  p.pulse=p.ability.pulseCooldown;for(const c of near){this.capture(c,team);c.waypoint=null;c.manual=0;let route=this.pathToBase(c.x,c.y,1-team);if(route?.length)c.dir=route[0];}
  this.emit('pulse',p.x,p.y,team,'코어 펄스!');return true;
 }
 capture(c,team){
  if(c.team===team)return false;
  c.team=team;c.conversions=(c.conversions??0)+1;this.stats[team].captures++;
  this.emit('capture',c.x,c.y,team,'전환 '+c.conversions+'회');
  const level=c.level??0;
  if(level===0&&c.conversions>=UPGRADE_THRESHOLD){
   c.level=1;c.life=Math.max(c.life??0,CORE_LIFETIME);
   this.emit('upgrade',c.x,c.y,team,'강화 코어 탄생! (피해 '+UPGRADED_DAMAGE+')');
  }
  if(c.level===1&&c.conversions>=SUPER_UPGRADE_THRESHOLD){
   c.level=2;c.life=Math.max(c.life??0,CORE_LIFETIME);
   this.emit('super-upgrade',c.x,c.y,team,'초강화 코어 탄생! (피해 '+SUPER_UPGRADED_DAMAGE+')');
  }
  return true;
 }
 coreOccupied(x,y,except=null){return this.cores.some(c=>c!==except&&!(c.life<=0)&&c.x===x&&c.y===y);}
 spawn(team) {
  const x=team===0?2:12,dir=team===0?1:3,start=this.spawnIndex[team]%SPAWN_ROWS.length;
  let lane=-1;
  for(let i=0;i<SPAWN_ROWS.length;i++){const candidate=(start+i)%SPAWN_ROWS.length,yy=SPAWN_ROWS[candidate];if(this.open(x,yy,true)&&!this.coreOccupied(x,yy)){lane=candidate;this.spawnIndex[team]+=i+1;break;}}
  if(lane<0)return false;
  const y=SPAWN_ROWS[lane];
  // Centre, upper flank and lower flank in rotation. Choose an open waypoint for each map.
  let waypoint=null;if(lane){const row=lane===1?1:7;for(const a of [9,10,8,11,7,6]){
   const wx=team===0?a:W-1-a;if(this.open(wx,row,true)&&this.path(x,y,wx,row,true)){waypoint={x:wx,y:row};break;}
  }}
  this.cores.push({id:++this.nextId,bornTeam:team,serial:++this.spawnSerial[team],x,y,px:x,py:y,dir,team,life:CORE_LIFETIME,conversions:0,level:0,manual:0,waypoint,progress:0,wait:0.38,blockedTurns:0});
  return true;
 }
 collect(p){const i=this.items.findIndex(i=>i.x===p.x&&i.y===p.y);if(i<0)return;const item=this.items.splice(i,1)[0];this.stats[p.team].items++;
  if(item.type==='battery')p.energy=p.ability.maxEnergy;else if(item.type==='repair')this.hp[p.team]=Math.min(CASTLE_MAX_HP,this.hp[p.team]+12);else this.shields[p.team]=Math.min(2,this.shields[p.team]+1);
  this.emit('item',p.x,p.y,p.team,{battery:'에너지 충전',repair:'기지 +12',shield:'실드 +1'}[item.type]);
 }
 spawnItem(){let x,y;for(let i=0;i<40;i++){x=3+Math.floor(this.rng()*9);y=1+Math.floor(this.rng()*7);if(this.open(x,y,true)&&!this.items.some(a=>a.x===x&&a.y===y)&&!this.players.some(p=>p.x===x&&p.y===y)){this.items.push({x,y,type:['battery','repair','shield'][Math.floor(this.rng()*3)],life:14});break;}}}
 // DAY04 collision avoidance
 detour(c){
  const target=1-c.team,order=target===1?[1,0,2,3]:[3,0,2,1];
  const canEnter=(x,y)=>this.open(x,y)&&(baseTeam(x,y)===target||(baseTeam(x,y)===-1&&!this.coreOccupied(x,y,c)));
  const route=this.findPath(c.x,c.y,(x,y)=>baseTeam(x,y)===target,canEnter,order);
  if(route?.length)return route[0];
  let best=-1,bestLength=Infinity;
  for(const d of order){const [dx,dy]=DIRS[d],x=c.x+dx,y=c.y+dy;if(!this.open(x,y,true)||this.coreOccupied(x,y,c))continue;const remaining=this.pathToBase(x,y,target);if(remaining&&remaining.length<bestLength){best=d;bestLength=remaining.length;}}
  return best;
 }
 updateCores(dt){
  for(const c of this.cores){c.life-=dt;c.wait-=dt;}
  this.cores=this.cores.filter(c=>c.life>0);
  const due=this.cores.filter(c=>c.wait<=0);
  if(!due.length)return;
  const priority=this.corePriority++%2;
  due.sort((a,b)=>(b.blockedTurns??0)-(a.blockedTurns??0)||Number(b.team===priority)-Number(a.team===priority)||(a.serial??a.id??0)-(b.serial??b.id??0)||Number((b.bornTeam??b.team)===priority)-Number((a.bornTeam??a.team)===priority)||(a.id??0)-(b.id??0));
  for(const c of due){c.wait+=0.38;if(!this.advance(c)){const i=this.cores.indexOf(c);if(i>=0)this.cores.splice(i,1);}}
 }
 advance(c){
  const gate=this.gates.get(key(c.x,c.y));
  if(gate){this.capture(c,gate.team);c.dir=gate.dir;c.manual=1;c.waypoint=null;}
  else if(c.manual===0){
   if(c.waypoint&&c.x===c.waypoint.x&&c.y===c.waypoint.y)c.waypoint=null;
   const route=this.automaticRoute(c);if(!route?.length)return false;c.dir=route[0];
  }
  // A guided bomb keeps its direction until another plate or an obstacle/border.
  let [dx,dy]=DIRS[c.dir],nx=c.x+dx,ny=c.y+dy;
  if(!this.open(nx,ny)){c.manual=0;c.waypoint=null;const route=this.pathToBase(c.x,c.y,1-c.team);if(!route?.length)return false;c.dir=route[0];[dx,dy]=DIRS[c.dir];nx=c.x+dx;ny=c.y+dy;}
  if(baseTeam(nx,ny)===-1&&this.coreOccupied(nx,ny,c)){
   c.blockedTurns=(c.blockedTurns??0)+1;
   c.px=c.x;c.py=c.y;
   if(c.blockedTurns<2)return true;
   const alternative=this.detour(c);if(alternative<0)return true;
   c.dir=alternative;c.manual=0;c.waypoint=null;[dx,dy]=DIRS[c.dir];nx=c.x+dx;ny=c.y+dy;
   if(!this.open(nx,ny)||baseTeam(nx,ny)===-1&&this.coreOccupied(nx,ny,c))return true;
  }
  c.blockedTurns=0;c.px=c.x;c.py=c.y;c.x=nx;c.y=ny;
  const victim=baseTeam(nx,ny);
  if(victim!==-1){if(victim!==c.team){if(this.shields[victim]>0){this.shields[victim]--;this.emit('shield',nx,ny,victim,'방어!')}else{const damage=Math.min(coreDamage(c),this.hp[victim]);this.hp[victim]-=damage;this.stats[c.team].damage+=damage;this.emit('hit',nx,ny,c.team,'−'+damage);}}else {this.hp[victim]=Math.min(CASTLE_MAX_HP,this.hp[victim]+5);this.emit('repair',nx,ny,victim,'+5');}return false;}
  return true;
 }
 enemyAI(){
  let p=this.players[1];if(this.mode!=='ai')return;
  let hostile=this.cores.filter(c=>c.team===0).sort((a,b)=>b.x-a.x);
  if(hostile.length&&p.pulse<=0&&this.difficulty.react<0.6&&hostile.some(c=>dist(c,p)<=2)){this.pulse(1);return}
  let c=hostile.find(c=>c.x>5);let target;
  if(c){const planned=this.plannedDir(c);let [dx,dy]=DIRS[planned??c.dir];let x=c.x+dx,y=c.y+dy;if(!this.open(x,y,true)){x=c.x;y=c.y;}target={x,y};}
  else target={x:10,y:4};
  if(p.energy>0&&c&&dist(p,target)<=2){let route=this.pathToBase(target.x,target.y,0);if(route?.length&&this.place(1,target.x,target.y,route[0]))return;}
  const route=this.path(p.x,p.y,target.x,target.y,true);if(route?.length)this.move(1,route[0]);
  else if(!c){const item=this.items.find(i=>dist(i,p)<5);if(item){let r=this.path(p.x,p.y,item.x,item.y,true);if(r?.length)this.move(1,r[0]);}}
 }
 step(dt){
  if(this.state!=='running')return;dt=Math.max(0,Math.min(dt,0.1));this.elapsed+=dt;this.time=Math.max(0,this.duration-this.elapsed);
  for(const p of this.players){p.move=Math.max(0,p.move-dt);p.cooldown=Math.max(0,p.cooldown-dt);p.dash=Math.max(0,p.dash-dt);p.pulse=Math.max(0,p.pulse-dt);p.regen+=dt;
   if(p.regen>=p.ability.regenInterval){p.regen-=p.ability.regenInterval;p.energy=Math.min(p.ability.maxEnergy,p.energy+1);}
   if(p.target&&p.move<=0){let r=this.path(p.x,p.y,p.target.x,p.target.y,true);if(r?.length)this.move(p.team,r[0]);else p.target=null;}
  }
  for(const [k,g] of this.gates){g.life-=dt;if(g.life<=0)this.gates.delete(k)}
  for(const item of this.items)item.life-=dt;this.items=this.items.filter(i=>i.life>0);
  this.spawnClock-=dt;if(this.spawnClock<=0){this.spawnClock+=3.5;this.spawnPending[0]=true;this.spawnPending[1]=true;}
  for(let t=0;t<2;t++)if(this.spawnPending[t]&&this.spawn(t))this.spawnPending[t]=false;
  this.itemClock-=dt;if(this.itemClock<=0){this.itemClock+=9;this.spawnItem()}
  this.aiClock-=dt;if(this.aiClock<=0){this.aiClock=this.difficulty.rate;this.enemyAI()}
  this.updateCores(dt);
  if(this.hp.some(x=>x<=0)||this.time<=0){this.winner=this.hp[0]===this.hp[1]?-1:this.hp[0]>this.hp[1]?0:1;this.state='ended';this.emit('finish',7,4,this.winner,'전투 종료');}
 }
}


const BASE_CHARACTER_ABILITY = Object.freeze({
    maxEnergy: 5,
    regenInterval: 2.3,
    moveTime: 0.115,
    gateLife: 14,
    pulseCooldown: 9,
    dashCooldown: 3,
    pulseRange: 3,
    dashDistance: 3
});

const CHARACTER_PASSIVES = Object.freeze({
    VOLT:   {regenInterval: 2.3 / 1.15},
    AQUA:   {moveTime: 0.115 / 1.1},
    MOSS:   {gateLife: 17},
    NOVA:   {pulseCooldown: 7},
    FLARE:  {dashCooldown: 2.5},
    FROST:  {pulseRange: 4},
    SHADOW: {dashDistance: 4},
    SPARK:  {maxEnergy: 6}
});

export function getCharacterAbility(skin, enabled=true) {
    const code = String(skins[skin]?.eng ?? '')
        .trim().toUpperCase();

    return Object.freeze({
        ...BASE_CHARACTER_ABILITY,
        ...(enabled ? CHARACTER_PASSIVES[code] ?? {} : {}),
        code
    });
}
