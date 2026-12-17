// The practice frame receives a fresh in-memory slot and the owner's display preferences.
const tutorialSession = window.frameElement?.buboTutorial || null;
const BuboStorage = (() => {
    if (tutorialSession) {
        const values = new Map(tutorialSession.preferences);
        return Object.freeze({
            activeVkId: '', goal: tutorialSession.goal,
            getItem(key) { return values.get(key) ?? null; },
            setItem(key, value) { values.set(key, String(value)); },
            removeItem(key) { values.delete(key); }
        });
    }
    // На Pages с 0.15.0 регистрация и прогресс начинаются заново. Новый профиль
    // хранится отдельно, поэтому старая вкладка не может его перезаписать.
    const hosted = location.hostname === 'aeteraband-design.github.io' && location.pathname.startsWith('/bubogame/');
    const prefix = hosted ? 'bubo-clean-vk-v4:' : 'bubo-clean-vk-v1:';
    if (hosted) {
        // Удаляем только прежние слоты BUBO GAME. Повторный запуск также убирает
        // записи, которые успела вернуть открытая вкладка старой версии.
        const oldSlot = /^bubo-clean-vk-v[123]:(?:active$|guest:|account:[a-f0-9]{64}:)/;
        function removeOldSlots(storage) {
            for (const key of Object.keys(storage)) {
                if (oldSlot.test(key)) storage.removeItem(key);
            }
        }
        try { removeOldSlots(localStorage); } catch (e) {}
        try { removeOldSlots(sessionStorage); } catch (e) {}
    }
    const sessionKey = prefix + 'active';
    const isVkId = (id) => typeof id === 'string' && id.length === 64 && /^[a-f0-9]+$/.test(id);
    const vkPrefix = (id) => {
        if (!isVkId(id)) throw new TypeError('Invalid VK save ID');
        return prefix + 'account:' + id + ':';
    };

    // С 0.18.49 прогресс и одежда начинаются заново. Сохраняем данные
    // входа отдельно от старой вкладки. Строка null отмечает удалённый профиль.
    const campaign = 'campaign5:';
    function readProfile(scope) {
        const key = scope + campaign + 'bubo_profile';
        const current = localStorage.getItem(key);
        if (current !== null) return current === 'null' ? null : current;
        const old = JSON.parse(localStorage.getItem(scope + 'bubo_profile'));
        if (!old?.nick) return null;
        const {nick, mail, ph, created, vk} = old;
        const fresh = JSON.stringify({nick, mail, ph, created, vk, av:'normal', tutorialPending:true});
        localStorage.setItem(key, fresh);
        return fresh;
    }

    let activeVkId = '';
    try {
        // Запоминаем только выбор локального профиля, без токенов VK.
        const saved = localStorage.getItem(sessionKey);
        const selected = saved ?? sessionStorage.getItem(sessionKey);
        if (isVkId(selected) && readProfile(vkPrefix(selected))) {
            activeVkId = selected;
            if (saved === null) localStorage.setItem(sessionKey, selected);
        }
        sessionStorage.removeItem(sessionKey);
    } catch (e) {}

    // Keep the clean game's public guest data separate from the previous release.
    const localPrefix = activeVkId ? vkPrefix(activeVkId)
        : location.hostname === 'aeteraband-design.github.io' ? prefix + 'guest:' : '';
    const campaignKeys = new Set([
        'bubo_profile', 'bubo_owl_flight_progress_v4', 'bubo_hello_day', 'bubo_hint_last', 'bubo_hint_map', 'bubo_hint_q',
        'bubo_prog', 'bubo_stats', 'bubo_inv', 'bubo_achievements', 'bubo_medals_v1', 'bubo_award_notice',
        'bubo_coins', 'bubo_attempt_offer', 'bubo_shop_stock', 'bubo_shop_pending', 'bubo_shop_earn_hidden',
        'bubo_last_prize', 'bubo_first_game_done', 'bubo_wx', 'bubo_quiz_day10',
        'bubo_quiz_collection', 'bubo_quiz_seen', 'bubo_quiz_mix', 'bubo_quiz_lvl',
        'bubo_quiz_prog', 'bubo_quiz_sub', 'bubo_quiz_theme', 'bubo_quiz_lv5'
    ]);
    // Короткие тесты не перезаписывают обычную кампанию или друг друга.
    const goalKey = localPrefix + campaign + 'adminGoal';
    const validGoal = n => Number.isInteger(n) && n >= 10 && n <= 100 && n % 10 === 0;
    let goal = 100;
    try {
        const n = Number(localStorage.getItem(goalKey));
        if (validGoal(n)) goal = n;
    } catch {}
    const slot = n => localPrefix + campaign + (n === 100 ? '' : 'trial' + n + ':');
    const localKey = key => (campaignKeys.has(key) ? slot(goal) : localPrefix) + key;
    function switchGoal(n) {
        if (!validGoal(n)) throw new RangeError('flight goal');
        if (n !== 100 && localStorage.getItem(slot(n)+'bubo_profile') === null) {
            const profile = readProfile(localPrefix);
            if (!profile) throw new Error('profile');
            const progress = 'bubo_owl_flight_progress_v4';
            const settings = JSON.parse(localStorage.getItem(localKey(progress)) || '{}')?.settings;
            localStorage.setItem(slot(n)+progress, JSON.stringify({settings}));
            localStorage.setItem(slot(n)+'bubo_profile',profile);
        }
        localStorage.setItem(goalKey,String(n));
    }

    return Object.freeze({
        activeVkId, goal, switchGoal,
        getItem(key) { return key === 'bubo_profile' && goal === 100 ? readProfile(localPrefix) : localStorage.getItem(localKey(key)); },
        setItem(key, value) { localStorage.setItem(localKey(key), value); },
        removeItem(key) {
            if (key === 'bubo_profile') localStorage.setItem(localKey(key), 'null');
            else localStorage.removeItem(localKey(key));
        },
        getForVk(id, key) { return key === 'bubo_profile' ? readProfile(vkPrefix(id)) : localStorage.getItem(vkPrefix(id) + key); },
        setForVk(id, key, value) { localStorage.setItem(vkPrefix(id) + (key === 'bubo_profile' ? campaign : '') + key, value); },
        selectVk(id) {
            if (id === '') {
                localStorage.setItem(sessionKey, '');
                sessionStorage.removeItem(sessionKey);
                return;
            }
            if (!isVkId(id)) throw new TypeError('Invalid VK save ID');
            localStorage.setItem(sessionKey, id);
        },
    });
})();
