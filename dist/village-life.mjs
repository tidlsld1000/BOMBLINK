// Animated, original canvas characters for the snowy village.
export const VILLAGE_LIFE_SPEED=.7;
// Transparent 3D-rendered animation frames, packed by character and pose.
let peopleAtlas=null;
if(typeof Image!=='undefined'){
 peopleAtlas=new Image();
 peopleAtlas.src=new URL('./village-people.webp',import.meta.url).href;
}
export function setVillagePeopleAtlas(image){peopleAtlas=image;}
function personSprite(c,x,y,row,frame,dir,scale){
 if(!peopleAtlas||peopleAtlas.complete===false||!(peopleAtlas.naturalWidth||peopleAtlas.width))return false;
 c.save();c.translate(x,y);
 // A soft contact shadow keeps the rendered feet on the snow.
 const shadow=c.createRadialGradient(0,0,1,0,0,19);
 shadow.addColorStop(0,'#425b8380');shadow.addColorStop(1,'#425b8300');
 c.save();c.scale(1,.26);c.fillStyle=shadow;c.beginPath();c.arc(0,0,20,0,Math.PI*2);c.fill();c.restore();
 c.scale(dir,1);
 c.drawImage(peopleAtlas,frame*224,row*256,224,256,-112*scale,-242*scale,224*scale,256*scale);
 c.restore();return true;
}
const wrap=(n,m)=>((n%m)+m)%m;
const TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function oval(c,x,y,rx,ry,fill,stroke){
 c.beginPath();c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,TAU);
 c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke();}
}
function path(c,points,color,width){
 c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
 c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke();
}
function glow(c,x,y,r,a,b){
 const g=c.createRadialGradient(x-r*.3,y-r*.4,1,x,y,r);
 g.addColorStop(0,a);g.addColorStop(1,b);return g;
}
function child(c,x,y,t,dir,color,throwing,id,throwProgress){
 const frame=throwing?8+Math.min(3,Math.floor(throwProgress*4)):wrap(Math.floor(t*1.43*8),8);
 if(personSprite(c,x,y,id,frame,dir,.36))return;
 const run=t*9,bob=Math.abs(Math.sin(run))*2.4;
 c.save();c.translate(x,y);c.scale(1.55,1.55);oval(c,0,1,13,3,'#657ca555');c.scale(dir,1);c.translate(0,-bob);
 const stride=Math.sin(run)*8;
 for(const [side,dx] of [[-1,-stride],[1,stride]]){
  path(c,[[side*3,-15],[dx*.65,-8],[dx,-3]],side<0?'#344c7e':'#50699b',5);
  oval(c,dx+2,-2,5.5,2.8,'#57464b');
 }
 path(c,[[-5,-26],[-10+stride*.35,-19],[-12+stride*.6,-17]],color[1],5);
 oval(c,0,-21,8.5,11,glow(c,0,-22,13,color[0],color[1]),color[1]);
 const arm=throwing?[-3,-39]:[10-stride*.6,-17];
 path(c,[[5,-26],[8,-23],arm],color[0],5);
 oval(c,arm[0],arm[1],3,3,'#f5c39c');
 path(c,[[-7,-29],[4,-29],[8,-28]],'#ffce69',3.5);
 path(c,[[-6,-29],[-13,-26],[-17-Math.sin(run)*2,-27]],'#ffce69',3);
 oval(c,1,-36,8,8.3,glow(c,0,-37,11,'#ffe0b6','#cb8b6c'),'#9e6d58');
 oval(c,4,-36,1.2,1.7,'#354252');oval(c,8,-34,2,1.6,'#f19d88');
 oval(c,0,-42,9.5,4.5,color[0],color[1]);oval(c,-3,-46,3,3,'#fff1d3');
 path(c,[[-8,-40],[7,-40]],'#f5d68e',2.6);c.restore();
}
function pet(c,x,y,t,dir,cat){
 c.save();c.translate(x,y);c.scale(1.45,1.45);oval(c,0,1,17,3,'#627da74d');c.scale(dir,1);
 const run=t*12,b=Math.abs(Math.sin(run))*3;c.translate(0,-b);
 const fur=cat?'#8993a6':'#cf8748',dark=cat?'#586477':'#985529';
 path(c,[[-12,-13],[-19,-16-Math.sin(run*.5)*3],[-22,-20]],dark,cat?3.5:5);
 for(let i=0;i<4;i++){
  const bx=i<2?-8:8,dx=Math.sin(run+i*Math.PI)*5;
  path(c,[[bx,-10],[bx+dx,-3],[bx+dx+2,-1]],i%2?fur:dark,3.6);
 }
 oval(c,0,-13,15,8,glow(c,0,-15,19,cat?'#d2d7e2':'#ffcf8b',fur),dark);
 oval(c,12,-19,8,8,fur,dark);
 if(cat){
  for(const a of [8,15]){
   c.beginPath();c.moveTo(a-3,-24);c.lineTo(a,-31);c.lineTo(a+4,-23);c.closePath();c.fillStyle=fur;c.fill();
  }
 }else{oval(c,7,-21,3.5,7,dark);}
 oval(c,18,-17,5,3.8,cat?'#e1dbe0':'#f7d6a6');
 oval(c,15,-21,1.3,1.7,'#273344');oval(c,22,-18,1.8,1.7,'#384052');
 if(!cat)path(c,[[6,-14],[12,-13]],'#cf4550',2.4);
 c.restore();
}
function adult(c,x,y,t,side,color,id){
 const frame=wrap(Math.floor(t*1.15*8),8);
 if(personSprite(c,x,y,3+id,frame,side,.38))return;
 c.save();c.translate(x,y);c.scale(side*1.5,1.5);
 const sway=Math.sin(t*2.4)*1.7;
 oval(c,0,2,15,4,'#586d9655');
 path(c,[[0,-12],[9,-8],[11,0]],'#49526d',5);
 path(c,[[-4,-12],[2,-7],[2,1]],'#344462',5);
 c.save();c.translate(0,-12);c.rotate(Math.sin(t*2.2)*.07);c.translate(0,12);
 oval(c,-2,-22,9,13,glow(c,-3,-23,15,color[0],color[1]));
 c.save();c.translate(sway,-37+Math.sin(t*2)*.7);
 oval(c,0,0,7.5,8.3,glow(c,0,0,11,'#ffdfb2','#bc805f'));
 oval(c,4,-1,1.2,1.5,'#304052');oval(c,-1,-7,9,4.5,color[0],color[1]);
 c.restore();
 const handY=-23+Math.sin(t*3+side)*5;
 path(c,[[4,-27],[10,-21],[16,handY]],color[0],4.8);
 oval(c,16,handY,3,3,'#e6ae86');
 path(c,[[17,handY],[25,handY-1]],'#75543e',1.6);
 oval(c,26,handY-1,2.5,2,'#ffcf79');
 const wave=Math.sin(t*3.4)*5;
 path(c,[[-7,-27],[-13,-24+wave*.5],[-16,-30+wave]],color[1],4.6);
 oval(c,-16,-30+wave,2.8,2.8,'#e6ae86');
 c.restore();c.restore();
}
function fire(c,x,y,t){
 c.save();c.translate(x,y);c.scale(1.5,1.5);oval(c,0,2,23,5,'#647da655');
 path(c,[[-14,0],[13,-4]],'#69452f',5);path(c,[[-12,-4],[13,1]],'#956241',4);
 const light=c.createRadialGradient(0,-9,1,0,-9,31);
 light.addColorStop(0,'#ffb65365');light.addColorStop(1,'#ff9d3100');
 oval(c,0,-9,31,22,light);
 for(let i=0;i<4;i++){
  const a=i*1.8,h=12+Math.sin(t*7+a)*4;
  c.beginPath();c.moveTo(-10+i*5,-3);
  c.quadraticCurveTo(-13+i*5,-11,-7+i*5+Math.sin(t*5+a)*3,-h);
  c.quadraticCurveTo(0+i*4,-11,0+i*4,-3);c.closePath();
  c.fillStyle=i%2?'#ffcf56':'#f07831';c.fill();
 }
 for(let i=0;i<5;i++){
  const f=(t*.18+i/5)%1;
  oval(c,Math.sin(t*.8+i)*4+f*8,-17-f*29,2+f*4,2+f*3,'rgba(220,230,246,'+(.22*(1-f))+')');
 }
 c.restore();
}
function snowman(c,x,y,s){
 c.save();c.translate(x,y);c.scale(s,s);
 oval(c,0,1,13,3,'#7185ae55');
 oval(c,0,-9,11,10,glow(c,0,-9,14,'#fff','#afcce9'),'#a1bddb');
 oval(c,0,-24,8,7.5,glow(c,0,-24,11,'#fff','#b4d0e8'));
 path(c,[[-6,-19],[6,-19],[8,-13]],'#cf4a56',3);
 oval(c,-2,-25,1,1,'#34475b');oval(c,3,-25,1,1,'#34475b');
 path(c,[[2,-22],[7,-21]],'#ed9248',2);
 path(c,[[-7,-13],[-14,-17]],'#745842',1.6);path(c,[[7,-13],[14,-17]],'#745842',1.6);
 c.restore();
}
export function drawVillageLife(c,width,time,reduced=false){
 const t=reduced?0:time*VILLAGE_LIFE_SPEED;
 snowman(c,width*.12,350,1.35);snowman(c,width*.87,350,1.45);
 // Each child traverses the full village, with independent turning points.
 const kids=[
  {phase:0,speed:.36,y:382,col:['#599fda','#285c9a']},
  {phase:2.1,speed:.31,y:402,col:['#ec787b','#a53453']},
  {phase:4.2,speed:.4,y:390,col:['#8bc663','#437f46']}
 ];
 const positions=kids.map(k=>{
  const a=t*k.speed+k.phase;
  return {x:width*(.045+.91*(.5-.5*Math.cos(a))),y:k.y+Math.sin(a*1.7)*3,dir:Math.sin(a)>=0?1:-1};
 });
 const actors=kids.map((k,i)=>({y:positions[i].y,draw:()=>{
  const p=positions[i],cycle=(t*.42+i*.33)%1,throwing=cycle>.56&&cycle<.82;
  const target=positions[(i+1)%3];
  child(c,p.x,p.y,t+i,throwing?(target.x>=p.x?1:-1):p.dir,k.col,throwing,i,clamp((cycle-.56)/.26,0,1));
  if(cycle>.68&&cycle<.96){
   const f=clamp((cycle-.68)/.28,0,1),q=positions[(i+1)%3];
   const x=p.x+(q.x-p.x)*f,y=p.y-53+(q.y-p.y)*f-30*Math.sin(f*Math.PI);
   oval(c,x,y,2.7,2.7,'#f8fdff','#bed9ee');
   if(f>.85)for(let j=0;j<4;j++)oval(c,x+Math.cos(j*1.57)*5,y+Math.sin(j*1.57)*4,1,1,'#e8f6ff');
  }
 }}));
 const chase=t*.44;
 for(const [i,cat] of [[0,false],[1,true]]){
  const a=chase+i*.42,x=width*(.06+.88*(.5-.5*Math.cos(a))),y=420-i*5;
  actors.push({y,draw:()=>pet(c,x,y,t+i,Math.sin(a)>=0?1:-1,cat)});
 }
 const fx=width*.53,fy=364;
 for(const [id,[dx,dy,side,col]] of [
  [-28,-6,1,['#cc7354','#8f4036']], [25,-6,-1,['#e1ac58','#9a693e']],
  [-17,10,1,['#668fbc','#3b5c91']], [18,11,-1,['#9b81c0','#63518d']]
 ].entries()){
  actors.push({y:fy+dy,draw:()=>adult(c,fx+dx*1.55,fy+dy*1.5,t+dx,side,col,id)});
 }
 actors.push({y:fy+4,draw:()=>fire(c,fx,fy,reduced?0:time)});
 actors.sort((a,b)=>a.y-b.y).forEach(a=>a.draw());
}
