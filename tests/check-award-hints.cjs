// На новом одноразовом локальном профиле после пропуска урока и закрытия целей.
// await page.evaluate(require('./tests/check-award-hints.cjs'))
// Меняет сохранение. Дату задания задаём только при чтении карточек, без смены часов.
module.exports = function checkAwardHints() {
    function check(ok, label) { if (!ok) throw Error(label); }
    const clean = text => text.replace(/\s+/g,' ').replace(/‑/g,'-');
    function read(day, tasks) {
        const original = pfTodayXp, daily = original();
        try {
            pfTodayXp = () => ({...daily, day, tasks});
            openProfile('awards');
            return {
                hint: clean(document.querySelector('#pfWin .gift-panel p').textContent),
                cards: clean(document.querySelector('#pfWin .goals-body').innerText)
            };
        } finally {
            pfTodayXp = original;
            closeProfile();
        }
    }
    function pause(id, n) {
        chooseCity(0, false, id);
        check(selectedTopic() === id && FlightAttempts.start(), 'Старт ' + id);
        FlightRing.state();
        collected.question = n;
        collected.points = FlightScore.restore({peak:n}, n);
        FlightWorld.capture(true);
        check(collected.rest, 'Пауза ' + id);
        return collected;
    }
    check(!gameActive && !tutorialSession && !BuboStorage.stopped && pfGet()?.tutorialSkipped &&
        !PG.xp && coinsGet()===5 && pfAwards.record().days===1 && FlightAttempts.free() === 2 &&
        FLIGHT_GOAL === 100, 'Нужен новый профиль после пропуска');

    const geo = pause('geo', 100);
    const kino = pause('kino', 99);
    chooseCity(0, false, 'all');
    check(!FlightAttempts.free(), 'Обе попытки заняты');
    const calendar = text => text.includes('Зайди в главное меню') && !text.includes('?');
    const day = new Date(Date.parse(todayKey()+'T00:00:00Z')+86400000).toISOString().slice(0,10);
    check(calendar(read(day).hint), 'Обе паузы не меняют подарок за вход');
    kino.question = 100;
    kino.points.peak = 100;
    check(calendar(read(day).hint), 'Обе паузы на 100/100');
    kino.question = 0;
    check(calendar(read(day).hint), 'Подарок за вход после отката');
    chooseCity(0, false, 'kino');
    kino.best = 3;
    attempts++;
    paidAttempts++;
    check(FlightAttempts.start(kino), 'Подтверждённый повтор с новой попыткой');
    FlightRing.state();
    FlightWorld.capture(true);
    chooseCity(0, false, 'all');
    check(calendar(read(day).hint), 'Подарок за вход в повторном полёте');
    check(geo.question === 100 && geo.points.peak === 100, 'Первая пауза сохранена');

    // Монеты из секретного кубика идут в кошелёк, но не закрывают задание на значки.
    chooseCity(0, false, 'kino');
    pfFlightCoins(2);
    pfFlightCoins(3);
    applySecretChange(5);
    check(coinsGet() === 15 && pfTodayXp().found === 5, 'Кошелёк и подборы учтены отдельно');
    for (const [a,n,count] of [['A03','N6',10],['A01','N1',35],['A01','N3',100],['A01','N4',200]]) {
        const {cards} = read(day,{a,n,map:0,kind:1,alt:35});
        check(cards.includes(count + ' монет в небе') && cards.includes('5/' + count), 'Монеты со значков ' + count);
    }
    return 'Подсказки календаря и испытаний, две паузы, повторный полёт и секретный кубик OK';
};
