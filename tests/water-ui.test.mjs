import test from 'node:test';
import assert from 'node:assert/strict';

test('Water UI initializes, resizes and handles a held and released space key',async()=>{
 const elements=new Map(),listeners={},frames=[];
 const gradient={addColorStop(){}};
 class Element {
  constructor(tag='div'){
   this.tagName=tag.toUpperCase();this.style={};this.dataset={};this.children=[];this.hidden=false;
   this.classList={toggle(){}};this.width=1152;this.height=672;
   this.context=new Proxy({canvas:this,createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,createPattern:()=>({})},{
    get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)
   });
  }
  getContext(){return this.context;}
  getBoundingClientRect(){return {width:1440,height:400};}
  append(...items){this.children.push(...items);}
  setAttribute(k,v){this[k]=v;}
  addEventListener(k,fn){this[k]=fn;}
  setPointerCapture(){}
 }
 const sizes=Array.from({length:6},(_,i)=>{const e=new Element('button');e.dataset.teamSize=String(i+1);return e;});
 const village=new Element('img'),sky=new Element('img');
 village.complete=sky.complete=true;village.naturalWidth=sky.naturalWidth=1200;
 globalThis.HTMLElement=Element;
 globalThis.document={
  getElementById(id){if(!elements.has(id))elements.set(id,new Element(id==='field'||id==='villageSnow'?'canvas':'div'));return elements.get(id);},
  createElement:tag=>new Element(tag),
  querySelector:s=>s==='.scene img'?village:sky,
  querySelectorAll:s=>s==='[data-team-size]'?sizes:[]
 };
 globalThis.window={devicePixelRatio:1,addEventListener:(k,fn)=>{listeners[k]=fn;}};
 globalThis.matchMedia=()=>({matches:true});
 globalThis.Image=class{constructor(){this.complete=true;this.naturalWidth=1448;this.naturalHeight=1086;}};
 globalThis.requestAnimationFrame=fn=>frames.push(fn);
 await import('../dist/zodiac-game.mjs');
 const frame=t=>{const fn=frames.shift();assert.ok(fn);fn(t);};
 frame(16);
 sizes[1].click();
 assert.equal(sizes[1]['aria-pressed'],'true');
 sizes[0].click();
 elements.get('start').onclick();
 const event=code=>({code,target:new Element(),repeat:false,preventDefault(){}});
 listeners.keydown(event('ArrowLeft'));
 for(let i=1;i<16;i++)frame(16+i*50);
 listeners.keyup(event('ArrowLeft'));
 listeners.keydown(event('Space'));frame(800);
 assert.match(elements.get('powerText').textContent,/놓으면/);
 listeners.keyup(event('Space'));frame(850);
 assert.doesNotMatch(elements.get('powerText').textContent,/놓으면/);
});
