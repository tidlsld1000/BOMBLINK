import {flightPosition} from './winter.mjs';
export const W=15,H=9;
export const CASTLE_MAX_HP=700;
export const MATCH_DURATION=90;
export const UPGRADE_THRESHOLD=50, SUPER_UPGRADE_THRESHOLD=100, CORE_DAMAGE=50, UPGRADED_DAMAGE=80, SUPER_UPGRADED_DAMAGE=150, CORE_LIFETIME=25;
export const CASTLE_GUARD_THRESHOLD=200, CASTLE_GUARD_SECONDS=2;
export const coreStepTime=c=>[.38,.30,.23][c.level??0]??.38;
export const coreDamage=c=>c.level===2?SUPER_UPGRADED_DAMAGE:c.level===1?UPGRADED_DAMAGE:CORE_DAMAGE;
export function coreTraffic(game){return {waiting:game.cores.filter(c=>(c.blockedTurns??0)>0).length,pending:game.spawnPending.filter(Boolean).length};}
export const DIRS=[[0,-1],[1,0],[0,1],[-1,0]];
export const DIR_NAMES=['위','오른쪽','아래','왼쪽'];
export const teamColors=['#519fff','#54d98a'];
export const SPEED_MAX_LEVEL=3, SPEED_PER_LEVEL=.1, SUPPLY_TYPES=['skate','lightning','spanner'];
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
// A larger winter festival arena. '#' denotes a solid, playable obstacle.
const festivalHalf=[
 '##########',
 '#.........',
 '#..###..#.',
 '#...#...#.',
 '...##.#...',
 '...#..#..#',
 '...#..#..#',
 '#..#..#...',
 '#...#...#.',
 '#..###..#.',
 '#.........',
 '##########'
];
export const FESTIVAL_MAP=maps.length;
maps.push({name:'윈터 페스티벌',eng:'WINTER FESTIVAL',desc:'눈길과 황금 블록이 있는 확장 전장',
 color:'#e8bc50',ground:'#d9b27c',winterTheme:'festival',width:20,height:12,
 walls:festivalHalf.flatMap((row,y)=>Array.from(row,(ch,x)=>ch==='#'?[[x,y],[19-x,y]]:[]).flat())});
export function arenaSize(map){return {width:map?.width??W,height:map?.height??H}}
export function baseAreasFor(map){
 const {width,height}=arenaSize(map);
 if(width===W&&height===H)return BASE_AREAS;
 const y=Math.floor((height-3)/2);
 return [{x:0,y,w:2,h:3},{x:width-2,y,w:2,h:3}];
}
// Six tiles per castle, with three outward-facing spawn ports.
export const BASE_AREAS=[{x:0,y:3,w:2,h:3},{x:13,y:3,w:2,h:3}];
export const BASES=[[1,4],[13,4]];
export const baseTeam=(x,y,map)=>baseAreasFor(map).findIndex(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h);
export const SPAWN_ROWS=[4,3,5];
export const DIFFICULTIES=[
 {name:'쉬움',rate:0.62,react:0.85,horizon:1,tactics:0},
 {name:'보통',rate:0.34,react:0.45,horizon:2,tactics:1},
 {name:'어려움',rate:0.19,react:0.18,horizon:3,tactics:2}
];
const key=(x,y)=>x+','+y;
const dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
export class Game {
 constructor(opts={}) {
  this.characterAbilities=opts.characterAbilities===true;
  this.map=maps[opts.map??0]??maps[0];Object.assign(this,arenaSize(this.map));this.areas=baseAreasFor(this.map);this.walls=new Set(this.map.walls.map(([x,y])=>key(x,y)));
  this.mode=opts.mode??'ai';this.difficulty=DIFFICULTIES[opts.difficulty??1]??DIFFICULTIES[1];this.duration=opts.duration??MATCH_DURATION;
  this.time=this.duration;this.elapsed=0;this.state='ready';this.winner=null;this.endReason=null;this.gates=new Map();this.cores=[];this.items=[];this.events=[];this.floating=[];
  this.hp=[CASTLE_MAX_HP,CASTLE_MAX_HP];this.shields=[0,0];this.invulnerable=[0,0];this.damageSinceGuard=[0,0];this.stats=[{damage:0,captures:0,gates:0,items:0},{damage:0,captures:0,gates:0,items:0}];
  this.players=[this.makePlayer(0,opts.skin??0),this.makePlayer(1,opts.enemySkin??3)];
  this.spawnClock=1.1;this.spawnIndex=[0,0];this.spawnPending=[false,false];this.spawnSerial=[0,0];this.itemClock=8;this.aiClock=0;this.nextId=0;this.rng=opts.rng??Math.random;this.corePriority=opts.corePriority===0||opts.corePriority===1?opts.corePriority:Number(this.rng()>=0.5);
 }
 makePlayer(team,skin){
  const ability={...getCharacterAbility(skin,this.characterAbilities)},a=this.areas[team];
  const x=team===0?a.x+a.w:a.x-1,y=a.y+1;
  return {team,skin,ability,x,y,px:x,py:y,dir:team===0?1:3,speedLevel:0,baseMoveTime:ability.moveTime,energy:ability.maxEnergy,regen:0,cooldown:0,dash:0,pulse:0,shield:0,move:0,target:null};
 }
 baseTeam(x,y){return baseTeam(x,y,this.map)}
 isBase(x,y){return this.baseTeam(x,y)!==-1}
 open(x,y,player=false){return x>=0&&y>=0&&x<this.width&&y<this.height&&!this.walls.has(key(x,y))&&(!player||!this.isBase(x,y))}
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
  return this.findPath(x,y,(a,b)=>this.baseTeam(a,b)===team,(a,b)=>this.open(a,b)&&(this.baseTeam(a,b)===-1||this.baseTeam(a,b)===team),order);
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
 place(team,x=this.players[team].x,y=this.players[team].y,d=undefined){
  if(d===undefined){d=this.gateDirection(team,x,y,-1);}
  if(this.state!=='running')return false;const p=this.players[team];if(!this.open(x,y,true)||!Number.isInteger(d)||d<0||d>3||p.cooldown>0||p.energy<1||Math.abs(p.x-x)+Math.abs(p.y-y)>2)return false;
  const [dx,dy]=DIRS[d]; if(!this.open(x+dx,y+dy))return false;
  const k=key(x,y),old=this.gates.get(k);if(old?.team===team&&old.dir===d&&old.life>2)return false;
  p.energy-=1;p.cooldown=0.18;this.gates.set(k,{x,y,dir:d,team,life:p.ability.gateLife});this.stats[team].gates++;this.emit('gate',x,y,team,'유도 발판 '+DIR_NAMES[d]);return true;
 }
 // Start at up, then rotate clockwise for blue and counterclockwise for green.
 gateDirection(team,x,y,previous=-1){
  const step=team===0?1:-1;
  for(let i=1;i<=4;i++){const d=previous===-1?((i-1)*step+4)%4:(previous+i*step+8)%4;
   const [dx,dy]=DIRS[d];if(this.open(x+dx,y+dy))return d;}
  return -1;
 }
 guide(team){
  if(this.state!=='running')return false;const p=this.players[team];if(p.cooldown>0)return false;
  const old=this.gates.get(key(p.x,p.y));
  if(old?.team!==team)return this.place(team,p.x,p.y);
  // Renew an expiring plate in its current direction when energy is available.
  if(old.life<=2&&p.energy>0)return this.place(team,p.x,p.y,old.dir);
  const d=this.gateDirection(team,p.x,p.y,old.dir);if(d<0||d===old.dir)return false;
  old.dir=d;p.dir=d;p.cooldown=.18;this.emit('gate',p.x,p.y,team,'유도 발판 '+DIR_NAMES[d]+' 방향');return true;
 }
 canGuide(team){const p=this.players[team];return this.state==='running'&&(p.energy>0||this.gates.get(key(p.x,p.y))?.team===team)}
 pulse(team){
  if(this.state!=='running')return false;const p=this.players[team];if(p.pulse>0)return false;
  const near=this.cores.filter(c=>c.team!==team&&dist(c,p)<=p.ability.pulseRange).sort((a,b)=>dist(a,p)-dist(b,p));if(!near.length){this.emit('notice',p.x,p.y,team,'범위 내 상대 동물 없음');return false;}
  p.pulse=p.ability.pulseCooldown;for(const c of near){this.capture(c,team);c.waypoint=null;c.manual=0;let route=this.pathToBase(c.x,c.y,1-team);if(route?.length)c.dir=route[0];}
  this.emit('pulse',p.x,p.y,team,'동물 전환 펄스!');return true;
 }
 capture(c,team){
  if(c.team===team)return false;
  c.team=team;c.conversions=(c.conversions??0)+1;this.stats[team].captures++;
  this.emit('capture',c.x,c.y,team,'전환 '+c.conversions+'회');
  const level=c.level??0,oldStep=coreStepTime(c);
  if(level===0&&c.conversions>=UPGRADE_THRESHOLD){
   c.level=1;c.life=Math.max(c.life??0,CORE_LIFETIME);
   this.emit('upgrade',c.x,c.y,team,'늑대 등장! (피해 '+UPGRADED_DAMAGE+')');
  }
  if(c.level===1&&c.conversions>=SUPER_UPGRADE_THRESHOLD){
   c.level=2;c.life=Math.max(c.life??0,CORE_LIFETIME);
   this.emit('super-upgrade',c.x,c.y,team,'호랑이 등장! (피해 '+SUPER_UPGRADED_DAMAGE+')');
  }
  if(c.level!==level&&Number.isFinite(c.wait)&&c.wait>0)c.wait*=coreStepTime(c)/oldStep;
  return true;
 }
 damageCastle(victim,amount,attacker,x,y,allowShield=true){
  if(amount<=0||this.hp[victim]<=0)return 0;
  if(this.invulnerable[victim]>1e-9){this.emit('immune',x,y,victim,'성 무적 방어!');return 0;}
  if(allowShield&&this.shields[victim]>0){this.shields[victim]--;this.emit('shield',x,y,victim,'방어!');return 0;}
  const damage=Math.min(amount,this.hp[victim]);this.hp[victim]-=damage;
  if(attacker===0||attacker===1)this.stats[attacker].damage+=damage;
  this.damageSinceGuard[victim]+=damage;this.emit('hit',x,y,attacker,'−'+damage);
  if(this.hp[victim]>0&&this.damageSinceGuard[victim]>=CASTLE_GUARD_THRESHOLD){
   this.damageSinceGuard[victim]=0;this.invulnerable[victim]=CASTLE_GUARD_SECONDS;
   this.emit('guard',x,y,victim,'성 무적 2초!');
  }
  return damage;
 }
 coreOccupied(x,y,except=null){return this.cores.some(c=>c!==except&&!(c.life<=0)&&c.x===x&&c.y===y);}
 spawn(team) {
  const a=this.areas[team],x=team===0?a.x+a.w:a.x-1,dir=team===0?1:3;
  const rows=[a.y+1,a.y,a.y+2],start=this.spawnIndex[team]%rows.length;
  let lane=-1;
  for(let i=0;i<rows.length;i++){const candidate=(start+i)%rows.length,yy=rows[candidate];if(this.open(x,yy,true)&&!this.coreOccupied(x,yy)){lane=candidate;this.spawnIndex[team]+=i+1;break;}}
  if(lane<0)return false;
  const y=rows[lane];
  // Centre, upper flank and lower flank in rotation. Choose an open waypoint for each map.
  let waypoint=null;if(lane){const row=lane===1?1:this.height-2;for(const a of [9,10,8,11,7,6].map(v=>Math.round(v*this.width/W))){
   const wx=team===0?a:this.width-1-a;if(this.open(wx,row,true)&&this.path(x,y,wx,row,true)){waypoint={x:wx,y:row};break;}
  }}
  this.cores.push({id:++this.nextId,bornTeam:team,serial:++this.spawnSerial[team],x,y,px:x,py:y,dir,team,life:CORE_LIFETIME,conversions:0,level:0,manual:0,waypoint,progress:0,wait:0.38,blockedTurns:0});
  return true;
 }
 collect(p){const i=this.items.findIndex(i=>i.x===p.x&&i.y===p.y&&!(i.fall>0));if(i<0)return;
  const item=this.items.splice(i,1)[0];this.stats[p.team].items++;
  if(item.type==='skate'){
   p.speedLevel=Math.min(SPEED_MAX_LEVEL,p.speedLevel+1);
   p.ability.moveTime=p.baseMoveTime/(1+SPEED_PER_LEVEL*p.speedLevel);
  }else if(item.type==='lightning'){
   const enemy=1-p.team;this.damageCastle(enemy,100,p.team,this.areas[enemy].x,this.areas[enemy].y,false);
  }else if(item.type==='spanner')this.hp[p.team]=Math.min(CASTLE_MAX_HP,this.hp[p.team]+150);
  // Older saved/test scenarios may still contain the original items.
  else if(item.type==='battery')p.energy=p.ability.maxEnergy;
  else if(item.type==='repair')this.hp[p.team]=Math.min(CASTLE_MAX_HP,this.hp[p.team]+12);
  else if(item.type==='shield')this.shields[p.team]=Math.min(2,this.shields[p.team]+1);
  const label={skate:'스케이트 · 이동속도 '+p.speedLevel+'단계',lightning:'번개 · 상대 성 에너지 -100',spanner:'스패너 · 아군 성 에너지 +150',battery:'에너지 충전',repair:'기지 +12',shield:'실드 +1'};
  this.emit('item',p.x,p.y,p.team,label[item.type]??'보급품 획득');
 }
 spawnItem(){
  const flight=flightPosition(this.elapsed,false,this.width*60);
  // Wait for the sleigh to pass over the arena before releasing the next parcel.
  if(flight.x<180||flight.x>(this.width-3)*60)return false;
  const x=Math.max(3,Math.min(this.width-4,Math.floor(flight.x/60)));
  const rows=Array.from({length:this.height-2},(_,i)=>i+1).filter(y=>this.open(x,y,true)&&!this.items.some(i=>i.x===x&&i.y===y)&&!this.players.some(p=>p.x===x&&p.y===y));
  if(!rows.length)return false;
  const y=rows[Math.floor(this.rng()*rows.length)],type=SUPPLY_TYPES[Math.floor(this.rng()*SUPPLY_TYPES.length)];
  this.items.push({x,y,type,life:14,fall:1.2,dropY:flight.y});
  this.emit('supply',x,y,-1,'산타가 보급품을 투하했습니다');return true;
 }
 // DAY04 collision avoidance
 detour(c){
  const target=1-c.team,order=target===1?[1,0,2,3]:[3,0,2,1];
  const canEnter=(x,y)=>this.open(x,y)&&(this.baseTeam(x,y)===target||(this.baseTeam(x,y)===-1&&!this.coreOccupied(x,y,c)));
  const route=this.findPath(c.x,c.y,(x,y)=>this.baseTeam(x,y)===target,canEnter,order);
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
  for(const c of due){c.wait+=coreStepTime(c);if(!this.advance(c)){const i=this.cores.indexOf(c);if(i>=0)this.cores.splice(i,1);}}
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
  if(this.baseTeam(nx,ny)===-1&&this.coreOccupied(nx,ny,c)){
   c.blockedTurns=(c.blockedTurns??0)+1;
   c.px=c.x;c.py=c.y;
   if(c.blockedTurns<2)return true;
   const alternative=this.detour(c);if(alternative<0)return true;
   c.dir=alternative;c.manual=0;c.waypoint=null;[dx,dy]=DIRS[c.dir];nx=c.x+dx;ny=c.y+dy;
   if(!this.open(nx,ny)||this.baseTeam(nx,ny)===-1&&this.coreOccupied(nx,ny,c))return true;
  }
  c.blockedTurns=0;c.px=c.x;c.py=c.y;c.x=nx;c.y=ny;
  const victim=this.baseTeam(nx,ny);
  if(victim!==-1){if(victim!==c.team){this.damageCastle(victim,coreDamage(c),c.team,nx,ny);}else {this.hp[victim]=Math.min(CASTLE_MAX_HP,this.hp[victim]+5);this.emit('repair',nx,ny,victim,'+5');}return false;}
  return true;
 }
 // Predict a short visible route without moving cores, consuming gates or changing HP.
 aiForecast(c,horizon=this.difficulty.horizon){
  const sim={...c},result=[{x:c.x,y:c.y,step:0,team:c.team}];
  for(let i=1;i<=horizon;i++){
   const gate=this.gates.get(key(sim.x,sim.y));
   if(gate&&gate.life>Math.max(0,c.wait??0)+(i-1)*coreStepTime(c)){sim.team=gate.team;sim.dir=gate.dir;sim.manual=1;sim.waypoint=null;}
   else if(sim.manual===0){
    if(sim.waypoint&&sim.x===sim.waypoint.x&&sim.y===sim.waypoint.y)sim.waypoint=null;
    const route=this.automaticRoute(sim);if(!route?.length)break;sim.dir=route[0];
   }
   let [dx,dy]=DIRS[sim.dir],x=sim.x+dx,y=sim.y+dy;
   if(!this.open(x,y)){sim.manual=0;sim.waypoint=null;const route=this.pathToBase(sim.x,sim.y,1-sim.team);if(!route?.length)break;sim.dir=route[0];[dx,dy]=DIRS[sim.dir];x=sim.x+dx;y=sim.y+dy;}
   if(!this.open(x,y,true)||this.coreOccupied(x,y,c))break;
   sim.x=x;sim.y=y;result.push({x,y,step:i,team:sim.team});
  }
  return result;
 }
 aiStance(){
  if(this.hp[1]<=CASTLE_MAX_HP*.25||this.cores.some(c=>c.team===0&&c.x>=this.width-4&&coreDamage(c)>=UPGRADED_DAMAGE))return 'defend';
  if(this.time<=35&&this.hp[1]<this.hp[0])return 'attack';
  return 'balanced';
 }
 aiThreats(stance=this.aiStance()){
  const p=this.players[1],hard=this.difficulty.tactics===2;
  const approach=c=>Math.max(0,this.width-2-c.x)+Math.max(0,this.areas[1].y-c.y,c.y-(this.areas[1].y+2));
  const score=c=>(hard?coreDamage(c):coreDamage(c)*.45)+(stance==='defend'?8:4)*(this.width-approach(c))-dist(c,p);
  return this.cores.filter(c=>c.team===0&&!(c.life<=0))
   .filter(c=>{const gate=this.gates.get(key(c.x,c.y));return !(gate?.team===1&&gate.life>Math.max(0,c.wait??0));})
   .sort((a,b)=>score(b)-score(a)||(a.id??0)-(b.id??0));
 }
 aiMoveRoute(route){
  const p=this.players[1];if(!route?.length)return false;
  const hard=this.difficulty.tactics===2;
  const dash=hard&&p.dash<=0&&route.length>=p.ability.dashDistance&&route.slice(0,p.ability.dashDistance).every(d=>d===route[0]);
  return this.move(1,route[0],dash);
 }
 aiPlaceAt(x,y){
  const route=this.pathToBase(x,y,0);
  return !!route?.length&&this.place(1,x,y,route[0]);
 }
 aiCounterGate(){
  const p=this.players[1];if(p.energy<1||p.cooldown>0)return false;
  const friendly=this.cores.filter(c=>c.team===1&&dist(c,p)<=5).sort((a,b)=>coreDamage(b)-coreDamage(a));
  for(const c of friendly){
   for(const tile of this.aiForecast(c,1)){
    const gate=this.gates.get(key(tile.x,tile.y));
    if(gate?.team===0&&dist(tile,p)<=2&&this.aiPlaceAt(tile.x,tile.y))return true;
   }
  }
  return false;
 }
 aiCollectItem(maxRange){
  const p=this.players[1];let choice=null,best=-Infinity;
  for(const item of this.items){
   if(dist(item,p)>maxRange||!(item.life>0)||item.fall>0)continue;
   const value=item.type==='skate'?(p.speedLevel<SPEED_MAX_LEVEL?18:0):item.type==='lightning'?24:item.type==='spanner'?(this.hp[1]<CASTLE_MAX_HP?20:0):item.type==='battery'?(p.energy<=1?24:p.energy<=2?12:0):
    item.type==='shield'?(this.shields[1]<2?15:0):item.type==='repair'?(this.hp[1]<=CASTLE_MAX_HP-12?12:0):0;
   if(!value)continue;
   const route=this.path(p.x,p.y,item.x,item.y,true);
   if(route===null||route.length>maxRange||route.length*this.difficulty.rate>=item.life)continue;
   const score=value-route.length*2;
   if(score>best&&score>0){choice={item,route};best=score;}
  }
  if(!choice)return false;
  if(!choice.route.length){this.collect(p);return true;}
  return this.aiMoveRoute(choice.route);
 }
 enemyEasyAI(){
  const p=this.players[1],hostile=this.cores.filter(c=>c.team===0).sort((a,b)=>b.x-a.x);
  const c=hostile.find(c=>c.x>this.width/3);let target={x:this.width-5,y:this.areas[1].y+1};
  if(c){const planned=this.plannedDir(c),[dx,dy]=DIRS[planned??c.dir];const x=c.x+dx,y=c.y+dy;target=this.open(x,y,true)?{x,y}:{x:c.x,y:c.y};}
  if(p.energy>0&&c&&dist(p,target)<=2&&this.aiPlaceAt(target.x,target.y))return;
  const route=this.path(p.x,p.y,target.x,target.y,true);
  if(route?.length)this.move(1,route[0]);
  else if(!c){const item=this.items.find(i=>dist(i,p)<5);if(item){const r=this.path(p.x,p.y,item.x,item.y,true);if(r?.length)this.move(1,r[0]);}}
 }
 enemyAI(){
  if(this.mode!=='ai'||this.state!=='running')return;
  const p=this.players[1],profile=this.difficulty,hard=profile.tactics===2;
  if(profile.tactics===0){this.enemyEasyAI();return;}
  const stance=this.aiStance(),hostile=this.aiThreats(stance);
  const range=hard?p.ability.pulseRange:Math.min(2,p.ability.pulseRange);
  const nearby=hostile.filter(c=>dist(c,p)<=range);
  if(p.pulse<=0&&nearby.length&&(nearby.length>=2||nearby.some(c=>c.level>0||c.x>=this.width-5)||p.energy<=1||!hard)){
   if(this.pulse(1))return;
  }
  const candidates=hostile.slice(0,hard?3:2);
  let approach=null,best=-Infinity;
  for(let rank=0;rank<candidates.length;rank++){
   const tiles=this.aiForecast(candidates[rank],profile.horizon).filter(t=>t.team===0);
   // Capture from a legal current or predicted tile, before moving.
   for(const tile of tiles)if(dist(p,tile)<=2&&p.energy>0&&this.aiPlaceAt(tile.x,tile.y))return;
   for(const tile of tiles){
    const route=this.path(p.x,p.y,tile.x,tile.y,true);
    if(!route?.length)continue;
    const score=30-rank*10-Math.max(0,route.length-2)*3+tile.step;
    if(score>best){best=score;approach=route;}
   }
  }
  const urgent=nearby.some(c=>c.x>=this.width-5||c.level===2)||hostile.some(c=>c.x>=this.width-4);
  // Take local items when not under immediate pressure; hard AI also overwrites enemy gates.
  if(hard&&!urgent&&this.aiCounterGate())return;
  if(!urgent&&(p.energy<=1||!approach)&&this.aiCollectItem(hard?6:4))return;
  if(this.aiMoveRoute(approach))return;
  if(this.aiCollectItem(hard?5:3))return;
  const anchor=stance==='attack'?Math.floor(this.width/2):stance==='defend'?this.width-4:this.width-5;
  for(const x of [anchor,...[10,11,9,8,12].map(v=>Math.round(v*this.width/W))]){
   const route=this.path(p.x,p.y,x,this.areas[1].y+1,true);
   if(route!==null){this.aiMoveRoute(route);return;}
  }
 }
 step(dt){
  if(this.state!=='running')return;dt=Math.max(0,Math.min(dt,0.1,this.duration-this.elapsed));this.elapsed=Math.min(this.duration,this.elapsed+dt);this.time=Math.max(0,this.duration-this.elapsed);
  for(let t=0;t<2;t++)this.invulnerable[t]=Math.max(0,this.invulnerable[t]-dt);
  for(const p of this.players){p.move=Math.max(0,p.move-dt);p.cooldown=Math.max(0,p.cooldown-dt);p.dash=Math.max(0,p.dash-dt);p.pulse=Math.max(0,p.pulse-dt);p.regen+=dt;
   if(p.regen>=p.ability.regenInterval){p.regen-=p.ability.regenInterval;p.energy=Math.min(p.ability.maxEnergy,p.energy+1);}
   if(p.target&&p.move<=0){let r=this.path(p.x,p.y,p.target.x,p.target.y,true);if(r?.length)this.move(p.team,r[0]);else p.target=null;}
  }
  for(const [k,g] of this.gates){g.life-=dt;if(g.life<=0)this.gates.delete(k)}
  for(const item of this.items){item.life-=dt;if(item.fall>0){item.fall=Math.max(0,item.fall-dt);
   if(item.fall===0)for(const p of this.players)if(p.x===item.x&&p.y===item.y)this.collect(p);
  }}this.items=this.items.filter(i=>i.life>0);
  this.spawnClock-=dt;if(this.spawnClock<=0){this.spawnClock+=3.5;this.spawnPending[0]=true;this.spawnPending[1]=true;}
  for(let t=0;t<2;t++)if(this.spawnPending[t]&&this.spawn(t))this.spawnPending[t]=false;
  this.itemClock-=dt;if(this.itemClock<=0&&this.spawnItem())this.itemClock=9;
  this.aiClock-=dt;if(this.aiClock<=0){this.aiClock=this.difficulty.rate;this.enemyAI()}
  this.updateCores(dt);
  if(this.hp.some(x=>x<=0)||this.time<=1e-9){
   if(this.time<=1e-9){this.time=0;this.elapsed=this.duration;}
   this.endReason=this.hp.some(x=>x<=0)?'castle_destroyed':this.map.winterTheme==='festival'?'snowfall':'timeout';
   this.winner=this.hp[0]===this.hp[1]?-1:this.hp[0]>this.hp[1]?0:1;this.state='ended';
   this.emit('finish',Math.floor(this.width/2),Math.floor(this.height/2),this.winner,this.endReason==='snowfall'?'마을이 눈에 덮여 경기가 종료되었습니다.':'전투 종료');
  }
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
