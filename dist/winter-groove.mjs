// Original winter dance instrumental. All sounds are synthesized locally.
const BEAT=60/132,STEP=BEAT/2,STEPS=128;
const CHORDS=[
 [48,60,64,67],[45,57,60,64],[53,60,65,69],[55,59,62,67],
 [48,60,64,67],[52,59,64,67],[53,60,65,69],[55,62,67,71],
 [45,57,60,64],[53,60,65,69],[48,60,64,67],[55,59,62,67],
 [53,60,65,69],[52,59,64,67],[50,57,62,65],[55,59,62,67]
];
// Entries are eighth-note positions and MIDI pitches within each four-bar phrase.
const LEADS=[
 [[0,76],[2,79],[3,76],[5,72],[7,74],[9,76],[11,72],[13,69],[15,72],[18,77],[20,76],[22,72],[25,74],[27,79],[30,74]],
 [[0,79],[2,76],[4,72],[6,74],[8,76],[10,79],[11,81],[13,79],[16,77],[18,76],[20,72],[23,74],[25,71],[28,74],[30,67]],
 [[0,72],[2,76],[4,81],[6,79],[8,77],[10,76],[12,72],[14,69],[16,76],[18,79],[20,84],[22,79],[24,74],[26,71],[28,74],[30,79]],
 [[0,77],[2,81],[4,79],[6,77],[8,76],[10,74],[12,71],[14,76],[16,74],[18,77],[20,81],[22,77],[24,79],[26,74],[28,71],[30,74]]
];
const MELODY=new Map(LEADS.flatMap((phrase,i)=>phrase.map(([step,n])=>[i*32+step,n])));
const hz=n=>440*2**((n-69)/12);
export class WinterGroove{
 constructor(){this.ctx=null;this.bus=null;this.noise=null;this.timer=null;this.voices=new Set();this.wanted=false;this.volume=1;this.step=0;this.next=0;}
 unlock(){
  try{
   if(!this.ctx){
    const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Audio)return;
    this.ctx=new Audio();this.noise=this.ctx.createBuffer(1,Math.ceil(this.ctx.sampleRate*.25),this.ctx.sampleRate);
    const data=this.noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
   }
   if(this.ctx.state==='suspended')this.ctx.resume().then(()=>this.startIfWanted()).catch(()=>{});
   else this.startIfWanted();
  }catch{}
 }
 sync(state,enabled=true,volume=1){
  this.volume=Number.isFinite(volume)?Math.max(0,Math.min(1,volume)):1;
  this.wanted=state==='running'&&enabled&&this.volume>0&&!globalThis.document?.hidden;
  if(this.bus)this.bus.gain.value=.23*this.volume;
  if(this.wanted)this.startIfWanted();else this.stop();
 }
 startIfWanted(){
  if(!this.wanted||!this.ctx||this.ctx.state!=='running'||this.timer!==null)return;
  this.bus=this.ctx.createGain();this.bus.gain.value=.23*this.volume;this.bus.connect(this.ctx.destination);
  this.next=this.ctx.currentTime+.045;this.step=0;this.tick();
  this.timer=setInterval(()=>this.tick(),25);this.timer.unref?.();
 }
 stop(){
  if(this.timer!==null){clearInterval(this.timer);this.timer=null;}
  for(const v of this.voices){try{v.stop();v.disconnect();}catch{}}
  this.voices.clear();try{this.bus?.disconnect();}catch{}this.bus=null;
 }
 voice(src,g,at,end,filter=null){
  if(filter){src.connect(filter);filter.connect(g);}else src.connect(g);
  g.connect(this.bus);this.voices.add(src);
  src.onended=()=>{this.voices.delete(src);src.disconnect();filter?.disconnect();g.disconnect();};
  src.start(at);src.stop(end);
 }
 tone(n,at,dur,amp,type='sine',endHz=null){
  const c=this.ctx,osc=c.createOscillator(),g=c.createGain();osc.type=type;
  osc.frequency.setValueAtTime(hz(n),at);
  if(endHz)osc.frequency.exponentialRampToValueAtTime(endHz,at+dur*.8);
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(amp,at+.008);
  g.gain.exponentialRampToValueAtTime(.0001,at+dur);
  this.voice(osc,g,at,at+dur+.01);
 }
 hiss(at,amp,dur){
  const c=this.ctx,src=c.createBufferSource(),filter=c.createBiquadFilter(),g=c.createGain();
  src.buffer=this.noise;filter.type='highpass';filter.frequency.value=6500;
  g.gain.setValueAtTime(amp,at);g.gain.exponentialRampToValueAtTime(.0001,at+dur);
  this.voice(src,g,at,at+dur,filter);
 }
 tick(){
  if(!this.bus||this.ctx.state!=='running')return;
  const now=this.ctx.currentTime;if(this.next<now-.3){this.next=now+.04;}
  while(this.next<now+.22){
   const s=this.step%STEPS,at=this.next,beat=s%8,chord=CHORDS[Math.floor(s/8)];
   if(beat===0||beat===4)this.tone(36,at,.16,.65,'sine',46);
   if(beat===2||beat===6)this.hiss(at,.22,.10);
   this.hiss(at,beat%2?.045:.075,.045);
   if(beat%2===0)this.tone(chord[0]+(beat===4?7:0),at,.17,.36,'triangle');
   if(beat===1||beat===5)for(const n of chord.slice(1))this.tone(n,at,.14,.055,'triangle');
   const note=MELODY.get(s);
   if(note!==undefined){
    this.tone(note,at,.22,.20,'sine');this.tone(note+12,at,.13,.035,'sine');
   }
   this.step=(s+1)%STEPS;this.next+=STEP;
  }
 }
}
export function createWinterMusic(){return new WinterGroove();}
