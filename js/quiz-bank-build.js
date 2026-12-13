// ===== СБОРКА БАЗЫ ВОПРОСОВ: подключается после всех файлов quiz-bank*.js =====
// ---------- сборка общей базы ----------
function qzHash(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return 100000 + (Math.abs(h) % 899999999); }
(function () {
    const seenIds = new Set();
    Object.keys(QZ_BANK).forEach((t) => {
        QZ_BANK[t].forEach((r) => {
            const [lv, q, A, B, C, D, why, savedId] = r;
            // Сохраняем историю и коллекцию при редактировании текста.
            const id = savedId ?? qzHash(t + '|' + q);
            if (seenIds.has(id)) return;   // одинаковый вопрос дважды не добавляем
            seenIds.add(id);
            QUIZ_QUESTIONS.push({ id, theme: t, lvl: lv, question: q, options: {A, B, C, D}, correct: 'A', why });
        });
        delete QZ_BANK[t]; // После сборки исходные строки больше не нужны.
    });
})();

// ---------- старые вопросы (из quiz.js): раскладываем по темам и уровням; повторы с новой базой убираем ----------
(function () {
    const MAP = { 'Еда': 'food', 'Кино': 'kino', 'Сериалы': 'series', 'Игры': 'games', 'Музыка': 'music', 'Мультики': 'cartoons', 'История': 'history',
        'Литература': 'lit', 'Слова': 'lit', 'Искусство': 'art', 'География': 'geo', 'Наука': 'nature', 'Обо всём': 'misc' };
    const DROP = [101, 116, 131, 135, 136, 139];   // такие же вопросы есть в новой базе
    for (let i = QUIZ_QUESTIONS.length - 1; i >= 0; i--) if (DROP.indexOf(QUIZ_QUESTIONS[i].id) >= 0) QUIZ_QUESTIONS.splice(i, 1);
    QUIZ_QUESTIONS.forEach((q) => {
        if (q.theme) return;
        q.theme = q.id === 170 || q.id === 115 ? 'space' : q.id === 113 ? 'chem' : q.id === 114 ? 'geo' : (MAP[q.cat] || 'misc');
        q.lvl = q.diff === 'e' ? 's' : q.diff === 'h' ? 'm' : 'l';   // старые diff: лёгкий → суперлайт, средний → лайт, сложный → средне
    });
    // темы, переписанные заново (QZ_SET), старых вопросов из quiz.js не берут; «разное» тоже убираем
    for (let i = QUIZ_QUESTIONS.length - 1; i >= 0; i--) { const q = QUIZ_QUESTIONS[i]; if (q.cat && (QZ_NEWSET[q.theme] || q.theme === 'misc')) QUIZ_QUESTIONS.splice(i, 1); }
})();
