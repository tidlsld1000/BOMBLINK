import {readdir,readFile,writeFile,copyFile,mkdir} from 'node:fs/promises';
import {dirname,resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=dirname(dirname(fileURLToPath(import.meta.url)));
const source=join(root,'dist'),out=resolve(process.argv[2]??join(root,'_site'));
if(out===source||out===root)throw new Error('Choose a separate output directory');
await mkdir(out,{recursive:true});
if((await readdir(out)).length)throw new Error('Output directory must be empty');
for(const entry of await readdir(source,{withFileTypes:true})){
 if(!entry.isFile()||entry.name==='index.html'||entry.name.startsWith('online-lab.'))continue;
 if(!/\.(mjs|css|svg|webp|png)$/.test(entry.name)&&!['classic.html','water.html','winter-reference-preview.html'].includes(entry.name))continue;
 await copyFile(join(source,entry.name),join(out,entry.name));
}
// The classic page uses the local server for online play and accounts.
for(const page of ['classic.html','water.html']){
 let html=await readFile(join(source,page),'utf8');
 if(page==='classic.html'){
  html=html.replace(/<button\b[^>]*data-mode="online"[^>]*>.*?<\/button>/s,'');
  html=html.replace('</head>','<style>#accountOpen,.online-panel{display:none!important}</style></head>');
 }
 await writeFile(join(out,page),html);
}
await writeFile(join(out,'index.html'),await readFile(join(source,'index.html')));
await writeFile(join(out,'.nojekyll'),'');
console.log('BOMBLINK static site:',out);
