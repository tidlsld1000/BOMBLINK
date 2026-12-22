// Keep game coordinates fixed while increasing the canvas resolution on dense displays.
export function arenaScaleFor(width,pixelRatio=1){
 if(!Number.isFinite(width)||width<=0||!Number.isFinite(pixelRatio)||pixelRatio<=0)return 1;
 return Math.max(1,Math.min(2,Math.ceil(width*pixelRatio/900*4)/4));
}
export function fitArena(canvas,context,scale,logicalWidth=900,logicalHeight=540){
 const width=logicalWidth*scale,height=logicalHeight*scale;
 const changed=canvas.width!==width||canvas.height!==height;
 if(changed){canvas.width=width;canvas.height=height;}
 context.setTransform(scale,0,0,scale,0,0);
 return changed;
}
const presets={
 hit:{life:.42,radius:43},shield:{life:.48,radius:38},repair:{life:.55,radius:34},
 capture:{life:.28,radius:23},item:{life:.42,radius:30},
 upgrade:{life:.65,radius:46},'super-upgrade':{life:.8,radius:55}
};
export class ImpactEffects {
 constructor(){this.effects=[];}
 clear(){this.effects.length=0;}
 add(event,color,reduced=false){
  const p=presets[event.type];
  if(reduced||!p||!Number.isFinite(event.x)||!Number.isFinite(event.y))return false;
  if(this.effects.length>=32)this.effects.shift();
  this.effects.push({x:event.x*60+30,y:event.y*60+30,color,life:p.life,total:p.life,radius:p.radius});
  return true;
 }
 draw(c,dt,advance=true){
  if(advance)for(const e of this.effects)e.life-=Math.max(0,dt);
  this.effects=this.effects.filter(e=>e.life>0);
  for(const e of this.effects){
   const progress=1-e.life/e.total,r=8+e.radius*progress;
   c.save();c.globalAlpha=(1-progress)*.75;c.strokeStyle=e.color;c.lineWidth=2.5*(1-progress)+.5;
   c.beginPath();c.arc(e.x,e.y,r,0,Math.PI*2);c.stroke();
   c.globalAlpha=(1-progress)*.45;c.beginPath();c.arc(e.x,e.y,r*.7,0,Math.PI*2);c.stroke();c.restore();
  }
 }
}
