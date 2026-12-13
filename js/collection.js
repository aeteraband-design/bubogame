// Стартовые карточки и награды за полёты образуют единый банк викторины.
function qzCollectionLink() {
    return '<button type="button" class="qc-link" data-qa="collection"><i class="fa-solid fa-book-open"></i>Моя коллекция<i class="fa-solid fa-chevron-right"></i></button>';
}

// Индекс содержит только неизменяемые карточки. История и награды всегда из текущего профиля.
let qzBankIndex;
function qzIndexedPool(theme, level) {
    if (!qzBankIndex || qzBankIndex.size !== QUIZ_QUESTIONS.length) {
        const pools = new Map();
        for (const q of QUIZ_QUESTIONS) {
            const key = q.theme + '/' + q.lvl;
            if (!pools.has(key)) pools.set(key, []);
            pools.get(key).push(q);
        }
        qzBankIndex = {size:QUIZ_QUESTIONS.length, pools};
    }
    return qzBankIndex.pools.get(theme + '/' + level) || [];
}
function qzCollectionData() {
    const key = 'bubo_quiz_collection';
    let saved = '';
    try { saved = BuboStorage.getItem(key) || ''; } catch (e) {}
    let ids = [];
    try { ids = JSON.parse(saved || '[]'); } catch (e) {}
    // Собранные карточки остаются у игрока при перестановке или дополнении базы.
    // Само количество всегда определяется финишами в этом профиле.
    const awarded = new Set(Array.isArray(ids) ? ids : []);
    const history = quizSeen();
    const seen = new Map((Array.isArray(history) ? history : []).map((id, i) => [id, i]));
    const topics = new Map();
    const order = new Set([...FLIGHT_TOPICS, ...QZ_THEMES.map(t => t.id)]);
    for (const id of order) {
        if (id === 'all') continue;
        topics.set(id, { ...qzTheme(id), cards: [], played: [], total: 0, levels: QZ_LEVELS.map(l => ({ ...l, pool: [] })) });
    }
    for (const [id,t] of topics) {
        for (const lv of t.levels) {
            lv.pool = qzIndexedPool(id, lv.id);
            t.total += lv.pool.length;
            for (const q of lv.pool) if (seen.has(q.id)) t.played.push(q);
        }
    }
    const keep = [];
    const starter={s:4,l:3,m:2,x:1};
    for (const [id, t] of topics) {
        if (!t.total) { topics.delete(id); continue; }
        // В старом маршруте у уже открытой темы не было отдельного счётчика побед.
        const wins = (route.flights[id]?.wins || 0) + Number(route.previousTopics.includes(id));
        t.open = topicAvailable(id);
        t.city = CITIES[cityForTopic(id)];
        t.played.sort((a, b) => seen.get(b.id) - seen.get(a.id));
        t.next = 0;
        for (const lv of t.levels) {
            const n = Math.min(lv.pool.length, starter[lv.id]+wins*6);
            const cards=lv.pool.filter(q=>awarded.has(q.id));
            const free=lv.pool.filter(q=>!awarded.has(q.id));
            // Перемешиваем типы заданий, чтобы иллюстрации попадались с самого начала.
            const photos=free.filter(q=>q.photo), texts=free.filter(q=>!q.photo);
            while(cards.length<n){
                const photo=photos.length && (!texts.length || cards.length%6===2);
                cards.push((photo?photos:texts).shift());
            }
            t.cards.push(...cards);
            keep.push(...cards.map(q => q.id));
            t.next += Math.min(6, lv.pool.length - cards.length);
        }
    }
    const next = JSON.stringify(keep);
    if (next !== saved && (keep.length || saved)) {
        try { BuboStorage.setItem(key, next); } catch (e) {}
    }
    return { topics, seen, collected: keep.length };
}

function qzOpenCollection() {
    const body = qzBody(), win = document.getElementById('qzWin');
    if (!body || win.classList.contains('busy') || !['intro', 'ready', 'pick', 'done'].includes(QS.phase)) return;
    const prev = QS.phase, oldScroll = win.scrollTop;
    const { topics, seen, collected } = qzCollectionData();
    const played = [...topics.values()].reduce((s, t) => s + t.played.length, 0);
    clearTimeout(qzCountdown);
    QS.phase = 'collection';
    body.innerHTML = '<section class="qc"></section>';
    win.scrollTop = 0;
    const root = body.firstElementChild;
    const icon = name => `<i class="fa-solid ${name}" aria-hidden="true"></i>`;
    let topic, mode, filter, origin = 0;
    function header(title, back) {
        return `<header><button type="button" class="qc-back" aria-label="${back}" data-qc="back">${icon('fa-arrow-left')}</button>
            <h2>${title}</h2></header>`;
    }
    function meter(n, total) {
        return `<span class="qc-meter"><i style="width:${n * 100 / total}%"></i></span>`;
    }
    function setupList(position = 0) {
        const list = root.querySelector('.qc-list');
        list.scrollTop = position;
        function fade() {
            const edge = Math.min(36, list.clientHeight * .14);
            const depth = n => Math.min(edge, Math.max(0, n - 1)).toFixed(1) + 'px';
            list.style.setProperty('--fade-top', depth(list.scrollTop));
            list.style.setProperty('--fade-bottom', depth(list.scrollHeight - list.clientHeight - list.scrollTop));
        }
        list.addEventListener('scroll', fade, {passive:true});
        list.addEventListener('toggle', fade, true);
        list.addEventListener('load', fade, true);
        if (window.ResizeObserver) new ResizeObserver(fade).observe(list);
        fade();
    }

    function overview() {
        topic = null;
        root.innerHTML = header('Моя коллекция', 'К вопросам дня')
            + `<div class="qc-stats">
                <div><b>${collected}</b>Собрано</div>
                <div><b>${played}</b>Сыграно</div>
                <div><b>${QUIZ_QUESTIONS.length}</b>В базе</div>
            </div>
            <p class="qc-info">На старте в каждой теме по 10&nbsp;вопросов.<br>Каждый финиш добавляет до&nbsp;<b>24&nbsp;новых вопросов</b>.<br>Вопросы общие для всех режимов.</p>
            <div class="qc-cols"><span>Темы</span><span>Собрано</span><span>Сыграно</span></div>
            <div class="qc-list">${[...topics.values()].map(t =>
                `<button type="button" class="qc-row" style="--qc:${t.col}" data-qc="topic" data-qc-topic="${t.id}">
                    <span class="qc-name"><i class="fa-solid ${t.icon}"></i>
                        <span><b>${t.name}</b><small>${t.open ? 'Открыта' : icon('fa-lock') + ' ' + (t.city?.name || 'В «Обо всём»')}</small></span>
                    </span>
                    <span>${t.cards.length}<small> / ${t.total}</small>${meter(t.cards.length, t.total)}</span>
                    <span>${t.played.length}<small> / ${t.total}</small>${meter(t.played.length, t.total)}</span>
                    ${icon('fa-chevron-right')}
                </button>`).join('')}</div>`;
        setupList(origin);
    }

    function question(q) {
        const lv = qzLevel(q.lvl);
        const text = `<small style="color:${lv.col}">${lv.name}</small>${q.question}${qzPhoto(q,true)}`;
        if (!seen.has(q.id)) {
            return `<article>${text}<div class="qc-hint">${icon('fa-lock')} Ответ появится после игры</div></article>`;
        }
        return `<details><summary>${text}<div class="qc-hint">${icon('fa-eye')} Показать ответ</div></summary>
            <div class="qc-answer">${icon('fa-check')} ${q.options[q.correct]}</div>${qzWhy(q)}</details>`;
    }

    function detail() {
        const t = topic;
        const rows = t[mode];
        const shown = filter ? rows.filter(q => q.lvl === filter) : rows;
        const reward = t.next ? `За следующий финиш <b>+${t.next}</b>` : 'Все вопросы собраны';
        let empty = 'Пройди тему в полёте, чтобы открыть вопросы.';
        if (mode === 'played') {
            empty = 'Здесь появятся вопросы и ответы после игры в викторине.';
            if (filter && qzLvLocked(filter)) {
                const level = qzLevel(filter);
                empty = `Сложность «${level.name}» откроется с ${level.level}-го уровня совы.`;
            }
        }
        root.innerHTML = header(`<span style="color:${t.col}">${icon(t.icon)}</span> ${t.name}`, 'К списку тем')
            + `<p class="qc-info">${t.city ? t.city.name + ' · ' : ''}${reward}</p>
            <div class="qc-tabs" role="group" aria-label="Раздел">
                <button type="button" data-qc="cards" aria-pressed="${mode === 'cards'}">Собрано ${t.cards.length}</button>
                <button type="button" data-qc="played" aria-pressed="${mode === 'played'}">Сыграно ${t.played.length}</button>
            </div>
            <div class="qc-levels" role="group" aria-label="Фильтр по сложности">${t.levels.map(lv => {
                const count = rows.filter(q => q.lvl === lv.id).length;
                return `<button type="button" style="--qc:${lv.col}" data-qc="level" data-qc-level="${lv.id}" aria-pressed="${filter === lv.id}">
                    ${lv.name}<b>${count}<small> / ${lv.pool.length}</small></b></button>`;
            }).join('')}</div>
            <div class="qc-list">${shown.length ? shown.map(question).join('') : `<p class="qc-empty">${icon(mode === 'played' ? 'fa-book-open' : 'fa-feather')}${empty}</p>`}</div>`;
        setupList();
    }

    root.addEventListener('click', e => {
        const b = e.target.closest('[data-qc]');
        if (!b) return;
        const action = b.dataset.qc;
        if (action === 'back') {
            if (topic) { overview(); return; }
            if (prev === 'pick') qzRenderPick();
            else qzRenderReady();
            win.scrollTop = oldScroll;
            return;
        }
        if (action === 'topic') {
            origin = root.querySelector('.qc-list').scrollTop;
            topic = topics.get(b.dataset.qcTopic);
            mode = topic.played.length ? 'played' : 'cards';
            filter = '';
        } else if (action === 'level') {
            filter = filter === b.dataset.qcLevel ? '' : b.dataset.qcLevel;
        } else {
            mode = action;
        }
        detail();
    });
    overview();
}
