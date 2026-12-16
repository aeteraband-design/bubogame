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
        // Остаток награды переносим в доступные уровни, сохраняя выданные карточки.
        const quota=wins*(QUIZ_REWARD/4)+(route.flights[id]?.oldWins||0);
        const groups=t.levels.map(lv=>{
            const cards=lv.pool.filter(q=>awarded.has(q.id));
            return {lv,cards,n:Math.max(cards.length,Math.min(lv.pool.length,starter[lv.id]+quota))};
        });
        const unlocked=q=>Math.min(t.total,10+4*q);
        // Для итогов сравниваем квоты до и после финиша, даже если банк загрузился позже.
        t.added=wins ? unlocked(quota)-unlocked(quota-QUIZ_REWARD/4) : 0;
        let left=unlocked(quota)-groups.reduce((sum,g)=>sum+g.n,0);
        while(left>0) for(const g of groups) if(left>0 && g.n<g.lv.pool.length){g.n++;left--}
        for (const {lv,cards,n} of groups) {
            const free=lv.pool.filter(q=>!awarded.has(q.id));
            // Перемешиваем типы заданий, чтобы иллюстрации попадались с самого начала.
            const photos=free.filter(q=>q.photo), texts=free.filter(q=>!q.photo);
            while(cards.length<n){
                const photo=photos.length && (!texts.length || cards.length%6===2);
                cards.push((photo?photos:texts).shift());
            }
            t.cards.push(...cards);
            keep.push(...cards.map(q => q.id));
        }
        t.next = Math.min(QUIZ_REWARD,t.total-t.cards.length);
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
    const { topics, seen } = qzCollectionData();
    const history = [...topics.values()].filter(t => t.played.length);
    const played = history.reduce((s, t) => s + t.played.length, 0);
    clearTimeout(qzCountdown);
    QS.phase = 'collection';
    body.innerHTML = '<section class="qc"></section>';
    win.scrollTop = 0;
    const root = body.firstElementChild;
    const icon = name => `<i class="fa-solid ${name}" aria-hidden="true"></i>`;
    let topic, filter, origin = 0;
    function header(title, back) {
        return `<header><button type="button" class="qc-back win-back" aria-label="${back}" data-qc="back">${icon('fa-arrow-left')}</button>
            <h2>${title}</h2></header>`;
    }
    function meter(n, total) {
        return `<span class="qc-meter"><i style="width:${n * 100 / total}%"></i></span>`;
    }
    function overview() {
        root.style.removeProperty('--topic-ink');
        topic = null;
        root.innerHTML = header('Моя коллекция', 'К выбору темы')
            + (played ? `<div class="qc-stats">
                <div>Сыграно вопросов<b>${played}</b></div>
                <div>Тем в коллекции<b>${history.length}</b></div>
            </div>
            <div class="qc-cols"><span>Темы</span><span>Сыграно</span></div>
            <div class="qc-list">${history.map(t =>
                `<button type="button" class="qc-row" style="--qc:${t.col}" data-qc="topic" data-qc-topic="${t.id}">
                    <span class="qc-name"><i class="fa-solid ${t.icon}"></i><b>${t.name}</b></span>
                    <span>${t.played.length}<small> / ${t.total}</small>${meter(t.played.length, t.total)}</span>
                    ${icon('fa-chevron-right')}
                </button>`).join('')}</div>` :
                `<p class="qc-empty">${icon('fa-book-open')}Здесь появятся сыгранные вопросы.<br>После игры можно будет посмотреть ответы и пояснения.</p>`);
        win.scrollTop = origin;
    }

    function question(q) {
        if (!seen.has(q.id)) return '';
        const lv = qzLevel(q.lvl);
        const text = `<small style="color:${lv.col}">${lv.name}</small>${q.question}${qzPhoto(q,true)}`;
        return `<details><summary>${text}<div class="qc-hint">${icon('fa-eye')} Показать ответ</div></summary>
            <div class="qc-solution">
                <div class="qc-answer">${icon('fa-check')}<span>${q.options[q.correct]}</span></div>
                ${qzWhy(q)}
            </div></details>`;
    }

    function detail() {
        const t = topic;
        root.style.setProperty('--topic-ink',t.col);
        const rows = t.played;
        const shown = filter ? rows.filter(q => q.lvl === filter) : rows;
        const levels = t.levels.filter(lv => rows.some(q => q.lvl === lv.id));
        const tabs = [{id:'', name:'Все', col:'#c4a1ff'}, ...levels];
        root.innerHTML = header(`<span style="color:${t.col}">${icon(t.icon)}</span> ${t.name}`, 'К списку тем')
            + (levels.length > 1 ? `<div class="ru-nav"><div id="qcTabs" class="ru-tabs" role="group" aria-label="Сложность">
                ${tabs.map(lv => `<button type="button" class="ru-tab" style="--c:${lv.col}" data-qc="level" data-qc-level="${lv.id}" aria-pressed="${filter === lv.id}">
                    ${icon(lv.id ? 'fa-circle' : 'fa-layer-group')}${lv.name}</button>`).join('')}
            </div></div>` : '')
            + `<div class="qc-list">${shown.map(question).join('')}</div>`;
        win.scrollTop = 0;
        syncSectionTabs(root.querySelector('#qcTabs'));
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
            const selected = history.find(t => t.id === b.dataset.qcTopic);
            if (!selected) return;
            origin = win.scrollTop;
            topic = selected;
            filter = '';
        } else if (action === 'level' && topic) {
            filter = b.dataset.qcLevel;
        } else return;
        detail();
    });
    overview();
}
