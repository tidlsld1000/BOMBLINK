// Local water arena simulation.
export const WIDTH=24, HEIGHT=16, DURATION=90, MAX_HP=700, WATER_LIFE=15, ELECTRIC_LIFE=5, ELECTRIC_DPS=30;
export const SUPPLY_INTERVAL=4/1.5, THROW_COOLDOWN=1.25/1.5, MAX_SUPPLIES=8;
// Interpolate between reserved grid positions at a constant speed for rendering.
export function visualPosition(p,time){
 const m=p.motion;if(!m)return {x:p.x,y:p.y};
 const f=Math.max(0,Math.min(1,(time-m.at)/m.duration));
 return {x:m.x0+(m.x1-m.x0)*f,y:m.y0+(m.y1-m.y0)*f};
}
export const SANTA_INTERVAL=10, SANTA_DURATION=4, MONSTER_INTERVAL=15, MONSTER_DURATION=4.7;
export const MONSTER_ORDER=Object.freeze([0,5,1,6,2,7,3,8,4]);
export const MONSTER_COUNT=MONSTER_ORDER.length;
export const ITEM_TYPES=['shoes','potion','balloon','cannon','blue','red'];
const pick=(items,random)=>items[Math.min(items.length-1,Math.floor(random()*items.length))];
// Project a three-dimensional flight path onto the arena canvas in tile units.
export function flightPoint(flight,f){
 const ease=f*f*(3-2*f),x=flight.direction>0?-3+ease*(WIDTH+6):WIDTH+3-ease*(WIDTH+6);
 const y0=1+flight.y0*(HEIGHT-2),y1=1+flight.y1*(HEIGHT-2);
 const z=flight.z0+(flight.z1-flight.z0)*f;
 return {x,y:y0+(y1-y0)*f,z:.5+z*1.6+Math.sin(f*Math.PI)*.45};
}
export const BASE_BLAST_SIZE=2,MAX_BLAST_SIZE=7,BASE_MOVE_SECONDS=.11;
// Size means horizontal width. Every splash is one tile taller than wide.
export const blastSize=(p,time)=>p.fistUntil>time?Math.min(MAX_BLAST_SIZE,3+p.fistStacks):BASE_BLAST_SIZE;
export const waterLife=size=>WATER_LIFE+5*Math.max(0,Math.min(4,size-3));
export const DIRECTIONS=[[0,-1],[1,0],[0,1],[-1,0]];
export const GUARDIANS=[
 ['쥐','Rat'],['소','Ox'],['호랑이','Tiger'],['토끼','Rabbit'],['용','Dragon'],['뱀','Snake'],
 ['말','Horse'],['양','Goat'],['원숭이','Monkey'],['닭','Rooster'],['개','Dog'],['돼지','Pig']
];
export const key=(x,y)=>x+','+y;
// The preview and the released shot must use exactly the same target rounding.
export function targetForPower(targets,power){
 if(!targets.length)return null;
 const f=Number.isFinite(power)?Math.max(0,Math.min(1,power)):.5;
 return targets[Math.round(f*(targets.length-1))];
}
export const inside=(x,y)=>x>=0&&y>=0&&x<WIDTH&&y<HEIGHT;
export const castleArea=team=>({x:team?22:0,y:7,w:2,h:4});
export const castleTile=(x,y)=>(x<=1||x>=22)&&y>=7&&y<=10;
// The redesigned glacier keeps the play field clear around its central wall.
export const OBSTACLES=Object.freeze([]);
export const obstacleAt=(x,y)=>OBSTACLES.find(o=>x>=o.x&&x<o.x+o.w&&y>=o.y&&y<o.y+o.h);
export const glacierStrength=time=>Math.max(0,Math.min(1,1-time/DURATION));
export const glacierTile=(x,y)=>inside(x,y)&&x===11;
export const ARENA_MAPS=Object.freeze(['glacier','garden']);
// The garden has a permanent, two-tile-wide tree divider and raised yellow walls.
const gardenHalf=new Set();
for(let x=0;x<11;x++){gardenHalf.add(key(x,0));gardenHalf.add(key(x,HEIGHT-1));}
for(let y=1;y<HEIGHT-1;y++)if(y<7||y>10)gardenHalf.add(key(0,y));
for(const [x,y] of [[4,2],[5,2],[6,2],[6,3],[6,4],[8,4],[8,5],[8,6],[8,7],[9,8],[9,9],[9,10],[6,10],[6,11],[5,11],[4,11]])gardenHalf.add(key(x,y+2));
export function gardenTile(x,y){
 if(!inside(x,y))return null;
 if(x===11||x===12)return 'tree';
 const localX=x<11?x:WIDTH-1-x;
 if(localX===4&&y===3)return 'christmas';
 if(localX===5&&y===8)return 'santa';
 return gardenHalf.has(key(x<11?x:WIDTH-1-x,y))?'block':null;
}
export const wall=(x,y,time=0,map='glacier')=>!inside(x,y)||castleTile(x,y)||(map==='garden'?!!gardenTile(x,y):!!obstacleAt(x,y)||(glacierTile(x,y)&&time<DURATION));

const distance=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
// Throws always travel toward the opposing side, independently of movement facing.
export const teamThrowDirection=team=>team===0?1:3;
export const enemyTerritory=(team,x,map='glacier')=>team===0?x>=(map==='glacier'?12:13):x<=10;
// A triangular wave sweeps from short to long and back while the key is held.
export function chargePower(seconds){
 const phase=Math.max(0,seconds)/1.15%2;
 return phase<=1?phase:2-phase;
}
const inThrowLine=(p,q,map)=>p.y===q.y&&enemyTerritory(p.team,q.x,map)&&(q.x-p.x)*(p.team===0?1:-1)>0;
const neighbors=(x,y)=>DIRECTIONS.map(([dx,dy])=>[x+dx,y+dy]);
export class ZodiacGame {
 constructor({random=Math.random,teamSize=1,map='glacier',monsterRow=9}={}){this.monsterRow=monsterRow===3?3:9;this.random=random;this.teamSize=this.validSize(teamSize);this.map=ARENA_MAPS.includes(map)?map:'glacier';this.reset();}
 isWall(x,y){return wall(x,y,this.elapsed,this.map);}
 setMap(map){if(!ARENA_MAPS.includes(map)||!['ready','ended'].includes(this.state))return false;this.map=map;this.reset();return true;}
 setMonsterRow(row){if(!['ready','ended'].includes(this.state)||![3,9].includes(row))return false;this.monsterRow=row;return true;}
 validSize(n){return Number.isInteger(n)&&n>=1&&n<=6?n:1;}
 setTeamSize(n){if(this.state!=='ready'&&this.state!=='ended')return false;this.teamSize=this.validSize(n);this.reset();return true;}
 reset(){
  this.elapsed=0;this.state='ready';this.reason=null;this.winner=null;this.selected=0;
  this.players=GUARDIANS.map(([name,english],id)=>{
   const team=id<6?0:1,slot=id%6,active=slot<this.teamSize;
   const y=this.teamSize===1?9:Math.round(4+slot*10/(this.teamSize-1));
   return {id,name,english,team,active,x:team?20:3,y,hp:active?MAX_HP:0,dir:team?3:1,moveCd:0,throwCd:0,charged:false,ammo:0,speedUntil:0,fistUntil:0,fistStacks:0,doubleUntil:0,reverseUntil:0,slowUntil:0};
  });
  this.water=new Map();this.lightning=[];this.shots=[];this.supplies=[];this.events=[];
  this.nextLightning=6;this.nextSupply=[SUPPLY_INTERVAL/this.teamSize,SUPPLY_INTERVAL/this.teamSize];this.serial=0;
  this.items=[];this.flight=null;this.nextSanta=SANTA_INTERVAL;this.monster=null;this.nextMonster=MONSTER_INTERVAL;this.monsterCount=0;this.monsterOffset=Math.min(MONSTER_COUNT-1,Math.floor(this.random()*MONSTER_COUNT));this.actions=[];this.supplyZones=[[],[]];
  for(let i=0;i<this.teamSize;i++){this.spawnSupply(0);this.spawnSupply(1);}
 }
 start(){if(this.state==='ready')this.state='running';}
 pause(){if(this.state==='running')this.state='paused';else if(this.state==='paused')this.state='running';}
 select(id){if(id>=0&&id<6&&this.players[id].active&&this.players[id].hp>0)this.selected=id;}
 event(type,x,y){this.events.push({type,x,y,at:this.elapsed});}
 occupied(x,y,except){return this.players.some(p=>p.id!==except&&p.hp>0&&p.x===x&&p.y===y);}
 spawnSupply(team){
  // Shuffle six field regions per team so every region is visited before a repeat.
  if(!this.supplyZones[team].length){
   const zones=[0,1,2,3,4,5];
   for(let i=zones.length-1;i>0;i--){
    const j=Math.min(i,Math.floor(this.random()*(i+1)));
    [zones[i],zones[j]]=[zones[j],zones[i]];
   }
   this.supplyZones[team]=zones;
  }
  const zone=this.supplyZones[team].shift(),col=zone%3,row=Math.floor(zone/3);
  const candidates=[];
  const lo=[0,4,8][col],hi=[4,8,11][col];
  for(let y=Math.floor(row*HEIGHT/2);y<Math.floor((row+1)*HEIGHT/2);y++)for(let localX=lo;localX<hi;localX++){
   const x=team?WIDTH-1-localX:localX;
   if(!this.isWall(x,y)&&!this.occupied(x,y,-1)&&!this.supplies.some(s=>s.x===x&&s.y===y)&&!this.items.some(i=>i.x===x&&i.y===y))
    candidates.push({x,y});
  }
  if(!candidates.length)return false;
  const own=this.supplies.filter(s=>s.team===team);
  if(own.length>=MAX_SUPPLIES*this.teamSize){
   const oldest=own.reduce((a,b)=>a.at<=b.at?a:b);
   this.supplies.splice(this.supplies.indexOf(oldest),1);
  }
  const spot=pick(candidates,this.random);
  this.supplies.push({...spot,team,at:this.elapsed});
  return true;
 }
 collect(p){
  const i=this.supplies.findIndex(s=>s.team===p.team&&s.x===p.x&&s.y===p.y&&this.elapsed-s.at>=.6);
  if(i>=0&&!p.ammo){this.supplies.splice(i,1);p.ammo=p.doubleUntil>this.elapsed?3:1;this.event('supply',p.x,p.y);}
  const j=this.lightning.findIndex(l=>l.x===p.x&&l.y===p.y);
  if(j>=0&&!p.charged){this.lightning.splice(j,1);p.charged=true;this.event('pickup',p.x,p.y);}
  const k=this.items.findIndex(item=>item.team===p.team&&item.x===p.x&&item.y===p.y&&this.elapsed-item.at>=.8);
  if(k>=0){const [item]=this.items.splice(k,1);this.applyItem(p,item.type);this.event('item',p.x,p.y);}
 }
 applyItem(p,type){
  const now=this.elapsed;
  if(type==='shoes')p.speedUntil=now+15;
  if(type==='potion'||type==='fist'){p.fistStacks=Math.min(4,(p.fistUntil>now?p.fistStacks:0)+1);p.fistUntil=now+20;}
  if(type==='balloon'){p.doubleUntil=now+10;if(p.ammo>0)p.ammo=3;}
  if(type==='cannon'||type==='hammer'){
   this.events.push({type:'cannon',team:p.team,at:now,x:p.team?22:1,y:9});
   for(const enemy of this.players.filter(q=>q.team!==p.team&&q.hp>0)){
    enemy.hp=Math.max(0,enemy.hp-150);this.event('cannonHit',enemy.x,enemy.y);
    if(!enemy.hp)this.event('down',enemy.x,enemy.y);
   }
  }
  if(type==='blue'){
   if(this.random()<.5)p.reverseUntil=now+10;else p.slowUntil=now+10;
  }
  if(type==='red'){
   const choices=['shoes','potion','balloon'],first=pick(choices,this.random);
   const second=pick(choices.filter(t=>t!==first),this.random);
   this.applyItem(p,first);this.applyItem(p,second);
  }
 }
 startSanta(){
  const direction=this.random()<.5?1:-1;
  this.flight={start:this.elapsed,direction,y0:this.random(),y1:this.random(),z0:this.random(),z1:this.random(),dropped:false};
 }
 dropItems(origin=this.flight?flightPoint(this.flight,.5):{x:11.5,y:9,z:1.2}){
  for(const team of [0,1]){
   const spots=[];
   for(let y=1;y<HEIGHT-1;y++)for(let x=team?13:2;x<=(team?21:10);x++)
    if(!this.isWall(x,y)&&!this.occupied(x,y,-1)&&!this.items.some(i=>i.x===x&&i.y===y))spots.push({x,y});
   if(spots.length){const spot=pick(spots,this.random);this.items.push({...spot,team,type:pick(ITEM_TYPES,this.random),at:this.elapsed,from:origin});}
  }
 }
 move(id,dir){
  const p=this.players[id];if(this.state!=='running'||!p||p.hp<=0||p.moveCd>0||!DIRECTIONS[dir])return false;
  if(p.reverseUntil>this.elapsed)dir=(dir+2)%4;
  p.dir=dir;const [dx,dy]=DIRECTIONS[dir],x=p.x+dx,y=p.y+dy;
  if(this.isWall(x,y)){p.moveCd=.1;return false;}
  const origin=visualPosition(p,this.elapsed);
  const duration=BASE_MOVE_SECONDS/(p.speedUntil>this.elapsed?1.3:1)/(p.slowUntil>this.elapsed ? .6 : 1);
  // Carry the frame remainder so held movement has the same speed at different refresh rates.
  p.x=x;p.y=y;p.moveCd=Math.max(0,duration+(p.moveCarry??0));p.moveCarry=0;
  p.motion={x0:origin.x,y0:origin.y,x1:x,y1:y,at:this.elapsed,duration:p.moveCd};
  this.collect(p);return true;
 }
 spawnLightning(){
  const spots=[];
  for(let y=1;y<HEIGHT-1;y++)for(let x=1;x<WIDTH-1;x++)
   if(!this.isWall(x,y)&&!this.occupied(x,y,-1)&&!this.lightning.some(l=>l.x===x&&l.y===y))spots.push({x,y});
  if(spots.length){const s=spots[Math.min(spots.length-1,Math.floor(this.random()*spots.length))];this.lightning.push({...s,expires:this.elapsed+18});}
 }
 throwTargets(id){
  const p=this.players[id];if(!p||p.hp<=0)return [];
  const sign=p.team===0?1:-1,targets=[];
  for(let x=p.x+sign;inside(x,p.y);x+=sign){
   if(enemyTerritory(p.team,x,this.map)&&!this.isWall(x,p.y))targets.push({x,y:p.y,distance:Math.abs(x-p.x)});
  }
  return targets;
 }
 throwBall(id,power=.5){
  const p=this.players[id];if(this.state!=='running'||!p||p.hp<=0||p.throwCd>0||(!p.ammo&&!p.charged))return false;
  const targets=this.throwTargets(id);if(!targets.length)return false;
  const target=targetForPower(targets,power);
  const lightningOnly=p.charged&&!p.ammo;
  const [dx,dy]=DIRECTIONS[teamThrowDirection(p.team)];p.throwCd=THROW_COOLDOWN;if(p.ammo)p.ammo--;
  this.actions.push({owner:id,at:this.elapsed});
  this.shots.push({id:++this.serial,owner:id,team:p.team,x:p.x,y:p.y,dx,dy,targetX:target.x,targetY:target.y,
   distance:target.distance,steps:0,charge:p.charged,lightningOnly,size:blastSize(p,this.elapsed),clock:0});
  p.charged=false;this.event('throw',p.x,p.y);return true;
 }
 kick(id){return this.throwBall(id);}
 impact(shot,x,y){
  if(this.isWall(x,y)||!Number.isInteger(shot.team)||!enemyTerritory(shot.team,x,this.map))return;
  // Keep the splash centered on the impact. Water can pool under scenery,
  // but solid obstacles remain impassable and do not conduct electricity.
  const size=Math.max(BASE_BLAST_SIZE,Math.min(MAX_BLAST_SIZE,Math.round(shot.size||BASE_BLAST_SIZE)));
  const height=size+1;
  const minX=shot.team===0?(this.map==='glacier'?12:13):0,maxX=shot.team===0?WIDTH-1:10;
  const left=Math.max(minX,Math.min(maxX-size+1,x-Math.floor((size-1)/2)));
  const top=Math.max(0,Math.min(HEIGHT-height,y-Math.floor((height-1)/2)));
  const cells=[];
  for(let b=top;b<top+height;b++)for(let a=left;a<left+size;a++)cells.push([a,b]);
  for(const [a,b] of cells){
   const k=key(a,b),old=this.water.get(k);
   this.water.set(k,{x:a,y:b,expires:Math.max(old?.expires??0,this.elapsed+waterLife(size)),electricUntil:old?.electricUntil??0,electric:(old?.electricUntil??0)>this.elapsed});
  }
  // New water touching a live electric tile inherits its remaining time.
  this.energize(cells,shot.charge?this.elapsed+ELECTRIC_LIFE:0);
  this.events.push({type:shot.charge?'shock':'splash',x,y,at:this.elapsed,cells,size,height});
 }
 energize(cells,until=this.elapsed+ELECTRIC_LIFE){
  const queue=cells.map(([x,y])=>[x,y]),seen=new Set(),connected=[];
  // Process each connected component separately so dry gaps cannot conduct.
  for(const seed of queue){
   const pending=[seed],component=[];let deadline=until;
   while(pending.length){
    const [x,y]=pending.pop(),k=key(x,y);if(seen.has(k))continue;seen.add(k);
    const w=this.water.get(k);if(!w||w.expires<=this.elapsed||this.isWall(x,y))continue;
    component.push(w);deadline=Math.max(deadline,w.electricUntil??0);
    for(const n of neighbors(x,y))pending.push(n);
   }
   if(deadline>this.elapsed)for(const w of component){w.electricUntil=deadline;w.electric=true;connected.push(w);}
  }
  return connected;
 }
 route(p,targets){
  const queue=[{x:p.x,y:p.y,first:null}],seen=new Set([key(p.x,p.y)]);
  for(let i=0;i<queue.length;i++){
   const n=queue[i];if(n.first!==null&&targets(n.x,n.y))return n.first;
   for(let d=0;d<4;d++){
    const [dx,dy]=DIRECTIONS[d],x=n.x+dx,y=n.y+dy,k=key(x,y);
    if(seen.has(k)||this.isWall(x,y))continue;
    seen.add(k);queue.push({x,y,first:n.first??d});
   }
  }
  return null;
 }
 ai(p){
  const enemies=this.players.filter(q=>q.team!==p.team&&q.hp>0);if(!enemies.length)return;
  if(p.moveCd>0)return;
  if(this.water.get(key(p.x,p.y))?.electric){
   const d=this.route(p,(x,y)=>!this.water.get(key(x,y))?.electric);
   if(d!==null){this.move(p.id,d);return;}
  }
  if(this.items.some(item=>item.team===p.team&&this.elapsed-item.at>=.8)){
   const d=this.route(p,(x,y)=>this.items.some(item=>item.team===p.team&&item.x===x&&item.y===y&&this.elapsed-item.at>=.8));
   if(d!==null){this.move(p.id,d);return;}
  }
  if(!p.ammo&&!p.charged){
   this.collect(p);if(!p.ammo&&!p.charged){
    const d=this.route(p,(x,y)=>this.lightning.some(l=>l.x===x&&l.y===y)||this.supplies.some(s=>s.team===p.team&&s.x===x&&s.y===y&&this.elapsed-s.at>=.6));
    if(d!==null)this.move(p.id,d);return;
   }
  }
  if(!p.charged&&this.lightning.length){
   const d=this.route(p,(x,y)=>this.lightning.some(l=>l.x===x&&l.y===y));
   if(d!==null){this.move(p.id,d);return;}
  }
  const aligned=enemies.filter(q=>inThrowLine(p,q,this.map)).sort((a,b)=>distance(p,a)-distance(p,b));
  if(aligned.length){
   const targets=this.throwTargets(p.id),target=aligned[0];
   const index=targets.findIndex(t=>t.x===target.x);
   if(index>=0)this.throwBall(p.id,targets.length===1?0:index/(targets.length-1));
   return;
  }
  const d=this.route(p,(x,y)=>enemies.some(q=>inThrowLine({...p,x,y},q,this.map)));
  if(d!==null)this.move(p.id,d);
 }
 step(dt,control={}){
  if(this.state!=='running'||!Number.isFinite(dt)||dt<=0)return;
  let remaining=Math.min(dt,.25);
  while(remaining>1e-8&&this.state==='running'){
   const t=Math.min(.05,remaining);remaining-=t;this.elapsed=Math.min(DURATION,this.elapsed+t);
   for(const p of this.players){
    const previousMoveCd=p.moveCd;
    p.moveCd=Math.max(0,previousMoveCd-t);
    p.moveCarry=previousMoveCd>0&&previousMoveCd<=t?previousMoveCd-t:0;
    p.throwCd=Math.max(0,p.throwCd-t);
    if(p.hp<=0)continue;
    this.collect(p);
    if(p.id===this.selected){
     if(Number.isInteger(control.dir))this.move(p.id,control.dir);
     if(control.throw||control.kick)this.throwBall(p.id,control.power??.5);
    }else this.ai(p);
   }
   if(this.map==='glacier'){
    if(this.elapsed+1e-8>=this.nextMonster&&this.nextMonster<DURATION){
     this.monster={start:this.nextMonster,kind:MONSTER_ORDER[(this.monsterOffset+this.monsterCount)%MONSTER_COUNT],dance:['zero-two','shuffle','bounce'][this.monsterCount%3],dropped:false,row:this.monsterRow};
     this.monsterCount++;this.nextMonster+=MONSTER_INTERVAL;
    }
    if(this.monster){
     const progress=this.elapsed-this.monster.start;
     if(progress+1e-8>=2&&!this.monster.dropped){this.dropItems({x:11.5,y:this.monster.row??this.monsterRow,z:1.2});this.monster.dropped=true;}
     if(progress+1e-8>=MONSTER_DURATION)this.monster=null;
    }
   }
   {
    while(this.elapsed+1e-8>=this.nextSanta){this.startSanta();this.nextSanta+=SANTA_INTERVAL;}
    if(this.flight){
     const progress=(this.elapsed-this.flight.start)/SANTA_DURATION;
     if(progress>=.5&&!this.flight.dropped){this.dropItems();this.flight.dropped=true;}
     if(progress>=1)this.flight=null;
    }
   }
   this.actions=this.actions.filter(a=>this.elapsed-a.at<.7);
   for(const p of this.players)if(p.doubleUntil<=this.elapsed&&p.ammo>1)p.ammo=1;
   for(let team=0;team<2;team++)while(this.elapsed+1e-8>=this.nextSupply[team]){this.spawnSupply(team);this.nextSupply[team]+=SUPPLY_INTERVAL/this.teamSize;}
   while(this.elapsed+1e-8>=this.nextLightning){this.spawnLightning();this.nextLightning+=6;}
   this.lightning=this.lightning.filter(l=>l.expires>this.elapsed);
   for(const s of this.shots){
    if(s.done)continue;s.clock+=t;
    while(s.clock>=.065&&!s.done){
     s.clock-=.065;s.x+=s.dx;s.y+=s.dy;s.steps++;
     // The balloon travels in the air and splashes only at its selected enemy-side landing tile.
     if(s.x===s.targetX&&s.y===s.targetY){this.impact(s,s.x,s.y);s.done=true;}
    }
   }
   this.shots=this.shots.filter(s=>!s.done);
   for(const [k,w] of this.water){
    if(w.expires<=this.elapsed)this.water.delete(k);
    else w.electric=(w.electricUntil??0)>this.elapsed;
   }
   for(const p of this.players){
    if(p.hp<=0)continue;
    if(this.water.get(key(p.x,p.y))?.electric){
     const before=p.hp;p.hp=Math.max(0,p.hp-ELECTRIC_DPS*t);
     if(before>0&&p.hp===0)this.event('down',p.x,p.y);
    }
   }
   this.events=this.events.filter(e=>this.elapsed-e.at<1);
   const alive=[0,1].map(team=>this.players.some(p=>p.team===team&&p.hp>0));
   if(!alive[0]||!alive[1]||this.elapsed>=DURATION-1e-8){
    if(this.elapsed>=DURATION-1e-8)this.elapsed=DURATION;
    this.state='ended';this.reason=(!alive[0]||!alive[1])?'elimination':'snowfall';
    const [a,b]=this.totals();this.winner=a===b?null:a>b?0:1;
   }
  }
 }
 totals(){return [0,1].map(t=>this.players.filter(p=>p.team===t).reduce((s,p)=>s+p.hp,0));}
}
