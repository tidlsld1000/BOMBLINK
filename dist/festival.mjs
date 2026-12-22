// Original winter festival artwork. All wall positions come from the game map.
const S=60,TAU=Math.PI*2;
const hash=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)};
function poly(c,p,fill,stroke=null,w=1){
 c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
 if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
}
function ellipse(c,x,y,rx,ry,color){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fillStyle=color;c.fill();
}
function line(c,p,color,w=1){
 c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=w;c.stroke();
}
function snowPatch(c,x,y,rx,ry,seed){
 const pts=[];
 for(let i=0;i<18;i++){const a=i*TAU/18,r=.77+hash(seed+i)*.28;pts.push([x+Math.cos(a)*rx*r,y+Math.sin(a)*ry*r]);}
 c.beginPath();c.moveTo((pts[17][0]+pts[0][0])/2,(pts[17][1]+pts[0][1])/2);
 for(let i=0;i<18;i++){const q=pts[i],n=pts[(i+1)%18];c.quadraticCurveTo(q[0],q[1],(q[0]+n[0])/2,(q[1]+n[1])/2)}
 c.closePath();c.fillStyle='#b7cbd0';c.fill();
 c.save();c.translate(-1,-3);c.fillStyle='#edf5f7';c.fill();c.restore();
}
export function drawFestivalGround(c,width,height){
 const w=width*S,h=height*S;
 c.fillStyle='#d6a970';c.fillRect(0,0,w,h);
 for(let i=0;i<width*height*10;i++){
  const x=hash(i+17)*w,y=hash(i+9191)*h;
  ellipse(c,x,y,1+hash(i+72)*3,.7+hash(i+54)*1.4,i%3?'#c69660':'#e5bd86');
 }
 // Irregular snowbanks follow the perimeter, with smaller melting patches inside.
 for(let i=0;i<width;i++){
  snowPatch(c,i*S+22,9+hash(i+5)*10,45,21,i*31);
  snowPatch(c,i*S+38,h-8-hash(i+7)*10,46,22,i*37+900);
 }
 for(let i=1;i<height-1;i++){
  snowPatch(c,7,i*S,18,35,i*71);
  snowPatch(c,w-7,i*S,18,35,i*73);
 }
 // Windblown snow stretches along the inner paths.
 for(const [i,x,y,rx,ry] of [
  [1,.17,.18,56,15],[2,.36,.28,43,14],[3,.47,.40,48,16],
  [4,.55,.51,55,17],[5,.66,.64,51,16],[6,.77,.79,55,18],
  [7,.89,.87,43,15],[8,.20,.77,47,16],[9,.34,.66,39,13]
 ])snowPatch(c,w*x,h*y,rx,ry,i*83);
 for(let i=0;i<24;i++){
  const x=70+hash(i*7+93)*(w-140),y=55+hash(i*11+35)*(h-110);
  if(i%3===0)snowPatch(c,x,y,16+hash(i+8)*25,8+hash(i+9)*12,i*19+400);
  else{
   ellipse(c,x,y,5,2,'#ad8958');line(c,[[x-4,y-1],[x-6,y-6],[x-1,y-2],[x+1,y-7],[x+2,y-1],[x+6,y-5]],'#77964c',1.2);
  }
 }
}
function heart(c,x,y,s){
 c.beginPath();c.moveTo(x,y+s*.65);
 c.bezierCurveTo(x-s*1.5,y-s*.15,x-s*.7,y-s*1.1,x,y-s*.35);
 c.bezierCurveTo(x+s*.7,y-s*1.1,x+s*1.5,y-s*.15,x,y+s*.65);
 c.strokeStyle='#fff0a0';c.lineWidth=2.2;c.stroke();
}
function block(c,x,y){
 c.save();c.translate(x,y);
 ellipse(c,32,55,28,4,'#76552f66');
 // Raised front, narrow right face and illuminated top bevel.
 poly(c,[[4,19],[52,19],[56,52],[7,55]],'#c08724','#966421',1.5);
 poly(c,[[52,19],[58,10],[58,43],[56,52]],'#a66e1c','#92601b',1);
 const front=c.createLinearGradient(0,20,0,55);
 front.addColorStop(0,'#f2c13c');front.addColorStop(1,'#df9c24');
 poly(c,[[5,18],[52,18],[55,50],[8,52]],front,'#a97020',1);
 const top=c.createLinearGradient(0,3,0,22);
 top.addColorStop(0,'#ffe68a');top.addColorStop(1,'#f7c744');
 poly(c,[[9,4],[56,4],[58,10],[52,21],[4,21]],top,'#c48b28',1.3);
 line(c,[[9,6],[53,6],[49,17],[7,17]],'#fff0a2',1.6);
 line(c,[[10,24],[48,24],[51,46]],'#f8d666',1.5);
 heart(c,29,35,8);
 c.restore();
}
function fir(c,x,y,seed){
 c.save();c.translate(x,y);
 ellipse(c,1,13,18,5,'#79603966');
 c.fillStyle='#795333';c.fillRect(-3,4,6,10);
 for(let i=0;i<3;i++){
  const top=-30+i*10,span=8+i*5;
  poly(c,[[0,top],[-span,top+19],[-span*.65,top+18],[0,top+22],[span,top+19]],i===2?'#267345':i===1?'#308d4d':'#4ba55a','#225e38',1);
  poly(c,[[0,top],[-span*.7,top+14],[-2,top+11],[2,top+15],[span*.65,top+13]],'#dcefee');
 }
 if(seed%2===0)for(const [a,b] of [[-7,0],[6,3],[0,-10]])ellipse(c,a,b,2.2,2.2,'#df4941');
 c.restore();
}
export function drawFestivalWalls(c,walls){
 for(const [x,y] of [...walls].sort((a,b)=>a[1]-b[1]||a[0]-b[0]))block(c,x*S,y*S);
 // Trees are decoration on the outer blocks, never additional collision tiles.
 for(const [x,y] of walls)if((y===0||y===11)&&x>1&&x<18&&x%3===0)fir(c,x*S+29,y*S+12,x);
 const decorated=new Set(['3,2','4,2','5,2','14,2','15,2','16,2','6,5','13,5','3,9','4,9','15,9','16,9']);
 for(const [x,y] of walls)if(decorated.has(x+','+y))fir(c,x*S+29,y*S+10,x+y);
}
