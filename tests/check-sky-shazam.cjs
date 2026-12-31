// Запуск в одноразовом профиле после пропуска урока и закрытия целей.
// await page.evaluate(require('./tests/check-sky-shazam.cjs'))
// Подводим счётчик к порогу. Проверяем кадр открытия и переход до брони.
// Запуск физики, зарядка и таймер ШАЗАМа настоящие. Ответы не начисляем.
module.exports = function checkSkyShazam() {
    function check(ok, text) { if (!ok) throw Error(text); }
    check(!gameActive && !tutorialSession && !FlightAttempts.occupied().length &&
        pfGet()?.tutorialSkipped && !PG.xp && !BuboStorage.stopped, 'Нужен новый профиль');
    startOrResumeFlight(selectedTopic());
    handleTap({keyboard:true});
    const s = FlightRing.state(), rows = [];
    check(gameActive && FlightAttempts.held(collected), 'Нет полёта');
    pipes.length = items.length = 0;
    dtMult = 1;
    for (const leg of [...SkyFlight.legs(),3]) {
        delete s.sky;
        s.skyDone = leg===3 ? SkyFlight.roadMask() : leg===4 ? 3 : leg-1;
        collected.question = collected.points.peak = SkyFlight.goal(leg);
        for (let i=0; i<800 && s.sky?.phase!=='ready'; i++) SkyFlight.transition();
        check(s.sky?.leg===leg && s.sky.phase==='ready' && SkyFlight.tap(), 'Нет входа в небо ' + leg);
        const base = structuredClone(s.sky);
        const target = leg===3 ? 24 : 30;
        for (const mode of ['intro','peak','fade','last','saved','normal']) {
            const k = s.sky = structuredClone(base);
            items.length = 0;
            shazamReset();
            speedBoostTime = 0;
            if (mode==='normal') {
                speedBoostTime = 180;
                gameSpeedT = 0;
                gameSpeedFactor = 1;
            } else {
                shazamStart();
                if (mode!=='intro') {
                    SHZ.t = SHZ.INTRO;
                    shazamUpdate();
                    SHZ.left = mode==='fade' ? 120 : 720;
                }
            }
            k.elapsed = mode==='last' ? 59.995 : 12;
            k.total = k.collected = target;
            if (mode==='saved') { k.chargedAt=10; k.collected++; k.total++; }
            const label = leg+' '+mode;
            SkyFlight.advance(k);
            rows.push({leg,mode,phase:k.phase,elapsed:k.elapsed});
            if (mode==='normal') {
                check(k.phase==='fly' && k.chargedAt!=null, 'Обычный разгон изменился');
                continue;
            }
            check(k.phase==='unlock' && !s.queue.length, 'Нет немедленного открытия ' + label);
            if (mode==='last') check(k.elapsed===60, 'Не достигли 0:00');
            const left = SHZ.left, t = SHZ.t, time = k.elapsed;
            for (let i=0; i<72 && k.phase==='unlock'; i++) update();
            check(k.phase==='question' && FlightQuiz.stopDue(s) && s.queue.length===1 &&
                s.queue[0].sky===leg, 'Количество или тип вопросов ' + label);
            check(SHZ.left===left && SHZ.t===t && k.elapsed===time, 'Потеря времени ' + label);
            s.queue.length = 0;
            if (leg===3) s.blitzAsked = 1;
            SkyFlight.afterCard(s);
            check(k.opened===1 && k.collected===Number(mode==='saved'), 'Списание знаков ' + label);
            check(k.phase===(mode==='last' && leg!==3 ? 'down' : 'fly'), 'Неверный возврат ' + label);
            s.blitzAsked = 0;
        }
        speedBoostTime = 0;
        items.length = 0;
    }
    return rows;
};
