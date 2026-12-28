// Одноразовый профиль после пропуска урока. Вызов через page.evaluate(require('./tests/check-orchid-wake.cjs')).
module.exports = function checkOrchidWake() {
    const check = (v, message) => { if (!v) throw Error(message); };
    const effect = () => routeEffects.buboSnapshot();
    returnToHome();
    route.unlocked = 5;
    chooseCity(4, false, 'all');
    topicFlight().goalsSeen = true;
    startOrResumeFlight(selectedTopic());
    handleTap({});
    check(gameActive && route.current === 4 && !flightHeld, 'Не удалось начать полёт в джунглях');
    collected.question = 20;

    function step(n) {
        for (let i = 0; i < n && !flightHeld; i++) {
            dtMult = routeEffects.sleepFrame(1);
            if (dtMult > 0 && !routeEffects.napping) update();
        }
    }

    // Дрёма должна приводить к посадке при любом числе обычных взмахов.
    function approach(flaps) {
        clearAllBuffs();
        routeEffects.reset();
        pipes.length = items.length = pipeDistanceTracker = invulnerableTime = 0;
        lives = 3;
        stamina = 96;
        const gap = pipeGapForLevel(), y = height * .452;
        Object.assign(owl, {x: getOwlStartX(), y: y+12, vy: -3.6});
        for (let i = 0; i < 3; i++) {
            const x = owl.x + 81 - 43 + i * FLIGHT_PIPE_STEP;
            const top = y - gap/2 + (i ? height * .016 : 0);
            pipes.push({x, top, gap, width: 86, bottom: height-top-gap, passed: false, artVariant: 0, life: {}});
        }
        const next = pipes[1];
        iceCreamCount = FREEZE_TRIGGER + skTreatLimit() - 1;
        spawnPipeItem(pipes[0], 'icecream');
        Object.assign(pipes[0].pickup, {warnChecked: true, floatOffset: .9});
        step(23);
        check(pipes[0].pickup.collected && routeEffects.active() === 6, 'Орхидея не вызвала Дрёму');
        for (let i = 0; i < 60; i++) {
            if (i % 10 === 0 && i < flaps * 10) handleTap({});
            step(1);
        }
        check(routeEffects.active() === 6 && !routeEffects.napping, 'Взмахи не должны снимать Дрёму или ускорять посадку');
        step(120);
        const nap = effect().nap;
        check(nap?.step === 'sleep' && lives === 3, 'Нет посадки после взмахов — ' + flaps);
        check(nap.p === next && Math.abs(owl.x - nap.p.x - nap.p.width/2) < 1, 'Посадка мимо центра следующей колонны');
        check(nap.count === 0, 'Обычные взмахи зачлись как пробуждение');
    }

    const scenarios = [0, 2, 3, 6];
    for (const flaps of scenarios) approach(flaps);
    const rest = effect().nap.p, rect = canvas.getBoundingClientRect();
    draw();
    handleTap({clientX: rect.left + 5, clientY: rect.top + 5});
    check(effect().nap.count === 0, 'Касание мимо совы засчитано');
    const wake = [];
    for (let i = 1; i <= 5; i++) {
        draw();
        const clientX = rect.left + rect.width * (.5 + (owl.x/width - .5) * camZoom);
        const clientY = rect.top + rect.height * (.5 + (owl.y/height - .5) * camZoom);
        handleTap({clientX, clientY});
        const {count, step: phase} = effect().nap;
        check(count === i && phase === (i < 5 ? 'sleep' : 'rise'), 'Ошибка пробуждения на касании ' + i);
        wake.push(count);
        step(11);
    }
    step(90);
    const restX = rest.x;
    check(flightHeld && !routeEffects.napping, 'После пробуждения полёт должен ждать отдельного тапа');
    handleTap({});
    step(10);
    check(gameActive && !flightHeld && !routeEffects.active() && lives === 3, 'Не удалось продолжить полёт');
    check(pipes.includes(rest) && rest.x < restX, 'После тапа колонна осталась на месте');
    return {scenarios, wake, resumed: !flightHeld, lives};
};
