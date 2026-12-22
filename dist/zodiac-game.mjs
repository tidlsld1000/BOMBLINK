import {ZodiacGame,GUARDIANS,WIDTH,HEIGHT,MAX_HP,DURATION,ELECTRIC_LIFE,wall,castleArea,castleTile,key} from './zodiac-engine.mjs';
import {drawCastle3D} from './castle.mjs';
import {drawVillageAccumulation,drawSceneSnowfall,drawFestiveFlight,ChristmasMusic} from './winter.mjs';
const $=id=>document.getElementById(id);
const game=new ZodiacGame(),field=$('field'),fieldContext=field.getContext('2d'),sky=$('villageSnow').getContext('2d');
let c=fieldContext;
const T=48,atlas=new Image();atlas.src='zodiac-guardians.webp';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const keys=new Set(),touch=new Set(),music=new ChristmasMusic();
let audio=null,sound=false,last=0,anim=0,previousState='',uiClock=0,positions=new Map();
function ellipse(ctx,x,y,rx,ry,color){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();}
function polygon(ctx,points,color){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=color;ctx.fill();}
function rounded(ctx,x,y,w,h,r,color){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=color;ctx.fill();}
function bolt(ctx,x,y,size,color){
 const s=size;polygon(ctx,[[x+s*.12,y-s],[x-s*.65,y+s*.12],[x-s*.08,y+s*.12],[x-s*.22,y+s],[x+s*.72,y-s*.18],[x+s*.12,y-s*.18]],color);
}
function ground(){
 c.fillStyle='#c6dce9';c.fillRect(0,0,field.width,field.height);
 for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
  const a=x*T,b=y*T,n=(x*17+y*31)%13;
  rounded(c,a+1,b+1,T-2,T-2,4,(x+y)%2?'#e5f0f5':'#dcebf2');
  ellipse(c,a+9+n*2,b+12+(n*7)%26,5,1.2,'#c2d9e6');
  if(wall(x,y)&&!castleTile(x,y)){
   rounded(c,a+2,b+5,T-4,T-4,4,'#6e839b');
   rounded(c,a+2,b-2,T-4,T-9,4,'#b5c8d8');
   polygon(c,[[a+3,b+2],[a+12,b-1],[a+T-5,b-1],[a+T-5,b+6],[a+4,b+9]],'#eaf6ff');
   c.strokeStyle='#8ca4b8';c.lineWidth=2;c.beginPath();c.moveTo(a+5,b+25);c.lineTo(a+T-5,b+25);c.stroke();
  }
 }
 for(let team=0;team<2;team++)drawCastle3D(c,castleArea(team),team,T,MAX_HP,MAX_HP);
}
function water(){
 for(const w of game.water.values()){
  const x=w.x*T,y=w.y*T,life=Math.min(1,(w.expires-game.elapsed)/2);
  c.save();c.globalAlpha=Math.max(.2,life);
  rounded(c,x+2,y+3,T-4,T-6,9,w.electric?'#57c9ef':'#70bce0');
  ellipse(c,x+19,y+15,12,3,w.electric?'#b7faff':'#a3def2');
  if(w.electric){
   c.save();c.shadowColor='#76f5ff';c.shadowBlur=10;bolt(c,x+26,y+25,15,'#fff385');
   const phase=reduced.matches?0:Math.floor(anim*9);
   c.strokeStyle='#edffff';c.lineWidth=2;c.beginPath();c.moveTo(x+4,y+30);c.lineTo(x+15,y+19+(phase%3)*2);c.lineTo(x+22,y+26);c.lineTo(x+38,y+12);c.stroke();c.restore();
  }
  c.restore();
 }
}
function guardian(p,t){
 let pos=positions.get(p.id)??{x:p.x,y:p.y};
 const blend=reduced.matches?1:Math.min(1,t*13);
 pos={x:pos.x+(p.x-pos.x)*blend,y:pos.y+(p.y-pos.y)*blend};positions.set(p.id,pos);
 const x=(pos.x+.5)*T,y=(pos.y+.68)*T;
 c.save();ellipse(c,x,y+8,23,7,'#283f6070');
 c.strokeStyle=p.team?'#148a54':'#1686d0';c.lineWidth=3;c.beginPath();c.ellipse(x,y+7,22,7,0,0,Math.PI*2);c.stroke();
 if(p.id===game.selected){c.strokeStyle='#f5a92a';c.lineWidth=3;c.beginPath();c.ellipse(x,y+7,25,9,0,0,Math.PI*2);c.stroke();}
 const shocked=game.water.get(key(p.x,p.y))?.electric;
 const bob=reduced.matches?0:Math.sin(anim*9+p.id)*1.1;
 const shake=shocked&&!reduced.matches?Math.sin(anim*65+p.id)*2.5:0;
 if(atlas.complete&&atlas.naturalWidth){
  const cw=atlas.naturalWidth/4,ch=atlas.naturalHeight/3;
  c.save();c.translate(x+shake,y+5+bob);if(p.team)c.scale(-1,1);
  c.drawImage(atlas,(p.id%4)*cw,Math.floor(p.id/4)*ch,cw,ch,-32,-58,64,58);c.restore();
 }else{ellipse(c,x,y-10,16,16,p.team?'#26996a':'#297dbf');}
 rounded(c,x-20,y-55,40,5,2,'#34445b');
 rounded(c,x-20,y-55,40*Math.max(0,p.hp/MAX_HP),5,2,p.team?'#57d38c':'#5bbaff');
 if(shocked){
  c.save();c.shadowColor='#62e7ff';c.shadowBlur=12;
  const phase=reduced.matches?0:Math.floor(anim*12);
  for(let i=0;i<4;i++){
   const sx=x-21+i*13,sy=y-12-((phase+i*7)%19);
   c.strokeStyle='#d3fbff';c.lineWidth=2;c.beginPath();c.moveTo(sx,sy);c.lineTo(sx+5,sy-6);c.lineTo(sx+2,sy-9);c.lineTo(sx+9,sy-14);c.stroke();
  }c.restore();
 }
 if(p.ammo){ellipse(c,x-23,y-35,5,6,'#4cc6f5');ellipse(c,x-25,y-37,1.5,2,'#e3faff');}
 if(p.charged){c.save();c.shadowColor='#fff28b';c.shadowBlur=9;bolt(c,x+22,y-40,10,'#ffdc52');c.restore();}
 c.restore();
}
function objects(){
 for(const supply of game.supplies){
  const targetX=(supply.x+.5)*T,targetY=(supply.y+.5)*T;
  const progress=Math.min(1,(game.elapsed-supply.at)/.6),originX=supply.team?22*T:2*T;
  const x=originX+(targetX-originX)*progress,y=targetY-Math.sin(progress*Math.PI)*30;
  rounded(c,targetX-18,targetY+10,36,7,3,supply.team?'#2f9164':'#2379af');
  c.save();c.shadowColor='#7de6ff';c.shadowBlur=7;ellipse(c,x,y,11,13,'#36aee4');
  ellipse(c,x-4,y-5,4,5,'#e0faff');polygon(c,[[x-3,y+11],[x+3,y+11],[x+5,y+16],[x-5,y+16]],'#2586bf');c.restore();
 }
 for(const l of game.lightning){
  const x=(l.x+.5)*T,y=(l.y+.5)*T;
  c.save();c.shadowBlur=12;c.shadowColor='#ffe55a';ellipse(c,x,y,17,17,'#e8ad37');bolt(c,x,y,13,'#fff8ad');c.restore();
 }
 for(const s of game.shots){
  const x=(s.x+.5)*T,y=(s.y+.5)*T-10-Math.sin(Math.min(1,s.steps/8)*Math.PI)*20;
  c.save();c.shadowBlur=s.charge?14:5;c.shadowColor=s.charge?'#ffdf65':'#65dcff';
  ellipse(c,x,y,11,13,s.charge?'#ffe368':'#4ebdec');ellipse(c,x-4,y-5,4,5,'#e3faff');c.restore();
 }
}
function effects(){
 for(const e of game.events){
  if(!['splash','shock'].includes(e.type))continue;
  const age=game.elapsed-e.at,duration=.75;if(age>duration)continue;
  const f=age/duration,x=(e.x+.5)*T,y=(e.y+.5)*T;
  c.save();c.globalAlpha=1-f;c.strokeStyle=e.type==='shock'?'#fff38c':'#b8f4ff';c.lineWidth=3*(1-f)+1;
  c.beginPath();c.ellipse(x,y,8+f*35,4+f*17,0,0,Math.PI*2);c.stroke();
  for(let i=0;i<10;i++){
   const a=i*Math.PI*2/10,r=7+f*(22+(i%3)*7),px=x+Math.cos(a)*r,py=y+Math.sin(a)*r*.65-Math.sin(f*Math.PI)*15;
   ellipse(c,px,py,3*(1-f)+1,4*(1-f)+1,i%2?'#6cdbff':'#d4faff');
  }
  c.restore();
 }
}
const groundLayer=document.createElement('canvas');groundLayer.width=field.width;groundLayer.height=field.height;
c=groundLayer.getContext('2d');ground();c=fieldContext;
const snowLayer=document.createElement('canvas');snowLayer.width=1200;snowLayer.height=440;const snowCtx=snowLayer.getContext('2d');let snowStep=-1;
function render(dt){
 c.drawImage(groundLayer,0,0);water();objects();
 for(const p of game.players.filter(p=>p.hp>0).sort((a,b)=>a.y-b.y))guardian(p,dt);
 effects();
 c.save();c.translate(0,-440);drawSceneSnowfall(c,anim,reduced.matches,1152,1112,'field');c.restore();
}
function scenery(){
 sky.clearRect(0,0,1200,440);
 const level=Math.floor(game.elapsed/DURATION*100);
 if(level!==snowStep){snowCtx.clearRect(0,0,1200,440);drawVillageAccumulation(snowCtx,level/100,1200,440,175);snowStep=level;}
 sky.drawImage(snowLayer,0,0);
 drawFestiveFlight(sky,anim,reduced.matches,1200);
 drawSceneSnowfall(sky,anim,reduced.matches,1200,1112,'sky');
}
const roster=[];
for(const [id,[name,english]] of GUARDIANS.entries()){
 const button=document.createElement('button');button.className='member'+(id>=6?' green':'');button.type='button';
 const portrait=document.createElement('span');portrait.className='portrait';portrait.style.backgroundPosition=(id%4)*100/3+'% '+Math.floor(id/4)*50+'%';
 const data=document.createElement('span');data.className='member-data';
 const title=document.createElement('b');title.textContent=name+' · '+english;
 const value=document.createElement('small');const bar=document.createElement('span');bar.className='health';const fill=document.createElement('i');bar.append(fill);
 data.append(title,value,bar);button.append(portrait,data);$(id<6?'blueRoster':'greenRoster').append(button);
 if(id<6)button.addEventListener('click',()=>game.select(id));else button.disabled=true;
 roster.push({button,value,fill});
}
function updateUI(){
 const seconds=Math.ceil(Math.max(0,DURATION-game.elapsed));
 $('timer').textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
 const [a,b]=game.totals();$('blueTotal').textContent=Math.ceil(a);$('greenTotal').textContent=Math.ceil(b);
 const pct=Math.min(100,Math.floor(game.elapsed/DURATION*100));$('snowPercent').textContent=pct+'%';$('snowBar').style.width=pct+'%';
 $('status').textContent=({ready:'대기 중',running:'경기 중',paused:'일시 정지',ended:'경기 종료'})[game.state];
 $('pause').disabled=!['running','paused'].includes(game.state);$('pause').textContent=game.state==='paused'?'▶ 계속하기':'Ⅱ 일시 정지';
 const chosen=game.players[game.selected];$('selectedInfo').textContent='선택 · '+chosen.name+(chosen.ammo?' · 물풍선 보유':' · 물풍선 없음')+(chosen.charged?' ⚡':'');
 $('teamSize').disabled=!['ready','ended'].includes(game.state);
 for(const p of game.players){
  const r=roster[p.id];r.button.hidden=!p.active;r.value.textContent=Math.ceil(p.hp)+' / '+MAX_HP+(p.ammo?' ●':'')+(p.charged?' ⚡':'');r.fill.style.width=p.hp/MAX_HP*100+'%';
  r.button.classList.toggle('selected',p.id===game.selected);r.button.classList.toggle('dead',p.hp<=0);
  if(p.id<6)r.button.disabled=p.hp<=0;
 }
 if(previousState!==game.state){
  previousState=game.state;
  $('overlay').hidden=game.state==='running';
  if(game.state==='ready'){$('overlayTitle').textContent='경기 준비';$('overlayText').textContent='블루 팀의 십이지 수호자를 조종하세요.';$('start').textContent='경기 시작';}
  if(game.state==='paused'){$('overlayTitle').textContent='일시 정지';$('overlayText').textContent='준비되면 경기를 계속하세요.';$('start').textContent='계속하기';}
  if(game.state==='ended'){
   $('overlayTitle').textContent=game.winner===null?'무승부':game.winner===0?'블루 팀 승리':'그린 팀 승리';
   $('overlayText').textContent=game.reason==='snowfall'?'마을이 눈에 덮여 경기가 종료되었습니다.':'상대 팀의 모든 수호자가 쓰러졌습니다.';
   $('start').textContent='다시 경기';
  }
 }
}
function reset(){game.reset();positions.clear();keys.clear();touch.clear();updateUI();}
function start(){if(game.state==='ended')reset();if(game.state==='ready')game.start();else if(game.state==='paused')game.pause();updateUI();}
$('teamSize').onchange=e=>{if(game.setTeamSize(Number(e.target.value))){positions.clear();keys.clear();touch.clear();updateUI();}};
$('start').onclick=start;$('reset').onclick=reset;$('pause').onclick=()=>{game.pause();keys.clear();touch.clear();updateUI();};
$('sound').onclick=async()=>{
 try{
  if(!audio)audio=new (window.AudioContext||window.webkitAudioContext)();
  sound=!sound;if(sound){await audio.resume();music.start(audio);}else music.stop();
 }catch{sound=false;music.stop();}
 $('sound').textContent=sound?'♪ 사운드 끄기':'♪ 사운드 켜기';$('sound').setAttribute('aria-pressed',String(sound));
};
const dirs={ArrowUp:0,ArrowRight:1,ArrowDown:2,ArrowLeft:3};
window.addEventListener('keydown',e=>{
 if(e.target instanceof HTMLElement&&['INPUT','TEXTAREA'].includes(e.target.tagName))return;
 if(e.code in dirs||e.code==='Space'){if(game.state==='running'){e.preventDefault();keys.add(e.code);}}
 if(!e.repeat&&/^Digit[1-6]$/.test(e.code))game.select(Number(e.code.slice(-1))-1);
 if(!e.repeat&&e.code==='KeyP'&&['running','paused'].includes(game.state)){game.pause();keys.clear();updateUI();}
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{keys.clear();touch.clear();if(game.state==='running'){game.pause();updateUI();}});
document.querySelectorAll('[data-dir]').forEach(btn=>{
 const d=Number(btn.dataset.dir);
 btn.onpointerdown=e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);touch.add(d);};
 btn.onpointerup=btn.onpointercancel=()=>touch.delete(d);
});
$('touchKick').onpointerdown=e=>{e.preventDefault();game.throwBall(game.selected);};
// Keep the panorama and full field visible together on desktop screens.
function fitViewport(){
 const arena=document.querySelector('.arena');
 if(innerWidth<900||innerHeight<560){arena.style.removeProperty('--fit-width');return;}
 const top=arena.getBoundingClientRect().top+scrollY;
 const controls=arena.querySelector('.actions').offsetHeight+arena.querySelector('.arena-head').offsetHeight;
 const available=Math.max(180,innerHeight-top-controls-16);
 arena.style.setProperty('--fit-width',Math.floor(available/0.95)+'px');
}
window.addEventListener('resize',fitViewport);
window.addEventListener('load',fitViewport);
requestAnimationFrame(fitViewport);
function frame(now){
 const dt=last?Math.min(.05,(now-last)/1000):0;last=now;anim+=dt;
 if(game.state==='running'){
  const dir=[...keys].filter(k=>k in dirs).map(k=>dirs[k]).at(-1)??[...touch].at(-1);
  game.step(dt,{dir,throw:keys.has('Space')});
  if(game.players[game.selected].hp<=0){const next=game.players.find(p=>p.team===0&&p.hp>0);if(next)game.select(next.id);}
 }
 c.clearRect(0,0,field.width,field.height);
 // Field snow uses the same scene coordinates as the sky.
 render(dt);
 scenery();uiClock+=dt;if(uiClock>=.12){updateUI();uiClock=0;}requestAnimationFrame(frame);
}
updateUI();requestAnimationFrame(frame);
