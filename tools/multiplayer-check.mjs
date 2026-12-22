import {WebSocket} from 'ws';
import {performance,monitorEventLoopDelay} from 'node:perf_hooks';
import {setTimeout as delay} from 'node:timers/promises';
import {EventEmitter} from 'node:events';
import {parseArgs} from 'node:util';
import {pathToFileURL} from 'node:url';
import {startServer} from '../server/index.mjs';

const check=(condition,message)=>{if(!condition)throw new Error(message);};
const percentile=(values,p)=>values.length?values[Math.min(values.length-1,Math.ceil(values.length*p)-1)]:0;
const round=n=>Math.round(n*100)/100;

// A bounded, loopback-only exercise. It creates no persistent accounts or records.
function makeClient(url,pair,index,metrics){
 const socket=new WebSocket(url),changes=new EventEmitter(),latest=new Map(),errors=[];
 let closing=false,lastTick=-1,lastState='',seq=0;
 const fail=e=>{errors.push(e instanceof Error?e:new Error(String(e)));changes.emit('change');};
 socket.on('error',e=>{if(!closing)fail(e);});
 socket.on('close',()=>{if(!closing)fail('Unexpected socket close');});
 socket.on('message',raw=>{
  try{
   const message=JSON.parse(raw.toString());metrics.receivedBytes+=raw.length;
   if(message.type==='error')throw new Error('Server rejected request: '+message.code);
   if(message.type==='snapshot'){
    check(message.code===pair.code,'Snapshot crossed room boundaries');
    check(Number.isSafeInteger(message.tick)&&message.tick>=lastTick,'Snapshot tick moved backwards');
    check(message.tick!==lastTick||message.state!==lastState,'Duplicate snapshot');
    check(Array.isArray(message.hp)&&message.hp.length===2&&message.hp.every(n=>Number.isFinite(n)&&n>=0&&n<=message.castleMaxHp),'Invalid HP');
    check(Array.isArray(message.players)&&message.players.length===2&&message.players.every((p,i)=>p.team===i),'Invalid players');
    lastTick=message.tick;lastState=message.state;metrics.snapshots++;
    if(message.state==='running'){
     const key=String(message.tick),rawText=raw.toString(),other=pair.pending.get(key);
     if(other){check(other.index!==index&&other.data===rawText,'Clients received different snapshots');pair.pending.delete(key);metrics.matchedSnapshots++;}
     else{pair.pending.set(key,{index,data:rawText});if(pair.pending.size>256)pair.pending.delete(pair.pending.keys().next().value);}
    }
   }
   latest.set(message.type,message);changes.emit('change');
  }catch(e){fail(e);}
 });
 function waitFor(type,predicate=()=>true,timeout=6000){
  return new Promise((resolve,reject)=>{
   let timer;
   const finish=(err,value)=>{clearTimeout(timer);changes.off('change',inspect);err?reject(err):resolve(value);};
   const inspect=()=>{if(errors.length){finish(errors[0]);return;}if(closing){finish(new Error('Socket closed'));return;}const m=latest.get(type);if(m&&predicate(m))finish(null,m);};
   timer=setTimeout(()=>finish(new Error('Timed out waiting for '+type)),timeout);changes.on('change',inspect);inspect();
  });
 }
 const send=m=>{check(socket.readyState===WebSocket.OPEN,'Socket is not open');socket.send(JSON.stringify(m));};
 return {waitFor,send,errors,nextSeq:()=>++seq,close(){closing=true;socket.terminate();changes.emit('change');}};
}
export async function runMultiplayerCheck({rooms=8,durationMs=1500}={}){
 check(Number.isInteger(rooms)&&rooms>=1&&rooms<=16,'rooms must be 1..16');
 check(Number.isInteger(durationMs)&&durationMs>=600&&durationMs<=10000,'durationMs must be 600..10000');
 const lag=monitorEventLoopDelay({resolution:20});lag.enable();
 const metrics={rooms,clients:rooms*2,snapshots:0,matchedSnapshots:0,receivedBytes:0,acknowledgements:0};
 const rtts=[],pairs=[],clients=[];let server;
 try{
  server=await startServer({port:0});const url='ws://127.0.0.1:'+server.address.port+'/ws';
  for(let i=0;i<rooms;i++){
   const pair={pending:new Map()};pair.clients=[0,1].map(index=>makeClient(url,pair,index,metrics));
   pairs.push(pair);clients.push(...pair.clients);
  }
  await Promise.all(clients.map(c=>c.waitFor('hello')));
  await Promise.all(pairs.map(async(pair,i)=>{
   const [host,guest]=pair.clients;host.send({type:'create',map:i%6,skin:i%8,listed:true});
   const joined=await host.waitFor('joined');pair.code=joined.code;
   guest.send({type:'join',code:joined.code,skin:(i+1)%8});await guest.waitFor('joined');
   await host.waitFor('room',m=>m.players===2);
   host.send({type:'ready',ready:true});guest.send({type:'ready',ready:true});
   await host.waitFor('room',m=>m.roster?.every(p=>p?.ready));host.send({type:'start'});
   await Promise.all(pair.clients.map(c=>c.waitFor('snapshot',m=>m.state==='running')));
  }));
  const start=performance.now();
  while(performance.now()-start<durationMs){
   await Promise.all(clients.map(async(c,i)=>{
    const seq=c.nextSeq(),sent=performance.now();c.send({type:'input',seq,command:'move',dir:(i+seq)%4});
    const ack=await c.waitFor('ack',m=>m.seq===seq);check(typeof ack.applied==='boolean','Invalid acknowledgement');
    rtts.push(performance.now()-sent);metrics.acknowledgements++;
   }));
   await delay(120);
  }
  metrics.elapsedMs=round(performance.now()-start);
  // An abrupt disconnect must end only its own match.
  pairs[0].clients[1].close();
  const ended=await pairs[0].clients[0].waitFor('snapshot',m=>m.state==='ended');
  check(ended.endReason==='disconnect'&&ended.winner===0,'Disconnect result incorrect');
  for(const pair of pairs.slice(1)){
   const m=await pair.clients[0].waitFor('snapshot',s=>s.state==='running');check(m.state==='running','Another room ended');
  }
  await Promise.all(pairs.map(async(pair,i)=>{
   const members=i===0?[pair.clients[0]]:pair.clients;
   await Promise.all(members.map(async c=>{c.send({type:'leave'});await c.waitFor('left');}));
  }));
  check(clients.every(c=>c.errors.length===0),'Client validation failed');
  check(server.service.rooms.size===0,'Rooms remained after leaving');
  check(metrics.matchedSnapshots>=rooms*2,'Too few matching snapshots');
  rtts.sort((a,b)=>a-b);
  return {...metrics,ackLatencyMs:{p50:round(percentile(rtts,.5)),p95:round(percentile(rtts,.95)),max:round(rtts.at(-1)??0)},
   eventLoopDelayMs:{mean:round(Number.isFinite(lag.mean)?lag.mean/1e6:0),max:round(lag.max/1e6)},remainingRooms:server.service.rooms.size,passed:true};
 }finally{
  lag.disable();for(const c of clients)c.close();if(server)await server.close();
 }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  const {values}=parseArgs({options:{rooms:{type:'string',default:'8'},duration:{type:'string',default:'1500'}}});
  const report=await runMultiplayerCheck({rooms:Number(values.rooms),durationMs:Number(values.duration)});
  console.log(JSON.stringify(report,null,2));
 }catch(e){console.error('Multiplayer check failed:',e.message);process.exitCode=1;}
}
