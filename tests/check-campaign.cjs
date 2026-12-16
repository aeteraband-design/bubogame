// Проверка разделения сохранений без доступа к данным браузера.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('js/save-storage.js', 'utf8') + '\nBuboStorage';
function storage() {
    return Object.create({
        getItem(key) { return this[key] ?? null; },
        setItem(key, value) { this[key] = String(value); },
        removeItem(key) { delete this[key]; }
    });
}
for (const hosted of [true, false]) {
    const localStorage = storage(), sessionStorage = storage();
    const location = {hostname:hosted ? 'aeteraband-design.github.io' : 'localhost', pathname:'/bubogame/'};
    const load = () => vm.runInNewContext(source, {localStorage, sessionStorage, location, window:{}});
    const prefix = hosted ? 'bubo-clean-vk-v4:' : 'bubo-clean-vk-v1:';
    const vk = 'a'.repeat(64), other = 'b'.repeat(64);
    for (const [scope,nick] of [[hosted ? prefix+'guest:' : '', 'Guest'], [prefix+'account:'+vk+':','VK']]) {
        localStorage.setItem(scope+'bubo_profile',JSON.stringify({nick,created:8,ph:'hash',tutorialSkipped:true,ownedLooks:['hat'],wardrobeFinds:{kino:{picked:1}}}));
        localStorage.setItem(scope+'campaign4:bubo_prog','{"xp":800}');
        localStorage.setItem(scope+'campaign4:bubo_coins','400');
        localStorage.setItem(scope+'bubo_owl_flight_progress_v4','{"score":777}');
    }
    for (const [id,nick] of [['','Guest'],[vk,'VK']]) {
        load().selectVk(id);
        const api = load();
        assert.equal(api.activeVkId,id);
        assert.deepEqual(JSON.parse(api.getItem('bubo_profile')),{nick,created:8,ph:'hash',av:'normal',tutorialPending:true});
        for (const key of ['bubo_prog','bubo_coins','bubo_owl_flight_progress_v4']) assert.equal(api.getItem(key),null);
        api.setItem('bubo_prog',nick);
        api.setItem('bubo_profile',JSON.stringify({nick,created:8}));
        assert.equal(load().getItem('bubo_prog'),nick);
        assert.equal(JSON.parse(load().getItem('bubo_profile')).tutorialPending,undefined);
    }
    load().setForVk(other,'bubo_profile','{"nick":"Second"}');
    load().selectVk(other);
    assert.equal(load().getItem('bubo_profile'),'{"nick":"Second"}');
    load().selectVk('');
    assert.equal(load().getItem('bubo_prog'),'Guest');
    load().removeItem('bubo_profile');
    assert.equal(load().getItem('bubo_profile'),null);
}
console.log('Campaign reset OK');
