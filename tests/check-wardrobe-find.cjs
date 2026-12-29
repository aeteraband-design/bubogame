// node tests/check-wardrobe-find.cjs
// Вместо розыгрыша на 90-м знаке теперь действует общий счётчик звёзд темы.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const scripts = ['flight-score', 'flight-goals'].map(name => {
    const filename = 'js/' + name + '.js';
    return new vm.Script(fs.readFileSync(filename, 'utf8'), {filename});
});

function session({stars = 97, owned = [], mastery, topic = 'art', map = 0, uid = 'run-1', distance = 100} = {}) {
    const profile = {ownedLooks: [...owned]}, cues = [];
    const topics = ['art', 'kino'];
    const route = {current: map, records: [{}, {}], pairs: {}, flights: {}};
    const collected = {question: 90, run: 3, quiz: {uid}};
    const a = vm.createContext({
        FLIGHT_TOPICS: topics, FIGURE_TOPICS: [...topics, 'all', 'internet'], PairBook: {topics: () => [...topics, 'all', 'internet']},
        hasTopicFigure: id => [...topics,'all','internet'].includes(id), hasTopicGear: id => [...topics,'all','internet'].includes(id), selectedTopic: () => topic, topicFlight: () => collected,
        route, collected, tutorialSession: false, hasWonGame: false, gameActive: true,
        pipes: [], items: [], particles: [], owl: {x: 50, radius: 12}, waterStreams: [], crystals: [],
        PIPE_HAZARDS: [], FLIGHT_PIPE_STEP: 280, pipePickups: {detach() {}}, routeGates: {populate() {}},
        spawnPipeItem(p, type) {
            p.pickup = {type, x: p.x + p.width / 2, radius: 25};
            a.items.push(p.pickup);
        },
        FlightRing: {state: (f = collected) => f.quiz, pickup() {}},
        collectionGear: {theme: id => ({id, name: id})}, ownsLook: (p, item) => p.ownedLooks.includes(item.id),
        receiveClothes: (p, ids) => p.ownedLooks.push(...ids),
        pfGet: () => structuredClone(profile), pfStore: (_, p) => Object.assign(profile, p), PF_KEY: 'profile',
        BuboStorage: {initialGoal: distance, transaction: fn => fn()}, StorageManager: {saveLocal: () => true}, pfPlateSync() {},
        AudioFX: {playStarCollect() {}}, Haptics: {powerup() {}}, showFlightCue: e => cues.push(e.detail),
        matchMedia: () => ({}), document: {getElementById: () => ({addEventListener() {}})}
    });
    for (const script of scripts) script.runInContext(a);
    const {StarBook: book, FlightScore: score, GemBook: gems} = vm.runInContext('({StarBook, FlightScore, GemBook})', a);
    gems.restore({mastery: structuredClone(mastery ?? {[topic]: {version: 2, stars}})});
    function points(q, first, clean, energy) {
        collected.question = q;
        collected.points = score.restore({first, clean, bonuses: {energy}}, q);
        return score.result(collected).total;
    }
    function gate(x = 320) {
        const p = {x, width: 70, top: 100, gap: 180};
        a.pipes.push(p);
        return p;
    }
    function pass(p) {
        Object.assign(p, {x: -50, entered: true, touched: true});
        score.gate(p);
        assert.equal(p.findPassed, true);
    }
    points(Math.min(90, distance - 1), 82, 81, 31);
    return {a, book, points, gate, pass, route, collected, cues, stats: () => a.wardrobeFindStats()[topic]};
}

// Ожидаемые звёзды учитываются по очкам до финиша. До зачёта число заработанных звёзд не растёт.
for (const [stars, below, exact, threshold] of [
    [99, [30, 19, 26, 3], [30, 28, 24, 1], 1950],
    [98, [90, 19, 76, 0], [90, 16, 78, 0], 4550],
    [97, [90, 83, 88, 7], [90, 82, 81, 31], 6250]
]) {
    const s = session({stars});
    assert.equal(s.points(...below), threshold - 1);
    assert.equal(s.book.check(), false);
    assert.equal(s.points(...exact), threshold);
    assert.equal(s.book.check(), true);
    assert.equal(s.book.check(), false);
    assert.equal(s.route.mastery.art.stars, stars);
    assert.equal(s.stats().due, true);
    assert.equal(s.stats().picked, 0);
}
for (const s of [session({stars: 96}), session({owned: ['art']})]) {
    assert.equal(s.book.check(), false);
    assert.equal(s.book.spawn(s.gate()), false);
}
// Сохраняются звёзды тех двух тем, где майки прежде не было.
for (const topic of ['all', 'internet']) {
    const s = session({topic, stars: 100});
    assert.equal(s.stats().due, true);
    const gate = s.gate();
    assert.equal(s.book.spawn(gate), true);
    assert.equal(s.book.collect(gate.pickup), true);
    assert.equal(s.book.collect(gate.pickup), false);
    assert.deepEqual(s.a.pfGet().ownedLooks, [topic]);
    const back = session({topic, mastery: s.route.mastery, owned: [topic], map: 1});
    assert.equal(back.stats().owned, true);
    assert.equal(back.book.spawn(back.gate()), false);
}
const practice = session();
practice.collected.quiz.practice = true;
assert.equal(practice.book.check(), false);

// В админке расстояние меняется по десять. Уже заработанная майка тоже ждёт длинного полёта.
const short = session({distance: 60});
assert.equal(short.book.check(), false);
const long = session({distance: 70});
assert.equal(long.book.check(), true);
const deferred = session({distance: 60, mastery: long.route.mastery});
assert.equal(deferred.book.spawn(deferred.gate()), false);
assert.equal(deferred.stats().due, true);
assert.equal(long.book.spawn(long.gate()), true);

// Сотая звезда на самом финише переносит майку в следующий вылет.
const final = session({stars: 99});
final.collected.question = 100;
final.collected.quiz.complete = true;
assert.equal(final.book.finish(final.collected, 1), true);
assert.equal(final.book.finish(final.collected, 1), false);
assert.deepEqual([final.route.mastery.art.stars, final.route.records[0].stars], [100, 1]);
assert.equal(final.book.spawn(final.gate()), false);
const carry = session({mastery: final.route.mastery, uid: 'new-run', map: 1});
assert.equal(carry.book.spawn(carry.gate()), true);

// Майка в свободном проёме заменяет струю или снаряд только в своём проёме.
const first = session();
first.collected.run = 1;
const target = first.gate(), other = first.gate(600);
first.a.waterStreams = [{pipe: target}, {pipe: other}];
first.a.crystals = [{pipe: target}, {pipe: other}];
assert.equal(first.book.check(), true);
for (const effects of [first.a.waterStreams, first.a.crystals]) {
    assert.equal(effects.length, 1);
    assert.equal(effects[0].pipe, other);
}
assert.equal(target.pickup.type, 'wardrobeFind');
assert.equal(first.book.spawn(other), false);
assert.equal(first.stats().missed, 0);
first.pass(target);
first.book.pass(target);
assert.equal(first.stats().missed, 1);
assert.equal(first.stats().left, 10);
assert.equal(first.book.collect(target.pickup), false);

// Отсчёт после пропуска переживает загрузку и смену карты. Повтор ровно в десятом проёме.
const next = session({mastery: first.route.mastery, map: 1, uid: 'run-2'});
for (let i = 1; i < 10; i++) {
    const p = next.gate();
    assert.equal(next.book.spawn(p), false);
    next.pass(p);
    assert.equal(next.stats().left, 10 - i);
}
const tenth = next.gate();
assert.equal(next.book.spawn(tenth), true);
const token = tenth.pickup;
assert.equal(next.book.collect({...token, findRun: 'run-1'}), false);
assert.equal(next.book.collect({...token, findTopic: 'kino'}), false);
assert.equal(next.book.collect({...token, findNumber: 1}), false);
assert.equal(next.book.collect({...token, findMisses: 0}), false);
assert.equal(next.book.collect(token), true);
assert.equal(next.book.collect(token), false);
assert.deepEqual(next.a.pfGet().ownedLooks, ['art']);
assert.deepEqual(next.cues, ['art']);
assert.deepEqual([next.stats().shown, next.stats().picked, next.stats().missed], [2, 1, 1]);
assert.equal(next.a.wardrobeFindStats().kino.shown, 0);
const reloaded = session({mastery: next.route.mastery, owned: ['art']});
assert.equal(reloaded.stats().owned, true);
assert.equal(reloaded.book.spawn(reloaded.gate()), false);

// Если десятый проём занят, майка появляется на выходе. Касание краёв ещё не пропуск.
const exit = session({mastery: {art: {version: 2, stars: 100, left: 1}}});
const busy = exit.gate();
const drone = busy.pickup = {type: 'drone'};
assert.equal(exit.book.sync(), true);
assert.equal(busy.pickup, drone);
exit.pass(busy);
const find = busy.exitFind;
find.x = exit.a.owl.x - exit.a.owl.radius - find.radius;
exit.book.depart(find);
assert.equal(exit.stats().missed, 0);
find.x--;
exit.book.depart(find);
exit.book.depart(find);
assert.deepEqual([exit.stats().missed, exit.stats().left], [1, 10]);
// Щит отбросил майку, и проём ушёл за сову раньше, чем игрок догнал значок.
for (const recover of [false, true]) {
    const run = session({stars: 100});
    const p = run.gate();
    assert.equal(run.book.spawn(p), true);
    const it = run.a.items.pop();
    it.x = -100;
    run.a.particles.push({rebound: it});
    run.pass(p);
    assert.equal(run.stats().missed, 0);
    assert.equal(run.book.spawn(run.gate()), false);
    assert.equal(run.book.blocking(), true);
    run.a.particles.pop();
    if (recover) {
        assert.equal(run.book.collect(it), true);
        assert.equal(run.book.collect(it), false);
        assert.deepEqual([run.stats().missed, run.stats().picked], [0, 1]);
    } else {
        run.book.depart(it);
        run.book.depart(it);
        assert.deepEqual([run.stats().missed, run.stats().left], [1, 10]);
    }
    assert.equal(run.book.blocking(), false);
}
// При возврате на карту старый отскок исчезает, если майку уже получили в другом полёте.
{
    const run = session({stars: 100});
    const p = run.gate();
    assert.equal(run.book.spawn(p), true);
    const it = run.a.items.pop();
    run.a.particles.push({rebound: it}, {rebound: {type: 'coin'}});
    run.pass(p);
    assert.equal(run.book.sync(), false);
    Object.assign(run.route.mastery.art, {granted: true, due: false});
    assert.equal(run.book.sync(), true);
    assert.equal(run.a.particles.length, 1);
    assert.equal(run.a.particles[0].rebound.type, 'coin');
    assert.equal(run.book.blocking(), false);
}
console.log('Редкая вещь прошла проверку порогов, переноса, пропуска и однократной выдачи.');
