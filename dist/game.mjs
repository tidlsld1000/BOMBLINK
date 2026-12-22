import {drawWinterGround,drawWinterWalls,drawCastleSnow,drawSnowfall,drawFestiveFlight,ChristmasMusic} from './winter.mjs';
import {Game,W,H,DIRS,teamColors,skins,maps,BASE_AREAS,DIR_NAMES,UPGRADE_THRESHOLD,SUPER_UPGRADE_THRESHOLD,CASTLE_MAX_HP,coreTraffic} from './engine.mjs';
import {bearStyle,drawBearCore} from './bear.mjs';
import {OnlineSession,OnlineView} from './online-session.mjs';
import {initAccounts} from './accounts.mjs';
import {createDirectionControls} from './touch-controls.mjs';
import {arenaScaleFor,fitArena,ImpactEffects} from './visual-effects.mjs';
import {readAudioSettings,saveAudioSettings,SoundEffects} from './audio-settings.mjs';
const $=id=>document.getElementById(id), ctx=$('arena').getContext('2d'), T=60;
let options={map:0,mode:'ai',difficulty:1,skin:0,enemySkin:3,characterAbilities:true},game=new Game(options);
const audioSettings=readAudioSettings(),soundEffects=new SoundEffects(),impactEffects=new ImpactEffects();
let muted=audioSettings.muted, audio=null, recorded=false, particles=[], pulseRings=[], keys=new Set(), last=performance.now(), lastHud=0, previewTime=0, settingsLocked=false;
const christmasMusic=new ChristmasMusic(), reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
christmasMusic.setVolume(audioSettings.music);
const text=(id,t)=>{$(id).textContent=t};
const isOnline=()=>options.mode==='online';
const localTeam=()=>isOnline()?(online.team??0):0;
const online=new OnlineSession({url:(location.protocol==='https:'?'wss:':'ws:')+'//'+location.host+'/ws',onChange:onlineChanged});
let displayedOnlineState='idle';
const accountUi=initAccounts({canChange:()=>!online.room&&!online.pending,onSession:()=>online.close(true),onUpdate:()=>updateLobby()});
function updateLobby(){
 $('onlinePanel').classList.toggle('hidden',!isOnline());
 document.querySelector('.configuration').classList.toggle('online-locked',isOnline()&&(!!online.room||!!online.pending));
 $('pauseHelp').classList.toggle('hidden',isOnline());
 $('accountOpen').disabled=!!online.room||!!online.pending;
 if(!isOnline())return;
 const u=accountUi.user;
 text('onlineAccountStatus',online.room?(online.view?.state==='ended'?(online.view.recordStatus==='recorded'?'전적 저장 완료':online.view.recordStatus==='failed'?'전적 저장 오류':'전적 미반영'):online.ranked?'계정 대전 · 전적 반영':'게스트 포함 · 전적 미반영'):u?u.nickname+' · '+u.wins+'승 '+u.losses+'패 '+u.draws+'무 · '+u.points+'점':'게스트 대전 · 전적 미반영');
 text('onlineStatus',online.room?'방 '+online.room+' · '+online.message:online.message);
 text('onlineTeam',online.team===null?'미참가':online.team===0?'내 팀: 블루':'내 팀: 그린');
 const busy=!!online.room||!!online.pending||accountUi.busy,waiting=online.state==='waiting';
 $('lobbyBrowse').classList.toggle('hidden',!!online.room);
 $('lobbyMembers').classList.toggle('hidden',!waiting);
 $('onlineCreate').disabled=busy;$('onlineListed').disabled=busy;$('onlineRefresh').disabled=busy;
 $('onlineReady').disabled=!waiting;
 $('onlineStart').classList.toggle('hidden',online.team!==0);
 $('onlineStart').disabled=!waiting||online.team!==0||!online.roster.every(p=>p?.ready===true);
 text('onlineReady',online.roster[online.team]?.ready?'준비 취소':'준비 완료');
 for(let i=0;i<2;i++){const p=online.roster[i];text('onlineMember'+i,p?(p.nickname??'게스트')+' · '+(skins[p.skin]?.eng??'캐릭터')+' · '+(p.ready?'준비 완료':'대기 중'):'빈 자리');}

 $('onlineJoin').disabled=busy;
 $('onlineCode').readOnly=!!online.room||!!online.pending;
 $('onlineLeave').disabled=!online.room&&!online.pending;
 if(online.room)$('onlineCode').value=online.room;
}
function onlineChanged(session){
 if(!isOnline())return;
 const changed=displayedOnlineState!==session.state;
 displayedOnlineState=session.state;
 if(session.view&&['running','ended'].includes(session.view.state)){
  const first=game!==session.view;game=session.view;
  if(first){options.map=session.map;selection();}
  if(changed||first){lock(true);overlay();if(game.state==='running')$('arena').focus();else if(game.state==='ended'&&game.recordStatus==='recorded')accountUi.refresh();}
  hud();
 }else{
  if(game instanceof OnlineView){game=new Game(options);particles=[];pulseRings=[];impactEffects.clear();keys.clear();touchDirections.clear();christmasMusic.stop();}
  if(session.room){
   options.map=session.map;
   const blue=session.roster[0]?.skin??options.skin,red=session.roster[1]?.skin??options.enemySkin;
   if(game.map!==maps[options.map]||game.players[0].skin!==blue||game.players[1].skin!==red)game=new Game({...options,skin:blue,enemySkin:red});
  }else if(changed&&['idle','error'].includes(session.state)&&game.state==='ready'){game=new Game(options);}

  lock(!!session.room||!!session.pending);selection();overlay();hud();
 }
 updateLobby();
}
function requestOnline(create){
 if(!isOnline()||online.room||online.pending||accountUi.busy)return;
 initAudio();
 if(create)online.request({type:'create',map:options.map,skin:options.skin,listed:$('onlineListed').checked});
 else{const code=$('onlineCode').value.trim().toUpperCase();if(!/^[0-9A-F]{6}$/.test(code)){text('onlineStatus','6자리 방 코드를 입력하세요.');return;}online.request({type:'join',code,skin:options.skin});}
}
function leaveOnline(){if(game.state==='running'&&!confirm('온라인 대전에서 나가면 패배 처리됩니다. 나갈까요?'))return;reset(false);}
$('onlineCreate').onclick=()=>requestOnline(true);
$('onlineJoin').onclick=()=>requestOnline(false);
$('onlineLeave').onclick=leaveOnline;
$('onlineReady').onclick=()=>{initAudio();online.setReady(!online.roster[online.team]?.ready);};
$('onlineStart').onclick=()=>{initAudio();online.startMatch();};
let refreshing=false;
async function refreshRooms(){
 if(refreshing||!isOnline()||online.room||online.pending)return;
 refreshing=true;$('onlineRefresh').disabled=true;text('onlineListStatus','방 목록 불러오는 중…');
 try{
  const response=await fetch('./rooms',{cache:'no-store',signal:AbortSignal.timeout(5000)});
  if(!response.ok)throw new Error('rooms');
  const data=await response.json();if(!Array.isArray(data.rooms))throw new Error('rooms');
  const list=$('onlineRoomList');list.replaceChildren();
  const rooms=data.rooms.filter(r=>r&&typeof r.code==='string'&&/^[0-9A-F]{6}$/.test(r.code)&&Number.isInteger(r.map)&&maps[r.map]&&r.players===1&&r.capacity===2).slice(0,32);
  text('onlineListStatus',rooms.length?'공개 방 '+rooms.length+'개':'참가 가능한 공개 방이 없습니다.');
  for(const r of rooms){
   const b=document.createElement('button');b.className='lobby-room';b.textContent=maps[r.map].name+' · '+r.code+' · 1/2';
   b.onclick=()=>{if(!isOnline()||online.room||online.pending)return;$('onlineCode').value=r.code;requestOnline(false);};list.append(b);
  }
 }catch{text('onlineListStatus','방 목록을 가져올 수 없습니다. Node.js 서버를 확인하세요.');}
 finally{refreshing=false;updateLobby();}
}
$('onlineRefresh').onclick=refreshRooms;
const PASSIVE_LABELS={VOLT:'에너지 회복 속도 +15%',AQUA:'이동 속도 +10%',MOSS:'발판 유지 시간 +3초',NOVA:'펄스 대기 시간 -2초',FLARE:'대시 대기 시간 -0.5초',FROST:'펄스 범위 +1칸',SHADOW:'대시 거리 +1칸',SPARK:'최대 에너지 +1칸'};
const passiveLabel=i=>PASSIVE_LABELS[skins[i].eng]??'';
function round(c,x,y,w,h,r,fill,stroke,line=1){c.beginPath();c.roundRect(x,y,w,h,r);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.lineWidth=line;c.strokeStyle=stroke;c.stroke()}}
function poly(c,points,fill,stroke,line=1){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke()}}
function circle(c,x,y,r,fill,stroke,line=1){c.beginPath();c.arc(x,y,r,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke()}}
function robot(c,x,y,s,skinIdx,team=0,dir=1,face=false){
 const sk=skins[skinIdx]??skins[0];const col=sk.color; c.save();c.translate(x,y);c.scale(s,s);
 c.globalAlpha=.36;circle(c,0,13,16,'#000');c.globalAlpha=1;
 const outline='#0a1927',metal='#223b4a',gloss='#ffffff';
 // Distinct silhouettes for the eight custom pilots.
 if(sk.type===0){round(c,-13,-11,26,24,7,col,outline,2);circle(c,-14,0,5,metal,outline,1.5);circle(c,14,0,5,metal,outline,1.5);c.strokeStyle=col;c.lineWidth=2;c.beginPath();c.moveTo(0,-11);c.lineTo(0,-17);c.stroke();circle(c,0,-18,3,col,outline,1);}
 if(sk.type===1){poly(c,[[-16,-4],[-10,-14],[8,-14],[16,-4],[13,12],[-13,12]],col,outline,2);poly(c,[[-16,-1],[-21,7],[-11,6]],col,outline,1.5);poly(c,[[16,-1],[21,7],[11,6]],col,outline,1.5);}
 if(sk.type===2){round(c,-14,-11,28,23,9,col,outline,2);poly(c,[[-4,-10],[-7,-19],[2,-15],[8,-21],[7,-11]],'#78c779',outline,1.5);round(c,-16,5,5,8,2,metal,outline);round(c,11,5,5,8,2,metal,outline);}
 if(sk.type===3){poly(c,[[0,-17],[15,-8],[16,6],[4,15],[-4,15],[-16,6],[-15,-8]],col,outline,2);circle(c,-14,-1,4,'#725d9e',outline,1);circle(c,14,-1,4,'#725d9e',outline,1);poly(c,[[-4,-12],[0,-18],[4,-12]],'#efe9ff');}
 if(sk.type===4){poly(c,[[-15,-9],[-9,-9],[-9,-16],[-1,-12],[3,-20],[10,-12],[15,-7],[14,12],[-14,12]],col,outline,2);round(c,-19,-3,6,11,2,'#b64d3e',outline);round(c,13,-3,6,11,2,'#b64d3e',outline);}
 if(sk.type===5){poly(c,[[-12,-13],[12,-13],[17,-4],[13,12],[-13,12],[-17,-4]],col,outline,2);poly(c,[[-16,-9],[-20,-4],[-16,1]],'#75bcd7',outline);poly(c,[[16,-9],[20,-4],[16,1]],'#75bcd7',outline);}
 if(sk.type===6){poly(c,[[0,-16],[16,-5],[13,12],[-13,12],[-16,-5]],col,outline,2);poly(c,[[-18,3],[-13,-2],[-9,13]],'#52627f',outline);poly(c,[[18,3],[13,-2],[9,13]],'#52627f',outline);}
 if(sk.type===7){round(c,-13,-12,26,25,5,col,outline,2);poly(c,[[0,-22],[-6,-11],[0,-13],[-2,-4],[9,-17],[2,-15]],'#fff5b4',outline,1);circle(c,-14,2,4,'#d7b950',outline);circle(c,14,2,4,'#d7b950',outline);}
 round(c,-11,-6,22,12,5,'#132635','#07141c',1.5);
 round(c,-7,-2,4,5,2,teamColors[team]);round(c,3,-2,4,5,2,teamColors[team]);
 c.globalAlpha=.45;round(c,-8,-10,9,2,1,gloss);c.globalAlpha=1;
 round(c,-10,9,7,6,2,metal,outline,1.4);round(c,3,9,7,6,2,metal,outline,1.4);
 if(!face){const [dx,dy]=DIRS[dir];c.save();c.translate(dx*23,dy*23);c.rotate(dir*Math.PI/2);poly(c,[[0,-4],[4,3],[-4,3]],teamColors[team]);c.restore();c.strokeStyle=teamColors[team];c.lineWidth=1.7;c.globalAlpha=.8;c.beginPath();c.ellipse(0,12,18,8,0,0,Math.PI*2);c.stroke();}
 c.restore();
}
function initSettings(){
 document.querySelectorAll('[data-bear-level]').forEach(c=>drawBearCore(c.getContext('2d'),26,26,Number(c.dataset.bearLevel),'#8eacb0',1,0,false));
 maps.forEach((m,i)=>{
  let b=document.createElement('button');b.className='mapcard';b.dataset.map=i;b.setAttribute('aria-label',m.name);b.innerHTML='<canvas width="90" height="54"></canvas><span><b></b><small></small></span><i class="check">✓</i>';b.querySelector('b').textContent=m.name;b.querySelector('small').textContent=m.desc;const v=b.querySelector('canvas').getContext('2d');v.fillStyle='#e6f0f5';v.fillRect(0,0,90,54);for(let x=0;x<W;x++)for(let y=0;y<H;y++){v.fillStyle=(x+y)%2?'#f9fdff':'#d9e9ef';v.fillRect(x*6+0.4,y*6+.4,5.2,5.2)}for(const [x,y] of m.walls){v.fillStyle=m.winterTheme==='candy'?'#ac4167':m.winterTheme==='village'?'#528cae':'#337c66';v.globalAlpha=.9;v.fillRect(x*6+.6,y*6+.6,4.8,4.8)}v.globalAlpha=1;for(let t=0;t<2;t++){const a=BASE_AREAS[t];v.fillStyle=teamColors[t];v.fillRect(a.x*6+1,a.y*6+1,a.w*6-2,a.h*6-2);}b.addEventListener('click',()=>change('map',i));$('maps').append(b);
 });
 skins.forEach((s,i)=>{const b=document.createElement('button');b.className='robot';b.dataset.skin=i;b.title=s.name+' · '+passiveLabel(i);b.setAttribute('aria-label',s.name+' 선택 · '+passiveLabel(i));b.innerHTML='<canvas width="64" height="64"></canvas>';robot(b.firstChild.getContext('2d'),32,32,1.33,i,0,1,true);b.addEventListener('click',()=>change('skin',i));$('robots').append(b);const opt=document.createElement('option');opt.value=i;opt.textContent=s.eng+' · '+s.name;$('enemySkin').append(opt);});
 $('enemySkin').onchange=e=>change('enemySkin',Number(e.target.value));
 document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>change('mode',b.dataset.mode));$('difficulty').onchange=e=>change('difficulty',Number(e.target.value));
}
function change(k,v){if(settingsLocked)return;options[k]=v;reset(false);if(k==='mode'&&v==='online'){refreshRooms();accountUi.refresh();}}
function selection(){
 document.querySelectorAll('[data-mode]').forEach(b=>{b.classList.toggle('selected',b.dataset.mode===options.mode);b.setAttribute('aria-pressed',b.dataset.mode===options.mode)});
 document.querySelectorAll('[data-map]').forEach(b=>{b.classList.toggle('selected',Number(b.dataset.map)===options.map);b.setAttribute('aria-pressed',Number(b.dataset.map)===options.map)});
 document.querySelectorAll('[data-skin]').forEach(b=>{b.classList.toggle('selected',Number(b.dataset.skin)===options.skin);b.setAttribute('aria-pressed',Number(b.dataset.skin)===options.skin)});
 $('difficulty').value=options.difficulty; text('skinLabel',skins[options.skin].eng+' · '+skins[options.skin].name);text('skinPassive',passiveLabel(options.skin));const opponent=isOnline()&&game instanceof OnlineView?game.players[1-localTeam()].skin:options.enemySkin;$('enemySkin').value=opponent;text('enemyPassive',passiveLabel(opponent));
 text('mapName',game.map.eng);text('mapKo',game.map.name);
 const blue=game.players[0].skin,red=game.players[1].skin;
 text('blueName',skins[blue].eng+(isOnline()&&online.team===0?' · YOU':''));
 text('redName',skins[red].eng+(isOnline()?(online.team===1?' · YOU':''):options.mode==='ai'?' · AI':options.mode==='local'?' · 2P':' · 연습'));
 text('matchLabel',{ai:'AI 대전',local:'로컬 2P',practice:'연습 모드',online:'온라인 1:1'}[options.mode]);text('arenaHint',options.mode==='local'?'1P WASD · 2P 방향키':'타일을 클릭해 이동');
 text('localHelp', ''); // restore structured details below
 $('localHelp').innerHTML='<summary>로컬 2P 조작</summary><p>1P: WASD / Space / Shift / Q<br>2P: 방향키 / Enter / M / N</p>';
 for(const [id,i,t] of [['blueIcon',blue,0],['redIcon',red,1]]){const div=$(id);div.innerHTML='<canvas width="56" height="56" style="width:100%;height:100%"></canvas>';robot(div.firstChild.getContext('2d'),28,27,1.1,i,t,t?3:1,true)}
 lock(settingsLocked);updateLobby();
}
function lock(on){settingsLocked=on;document.querySelectorAll('.configuration button').forEach(b=>b.disabled=on);$('difficulty').disabled=on||options.mode!=='ai';$('enemySkin').disabled=on||isOnline();text('settingNote',on?'경기 중에는 설정을 변경할 수 없습니다.':'경기 시작 전에 설정을 변경할 수 있습니다.');updateLobby()}
function getRecord(){try{const a=JSON.parse(localStorage.getItem('bomblink-v01-record'));return a&&['win','loss','draw'].every(k=>Number.isFinite(a[k]))?a:{win:0,loss:0,draw:0}}catch{return {win:0,loss:0,draw:0}}}
function displayRecord(){const r=getRecord();text('record',r.win+'승 '+r.loss+'패 '+r.draw+'무')}
function saveRecord(){if(recorded||game.mode!=='ai')return;recorded=true;const r=getRecord();r[game.winner===0?'win':game.winner===1?'loss':'draw']++;try{localStorage.setItem('bomblink-v01-record',JSON.stringify(r))}catch{}displayRecord();}
function overlay(){const state=game.state;
 if(isOnline()){
  $('overlay').classList.toggle('hidden',state==='running');$('pause').disabled=true;
  $('overSecondary').classList.toggle('hidden',!online.room&&!online.pending&&state!=='ended');
  $('play').disabled=!!online.pending||!!online.room&&state!=='ended';
  $('play').classList.toggle('hidden',!!online.room&&state!=='ended');
  if(state==='running'){text('matchStatus','온라인 전투 중');return;}
  if(state==='ended'){
   text('overLabel','MATCH COMPLETE');text('overTitle',game.winner===-1?'무승부':game.winner===localTeam()?'승리!':'패배');
   text('overDesc',(game.endReason==='disconnect'?'상대가 연결을 종료했습니다. · ':'')+'기지 '+game.hp[0]+' : '+game.hp[1]+(game.recordStatus==='recorded'?' · 전적 저장 완료':game.recordStatus==='failed'?' · 전적 저장 오류':' · 전적 미반영'));
   text('play','새 방 만들기');text('overSecondary','방 나가기');text('matchStatus','전투 종료');return;
  }
  text('overLabel','ONLINE ARENA');text('overTitle',online.room?(online.players===2?'대전 준비 중':'상대 대기 중'):online.pending?'서버 연결 중':'온라인 1:1 대전');
  text('overDesc',online.room?'방 '+online.room+' · '+online.message:online.message);
  text('play','방 만들기');text('overSecondary','방 나가기');text('matchStatus',online.room?(online.players===2?'준비 중':'상대 대기'):'대기 중');return;
 }
$('play').classList.remove('hidden');
$('overlay').classList.toggle('hidden',state==='running');$('overSecondary').classList.toggle('hidden',state==='ready'||state==='running');$('pause').disabled=state!=='running'&&state!=='paused';$('pause').textContent=state==='paused'?'▶':'Ⅱ';$('play').disabled=false;
 if(state==='ready'){text('overLabel','ARENA READY');text('overTitle','전투 준비 완료');text('overDesc','같은 곰돌이를 50회 전환하면 중형, 100회 전환하면 대형으로 변화합니다.');text('play','▶  전투 시작');text('matchStatus','대기 중');}
 else if(state==='paused'){text('overLabel','PAUSED');text('overTitle','일시 정지');text('overDesc','전투를 다시 이어가세요.');text('play','▶  계속하기');text('matchStatus','일시 정지');text('overSecondary','전투 나가기')}
 else if(state==='ended'){saveRecord();text('overLabel','MATCH COMPLETE');text('overTitle',game.winner===-1?'무승부':game.mode==='local'?(game.winner===0?'블루 팀 승리!':'그린 팀 승리!'):game.winner===0?'승리!':'패배');text('overDesc','기지 '+game.hp[0]+' : '+game.hp[1]+' · 코어 전환 '+game.stats[0].captures+'회 · 피해 '+game.stats[0].damage);text('play','▶  다시 플레이');text('matchStatus','전투 종료');text('overSecondary','설정으로 돌아가기');lock(false);}
 else text('matchStatus','전투 중');
}
function reset(start=false){online.close();displayedOnlineState='idle';$('onlineCode').value='';christmasMusic.stop();soundEffects.stop();game=new Game(options);recorded=false;particles=[];pulseRings=[];impactEffects.clear();keys.clear();touchDirections.clear();lock(false);$('feed').innerHTML='<p class="empty">전투 시작 후 기록됩니다.</p>';selection();if(start)startGame();else {overlay();hud();}}
function initAudio(){if(!audio){try{audio=new (window.AudioContext||window.webkitAudioContext)()}catch{}}if(audio?.state==='suspended')audio.resume().catch(()=>{})}
function tone(f=380,d=.08,type='sine',vol=.07){if(!muted)soundEffects.play(audio,f,d,type,vol*audioSettings.effects);}
function updateSoundButton(){$('sound').innerHTML=muted?'♪̸ <span>음소거</span>':'♪ <span>사운드</span>';$('sound').setAttribute('aria-label',muted?'소리 켜기':'소리 끄기');$('sound').setAttribute('aria-pressed',String(muted));}
function initSoundSettings(){
 updateSoundButton();
 for(const key of ['music','effects']){
  const input=$(key+'Volume'),output=$(key+'VolumeValue');
  const render=()=>{input.value=Math.round(audioSettings[key]*100);output.textContent=input.value+'%';};
  render();input.addEventListener('input',()=>{audioSettings[key]=Number(input.value)/100;render();if(key==='music'){christmasMusic.setVolume(audioSettings.music);if(!audioSettings.music)christmasMusic.stop();}else if(!audioSettings.effects)soundEffects.stop();saveAudioSettings(audioSettings);});
 }
}
function startGame(){if(isOnline()){requestOnline(true);return;}initAudio();game.start();lock(true);overlay();hud();tone(560,.15,'triangle')}
function togglePause(){if(isOnline())return;if(game.state==='paused'||game.state==='running'){game.pause();christmasMusic.stop();soundEffects.stop();if(game.state==='running')initAudio();keys.clear();touchDirections.clear();overlay();hud()}}
$('play').onclick=()=>{if(isOnline()){if(game.state==='ended')reset(false);requestOnline(true);return;}if(game.state==='paused'){togglePause();return}if(game.state==='ended'){reset(true);return}startGame()};
$('pause').onclick=togglePause;$('restart').onclick=()=>{if(game.state==='running'||game.state==='paused'){if(!confirm('진행 중인 전투를 종료하고 설정으로 돌아갈까요?'))return;}reset(false)};
$('overSecondary').onclick=()=>{if(isOnline())leaveOnline();else reset(false);};
$('sound').onclick=()=>{muted=!muted;audioSettings.muted=muted;saveAudioSettings(audioSettings);if(muted){christmasMusic.stop();soundEffects.stop();}updateSoundButton();if(!muted){initAudio();tone()}};
let resumeAfterGuide=false;$('help').onclick=()=>{resumeAfterGuide=!isOnline()&&game.state==='running';if(resumeAfterGuide)togglePause();keys.clear();touchDirections.clear();$('guide').showModal()};$('guideDone').onclick=()=> $('guide').close();$('closeGuide').onclick=()=> $('guide').close();$('guide').addEventListener('close',()=>{if(resumeAfterGuide&&game.state==='paused')togglePause();resumeAfterGuide=false});
const P1={w:0,d:1,s:2,a:3},AR={arrowup:0,arrowright:1,arrowdown:2,arrowleft:3};
function direct(team,d){if(isOnline()){online.command('move',{dir:d});return;}const p=game.players[team];p.target=null;game.move(team,d,false)}
function action(which,team=0){if(game.state!=='running')return;initAudio();if(isOnline()){online.command(which==='place'?'guide':which);return;}let p=game.players[team];if(which==='place'){if(!game.guide(team)){notifyLocal(team,'유도 발판을 설치하거나 회전할 수 없습니다.');tone(110,.09,'triangle')}}else if(which==='pulse'){if(p.pulse>0)notifyLocal(team,'펄스 재충전 중');else game.pulse(team)}else if(which==='dash'){if(p.dash>0)notifyLocal(team,'대시 재충전 중');else{p.target=null;p.move=0;if(!game.move(team,p.dir,true))notifyLocal(team,'이동할 수 없는 방향입니다.')}}hud();}
function notifyLocal(team,t){const p=game.players[team];game.emit('notice',p.x,p.y,team,t)}
window.addEventListener('keydown',e=>{if(e.target.matches('select,input,textarea')||$('guide').open||$('accountDialog').open||game.state!=='running'&&e.target.matches('button'))return;let k=e.key.toLowerCase();if(k in P1||k in AR||[' ','shift','q','enter','m','n','p'].includes(k)){if(k==='enter'&&game.state!=='running')return;e.preventDefault();if(!e.repeat){if(k==='p'){togglePause();return}if(k===' '){action('place');return}if(k==='shift'){action('dash');return}if(k==='q'){action('pulse');return}if(options.mode==='local'&&k==='enter'){action('place',1);return}if(options.mode==='local'&&k==='m'){action('dash',1);return}if(options.mode==='local'&&k==='n'){action('pulse',1);return}}keys.add(k);if(k in P1)direct(0,P1[k]);if(k in AR)direct(options.mode==='local'?1:0,AR[k]);}});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{keys.clear();touchDirections.clear()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();touchDirections.clear();christmasMusic.stop();soundEffects.stop()}});
for(const a of ['place','dash','pulse'])$(a).onclick=()=>action(a);
document.querySelectorAll('[data-aim]').forEach(b=>b.onclick=()=>{if(game.state!=='running')return;if(isOnline()){online.command('aim',{dir:Number(b.dataset.aim)});return;}game.players[0].target=null;game.aim(0,Number(b.dataset.aim));hud()});
const touchDirections=createDirectionControls(document.querySelectorAll('[data-dir]'),{canMove:()=>game.state==='running'&&!$('guide').open&&!$('accountDialog').open,onDirection:d=>direct(0,d)});
$('arena').addEventListener('pointerdown',e=>{if(game.state!=='running')return;const r=$('arena').getBoundingClientRect();const x=Math.floor((e.clientX-r.left)/r.width*W),y=Math.floor((e.clientY-r.top)/r.height*H);if(e.button===2){e.preventDefault();if(isOnline())online.command('place',{x,y});else game.place(0,x,y);return}if(e.button!==0)return;if(isOnline())online.command('target',{x,y});else game.setTarget(0,x,y);});
$('arena').addEventListener('contextmenu',e=>e.preventDefault());
function controls(){if(game.state!=='running')return;let d=touchDirections.current();for(const k of keys){if(k in P1)d=P1[k];if(options.mode!=='local'&&k in AR)d=AR[k]}if(d!==null)direct(0,d);if(options.mode==='local'){let d2=null;for(const k of keys)if(k in AR)d2=AR[k];if(d2!==null)direct(1,d2)}}
function hud(){const p=game.players[localTeam()];for(let i=0;i<2;i++){const color=i?'red':'blue';$(color+'HP').style.width=(100*game.hp[i]/CASTLE_MAX_HP)+'%';text(color+'Value',game.hp[i].toLocaleString('ko-KR')+' / '+CASTLE_MAX_HP.toLocaleString('ko-KR'));text(color+'Shield',game.shields[i]?'⛨ '+game.shields[i]:'');}
 const maxConversions=game.cores.reduce((max,c)=>Math.max(max,c.conversions??0),0),upgradedCount=game.cores.filter(c=>c.level===1).length,superCount=game.cores.filter(c=>c.level===2).length;
 text('coreProgress',maxConversions>=SUPER_UPGRADE_THRESHOLD?maxConversions+'회 · MAX':maxConversions+' / '+(maxConversions<UPGRADE_THRESHOLD?UPGRADE_THRESHOLD:SUPER_UPGRADE_THRESHOLD));text('upgradedCount',upgradedCount+'개');text('superCount',superCount+'개');$('coreStatus').classList.toggle('charged',upgradedCount>0);$('coreStatus').classList.toggle('supercharged',superCount>0);const traffic=coreTraffic(game);text('waitingCoreCount',traffic.waiting+'개');text('pendingSpawnCount',traffic.pending+'팀');$('trafficStatus').classList.toggle('congested',traffic.waiting+traffic.pending>0);
 const t=Math.ceil(game.time);text('timer',Math.floor(t/60).toString().padStart(2,'0')+':'+(t%60).toString().padStart(2,'0'));text('energyText',p.energy+' / '+p.ability.maxEnergy);text('speedText','이동속도 '+(p.speedLevel??0)+'단계');const cells=$('energyCells');while(cells.children.length<p.ability.maxEnergy)cells.append(document.createElement('i'));while(cells.children.length>p.ability.maxEnergy)cells.lastElementChild.remove();[...cells.children].forEach((el,i)=>el.classList.toggle('off',i>=p.energy));
 text('dashTime',p.dash>0?p.dash.toFixed(1)+' / '+p.ability.dashCooldown+'초':'사용 가능 · '+p.ability.dashCooldown+'초');text('pulseTime',p.pulse>0?p.pulse.toFixed(1)+' / '+p.ability.pulseCooldown+'초':'사용 가능 · '+p.ability.pulseCooldown+'초');$('dash').title='최대 '+p.ability.dashDistance+'칸 이동';$('pulse').title='맨해튼 범위 '+p.ability.pulseRange+'칸';$('place').disabled=!game.canGuide(localTeam());text('facingDirection',['↑','→','↓','←'][p.dir]+' '+DIR_NAMES[p.dir]);document.querySelectorAll('[data-aim]').forEach(b=>{const selected=Number(b.dataset.aim)===p.dir;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',selected);b.disabled=game.state!=='running'});$('dash').disabled=game.state!=='running'||p.dash>0;$('pulse').disabled=game.state!=='running'||p.pulse>0;
}
function events(){for(const e of game.events.splice(0)){let team=e.team>=0?e.team:0,col=teamColors[team],up=e.type==='upgrade',superUp=e.type==='super-upgrade',evolving=up||superUp,accent=superUp?'#d9a7ff':up?'#ff6573':e.type==='item'?'#ffe487':col;if(['hit','pulse','capture','upgrade','super-upgrade','shield','item','repair','dash','gate'].includes(e.type)){
 let n=reducedMotion.matches?0:superUp?64:up?44:e.type==='hit'?24:e.type==='pulse'?20:e.type==='capture'?10:5;for(let i=0;i<n;i++){let angle=Math.random()*Math.PI*2,vel=15+Math.random()*75;particles.push({x:e.x*T+T/2,y:e.y*T+T/2,vx:Math.cos(angle)*vel,vy:Math.sin(angle)*vel,life:.35+Math.random()*.45,col:accent,r:2+Math.random()*3});}
 }
 impactEffects.add(e,accent,reducedMotion.matches);
 if(e.type==='pulse')pulseRings.push({x:e.x*T+30,y:e.y*T+30,range:game.players[team].ability.pulseRange,col,life:.45});
 if(e.type==='hit')tone(125,.22,'sawtooth',.07);else if(e.type==='capture')tone(720,.09,'triangle');else if(superUp){tone(1400,.65,'triangle',.12);tone(840,.4,'sine',.08);}else if(up){tone(1050,.55,'triangle',.12);}else if(e.type==='pulse')tone(640,.24,'sine');else if(e.type==='item')tone(880,.12,'triangle');else if(e.type==='gate')tone(440,.045,'square',.025);else if(e.type==='dash')tone(260,.1,'triangle');
 if(['hit','capture','upgrade','super-upgrade','pulse','item','shield','repair','finish','notice'].includes(e.type)){const feed=$('feed');feed.querySelector('.empty')?.remove();let p=document.createElement('p');const mark=document.createElement('time');mark.textContent=Math.floor(game.elapsed/60)+':'+(Math.floor(game.elapsed)%60).toString().padStart(2,'0');const b=document.createElement('b');b.style.color=col;b.textContent=e.team===-1?'':team===0?'블루 ':'그린 ';p.append(mark,b,document.createTextNode(e.type==='hit'?'적 기지 피해 '+e.text:superUp?e.text.replace('초강화 코어 탄생!','대형 곰돌이 등장!'):up?e.text.replace('강화 코어 탄생!','중형 곰돌이 등장!'):e.text));if(evolving)p.classList.add(superUp?'super-upgrade-log':'upgrade-log');feed.prepend(p);while(feed.children.length>12)feed.lastChild.remove();}
 if(particles.length>240)particles.splice(0,particles.length-240);
 if(['hit','capture','upgrade','super-upgrade','pulse','item','shield','repair','notice'].includes(e.type))particles.push({x:e.x*T+T/2,y:e.y*T+18,vx:0,vy:-29,life:evolving?2.5:1.1,col:accent,text:superUp?'대형 곰돌이!':up?'중형 곰돌이!':e.text});
 }}
function arrow(c,x,y,d,col,size=16){c.save();c.translate(x,y);c.rotate(d*Math.PI/2);poly(c,[[0,-size],[-size*.67,-size*.03],[-size*.23,-size*.03],[-size*.23,size*.73],[size*.23,size*.73],[size*.23,-size*.03],[size*.67,-size*.03]],col);c.restore()}
const winterGround=document.createElement("canvas");winterGround.width=900;winterGround.height=540;let paintedMap=null,arenaScale=1;
function resizeArena(){
 const canvas=$('arena'),width=canvas.getBoundingClientRect().width;if(!width)return;
 const scale=arenaScaleFor(width,window.devicePixelRatio||1);
 if(scale!==arenaScale){arenaScale=scale;winterGround.width=900*scale;winterGround.height=540*scale;paintedMap=null;}
 fitArena(canvas,ctx,scale);
}
function drawMap(){
 if(paintedMap!==game.map){const ground= winterGround.getContext("2d");ground.setTransform(arenaScale,0,0,arenaScale,0,0);drawWinterGround(ground,game.map);paintedMap=game.map;}
 ctx.drawImage(winterGround,0,0,900,540);
 drawWinterWalls(ctx,game.map.walls,previewTime,game.map);
 drawSnowfall(ctx,previewTime,reducedMotion.matches);
 drawFestiveFlight(ctx,game.state==='ready'?previewTime:game.elapsed,reducedMotion.matches);
 for(let i=0;i<2;i++)drawBase(i);
}
function drawBase(team){
 const area=BASE_AREAS[team],x=area.x*T,y=area.y*T,w=area.w*T,h=area.h*T;
 const blue=team===0,col=teamColors[team],roof=blue?'#2366bf':'#218956',light=blue?'#69b8ff':'#72e4a0',dark=blue?'#163b76':'#155339';
 const gold='#f4c96e',stone='#e6d4a8',shade='#a68b63',ink='#514c40';
 const star=(sx,sy,r,fill=gold)=>{const pts=[];for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.43:r;pts.push([sx+Math.cos(a)*rr,sy+Math.sin(a)*rr]);}poly(ctx,pts,fill,'#996526',.8);};
 const tower=(tx,ty,tw,th)=>{
  const g=ctx.createLinearGradient(tx,0,tx+tw,0);g.addColorStop(0,shade);g.addColorStop(.25,'#f7e8c4');g.addColorStop(.75,stone);g.addColorStop(1,shade);
  round(ctx,tx,ty,tw,th,5,g,ink,1);
  for(let yy=ty+8;yy<ty+th-2;yy+=9){ctx.strokeStyle='#a18b6966';ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(tx+2,yy);ctx.lineTo(tx+tw-2,yy);ctx.stroke();}
  round(ctx,tx+tw*.39,ty+9,tw*.22,10,3,'#ffcf70','#98652c',.8);
  poly(ctx,[[tx-3,ty+1],[tx+tw/2,ty-19],[tx+tw+3,ty+1]],roof,dark,1.3);
  poly(ctx,[[tx-2,ty],[tx+tw/2,ty-19],[tx+tw*.42,ty]],light);
  ctx.strokeStyle=gold;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(tx-3,ty+1);ctx.lineTo(tx+tw+3,ty+1);ctx.stroke();star(tx+tw/2,ty-20,4);
 };
 ctx.save();ctx.translate(x,y);
 ctx.shadowBlur=14;ctx.shadowColor=col+'66';round(ctx,2,3,w-4,h-6,12,dark,col,2);ctx.shadowBlur=0;
 const ground=ctx.createLinearGradient(0,0,w,h);ground.addColorStop(0,'#b8a17d');ground.addColorStop(.5,'#f0dfb7');ground.addColorStop(1,'#a48b62');
 round(ctx,8,9,w-16,h-18,9,ground,ink,1);
 // The central keep and its blue or green roof.
 round(ctx,22,44,76,103,5,stone,ink,1.5);
 for(let yy=54;yy<143;yy+=10){ctx.strokeStyle='#a68b6366';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(24,yy);ctx.lineTo(96,yy);ctx.stroke();}
 poly(ctx,[[18,47],[60,16],[102,47]],roof,dark,1.5);
 poly(ctx,[[20,46],[60,16],[49,46]],light);
 ctx.strokeStyle=gold;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(19,47);ctx.lineTo(101,47);ctx.stroke();star(60,16,6);
 round(ctx,49,54,22,26,8,'#a98146',shade,1.4);round(ctx,53,57,14,19,6,'#ffdc82','#996b33',1);
 ctx.strokeStyle='#ae793a';ctx.beginPath();ctx.moveTo(60,58);ctx.lineTo(60,75);ctx.stroke();
 tower(11,43,22,55);tower(87,43,22,55);
 tower(11,119,22,38);tower(87,119,22,38);
 // Gold-edged pennants and an arched entrance.
 for(const bx of [35,77]){poly(ctx,[[bx,83],[bx+9,83],[bx+9,103],[bx+4.5,108],[bx,103]],roof,gold,1);star(bx+4.5,93,3);}
 round(ctx,44,102,32,40,10,shade,ink,1.5);round(ctx,49,107,22,35,8,dark,gold,1.4);
 ctx.strokeStyle=gold;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(60,110);ctx.lineTo(60,141);ctx.stroke();star(60,102,5);
 // Vines on the masonry.
 for(const vx of [34,83])for(let j=0;j<5;j++){const vy=115+j*5;circle(ctx,vx+Math.sin(j*2)*2,vy,2.4,'#4c985e');}
 // Three launch ports face the field.
 const edge=blue?w-7:7;
 for(let r=0;r<3;r++){const py=30+r*60;round(ctx,edge-4,py-9,8,18,3,dark,gold,1);circle(ctx,edge,py,2,light);}
 round(ctx,35,162,50,6,3,'#463d32',shade,1);if(game.hp[team]>0)round(ctx,36,163,48*game.hp[team]/CASTLE_MAX_HP,4,2,col);
 drawCastleSnow(ctx,0,0,w,previewTime);
 if(game.shields[team])round(ctx,3,3,w-6,h-6,12,null,'#b5edff',3);
 ctx.restore();
}
function drawGate(g){const x=g.x*T+30,y=g.y*T+30,col=teamColors[g.team];ctx.save();ctx.globalAlpha=Math.min(1,g.life/1.4);round(ctx,x-25,y-25,50,50,6,'#122d34',col+'90',1.5);round(ctx,x-21,y-21,42,42,4,col+'23');ctx.shadowBlur=12;ctx.shadowColor=col+'aa';arrow(ctx,x,y,g.dir,col,18);ctx.shadowBlur=0;ctx.fillStyle=col;ctx.fillRect(x-18,y+21,36*Math.min(1,g.life/(game.state==='ready'?14:game.players[g.team].ability.gateLife)),2);ctx.restore();}
function drawCore(c,preview=false){
 const wait=c.wait-(isOnline()&&game instanceof OnlineView?game.renderLag(performance.now()):0);
 const prog=preview?1:Math.max(0,Math.min(1,1-wait/.38)),x=(c.px+(c.x-c.px)*prog)*T+30,y=(c.py+(c.y-c.py)*prog)*T+30;
 const col=teamColors[c.team],level=c.level??0,count=c.conversions??0,model=bearStyle(level),r=level===2?21:level===1?19:16,blocked=!preview&&c.blockedTurns>0;
 const moving=!reducedMotion.matches&&!blocked&&(preview||c.x!==c.px||c.y!==c.py);
 drawBearCore(ctx,x,y,level,col,c.dir,preview?previewTime*2:prog,moving);
 if(blocked){ctx.save();ctx.strokeStyle='#ffcf72';ctx.lineWidth=2;ctx.setLineDash([3,3]);ctx.beginPath();ctx.arc(x,y,r+5,0,Math.PI*2);ctx.stroke();ctx.restore();round(ctx,x+r-4,y+r-4,13,13,3,'#473217','#ffcf72',1);ctx.fillStyle='#fff0ba';ctx.fillRect(x+r,y+r-1,2,7);ctx.fillRect(x+r+4,y+r-1,2,7);}
 if(!preview&&(count>0||level>0)){const label=level===2?'대형 '+count:count+'/'+(level===1?SUPER_UPGRADE_THRESHOLD:UPGRADE_THRESHOLD),w=level===2?66:54,labelY=y-r-18<2?y+r+5:y-r-18;round(ctx,x-w/2,labelY,w,15,4,'#0e1b25ee',model.light,1);ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=model.light;ctx.fillText(label,x,labelY+7.5);}
}
function drawItem(i){
 const x=i.x*T+30,ground=i.y*T+30,fall=Math.max(0,Math.min(1,(i.fall??0)/1.2));
 const y=reducedMotion.matches?ground:ground+( (i.dropY??ground)-ground)*fall;
 const col={skate:'#91e9ff',lightning:'#ffe270',spanner:'#a1f5b5',battery:'#e9ff96',repair:'#8ff3bb',shield:'#a1cfff'}[i.type]??'#ffffff';
 ctx.save();ctx.translate(x,y+(reducedMotion.matches?0:Math.sin(previewTime*4+i.x)*3));
 if(fall>0&&!reducedMotion.matches){ctx.strokeStyle='#e9d5a0';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-11,-26);ctx.lineTo(-5,-11);ctx.moveTo(11,-26);ctx.lineTo(5,-11);ctx.stroke();ctx.beginPath();ctx.arc(0,-25,13,Math.PI,0);ctx.fillStyle='#ed6665';ctx.fill();}
 ctx.shadowBlur=13;ctx.shadowColor=col;poly(ctx,[[0,-15],[15,0],[0,15],[-15,0]],'#19303c',col,2);ctx.shadowBlur=0;
 ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=2.4;ctx.lineCap='round';ctx.lineJoin='round';
 if(i.type==='lightning')poly(ctx,[[1,-10],[-7,2],[-1,2],[-3,10],[8,-4],[2,-4]],col);
 else if(i.type==='skate'){poly(ctx,[[-8,-8],[-2,-8],[0,-2],[8,1],[8,5],[-8,5]],col);ctx.beginPath();ctx.moveTo(-9,8);ctx.lineTo(9,8);ctx.stroke();}
 else if(i.type==='spanner'){ctx.beginPath();ctx.moveTo(6,-9);ctx.lineTo(1,-5);ctx.lineTo(5,-1);ctx.lineTo(9,-6);ctx.moveTo(2,-2);ctx.lineTo(-7,8);ctx.stroke();circle(ctx,-7,8,2,null,col,1.5);}
 else{ctx.font='bold 19px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(i.type==='battery'?'ϟ':i.type==='repair'?'+':'⛨',0,1);}
 ctx.restore();
}
function drawPlayer(p){let move=Math.max(0,p.move-(isOnline()&&game instanceof OnlineView?game.renderLag(performance.now()):0)),a=move>0?Math.max(0,Math.min(1,1-move/p.ability.moveTime)):1,x=(p.px+(p.x-p.px)*a)*T+30,y=(p.py+(p.y-p.py)*a)*T+30;const col=teamColors[p.team];if(p.team===localTeam()){round(ctx,p.x*T+3,p.y*T+3,T-6,T-6,5,'#7cf7d314',col+'75',1);if(p.target){round(ctx,p.target.x*T+6,p.target.y*T+6,T-12,T-12,5,null,col+'80',2)}}const walk=!reducedMotion.matches&&move>0, dashed=Math.abs(p.x-p.px)+Math.abs(p.y-p.py)>1;
 if(walk&&dashed){ctx.save();for(let i=3;i>=1;i--){const t=Math.max(0,a-i*.14);ctx.globalAlpha=.34*(1-i/4);circle(ctx,(p.px+(p.x-p.px)*t)*T+30,(p.py+(p.y-p.py)*t)*T+30,12-i*2,skins[p.skin].color);}ctx.restore();}
 const bob=walk?3*Math.sin(a*Math.PI):0;robot(ctx,x,y-bob,1.13,p.skin,p.team,p.dir);ctx.fillStyle=col;round(ctx,x-17,y+23,34,12,4,'#0c1b23');ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 10px system-ui';ctx.fillStyle=col;ctx.fillText(p.team===localTeam()?'YOU':isOnline()?'OPP':options.mode==='local'?'2P':options.mode==='practice'?'BOT':'AI',x,y+29);}
function drawPulseRings(dt){pulseRings=pulseRings.filter(r=>{if(game.state==='running'||game.state==='ended')r.life-=dt;if(r.life<=0)return false;const phase=1-r.life/.45,rad=r.range*T*(reducedMotion.matches?1:.25+.75*phase);ctx.save();ctx.globalAlpha=.72*(1-phase);poly(ctx,[[r.x,r.y-rad],[r.x+rad,r.y],[r.x,r.y+rad],[r.x-rad,r.y]],null,r.col,3);ctx.restore();return true;});}
function draw(dt){drawMap();if(game.state==='ready'){
  for(const g of [{x:4,y:4,dir:1,team:0,life:14},{x:10,y:4,dir:3,team:1,life:14},{x:7,y:1,dir:2,team:0,life:14},{x:7,y:7,dir:0,team:1,life:14}])if(game.open(g.x,g.y,true))drawGate(g);
  const phase=(previewTime*.48)%1;drawCore({x:2+phase,y:4,px:2,py:4,dir:1,team:0},true);drawCore({x:12-phase,y:4,px:12,py:4,dir:3,team:1},true);drawCore({x:2,y:2-phase,px:2,py:2,dir:0,team:0},true);drawCore({x:12,y:6+phase,px:12,py:6,dir:2,team:1},true);
  for(const i of [{x:4,y:2,type:'skate'},{x:7,y:2,type:'lightning'},{x:11,y:6,type:'spanner'}])if(game.open(i.x,i.y,true))drawItem(i);
 }else{for(const g of game.gates.values())drawGate(g);for(const i of game.items)drawItem(i);for(const c of game.cores)drawCore(c);}
 drawPulseRings(dt);for(const p of game.players)drawPlayer(p);
 if(!reducedMotion.matches)impactEffects.draw(ctx,dt,game.state==='running'||game.state==='ended');else impactEffects.clear();
 particles=particles.filter(p=>{if(game.state==='running'||game.state==='ended'){p.life-=dt;if(!reducedMotion.matches){p.x+=p.vx*dt;p.y+=p.vy*dt;}}if(p.life<=0)return false;ctx.save();ctx.globalAlpha=Math.min(1,p.life*2.2);if(p.text){ctx.font='bold 15px system-ui';ctx.lineWidth=3;ctx.strokeStyle='#0a1721';ctx.fillStyle=p.col;ctx.textAlign='center';ctx.strokeText(p.text,p.x,p.y);ctx.fillText(p.text,p.x,p.y);}else circle(ctx,p.x,p.y,p.r,p.col);ctx.restore();return true;});
}
function syncMusic(){if(!muted&&audioSettings.music>0&&!document.hidden&&game.state==='running'&&audio?.state==='running'){christmasMusic.start(audio);christmasMusic.tick()}else if(christmasMusic.active)christmasMusic.stop()}
function loop(now){const dt=Math.min(.06,(now-last)/1000);last=now;if(!reducedMotion.matches)previewTime+=dt;const prev=game.state;controls();if(!isOnline())game.step(dt);syncMusic();events();if(game.state!==prev)overlay();if(now-lastHud>100){hud();lastHud=now;}draw(dt);requestAnimationFrame(loop)}
initSoundSettings();initSettings();reset();displayRecord();resizeArena();
if(typeof ResizeObserver!=='undefined'){const observer=new ResizeObserver(resizeArena);observer.observe($('arena'));}
window.addEventListener('resize',resizeArena);requestAnimationFrame(loop);
