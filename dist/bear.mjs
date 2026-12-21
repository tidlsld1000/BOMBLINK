// Original BOMBLINK winter bear models. No external art assets.
const BEARS=Object.freeze([
 Object.freeze({name:'기본',coat:'#f2c443',light:'#ffe699',dark:'#bd861b',scale:.78,damage:14}),
 Object.freeze({name:'중형',coat:'#d74351',light:'#ff9b9b',dark:'#8d2937',scale:.94,damage:42}),
 Object.freeze({name:'대형',coat:'#8050c7',light:'#d6b3ff',dark:'#4e3083',scale:1.08,damage:70})
]);
export const bearStyle=level=>BEARS[level]??BEARS[0];
export const bearAuraColor=teamColor=>teamColor==='#55e8e1'?'#00e5ff':teamColor==='#ff8b68'?'#ff365d':teamColor;

function ellipse(c,x,y,rx,ry,fill,stroke='#4c3028',line=1.45){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke();}
}
function rounded(c,x,y,w,h,r,fill,stroke='#4c3028',line=1.35){
 c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke();}
}
function line(c,x,y,tx,ty,color,width=1.3){c.beginPath();c.moveTo(x,y);c.lineTo(tx,ty);c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.stroke();}

export function drawBearCore(c,x,y,level,teamColor,dir=1,phase=0,moving=false){
 const model=bearStyle(level),step=moving?Math.sin(phase*Math.PI*2)*2.2:0,bob=moving?Math.abs(step)*.55:0;
 const fur='#9c6747',furLight='#b77d55',muzzle='#edc79b',outline='#4c3028';
 c.save();c.translate(x,y);c.scale(model.scale,model.scale);
 // Team marker deliberately separate from the jacket's level colour.
 const aura=bearAuraColor(teamColor);
 if(aura!==teamColor){
  rounded(c,-22,-26,44,50,12,aura+'30','#10232e',5.5);
  c.save();
  c.shadowColor=aura;
  c.shadowBlur=12;
  rounded(c,-22,-26,44,50,12,aura+'16',aura,3.5);
  c.restore();
  ellipse(c,0,20,18,5.5,'#10232e',aura,3);
 }else{
  ellipse(c,0,19,17,5.5,'#19313b44',teamColor,2.6);
 }
 c.translate(0,-bob);
 // Original snow boots and arms restrained to a one-tile silhouette.
 rounded(c,-12,10+step,11,10,4,model.dark,outline);
 rounded(c,1,10-step,11,10,4,model.dark,outline);
 ellipse(c,-16,4-step*.5,5,8,model.dark,outline);
 ellipse(c,16,4+step*.5,5,8,model.dark,outline);
 ellipse(c,-17,10-step*.5,4,3.5,furLight,outline);
 ellipse(c,17,10+step*.5,4,3.5,furLight,outline);
 rounded(c,-14,-2,28,18,7,model.coat,outline,1.6);
 rounded(c,-11,1,9,11,3,model.light,null);
 rounded(c,3,1,8,11,3,model.coat,null);
 line(c,0,1,0,13,model.dark,1.7);
 rounded(c,-2,4,4,3,1,'#f6eee0',model.dark,.8);
 rounded(c,-11,10,7,3,1,model.dark,null);
 rounded(c,4,10,7,3,1,model.dark,null);
 // Ears, nonhuman round muzzle and expressive little eyes.
 ellipse(c,-11,-18,6.5,6.5,fur,outline);
 ellipse(c,11,-18,6.5,6.5,fur,outline);
 ellipse(c,-11,-18,3.6,3.6,'#d99b94',null);
 ellipse(c,11,-18,3.6,3.6,'#d99b94',null);
 ellipse(c,0,-10,15,12.6,fur,outline,1.7);
 ellipse(c,-6,-14,5.8,4,furLight,null);
 ellipse(c,0,-5.6,8,5.1,muzzle,outline,1);
 const lookX=dir===1?1:dir===3?-1:0,lookY=dir===0?-0.6:dir===2?.65:0;
 ellipse(c,-5.9+lookX,-11.8+lookY,1.6,2,'#38251f',null);
 ellipse(c,5.9+lookX,-11.8+lookY,1.6,2,'#38251f',null);
 ellipse(c,-5.5+lookX,-12.6+lookY,.55,.65,'#fff7ed',null);
 ellipse(c,6.3+lookX,-12.6+lookY,.55,.65,'#fff7ed',null);
 ellipse(c,0,-7.6,2.6,1.65,'#493129',null);
 line(c,0,-5.9,0,-4.3,'#624239',1.1);
 line(c,-2.1,-3.7,0,-4.3,'#624239',1.1);
 line(c,0,-4.3,2.1,-3.7,'#624239',1.1);
 // Snow explorer scarf and small team medallion, distinct from level colours.
 rounded(c,-13,.2,26,4.8,2.1,'#f6f0db',outline,.9);
 rounded(c,7,4.1,5.4,8.5,1.7,'#f6f0db',outline,.9);
 ellipse(c,-8,7,3.6,3.6,teamColor,outline,1);
 c.restore();
}
