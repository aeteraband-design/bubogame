// Из корня проекта через node tests/check-month.cjs. Локальное время, без ожидания полуночи.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

let now = new Date(2026, 11, 31, 23, 59, 59, 999).getTime();
class Clock extends Date {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return now; }
}
const route = {history: []}, PG = {lvl: 1};
const app = vm.createContext({
    Date: Clock, route, PG, FLIGHT_TOPICS: ['art', 'kino'], CITIES: [{id: 'city'}],
    document: {getElementById: () => ({})}
});
vm.runInContext(fs.readFileSync('js/month.js', 'utf8'), app, {filename: 'js/month.js'});

// Карту больше не надо закрывать четырьмя темами. И старые записи, и текущие
// счётчики месяца сбрасываются. Запас, очередь и ещё не перенесённый выигрыш остаются.
const saved = {
    month: '2026-12', topics: ['art'], completed: ['city'], stock: 3, waiting: 2,
    spent: 4, earned: 8, offer: true, pending: false
};
const next = {...saved, month: '2027-01', topics: [], completed: [], spent: 0, earned: 0};
route.gold = app.goldRestore(saved);
assert.equal(app.goldStamp(), '2026-12');
assert.deepEqual(structuredClone(app.goldMonth()), saved);
assert.equal(app.goldCount(), 6);
route.history.push({gold: true, key: 'bar', at: now});
assert.equal(app.goldRemaining('bar'), 0);

now++;
assert.equal(app.goldStamp(), '2027-01');
assert.deepEqual(structuredClone(app.goldMonth()), next);
assert.deepEqual(structuredClone(app.goldRestore(saved)), next);
assert.equal(app.goldRemaining('bar'), 1);
assert.equal(app.goldCount(), 6);
route.gold.earned++;
route.gold.topics.push('kino');
assert.equal(app.goldMonth().earned, 1);
assert.deepEqual([...app.goldMonth().topics], ['kino']);
assert.deepEqual(structuredClone(app.goldRestore(route.gold)), structuredClone(route.gold));

// В текущий фонд идут только золотые призы этого вида, месяца и года.
route.history.push({gold: false, key: 'pass', at: now}, {gold: true, key: 'bar', at: now},
    {gold: true, key: 'pass', at: new Date(2026, 0, 1).getTime()});
for (const left of [3, 2, 1, 0, 0]) {
    assert.equal(app.goldRemaining('pass'), left);
    route.history.push({gold: true, key: 'pass', at: now});
}

// Старый запас выше лимита уровня не сгорает. Очередь заполняет только свободные места.
for (const [i, level] of [1, 3, 5, 8, 11, 14, 17, 20, 25, 30].entries()) {
    if (i) { PG.lvl = level - 1; assert.equal(app.goldLimit(), i); }
    PG.lvl = level;
    assert.equal(app.goldLimit(), i + 1);
}
PG.lvl = 3;
app.bankFinishGold();
app.bankFinishGold();
assert.deepEqual([route.gold.stock, route.gold.waiting, route.gold.offer], [3, 3, false]);
for (let remaining = 5; remaining >= 0; remaining--) {
    assert.equal(app.useGold(), true);
    assert.equal(app.goldCount(), remaining);
    assert.equal(route.gold.stock, Math.min(remaining, 2));
}
assert.equal(app.useGold(), false);
assert.deepEqual([route.gold.spent, route.gold.earned], [6, 1]);
// Вращение сразу после полуночи без предварительного открытия меню.
route.gold = {...saved, stock: 0, waiting: 1, offer: false};
assert.equal(app.useGold(), true);
assert.deepEqual([route.gold.month, route.gold.earned, route.gold.spent, app.goldCount()], ['2027-01', 0, 1, 0]);
console.log('Золотые вращения прошли проверку смены месяца, фонда и очереди.');
