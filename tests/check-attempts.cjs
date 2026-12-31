// В одноразовом локальном профиле после пропуска урока закрой цели крестиком.
// await page.evaluate(require('./tests/check-attempts.cjs'))
// Сценарий меняет сохранение тестового профиля. Полёты и время не ускоряет.
module.exports = async function checkAttempts() {
    const seats = FlightAttempts;
    function check(ok, label) { if (!ok) throw Error(label); }
    function balance(total, free, paid, gift) {
        check(attempts === total && seats.free() === free, 'Всего и свободно ' + [total, free]);
        check(paidAttempts === paid && savedGiftAttempt() === gift, 'Куплено и в резерве ' + [paid, gift]);
    }
    function start(id, source) {
        chooseCity(0, false, id);
        check(selectedTopic() === id && seats.start(), 'Старт ' + id);
        check(collected.attempt.source === source, 'Источник попытки ' + id);
    }
    async function buy(price) {
        check(attemptPrice() === price, 'Цена до покупки ' + price);
        const before = coinsGet();
        coinsAdd(price);
        openShop();
        try {
            const tap = () => document.querySelector('#shGrid button[data-sh="a1"]').click();
            tap();
            check(coinsGet() === before + price, 'До подтверждения списания нет');
            tap();
            // Дождаться подтверждения самой лавки, не полагаясь на таймер.
            if (navigator.locks) await navigator.locks.request(SHOP_STOCK_KEY, () => {});
            check(coinsGet() === before, 'Оплата ' + price);
        } finally { closeShop(); }
    }

    check(!gameActive && !tutorialSession && !BuboStorage.stopped && pfGet()?.tutorialSkipped &&
        !PG.xp && coinsGet() === 5 && !PS.att && !route.pending && !route.draw &&
        selectedTopic() === 'all' && MAX_ATTEMPTS === 2, 'Нужен новый профиль после пропуска урока');
    balance(2, 2, 0, 0);
    start('all', 'day');
    lives = 2;
    start('geo', 'day');
    check(lives === 3 && seats.start(), 'Отдельные жизни и бесплатное продолжение');
    balance(2, 0, 0, 0);
    updateAttemptsHUD();
    check(document.getElementById('attemptsVal').innerText === '0', 'В полёте показываем свободные');
    check(!seats.start(collected) && seats.held(collected), 'Перезапуск без свободной не стирает полёт');
    FlightRing.state();
    FlightWorld.capture(true);
    await buy(350);
    balance(3, 1, 1, 0);
    check(StorageManager.loadLocal() && collected.rest, 'Загрузка двух пауз после покупки');
    check(collected.attempt.source === 'day', 'Новая покупка не заменяет занятую дневную попытку');
    check(seats.occupied().every(row => row.f.attempt.source === 'day'), 'Обе паузы остались дневными');

    // Контрольная точка перед первым знаком третьего активного дня.
    const calendar = pfAwards.record();
    calendar.days = 2;
    calendar.last = new Date(Date.parse(todayKey()+'T00:00:00Z')-86400000).toISOString().slice(0,10);
    BuboStorage.setItem(pfAwards.key, JSON.stringify(calendar));
    pfOnFlightQuestion(1);
    pfAwards.update('skySign');
    balance(4, 2, 1, 1);
    start('kino', 'gift');
    start('hp', 'paid');
    check(StorageManager.loadLocal(), 'Восстановление после покупки и пауз');
    balance(4, 0, 1, 1);
    check(collected.attempt.source === 'paid', 'Источник сохранился');

    // Имитируем вчерашнюю дату записи. Системное время не меняется.
    playDay = '2000-01-01';
    for (const {f} of seats.occupied()) f.attempt.day = playDay;
    check(checkDailyReset(), 'Смена дня');
    balance(4, 2, 1, 1);
    seats.loss();
    balance(3, 2, 0, 1);
    start('kino', 'gift');
    seats.loss();
    balance(2, 2, 0, 0);
    for (let i = 0; i < 2; i++) {
        start('kino', 'day');
        seats.loss();
    }
    balance(0, 0, 0, 0);
    check(StorageManager.loadLocal() && attemptPrice() === 350, 'Остались вчерашние полёты');
    start('all', 'day');
    check(lives === 2, 'Сохранились жизни первой темы');
    seats.loss();
    check(attemptPrice() === 350, 'Вторая тема всё ещё на паузе');
    start('geo', 'day');
    seats.loss();
    balance(0, 0, 0, 0);
    // Снимок перед первым событием новых суток. Меняется только дата тестового
    // сохранения. Вчерашние паузы не должны расходовать новые дневные попытки.
    let day = 1;
    function beforeTick() {
        const past = '2000-02-0' + day++;
        pfTodayXp().day = past;
        for (const {f} of seats.occupied()) if (f.attempt.day === playDay) f.attempt.day = past;
        playDay = past;
    }
    const nextDay = () => { beforeTick(); check(checkDailyReset(), 'Наступили новые сутки'); balance(2, 2, 0, 0); };
    const dialog = () => document.querySelector('.attempt-dialog[open]');
    const button = () => dialog()?.querySelector('.ad-next');
    openShop();
    try {
        showShopInfo('a1');
        const info = document.querySelector('.shop-info-modal.attempt-info[open]');
        check(info && attemptPrice() === 60, 'Справка со скидкой перед полуночью');
        nextDay();
        check(!info.open && attemptPrice() === 350 && !shopStock().attemptUsed, 'Старая цена убрана без покупки');
    } finally { closeShop(); }

    start('geo', 'day'); start('all', 'day');
    const old = collected.attempt;
    AttemptDialog.again();
    check(/В лавку/i.test(button()?.textContent), 'Перед полуночью нет свободных попыток');
    nextDay();
    check(/Начать заново/.test(button()?.textContent) && collected.attempt === old, 'Переход суток не перезапускает полёт');
    button().click();
    check(shRoot.classList.contains('hidden') && !dialog() && collected.attempt?.day === todayKey(), 'Подтверждён новый старт вместо лавки');
    balance(2, 1, 0, 0);
    returnToHome();
    start('kino', 'day');
    AttemptDialog.paused();
    check(dialog()?.querySelector('.ad-shop'), 'В списке всё занято');
    nextDay();
    check(dialog()?.querySelectorAll('.ad-list button').length === 3 && !dialog().querySelector('.ad-shop') &&
        dialog().querySelector('#attemptBalance strong').textContent.trim()==='2', 'Список сохранил три паузы и показал две свободные');
    dialog().close();

    for (let i = 0; i < 2; i++) { start('hp', 'day'); seats.loss(); }
    showGameOverScreen('Проверка смены суток');
    const title = document.getElementById('continueAttemptTitle');
    check(title.textContent === 'ПОЛЁТЫ НА ПАУЗЕ', 'Поражение при занятых попытках');
    nextDay();
    check(title.textContent === 'ПРОДОЛЖИТЬ ПОЛЁТ' && document.getElementById('finalAttempts').innerText === '2' &&
        !seats.held(collected), 'Экран поражения обновил действие без самовольного старта');
    returnToHome();

    // Гибель уже сегодня, обработчик полуночи ещё не сработал.
    start('hp', 'day'); beforeTick(); seats.loss(); checkDailyReset();
    balance(2, 2, 0, 0);
    check(pfTodayXp().losses === 1, 'Учтено первое поражение новых суток');
    start('hp', 'day'); seats.loss();
    check(pfTodayXp().losses === 2 && pfTodayXp().shortStart, 'Скидка за две ранние потери');
    start('hp', 'day'); seats.loss();
    for (const {id} of seats.occupied()) { start(id, 'day'); seats.loss(); }
    balance(0, 0, 0, 0);
    await buy(60);
    check(StorageManager.loadLocal() && shopStock().attemptUsed, 'Скидка использована один раз');
    balance(1, 1, 1, 0);
    // Состояние перед выдачей награды. Повторный вызов не дублирует победу.
    start('geo', 'paid');
    collected.question = FLIGHT_GOAL;
    FlightRing.state().complete = true;
    cityFinish();
    cityFinish();
    check(PS.wins === 1 && !seats.held(collected), 'Победа освобождает попытку один раз');
    balance(1, 1, 1, 0);
    return 'Попытки, паузы, покупка, смена дня, резерв, скидка и победа OK';
};
