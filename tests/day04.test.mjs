import test from 'node:test';
import assert from 'node:assert/strict';
import {
    Game,maps,skins,SPAWN_ROWS
} from '../dist/engine.mjs';

function fresh(opts={}) {
    const g=new Game({
        mode:'practice',
        characterAbilities:true,
        ...opts
    });

    g.start();
    g.spawnClock=9999;
    g.itemClock=9999;
    g.aiClock=9999;

    return g;
}

function core(g,x,y,team,dir,extra={}) {
    const c={
        id:++g.nextId,
        x,y,px:x,py:y,
        team,dir,
        manual:1,
        waypoint:null,
        life:25,
        level:0,
        conversions:0,
        wait:0.38,
        blockedTurns:0,
        ...extra
    };

    g.cores.push(c);
    return c;
}

function unique(g) {
    assert.equal(
        new Set(
            g.cores.map(c=>`${c.x},${c.y}`)
        ).size,
        g.cores.length
    );
}

test('Same destination: only one core can enter',()=>{

    for(const priority of [0,1]) {
        const g=fresh();
        g.corePriority=priority;

        const a=core(g,6,4,0,1,{wait:0});
        const b=core(g,8,4,1,3,{wait:0});

        g.updateCores(0);
        unique(g);

        assert.equal(
            (priority===0?a:b).x,7
        );

        assert.equal(
            (priority===0?b:a).blockedTurns,1
        );

        assert.equal(
            a.conversions+b.conversions,0
        );
    }
});

test('Congestion waits once, then reroutes',()=>{

    const g=fresh();
    const a=core(g,6,4,0,1);
    const b=core(g,7,4,1,3);

    g.advance(a);

    assert.equal(a.x,6);
    assert.equal(a.y,4);
    assert.equal(a.blockedTurns,1);
    assert.equal(a.px,a.x);

    g.advance(a);
    unique(g);

    assert.notEqual(`${a.x},${a.y}`,'6,4');
    assert.equal(a.blockedTurns,0);
    assert.equal(a.manual,0);

    assert.equal(
        a.conversions+b.conversions,0
    );
});

test('Head-on encounter does not swap or stack',()=>{

    const g=fresh();

    const a=core(g,7,4,0,1,{wait:0});
    const b=core(g,8,4,1,3,{wait:0});

    g.updateCores(0);
    unique(g);

    assert.deepEqual(
        [a.x,a.y,b.x,b.y],
        [7,4,8,4]
    );

    g.updateCores(0.38);
    unique(g);

    assert.ok(
        a.x!==7||a.y!==4||
        b.x!==8||b.y!==4
    );
});

test('Blocked gate does not duplicate conversions',()=>{

    const g=fresh();
    const a=core(g,6,4,0,1);
    const b=core(g,7,4,0,3);

    g.gates.set('6,4',{
        x:6,y:4,dir:1,team:1,life:14
    });

    g.advance(a);

    assert.equal(a.team,1);
    assert.equal(a.conversions,1);

    g.advance(a);
    unique(g);

    assert.equal(a.conversions,1);
    assert.equal(b.conversions,0);
});

test('Occupied spawn port selects free port',()=>{

    const g=fresh();

    core(g,2,4,0,1);

    assert.equal(g.spawn(0),true);
    unique(g);

    assert.equal(g.cores.at(-1).y,3);
});

test('Full spawn ports defer and retry',()=>{

    const g=fresh();

    for(const y of SPAWN_ROWS) {
        core(g,2,y,0,1,{wait:10});
    }

    assert.equal(g.spawn(0),false);
    assert.equal(g.cores.length,3);

    g.spawnClock=0.01;
    g.step(0.05);

    unique(g);

    assert.equal(g.spawnPending[0],true);

    g.cores=g.cores.filter(
        c=>c.x!==2||c.y!==3
    );

    g.step(0.05);
    unique(g);

    assert.equal(g.spawnPending[0],false);

    assert.ok(
        g.cores.some(c=>c.x===2&&c.y===3)
    );
});

test('Blocked core lifetime expires normally',()=>{

    const g=fresh();

    const a=core(
        g,7,4,0,1,
        {life:0.5,wait:0}
    );

    for(const [x,y] of [
        [8,4],[6,4],[7,3],[7,5]
    ]) {
        core(g,x,y,1,3,{wait:10});
    }

    for(let i=0;i<6;i++)g.step(0.1);

    assert.ok(!g.cores.includes(a));
    unique(g);
});

for(let map=0;map<maps.length;map++) {

    test(`Map ${map}: 24 collision-free AI matches`,()=>{

        for(let difficulty=0;difficulty<3;difficulty++) {

            for(let skin=0;skin<skins.length;skin++) {

                const g=new Game({
                    map,
                    difficulty,
                    skin,
                    enemySkin:(skin+3)%skins.length,
                    characterAbilities:true,
                    rng:()=>0.43
                });

                g.start();

                for(
                    let i=0;
                    i<1600&&g.state==='running';
                    i++
                ) {

                    const p=g.players[0];
                    const d=(Math.floor(i/5)+skin)%4;

                    if(i%7===0) {
                        g.aim(0,d);
                        g.guide(0);
                    }

                    if(i%3===0&&p.move===0) {
                        g.move(
                            0,d,
                            i%13===0&&p.dash===0
                        );
                    }

                    if(i%11===0)g.pulse(0);

                    g.step(0.1);
                    unique(g);
                }

                assert.equal(g.state,'ended');
            }
        }
    });
}