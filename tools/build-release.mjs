import {readdir,readFile,writeFile,mkdir,lstat} from 'node:fs/promises';
import {join,relative,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root=dirname(dirname(fileURLToPath(import.meta.url)));
const roots=['dist','server','tests','tools','docs'];
const files=['.gitignore','README.md','package.json','package-lock.json'];
const extensions=new Set(['.mjs','.html','.css','.md','.json','.webp','.png','.svg','.py']);
async function collect(dir){
 for(const entry of await readdir(join(root,dir),{withFileTypes:true})){
  if(entry.name.startsWith('.')||entry.name==='node_modules'||entry.name==='data')continue;
  const path=dir+'/'+entry.name;
  if(entry.isSymbolicLink())throw new Error('Symlink not allowed: '+path);
  if(entry.isDirectory())await collect(path);
  else if(entry.isFile()&&extensions.has(entry.name.slice(entry.name.lastIndexOf('.'))))files.push(path);
 }
}
const table=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function crc32(data){let c=0xffffffff;for(const b of data)c=table[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
for(const dir of roots)await collect(dir);
files.sort();
const chunks=[],central=[];let offset=0;
for(const name of files){
 const path=join(root,name),stat=await lstat(path);
 if(!stat.isFile()||stat.isSymbolicLink())throw new Error('Not a regular file: '+name);
 const data=await readFile(path),label=Buffer.from(name),crc=crc32(data);
 if(data.length>0xffffffff||offset>0xffffffff)throw new Error('ZIP64 is not supported');
 const local=Buffer.alloc(30);local.writeUInt32LE(0x04034b50,0);local.writeUInt16LE(20,4);local.writeUInt16LE(0x800,6);local.writeUInt16LE(33,12);local.writeUInt32LE(crc,14);local.writeUInt32LE(data.length,18);local.writeUInt32LE(data.length,22);local.writeUInt16LE(label.length,26);
 const entry=Buffer.alloc(46);entry.writeUInt32LE(0x02014b50,0);entry.writeUInt16LE(20,4);entry.writeUInt16LE(20,6);entry.writeUInt16LE(0x800,8);entry.writeUInt16LE(33,14);entry.writeUInt32LE(crc,16);entry.writeUInt32LE(data.length,20);entry.writeUInt32LE(data.length,24);entry.writeUInt16LE(label.length,28);entry.writeUInt32LE(offset,42);
 chunks.push(local,label,data);central.push(entry,label);offset+=local.length+label.length+data.length;
}
const directory=Buffer.concat(central),end=Buffer.alloc(22);
if(files.length>65535)throw new Error('Too many files');
end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(files.length,8);end.writeUInt16LE(files.length,10);end.writeUInt32LE(directory.length,12);end.writeUInt32LE(offset,16);
const archive=Buffer.concat([...chunks,directory,end]),version=JSON.parse(await readFile(join(root,'package.json'),'utf8')).version;
if(!/^\d+\.\d+\.\d+$/.test(version))throw new Error('Invalid version');
const out=join(root,'release'),name='BOMBLINK_V'+version+'.zip',hash=createHash('sha256').update(archive).digest('hex');
await mkdir(out,{recursive:true});await writeFile(join(out,name),archive);await writeFile(join(out,name+'.sha256'),hash+'  '+name+'\n');
console.log(JSON.stringify({archive:relative(root,join(out,name)),files:files.length,bytes:archive.length,sha256:hash},null,2));
