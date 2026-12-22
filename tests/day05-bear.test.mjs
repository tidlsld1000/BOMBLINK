import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bearStyle,drawBearCore,bearAuraColor} from '../dist/bear.mjs';
import {coreDamage,UPGRADE_THRESHOLD,SUPER_UPGRADE_THRESHOLD,CASTLE_MAX_HP,teamColors} from '../dist/engine.mjs';

test('Three original bear clothes and increasing model sizes',()=>{
    const styles=[0,1,2].map(bearStyle);
    assert.deepEqual(styles.map(s=>s.coat),['#f2c443','#d74351','#8050c7']);
    assert.ok(styles[0].scale<styles[1].scale&&styles[1].scale<styles[2].scale);
    assert.equal(bearStyle(99),styles[0]);
});

test('Bear levels preserve damage and castle rules',()=>{
    assert.deepEqual([0,1,2].map(level=>coreDamage({level})),[14,42,70]);
    assert.deepEqual([0,1,2].map(level=>bearStyle(level).damage),[14,42,70]);
    assert.equal(CASTLE_MAX_HP,1500);
    assert.equal(UPGRADE_THRESHOLD,50);assert.equal(SUPER_UPGRADE_THRESHOLD,100);
});

test('Canvas bear rendering supports every tier, team, direction and motion mode',()=>{
    for(const level of [0,1,2])for(const team of [0,1])for(let dir=0;dir<4;dir++)for(const moving of [false,true]){
        const colors=new Set();let balance=0;const methods=['translate','scale','beginPath','ellipse','fill','stroke','roundRect','moveTo','lineTo'];const c={save(){balance++;},restore(){balance--;}};
        for(const name of methods)c[name]=()=>{};
        const spy=new Proxy(c,{set(obj,key,value){if(key==='fillStyle'||key==='strokeStyle')colors.add(value);obj[key]=value;return true;}});
        drawBearCore(spy,30,30,level,teamColors[team],dir,.25,moving);
        assert.equal(balance,0);assert.ok(colors.has(bearStyle(level).coat));assert.ok(colors.has(teamColors[team]));
    }
});

test('V0.1.7 game and all three tier previews are wired',()=>{
    const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
    const ui=readFileSync(new URL('../dist/game.mjs',import.meta.url),'utf8');
    assert.match(html,/V\d+\.\d+\.\d+\s*·\s*DAY/);
    for(const level of [0,1,2])assert.equal(html.split(`data-bear-level="${level}"`).length-1,1);
    assert.ok(ui.includes('drawBearCore(ctx,x,y,level,col,c.dir'));
    assert.ok(ui.includes("from './bear.mjs'"));
    assert.ok(ui.includes('c.blockedTurns>0'));
});


test('Strong team aura is independent of all three jacket colours',()=>{
    assert.equal(bearAuraColor(teamColors[0]),'#2994ff');
    assert.equal(bearAuraColor(teamColors[1]),'#25e477');
    assert.equal(bearAuraColor('#8eacb0'),'#8eacb0');

    for(const level of [0,1,2])
    for(const team of [0,1])
    for(const moving of [false,true]){
        const aura=bearAuraColor(teamColors[team]);
        const fills=[],strokes=[],glows=[];
        let balance=0;

        const c={
            save(){balance++;},
            restore(){balance--;},
            stroke(){
                strokes.push([this.strokeStyle,this.lineWidth]);
            },
            fill(){fills.push(this.fillStyle);}
        };

        for(const name of [
            'translate','scale','beginPath','ellipse',
            'roundRect','moveTo','lineTo'
        ])c[name]=()=>{};

        const spy=new Proxy(c,{
            set(obj,key,value){
                if(key==='shadowColor')glows.push(value);
                obj[key]=value;
                return true;
            }
        });

        drawBearCore(spy,30,30,level,teamColors[team],1,.25,moving);

        assert.equal(balance,0);
        assert.ok(fills.includes(bearStyle(level).coat));
        assert.ok(glows.includes(aura));
        assert.ok(strokes.some(([color,width])=>color===aura&&width>=3.5));
        assert.ok(strokes.some(([color,width])=>color==='#10232e'&&width>=5));
    }
});