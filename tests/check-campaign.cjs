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
    const localStorage = storage();
    const location = {hostname:hosted ? 'aeteraband-design.github.io' : 'localhost', pathname:'/bubogame/'};
    function load(frameElement) {
        const events = {};
        const api = vm.runInNewContext(source, {
            localStorage, location, window: {frameElement}, document: {body:null},
            addEventListener(type, cb) { events[type] = cb; }
        });
        return {api, events};
    }
    const prefix = hosted ? 'bubo-clean-vk-v6:' : 'bubo-local-v6:';
    const old = hosted ? 'bubo-clean-vk-v4:' : 'bubo-clean-vk-v1:';
    const vk = 'a'.repeat(64), other = 'b'.repeat(64);
    localStorage.setItem(old+'active',vk);
    for (const scope of [hosted ? old+'guest:' : '', old+'account:'+vk+':']) {
        localStorage.setItem(scope+'bubo_profile','{"nick":"old","tutorialSkipped":true}');
        localStorage.setItem(scope+'campaign4:bubo_prog','{"xp":800}');
        localStorage.setItem(scope+'campaign4:bubo_coins','400');
        localStorage.setItem(scope+'bubo_owl_flight_progress_v4','{"score":777}');
    }
    // У 0.21.1 уже был единый документ на игрока. Проверяем старый выбор
    // и тот же VK ID после повторной регистрации, включая отдельного гостя.
    const v5=hosted?'bubo-clean-vk-v5:':'bubo-local-v5:';
    localStorage.setItem(v5+'active',vk);
    for(const id of ['',vk,other]){
        localStorage.setItem(v5+(id?'account:'+id:'guest'),JSON.stringify({
            bubo_profile:JSON.stringify({nick:'Archive',vk:!!id}),
            bubo_prog:JSON.stringify({xp:1500}),bubo_coins:'350',
            bubo_owl_flight_progress_v4:JSON.stringify({attempts:1,paidAttempts:0,route:{flightGoal:70}})
        }));
    }
    const archive = {...localStorage};
    const guest = load().api;
    assert.equal(guest.activeVkId, '');
    assert.equal(guest.initialGoal,100);
    for (const key of ['bubo_profile','bubo_prog','bubo_coins','bubo_owl_flight_progress_v4']) {
        assert.equal(guest.getItem(key), null);
        assert.equal(guest.getForVk(vk,key), null);
    }
    assert.throws(()=>guest.selectVk(vk), /профиль VK/);
    assert.throws(()=>guest.setForVk(vk,'bubo_coins','4'), /Invalid VK profile/);
    assert.throws(()=>guest.setForVk(vk,'bubo_profile','{"nick":"Guest"}'), /Invalid VK profile/);
    guest.transaction(()=>{
        guest.setItem('bubo_profile','{"nick":"Guest"}');
        guest.setItem('bubo_prog','{"xp":16}');
        guest.setItem('bubo_coins',30);
    });
    for (const [id, nick, xp] of [[vk, 'First', 50], [other, 'Second', 70]]) {
        const profile = JSON.stringify({nick, vk:true});
        guest.setForVk(id, 'bubo_profile', profile);
        guest.setForVk(id, 'bubo_profile', '{"nick":"Changed","vk":true}');
        guest.selectVk(id);
        const api = load().api;
        assert.equal(api.activeVkId, id);
        assert.equal(api.getItem('bubo_profile'), profile);
        assert.equal(api.getItem('bubo_prog'), null);
        assert.equal(api.getItem('bubo_coins'), null);
        api.transaction(()=>{
            api.setItem('bubo_prog', JSON.stringify({xp}));
            api.setItem('bubo_owl_flight_progress_v4',JSON.stringify({attempts:2,paidAttempts:0,route:{flightGoal:100}}));
        });
        assert.equal(JSON.parse(load().api.getItem('bubo_prog')).xp,xp);
    }
    assert.equal(JSON.parse(guest.getForVk(vk,'bubo_prog')).xp,50);
    assert.equal(JSON.parse(guest.getForVk(other,'bubo_prog')).xp,70);
    guest.selectVk('');
    assert.equal(load().api.getItem('bubo_profile'),'{"nick":"Guest"}');
    assert.equal(load().api.getItem('bubo_coins'),'30');
    const tutorial = load({buboTutorial:{preferences:[['music','0']],goal:70}}).api;
    assert.equal(tutorial.initialGoal,70);
    assert.equal(tutorial.getItem('music'),'0');
    tutorial.setItem('bubo_coins',888);
    assert.equal(load().api.getItem('bubo_coins'),'30');

    // Брошенная операция не списывает монеты. Другая вкладка не может стереть покупку.
    assert.throws(()=>guest.transaction(()=>{
        guest.setItem('bubo_coins',0);
        guest.removeItem('bubo_profile');
        throw Error('cancel');
    }), /cancel/);
    assert.equal(guest.getItem('bubo_coins'),'30');
    assert.equal(guest.getItem('bubo_profile'),'{"nick":"Guest"}');
    const first = load(), second = load();
    first.events.storage({key:prefix+'account:'+other});
    first.events.storage({key:v5+'guest'});
    first.events.storage({key:v5+'active'});
    assert.equal(first.api.stopped,false);
    guest.setItem('bubo_coins',15);
    first.events.storage({key:prefix+'guest'});
    assert.equal(first.api.stopped,true);
    assert.throws(()=>second.api.setItem('bubo_coins',4), /Профиль обновился/);
    assert.equal(load().api.getItem('bubo_coins'),'15');
    guest.removeItem('bubo_profile');
    assert.equal(load().api.getItem('bubo_profile'),null);
    for (const [key,value] of Object.entries(archive)) assert.equal(localStorage.getItem(key),value);

    // Если браузер временно запретил чтение, повторная запись не должна затереть опыт.
    const saveKey=prefix+'guest',saved=JSON.stringify({bubo_prog:'{"xp":53}'});
    localStorage.removeItem(prefix+'active');
    localStorage.setItem(saveKey,saved);
    for(const concurrent of [false,true]){
        const {api,events}=load();
        assert.equal(api.stopped,false);
        localStorage.getItem=()=>{throw Error('SecurityError')};
        if(concurrent)events.storage({key:saveKey});
        else assert.throws(()=>api.setItem('bubo_prog','{"xp":0}'),/SecurityError/);
        delete localStorage.getItem;
        assert.equal(api.stopped,true);
        assert.throws(()=>api.setItem('bubo_prog','{"xp":1}'),/остановлена/);
        assert.equal(localStorage.getItem(saveKey),saved);
    }
    // Испорченная запись остаётся на месте до явного восстановления.
    for(const extra of [undefined,0,10,40,90,11,'10',-1]){
        const day='2026-12-28';
        const goals={v:2,paid:[true,true,true],day,last:day,reserve:false,triple:true,days:1,total:3,extra};
        const value=JSON.stringify({bubo_achievements:JSON.stringify(goals)});
        localStorage.setItem(prefix+'guest',value);
        assert.equal(load().api.stopped, ![undefined,0,10,40,90].includes(extra));
        assert.equal(localStorage.getItem(prefix+'guest'),value);
    }
    // Сбой носителя во время последней записи не оставляет половину покупки.
    {
        localStorage.setItem(saveKey,saved);
        const {api}=load();
        localStorage.setItem=()=>{throw Error('QuotaExceededError')};
        assert.throws(()=>api.transaction(()=>{
            api.setItem('bubo_coins',0);
            api.setItem('bubo_inv','{"speed":1}');
        }),/QuotaExceededError/);
        delete localStorage.setItem;
        assert.equal(api.stopped,true);
        assert.equal(localStorage.getItem(saveKey),saved);
        assert.equal(load().api.getItem('bubo_inv'),null);
    }
    // Не подменяем будущий календарь старой схемой и не запускаем полёт без истории.
    for(const partial of [
        {bubo_achievements:'{"v":3,"days":8}'},
        {bubo_achievements:'{"v":"2","total":6}'},
        {bubo_quiz_seen:'{"wrong":1}'},
        {bubo_quiz_seen:'[123,'}
    ]){
        const value=JSON.stringify(partial);
        localStorage.setItem(saveKey,value);
        const {api}=load();
        assert.equal(api.stopped,true,value);
        assert.equal(localStorage.getItem(saveKey),value);
    }
    for(const v of [undefined,1]){
        localStorage.setItem(saveKey,JSON.stringify({bubo_achievements:JSON.stringify({v,daily:['sky']}),bubo_quiz_seen:'[11]'}));
        assert.equal(load().api.stopped,false);
    }
    const damaged = JSON.stringify({bubo_owl_flight_progress_v4:'{"attempts":1,"paidAttempts":2}'});
    localStorage.setItem(prefix+'guest',damaged);
    const broken = load().api;
    assert.equal(broken.stopped,true);
    assert.throws(()=>broken.removeItem('bubo_owl_flight_progress_v4'), /остановлена/);
    assert.equal(localStorage.getItem(prefix+'guest'),damaged);
}
console.log('Профили v6, архив v5 и более ранних версий, обучение, транзакции и две вкладки OK');
