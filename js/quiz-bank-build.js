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
