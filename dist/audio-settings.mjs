const KEY='bomblink-audio-v1';
const defaults=()=>({muted:false,music:1,effects:1});
const level=(value,fallback=1)=>Number.isFinite(value)?Math.max(0,Math.min(1,value)):fallback;
export function readAudioSettings(storage){
 try{
  const data=JSON.parse((storage??globalThis.localStorage).getItem(KEY));
  if(!data||typeof data!=='object')return defaults();
  return {muted:data.muted===true,music:level(data.music),effects:level(data.effects)};
 }catch{return defaults();}
}
export function saveAudioSettings(settings,storage){
 try{(storage??globalThis.localStorage).setItem(KEY,JSON.stringify({muted:settings.muted===true,music:level(settings.music),effects:level(settings.effects)}));return true;}
 catch{return false;}
}
export class SoundEffects {
 constructor(){this.voices=new Set();}
 play(context,frequency=380,duration=.08,type='sine',volume=.07){
  if(!context||context.state!=='running'||volume<=0||this.voices.size>=12)return false;
  try{
   const oscillator=context.createOscillator(),gain=context.createGain(),now=context.currentTime;
   oscillator.type=type;oscillator.frequency.setValueAtTime(frequency,now);
   oscillator.frequency.exponentialRampToValueAtTime(Math.max(70,frequency*.75),now+duration);
   gain.gain.setValueAtTime(volume,now);gain.gain.exponentialRampToValueAtTime(.001,now+duration);
   oscillator.connect(gain).connect(context.destination);
   const voice={oscillator,gain};this.voices.add(voice);
   oscillator.onended=()=>{this.voices.delete(voice);try{oscillator.disconnect();gain.disconnect();}catch{}};
   oscillator.start(now);oscillator.stop(now+duration);return true;
  }catch{return false;}
 }
 stop(){
  for(const {oscillator,gain} of this.voices){try{oscillator.onended=null;oscillator.stop();oscillator.disconnect();gain.disconnect();}catch{}}
  this.voices.clear();
 }
}
