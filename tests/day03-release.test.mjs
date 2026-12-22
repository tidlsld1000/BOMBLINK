import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
    Game,maps,skins,CASTLE_MAX_HP
} from '../dist/engine.mjs';

function simulate(opts) {
    const g = new Game({
        ...opts,
        characterAbilities:true,
        duration:150,
        rng:()=>0.43
    });

    g.start();

    for(let tick=0;tick<1600&&g.state==='running';tick++) {

        for(const team of (opts.mode==='local'?[0,1]:[0])) {
            const p=g.players[team];
            const d=(Math.floor(tick/5)+team+opts.skin)%4;

            if(tick%7===0){
                g.aim(team,d);
                g.guide(team);
            }

            if(tick%3===0&&p.move===0){
                g.move(team,d,tick%13===0&&p.dash===0);
            }

            if(tick%11===0)g.pulse(team);
        }

        g.step(0.1);

        for(const p of g.players) {
            assert.ok(g.open(p.x,p.y,true));

            assert.ok(
                Number.isInteger(p.energy)&&
                p.energy>=0&&
                p.energy<=p.ability.maxEnergy
            );

            assert.ok(
                p.move>=0&&p.move<=p.ability.moveTime
            );

            assert.ok(
                p.dash>=0&&p.dash<=p.ability.dashCooldown
            );

            assert.ok(
                p.pulse>=0&&p.pulse<=p.ability.pulseCooldown
            );
        }

        assert.ok(
            g.hp.every(h=>h>=0&&h<=CASTLE_MAX_HP)
        );

        for(const gate of g.gates.values()) {
            assert.ok(
                gate.life>0&&
                gate.life<=g.players[gate.team].ability.gateLife
            );
        }

        for(const c of g.cores) {
            assert.ok(g.open(c.x,c.y));

            assert.equal(
                c.level,
                c.conversions>=100?2:c.conversions>=50?1:0
            );
        }
    }

    assert.equal(g.state,'ended');
    assert.ok([-1,0,1].includes(g.winner));
}

for(let map=0;map<maps.length;map++) {
    test(`Enabled passives: map ${map}, 24 AI matches`,()=>{
        for(let difficulty=0;difficulty<3;difficulty++) {
            for(let skin=0;skin<skins.length;skin++) {
                simulate({
                    map,
                    difficulty,
                    skin,
                    enemySkin:(skin+3)%skins.length,
                    mode:'ai'
                });
            }
        }
    });
}

for(const mode of ['local','practice']) {
    test(`Enabled passives: ${mode}, 8 matches`,()=>{
        for(let skin=0;skin<skins.length;skin++) {
            simulate({
                map:skin%maps.length,
                skin,
                enemySkin:(skin+3)%skins.length,
                mode
            });
        }
    });
}

test('Release UI connection markers',()=>{
    const html=readFileSync(
        new URL('../dist/classic.html',import.meta.url),
        'utf8'
    );

    const ui=readFileSync(
        new URL('../dist/game.mjs',import.meta.url),
        'utf8'
    );

    for(const id of [
        'skinPassive','enemySkin','enemyPassive',
        'energyCells','dashTime','pulseTime'
    ]) {
        assert.equal(
            html.split(`id="${id}"`).length-1,
            1,
            id
        );
    }

    assert.match(html,/V\d+\.\d+\.\d+\s*·\s*DAY/);

    for(const marker of [
        'characterAbilities:true',
        'p.ability.maxEnergy',
        'p.ability.moveTime',
        'p.ability.dashCooldown',
        'p.ability.pulseCooldown',
        'drawPulseRings(dt)'
    ]) {
        assert.ok(ui.includes(marker),marker);
    }
});