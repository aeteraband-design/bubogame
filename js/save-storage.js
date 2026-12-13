// The practice frame receives a fresh in-memory slot and the owner's display preferences.
const tutorialSession = window.frameElement?.buboTutorial || null;
const BuboLocalStorage = (() => {
    if (tutorialSession) {
        const values = new Map(tutorialSession.preferences);
        return Object.freeze({
            activeVkId: '',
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
