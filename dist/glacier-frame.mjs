import {projectPoint} from './arena-perspective.mjs';

function polygon(c,pts,fill,stroke){
 c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
 c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke();}
}
// Frame geometry stays outside the playable grid; it never changes collision.
export function glacierFrameEdges(w,h,tile){
 const paths=[];
 for(let x=0;x<w;x+=tile){
  const end=Math.min(w,x+tile);
  paths.push({side:'top',a:projectPoint(x,0,w,h),b:projectPoint(end,0,w,h),dx:0,dy:-24});
  paths.push({side:'bottom',a:projectPoint(x,h,w,h),b:projectPoint(end,h,w,h),dx:0,dy:19});
 }
 for(let y=0;y<h;y+=tile){
  const end=Math.min(h,y+tile);
  paths.push({side:'left',a:projectPoint(0,y,w,h),b:projectPoint(0,end,w,h),dx:-27,dy:0});
  paths.push({side:'right',a:projectPoint(w,y,w,h),b:projectPoint(w,end,w,h),dx:27,dy:0});
 }
 return paths;
}
function block(c,e){
 const {a,b,dx,dy}=e;
 const a0=[a.x,a.y],b0=[b.x,b.y],ao=[a.x+dx,a.y+dy],bo=[b.x+dx,b.y+dy];
 polygon(c,[a0,b0,bo,ao],e.side==='bottom'?'#5797c4':'#65afd2','#5c99bb');
 polygon(c,[ao,bo,[bo[0],bo[1]+7],[ao[0],ao[1]+7]],'#4387b3','#3f7ea5');
 c.beginPath();c.moveTo(ao[0]+(b.x-a.x)*.08,ao[1]+(b.y-a.y)*.08);
 c.lineTo(bo[0]-(b.x-a.x)*.08,bo[1]-(b.y-a.y)*.08);
 c.strokeStyle='#f1fbff';c.lineWidth=4;c.lineCap='round';c.stroke();
}
function lantern(c,p){
 const x=p.x,y=p.y;c.save();c.translate(x,y);c.scale(1.65,1.65);c.shadowColor='#f6bc63';c.shadowBlur=10;
 polygon(c,[[-6,-4],[6,-4],[5,-18],[-5,-18]],'#ffd988','#815535');c.shadowBlur=0;
 polygon(c,[[-8,-18],[8,-18],[4,-23],[-4,-23]],'#5e4938','#50352a');
 c.fillStyle='#6c5140';c.fillRect(-7,-4,14,3);c.fillStyle='#fff4d0';c.fillRect(-2,-16,4,9);c.restore();
}
export function drawGlacierFrame(c,w,h,tile){
 c.save();for(const e of glacierFrameEdges(w,h,tile))block(c,e);
 for(const [x,y] of [[0,0],[w,0],[0,h],[w,h]])lantern(c,projectPoint(x,y,w,h));
 c.restore();
}
