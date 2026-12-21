const messages={
 BAD_CREDENTIALS:'닉네임은 한글·영문·숫자·밑줄 3~16자, 비밀번호는 12~128자로 입력하세요.',
 NAME_TAKEN:'이미 사용 중인 닉네임입니다.',LOGIN_FAILED:'닉네임 또는 비밀번호가 일치하지 않습니다.',
 AUTH_RATE:'요청이 많습니다. 잠시 후 다시 시도하세요.',AUTH_BUSY:'서버가 처리 중입니다. 잠시 후 다시 시도하세요.',
 LOCAL_ONLY:'계정은 현재 로컬 서버에서만 이용할 수 있습니다.'
};
export function initAccounts({canChange=()=>true,onSession=()=>{},onUpdate=()=>{}}={}){
 const $=id=>document.getElementById(id),dialog=$('accountDialog');
 let user=null,busy=false,available=false;
 const text=(id,value)=>{$(id).textContent=value;};
 const summary=u=>u.nickname+' · '+u.wins+'승 '+u.losses+'패 '+u.draws+'무 · 승률 '+u.winRate+'% · '+u.points+'점';
 function render(){
  $('accountForm').classList.toggle('hidden',!!user);
  $('accountLogout').classList.toggle('hidden',!user);
  for(const id of ['accountLogin','accountRegister','accountLogout','accountRefresh'])$(id).disabled=busy||((id!=='accountRefresh')&&(!available||!canChange()));
  $('accountClose').disabled=busy;
  text('accountOpen',user?user.nickname+' · 랭킹':'계정 · 랭킹');
  text('accountProfile',user?summary(user):'게스트 · 온라인 전적 미반영');
  onUpdate();
 }
 async function api(path,body){
  const opts={cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(8000)};
  if(body!==undefined){opts.method='POST';opts.headers={'Content-Type':'application/json'};opts.body=JSON.stringify(body);}
  const response=await fetch('./api/'+path,opts);
  let data;try{data=await response.json();}catch{throw new Error('Node.js 서버에서 계정 기능을 실행하세요.');}
  if(!response.ok)throw new Error(messages[data.error]??'계정 요청 실패. 다시 시도하세요.');
  return data;
 }
 function showRanking(rows){
  const table=$('accountRanking');table.replaceChildren();
  for(const r of rows.slice(0,20)){
   const tr=document.createElement('tr');for(const v of [r.rank,r.nickname,r.points,r.wins+'/'+r.losses+'/'+r.draws,r.winRate+'%']){
    const td=document.createElement('td');td.textContent=String(v);tr.append(td);
   }table.append(tr);
  }
  text('rankingStatus',rows.length?'승리 3점 · 무승부 1점 · 패배 0점':'아직 기록된 온라인 대전이 없습니다.');
 }
 async function refresh(){
  if(busy)return;busy=true;render();
  try{const [me,rank]=await Promise.all([api('me'),api('ranking')]);available=true;user=me.user??null;showRanking(rank.ranking??[]);text('accountNotice','두 로그인 계정 간 대전만 전적에 반영됩니다.');}
  catch(e){available=false;user=null;$('accountRanking').replaceChildren();text('rankingStatus','랭킹을 불러올 수 없습니다.');text('accountNotice',e.message);}
  finally{busy=false;render();}
 }
 async function auth(action){
  if(busy||!available||!canChange())return;
  if(action!=='logout'&&!$('accountForm').reportValidity())return;
  busy=true;render();
  const body=action==='logout'?{}:{nickname:$('accountNickname').value,password:$('accountPassword').value};
  try{
   const result=await api(action,body);user=result.user??null;$('accountPassword').value='';onSession();
   text('accountNotice',action==='logout'?'로그아웃했습니다.':action==='register'?'회원가입 및 로그인이 완료되었습니다.':'로그인했습니다.');
   try{const rank=await api('ranking');showRanking(rank.ranking??[]);}catch{text('rankingStatus','랭킹을 새로고침하세요.');}
  }catch(e){$('accountPassword').value='';text('accountNotice',e.message);}
  finally{busy=false;render();}
 }
 $('accountOpen').onclick=()=>{if(!canChange())return;dialog.showModal();refresh();};
 $('accountClose').onclick=()=>{if(!busy)dialog.close();};
 dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
 $('accountForm').onsubmit=e=>{e.preventDefault();auth('login');};
 $('accountRegister').onclick=()=>auth('register');
 $('accountLogout').onclick=()=>auth('logout');
 $('accountRefresh').onclick=refresh;
 return {refresh,get user(){return user;},get busy(){return busy;}};
}
