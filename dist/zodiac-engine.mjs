// Local, deterministic simulation for the twelve guardians water arena.
export const WIDTH=24, HEIGHT=14, DURATION=90, MAX_HP=700, WATER_LIFE=15, ELECTRIC_DPS=30;
export const DIRECTIONS=[[0,-1],[1,0],[0,1],[-1,0]];
export const GUARDIANS=[
 ['쥐','Rat'],['소','Ox'],['호랑이','Tiger'],['토끼','Rabbit'],['용','Dragon'],['뱀','Snake'],
 ['말','Horse'],['양','Goat'],['원숭이','Monkey'],['닭','Rooster'],['개','Dog'],['돼지','Pig']
];
export const key=(x,y)=>x+','+y;
export const inside=(x,y)=>x>=0&&y>=0&&x<WIDTH&&y<HEIGHT;
export const wall=(x,y)=>!inside(x,y)||((x===11||x===12)&&![3,10].includes(y));
const distance=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const dirTo=(a,b)=>Math.abs(b.x-a.x)>Math.abs(b.y-a.y)?(b.x>a.x?1:3):(b.y>a.y?2:0);
const neighbors=(x,y)=>DIRECTIONS.map(([dx,dy])=>[x+dx,y+dy]);
export class ZodiacGame {
 constructor({random=Math.random}={}) {this.random=random;this.reset();}
 reset(){
  this.elapsed=0;this.state='ready';this.reason=null;this.winner=null;this.selected=0;
  this.players=GUARDIANS.map(([name,english],id)=>{
   const team=id<6?0:1,slot=id%6;
   return {id,name,english,team,x:team?20:3,y:2+slot*2,hp:MAX_HP,dir:team?3:1,moveCd:0,kickCd:0,charged:false,think:slot*.12};
  });
  this.water=new Map();this.lightning=[];this.shots=[];this.nextLightning=6;this.events=[];this.serial=0;
 }
 start(){if(this.state==='ready')this.state='running';}
 pause(){if(this.state==='running')this.state='paused';else if(this.state==='paused')this.state='running';}
 select(id){if(id>=0&&id<6&&this.players[id].hp>0)this.selected=id;}
 event(type,x,y){this.events.push({type,x,y,at:this.elapsed});}
 occupied(x,y,except){return this.players.some(p=>p.id!==except&&p.hp>0&&p.x===x&&p.y===y);}
 move(id,dir){
  const p=this.players[id];if(this.state!=='running'||!p||p.hp<=0||p.moveCd>0||!DIRECTIONS[dir])return false;
  p.dir=dir;const [dx,dy]=DIRECTIONS[dir],x=p.x+dx,y=p.y+dy;
  if(wall(x,y)||this.occupied(x,y,id)){p.moveCd=.1;return false;}
  p.x=x;p.y=y;p.moveCd=.22;this.pickup(p);return true;
 }
 pickup(p){
  const i=this.lightning.findIndex(l=>l.x===p.x&&l.y===p.y);
  if(i>=0&&!p.charged){this.lightning.splice(i,1);p.charged=true;this.event('pickup',p.x,p.y);}
 }
 spawnLightning(){
  const spots=[];
  for(let y=1;y<HEIGHT-1;y++)for(let x=1;x<WIDTH-1;x++)
   if(!wall(x,y)&&!this.occupied(x,y,-1)&&!this.lightning.some(l=>l.x===x&&l.y===y))spots.push({x,y});
  if(spots.length){const s=spots[Math.min(spots.length-1,Math.floor(this.random()*spots.length))];this.lightning.push({...s,expires:this.elapsed+18});}
 }
 kick(id){
  const p=this.players[id];if(this.state!=='running'||!p||p.hp<=0||p.kickCd>0)return false;
  const [dx,dy]=DIRECTIONS[p.dir];p.kickCd=1.25;
  this.shots.push({id:++this.serial,owner:id,x:p.x,y:p.y,sx:p.x,sy:p.y,dx,dy,steps:0,charge:p.charged,clock:0});
  p.charged=false;this.event('kick',p.x,p.y);return true;
 }
 impact(shot,x,y){
  const cells=[];
  // Four tiles along the kick direction, stopping at the arena edge or wall.
  for(let i=0;i<4;i++){const a=x+shot.dx*i,b=y+shot.dy*i;if(wall(a,b))break;cells.push([a,b]);}
  for(let i=1;cells.length<4&&i<4;i++){
   const a=x-shot.dx*i,b=y-shot.dy*i;if(wall(a,b))break;cells.push([a,b]);
  }
  for(const [a,b] of cells){
   const k=key(a,b),old=this.water.get(k);
   this.water.set(k,{x:a,y:b,expires:this.elapsed+WATER_LIFE,electric:!!old?.electric});
  }
  if(shot.charge)this.energize(cells);
  this.event(shot.charge?'shock':'splash',x,y);
 }
 energize(cells){
  const queue=cells.map(([x,y])=>[x,y]),seen=new Set();
  while(queue.length){
   const [x,y]=queue.pop(),k=key(x,y);if(seen.has(k))continue;seen.add(k);
   const w=this.water.get(k);if(!w||w.expires<=this.elapsed)continue;
   w.electric=true;for(const n of neighbors(x,y))queue.push(n);
  }
 }
 route(p,targets){
  const start=key(p.x,p.y),queue=[{x:p.x,y:p.y,first:null}],seen=new Set([start]);
  for(let i=0;i<queue.length;i++){
   const n=queue[i];if(n.first!==null&&targets(n.x,n.y))return n.first;
   for(let d=0;d<4;d++){
    const [dx,dy]=DIRECTIONS[d],x=n.x+dx,y=n.y+dy,k=key(x,y);
    if(seen.has(k)||wall(x,y)||this.occupied(x,y,p.id))continue;
    seen.add(k);queue.push({x,y,first:n.first??d});
   }
  }
  return null;
 }
 ai(p){
  const enemies=this.players.filter(q=>q.team!==p.team&&q.hp>0);if(!enemies.length)return;
  const current=this.water.get(key(p.x,p.y));
  if(current?.electric&&p.moveCd<=0){
   const d=this.route(p,(x,y)=>!this.water.get(key(x,y))?.electric);
   if(d!==null){this.move(p.id,d);return;}
  }
  // Seek a charge before firing so the team can actually cause damage.
  if(!p.charged&&this.lightning.length&&p.moveCd<=0){
   const d=this.route(p,(x,y)=>this.lightning.some(l=>l.x===x&&l.y===y));
   if(d!==null){this.move(p.id,d);return;}
  }
  const aligned=enemies.filter(q=>(q.x===p.x||q.y===p.y)&&distance(p,q)<=8).sort((a,b)=>distance(p,a)-distance(p,b));
  if(aligned.length){
   p.dir=dirTo(p,aligned[0]);if(p.kickCd<=0)this.kick(p.id);return;
  }
  if(p.moveCd>0)return;
  const d=this.route(p,(x,y)=>enemies.some(q=>(q.x===x||q.y===y)&&Math.abs(q.x-x)+Math.abs(q.y-y)<=7));
  if(d!==null)this.move(p.id,d);
 }
 step(dt,control={}){
  if(this.state!=='running'||!Number.isFinite(dt)||dt<=0)return;
  // Small simulation slices make projectile and damage timing independent of frame rate.
  let remaining=Math.min(dt,.25);
  while(remaining>1e-8&&this.state==='running'){
   const t=Math.min(.05,remaining);remaining-=t;this.elapsed=Math.min(DURATION,this.elapsed+t);
   for(const p of this.players){
    p.moveCd=Math.max(0,p.moveCd-t);p.kickCd=Math.max(0,p.kickCd-t);
    if(p.hp<=0)continue;
    if(p.id===this.selected){
     if(Number.isInteger(control.dir))this.move(p.id,control.dir);
     if(control.kick)this.kick(p.id);
    }else this.ai(p);
   }
   while(this.elapsed+1e-8>=this.nextLightning){this.spawnLightning();this.nextLightning+=6;}
   this.lightning=this.lightning.filter(l=>l.expires>this.elapsed);
   for(const s of this.shots){
    if(s.done)continue;s.clock+=t;
    while(s.clock>=.11&&!s.done){
     s.clock-=.11;const nx=s.x+s.dx,ny=s.y+s.dy;
     if(!inside(nx,ny)){this.impact(s,s.x,s.y);s.done=true;break;}
     s.x=nx;s.y=ny;s.steps++;
     // Balloons arc over the center wall. A splash needs a walkable landing tile.
     const hit=this.players.some(p=>p.hp>0&&p.team!==this.players[s.owner].team&&p.x===nx&&p.y===ny);
     if(!wall(nx,ny)&&(hit||s.steps>=8)){this.impact(s,nx,ny);s.done=true;}
    }
   }
   this.shots=this.shots.filter(s=>!s.done);
   for(const [k,w] of this.water)if(w.expires<=this.elapsed)this.water.delete(k);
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
