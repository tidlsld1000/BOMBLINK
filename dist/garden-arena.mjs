const TAU=Math.PI*2;
function poly(c,points,fill,stroke){
 c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
 c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1.2;c.stroke();}
}
function oval(c,x,y,rx,ry,fill,stroke){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fillStyle=fill;c.fill();
 if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke();}
}
export function drawGardenBlock(c,x,y,t){
 c.save();c.translate(x*t,y*t);c.scale(t/48,t/48);
 oval(c,25,43,24,5,'#6b553e55');
 // Front, right side and sloping top form a raised stone block.
 const front=c.createLinearGradient(0,11,0,43);front.addColorStop(0,'#ffe47b');front.addColorStop(1,'#d89428');
 poly(c,[[2,15],[36,15],[36,43],[2,43]],front,'#b77d24');
 poly(c,[[36,15],[46,7],[46,34],[36,43]],'#bf8124','#a46b20');
 poly(c,[[2,15],[12,5],[46,5],[36,15]],'#fff09a','#d7a346');
 poly(c,[[5,14],[13,8],[42,8],[35,14]],'#ffe17a');
 c.strokeStyle='#fff0a3';c.lineWidth=1.6;c.strokeRect(6,19,26,20);
 // An embossed heart catches the light on the front face.
 c.beginPath();c.moveTo(19,35);c.bezierCurveTo(15,32,9,28,12,24);
 c.bezierCurveTo(15,21,18,24,19,26);c.bezierCurveTo(21,22,26,22,27,25);
 c.bezierCurveTo(29,29,23,33,19,35);c.fillStyle='#ffd968';c.fill();c.strokeStyle='#e4a238';c.lineWidth=1.4;c.stroke();
 c.restore();
}
export function drawGardenTree(c,x,y,t){
 c.save();c.translate(x*t,y*t);c.scale(t/48,t/48);
 oval(c,25,43,23,5,'#495c3e55');
 poly(c,[[20,28],[28,28],[29,43],[19,43]],'#956039','#664a31');
 const crown=c.createRadialGradient(17,13,2,25,22,23);
 crown.addColorStop(0,'#a3e954');crown.addColorStop(.48,'#54b535');crown.addColorStop(1,'#237b37');
 oval(c,24,23,20,17,crown,'#327d32');
 for(const [a,b,r] of [[9,24,7],[15,33,8],[26,34,8],[37,29,8],[38,17,7],[26,11,9],[15,14,8]]){
  const g=c.createRadialGradient(a-2,b-3,1,a,b,r);
  g.addColorStop(0,'#8ed94e');g.addColorStop(1,'#3b9c36');oval(c,a,b,r,r*.82,g);
 }
 c.restore();
}
