// Через page.evaluate на одноразовом профиле после пропуска обучения.
// Для каждого участка восстанавливаем именно состояние игры, без подмены столкновений.
module.exports = function checkMapContacts() {
    const check = (v, message) => { if (!v) throw Error(message); };
    const results = [];
    // Три разные темы, чтобы не попасть в подтверждение перезапуска на другой карте.
    attempts++; paidAttempts++;
    function start(city, topic) {
        returnToHome();
        route.unlocked = 5;
        chooseCity(city, false, topic);
        topicFlight().goalsSeen = true;
        startOrResumeFlight(selectedTopic());
        check(FlightAttempts.held(collected) && !document.querySelector('dialog[open]') &&
            document.getElementById('startScreen').classList.contains('hidden'), 'Полёт не начат на карте ' + city);
        handleTap({});
        check(gameActive && route.current === city && !flightHeld, 'Не удалось начать полёт');
        pipes.length = items.length = 0;
        clearAllBuffs();
        routeEffects.reset();
        owl.x = getOwlStartX();
        owl.y = height * .52;
        lives = 4;
        camZoom = 1;
    }

    // В зависимости от момента включения ШАЗАМа отстающие пчёлы хранятся
    // либо у улья на карте, либо в эффекте уже начавшегося роя.
    start(3, 'all');
    const tree = {x: owl.x + 240, width: 86};
    pipes.push(tree);
    const swarm = () => Array.from({length: 6}, (_, i) => routeEffects.pursuer(owl.x-20, owl.y, i));
    for (const step of [1, 3]) {
        forestLife.buboRestore({...forestLife.buboSnapshot(), chase: swarm()});
        routeEffects.buboRestore({...routeEffects.buboSnapshot(), fleeing: swarm(), escapeFrame: 0});
        const tails = () => [forestLife.buboSnapshot().chase.length, routeEffects.buboSnapshot().fleeing.length];
        tree.x = owl.x + 240;
        for (let t = step; t <= 192; t += step) {
            tree.x -= 4 * step;
            forestLife.tick(0, step);
            routeEffects.tick(step);
            if (t === 60) check(tails().every(n => n === 6), 'След исчез у следующего ствола');
            if (t === 150) check(tails()[0] > 0 && tails()[0] < 6, 'Пчёлы не отстают по одной');
        }
        check(tails().every(n => !n) && lives === 4, 'После завершения погони остались пчёлы или урон');
        results.push({step, tails: tails()});
    }

    // Два прежних действия злой обезьянки. Контакт проверяет сама игра.
    start(4, 'geo');
    for (const kind of ['quiet', 'take', 'toss']) {
        for (const catchIt of kind === 'quiet' ? [true] : [false, true]) {
            const active = kind !== 'quiet', cy = height * .48, gap = 219, speed = 2.24;
            const life = {monkey:true, action:active, grumpy:active, phase:kind === 'toss' ? .19 : .05, side:1, warnChecked:true};
            const pipe = {x:owl.x + 282 - 43, width:86, top:cy-gap/2, bottom:height-cy-gap/2, gap, life, lifeCity:4, artVariant:0};
            items.length = pipes.length = currentCompressionFactor = currentDifficultySqueeze = invulnerableTime = shieldTime = 0;
            collected.question = 16;
            stamina = 74;
            owl.y = cy + (kind === 'take' ? (catchIt ? -50 : 38) : kind === 'toss' ? (catchIt ? 38 : -57) : 0);
            pipes.push(pipe);
            spawnPipeItem(pipe, 'question', false, true);
            const it = pipe.pickup;
            it.floatOffset = 0;
            check(JungleHands.plan(pipe) === active, 'Ошибка выбора действия обезьянки');
            for (let i=0; i<175; i++) {
                dtMult = 1;
                frame++;
                pipe.x -= speed;
                routeFauna.tick(speed, 0, 1);
                updateFlightItems(speed, 0);
                if (kind === 'quiet' && i === 57) {
                    const original = drawToken;
                    let exact = false;
                    try {
                        drawToken = item => {
                            if (item.type === 'question') exact = item.x === it.x && item.y === it.y && !item.holdingSide;
                            return original(item);
                        };
                        draw();
                    } finally { drawToken = original; }
                    check(exact, 'Мирная обезьянка сдвинула рисунок знака');
                }
            }
            if (kind === 'take') check(!!life.grab.stolen === !catchIt, 'Ошибка при перехвате из лапы');
            if (kind === 'toss') check(life.grab.released && life.grab.bounces > 0, 'Нет броска с отскоком');
            check(!!it.collected === catchIt && !!it.missed !== catchIt, 'Не совпал результат подбора');
            check(collected.question === 16 + Number(catchIt) && lives === 4, 'Неверное начисление или урон');
            results.push({kind, catchIt, signs:collected.question});
        }
    }

    start(2, 'kino');
    function north(ice, shield, step) {
        NorthShots.reset();
        particles.length = pipes.length = 0;
        shieldTime = shield ? 300 : 0;
        invulnerableTime = currentDifficultySqueeze = currentCompressionFactor = 0;
        lives = 4;
        const top = owl.y - 42, gap = 219, speed = 3.25;
        const pipe = {x: width*.86 - 43, width: 86, top, gap, bottom: height-top-gap, artVariant: 0, life: {}};
        if (ice) pipes.push(pipe);
        visitorArt.buboRestore({lakeTime: 5.499, lakeIndex: 2, firstShelf: 0,
            lakeScene: {role: 'tipsy', kind: 'bottle', near: true, shape: 2, dir: -1, armed: true, feint: false}});
        visitorArt.tickLake(1, speed);
        check(NorthShots.incoming, 'Пингвин не бросил бутылку');
        for (let t = 0; t < 84; t += step) {
            pipe.x -= speed * step;
            NorthShots.tick(step, speed);
        }
        const glass = particles.filter(p => p.kind === 'glass').length;
        check(!NorthShots.incoming && lives === (ice || shield ? 4 : 3), 'Неверный урон от бутылки');
        if (ice) check(glass === 8, 'Бутылка должна разбиться о лёд ровно один раз');
        results.push({ice, shield, step, lives, glass});
    }
    north(true, false, 1);
    north(true, false, 6);
    north(false, true, 1);
    north(false, false, 1);
    return results;
};
