// Из корня проекта в одноразовом профиле после пропуска урока и закрытия целей.
// await page.evaluate(require('./tests/check-shazam-resume.cjs'))
module.exports = async function checkShazamResume() {
    const check = (v, message) => { if (!v) throw Error(message); };
    check(!gameActive && !tutorialSession && !BuboStorage.stopped && pfGet()?.tutorialSkipped &&
        !Object.keys(route.journal).length && !PG.xp && coinsGet() === 5 && !FlightAttempts.occupied().length, 'Нужен новый профиль');
    const rows = [];
    attempts = 10;
    function snap() {
        const medal = pfLoad('bubo_medals_v2', {});
        return {uid: collected.quiz?.uid, lives, stock: invCount('shazam'), active: SHZ.state, left: SHZ.left,
            flag: collected.points.afterShazam, bonus: FlightScore.result(collected).bonus,
            progress: medal.counts?.[23] || 0, awarded: !!medal.got?.[23]};
    }
    function pause() {
        holdFlight(true);
        document.getElementById('homeBtn').click();
        check(!gameActive && collected.rest, 'Нет сохранённого полёта');
    }
    function activate(active) {
        invSetCount('shazam', 1);
        invUse('shazam');
        check(SHZ.state === 'intro' && invCount('shazam') === 0, 'Нет старта ШАЗАМа');
        // Подводим время к границам, штатные запуск и окончание выполняет игра.
        dtMult = 1;
        SHZ.t = SHZ.INTRO;
        shazamUpdate();
        SHZ.left = active ? 6 : .5;
        shazamUpdate();
    }
    async function cross(hit) {
        // Одна настоящая труба. Контрольный удар — та же труба, верхний край ниже.
        const pipe = pipes[0], y = height * .42;
        items.length = 0;
        delete pipe.pickup;
        pipe.x = owl.x + owl.radius + 32;
        pipe.top = hit ? y + 15 : y - pipe.gap / 2;
        pipe.bottom = height - pipe.top - pipe.gap;
        owl.y = y;
        owl.vy = 0;
        // В WebKit после паузы замедлен старт. Ждём фактического прохода трубы.
        const end = performance.now() + 16000;
        while (!pipe.judged && performance.now() < end) {
            if (owl.y > y + 30 && owl.vy > 0) handleTap({});
            await new Promise(resolve => requestAnimationFrame(resolve));
        }
        const gate = {entered: !!pipe.entered, touched: !!pipe.touched, judged: !!pipe.judged};
        return {gate, after: snap()};
    }
    for (const mode of ['same', 'browse', 'another', 'active', 'hit', 'load', 'restart']) {
        const row = {mode};
        medals.reset();
        chooseCity(0, false, 'all');
        startOrResumeFlight('all', FlightAttempts.held(collected) ? collected : null);
        handleTap({});
        check(gameActive && !flightHeld, 'Нет полёта ' + mode);
        lives = 2.5;
        activate(mode === 'active');
        row.before = snap();
        pause();
        if (['browse','another','active','hit'].includes(mode)) {
            chooseCity(0, false, 'geo');
            if (mode === 'another') {
                startOrResumeFlight('geo');
                handleTap({});
                row.other = snap();
                pause();
            }
            chooseCity(0, false, 'all');
        }
        if (mode === 'load') check(StorageManager.saveLocal() && StorageManager.loadLocal(), 'Загрузка паузы');
        row.menu = snap();
        startOrResumeFlight('all', mode === 'restart' ? collected : null);
        row.preview = snap();
        handleTap({});
        row.resumed = snap();
        check(gameActive && !flightHeld, 'Нет продолжения ' + mode);
        Object.assign(row, await cross(mode === 'hit'));
        if (mode === 'browse') {
            // В одном туре медаль учитывает два выхода, а за один вид бонуса платят один раз.
            activate(false);
            pipes.length = 0;
            spawnInitialPipes();
            row.repeat = await cross(false);
        }
        rows.push(row);
        pause();
    }
    for (const r of rows) {
        const restart = r.mode === 'restart', hit = r.mode === 'hit', active = r.mode === 'active';
        const ok = (v, name) => check(v, r.mode + ' · ' + name);
        ok(r.before.flag === !active && r.menu.flag === !active, 'Ожидание проёма до старта');
        ok((r.before.uid !== r.resumed.uid) === restart, 'Идентификатор полёта');
        ok(r.preview.flag === (!restart && !active) && r.resumed.flag === r.preview.flag, 'Право на чистый проём');
        ok(r.resumed.lives === (restart ? 3 : 2.5) && r.resumed.stock === 0, 'Здоровье и запас');
        ok(r.resumed.active === (active ? 'active' : 'idle') && r.resumed.left === (active ? 5 : 0), 'Остаток эффекта');
        if (r.other) ok(!r.other.flag && r.other.lives === 3 && !r.other.progress, 'Другая тема');
        ok(r.gate.entered && r.gate.judged && r.gate.touched === hit, 'Проём пройден');
        ok(!r.after.flag && r.after.lives === r.resumed.lives - Number(hit), 'Здоровье после проёма');
        const expected = hit || restart ? 0 : 1;
        ok(r.after.bonus === 100 * expected && r.after.progress === expected && !r.after.awarded, 'Очки и медаль №23');
        if (r.repeat) {
            const a = r.repeat.after;
            ok(a.progress === 2 && a.awarded && a.bonus === 100, 'Второй зачёт без второй выплаты');
        }
    }
    return rows;
};
