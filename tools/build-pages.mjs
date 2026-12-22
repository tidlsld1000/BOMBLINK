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
 if(!/\.(mjs|css|svg|webp)$/.test(entry.name))continue;
 await copyFile(join(source,entry.name),join(out,entry.name));
}
let html=await readFile(join(source,'index.html'),'utf8');
html=html.replace(/<button\b[^>]*data-mode="online"[^>]*>.*?<\/button>/s,'');
html=html.replace('</head>','<style>#accountOpen,.online-panel{display:none!important}.pages-note{padding:8px 16px;text-align:center;background:#20394b;color:#d9f3ff;font:14px system-ui}</style></head>');
html=html.replace('<body>','<body><div class="pages-note">GitHub Pages · AI 대전 / 로컬 2P / 연습 모드</div>');
html=html.replace('AI · 로컬 · 온라인 대전','AI · 로컬 · 연습');
await writeFile(join(out,'index.html'),html);
await writeFile(join(out,'.nojekyll'),'');
console.log('BOMBLINK static site:',out);
