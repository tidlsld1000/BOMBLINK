import {drawVillageLife} from './village-life.mjs?v=044';

// House silhouettes in the 1600 × 587 winter panorama.
const HOUSES=[
 {chimney:[140,237],box:[20,228,322,290],outline:[[35,369],[49,354],[113,302],[116,258],[109,250],[109,240],[124,233],[152,234],[171,240],[172,250],[165,258],[165,280],[193,256],[210,247],[228,247],[247,256],[270,277],[302,308],[335,350],[337,361],[325,366],[326,436],[338,459],[330,482],[281,502],[71,507],[28,491],[20,468],[45,435],[46,383]]},
 {chimney:[500,240],box:[393,229,348,260],outline:[[400,410],[413,379],[420,356],[439,334],[451,314],[469,303],[474,261],[470,251],[473,244],[489,237],[516,238],[533,246],[530,257],[524,264],[524,291],[556,274],[582,263],[599,261],[618,269],[642,286],[665,309],[691,330],[708,345],[714,358],[700,366],[704,413],[721,432],[713,448],[669,464],[590,480],[446,479],[410,451]]},
 {chimney:[1030,204],box:[760,187,436,349],outline:[[776,374],[794,354],[827,319],[856,282],[882,249],[905,229],[927,221],[947,223],[964,233],[985,251],[1003,271],[1004,228],[996,217],[997,208],[1010,202],[1043,202],[1063,209],[1065,220],[1057,229],[1058,269],[1071,275],[1090,267],[1105,276],[1125,293],[1136,305],[1130,317],[1159,334],[1170,352],[1168,368],[1157,375],[1167,429],[1186,464],[1175,491],[1128,514],[820,521],[774,497],[760,474],[780,443],[789,389]]},
 {chimney:[1487,242],box:[1198,177,402,358],outline:[[1206,450],[1228,416],[1251,389],[1264,343],[1266,302],[1253,291],[1255,280],[1275,253],[1293,222],[1305,199],[1314,177],[1323,205],[1334,224],[1354,253],[1377,275],[1391,262],[1407,254],[1423,258],[1441,270],[1465,291],[1464,260],[1460,251],[1467,244],[1482,239],[1504,240],[1519,249],[1519,260],[1513,269],[1514,300],[1547,330],[1576,357],[1579,369],[1568,379],[1567,431],[1590,462],[1599,482],[1584,508],[1545,525],[1262,521],[1214,494]]}
];
export function createVillageLayout(random=Math.random){
 const ids=[0,1,2,3],slots=[0,1,2,3];
 for(let i=3;i>0;i--){const j=Math.min(i,Math.floor(random()*(i+1)));[ids[i],ids[j]]=[ids[j],ids[i]];}
 for(let i=3;i>0;i--){const j=Math.min(i,Math.floor(random()*(i+1)));[slots[i],slots[j]]=[slots[j],slots[i]];}
 return slots.map((slot,i)=>({
  id:ids[i],x:(slot+.5)/4+(random()-.5)*.025,
  base:(i<2?.70:.84)+(random()-.5)*.035,
  scale:.88+random()*.12
 })).sort((a,b)=>a.base-b.base);
}
const hash=n=>{const v=Math.sin(n*127.1+31.7)*43758.5453;return v-Math.floor(v);};
function pine(c,x,y,h,w,shade){
 c.save();c.translate(x,y);
 c.fillStyle='#456e83';c.fillRect(-w*.08,-h*.18,w*.16,h*.19);
 for(let k=0;k<3;k++){
  const top=-h+k*h*.23,bottom=top+h*.48,span=w*(.48+k*.24);
  c.beginPath();c.moveTo(0,top);c.quadraticCurveTo(-span*.22,top+h*.25,-span,bottom);
  c.quadraticCurveTo(-span*.38,bottom-h*.04,0,bottom+h*.015);
  c.quadraticCurveTo(span*.4,bottom-h*.04,span,bottom);c.quadraticCurveTo(span*.23,top+h*.24,0,top);
  c.fillStyle=shade;c.fill();
  c.beginPath();c.moveTo(0,top);c.lineTo(-span*.72,bottom-h*.14);
  c.quadraticCurveTo(-span*.2,bottom-h*.21,span*.02,bottom-h*.13);
  c.quadraticCurveTo(span*.35,bottom-h*.2,span*.66,bottom-h*.14);c.closePath();
  c.fillStyle=k===0?'#d6eafb':'#a9cce7';c.fill();
 }
 c.restore();
}
function landscape(c,image,width){
 const sky=c.createLinearGradient(0,0,0,440);
 sky.addColorStop(0,'#507de3');sky.addColorStop(.35,'#b79adf');sky.addColorStop(.5,'#668db8');sky.addColorStop(1,'#dbeafa');
 c.fillStyle=sky;c.fillRect(0,0,width,440);
 // Preserve the painted mountains and sky at their original aspect vertically.
 c.drawImage(image,0,0,Math.min(1200,image.naturalWidth),200,0,0,width,210);
 const snow=c.createLinearGradient(0,200,0,240);
 snow.addColorStop(0,'#9dbbd800');snow.addColorStop(.6,'#b9d1e7');snow.addColorStop(1,'#d6e7f6');
 c.fillStyle=snow;c.fillRect(0,200,width,240);
 c.save();c.globalAlpha=.55;
 c.drawImage(image,760,550,200,32,0,275,width,165);c.restore();
 for(let i=0;i<width/8;i++){
  const x=hash(i+720)*width,y=268+hash(i+970)*172;
  c.beginPath();c.ellipse(x,y,3+hash(i+60)*13,.7+hash(i+18)*1.5,0,0,Math.PI*2);
  c.fillStyle=i%3?'#edf7ff55':'#83accb44';c.fill();
 }
}
const sprites=new WeakMap();
function houseSprite(image,spec){
 if(!globalThis.document?.createElement)return null;
 let set=sprites.get(image);if(!set){set=new Map();sprites.set(image,set);}
 if(set.has(spec))return set.get(spec);
 const [sx,sy,sw,sh]=spec.box,canvas=document.createElement('canvas'),mask=document.createElement('canvas');
 canvas.width=mask.width=sw;canvas.height=mask.height=sh;
 const ctx=canvas.getContext('2d'),m=mask.getContext('2d');
 ctx.drawImage(image,sx,sy,sw,sh,0,0,sw,sh);
 m.filter='blur(2px)';m.beginPath();
 spec.outline.forEach(([x,y],i)=>i?m.lineTo(x-sx,y-sy):m.moveTo(x-sx,y-sy));m.closePath();m.fillStyle='#fff';m.fill();m.filter='none';
 m.globalCompositeOperation='destination-in';
 const fade=m.createLinearGradient(0,sh*.83,0,sh);
 fade.addColorStop(0,'#fff');fade.addColorStop(1,'#ffffff00');
 m.fillStyle=fade;m.fillRect(0,0,sw,sh);
 ctx.globalCompositeOperation='destination-in';ctx.drawImage(mask,0,0);ctx.globalCompositeOperation='source-over';
 set.set(spec,canvas);return canvas;
}
function house(c,image,spec,cx,base,w){
 const [sx,sy,sw,sh]=spec.box,h=w*sh/sw,left=cx-w/2,top=base-h;
 const sprite=houseSprite(image,spec);
 if(sprite)c.drawImage(sprite,left,top,w,h);
 else{
  c.save();c.translate(left,top);c.scale(w/sw,h/sh);c.beginPath();
  spec.outline.forEach(([x,y],i)=>i?c.lineTo(x-sx,y-sy):c.moveTo(x-sx,y-sy));c.closePath();c.clip();
  c.drawImage(image,sx,sy,sw,sh,0,0,sw,sh);c.restore();
 }
 return {x:left+(spec.chimney[0]-sx)*w/sw,y:top+(spec.chimney[1]-sy)*h/sh,scale:w/sw};
}
let cachedScene=null;
function paintVillage(c,image,width,layout){
 landscape(c,image,width);const chimneys=[];
 for(const item of layout){
  const w=Math.min(width*.23,310)*item.scale;
  chimneys.push(house(c,image,HOUSES[item.id],width*item.x,440*item.base,w));
 }
 return chimneys;
}
// Soft overlapping puffs rise from each chimney and drift with the wind.
export function drawChimneySmoke(c,chimneys,time,reduced=false){
 const t=reduced?0:time;
 for(let j=0;j<chimneys.length;j++){
  const {x,y,scale}=chimneys[j],s=Math.max(.32,scale);
  for(let i=0;i<11;i++){
   const f=(t*.19+i/11+j*.17)%1;
   const px=x+s*(f*48+Math.sin(f*8+t*.7+j)*9*f);
   const py=y-s*(3+f*100),r=s*(5+f*22);
   const g=c.createRadialGradient(px-r*.2,py-r*.15,0,px,py,r);
   const alpha=.43*Math.sin(Math.PI*f)*Math.min(1,f*9);
   g.addColorStop(0,'rgba(226,235,247,'+alpha+')');
   g.addColorStop(.55,'rgba(196,213,233,'+(alpha*.62)+')');
   g.addColorStop(1,'rgba(185,205,230,0)');
   c.beginPath();c.ellipse(px,py,r*1.3,r*.8,0,0,Math.PI*2);c.fillStyle=g;c.fill();
  }
 }
}
export function drawVillageBackdrop(c,image,width,time,reduced=false,layout=createVillageLayout()){
 if(!image.complete||!image.naturalWidth)return;
 // The landscape is static between restarts and resizes. Paint it once.
 if(globalThis.document?.createElement){
  if(!cachedScene||cachedScene.image!==image||cachedScene.width!==width||cachedScene.layout!==layout){
   const canvas=document.createElement('canvas'),ratio=1.5;
   canvas.width=Math.ceil(width*ratio);canvas.height=660;
   const ctx=canvas.getContext('2d');ctx.scale(ratio,ratio);const chimneys=paintVillage(ctx,image,width,layout);
   cachedScene={image,width,layout,canvas,chimneys};
  }
  c.drawImage(cachedScene.canvas,0,0,width,440);
  drawChimneySmoke(c,cachedScene.chimneys,time,reduced);
 }else drawChimneySmoke(c,paintVillage(c,image,width,layout),time,reduced);
 drawVillageLife(c,width,time,reduced);
}
