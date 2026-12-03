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
    const prefix = 'bubo-clean-vk-v1:';
    const sessionKey = prefix + 'active';
    const isVkId = (id) => typeof id === 'string' && id.length === 64 && /^[a-f0-9]+$/.test(id);
    const vkPrefix = (id) => {
        if (!isVkId(id)) throw new TypeError('Invalid VK save ID');
        return prefix + 'account:' + id + ':';
    };

    let activeVkId = '';
    try {
        const selected = sessionStorage.getItem(sessionKey);
        if (isVkId(selected)) activeVkId = selected;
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
                sessionStorage.removeItem(sessionKey);
                return;
            }
            if (!isVkId(id)) throw new TypeError('Invalid VK save ID');
            sessionStorage.setItem(sessionKey, id);
        },
    });
})();
