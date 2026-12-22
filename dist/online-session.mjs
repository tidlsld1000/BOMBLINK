import {maps,arenaSize,baseTeam} from './engine.mjs';

const validCode=code=>typeof code==='string'&&/^[0-9A-F]{6}$/.test(code);
const validMap=i=>Number.isInteger(i)&&i>=0&&i<maps.length;
const pair=value=>Array.isArray(value)&&value.length===2;
function validSnapshot(s){
 return validCode(s.code)&&validMap(s.map)&&Number.isSafeInteger(s.tick)&&s.tick>=0&&['running','ended'].includes(s.state)&&
  Number.isFinite(s.time)&&Number.isFinite(s.elapsed)&&pair(s.hp)&&s.hp.every(Number.isFinite)&&pair(s.shields)&&pair(s.players)&&
  s.players.every((p,i)=>p&&p.team===i&&p.ability)&&pair(s.stats)&&pair(s.spawnPending)&&
  Array.isArray(s.gates)&&Array.isArray(s.cores)&&Array.isArray(s.items)&&Array.isArray(s.events);
}
export class OnlineView {
 constructor(code){this.code=code;this.tick=-1;this.state='ready';this.mode='online';this.events=[];this.lastEvent=0;this.receivedAt=0;}
 accept(s,now){
  if(!validSnapshot(s)||s.code!==this.code||s.tick<this.tick||this.state==='ended'||(s.tick===this.tick&&s.state===this.state))return false;
  this.tick=s.tick;this.state=s.state;this.map=maps[s.map];Object.assign(this,arenaSize(this.map));this.walls=new Set(this.map.walls.map(([x,y])=>x+','+y));
  this.time=s.time;this.elapsed=s.elapsed;this.winner=s.winner;this.endReason=s.endReason;this.recordStatus=s.recordStatus??'unranked';this.hp=[...s.hp];this.shields=[...s.shields];this.invulnerable=pair(s.invulnerable)?[...s.invulnerable]:[0,0];this.damageSinceGuard=pair(s.damageSinceGuard)?[...s.damageSinceGuard]:[0,0];
  this.players=s.players.map(p=>({...p,target:p.target?{...p.target}:null,ability:{...p.ability}}));
  this.gates=new Map(s.gates.map(g=>[g.x+','+g.y,{...g}]));
  this.cores=s.cores.map(c=>({...c,waypoint:c.waypoint?{...c.waypoint}:null}));this.items=s.items.map(i=>({...i}));this.stats=s.stats.map(v=>({...v}));this.spawnPending=[...s.spawnPending];
  for(const e of s.events){
   if(Number.isSafeInteger(e.eventId)&&e.eventId>this.lastEvent){this.lastEvent=e.eventId;this.events.push({...e});}
  }
  if(this.events.length>70)this.events.splice(0,this.events.length-70);
  this.receivedAt=now;return true;
 }
 open(x,y,player=false){return x>=0&&x<this.width&&y>=0&&y<this.height&&!this.walls.has(x+','+y)&&(!player||baseTeam(x,y,this.map)===-1);}
 canGuide(team){const p=this.players[team];return this.state==='running'&&(p.energy>0||this.gates.get(p.x+','+p.y)?.team===team);}
 renderLag(now){return this.state==='running'?Math.max(0,Math.min(.1,(now-this.receivedAt)/1000)):0;}
}
const errors={
 BAD_SETTINGS:'전장, 캐릭터 또는 방 코드를 확인하세요.',ROOM_NOT_FOUND:'존재하지 않는 방입니다.',ROOM_UNAVAILABLE:'경기가 이미 시작되었거나 종료되었습니다.',ROOM_LIMIT:'빈 방이 없습니다.',ALREADY_IN_ROOM:'이미 방에 참가했습니다.',ACCOUNT_IN_ROOM:'같은 계정으로 이미 다른 방에 참가했습니다.',HOST_ONLY:'방장만 경기를 시작할 수 있습니다.',NOT_READY:'두 참가자가 모두 준비해야 합니다.',NOT_WAITING:'대기 중인 방에서만 가능합니다.',BAD_INPUT:'허용되지 않는 입력입니다.'
};
export class OnlineSession {
 constructor({url,WebSocketImpl=globalThis.WebSocket,now=()=>performance.now(),onChange=()=>{}}={}){
  this.url=url;this.WebSocketImpl=WebSocketImpl;this.now=now;this.onChange=onChange;this.socket=null;this.timer=null;this.resetState();
 }
 resetState(){this.room=null;this.team=null;this.map=null;this.players=0;this.roster=[null,null];this.listed=false;this.ranked=false;this.view=null;this.seq=0;this.lastMove=-Infinity;this.pending=null;this.state='idle';this.message='온라인 방을 만들거나 참가하세요.';}
 notify(){this.onChange(this);}
 clearTimer(){if(this.timer!==null){clearTimeout(this.timer);this.timer=null;}}
 close(notify=false){
  this.clearTimer();const old=this.socket;this.socket=null;if(old)try{old.close();}catch{}
  this.resetState();if(notify)this.notify();
 }
 fail(message){this.close();this.state='error';this.message=message;this.notify();}
 request(msg){
  if(this.room||this.pending)return false;
  this.pending=msg;this.state='connecting';this.message='서버 연결 중…';this.notify();
  this.timer=setTimeout(()=>this.fail('서버 응답 없음. Node.js 서버 주소에서 접속했는지 확인하세요.'),8000);
  if(this.socket?.readyState===1){this.sendRaw(msg);return true;}
  let ws;try{ws=new this.WebSocketImpl(this.url);}catch{this.fail('서버에 연결할 수 없습니다.');return false;}
  this.socket=ws;
  ws.addEventListener('open',()=>{if(this.socket===ws&&this.pending)this.sendRaw(this.pending);});
  ws.addEventListener('message',e=>{if(this.socket!==ws)return;let m;try{m=JSON.parse(e.data);}catch{return;}this.receive(m);});
  ws.addEventListener('error',()=>{if(this.socket===ws)this.fail('서버 연결 실패. 로컬 Node.js 서버가 실행 중인지 확인하세요.');});
  ws.addEventListener('close',()=>{if(this.socket===ws)this.fail('서버 연결이 종료되었습니다. 다시 참가하려면 방을 만드세요.');});
  return true;
 }
 sendRaw(msg){if(this.socket?.readyState!==1)return false;try{this.socket.send(JSON.stringify(msg));return true;}catch{this.fail('서버 연결이 종료되었습니다.');return false;}}
 receive(m){
  if(!m||typeof m!=='object')return;
  if(m.type==='joined'&&this.pending&&validCode(m.code)&&[0,1].includes(m.team)&&validMap(m.map)){
   this.clearTimer();this.pending=null;this.room=m.code;this.team=m.team;this.map=m.map;this.seq=0;this.lastMove=-Infinity;
   this.view=new OnlineView(m.code);this.state='waiting';this.message='상대 플레이어를 기다리는 중입니다.';this.notify();
  }else if(m.type==='room'&&this.room&&m.code===this.room){
   this.players=m.players;this.roster=pair(m.roster)?m.roster:[null,null];this.listed=m.listed===true;this.ranked=m.ranked===true;
   if(m.state==='waiting'){
    this.message=this.players<2?'상대 플레이어를 기다리는 중입니다.':this.roster.every(p=>p?.ready)?(this.team===0?'모두 준비 완료 · 경기 시작 가능':'모두 준비 완료 · 방장 시작 대기'):'두 플레이어 모두 준비 버튼을 누르세요.';
   }
   this.notify();
  }
  else if(m.type==='snapshot'&&this.view?.accept(m,this.now())){
   this.state=this.view.state;this.message=this.state==='running'?'서버와 동기화 중':this.view.endReason==='disconnect'?'상대 연결 종료':'경기 종료';this.notify();
  }else if(m.type==='error'&&this.pending){
   this.clearTimer();this.pending=null;this.state='error';this.message=errors[m.code]??'서버 요청이 거부되었습니다.';this.notify();
  }else if(m.type==='error'&&this.room){
   if(['HOST_ONLY','NOT_READY','NOT_WAITING','BAD_SETTINGS'].includes(m.code)){this.message=errors[m.code]??'요청이 거부되었습니다.';this.notify();}
  }else if(m.type==='left'){
   this.close();this.message=m.reason==='host_left'?'방장이 나가 방이 닫혔습니다.':m.reason==='expired'?'방 이용 시간이 만료되었습니다.':'방에서 나왔습니다.';this.notify();
  }
 }
 setReady(ready){return this.state==='waiting'&&typeof ready==='boolean'&&this.sendRaw({type:'ready',ready});}
 startMatch(){return this.state==='waiting'&&this.team===0&&this.roster.every(p=>p?.ready===true)&&this.sendRaw({type:'start'});}
 command(command,fields={}){
  if(this.state!=='running'||!this.room||this.socket?.readyState!==1)return false;
  const now=this.now();if(command==='move'){if(now-this.lastMove<110)return false;this.lastMove=now;}
  return this.sendRaw({type:'input',seq:++this.seq,command,...fields});
 }
}
