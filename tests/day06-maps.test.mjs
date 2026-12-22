import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Game,maps,baseTeam,W,H,SPAWN_ROWS} from '../dist/engine.mjs';
import {drawWinterGround,drawWinterWalls} from '../dist/winter.mjs';

test('Two original winter maps appended without changing map order',()=>{
    assert.deepEqual(maps.map(m=>m.eng),['ORBIT DOCK','PRISM GARDEN','NEON CANYON','SOLAR FOUNDRY','SNOW VILLAGE','CANDY CANE SQUARE','WINTER FESTIVAL']);
    assert.deepEqual(maps.slice(4,6).map(m=>m.winterTheme),['village','candy']);
});

for(const map of [4,5])test(maps[map].eng+' symmetric layout and open spawn lanes',()=>{
    const g=new Game({map,mode:'practice'}),walls=maps[map].walls;
    assert.equal(g.walls.size,walls.length);
    for(const [x,y] of walls){
        assert.ok(x>=0&&x<W&&y>=0&&y<H);
        assert.equal(baseTeam(x,y),-1);
        assert.ok(g.walls.has((W-1-x)+','+y));
    }
    for(const y of SPAWN_ROWS){
        assert.ok(g.open(2,y,true)&&g.open(W-3,y,true));
        const left=g.pathToBase(2,y,1),right=g.pathToBase(W-3,y,0);
        assert.ok(left?.length);
        assert.equal(left.length,right?.length);
    }
});

test('Theme-aware painting differentiates new maps without modifying rules',()=>{
    const paints=[];
    const c=new Proxy({},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>{if(k==='fillStyle')paints.push(v);o[k]=v;return true;}});
    const before=JSON.stringify(maps);
    drawWinterGround(c,maps[4]);drawWinterWalls(c,maps[4].walls,0,maps[4]);
    assert.ok(paints.includes('#ad795e'));
    paints.length=0;
    drawWinterGround(c,maps[5]);drawWinterWalls(c,maps[5].walls,0,maps[5]);
    assert.ok(paints.includes('#fff2f5'));
    assert.ok(paints.includes('#d2b8c6'));
    assert.equal(JSON.stringify(maps),before);
});

test('Day 06 UI builds from all maps and repaints the selected theme',()=>{
    const html=readFileSync(new URL('../dist/classic.html',import.meta.url),'utf8');
    const ui=readFileSync(new URL('../dist/game.mjs',import.meta.url),'utf8');
    assert.match(html,/V\d+\.\d+\.\d+\s*·\s*DAY/);
    assert.ok(ui.includes('maps.forEach((m,i)=>'));
    assert.ok(ui.includes('paintedMap!==game.map'));
    assert.ok(ui.includes('drawWinterWalls(ctx,game.map.walls,previewTime,game.map)'));
});
