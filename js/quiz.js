// Единый банк для полёта, Блица и истории. Собирается один раз, по запросу.
const QUIZ_QUESTIONS = [];
const QUIZ_SEEN_KEY = 'bubo_quiz_seen';
const QZ_LETTERS = ['A', 'B', 'C', 'D'];
// Буква на экране обозначает позицию. Ключи ответов в банке и журнале остаются латинскими.
const QZ_LABELS = 'АБВГ';
// четыре разных цвета (без зелёного и красного — это «верно»/«неверно»), соседи по сетке не похожи: оранжевый, бирюзовый, синий, розовый; буквы белые
const QZ_BALL_COL = { A: '#FF7A00', B: '#00BFC4', C: '#2F5BFF', D: '#FF4FA3' };
let qzBankReady = false, qzBankRequest = null;
const qzSources = new Map();
// Зависшая сеть не должна навечно оставлять игрока перед карточкой.
// Лимит загрузки не входит во время чтения или ответа.
// Повтору нужен отдельный сетевой запрос. Иначе браузер присоединит
// его к зависшему запросу по тому же адресу, даже после удаления элемента.
const qzRetries=new Map();
function qzAssetURL(src){
    const retry=qzRetries.get(src);
    return retry?src+(src.includes('?')?'&':'?')+'retry='+retry:src;
}
function qzWaitForAsset(job,src){
    let timer;
    const timeout=new Promise((_,reject)=>{
        timer=setTimeout(()=>{
            if(src)qzRetries.set(src,(qzRetries.get(src)||0)+1);
            reject(new DOMException('Нет ответа от сервера','TimeoutError'));
        },12000);
    });
    return Promise.race([job,timeout]).finally(()=>clearTimeout(timer));
}
function qzLoadSource(src) {
    if (!qzSources.has(src)) {
        const script = document.createElement('script');
        // Темы независимы. Сборка запускается отдельно, после всех 25 тем.
        const request = new Promise((resolve,reject) => {
            script.async = true;
            script.src = qzAssetURL(src);
            script.onload = () => resolve();
            script.onerror = () => reject(new Error('Не загружен '+src));
            document.head.appendChild(script);
        });
        const job=qzWaitForAsset(request,src).catch(error=>{
            qzSources.delete(src);
            throw error;
        }).finally(()=>{
            script.onload=script.onerror=null;
            script.remove();
        });
        qzSources.set(src,job);
    }
    return qzSources.get(src);
}
// Отсутствие пакета нельзя принять за исчерпание вопросов.
async function qzAssemble(){
    const sources=[...document.querySelector('#qzSources').content.querySelectorAll('script')].map(s=>s.getAttribute('src'));
    const themes=sources.filter(src=>src.startsWith('quiz-new/'));
    const states=await Promise.allSettled(themes.map(qzLoadSource));
    const failed=states.find(it=>it.status==='rejected');
    if(failed)throw failed.reason;
    const ids=QZ_THEMES.filter(t=>t.id!=='all').map(t=>t.id);
    if(ids.length!==Object.keys(QZ_COUNTS).length||ids.some(id=>QZ_BANK[id]?.length!==QZ_COUNTS[id])){
        throw Error('Банк вопросов загружен не полностью');
    }
    await qzLoadSource(sources.find(src=>src.startsWith('js/quiz-bank-build.js')));
    if(QUIZ_QUESTIONS.length!==QZ_TOTAL)throw Error('Не удалось собрать банк вопросов');
    qzBankReady=true;
    window.dispatchEvent(new Event('quizbankready'));
}
function qzLoadBank() {
    if(!qzBankRequest)qzBankRequest=qzAssemble().catch(error=>{
        qzBankReady=false;
        QUIZ_QUESTIONS.length=0;
        // По тайм-ауту повторяем только недоставленные файлы.
        if(error.name!=='TimeoutError'){
            for(const key of Object.keys(QZ_BANK))delete QZ_BANK[key];
            qzSources.clear();
        }
        qzBankRequest=null;
        throw error;
    });
    return qzBankRequest;
}

function quizSeen() {
    const ids = JSON.parse(BuboStorage.getItem(QUIZ_SEEN_KEY) || '[]');
    if (!Array.isArray(ids)) throw Error('Не удалось прочитать историю вопросов');
    return ids.map(qzId).filter(qzValidId);
}
function quizMarkSeen(id) {
    const ids = quizSeen();
    if (!ids.includes(id)) {
        ids.push(id);
        BuboStorage.setItem(QUIZ_SEEN_KEY, JSON.stringify(ids));
    }
}
// Показ уже добавил ID в список просмотренных. При подтверждённом
// перезапуске снимаем оба ограничения, только если ответа ещё нет.
function quizReleaseUnanswered(id, key) {
    const entry = route.journal[id];
    if (!entry || entry.key !== key || entry.result) return;
    if (entry.shown) {
        const ids = quizSeen(), value = qzId(id);
        const keep = ids.filter(other => other !== value);
        if (keep.length !== ids.length) BuboStorage.setItem(QUIZ_SEEN_KEY, JSON.stringify(keep));
    }
    delete route.journal[id];
    AnswerLog.changed(route.journal);
}
function quizResetSeen() {
    // Только для лабораторного сброса. Незаконченные события остаются привязаны к полётам.
    const keep = Object.entries(route.journal).filter(([,e])=>!e.result);
    BuboStorage.transaction(()=>{
        route.journal = Object.fromEntries(keep);
        BuboStorage.setItem(QUIZ_SEEN_KEY,JSON.stringify(keep.filter(([,e])=>e.shown).map(([id])=>qzId(id))));
        if (!StorageManager.saveLocal()) throw Error('Не удалось сбросить историю');
    });
}
function qzTheme(id) { return (typeof QZ_THEMES !== 'undefined' && QZ_THEMES.find(t => t.id === id)) || { id: 'misc', name: 'Обо всём', icon: 'fa-brain', col: '#4ADE80' }; }
function qzLevel(id) { return (typeof QZ_LEVELS !== 'undefined' && QZ_LEVELS.find(l => l.id === id)) || { id: 'm', name: 'Средне', coins: 100, col: '#FACC15' }; }

(function () {
    // Загружаем темы заранее, в том числе для нового профиля.
    window.addEventListener('load', () => {
        if(!tutorialSession)qzLoadBank().catch(() => {});
    }, {once:true});
    setInterval(() => {
        if (document.hidden || tutorialSession || gameActive) return;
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
    const seen = new Set(quizSeen());
    const topics = [{id:'all',name:'Все темы'}, ...QZ_THEMES.filter(t=>t.id!=='all'), {id:'misc',name:'Разное'}];
    const chips = topics.map(t => {
        const n = t.id === 'all' ? QUIZ_QUESTIONS.length : QUIZ_QUESTIONS.filter(q => q.theme === t.id).length;
        return n ? `<option value="${t.id}" ${QZA.th === t.id ? 'selected':''}>${t.name} · ${n}</option>` : '';
    }).join('');
    const lvls = [{id:'',name:'Все сложности'}, ...QZ_LEVELS].map(l =>
        `<option value="${l.id}" ${QZA.lv===l.id ? 'selected':''}>${l.name}</option>`).join('');
    return `<div class="adm-sum"><span>Вопросов в базе / уже показано</span><b>${QUIZ_QUESTIONS.length} / ${QUIZ_QUESTIONS.filter(q => seen.has(q.id)).length}</b></div>`
        + `<div class="adq-acts"><button type="button" class="adq-btn" data-q="reset"><i class="fa-solid fa-rotate-left"></i>Сбросить показанные</button></div>`
        + `<div class="adq-filt"><select aria-label="Тема" data-filter="th">${chips}</select><select aria-label="Сложность" data-filter="lv">${lvls}</select></div>`
        + `<div id="adqCount" class="adq-cnt"></div><div id="adqList" class="adq-list"></div><div id="adqMore" class="adq-more"><i class="fa-solid fa-spinner fa-spin"></i>Загрузка…</div>`;
}
function qzAdminCard(q, n, seen) {
    const was = seen.has(q.id), th = qzTheme(q.theme), lv = qzLevel(q.lvl);
    return `<div class="adq-card${was ? ' seen' : ''}"><div class="adq-head"><span class="adq-chip" style="color:${th.col};background:${th.col}22">${th.name}</span><span class="adq-chip" style="color:${lv.col}">${lv.name} · ${lv.coins}</span>${was ? '<span class="adq-chip seen">уже был</span>' : ''}<span class="adq-num">№${q.number}</span></div>`
        + `<div class="adq-q">${qzEscape(q.question)}</div>${qzPhoto(q,true)}${qzWhy(q)}<div class="adq-opts">`
        + QZ_LETTERS.filter(L => q.options[L] !== undefined).map(L => `<div class="adq-o${L === q.correct ? ' ok' : ''}"><b style="background:${QZ_BALL_COL[L]}">${QZ_LABELS[QZ_LETTERS.indexOf(L)]}</b><span>${qzEscape(q.options[L])}</span>${L === q.correct ? '<i class="fa-solid fa-check"></i>' : ''}</div>`).join('')
        + `</div></div>`;
}
function qzAdminMore(body) {
    const list = document.getElementById('adqList'), more = document.getElementById('adqMore'); if (!list) return;
    const seen = new Set(quizSeen()), from = QZA.shown, to = Math.min(QZA.list.length, from + 25);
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
