import test from 'node:test';
import assert from 'node:assert/strict';
import {
    Game, skins, W, H, DIRS, getCharacterAbility
} from '../dist/engine.mjs';

function skinIndex(name) {
    const index = skins.findIndex(
        s => String(s.eng).trim().toUpperCase() === name
    );
    assert.ok(index >= 0, `Unknown character: ${name}`);
    return index;
}

function makeGame(name, enabled=true) {
    const skin = skinIndex(name);

    const g = new Game({
        map: 0,
        skin,
        enemySkin: skin,
        characterAbilities: enabled
    });

    g.state = 'running';
    g.aiClock = 9999;
    g.spawnClock = 9999;
    g.itemClock = 9999;

    return g;
}

function openLine(g, steps) {
    for (let y=0; y<H; y++) {
        for (let x=0; x<W; x++) {
            for (let d=0; d<4; d++) {
                const [dx,dy] = DIRS[d];

                if (Array.from(
                    {length: steps+1},
                    (_,i) => g.open(x+dx*i,y+dy*i,true)
                ).every(Boolean)) {
                    return {x,y,d};
                }
            }
        }
    }
    throw new Error('No open movement line');
}

function position(g, team, steps) {
    const pos = openLine(g,steps);
    const p = g.players[team];

    Object.assign(p,{
        x:pos.x,y:pos.y,
        px:pos.x,py:pos.y,
        move:0,dash:0
    });

    return {p,...pos};
}

function pulseTarget(g,team,distance) {
    const p = g.players[team];

    g.cores = [];
    g.spawn(1-team);

    const c = g.cores.find(c => c.team===1-team);
    assert.ok(c,'Enemy core spawn failed');

    for(let y=0;y<H;y++) {
        for(let x=0;x<W;x++) {
            if(!g.open(x,y,true)) continue;

            for(let ny=0;ny<H;ny++) {
                for(let nx=0;nx<W;nx++) {
                    if(!g.open(nx,ny,true)) continue;

                    if(Math.abs(x-nx)+Math.abs(y-ny)===distance) {
                        Object.assign(p,{x,y,px:x,py:y,pulse:0});
                        Object.assign(c,{x:nx,y:ny});
                        return c;
                    }
                }
            }
        }
    }

    throw new Error('No valid pulse target');
}

const expected = {
    VOLT: ['regenInterval',2.3/1.15],
    AQUA: ['moveTime',0.115/1.1],
    MOSS: ['gateLife',17],
    NOVA: ['pulseCooldown',7],
    FLARE: ['dashCooldown',2.5],
    FROST: ['pulseRange',4],
    SHADOW: ['dashDistance',4],
    SPARK: ['maxEnergy',6]
};

test('All eight passive configurations', () => {
    for(const [name,[key,value]] of Object.entries(expected)) {
        const a = getCharacterAbility(skinIndex(name));
        assert.equal(a[key],value,name);
    }
});

test('Legacy mode preserves original character rules', () => {
    const base = {
        maxEnergy:5,
        regenInterval:2.3,
        moveTime:0.115,
        gateLife:14,
        pulseCooldown:9,
        dashCooldown:3,
        pulseRange:3,
        dashDistance:3
    };

    for(const name of Object.keys(expected)) {
        const g = makeGame(name,false);

        for(const p of g.players) {
            for(const [key,value] of Object.entries(base)) {
                assert.equal(p.ability[key],value);
            }
        }
    }
});

for(const team of [0,1]) {

    test(`VOLT regeneration team ${team}`,()=>{
        const g = makeGame('VOLT');
        const p = g.players[team];

        p.energy = 0;
        p.regen = 1.99;
        g.step(0.02);

        assert.equal(p.energy,1);
    });

    test(`AQUA movement team ${team}`,()=>{
        const g = makeGame('AQUA');
        const {p,d} = position(g,team,1);

        assert.ok(g.move(team,d));
        assert.equal(p.move,0.115/1.1);
    });

    test(`MOSS gate lifetime team ${team}`,()=>{
        const g = makeGame('MOSS');
        const {p,d} = position(g,team,1);

        assert.ok(g.place(team,p.x,p.y,d));

        const gate = [...g.gates.values()].find(
            v=>v.team===team
        );
        assert.ok(gate);
        assert.equal(gate.life,17);
    });

    test(`NOVA pulse cooldown team ${team}`,()=>{
        const g = makeGame('NOVA');
        const c = pulseTarget(g,team,2);

        assert.ok(g.pulse(team));
        assert.equal(c.team,team);
        assert.equal(g.players[team].pulse,7);
    });

    test(`FLARE dash cooldown team ${team}`,()=>{
        const g = makeGame('FLARE');
        const {p,d} = position(g,team,3);

        assert.ok(g.move(team,d,true));
        assert.equal(p.dash,2.5);
    });

    test(`FROST pulse range team ${team}`,()=>{
        const g = makeGame('FROST');
        const c = pulseTarget(g,team,4);

        assert.ok(g.pulse(team));
        assert.equal(c.team,team);

        const outside = pulseTarget(g,team,5);
        assert.equal(g.pulse(team),false);
        assert.equal(outside.team,1-team);
    });

    test(`SHADOW dash distance team ${team}`,()=>{
        const g = makeGame('SHADOW');
        const {p,d,x,y} = position(g,team,4);

        assert.ok(g.move(team,d,true));

        assert.equal(
            Math.abs(p.x-x)+Math.abs(p.y-y),4
        );
    });

    test(`SPARK energy capacity team ${team}`,()=>{
        const g = makeGame('SPARK');
        const p = g.players[team];

        assert.equal(p.energy,6);

        p.energy=5;
        p.regen=2.29;
        g.step(0.02);
        assert.equal(p.energy,6);

        p.regen=2.29;
        g.step(0.02);
        assert.equal(p.energy,6);
    });
}
for(const team of [0,1]) {
    test(`SPARK battery fills six energy team ${team}`,()=>{
        const g=makeGame('SPARK');const p=g.players[team];
        p.energy=6;g.items=[{x:p.x,y:p.y,type:'battery',life:14}];
        g.collect(p);assert.equal(p.energy,6);
        p.energy=0;g.items=[{x:p.x,y:p.y,type:'battery',life:14}];
        g.collect(p);assert.equal(p.energy,6);
    });
}
