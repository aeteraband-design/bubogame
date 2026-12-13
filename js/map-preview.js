// Одноразовый вход. Перезагрузка завершает проверку, даже если окно админки закрыто.
const mapPreview = (() => {
    const key = 'bubo_map_preview_once';
    const store = BuboLocalStorage;
    let active = false;
    function owner() {
        return JSON.stringify([store.activeVkId, JSON.parse(store.getItem('bubo_profile'))?.created]);
    }
    try {
        const requested = sessionStorage.getItem(key);
        sessionStorage.removeItem(key);
        active = !!requested && store.getItem('bubo_adm_ok') === '1' && requested === owner();
    } catch (e) {}
    function toggle() {
        if (gameActive || tutorialSession || store.getItem('bubo_adm_ok') !== '1') return;
        if (!active) {
            StorageManager.flushPending();
            sessionStorage.setItem(key, owner());
        }
        location.reload();
    }
    if (!active) return {active, toggle, storage:store};
    // Только текущая вкладка. Приз, покупки и попытки обычной игры остаются на диске.
    const copy = new Map();
    const storage = Object.freeze({
        ...store,
        getItem(k) { return copy.has(k) ? copy.get(k) : store.getItem(k); },
        setItem(k,v) { copy.set(k,String(v)); },
        removeItem(k) {
            if (k === 'bubo_adm_ok') store.removeItem(k);
            copy.set(k,null);
        }
    });
    addEventListener('storage', () => {
        if (store.getItem('bubo_adm_ok') !== '1') location.reload();
    });
    addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
    return {active, toggle, storage};
})();
const BuboStorage = mapPreview.storage;
