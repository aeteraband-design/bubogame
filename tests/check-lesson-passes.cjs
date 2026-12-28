// В одноразовом профиле открыть урок с шага practice либо narrow и tutorialHitExplained=true.
// После трёх секунд чтения выполнить frame.evaluate(require('./tests/check-lesson-passes.cjs')).
module.exports = function checkLessonPasses() {
    const lesson = tutorialSession?.lesson, step = tutorialSession?.step;
    const overlay = document.getElementById('tutorialOverlay');
    const status = () => document.getElementById('tutorialProgress').getAttribute('aria-valuetext');
    const check = (v, msg) => { if (!v) throw Error(step + ' · ' + msg + ' · ' + status()); };
    check(lesson && tutorialSession.hitExplained && ['practice', 'narrow'].includes(step), 'Нужна контрольная точка урока');
    handleTap({keyboard:true});
    check(gameActive && !lesson.paused && !waitingFirstTap, 'Не удалось стартовать');
    const rows = [];
    function pass(name, hit, protection, series, next = step) {
        pipes.length = items.length = pipeDistanceTracker = 0;
        spawnPipe(owl.x + 35);
        const p = pipes[0], hp = lives;
        invulnerableTime = protection ? 130 : 0;
        // Верхний край радиуса на пол-единицы за линией проёма, но тело совы ещё внутри.
        // Для удара переносим траекторию на нижнюю кромку. Столкновение считает игра.
        const y = p.top + (hit ? p.gap - 5 : owl.radius - .5);
        for (let i = 0; i < 100 && !p.tutorialTag.counted; i++) {
            owl.y = y;
            owl.vy = -owl.gravity;
            dtMult = 1;
            update();
            advanceSceneMotion();
            lesson.afterFrame();
        }
        check(p.tutorialTag.entered && p.tutorialTag.counted, name + ' · проход не завершён');
        check(!!p.tutorialTouched === hit, name + ' · касание');
        check(lives === hp - Number(hit && !protection), name + ' · урон');
        check(overlay.dataset.step === next, name + ' · следующий шаг');
        if (series != null) check(status().endsWith(series), name + ' · серия');
        rows.push({name, gap:p.gap, hit, protection, hp, lives, progress:status()});
    }
    if (step === 'practice') {
        pass('Край', false, false, '1 из 2');
        pass('Второй проход', false, true, '0 из 3', 'narrow');
    } else {
        pass('Край', false, false, '1 из 3');
        pass('Удар', true, false, '0 из 3');
        pass('Край с защитой', false, true, '1 из 3');
        pass('Удар с защитой', true, true, '0 из 3');
        pass('Первый', false, false, '1 из 3');
        pass('Второй', false, false, '2 из 3');
        pass('Третий', false, false, null, 'blitz');
    }
    return rows;
};
