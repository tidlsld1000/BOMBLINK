import {randomBytes,randomUUID} from 'node:crypto';
import {Game,maps,skins,arenaSize,CASTLE_MAX_HP,MATCH_DURATION} from '../dist/engine.mjs';

const VERSION=1;
const validIndex=(n,list)=>Number.isInteger(n)&&n>=0&&n<list.length;
const exact=(obj,keys)=>Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k));
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const allowedCommands=new Set(['move','aim','guide','dash','pulse','target','place']);
const codePattern=/^[0-9A-F]{6}$/;

export class ArenaService {
 constructor({maxRooms=32,maxClients=64,now=Date.now,code=()=>randomBytes(3).toString('hex').toUpperCase(),rng=Math.random,recordResult=null}={}){
  this.maxRooms=maxRooms;this.maxClients=maxClients;this.now=now;this.code=code;this.rng=rng;
  this.recordResult=recordResult;this.shuttingDown=false;this.rooms=new Map();this.clients=new Set();this.nextClient=0;
 }
 connect(send,account=null){
  if(this.clients.size>=this.maxClients)return null;
  const c={id:++this.nextClient,send,account:account?{id:account.id,nickname:account.nickname}:null,room:null,team:null,lastSeq:0,windowStart:this.now(),messages:0};
  this.clients.add(c);this.send(c,{type:'hello',protocol:VERSION});return c;
 }
 send(c,msg){if(this.clients.has(c)){try{c.send(msg);}catch{/* transport closes failed connections */}}}
 reject(c,code){this.send(c,{type:'error',code});return false;}
 roomInfo(r){return {type:'room',code:r.code,state:r.game?r.game.state:'waiting',map:r.map,players:r.members.filter(Boolean).length,listed:r.listed,host:0,ranked:r.game?r.recordStatus!=='unranked':r.members.every(c=>c?.account)&&r.members[0].account.id!==r.members[1].account.id,roster:r.members.map((c,team)=>c?{team,skin:r.skins[team],ready:r.ready[team],nickname:c.account?.nickname??null}:null)};}
 listRooms(){return [...this.rooms.values()].filter(r=>r.listed&&!r.game&&r.members[0]&&!r.members[1]).map(r=>({code:r.code,map:r.map,players:1,capacity:2}));}
 broadcast(r,msg){for(const c of r.members)if(c)this.send(c,msg);}
 newCode(){for(let n=0;n<100;n++){const code=this.code();if(codePattern.test(code)&&!this.rooms.has(code))return code;}return null;}
 accountBusy(c){return !!c.account&&[...this.clients].some(other=>other!==c&&other.room&&other.account?.id===c.account.id);}
 assign(c,r,team,skin){
  r.members[team]=c;r.skins[team]=skin;r.ready=[false,false];c.room=r;c.team=team;c.lastSeq=0;
  this.send(c,{type:'joined',code:r.code,team,map:r.map});
  this.broadcast(r,this.roomInfo(r));
 }
 create(c,m){
  if(!(exact(m,['type','map','skin'])||exact(m,['type','map','skin','listed'])&&typeof m.listed==='boolean')||!validIndex(m.map,maps)||!validIndex(m.skin,skins))return this.reject(c,'BAD_SETTINGS');
  if(c.room)return this.reject(c,'ALREADY_IN_ROOM');
  if(this.accountBusy(c))return this.reject(c,'ACCOUNT_IN_ROOM');
  if(this.rooms.size>=this.maxRooms)return this.reject(c,'ROOM_LIMIT');
  const code=this.newCode();if(!code)return this.reject(c,'ROOM_LIMIT');
  const r={code,map:m.map,members:[null,null],skins:[0,0],ready:[false,false],listed:m.listed===true,game:null,createdAt:this.now(),endedAt:null,endReason:null,tick:0,eventSeq:0,eventLog:[]};
  this.rooms.set(code,r);this.assign(c,r,0,m.skin);return true;
 }
 join(c,m){
  if(!exact(m,['type','code','skin'])||typeof m.code!=='string'||!codePattern.test(m.code)||!validIndex(m.skin,skins))return this.reject(c,'BAD_SETTINGS');
  if(c.room)return this.reject(c,'ALREADY_IN_ROOM');
  if(this.accountBusy(c))return this.reject(c,'ACCOUNT_IN_ROOM');
  const r=this.rooms.get(m.code);
  if(!r)return this.reject(c,'ROOM_NOT_FOUND');
  if(r.game||r.members[1])return this.reject(c,'ROOM_UNAVAILABLE');
  this.assign(c,r,1,m.skin);return true;
 }
 setReady(c,m){
  if(!exact(m,['type','ready'])||typeof m.ready!=='boolean')return this.reject(c,'BAD_SETTINGS');
  const r=c.room;
  if(!r||r.game||r.members[c.team]!==c)return this.reject(c,'NOT_WAITING');
  r.ready[c.team]=m.ready;this.broadcast(r,this.roomInfo(r));return true;
 }
 startMatch(c,m){
  if(!exact(m,['type']))return this.reject(c,'BAD_SETTINGS');
  const r=c.room;
  if(!r||r.game||r.members[c.team]!==c)return this.reject(c,'NOT_WAITING');
  if(c.team!==0)return this.reject(c,'HOST_ONLY');
  if(!r.members.every(Boolean)||!r.ready.every(Boolean))return this.reject(c,'NOT_READY');
  r.game=new Game({mode:'local',map:r.map,skin:r.skins[0],enemySkin:r.skins[1],characterAbilities:true,rng:this.rng,duration:MATCH_DURATION});
  r.matchId=randomUUID();r.recordPlayers=r.members.map(c=>c.account?.id??null);
  r.recordStatus=r.recordPlayers.every(Boolean)&&r.recordPlayers[0]!==r.recordPlayers[1]&&this.recordResult?'pending':'unranked';
  r.game.start();this.broadcast(r,this.roomInfo(r));this.publish(r);return true;
 }
 input(c,m){
  const directional=m.command==='move'||m.command==='aim',position=m.command==='target'||m.command==='place';
  const {width,height}=arenaSize(maps[c.room?.map]);
  const fields=directional?['type','seq','command','dir']:position?['type','seq','command','x','y']:['type','seq','command'];
  if(!allowedCommands.has(m.command)||!exact(m,fields)||
     !Number.isSafeInteger(m.seq)||m.seq<1||(directional&&(!Number.isInteger(m.dir)||m.dir<0||m.dir>3))||
     (position&&(!Number.isInteger(m.x)||!Number.isInteger(m.y)||m.x<0||m.x>=width||m.y<0||m.y>=height)))return this.reject(c,'BAD_INPUT');
  const g=c.room?.game;
  if(!g||g.state!=='running'||c.room.members[c.team]!==c)return this.reject(c,'NOT_IN_MATCH');
  if(m.seq<=c.lastSeq)return this.reject(c,'OLD_SEQUENCE');
  c.lastSeq=m.seq;
  const team=c.team,p=g.players[team];
  let applied=false;
  if(m.command==='move'){p.target=null;applied=g.move(team,m.dir);}
  else if(m.command==='aim'){p.target=null;g.aim(team,m.dir);applied=true;}
  else if(m.command==='target'&&g.open(m.x,m.y,true)){g.setTarget(team,m.x,m.y);applied=true;}
  else if(m.command==='place')applied=g.place(team,m.x,m.y);
  else if(m.command==='guide')applied=g.guide(team);
  else if(m.command==='pulse')applied=g.pulse(team);
  else if(m.command==='dash'&&p.dash<=0&&p.move<=0){p.target=null;applied=g.move(team,p.dir,true);}
  this.send(c,{type:'ack',seq:m.seq,applied});
  return true;
 }
 receive(c,m){
  if(!this.clients.has(c))return false;
  const t=this.now();if(t-c.windowStart>=1000){c.messages=0;c.windowStart=t;}
  if(++c.messages>30)return false; // silently drop excessive application messages
  if(!object(m)||typeof m.type!=='string')return this.reject(c,'BAD_MESSAGE');
  switch(m.type){
   case 'create':return this.create(c,m);
   case 'join':return this.join(c,m);
   case 'ready':return this.setReady(c,m);
   case 'start':return this.startMatch(c,m);
   case 'input':return this.input(c,m);
   case 'leave':if(exact(m,['type'])){this.leave(c);return true;}return this.reject(c,'BAD_MESSAGE');
   default:return this.reject(c,'BAD_MESSAGE');
  }
 }
 leave(c){
  const r=c.room;if(!r){this.send(c,{type:'left'});return;}
  const team=c.team;r.members[team]=null;c.room=null;c.team=null;c.lastSeq=0;
  if(!r.game){
   r.ready=[false,false];
   if(team===0)this.dropRoom(r,'host_left');
   else this.broadcast(r,this.roomInfo(r));
   this.send(c,{type:'left'});return;
  }
  if(!r.members.some(Boolean)){this.dropRoom(r);this.send(c,{type:'left'});return;}
  if(r.game.state==='running'){
   r.game.state='ended';r.game.winner=1-team;r.endReason='disconnect';r.endedAt=this.now();this.finishRecord(r);
  }
  this.broadcast(r,this.roomInfo(r));this.publish(r);this.send(c,{type:'left'});
 }
 disconnect(c){if(!this.clients.has(c))return;this.clients.delete(c);this.leave(c);}
 dropRoom(r,reason='expired'){
  this.rooms.delete(r.code);
  for(const c of r.members)if(c){c.room=null;c.team=null;c.lastSeq=0;this.send(c,{type:'left',reason});}
  r.members=[null,null];
 }
 finishRecord(r){
  if(r.recordStatus!=='pending')return;
  if(this.shuttingDown){r.recordStatus='unranked';return;}
  try{this.recordResult({id:r.matchId,players:r.recordPlayers,winner:r.game.winner,reason:r.endReason==='disconnect'?'disconnect':'match_complete'});r.recordStatus='recorded';}
  catch{r.recordStatus='failed';console.error('BOMBLINK match record write failed');}
 }
 publish(r){
  for(const e of r.game.events.splice(0)){r.eventLog.push({...e,eventId:++r.eventSeq});if(r.eventLog.length>70)r.eventLog.shift();}
  this.broadcast(r,this.snapshot(r));
 }
 snapshot(r){
  const g=r.game;
  return {type:'snapshot',code:r.code,tick:r.tick,map:r.map,state:g.state,time:g.time,elapsed:g.elapsed,winner:g.winner,endReason:r.endReason,recordStatus:r.recordStatus??'unranked',
   castleMaxHp:CASTLE_MAX_HP,hp:[...g.hp],shields:[...g.shields],invulnerable:[...g.invulnerable],damageSinceGuard:[...g.damageSinceGuard],spawnPending:[...g.spawnPending],events:r.eventLog.map(e=>({...e})),
   players:g.players.map(p=>({team:p.team,skin:p.skin,speedLevel:p.speedLevel,x:p.x,y:p.y,px:p.px,py:p.py,dir:p.dir,energy:p.energy,dash:p.dash,pulse:p.pulse,move:p.move,target:p.target?{...p.target}:null,ability:{...p.ability}})),
   gates:[...g.gates.values()].map(a=>({...a})),cores:g.cores.map(c=>({...c,waypoint:c.waypoint?{...c.waypoint}:null})),items:g.items.map(i=>({...i})),stats:g.stats.map(s=>({...s}))};
 }
 step(dt=.05){
  const now=this.now();
  for(const r of this.rooms.values()){
   if(!r.game){if(now-r.createdAt>300000)this.dropRoom(r);continue;}
   if(r.game.state==='running'){
    r.game.step(dt);r.tick++;
    if(r.game.state==='ended'){r.endReason=r.game.endReason==='snowfall'?'snowfall':'match_complete';r.endedAt=now;this.finishRecord(r);}
    if(r.tick%2===0||r.game.state==='ended')this.publish(r);
   }else if(r.endedAt!==null&&now-r.endedAt>60000)this.dropRoom(r);
  }
 }
}
