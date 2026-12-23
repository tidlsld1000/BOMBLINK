import {drawFestivalGround} from './festival.mjs';
// Original festive illustrations, drawn directly on the game's canvas.
// Decoration is strictly visual: use exactly the existing wall coordinates.
const WORLD_W=900,WORLD_H=540,TILE=60;
const TAU=Math.PI*2;
const hash=(n)=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)};
function ellipse(c,x,y,rx,ry,fill,stroke=null,width=1){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fillStyle=fill;c.fill();
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function line(c,points,stroke,width=1){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.lineCap='round';c.lineJoin='round';c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
function shape(c,points,fill,stroke=null,width=1){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.lineJoin='round';c.stroke()}}
function rect(c,x,y,w,h,r,fill,stroke=null,width=1){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
function star(c,x,y,r,fill){const p=[];for(let k=0;k<10;k++){const a=-Math.PI/2+k*Math.PI/5,rr=k%2?r*.45:r;p.push([x+Math.cos(a)*rr,y+Math.sin(a)*rr])}shape(c,p,fill)}
function gift(c,x,y,w,h,col){rect(c,x,y,w,h,2,col,'#794e51',.8);rect(c,x+w*.44,y,w*.13,h,0,'#ffda75');rect(c,x,y+h*.34,w,h*.15,0,'#ffda75');line(c,[[x+w*.49,y],[x+w*.28,y-4],[x+w*.19,y-1],[x+w*.49,y],[x+w*.71,y-4],[x+w*.81,y-1],[x+w*.49,y]],'#f4c95e',1.5)}
function tree(c,x,y,t,seed){
 c.save();c.translate(x,y);
 ellipse(c,0,21,27,7,'#a5c3d3');ellipse(c,-2,19,24,6,'#f9fcff');
 rect(c,-4,9,8,15,2,'#8d5848');
 // Three tiers have an evergreen silhouette, snow caps and shadow for clear obstacle recognition.
 for(let i=0;i<3;i++){
  const top=-29+i*13,bw=13+i*5;
  shape(c,[[0,top],[-bw,top+24],[-bw+3,top+27],[bw-3,top+27],[bw,top+24]],i===2?'#235b52':i===1?'#2c7361':'#398469','#1e5248',1);
  shape(c,[[0,top],[-bw*.72,top+17],[-bw*.2,top+13],[0,top+18],[bw*.28,top+14],[bw*.76,top+17]],'#f8fdff');
 }
 for(const [i,ox,oy] of [[0,-7,-11],[1,8,-4],[2,-13,8],[3,13,10],[4,-5,16],[5,4,4]]){
  const colors=['#d84149','#ffd565','#6bd1e7'];const b=.55+.45*Math.sin(t*2+i+seed);
  c.save();c.shadowBlur=2+b*5;c.shadowColor=colors[(i+seed)%3];ellipse(c,ox,oy,2.7,2.7,colors[(i+seed)%3]);c.restore();
 }
 c.save();c.shadowBlur=7;c.shadowColor='#ffd774';star(c,0,-29,6.5,'#ffc949');c.restore();
 gift(c,-23,13,12,11,'#c83e52');gift(c,13,15,11,9,'#417f9b');c.restore();
}
function snowman(c,x,y,seed){
 c.save();c.translate(x,y);
 ellipse(c,0,22,26,7,'#a9c5d5');ellipse(c,0,19,23,7,'#f9fdff');
 line(c,[[-12,5],[-24,-3],[-26,-8]],'#795d42',2.2);line(c,[[12,5],[24,-4],[26,-10]],'#795d42',2.2);
 line(c,[[-24,-3],[-29,-4]],'#795d42',1.5);line(c,[[24,-4],[28,-4]],'#795d42',1.5);
 ellipse(c,0,8,16.5,15.5,'#fbfdff','#accbd9',1.1);
 ellipse(c,0,-11,12.3,12.3,'#ffffff','#bad5df',1);
 ellipse(c,-5,-13,1.9,2.1,'#243d52');ellipse(c,5,-13,1.9,2.1,'#243d52');
 shape(c,[[1,-10],[12,-7],[1,-6]],'#ee884a');
 for(let i=0;i<3;i++)ellipse(c,-4+i*3,-3+Math.abs(i-1)*-.7,.85,.85,'#425568');
 const scarf=seed%2?'#bb3948':'#357e70';
 rect(c,-12,-1,24,7,3,scarf);shape(c,[[7,4],[12,4],[14,15],[8,14]],scarf);line(c,[[-6,2],[-2,2],[2,2],[6,2]],'#f1cf94',1.1);
 for(let i=0;i<2;i++)ellipse(c,-1,8+i*6,2,2,'#3c5261');
 rect(c,-13,-25,26,5,2,'#273f52');rect(c,-9,-33,18,11,3,'#273f52');rect(c,-9,-26,18,3,0,scarf);
 c.restore();
}
export function drawWinterGround(c,map){
 if(map?.winterTheme==='festival'){drawFestivalGround(c,map.width,map.height);return;}
 const theme=map?.winterTheme;
 c.fillStyle=theme==='candy'?'#eddbe4':theme==='village'?'#bcdbe9':'#d9e8ee';c.fillRect(0,0,WORLD_W,WORLD_H);
 const ice=theme==='candy'?['#fff2f5','#fff9fa','#fce8ef','#fff6fa']:theme==='village'?['#e0f1fa','#f4fbff','#e8f5fc','#effaff']:['#eef6fa','#f7fbfd','#f1f8fb','#fbfdff'];
 for(let y=0;y<9;y++)for(let x=0;x<15;x++){
  const a=x*TILE,b=y*TILE;
  rect(c,a+.8,b+.8,58.4,58.4,3,ice[(x+y)%2+(hash(x+15*y)>.5?2:0)]);
  // Tiny, low-contrast snowdrifts give the ice surface texture without obscuring paths.
  for(let i=0;i<3;i++){
   const q=x+15*y+i*337;
   ellipse(c,a+9+hash(q+19)*42,b+7+hash(q+61)*46,2+hash(q+8)*5,.7+hash(q+3)*1.5,'#d7e9f080')
  }
  if([1,4,7].includes(y)){line(c,[[a+8,b+30],[a+18,b+30]],'#a6c6d366',1);line(c,[[a+42,b+30],[a+52,b+30]],'#a6c6d366',1)}
 }
 for(let y=6;y<540;y+=17)line(c,[[450,y],[450,y+6]],'#a8c6d4',1.25);
 // Frosted corners signify the area boundary, not new obstacles.
 c.strokeStyle='#a3c4d2';c.lineWidth=2;c.strokeRect(1,1,898,538);
}
function cottage(c,x,y){
 c.save();c.translate(x,y);
 ellipse(c,0,22,25,7,'#adc6d7');
 rect(c,-19,-9,38,32,4,'#ad795e','#79513d',1.4);
 shape(c,[[-24,-11],[0,-29],[24,-11]],'#9c4450','#74323c',1.5);
 shape(c,[[-24,-11],[0,-29],[24,-11],[15,-12],[0,-22],[-17,-11]],'#fffaff');
 rect(c,-6,5,12,18,2,'#714a36','#583929',1);
 for(const wx of [-15,8]){rect(c,wx,-3,8,10,1,'#ffdb81','#614837',1);line(c,[[wx+4,-3],[wx+4,7]],'#875d3c',1);line(c,[[wx,2],[wx+8,2]],'#875d3c',1)}
 gift(c,11,13,11,9,'#459d8b');c.restore();
}
function candyPost(c,x,y){
 c.save();c.translate(x,y);
 ellipse(c,0,22,25,7,'#d2b8c6');
 rect(c,-21,10,42,12,4,'#fff5f6','#c899a9',1.2);
 // Candy cane: hook and alternating red and white stripes.
 c.beginPath();c.moveTo(-7,16);c.lineTo(-7,-16);c.bezierCurveTo(-7,-32,15,-32,15,-17);
 c.lineCap='round';c.strokeStyle='#b34c63';c.lineWidth=11;c.stroke();
 c.strokeStyle='#fff9f9';c.lineWidth=8;c.stroke();
 c.setLineDash([4,7]);c.strokeStyle='#d74462';c.lineWidth=8;c.stroke();c.setLineDash([]);
 gift(c,5,11,13,11,'#5298a9');c.restore();
}
export function drawWinterWalls(c,walls,t,map){
 walls.forEach(([x,y],i)=>{
  const seed=x+15*y;
  const cx=x*TILE+30,cy=y*TILE+30;
  // Choose mirrored decorations consistently; the original obstacle area remains obvious.
  const kind=(Math.min(x,14-x)+y)%4===0?'snowman':'tree';
  rect(c,x*TILE+3,y*TILE+3,54,54,7,'#cbdfe8','#a7c3d1',1);
  if(map?.winterTheme==='village'&&(Math.min(x,14-x)+y)%3===1)cottage(c,cx,cy+2);
  else if(map?.winterTheme==='candy'&&(Math.min(x,14-x)+y)%3!==0)candyPost(c,cx,cy+2);
  else if(kind==='snowman')snowman(c,cx,cy+2,seed);else tree(c,cx,cy+2,t,seed);
 });
}
export function drawCastleSnow(c,x,y,w,t){
 // Keep castle launch ports and health gauges fully visible; snow on the top lip only.
 c.save();
 shape(c,[[x+9,y+9],[x+20,y+4],[x+42,y+6],[x+w*.52,y+2],[x+w-19,y+5],[x+w-9,y+10],[x+w-12,y+14],[x+w-27,y+13],[x+w-32,y+18],[x+w-37,y+12],[x+39,y+13],[x+29,y+18],[x+23,y+12],[x+12,y+14]],'#f9fdff','#b6d3df',.75);
 line(c,[[x+14,y+19],[x+w*.5,y+25],[x+w-14,y+19]],'#375a57',1.4);
 for(let i=0;i<7;i++){
  const lx=x+15+i*(w-30)/6,ly=y+20+Math.sin(i/6*Math.PI)*5;
  const col=['#ffdb77','#ef666b','#78dfb0'][i%3];
  c.shadowBlur=4+Math.sin(t*2+i)*2;c.shadowColor=col;ellipse(c,lx,ly,2.6,3.1,col);
 }
 c.restore();
}
const flakes=Array.from({length:85},(_,i)=>({x:hash(i+820)*WORLD_W,y:hash(i+3478)*WORLD_H,r:1.5+hash(i+333)*2.9,v:11+hash(i+409)*23,phase:hash(i+92)*TAU,alpha:.52+hash(i+432)*.36}));
export function snowfallPositions(t,reduced=false,width=WORLD_W,height=WORLD_H){
 return flakes.slice(0,reduced?34:flakes.length).map(f=>({...f,x:((f.x*width/WORLD_W+(reduced?0:Math.sin(t*.55+f.phase)*25+t*5))%width+width)%width,y:(f.y*height/WORLD_H+(reduced?0:t*f.v))%height}));
}
function paintSnowflakes(c,flakes,offset=0,visibleHeight=Infinity){
 c.save();
 for(const f of flakes){
  const y=f.y-offset;
  if(y < -8 || y > visibleHeight+8)continue;
  c.globalAlpha=f.alpha;
  ellipse(c,f.x,y,f.r+0.7,f.r+0.7,'#93b8cd');
  ellipse(c,f.x-.4,y-.5,f.r,f.r,'#ffffff');
  if(f.r>3.9){for(let k=0;k<3;k++){const a=k*Math.PI/3;line(c,[[f.x-Math.cos(a)*(f.r+2),y-Math.sin(a)*(f.r+2)],[f.x+Math.cos(a)*(f.r+2),y+Math.sin(a)*(f.r+2)]],'#c1d8e7',1.1)}}
 }
 c.restore();
}
export function drawSnowfall(c,t,reduced=false,width=WORLD_W,height=WORLD_H){
 paintSnowflakes(c,snowfallPositions(t,reduced,width,height),0,height);
}
// Both canvases sample the same falling flakes in a single coordinate space.
export function sceneSnowflakes(t,reduced=false,width=1200,fieldHeight=720){
 const skyHeight=width*11/30,height=fieldHeight+skyHeight;
 const flakes=snowfallPositions(t,reduced,width,height);
 if(!reduced){
  // Dense snowfall over the village gradually thins as it reaches the field.
  for(let i=0;i<240;i++){
   const phase=hash(i+17002)*TAU,v=16+hash(i+740)*30;
   const x=((hash(i+8201)*width+Math.sin(t*.7+phase)*19+t*6)%width+width)%width;
   const y=(hash(i+9201)*height+t*v)%height;
   const fade=y<=skyHeight?1:.16+.84*Math.exp(-(y-skyHeight)/85);
   flakes.push({x,y,phase,v,r:1.2+hash(i+2603)*2.7,alpha:(.65+hash(i+4802)*.3)*fade});
  }
 }
 return {skyHeight,flakes};
}
export function villageSnowSurface(x,progress,height=440,finalSurface=105){
 const p=Math.max(0,Math.min(1,progress));
 const base=height+12-(height-finalSurface+12)*p;
 const noise=u=>{const i=Math.floor(u),f=u-i,t=f*f*(3-2*f);return hash(i+1800)*(1-t)+hash(i+1801)*t-.5};
 return base+(8+22*p)*noise(x/145+2)+(4+8*p)*noise(x/53+19);
}
export function drawVillageAccumulation(c,progress,width=1200,height=440,finalSurface=105,whiteout=false){
 const p=Math.max(0,Math.min(1,progress));
 if(p<=0)return;
 const surface=x=>villageSnowSurface(x/width*1200,p,height,finalSurface);
 c.save();
 c.beginPath();c.moveTo(0,height);c.lineTo(0,surface(0));
 for(let x=0;x<width;x+=30){
  const end=Math.min(width,x+30),mid=(x+end)/2;
  c.quadraticCurveTo(mid,surface(mid),end,surface(end));
 }
 c.lineTo(width,height);c.closePath();
 const shade=c.createLinearGradient(0,Math.max(0,surface(width/2)-8),0,height);
 shade.addColorStop(0,'#ffffff');shade.addColorStop(.12,whiteout?'#fcfdff':'#f2f8ff');
 shade.addColorStop(.45,whiteout?'#f0f7ff':'#dfedfa');shade.addColorStop(1,whiteout?'#e2edf8':'#c4d9ed');
 c.fillStyle=shade;c.fill();c.clip();
 // Uneven, softly shaded drifts break up the advancing snow surface.
 for(let i=0;i<24;i++){
  const x=hash(i+6100)*width,y=surface(x)+15+hash(i+6200)*(height-surface(x)+35);
  const r=35+hash(i+6300)*100,h=5+hash(i+6400)*15;
  c.beginPath();c.moveTo(x-r,y);
  c.bezierCurveTo(x-r*.5,y-h*1.4,x+r*.1,y-h,x+r,y);
  c.bezierCurveTo(x+r*.4,y-h*.25,x-r*.3,y+h*.45,x-r,y);
  c.fillStyle=i%2?'#ffffff75':'#a9c7e552';c.fill();
 }
 for(let i=0;i<650;i++){
  const x=hash(i+3100)*width,y=hash(i+7100)*height;
  if(y<surface(x))continue;
  ellipse(c,x,y,.7+hash(i+920)*1.5,.55+hash(i+620)*.9,i%3?'#f6fbffb0':'#8eb6d777');
 }
 c.restore();
 // A bright, uneven lip marks the advancing snow line.
 c.save();c.beginPath();c.moveTo(0,surface(0));
 for(let x=0;x<width;x+=30){const end=Math.min(width,x+30),mid=(x+end)/2;c.quadraticCurveTo(mid,surface(mid),end,surface(end));}
 c.strokeStyle='#ffffffbd';c.lineWidth=4;c.stroke();c.restore();
}
export function drawSceneSnowfall(c,t,reduced,width,fieldHeight,region){
 const {skyHeight,flakes}=sceneSnowflakes(t,reduced,width,fieldHeight);
 if(region==='sky')paintSnowflakes(c,flakes,0,skyHeight);
 else paintSnowflakes(c,flakes,skyHeight,fieldHeight);
}
function deer(c,phase){
 // Original cartoon flying reindeer, facing right.
 line(c,[[-18,-4],[-29,-14]],'#79503c',5);
 ellipse(c,-4,0,21,10,'#c48b61','#774f3e',1.5);
 ellipse(c,2,3,14,5,'#eac4a0');
 const k=Math.sin(phase)*6;
 line(c,[[-15,6],[-22,16+k],[-32,13+k]],'#8b5a44',4.5);
 line(c,[[-6,8],[-10,20-k],[-19,21-k]],'#8b5a44',4.5);
 line(c,[[8,8],[17,17-k],[25,15-k]],'#8b5a44',4.5);
 line(c,[[14,5],[24,9+k],[31,4+k]],'#8b5a44',4.5);
 for(const [x,y] of [[-32,13+k],[-19,21-k],[25,15-k],[31,4+k]])line(c,[[x-1,y],[x+2,y]],'#584239',4.5);
 ellipse(c,14,-8,10,13,'#be865c','#774f3e',1.3);
 ellipse(c,24,-16,13,10,'#c8946b','#80573f',1);
 ellipse(c,34,-13,10,6.8,'#edcea7','#a7754e',.9);
 shape(c,[[18,-20],[8,-27],[12,-17]],'#c8946b','#80573f',1);
 shape(c,[[22,-24],[26,-32],[29,-22]],'#c8946b','#80573f',1);
 for(const a of [17,25]){line(c,[[a,-22],[a-5,-34],[a-2,-44]],'#704a3b',2.8);line(c,[[a-5,-34],[a-12,-39]],'#704a3b',2.6);line(c,[[a-4,-30],[a+2,-37]],'#704a3b',2.3);}
 ellipse(c,27,-18,2.1,2.7,'#243143');
 c.save();c.shadowColor='#ff4f40';c.shadowBlur=10;ellipse(c,43,-13,4.8,4.5,'#e52d3c');ellipse(c,41.5,-14.5,1.35,1.3,'#fff6e9');c.restore();
 line(c,[[11,-12],[18,0]],'#bd2c3d',4);ellipse(c,14,0,3,3.6,'#ffd268');
}
function santa(c,withSack=false){
 // Sleigh's curved original wooden runners.
 line(c,[[-47,15],[-39,25],[22,25],[44,13],[46,5]],'#b08942',4.2);
 line(c,[[-32,12],[-28,24],[18,24],[23,14]],'#eecb72',3);
 shape(c,[[-51,-8],[45,-8],[34,8],[20,17],[-31,17],[-44,9]],'#b82d3d','#7f2939',2);
 shape(c,[[-47,-4],[36,-4],[29,5],[-39,5]],'#e65a5b');
 line(c,[[-46,-6],[37,-6],[42,-10]],'#ffe0a0',3);
 if(withSack){
  // A tied, bulging gift sack behind Santa, seated in the back of the sleigh.
  const fabric=c.createLinearGradient(-65,-48,-14,8);
  fabric.addColorStop(0,'#ffe0a1');fabric.addColorStop(.35,'#c28a50');fabric.addColorStop(1,'#78502e');
  c.beginPath();c.moveTo(-44,-51);c.bezierCurveTo(-69,-38,-72,-10,-59,1);
  c.bezierCurveTo(-48,11,-17,7,-14,-8);c.bezierCurveTo(-9,-27,-25,-43,-34,-50);
  c.closePath();c.fillStyle=fabric;c.fill();c.strokeStyle='#795032';c.lineWidth=1.7;c.stroke();
  shape(c,[[-44,-51],[-52,-65],[-39,-61],[-29,-66],[-34,-50]],'#d4a06a','#80532f',1.5);
  line(c,[[-47,-50],[-33,-50]],'#d94536',4);line(c,[[-40,-50],[-48,-41],[-51,-44],[-42,-49],[-32,-42]],'#e24a3c',2.5);
  line(c,[[-47,-39],[-53,-25],[-55,-10]],'#efd0a277',2);
  gift(c,-37,-16,17,16,'#548c78');
 }else{gift(c,-45,-17,17,16,'#548c78');gift(c,-29,-23,15,22,'#d9a746');}
 // Santa's coat, mittens, white trim, hat and beard.
 ellipse(c,2,-18,23,20,'#d33b44','#9f2735',1.4);
 line(c,[[-15,-5],[20,-5]],'#fcfeff',5);
 rect(c,-8,-15,25,6,2,'#303942');rect(c,4,-16,7,8,1,'#f5c35d');
 line(c,[[18,-24],[28,-14],[38,-19]],'#cf3945',9);ellipse(c,39,-19,6,5,'#f7fdff');
 ellipse(c,6,-39,14,14,'#f7cfb2','#9c6a64',1);
 ellipse(c,8,-31,15,11,'#ffffff');ellipse(c,1,-35,4,4,'#ffffff');ellipse(c,14,-35,5,4,'#ffffff');
 ellipse(c,10,-41,1.5,2.1,'#293a46');ellipse(c,18,-41,1.5,2.1,'#293a46');ellipse(c,20,-37,3,2.7,'#edaa98');
 shape(c,[[-9,-44],[-20,-64],[-2,-64],[12,-53],[20,-44]],'#d53947','#a42c3e',1.5);
 line(c,[[-8,-44],[19,-44]],'#f9fdff',7);ellipse(c,-19,-64,5.2,5.2,'#ffffff');
}
export function flightPosition(t,reduced=false,width=WORLD_W){
 // Fly left-to-right in the northern sky; smooth off-screen wrap.
 const x=reduced?780:((t*79+360)%1220)-160;
 return {x:x*width/WORLD_W,y:64+(reduced?0:Math.sin(t*1.5)*8)};
}
export function drawFestiveFlight(c,t,reduced=false,width=WORLD_W){
 const {x,y}=flightPosition(t,reduced,width);
 c.save();c.translate(x,y);c.scale(.78,.78);
 c.globalAlpha=.9;
 // Reins and the magical trail are behind the silhouettes.
 for(let i=0;i<10;i++){const a=hash(i+10),xx=-105-i*9,yy=9+Math.sin((reduced?0:t)*2+i)*9;star(c,xx,yy,1.8+a*2.3,i%2?'#e0ad59':'#ffffff')}
 c.save();c.translate(-25,0);santa(c);c.restore();
 c.save();c.translate(105,-8);deer(c,reduced?0:t*8);c.restore();
 c.beginPath();c.moveTo(14,-19);c.quadraticCurveTo(50,-2,119,-11);c.lineWidth=1.5;c.strokeStyle='#995b49';c.stroke();
 c.restore();
}

// Jingle Bells: the traditional public-domain 1857 melody. Original synthesized
// bell/chime arrangement, no recorded music or external audio assets.
const E=64,F=65,G=67,C=60,D=62;
const verseStart=[[E,1],[E,1],[E,2],[E,1],[E,1],[E,2],[E,1],[G,1],[C,1],[D,1],[E,4]];
const middle=[[F,1],[F,1],[F,1],[F,1],[F,1],[E,1],[E,1],[E,.5],[E,.5],[D,1],[D,1],[E,1],[D,1],[G,4]];
const ending=[[F,1],[F,1],[F,1],[F,1],[F,1],[E,1],[E,1],[E,.5],[E,.5],[G,1],[G,1],[F,1],[D,1],[C,4]];
export const JINGLE_MELODY=Object.freeze([...verseStart,...middle,...verseStart,...ending].map(n=>Object.freeze(n)));
const BEAT=60/112;
const hz=m=>440*2**((m-69)/12);
// One chord per four beats, aligned to the 64-beat melody.
const CHORDS=Object.freeze([
 [48,60,64,67],[48,60,64,67],[53,60,65,69],[48,60,64,67],
 [53,60,65,69],[48,60,64,67],[43,59,62,67],[43,59,62,67],
 [48,60,64,67],[48,60,64,67],[53,60,65,69],[48,60,64,67],
 [53,60,65,69],[48,60,64,67],[43,59,62,67],[48,60,64,67]
]);
export class ChristmasMusic {
 constructor(){this.context=null;this.bus=null;this.active=false;this.index=0;this.next=0;this.beatIndex=0;this.beatNext=0;this.timer=null;this.voices=new Set();this.volume=1}
 setVolume(value){this.volume=Number.isFinite(value)?Math.max(0,Math.min(1,value)):1;if(this.bus)this.bus.gain.value=.24*this.volume;}
 start(context){
  if(!context||context.state!=='running'||this.active&&this.context===context)return;
  this.stop();this.context=context;this.bus=context.createGain();this.bus.gain.value=.24*this.volume;this.bus.connect(context.destination);
  this.active=true;this.index=0;this.beatIndex=0;
  this.next=this.beatNext=context.currentTime+.06;
  this.tick();
  this.timer=setInterval(()=>this.tick(),25);this.timer.unref?.();
 }
 stop(){
  this.active=false;if(this.timer!==null){clearInterval(this.timer);this.timer=null;}for(const oscillator of this.voices){try{oscillator.stop();oscillator.disconnect()}catch{}}
  this.voices.clear();try{this.bus?.disconnect()}catch{}this.bus=null;this.context=null;
 }
 bell(midi,at,dur,amp){
  if(!this.active||!this.bus)return;
  const c=this.context;
  for(const [multiple,volume,decay] of [[1,.75,1],[2,.19,.6],[3.01,.06,.37]]){
   const osc=c.createOscillator(),g=c.createGain();
   const end=at+Math.max(.12,dur*decay);
   osc.type='sine';osc.frequency.value=hz(midi)*multiple;
   g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(amp*volume,at+.012);g.gain.exponentialRampToValueAtTime(.0001,end);
   osc.connect(g).connect(this.bus);this.voices.add(osc);osc.onended=()=>{this.voices.delete(osc);osc.disconnect();g.disconnect()};osc.start(at);osc.stop(end+.015);
  }
 }
 tick(){
  if(!this.active||this.context.state!=='running')return;
  const now=this.context.currentTime, horizon=now+.25;
  // Keep the musical phase after a long scheduling interruption.
  const cycle=64*BEAT;
  if(this.next<now-cycle)this.next+=Math.floor((now-this.next)/cycle)*cycle;
  if(this.beatNext<now-cycle){const cycles=Math.floor((now-this.beatNext)/cycle);this.beatNext+=cycles*cycle;}
  while(this.next<horizon){
   const [note,beats]=JINGLE_MELODY[this.index];
   if(this.next>=now+.008)this.bell(note+12,this.next,Math.min(1.8,beats*BEAT*.96),.23);
   this.index=(this.index+1)%JINGLE_MELODY.length;
   this.next+=beats*BEAT;
  }
  while(this.beatNext<horizon){
   const beat=this.beatIndex%4,chord=CHORDS[Math.floor(this.beatIndex/4)];
   if(this.beatNext>=now+.008){
    if(beat===0||beat===2)this.bell(chord[0]+(beat===2?7:0),this.beatNext,.72,.105);
    else for(const note of chord.slice(1))this.bell(note,this.beatNext,.33,.035);
   }
   this.beatIndex=(this.beatIndex+1)%64;this.beatNext+=BEAT;
  }
 }
}

// Shared sleigh artwork for the water arena.
export const SLEIGH_REINDEER=Object.freeze([{x:105,y:-8,phase:0},{x:200,y:-12,phase:1.7}]);
export function drawSantaSleigh(c,phase=0){
 for(let i=0;i<8;i++)star(c,-115-i*8,8+Math.sin(phase*.25+i)*5,2+i%2,'#ffe18c');
 // Tandem reins connect Santa's sleigh with the two independently running reindeer.
 c.save();c.strokeStyle='#995b49';c.lineWidth=1.8;c.beginPath();c.moveTo(14,-19);
 c.quadraticCurveTo(55,-1,119,-11);c.quadraticCurveTo(159,0,214,-15);c.stroke();
 c.beginPath();c.moveTo(14,-16);c.quadraticCurveTo(58,4,119,-8);c.quadraticCurveTo(161,4,214,-12);c.stroke();c.restore();
 c.save();c.translate(-25,0);santa(c,true);c.restore();
 for(const r of SLEIGH_REINDEER){c.save();c.translate(r.x,r.y);deer(c,phase+r.phase);c.restore();}
}

// One shooting star at a time, every twelve seconds; never a static sky mark.
export function shootingStarAt(time,width,reduced=false){
 if(reduced||!Number.isFinite(time)||time<5)return null;
 const phase=(time-5)%12;if(phase>=1.25)return null;
 const f=phase/1.25;return {x:width*(.83-.43*f),y:30+72*f,opacity:Math.sin(Math.PI*f)};
}
export function drawShootingStar(c,time,width,reduced=false){
 const p=shootingStarAt(time,width,reduced);if(!p)return;
 c.save();c.globalAlpha=p.opacity;c.shadowColor='#fff3b5';c.shadowBlur=8;
 const g=c.createLinearGradient(p.x,p.y,p.x+70,p.y-25);
 g.addColorStop(0,'#fffbe5');g.addColorStop(1,'#fff5cb00');
 c.strokeStyle=g;c.lineWidth=2.5;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x+70,p.y-25);c.stroke();
 c.fillStyle='#fff8dd';c.beginPath();c.arc(p.x,p.y,3.5,0,Math.PI*2);c.fill();c.restore();
}
