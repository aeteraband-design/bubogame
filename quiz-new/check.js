// Из корня проекта: node quiz-new/check.js [тема ...]
// Всегда собираем весь банк. Фильтр ограничивает подробную проверку карточек и полёта.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');

const ROOT = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8').replace(/^\uFEFF/, '');
const run = (context, file) => vm.runInContext(read(file), context, {filename: file});
const KEYS = ['A', 'B', 'C', 'D'], LABELS = 'АБВГ';
const assets = new Set(['photos', 'new-question-images'].flatMap(dir =>
    fs.readdirSync(path.join(ROOT, dir)).map(file => dir + '/' + file)));
const BUILD = 'js/quiz-bank-build.js';
const filled = str => typeof str === 'string' && str.trim() !== '' && !str.includes('\uFFFD');
const clean = str => str.normalize('NFC').trim().replace(/\s+/g, ' ');
const sorted = items => [...items].sort();

// HTML задаёт состав загрузки. Выполнять можно только известные скрипты проекта.
function scripts(html) {
    return [...html.matchAll(/<script\b[^>]*?\bsrc\s*=\s*["']([^"']+)["'][^>]*>/gi)]
        .map(m => m[1].split(/[?#]/)[0]);
}
function connections(names) {
    const app = read('app.html').replace(/<!--[\s\S]*?-->/g, '');
    const templates = [...app.matchAll(/<template\b[^>]*\bid=["']qzSources["'][^>]*>([\s\S]*?)<\/template>/gi)];
    assert.equal(templates.length, 1, 'Нужен один шаблон qzSources');
    const lazy = scripts(templates[0][1]);
    const themes = names.map(name => 'quiz-new/' + name + '.js');
    assert.deepEqual(sorted(lazy), sorted([...themes, BUILD]), 'Состав qzSources не совпадает с QZ_COUNTS');
    assert.equal(lazy.at(-1), BUILD, 'Сборщик должен идти после тем');
    const direct = scripts(app.replace(templates[0][0], '')).map(f => path.posix.normalize(f));
    const review = scripts(read('quiz-new/review.html').replace(/<!--[\s\S]*?-->/g, ''))
        .map(f => path.posix.join('quiz-new', f));
    const bankFile = f => /(?:^|\/)(?:quiz-new\/[^/]+|quiz|quiz-bank(?:-build)?|photo-questions|brand-questions)\.js$/i.test(f);
    assert.deepEqual(direct.filter(bankFile), ['js/quiz.js', 'js/quiz-bank.js'], 'Повторное или устаревшее подключение в app.html');
    assert.deepEqual(review.filter(bankFile), ['js/quiz-bank.js', ...lazy], 'Состав банка в review.html отличается от игры');
    return lazy;
}

async function assemble() {
    const context = vm.createContext({window: new EventTarget(), Event, setInterval() {}, setTimeout, clearTimeout, DOMException});
    run(context, 'js/quiz.js');
    run(context, 'js/quiz-bank.js');
    const state = vm.runInContext('({QZ_COUNTS,QZ_TOTAL,QZ_THEMES,QZ_LEVELS,QZ_LETTERS,QZ_LABELS,QZ_BANK,QUIZ_QUESTIONS})', context);
    const {QZ_COUNTS: counts, QZ_BANK: bank, QUIZ_QUESTIONS: cards} = state;
    const names = Object.keys(counts);
    assert.ok(names.length && names.every(k => /^[a-z][a-z0-9_-]*$/.test(k) && k !== 'check' &&
        Number.isSafeInteger(counts[k]) && counts[k] > 0), 'Некорректный состав QZ_COUNTS');
    assert.deepEqual(sorted(state.QZ_THEMES.map(t => t.id)), sorted(['all', ...names]), 'Список тем меню');
    assert.deepEqual([...state.QZ_LEVELS].map(l => l.id), ['s', 'l', 'm', 'x'], 'Сложности банка');
    assert.deepEqual([...state.QZ_LETTERS], KEYS, 'Внутренние ключи ответов');
    assert.equal(state.QZ_LABELS, LABELS, 'Видимые метки должны быть кириллическими');
    const sources = connections(names);
    const requested = process.argv.slice(2);
    for (const name of requested) assert.ok(names.includes(name), 'Неизвестная тема ' + name);
    const selected = new Set(requested.length ? requested : names);

    // Исполняем настоящий qzLoadBank без браузера. Вместо сети читаем разрешённые локальные файлы.
    const loaded = new Set();
    let current;
    const register = context.QZ_SET;
    context.QZ_SET = (key, rows) => {
        assert.equal('quiz-new/' + key + '.js', current, 'Файл зарегистрировал чужую тему');
        assert.ok(!Object.hasOwn(bank, key), 'Повтор QZ_SET для ' + key);
        assert.ok(Array.isArray(rows) && rows.length === counts[key], 'Неверное количество карточек в ' + key);
        register(key, rows);
    };
    context.document = {
        querySelector(selector) {
            assert.equal(selector, '#qzSources');
            return {content: {querySelectorAll: () => sources.map(src => ({getAttribute: () => src}))}};
        },
        createElement: () => ({remove() {}}),
        head: {appendChild(script) {
            current = script.src;
            assert.ok(sources.includes(current) && !loaded.has(current), 'Лишняя загрузка ' + current);
            loaded.add(current);
            run(context, current);
            script.onload();
        }}
    };
    const notifications = [];
    context.window.addEventListener('quizbankready', () => notifications.push(cards.length));
    await Promise.all([context.qzLoadBank(), context.qzLoadBank()]);
    await context.qzLoadBank();
    assert.deepEqual(notifications, [state.QZ_TOTAL], 'Одна готовая сборка для всех запросов');
    assert.equal(loaded.size, sources.length, 'Загружены не все темы');
    assert.equal(cards.length, Object.values(counts).reduce((a,b) => a+b, 0), 'Неполная сборка');
    assert.equal(cards.length, state.QZ_TOTAL, 'Общее количество карточек');
    assert.ok(vm.runInContext('qzBankReady', context) && !Object.keys(bank).length, 'Сборка не завершена');
    return {context, cards, counts, selected};
}

// Резервируем по одной карточке в изолированном состоянии, не трогаем настоящие сохранения.
function flightCheck() {
    const sandbox = vm.createContext({
        QUIZ_QUESTIONS: [], qzBankReady: true, quizSeen: () => [], quizMarkSeen() {},
        FlightRing: {config: {}, practice: () => true}, cityRng: () => () => 0,
        collected: {points: {coins: 0, xp: 0}}, pfSaveProg() {}, pfStore() {}, PS_KEY: '', PS: {},
        selectedTopic: () => sandbox.QUIZ_QUESTIONS[0].theme, qzLevel: () => ({coins: 0}),
        route: {}, AnswerLog: {changed() {}}, StorageManager: {saveLocal: () => true},
        BuboStorage: {transaction: action => action()}
    });
    run(sandbox, 'js/flight-questions.js');
    const flight = vm.runInContext('FlightQuestions', sandbox);
    return q => {
        sandbox.QUIZ_QUESTIONS[0] = q;
        sandbox.route.journal = Object.create(null);
        const event = {key: 'check', seed: 1, lvl: q.lvl};
        const state = {queue: [event], practice: true, answers: [], asked: 0, right: 0, coins: 0, xp: 0};
        flight.reserve(state, event);
        assert.equal(event.id, q.id);
        assert.equal(event.actual, q.lvl);
        assert.deepEqual(sorted(event.order), KEYS, 'Перестановка ключей');
        if (q.fixedOrder) assert.equal(event.order, 'ABCD', 'Варианты схемы перемешаны');
        flight.show(event, 1000, 400);
        assert.equal(event.open, 1400, 'Заставка включена во время чтения');
        assert.equal(event.ready - event.open, 1000 * q.readSeconds, 'Время чтения');
        assert.equal(event.deadline - event.ready, 1000 * q.timerSeconds, 'Время ответа');
        const index = event.order.indexOf(q.correct);
        assert.equal(flight.decide(state, event, index, event.ready - 1), false, 'Ответ принят во время чтения');
        assert.equal(flight.decide(state, event, index, event.ready), true, 'Ответ отклонён после чтения');
        assert.ok(event.result.ok && event.result.chosen === q.correct, 'Искажён ключ выбранного ответа');
    };
}

function checkVisual(q, meta, answers) {
    const file = meta.photoSrc || meta.photo || undefined;
    assert.equal(q.photo?.src, file, 'Ресурс и метаданные не совпадают');
    if (!q.photo) {
        assert.ok(!q.anagramRows && !meta.visualOrderLabels && !meta.override, 'Отсутствует изображение');
        return;
    }
    const photo = q.photo;
    assert.match(file, /^(?:photos|new-question-images)\/[a-zA-Z0-9._-]+\.(?:webp|svg|jpe?g|png)$/);
    assert.ok(assets.has(file), 'Имя файла с учётом регистра ' + file);
    const contents = fs.readFileSync(path.join(ROOT, file));
    assert.ok(contents.length, 'Пустой файл ' + file);
    for (const hash of [meta.photoSha256, meta.photoCropSha256].filter(Boolean)) {
        assert.equal(createHash('sha256').update(contents).digest('hex'), hash, 'SHA-256 ' + file);
    }
    assert.equal(photo.number, q.number);
    assert.equal(photo.code, String(q.number));
    assert.ok(['blur','white','black','dark','anagram'].includes(photo.fit), 'Неизвестная подложка');
    if (meta.photoBackdrop && !q.anagramRows) assert.equal(photo.fit, meta.photoBackdrop, 'Подложка из метаданных');
    if (meta.override) assert.equal(meta.override.src, file, 'Путь замены');
    const credit = meta.override || meta.credit;
    assert.ok(filled(meta.photoAuthor || credit?.author) && filled(meta.photoLicense || credit?.license), 'Нет атрибуции');
    assert.equal(!!q.anagramRows, photo.fit === 'anagram', 'Подложка анаграммы');
    if (q.anagramRows) {
        assert.ok(Array.isArray(q.anagramRows) && q.anagramRows.length > 0 &&
            q.anagramRows.every(s => typeof s === 'string' && /^[А-ЯЁ]+$/.test(s)), 'Строки анаграммы');
    }
    if (photo.collage || meta.visualOrderLabels) {
        assert.equal(meta.visualOrderLabels, LABELS, 'Метки коллажа');
        assert.equal(meta.frameProvenance.map(f => f.label).join(''), LABELS, 'Порядок кадров');
        assert.ok(photo.collage && q.fixedOrder, 'Перемешивание коллажа');
    }
    // Метки на схемах бывают неполными, например «Только А» и «Только Б».
    const letter = /^(?:Только )?[А-ЯЁA-D]$|^[АБВГ] (?:и|—) /u;
    if (answers.filter(s => letter.test(s)).length >= 2 || answers.every(s => s.includes('→'))) {
        assert.equal(q.fixedOrder, true, 'Зависимые от рисунка варианты нельзя перемешивать');
        assert.ok(!answers.some(s => /(?:^|\s)[A-D](?:\s|$)/.test(s)), 'Латинская метка на схеме');
    }
    if (answers.every(s => LABELS.includes(s))) assert.equal(answers.join(''), LABELS, 'Неверный порядок АБВГ');
    for (const s of answers) if (/^[АБВГ](?: → [АБВГ]){3}$/.test(s)) {
        assert.equal(sorted(s.split(' → ')).join(''), LABELS, 'Повторённая метка кадра');
    }
}

async function main() {
    const {context, cards, counts, selected} = await assemble();
    const meta = JSON.parse(read('quiz-new/sources.json'));
    assert.equal(Object.keys(meta).length, cards.length, 'Размер sources.json');
    const play = flightCheck(), ids = new Set(), stems = new Set(), errors = [];
    const totals = new Map([...selected].map(key => [key, {count:0, photos:0, fixed:0, anagrams:0}]));
    let previous = 0;
    for (const q of cards) {
        try {
            assert.ok(context.qzValidId(q.id) && context.qzId(String(q.id)) === q.id && !ids.has(q.id), 'ID или его дубль');
            assert.ok(Number.isSafeInteger(q.number) && q.number > previous, 'Повтор или нарушение порядка номера');
            ids.add(q.id); previous = q.number;
            const source = meta[q.id];
            assert.ok(source && ['id','theme','number','origin'].every(k => source[k] === q[k]), 'Метаданные по ID');
            assert.ok(filled(q.question) && filled(q.why), 'Пустой вопрос или пояснение');
            const stem = JSON.stringify([clean(q.question), q.photo?.src]);
            assert.ok(!stems.has(stem), 'Повтор вопроса с тем же изображением');
            stems.add(stem);
            if (!selected.has(q.theme)) continue;
            const total = totals.get(q.theme);
            assert.equal(q.origin, typeof q.id === 'number' ? 'old' : 'new', 'Тип исходного ID');
            if (q.origin === 'new') assert.ok(filled(source.source), 'Источника нет в sources.json');
            assert.ok(['s','l','m','x'].includes(q.lvl), 'Сложность');
            assert.ok([5,10].includes(q.readSeconds) && [10,15,20,25,30].includes(q.timerSeconds), 'Длительности');
            assert.deepEqual(Object.keys(q.options), KEYS, 'Ключи вариантов');
            const answers = KEYS.map(k => q.options[k]);
            assert.ok(KEYS.includes(q.correct) && answers.every(filled), 'Ключ правильного ответа или пустой вариант');
            assert.equal(new Set(answers.map(s => clean(s).toLowerCase())).size, 4, 'Повтор варианта');
            if ('fixedOrder' in q) assert.equal(typeof q.fixedOrder, 'boolean', 'Тип fixedOrder');
            checkVisual(q, source, answers);
            play(q);
            total.count++;
            if (q.photo) total.photos++;
            if (q.fixedOrder) total.fixed++;
            if (q.anagramRows) total.anagrams++;
        } catch (e) {
            errors.push(q.theme + ' №' + q.number + ' (' + q.id + ') — ' + e.message);
        }
    }
    if (errors.length) throw Error('Ошибок в карточках ' + errors.length + '\n' + errors.slice(0, 20).join('\n'));
    for (const [name, t] of totals) {
        assert.equal(t.count, counts[name], name);
        console.log('✓ ' + name + ' · ' + t.count + ' карточек, с изображением ' + t.photos +
            ', анаграмм ' + t.anagrams + ', фиксированный порядок ' + t.fixed);
    }
    const sum = key => [...totals.values()].reduce((n, t) => n + t[key], 0);
    console.log('Сборка · ' + cards.length + ' карточек, ' + ids.size + ' уникальных ID. Проверено тем ' + selected.size +
        ', карточек ' + sum('count') + ', с изображением ' + sum('photos') + ', анаграмм ' + sum('anagrams') + ', фиксированных ' + sum('fixed'));
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
