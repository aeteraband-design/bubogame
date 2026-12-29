// node tests/check-reserve-storage.cjs — проверка входа со старой записью и защиты от повреждений.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('js/save-storage.js', 'utf8') + '\n BuboStorage';
const slot = 'bubo-local-v6:guest';
function load(reserve, progress = {v:7, lvl:10, xp:2660, sk:{coins:10}}) {
    const awards = {v:2, days:7, total:3, day:'2026-12-28', last:'2026-12-28',
        paid:[false, false, false], triple:false, reserve};
    const raw = JSON.stringify({bubo_achievements:JSON.stringify(awards), bubo_prog:JSON.stringify(progress)});
    const localStorage = {
        getItem(key) { return key === slot ? raw : null; },
        setItem() { assert.fail('Чтение не должно перезаписывать сохранение'); }
    };
    const env = {localStorage, location:{hostname:'localhost'}, window:{}, document:{}, addEventListener() {}};
    const storage = vm.runInNewContext(source, env);
    return {storage, count:env.giftReserveCount(reserve)};
}
for (const value of [false, true, 0, 1, 2, 3, 4]) {
    const {storage, count} = load(value);
    assert.equal(storage.stopped, false);
    assert.equal(count, Number(value));
    assert.equal(JSON.parse(storage.getItem('bubo_achievements')).reserve, value);
}
for (const value of [undefined, null, -1, 5, 1.5, '2', {}, []]) {
    const {storage, count} = load(value);
    assert.equal(storage.stopped, true);
    assert.equal(count, null);
}
assert.equal(load(true, {v:6, lvl:9}).storage.stopped, false);
assert.equal(load(3, {v:8}).storage.stopped, true);
assert.equal(load(3, {v:7, sk:{coins:11}}).storage.stopped, true);
console.log('Резерв 0–4, прежний флаг и защита повреждённых записей OK');
