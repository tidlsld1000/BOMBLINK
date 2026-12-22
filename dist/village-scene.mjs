import {drawVillageLife} from './village-life.mjs';

// House silhouettes in the 1600 × 587 winter panorama.
const HOUSES=[
 {box:[0,211,388,318],outline:[[0,332],[32,302],[89,270],[112,253],[118,227],[154,220],[183,225],[216,239],[251,259],[286,271],[315,310],[345,329],[376,365],[388,429],[382,485],[339,514],[44,529],[0,498]]},
 {box:[393,229,348,260],outline:[[393,360],[421,316],[447,288],[481,263],[505,237],[526,229],[556,240],[595,263],[639,275],[681,305],[717,340],[741,404],[732,461],[670,484],[446,489],[395,454]]},
 {box:[760,187,436,349],outline:[[760,367],[786,318],[822,283],[849,249],[872,225],[900,220],[912,202],[949,195],[970,201],[989,220],[1031,234],[1060,264],[1091,290],[1127,301],[1167,341],[1196,412],[1180,497],[1136,528],[812,536],[764,502]]},
 {box:[1198,177,402,358],outline:[[1198,329],[1225,293],[1253,265],[1274,239],[1288,209],[1294,190],[1314,177],[1335,188],[1347,208],[1371,230],[1410,245],[1454,269],[1505,289],[1549,311],[1583,344],[1600,389],[1600,508],[1545,532],[1229,535],[1201,482]]}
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
 c.drawImage(image,0,0,image.naturalWidth,170,0,0,width,177);
 const snow=c.createLinearGradient(0,175,0,440);
 snow.addColorStop(0,'#789dbe');snow.addColorStop(.25,'#a9c7e0');snow.addColorStop(.65,'#c5dcf0');snow.addColorStop(1,'#dceafb');
 c.fillStyle=snow;c.fillRect(0,172,width,268);
 for(let row=0;row<2;row++){
  const gap=row?35:23,base=row?248:218;
  for(let i=0;i<Math.ceil(width/gap)+1;i++){
   const x=i*gap+hash(i+row*80)*gap*.4,y=base+hash(i+10)*10;
   const h=(row?42:27)+hash(i+row*160)*(row?24:18);
   pine(c,x,y,h,h*.24,row?'#387695':'#507e9f');
  }
 }
 for(let i=0;i<width/8;i++){
  const x=hash(i+720)*width,y=268+hash(i+970)*172;
  c.beginPath();c.ellipse(x,y,3+hash(i+60)*13,.7+hash(i+18)*1.5,0,0,Math.PI*2);
  c.fillStyle=i%3?'#edf7ff55':'#83accb44';c.fill();
 }
}
function house(c,image,spec,cx,base,w){
 const [sx,sy,sw,sh]=spec.box,h=w*sh/sw,left=cx-w/2,top=base-h;
 c.save();c.translate(left,top);c.scale(w/sw,h/sh);
 c.beginPath();spec.outline.forEach(([x,y],i)=>i?c.lineTo(x-sx,y-sy):c.moveTo(x-sx,y-sy));c.closePath();c.clip();
 c.drawImage(image,sx,sy,sw,sh,0,0,sw,sh);c.restore();
}
let cachedScene=null;
function paintVillage(c,image,width,layout){
 landscape(c,image,width);
 for(const item of layout){
  const w=Math.min(width*.23,310)*item.scale;
  house(c,image,HOUSES[item.id],width*item.x,440*item.base,w);
 }
}
export function drawVillageBackdrop(c,image,width,time,reduced=false,layout=createVillageLayout()){
 if(!image.complete||!image.naturalWidth)return;
 // The landscape is static between restarts and resizes. Paint it once.
 if(globalThis.document?.createElement){
  if(!cachedScene||cachedScene.image!==image||cachedScene.width!==width||cachedScene.layout!==layout){
   const canvas=document.createElement('canvas'),ratio=1.5;
   canvas.width=Math.ceil(width*ratio);canvas.height=660;
   const ctx=canvas.getContext('2d');ctx.scale(ratio,ratio);paintVillage(ctx,image,width,layout);
   cachedScene={image,width,layout,canvas};
  }
  c.drawImage(cachedScene.canvas,0,0,width,440);
 }else paintVillage(c,image,width,layout);
 drawVillageLife(c,width,time,reduced);
}
