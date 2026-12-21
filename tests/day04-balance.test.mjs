import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,maps,skins} from '../dist/engine.mjs';

test('Initial priority supports both teams',()=>{

    assert.equal(
        new Game({rng:()=>.25}).corePriority,0
    );

    assert.equal(
        new Game({rng:()=>.75}).corePriority,1
    );

    assert.equal(
        new Game({
            rng:()=>.75,
            corePriority:0
        }).corePriority,0
    );

    assert.equal(
        new Game({
            rng:()=>.25,
            corePriority:1
        }).corePriority,1
    );
});

test('Spawn origin survives conversion',()=>{

    const g=new Game({corePriority:0});
    g.start();

    assert.ok(g.spawn(0));
    assert.ok(g.spawn(1));
    assert.ok(g.spawn(0));
    assert.ok(g.spawn(1));

    assert.deepEqual(
        g.cores.map(c=>[c.bornTeam,c.serial]),
        [[0,1],[1,1],[0,2],[1,2]]
    );

    const c=g.cores[0];

    assert.ok(g.capture(c,1));
    assert.equal(c.bornTeam,0);
    assert.equal(c.serial,1);
});

function run(map,skin,first,active) {

    const g=new Game({
        map,
        mode:'local',
        skin,
        enemySkin:skin,
        characterAbilities:true,
        rng:()=>.43,
        corePriority:first
    });

    g.start();
    g.itemClock=9999;

    for(let i=0;i<1600&&g.state==='running';i++) {

        if(active) {
            const d=(Math.floor(i/5)+skin)%4;

            for(const team of [first,1-first]) {

                const p=g.players[team];
                const dir=team===0?d:[0,3,2,1][d];

                if(i%7===0) {
                    g.aim(team,dir);
                    g.place(team,p.x,p.y,dir);
                }

                if(i%3===0&&p.move===0) {
                    g.move(
                        team,dir,
                        i%13===0&&p.dash===0
                    );
                }

                if(i%11===0)g.pulse(team);
            }
        }

        g.step(.1);

        assert.equal(
            new Set(
                g.cores.map(c=>`${c.x},${c.y}`)
            ).size,
            g.cores.length
        );
    }

    assert.equal(g.state,'ended');

    return {
        hp:[...g.hp],
        damage:g.stats.map(s=>s.damage),
        captures:g.stats.map(s=>s.captures),
        winner:g.winner
    };
}

function compare(a,b) {

    for(const key of ['hp','damage','captures']) {

        assert.deepEqual(
            a[key],
            [...b[key]].reverse(),
            key
        );
    }

    assert.equal(
        a.winner,
        b.winner===-1?-1:1-b.winner
    );
}

for(let map=0;map<maps.length;map++) {

    test(`Map ${map}: mirrored passive traffic`,()=>{

        compare(
            run(map,0,0,false),
            run(map,0,1,false)
        );
    });

    test(`Map ${map}: all eight mirrored skins`,()=>{

        for(let skin=0;skin<skins.length;skin++) {

            compare(
                run(map,skin,0,true),
                run(map,skin,1,true)
            );
        }
    });
}