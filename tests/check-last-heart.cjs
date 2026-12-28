// Запуск в одноразовом профиле после пропуска обучения через page.evaluate.
// Проверяются реальные обработчики. Игровое состояние и сохранение меняются.
module.exports = function checkLastHeart() {
    returnToHome();
    route.unlocked = 5;
    chooseCity(0);
    topicFlight().goalsSeen = true;
    startOrResumeFlight(selectedTopic());
    handleTap({});
    const seen = pfGet();
    seen.hazardsSeen = {...seen.hazardsSeen, iceBlock:true};
    pfStore(PF_KEY, seen);
    const cases = [];
    function penalty(roll = 0) {
        const original = FlightDice.draw;
        const rolls = [.9, 0, roll];
        try {
            __lastPick.neg = null;
            // Рулетка использует свой поток. Не подменяем случайность остальных событий.
            FlightDice.draw = key => key === 'secret' && rolls.length ? rolls.shift() : original(key);
            handleSecretRoulette(owl.x, owl.y);
        } finally {
            FlightDice.draw = original;
        }
    }
    const hits = [
        ['pipe', 1, () => handleHit('test', 'pipe')],
        ['bottle', 1, () => handleHit('test', 'bottle')],
        ['star', 1, penalty],
        ['energy', 1, () => { stamina = 0; handleStaminaDepletion(); }],
        ['fire', .5, crystalHit],
        ['snow', .5, () => routeEffects.northHit('snow')],
        ['ice', .5, () => { routeEffects.northHit('ice'); routeEffects.refreeze(151); }]
    ];
    for (const [key, damage, hit] of hits) {
        for (const before of [.5, 1, 1.5, 2, 5]) {
            route.current = ['snow','ice'].includes(key) ? 2 : 0;
            routeEffects.reset();
            gameActive = owl.visible = true;
            waitingFirstTap = false;
            lives = before;
            attempts = 2;
            stamina = 43;
            shieldTime = invulnerableTime = 0;
            hit();
            const left = Math.max(0, before - damage);
            if (!left) handleRunFailure('repeat');
            if (lives !== left || gameActive !== (left > 0) || attempts !== (left ? 2 : 1))
                throw Error([key,before,lives,gameActive,attempts].join(' '));
            if (key === 'energy' && left && stamina !== maxStamina) throw Error('refill');
            cases.push([key, before, left]);
        }
    }
    // Смертельный огонь очищает массив даже в середине обхода.
    route.current = 0;
    for (const before of [.5, 1, 1.5]) {
        gameActive = owl.visible = true;
        lives = before;
        attempts = 2;
        shieldTime = invulnerableTime = 0;
        dtMult = 1;
        crystalReset();
        for (const d of [1, -1, 1]) {
            crystals.push({d, x:owl.x, y:owl.y, age:10, vy:0, ph:0});
        }
        crystalUpdate(0, 0);
        if (lives !== before - .5 || attempts !== (before === .5 ? 1 : 2))
            throw Error('multiple fireballs ' + before);
        cases.push(['fireballs', before, lives]);
    }
    crystalReset();
    route.current = 3;
    // В первом туре с V ступени рой успевает укусить только четыре раза.
    collected.question = 0;
    for (const rank of [0, 4, 5, PF_SK_MAX]) {
        for (const shield of [0, 900]) {
            gameActive = owl.visible = true;
            lives = .5;
            attempts = 2;
            shieldTime = shield;
            invulnerableTime = 0;
            PG.sk.cold = rank;
            routeEffects.start({swarm:6});
            for (let i=0; i<600 && gameActive; i++) routeEffects.tick(1);
            const protectedOwl = rank >= 5 || shield > 0;
            if (lives !== (protectedOwl ? .5 : 0) || gameActive !== protectedOwl ||
                attempts !== (protectedOwl ? 2 : 1)) throw Error('swarm ' + [rank,shield]);
            cases.push(['swarm',rank,shield]);
        }
    }
    routeEffects.reset();
    for (const before of [.5, 1, 1.5, 3]) {
        for (const energy of [1, 2, 30, 34.99, 35, 35.01, 40, 100]) {
            gameActive = owl.visible = true;
            attempts = 2;
            shieldTime = infiniteStaminaTime = 0;
            lives = before;
            stamina = energy;
            penalty(.4);
            const left = energy > 35 ? before : Math.max(0, before - 1);
            const reserve = energy > 35 ? energy - 35 : maxStamina;
            if (lives !== left || gameActive !== (left > 0) || attempts !== (left ? 2 : 1)
                || (left && Math.abs(stamina - reserve) > 1e-6))
                throw Error('star stamina ' + [before,energy,lives,stamina]);
            cases.push(['star stamina',before,energy]);
        }
    }
    routeEffects.reset();
    gameActive = owl.visible = true;
    attempts = 1;
    lives = .5;
    particles.length = 0;
    shieldTime = invulnerableTime = 0;
    handleHit('test', 'pipe');
    const feather = particles.find(pt => pt.isFeather);
    if (!feather || gameActive || attempts !== 0) throw Error('last attempt');
    if (particles.some(pt => pt.isStar) || particles.filter(pt => pt.isFeather).length !== 34
        || particles.some(pt => pt.isFeather && !pt.tone?.length)) throw Error('feather burst');
    const alpha = feather.alpha;
    dtMult = 1;
    update();
    if (!(feather.alpha < alpha) || attempts !== 0) throw Error('frozen feathers');
    cases.push(['last attempt feathers']);
    return cases.length;
};
