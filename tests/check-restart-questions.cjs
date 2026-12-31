// Чистый локальный профиль после пропуска обучения. Увеличиваем запас только в этой пробе.
// await page.evaluate(require('./tests/check-restart-questions.cjs'))
module.exports = async function checkRestartQuestions() {
    const bank = FlightQuestions, seats = FlightAttempts, passed = [];
    function check(ok, label) { if (!ok) throw Error(label); passed.push(label); }
    check(!gameActive && !tutorialSession && !BuboStorage.stopped && pfGet()?.tutorialSkipped &&
        !Object.keys(route.journal).length && !quizSeen().length && !PG.xp && coinsGet() === 5, 'Нужен новый профиль');
    await qzLoadBank();
    chooseCity(0, false, 'geo');
    attempts = 5;
    check(seats.start(), 'Начали полёт');
    const cards = bank.eligible();
    const available = id => ['geo','all'].every(topic => bank.eligible(topic).some(q => q.id === id));
    function next(q) {
        const s = FlightRing.state();
        const ev = {key:s.uid+'/q'+(++s.serial), tour:1, lvl:q.lvl, seed:42, sky:1};
        s.queue.push(ev);
        const others = new Set(cards.filter(it => it !== q).map(it => it.id));
        check(bank.reserve(s, ev, others).id === q.id, 'Вопрос выбран из банка ' + q.id);
        return ev;
    }
    const a = cards.find(q => typeof q.id === 'number');
    const b = cards.find(q => typeof q.id === 'string');
    for (const q of [a,b]) {
        const card = next(q);
        bank.show(card);
        const due = card.deadline, count = attempts;
        check(!available(q.id) && quizSeen().includes(q.id), 'Открытый ID закрыт для обеих тем');
        check(StorageManager.loadLocal() && collected.quiz.queue[0].deadline === due &&
            collected.quiz.queue[0].key === card.key, 'Возвращён тот же вопрос с прежним сроком');
        quizReleaseUnanswered(q.id, 'other');
        check(!available(q.id) && quizSeen().includes(q.id), 'Другая запись защищена');
        AttemptDialog.again();
        document.querySelector('.attempt-dialog[open] .gd-close').click();
        check(!available(q.id) && attempts === count && collected.quiz.queue[0].deadline === due,
            'Отмена не снимает бронь');
        check(seats.start(collected) && attempts === count-1 && StorageManager.loadLocal(),
            'Один подтверждённый перезапуск');
        check(!route.journal[q.id] && !quizSeen().includes(q.id) && available(q.id) &&
            !qzCollectionData().seen.has(q.id), 'Вопрос вернулся в тему и в «Обо всём» ' + q.id);
    }
    const played = next(a);
    bank.show(played);
    check(bank.decide(collected.quiz, played, -1, played.deadline) && played.result.timeout, 'Тайм-аут записан');
    check(seats.start(collected) && StorageManager.loadLocal() &&
        route.journal[a.id]?.result?.timeout && quizSeen().includes(a.id) && !available(a.id) &&
        qzCollectionData().seen.has(a.id), 'Готовый результат и история сохранены');
    check(coinsGet() === 5 && !PG.xp && !pfTodayXp().losses, 'Перезапуски не дают монет, опыта и ранних поражений');
    // Старое состояние после отказа. Нет пары, которая ждёт ответ, зато остался ID.
    route.journal[b.id] = {key:'old/1/q1', shown:10, topic:'geo', theme:'geo'};
    quizMarkSeen(b.id);
    check(StorageManager.saveLocal() && StorageManager.loadLocal() && available(b.id) &&
        !quizSeen().includes(b.id) && !route.journal[b.id] && !available(a.id),
        'Освобождён только брошенный вопрос старой версии');
    return passed;
};
