// Camera-space animation. Simulation time rather than refresh time drives all poses.
export const MONSTER_DANCES=Object.freeze(['zero-two','shuffle','bounce']);
export function guardianMotion(p,time,shocked=false,reduced=false){
 const m=p.motion,moving=!!m&&time>=m.at&&time-m.at<=m.duration+.035;
 const running=p.speedUntil>time,phase=(time*(running?5.8:4.1)+p.id*.193)%1,cycle=phase*Math.PI*2;
 const flip=(p.dir===3&&p.team===0)||(p.dir===1&&p.team===1);
 if(shocked){
  const shockPhase=time*7.5+p.id*.91;
  return {state:'shock',row:2,flip,angle:reduced?0:Math.sin(shockPhase*5)*.12,bob:reduced?0:2+Math.abs(Math.sin(shockPhase))*11,shake:reduced?0:Math.sin(shockPhase*8)*5,sx:1,sy:reduced?1:1+.06*Math.sin(shockPhase*4)};
 }
 if(!moving||reduced)return {state:'idle',row:-1,flip:false,angle:0,bob:0,shake:0,sx:1,sy:1};
 const sign=p.dir===3?-1:p.dir===1?1:p.team?-1:1;
 return {state:running?'run':'walk',row:phase<.5?0:1,leg:Math.sin(cycle),flip,angle:sign*(running?.10:.055)+Math.sin(cycle)*.048,bob:Math.abs(Math.sin(cycle))*(running?9:5),shake:0,sx:1+.025*Math.sin(cycle),sy:1+.045*Math.abs(Math.sin(cycle))};
}
export function danceMotion(age,dance='zero-two',reduced=false){
 if(age<2||age>=4||reduced)return {active:false,hip:0,bob:0,angle:0,arm:0,step:0,sx:1,sy:1};
 const t=age-2;
 const fade=Math.min(1,t*10,(2-t)*10);
 if(dance==='zero-two'){
  // Alternating hip sway and raised elbows, paired with alternating weight transfer.
  const s=Math.sin(t*Math.PI*4),a=Math.sin(t*Math.PI*4+Math.PI/2);
  return {active:true,hip:24*s*fade,bob:10*Math.abs(a)*fade,angle:.09*s*fade,arm:a*fade,step:s*fade,sx:1+.045*a*fade,sy:1-.045*a*fade};
 }
 if(dance==='shuffle'){
  const s=Math.sin(t*Math.PI*5);
  return {active:true,hip:21*s*fade,bob:17*Math.abs(s)*fade,angle:.10*s*fade,arm:-s*fade,step:s*fade,sx:1+.04*s*fade,sy:1-.04*s*fade};
 }
 const s=Math.sin(t*Math.PI*5);
 return {active:true,hip:12*Math.sin(t*Math.PI*2)*fade,bob:29*Math.abs(s)*fade,angle:.055*s*fade,arm:s*fade,step:-s*fade,sx:1-.07*Math.abs(s)*fade,sy:1+.06*Math.abs(s)*fade};
}
// Equal-sized grid atlas, with pixel-tight crop metadata supplied from the original generated image.
export function spriteFrame(sheet,bounds,cols,rows,col,row){
 if(!sheet?.complete||!sheet.naturalWidth||!sheet.naturalHeight)return null;
 const b=bounds[row*cols+col];if(!b)return null;
 const [x0,y0,x1,y1]=b;
 return {sheet,sx:x0*sheet.naturalWidth,sy:y0*sheet.naturalHeight,sw:(x1-x0)*sheet.naturalWidth,sh:(y1-y0)*sheet.naturalHeight};
}
export function paintMotionFrame(c,frame,x,y,h,pose){
 if(!frame||h<=0)return false;
 const w=h*frame.sw/frame.sh;
 c.save();c.translate(x+pose.shake,y-pose.bob);c.rotate(pose.angle);c.scale((pose.flip?-1:1)*pose.sx,pose.sy);
 if(pose.state==='walk'||pose.state==='run'){
  const sh=frame.sh,sw=frame.sw,cut=.77,leg=pose.leg||0;
  // Contact sprites provide the changing limbs; an extra alternating foot lift smooths the cadence.
  for(let k=0;k<2;k++){
   const side=k?1:-1,dy=-Math.max(0,side*leg)*h*.055,dx=side*leg*h*.022;
   c.drawImage(frame.sheet,frame.sx+sw*k/2,frame.sy+sh*cut,sw/2,sh*(1-cut),-w/2+w*k/2+dx,-h+h*cut+dy,w/2,h*(1-cut));
  }
  c.drawImage(frame.sheet,frame.sx,frame.sy,sw,sh*(cut+.018),-w/2,-h,w,h*(cut+.018));
 }else c.drawImage(frame.sheet,frame.sx,frame.sy,frame.sw,frame.sh,-w/2,-h,w,h);
 c.restore();return true;
}
// The creature's upper arms and hips are displaced separately across overlapping horizontal raster strips. The artwork stays anchored to the feet as the character shifts its weight.
export function paintDanceFrame(c,frame,x,y,h,pose){
 if(!frame||h<=0)return;
 const w=h*frame.sw/frame.sh;
 c.save();c.translate(x+pose.hip,y-pose.bob);c.rotate(pose.angle);c.scale(pose.sx,pose.sy);
 if(!pose.active){c.drawImage(frame.sheet,frame.sx,frame.sy,frame.sw,frame.sh,-w/2,-h,w,h);c.restore();return;}
 // Continuous overlapping horizontal strips avoid visible tile seams while the shoulders
 // open/close in sync with the alternating hip swing and the lower body shifts weight.
 const head=.39,bodyRows=17;
 for(let r=bodyRows-1;r>=0;r--){
  const v=head+(1-head)*(r+.5)/bodyRows,shoulder=Math.exp(-Math.pow((v-.55)/.14,2))*Math.min(1,(v-head)*8),hip=Math.exp(-Math.pow((v-.74)/.17,2));
  const dx=w*(pose.arm*.060*shoulder+pose.step*.055*hip);
  const stretch=1+pose.arm*.10*shoulder+pose.step*.035*hip;
  const sh=frame.sh*(1-head)/bodyRows,dh=h*(1-head)/bodyRows;
  c.drawImage(frame.sheet,frame.sx,frame.sy+head*frame.sh+r*sh,frame.sw,sh,-w*stretch/2+dx,-h+head*h+r*dh,w*stretch,dh+1.2);
 }
 c.drawImage(frame.sheet,frame.sx,frame.sy,frame.sw,frame.sh*(head+.004),-w/2,-h,w,h*(head+.004));
 c.restore();
}
export function drawCrescent(c,x,y,r){
 c.save();c.translate(x,y);c.rotate(-.45);
 c.shadowColor='#ffe8ac';c.shadowBlur=18;
 c.fillStyle='#fff2d1';c.beginPath();
 c.moveTo(r*.40,-r*.92);
 c.bezierCurveTo(-r*.84,-r*.80,-r*1.04,r*.56,r*.30,r*.94);
 c.bezierCurveTo(-r*.44,r*.36,-r*.37,-r*.37,r*.40,-r*.92);
 c.closePath();c.fill();c.restore();
}
