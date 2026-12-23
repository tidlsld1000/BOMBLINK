// Visual-only side snow and selected guardian HUD. World geometry is unchanged.
export const LOW_HP=300,MAX_PLAYER_HP=700;
// Drawn in the reference artwork's coordinates, not over the battle cells.
const edgeProfile=[[282,165],[330,135],[390,88],[450,62],[540,49],[630,39],[730,46],[820,76],[890,123],[941,165]];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function edgeAt(y){
 for(let i=1;i<edgeProfile.length;i++){
  const [y1,x1]=edgeProfile[i];if(y<=y1){const [y0,x0]=edgeProfile[i-1];return x0+(x1-x0)*clamp((y-y0)/(y1-y0),0,1);}
 }
 return edgeProfile.at(-1)[1];
}
export function sideSnowGeometry(progress,side=0,width=1672,height=941){
 const p=clamp(progress,0,1);
 if(p<=0)return {points:[],end:282};
 const rawEnd=282+p*(height-282+40),end=Math.min(height,rawEnd);
 const points=[];
 for(let y=282;y<end;y+=8){
  const taper=Math.min(1,Math.sqrt(Math.max(0,(rawEnd-y)/42)));
  const uneven=5*Math.sin(y*.041+side*1.6)+3*Math.sin(y*.089+side*.7);
  const spread=.66+.34*p;
  const x=Math.max(0,(edgeAt(y)+uneven)*spread*taper);
  points.push({x:side?width-x:x,y});
 }
 const lastWidth=rawEnd>=height?edgeAt(end)*(.66+.34*p)*Math.min(1,Math.sqrt(Math.max(0,(rawEnd-end)/42))):0;
 points.push({x:side?width-lastWidth:lastWidth,y:end});
 return {points,end};
}
export function drawReferenceSideSnow(c,progress,width=1672,height=941){
 const p=clamp(progress,0,1);if(p<=0)return;
 for(const side of [0,1]){
  const {points,end}=sideSnowGeometry(p,side,width,height);
  if(points.length<2)continue;
  const outside=side?width:0;
  c.save();c.beginPath();c.moveTo(outside,282);
  for(const q of points)c.lineTo(q.x,q.y);
  c.lineTo(outside,end);c.closePath();
  const g=c.createLinearGradient(outside,365,side?width-170:170,365);
  g.addColorStop(0,'#e5eefb');g.addColorStop(.48,'#f5faff');g.addColorStop(1,'#ffffff');
  c.fillStyle=g;c.fill();c.clip();
  // White snow mounds and soft ambient ice-blue shadows.
  for(let i=0;i<62;i++){
   const y=284+(i*43.73)%(Math.max(1,end-282)),v=(Math.sin(i*43.13+side*2)+1)/2;
   const x=outside+(side?-1:1)*v*edgeAt(y)*.85;
   c.fillStyle=i%3?'#ffffffaa':'#b6cfe952';c.beginPath();c.ellipse(x,y,12+v*25,3+v*7,side?.12:-.12,0,Math.PI*2);c.fill();
  }
  c.restore();
  c.save();c.beginPath();points.forEach((q,i)=>i?c.lineTo(q.x,q.y):c.moveTo(q.x,q.y));
  c.strokeStyle='#ffffffdd';c.lineWidth=3.4;c.stroke();c.restore();
 }
}
export function selectedHealthState(player,matchState,previous=null){
 const hp=clamp(Number.isFinite(player?.hp)?player.hp:0,0,MAX_PLAYER_HP);
 const live=['running','paused'].includes(matchState),critical=live&&hp>0&&hp<=LOW_HP;
 return {id:player?.id??null,hp,display:Math.ceil(hp),percent:hp/MAX_PLAYER_HP*100,critical,
  trigger:matchState==='running'&&critical&&(!previous?.critical||previous.id!==player?.id)};
}
