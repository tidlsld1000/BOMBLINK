// House artwork is decorative. Collision and supply positions remain on the original grid.
export const HOUSE_SCALE=1.5;
const houses=typeof Image==='undefined'?[]:['house-blue.webp','house-green.webp'].map(name=>{
 const image=new Image();image.src=new URL(name,import.meta.url).href;return image;
});
// Fit the house to the old castle slot, then scale both dimensions equally.
export function houseDisplayBounds(area,team,tile,aspect){
 const x=area.x*tile,y=area.y*tile,w=area.w*tile,h=area.h*tile;
 const width=Math.min(w,h*aspect)*HOUSE_SCALE,height=width/aspect;
 return {x:team===1?x+w-width:x,y:y+h-height,width,height};
}
export function drawHouseCastle(c,area,team,tile,hp,maxHp,shield=false){
 const image=houses[team];
 if(!image||!image.complete||!image.naturalWidth)return false;
 const b=houseDisplayBounds(area,team,tile,image.naturalWidth/image.naturalHeight);
 c.save();
 c.fillStyle='#172b3855';c.beginPath();
 c.ellipse(b.x+b.width/2,b.y+b.height-2,b.width*.46,Math.max(3,tile*.12),0,0,Math.PI*2);c.fill();
 c.drawImage(image,b.x,b.y,b.width,b.height);
 // Some modes use castles only as supply points and have no castle HP.
 if(maxHp>0){
  const barW=b.width*.82,barH=Math.max(8,tile*.16),bx=b.x+(b.width-barW)/2,by=b.y+b.height-barH-2;
  c.fillStyle='#26333d';c.fillRect(bx,by,barW,barH);
  const inset=2,ratio=Math.max(0,Math.min(1,hp/maxHp));
  c.fillStyle=team?'#45c782':'#398ff0';
  if(ratio>0)c.fillRect(bx+inset,by+inset,(barW-inset*2)*ratio,barH-inset*2);
 }
 if(shield){c.strokeStyle='#a8e8ff';c.lineWidth=3;c.strokeRect(b.x+1,b.y+1,b.width-2,b.height-2);}
 c.restore();return true;
}
