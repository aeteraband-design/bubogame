// Только в новом одноразовом локальном профиле после пропуска урока и закрытия целей.
// await page.evaluate(require('./tests/check-breath-pause.cjs'))
// Меняет сохранение. Нужны две свободные попытки, пустые кошелёк и запас помощи.
module.exports = async function checkBreathPause() {
    function check(ok, label) { if (!ok) throw Error(label); }
    const item = SHOP_ITEMS.find(it => it.key === 'breath');
    const button = () => document.querySelector('#shGrid button[data-sh="breath"]');
    function pause(id, hp) {
        chooseCity(0, false, id);
        check(selectedTopic() === id && FlightAttempts.start(), 'Старт ' + id);
        lives = hp;
        FlightRing.state();
        FlightWorld.capture(true);
        check(collected.rest && StorageManager.saveLocal(), 'Сохранение паузы ' + id);
    }
    async function heal(id, hp, price) {
        chooseCity(0, false, id);
        check(StorageManager.saveLocal() && StorageManager.loadLocal(), 'Загрузка ' + id);
        check(selectedTopic() === id && lives === hp && collected.rest && FlightAttempts.held(collected) &&
            !FlightAttempts.free(), 'Вернулась та же пауза ' + id);
        const before = coinsGet(), sold = shopStock().sold.breath || 0;
        openShop();
        try {
            check(button() && (price ? button().textContent.includes('160') : button().textContent.includes('ИЗ ЗАПАСА')),
                'Помощь после смены темы и загрузки ' + id);
            button().click();
            check(lives === hp && coinsGet() === before, 'Ожидание подтверждения ' + id);
            button().click();
            if (navigator.locks) await navigator.locks.request(SHOP_STOCK_KEY, () => {});
            check(lives === maxLives && runHelp.breath === 'used' && !button(), 'Сердца восстановлены ' + id);
            check(coinsGet() === before - price && (shopStock().sold.breath || 0) === sold + Number(!!price),
                'Правильный расход монет и товара ' + id);
        } finally { closeShop(); }
        lives = 1;
        check(item.can() === 'Использовано', 'Повтор после урона исключён ' + id);
    }

    check(!gameActive && !tutorialSession && !BuboStorage.stopped && pfGet()?.tutorialSkipped &&
        !PG.xp && coinsGet() === 5 && !runHelp.breath && !shopStock().sold.breath && !route.pending &&
        !route.draw && selectedTopic() === 'all' && FlightAttempts.free() === 2, 'Нужен новый профиль после пропуска урока');
    coinsAdd(377 - coinsGet()); // Учитываем подарок за первый вход.
    check(item.can(), 'Без начатого полёта помощь недоступна');
    rwGrant('breath', RL_PRIZES.breath);
    pause('all', .5);
    pause('geo', 2);
    await heal('all', .5, 0);
    chooseCity(0, false, 'geo');
    check(lives === 2 && !runHelp.breath, 'Помощь не затронула другую тему');
    lives = maxLives;
    check(item.can() === 'Сердца полные', 'При полном здоровье помощь недоступна');
    lives = 0;
    check(item.can(), 'После гибели помощь недоступна');
    lives = 2;
    deathFreeze = 1;
    try { check(item.can(), 'Во время гибели помощь недоступна'); } finally { deathFreeze = 0; }
    gameActive = true;
    try { check(item.can(), 'Во время полёта помощь недоступна'); } finally { gameActive = false; }
    await heal('geo', 2, 160);
    chooseCity(0, false, 'all');
    check(StorageManager.saveLocal() && StorageManager.loadLocal() && lives === 1 && runHelp.breath === 'used' &&
        item.can() === 'Использовано' && coinsGet() === 217, 'Повтор после смены темы и загрузки исключён');
    return 'Второе дыхание, две паузы, покупка и запас OK';
};
