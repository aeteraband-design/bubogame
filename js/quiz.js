// ===== ВОПРОСЫ ДНЯ =====
// Кнопка в главном меню (под рулеткой). Два подхода в день. Перед ответом 5 с на чтение, 10–25 с на ответ
// (таймер — кольцо справа). За верный ответ — монеты по сложности (QZ_LEVELS в quiz-bank.js). Монеты тратятся в лавке (shop.js).
// Выйти можно в любой момент между вопросами; закрыли окно посреди вопроса — он засчитывается как неотвеченный.
// Вопросы не повторяются, пока не пройдена вся база; порядок вариантов перемешивается. Админка, «Вопросы»: список, сброс показанных и дня.

// ---------- база вопросов: добавлять по этому же шаблону (diff: 'e' — лёгкий, 'm' — средний, 'h' — сложный; без diff — по списку ниже) ----------
const QUIZ_QUESTIONS = [
    { id: 101, cat: 'Еда', question: 'Какая специя считается самой дорогой в мире по весу?', options: { A: 'Ваниль', B: 'Шафран', C: 'Кардамон', D: 'Мускатный орех' }, correct: 'B' },
    { id: 102, cat: 'Еда', question: 'Из какой страны родом блюдо пад-тай?', options: { A: 'Вьетнам', B: 'Китай', C: 'Таиланд', D: 'Малайзия' }, correct: 'C' },
    { id: 103, cat: 'Кино', question: 'Кто снял фильм «Начало» (Inception)?', options: { A: 'Кристофер Нолан', B: 'Дэвид Финчер', C: 'Дени Вильнёв', D: 'Ридли Скотт' }, correct: 'A' },
    { id: 104, cat: 'Кино', question: 'За какой фильм Леонардо Ди Каприо получил «Оскар» за лучшую мужскую роль?', options: { A: '«Титаник»', B: '«Волк с Уолл-стрит»', C: '«Выживший»', D: '«Остров проклятых»' }, correct: 'C' },
    { id: 105, cat: 'Сериалы', question: 'Как зовут учителя химии, ставшего наркобароном в «Во все тяжкие»?', options: { A: 'Джесси Пинкман', B: 'Уолтер Уайт', C: 'Сол Гудман', D: 'Хэнк Шрейдер' }, correct: 'B' },
    { id: 106, cat: 'Сериалы', question: 'Какой дом сидит на Железном троне в начале «Игры престолов»?', options: { A: 'Старки', B: 'Ланнистеры', C: 'Баратеоны', D: 'Таргариены' }, correct: 'C' },
    { id: 107, cat: 'Игры', question: 'Какая студия создала серию игр «Ведьмак»?', options: { A: 'Ubisoft', B: 'CD Projekt Red', C: 'BioWare', D: 'Bethesda' }, correct: 'B' },
    { id: 108, cat: 'Игры', question: 'Как называется вымышленный штат, где происходит действие GTA V?', options: { A: 'Сан-Андреас', B: 'Вайс-Сити', C: 'Либерти-Сити', D: 'Лос-Сантос' }, correct: 'A' },
    { id: 109, cat: 'Музыка', question: 'Какая группа выпустила альбом «The Dark Side of the Moon»?', options: { A: 'The Beatles', B: 'Led Zeppelin', C: 'Pink Floyd', D: 'Queen' }, correct: 'C' },
    { id: 110, cat: 'Музыка', question: 'Сколько симфоний написал Бетховен?', options: { A: '5', B: '7', C: '9', D: '12' }, correct: 'C' },
    { id: 111, cat: 'Мультики', question: 'Какая студия создала мультфильм «Унесённые призраками»?', options: { A: 'Pixar', B: 'Studio Ghibli', C: 'DreamWorks', D: 'Toei Animation' }, correct: 'B' },
    { id: 112, cat: 'Мультики', question: 'Как зовут льва-злодея из «Короля Льва»?', options: { A: 'Шрам', B: 'Муфаса', C: 'Пумба', D: 'Рафики' }, correct: 'A' },
    { id: 113, cat: 'Обо всём', question: 'Какой химический элемент обозначается символом Au?', options: { A: 'Серебро', B: 'Аргон', C: 'Золото', D: 'Алюминий' }, correct: 'C' },
    { id: 114, cat: 'Обо всём', question: 'Какая река считается самой длинной в мире по большинству справочников?', options: { A: 'Амазонка', B: 'Нил', C: 'Янцзы', D: 'Миссисипи' }, correct: 'B' },
    { id: 115, cat: 'Обо всём', question: 'В каком году человек впервые высадился на Луну?', options: { A: '1961', B: '1965', C: '1969', D: '1972' }, correct: 'C' },
    { id: 116, cat: 'Наука', question: 'Сколько костей в теле взрослого человека?', options: { A: '186', B: '206', C: '226', D: '256' }, correct: 'B' },
    // ----- история -----
    { id: 117, cat: 'История', question: 'В каком году пала Берлинская стена?', options: { A: '1987', B: '1989', C: '1991', D: '1985' }, correct: 'B' },
    { id: 118, cat: 'История', question: 'Кто стал первым императором Рима?', options: { A: 'Юлий Цезарь', B: 'Нерон', C: 'Октавиан Август', D: 'Траян' }, correct: 'C' },
    { id: 119, cat: 'История', question: 'Какое сражение 1812 года подробно описано в «Войне и мире»?', options: { A: 'Полтавская битва', B: 'Ледовое побоище', C: 'Бородинское сражение', D: 'Куликовская битва' }, correct: 'C' },
    { id: 120, cat: 'История', question: 'В каком году был основан Санкт-Петербург?', options: { A: '1703', B: '1721', C: '1689', D: '1712' }, correct: 'A' },
    { id: 121, cat: 'История', question: 'Какая страна подарила США Статую Свободы?', options: { A: 'Великобритания', B: 'Испания', C: 'Италия', D: 'Франция' }, correct: 'D' },
    { id: 122, cat: 'История', question: 'Как звали первую женщину-космонавта?', options: { A: 'Светлана Савицкая', B: 'Валентина Терешкова', C: 'Салли Райд', D: 'Елена Кондакова' }, correct: 'B' },
    { id: 123, cat: 'История', question: 'В каком городе в 1914 году убили эрцгерцога Франца Фердинанда?', options: { A: 'Вена', B: 'Белград', C: 'Сараево', D: 'Будапешт' }, correct: 'C' },
    // ----- литература -----
    { id: 124, cat: 'Литература', question: 'Кто написал роман «Мастер и Маргарита»?', options: { A: 'Борис Пастернак', B: 'Михаил Булгаков', C: 'Владимир Набоков', D: 'Андрей Платонов' }, correct: 'B' },
    { id: 125, cat: 'Литература', question: 'Как звали коня Дон Кихота?', options: { A: 'Буцефал', B: 'Пегас', C: 'Росинант', D: 'Серко' }, correct: 'C' },
    { id: 126, cat: 'Литература', question: 'Кто автор антиутопии «1984»?', options: { A: 'Олдос Хаксли', B: 'Рэй Брэдбери', C: 'Евгений Замятин', D: 'Джордж Оруэлл' }, correct: 'D' },
    { id: 127, cat: 'Литература', question: 'В каком произведении Пушкина есть верный слуга Савельич?', options: { A: '«Капитанская дочка»', B: '«Дубровский»', C: '«Евгений Онегин»', D: '«Пиковая дама»' }, correct: 'A' },
    { id: 128, cat: 'Литература', question: 'Как зовут главного героя «Преступления и наказания»?', options: { A: 'Лев Мышкин', B: 'Родион Раскольников', C: 'Дмитрий Карамазов', D: 'Николай Ставрогин' }, correct: 'B' },
    { id: 129, cat: 'Литература', question: 'Кто написал роман «Сто лет одиночества»?', options: { A: 'Хорхе Луис Борхес', B: 'Хулио Кортасар', C: 'Пабло Неруда', D: 'Габриэль Гарсиа Маркес' }, correct: 'D' },
    { id: 130, cat: 'Литература', question: 'Какой номер у «нехорошей квартиры» в «Мастере и Маргарите»?', options: { A: '13', B: '66', C: '50', D: '7' }, correct: 'C' },
    { id: 131, cat: 'Литература', question: 'Кто написал сказку «Маленький принц»?', options: { A: 'Антуан де Сент-Экзюпери', B: 'Жюль Верн', C: 'Виктор Гюго', D: 'Альбер Камю' }, correct: 'A' },
    { id: 132, cat: 'Литература', question: 'На какой улице жил Шерлок Холмс?', options: { A: 'Даунинг-стрит', B: 'Пикадилли', C: 'Флит-стрит', D: 'Бейкер-стрит' }, correct: 'D' },
    { id: 133, cat: 'Литература', question: 'Кто написал комедию «Горе от ума»?', options: { A: 'Денис Фонвизин', B: 'Александр Грибоедов', C: 'Александр Островский', D: 'Николай Гоголь' }, correct: 'B' },
    { id: 134, cat: 'Литература', question: 'Кому принадлежат строки «Я помню чудное мгновенье»?', options: { A: 'Михаил Лермонтов', B: 'Фёдор Тютчев', C: 'Александр Пушкин', D: 'Сергей Есенин' }, correct: 'C' },
    // ----- искусство -----
    { id: 135, cat: 'Искусство', question: 'Кто написал картину «Звёздная ночь»?', options: { A: 'Клод Моне', B: 'Винсент Ван Гог', C: 'Поль Гоген', D: 'Эдвард Мунк' }, correct: 'B' },
    { id: 136, cat: 'Искусство', question: 'В каком музее хранится «Мона Лиза»?', options: { A: 'Прадо', B: 'Эрмитаж', C: 'Уффици', D: 'Лувр' }, correct: 'D' },
    { id: 137, cat: 'Искусство', question: 'Кто автор картины «Утро в сосновом лесу» (вместе с Савицким)?', options: { A: 'Иван Шишкин', B: 'Исаак Левитан', C: 'Илья Репин', D: 'Архип Куинджи' }, correct: 'A' },
    { id: 138, cat: 'Искусство', question: 'Кто расписал потолок Сикстинской капеллы?', options: { A: 'Рафаэль', B: 'Леонардо да Винчи', C: 'Микеланджело', D: 'Сандро Боттичелли' }, correct: 'C' },
    { id: 139, cat: 'Искусство', question: 'Кто автор «Чёрного квадрата»?', options: { A: 'Василий Кандинский', B: 'Марк Шагал', C: 'Александр Родченко', D: 'Казимир Малевич' }, correct: 'D' },
    { id: 140, cat: 'Искусство', question: 'Кто написал картину «Девятый вал»?', options: { A: 'Василий Суриков', B: 'Иван Айвазовский', C: 'Виктор Васнецов', D: 'Алексей Саврасов' }, correct: 'B' },
    // ----- кино -----
    { id: 141, cat: 'Кино', question: 'Как зовут героя Брюса Уиллиса в «Крепком орешке»?', options: { A: 'Джон Макклейн', B: 'Рик Декард', C: 'Джон Коннор', D: 'Мартин Риггс' }, correct: 'A' },
    { id: 142, cat: 'Кино', question: 'Как зовут героя Юрия Никулина в «Бриллиантовой руке»?', options: { A: 'Геша Козодоев', B: 'Лёлик', C: 'Семён Горбунков', D: 'Михаил Иванович' }, correct: 'C' },
    { id: 143, cat: 'Кино', question: 'Кто снял «Криминальное чтиво»?', options: { A: 'Мартин Скорсезе', B: 'Гай Ричи', C: 'Роберт Родригес', D: 'Квентин Тарантино' }, correct: 'D' },
    { id: 144, cat: 'Кино', question: 'Как называется корабль капитана Джека Воробья?', options: { A: '«Летучий голландец»', B: '«Чёрная жемчужина»', C: '«Месть королевы Анны»', D: '«Разящий»' }, correct: 'B' },
    { id: 145, cat: 'Кино', question: 'Сколько «Оскаров» получил фильм «Титаник»?', options: { A: '7', B: '9', C: '11', D: '14' }, correct: 'C' },
    { id: 146, cat: 'Кино', question: 'Кто сыграл Данилу Багрова в фильме «Брат»?', options: { A: 'Константин Хабенский', B: 'Сергей Бодров', C: 'Виктор Сухоруков', D: 'Владимир Машков' }, correct: 'B' },
    { id: 147, cat: 'Кино', question: 'Как зовут мага, который ведёт Братство Кольца?', options: { A: 'Гэндальф', B: 'Саруман', C: 'Радагаст', D: 'Элронд' }, correct: 'A' },
    { id: 148, cat: 'Кино', question: 'Куда по ошибке улетел Женя Лукашин в «Иронии судьбы»?', options: { A: 'Киев', B: 'Рига', C: 'Минск', D: 'Ленинград' }, correct: 'D' },
    // ----- сериалы -----
    { id: 149, cat: 'Сериалы', question: 'В каком городе живут герои сериала «Друзья»?', options: { A: 'Лос-Анджелес', B: 'Чикаго', C: 'Нью-Йорк', D: 'Бостон' }, correct: 'C' },
    { id: 150, cat: 'Сериалы', question: 'Как называется тёмное измерение в «Очень странных делах»?', options: { A: 'Изнанка', B: 'Тень', C: 'Зазеркалье', D: 'Пустота' }, correct: 'A' },
    { id: 151, cat: 'Сериалы', question: 'Кто сыграл Шерлока в сериале BBC «Шерлок»?', options: { A: 'Мартин Фримен', B: 'Бенедикт Камбербэтч', C: 'Том Хиддлстон', D: 'Мэтт Смит' }, correct: 'B' },
    { id: 152, cat: 'Сериалы', question: 'Какое прозвище у главного героя сериала «Бригада»?', options: { A: 'Космос', B: 'Пчёла', C: 'Фил', D: 'Белый' }, correct: 'D' },
    { id: 153, cat: 'Сериалы', question: 'Кто играл Геральта в первых сезонах «Ведьмака» от Netflix?', options: { A: 'Генри Кавилл', B: 'Крис Хемсворт', C: 'Лиам Хемсворт', D: 'Мадс Миккельсен' }, correct: 'A' },
    // ----- музыка -----
    { id: 154, cat: 'Музыка', question: 'Кто написал музыку к балету «Лебединое озеро»?', options: { A: 'Николай Римский-Корсаков', B: 'Игорь Стравинский', C: 'Пётр Чайковский', D: 'Сергей Прокофьев' }, correct: 'C' },
    { id: 155, cat: 'Музыка', question: 'Кто был лидером группы «Кино»?', options: { A: 'Борис Гребенщиков', B: 'Виктор Цой', C: 'Юрий Шевчук', D: 'Майк Науменко' }, correct: 'B' },
    { id: 156, cat: 'Музыка', question: 'Из какого города группа The Beatles?', options: { A: 'Лондон', B: 'Манчестер', C: 'Бирмингем', D: 'Ливерпуль' }, correct: 'D' },
    { id: 157, cat: 'Музыка', question: 'Кто исполнил хит «Thriller»?', options: { A: 'Майкл Джексон', B: 'Принс', C: 'Стиви Уандер', D: 'Уитни Хьюстон' }, correct: 'A' },
    { id: 158, cat: 'Музыка', question: 'Какая группа исполняет песню «Группа крови»?', options: { A: 'ДДТ', B: 'Алиса', C: 'Кино', D: 'Наутилус Помпилиус' }, correct: 'C' },
    { id: 159, cat: 'Музыка', question: 'Как по-настоящему звали Фредди Меркьюри?', options: { A: 'Ричард Старки', B: 'Фарух Булсара', C: 'Гордон Самнер', D: 'Реджинальд Дуайт' }, correct: 'B' },
    { id: 160, cat: 'Музыка', question: 'Кто написал скрипичные концерты «Времена года»?', options: { A: 'Иоганн Себастьян Бах', B: 'Георг Гендель', C: 'Вольфганг Моцарт', D: 'Антонио Вивальди' }, correct: 'D' },
    { id: 161, cat: 'Музыка', question: 'Какая группа выпустила песню «Smells Like Teen Spirit»?', options: { A: 'Nirvana', B: 'Pearl Jam', C: 'Soundgarden', D: 'Foo Fighters' }, correct: 'A' },
    // ----- слова -----
    { id: 162, cat: 'Слова', question: 'Что изучает орнитология?', options: { A: 'Насекомых', B: 'Рыб', C: 'Птиц', D: 'Змей' }, correct: 'C' },
    { id: 163, cat: 'Слова', question: 'Как называется слово, которое одинаково читается в обе стороны, как «шалаш»?', options: { A: 'Анаграмма', B: 'Палиндром', C: 'Омоним', D: 'Акроним' }, correct: 'B' },
    { id: 164, cat: 'Слова', question: 'Сколько букв в современном русском алфавите?', options: { A: '31', B: '32', C: '33', D: '34' }, correct: 'C' },
    { id: 165, cat: 'Слова', question: 'Что такое оксюморон?', options: { A: 'Повтор одинаковых звуков', B: 'Сильное преувеличение', C: 'Скрытое сравнение', D: 'Сочетание противоположных по смыслу слов' }, correct: 'D' },
    { id: 166, cat: 'Слова', question: 'Какого рода слово «кофе» по литературной норме?', options: { A: 'Мужского', B: 'Среднего', C: 'Женского', D: 'Рода нет' }, correct: 'A' },
    // ----- мир и наука -----
    { id: 167, cat: 'География', question: 'Какая гора самая высокая в Африке?', options: { A: 'Кения', B: 'Килиманджаро', C: 'Тубкаль', D: 'Эльбрус' }, correct: 'B' },
    { id: 168, cat: 'География', question: 'Какой город — столица Австралии?', options: { A: 'Сидней', B: 'Мельбурн', C: 'Канберра', D: 'Перт' }, correct: 'C' },
    { id: 169, cat: 'География', question: 'Сколько часовых поясов в России?', options: { A: '9', B: '10', C: '12', D: '11' }, correct: 'D' },
    { id: 170, cat: 'Наука', question: 'Какая планета Солнечной системы самая большая?', options: { A: 'Юпитер', B: 'Сатурн', C: 'Нептун', D: 'Уран' }, correct: 'A' }
];

// ---------- сложность вопросов: лёгкий — 30 монет, средний — 60, сложный — 100 ----------
const QZ_DIFF = {
    e: [103, 105, 111, 112, 113, 115, 119, 121, 122, 124, 128, 131, 132, 133, 134, 135, 136, 139, 140, 142, 143, 144, 146, 147, 148, 149, 151, 153, 154, 155, 156, 157, 158, 162, 164, 170],
    h: [106, 108, 120, 130, 145, 159, 165, 169, 101, 104, 110, 118, 129]
};
const QZ_DIFF_INFO = { e: { name: 'Легко', coins: 30, col: '#4ADE80' }, m: { name: 'Средне', coins: 60, col: '#FACC15' }, h: { name: 'Сложно', coins: 100, col: '#F87171' } };
QUIZ_QUESTIONS.forEach(q => { if (!q.diff) q.diff = QZ_DIFF.e.includes(q.id) ? 'e' : QZ_DIFF.h.includes(q.id) ? 'h' : 'm'; });

const QZ_STREAK = 5, QZ_STREAK_COINS = 5, QZ_PERFECT_COINS = 15;
const QZ_BATCH_LEVELS = [1, 7, 15, 25, 40, 60];
function qzBreakHours(){ return typeof PG!=='undefined'&&PG.lvl>=20?2:3; }
const QZ_READ = 5;
function qzSeconds(level) { return qzLevel(level).seconds || 10; }
const QUIZ_SEEN_KEY = 'bubo_quiz_seen', QUIZ_DAY_KEY = 'bubo_quiz_day10';
const QZ_LETTERS = ['A', 'B', 'C', 'D'];
// четыре разных цвета (без зелёного и красного — это «верно»/«неверно»), соседи по сетке не похожи: оранжевый, бирюзовый, синий, розовый; буквы белые
const QZ_BALL_COL = { A: '#FF7A00', B: '#00BFC4', C: '#2F5BFF', D: '#FF4FA3' };
const QZ_BALL_TXT = {};
// Keep the small badge on a fixed baseline even when the answer changes state.
function qzOptionLetter(letter){
    const x=letter==='B'||letter==='D'?10.25:10;
    return '<b style="background:'+QZ_BALL_COL[letter]+'"><svg width="20" height="20" viewBox="0 0 20 20" focusable="false"><text x="'+x+'" y="14" text-anchor="middle" fill="white">'+letter+'</text></svg></b>';
}
const qzTxt = (L) => (QZ_BALL_TXT[L] ? `;color:${QZ_BALL_TXT[L]};text-shadow:none` : '');

// старый «квиз-мир» убран: заглушки для мест, которые его вызывали
const QZ = { on: false, phase: '' };
function quizActive() { return false; }
function quizUpdate() {} function quizUpdate2D() {} function quizDraw() {} function quizDrawPortal2D() {}
function quizOnTheme() {} function quizResetProgress() {} function quizAbort() {} function quizUI() {} function quizForcePortal() {}

// Список источников хранится в app.html вместе с версиями файлов.
// Темы независимы. Сборка и иллюстрации требуют строгого порядка.
let qzBankReady = false, qzBankRequest = null;
const qzSources = new Map();
function qzLoadSource(src) {
    if (!qzSources.has(src)) {
        const job = new Promise((resolve,reject) => {
            const script = document.createElement('script');
            script.async = false;
            script.src = src;
            script.onload = resolve;
            script.onerror = () => {
                script.remove();
                qzSources.delete(src);
                reject(new Error('Не загружен '+src));
            };
            document.head.appendChild(script);
        });
        qzSources.set(src,job);
    }
    return qzSources.get(src);
}
function qzLoadBank() {
    if (!qzBankRequest) {
        const sources = [...document.querySelector('#qzSources').content.querySelectorAll('script')].map(s=>s.getAttribute('src'));
        const themes = sources.filter(src=>src.startsWith('quiz-new/'));
        qzBankRequest = Promise.all(themes.map(qzLoadSource)).then(async () => {
            for (const src of sources) if (!themes.includes(src)) await qzLoadSource(src);
            qzBankReady = true;
            quizMenuBadge();
        }).catch(error => {
            qzBankRequest = null;
            throw error;
        });
    }
    return qzBankRequest;
}

// ---------- какие вопросы игрок уже видел ----------
function quizSeen() { try { return JSON.parse(BuboStorage.getItem(QUIZ_SEEN_KEY)) || []; } catch (e) { return []; } }
function quizMarkSeen(id) { try { const s = quizSeen(); if (s.indexOf(id) < 0) { s.push(id); BuboStorage.setItem(QUIZ_SEEN_KEY, JSON.stringify(s)); } } catch (e) {} }
function quizResetSeen() { try { BuboStorage.removeItem(QUIZ_SEEN_KEY); } catch (e) {} }
// ---------- темы и уровни (QZ_THEMES, QZ_LEVELS — в quiz-bank.js) ----------
function qzTheme(id) { if(id==='mix')return {id,name:'Моя подборка',icon:'fa-layer-group',col:'#f7b957'}; return (typeof QZ_THEMES !== 'undefined' && QZ_THEMES.find(t => t.id === id)) || { id: 'misc', name: 'Обо всём', icon: 'fa-brain', col: '#4ADE80' }; }
function qzLevel(id) { return (typeof QZ_LEVELS !== 'undefined' && QZ_LEVELS.find(l => l.id === id)) || { id: 'm', name: 'Средне', coins: 100, col: '#FACC15' }; }
function qzLevelsOn() { if (!qzBankReady) return QZ_LEVELS; const on = QZ_LEVELS.filter(l => QUIZ_QUESTIONS.some(q => q.lvl === l.id)); return on.length ? on : QZ_LEVELS.slice(0, 1); }   // уровень без вопросов не показываем
function qzMixIds(){
    const ids=pfLoad('bubo_quiz_mix',[]);
    return PG.lvl>=10 && Array.isArray(ids)?FLIGHT_TOPICS.filter(id=>ids.includes(id)&&topicAvailable(id)):[];
}
function qzAvailable(id){return id==='mix'?qzMixIds().length>=2:topicAvailable(id);}
function qzPool(theme,bank=qzCollectionData()) {
    if(theme==='all')return [...bank.topics.values()].flatMap(t=>t.cards);
    if(theme==='mix')return qzMixIds().flatMap(id=>bank.topics.get(id)?.cards||[]);
    return bank.topics.get(theme)?.cards||[];
}
function qzLeft(theme,lvl,bank=qzCollectionData()){
    return qzPool(theme,bank).filter(q=>!bank.seen.has(q.id)&&(!lvl||q.lvl===lvl)).length;
}
function qzEditMix(){
    if(QS.phase!=='pick')return;
    if(PG.lvl<10){
        const d=goldDialog(`${goldEmblem('lock')}
            <h2>Моя подборка</h2><small>С 10-го уровня совы</small>
            <p>Повысь уровень совы до 10-го и открой хотя бы две темы в полёте. Тогда их можно будет объединить в одну викторину.</p>
            <div class="gd-up">Уровень совы · ${PG.lvl} из 10<br>Открыто тем · ${FLIGHT_TOPICS.filter(topicAvailable).length} из 24</div>
            <button class="gd-main">Понятно</button>`);
        d.querySelector('.gd-main').onclick=()=>d.close();
        return;
    }
    const ids=qzMixIds(),available=FLIGHT_TOPICS.filter(topicAvailable);
    const d=goldDialog(`${goldEmblem('layer-group')}<h2>Моя подборка</h2><p>Выбери хотя бы две открытые темы. Лимит вопросов и награды остаются прежними.</p>
        <div class="mix-list">${available.map(id=>`<button data-mix="${id}" aria-pressed="${ids.includes(id)}"><i style="color:${qzTheme(id).col}" class="fa-solid ${qzTheme(id).icon}"></i>${qzTheme(id).name}</button>`).join('')}</div>
        <button class="gd-main">Выбрать</button>`);
    const save=d.querySelector('.gd-main'),chosen=()=>Array.from(d.querySelectorAll('[data-mix][aria-pressed=true]'),e=>e.dataset.mix);
    function sync(){
        save.disabled=chosen().length<2;
        save.textContent=available.length<2?'Открой две темы':save.disabled?'Выбери две темы':'Выбрать · '+chosen().length;
    }
    sync();
    d.querySelectorAll('[data-mix]').forEach(b=>b.onclick=()=>{b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'));sync();});
    save.onclick=()=>{
        pfStore('bubo_quiz_mix',chosen());
        QS.selT='mix';
        d.close();
        qzRenderPick(qzLeft('mix',QS.selL)?'':'В подборке нет новых вопросов этой сложности');
    };
}
function quizNextId(day) {
    const bank=qzCollectionData(), th = day.theme || 'all', lv = day.lvl || 'm';
    if (!qzAvailable(th)) return 0;
    const free = qzPool(th,bank).filter(q => !bank.seen.has(q.id) && !day.ids.includes(q.id));
    if (!free.length) return 0;
    const f = free.filter(q => q.lvl === lv);   // только выбранной сложности
    // По одному фото в пятёрке, пока есть подходящие несыгранные карточки.
    const wantPhoto = (day.ids.length - (day.start || 0)) % 5 === 2;
    const preferred = f.filter(q=>!!q.photo===wantPhoto);
    const pool=preferred.length?preferred:f;
    return pool.length ? pool[Math.floor(Math.random()*pool.length)].id : 0;
}

// ---------- Вопросы дня ----------
// v0.13.55: уровни сдвинулись (лайт → суперлайт, средне → лайт, хард → средне) — переносим сохранённый выбор игрока
(function () { try { if (BuboStorage.getItem('bubo_quiz_lv5')) return; const M = { s: 's', l: 's', m: 'l', h: 'm' };
    const v = BuboStorage.getItem('bubo_quiz_lvl'); if (v && M[v]) BuboStorage.setItem('bubo_quiz_lvl', M[v]);
    const d = JSON.parse(BuboStorage.getItem(QUIZ_DAY_KEY) || 'null'); if (d && d.lvl && M[d.lvl]) { d.lvl = M[d.lvl]; BuboStorage.setItem(QUIZ_DAY_KEY, JSON.stringify(d)); }
    BuboStorage.setItem('bubo_quiz_lv5', '1'); } catch (e) {} })();
function qzToday() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
// Список ответов и монеты общие за день. start — смещение текущего подхода.
// После показа первого вопроса размер подхода больше не меняется.
function qzSizeForLevel(level = typeof PG === 'undefined' ? 1 : PG.lvl) {
    return 8 + 2 * QZ_BATCH_LEVELS.filter(l => level >= l).length;
}
function qzBatchDone(d) { return d.ids.length >= d.start + d.limit; }
function quizDay(date = qzToday()) {
    let d = null; try { d = JSON.parse(BuboStorage.getItem(QUIZ_DAY_KEY)); } catch (e) {}
    if (!d || d.d !== date) d = { d: date, ids: [], res: [], earned: 0, cur: 0, ord: '', shown: false, theme: '', lvl: '' };
    if (d.cur && qzBankReady && !QUIZ_QUESTIONS.some(q => q.id === d.cur)) { d.cur = 0; d.ord = ''; d.shown = false; }
    d.start = d.start || 0;
    // Начатую в старой версии десятку сохраняем, в том числе начисленные бонусы.
    if (!d.limit) d.limit = 10;
    if (d.ids.length === d.start && !d.shown) {
        d.limit = qzSizeForLevel();
        if (d.start) d.firstEarned = d.earned;
    }
    if (!d.start && qzBatchDone(d)) {
        if (!d.nextAt) quizSaveDay(d);
        if (Date.now() >= d.nextAt) {
            d.firstEarned = d.earned;
            d.start = d.ids.length;
            d.limit = qzSizeForLevel();
            d.cur = 0; d.ord = ''; d.shown = false;
            quizSaveDay(d);
        }
    }
    return d;
}
function quizSaveDay(d) {
    if (!d.start && qzBatchDone(d) && !d.nextAt) d.nextAt = Date.now() + qzBreakHours()*3600000;
    try {
        // Ответ на вчерашний вопрос после полуночи не затирает уже начатый новый день.
        if (d.d !== qzToday() && JSON.parse(BuboStorage.getItem(QUIZ_DAY_KEY))?.d === qzToday()) return;
        BuboStorage.setItem(QUIZ_DAY_KEY, JSON.stringify(d));
    } catch (e) {}
}
function quizResetDay() { try { BuboStorage.removeItem(QUIZ_DAY_KEY); } catch (e) {} quizMenuBadge(); }
function quizDayLeft() {
    const d=quizDay();
    if(qzBatchDone(d))return false;
    if(!qzBankReady || d.cur || typeof PG==='undefined' || !quizSeen().length)return true;
    const bank=qzCollectionData();
    return qzPool('all',bank).some(q=>!bank.seen.has(q.id) && !qzLvLocked(q.lvl));
}
function qzShuffleOrd() { const a = QZ_LETTERS.slice(); for (let i = 3; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.join(''); }

// ---------- окно ----------
(function () {
    try {
        const st = document.createElement('style');
        st.textContent = `
#openQuizBtn.rw-menu-btn{z-index:6;zoom:var(--ui-zoom,1);position:absolute!important;top:12px!important;right:58px!important;left:auto!important;width:36px!important;height:36px!important;border-radius:12px!important;font-size:13px!important;color:#E9D5FF!important;background-color:rgba(29,9,54,.72)!important;border:1px solid rgba(120,44,233,.6)!important;box-shadow:0 6px 14px rgba(0,0,0,.3)!important}
#openQuizBtn.rw-menu-btn.has-q{color:#38BDF8!important;border-color:#38BDF8!important;box-shadow:0 0 12px rgba(56,189,248,.5)!important}
#openQuizBtn .rw-badge{top:-4px!important;right:-4px!important;left:auto!important;transform:none!important;min-width:0!important;width:10px!important;height:10px!important;padding:0!important;background:#38BDF8;border:1.5px solid #1d0936;font-size:0}
#quizModal{position:absolute;inset:0;z-index:45;display:flex;align-items:center;justify-content:center;padding:12px;background:rgba(20,3,38,.25);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px)}
#quizModal.hidden{display:none}
#qzWin{position:relative;width:100%;max-width:360px;max-height:100%;overflow-y:auto;border-radius:28px;padding:22px 18px 22px;font-family:Onest,sans-serif;color:#fff;
 background:radial-gradient(120% 60% at 50% -10%,rgba(56,189,248,.16),transparent 60%),radial-gradient(90% 50% at 100% 110%,rgba(254,118,0,.12),transparent 60%),rgba(29,9,54,.97);border:1px solid rgba(120,44,233,.6);box-shadow:0 10px 40px rgba(0,0,0,.5)}
#qzBody{display:flex;flex-direction:column;gap:16px}
#qzWin .qz-x{position:absolute;top:12px;right:12px;width:32px;height:32px;border-radius:11px;display:flex;align-items:center;justify-content:center;color:#C4A1FF;background:rgba(120,44,233,.18);border:1px solid rgba(120,44,233,.4);font-size:13px;cursor:pointer;z-index:2}
:is(#qzWin,#pfWin) .qz-top{display:flex;flex-direction:column;align-items:center;gap:8px;margin-top:-4px}
:is(#qzWin,#pfWin) .qz-emb2{position:relative;width:106px;height:106px;display:flex;align-items:center;justify-content:center}
:is(#qzWin,#pfWin) .qz-glow{position:absolute;inset:14px;border-radius:50%;background:radial-gradient(circle,rgba(56,189,248,.28),rgba(168,85,247,.12) 55%,transparent 72%);animation:qzPulse 3.2s ease-in-out infinite}
@property --qzA{syntax:'<angle>';inherits:false;initial-value:0deg}
:is(#qzWin,#pfWin) .qz-ring{position:absolute;inset:6px;border-radius:50%;padding:1.5px;background:conic-gradient(from var(--qzA),rgba(56,189,248,0) 0deg,#7DD3FC 70deg,#C4A1FF 140deg,rgba(168,85,247,0) 200deg,rgba(56,189,248,0) 360deg);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude;animation:qzRing 3.6s linear infinite}
:is(#qzWin,#pfWin) .qz-core{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}
:is(#qzWin,#pfWin) .qz-core i{font-size:44px;background:linear-gradient(110deg,#7DD3FC 0%,#E0F2FE 22%,#7DD3FC 40%,#C4A1FF 60%,#7DD3FC 80%,#E0F2FE 100%);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 6px rgba(56,189,248,.45));animation:qzFlow 4.5s linear infinite}
:is(#qzWin,#pfWin) .qz-tw{position:absolute;font-style:normal;font-size:var(--s);color:#E0F2FE;text-shadow:0 0 8px #38BDF8;animation:qzTw 2.4s ease-in-out infinite;animation-delay:var(--d)}
@keyframes qzRing{to{--qzA:360deg}}
@keyframes qzFlow{to{background-position:-250% 0}}
@keyframes qzPulse{0%,100%{opacity:.6;transform:scale(.95)}50%{opacity:1;transform:scale(1.06)}}
@keyframes qzTw{0%,100%{opacity:.15;transform:scale(.6)}50%{opacity:1;transform:scale(1.1)}}
:is(#qzWin,#pfWin) .qz-title2{text-align:center}
:is(#qzWin,#pfWin) .qz-title2 b{display:block;font-weight:900;font-size:22px;letter-spacing:.02em;line-height:1;background:linear-gradient(90deg,#7DD3FC,#E0F2FE 45%,#C4A1FF);-webkit-background-clip:text;background-clip:text;color:transparent}
#qzWin .qz-title2 span{display:block;margin-top:6px;font-weight:600;font-size:11.5px;color:#C4B5FD}
#qzWin .qz-head{display:flex;align-items:center;gap:12px;padding-right:38px}
#qzWin .qz-emb{flex:0 0 54px;width:54px;height:54px;border-radius:17px;display:flex;align-items:center;justify-content:center;font-size:24px;background:linear-gradient(135deg,#FE7600,#782CE9);border:1px solid rgba(255,255,255,.3);box-shadow:0 0 16px rgba(254,118,0,.45)}
#qzWin .qz-title{font-weight:900;font-size:18px;letter-spacing:-.01em;line-height:1}
#qzWin .qz-sub{font-weight:600;font-size:11.5px;color:#C4B5FD;margin-top:5px;line-height:1.35}
#qzWin .qz-prog{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;border-radius:14px;background:rgba(20,3,38,.7);border:1px solid rgba(120,44,233,.3)}
#qzWin .qz-dots{display:flex;gap:4px;min-width:0}
#qzWin .qz-dots.long{display:grid;grid-template-columns:repeat(var(--cols),minmax(0,14px));row-gap:4px}
#qzWin .qz-dots .qz-dot{flex:1 1 14px;min-width:0;height:auto;aspect-ratio:1}
#qzWin .qz-dots.long .qz-dot{width:100%}
#qzWin #qzCountdown i{font-size:15px;color:#7dd3fc}
#qzWin .qz-dot{width:14px;height:14px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:7px;background:rgba(255,255,255,.06);border:1.5px solid rgba(196,161,255,.3);color:transparent;transition:all .25s}
#qzWin .qz-dot.cur{border-color:#FE7600;box-shadow:0 0 7px rgba(254,118,0,.6)}
#qzWin .qz-dot.ok{background:#22C55E;border-color:#86EFAC;color:#fff}
#qzWin .qz-dot.bad{background:#EF4444;border-color:#FCA5A5;color:#fff}
#qzWin .qz-cnt{position:relative;display:flex;align-items:center;gap:5px;font-weight:900;font-size:12px;color:#FFD66B;white-space:nowrap}
#qzWin .qz-cnl{font-weight:700;font-size:9.5px;color:rgba(237,229,248,.55);text-transform:uppercase;letter-spacing:.04em}
.qz-coin{display:inline-block;flex:0 0 auto;font-size:14px;line-height:1;background:linear-gradient(160deg,#FFF3B0 0%,#FFC53D 45%,#E08A00 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 4px rgba(255,197,61,.55))}
#qzWin .qz-card{position:relative;padding:12px;border-radius:20px;background:linear-gradient(180deg,color-mix(in srgb,var(--tc,#782CE9) 20%,transparent),color-mix(in srgb,var(--tc,#782CE9) 7%,transparent));border:1px solid color-mix(in srgb,var(--tc,#A878F5) 45%,transparent);display:flex;flex-direction:column;gap:12px}
#qzWin .qz-meta{display:flex;align-items:center;gap:7px;min-height:0;padding-right:40px}
#qzWin .qz-chip{font-weight:800;font-size:10px;text-transform:uppercase;letter-spacing:.05em;padding:3px 8px;border-radius:8px;background:rgba(56,189,248,.16);color:#7DD3FC;border:1px solid rgba(56,189,248,.35)}
#qzWin .qz-sep{width:4px;height:4px;border-radius:50%;background:rgba(196,161,255,.55)}
#qzWin .qz-diff{font-weight:900;font-size:10.5px;text-transform:uppercase;letter-spacing:.05em}
#qzWin .qz-tm{position:absolute;top:8px;right:8px;width:36px;height:36px;flex:0 0 36px}
#qzWin .qz-tm svg{position:absolute;inset:0;transform:rotate(-90deg)}
#qzWin .qz-tm circle{fill:none;stroke-width:3.2;stroke-linecap:round}
#qzWin .qz-tm .bg{stroke:rgba(196,161,255,.18)}
#qzWin .qz-tm .fg{stroke:#38BDF8;transition:stroke .3s}
#qzWin .qz-tm.ans .fg{stroke:#FE7600}
#qzWin .qz-tm.low .fg{stroke:#EF4444}
#qzWin .qz-tm b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:13px}
#qzWin .qz-tm i{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:12px;color:#7DD3FC}
#qzWin .qz-q{font-weight:900;font-size:16px;line-height:1.33;padding:2px 44px 0 2px}
#qzWin .qz-rew{display:flex;align-items:center;gap:6px;font-weight:800;font-size:11px;color:#C4B5FD}
#qzWin .qz-rew b{color:#FFD66B;font-weight:900}
#qzWin {--answer-pulse:1.4s ease-in-out 1}
#qzWin .qz-opts{display:grid;grid-template-columns:1fr 1fr;gap:7px}
#qzWin .qz-o{display:flex;align-items:center;gap:7px;min-height:0;box-sizing:border-box;padding:7px;border-radius:12px;background:rgba(20,3,38,.6);border:1px solid rgba(120,44,233,.32);font-weight:700;font-size:11.5px;line-height:1.22;transition:all .25s;min-width:0}
#qzWin button.qz-o[data-qa]{color:inherit;text-align:left;appearance:none;touch-action:manipulation}
#qzWin .qz-o[data-qa]:enabled{cursor:pointer}
#qzWin .qz-o[data-qa]:disabled{cursor:default}
#qzWin .qz-o[data-qa]:enabled:active{transform:scale(.97)}
#qzWin .qz-o span{display:block;min-width:0;overflow-wrap:break-word;-webkit-hyphens:auto;hyphens:auto}
#qzWin .qz-o b{flex:0 0 auto;width:19px;height:19px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:10.5px;color:#fff;box-shadow:inset 0 -2px 0 rgba(0,0,0,.25)}
#qzWin .qz-o:not(.ok):not(.bad){border:1px solid color-mix(in srgb,var(--c,#A878F5) 38%,transparent);padding:7px;background:rgba(20,3,38,.6);box-shadow:none}
#qzWin .qz-o.ok{background:rgba(34,197,94,.2);border-color:#22C55E}
#qzWin .qz-o.bad{background:rgba(239,68,68,.2);border-color:#EF4444}
#qzWin .qz-o.dim{opacity:.45}
#qzWin .qz-abcd{display:flex;justify-content:center;gap:clamp(8px,calc((100% - 232px) / 3),44px);padding:4px 6px 2px}
#qzWin .qz-ball{flex:0 0 auto;width:58px;height:58px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:24px;color:#fff;cursor:pointer;border:2px solid rgba(255,255,255,.55);
 background:radial-gradient(circle at 35% 28%,rgba(255,255,255,.55),rgba(255,255,255,0) 42%),var(--c);box-shadow:0 0 14px var(--c),inset 0 -5px 0 rgba(0,0,0,.22);text-shadow:0 2px 3px rgba(0,0,0,.3);transition:transform .15s,opacity .25s,filter .25s}
#qzWin .qz-ball:active{transform:scale(.92)}
#qzWin .qz-ball.press{animation:qzPress .26s ease-out forwards}
@keyframes qzPress{0%{transform:scale(1) translateY(0)}45%{transform:scale(.84) translateY(3px);box-shadow:0 0 6px var(--c),inset 0 4px 8px rgba(0,0,0,.4)}100%{transform:scale(1.04) translateY(0);box-shadow:0 0 22px var(--c),inset 0 -5px 0 rgba(0,0,0,.22)}}
#qzWin .qz-abcd.lock .qz-ball.ok{animation:qzBallOk var(--answer-pulse)}
@keyframes qzBallOk{0%,100%{box-shadow:0 0 12px #22C55E,inset 0 -5px 0 rgba(0,0,0,.22)}50%{box-shadow:0 0 26px #4ADE80,0 0 0 4px rgba(74,222,128,.25),inset 0 -5px 0 rgba(0,0,0,.22)}}
#qzWin .qz-abcd.lock .qz-ball.picked{animation:qzBack .35s cubic-bezier(.2,1.6,.4,1)}
#qzWin .qz-abcd.lock .qz-ball.ok.picked{animation:qzBack .35s cubic-bezier(.2,1.6,.4,1),qzBallOk var(--answer-pulse)}
@keyframes qzBack{0%{transform:scale(.86)}100%{transform:scale(1.08)}}
#qzWin .qz-o.ok{animation:qzOkGlow var(--answer-pulse);border-width:2px;padding:6px}
#qzWin .qz-o.bad{border-width:2px;padding:6px;box-shadow:0 0 12px rgba(239,68,68,.55)}
#qzWin .qz-o.bad b{background:#EF4444!important}
#qzWin .qz-o.ok b{background:#22C55E!important}
@keyframes qzOkGlow{0%,100%{box-shadow:0 0 6px rgba(34,197,94,.4)}50%{box-shadow:0 0 16px rgba(74,222,128,.75),inset 0 0 8px rgba(74,222,128,.25)}}
.qz-star{position:absolute;font-style:normal;font-size:var(--s);line-height:1;margin:calc(var(--s) / -2) 0 0 calc(var(--s) / -2);color:var(--c);text-shadow:0 0 8px var(--c),0 0 2px #fff;pointer-events:none;z-index:3;animation:qzStar .6s ease-out forwards}
@keyframes qzStar{0%{opacity:1;transform:translate(0,0) scale(.4) rotate(0)}60%{opacity:1}100%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(1) rotate(160deg)}}
.qz-ripple{position:absolute;border-radius:50%;border:2px solid var(--c);pointer-events:none;z-index:3;transform:translate(-50%,-50%);animation:qzRip .45s ease-out forwards}
@keyframes qzRip{0%{width:40px;height:40px;opacity:.9}100%{width:96px;height:96px;opacity:0}}
#qzWin .qz-abcd.wait .qz-ball{pointer-events:none;opacity:.4;filter:saturate(.5)}
#qzWin .qz-abcd.lock .qz-ball{pointer-events:none;opacity:.35;filter:saturate(.4)}
#qzWin .qz-abcd.lock .qz-ball.ok{opacity:1;filter:none;--c:#22C55E!important;transform:scale(1.08)}
#qzWin .qz-abcd.lock .qz-ball.bad{opacity:1;filter:none;--c:#EF4444!important}
#qzWin .qz-note{text-align:center;font-weight:800;font-size:12.5px;min-height:18px}
#qzWin .qz-note.ok{color:#4ADE80} #qzWin .qz-note.bad{color:#F87171} #qzWin .qz-note.read{color:#7DD3FC}
#qzWin .qz-res{display:flex;flex-direction:column;align-items:center;text-align:center;gap:12px;padding:6px 4px 2px}
#qzWin .qz-big{width:84px;height:84px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:36px;color:#fff;margin:4px 0}
#qzWin .qz-big.win{background:radial-gradient(circle at 35% 30%,#FFF3B0,#FFC53D 55%,#E08A00);color:#7C4A00;box-shadow:0 0 30px rgba(255,197,61,.6);animation:qzPop .6s cubic-bezier(.2,1.6,.4,1)}
#qzWin .qz-big.start{background:radial-gradient(circle at 35% 30%,#BAE6FD,#38BDF8 55%,#0369A1);box-shadow:0 0 26px rgba(56,189,248,.55)}
@keyframes qzPop{0%{transform:scale(.3);opacity:0}100%{transform:scale(1);opacity:1}}
#qzWin .qz-rt{font-weight:900;font-size:20px;line-height:1.1}
#qzWin .qz-rt.win{color:#FFC53D}
#qzWin .qz-rd{font-weight:600;font-size:12.5px;line-height:1.45;color:#DDD6FE}
#qzWin .qz-rd b{color:#fff;font-weight:900}
#qzWin .qz-msg,#qzWin .qp-why{text-wrap-style:pretty}
#qzWin .qz-btns{display:flex;flex-direction:column;gap:10px}
#qzWin .qz-btn{width:100%;padding:13px 10px;border-radius:16px;font-weight:900;font-size:13px;letter-spacing:.05em;text-transform:uppercase;display:flex;align-items:center;justify-content:center;gap:8px;cursor:pointer}
#qzWin .qz-btn.sec{background:rgba(45,14,82,.9);border:1px solid rgba(168,85,247,.5);color:#fff;font-size:11px;padding:10px}
#qzWin.busy .qz-x{opacity:.3;pointer-events:none}
#qzWin .qz-btn.sec[disabled]{opacity:.35;pointer-events:none;filter:saturate(.5)}
#qzWin .qz-btn.sec i{color:#FE7600}
#qzWin .qz-btn.gold{background:linear-gradient(180deg,#FFD66B,#FFB020);color:#4A2600;border:1px solid rgba(255,240,190,.8);box-shadow:0 0 14px rgba(255,197,61,.45)}
#qzWin .qz-timer{font-weight:800;font-size:11px;color:#7DD3FC}
#qzWin .qz-ready{display:flex;flex-direction:column;align-items:center;gap:12px;padding:18px 10px;border-radius:20px;background:linear-gradient(180deg,rgba(120,44,233,.2),rgba(120,44,233,.06));border:1px dashed rgba(168,120,245,.5);text-align:center}
#qzWin .qz-ready .n{font-weight:900;font-size:13px;letter-spacing:.08em;color:#C4B5FD;text-transform:uppercase}
#qzWin .qz-ready .t{font-weight:600;font-size:12px;color:#DDD6FE;line-height:1.4}
#qzWin .qz-cnt.pop{animation:qzCntPop .6s cubic-bezier(.2,1.5,.4,1)}
@keyframes qzCntPop{0%{transform:scale(1)}35%{transform:scale(1.18)}100%{transform:scale(1)}}
#qzWin .qz-cnt.pop .qz-cn{background:linear-gradient(100deg,#FFD66B 0 35%,#FFFFFF 47%,#FFE9A8 53%,#FFD66B 65% 100%);background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:qzCnFlow 1.1s ease-out}
@keyframes qzCnFlow{from{background-position:100% 0}to{background-position:0% 0}}
#qzWin .qz-cnt.pop .qz-coin{animation:qzCoinFlip .8s ease-out}
@keyframes qzCoinFlip{0%{transform:rotateY(0) scale(1)}40%{transform:rotateY(180deg) scale(1.25);filter:drop-shadow(0 0 8px #FFE08A)}100%{transform:rotateY(360deg) scale(1)}}
.qz-gain{position:absolute;transform:translate(-50%,0);display:flex;align-items:center;gap:5px;font:900 16px Onest,sans-serif;color:#FFE08A;text-shadow:0 0 10px rgba(255,197,61,.9),0 2px 3px rgba(0,0,0,.4);pointer-events:none;z-index:3;white-space:nowrap;animation:qzGain .9s cubic-bezier(.2,.8,.3,1) forwards}
.qz-gain .qz-coin{font-size:17px}
@keyframes qzGain{0%{opacity:0;transform:translate(-50%,8px) scale(.6)}25%{opacity:1;transform:translate(-50%,-4px) scale(1.12)}55%{opacity:1;transform:translate(-50%,-7px) scale(1)}100%{opacity:0;transform:translate(-50%,-11px) scale(.92)}}
.qz-spark{position:absolute;width:5px;height:5px;margin:-2.5px 0 0 -2.5px;border-radius:50%;background:#FFE08A;box-shadow:0 0 8px #FFC53D;pointer-events:none;z-index:3;animation:qzSpark .75s ease-out forwards}
@keyframes qzSpark{0%{opacity:1;transform:translate(0,0) scale(1)}100%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(.3)}}
.qz-plus{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);display:flex;align-items:center;gap:6px;font:900 26px Onest,sans-serif;color:#FFD66B;text-shadow:0 0 14px rgba(255,197,61,.8);pointer-events:none;animation:qzPlus 1.2s ease-out forwards;z-index:3}
.qz-plus .qz-coin{font-size:22px}
@keyframes qzPlus{0%{opacity:0;transform:translate(-50%,-30%) scale(.6)}20%{opacity:1;transform:translate(-50%,-50%) scale(1.1)}100%{opacity:0;transform:translate(-50%,-140%) scale(1)}}
/* выбор темы и сложности */
#qzWin .qz-sec{display:flex;align-items:center;gap:7px;font-weight:900;font-size:11px;letter-spacing:.07em;text-transform:uppercase;color:#C4B5FD;margin-bottom:-6px}
#qzWin .qz-sec i{color:#7DD3FC;font-size:12px}
#qzWin .qz-msg{padding:10px 12px;border-radius:12px;background:rgba(250,204,21,.12);border:1px solid rgba(250,204,21,.45);color:#FDE68A;font-weight:700;font-size:12px;text-align:center}
#qzWin .qz-themes{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#qzWin .qz-th{position:relative;display:flex;align-items:center;gap:8px;min-height:50px;padding:7px 9px;border-radius:14px;text-align:left;cursor:pointer;color:#fff;font-family:Onest,sans-serif;
 background:linear-gradient(135deg,var(--tcB),rgba(20,3,38,.7) 70%);border:1.5px solid var(--tcA);transition:transform .15s,box-shadow .25s,border-color .25s,background .25s}
#qzWin .qz-th.wide{grid-column:1 / -1;min-height:56px}
#qzWin .qz-th:active{transform:scale(.96)}
#qzWin .qz-th.on{border-color:var(--tc);box-shadow:0 0 14px var(--tcA),inset 0 0 12px var(--tcB);background:linear-gradient(135deg,var(--tcA),rgba(20,3,38,.65) 75%)}
#qzWin .qz-th.empty{opacity:.4;cursor:default}
#qzWin .qz-thi{flex:0 0 30px;width:30px;height:30px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:14px;color:#fff;background:var(--tc);box-shadow:0 0 10px var(--tcA),inset 0 -3px 0 rgba(0,0,0,.2)}
#qzWin .qz-thtx{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px;padding-right:0}
#qzWin .qz-thn{font-weight:800;font-size:12px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#qzWin .qz-thc{font-weight:700;font-size:9.5px;color:rgba(237,229,248,.6);white-space:nowrap}
#qzWin .qz-thb{display:block;height:3px;border-radius:2px;background:rgba(255,255,255,.1);overflow:hidden;margin-top:1px}
#qzWin .qz-thb i{display:block;height:100%;border-radius:2px;background:var(--tc);box-shadow:0 0 6px var(--tc)}
#qzWin .qz-stick{position:sticky;bottom:-22px;z-index:2;margin:0 -18px -22px;padding:12px 18px 18px;background:linear-gradient(180deg,rgba(29,9,54,0),rgba(29,9,54,.96) 30%)}
#qzWin .qz-thk{position:absolute;top:6px;right:8px;font-size:11px;color:var(--tc);opacity:0;transform:scale(.4);transition:all .2s}
#qzWin .qz-th.on .qz-thk{opacity:1;transform:scale(1)}
#qzWin .qz-lvls{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
#qzWin .qz-lv{display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 2px;border-radius:13px;cursor:pointer;color:#fff;font-family:Onest,sans-serif;background:rgba(20,3,38,.65);border:1.5px solid var(--lcA);transition:all .2s}
#qzWin .qz-lv b{font-weight:900;font-size:10.5px;color:var(--lc);letter-spacing:.02em}
#qzWin .qz-lv span{display:flex;align-items:center;gap:4px;font-weight:900;font-size:13px;color:#FFD66B}
#qzWin .qz-lv .qz-coin{font-size:13px}
#qzWin .qz-lv:not(.on){opacity:.5;filter:saturate(.6)}
#qzWin .qz-lv.on{border-color:var(--lc);background:linear-gradient(145deg,color-mix(in srgb,var(--lc) 20%,#140326),color-mix(in srgb,var(--lc) 6%,#140326));box-shadow:0 0 12px color-mix(in srgb,var(--lc) 14%,transparent)}
#qzWin .qz-themes:has(.on) .qz-th:not(.on){opacity:.62;filter:saturate(.75)}
#qzWin .qz-lv:active{transform:scale(.95)}
#qzWin .qz-btn[disabled]{opacity:.45;pointer-events:none;filter:saturate(.5)}
#qzWin .qz-cur{display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:14px;background:linear-gradient(135deg,color-mix(in srgb,var(--tc) 18%,transparent),rgba(20,3,38,.7) 70%);border:1px solid color-mix(in srgb,var(--tc) 45%,transparent)}
#qzWin .qz-curt{flex:1 1 auto;display:flex;flex-direction:column;justify-content:center;gap:4px;min-width:0}
#qzWin .qz-curt b{font-weight:900;font-size:13px;line-height:1.15;display:block}
#qzWin .qz-curt span{display:flex;align-items:center;gap:4px;font-weight:800;font-size:11px;line-height:1.15;color:#fff}
#qzWin .qz-curt em{font-style:normal}
#qzWin .qz-curt .qz-coin{font-size:12px}
#qzWin .qz-chg[disabled]{opacity:.35;pointer-events:none}
#qzWin .qz-nav{display:grid;grid-template-columns:1fr 1fr;gap:10px}
#qzWin .qz-nav .qz-btn{width:auto}
#qzWin .qz-nav .qz-btn[disabled]{opacity:.35;pointer-events:none;filter:saturate(.5)}
#qzWin .qz-nav .qz-btn i{color:#FE7600}
#qzWin .qz-chg{flex:0 0 auto;padding:7px 10px;border-radius:10px;font:800 11px Onest,sans-serif;color:#fff;background:color-mix(in srgb,var(--tc,#782CE9) 28%,transparent);border:1px solid color-mix(in srgb,var(--tc,#A878F5) 60%,transparent);cursor:pointer}
/* Доступ к сложности зависит от уровня совы. */
#qzWin .qz-lv{position:relative}
#qzWin .qz-lv .qz-lk{position:absolute;top:5px;right:5px;font-size:8px;color:#FFD66B;filter:drop-shadow(0 0 4px rgba(255,197,61,.5))}
#qzWin .qz-lv:not(.on) .qz-lk{opacity:1}
#qzWin .qz-thl{position:absolute;top:6px;right:8px;font-size:9.5px;color:#FFD66B;opacity:.9;filter:drop-shadow(0 0 4px rgba(255,197,61,.5))}
#qzWin .qz-btn.gold i{color:#7C4A00}
#qzWin .qz-lv small{font:800 10px/1.2 Onest,sans-serif;color:#E9D5FF}
#qzWin .qz-lv:has(.qz-lk):not(.on){opacity:.82}
#qzWin .qz-btn.qz-locked:disabled{opacity:1;color:#FFD66B;cursor:default;font-size:12px}
#qzWin .qz-msg.ok{background:rgba(34,197,94,.12);border-color:rgba(34,197,94,.5);color:#BBF7D0}
`;
        document.head.appendChild(st);
    } catch (e) {}
})();

const QZ_COIN = '<i class="fa-solid fa-coins qz-coin"></i>';   // монетки — как на плашке монет в меню
const QS = { phase: 'idle', t0: 0, raf: 0, pick: null, autoT: 0 };   // phase: ready / pick / read / answer / submitting / reveal / done
let qzRoot = null, qzPrevMusic = null;
function qzUpdateEdge() {
    const footer = qzRoot.querySelector('.qz-stick, .qc');
    if (!footer) return;
    const win = qzRoot.querySelector('#qzWin');
    footer.classList.toggle('has-more', win.scrollHeight - win.clientHeight - win.scrollTop > 1);
}
function qzBuild() {
    if (qzRoot) return qzRoot;
    const host = document.getElementById('gameContainer') || document.body;
    qzRoot = document.createElement('div');
    qzRoot.id = 'quizModal'; qzRoot.className = 'hidden';
    qzRoot.innerHTML = '<div id="qzWin"><button type="button" class="qz-x" aria-label="Закрыть"><i class="fa-solid fa-xmark"></i></button><div id="qzBody"></div></div>';
    host.appendChild(qzRoot);
    // Затемняем край только над закреплёнными кнопками, пока ниже есть содержимое.
    const win = qzRoot.querySelector('#qzWin'), body = win.querySelector('#qzBody');
    win.addEventListener('scroll', qzUpdateEdge, {passive:true});
    if (window.ResizeObserver) {
        const observer = new ResizeObserver(qzUpdateEdge);
        observer.observe(win);
        observer.observe(body);
    } else window.addEventListener('resize', qzUpdateEdge);
    ['click', 'pointerdown', 'touchstart'].forEach((ev) => qzRoot.addEventListener(ev, (e) => e.stopPropagation()));
    qzRoot.querySelector('.qz-x').addEventListener('click', closeQuiz);
    qzRoot.addEventListener('change',e=>{
        if(e.target.matches('[data-filter]') && QS.phase==='photos') qzPhotoTest.filter(e.target);
    });
    qzRoot.addEventListener('click', async (e) => {
        const zoom=e.target.closest('[data-zoom]'), action=e.target.closest('[data-photo]');
        if(zoom) return qzPhotoZoom(zoom.dataset.zoom);
        if(action) return qzPhotoTest.act(action);
        if (e.target === qzRoot) { const w = document.getElementById('qzWin'); if (!(w && w.classList.contains('busy'))) closeQuiz(); return; }
        const tb = e.target.closest('[data-th]'), lb = e.target.closest('[data-lv]');
        if (tb && !tb.classList.contains('empty')) { QS.selT = tb.dataset.th; qzPickSync(); try { AudioFX.playRouletteTick(); } catch (er) {} return; }
        if (lb) { QS.selL = lb.dataset.lv; qzPickSync(true); try { AudioFX.playRouletteTick(); } catch (er) {} return; }
        const b = e.target.closest('[data-qa]'); if (!b) return;
        const a = b.dataset.qa;
        if (QS.phase === 'loading') return;
        // Экран дня работает без банка. Дожидаемся его лишь при переходе к карточкам.
        if (!qzBankReady && ['go','pick','collection'].includes(a)) {
            if (b.disabled) return;
            b.disabled = true;
            try { await qzLoadBank(); }
            catch {
                if (b.isConnected && !qzRoot.classList.contains('hidden'))
                    qzBody().innerHTML = '<div class="qz-ready">Не удалось загрузить вопросы.</div><button class="btn-bubo qz-btn" data-qa="reload-bank">Повторить</button>';
                return;
            } finally { b.disabled = false; }
            if (!b.isConnected || qzRoot.classList.contains('hidden')) return;
        }
        if (a === 'reload-bank') openQuiz();
        else if (a === 'mix') qzEditMix();
        else if (a === 'go') qzStartQuestion();
        else if (a === 'collection') qzOpenCollection();
        else if (a === 'today') qzRenderReady();
        else if (a === 'close') closeQuiz();
        else if (a === 'shop') { closeQuiz(); if (typeof openShop === 'function') openShop(); }
        else if (a === 'pick') { QS.selT = undefined; QS.selL = undefined; qzRenderPick(); document.getElementById('qzWin').scrollTop = 0; }
        else if (a === 'pickgo') qzPickGo();
        else if (a.length === 1) qzPick(a);
    });
    return qzRoot;
}
function qzHead(subtitle = '', title = 'ВОПРОСЫ ДНЯ', icon = 'comments') {
    return '<div class="qz-top"><div class="qz-emb2"><div class="qz-glow"></div><div class="qz-ring"></div><div class="qz-core"><i class="fa-solid fa-' + icon + '"></i></div>'
        + [[-50, -18, 8, 0], [52, 10, 7, .9], [36, -40, 6, 1.7]].map(([x, y, s, d]) => `<i class="qz-tw" style="left:calc(${50 + x * 100 / 106}% - ${s / 2}px);top:calc(${50 + y * 100 / 106}% - ${s / 2}px);--s:${s}px;--d:${d}s">✦</i>`).join('') + '</div>'
        + '<div class="qz-title2"><b>' + title + '</b>'
        + (subtitle === null ? '' : subtitle ? `<div class="qd-sub">${subtitle}</div>`
            : QS.phase === 'pick' ? qzPhotoLink() : '<span>Отвечай и зарабатывай монеты и опыт</span>') + '</div></div>';
}

// Сохраняем ранее выданный доступ до конца его срока.
const QZ_SUB_KEY = 'bubo_quiz_sub';
function qzSubAll() {
    try {
        const s = JSON.parse(BuboStorage.getItem(QZ_SUB_KEY) || 'null') || {};
        if (s.until && !s.m && !s.x) return { m: +s.until, x: +s.until };   // старая общая подписка — на оба уровня
        return { m: +s.m || 0, x: +s.x || 0 };
    } catch (e) { return { m: 0, x: 0 }; }
}
function qzLvLocked(id) {
    const level = QZ_LEVELS.find(l => l.id === id);
    if (!level) return true;
    return PG.lvl < level.level && !(qzSubAll()[id] > Date.now());
}
function qzProg(d, curIdx, number = 0, stacked = false) {
    let dots = '';
    for (let i = d.start; i < d.start + d.limit; i++) {
        const r = d.res[i];
        dots += `<div class="qz-dot${r === 1 ? ' ok' : r === 0 ? ' bad' : i === curIdx ? ' cur' : ''}">${r === 1 ? '<i class="fa-solid fa-check"></i>' : r === 0 ? '<i class="fa-solid fa-xmark"></i>' : ''}</div>`;
    }
    const info = number
        ? `<span class="which">${number}-й подход</span><b>${d.res.slice(d.start,d.start+d.limit).filter(Boolean).length}/${d.limit}</b>`
        : `<span class="qz-cnl">за день</span>${QZ_COIN}<span class="qz-cn">${d.earned}</span>`;
    return `<div class="qz-prog${stacked?' stack':''}${(number && d.limit===12)||d.limit>=18?' tight':''}" style="--answers:${d.limit}">
        <div class="qz-dots${d.limit>12?' long':''}" style="--cols:${d.limit/2}">${dots}</div>
        <div class="qz-cnt"${number?'':' title="Заработано на вопросах сегодня"'}>${info}</div></div>`;
}
function qzBody() { return document.getElementById('qzBody'); }

// Одна и та же сводка при входе, возврате к подходу и после финиша.
function qzApproach(number, results, size, locked, late) {
    const complete = results.length === size;
    const correct = results.filter(Boolean).length;
    const state = locked ? 'locked' : complete ? 'finished' : 'active';
    const center = locked ? '<i class="fa-solid fa-lock"></i>' : complete
        ? '<i class="fa-solid fa-check"></i>' : `<b>${results.length}/${size}</b>`;
    const label = late ? 'Недоступен' : locked ? size+' вопросов' : !results.length
        ? 'Можно начать' : `${correct} из ${results.length} верно`;
    const marks = Array.from({length:size}, (_,i) => {
        const color = i >= results.length ? 'currentColor' : results[i] ? '#45e7b5' : '#ff648b';
        return `<circle cx="40" cy="40" r="36" transform="rotate(${(i*360+60)/size-90} 40 40)"
            stroke="${color}" stroke-dasharray="${48*Math.PI/size} 230"/>`;
    }).join('');
    return `<div class="qd-stage ${state}"><div class="qd-ring">
        <svg viewBox="0 0 80 80" fill="none" stroke-width="${Math.min(4,60/size)}" stroke-linecap="round" aria-hidden="true">${marks}</svg>
        ${center}</div><strong>${number}-й подход</strong>${label}</div>`;
}

function qzDailyRewards(d) {
    function row(icon, label, amount, paid) {
        return `<div class="qd-prize${paid?' paid':''}"><i class="fa-solid fa-${icon}"></i>
            <span>${label}</span><b aria-label="${paid?'Получено':'Награда'} ${amount} монет">+${amount}${QZ_COIN}</b></div>`;
    }
    const count = Number(!!d.streakBonus) + Number(!!d.perfectBonus);
    return `<div class="qd-prizes"><header>Ежедневные бонусы<small><span>Получено </span>${count} из 2</small></header>
        ${row('fire', QZ_STREAK+' верных ответов подряд', QZ_STREAK_COINS, d.streakBonus)}
        ${row('crown', 'Подход без ошибок', QZ_PERFECT_COINS, d.perfectBonus)}
        ${d.ids.length ? `<div class="qd-total">За ответы и бонусы <b>+${d.earned}${QZ_COIN}</b></div>` : ''}
        </div>`;
}

function qzDayInfo() {
    return `<div class="qd-info"><div class="qd-times">
        <div><i class="fa-solid fa-book-open"></i><span>На чтение<b>${QZ_READ} секунд</b></span></div>
        <div><i class="fa-solid fa-stopwatch"></i><span>На ответ<b>${qzSeconds('s')}–${qzSeconds('x')} секунд</b></span></div>
        </div>В подборке <b>«Обо всём»</b> собраны вопросы из разных тем. В начале игры в ней по 10 вопросов из каждой темы.</div>`;
}

// Итоги открываются только с последнего ответа. Повторный вход ведёт к сводке дня.
function qzSummaryDeal(d) {
    const discount = attemptDiscount();
    if (!discount || d.res.slice(0,d.start).filter(Boolean).length >= 4) return {html:''};
    if (discount.earned) {
        const price = FIRST_ATTEMPT_PRICE, regular = attemptItem().price;
        const missing = price - coinsGet();
        const shortage = missing > 0 ? `<div class="qd-info">Не хватает ${missing} ${ruPlural(missing,['монеты','монет','монет'])}.</div>` : '';
        return {shine:missing <= 0, html:`<div class="offerbox" role="status">
            <div class="pricon"><i class="fa-solid fa-rotate-right"></i></div>
            <div><strong>Скидка получена!</strong><div class="priceRow">Попытка за <b><i class="fa-solid fa-coins"></i><span>${price}</span></b><s>${regular}</s></div></div>
            <em>−${Math.round(100*(1-price/regular))}%</em></div>${shortage}`};
    }
    if (!discount.secondLater) return {html:''};
    const n = discount.need;
    return {html:`<div class="offerbox moreQ"><div class="pricon" style="--pct:${(4-n)*25}%">${4-n}<small>/4</small></div>
        <div><strong>Скидка на попытку</strong>Ответь верно ещё на ${n} ${n===1?'вопрос':'вопроса'} и заверши второй подход.</div></div>`};
}

function qzRenderSummary(d) {
    const second = d.start > 0;
    const correct = d.res.slice(d.start).filter(Boolean).length;
    // Старое сохранение посреди второго подхода может содержать только дневную сумму.
    const dailyOnly = second && !Number.isFinite(d.firstEarned);
    const earned = d.earned - (second && !dailyOnly ? d.firstEarned : 0);
    const deal = qzSummaryDeal(d);
    const row = (start,limit,number) => qzProg({...d,start,limit},-1,number,Math.max(d.start,d.limit) > 12);
    const stats = [
        ['circle-check','#52edbb',`${correct}<small>/${d.limit}</small>`,second?'За подход':'Верно'],
        ['coins','#ffd358','+'+d.earned,'За день'],
        ['wallet','#cca1ff',coinsGet(),'Баланс']
    ];
    qzBody().innerHTML = qzHead(second?'Итоги второго подхода':'Итоги первого подхода') + `
        <div class="earnHero"><div class="qz-big win"><i class="fa-solid fa-coins"></i></div>
            <b>+${earned} ${ruPlural(earned,['МОНЕТА','МОНЕТЫ','МОНЕТ'])}${dailyOnly?' ЗА ДЕНЬ':''}</b></div>
        <div class="sumCard">${second ? row(0,d.start,1)+row(d.start,d.limit,2) : row(0,d.limit,0)}
            <div class="sumStats">${stats.map(([icon,color,value,label])=>
                `<div style="--ic:${color}"><i class="fa-solid fa-${icon}"></i><span>${label}</span><b>${value}</b></div>`).join('')}</div>
        </div>
        ${second ? `<div class="summary-total">За день верно ${d.res.filter(Boolean).length} из ${d.ids.length}</div>` : ''}
        <div class="when" id="qzCountdown"></div>
        <div class="qz-btns qz-stick">
            ${deal.html}
            <button class="btn-bubo qz-btn${deal.shine?' deal-shine':''}" data-qa="shop"><i class="fa-solid fa-store"></i> В ЛАВКУ</button>
            <button class="qz-btn sec" data-qa="close"><i class="fa-solid fa-house"></i> В ГЛАВНОЕ МЕНЮ</button>
        </div>`;
    qzUpdateCountdown(d);
    const win = document.getElementById('qzWin');
    win.scrollTop = 0;
    qzUpdateEdge();
}

function qzRenderReady(finished = false) {
    clearTimeout(qzCountdown);
    qzMusicBrowse();
    const d = quizDay(), body = qzBody();
    if (!body) return;
    const win = document.getElementById('qzWin');
    win.classList.remove('busy');
    const done = qzBatchDone(d), second = !!d.start;
    const late = done && !second && d.nextAt >= new Date().setHours(24,0,0,0);
    const resume = !done && d.ids.length > d.start && d.theme && d.lvl &&
        qzAvailable(d.theme) && !qzLvLocked(d.lvl);
    QS.phase = done ? 'done' : 'ready';
    if (done && finished === true) return qzRenderSummary(d);
    const subtitle = done ? (second?'На сегодня всё!':'Первый подход завершён')
        : second ? (resume?'Второй подход':'Второй подход доступен') : 'Два подхода в день';
    const dots = '<span class="qd-dots" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
    const middle = done ? `<div class="qd-clock">${dots}<div id="qzCountdown"></div>${dots}</div>`
        : second ? '<i class="fa-solid fa-arrow-right"></i>'
        : `<div class="qd-delay">${dots}<i class="fa-regular fa-clock"></i><b>${qzBreakHours()} часа</b>перерыв${dots}</div>`;
    let extra = '', buttons;
    if (done) {
        const msg = second ? `За день верно <b>${d.res.filter(Boolean).length} из ${d.ids.length}</b>. Новые вопросы в полночь.`
            : late ? 'Сегодня второй подход уже не откроется. Новые вопросы в полночь.' : 'Можно закрыть окно. Отсчёт продолжится.';
        extra = `<div class="qd-info">${msg}</div>`;
        buttons = `<button class="btn-bubo qz-btn" data-qa="shop"><i class="fa-solid fa-store"></i>В ЛАВКУ</button>`
            + '<button class="qz-btn sec" data-qa="close"><i class="fa-solid fa-house"></i>В ГЛАВНОЕ МЕНЮ</button>';
    } else {
        if (!d.ids.length) extra = qzDayInfo();
        if (resume) {
            const lv = qzLevel(d.lvl);
            extra = `<button type="button" class="qd-change" data-qa="pick">${qzTheme(d.theme).name}
                <span style="color:${lv.col}">${lv.name}</span><b>Изменить <i class="fa-solid fa-chevron-right"></i></b></button>`;
        }
        buttons = `<button class="btn-bubo qz-btn" data-qa="${resume?'go':'pick'}"><i class="fa-solid fa-play"></i>${resume?'ПРОДОЛЖИТЬ':'ВЫБРАТЬ ТЕМУ'}</button>`;
    }
    const firstSize = d.start || d.limit;
    body.innerHTML = qzHead(subtitle) + coinBadge("qzCoins") + `<div class="qd-path">
        ${qzApproach(1,d.res.slice(0,firstSize),firstSize,false,false)}
        ${middle}
        ${qzApproach(2,d.res.slice(firstSize),second?d.limit:qzSizeForLevel(),!second,late)}
        </div>` + qzDailyRewards(d) + extra + `<div class="qz-btns qz-stick">${buttons}</div>`;
    win.scrollTop = 0;
    qzUpdateEdge();
    if (done) qzUpdateCountdown(d);
}

// выбор темы и сложности: карточки тем своего цвета, ниже — уровни и сколько монет за вопрос
// вне вопроса (выбор темы, итоги) — обычная музыка окна вопросов
function qzMusicBrowse() { try { if (AudioFX.mode === 'think' || AudioFX._pendMode === 'think') AudioFX.setMode('quiz', { fade: true }); } catch (e) {} }
function qzRenderPick(msg, ok) {
    clearTimeout(qzCountdown);
    qzPrepared = null;
    qzMusicBrowse();
    const d = quizDay(), body = qzBody(); if (!body) return;
    { const w = document.getElementById('qzWin'); if (w) w.classList.remove('busy'); }
    if (qzBatchDone(d)) { qzRenderReady(); return; }
    QS.phase = 'pick';
    let sT = '', sL = '';
    try { sT = BuboStorage.getItem('bubo_quiz_theme') || ''; sL = BuboStorage.getItem('bubo_quiz_lvl') || ''; } catch (e) {}
    if (QS.selT === undefined) QS.selT = d.theme || (qzTheme(sT).id === sT ? sT : '') || 'all';   // новичку — «Обо всём», иначе последняя выбранная
    if (QS.selL === undefined) { const c = d.lvl || (QZ_LEVELS.some(l => l.id === sL) ? sL : ''); QS.selL = (c && !qzLvLocked(c) ? c : '') || 's'; }
    if (!qzAvailable(QS.selT)) QS.selT='all';
    const bank = qzCollectionData();
    const lvOn = qzLevelsOn(); if (!lvOn.some(l => l.id === QS.selL)) QS.selL = lvOn[0].id;   // уровень без вопросов — берём первый доступный
    if (QS.selT && !qzLeft(QS.selT, QS.selL, bank)) QS.selT = '';   // по умолчанию — Суперлайт
    if(!msg && !qzLeft('all',QS.selL,bank))msg='Нет новых вопросов этой сложности. Выбери другую или пополни запас в полёте.';
    const themes = qzThemeCards(QS.selL,bank);
    const lvls = lvOn.map(l => `<button type="button" class="qz-lv${QS.selL === l.id ? ' on' : ''}" data-lv="${l.id}" style="--lc:${l.col};--lcA:${l.col}55"><b>${l.name}</b><span>${QZ_COIN}${l.coins}</span><small>${qzLvLocked(l.id) ? 'С ' + l.level + ' ур.' : qzSeconds(l.id) + ' с'}</small>${qzLvLocked(l.id) ? '<i class="fa-solid fa-lock qz-lk"></i>' : ''}</button>`).join('');
    body.innerHTML = qzHead() + qzProg(d, d.ids.length)
        + (msg ? `<div class="qz-msg${ok ? ' ok' : ''}">${msg}</div>` : '')
        + `<div class="qz-sec"><i class="fa-solid fa-coins"></i>Выберите сложность</div><div class="qz-lvls n${lvOn.length}" style="grid-template-columns:repeat(${lvOn.length},minmax(0,1fr))">${lvls}</div>`
        + `<div class="qz-sec"><i class="fa-solid fa-layer-group"></i>Выберите тему</div>
        <button class="mix-link" data-qa="mix"><i class="fa-solid ${PG.lvl<10?'fa-lock':'fa-layer-group'}"></i> ${qzMixIds().length?'Темы подборки':'Моя подборка'} <span>${PG.lvl<10?'С 10-го уровня':qzMixIds().length?'Изменить · '+qzMixIds().length:'Настроить'}</span></button>
        <div class="qz-themes">${themes}</div>`
        + `<div class="qz-btns qz-stick qz-pick-actions">
            <div class="qz-unlock-note">${qzThemeHint()}</div>
            <button type="button" class="qz-btn sec" data-qa="today" aria-label="Назад к вопросам дня"><i class="fa-solid fa-arrow-left"></i>Назад</button>
            <div class="qz-start">${qzGoBtn(d)}</div></div>`;
    qzUpdateEdge();
}
function qzThemeHint(){
    if(QS.selT && !qzAvailable(QS.selT))
        return 'Тема «'+qzTheme(QS.selT).name+'» закрыта.<br>Чтобы её открыть, пройди эту тему в полёте.';
    return 'За финиш ты откроешь пройденную тему<br>и получишь до 20 новых вопросов.';
}
function qzGoBtn(d) {
    if (qzLvLocked(QS.selL)) return `<button type="button" class="qz-btn sec qz-locked" disabled><i class="fa-solid fa-lock"></i><span>С ${qzLevel(QS.selL).level}-ГО УРОВНЯ СОВЫ</span></button>`;
    if (QS.selT && !qzAvailable(QS.selT)) return `<button type="button" class="qz-btn sec qz-locked" disabled><i class="fa-solid fa-lock"></i><span>Карта ${cityForTopic(QS.selT)+1} · ${CITIES[cityForTopic(QS.selT)].name}</span></button>`;
    return `<button type="button" class="btn-bubo qz-btn" data-qa="pickgo"${QS.selT && QS.selL ? '' : ' disabled'}><i class="fa-solid fa-play"></i>${d.ids.length ? 'ПРОДОЛЖИТЬ' : 'НАЧАТЬ'}</button>`;
}
// карточки тем: сколько вопросов выбранной сложности пройдено из скольких
function qzThemeCards(lv,bank=qzCollectionData()) {
    const lk = qzLvLocked(lv);
    const ordered = ['all', ...(qzAvailable('mix')?['mix']:[]), ...new Set(CITIES.flatMap(c=>c.topics))];
    return ordered.map(id => {
        const t=qzTheme(id), i=cityForTopic(id), c=CITIES[i], blocked=!qzAvailable(id);
        const group=c?.topics.filter(topic=>cityForTopic(topic)===i);
        const section=group?.[0]===id ? `<div class="qz-city" style="color:${c.color}"><i class="fa-solid fa-${c.icon}"></i>${c.name}<span>${'Открыто '+group.filter(topicAvailable).length+' из '+group.length}</span></div>` : '';
        const pool = qzPool(t.id,bank).filter(q => !lv || q.lvl === lv), total = pool.length, left = pool.filter(q=>!bank.seen.has(q.id)).length, done = total - left, on = QS.selT === t.id;
        return section + `<button type="button" class="qz-th${t.id === 'all' || t.id==='mix' || group?.length === 1 ? ' wide' : group?.length === 2 ? ' pair' : ''}${on ? ' on' : ''}${left ? '' : ' empty'}" data-th="${t.id}" style="--tc:${t.col};--tcA:${t.col}55;--tcB:${t.col}22">`
            + `<span class="qz-thi"><i class="fa-solid ${t.icon}"></i></span><span class="qz-thtx"><span class="qz-thn">${t.name}</span><span class="qz-thc">${blocked ? total + ' ' + ruPlural(total,['вопрос','вопроса','вопросов']) : left ? 'Пройдено ' + done + '/' + total : (total ? 'Нет новых вопросов' : 'Пока нет вопросов')}</span><span class="qz-thb"><i style="width:${total ? Math.round(done / total * 100) : 0}%"></i></span></span>${lk || blocked ? '<i class="fa-solid fa-lock qz-thl"></i>' : '<i class="fa-solid fa-check qz-thk"></i>'}</button>`;
    }).join('');
}
function qzPickSync(lvChanged) {
    const b = qzBody(); if (!b) return;
    if (lvChanged) {
        const bank = qzCollectionData();   // сменили сложность — пересчитываем карточки тем; выбранная тема без вопросов этой сложности снимается
        const box = b.querySelector('.qz-themes'); if (box) box.innerHTML = qzThemeCards(QS.selL,bank);
        if (QS.selT && !qzLeft(QS.selT, QS.selL, bank)) QS.selT = '';
    }
    b.querySelectorAll('.qz-th').forEach(e => e.classList.toggle('on', e.dataset.th === QS.selT));
    b.querySelectorAll('.qz-lv').forEach(e => e.classList.toggle('on', e.dataset.lv === QS.selL));
    b.querySelector('.qz-unlock-note').innerHTML=qzThemeHint();
    const bx = b.querySelector('.qz-start'); if (bx) bx.innerHTML = qzGoBtn(quizDay());
}
function qzPickGo() {
    if (!QS.selT || !QS.selL) return;
    if (qzLvLocked(QS.selL) || !qzAvailable(QS.selT)) { qzPickSync(); return; }
    const d = quizDay();
    if (d.theme !== QS.selT || d.lvl !== QS.selL) { if (!d.shown) { d.cur = 0; d.ord = ''; } }
    d.theme = QS.selT; d.lvl = QS.selL; quizSaveDay(d);
    try { BuboStorage.setItem('bubo_quiz_lvl', QS.selL); BuboStorage.setItem('bubo_quiz_theme', QS.selT); } catch (e) {}
    QS.phase = 'ready'; qzStartQuestion();
}
// До второго подхода или до полуночи, если она наступит раньше.
let qzCountdown = 0;
function qzUpdateCountdown(d) {
    clearTimeout(qzCountdown);
    const el = document.getElementById('qzCountdown');
    if (!el || QS.phase !== 'done' || qzRoot.classList.contains('hidden')) return;
    const now = new Date(), midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
    const another = !d.start && d.nextAt < midnight;
    const seconds = Math.ceil(((another ? d.nextAt : midnight) - now.getTime()) / 1000);
    if (d.d !== qzToday() || seconds <= 0) {
        quizMenuBadge();
        qzRenderReady();
        return;
    }
    if (el.classList.contains('when')) {
        const minutes = Math.ceil(seconds/60), h = Math.floor(minutes/60), m = minutes%60;
        const left = h && m ? `${h} ч ${m} мин` : h ? `${h} ${ruPlural(h,['час','часа','часов'])}` : `${m} мин`;
        el.innerHTML = `<i class="fa-regular fa-clock"></i> ${another?'Второй подход':'Новые вопросы'} через ${left}`;
        qzCountdown = setTimeout(() => qzUpdateCountdown(d), 1000);
        return;
    }
    const time = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
        .map(n => String(n).padStart(2, '0')).join(':');
    el.innerHTML = `<i class="fa-solid ${another?'fa-clock':'fa-moon'}"></i><b>${time}</b>${another?'до второго':'до нового дня'}`;
    qzCountdown = setTimeout(() => qzUpdateCountdown(d), 1000);
}
function qzCurPlate(d) {
    const th = qzTheme(d.theme), lv = qzLevel(d.lvl);
    return `<div class="qz-cur" style="--tc:${th.col};--tcA:${th.col}55"><span class="qz-thi"><i class="fa-solid ${th.icon}"></i></span>
        <span class="qz-curt"><b>${th.name}</b><em style="color:${lv.col}">${lv.name}</em></span></div>`;
}
// две кнопки в ряд: назад к выбору темы и в главное меню
function qzNavRow(on) {
    const dis = on ? '' : ' disabled';
    return `<div class="qz-nav"><button type="button" class="qz-btn sec" data-qa="pick"${dis}><i class="fa-solid fa-arrow-left"></i>НАЗАД</button>`
        + `<button type="button" class="qz-btn sec" data-qa="close"${dis}><i class="fa-solid fa-house"></i>В МЕНЮ</button></div>`;
}
function qzRenderQ(reveal, d) {
    const body = qzBody(); if (!body) return;
    const q = QUIZ_QUESTIONS.find(x => x.id === d.cur) || QUIZ_QUESTIONS[0];
    const ord = (d.ord || 'ABCD').split('');   // ord[i] — какой исходный вариант стоит под буквой QZ_LETTERS[i]
    const corL = QZ_LETTERS[ord.indexOf(q.correct)], pickL = QS.pick, di = qzLevel(q.lvl);
    const idx = reveal ? d.ids.length - 1 : d.ids.length;
    const disabled = reveal || QS.phase !== 'answer' ? ' disabled' : '';
    const opts = QZ_LETTERS.map((L, i) => {
        const cls = reveal ? (L === corL ? ' ok' : L === pickL ? ' bad' : ' dim') : '';
        return `<button type="button" class="qz-o${cls}" data-qa="${L}"${disabled} style="--c:${QZ_BALL_COL[L]}">${qzOptionLetter(L)}<span>${q.options[ord[i]]}</span></button>`;
    }).join('');
    const balls = QZ_LETTERS.map(L => `<button type="button" class="qz-ball${reveal ? (L === corL ? ' ok' : L === pickL ? ' bad' : '') + (L === pickL ? ' picked' : '') : ''}" data-qa="${L}"${disabled} style="--c:${QZ_BALL_COL[L]}${qzTxt(L)}"><span class="qd-letter">${L}</span></button>`).join('');
    const C = 2 * Math.PI * 15;
    const ring = `<div class="qz-tm" id="qzTm"><svg viewBox="0 0 36 36"><circle class="bg" cx="18" cy="18" r="15"/><circle class="fg" id="qzTmFg" cx="18" cy="18" r="15" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="${C.toFixed(2)}"/></svg>${reveal?'':'<i class="fa-solid fa-eye" id="qzTmI"></i>'}<b><span id="qzTmN">${reveal?'0':''}</span></b></div>`;
    const ok = pickL === corL;
    const accent = ok ? '#58eab8' : '#ff728c';
    const title = ok ? 'Верно!' : pickL ? 'Неверно' : 'Время вышло';
    const last = qzBatchDone(d);
    const bonus = !reveal || !QS.bonus ? '' :
        `<div class="qd-extra">${last && d.perfectBonus && d.res.slice(d.start).every(Boolean) ? 'Без ошибок' : QZ_STREAK+' верных подряд'} +${QS.bonus} ${QZ_COIN}</div>`;
    const feedback = reveal ? `<div class="qd-verdict"><div><i class="fa-solid fa-circle-${ok?'check':'xmark'}"></i>${title}
        ${QS.answerXp?`<span>+${QS.answerXp} опыта</span>`:''}</div>${bonus}${qzWhy(q)}</div>
        <button type="button" class="btn-bubo qz-btn" data-qa="go"><i class="fa-solid ${last?'fa-flag-checkered':'fa-forward'}"></i>
        ${last ? (d.start?'ИТОГИ ДНЯ':'ИТОГИ ПОДХОДА') : 'СЛЕДУЮЩИЙ ВОПРОС'}</button>` : '';
    const hint = `<div class="qd-hint" id="qzNote">${reveal ? title : 'Прочитай вопрос'}</div>`;
    const win = document.getElementById('qzWin');
    const oldScroll = win.scrollTop;
    win.classList.toggle('busy', !reveal);
    body.innerHTML = qzHead() + qzCurPlate(d) + qzProg(d, idx)
        + `<div class="qz-card" style="--tc:${di.col}">
        ${ring}
        <div class="qz-q">${q.question}</div>${q.photo?'<div class="qp-daily">'+qzPhoto(q)+'</div>':''}
        <div class="qz-rew">${QZ_COIN}<span>За верный ответ <b>+${di.coins}</b></span></div>
        <div class="qz-opts">${opts}</div></div>
        <div class="qd-bottom${reveal ? ' pulsing' : ''}" style="--ac:${accent}">${hint}
        <div class="qz-abcd${reveal?' lock':' wait'}" id="qzAbcd">${balls}</div>
        ${feedback}${qzNavRow(reveal)}</div>`;
    win.scrollTop = reveal ? oldScroll : 0;
    if (!reveal) {
        // На небольших экранах сразу показываем вопрос и ответы с таймером.
        // Шапку можно вернуть прокруткой, размер шрифта и высота фото не меняются.
        const bounds = win.getBoundingClientRect();
        const cardTop = body.querySelector('.qz-card').getBoundingClientRect().top;
        const buttonsEnd = body.querySelector('.qz-abcd').getBoundingClientRect().bottom;
        const delta = Math.min(buttonsEnd - bounds.bottom + 18, cardTop - bounds.top - 10);
        if (delta > 0) win.scrollTop = delta / (parseFloat(getComputedStyle(win).zoom) || 1);
    }
    if (reveal) {
        const panel = body.querySelector('.qd-bottom');
        setTimeout(() => {
            if (!panel.isConnected) return;
            // До окончания подсветки не двигаем вопрос и варианты.
            panel.querySelector('.qz-abcd').remove();
            panel.querySelector('.qd-hint').remove();
            panel.classList.remove('pulsing');
            const next = panel.querySelector('[data-qa=go]');
            if (next && next.getBoundingClientRect().bottom > win.getBoundingClientRect().bottom - 12) {
                win.scrollTop = win.scrollHeight;
            }
        }, 1400);
    }
}
// таймер на обводке: при чтении кольцо заполняется голубым (5 с), потом убывает оранжевым — 10–25 с на ответ
function qzTick(timestamp) {
    cancelAnimationFrame(QS.raf);
    if (QS.phase !== 'read' && QS.phase !== 'answer') return;
    // Кольцо маленькое. Обновляем его до 30 раз/с, срок ответа сверяем с часами.
    if (timestamp && timestamp-QS.lastPaint<30) {
        QS.raf=requestAnimationFrame(qzTick);
        return;
    }
    QS.lastPaint=timestamp || 0;
    const t = (Date.now() - QS.t0) / 1000, C = 2 * Math.PI * 15;   // по настоящим часам: свернул игру — время всё равно шло
    const fg = document.getElementById('qzTmFg'), tm = document.getElementById('qzTm'), nb = document.getElementById('qzTmN'), ic = document.getElementById('qzTmI');
    if (QS.phase === 'read') {
        const k = Math.min(1, t / QZ_READ);
        if (fg) fg.setAttribute('stroke-dashoffset', (C * (1 - k)).toFixed(2));
        if (t >= QZ_READ) {
            QS.phase = 'answer'; QS.t0 += QZ_READ * 1000;   // время идёт от начала вопроса, даже если игру сворачивали
            const ab = document.getElementById('qzAbcd'); if (ab) ab.classList.remove('wait');
            qzBody()?.querySelectorAll('button.qz-o, button.qz-ball').forEach(b => b.disabled = false);
            const nt = document.getElementById('qzNote'); if (nt) { nt.textContent = 'Выбирай ответ'; }
            if (tm) tm.classList.add('ans'); if (ic) ic.style.display = 'none';
            try { AudioFX.playShazamArm && AudioFX.playShazamArm(); } catch (e) {}
        }
    }
    // При возвращении из фона могли закончиться сразу обе фазы.
    if (QS.phase === 'answer') {
        const duration = qzSeconds(QS.round?.lvl);
        const left = Math.max(0, duration - (Date.now() - QS.t0) / 1000);
        if (fg) fg.setAttribute('stroke-dashoffset', (C * (1 - left / duration)).toFixed(2));
        const seconds=String(Math.ceil(left));
        if (nb && nb.textContent!==seconds) nb.textContent=seconds;
        if (tm && tm.classList.contains('low')!==(left<=3)) tm.classList.toggle('low',left<=3);
        if (left <= 0) { qzAnswer(null); return; }
    }
    QS.raf = requestAnimationFrame(qzTick);
}
// в свёрнутой игре кадры не рисуются — таймер всё равно идёт: проверяем по часам и сразу при возвращении
setInterval(() => { if (document.hidden && (QS.phase === 'read' || QS.phase === 'answer')) qzTick(); }, 500);
document.addEventListener('visibilitychange', () => { if (!document.hidden && (QS.phase === 'read' || QS.phase === 'answer')) qzTick(); });
// во время вопроса кнопка/жест «назад» не уводит из игры
function qzTrapBack() { try { history.pushState({ qz: 1 }, ''); } catch (e) {} }
function qzLocksBack() {
    return QS.phase === 'read' || QS.phase === 'answer' || QS.phase === 'submitting';
}
function qzNavigateBack() {
    if (qzLocksBack()) return;
    if (QS.phase === 'pick') { qzRenderReady(); return; }
    const back = qzRoot?.querySelector('.qc-back');
    if (QS.phase === 'collection' && back) { back.click(); return; }
    closeQuiz();
}
window.addEventListener('popstate', () => { if (qzLocksBack()) qzTrapBack(); });
// Резерв существует только в памяти. Не меняет историю, счётчик или таймер.
let qzPrepared = null;
function qzChoiceKey(d) {
    return JSON.stringify([BuboStorage.activeVkId, pfLoad('bubo_profile', {})?.created, d.d, d.start, d.limit,
        d.ids, d.theme, d.lvl, d.theme === 'mix' ? qzMixIds() : null]);
}
function qzPrepareNext(d) {
    qzPrepared = null;
    if (d.ids.length + 1 >= d.start + d.limit) return;
    const next = {...d, ids:[...d.ids, d.cur]};
    const id = quizNextId(next);
    if (!id) return;
    const photo = QUIZ_QUESTIONS.find(q => q.id === id)?.photo;
    const entry = {key:qzChoiceKey(next), id};
    qzPrepared = entry;
    if (!photo) return;
    entry.image = new Image();
    entry.image.src = photo.src;
    entry.image.decode().catch(() => {
        if (qzPrepared === entry) entry.image = null;
    });
}

async function qzStartQuestion() {
    const d = quizDay();
    if (QS.phase === 'reveal' && QS.round) {
        if (qzBatchDone(QS.round)) { qzRenderReady(QS.round.d === d.d); return; }
        if (QS.round.d !== d.d) { qzRenderReady(); return; }
    }
    if (QS.phase === 'reveal' || QS.phase === 'ready' || QS.phase === 'idle') {
        if (qzBatchDone(d)) { qzRenderReady(); return; }
        if (!d.theme || !d.lvl) { qzRenderPick(); return; }
        if (!qzAvailable(d.theme)) {
            d.theme=''; d.cur=0; d.ord=''; d.shown=false; quizSaveDay(d); QS.selT='all';
            qzRenderPick(); return;
        }
        if (qzLvLocked(d.lvl)) {
            d.lvl = ''; d.cur = 0; d.ord = ''; d.shown = false; quizSaveDay(d); QS.selL = undefined;
            qzRenderPick('Выбери доступную сложность. Новые откроются с ростом уровня совы.'); return;
        }
        const key = qzChoiceKey(d);
        const prepared = !d.cur && qzPrepared?.key === key && !quizSeen().includes(qzPrepared.id) ? qzPrepared : null;
        qzPrepared = null;
        if (!d.cur) { d.cur = prepared?.id || quizNextId(d); d.ord = qzShuffleOrd(); }
        if (!d.cur) { d.theme = ''; quizSaveDay(d); QS.selT = ''; qzRenderPick('Новых вопросов этой сложности нет. Смени тему или сложность. Пополнить запас можно в полёте.'); return; }
        const photo=QUIZ_QUESTIONS.find(q=>q.id===d.cur)?.photo;
        let decoded;
        if(photo){
            const ticket={};
            QS.phase='loading';QS.round=ticket;
            const body=qzBody(), img=prepared?.image || new Image();
            // Оставляем текущую карточку на экране до декодирования новой.
            if (!prepared?.image) img.src=photo.src;
            let timeout;
            try{
                await Promise.race([img.decode(),new Promise((_,reject)=>{timeout=setTimeout(reject,12000)})]);
            }catch(e){
                if(QS.round!==ticket || QS.phase!=='loading')return;
                if (qzChoiceKey(quizDay()) === key) qzPrepared = {key, id:d.cur};
                QS.round=null;QS.phase='ready';
                body.innerHTML='<div class="qz-ready">Фото не загрузилось. Вопрос не засчитан.</div><button data-qa="go" class="btn-bubo qz-btn">Повторить</button><button data-qa="today" class="qz-btn sec">Назад</button>';
                return;
            }finally{clearTimeout(timeout)}
            if(QS.round!==ticket || QS.phase!=='loading')return;
            decoded = img;
            const now=quizDay();
            if(qzChoiceKey(now)!==key || now.shown || quizSeen().includes(d.cur)){
                QS.round=null;qzRenderReady();return;
            }
        }
        d.shown = true; quizSaveDay(d);
        QS.round = d;   // Отвечаем на показанный вопрос, даже если за эти секунды наступила полночь.
        QS.phase = 'read'; QS.pick = null; QS.t0 = Date.now(); qzTrapBack();
        try { AudioFX.thinkLv = d.lvl; if (AudioFX.mode !== 'think' && AudioFX._pendMode !== 'think') AudioFX.setMode('think', { fade: true }); } catch (e) {}   // своя музыка «на подумать» по уровню
        clearTimeout(QS.autoT);
        qzRenderQ(false, d);
        if (decoded) {
            const image = qzBody().querySelector('.qp-daily img');
            decoded.alt = image.alt;
            image.replaceWith(decoded);
        }
        QS.pickedRemaining=null;
        QS.t0 = Date.now();
        qzTick();
        qzPrepareNext(d);
    }
}
// ответ (L) или время вышло (null)
function qzAnswer(L) {
    if (QS.phase !== 'answer' && !(QS.phase === 'read' && L === null)) return;
    cancelAnimationFrame(QS.raf);
    qzPhotoClose();
    const d = quizDay(QS.round?.d);
    const q = QUIZ_QUESTIONS.find(x => x.id === d.cur);
    // В другой вкладке могли закончить вопрос или начать новый день.
    // После остановки таймера всегда оставляем доступный экран с навигацией.
    if (!q || !d.cur || d.ids.includes(d.cur) || qzBatchDone(d) ||
        (QS.round && (!d.shown || d.cur !== QS.round.cur || d.ord !== QS.round.ord))) {
        QS.round = null;
        qzRenderReady();
        return;
    }
    const ord = (d.ord || 'ABCD').split('');
    const ok = !!L && ord[QZ_LETTERS.indexOf(L)] === q.correct;
    const di = qzLevel(q.lvl);
    d.ids.push(q.id); d.res.push(ok ? 1 : 0);
    QS.bonus = 0;
    if (ok) {
        if (!d.streakBonus && d.res.length >= QZ_STREAK && d.res.slice(-QZ_STREAK).every(Boolean)) {
            d.streakBonus = QZ_STREAK_COINS;
            QS.bonus += d.streakBonus;
        }
        if (!d.perfectBonus && qzBatchDone(d) && d.res.slice(d.start).every(Boolean)) {
            d.perfectBonus = QZ_PERFECT_COINS;
            QS.bonus += d.perfectBonus;
        }
        d.earned += di.coins + QS.bonus;
        coinsAdd(di.coins + QS.bonus);
    }
    QS.answerXp = profOnQuiz(ok, q.lvl);
    quizMarkSeen(q.id);
    d.shown = false;
    quizSaveDay({ ...d, cur: 0, ord: '' });
    QS.phase = 'reveal'; QS.pick = L; QS.round = d;
    medals.answer(d,ok,QS.pickedRemaining);
    medals.resume();
    qzRenderQ(true, d);
    try {
        if (ok) { AudioFX.playThemeCollect(); Haptics.collectTheme(); }
        else { (AudioFX.playThemeLose || AudioFX.playHit).call(AudioFX); Haptics.hit(); }
    } catch (e) {}
    if (ok) qzGainFx(di.coins + QS.bonus);
    quizMenuBadge();

}
// заработали монеты: у счётчика «+N» справа от кружков всплывает прибавка, счётчик вспыхивает золотом, разлетаются искорки
function qzGainFx(n) {
    const w = document.getElementById('qzWin'), c = w && w.querySelector('.qz-cnt'); if (!c) return;
    // Эффект живёт в счётчике. При переходе к итогам они исчезают вместе.
    const ic = c.querySelector('.qz-coin') || c;
    const x = ic.offsetLeft + ic.offsetWidth / 2, y = ic.offsetTop;
    c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop');
    const g = document.createElement('div'); g.className = 'qz-gain';
    g.style.left = x + 'px'; g.style.top = (y - 18) + 'px'; g.innerHTML = '+' + n;
    c.appendChild(g); setTimeout(() => g.remove(), 950);
    for (let i = 0; i < 9; i++) {
        const s = document.createElement('i'); s.className = 'qz-spark';
        const a = Math.PI * 2 * i / 9 + Math.random() * 0.4, d = 14 + Math.random() * 10;
        s.style.left = x + 'px'; s.style.top = (y + ic.offsetHeight / 2) + 'px';
        s.style.setProperty('--dx', (Math.cos(a) * d).toFixed(1) + 'px'); s.style.setProperty('--dy', (Math.sin(a) * d).toFixed(1) + 'px');
        c.appendChild(s); setTimeout(() => s.remove(), 800);
    }
}
function qzPick(L) {
    if (QS.phase !== 'answer') return;
    if (Date.now() - QS.t0 >= qzSeconds(QS.round?.lvl) * 1000) { qzAnswer(null); return; }
    // кнопка проминается, от неё разлетаются звёздочки, и только потом показываем ответ
    QS.pickedRemaining=qzSeconds(QS.round?.lvl)*1000-(Date.now()-QS.t0);
    QS.phase = 'submitting'; cancelAnimationFrame(QS.raf);
    const w = document.getElementById('qzWin'), ab = document.getElementById('qzAbcd'), b = ab && ab.querySelector(`[data-qa="${L}"]`);
    w?.querySelectorAll('button.qz-o, button.qz-ball').forEach(el => el.disabled = true);
    try { AudioFX.playRouletteTick(); Haptics.vibrate(18); } catch (e) {}
    if (w && b) {
        b.classList.add('press');
        const wr = w.getBoundingClientRect(), r = b.getBoundingClientRect(), c = getComputedStyle(b).getPropertyValue('--c') || '#fff';
        const x = r.left - wr.left + r.width / 2, y = r.top - wr.top + w.scrollTop + r.height / 2;
        const rp = document.createElement('i'); rp.className = 'qz-ripple'; rp.style.left = x + 'px'; rp.style.top = y + 'px'; rp.style.setProperty('--c', c);
        w.appendChild(rp); setTimeout(() => rp.remove(), 500);
        for (let i = 0; i < 10; i++) {
            const s = document.createElement('i'); s.className = 'qz-star'; s.textContent = i % 2 ? '✦' : '★';
            const a = Math.PI * 2 * i / 10 + Math.random() * 0.5, d = 38 + Math.random() * 22;
            s.style.left = x + 'px'; s.style.top = y + 'px';
            s.style.setProperty('--s', (8 + Math.random() * 6).toFixed(0) + 'px'); s.style.setProperty('--c', i % 3 ? c : '#FFE08A');
            s.style.setProperty('--dx', (Math.cos(a) * d).toFixed(1) + 'px'); s.style.setProperty('--dy', (Math.sin(a) * d).toFixed(1) + 'px');
            w.appendChild(s); setTimeout(() => s.remove(), 650);
        }
    }
    QS.autoT = setTimeout(() => { if (QS.phase === 'submitting') { QS.phase = 'answer'; qzAnswer(L); } }, 260);
}
function openQuiz(e) {
    clearBonusBanners();
    if (e) e.stopPropagation();
    QS.selT = undefined; QS.selL = undefined;
    try { AudioFX.resume(); } catch (er) {}
    qzBuild();
    if (!qzBankReady) qzLoadBank().catch(() => {});
    // вопрос был показан и окно закрыли, не ответив, — он засчитывается как неотвеченный
    const d = quizDay();
    if (d.cur && d.shown) { d.ids.push(d.cur); d.res.push(0); quizMarkSeen(d.cur); d.cur = 0; d.ord = ''; d.shown = false; quizSaveDay(d); }
    qzRoot.classList.remove('hidden');
    qzRenderReady();
    try { if (AudioFX.mode !== 'quiz') { qzPrevMusic = AudioFX.mode; AudioFX.setMode('quiz', { fade: true }); } } catch (er) {}
}
function closeQuiz(e) {
    qzPrepared = null;
    if (e) e.stopPropagation();
    cancelAnimationFrame(QS.raf); clearTimeout(QS.autoT);
    clearTimeout(qzCountdown);
    qzPhotoClose();
    QS.phase = 'idle'; QS.round = null;
    if (qzRoot) qzRoot.classList.add('hidden');
    medals.resume();
    quizMenuBadge();
    if (attempts <= 0) window.logoAnimPlay?.();
    try { if (AudioFX.mode === 'quiz' || AudioFX._pendMode === 'quiz' || AudioFX.mode === 'think' || AudioFX._pendMode === 'think') AudioFX.setMode((AudioFX._wantMode && AudioFX._wantMode()) || (qzPrevMusic && qzPrevMusic !== 'quiz' && qzPrevMusic !== 'shop' ? qzPrevMusic : 'menu'), { fade: true }); } catch (er) {}
    try { updateHUDAll(); if (typeof shopSyncBtn === 'function') shopSyncBtn(); } catch (er) {}
}
function quizMenuBadge() {
    const b = document.getElementById('openQuizBtn'); if (!b) return;
    const on = quizDayLeft(); b.classList.toggle('has-q', on);
    const dot = document.getElementById('qzMenuBadge'); if (dot) dot.classList.toggle('hidden', !on);
}
(function () {
    const b = document.getElementById('openQuizBtn'); if (b) b.addEventListener('click', openQuiz);
    quizMenuBadge();
    // Загружаем темы заранее, в том числе для нового профиля.
    window.addEventListener('load', () => {
        qzLoadBank().catch(() => {});
    }, {once:true});
    setInterval(() => {
        if (document.hidden || tutorialSession || gameActive) return;
        quizMenuBadge();
        if(route.gold.month!==goldStamp())syncCityMenu();
        if (shRoot && !shRoot.classList.contains('hidden')) {
            shopEarnVisibility();
            const tile = shRoot.querySelector('[data-it="a1"]');
            if (tile && Number(tile.dataset.price) !== attemptPrice()) {
                shSure = null;
                shopRender();
            }
        }
        if (attempts <= 0) {
            updateMenuVisibility();
            if (!document.getElementById('gameOverModal').classList.contains('hidden')) renderAttemptExit();
        }
    }, 60000);
})();

// ---------- админка: список вопросов ----------
(function () {
    try {
        const st = document.createElement('style');
        st.textContent = '#adminModal .adq-acts{display:flex;gap:8px;flex:0 0 auto}'
            + '#adminModal .adq-btn{flex:1 1 0;display:flex;align-items:center;justify-content:center;gap:7px;padding:9px 10px;border-radius:12px;font:800 12px Onest,sans-serif;color:#fff;cursor:pointer;border:1px solid rgba(168,120,245,.55);background:rgba(120,44,233,.28)}'
            + '#adminModal .adq-btn.pri{background:linear-gradient(180deg,#FF9F1C,#FE7600);border-color:rgba(255,214,150,.85);box-shadow:0 0 9px rgba(254,118,0,.45)}'
            + '#adminModal .adq-card{flex:0 0 auto;padding:10px 12px;border-radius:14px;background:#1a0a30;border:1px solid rgba(120,44,233,.32);display:flex;flex-direction:column;gap:7px}'
            + '#adminModal .adq-card.seen{opacity:.55}'
            + '#adminModal .adq-head{display:flex;align-items:center;gap:6px}'
            + '#adminModal .adq-chip{font:800 10px Onest,sans-serif;text-transform:uppercase;letter-spacing:.04em;padding:3px 8px;border-radius:8px;background:rgba(120,44,233,.3);color:#C4A1FF}'
            + '#adminModal .adq-chip.seen{background:rgba(255,255,255,.08);color:rgba(237,229,248,.75)}'
            + '#adminModal .adq-num{margin-left:auto;font:800 11px Onest,sans-serif;color:rgba(196,161,255,.7)}'
            + '#adminModal .adq-q{font:800 13px/1.35 Onest,sans-serif;color:#fff}'
            + '#adminModal .adq-opts{display:grid;grid-template-columns:1fr 1fr;gap:5px}'
            + '#adminModal .adq-o{display:flex;align-items:center;gap:6px;padding:5px 7px;border-radius:9px;background:rgba(255,255,255,.04);border:1px solid rgba(120,44,233,.25);font:600 11.5px/1.25 Onest,sans-serif;color:rgba(237,229,248,.85);min-width:0}'
            + '#adminModal .adq-o b{flex:0 0 18px;height:18px;border-radius:50%;display:flex;align-items:center;justify-content:center;font:900 10px Onest,sans-serif;color:#fff}'
            + '#adminModal .adq-o.ok{background:rgba(34,197,94,.16);border-color:rgba(34,197,94,.7);color:#fff;font-weight:800}'
            + '#adminModal .adq-o.ok i{margin-left:auto;color:#22C55E}'
            + '#adminModal .adq-cnt{font:700 11px Onest,sans-serif;color:rgba(196,161,255,.75);flex:0 0 auto}'
            + '#adminModal .adq-list{display:flex;flex-direction:column;gap:10px;flex:0 0 auto}'
            + '#adminModal .adq-more{display:flex;align-items:center;justify-content:center;gap:8px;padding:10px;font:700 12px Onest,sans-serif;color:rgba(196,161,255,.75);flex:0 0 auto}';
        document.head.appendChild(st);
    } catch (e) {}
})();
// админка «Вопросы»: сверху фильтры по темам и уровням, список подгружается порциями при прокрутке
const QZA = { th: 'all', lv: '', shown: 0, list: [] };
function quizAdminHtml() {
    if (!qzBankReady) return '<div id="adqWait">Загружаем вопросы…</div>';
    const seen = quizSeen();
    const topics = [{id:'all',name:'Все темы'}, ...QZ_THEMES.filter(t=>t.id!=='all'), {id:'misc',name:'Разное'}];
    const chips = topics.map(t => {
        const n = t.id === 'all' ? QUIZ_QUESTIONS.length : QUIZ_QUESTIONS.filter(q => q.theme === t.id).length;
        return n ? `<option value="${t.id}" ${QZA.th === t.id ? 'selected':''}>${t.name} · ${n}</option>` : '';
    }).join('');
    const lvls = [{id:'',name:'Все сложности'}, ...QZ_LEVELS].map(l =>
        `<option value="${l.id}" ${QZA.lv===l.id ? 'selected':''}>${l.name}</option>`).join('');
    return `<div class="adm-sum"><span>Вопросов в базе / уже показано</span><b>${QUIZ_QUESTIONS.length} / ${seen.filter(id => QUIZ_QUESTIONS.some(q => q.id === id)).length}</b></div>`
        + `<div class="adq-acts"><button type="button" class="adq-btn pri" data-q="today"><i class="fa-solid fa-calendar-day"></i>Сбросить день</button>`
        + `<button type="button" class="adq-btn" data-q="reset"><i class="fa-solid fa-rotate-left"></i>Сбросить показанные</button></div>`
        + `<div class="adq-filt"><select aria-label="Тема" data-filter="th">${chips}</select><select aria-label="Сложность" data-filter="lv">${lvls}</select></div>`
        + `<div id="adqCount" class="adq-cnt"></div><div id="adqList" class="adq-list"></div><div id="adqMore" class="adq-more"><i class="fa-solid fa-spinner fa-spin"></i>Загрузка…</div>`;
}
function qzAdminCard(q, n, seen) {
    const was = seen.indexOf(q.id) >= 0, th = qzTheme(q.theme), lv = qzLevel(q.lvl);
    return `<div class="adq-card${was ? ' seen' : ''}"><div class="adq-head"><span class="adq-chip" style="color:${th.col};background:${th.col}22">${th.name}</span><span class="adq-chip" style="color:${lv.col}">${lv.name} · ${lv.coins}</span>${was ? '<span class="adq-chip seen">уже был</span>' : ''}<span class="adq-num">№${n + 1}</span></div>`
        + `<div class="adq-q">${q.question}</div>${qzPhoto(q,true)}${qzWhy(q)}<div class="adq-opts">`
        + QZ_LETTERS.filter(L => q.options[L] !== undefined).map(L => `<div class="adq-o${L === q.correct ? ' ok' : ''}"><b style="background:${QZ_BALL_COL[L]}">${L}</b><span>${q.options[L]}</span>${L === q.correct ? '<i class="fa-solid fa-check"></i>' : ''}</div>`).join('')
        + `</div></div>`;
}
function qzAdminMore(body) {
    const list = document.getElementById('adqList'), more = document.getElementById('adqMore'); if (!list) return;
    const seen = quizSeen(), from = QZA.shown, to = Math.min(QZA.list.length, from + 25);
    list.insertAdjacentHTML('beforeend', QZA.list.slice(from, to).map((q, i) => qzAdminCard(q, from + i, seen)).join(''));
    QZA.shown = to;
    if (more) more.style.display = QZA.shown < QZA.list.length ? '' : 'none';
}
function qzAdminFilter(body) {
    QZA.list = QUIZ_QUESTIONS.filter(q => (QZA.th === 'all' || q.theme === QZA.th) && (!QZA.lv || q.lvl === QZA.lv));
    QZA.shown = 0;
    const list = document.getElementById('adqList'); if (list) list.innerHTML = '';
    const c = document.getElementById('adqCount'); if (c) c.textContent = 'Найдено вопросов: ' + QZA.list.length;
    qzAdminMore(body);
}
// вызывается админкой после вставки вкладки
function quizAdminMount(body) {
    const wait = body.querySelector('#adqWait');
    if (wait) {
        qzLoadBank().then(() => {
            if (!wait.isConnected) return;
            wait.outerHTML = quizAdminHtml();
            quizAdminMount(body);
        }).catch(() => {
            wait.innerHTML = '<button class="adq-btn" type="button">Загрузить вопросы повторно</button>';
            wait.querySelector('button').onclick = () => quizAdminMount(body);
        });
        return;
    }
    qzAdminFilter(body);
    if (body.__adqBound) return;
    body.__adqBound = true;
    const panel = body.closest('.adm-panel') || body;
    body.addEventListener('change', (e) => {
        const field = e.target.dataset.filter;
        if (field !== 'th' && field !== 'lv') return;
        QZA[field] = e.target.value;
        qzAdminFilter(body);
        panel.scrollTop = 0;
    });
    // подгрузка при прокрутке: когда до конца списка остаётся меньше экрана
    panel.addEventListener('scroll', () => {
        if (!document.getElementById('adqList') || QZA.shown >= QZA.list.length) return;
        if (panel.scrollTop + panel.clientHeight > panel.scrollHeight - 300) qzAdminMore(body);
    }, { passive: true });
}
