// Original four-legged animal sprites. Each leg follows a diagonal walking gait.
const ANIMALS=Object.freeze([
 Object.freeze({name:'토끼',coat:'#e8c7aa',light:'#fff0db',dark:'#a67560',accent:'#ed9da8',scale:.83,damage:50}),
 Object.freeze({name:'늑대',coat:'#788b9f',light:'#dce7eb',dark:'#435569',accent:'#bd8d9b',scale:.98,damage:80}),
 Object.freeze({name:'호랑이',coat:'#e99a3c',light:'#ffe0a2',dark:'#995022',accent:'#51372b',scale:1.08,damage:150})
]);
export const animalStyle=level=>ANIMALS[level]??ANIMALS[0];
function ellipse(c,x,y,rx,ry,fill,stroke=null,w=1){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();
 if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke();}
}
function path(c,points,fill,stroke=null,w=1){
 c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();
 if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke();}
}
function curve(c,points,color,w=1){
 c.beginPath();c.moveTo(points[0][0],points[0][1]);
 for(const p of points.slice(1))c.quadraticCurveTo(...p);
 c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';c.stroke();
}
function leg(c,x,y,swing,far,p){
 const endX=x+swing,endY=y+9-Math.abs(swing)*.3;
 curve(c,[[x,y],[x+swing*.2,y+5,endX,endY]],far?p.dark:p.coat,4.1);
 ellipse(c,endX+1.3,endY,4,2.5,far?p.dark:p.light,'#45352e',.8);
}
function side(c,level,p,phase,moving){
 const ink='#49362d',s=moving?Math.sin(phase*Math.PI*2)*3.2:0;
 // Far legs are painted first, with opposite diagonal pairs in step.
 leg(c,-11,3,-s,true,p);leg(c,8,3,s,true,p);
 if(level===0){ellipse(c,-19,1,5.5,5.5,'#fff3e4',ink);}
 else{
  c.beginPath();c.moveTo(-15,-1);c.quadraticCurveTo(-23,-13,-25,-5);c.quadraticCurveTo(-26,4,-17,7);
  c.strokeStyle=p.dark;c.lineWidth=6;c.lineCap='round';c.stroke();
  curve(c,[[-24,-7],[-24,-3,-23,0]],p.light,2.8);
 }
 ellipse(c,-3,0,15,9,p.coat,ink,1.2);
 ellipse(c,-5,-4,8,3.5,p.light);
 if(level===2){
  for(const x of [-12,-5,2])path(c,[[x,-8],[x+4,-8],[x+1,-1],[x-1,1]],p.accent);
 }
 leg(c,-12,4,s,false,p);leg(c,7,4,-s,false,p);
 ellipse(c,10,-5,9,8,p.coat,ink,1.2);
 if(level===0){
  for(const [x,y,tilt] of [[5,-19,-.25],[12,-20,.12]]){
   c.save();c.translate(x,y);c.rotate(tilt);
   ellipse(c,0,0,3.4,8,p.coat,ink,.9);ellipse(c,0,-.3,1.7,5.8,p.accent);c.restore();
  }
 }else{
  for(const x of [5,13]){
   if(level===1)path(c,[[x-4,-10],[x-2,-18],[x+3,-11]],p.coat,ink,1);
   else{ellipse(c,x,-12,3.6,4.1,p.coat,ink,1);ellipse(c,x,-12,1.8,2.3,p.accent);}
  }
 }
 ellipse(c,16,-2,5.5,4,p.light,ink,.8);
 ellipse(c,13,-7,1.55,1.8,ink);ellipse(c,13.4,-7.6,.5,.6,'#fff');
 ellipse(c,20,-3,1.7,1.3,ink);
 if(level===1)path(c,[[15,1],[18,1],[16,5]],'#fff9e8',ink,.7);
 if(level===2){
  for(const x of [13.5,17])path(c,[[x,1],[x+2,1],[x+1,4.5]],'#fff9e8',ink,.65);
  curve(c,[[6,-8],[8,-6,8,-4]],p.accent,1.7);
 }
}
function vertical(c,level,p,dir,phase,moving){
 const ink='#49362d',s=moving?Math.sin(phase*Math.PI*2)*2.8:0,front=dir===2;
 for(const side of [-1,1]){
  ellipse(c,side*10,-5+side*s,3.4,5,p.dark,ink,.9);
  ellipse(c,side*10,6-side*s,3.8,5,p.coat,ink,.9);
 }
 ellipse(c,0,-3,10,14,p.coat,ink,1.2);
 if(level===2)for(const y of [-12,-6,0])for(const side of [-1,1])
  path(c,[[side*9,y],[side*4,y+2],[side*8,y+4]],p.accent);
 if(!front){
  ellipse(c,0,-14,6,5,level===0?p.light:p.dark,ink,.8);
 }
 const hy=front?9:-11;
 ellipse(c,0,hy,10,8,p.coat,ink,1.1);
 for(const side of [-1,1]){
  if(level===0){ellipse(c,side*4,hy-9,2.8,7,p.coat,ink,.8);ellipse(c,side*4,hy-10,1.4,4.5,p.accent);}
  else if(level===1)path(c,[[side*2,hy-5],[side*5,hy-14],[side*9,hy-5]],p.coat,ink,.8);
  else ellipse(c,side*7,hy-6,3.5,4,p.coat,ink,.8);
 }
 if(front){
  ellipse(c,0,hy+3,6,3.6,p.light,ink,.7);
  for(const side of [-1,1])ellipse(c,side*4,hy-1,1.4,1.7,ink);
  ellipse(c,0,hy+1,1.7,1.3,ink);
  if(level>0)for(const x of level===1?[1]:[-2,1])path(c,[[x,hy+5],[x+2,hy+5],[x+1,hy+8]],'#fff9e8',ink,.5);
 }
}
export function drawAnimalCore(c,x,y,level,teamColor,dir=1,phase=0,moving=false){
 const p=animalStyle(level);
 c.save();c.translate(x,y);c.scale(p.scale,p.scale);
 ellipse(c,0,13,17,5,'#20344755',teamColor,2);
 c.translate(0,moving?-Math.abs(Math.sin(phase*Math.PI*4))*1.2:0);
 if(dir===0||dir===2)vertical(c,level,p,dir,phase,moving);
 else{if(dir===3)c.scale(-1,1);side(c,level,p,phase,moving);}
 c.restore();
}
