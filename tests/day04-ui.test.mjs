import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Game,coreTraffic} from '../dist/engine.mjs';

test('Traffic status counts waiting cores and pending teams',()=>{

    const g=new Game({corePriority:0});

    assert.deepEqual(
        coreTraffic(g),
        {waiting:0,pending:0}
    );

    g.spawn(0);
    g.spawn(1);

    g.cores[0].blockedTurns=1;
    g.spawnPending[1]=true;

    assert.deepEqual(
        coreTraffic(g),
        {waiting:1,pending:1}
    );

    g.cores[1].blockedTurns=3;
    g.spawnPending[0]=true;

    assert.deepEqual(
        coreTraffic(g),
        {waiting:2,pending:2}
    );
});

test('Traffic indicator clears after detour',()=>{

    const g=new Game({
        mode:'practice',
        corePriority:0
    });

    g.start();
    g.spawn(0);
    g.spawn(1);

    const [a,b]=g.cores;

    Object.assign(a,{
        x:6,y:4,px:6,py:4,
        dir:1,manual:1,waypoint:null
    });

    Object.assign(b,{
        x:7,y:4,px:7,py:4,
        dir:3,manual:1,waypoint:null
    });

    g.advance(a);
    assert.equal(coreTraffic(g).waiting,1);

    g.advance(a);
    assert.equal(coreTraffic(g).waiting,0);
});

const html=readFileSync(
    new URL('../dist/classic.html',import.meta.url),
    'utf8'
);

const ui=readFileSync(
    new URL('../dist/game.mjs',import.meta.url),
    'utf8'
);

const css=readFileSync(
    new URL('../dist/style.css',import.meta.url),
    'utf8'
);

test('Release traffic dashboard identifiers',()=>{

    assert.match(html,/V\d+\.\d+\.\d+\s*·\s*DAY/);

    for(const id of [
        'trafficStatus',
        'waitingCoreCount',
        'pendingSpawnCount'
    ]) {
        assert.equal(
            html.split(`id="${id}"`).length-1,
            1,id
        );
    }
});

test('Traffic dashboard engine connections',()=>{

    assert.ok(ui.includes('coreTraffic(game)'));

    assert.ok(
        ui.includes("text('waitingCoreCount',traffic.waiting+'개')")
    );

    assert.ok(
        ui.includes("text('pendingSpawnCount',traffic.pending+'팀')")
    );

    assert.ok(ui.includes('ctx.setLineDash([3,3])'));

    assert.ok(css.includes('.traffic-status.congested'));
});