// Одноразовый локальный профиль после пропуска урока и закрытия целей.
// await page.evaluate(require('./tests/check-reserve.cjs'))
module.exports = function checkReserve() {
    const seats = FlightAttempts;
    function check(ok, label) { if (!ok) throw Error(label); }
    check(!gameActive && !tutorialSession && !BuboStorage.stopped && pfGet()?.tutorialSkipped &&
        !PG.xp && coinsGet()===5 && pfAwards.record().days===1 && !seats.occupied().length &&
        MAX_ATTEMPTS === 2 && FLIGHT_GOAL === 100, 'Нужен новый профиль после пропуска урока');
    function balance(total, free, gift, paid = 0) {
        const actual = [attempts, seats.free(), savedGiftAttempt(), paidAttempts];
        check(actual.join() === [total, free, gift, paid].join(), 'Остаток ' + actual + ', ожидали ' + [total, free, gift, paid]);
        check(pfAwards.record().reserve === gift, 'Календарь видит количество подарков');
    }
    function start(id, source) {
        chooseCity(0, false, id);
        check(selectedTopic() === id && seats.start(), 'Начало ' + id);
        check(collected.attempt.source === source, 'Источник попытки ' + id);
    }
    function tomorrow() {
        playDay = '2000-01-01';
        for (const {f} of seats.occupied()) f.attempt.day = playDay;
        check(checkDailyReset(), 'Смена суток');
    }
    const today = todayKey(), past = new Date(Date.parse(todayKey()+'T00:00:00Z')-86400000).toISOString().slice(0,10);
    function preset(reserve, total = MAX_ATTEMPTS + Number(reserve)) {
        const r = {...pfAwards.record(), reserve, days:27, day:past, last:past, paid:[false,false,false]};
        BuboStorage.setItem(pfAwards.key, JSON.stringify(r));
        attempts = total;
        paidAttempts = 0;
        PG.daily = {day:today, flightXp:0, quiz:0, wins:0, flightQuestions:0};
    }
    function giftDay(level, reserve, total, expected) {
        preset(reserve, total);
        PG.lvl = level;
        PG.xp = Array.from({length:level - 1}, (_,i) => pfNeed(i + 1)).reduce((a,b) => a+b, 0);
        const before = coinsGet();
        pfOnFlightQuestion(1);
    pfAwards.update('skySign');
        pfAwards.update();
        check(coinsGet() - before === (expected ? 0 : 100), 'Замена при полном резерве или лимите 99');
        balance(total + expected, total + expected, Number(reserve) + expected);
    }
    preset(false);
    balance(2, 2, 0);
    preset(true);
    balance(3, 3, 1);
    // В ранних записях число покупок восстанавливается по продажам за день.
    const oldStock = BuboStorage.getItem('bubo_shop_stock');
    BuboStorage.setItem('bubo_shop_stock', JSON.stringify({day:today, sold:{a1:2}}));
    loadAttemptDay({playDay:today});
    balance(3, 3, 1);
    attempts++;
    loadAttemptDay({playDay:today});
    balance(4, 4, 1, 1);
    if (oldStock === null) BuboStorage.removeItem('bubo_shop_stock');
    else BuboStorage.setItem('bubo_shop_stock', oldStock);
    giftDay(1, true, 3, 1);
    giftDay(4, 2, 4, 0);
    giftDay(5, 2, 4, 1);
    giftDay(9, 3, 5, 0);
    giftDay(10, 2, 99, 0);
    giftDay(10, 2, 98, 1);
    giftDay(10, 3, 5, 1);
    balance(6, 6, 4);
    check(StorageManager.saveLocal() && StorageManager.loadLocal(), 'Запись четырёх попыток');
    balance(6, 6, 4);
    tomorrow();
    balance(6, 6, 4);
    giftDay(10, 4, 6, 0);
    giftDay(15, 4, 6, 0);
    giftDay(10, 3, 5, 1);
    rwGrant('a1', RL_PRIZES.a1);
    balance(7, 7, 4);
    tomorrow();
    balance(6, 6, 4);
    giftDay(5, 2, 4, 1);

    // Если есть место, рулетка пополняет резерв. Сверх него попытка действует до полуночи.
    preset(2);
    rwGrant('a1', RL_PRIZES.a1);
    balance(5, 5, 3);
    tomorrow();
    balance(5, 5, 3);
    rwGrant('a1', RL_PRIZES.a1);
    balance(6, 6, 3);
    tomorrow();
    balance(5, 5, 3);
    rwGrant('a1', RL_PRIZES.a1);
    for (let i=0; i<3; i++) { start('all', 'day'); seats.loss(); }
    balance(3, 3, 3);
    start('all','gift');
    start('geo','gift');
    balance(3, 1, 3);
    check(StorageManager.saveLocal() && StorageManager.loadLocal(), 'Загрузка двух пауз');
    balance(3, 1, 3);
    check(seats.occupied().length === 2, 'Обе паузы сохранены');
    start('kino','gift');
    balance(3, 0, 3);
    check(!seats.start(collected) && seats.held(collected), 'Отказ без свободной попытки');
    balance(3, 0, 3);
    seats.release(collected); // Победа освобождает источник
    balance(3, 1, 3);
    start('kino','gift');
    seats.loss();
    balance(2, 0, 2);
    tomorrow();
    balance(4, 2, 2);
    start('all','gift');
    seats.loss();
    balance(3, 2, 1);
    start('geo','gift');
    check(seats.start(collected) && collected.attempt.source === 'day', 'Подтверждённый перезапуск');
    balance(2, 1, 0);
    tomorrow();
    seats.loss();
    balance(2, 2, 0);
    check(StorageManager.loadLocal(), 'Загрузка после списания');
    balance(2, 2, 0);
    // На рубеже суток дневные места обновляются, занятые подарки остаются за полётами.
    preset(3);
    start('all', 'day');
    start('geo', 'day');
    start('kino', 'gift');
    start('hp', 'gift');
    balance(5, 1, 3);
    tomorrow();
    balance(5, 3, 3);
    check(StorageManager.saveLocal() && StorageManager.loadLocal(), 'Загрузка четырёх пауз после полуночи');
    balance(5, 3, 3);
    start('all', 'day');
    seats.loss();
    balance(5, 3, 3);
    start('kino', 'gift');
    seats.loss();
    balance(4, 3, 2);
    start('hp', 'gift');
    seats.release(collected);
    balance(4, 4, 2);
    start('geo', 'day');
    seats.loss();
    balance(4, 4, 2);
    return 'Подарки, покупки, рулетка, две паузы, отказ, расход, сутки, загрузка и лимит 99 OK';
};
