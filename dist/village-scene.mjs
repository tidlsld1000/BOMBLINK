// Render the two-house panorama once, extending only the empty landscape.
const layers=new WeakMap();
function panorama(image){
 if(layers.has(image))return layers.get(image);
 const layer=document.createElement('canvas');layer.width=1600;layer.height=440;
 const c=layer.getContext('2d');c.drawImage(image,0,0,1600,440);
 c.globalCompositeOperation='destination-in';
 const fade=c.createLinearGradient(0,0,1600,0);
 fade.addColorStop(0,'transparent');fade.addColorStop(.018,'#000');
 fade.addColorStop(.982,'#000');fade.addColorStop(1,'transparent');
 c.fillStyle=fade;c.fillRect(0,0,1600,440);c.globalCompositeOperation='source-over';
 layers.set(image,layer);return layer;
}
export function drawVillageBackdrop(c,image,width,time,reduced=false){
 const sky=c.createLinearGradient(0,0,0,440);
 sky.addColorStop(0,'#527ce1');sky.addColorStop(.36,'#a69adf');
 sky.addColorStop(.53,'#527eae');sky.addColorStop(.67,'#a2c4e4');sky.addColorStop(1,'#d9eafb');
 c.fillStyle=sky;c.fillRect(0,0,width,440);
 if(!image.complete||!image.naturalWidth)return;
 const iw=image.naturalWidth,ih=image.naturalHeight||440;
 // A house-free strip supplies the distant mountain and forest on wide displays.
 c.drawImage(image,iw*.325,0,iw*.025,ih*.47,0,0,width,207);
 const snow=c.createLinearGradient(0,200,0,440);
 snow.addColorStop(0,'#81a9cd');snow.addColorStop(.3,'#bdd8ed');snow.addColorStop(1,'#d9eafb');
 c.fillStyle=snow;c.fillRect(0,205,width,235);
 const w=Math.min(width,1600),left=(width-w)/2;
 c.drawImage(panorama(image),left,0,w,440);
 // Small moving snowballs and grill steam complement the painted scene.
 const t=reduced?0:time;
 for(let i=0;i<2;i++){
  const f=(t*.52+i*.5)%1,x=left+w*(.19+f*.11),y=440*(.73-.045*Math.sin(f*Math.PI));
  c.beginPath();c.ellipse(x,y,2.4,2.4,0,0,Math.PI*2);c.fillStyle='#f7fcff';c.fill();
 }
 for(let i=0;i<3;i++){
  const f=(t*.22+i/3)%1,x=left+w*.59+Math.sin(t+i)*3,y=440*.69-f*17;
  c.beginPath();c.ellipse(x,y,2+f*3,1.4+f*2,0,0,Math.PI*2);
  c.fillStyle='rgba(237,248,255,'+(.22*(1-f))+')';c.fill();
 }
}
