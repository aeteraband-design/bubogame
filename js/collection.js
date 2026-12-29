// В истории видны только законченные ответы. Бронь и показ закрывают
// отбор на всех картах, но сами по себе не открывают решение в профиле.
function qzCollectionData() {
    const readIds = raw => {
        try {
            const ids = JSON.parse(raw || '[]');
            return Array.isArray(ids) ? ids.map(qzId).filter(qzValidId) : [];
        } catch { return []; }
    };
    const awarded = new Set(readIds(BuboStorage.getItem('bubo_quiz_collection')));
    const seen = new Map(), topics = new Map();
    for (const id of quizSeen()) {
        const item = route.journal[id];
        if (!item || item.result) seen.set(id, seen.size);
    }
    // Сохраняем также завершённые записи при переносе неполного старого списка.
    for (const [id, entry] of Object.entries(route.journal)) {
        if(entry.result && !seen.has(qzId(id))) seen.set(qzId(id), seen.size);
    }
    for (const id of PairBook.topics()) {
        if (id !== 'all') topics.set(id, {...qzTheme(id), played:[], cards:[], total:0, levels:QZ_LEVELS});
    }
    let collected = 0;
    for (const q of QUIZ_QUESTIONS) {
        const t = topics.get(q.theme);
        if (!t) continue;
        t.total++;
        if (seen.has(q.id)) t.played.push(q);
        if (awarded.has(q.id) || seen.has(q.id)) { t.cards.push(q); collected++; }
    }
    for (const t of topics.values()) t.played.sort((a,b) => seen.get(b.id) - seen.get(a.id));
    return {topics,seen,collected};
}

function qzHistoryBack() {
    const zoom = document.getElementById('qpZoom');
    if (zoom?.open) { zoom.close(); return true; }
    const back = document.querySelector('#pfPane .qc-back');
    if (!back || pfTab !== 'questions') return false;
    back.click(); return true;
}

async function qzOpenCollection(body) {
    const win = body.closest('#pfWin');
    body.innerHTML = '<section class="qc"><p class="qc-empty">Загружаем историю…</p></section>';
    const root = body.firstElementChild;
    try {
        await qzLoadBank();
        if (!root.isConnected) return;
        qzRenderHistory(win, root);
    } catch (e) {
        if (!root.isConnected) return;
        root.innerHTML = '<button type="button" class="qc-empty">Не удалось загрузить историю. Попробовать ещё раз</button>';
        root.firstElementChild.onclick = () => qzOpenCollection(body);
    }
}

function qzRenderHistory(win, root) {
    const { topics, seen, collected } = qzCollectionData();
    const history = [...topics.values()].filter(t => t.played.length);
    const played = history.reduce((s, t) => s + t.played.length, 0);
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
        root.innerHTML = (collected>played ? `<div class="qc-kept">Карточек в коллекции — ${pfFmt(collected)}.<br>Ответы открываются после игры.</div>` : '')
            + (played ? `<div class="qc-stats">
                <div>Вопросов сыграно<b>${pfFmt(played)}</b></div>
                <div>Тем в коллекции<b>${history.length}</b></div>
            </div>
            <div class="qc-cols"><span>Темы</span><span>Сыграно</span></div>
            <div class="qc-list">${history.map(t =>
                `<button type="button" class="qc-row" style="--qc:${t.col}" data-qc="topic" data-qc-topic="${t.id}">
                    <span class="qc-name"><i class="fa-solid ${t.icon}"></i><b>${t.name}</b></span>
                    <span>${t.played.length}<small> / ${t.total}</small>${meter(t.played.length, t.total)}</span>
                    ${icon('fa-chevron-right')}
                </button>`).join('')}</div>` :
                `<p class="qc-empty">${icon('fa-book-open')}Здесь появятся вопросы из полётов и Блица. После игры можно будет посмотреть ответы и пояснения.</p>`);
        win.scrollTop = origin;
    }

    function question(q) {
        if (!seen.has(q.id)) return '';
        const lv = qzLevel(q.lvl);
        const result = route.journal[q.id]?.result;
        const text = qzText;
        const outcome = result ? (result.timeout ? 'Время вышло' : result.ok ? 'Верно' : 'Ошибка') : '';
        const status = outcome ? `<b class="qc-result ${result.ok?'right':'miss'}">${outcome}</b>` : '';
        const picked = result?.chosen && !result.ok && result.chosen !== q.correct && q.options[result.chosen];
        const pic = q.photo&&!q.anagramRows ? `<button type="button" class="qc-zoom" data-qc="zoom" data-id="${q.id}">${icon('fa-magnifying-glass-plus')}Увеличить фото</button>` : '';
        return `<details data-card="${q.id}"><summary><small style="color:${lv.col}">${lv.name}${status}</small>
            ${qzPrompt(q.question)}${qzPhoto(q,true)}<div class="qc-hint">${icon('fa-eye')} Показать ответ</div></summary>
            <div class="qc-solution">
                ${picked?`<div class="qc-wrong">Твой ответ — ${text(picked)}</div>`:''}
                <div class="qc-answer">${icon('fa-check')}<span>${text(q.options[q.correct])}</span></div>
                ${qzWhy(q)}${pic}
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
            + (levels.length > 1 ? `<div class="ru-nav qc-levels"><div id="qcTabs" class="ru-tabs" role="group" aria-label="Сложность">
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
            const id = topic.id;
            overview();
            root.querySelector('[data-qc-topic="'+id+'"]')?.focus({preventScroll:true});
            return;
        }
        if (action === 'zoom') {
            const row = topic?.played.find(q=>q.id===qzId(b.dataset.id));
            if (row?.photo && seen.has(row.id)) qzPhotoZoom(row);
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
