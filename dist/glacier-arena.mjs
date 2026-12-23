// Canvas illustrations for the winter arena. All footprints match engine collisions.
import {OBSTACLES,glacierStrength,HEIGHT} from './zodiac-engine.mjs?v=052';
const TAU=Math.PI*2;
function shape(c,points,color,stroke=null){
 c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
 c.fillStyle=color;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1.3;c.stroke();}
}
function oval(c,x,y,rx,ry,color,stroke=null){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fillStyle=color;c.fill();
 if(stroke){c.strokeStyle=stroke;c.lineWidth=1.2;c.stroke();}
}
function line(c,points,color,width=1.5){
 c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
 c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.stroke();
}
function box(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
function star(c,x,y,r,color){
 const pts=[];for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,s=i%2?r*.43:r;pts.push([x+Math.cos(a)*s,y+Math.sin(a)*s]);}
 shape(c,pts,color,'#cb8d31');
}
function base(c,w){
 oval(c,0,1,w*.49,7,'#7298b866');oval(c,-2,-2,w*.46,6,'#f2fbff','#a6c6df');
}
function tree(c){
 base(c,48);box(c,-4,-18,8,17,'#825841');
 for(let i=0;i<3;i++){
  const y=-67+i*17,w=11+i*6;
  shape(c,[[0,y],[-w,y+27],[-w*.6,y+29],[w*.7,y+29],[w,y+26]],i===2?'#246c53':'#33845c','#205b48');
  shape(c,[[0,y],[-w*.77,y+20],[-w*.25,y+16],[0,y+20],[w*.3,y+16],[w*.75,y+20]],'#e7faff');
 }
 for(let i=0;i<8;i++){
  const x=Math.sin(i*2.4)*(8+i*1.5),y=-44+i*4;
  oval(c,x,y,2.5,2.7,['#ffda68','#ff6571','#87eaff'][i%3]);
 }
 for(const x of [-12,9]){
  shape(c,[[x,-14],[x+5,-14],[x+5,-6],[x+9,-5],[x+8,-2],[x,-3]],'#d84350','#a32a41');
  box(c,x-1,-16,7,3,'#fff4df');
 }
 star(c,0,-70,6,'#ffdc72');
}
// A one-tile Santa monument with a stone plinth and painted red cap.
function santa(c){
 base(c,42);
 shape(c,[[-17,-2],[-15,-8],[13,-8],[17,-2]],'#8c765e','#655746');
 box(c,-12,-11,24,5,'#ac9677');box(c,-14,-13,28,3,'#d1b894');
 shape(c,[[-10,-14],[-8,-25],[-4,-29],[5,-29],[9,-24],[11,-14]],'#af493d','#793c35');
 line(c,[[-9,-18],[9,-18]],'#624333',2.6);
 box(c,-2,-20,4,4,'#e4b95e');
 line(c,[[-7,-25],[-12,-19]],'#b75746',4);
 line(c,[[7,-25],[12,-19]],'#b75746',4);
 oval(c,-12,-18,2.8,2.8,'#e1c5a0');oval(c,12,-18,2.8,2.8,'#e1c5a0');
 oval(c,0,-31,7,7,'#dfba91','#967557');
 shape(c,[[-7,-31],[-6,-25],[0,-21],[6,-25],[7,-31],[2,-29],[-2,-29]],'#f3e9d9','#c7b8a4');
 oval(c,0,-31,2.4,2,'#d8a57f');
 shape(c,[[-8,-35],[-5,-41],[2,-43],[8,-39],[9,-35]],'#bd473e','#853c37');
 box(c,-8,-36,16,3,'#f3e9d9');oval(c,8,-39,2.8,2.8,'#f3e9d9');
 line(c,[[-5,-10],[5,-10]],'#e4cda7',1.2);
}
export function drawFieldDecoration(c,type,x,y,tile){
 c.save();c.translate((x+.5)*tile,(y+.90)*tile);c.scale(tile/48,tile/48);
 if(type==='christmas'){c.scale(.59,.59);tree(c);}
 else if(type==='santa')santa(c);
 c.restore();
}
function dol(c){
 base(c,48);
 // Carved volcanic guardian, rendered as translucent blue ice.
 shape(c,[[-15,-4],[-12,-31],[12,-31],[16,-4]],'#64abc9','#397caa');
 shape(c,[[-12,-30],[-6,-34],[15,-30],[12,-4],[3,-2]],'#8dd9e7','#519bb9');
 oval(c,0,-37,15,19,'#8acfe1','#4088a9');
 shape(c,[[-16,-44],[-14,-54],[-8,-60],[8,-60],[15,-54],[16,-44]],'#62aeca','#397ca0');
 oval(c,0,-53,17,5,'#a1e0ed','#589db5');
 line(c,[[-11,-43],[-5,-45]],'#397b9b',2.5);line(c,[[5,-45],[11,-43]],'#397b9b',2.5);
 oval(c,-7,-41,2,2,'#326b8a');oval(c,7,-41,2,2,'#326b8a');
 shape(c,[[-3,-42],[3,-42],[6,-33],[0,-31],[-6,-34]],'#b8ecf3','#5da6c1');
 line(c,[[-5,-28],[0,-27],[5,-28]],'#4d93b0');
 line(c,[[-13,-24],[-10,-15],[-2,-13]],'#438eac',4);
 line(c,[[13,-24],[10,-15],[2,-13]],'#438eac',4);
 line(c,[[-8,-52],[-4,-56],[1,-57]],'#d7faff',2);
}
function house(c){
 base(c,96);
 // Two-tile footprint with a pitched, snow-covered roof.
 shape(c,[[-39,-5],[-39,-41],[14,-41],[14,-5]],'#bd845b','#805740');
 shape(c,[[14,-5],[40,-14],[40,-48],[14,-41]],'#956347','#704d40');
 shape(c,[[-46,-39],[-14,-70],[18,-42],[14,-35]],'#a25355','#794247');
 shape(c,[[-14,-70],[17,-77],[47,-49],[18,-42]],'#823e4a','#693e47');
 shape(c,[[-47,-42],[-15,-73],[17,-45],[12,-41],[-15,-63],[-40,-37]],'#f0fbff','#b0d6e9');
 shape(c,[[-15,-73],[17,-80],[48,-52],[42,-48],[15,-69],[-10,-66]],'#d5effb','#a5cce2');
 box(c,23,-70,8,17,'#a7806b');box(c,21,-72,12,4,'#eafaff');
 box(c,-10,-25,13,21,'#76513a');box(c,-8,-23,9,18,'#926346');
 for(const x of [-33,5]){
  box(c,x,-31,9,11,'#ffe094');line(c,[[x+4.5,-31],[x+4.5,-20]],'#99613c',1.3);
  line(c,[[x,-25],[x+9,-25]],'#99613c',1.3);
 }
}
export function drawObstacle(c,o,tile){
 const x=(o.x+o.w/2)*tile,y=(o.y+o.h-.12)*tile;
 c.save();c.translate(x,y);
 if(o.type==='tree')tree(c);else if(o.type==='dol')dol(c);else if(o.type==='house')house(c);
 c.restore();
 if(o.type==='christmas'||o.type==='santa')drawFieldDecoration(c,o.type,o.x,o.y,tile);
 return;
}
export function drawGlacierRow(c,row,time,tile,reduced=false){
 const strength=glacierStrength(time);if(strength<=0)return;
 const h=tile*(.12+.95*strength),y=(row+1)*tile-2;
 c.save();c.translate(11*tile,y);c.scale(.5,1);
 oval(c,tile,0,tile*1.12,6,'#7eb6d776');
 const face=c.createLinearGradient(0,-h,0,1);
 face.addColorStop(0,'#a5edff');face.addColorStop(.46,'#57b8e0');face.addColorStop(1,'#388dbd');
 shape(c,[[0,0],[0,-h],[tile*.75,-h*1.1],[tile*2,-h],[tile*2,0]],face,'#61add2');
 shape(c,[[0,-h],[tile*.75,-h*1.1],[tile*2,-h],[tile*1.2,-h*.81]],'#d4f8ff','#a0e4f5');
 line(c,[[tile*.55,-h*.91],[tile*.36,-h*.53],[tile*.72,-h*.36],[tile*.57,-h*.11]],'#c2f1ff',1.7);
 line(c,[[tile*1.52,-h*.82],[tile*1.3,-h*.5],[tile*1.56,-h*.27]],'#277fae',1.6);
 // Snow caps, blue crystal studs and small gold stars decorate the wall.
 if(row%3===0){
  oval(c,tile,-h*1.02,tile*.42,3,'#effcff');
  shape(c,[[tile,-h*.78],[tile+6,-h*.6],[tile,-h*.42],[tile-6,-h*.6]],'#c8fbff','#8ce5fb');
 }
 if(row%4===2)star(c,tile*1.6,-h*.72,4,'#ffe27b');
 if(strength<.98){
  for(let i=0;i<4;i++){
   const f=reduced?i/4:(time*.65+i*.27)%1,x=tile*(.18+i*.51);
   oval(c,x,-h*.72+f*h*.72,1.5,2.8,'#c5f5ff');
  }
 }
 c.restore();
}
export {OBSTACLES,HEIGHT};
