// После пропуска обучения в новом локальном профиле закрыть цели крестиком.
// В одноразовой вкладке await page.evaluate(require('./tests/check-inventory.cjs')).
// Модель последовательных команд в одном такте. Меняет запас тестового профиля.
module.exports = function checkInventory() {
    function check(ok, label) { if (!ok) throw Error(label); }
    check(!gameActive && !tutorialSession && !BuboStorage.stopped && pfGet()?.tutorialSkipped &&
        !PG.xp && coinsGet() === 5 && !PS.att && !Object.keys(invGet()).length, 'Нужен чистый профиль');
    check(FlightAttempts.start(), 'Не удалось начать полёт');
    const button = k => document.querySelector('#invBar button[data-k="' + k + '"]');
    const tap = k => button(k).click();
    // Читаем уже записанное в том же такте, до отложенного автосохранения.
    const saved = () => JSON.parse(BuboStorage.getItem(StorageManager.LOCAL_KEY))
        .route.pairs[PairBook.key(route.current, selectedTopic())];
    for (const [k, title] of Object.entries({shield:'Щит', slow:'Замедление', speed:'Ускорение', shazam:'ШАЗАМ'})) {
        invSetCount(k, 3);
        check(button(k).getAttribute('aria-label') === title + '. В запасе 3', 'Подпись ' + k);
        check(button(k).getAttribute('aria-disabled') === 'true', 'До старта ' + k);
        tap(k);
        check(invCount(k) === 3, 'До старта остаётся в запасе ' + k);
    }
    gameActive = true;
    waitingFirstTap = false;
    invRender();
    try {
        for (const k of ['shield', 'slow']) {
            const timer = () => k === 'shield' ? shieldTime : slowMotionTime;
            const full = (k === 'shield' ? shieldSecs() : ADMIN_CFG.slowSec) * 60;
            check(button(k).getAttribute('aria-disabled') === 'false', 'Можно включить ' + k);
            tap(k);
            tap(k);
            tap(k);
            check(timer() === full && invCount(k) === 2, 'Повтор без продления ' + k);
            const field = k === 'shield' ? 'shieldTime' : 'slowMotionTime';
            check(saved().rest?.[0][field] === full, 'Таймер сохранён сразу со списанием ' + k);
            check(button(k).getAttribute('aria-disabled') === 'true', 'Полный таймер ' + k);
            if (k === 'shield') shieldTime -= 8;
            else slowMotionTime -= 8;
            invRender();
            tap(k);
            check(timer() === full && invCount(k) === 1, 'Продление ' + k);
        }
        const boosts = SHZ.count;
        tap('speed');
        tap('speed');
        check(SHZ.count === boosts + 2 && !slowMotionTime && invCount('speed') === 1, 'Два ускорения в серии');
        check(saved().quiz.boosts === boosts + 2 && saved().rest[0].speedBoostTime === speedBoostTime,
            'Серия и ускорение сохранены со списанием');
        if (SHZ.state === 'idle') tap('shazam');
        const left = invCount('shazam');
        tap('shazam');
        check(invCount('shazam') === left && SHZ.state !== 'idle', 'ШАЗАМ не списывается повторно');
        const world = saved().rest;
        check(world[world[0].shazam.r].state === SHZ.state, 'ШАЗАМ сохранён со списанием');
        return {shield:invCount('shield'), slow:invCount('slow'), speed:invCount('speed'), shazam:left};
    } finally { gameActive = false; }
};
