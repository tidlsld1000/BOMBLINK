import {drawReferenceSideSnow,selectedHealthState} from './arena-finish-v058.mjs';
import {guardianMotion,spriteFrame,paintMotionFrame,drawCrescent} from './arena-motion-v057.mjs';
import {PLAYER_MOTION_BOUNDS} from './arena-assets-v057.mjs';
import {PLAYER_ART_SCALE,PICKUP_ART_SCALE,SANTA_ART_SCALE,REFERENCE_SNOW_FINAL_SURFACE} from './water-visual-style.mjs?v=058';
import {REF_WIDTH,REF_HEIGHT,REF_PLAYER_BOUNDS,referencePoint,referenceFit,projectReferenceSurface,drawReferenceSprite,softShadow,teamBalloon,drawReferenceMonster,drawReferenceWater} from './reference-arena.mjs?v=057';
import {drawGlacierFrame} from './glacier-frame.mjs?v=054';
import {speakShock} from './shock-voice.mjs';
import {projectPoint,drawProjectedSurface,withProjectedAnchor} from './arena-perspective.mjs';
import {ZodiacGame,GUARDIANS,WIDTH,HEIGHT,MAX_HP,DURATION,ELECTRIC_LIFE,flightPoint,SANTA_DURATION,wall,gardenTile,castleArea,castleTile,teamThrowDirection,chargePower,targetForPower,key,visualPosition} from './zodiac-engine.mjs?v=057';
import {createWaterTexture,drawWaterSurface} from './water-surface.mjs?v=056';
import {drawArenaSanta,drawSupplyItem,drawBalloon,actionPhase,poseTransform,drawThrowGesture} from './zodiac-animation.mjs?v=058';
import {OBSTACLES,drawObstacle,drawGlacierRow,drawFieldDecoration} from './glacier-arena.mjs?v=052';
import {drawVillageBackdrop,createVillageLayout} from './village-scene.mjs?v=044';
import {drawCastle3D} from './castle.mjs?v=052';
import {drawVillageAccumulation,drawSceneSnowfall,drawShootingStar,drawSantaSleigh} from './winter.mjs?v=058';
import {drawGardenBlock,drawGardenTree} from './garden-arena.mjs';
import {createWinterMusic} from './winter-groove.mjs';
const $=id=>document.getElementById(id);
const game=new ZodiacGame(),field=$('field'),fieldContext=field.getContext('2d'),sky=$('villageSnow').getContext('2d');
let c=fieldContext;
const villageImage=document.querySelector('.scene img'),skyImage=document.querySelector('.scene .sky');
let sceneUnits=1200,villageLayout=createVillageLayout();
const FIELD_PAD_X=105,FIELD_PAD_TOP=145,FIELD_PAD_BOTTOM=30;
const T=48,PLAYER_DISPLAY_SCALE=2*PLAYER_ART_SCALE,atlas=new Image();atlas.src='zodiac-guardians.webp';
const iceFloor=new Image();iceFloor.src='ice-floor-v053.png';
const winterAtlas=new Image();winterAtlas.src='winter-characters.png';
const winterMonsters=new Image();winterMonsters.src='winter-monsters-v050.png';
const extraMonsters=new Image();extraMonsters.src='winter-monsters-extra-v057.png';
const playerMotionAtlas=new Image();playerMotionAtlas.src='winter-player-motion-v057.png';
const winterVillage=new Image();winterVillage.src='winter-village-v049.png';
const referenceArena=new Image();referenceArena.src='winter-reference-arena-v057.png';
const frontWallDecor=new Image();frontWallDecor.src='winter-front-wall-v058.png';
const referenceFloor=new Image();referenceFloor.src='winter-reference-floor.png';
const referenceCrater=new Image();referenceCrater.src='winter-reference-crater.png';
const referenceSnow=document.createElement('canvas');referenceSnow.width=REF_WIDTH;referenceSnow.height=310;
const referenceSideSnow=document.createElement('canvas');referenceSideSnow.width=REF_WIDTH;referenceSideSnow.height=REF_HEIGHT;
let referenceSnowStep=-1,previousHealth=null;
const winterCastles=['castle-winter-blue.png','castle-winter-green.png'].map(src=>{const image=new Image();image.src=src;return image;});
const winterName=p=>(p.team?['호랑이','양']:['소','토끼'])[p.id%6%2];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const keys=new Set(),touch=new Set(),music=createWinterMusic();
const sizeButtons=[...document.querySelectorAll('[data-team-size]')];
let sound=true,last=0,anim=0,previousState='',uiClock=0,charging=null,lastShockSpeech=-10;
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
 else {g.addColorStop(0,'#98d4ec');g.addColorStop(1,'#5ba7d5');}
 c.fillStyle=g;c.fillRect(0,0,w,h);
 if(map==='glacier'&&iceFloor.complete&&iceFloor.naturalWidth){
  c.drawImage(iceFloor,0,0,w,h);
  const light=c.createLinearGradient(0,0,0,h);light.addColorStop(0,'#e9faff29');light.addColorStop(1,'#226ba92a');
  c.fillStyle=light;c.fillRect(0,0,w,h);
 }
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
 const target=targetForPower(targets,power);
 $('powerFill').style.width=power*100+'%';$('powerNeedle').style.left=power*100+'%';
 $('powerTrack').setAttribute('aria-valuenow',String(Math.round(power*100)));
 $('powerText').textContent=charging&&target?'놓으면 '+target.distance+'칸':targets.length?'누르고 원하는 거리에 떼기':'투척 가능한 상대 진영 없음';
}
function aimPreview(){
 if(!charging||game.state!=='running')return;
 const targets=game.throwTargets(charging.id),target=targetForPower(targets,chargeAmount());
 if(!target)return;
 let x=(target.x+.5)*T,y=(target.y+.5)*T;
 if(game.map==='glacier')({x,y}=projectPoint(x,y,WIDTH*T,HEIGHT*T));
 // The triangle tip points to the exact cell center used by throwBall.
 c.save();c.shadowColor='#ffdc53';c.shadowBlur=12;
 polygon(c,[[x-12,y-25],[x+12,y-25],[x,y]],'#fff06b');
 c.strokeStyle='#8c4f14';c.lineWidth=2;c.stroke();c.restore();
}

function guardian(p,t){
 const pos=visualPosition(p,game.elapsed);
 const x=(pos.x+.5)*T,y=(pos.y+.68)*T;
 c.save();c.translate(x,y);c.scale(scaleY/scaleX,1);c.translate(-x,-y);
 // Enlarge the artwork around the feet while retaining the grid collision size.
 c.save();c.translate(x,y);c.scale(PLAYER_DISPLAY_SCALE,PLAYER_DISPLAY_SCALE);c.translate(-x,-y);
 ellipse(c,x,y+8,23,7,'#283f6070');
 c.strokeStyle=p.team?'#148a54':'#1686d0';c.lineWidth=3;c.beginPath();c.ellipse(x,y+7,22,7,0,0,Math.PI*2);c.stroke();
 if(p.id===game.selected){c.strokeStyle='#f5a92a';c.lineWidth=3;c.beginPath();c.ellipse(x,y+7,25,9,0,0,Math.PI*2);c.stroke();}
 const phase=actionPhase(game.actions,p.id,game.elapsed);
 const shocked=game.water.get(key(p.x,p.y))?.electric;
 const pose=guardianMotion(p,game.elapsed,!!shocked,reduced.matches);
 const bob=-pose.bob*.43,shake=pose.shake*.6;
 if(game.map==='glacier'&&winterAtlas.complete&&winterAtlas.naturalWidth){
  const cw=winterAtlas.naturalWidth/4,ch=winterAtlas.naturalHeight,idx=(p.team?2:0)+(p.id%6%2);
  c.save();c.translate(x+shake,y+5+bob);poseTransform(c,p.id,phase);
  c.drawImage(winterAtlas,idx*cw,0,cw,ch,-37,-71,74,76);c.restore();
 }else if(atlas.complete&&atlas.naturalWidth){
  const cw=atlas.naturalWidth/4,ch=atlas.naturalHeight/3;
  c.save();c.translate(x+shake,y+5+bob);c.rotate(pose.angle);c.scale(pose.sx,pose.sy);poseTransform(c,p.id,phase);if(p.team)c.scale(-1,1);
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
 const barY=y-69*PLAYER_DISPLAY_SCALE;
 rounded(c,x-40,barY,80,10,4,'#48252c');
 if(p.hp>0)rounded(c,x-38,barY+2,76*Math.min(1,p.hp/MAX_HP),6,3,'#f04444');
 // Six dividers produce seven equal 100-HP segments.
 c.strokeStyle='#361d2a';c.lineWidth=1;
 for(let i=1;i<7;i++){const tick=x-38+76*i/7;c.beginPath();c.moveTo(tick,barY+1);c.lineTo(tick,barY+9);c.stroke();}

 if(p.id===game.selected){
  polygon(c,[[x-10,barY-27],[x+10,barY-27],[x,barY-11]],'#ffdc4e');
  c.strokeStyle='#754414';c.lineWidth=2;c.stroke();
 }
 if(shocked){
  rounded(c,x+26,y-106,106,28,9,'#fffdf5ee');
  c.fillStyle='#9c251e';c.font='bold 13px sans-serif';c.textAlign='center';c.textBaseline='middle';
  c.fillText('앗따거!',x+79,y-92);
 }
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
  const x=originX+(targetX-originX)*progress,y=9*T+(targetY-9*T)*progress-Math.sin(progress*Math.PI)*48;
  // Team rings remain visible underneath the enlarged balloon.
  c.strokeStyle=supply.team?'#2f9164':'#2379af';c.lineWidth=3;
  c.beginPath();c.ellipse(targetX,targetY+16,21*PICKUP_ART_SCALE,7*PICKUP_ART_SCALE,0,0,Math.PI*2);c.stroke();
  drawBalloon(c,x,y,false,PICKUP_ART_SCALE);
 }
 for(const l of game.lightning){
  const x=(l.x+.5)*T,y=(l.y+.5)*T;
  c.save();c.translate(x,y);c.scale(2*PICKUP_ART_SCALE,2*PICKUP_ART_SCALE);c.shadowBlur=6;c.shadowColor='#ffe55a';ellipse(c,0,0,17,17,'#e8ad37');bolt(c,0,0,13,'#fff8ad');c.restore();
 }
 for(const s of game.shots){
  const fraction=Math.min(1,s.steps/Math.max(1,s.distance));
  const x=(s.x+.5+s.dx*s.clock/.065)*T,y=(s.y+.5)*T-10-Math.sin(fraction*Math.PI)*32;
  if(s.lightningOnly){c.save();c.shadowColor='#fff176';c.shadowBlur=12;bolt(c,x,y,16,'#ffeb66');c.restore();}
  else drawBalloon(c,x,y,s.charge);
 }
}
function effects(){
 for(const e of game.events){
  if(e.type==='cannon'){
   const f=Math.min(1,Math.max(0,(game.elapsed-e.at)/.8)),start=(e.team?22:2)*T,end=(e.team?4:20)*T;
   const x=start+(end-start)*f,y=9*T-Math.sin(Math.PI*f)*80;
   c.save();c.shadowColor='#ffc34e';c.shadowBlur=18;ellipse(c,x,y,14,14,'#ffa322');ellipse(c,x,y,7,7,'#fff1a2');c.restore();continue;
  }
  if(e.type==='cannonHit'||e.type==='item'){
   const f=(game.elapsed-e.at)/.8;if(f>=1)continue;
   c.save();c.globalAlpha=1-f;c.strokeStyle=e.type==='cannonHit'?'#ff8856':'#ffe091';c.lineWidth=3;
   c.beginPath();c.ellipse((e.x+.5)*T,(e.y+.5)*T,8+f*26,4+f*14,0,0,Math.PI*2);c.stroke();c.restore();continue;
  }
  if(!['splash','shock'].includes(e.type))continue;
  const age=game.elapsed-e.at,duration=.75;if(age>duration)continue;
  const f=age/duration,x=(e.x+.5)*T,y=(e.y+.5)*T;
  c.save();c.globalAlpha=1-f;c.strokeStyle=e.type==='shock'?'#fff38c':'#b8f4ff';c.lineWidth=3*(1-f)+1;
  c.beginPath();c.ellipse(x,y,8+f*35,4+f*17,0,0,Math.PI*2);c.stroke();
  if(e.cells?.length){
   const xs=e.cells.map(v=>v[0]),ys=e.cells.map(v=>v[1]),left=Math.min(...xs)*T,top=Math.min(...ys)*T;
   const w=e.size*T,h=(e.height??e.size)*T;c.strokeStyle=e.type==='shock'?'#ffe55a':'#c8f5ff';c.lineWidth=2*(1-f)+1;
   c.strokeRect(left+w*f*.12,top+h*f*.12,w*(1-f*.24),h*(1-f*.24));
  }
  for(let i=0;i<10;i++){
   const a=i*Math.PI*2/10,r=7+f*(22+(i%3)*7),px=x+Math.cos(a)*r,py=y+Math.sin(a)*r*.65-Math.sin(f*Math.PI)*15;
   ellipse(c,px,py,3*(1-f)+1,4*(1-f)+1,e.type==='shock'?(i%2?'#ffc82e':'#fff7ad'):(i%2?'#6cdbff':'#d4faff'));
  }
  c.restore();
 }
}
const groundLayer=document.createElement('canvas');groundLayer.width=WIDTH*T;groundLayer.height=HEIGHT*T;
c=groundLayer.getContext('2d');ground();c=fieldContext;
iceFloor.onload=()=>{if(game.map==='glacier'){c=groundLayer.getContext('2d');ground('glacier');c=fieldContext;}};
const sceneSnowLayer=document.createElement('canvas');sceneSnowLayer.width=1200;sceneSnowLayer.height=440;const sceneSnowCtx=sceneSnowLayer.getContext('2d');
const snowLayer=document.createElement('canvas');snowLayer.width=1200;snowLayer.height=440;const snowCtx=snowLayer.getContext('2d');let snowStep=-1;
const surfaceLayer=document.createElement('canvas');surfaceLayer.width=WIDTH*T;surfaceLayer.height=HEIGHT*T;
const surfaceCtx=surfaceLayer.getContext('2d');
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
function winterCastle(team){
 const image=winterCastles[team],area=castleArea(team),x=area.x*T,y=area.y*T;
 if(!image.complete||!image.naturalWidth){drawCastle3D(c,area,team,T,0,0);return;}
 const w=5*T,h=5.1*T,center=(area.x+area.w/2)*T;
 c.drawImage(image,center-w/2,y+area.h*T-h,w,h);
}
function drawMonster(){
 const m=game.monster;if(!m)return;
 const age=game.elapsed-m.start,{x,y}=projectPoint(11.5*T,9*T,WIDTH*T,HEIGHT*T);
 const grow=Math.max(0,Math.min(1,age/2)),burst=age>=4;
 c.save();c.translate(x,y);c.scale(scaleY/scaleX,1);
 if(!burst&&winterMonsters.complete&&winterMonsters.naturalWidth){
  const sheet=m.kind>=5&&extraMonsters.complete&&extraMonsters.naturalWidth?extraMonsters:winterMonsters;
  const id=sheet===extraMonsters?m.kind-5:m.kind%5,cw=sheet.naturalWidth/(sheet===extraMonsters?4:5),ch=sheet.naturalHeight;
  const dance=age>=2&&!reduced.matches?Math.sin((age-2)*13)*.12:0;
  c.save();c.rotate(dance);c.scale(grow,grow);
  // Five times the original sprite: 5/6 of its previous size.
  c.shadowColor='#294f7899';c.shadowBlur=22;c.shadowOffsetY=12;
  c.drawImage(sheet,id*cw,0,cw,ch,-330,-320,660,640);c.restore();
 }
 if(burst){
  const f=Math.min(1,(age-4)/.7);c.globalAlpha=1-f;
  for(let i=0;i<12;i++){
   const angle=i*Math.PI/6,r=40+f*230;
   ellipse(c,Math.cos(angle)*r,Math.sin(angle)*r,12*(1-f)+3,12*(1-f)+3,i%2?'#fff3aa':'#d6f7ff');
  }
  rounded(c,-62,-72,124,65,20,'#fffdf8');c.fillStyle='#d62f3d';c.font='bold 36px sans-serif';
  c.textAlign='center';c.textBaseline='middle';c.fillText('펑!',0,-40);
 }
 const [blue,green]=game.totals();
 rounded(c,-112,-340,224,36,9,'#122d4aee');
 c.fillStyle='#d6f6ff';c.font='bold 16px sans-serif';c.textAlign='center';c.textBaseline='middle';
 c.fillText('중간 체력  '+Math.ceil(blue)+' : '+Math.ceil(green),0,-322);
 c.restore();
}

function referencePlayer(p,dt){
 const pos=visualPosition(p,game.elapsed),q=referencePoint(pos.x+.5,pos.y+.75);
 const x=q.x,y=q.y,h=(game.teamSize>=5?140:game.teamSize>=3?153:182)*q.scale*PLAYER_ART_SCALE;
 const phase=actionPhase(game.actions,p.id,game.elapsed),shocked=game.water.get(key(p.x,p.y))?.electric;
 const pose=guardianMotion(p,game.elapsed,!!shocked,reduced.matches);
 softShadow(c,x,y+2,h*.43,h*.10,.45);
 const idx=(p.team?2:0)+(p.id%6%2);
 const frame=pose.row>=0?spriteFrame(playerMotionAtlas,PLAYER_MOTION_BOUNDS,4,3,idx,pose.row):null;
 const throwAngle=phase===null||shocked?0:Math.sin(phase*Math.PI)*.13*(p.team?-1:1);
 if(!paintMotionFrame(c,frame,x,y,h,{...pose,angle:pose.angle+throwAngle})){
  if(winterAtlas.complete&&winterAtlas.naturalWidth)
   drawReferenceSprite(c,winterAtlas,REF_PLAYER_BOUNDS,4,idx,x+pose.shake,y-pose.bob,h,pose.angle+throwAngle);
  else ellipse(c,x,y-h*.35,h*.31,h*.35,p.team?'#4aaf55':'#287bda');
 }
 if(p.ammo)teamBalloon(c,x+(p.team?-1:1)*h*.42,y-h*.43,14*q.scale,p.team,false);
 if(p.charged){c.save();c.shadowColor='#fff5a0';c.shadowBlur=10;bolt(c,x+h*.36,y-h*.72,13,'#ffde59');c.restore();}
 const barW=61*q.scale,barY=y-h-10-pose.bob;
 rounded(c,x-barW/2,barY,barW,9,4,'#362433');rounded(c,x-barW/2+1.5,barY+1.5,(barW-3)*Math.max(0,p.hp/MAX_HP),6,2,p.team?'#e95360':'#ee515b');
 c.strokeStyle='#412b35';c.lineWidth=1.2;
 for(let i=1;i<7;i++){const tx=x-barW/2+barW*i/7;c.beginPath();c.moveTo(tx,barY);c.lineTo(tx,barY+9);c.stroke();}
 if(p.id===game.selected){
  c.save();c.shadowColor='#f6b53c';c.shadowBlur=7;polygon(c,[[x-12,barY-25],[x+12,barY-25],[x,barY-7]],'#ffe171');c.strokeStyle='#8f5219';c.lineWidth=2;c.stroke();c.restore();
 }
 if(shocked){
  const sx0=x+pose.shake,sy0=y-pose.bob;
  c.save();c.strokeStyle='#fff9c5';c.lineWidth=3;c.shadowColor='#ffca18';c.shadowBlur=13;
  for(let k=0;k<5;k++){const sx=sx0+h*(k/4-.5),sy=sy0-h*.18-((game.elapsed*55+k*19)%Math.max(1,h*.61));c.beginPath();c.moveTo(sx,sy);c.lineTo(sx+8,sy-10);c.lineTo(sx+2,sy-14);c.lineTo(sx+12,sy-24);c.stroke();}c.restore();
  const bx=Math.max(5,Math.min(REF_WIDTH-114,x+15)),by=y-h*.82-pose.bob;
  rounded(c,bx,by,108,29,10,'#fffdf4f6');c.strokeStyle='#f2ba31';c.lineWidth=2;c.stroke();
  polygon(c,[[bx+10,by+26],[bx+2,by+36],[bx+25,by+28]],'#fffdf4');
  c.fillStyle='#9c251e';c.font='bold 16px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText('앗따거!',bx+54,by+15);
 }
}
function referenceObjects(){
 for(const item of game.items){
  const f=Math.min(1,Math.max(0,(game.elapsed-item.at)/.8)),target=referencePoint(item.x+.5,item.y+.5);
  let x=target.x,y=target.y;
  if(item.from&&f<1){
   const origin=referencePoint(item.from.x,item.from.y+.5),sy=origin.y-item.from.z*70;
   x=origin.x+(x-origin.x)*f;y=sy+(y-sy)*f*f-Math.sin(f*Math.PI)*45;
  }
  softShadow(c,target.x,target.y+8,19*PICKUP_ART_SCALE,5*PICKUP_ART_SCALE,.32);
  c.save();c.translate(x,y);c.scale(.75,.75);drawSupplyItem(c,item,0,0,anim);c.restore();
 }
 for(const supply of game.supplies){
  const target=referencePoint(supply.x+.5,supply.y+.5),f=game.state==='ready'?1:Math.min(1,(game.elapsed-supply.at)/.6);
  const origin=referencePoint(supply.team?22.5:1.5,9.5);
  const x=origin.x+(target.x-origin.x)*f,y=origin.y+(target.y-origin.y)*f-Math.sin(f*Math.PI)*48;
  softShadow(c,target.x,target.y+8,25*target.scale*PICKUP_ART_SCALE,7*target.scale*PICKUP_ART_SCALE,.40);
  teamBalloon(c,x,y,19*target.scale*PICKUP_ART_SCALE,supply.team,false);
 }
 for(const l of game.lightning){
  const q=referencePoint(l.x+.5,l.y+.5);
  softShadow(c,q.x,q.y+5,18*PICKUP_ART_SCALE,5*PICKUP_ART_SCALE,.35);c.save();c.shadowColor='#ffeb70';c.shadowBlur=11;ellipse(c,q.x,q.y,16*q.scale*PICKUP_ART_SCALE,16*q.scale*PICKUP_ART_SCALE,'#efb732');bolt(c,q.x,q.y,14*q.scale*PICKUP_ART_SCALE,'#fff6ad');c.restore();
 }
 for(const s of game.shots){
  const f=Math.min(1,s.steps/Math.max(1,s.distance)),q=referencePoint(s.x+.5+s.dx*s.clock/.065,s.y+.5);
  const y=q.y-16-Math.sin(f*Math.PI)*44;
  if(s.lightningOnly){c.save();c.shadowColor='#fff176';c.shadowBlur=13;bolt(c,q.x,y,16,'#ffeb76');c.restore();}
  else teamBalloon(c,q.x,y,18*q.scale,s.team,s.charge);
 }
}
function renderReference(dt){
 const fit=referenceFit(field.width,field.height);
 c=fieldContext;c.setTransform(fit.scale,0,0,fit.scale,fit.x,fit.y);
 c.drawImage(referenceArena,0,0,REF_WIDTH,REF_HEIGHT);
 // The decorative front wall is artwork only, never a collision object.
 if(frontWallDecor.complete&&frontWallDecor.naturalWidth){
  const cut=830,sy=frontWallDecor.naturalHeight*cut/REF_HEIGHT;
  c.drawImage(frontWallDecor,0,sy,frontWallDecor.naturalWidth,frontWallDecor.naturalHeight-sy,0,cut,REF_WIDTH,REF_HEIGHT-cut);
 }
 drawCrescent(c,1075,41,26);
 // The illustrated divider progressively melts into a matching clean ice lane.
 const strength=Math.max(0,1-game.elapsed/DURATION);
 if(referenceFloor.complete&&referenceFloor.naturalWidth&&strength<1){
  c.save();c.beginPath();c.rect(775,302,126,545);c.clip();c.globalAlpha=1-strength;c.drawImage(referenceFloor,0,0,REF_WIDTH,REF_HEIGHT);c.restore();
 }
 const level=Math.floor(game.elapsed/DURATION*100);
 if(level!==referenceSnowStep){
  const sc=referenceSnow.getContext('2d');sc.clearRect(0,0,REF_WIDTH,310);
  drawVillageAccumulation(sc,level/100,REF_WIDTH,310,REFERENCE_SNOW_FINAL_SURFACE,true);
  const side=referenceSideSnow.getContext('2d');side.clearRect(0,0,REF_WIDTH,REF_HEIGHT);
  drawReferenceSideSnow(side,level/100,REF_WIDTH,REF_HEIGHT);referenceSnowStep=level;
 }
 c.save();c.globalAlpha=1;c.drawImage(referenceSnow,0,0);c.drawImage(referenceSideSnow,0,0);c.restore();
 drawShootingStar(c,anim,REF_WIDTH,reduced.matches);
 c=surfaceCtx;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,WIDTH*T,HEIGHT*T);effects();
 c=fieldContext;drawReferenceWater(c,game.water,anim,reduced.matches);projectReferenceSurface(c,surfaceLayer,T);referenceObjects();
 const actors=game.players.filter(p=>p.hp>0).sort((a,b)=>visualPosition(a,game.elapsed).y-visualPosition(b,game.elapsed).y);
 if(game.monster){
  const row=game.monster.row??game.monsterRow??9;
  const behind=actors.filter(p=>visualPosition(p,game.elapsed).y<row),front=actors.filter(p=>!behind.includes(p));
  behind.forEach(p=>referencePlayer(p,dt));
  drawReferenceMonster(c,{monster:game.monster,elapsed:game.elapsed,atlas:winterMonsters,extraAtlas:extraMonsters,crater:referenceCrater,totals:game.totals(),row,reduced:reduced.matches});
  // A player behind the decorative monster remains visible as a translucent silhouette.
  if(game.elapsed-game.monster.start<4){
   const anchor=referencePoint(11.5,row+.5),age=game.elapsed-game.monster.start;
   for(const p of behind){const pos=visualPosition(p,game.elapsed),q=referencePoint(pos.x+.5,pos.y+.75),grow=Math.min(1,age/2);
    if(Math.abs(q.x-anchor.x)<215*grow+28&&q.y>anchor.y-400*grow){c.save();c.globalAlpha=.48;referencePlayer(p,dt);c.restore();}
   }
  }
  front.forEach(p=>referencePlayer(p,dt));
 }else actors.forEach(p=>referencePlayer(p,dt));
 if(charging&&game.state==='running'){
  const target=targetForPower(game.throwTargets(charging.id),chargeAmount());
  if(target){const q=referencePoint(target.x+.5,target.y+.5);c.save();c.shadowColor='#ffe363';c.shadowBlur=11;polygon(c,[[q.x-13,q.y-28],[q.x+13,q.y-28],[q.x,q.y]],'#fff06b');c.strokeStyle='#8c4f14';c.lineWidth=2;c.stroke();c.restore();}
 }
 if(game.flight){
  const f=Math.min(1,Math.max(0,(game.elapsed-game.flight.start)/SANTA_DURATION)),p=flightPoint(game.flight,f),q=referencePoint(p.x,p.y);
  c.save();c.translate(q.x,q.y-p.z*80);c.scale(game.flight.direction*q.scale*SANTA_ART_SCALE,q.scale*SANTA_ART_SCALE);drawSantaSleigh(c,reduced.matches?0:game.elapsed*9);c.restore();
 }
 c.save();c.scale(REF_WIDTH/1200,REF_HEIGHT/1112);drawSceneSnowfall(c,anim,reduced.matches,1200,1112,'sky');c.translate(0,-440);drawSceneSnowfall(c,anim,reduced.matches,1200,1112,'field');c.restore();
}

function render(dt){
 if(game.map==='glacier'&&referenceArena.complete&&referenceArena.naturalWidth){renderReference(dt);return;}
 const w=WIDTH*T,h=HEIGHT*T;
 if(game.map==='glacier'){
  // Render floor-level effects together, then project them as one surface.
  c=surfaceCtx;c.clearRect(0,0,w,h);c.drawImage(groundLayer,0,0);water();objects();effects();
  c=fieldContext;drawProjectedSurface(c,surfaceLayer,w,h);
  drawGlacierFrame(c,w,h,T);
  const sceneryLayers=[
   ...[0,1].map(team=>({depth:castleArea(team).y+castleArea(team).h, x:(castleArea(team).x+1)*T,draw:()=>winterCastle(team)})),
   ...OBSTACLES.map(o=>({depth:o.y+o.h,x:(o.x+o.w/2)*T,draw:()=>drawObstacle(c,o,T)})),
   ...Array.from({length:HEIGHT},(_,row)=>({depth:row+1,x:11.5*T,draw:()=>drawGlacierRow(c,row,game.state==='ended'?DURATION:game.elapsed,T,reduced.matches)}))
  ];
  sceneryLayers.sort((a,b)=>a.depth-b.depth).forEach(layer=>withProjectedAnchor(c,layer.x,layer.depth*T,w,h,layer.draw));
  // The monster is an independent visual effect, in front of the wall and behind players.
  if(game.monster){
   const p=projectPoint(11.5*T,9*T,w,h);c.save();c.globalAlpha=.3;
   ellipse(c,p.x,p.y+75,100,28,'#204e7a');c.restore();drawMonster();
  }
  const players=game.players.filter(p=>p.hp>0).map(p=>{const pos=visualPosition(p,game.elapsed);return {depth:pos.y+.68,x:(pos.x+.5)*T,draw:()=>guardian(p,dt)};});
  players.sort((a,b)=>a.depth-b.depth).forEach(layer=>withProjectedAnchor(c,layer.x,layer.depth*T,w,h,layer.draw));
 }else{
  c.drawImage(groundLayer,0,0);
  for(const team of [0,1])drawCastle3D(c,castleArea(team),team,T,0,0);
  water();objects();
  const layers=[...gardenLayers(),...game.players.filter(p=>p.hp>0).map(p=>({depth:visualPosition(p,game.elapsed).y+.68,draw:()=>guardian(p,dt)}))];
  layers.sort((a,b)=>a.depth-b.depth).forEach(layer=>layer.draw());effects();
 }
 aimPreview();
 drawArenaSanta(c,game.flight,game.elapsed,w,h,reduced.matches);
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
 if(game.map==='glacier'&&winterVillage.complete&&winterVillage.naturalWidth){
  sky.drawImage(winterVillage,0,0,winterVillage.naturalWidth,winterVillage.naturalHeight,0,0,sceneUnits,440);
 }else drawVillageBackdrop(sky,villageImage,sceneUnits,anim,reduced.matches,villageLayout);
 if(game.map==='glacier')drawShootingStar(sky,anim,sceneUnits,reduced.matches);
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
 roster.push({button,value,fill,title,portrait});
}
function updateUI(){
 if(game.state!=='running'&&charging)cancelCharge();
 const seconds=Math.ceil(Math.max(0,DURATION-game.elapsed));
 $('timer').textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
 const [a,b]=game.totals();$('blueTotal').textContent=Math.ceil(a);$('greenTotal').textContent=Math.ceil(b);
 const pct=Math.min(100,Math.floor(game.elapsed/DURATION*100));$('snowPercent').textContent=pct+'%';$('snowBar').style.width=pct+'%';
 $('status').textContent=({ready:'대기 중',running:'경기 중',paused:'일시 정지',ended:'경기 종료'})[game.state];
 $('pause').disabled=!['running','paused'].includes(game.state);$('pause').textContent=game.state==='paused'?'▶ 계속하기':'Ⅱ 일시 정지';
 const chosen=game.players[game.selected];$('selectedInfo').textContent='선택 · '+(game.map==='glacier'?winterName(chosen):chosen.name)+(chosen.ammo?' · 물풍선 보유':'')+(chosen.charged?' · 번개 발사 가능 ⚡':chosen.ammo?'':' · 발사체 없음');
 const health=selectedHealthState(chosen,game.state,previousHealth);previousHealth=health;
 $('myHpName').textContent=game.map==='glacier'?winterName(chosen):chosen.name;
 $('myHpValue').textContent=health.display+' / '+MAX_HP;
 $('myHpTrack').setAttribute('aria-valuenow',String(health.display));
 $('myHpFill').style.width=health.percent+'%';
 $('myHpPanel').classList.toggle('critical',health.critical);
 $('myHpWarning').hidden=!health.critical;
 $('arenaField').classList.toggle('hp-critical',health.critical);
 if(health.trigger)$('arenaField').classList.toggle('hp-shake',true);
 if(!health.critical||game.state!=='running')$('arenaField').classList.toggle('hp-shake',false);
 const buffs=[];
 if(chosen.speedUntil>game.elapsed)buffs.push('속도 +30%');
 if(chosen.fistUntil>game.elapsed)buffs.push(Math.min(7,3+chosen.fistStacks)+'×'+(Math.min(7,3+chosen.fistStacks)+1));
 if(chosen.doubleUntil>game.elapsed)buffs.push('3회 투척');
 if(chosen.reverseUntil>game.elapsed)buffs.push('방향 반전');
 if(chosen.slowUntil>game.elapsed)buffs.push('속도 -40%');
 if(buffs.length)$('selectedInfo').textContent+=' · '+buffs.join(' / ');
 const canChoose=['ready','ended'].includes(game.state);
 document.body.classList.toggle('reference-glacier',game.map==='glacier');
 $('monsterPosition').disabled=!canChoose||game.map!=='glacier';$('monsterPosition').value=String(game.monsterRow);
 $('hudSnow').textContent=pct+'%';

 $('arenaMap').disabled=!canChoose;$('arenaMap').value=game.map;
 for(const button of sizeButtons){
  button.disabled=!canChoose;button.setAttribute('aria-pressed',String(Number(button.dataset.teamSize)===game.teamSize));
 }
 $('sizeStatus').textContent='현재 '+game.teamSize+' vs '+game.teamSize+(canChoose?' · 시작 전에 선택하세요':' · 경기 중에는 변경할 수 없습니다');
 for(const team of [0,1]){
  const count=game.supplies.filter(s=>s.team===team).length;
  const seconds=Math.max(0,Math.ceil(game.nextSupply[team]-game.elapsed));
  $(team?'greenSupply':'blueSupply').textContent=(team?'그린 성 ←':'블루 성 →')+' · 물풍선 '+count+'개 · '+(count>=8*game.teamSize?'오래된 물풍선 교체':seconds+'초 후 보급');
 }
 for(const p of game.players){
  const r=roster[p.id];r.title.textContent=game.map==='glacier'?winterName(p):p.name+' · '+p.english;
  if(game.map==='glacier'){r.portrait.style.backgroundImage='url(winter-characters.png)';r.portrait.style.backgroundSize='400% 100%';r.portrait.style.backgroundPosition=((p.team?2:0)+(p.id%6%2))*100/3+'% 50%';}
  else{r.portrait.style.backgroundImage='';r.portrait.style.backgroundSize='';r.portrait.style.backgroundPosition=(p.id%4)*100/3+'% '+Math.floor(p.id/4)*50+'%';}
  r.button.hidden=!p.active;r.value.textContent=Math.ceil(p.hp)+' / '+MAX_HP+(p.ammo?' ●':'')+(p.charged?' ⚡':'');r.fill.style.width=p.hp/MAX_HP*100+'%';
  r.button.classList.toggle('selected',p.id===game.selected);r.button.classList.toggle('dead',p.hp<=0);
  if(p.id<6)r.button.disabled=p.hp<=0;
 }
 if(previousState!==game.state){
  previousState=game.state;
  $('overlay').dataset.state=game.state;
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
function reset(){lastShockSpeech=-10;globalThis.speechSynthesis?.cancel();villageLayout=createVillageLayout();cancelCharge();game.reset();keys.clear();touch.clear();updateUI();}
function start(){if(sound)music.unlock();if(game.state==='ended')reset();if(game.state==='ready')game.start();else if(game.state==='paused')game.pause();music.sync(game.state,sound);updateUI();}
$('arenaMap').addEventListener('change',()=>{
 if(!game.setMap($('arenaMap').value))return;
 cancelCharge();keys.clear();touch.clear();
 c=groundLayer.getContext('2d');ground(game.map);c=fieldContext;updateUI();
});
$('monsterPosition').addEventListener('change',()=>{game.setMonsterRow(Number($('monsterPosition').value));updateUI();});
for(const button of sizeButtons)button.addEventListener('click',()=>{
 if(game.setTeamSize(Number(button.dataset.teamSize))){cancelCharge();keys.clear();touch.clear();updateUI();}
});
$('field').addEventListener('animationend',e=>{if(e.animationName==='low-hp-shake')$('arenaField').classList.toggle('hp-shake',false);});
$('start').onclick=start;$('reset').onclick=reset;$('pause').onclick=()=>{cancelCharge();game.pause();keys.clear();touch.clear();updateUI();};
$('sound').onclick=()=>{
 sound=!sound;if(sound)music.unlock();else globalThis.speechSynthesis?.cancel();music.sync(game.state,sound);
 $('sound').textContent=sound?'♪ 사운드 끄기':'♪ 사운드 켜기';$('sound').setAttribute('aria-pressed',String(sound));
};
const dirs={ArrowUp:0,ArrowRight:1,ArrowDown:2,ArrowLeft:3};
function beginCharge(){
 if(charging||game.state!=='running')return;
 const p=game.players[game.selected];
 if(p.hp<=0||(!p.ammo&&!p.charged)||p.throwCd>0||!game.throwTargets(p.id).length)return;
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
 scaleX=field.width/(WIDTH*T+2*FIELD_PAD_X);scaleY=field.height/(HEIGHT*T+FIELD_PAD_TOP+FIELD_PAD_BOTTOM);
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
  lastShockSpeech=speakShock({synth:globalThis.speechSynthesis,Utterance:globalThis.SpeechSynthesisUtterance,
   enabled:sound,now:game.elapsed,last:lastShockSpeech,
   active:game.players.some(p=>p.hp>0&&game.water.get(key(p.x,p.y))?.electric)});
  if(game.players[game.selected].hp<=0){const next=game.players.find(p=>p.team===0&&p.hp>0);if(next){cancelCharge();game.select(next.id);}}
 }
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,field.width,field.height);
 c.setTransform(scaleX,0,0,scaleY,scaleX*FIELD_PAD_X,scaleY*FIELD_PAD_TOP);updatePower();
 // Field snow uses the same scene coordinates as the sky.
 render(dt);
 if(game.map!=='glacier')scenery();uiClock+=dt;if(uiClock>=.12){updateUI();uiClock=0;}requestAnimationFrame(frame);
}
document.addEventListener?.('visibilitychange',()=>music.sync(game.state,sound));
updateUI();requestAnimationFrame(frame);
