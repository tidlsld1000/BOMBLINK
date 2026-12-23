// Keep speech optional and bounded: an unavailable voice must never stop a match.
export function speakShock({synth,Utterance,enabled,now,last,active}){
 if(!enabled||!active||!synth||typeof Utterance!=='function'||now-last<3.5||synth.speaking)return last;
 try{
  const utterance=new Utterance('앗 따거! 따거!');utterance.lang='ko-KR';utterance.rate=1.1;
  const voice=(synth.getVoices?.()??[]).find(v=>v.lang?.toLowerCase().startsWith('ko'));
  if(voice)utterance.voice=voice;synth.speak(utterance);return now;
 }catch{return last;}
}
