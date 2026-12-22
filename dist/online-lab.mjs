import {drawFestivalWalls} from './festival.mjs';
import {drawCastle3D} from './castle.mjs';
import {maps,skins,teamColors,baseAreasFor,arenaSize,DIRS,coreStepTime} from './engine.mjs';
import {drawAnimalCore} from './animals.mjs';
import {drawWinterGround,drawWinterWalls} from './winter.mjs';

const $=id=>document.getElementById(id),c=$('arena').getContext('2d');
let socket,room=null,team=null,seq=0,last=null,painted=-1,snapshotAt=0,roster=[null,null];
const keys=new Set(),ground=document.createElement('canvas');ground.width=900;ground.height=540;
const text=(id,s)=>{$(id).textContent=s;};
const commands=[...document.querySelectorAll('[data-command]')];
for(const [list,select] of [[maps,$('map')],[skins,$('skin')]])list.forEach((x,i)=>{const option=document.createElement('option');option.value=i;option.textContent=x.name;select.append(option);});
function connected(){return socket?.readyState===WebSocket.OPEN;}
function buttons(){
 const inRoom=room!==null,running=last?.state==='running';
 $('create').disabled=!connected()||inRoom;$('join').disabled=!connected()||inRoom;
 $('leave').disabled=!connected()||!inRoom;$('map').disabled=inRoom;$('skin').disabled=inRoom;
 $('ready').disabled=!connected()||!inRoom||!!last;
 $('start').disabled=!connected()||!inRoom||!!last||team!==0||!roster.every(p=>p?.ready===true);
 text('ready',roster[team]?.ready?'준비 취소':'준비 완료');
 commands.forEach(b=>b.disabled=!connected()||!running);
}
function send(msg){if(connected())socket.send(JSON.stringify(msg));}
function action(command,dir){if(!connected()||last?.state!=='running')return;const msg={type:'input',seq:++seq,command};if(command==='move'||command==='aim')msg.dir=dir;send(msg);}
function clear(){room=null;team=null;seq=0;last=null;roster=[null,null];keys.clear();text('room','대기 중');text('team','팀 미정');text('hp0','700');text('hp1','700');text('time','01:30');text('energy','에너지 -');text('cooldowns','전투 대기 중');draw();buttons();}
function connect(){
 socket=new WebSocket((location.protocol==='https:'?'wss:':'ws:')+'//'+location.host+'/ws');
 socket.onopen=()=>{text('connection','연결 완료');buttons();};
 socket.onclose=()=>{clear();text('connection','연결 종료');text('notice','서버 연결이 종료되었습니다. 다시 시작하려면 페이지를 새로고침하세요.');};
 socket.onerror=()=>text('notice','서버 연결 실패. 서버 실행 상태를 확인하세요.');
 socket.onmessage=e=>{let m;try{m=JSON.parse(e.data);}catch{return;}
  if(m.type==='joined'){
   room=m.code;team=m.team;seq=0;last=null;$('map').value=m.map;text('room','방 '+room);text('team',team===0?'내 팀: 블루':'내 팀: 그린');$('code').value=room;draw();buttons();
  }else if(m.type==='room'){
   roster=m.roster??[null,null];text('notice',m.state==='waiting'?'방 '+m.code+' · '+m.players+'/2 · 준비 '+roster.filter(p=>p?.ready).length+'/2':'플레이어 '+m.players+'/2');buttons();
  }else if(m.type==='snapshot'&&m.code===room){const started=last?.state!=='running'&&m.state==='running';last=m;snapshotAt=performance.now();render(m);buttons();if(started)$('arena').focus();}
  else if(m.type==='left'){clear();text('notice','방에서 나왔습니다.');}
  else if(m.type==='error'){const labels={BAD_SETTINGS:'설정을 확인하세요.',ROOM_NOT_FOUND:'방이 존재하지 않습니다.',ROOM_UNAVAILABLE:'이미 경기 중이거나 종료된 방입니다.',ROOM_LIMIT:'서버에 빈 슬롯이 없습니다.',ALREADY_IN_ROOM:'먼저 현재 방에서 나가세요.'};text('notice',labels[m.code]??'요청이 거부되었습니다: '+m.code);}
 };
}
$('create').onclick=()=>send({type:'create',map:Number($('map').value),skin:Number($('skin').value)});
$('join').onclick=()=>send({type:'join',code:$('code').value.trim().toUpperCase(),skin:Number($('skin').value)});
$('leave').onclick=()=>send({type:'leave'});
$('ready').onclick=()=>send({type:'ready',ready:!roster[team]?.ready});
$('start').onclick=()=>send({type:'start'});
commands.forEach(b=>b.onclick=()=>{action(b.dataset.command,Number(b.dataset.dir));$('arena').focus();});
const directions={w:0,arrowup:0,d:1,arrowright:1,s:2,arrowdown:2,a:3,arrowleft:3};
window.addEventListener('keydown',e=>{
 if(e.target.matches('input,select,textarea,button')||last?.state!=='running')return;
 const k=e.key.toLowerCase();if(!(k in directions)&&![' ','shift','q'].includes(k))return;
 e.preventDefault();if(e.repeat)return;
 if(k in directions){keys.add(k);action('move',directions[k]);}
 else action(k===' '?'guide':k==='shift'?'dash':'pulse');
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>keys.clear());
setInterval(()=>{const k=[...keys].at(-1);if(k)action('move',directions[k]);},130);
function circle(x,y,r,color){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();}
function draw(){
 const index=last?.map??Number($('map').value||0),m=maps[index]??maps[0];
 if(painted!==index){
  const {width,height}=arenaSize(m);ground.width=width*60;ground.height=height*60;
  $('arena').width=ground.width;$('arena').height=ground.height;
  const g=ground.getContext('2d');drawWinterGround(g,m);
  if(m.winterTheme==='festival')drawFestivalWalls(g,m.walls);
  painted=index;
 }
 c.drawImage(ground,0,0);if(m.winterTheme!=='festival')drawWinterWalls(c,m.walls,(last?.tick??0)*.05,m);
 for(let i=0;i<2;i++)drawCastle3D(c,baseAreasFor(m)[i],i,60,last?.hp[i]??700,700,Boolean(last?.invulnerable?.[i]>0));
 if(!last)return;
 for(const g of last.gates){const x=g.x*60+30,y=g.y*60+30;c.fillStyle='#21394a';c.beginPath();c.roundRect(x-24,y-24,48,48,6);c.fill();c.strokeStyle=teamColors[g.team];c.lineWidth=2;c.stroke();c.font='bold 30px system-ui';c.fillStyle=teamColors[g.team];c.textAlign='center';c.fillText(['↑','→','↓','←'][g.dir],x,y+10);}
 for(const item of last.items){circle(item.x*60+30,item.y*60+30,11,'#173342');circle(item.x*60+30,item.y*60+30,7,item.type==='battery'?'#f9d663':item.type==='repair'?'#80df9a':'#85c4fd');}
 const lag=last.state==='running'?Math.max(0,(performance.now()-snapshotAt)/1000):0;
 const moving=!matchMedia('(prefers-reduced-motion: reduce)').matches&&last.state==='running';
 for(const b of last.cores){
  const phase=Math.max(0,Math.min(1,1-Math.max(0,b.wait-lag)/coreStepTime(b)));
  const x=(b.px+(b.x-b.px)*phase)*60+30,y=(b.py+(b.y-b.py)*phase)*60+30;
  drawAnimalCore(c,x,y,b.level,teamColors[b.team],b.dir,phase,moving&&b.x!==b.px||moving&&b.y!==b.py);
 }
 for(const p of last.players){
  const x=p.x*60+30,y=p.y*60+30;
  circle(x,y,18,'#15293b');circle(x,y,14,skins[p.skin].color);
  c.strokeStyle=teamColors[p.team];c.lineWidth=3;c.beginPath();c.arc(x,y,19,0,Math.PI*2);c.stroke();
  c.fillStyle='#10243a';c.font='bold 15px system-ui';c.textAlign='center';c.fillText(p.team===team?'YOU':'P'+(p.team+1),x,y+5);
  const [dx,dy]=DIRS[p.dir];circle(x+dx*24,y+dy*24,4,teamColors[p.team]);
 }
}
function render(s){
 for(let i=0;i<2;i++)text('hp'+i,s.hp[i].toLocaleString('ko-KR'));
 const t=Math.ceil(s.time);text('time',String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0'));
 const p=s.players[team];if(p){text('energy','에너지 '+p.energy+' / '+p.ability.maxEnergy);text('cooldowns','대시 '+p.dash.toFixed(1)+'초 · 펄스 '+p.pulse.toFixed(1)+'초');}
 if(s.state==='ended'){keys.clear();text('notice',(s.winner===-1?'무승부':s.winner===team?'승리!':'패배')+(s.endReason==='disconnect'?' · 상대 연결 종료':''));}
 else text('notice','실시간 전투 중 · 서버 틱 '+s.tick);
 draw();
}
$('map').onchange=()=>{if(!room)draw();};
draw();buttons();connect();

function animateAnimals(){if(last?.state==='running')draw();requestAnimationFrame(animateAnimals);}
requestAnimationFrame(animateAnimals);
