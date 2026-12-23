import {danceMotion,paintDanceFrame,spriteFrame} from './arena-motion-v057.mjs';
import {EXTRA_MONSTER_BOUNDS} from './arena-assets-v057.mjs';
import {electricPulse} from './water-visual-style.mjs?v=056';
// Camera-aligned reference art. Actors, hit locations and effects all share this mapping.
export const REF_WIDTH=1672,REF_HEIGHT=941;
export const MONSTER_ANCHOR_X=11.5;
const LEFT=11.5,RIGHT=24-LEFT;
export const REF_PLAYER_BOUNDS=[[111,142,481,584],[91,91,468,584],[89,150,446,584],[87,175,439,584]];
export const REF_MONSTER_BOUNDS=[[17,125,431,562],[17,188,434,571],[35,136,413,562],[1,194,434,564],[1,142,424,574]];
export function referencePoint(x,y){
 const v=Math.max(0,Math.min(1,y/16)),scale=1/(1.20-.20*v);
 const ux=x<=LEFT?(x-LEFT)/LEFT:(x-LEFT)/RIGHT;
 return {x:836+ux*785*scale,y:338+505*v*scale,scale};
}
export function referenceFit(width,height){
 const scale=Math.min(width/REF_WIDTH,height/REF_HEIGHT);
 return {scale,x:(width-REF_WIDTH*scale)/2,y:(height-REF_HEIGHT*scale)/2};
}
// Render surface effects as perspective-correct strips, including the asymmetric 11-column/12-column territories.
export function projectReferenceSurface(c,source,tile=48,step=4){
 const cut=LEFT*tile,w=source.width,h=source.height;
 for(let y=0;y<h;y+=step){
  const yn=Math.min(h,y+step),a=referencePoint(0,y/tile),b=referencePoint(0,yn/tile);
  const l=referencePoint(0,(y+yn)/2/tile),r=referencePoint(24,(y+yn)/2/tile);
  const dh=Math.max(.3,b.y-a.y+.5);
  c.drawImage(source,0,y,cut,yn-y,l.x,a.y,836-l.x,dh);
  c.drawImage(source,cut,y,w-cut,yn-y,836,a.y,r.x-836,dh);
 }
}
export function drawReferenceSprite(c,sheet,bounds,n,id,x,y,h,angle=0){
 if(!sheet?.complete||!sheet.naturalWidth||h<=0)return;
 const [a,b,d,e]=bounds[id],sw=d-a,sh=e-b,w=h*sw/sh,sx=Math.round(id*sheet.naturalWidth/n)+a;
 c.save();c.translate(x,y);c.rotate(angle);c.drawImage(sheet,sx,b,sw,sh,-w/2,-h,w,h);c.restore();
}
export function softShadow(c,x,y,rx,ry,alpha=.42){
 if(rx<=0||ry<=0)return;
 c.save();c.translate(x,y);c.scale(rx,ry);const g=c.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,'rgba(17,46,105,'+alpha+')');g.addColorStop(1,'rgba(17,46,105,0)');
 c.fillStyle=g;c.beginPath();c.arc(0,0,1,0,Math.PI*2);c.fill();c.restore();
}
export function teamBalloon(c,x,y,size,team=0,charged=false){
 c.save();c.translate(x,y);c.rotate(-.18);let g=c.createRadialGradient(-size*.35,-size*.35,1,0,0,size);
 g.addColorStop(0,charged?'#fffac8':team?'#e8ffac':'#d7f9ff');
 g.addColorStop(.30,charged?'#ffd34c':team?'#79e837':'#38bfff');
 g.addColorStop(1,charged?'#bf7b16':team?'#187b22':'#1751c4');
 c.fillStyle=g;c.beginPath();c.ellipse(0,0,size,size*.88,0,0,Math.PI*2);c.fill();
 c.fillStyle=charged?'#b67f15':team?'#328b2a':'#117ad2';
 c.beginPath();c.moveTo(size*.88,-4);c.lineTo(size*1.22,-7);c.lineTo(size*1.16,6);c.closePath();c.fill();c.restore();
}
export function monsterVisualPhase(age){
 if(age<0||age>=4.7)return null;
 const grow=Math.min(1,Math.max(0,age/2));
 return {grow:grow*grow*(3-2*grow),ring:Math.min(1,Math.max(0,(age-.05)/.60)),burst:age>=4,fade:age>=4?Math.max(0,1-(age-4)/.7):1};
}
const vertices=[[0,1.4,0],[0,-1.2,0],[.8,0,0],[0,0,.62],[-.8,0,0],[0,0,-.62]];
const faces=[[0,2,3],[0,3,4],[0,4,5],[0,5,2],[1,3,2],[1,4,3],[1,5,4],[1,2,5]];
const colors=['#d7f9ff','#4ea8ed','#81d4ff','#b7f0ff','#367ac7','#6bc9f7','#4289de','#8de1ff'];
const shards=Array.from({length:38},(_,i)=>({a:i*2.399963,vel:65+(i*41)%132,up:160+(i*19)%160,size:5+(i*19)%13,phase:i*.61}));
function rotate(p,ax,ay,az){
 let [x,y,z]=p;[y,z]=[y*Math.cos(ax)-z*Math.sin(ax),y*Math.sin(ax)+z*Math.cos(ax)];
 [x,z]=[x*Math.cos(ay)+z*Math.sin(ay),-x*Math.sin(ay)+z*Math.cos(ay)];
 [x,y]=[x*Math.cos(az)-y*Math.sin(az),x*Math.sin(az)+y*Math.cos(az)];return [x,y,z];
}
// Software projection of spinning 3D crystal meshes. No physics/collision state is touched.
export function debrisTriangles(age,x,y,scale=1){
 const t=age<2?age-.22:age>=4?age-4:-1;
 if(t<0||t>1.45)return [];
 const triangles=[];
 for(const s of shards){
  const z=Math.sin(s.a)*(100+s.vel*t),px=Math.cos(s.a)*(80+s.vel*t),height=Math.max(0,s.up*t-148*t*t),size=s.size*(1-t*.37);
  const opacity=Math.min(1,(1.45-t)*2.8);
  const pts=vertices.map(v=>{const [vx,vy,vz]=rotate(v.map(q=>q*size),s.phase+t*2,s.phase+t*3,t*4);const zz=z+vz,k=scale/(1+zz/1500);
   return [x+(px+vx)*k,y+(zz*.47-height-vy)*k,zz];});
  faces.forEach((f,j)=>{const p=f.map(k=>pts[k]);triangles.push({p,depth:p.reduce((a,v)=>a+v[2],0)/3,color:colors[j],opacity});});
 }
 return triangles.sort((a,b)=>a.depth-b.depth);
}
export function drawDebris(c,age,x,y,scale){
 c.save();
 for(const tri of debrisTriangles(age,x,y,scale)){
  c.globalAlpha=tri.opacity;c.fillStyle=tri.color;c.beginPath();
  tri.p.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fill();
 }
 c.restore();
}
function drawCrater(c,im,x,y,w,h,alpha,front){
 if(!im?.complete||!im.naturalWidth)return;
 const cutoff=Math.round(im.naturalHeight*.6),top=y-h*.77+37;
 c.save();c.globalAlpha=alpha;
 if(!front)c.drawImage(im,0,0,im.naturalWidth,cutoff,x-w/2,top,w,h*.60);
 else c.drawImage(im,0,cutoff,im.naturalWidth,im.naturalHeight-cutoff,x-w/2,top+h*.60,w,h*.40);
 c.restore();
}
export function drawReferenceMonster(c,{monster,elapsed,atlas,extraAtlas,crater,totals,reduced=false,row=9}){
 if(!monster)return;
 const age=elapsed-monster.start,phase=monsterVisualPhase(age);if(!phase)return;
 const p=referencePoint(MONSTER_ANCHOR_X,row+.5),upper=row<6;
 const hmax=upper?365:402,cw=upper?485:575,ch=upper?274:322;
 // Crack lines precede the ice eruption.
 if(age<.65){
  c.save();c.globalAlpha=Math.min(1,age/.24)*(1-age/.65);c.strokeStyle='#e5faff';c.lineWidth=3;
  for(let i=0;i<12;i++){const a=i*Math.PI/6,r=25+age*260;c.beginPath();c.moveTo(p.x+Math.cos(a)*15,p.y+Math.sin(a)*8);c.lineTo(p.x+Math.cos(a+.12)*r*.55,p.y+Math.sin(a+.12)*r*.32);c.lineTo(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r*.55);c.stroke();}
  c.restore();
 }
 softShadow(c,p.x,p.y+15,cw*.39,ch*.23,.48*phase.ring*phase.fade);
 drawCrater(c,crater,p.x,p.y,cw,ch,phase.ring*phase.fade,false);
 if(!phase.burst){
  const kind=monster.kind;
  let frame=null;
  if(kind>=5)frame=spriteFrame(extraAtlas,EXTRA_MONSTER_BOUNDS,4,1,kind-5,0);
  if(!frame&&atlas?.complete&&atlas.naturalWidth){
   const id=kind%5,[a,b,d,e]=REF_MONSTER_BOUNDS[id];
   frame={sheet:atlas,sx:Math.round(id*atlas.naturalWidth/5)+a,sy:b,sw:d-a,sh:e-b};
  }
  const pose=danceMotion(age,monster.dance??'zero-two',reduced);
  paintDanceFrame(c,frame,p.x,p.y-5,hmax*phase.grow,pose);
  // Short, subtle musical beat accents during the two-second dance.
  if(pose.active){
   c.save();c.globalAlpha=.55;c.fillStyle='#fff0a9';c.font='bold 28px system-ui';c.textAlign='center';
   c.fillText('♪',p.x-cw*.33,p.y-hmax*.66-pose.bob);
   c.fillText('♫',p.x+cw*.33,p.y-hmax*.63-pose.bob);c.restore();
  }
 }
 drawCrater(c,crater,p.x,p.y,cw,ch,phase.ring*phase.fade,true);
 if(!reduced)drawDebris(c,age,p.x,p.y,p.scale);
 if(phase.burst){
  c.save();c.globalAlpha=phase.fade;
  const by=p.y-180;c.beginPath();c.roundRect(p.x-105,by-53,210,86,26);c.fillStyle='#fffdf4';c.fill();c.strokeStyle='#f6a22b';c.lineWidth=5;c.stroke();
  c.beginPath();c.moveTo(p.x-14,by+30);c.lineTo(p.x+2,by+53);c.lineTo(p.x+17,by+30);c.closePath();c.fill();
  c.font='900 60px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ef721d';c.fillText('펑!',p.x,by-8);c.restore();
 }
 if(totals){
  const top=Math.max(24,p.y-hmax*phase.grow-15);
  c.save();c.fillStyle='#122d4ad9';c.beginPath();c.roundRect(p.x-118,top-24,236,28,10);c.fill();
  c.fillStyle='#e8f7ff';c.font='bold 18px system-ui';c.textAlign='center';c.textBaseline='middle';
  c.fillText('중간 체력  '+Math.ceil(totals[0])+' : '+Math.ceil(totals[1]),p.x,top-10);c.restore();
 }
}

// The water map still occupies exact engine tiles. Draw connected surfaces without interior grid edges.
export function drawReferenceWater(c,water,time,reduced=false){
 const cells=[...water.values()];if(!cells.length)return;
 const corners=w=>[referencePoint(w.x,w.y),referencePoint(w.x+1,w.y),referencePoint(w.x+1,w.y+1),referencePoint(w.x,w.y+1)];
 const trace=(q)=>{c.moveTo(q[0].x,q[0].y);q.slice(1).forEach(p=>c.lineTo(p.x,p.y));c.closePath();};
 c.save();c.beginPath();for(const w of cells)trace(corners(w));
 const g=c.createLinearGradient(0,340,0,840);g.addColorStop(0,'#75e0f14f');g.addColorStop(.6,'#168edb6b');g.addColorStop(1,'#1c80bf80');c.fillStyle=g;c.fill();
 const electrified=cells.filter(w=>w.electric);
 if(electrified.length){
  const pulse=electricPulse(time,reduced);c.beginPath();for(const w of electrified)trace(corners(w));
  c.fillStyle='rgba(255,213,25,'+pulse+')';c.shadowColor='#ffe12c';c.shadowBlur=9+8*pulse;c.fill();c.shadowBlur=0;
 }
 for(const w of cells){
  const q=corners(w),adj=[[0,-1],[1,0],[0,1],[-1,0]];
  for(let i=0;i<4;i++){
   const [dx,dy]=adj[i];const near=water.get((w.x+dx)+','+(w.y+dy));if(near&&(!w.electric||near.electric))continue;
   const a=q[i],b=q[(i+1)%4];c.beginPath();c.moveTo(a.x,a.y);
   c.quadraticCurveTo((a.x+b.x)/2+(i===1?1.8:i===3?-1.8:0),(a.y+b.y)/2+(i===0?-1.5:i===2?1.5:0),b.x,b.y);
   c.strokeStyle=w.electric?'#fff39b':'#c7f2ff80';c.lineWidth=w.electric?2.5:1.3;c.stroke();
  }
  const p=referencePoint(w.x+.5,w.y+.5),f=reduced?.35:(time*.22+(w.x*19+w.y*31)*.017)%1;
  if((w.x+w.y)%2===0){c.beginPath();c.ellipse(p.x,p.y,3+f*13,(3+f*13)*.30,0,0,Math.PI*2);c.strokeStyle='rgba(220,250,255,'+(1-f)*.38+')';c.lineWidth=1.1;c.stroke();}
  if(w.electric){
   const flick=reduced?0:Math.sin(time*13+w.x+w.y)*4;c.beginPath();c.moveTo(p.x-15,p.y+5);c.lineTo(p.x-5,p.y-4+flick);c.lineTo(p.x+2,p.y+4);c.lineTo(p.x+15,p.y-7);c.strokeStyle='#fffce0';c.shadowColor='#ffd018';c.shadowBlur=12;c.lineWidth=2.7;c.stroke();c.shadowBlur=0;
  }
 }
 c.restore();
}
