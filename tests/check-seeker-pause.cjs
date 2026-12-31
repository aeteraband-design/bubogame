// Только на новом одноразовом локальном профиле после пропуска урока и закрытия целей.
// await page.evaluate(require('./tests/check-seeker-pause.cjs'))
// Для настоящего F5 запустить с 'prepare', перезагрузить страницу и вызвать с 'verify'.
// Меняет сохранение. Добавляем две оплаченные попытки для четырёх контрольных потерь.
module.exports = async function checkSeekerPause(phase = 'all') {
    function check(ok, label) { if (!ok) throw Error(label); }
    function select(id) {
        chooseCity(0, false, id);
        check(selectedTopic() === id, 'Выбор темы ' + id);
    }
    function start(id) {
        select(id);
        check(FlightAttempts.start() && runHelp.seeker, 'Старт с Искателем ' + id);
        FlightRing.state();
    }
    function lose(id) {
        start(id);
        check(GemBook.eligible() === (id !== 'all'), 'Условие расхода ' + id);
        gameActive = true;
        waitingFirstTap = false;
        handleRunFailure('Проверка Искателя');
        waitingFirstTap = true;
        check(!FlightAttempts.held(collected), 'Попытка списана ' + id);
    }
    function reload() {
        check(StorageManager.saveLocal() && StorageManager.loadLocal(), 'Восстановление сохранения');
    }
    check(!gameActive && !tutorialSession && !BuboStorage.stopped && pfGet()?.tutorialSkipped &&
        !PG.xp && !route.pending && !route.draw && ['all', 'prepare', 'verify'].includes(phase), 'Нужен тестовый профиль');
    if (phase !== 'verify') {
        check(coinsGet() === 5 && !PS.att && !runHelp.seeker && !shopStock().sold.seeker &&
            selectedTopic() === 'all' && FlightAttempts.free() === 2, 'Нужен новый профиль после пропуска');
        attempts += 2;
        paidAttempts += 2;
        select('geo');
        coinsAdd(150 - coinsGet()); // Учитываем подарок за первый вход.
        openShop();
        try {
            const tap = () => document.querySelector('#shGrid button[data-sh="seeker"]').click();
            tap();
            check(!runHelp.seeker && coinsGet() === 150, 'До подтверждения списания нет');
            tap();
            if (navigator.locks) await navigator.locks.request(SHOP_STOCK_KEY, () => {});
            check(runHelp.seeker && !coinsGet() && shopStock().sold.seeker === 1, 'Куплен один Искатель');
        } finally { closeShop(); }

        // Во всех темах теперь есть кристаллы. Для сохранения Искателя
        // нужен уже открытый набор в одном из полётов.
        check(hasTopicFigure('all')&&!GemBook.full('all'), 'У «Обо всём» есть своя фигурка');
        Object.assign(GemBook.data('all'),{units:GemBook.unit,opened:true});
        for (const second of [false, true]) {
            start('all');
            FlightWorld.capture(true);
            check(collected.rest, 'Пауза в теме с открытой фигуркой');
            select('kino');
            check(!runHelp.seeker, 'Просмотр соседней темы не копирует Искателя');
            if (second) rwGrant('seeker', RL_PRIZES.seeker);
            select('all');
            reload();
            check(collected.rest && runHelp.seeker, 'Искатель вернулся вместе с полётом');
            lose('all');
            select('geo');
            check(runHelp.seeker, 'Потеря без кристаллов не расходует Искателя');
        }
        check(StorageManager.saveLocal(), 'Сохранение перед перезагрузкой');
        if (phase === 'prepare') return 'Готово к F5';
        reload();
    }
    check(FlightAttempts.free() === 2 && runHelp.seeker && shopStock().sold.seeker === 1,
        'Две попытки и одна покупка после загрузки');
    lose('geo');
    reload();
    check(runHelp.seeker && FlightAttempts.free() === 1, 'После расхода одного Искателя остался второй');
    lose('kino');
    reload();
    check(!runHelp.seeker && !FlightAttempts.free() && !coinsGet() && shopStock().sold.seeker === 1,
        'После двух потерь оба Искателя израсходованы, повторной покупки нет');
    // Отдельный контроль подтверждённых перезапусков. Задаём новый запас попыток.
    attempts = 4;
    paidAttempts = 2;
    zeroDay = failedTopic = '';
    lives = startLives;
    rwGrant('seeker', RL_PRIZES.seeker);
    start('all');
    check(FlightAttempts.start(collected), 'Перезапуск темы с открытой фигуркой');
    reload();
    check(runHelp.seeker && attempts === 3, 'При перезапуске без кристаллов Искатель остался');
    lose('all');
    lives = startLives;
    start('geo');
    check(FlightAttempts.start(collected), 'Перезапуск темы с кристаллами');
    reload();
    check(!runHelp.seeker && attempts === 1, 'При перезапуске подходящей темы Искатель израсходован');
    return 'Искатель, покупка и выигрыш, смена тем, поражения и перезапуски OK';
};
