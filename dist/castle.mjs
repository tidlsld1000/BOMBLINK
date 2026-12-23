import {drawHouseCastle} from './house-castle.mjs?v=052';
// Projected 3D castle geometry. Coordinates are independent of the game grid.
const TAU=Math.PI*2;
const palettes=[
 {roof:'#286bd0',lit:'#72c5ff',mid:'#398ff0',shade:'#163b83',deep:'#102959'},
 {roof:'#249a62',lit:'#81ecad',mid:'#45c782',shade:'#14613f',deep:'#103d30'}
];
const stone=['#e7d4a8','#c2a57b','#f6e8c6'];
const gold='#e6b65b', darkGold='#806038', edge='#594b3c';
function project([x,y,z]){return [60+(x-y)*.53,29+(x+y)*.65-z*.76]}
function polygon(c,points,fill,stroke=null,width=.7){
 c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
 if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function face(c,points,fill,stroke=edge,width=.7){polygon(c,points.map(project),fill,stroke,width)}
function line(c,points,color,width=.65){
 c.beginPath();points.map(project).forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
 c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function mixPoint(a,b,t){return a.map((v,i)=>v+(b[i]-v)*t)}
function wall(c,a,b,lo,hi,fill,detail=true){
 const p=(t,z)=>{const [x,y]=mixPoint(a,b,t);return [x,y,z]};
 face(c,[p(0,lo),p(1,lo),p(1,hi),p(0,hi)],fill);
 if(!detail)return;
 for(let z=lo+5,row=0;z<hi-1;z+=5,row++){
  line(c,[p(0,z),p(1,z)],'#866d504d',.55);
  for(let t=(row%2?.18:.36);t<.98;t+=.36)line(c,[p(t,z-4.7),p(t,z)],'#866d504d',.55);
 }
}
function box(c,x,y,w,d,lo,hi,colors,detail=true){
 wall(c,[x+w,y],[x+w,y+d],lo,hi,colors[0],detail);
 wall(c,[x,y+d],[x+w,y+d],lo,hi,colors[1],detail);
 face(c,[[x,y,hi],[x+w,y,hi],[x+w,y+d,hi],[x,y+d,hi]],colors[2],edge);
}
function arch(c,x,y,z,span,height,plane,fill,stroke){
 const p=(u,v)=>plane==='x'?[x,y+u,z+v]:[x+u,y,z+v];
 const pts=[p(-span/2,0),p(span/2,0),p(span/2,height-span/2)];
 for(let i=0;i<=8;i++){const a=i*Math.PI/8;pts.push(p(Math.cos(a)*span/2,height-span/2+Math.sin(a)*span/2))}
 face(c,pts,fill,stroke,1);
}
function star(c,x,y,z,r){
 const [sx,sy]=project([x,y,z]),pts=[];
 for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.43:r;pts.push([sx+Math.cos(a)*rr,sy+Math.sin(a)*rr])}
 polygon(c,pts,'#ffdc78','#a17332',.65);
}
function roof(c,x,y,r,z,top,p){
 const sides=10;
 const ring=(height,rad)=>Array.from({length:sides},(_,i)=>{
  const a=TAU*i/sides;return [x+Math.cos(a)*rad,y+Math.sin(a)*rad,height];
 });
 const low=ring(z,r),mid=ring(z+(top-z)*.48,r*.53),tip=[x,y,top];
 // Draw the visible facets from the far side toward the viewer.
 const order=Array.from({length:sides},(_,i)=>i).sort((a,b)=>
  (low[a][0]+low[a][1]+low[(a+1)%sides][0]+low[(a+1)%sides][1])-
  (low[b][0]+low[b][1]+low[(b+1)%sides][0]+low[(b+1)%sides][1]));
 for(const i of order){
  const j=(i+1)%sides,shade=[p.mid,p.roof,p.shade,p.shade,p.roof,p.lit,p.lit,p.mid,p.roof,p.shade][i];
  face(c,[low[i],low[j],mid[j],mid[i]],shade,p.deep,.55);
  face(c,[mid[i],mid[j],tip],shade,p.deep,.55);
 }
 const snow=ring(z+(top-z)*.73,r*.28);
 for(let i=0;i<sides;i++){const j=(i+1)%sides;face(c,[snow[i],snow[j],tip],i<5?'#d3efff':'#f2fbff',null)}
 for(const f of [.2,.4]){
  const rr=r*(1-f*.95),rring=ring(z+(top-z)*f,rr);
  for(let i=0;i<sides;i++)if(low[i][0]+low[i][1]>x+y-2)line(c,[rring[i],rring[(i+1)%sides]],'#d1efff66',.55);
 }
 for(let i=0;i<sides;i++)line(c,[low[i],low[(i+1)%sides]],gold,1.15);
 line(c,[[x,y,top],[x,y,top+4]],darkGold,1);
 star(c,x,y,top+5,3.3);
}
function tower(c,x,y,r,lo,wallTop,roofTop,p){
 const n=12,ring=(z,rad)=>Array.from({length:n},(_,i)=>[x+Math.cos(TAU*i/n)*rad,y+Math.sin(TAU*i/n)*rad,z]);
 const bottom=ring(lo,r),upper=ring(wallTop,r);
 // Only the near-facing facets of each round tower are visible.
 for(let i=0;i<n;i++){
  const j=(i+1)%n,normal=Math.cos(TAU*(i+.5)/n)+Math.sin(TAU*(i+.5)/n);
  if(normal<=0)continue;
  const tone=normal>1.15?'#d2b78d':i<3?'#e8d5ad':'#f3e3be';
  face(c,[bottom[i],bottom[j],upper[j],upper[i]],tone,edge,.55);
  for(let z=lo+5;z<wallTop-1;z+=5){
   const rr=ring(z,r);line(c,[rr[i],rr[j]],'#8b73535c',.55);
  }
 }
 face(c,upper,'#f5dfae',edge,.65);
 const ledge=ring(wallTop+.8,r*1.16),under=ring(wallTop-1.8,r*1.16);
 for(let i=0;i<n;i++){
  const j=(i+1)%n;
  if(Math.cos(TAU*(i+.5)/n)+Math.sin(TAU*(i+.5)/n)>0)
   face(c,[under[i],under[j],ledge[j],ledge[i]],gold,darkGold,.55);
 }
 arch(c,x+r+.03,y,wallTop-13,3.5,8,'x','#ffcf71',darkGold);
 arch(c,x,y+r+.03,wallTop-13,3.5,8,'y','#e5a943',darkGold);
 roof(c,x,y,r*1.55,wallTop+1,roofTop,p);
}
function banner(c,x,y,z,p){
 const pts=[[x,y-3,z],[x,y+3,z],[x,y+3,z-13],[x,y,z-16],[x,y-3,z-13]];
 face(c,pts,p.roof,gold,.8);
 face(c,[[x+.05,y-1,z-7],[x+.05,y,z-5],[x+.05,y+1,z-7],[x+.05,y,z-10]],gold,null);
 line(c,[[x,y-4,z+1],[x,y+4,z+1]],gold,1);
}
export function drawCastle3D(c,area,team,tile,hp,maxHp,shield=false){
 if(drawHouseCastle(c,area,team,tile,hp,maxHp,shield))return;
 const x=area.x*tile,y=area.y*tile,w=area.w*tile,h=area.h*tile,p=palettes[team];
 c.save();c.translate(x,y);
 // Mirror the view so each entrance faces the centre of the field.
 if(team===1){c.translate(w,0);c.scale(-1,1)}
 c.scale(w/120,h/180);
 // A soft offset shadow follows the footprint of the stone foundation.
 c.save();c.shadowColor='#071b2a66';c.shadowBlur=3;
 polygon(c,[[1,1,0],[99,1,0],[99,99,0],[1,99,0]].map(project).map(([a,b])=>[a+1.5,b+3]),'#10293b55');c.restore();
 box(c,1,1,98,98,0,5,['#697581','#788894','#a8bac0'],false);
 box(c,3,3,94,94,5,8,['#b69c74','#cbb28a','#e5d4ae'],false);
 // Courtyard paving.
 for(let i=12;i<95;i+=10){
  line(c,[[i,4,8.1],[i,96,8.1]],'#a6907259',.55);
  line(c,[[4,i,8.1],[96,i,8.1]],'#a6907259',.55);
 }
 tower(c,17,17,7,8,36,51,p);
 box(c,28,27,43,43,8,46,stone);
 // The main entrance and lit windows sit on the visible wall planes.
 arch(c,71.08,49,8,15,25,'x',p.deep,gold);
 line(c,[[71.15,49,9],[71.15,49,27]],gold,.75);
 arch(c,71.1,35,30,5,10,'x','#ffd87e',darkGold);
 arch(c,71.1,63,30,5,10,'x','#ffd87e',darkGold);
 for(const xx of [38,50,62])arch(c,xx,70.1,29,5,11,'y','#edb456',darkGold);
 box(c,26,25,47,47,45,48,[darkGold,gold,'#f8db94'],false);
 // Battlements surround the tall central spire.
 for(const v of [30,39,48,57,66]){
  box(c,69,v,3,4,48,52,stone,false);
  box(c,v,68,4,3,48,52,stone,false);
 }
 tower(c,49,47,11,48,70,93,p);
 tower(c,17,81,8,8,34,51,p);
 tower(c,81,17,8,8,34,51,p);
 banner(c,71.3,59,38,p);
 tower(c,82,82,8,8,27,42,p);
 // Three ports remain aligned with the game tiles.
 for(let row=0;row<3;row++){
  const py=(row+.5)*60;
  polygon(c,[[112,py-5],[118,py],[112,py+5]],p.mid,p.deep,.8);
  polygon(c,[[113,py-2],[116,py],[113,py+2]],gold);
 }
 if(maxHp>0){
  c.fillStyle='#26333d';c.fillRect(10,170,100,8);
  if(hp>0){c.fillStyle=p.mid;c.fillRect(12,172,96*Math.max(0,Math.min(1,hp/maxHp)),4)}
 }
 if(shield){c.strokeStyle='#a8e8ff';c.lineWidth=2;c.strokeRect(2,2,116,176)}
 c.restore();
}
