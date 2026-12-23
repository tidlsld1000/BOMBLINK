// Canvas poses and the flying supply sleigh.
import {drawSantaSleigh} from './winter.mjs?v=058';
import {PICKUP_ART_SCALE,SANTA_ART_SCALE} from './water-visual-style.mjs?v=058';
import {SANTA_DURATION,flightPoint,HEIGHT} from './zodiac-engine.mjs?v=052';
const TAU=Math.PI*2;
function oval(c,x,y,a,b,color){c.beginPath();c.ellipse(x,y,a,b,0,0,TAU);c.fillStyle=color;c.fill();}
function stroke(c,points,color,width){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.lineCap='round';c.lineJoin='round';c.strokeStyle=color;c.lineWidth=width;c.stroke();}
export const ITEM_STYLE={
 shoes:['👟','#74d7ff'],potion:['🧪','#cd96ff'],balloon:['💧','#4acbff'],
 cannon:['','#e6b183'],blue:['💊','#48a9ff'],red:['💊','#ff5269']
};
// Scale around the icon centre so its landing and pickup coordinates remain unchanged.
export function drawBalloon(c,x,y,charged=false,scale=1){
 c.save();c.translate(x,y);c.scale(2*scale,2*scale);
 c.shadowBlur=7;c.shadowColor=charged?'#ffe55a':'#7de6ff';
 oval(c,0,0,11,13,charged?'#eabf3e':'#36aee4');c.shadowBlur=0;
 oval(c,-4,-5,4,5,'#e3faff');
 c.beginPath();c.moveTo(-3,11);c.lineTo(3,11);c.lineTo(5,16);c.lineTo(-5,16);c.closePath();
 c.fillStyle=charged?'#c68b26':'#2586bf';c.fill();c.restore();
}
export function drawSupplyItem(c,item,x,y,t){
 if(item.type==='balloon'){drawBalloon(c,x,y,false,PICKUP_ART_SCALE);return;}
 const [icon,color]=ITEM_STYLE[item.type],bob=Math.sin(t*3+item.x)*2;
 c.save();c.translate(x,y);c.scale(2*PICKUP_ART_SCALE,2*PICKUP_ART_SCALE);c.translate(-x,-y);
 oval(c,x,y+11,15,5,'#27486266');c.shadowColor=color;c.shadowBlur=10;
 oval(c,x,y+bob,14,14,color);c.shadowBlur=0;oval(c,x-5,y-7+bob,4,2,'#ffffffaa');
 c.font='17px "Segoe UI Emoji", sans-serif';c.textAlign='center';c.textBaseline='middle';
 if(item.type==='cannon'){
  c.save();c.translate(x,y+bob);c.rotate(-.35);
  c.fillStyle='#414d5a';c.beginPath();c.roundRect(-8,-6,19,9,3);c.fill();
  c.fillStyle='#212b36';c.fillRect(7,-7,5,11);
  oval(c,-4,5,5,5,'#714a2f');oval(c,7,5,5,5,'#714a2f');c.restore();
 }else if(item.type==='blue'||item.type==='red'){
  c.save();c.translate(x,y+bob);c.rotate(-.65);c.beginPath();c.roundRect(-9,-5,18,10,5);
  c.fillStyle=color;c.fill();c.clip();c.fillStyle='#fff1d9';c.fillRect(0,-6,10,12);c.restore();
 }else c.fillText(icon,x,y+bob+1);
 c.restore();
}
export function drawArenaSanta(c,flight,time,w,h,reduced=false){
 if(!flight)return;
 const f=Math.max(0,Math.min(1,(time-flight.start)/SANTA_DURATION)),dir=flight.direction;
 const point=flightPoint(flight,f),depth=flight.z0+(flight.z1-flight.z0)*f;
 const x=point.x*w/24,y=(point.y-point.z)*h/HEIGHT,scale=(.72+depth*.32)*SANTA_ART_SCALE;
 c.save();c.translate(x,y);c.scale(dir*scale,scale);
 drawSantaSleigh(c,reduced?0:time*9);c.restore();
}
export function actionPhase(actions,id,time){
 const action=actions.findLast(a=>a.owner===id);
 return action?Math.max(0,Math.min(1,(time-action.at)/.7)):null;
}
export function poseTransform(c,id,phase){
 if(phase===null)return;
 const p=Math.sin(phase*Math.PI);
 if(id===8){c.rotate(p*Math.PI);}
 else if(id===2){c.rotate(-p*.26);}
 else if(id!==5){c.rotate(p*.16);c.translate(p*4,-p*3);}
}
export function drawThrowGesture(c,p,x,y,phase){
 if(phase===null)return;
 const a=Math.sin(phase*Math.PI),sign=p.team?-1:1;
 c.save();c.translate(x,y);c.scale(sign,1);
 if(p.id===5){
  // A flicking forked tongue.
  stroke(c,[[9,-18],[12+22*a,-18-7*a],[18+25*a,-19-7*a]],'#f16c82',3);
  stroke(c,[[18+25*a,-19-7*a],[23+26*a,-24-7*a]],'#f16c82',2);
 }else if(p.id===2){
  stroke(c,[[2,-13],[13+12*a,-18-13*a],[16+20*a,-15-20*a]],'#d99442',8);
  oval(c,17+20*a,-15-20*a,7,5,'#f5c578');
 }else if(p.id===8){
  c.beginPath();c.moveTo(-8,-5);c.bezierCurveTo(-35,-38,-10,-49,15+23*a,-24);c.strokeStyle='#94552f';c.lineWidth=6;c.stroke();
 }else{
  stroke(c,[[0,-5],[8+9*a,-2],[13+17*a,4-3*a]],'#8b644b',6);
  oval(c,14+17*a,4-3*a,5,3.5,'#dbac75');
 }
 c.restore();
}
