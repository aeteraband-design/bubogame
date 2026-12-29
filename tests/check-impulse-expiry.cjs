// На одноразовом профиле после пропуска урока и закрытия целей.
// await page.evaluate(require('./tests/check-impulse-expiry.cjs'))
module.exports = function checkImpulseExpiry() {
    const check = (v, msg) => { if (!v) throw Error(msg); };
    check(!gameActive && !tutorialSession && !BuboStorage.stopped && pfGet()?.tutorialSkipped &&
        !Object.keys(route.journal).length && !FlightAttempts.occupied().length, 'Нужен новый профиль');
    route.unlocked = 5;
    const tap = () => handleTap({keyboard:true});
    function enterPark() {
        chooseCity(1, false, 'all');
        topicFlight().goalsSeen = true;
        startOrResumeFlight('all');
    }
    const snap = () => routeEffects.buboSnapshot();
    function step(dt) {
        dtMult = dt;
        routeEffects.tick(dt);
        owl.update();
    }
    enterPark();
    tap();
    check(gameActive && !flightHeld && !waitingFirstTap, 'Не удалось начать полёт в Парке');
    // На свободном от труб участке возврат через меню ставит сову в центр.
    pipes.length = items.length = 0;
    const rows = [];
    for (const hz of [30, 60, 90, 120, 144]) {
        const dt = 60 / hz;
        // Выход из меню должен сохранить порядок событий на последнем шаге.
        for (const pause of [false, true]) for (const delta of [-dt / 2, -1e-6, -1e-12, 0, 1e-6, dt / 2]) {
            owl.y = height * .52;
            routeEffects.start();
            // До первого тапа проматываем только время эффекта. Семя 1 даёт толчок через 12 тактов.
            routeEffects.tick(snap().left - (12 + delta));
            routeEffects.seed(1);
            // Возврат на карту сам даёт взмах. Сравниваем кадр до него,
            // чтобы не заменить намеченный толчок ещё одним нажатием.
            if (pause) {
                const before = snap();
                holdFlight(true);
                document.getElementById('homeBtn').click();
                chooseCity(1, false, 'geo');
                check(selectedTopic() === 'geo', 'Не выбрана другая тема');
                enterPark();
                const preview = snap();
                check(FlightWorld.waiting && waitingFirstTap && !gameActive, 'Нет предпросмотра паузы');
                check(preview.left === before.left && preview.kick === before.kick && preview.seed === before.seed &&
                    owl.y === height * .5 && owl.vy === 0, 'Потерян эффект или небезопасное возвращение');
            }
            tap();
            check(gameActive && !flightHeld && !waitingFirstTap && !FlightWorld.waiting, 'Полёт не продолжился');
            check(snap().kick === 12 && owl.vy === owl.jump * (pause ? .6 : 1), 'Нет исходного взмаха');
            const n = Math.ceil(12 / dt - 1e-9);
            for (let i = 1; i < n; i++) step(dt);
            const {left, kick} = snap(), vy = owl.vy;
            step(dt);
            const impulse = owl.vy - vy - owl.gravity * dt;
            const expected = delta < -1e-10 ? 0 : owl.jump * .4;
            const msg = [hz, pause, delta, left, kick, impulse].join(' / ');
            check(Math.abs(impulse - expected) < 1e-8, 'Импульс на границе эффекта ' + msg);
            const end = owl.vy;
            step(dt);
            check(!routeEffects.active() && Math.abs(owl.vy - end - owl.gravity * dt) < 1e-8,
                'Повторный импульс или незавершённый эффект ' + msg);
            rows.push({hz, pause, delta, left, kick, impulse});
        }
    }
    return rows;
};
