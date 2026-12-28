// page.evaluate(require('./tests/check-bird-contacts.cjs')) после пропуска урока в чистом профиле.
// Ставим взлетевшую птицу перед совой. Движение, контакт, урон и сохранение выполняет игра.
module.exports = function checkBirdContacts() {
    const results = [];
    for (const city of [3, 4]) {
        const toucan = city === 4, loss = toucan ? 1 : .5;
        returnToHome();
        route.unlocked = 5;
        chooseCity(city, false, 'all');
        topicFlight().goalsSeen = true;
        startOrResumeFlight(selectedTopic());
        handleTap({});
        if (!gameActive || flightHeld || route.current !== city) throw Error('Не удалось начать полёт');

        for (const mode of ['bare', 'shield', 'last']) {
            const shield = mode === 'shield', last = mode === 'last';
            const check = (ok, message) => {
                if (!ok) throw Error((toucan ? 'Тукан' : 'Лесная птица') + ' / ' + mode + ' · ' + message);
            };
            pipes.length = items.length = particles.length = shieldTouches.length = 0;
            pipeDistanceTracker = -400;
            clearAllBuffs();
            owl.x = getOwlStartX();
            owl.y = height * .44;
            owl.vy = -1;
            attempts = 2;
            lives = mode === 'bare' ? 3 : loss;
            if (shield) {
                invAdd('shield');
                invUse('shield');
                check(shieldTime > 0, 'Щит не включился');
            }
            const birds = toucan ? encounters.buboSnapshot().flyers : routeGates.buboSnapshot().flying;
            const x = owl.x + 31, y = owl.y + 17;
            birds.push(toucan ? {x, y, scale:1, side:-1, phase:2, age:4, crest:false, sing:0, call:'echo'} :
                {x, y, start:frame, dir:-1, size:.73, tint:1, phase:1.04, speed:178, arc:0, perch:1, lift:62});
            const rewards = () => JSON.stringify([score, collected.question, coinsGet(), PG.xp, invGet(), rouletteSpins]);
            const before = lives, prizes = rewards(), lost = PS.att;
            check(StorageManager.saveLocal(), 'Не удалось сохранить начальное состояние');

            let contact = 0, hits = 0;
            // После касания ждём дольше защиты от повторного урона.
            for (let tick = 1; tick <= 100 && gameActive; tick++) {
                if (tick % 39 === 20) handleTap({});
                const previous = lives;
                dtMult = 1;
                update();
                if (lives < previous) hits++;
                if (!birds.length && !contact) {
                    contact = tick;
                    check(particles.some(p => p.isFeather), 'Нет разлёта перьев на шаге ' + tick);
                    check(shieldTouches.some(t => t.p > 0) === shield, 'Неверная реакция щита');
                }
            }
            check(contact && !birds.length, 'Птица не исчезла после касания');
            check(hits === (shield ? 0 : 1) && lives === before - (shield ? 0 : loss), 'Неверный урон');
            check(gameActive === !last && attempts === (last ? 1 : 2) && PS.att - lost === +last, 'Ошибка списания попытки');
            const saved = JSON.parse(BuboStorage.getItem(StorageManager.LOCAL_KEY));
            check(saved.attempts === attempts, 'Число попыток в сохранении не совпало');
            check(rewards() === prizes && !items.length, 'Лишняя награда или предмет');
            results.push({city, mode, contact, hits, before, lives, attempts});
        }
    }
    return results;
};
