import {drawVillageLife} from './village-life.mjs';
export function drawVillageBackdrop(c,image,width,time,reduced=false){
 const sky=c.createLinearGradient(0,0,0,440);
 sky.addColorStop(0,'#527ce1');sky.addColorStop(.36,'#a69adf');
 sky.addColorStop(.53,'#527eae');sky.addColorStop(.67,'#a2c4e4');sky.addColorStop(1,'#d9eafb');
 c.fillStyle=sky;c.fillRect(0,0,width,440);
 if(!image.complete||!image.naturalWidth)return;
 // The middle two houses of the empty panorama leave room for moving actors.
 const iw=image.naturalWidth,ih=image.naturalHeight||440;
 c.drawImage(image,iw*.24,0,iw*.52,ih,0,0,width,440);
 drawVillageLife(c,width,time,reduced);
}
