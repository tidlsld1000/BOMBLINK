import * as sqlite from 'node:sqlite';
import {randomBytes,randomUUID,scrypt,timingSafeEqual,createHash} from 'node:crypto';
import {promisify} from 'node:util';
import {mkdirSync} from 'node:fs';
import {dirname} from 'node:path';

const Database=sqlite.Database??sqlite.DatabaseSync;
const derive=promisify(scrypt),HASH={N:32768,r:8,p:3,maxmem:64*1024*1024};
const sessionLife=12*60*60*1000;
const tokenHash=t=>createHash('sha256').update(t).digest('hex');
export class AccountError extends Error{constructor(code,status=400){super(code);this.code=code;this.status=status;}}
function credentials(nickname,password){
 if(typeof nickname!=='string'||typeof password!=='string')throw new AccountError('BAD_CREDENTIALS');
 const name=nickname.normalize('NFKC').trim();
 if(!/^[A-Za-z0-9가-힣_]{3,16}$/.test(name)||[...password].length<12||[...password].length>128||Buffer.byteLength(password)>512)throw new AccountError('BAD_CREDENTIALS');
 return {name,key:name.toLowerCase(),password};
}
const profile=r=>({nickname:r.nickname,wins:r.wins,losses:r.losses,draws:r.draws,points:3*r.wins+r.draws,games:r.wins+r.losses+r.draws,winRate:r.wins+r.losses+r.draws?Math.round(1000*r.wins/(r.wins+r.losses+r.draws))/10:0});
const statsSQL=`
WITH outcomes AS (
 SELECT player0 AS id, CASE winner WHEN -1 THEN 'D' WHEN 0 THEN 'W' ELSE 'L' END AS result FROM matches
 UNION ALL
 SELECT player1 AS id, CASE winner WHEN -1 THEN 'D' WHEN 1 THEN 'W' ELSE 'L' END AS result FROM matches
), stats AS (
 SELECT id, SUM(result='W') AS wins, SUM(result='L') AS losses, SUM(result='D') AS draws FROM outcomes GROUP BY id
)
SELECT u.id,u.nickname,COALESCE(s.wins,0) AS wins,COALESCE(s.losses,0) AS losses,COALESCE(s.draws,0) AS draws
FROM accounts u LEFT JOIN stats s ON u.id=s.id
`;
export class AccountStore{
 constructor(path=':memory:',{now=Date.now}={}){
  this.now=now;this.sessions=new Map();this.activeHashes=0;
  if(path!==':memory:')mkdirSync(dirname(path),{recursive:true,mode:0o700});
  this.db=new Database(path);
  this.db.exec(`PRAGMA foreign_keys=ON;
   CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY,nickname TEXT NOT NULL,name_key TEXT NOT NULL UNIQUE,salt TEXT NOT NULL,password_hash TEXT NOT NULL,created_at INTEGER NOT NULL) STRICT;
   CREATE TABLE IF NOT EXISTS matches(id TEXT PRIMARY KEY,player0 TEXT NOT NULL REFERENCES accounts(id),player1 TEXT NOT NULL REFERENCES accounts(id),winner INTEGER NOT NULL CHECK(winner IN(-1,0,1)),reason TEXT NOT NULL CHECK(reason IN('match_complete','disconnect')),played_at INTEGER NOT NULL,CHECK(player0<>player1)) STRICT;
   CREATE INDEX IF NOT EXISTS match_p0 ON matches(player0);
   CREATE INDEX IF NOT EXISTS match_p1 ON matches(player1);`);
 }
 async hash(password,salt){
  if(this.activeHashes>=4)throw new AccountError('AUTH_BUSY',429);
  this.activeHashes++;try{return await derive(password,salt,64,HASH);}finally{this.activeHashes--;}
 }
 async register(nickname,password){
  const c=credentials(nickname,password);
  // Unique constraint handles simultaneous registrations.
  if(this.db.prepare('SELECT id FROM accounts WHERE name_key=?').get(c.key))throw new AccountError('NAME_TAKEN',409);
  if(this.db.prepare('SELECT COUNT(*) AS n FROM accounts').get().n>=10000)throw new AccountError('ACCOUNT_LIMIT',503);
  const salt=randomBytes(16).toString('hex'),digest=await this.hash(c.password,salt),id=randomUUID();
  if(this.closed)throw new AccountError('AUTH_BUSY',503);
  try{this.db.prepare('INSERT INTO accounts VALUES(?,?,?,?,?,?)').run(id,c.name,c.key,salt,digest.toString('hex'),this.now());}
  catch(e){if(this.db.prepare('SELECT id FROM accounts WHERE name_key=?').get(c.key))throw new AccountError('NAME_TAKEN',409);throw e;}
  return {id,nickname:c.name};
 }
 async login(nickname,password){
  const c=credentials(nickname,password);
  const row=this.db.prepare('SELECT id,nickname,salt,password_hash FROM accounts WHERE name_key=?').get(c.key);
  const digest=await this.hash(c.password,row?.salt??'00000000000000000000000000000000');
  if(!row||!timingSafeEqual(digest,Buffer.from(row.password_hash,'hex')))throw new AccountError('LOGIN_FAILED',401);
  return {id:row.id,nickname:row.nickname};
 }
 pruneSessions(){for(const [k,v] of this.sessions)if(v.expires<=this.now())this.sessions.delete(k);}
 createSession(user){
  if(this.closed)throw new AccountError('AUTH_BUSY',503);
  this.pruneSessions();if(this.sessions.size>=1024)throw new AccountError('SESSION_LIMIT',503);
  const token=randomBytes(32).toString('hex');this.sessions.set(tokenHash(token),{user:{id:user.id,nickname:user.nickname},expires:this.now()+sessionLife});return token;
 }
 resolve(token){
  if(typeof token!=='string'||!(/^[a-f0-9]{64}$/).test(token))return null;
  const k=tokenHash(token),s=this.sessions.get(k);if(!s)return null;
  if(s.expires<=this.now()){this.sessions.delete(k);return null;}
  return {...s.user};
 }
 revoke(token){if(typeof token==='string'&&token.length===64)this.sessions.delete(tokenHash(token));}
 recordMatch({id,players,winner,reason}){
  if(typeof id!=='string'||id.length>64||!Array.isArray(players)||players.length!==2||players.some(x=>typeof x!=='string')||players[0]===players[1]||![-1,0,1].includes(winner)||!['match_complete','disconnect'].includes(reason))throw new Error('Invalid match record');
  // A single unique, atomic INSERT is the entire durable outcome; aggregate stats are derived.
  const result=this.db.prepare('INSERT INTO matches(id,player0,player1,winner,reason,played_at) VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING').run(id,players[0],players[1],winner,reason,this.now());
  if(result.changes===0){
   const existing=this.db.prepare('SELECT player0,player1,winner,reason FROM matches WHERE id=?').get(id);
   if(!existing||existing.player0!==players[0]||existing.player1!==players[1]||existing.winner!==winner||existing.reason!==reason)throw new Error('Conflicting match outcome');
  }
  return true;
 }
 profile(id){const row=this.db.prepare(statsSQL+' WHERE u.id=?').get(id);return row?profile(row):null;}
 ranking(){return this.db.prepare(statsSQL+' WHERE s.id IS NOT NULL ORDER BY (3*s.wins+s.draws) DESC,s.wins DESC,s.losses ASC,u.name_key ASC LIMIT 20').all().map((r,i)=>({rank:i+1,...profile(r)}));}
 close(){if(this.closed)return;this.closed=true;this.sessions.clear();this.db.close();}
}
