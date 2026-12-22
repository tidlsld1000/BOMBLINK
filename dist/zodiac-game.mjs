import {ZodiacGame,GUARDIANS,WIDTH,HEIGHT,MAX_HP,DURATION,ELECTRIC_LIFE,wall,gardenTile,castleArea,castleTile,teamThrowDirection,chargePower,key,visualPosition} from './zodiac-engine.mjs?v=047';
import {createWaterTexture,drawWaterSurface} from './water-surface.mjs?v=038';
import {drawArenaSanta,drawSupplyItem,drawBalloon,actionPhase,poseTransform,drawThrowGesture} from './zodiac-animation.mjs?v=038';
import {OBSTACLES,drawObstacle,drawGlacierRow,drawFieldDecoration} from './glacier-arena.mjs?v=047';
import {drawVillageBackdrop,createVillageLayout} from './village-scene.mjs?v=044';
import {drawCastle3D} from './castle.mjs?v=047';
import {drawVillageAccumulation,drawSceneSnowfall} from './winter.mjs';
import {drawGardenBlock,drawGardenTree} from './garden-arena.mjs';
import {createWinterMusic} from './winter-groove.mjs';
const $=id=>document.getElementById(id);
const game=new ZodiacGame(),field=$('field'),fieldContext=field.getContext('2d'),sky=$('villageSnow').getContext('2d');
let c=fieldContext;
const villageImage=document.querySelector('.scene img'),skyImage=document.querySelector('.scene .sky');
let sceneUnits=1200,villageLayout=createVillageLayout();
const T=48,PLAYER_DISPLAY_SCALE=2,atlas=new Image();atlas.src='zodiac-guardians.webp';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const keys=new Set(),touch=new Set(),music=createWinterMusic();
const sizeButtons=[...document.querySelectorAll('[data-team-size]')];
let sound=true,last=0,anim=0,previousState='',uiClock=0,charging=null;
const waterTexture=createWaterTexture(),waterPattern=fieldContext.createPattern(waterTexture,'repeat');
let scaleX=1,scaleY=1;
function ellipse(ctx,x,y,rx,ry,color){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();}
function polygon(ctx,points,color){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=color;ctx.fill();}
function rounded(ctx,x,y,w,h,r,color){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=color;ctx.fill();}
function bolt(ctx,x,y,size,color){
 const s=size;polygon(ctx,[[x+s*.12,y-s],[x-s*.65,y+s*.12],[x-s*.08,y+s*.12],[x-s*.22,y+s],[x+s*.72,y-s*.18],[x+s*.12,y-s*.18]],color);
}
function ground(map='glacier'){
 const w=WIDTH*T,h=HEIGHT*T,g=c.createLinearGradient(0,0,w*.28,h);
 if(map==='garden'){g.addColorStop(0,'#e6c08a');g.addColorStop(1,'#d4aa72');}
 else {g.addColorStop(0,'#e7f2f6');g.addColorStop(1,'#c9dfe9');}
 c.fillStyle=g;c.fillRect(0,0,w,h);
 // Scattered flecks have no tile edges or repeating rows.
 let seed=613;
 const random=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};
 for(let i=0;i<220;i++){
  const x=random()*w,y=random()*h,rx=1+random()*5,ry=.45+random()*1.1;
  ellipse(c,x,y,rx,ry,map==='garden'?'#ad83554a':'#91b8c34d');
 }
}
function water(){
 drawWaterSurface(c,game.water,anim,waterTexture,waterPattern,T,reduced.matches);
}
function chargeAmount(){
 return charging?chargePower((performance.now()-charging.at)/1000):0;
}
function updatePower(){
 const power=chargeAmount(),targets=game.throwTargets(game.selected);
 const target=targets[Math.round(power*Math.max(0,targets.length-1))];
 $('powerFill').style.width=power*100+'%';$('powerNeedle').style.left=power*100+'%';
 $('powerTrack').setAttribute('aria-valuenow',String(Math.round(power*100)));
 $('powerText').textContent=charging&&target?'놓으면 '+target.distance+'칸':targets.length?'누르고 원하는 거리에 떼기':'투척 가능한 상대 진영 없음';
}
function aimPreview(){
 if(!charging||game.state!=='running')return;
 const p=game.players[charging.id],targets=game.throwTargets(charging.id);
 if(!p||!targets.length)return;
 const target=targets[Math.round(chargeAmount()*(targets.length-1))];
 const x=(target.x+.5)*T,y=(target.y+.5)*T;
 c.save();c.strokeStyle='#f8e78c';c.lineWidth=2;c.setLineDash([5,5]);
 c.beginPath();c.moveTo((p.x+.5)*T,y);c.lineTo(x,y);c.stroke();c.setLineDash([]);
 c.beginPath();c.ellipse(x,y,17,12,0,0,Math.PI*2);c.strokeStyle='#fff1a9';c.stroke();c.restore();
}

function guardian(p,t){
 const pos=visualPosition(p,game.elapsed);
 const x=(pos.x+.5)*T,y=(pos.y+.68)*T;
 c.save();c.translate(x,y);c.scale(scaleY/scaleX,1);c.translate(-x,-y);
 // Enlarge the artwork around the feet while retaining the grid collision size.
 c.save();c.translate(x,y);c.scale(PLAYER_DISPLAY_SCALE,PLAYER_DISPLAY_SCALE);c.translate(-x,-y);
 ellipse(c,x,y+8,23,7,'#283f6070');
 c.strokeStyle=p.team?'#148a54':'#1686d0';c.lineWidth=3;c.beginPath();c.ellipse(x,y+7,22,7,0,0,Math.PI*2);c.stroke();
 // A fixed arrow marks each team's throw direction.
 const sign=teamThrowDirection(p.team)===1?1:-1;
 polygon(c,[[x+sign*27,y-15],[x+sign*38,y-10],[x+sign*27,y-5]],p.team?'#178754':'#187fc6');
 if(p.id===game.selected){c.strokeStyle='#f5a92a';c.lineWidth=3;c.beginPath();c.ellipse(x,y+7,25,9,0,0,Math.PI*2);c.stroke();}
 const phase=actionPhase(game.actions,p.id,game.elapsed);
 const shocked=game.water.get(key(p.x,p.y))?.electric;
 const bob=reduced.matches?0:Math.sin(anim*9+p.id)*1.1;
 const shake=shocked&&!reduced.matches?Math.sin(anim*65+p.id)*2.5:0;
 if(atlas.complete&&atlas.naturalWidth){
  const cw=atlas.naturalWidth/4,ch=atlas.naturalHeight/3;
  c.save();c.translate(x+shake,y+5+bob);poseTransform(c,p.id,phase);if(p.team)c.scale(-1,1);
  c.drawImage(atlas,(p.id%4)*cw,Math.floor(p.id/4)*ch,cw,ch,-32,-58,64,58);c.restore();
 }else{ellipse(c,x,y-10,16,16,p.team?'#26996a':'#297dbf');}
 drawThrowGesture(c,p,x,y,phase);
 if(shocked){
  c.save();c.shadowColor='#62e7ff';c.shadowBlur=12;
  const phase=reduced.matches?0:Math.floor(anim*12);
  for(let i=0;i<4;i++){
   const sx=x-21+i*13,sy=y-12-((phase+i*7)%19);
   c.strokeStyle='#d3fbff';c.lineWidth=2;c.beginPath();c.moveTo(sx,sy);c.lineTo(sx+5,sy-6);c.lineTo(sx+2,sy-9);c.lineTo(sx+9,sy-14);c.stroke();
  }c.restore();
 }
 if(p.ammo){drawBalloon(c,x-32,y-35);}
 if(p.charged){c.save();c.shadowColor='#fff28b';c.shadowBlur=9;bolt(c,x+22,y-40,10,'#ffdc52');c.restore();}
 c.restore();
 // Keep the bar visible above the enlarged sprite, including at the top edge.
 const barY=Math.max(2,y-69*PLAYER_DISPLAY_SCALE);
 rounded(c,x-40,barY,80,10,4,'#48252c');
 if(p.hp>0)rounded(c,x-38,barY+2,76*Math.min(1,p.hp/MAX_HP),6,3,'#f04444');
 c.restore();
}
function objects(){
 for(const item of game.items){
  const f=Math.min(1,Math.max(0,(game.elapsed-item.at)/.8));
  const x=(item.x+.5)*T,y=(item.y+.5)*T;
  if(item.from&&f<1){
   const sx=item.from.x*T,sy=(item.from.y-item.from.z)*T;
   drawSupplyItem(c,item,sx+(x-sx)*f,sy+(y-sy)*f*f,anim);
  }else drawSupplyItem(c,item,x,y,anim);
 }
 for(const supply of game.supplies){
  const targetX=(supply.x+.5)*T,targetY=(supply.y+.5)*T;
  const progress=game.state==='ready'?1:Math.min(1,(game.elapsed-supply.at)/.6),originX=supply.team?22.5*T:1.5*T;
  const x=originX+(targetX-originX)*progress,y=7*T+(targetY-7*T)*progress-Math.sin(progress*Math.PI)*48;
  // Team rings remain visible underneath the enlarged balloon.
  c.strokeStyle=supply.team?'#2f9164':'#2379af';c.lineWidth=3;
  c.beginPath();c.ellipse(targetX,targetY+16,21,7,0,0,Math.PI*2);c.stroke();
  drawBalloon(c,x,y);
 }
 for(const l of game.lightning){
  const x=(l.x+.5)*T,y=(l.y+.5)*T;
  c.save();c.translate(x,y);c.scale(2,2);c.shadowBlur=6;c.shadowColor='#ffe55a';ellipse(c,0,0,17,17,'#e8ad37');bolt(c,0,0,13,'#fff8ad');c.restore();
 }
 for(const s of game.shots){
  const fraction=Math.min(1,s.steps/Math.max(1,s.distance));
  const x=(s.x+.5+s.dx*s.clock/.065)*T,y=(s.y+.5)*T-10-Math.sin(fraction*Math.PI)*32;
  drawBalloon(c,x,y,s.charge);
 }
}
function effects(){
 for(const e of game.events){
  if(e.type==='hammer'||e.type==='item'){
   const f=(game.elapsed-e.at)/.8;if(f>=1)continue;
   c.save();c.globalAlpha=1-f;c.strokeStyle=e.type==='hammer'?'#ff8856':'#ffe091';c.lineWidth=3;
   c.beginPath();c.ellipse((e.x+.5)*T,(e.y+.5)*T,8+f*26,4+f*14,0,0,Math.PI*2);c.stroke();c.restore();continue;
  }
  if(!['splash','shock'].includes(e.type))continue;
  const age=game.elapsed-e.at,duration=.75;if(age>duration)continue;
  const f=age/duration,x=(e.x+.5)*T,y=(e.y+.5)*T;
  c.save();c.globalAlpha=1-f;c.strokeStyle=e.type==='shock'?'#fff38c':'#b8f4ff';c.lineWidth=3*(1-f)+1;
  c.beginPath();c.ellipse(x,y,8+f*35,4+f*17,0,0,Math.PI*2);c.stroke();
  if(e.cells?.length){
   const xs=e.cells.map(v=>v[0]),ys=e.cells.map(v=>v[1]),left=Math.min(...xs)*T,top=Math.min(...ys)*T;
   const side=e.size*T;c.strokeStyle='#c8f5ff';c.lineWidth=2*(1-f)+1;
   c.strokeRect(left+side*f*.12,top+side*f*.12,side*(1-f*.24),side*(1-f*.24));
  }
  for(let i=0;i<10;i++){
   const a=i*Math.PI*2/10,r=7+f*(22+(i%3)*7),px=x+Math.cos(a)*r,py=y+Math.sin(a)*r*.65-Math.sin(f*Math.PI)*15;
   ellipse(c,px,py,3*(1-f)+1,4*(1-f)+1,i%2?'#6cdbff':'#d4faff');
  }
  c.restore();
 }
}
const groundLayer=document.createElement('canvas');groundLayer.width=WIDTH*T;groundLayer.height=HEIGHT*T;
c=groundLayer.getContext('2d');ground();c=fieldContext;
const sceneSnowLayer=document.createElement('canvas');sceneSnowLayer.width=1200;sceneSnowLayer.height=440;const sceneSnowCtx=sceneSnowLayer.getContext('2d');
const snowLayer=document.createElement('canvas');snowLayer.width=1200;snowLayer.height=440;const snowCtx=snowLayer.getContext('2d');let snowStep=-1;
let gardenRows=null;
function gardenLayers(){
 if(!gardenRows){
  gardenRows=[];
  for(let y=0;y<HEIGHT;y++){
   const row=document.createElement('canvas');row.width=WIDTH*T;row.height=T;
   const ctx=row.getContext('2d');
   for(let x=0;x<WIDTH;x++){
    const tile=gardenTile(x,y);
    if(tile==='tree')drawGardenTree(ctx,x,0,T);
    else if(tile==='block')drawGardenBlock(ctx,x,0,T);
    else if(tile==='christmas'||tile==='santa')drawFieldDecoration(ctx,tile,x,0,T);
   }
   gardenRows.push(row);
  }
 }
 return gardenRows.map((row,y)=>({depth:y+1,draw:()=>c.drawImage(row,0,y*T)}));
}
function render(dt){
 c.drawImage(groundLayer,0,0);
 for(const team of [0,1])drawCastle3D(c,castleArea(team),team,T,MAX_HP,MAX_HP);
 water();aimPreview();objects();
 const layers=[
  ...(game.map==='garden'?gardenLayers():[
   ...OBSTACLES.map(o=>({depth:o.y+o.h,draw:()=>drawObstacle(c,o,T)})),
   ...Array.from({length:HEIGHT},(_,row)=>({depth:row+1,draw:()=>drawGlacierRow(c,row,game.state==='ended'?DURATION:game.elapsed,T,reduced.matches)}))
  ]),
  ...game.players.filter(p=>p.hp>0).map(p=>({depth:visualPosition(p,game.elapsed).y+.68,draw:()=>guardian(p,dt)}))
 ];
 layers.sort((a,b)=>a.depth-b.depth).forEach(layer=>layer.draw());
 effects();
 drawArenaSanta(c,game.flight,game.elapsed,WIDTH*T,HEIGHT*T,reduced.matches);
 c.save();c.translate(0,-440);drawSceneSnowfall(c,anim,reduced.matches,1152,1112,'field');c.restore();
}
function scenery(){
 const canvas=sky.canvas;
 sky.setTransform(1,0,0,1,0,0);sky.clearRect(0,0,canvas.width,canvas.height);
 sky.setTransform(canvas.width/sceneUnits,0,0,canvas.height/440,0,0);
 const level=Math.floor(game.elapsed/DURATION*100);
 if(level!==snowStep){snowCtx.clearRect(0,0,1200,440);drawVillageAccumulation(snowCtx,level/100,1200,440,175);snowStep=level;}
 // Draw the two-house village once. Snowfall alone repeats across wide screens.
 const origin=(sceneUnits-1200)/2,first=Math.floor(-origin/1200),last=Math.ceil((sceneUnits-origin)/1200);
 drawVillageBackdrop(sky,villageImage,sceneUnits,anim,reduced.matches,villageLayout);
 // Snow advances over the village from the foreground to the mountain foot.
 sky.drawImage(snowLayer,0,0,sceneUnits,440);
 const ornamentWidth=Math.min(sceneUnits,1200);
 if(skyImage.complete&&skyImage.naturalWidth)sky.drawImage(skyImage,(sceneUnits-ornamentWidth)/2,0,ornamentWidth,ornamentWidth/10);
 sceneSnowCtx.clearRect(0,0,1200,440);drawSceneSnowfall(sceneSnowCtx,anim,reduced.matches,1200,1112,'sky');
 for(let i=first;i<last;i++){
  sky.save();sky.translate(origin+i*1200,0);
  if(Math.abs(i)%2){sky.translate(1200,0);sky.scale(-1,1);}
  sky.drawImage(sceneSnowLayer,0,0);sky.restore();
 }
}
const roster=[];
for(const [id,[name,english]] of GUARDIANS.entries()){
 const button=document.createElement('button');button.className='member'+(id>=6?' green':'');button.type='button';
 const portrait=document.createElement('span');portrait.className='portrait';portrait.style.backgroundPosition=(id%4)*100/3+'% '+Math.floor(id/4)*50+'%';
 const data=document.createElement('span');data.className='member-data';
 const title=document.createElement('b');title.textContent=name+' · '+english;
 const value=document.createElement('small');const bar=document.createElement('span');bar.className='health';const fill=document.createElement('i');bar.append(fill);
 data.append(title,value,bar);button.append(portrait,data);$(id<6?'blueRoster':'greenRoster').append(button);
 if(id<6)button.addEventListener('click',()=>{cancelCharge();game.select(id);});else button.disabled=true;
 roster.push({button,value,fill});
}
function updateUI(){
 if(game.state!=='running'&&charging)cancelCharge();
 const seconds=Math.ceil(Math.max(0,DURATION-game.elapsed));
 $('timer').textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
 const [a,b]=game.totals();$('blueTotal').textContent=Math.ceil(a);$('greenTotal').textContent=Math.ceil(b);
 const pct=Math.min(100,Math.floor(game.elapsed/DURATION*100));$('snowPercent').textContent=pct+'%';$('snowBar').style.width=pct+'%';
 $('status').textContent=({ready:'대기 중',running:'경기 중',paused:'일시 정지',ended:'경기 종료'})[game.state];
 $('pause').disabled=!['running','paused'].includes(game.state);$('pause').textContent=game.state==='paused'?'▶ 계속하기':'Ⅱ 일시 정지';
 const chosen=game.players[game.selected];$('selectedInfo').textContent='선택 · '+chosen.name+(chosen.ammo?' · 물풍선 보유':' · 물풍선 없음')+(chosen.charged?' ⚡':'');
 const buffs=[];
 if(chosen.speedUntil>game.elapsed)buffs.push('속도 +20%');
 if(chosen.fistUntil>game.elapsed)buffs.push((3+chosen.fistStacks)+'×'+(3+chosen.fistStacks));
 if(chosen.doubleUntil>game.elapsed)buffs.push('2회 투척');
 if(chosen.reverseUntil>game.elapsed)buffs.push('방향 반전');
 if(chosen.slowUntil>game.elapsed)buffs.push('속도 -30%');
 if(buffs.length)$('selectedInfo').textContent+=' · '+buffs.join(' / ');
 const canChoose=['ready','ended'].includes(game.state);
 $('arenaMap').disabled=!canChoose;$('arenaMap').value=game.map;
 for(const button of sizeButtons){
  button.disabled=!canChoose;button.setAttribute('aria-pressed',String(Number(button.dataset.teamSize)===game.teamSize));
 }
 $('sizeStatus').textContent='현재 '+game.teamSize+' vs '+game.teamSize+(canChoose?' · 시작 전에 선택하세요':' · 경기 중에는 변경할 수 없습니다');
 for(const team of [0,1]){
  const count=game.supplies.filter(s=>s.team===team).length;
  const seconds=Math.max(0,Math.ceil(game.nextSupply[team]-game.elapsed));
  $(team?'greenSupply':'blueSupply').textContent=(team?'그린 성 ←':'블루 성 →')+' · 물풍선 '+count+'개 · '+(count>=8?'오래된 물풍선 교체':seconds+'초 후 보급');
 }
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
function reset(){villageLayout=createVillageLayout();cancelCharge();game.reset();keys.clear();touch.clear();updateUI();}
function start(){if(sound)music.unlock();if(game.state==='ended')reset();if(game.state==='ready')game.start();else if(game.state==='paused')game.pause();music.sync(game.state,sound);updateUI();}
$('arenaMap').addEventListener('change',()=>{
 if(!game.setMap($('arenaMap').value))return;
 cancelCharge();keys.clear();touch.clear();
 c=groundLayer.getContext('2d');ground(game.map);c=fieldContext;updateUI();
});
for(const button of sizeButtons)button.addEventListener('click',()=>{
 if(game.setTeamSize(Number(button.dataset.teamSize))){cancelCharge();keys.clear();touch.clear();updateUI();}
});
$('start').onclick=start;$('reset').onclick=reset;$('pause').onclick=()=>{cancelCharge();game.pause();keys.clear();touch.clear();updateUI();};
$('sound').onclick=()=>{
 sound=!sound;if(sound)music.unlock();music.sync(game.state,sound);
 $('sound').textContent=sound?'♪ 사운드 끄기':'♪ 사운드 켜기';$('sound').setAttribute('aria-pressed',String(sound));
};
const dirs={ArrowUp:0,ArrowRight:1,ArrowDown:2,ArrowLeft:3};
function beginCharge(){
 if(charging||game.state!=='running')return;
 const p=game.players[game.selected];
 if(p.hp<=0||!p.ammo||p.throwCd>0||!game.throwTargets(p.id).length)return;
 charging={id:p.id,at:performance.now()};
}
function cancelCharge(){charging=null;}
function releaseCharge(){
 if(!charging)return;
 const {id}=charging,power=chargeAmount();charging=null;
 if(game.state==='running'&&id===game.selected)game.throwBall(id,power);
}
window.addEventListener('keydown',e=>{
 if(e.target instanceof HTMLElement&&['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName))return;
 if(e.code in dirs&&game.state==='running'){e.preventDefault();keys.add(e.code);}
 if(e.code==='Space'&&game.state==='running'){e.preventDefault();if(!e.repeat)beginCharge();}
 if(!e.repeat&&/^Digit[1-6]$/.test(e.code)){cancelCharge();game.select(Number(e.code.slice(-1))-1);}
 if(!e.repeat&&e.code==='KeyP'&&['running','paused'].includes(game.state)){cancelCharge();game.pause();keys.clear();updateUI();}
});
window.addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='Space'&&charging){e.preventDefault();releaseCharge();}});
window.addEventListener('blur',()=>{cancelCharge();keys.clear();touch.clear();if(game.state==='running'){game.pause();updateUI();}});
document.querySelectorAll('[data-dir]').forEach(btn=>{
 const d=Number(btn.dataset.dir);
 btn.onpointerdown=e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);touch.add(d);};
 btn.onpointerup=btn.onpointercancel=()=>touch.delete(d);
});
const touchThrow=$('touchKick');
touchThrow.onpointerdown=e=>{e.preventDefault();touchThrow.setPointerCapture(e.pointerId);beginCharge();};
touchThrow.onpointerup=e=>{e.preventDefault();releaseCharge();};
touchThrow.onpointercancel=cancelCharge;
$('rosterToggle').onclick=()=>{const panel=$('rosterPanel');panel.hidden=!panel.hidden;$('rosterToggle').setAttribute('aria-expanded',String(!panel.hidden));};
$('rosterClose').onclick=()=>{$('rosterPanel').hidden=true;$('rosterToggle').setAttribute('aria-expanded','false');};
$('helpOpen').onclick=()=>{cancelCharge();if(game.state==='running'){game.pause();keys.clear();updateUI();}$('helpDialog').showModal();};
$('helpClose').onclick=()=>$('helpDialog').close();
function resizeField(){
 const rect=field.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1);
 const w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));
 const sceneCanvas=sky.canvas,sceneRect=sceneCanvas.getBoundingClientRect();
 const sw=Math.max(1,Math.round(sceneRect.width*dpr)),sh=Math.max(1,Math.round(sceneRect.height*dpr));
 if(sceneCanvas.width!==sw||sceneCanvas.height!==sh){sceneCanvas.width=sw;sceneCanvas.height=sh;}
 sceneUnits=sw/sh*440;
 if(field.width!==w||field.height!==h){field.width=w;field.height=h;}
 scaleX=field.width/(WIDTH*T);scaleY=field.height/(HEIGHT*T);
}
if(typeof ResizeObserver!=='undefined')new ResizeObserver(resizeField).observe(field);
window.addEventListener('resize',resizeField);
resizeField();
function frame(now){
 const dt=last?Math.min(.05,(now-last)/1000):0;last=now;anim+=dt;
 music.sync(game.state,sound);
 if(game.state==='running'){
  const dir=[...keys].filter(k=>k in dirs).map(k=>dirs[k]).at(-1)??[...touch].at(-1);
  game.step(dt,{dir});
  if(game.players[game.selected].hp<=0){const next=game.players.find(p=>p.team===0&&p.hp>0);if(next){cancelCharge();game.select(next.id);}}
 }
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,field.width,field.height);
 c.setTransform(scaleX,0,0,scaleY,0,0);updatePower();
 // Field snow uses the same scene coordinates as the sky.
 render(dt);
 scenery();uiClock+=dt;if(uiClock>=.12){updateUI();uiClock=0;}requestAnimationFrame(frame);
}
document.addEventListener?.('visibilitychange',()=>music.sync(game.state,sound));
updateUI();requestAnimationFrame(frame);
