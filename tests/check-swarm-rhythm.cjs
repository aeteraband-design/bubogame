// В новом профиле после пропуска урока и закрытия целей.
// await page.evaluate(require('./tests/check-swarm-rhythm.cjs'))
module.exports = function checkSwarmRhythm() {
    const check = (v, msg) => { if (!v) throw Error(msg); };
    check(!gameActive && pfGet()?.tutorialSkipped && !FlightAttempts.occupied().length &&
        ADMIN_CFG.freezeSec === 10 && FLIGHT_GOAL === 100, 'Нужен новый профиль с обычными настройками');
    route.unlocked = 5;
    chooseCity(3, false, 'all');
    topicFlight().goalsSeen = true;
    startOrResumeFlight(selectedTopic());
    handleTap({keyboard:true});
    check(gameActive && route.current === 3 && !flightHeld, 'Нужен полёт в Лесу');
    items.length = pipes.length = 0;
    clearAllBuffs();
    const snapshot = () => routeEffects.buboSnapshot();
    function begin(tour, rank) {
        PG.sk.cold = rank;
        collected.question = ROUND_ENDS[tour];
        lives = 3;
        shieldTime = 0;
        routeEffects.seed(517 + tour);
        routeEffects.start({swarm:6});
        return snapshot();
    }
    const counts = [];
    // На каждой ступени остаётся начало того же плана. Не меняются и случайные выборы после него.
    for (let tour=0; tour<ROUND_GOAL; tour++) {
        const base = structuredClone(begin(tour, 0));
        check(base.attacks.length === [5,6,7,8,8,9,10][tour], 'Число атак без навыка');
        const row = [];
        for (let rank=0; rank<=PF_SK_MAX; rank++) {
            const {seed, attacks, total, stingForce} = begin(tour, rank);
            const label = 'Тур ' + (tour+1) + ', ступень ' + rank;
            const expected = base.attacks.filter(a => a.at <= total - 40 + 1e-9);
            check(total === 600*(1-PF_SHORTER[rank]/100), label + ' — длительность');
            check(JSON.stringify(attacks) === JSON.stringify(expected), label + ' — ритм или направление');
            check(seed === base.seed && stingForce === base.stingForce, label + ' — генератор или толчок');
            row.push(attacks.length);
            for (let t=0; t<total-1; t++) routeEffects.tick(1);
            const loss = rank === PF_SK_MAX ? 0 : .5*Math.floor(expected.length/5);
            check(snapshot().bites === expected.length && lives === 3-loss, label + ' — укусы и урон');
            routeEffects.tick(1);
            check(!routeEffects.active(), label + ' — рой не исчез');
        }
        counts.push(row);
    }
    check(counts[0][4] === 5 && counts[0][5] === 4 && counts[6][1] === 10 && counts[6][2] === 9,
        'Пороги пятого и десятого укусов');
    // В VII туре щит, включённый через 4,5 с, должен успеть до пятого укуса на I ступени.
    for (const step of [1, .5, 1.5]) {
        begin(6, 1);
        for (let t=0; t<270; t+=step) routeEffects.tick(step);
        check(snapshot().bites === 4 && lives === 3, 'Пятый укус раньше срока');
        shieldTime = 600;
        for (let t=270; t<560; t+=step) routeEffects.tick(step);
        check(snapshot().stings === 10 && snapshot().bites === 4 && lives === 3, 'Щит опоздал');
    }
    // На границе щит истёк. После продолжения не пересчитываем уже сохранённые атаки.
    for (const extra of [0, .01]) {
        begin(6, 1);
        routeEffects.tick(53);
        const saved = structuredClone(snapshot());
        routeEffects.reset();
        routeEffects.buboRestore(saved);
        shieldTime = 1 + extra;
        routeEffects.tick(1);
        check(snapshot().stings === 1 && snapshot().attacks[0].blocked === (extra > 0),
            'Граница защиты на 54-м шаге');
    }
    holdFlight(true);
    return {counts};
};
