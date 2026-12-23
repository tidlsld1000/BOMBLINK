// A single perspective mapping shared by the ground and its occupants.
export function projectPoint(x,y,w,h){
 const v=Math.max(0,Math.min(1,y/h)), k=1/(1.18-.18*v);
 return {x:w/2+(x-w/2)*k,y:h*v*k,scale:k};
}
export function unprojectPoint(x,y,w,h){
 const v=y*1.18/(h+.18*y), k=1/(1.18-.18*v);
 return {x:w/2+(x-w/2)/k,y:v*h};
}
// Sample horizontal strips of the playing surface. Rectangles cover the
// projection continuously while preserving grid locations and hit areas.
export function drawProjectedSurface(ctx,source,w,h,step=4){
 for(let y=0;y<h;y+=step){
  const next=Math.min(h,y+step),a=projectPoint(0,y,w,h),b=projectPoint(0,next,w,h);
  const center=(y+next)/2, scale=projectPoint(0,center,w,h).scale;
  const width=w*scale, left=(w-width)/2;
  ctx.drawImage(source,0,y,w,next-y,left,a.y,width,Math.max(.1,b.y-a.y+.45));
 }
}
export function withProjectedAnchor(ctx,x,y,w,h,draw){
 const p=projectPoint(x,y,w,h);
 ctx.save();ctx.translate(p.x,p.y);ctx.scale(p.scale,p.scale);ctx.translate(-x,-y);draw();ctx.restore();
}
