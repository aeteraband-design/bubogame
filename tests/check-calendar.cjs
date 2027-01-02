// Проверка календаря на одноразовом локальном профиле после пропуска обучения.
// Закрыть цели перед стартом, затем await page.evaluate(require('./tests/check-calendar.cjs')).
// Выставляем начальную позицию, календарь и запас в памяти страницы. Часы не переводим.
module.exports = function checkCalendar() {
    const check = (v, message) => { if (!v) throw Error(message); };
    check(!gameActive && !tutorialSession && !BuboStorage.stopped && pfGet()?.tutorialSkipped &&
        !PG.xp && coinsGet()===5 && pfAwards.record().days===1 && FLIGHT_GOAL === 100,
        'Нужен новый профиль после пропуска урока');
    const day = todayKey(), past = new Date(Date.parse(todayKey()+'T00:00:00Z')-86400000).toISOString().slice(0,10), record = pfAwards.record;
    function preset(days, reserve=false, limit=false) {
        const data = {...record(), days, welcomeUsed:false, reserve, day:past, last:past, paid:[false,false,false]};
        BuboStorage.setItem(pfAwards.key, JSON.stringify(data));
        // Независимые дни. Уберём из кошелька влияние награды за переход уровня.
        PG.xp = 0; PG.lvl = 1;
        PG.daily = {day, flightXp:0, quiz:0, wins:0, flightQuestions:0};
        attempts = limit ? 99 : 2 + Number(reserve);
        collected.question = 11;
        collected.points = FlightScore.restore({peak:12}, 11);
        pfAwards.update();
        check(record().days === days && record().last === past, 'Вход не отмечает день');
    }
    const before = () => ({coins: coinsGet(), attempts, days: record().days});
    function play(days, coins, delta, reserve=false, limit=false) {
        preset(days, reserve, limit);
        const start = before();
        collectFlightQuestion();
        check(collected.question === 12 && !pfTodayXp().flightQuestions &&
            record().days === days && coinsGet() === start.coins, 'Восстановление знака после штрафа');
        collectFlightQuestion();
        check(collected.question === 13 && pfTodayXp().flightQuestions === 1 &&
            record().days === days, 'Значок темы не открывает подарок');
        pfAwards.update('skySign');
        check(record().days===days+1&&record().last===day,'Первый вопросительный знак в небе');
        pfAwards.update('skySign');
        collectFlightQuestion();
        pfAwards.update();
        check(record().days === days + 1 && coinsGet() === start.coins + coins &&
            attempts === start.attempts + delta, 'Повтор или выдача за день ' + (days+1));
        check(record().reserve === Number(reserve)+delta, 'Запасная попытка за день ' + (days+1));
    }
    check(FlightAttempts.start(), 'Старт');
    FlightRing.state();
    for (let days=0;days<56;days++) {
        const weekly=days%7===6||days%7===2;
        const coins=[5,10,0,15,20,25,0][days%7];
        play(days,coins,Number(weekly));
        check(record().prizeCoins===coins && record().lastPrize===(weekly?'attempt':'coins'), 'Фактический приз за день '+(days+1));
    }
    function panel(){
        openProfile('awards');
        const result={
            tiles:[...document.querySelectorAll('.gift-stop')].map(e=>[e.querySelector('strong').textContent,e.getAttribute('aria-label')]),
            note:document.querySelector('.gift-status').textContent.replaceAll(' ',' ')
        };
        closeProfile();
        check(result.tiles.length===7, 'Семь игровых дней');
        return result;
    }
    play(1,10,0,true);
    check(panel().tiles[1][0]==='+10','Второй день только монеты');
    play(2,0,1,true);
    check(panel().tiles[2][1].includes('1 запасная попытка'),'Третий день без монет');
    play(2,50,0,2);
    check(panel().tiles[2][0]==='+50' && panel().note.includes('Запас был полон'), 'Третий день с полным запасом');
    const previous=record();
    delete previous.thirdCoins;
    previous.prizeCoins=100;
    BuboStorage.setItem(pfAwards.key,JSON.stringify(previous));
    check(panel().tiles[2][0]==='+100' && panel().note.includes('100 монет'), 'Прежняя выплата третьего дня');
    play(3,15,0,2);
    check(panel().tiles[2][0]==='+100' && panel().tiles[6][0]==='+50','Старая выплата и новый прогноз');
    play(2,50,0,false,true);
    check(panel().note.includes('99 попыток'), 'Общий предел отдельно от резерва');
    preset(7);
    check(panel().tiles[1][0]==='+10' && !panel().tiles[1][1].includes('попытка'), 'Во второй неделе те же 10 монет');
    play(6,0,1,1);
    check(panel().tiles[6][0]==='+1', 'После начисления запас полон, показана выданная попытка');
    play(13,50,0,2);
    pfAwards.spendReserve();attempts--;
    check(panel().tiles[6][0]==='+50','Расход запаса не переписывает фактический приз');
    play(20,50,0,false,true);
    check(panel().note.includes('99 попыток'), 'Седьмой день при общем лимите');
    const old=record();
    delete old.prizeCoins;
    BuboStorage.setItem(pfAwards.key,JSON.stringify(old));
    check(panel().tiles[6][0]==='+25','Прежняя выплата не превращается в попытку');
    play(27,0,1,true);
    play(28,5,0);
    play(29,10,0);
    play(55,0,1);
    preset(6,1);
    const missed=new Date(Date.parse(past+'T00:00:00Z')-86400000).toISOString().slice(0,10);
    BuboStorage.setItem(pfAwards.key,JSON.stringify({...record(),last:missed,day:missed}));
    const wallet=coinsGet();
    check(record().days===0 && record().reserve===1,'Пропуск сбрасывает только серию');
    pfAwards.update('skySign');
    check(record().days===1 && coinsGet()===wallet+5 && attempts===3,'Снова первый день');
    BuboStorage.setItem(pfAwards.key,JSON.stringify({...record(),last:past,day:past}));
    pfAwards.update('skySign');
    check(record().days===2 && coinsGet()===wallet+15 && attempts===3,'Снова второй день без попытки');
    preset(1);
    FlightRing.state().practice = true;
    collectFlightQuestion();
    collectFlightQuestion();
    pfAwards.update('skySign');
    check(record().days === 1 && attempts === 2, 'Тренировка не даёт день или подарок');
    return 'Календарь, повторы, пропуск, 3-й и 7-й дни, восемь недель, резерв, лимит и тренировка OK';
};
