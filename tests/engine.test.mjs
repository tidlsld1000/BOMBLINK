import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Game,maps,BASES,BASE_AREAS,DIRS,baseTeam,W,H,CASTLE_MAX_HP,coreDamage} from '../dist/engine.mjs';
const fresh=(args={})=>{let g=new Game(args);g.start();return g};
for(let i=0;i<maps.length;i++){test(maps[i].name+' 양쪽 이동로와 스폰 검증',()=>{
 let g=fresh({map:i});for(let p of g.players){assert.ok(g.open(p.x,p.y,true));assert.ok(g.path(p.x,p.y,7,0,true)||g.path(p.x,p.y,7,3,true));}
 assert.ok(g.pathToBase(2,4,1));assert.ok(g.pathToBase(12,4,0));
});}
test('초기 상태와 일시 정지',()=>{const g=new Game();assert.deepEqual(g.hp,[1500,1500]);assert.equal(g.state,'ready');g.step(.1);assert.equal(g.time,150);g.start();g.step(.1);assert.ok(g.time<150);g.pause();let t=g.time;g.step(.1);assert.equal(g.time,t);g.pause();assert.equal(g.state,'running')});
test('벽과 기지 충돌 차단',()=>{const g=fresh();g.players[0].x=0;g.players[0].y=2;assert.equal(g.move(0,3),false);g.players[0].y=2;assert.equal(g.move(0,2),false);g.players[0].x=2;g.players[0].y=2;assert.equal(g.move(0,1),false)});
test('대시 이동 및 재사용 시간',()=>{const g=fresh();let p=g.players[0];assert.ok(g.move(0,1,true));assert.ok(p.x>3);assert.equal(p.dash,3);assert.equal(g.move(0,1,true),false);for(let i=0;i<31;i++)g.step(.1);assert.equal(p.dash,0)});
test('게이트 비용·범위·방향·쿨다운 검증',()=>{const g=fresh();assert.equal(g.place(0,10,4,1),false);assert.ok(g.place(0));assert.equal(g.players[0].energy,4);assert.equal(g.place(0),false);assert.equal(g.gates.size,1)});
test('게이트 소유권 전환과 화살표 적용',()=>{const g=fresh();const p=g.players[0];assert.ok(g.place(0,p.x,p.y,1));const c={x:p.x,y:p.y,team:1,dir:3};assert.ok(g.advance(c));assert.equal(c.team,0);assert.equal(c.dir,1);assert.equal(c.x,p.x+1);assert.equal(g.stats[0].captures,1)});
test('상대 게이트 덮어쓰기',()=>{const g=fresh();g.players[1].x=3;g.players[1].y=4;assert.ok(g.place(0,2,4,1));assert.ok(g.place(1,2,4,3));assert.equal(g.gates.get('2,4').team,1)});
test('적 기지 피해·피해 통계',()=>{const g=fresh();assert.equal(g.advance({x:12,y:4,dir:1,team:0}),false);assert.equal(g.hp[1],1486);assert.equal(g.stats[0].damage,14)});
test('실드가 피해를 한 번 방어',()=>{const g=fresh();g.shields[1]=1;g.advance({x:12,y:4,dir:1,team:0});assert.equal(g.shields[1],0);assert.equal(g.hp[1],1500)});
test('자기 기지 도착 시 회복',()=>{const g=fresh();g.hp[0]=81;g.advance({x:2,y:4,dir:3,team:0});assert.equal(g.hp[0],86)});
test('펄스 범위 및 적 코어 전환',()=>{const g=fresh();g.cores=[{x:3,y:4,team:1,dir:3},{x:10,y:4,team:1,dir:3}];assert.ok(g.pulse(0));assert.equal(g.cores[0].team,0);assert.equal(g.cores[1].team,1);assert.equal(g.players[0].pulse,9);assert.equal(g.pulse(0),false)});
test('아이템 배터리 에너지 충전',()=>{const g=fresh();g.players[0].energy=0;g.items=[{x:3,y:4,type:'battery'}];g.move(0,1);assert.equal(g.players[0].energy,5);assert.equal(g.items.length,0)});
test('아이템 수리·실드',()=>{const g=fresh();const p=g.players[0];g.hp[0]=60;g.items=[{x:p.x,y:p.y,type:'repair'}];g.collect(p);assert.equal(g.hp[0],72);g.items=[{x:p.x,y:p.y,type:'shield'}];g.collect(p);assert.equal(g.shields[0],1)});
test('게이트 자연 소멸과 에너지 회복',()=>{const g=fresh({mode:'practice'});g.place(0);for(let i=0;i<145;i++)g.step(.1);assert.equal(g.gates.size,0);assert.equal(g.players[0].energy,5)});
test('코어 자동 생성',()=>{const g=fresh({mode:'practice'});for(let i=0;i<12;i++)g.step(.1);assert.equal(g.cores.length,2)});
test('마우스 목적지 자동 이동',()=>{const g=fresh({mode:'practice'});g.setTarget(0,4,4);for(let i=0;i<12;i++)g.step(.1);assert.equal(g.players[0].x,4);assert.equal(g.players[0].target,null)});
test('승리 및 무승부 확정',()=>{const g=fresh();g.hp[1]=0;g.step(.05);assert.equal(g.state,'ended');assert.equal(g.winner,0);const t=fresh({duration:.1});t.step(.1);assert.equal(t.winner,-1)});
test('AI 모든 맵·난이도 조합 장시간 시뮬레이션',()=>{for(let map=0;map<maps.length;map++)for(let difficulty=0;difficulty<3;difficulty++){const g=fresh({map,difficulty,duration:150,rng:()=>.43});for(let i=0;i<1600&&g.state==='running';i++)g.step(.1);assert.equal(g.state,'ended');assert.ok(g.hp.every(h=>h>=0&&h<=1500));assert.ok(g.cores.every(c=>g.open(c.x,c.y)));assert.ok(g.players.every(p=>g.open(p.x,p.y,true)));assert.ok(g.stats[1].gates+g.stats[1].captures>0);}});

test('새 코어는 개별 전환 횟수 0, 미강화로 생성',()=>{
 const g=fresh();g.spawn(0);g.spawn(1);
 const [a,b]=g.cores;assert.equal(a.conversions,0);assert.equal(b.conversions,0);assert.equal(a.level,0);assert.equal(b.level,0);
 g.capture(a,1);assert.equal(a.conversions,1);assert.equal(b.conversions,0);
});
test('실제 소유권 변경만 누적, 정확히 50회에 한 번 강화',()=>{
 const g=fresh();g.spawn(0);const c=g.cores[0];c.life=6;
 for(let i=0;i<49;i++){assert.equal(g.capture(c,1-c.team),true);assert.equal(g.capture(c,c.team),false)}
 assert.equal(c.conversions,49);assert.equal(c.level,0);assert.equal(c.life,6);
 g.capture(c,1-c.team);
 assert.equal(c.conversions,50);assert.equal(c.level,1);assert.equal(c.life,25);
 assert.equal(g.stats[0].captures+g.stats[1].captures,50);
 assert.equal(g.events.filter(e=>e.type==='upgrade').length,1);
 c.life=8;g.capture(c,1-c.team);assert.equal(c.conversions,51);assert.equal(c.level,1);assert.equal(c.life,8);assert.equal(g.events.filter(e=>e.type==='upgrade').length,1);
});
test('서로 다른 두 코어의 전환 횟수 합산 금지',()=>{
 const g=fresh();g.spawn(0);g.spawn(1);
 for(const c of g.cores){for(let i=0;i<25;i++)g.capture(c,1-c.team);}
 assert.equal(g.stats[0].captures+g.stats[1].captures,50);assert.ok(g.cores.every(c=>c.conversions===25&&c.level===0));
});
test('전환 펄스로 50회째 소유권 변경 시 강화',()=>{
 const g=fresh();g.spawn(1);const c=g.cores[0];
 Object.assign(c,{x:3,y:4,px:3,py:4,conversions:49,life:4});
 assert.ok(g.pulse(0));assert.equal(c.team,0);assert.equal(c.conversions,50);assert.equal(c.level,1);assert.equal(c.life,25);
});
test('교차 게이트와 실제 경과 시간으로 50회 전환 가능',()=>{
 const g=fresh({mode:'local',duration:150});g.spawnClock=1000;g.itemClock=1000;g.spawn(0);const c=g.cores[0];
 Object.assign(c,{x:7,y:4,px:7,py:4});
 Object.assign(g.players[0],{x:8,y:4,dir:3});Object.assign(g.players[1],{x:7,y:4,dir:1});
 assert.ok(g.place(0,8,4,3));assert.ok(g.place(1,7,4,1));
 for(let i=0;i<210&&c.level===0;i++){
  for(const [team,x,dir] of [[0,8,3],[1,7,1]])if(g.gates.get(x+',4')?.life<2)g.place(team,x,4,dir);
  g.step(.1);assert.ok(g.cores.includes(c));
 }
 assert.equal(c.conversions,50);assert.equal(c.level,1);assert.ok(c.life>=24.9);assert.ok(g.elapsed<21);
 assert.equal(g.events.filter(e=>e.type==='upgrade').length,1);
});
test('강화 코어 현재 소유 팀의 적 기지에 피해 42 적용, 통계 일치',()=>{
 const g=fresh();const c={x:12,y:4,dir:1,team:0,level:1,conversions:50};
 assert.equal(g.advance(c),false);assert.equal(g.hp[1],1458);assert.equal(g.stats[0].damage,42);
 const d={x:2,y:4,dir:3,team:0,level:1,conversions:50};g.capture(d,1);assert.equal(g.advance(d),false);assert.equal(g.hp[0],1458);assert.equal(g.stats[1].damage,42);
});
test('강화 코어 피해는 남은 내구도를 넘지 않으며 실드 규칙 유지',()=>{
 const g=fresh();g.hp[1]=20;g.shields[1]=1;g.advance({x:12,y:4,dir:1,team:0,level:1});assert.equal(g.hp[1],20);assert.equal(g.shields[1],0);
 g.advance({x:12,y:4,dir:1,team:0,level:1});assert.equal(g.hp[1],0);assert.equal(g.stats[0].damage,20);g.step(.05);assert.equal(g.winner,0);
});
test('강화 코어도 자기 기지에 도착시 기존 수리량 유지',()=>{
 const g=fresh();g.hp[0]=60;g.advance({x:2,y:4,dir:3,team:0,level:1});assert.equal(g.hp[0],65);assert.equal(g.stats[0].damage,0);
});

test('양쪽 성이 각각 2×3칸, 로봇 통과 금지 및 폭탄 접촉 영역',()=>{
 const g=fresh();assert.equal(BASE_AREAS.length,2);
 for(let t=0;t<2;t++){const a=BASE_AREAS[t];assert.equal(a.w*a.h,6);for(let y=a.y;y<a.y+a.h;y++)for(let x=a.x;x<a.x+a.w;x++){assert.equal(baseTeam(x,y),t);assert.ok(g.isBase(x,y));assert.equal(g.open(x,y,true),false);assert.equal(g.open(x,y),true)}}
 for(const [x,y,d,t] of [[12,3,1,1],[12,4,1,1],[12,5,1,1],[13,2,2,1],[14,6,0,1],[2,3,3,0],[2,4,3,0],[2,5,3,0],[0,2,2,0],[1,6,0,0]]){
  const h=fresh(),c={x,y,dir:d,team:1-t};assert.equal(h.advance(c),false);assert.equal(h.hp[t],1486);
 }
});
test('각 맵 양 팀 로봇은 모든 이동 가능 칸에 접근 가능',()=>{
 for(let map=0;map<maps.length;map++){const g=fresh({map});
  for(const p of g.players)for(let x=0;x<W;x++)for(let y=0;y<H;y++)if(g.open(x,y,true))assert.notEqual(g.path(p.x,p.y,x,y,true),null,maps[map].name+' '+p.team+' '+x+','+y);
 }
});
test('양 팀 로봇의 상하좌우 직접 이동',()=>{
 for(let t=0;t<2;t++)for(let d=0;d<4;d++){const g=fresh();const p=g.players[t];Object.assign(p,{x:7,y:4,px:7,py:4,move:0});const [dx,dy]=DIRS[d];assert.ok(g.move(t,d));assert.equal(p.x,7+dx);assert.equal(p.y,4+dy);assert.equal(p.dir,d);}
});
test('Space / Enter: 상하좌우 중 바라보는 방향으로 발판 설치',()=>{
 for(let t=0;t<2;t++)for(let d=0;d<4;d++){const g=fresh();const p=g.players[t];Object.assign(p,{x:7,y:4,px:7,py:4});g.aim(t,d);assert.ok(g.guide(t));assert.equal(g.gates.get('7,4').dir,d);assert.equal(p.energy,4);}
});
test('Space 반복으로 네 방향 순환, 회전 중 에너지 및 수명 유지',()=>{
 const g=fresh(),p=g.players[0];Object.assign(p,{x:7,y:4,px:7,py:4,dir:0});assert.ok(g.guide(0));
 const gate=g.gates.get('7,4');p.energy=0;
 for(const d of [1,2,3,0]){p.cooldown=0;assert.ok(g.canGuide(0));assert.ok(g.guide(0));assert.equal(gate.dir,d);assert.equal(p.dir,d);assert.equal(gate.life,14);assert.equal(p.energy,0);}
 p.cooldown=0;g.aim(0,2);assert.ok(g.guide(0));assert.equal(gate.dir,2);
});
test('회전 시 벽 방향 건너뜀, 성 쪽 화살표 허용',()=>{
 const g=fresh(),p=g.players[0];Object.assign(p,{x:2,y:2,px:2,py:2,dir:0});assert.ok(g.guide(0));p.cooldown=0;
 assert.ok(g.guide(0));assert.equal(g.gates.get('2,2').dir,2); // x3,y2 is an obstacle
 Object.assign(p,{x:2,y:4,px:2,py:4,dir:3,cooldown:0});assert.ok(g.guide(0));assert.equal(g.gates.get('2,4').dir,3); // castle is a valid bomb target
});
test('수명 만료 직전 동일 방향 발판 갱신',()=>{
 const g=fresh(),p=g.players[0];Object.assign(p,{x:7,y:4,dir:1});assert.ok(g.guide(0));g.gates.get('7,4').life=1;p.cooldown=0;
 assert.ok(g.guide(0));assert.equal(g.gates.get('7,4').dir,1);assert.equal(g.gates.get('7,4').life,14);assert.equal(p.energy,3);
});
test('폭탄이 발판의 네 방향을 따라 4칸 이상 이동 가능',()=>{
 const cases=[[7,5,0],[5,4,1],[7,3,2],[9,4,3]];
 for(const [x,y,d] of cases){const g=fresh(),p=g.players[0];Object.assign(p,{x,y,dir:d});assert.ok(g.guide(0));const c={x,y,px:x,py:y,team:1,dir:(d+2)%4,manual:0,conversions:0,life:25};const [dx,dy]=DIRS[d];
  for(let i=1;i<=4;i++){assert.ok(g.advance(c));assert.equal(c.x,x+i*dx);assert.equal(c.y,y+i*dy);assert.equal(c.team,0);assert.equal(c.conversions,1);}
 }
});
test('폭탄은 상단·중앙·하단 출구와 경로를 모두 사용하며 모든 맵에서 상대 성에 도달',()=>{
 for(let map=0;map<maps.length;map++)for(let t=0;t<2;t++){const g=fresh({map,mode:'practice'});let rows=[];
  for(let lane=0;lane<3;lane++){g.spawn(t);const c=g.cores.at(-1);rows.push(c.y);assert.ok(g.open(c.x,c.y,true));let visited=[c.y],n=0;
   while(n++<65&&g.advance(c))visited.push(c.y);
   assert.ok(n<65,maps[map].name);assert.equal(baseTeam(c.x,c.y),1-t);if(lane===1)assert.ok(visited.includes(1));if(lane===2)assert.ok(visited.includes(7));
  }assert.deepEqual(rows,[4,3,5]);assert.equal(g.hp[1-t],1458);
 }
});
test('폭탄이 모서리/벽에 도달하면 방향을 재탐색하고 성 밖으로 벗어나지 않음',()=>{
 for(let map=0;map<maps.length;map++){const g=fresh({map});const c={x:2,y:0,px:2,py:0,team:0,dir:0,manual:1,life:25};assert.ok(g.advance(c));assert.ok(g.open(c.x,c.y));assert.equal(c.manual,0);}
});
test('모든 맵의 실제 이동 가능 칸에서 가능한 사방 발판 및 폭탄 이동',()=>{
 for(let map=0;map<maps.length;map++){const g=fresh({map});for(let x=0;x<W;x++)for(let y=0;y<H;y++)if(g.open(x,y,true))for(let d=0;d<4;d++){
  const [dx,dy]=DIRS[d],nx=x+dx,ny=y+dy;if(!g.open(nx,ny)||g.isBase(nx,ny))continue;
  const t=0,p=g.players[t];Object.assign(p,{x,y,dir:d,cooldown:0,energy:5});g.gates.clear();
  assert.ok(g.guide(t));const c={x,y,team:1,dir:(d+2)%4,manual:0,life:25,conversions:0};assert.ok(g.advance(c));assert.equal(c.x,nx);assert.equal(c.y,ny);
 }
 }
});
test('상하 방향 교차 발판의 50회 강화 폭탄 회귀 검증',()=>{
 const g=fresh({mode:'local'});g.spawnClock=1000;g.itemClock=1000;g.spawn(0);const c=g.cores[0];Object.assign(c,{x:7,y:3,px:7,py:3});
 Object.assign(g.players[0],{x:7,y:4,dir:0});Object.assign(g.players[1],{x:7,y:3,dir:2});assert.ok(g.guide(0));assert.ok(g.guide(1));
 for(let i=0;i<210&&c.level===0;i++){for(const [team,y] of [[0,4],[1,3]])if(g.gates.get('7,'+y)?.life<2)g.guide(team);g.step(.1);assert.ok(g.cores.includes(c));}
 assert.equal(c.conversions,50);assert.equal(c.level,1);
});

test('성 초기 최대 체력 1500: 양 진영, 모든 모드 및 모든 맵에 적용',()=>{
 for(let map=0;map<maps.length;map++)for(const mode of ['ai','local','practice']){
  const g=new Game({map,mode});assert.equal(CASTLE_MAX_HP,1500);assert.deepEqual(g.hp,[1500,1500]);g.start();assert.deepEqual(g.hp,[1500,1500]);
 }
});
test('회복 및 수리 아이템 상한이 1500, 양 팀에서 동일',()=>{
 for(let team=0;team<2;team++){const g=fresh(),p=g.players[team];
  g.hp[team]=1498;g.advance({x:p.x,y:p.y,dir:team===0?3:1,team,level:2});assert.equal(g.hp[team],1500);
  g.hp[team]=1495;g.items=[{x:p.x,y:p.y,type:'repair'}];g.collect(p);assert.equal(g.hp[team],1500);
  g.hp[team]=1490;g.advance({x:p.x,y:p.y,dir:team===0?3:1,team,level:2});assert.equal(g.hp[team],1495);
 }
});
test('두 단계 강화 경계 및 100회 이후 중복 강화·수명 회복 금지',()=>{
 const g=fresh();g.spawn(0);const c=g.cores[0];c.life=5;
 for(let i=0;i<49;i++)g.capture(c,1-c.team);
 assert.equal(c.level,0);assert.equal(coreDamage(c),14);assert.equal(c.life,5);
 g.capture(c,1-c.team);assert.equal(c.conversions,50);assert.equal(c.level,1);assert.equal(coreDamage(c),42);assert.equal(c.life,25);
 c.life=4;for(let i=0;i<49;i++){g.capture(c,1-c.team);assert.equal(g.capture(c,c.team),false);}
 assert.equal(c.conversions,99);assert.equal(c.level,1);assert.equal(c.life,4);
 g.capture(c,1-c.team);assert.equal(c.conversions,100);assert.equal(c.level,2);assert.equal(coreDamage(c),70);assert.equal(c.life,25);
 c.life=9;g.capture(c,1-c.team);assert.equal(c.conversions,101);assert.equal(c.level,2);assert.equal(c.life,9);
 assert.equal(g.events.filter(e=>e.type==='super-upgrade').length,1);
 for(let i=0;i<20;i++)g.capture(c,1-c.team);
 assert.equal(c.level,2);assert.equal(c.life,9);assert.equal(g.events.filter(e=>e.type==='super-upgrade').length,1);
});
test('2차 강화는 서로 다른 폭탄 전환 횟수를 합산하지 않음',()=>{
 const g=fresh();g.spawn(0);g.spawn(1);
 for(const c of g.cores)for(let i=0;i<50;i++)g.capture(c,1-c.team);
 assert.equal(g.stats[0].captures+g.stats[1].captures,100);assert.ok(g.cores.every(c=>c.level===1&&c.conversions===50));assert.equal(g.events.filter(e=>e.type==='super-upgrade').length,0);
});
test('펄스에서 100번째 소유권 전환 시 초강화',()=>{
 const g=fresh();g.spawn(1);const c=g.cores[0];
 Object.assign(c,{x:3,y:4,px:3,py:4,conversions:99,level:1,life:3});
 assert.ok(g.pulse(0));assert.equal(c.level,2);assert.equal(c.team,0);assert.equal(coreDamage(c),70);assert.equal(c.life,25);assert.equal(g.events.at(-2).type,'super-upgrade');
});
test('실제 상하·좌우 교차 발판 랠리에서 누적 100회까지 각각 도달',()=>{
 for(const vertical of [false,true]){
  const g=fresh({mode:'local'});g.spawnClock=1000;g.itemClock=1000;g.spawn(0);const c=g.cores[0];
  const a=vertical?{x:7,y:4,dir:0}:{x:8,y:4,dir:3},b=vertical?{x:7,y:3,dir:2}:{x:7,y:4,dir:1};
  Object.assign(c,{x:b.x,y:b.y,px:b.x,py:b.y});Object.assign(g.players[0],a);Object.assign(g.players[1],b);
  assert.ok(g.guide(0));assert.ok(g.guide(1));let firstSeen=false,secondSeen=false;
  for(let i=0;i<450&&c.level<2;i++){
   for(const [team,p] of [[0,a],[1,b]])if(g.gates.get(p.x+','+p.y)?.life<2)assert.ok(g.guide(team));
   g.step(.1);assert.ok(g.cores.includes(c));
   if(c.level===1){firstSeen=true;assert.equal(coreDamage(c),42)}
   if(c.level===2){secondSeen=true;assert.equal(coreDamage(c),70)}
  }
  assert.ok(firstSeen&&secondSeen);assert.equal(c.conversions,100);assert.ok(c.life>=24.9);assert.ok(g.elapsed<40);
 }
});
test('일반·강화·초강화 데미지 각각 14/42/70, 양쪽 성 접촉과 소유권 유지',()=>{
 for(const [level,damage] of [[0,14],[1,42],[2,70]])for(const team of [0,1]){
  const g=fresh();const c={x:team===0?12:2,y:4,dir:team===0?1:3,team,level,conversions:level*50};
  assert.equal(g.advance(c),false);assert.equal(g.hp[1-team],1500-damage);assert.equal(g.stats[team].damage,damage);
  const d={x:team===0?2:12,y:4,dir:team===0?3:1,team,level,conversions:level*50};
  g.capture(d,1-team);assert.equal(d.level,level);assert.equal(g.advance(d),false);assert.equal(g.hp[team],1500-damage);
 }
});
test('초강화 폭탄도 실드 방어, 남은 체력 이상 피해 금지, 파괴 판정',()=>{
 const g=fresh();g.hp[1]=35;g.shields[1]=1;
 const c=()=>({x:12,y:4,dir:1,team:0,level:2,conversions:100});
 g.advance(c());assert.equal(g.hp[1],35);assert.equal(g.shields[1],0);assert.equal(g.stats[0].damage,0);
 g.advance(c());assert.equal(g.hp[1],0);assert.equal(g.stats[0].damage,35);g.step(.05);assert.equal(g.state,'ended');assert.equal(g.winner,0);
});
test('제한시간 유지 및 체력 우세 시 승리',()=>{
 const g=fresh({duration:.1});g.hp[0]=1500;g.hp[1]=1430;g.step(.1);assert.equal(g.state,'ended');assert.equal(g.winner,0);
});
