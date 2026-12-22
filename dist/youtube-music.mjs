export const VIDEO_ID='pRLhHc3gPCg';
const loaders=new WeakMap();
function loadYouTube(win,doc){
 if(win.YT?.Player)return Promise.resolve(win.YT);
 if(loaders.has(win))return loaders.get(win);
 const promise=new Promise((resolve,reject)=>{
  const previous=win.onYouTubeIframeAPIReady;
  win.onYouTubeIframeAPIReady=()=>{if(typeof previous==='function')previous();resolve(win.YT);};
  const script=doc.createElement('script');script.src='https://www.youtube.com/iframe_api';
  script.onerror=()=>reject(new Error('YouTube API unavailable'));
  doc.head.appendChild(script);
 });
 loaders.set(win,promise);
 promise.catch(()=>loaders.delete(win));
 return promise;
}
export class YouTubeMusic{
 constructor({win=window,doc=document,onStatus=()=>{}}={}){
  this.win=win;this.doc=doc;this.onStatus=onStatus;this.wanted=false;
  this.volume=100;this.player=null;this.ready=false;this.loading=false;
 }
 sync(state,enabled=true,volume=1){
  const next=state==='running'&&enabled&&volume>0&&!this.doc.hidden;
  const level=Math.round(Math.max(0,Math.min(1,volume))*100);
  const changed=next!==this.wanted;this.wanted=next;
  if(level!==this.volume){this.volume=level;if(this.ready)this.player.setVolume(level);}
  if(!changed)return;
  if(next){
   if(this.ready)this.player.playVideo();
   else this.initialize();
  }else if(this.ready)this.player.pauseVideo();
 }
 async initialize(){
  if(this.loading||this.player)return;
  this.loading=true;this.onStatus('음악을 불러오는 중입니다.');
  try{
   const YT=await loadYouTube(this.win,this.doc);
   this.player=new YT.Player('youtubeMusicPlayer',{
    width:220,height:200,videoId:VIDEO_ID,
    playerVars:{playsinline:1,controls:1,loop:1,playlist:VIDEO_ID,origin:this.win.location.origin},
    events:{
     onReady:e=>{this.ready=true;this.player=e.target;this.player.setVolume(this.volume);
      if(this.wanted)this.player.playVideo();else this.onStatus('경기 시작 시 재생합니다.');},
     onStateChange:e=>{
      if(e.data===YT.PlayerState.PLAYING){if(!this.wanted)e.target.pauseVideo();else this.onStatus('음악 재생 중');}
      else if(e.data===YT.PlayerState.ENDED&&this.wanted){e.target.seekTo(0,true);e.target.playVideo();}
      else if(e.data===YT.PlayerState.PAUSED)this.onStatus(this.wanted?'플레이어의 재생 버튼을 눌러주세요.':'음악 일시 정지');
     },
     onAutoplayBlocked:()=>this.onStatus('플레이어의 재생 버튼을 눌러주세요.'),
     onError:()=>this.onStatus('이 영상은 여기서 재생할 수 없습니다. YouTube에서 열어주세요.')
    }
   });
  }catch{this.onStatus('YouTube에 연결할 수 없습니다. 영상 링크를 확인해 주세요.');}
  finally{this.loading=false;}
 }
}
export function createYouTubeMusic(){
 const status=document.getElementById('youtubeMusicStatus');
 return new YouTubeMusic({onStatus:message=>{if(status)status.textContent=message;}});
}
