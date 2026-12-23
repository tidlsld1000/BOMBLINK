import {electricPulse} from './water-visual-style.mjs?v=056';
// Water is painted in world coordinates so adjacent tiles share the same reflections.
const hash=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
function ellipse(c,x,y,rx,ry,fill){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();
}
export function createWaterTexture(makeCanvas=()=>document.createElement('canvas')){
 const tile=makeCanvas();tile.width=240;tile.height=144;
 const c=tile.getContext('2d');
 const base=c.createLinearGradient(0,0,0,144);
 for(const [n,col] of [[0,'#75b6d8cf'],[.22,'#b0d7e5cf'],[.46,'#519ac0dd'],[.68,'#84c4d9cc'],[1,'#367fa6d9']])base.addColorStop(n,col);
 c.fillStyle=base;c.fillRect(0,0,240,144);
 // Broken reflections of the warm village lights.
 for(let i=0;i<125;i++){
  const x=hash(i+20)*240,y=hash(i+800)*144;
  const warm=Math.abs(x-53)<19||Math.abs(x-163)<25;
  c.fillStyle=warm&&i%3===0?'#f9d6a474':i%3?'#d4eff575':'#276e9c65';
  c.fillRect(x,y,2+hash(i+91)*14,.55+hash(i+78)*1.5);
 }
 // Fine, irregular caustics beneath the surface.
 for(let i=0;i<47;i++){
  const x=hash(i+2100)*240,y=hash(i+2400)*144,r=4+hash(i+2600)*11;
  c.beginPath();c.moveTo(x-r,y);
  c.quadraticCurveTo(x-r*.3,y-2.7,x+r*.15,y-1);
  c.quadraticCurveTo(x+r*.65,y+1.8,x+r,y);
  c.strokeStyle=i%3?'#d4f6ff55':'#226a9b55';c.lineWidth=.65;c.stroke();
 }
 return tile;
}
function edgePath(c,x,y,t,open){
 const l=open(-1,0)?2:0,r=open(1,0)?2:0,u=open(0,-1)?2:0,d=open(0,1)?2:0;
 const x0=x+l,x1=x+t-r,y0=y+u,y1=y+t-d;
 c.beginPath();c.moveTo(x0,y0);
 if(u)c.quadraticCurveTo(x+t*.45,y0-2,x1,y0);else c.lineTo(x1,y0);
 if(r)c.quadraticCurveTo(x1+2,y+t*.55,x1,y1);else c.lineTo(x1,y1);
 if(d)c.quadraticCurveTo(x+t*.56,y1+2,x0,y1);else c.lineTo(x0,y1);
 if(l)c.quadraticCurveTo(x0-2,y+t*.45,x0,y0);else c.lineTo(x0,y0);
 c.closePath();
}
export function drawWaterSurface(c,water,elapsed,texture,texturePattern,t=48,reduced=false){
 const has=(x,y)=>water.has(x+','+y);
 for(const w of water.values()){
  const x=w.x*t,y=w.y*t,open=(dx,dy)=>!has(w.x+dx,w.y+dy);
  const seed=w.x*19+w.y*113,phase=reduced?0:elapsed;
  c.save();
  edgePath(c,x,y,t,open);c.clip();
  c.fillStyle=texturePattern||'#69b4d6';c.fillRect(x-2,y-2,t+4,t+4);
  // Ripples travel gently without flashing the whole tile.
  for(let i=0;i<2;i++){
   const cx=x+8+hash(seed+i*27)*32,cy=y+8+hash(seed+i*39+10)*32;
   const f=(hash(seed+i*71+42)+phase*.17)%1,rx=2+f*10,ry=rx*.32;
   c.beginPath();c.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);
   c.strokeStyle='rgba(225,250,255,'+(.55*(1-f))+')';c.lineWidth=.9;c.stroke();
   ellipse(c,cx-1,cy-1,1.5,.65,'#e9fbffb0');
  }
  if(w.electric){
   c.fillStyle='rgba(255,213,25,'+electricPulse(elapsed,reduced)+')';c.fillRect(x,y,t,t);
   const f=reduced?0:Math.floor(phase*8)%3;
   c.beginPath();c.moveTo(x+3,y+29);c.lineTo(x+15,y+18+f*2);
   c.lineTo(x+21,y+25);c.lineTo(x+29,y+13);c.lineTo(x+44,y+8);
   c.strokeStyle='#fffce0';c.shadowColor='#ffd018';c.shadowBlur=12;c.lineWidth=2.7;c.stroke();
  }
  c.restore();
  // Bright waterline only along exposed sides.
  c.save();c.strokeStyle=w.electric?'#fff39b':'#d9f6ff9c';c.lineWidth=w.electric?2:1.2;c.beginPath();
  if(open(0,-1)){c.moveTo(x+3,y+2);c.quadraticCurveTo(x+t*.45,y,x+t-3,y+2);}
  if(open(-1,0)){c.moveTo(x+2,y+3);c.lineTo(x+2,y+t-3);}
  if(open(1,0)){c.moveTo(x+t-2,y+3);c.lineTo(x+t-2,y+t-3);}
  if(open(0,1)){c.moveTo(x+3,y+t-2);c.quadraticCurveTo(x+t*.56,y+t,x+t-3,y+t-2);}
  c.stroke();c.restore();
 }
}
