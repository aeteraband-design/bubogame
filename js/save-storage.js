// The practice frame receives a fresh in-memory slot and the owner's display preferences.
const tutorialSession = window.frameElement?.buboTutorial || null;
const BuboStorage = (() => {
    if (tutorialSession) {
        const values = new Map(tutorialSession.preferences);
        return Object.freeze({
            activeVkId: '',
            getItem(key) { return values.get(key) ?? null; },
            setItem(key, value) { values.set(key, String(value)); },
            removeItem(key) { values.delete(key); }
        });
    }
    // На Pages версия с девятью городами начинает новую игру для каждого
    // профиля. Старая открытая вкладка продолжает писать в отдельный слот.
    const hosted = location.hostname === 'aeteraband-design.github.io' && location.pathname.startsWith('/bubogame/');
    const prefix = hosted ? 'bubo-clean-vk-v3:' : 'bubo-clean-vk-v1:';
    const sessionKey = prefix + 'active';
    const isVkId = (id) => typeof id === 'string' && id.length === 64 && /^[a-f0-9]+$/.test(id);
    const vkPrefix = (id) => {
        if (!isVkId(id)) throw new TypeError('Invalid VK save ID');
        return prefix + 'account:' + id + ':';
    };

    function importAccounts() {
        const previous = 'bubo-clean-vk-v2:';
        // Пустая строка означает явный выход из VK. Она тоже завершает перенос.
        if (!hosted || localStorage.getItem(sessionKey) !== null) return;
        const oldSession = previous + 'active';
        const selected = localStorage.getItem(oldSession) ?? sessionStorage.getItem(oldSession);
        for (const key of Object.keys(localStorage)) {
            if (!key.startsWith(previous)) continue;
            const tail = key.slice(previous.length);
            if (!/^(guest|account:[a-f0-9]{64}):bubo_profile$/.test(tail)) continue;
            const next = prefix + tail;
            if (localStorage.getItem(next) !== null) continue;
            let p;
            try { p = JSON.parse(localStorage.getItem(key)); } catch (e) { continue; }
            if (!p?.nick) continue;
            const { nick, mail, ph, created, vk } = p;
            localStorage.setItem(next, JSON.stringify({nick, mail, ph, created, vk, av:'normal', tutorialPending:true}));
        }
        // Ставим отметку только после записи профилей. Не копируем старый
        // маршрут, награды, пробный срок и признаки пройденного обучения.
        const signedIn = isVkId(selected) && localStorage.getItem(vkPrefix(selected) + 'bubo_profile');
        localStorage.setItem(sessionKey, signedIn ? selected : '');
    }

    let activeVkId = '';
    try {
        importAccounts();
        // Запоминаем только выбор локального профиля, без токенов VK.
        const saved = localStorage.getItem(sessionKey);
        const selected = saved ?? sessionStorage.getItem(sessionKey);
        if (isVkId(selected) && localStorage.getItem(vkPrefix(selected) + 'bubo_profile')) {
            activeVkId = selected;
            if (saved === null) localStorage.setItem(sessionKey, selected);
        }
        sessionStorage.removeItem(sessionKey);
    } catch (e) {}

    // Keep the clean game's public guest data separate from the previous release.
    const localPrefix = activeVkId ? vkPrefix(activeVkId)
        : location.hostname === 'aeteraband-design.github.io' ? prefix + 'guest:' : '';
    const localKey = (key) => localPrefix ? `${localPrefix}${key}` : key;

    return Object.freeze({
        activeVkId,
        getItem(key) { return localStorage.getItem(localKey(key)); },
        setItem(key, value) { localStorage.setItem(localKey(key), value); },
        removeItem(key) { localStorage.removeItem(localKey(key)); },
        getForVk(id, key) { return localStorage.getItem(`${vkPrefix(id)}${key}`); },
        setForVk(id, key, value) { localStorage.setItem(`${vkPrefix(id)}${key}`, value); },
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
