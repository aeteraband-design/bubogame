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
    // С 0.14.45 на GitHub Pages все начинают с регистрации. Старые вкладки
    // могут дописать v1, но никогда не перезапишут заново созданный профиль v2.
    const hosted = location.hostname === 'aeteraband-design.github.io' && location.pathname.startsWith('/bubogame/');
    const oldPrefix = 'bubo-clean-vk-v1:';
    const prefix = hosted ? 'bubo-clean-vk-v2:' : oldPrefix;
    if (hosted) {
        try { sessionStorage.removeItem(oldPrefix + 'active'); } catch (e) {}
        try {
            for (const key of Object.keys(localStorage)) {
                if (key.startsWith(oldPrefix + 'guest:') || key.startsWith(oldPrefix + 'account:')) {
                    localStorage.removeItem(key);
                }
            }
        } catch (e) {}
    }
    const sessionKey = prefix + 'active';
    const isVkId = (id) => typeof id === 'string' && id.length === 64 && /^[a-f0-9]+$/.test(id);
    const vkPrefix = (id) => {
        if (!isVkId(id)) throw new TypeError('Invalid VK save ID');
        return prefix + 'account:' + id + ':';
    };

    let activeVkId = '';
    try {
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
