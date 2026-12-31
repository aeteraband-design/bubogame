// ===== ПРОФИЛЬ ИГРОКА =====
// Локальная регистрация и вход через VK ID с отдельным сохранением в браузере,
// плашка игрока в главном меню и окно совы: уровень, очки обучения и навыки, характеристики, статистика, профиль.
// Уровень копится всегда (не сбрасывается с новым днём): опыт за значки темы, победы и ответы в викторине.
// Правила развития, цены и перенос старых ступеней — в training.js.
const PF_KEY = 'bubo_profile', PG_KEY = 'bubo_prog', PS_KEY = 'bubo_stats';
const PF_TUTORIAL_STEPS = ['flap', 'gate', 'heart', 'music', 'drink', 'drunk', 'food', 'overeat', 'icecream', 'freeze', 'feather', 'exhaust', 'skills', 'practice', 'narrow', 'blitz'];
const PF_TUTORIAL_STEP_VERSION = 4;
function pfLoad(k, d) { try { const v = JSON.parse(BuboStorage.getItem(k)); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } }
function pfStore(k, v) { try { BuboStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
function pfGet() { const p = pfLoad(PF_KEY, null); return p && p.nick ? p : null; }
function pfSet(p) { pfStore(PF_KEY, p); pfPlateSync(); }
function pfTutorialStep(profile) {
    const step = profile?.tutorialStep;
    const version = profile?.tutorialStepVersion;
    if (version === PF_TUTORIAL_STEP_VERSION) return PF_TUTORIAL_STEPS.includes(step) ? step : null;
    if (version === 2 || version === 3) {
        if (['feather', 'drunk', 'overeat', 'freeze'].includes(step)) return 'drink';
        return ['flap', 'gate', 'heart', 'music', 'skills', 'practice', 'narrow'].includes(step) ? step : null;
    }
    if (version !== undefined && version !== 1) return null;
    if (step === 'flap' || step === 'gate') return step;
    if (step === 'music' || step === 'feather') return 'music';
    return step === 'solo' ? 'drink' : null;
}
let PG = Object.assign({ xp: 0, lvl: 1, pts: 0, sk: {} }, pfLoad(PG_KEY, {}));
let PS = Object.assign({ q: 0, best: 0, themes: 0, att: 0, wins: 0, coins: 0, qzOk: 0, qzAll: 0, time: 0, days: 0, lastDay: '' }, pfLoad(PS_KEY, {}));
if (!PG.sk || typeof PG.sk !== 'object') PG.sk = {};

// ---- уровень: каждый следующий требует больше опыта ----
const PF_LV_MAX = 99;
const PF_XP = {
    question: 2, firstWin: 60, win: 30,
    tutorial: 50, tutorialCoins: 50,
    quiz: { s: 3, l: 4, m: 6, x: 8 }
};
function pfBaseNeed(L) { return Math.min(900, 100 + 60 * Math.min(L - 1, 4) + 20 * Math.max(0, L - 5)); }
// Надбавка за переход с 7-го уровня растёт по 10% до 50%. Округление до 5 опыта.
function pfNeed(L) {
    const tenths = 10 + Math.min(5, Math.max(0, L - 6));
    return Math.round(pfBaseNeed(L) * tenths / 50) * 5;
}
function pfLvInfo(xp, price = pfNeed) {
    let L = 1, r = Math.max(0, Math.floor(xp || 0));
    while (L < PF_LV_MAX && r >= price(L)) { r -= price(L); L++; }
    const need = price(L);
    return { L, cur: r, need, pct: L >= PF_LV_MAX ? 100 : Math.min(99, Math.floor(r / need * 100)) };
}
function pfCoinsFor(L) { return Math.min(60, 20 + 5 * L); }

// Оставляем опыт, накопленный внутри уровня. Смену порогов и возврат
// за старые ступени сохраняем одной транзакцией, без повторных наград.
function pfUpgradeProgress(old){
    if(old.v===7)return {profile:old,back:0};
    const prev=pfLvInfo(old.xp,pfBaseNeed);
    const lvl=Math.min(PF_LV_MAX,Math.max(prev.L,old.lvl||1));
    let xp=prev.L===lvl?prev.cur:0;
    for(let i=1;i<lvl;i++)xp+=pfNeed(i);
    return Training.upgrade(old,lvl,xp);
}
(function migrateProgress(){
    if(tutorialSession||BuboStorage.stopped||PG.v===7)return;
    try{
        const {profile,back}=pfUpgradeProgress(PG);
        BuboStorage.transaction(()=>{
            if(back)BuboStorage.setItem(COINS_KEY,String(coinsGet()+back));
            BuboStorage.setItem(PG_KEY,JSON.stringify(profile));
        });
        PG=profile;
        if(back)shopSyncBtn();
    }catch{
        BuboStorage.freeze('Не удалось перенести навыки. Сохранилась прежняя версия.');
    }
})();
bankFinishGold();
// Доли монеты переходят в следующую награду, даже после перезапуска.
let flightCoinBalance = 0, flightStartingCoins = 0;
function pfFlightCoins(base) {
    if(!tutorialSession&&FlightRing.practice())return 0;
    return saveFlightReward(()=>recordFlightCoins(base));
}
function recordFlightCoins(base){
    const hundredths = (PG.coinCarry || 0) + base * skRank('coins') * 2;
    PG.coinCarry = hundredths % 100;
    const earned = base + Math.floor(hundredths / 100);
    if (!tutorialSession) {
        const d = pfTodayXp();
        d.pickups = (d.pickups || 0) + 1;
        d.found = (d.found || 0) + earned;
        const flight=topicFlight(),sky=flight.quiz?.sky;
        flight.points.coins += earned;
        if(sky)sky.pickedCoins=(sky.pickedCoins||0)+earned;
        // Бонус навыка остаётся в кошельке, но не открывает штраф −5 раньше времени.
        flightCoinBalance += base;
    }
    coinsAdd(earned);
    if(!tutorialSession)pfAwards.update('coin',earned);
    pfSaveProg();
    return earned;
}


function pfSaveProg() { PG.v = 7; pfStore(PG_KEY, PG); }
let pfStatsDirty = false;
function pfStat(k, n) { PS[k] = (PS[k] || 0) + n; pfStatsDirty = true; }

// ---- опыт и новый уровень ----
function pfXpAdd(n) {
    n = Math.round(n || 0); if (n <= 0) return;
    PG.xp += n;
    const L = pfLvInfo(PG.xp).L, ups = [];
    while (PG.lvl < L) { PG.lvl++; ups.push(PG.lvl); }
    // в полёте опыт капает с каждым вопросом: сохраняем и обновляем плашку меню не сразу, а при выходе в меню (без лишней работы в полёте)
    if (ups.length || !pfFlying()) { pfSaveProg(); pfProgDirty = false; } else pfProgDirty = true;
    ups.forEach((lv, i) => pfLevelUp(lv, i));
    if(ups.length && !tutorialSession && PG.lvl>=99)medals.sync();
    if (pfFlying()) pfPlateDirty = true; else pfPlateSync();
    if (pfRoot && !pfRoot.classList.contains('hidden')) pfRenderHero();
}
let pfProgDirty = false, pfPlateDirty = false;
function pfFlying() { try { return !!gameActive; } catch (e) { return false; } }
setInterval(() => {
    if (pfProgDirty && !pfFlying()) { pfProgDirty = false; pfSaveProg(); }
    if (pfPlateDirty && !pfFlying()) { pfPlateDirty = false; pfPlateSync(); }
}, 500);
window.addEventListener('pagehide', () => { if (pfProgDirty) pfSaveProg(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && pfProgDirty) { pfProgDirty = false; pfSaveProg(); } });
function pfLevelUp(L, i) {
    const pts = Training.grant(PG,L), c = pfCoinsFor(L);
    PG.pts += pts; pfSaveProg();
    try { coinsAdd(c); } catch (e) {}
    try { StorageManager.save(); updateHUDAll(); } catch (e) {}
    const flying=pfFlying();
    const session=typeof collected!=='undefined'&&collected?.quiz;
    // Повышение за ответ или финиш показываем вместе с итогами.
    // Начисление не зависит от того, успела ли отрисоваться плашка.
    if(session&&(session.finishing||window.FlightQuiz?.frozen||session.complete&&session.unseen)){
        const reward=session.levelReward??={points:0,coins:0};
        reward.level=L;reward.points+=pts;reward.coins+=c;
        return;
    }
    setTimeout(() => {
        if(document.querySelector('#winModal:not(.hidden)')||BuboStorage.stopped)return;
        if (flying) {
            try {
                showFlightCue({onShow:()=>progressFeedback(false,true),title:'Новый уровень!',detail:`Уровень ${L} · +${c} монет`,icon:'fa-angles-up',color:'#C9A4FF'});
            } catch (e) {}
        } else pfLvToast(L, pts, c);
    }, i * 1400);
}
function pfLvToast(L, pts, c) {
    const host = document.getElementById('gameContainer') || document.body;
    const old = document.getElementById('pfLvUp'); if (old) old.remove();
    const el = document.createElement('div'); el.id = 'pfLvUp';
    const study=pts?'+'+pts+' '+pfPl(pts,['очко','очка','очков'])+' обучения · ':'';
    el.innerHTML = `<div class="lv-n">${L}</div><div><b>НОВЫЙ УРОВЕНЬ!</b><span>${study}+${c} монет</span>${L===10?'<span>Теперь до 3 запасных попыток</span>':''}</div>`;
    el.addEventListener('click', (e) => { e.stopPropagation(); el.remove(); openProfile('skills'); });
    ['pointerdown', 'touchstart'].forEach(ev => el.addEventListener(ev, e => e.stopPropagation()));
    host.appendChild(el);
    progressFeedback(false,true);
    setTimeout(() => { if (el.parentNode) el.remove(); }, 3700);
}
function pfPl(n, f) { n = Math.abs(n) % 100; const a = n % 10; return (n > 10 && n < 20) ? f[2] : a === 1 ? f[0] : (a >= 2 && a <= 4) ? f[1] : f[2]; }
function pfEsc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

// Счётчики хранятся вместе с опытом, отдельно от сбрасываемого маршрута.
function pfTodayXp() {
    const day = todayKey(), old = PG.daily;
    if (old?.day !== day) {
        PG.daily = { day, flightXp: 0, wins: 0, quiz: 0 };
    } else if (old.flightXp === undefined) {
        // В день обновления засчитываем уже полученные награды по прежним ставкам.
        // Суммарный опыт и кошелёк не меняем.
        const { q = 0, theme = 0, win = 0, extra = 0, previousThemes = 0, quiz = 0 } = old;
        const earned = q + 3 * theme - previousThemes + 100 * win + extra;
        PG.daily = {
            day, wins: win, quiz,
            flightXp: Math.max(0, earned)
        };
    }
    // До появления испытаний отдельного счётчика полёта не было.
    const d = PG.daily;
    if (d.flightQuestions === undefined) {
        const winsXp = d.wins ? PF_XP.firstWin + (d.wins - 1) * PF_XP.win : 0;
        d.flightQuestions = Math.max(0, Math.floor((d.flightXp - winsXp) / PF_XP.question));
    }
    return d;
}
function pfGrantFlightXp(daily, xp) {
    if (xp <= 0) return;
    daily.flightXp += xp;
    topicFlight().points.xp += xp;
    pfXpAdd(xp);
}
function pfOnFlightQuestion(progress) {
    if (tutorialSession) return;
    pfStat('q', 1);
    pfStat('themes', 1);
    const daily = pfTodayXp();
    daily.flightQuestions++;
    pfGrantFlightXp(daily, PF_XP.question);
    pfAwards.update('sign',progress);
}
function pfOnFlightWin() {
    if (tutorialSession) return;
    pfStat('wins', 1);
    const daily = pfTodayXp();
    daily.wins++;
    pfGrantFlightXp(daily, daily.wins === 1 ? PF_XP.firstWin : PF_XP.win);
    pfAwards.update('win');
}
function profOnQuiz(ok, level, blitz) {
    if (tutorialSession) return 0;
    pfStat('qzAll', 1);
    const d = pfTodayXp();
    const a = d.answers ??= {right:0,run:0,best:0,road:0};
    if (!ok) { a.run=0; return 0; }
    pfStat('qzOk', 1);
    a.right++;
    if(!blitz)a.road++;
    a.best=Math.max(a.best,++a.run);
    const xp = PF_XP.quiz[level] || 0;
    d.quiz += xp;
    pfXpAdd(xp);
    return xp;
}

// монеты, заработанные за всё время (для статистики)
(function () {
    try {
        const base = coinsAdd;
        coinsAdd = function (n) { base(n); if (n > 0) pfStat('coins', n); };
    } catch (e) {}
})();

// Списания считаем в момент гибели. Смена даты и ручная настройка попыток не являются поражением.
function pfRecordAttemptLoss() {
    pfStat('att', 1);
    PS.best = Math.max(PS.best || 0, score);
    // Пишем статистику вместе с потерянной попыткой в handleRunFailure.
    // Дату поражения определяет pfTodayXp. Таймер смены суток может
    // сработать уже после первого столкновения нового дня.
    if(!FlightRing.practice()){
        const daily=pfTodayXp();
        daily.losses=(daily.losses||0)+1;
        if(daily.losses===2){
            // Запасная попытка откладывает предложение, но не меняет результат первых двух.
            daily.shortStart=attemptAnswerStats().seen<4;
        }
        pfProgDirty=true;
    }
}

// ---- рекорд и время в полёте ----
(function () {
    let t0 = performance.now(), saveT = 0;
    setInterval(() => {
        let s, act;
        try { s = score; act = gameActive && !waitingFirstTap && !flightHeld && !window.FlightQuiz?.frozen; } catch (e) { return; }
        const now = performance.now(), dt = Math.min(2, (now - t0) / 1000); t0 = now;
        if (s > (PS.best || 0)) { PS.best = s; pfStatsDirty = true; }
        if (act && !document.hidden) {
            pfStat('time', dt);
            try { const d = todayKey(); if (PS.lastDay !== d) { PS.lastDay = d; pfStat('days', 1); } } catch (e) {}
        }
        if (pfStatsDirty && now - saveT > 4000) { saveT = now; pfStatsDirty = false; pfStore(PS_KEY, PS); }
    }, 250);
    window.addEventListener('pagehide', () => { if (pfStatsDirty) pfStore(PS_KEY, PS); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && pfStatsDirty) { pfStatsDirty = false; pfStore(PS_KEY, PS); } });
})();

// В профиле и меню показываем экипированную сову без временных эффектов полёта.
const PF_STYLE = { g: '168,85,247', c: '#A855F7', l: '#E9D5FF', s: '#5EEAD4' };
function pfTheme(el) {
    if (!el) return;
    const coat=owlLook.plumage, [light,mid,dark,shine]=coat.colors;
    const classic=coat.id==='classic';
    el.toggleAttribute('data-tinted', !classic);
    el.style.setProperty('--pfC', classic?PF_STYLE.c:mid);
    el.style.setProperty('--pfL', classic?PF_STYLE.l:light);
    el.style.setProperty('--pfS', classic?PF_STYLE.s:shine);
    el.style.setProperty('--pfDark', dark);
    el.style.setProperty('--pfInk', coat.ink);
}
function pfAvHTML(cls, extra) { return `<span class="pf-av ${cls || ''}" style="--g:${PF_STYLE.g}" ${extra || ''}><canvas></canvas></span>`; }
// Рисуем петлю взмахов по частям с ограничением времени на кадр.
const PF_FPS = 24;
const PF_FR = new Map();   // кадры: ключ «сова|ширина|высота|масштаб» → { n, L, f: [холсты], next }
const PF_Q = [];           // очередь дорисовки
function pfFrames(W, H, k, px) {
    const key = [owlLook.plumage.id,owlLook.hat.id,owlLook.hat.tone,owlLook.glasses.id,owlLook.glasses.tone,owlLook.hair.id,owlLook.hair.tone,owlLook.neck?.id,owlLook.pants?.id,owlLook.shoes?.id,W,H,k].join('|');
    let e = PF_FR.get(key);
    if (!e) {
        // После примерок не держим десятки анимаций прежней расцветки.
        if (PF_FR.size >= 6) PF_FR.delete(PF_FR.keys().next().value);
        const L = 1200;
        e = { W, H, k, px, L, look:owlLook, n: Math.max(8, Math.round(L / 1000 * PF_FPS)), f: [], next: 0, key };
        PF_FR.set(key, e);
        pfFrameMake(e);   // первый кадр — сразу
        PF_Q.push(e);
    }
    return e;
}
// При потере графики браузер возвращает пустые кадры прежнего размера.
// Дорисуем только те портреты, которые снова появляются на экране.
canvas.addEventListener('contextrestored',()=>{
    PF_FR.clear();PF_Q.length=0;
    for(const avatar of document.querySelectorAll('.pf-av'))avatar.__fi=-1;
});
function pfFrameMake(e) {
    if (e.next >= e.n || typeof window.__owlPortrait !== 'function') return false;
    const i = e.next++, c = document.createElement('canvas'); c.width = e.W; c.height = e.H;
    const g = c.getContext('2d'), w = e.W / e.px, h = e.H / e.px, ph = i / e.n, wing = 0.5 + 0.5 * Math.sin(Math.PI * 2 * ph);
    const previous=owlLook;
    owlLook=e.look;
    try { window.__owlPortrait(g, e.px, w / 2, h / 2, Math.min(w, h) * e.k, 'normal', wing, false, ph * e.L, 0, 0); } catch (er) {}
    finally { owlLook=previous; }
    e.f[i] = c;
    return true;
}
function pfFrameWork() {   // дорисовка кадров с ограничением по времени
    const t0 = performance.now();
    while (PF_Q.length && performance.now() - t0 < 4) {
        const e = PF_Q[0];
        if (PF_FR.get(e.key)!==e || !pfFrameMake(e)) PF_Q.shift();
    }
}
function pfPaintAv(el, t) {
    const cv = el && el.querySelector('canvas'); if (!cv) return;
    const now = performance.now();
    if (!el.__sz || now - el.__szT > 600) {   // размеры элемента меряем не чаще пары раз в секунду (замер заставляет браузер пересчитывать вёрстку)
        const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
        const dpr = Math.min(2, window.devicePixelRatio || 1), z = (el.getBoundingClientRect().width / w) || 1, px = Math.round(dpr * z * 100) / 100;
        el.__sz = { w, h, px, W: Math.round(w * px), H: Math.round(h * px) }; el.__szT = now;
    }
    const { W, H, px } = el.__sz;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; el.__fi = -1; }
    const e = pfFrames(W, H, +el.dataset.k || 1.2, px);
    let i = Math.floor(((t == null ? performance.now() : t) % e.L) / e.L * e.n);
    while (i > 0 && !e.f[i]) i--;
    const fr = e.f[i]; if (!fr || (el.__fi === i && el.__fk === e.key)) return;   // тот же кадр — не перерисовываем
    el.__fi = i; el.__fk = e.key;
    const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.drawImage(fr, 0, 0);
}
function pfPaintAll(root) { (root || document).querySelectorAll('.pf-av').forEach(el => pfPaintAv(el)); }
// один общий цикл для всех аватаров на экране (24 кадра в секунду); в полёте и в фоне не работает
(function () {
    let last = 0, list = [], listT = 0;
    const visible = (el) => {
        if (!el.offsetParent || !el.clientWidth) return false;
        if (el.closest('#profPlate')) { const ss = document.getElementById('startScreen'); if (!ss || ss.classList.contains('menu-under-pop') || document.documentElement.classList.contains('booting')) return false; }
        return true;
    };
    const tick = (t) => {
        requestAnimationFrame(tick);
        if (document.hidden) return;
        let fly = false; try { fly = gameActive; } catch (e) {}
        if (fly) { list = []; return; }
        if (PF_Q.length) pfFrameWork();
        if (t - last < 1000 / PF_FPS - 2) return;
        last = t;
        if (t - listT > 400) { listT = t; list = [...document.querySelectorAll('.pf-av')].filter(visible); }
        for (const el of list) { if (!el.isConnected) continue; pfPaintAv(el, t); }
    };
    requestAnimationFrame(tick);
})();

// ---- плашка игрока в главном меню ----
let pfPlate = null;
function pfPlateBuild() {
    const ss = document.getElementById('startScreen'); if (!ss || pfPlate) return;
    pfPlate = document.createElement('button'); pfPlate.type = 'button'; pfPlate.id = 'profPlate'; pfPlate.className = 'hidden'; pfPlate.title = 'Профиль';
    pfPlate.innerHTML = `<span class="pp-av"></span><span class="pp-mid"><span class="pp-top"><span class="pp-nick"></span><span class="pp-coins"><i class="fa-solid fa-coins"></i><b>0</b></span></span><span class="pp-row"><span class="pp-lv"></span><span class="pp-bar"><i></i></span><span class="pp-pct"></span></span></span>`;
    pfPlate.addEventListener('click', (e) => { e.stopPropagation(); openProfile(newClothes(pfGet()).length ? 'owl' : PG.pts > 0 ? 'skills' : 'owl'); });
    ss.insertBefore(pfPlate, ss.firstChild);
}
function pfAwardBadge() {
    if (!pfPlate || pfPlate.classList.contains('hidden') || tutorialSession) return;
    pfAwards.badge();
    const fresh=newClothes(pfGet()).length>0;
    pfPlate.classList.toggle('has-awards', fresh || PG.pts>0);
    pfPlate.title = [fresh && 'Новинки в гардеробе',PG.pts>0 && 'Доступны очки обучения'].filter(Boolean).join(' · ') || 'Профиль';
    pfPlate.querySelector('.pp-av').setAttribute('aria-label', pfPlate.title);
}
function pfPlateSync() {
    pfPlateBuild(); if (!pfPlate) return;
    const p = pfGet(), ss = document.getElementById('startScreen');
    const needsTutorial = !!p?.tutorialPending && !p.tutorialSkipped;
    document.documentElement.classList.toggle('needs-tutorial', needsTutorial);
    const menuLesson = document.getElementById('menuTutorialBtn');
    menuLesson.classList.toggle('hidden', !needsTutorial);
    document.getElementById('lessonReminder').classList.toggle('hidden', needsTutorial || p?.lessonReminderHidden || !pfTutorialStep(p));
    const rulesLesson = document.getElementById('rulesTutorialBtn');
    rulesLesson.classList.toggle('sec', !needsTutorial);
    rulesLesson.classList.toggle('btn-bubo', needsTutorial);
    rulesLesson.classList.toggle('tutorial-primary', needsTutorial);
    const lessonLabel = pfTutorialStep(p) ? 'Продолжить обучение' : 'Пройти обучение';
    const menuLabel = document.getElementById('menuTutorialLabel') || menuLesson.querySelector('span > span');
    const rulesLabel = document.getElementById('rulesTutorialLabel') ||
        [...rulesLesson.childNodes].find(node => node.nodeType === 3 && node.textContent.trim());
    if (menuLabel && menuLabel.textContent !== lessonLabel) menuLabel.textContent = lessonLabel;
    const rulesAction = needsTutorial ? lessonLabel.toUpperCase() : 'ОБУЧЕНИЕ';
    if (rulesLabel && rulesLabel.textContent !== rulesAction) rulesLabel.textContent = rulesAction;
    pfPlate.classList.toggle('hidden', !p); if (ss) ss.classList.toggle('has-prof', !!p);
    owlLook = savedLook(p);
    if (!p) return;
    pfTheme(pfPlate);
    pfPlateCoins();
    const info = pfLvInfo(PG.xp);
    pfPlate.querySelector('.pp-nick').textContent = p.nick;
    pfPlate.querySelector('.pp-lv').textContent = info.L + ' УР';
    pfPlate.querySelector('.pp-bar > i').style.width = info.pct + '%';
    pfPlate.querySelector('.pp-pct').textContent = info.pct + '%';
    const box = pfPlate.querySelector('.pp-av');
    if (!box.querySelector('.pf-av')) box.insertAdjacentHTML('afterbegin', pfAvHTML('', 'data-k="1.58"'));
    pfPlateFit();
    pfAwardBadge();
    pfPaintAv(box.querySelector('.pf-av'));
    pfNickFade();
}
// ширина плашки — до кнопок справа (лавка и рулетка), в широком меню её дополнительно ограничивает CSS
function pfPlateFit() {
    if (!pfPlate || pfPlate.classList.contains('hidden')) return;
    const sh = document.getElementById('openShopBtn'); if (!sh || !sh.offsetParent) return;
    const r = pfPlate.getBoundingClientRect(), z = (r.width / pfPlate.offsetWidth) || 1, br = sh.getBoundingClientRect();
    const w = Math.max(150, Math.min(320, (br.left - r.left) / z - 8));
    pfPlate.style.width = w.toFixed(1) + 'px';
}
// длинный ник плавно тает у монет (монеты всегда видны целиком)
function pfNickFade() {
    const n = pfPlate && pfPlate.querySelector('.pp-nick'); if (!n) return;
    n.classList.toggle('ov', n.scrollWidth > n.clientWidth + 1);
}
// монеты — прямо в плашке, рядом с ником (отдельная плашка монет в меню при профиле спрятана); прибавились — число подпрыгивает
let pfCoinsShown = -1;
function pfPlateCoins() {
    if (!pfPlate || pfFlying()) return;
    const c = coinsGet(); if (c === pfCoinsShown) return;
    const el = pfPlate.querySelector('.pp-coins'); if (!el) return;
    el.querySelector('b').textContent = pfFmt(c);
    pfNickFade();
    if (pfCoinsShown >= 0 && c > pfCoinsShown) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
    pfCoinsShown = c;
}
setInterval(pfPlateCoins, 400);
window.addEventListener('resize', () => { pfPlateFit(); setTimeout(() => { pfPlateFit(); if (pfPlate) { pfNickFade(); pfPaintAll(pfPlate); } }, 120); });

// ---- окно регистрации ----
let auRoot = null, auMode = 'reg';
let auVkId = '', auVkClose = null, auVkReturn = 'reg';
const AU_VK_SAVE_ERROR = 'Не удалось переключить профиль. Проверь настройки хранилища браузера и попробуй снова.';
function pfTogglePassword(button) {
    const input = button.parentNode.querySelector('input');
    const reveal = input.type === 'password';
    input.type = reveal ? 'text' : 'password';
    button.setAttribute('aria-label', reveal ? 'Скрыть пароль' : 'Показать пароль');
    button.innerHTML = '<i aria-hidden="true" class="fa-solid ' + (reveal ? 'fa-eye-slash' : 'fa-eye') + '"></i>';
}
function auBuild() {
    if (auRoot) return auRoot;
    const host = document.getElementById('gameContainer') || document.body;
    auRoot = document.createElement('div'); auRoot.id = 'authModal'; auRoot.className = 'hidden';
    host.appendChild(auRoot);
    ['click', 'pointerdown', 'touchstart', 'keydown'].forEach(ev => auRoot.addEventListener(ev, e => e.stopPropagation()));
    auRoot.addEventListener('click', (e) => {
        const b = e.target.closest('[data-au]'); if (!b) return;
        const a = b.dataset.au;
        if (a === 'eye') pfTogglePassword(b);
        else if (a === 'go') auSubmit();
        else if (a === 'vk') auOpenVk(auMode);
        else if (a === 'vkRetry') auStartVk();
        else if (a === 'vkBack') auBackVk();
        else if (a === 'mode') { auMode = auMode === 'reg' ? 'login' : 'reg'; auRender(); }
    });
    auRoot.addEventListener('input', (e) => { const f = e.target.closest('.pf-f'); if (f) f.classList.remove('bad'); const er = auRoot.querySelector('.pf-err'); if (er) er.textContent = ''; });
    auRoot.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); auSubmit(); } });
    return auRoot;
}
function auRender() {
    if (auVkClose) { auVkClose(); auVkClose = null; }
    if (auMode === 'vk' || auMode === 'vkNick') {
        auRenderVk();
        return;
    }
    const reg = auMode === 'reg';
    const tw = [[-44, -30, 8, 0], [46, -10, 7, .9], [38, 34, 6, 1.7]].map(([x, y, s, d]) => `<i class="pf-tw" aria-hidden="true" style="left:calc(50% + ${x}px - ${s / 2}px);top:calc(50% + ${y}px - ${s / 2}px);--s:${s}px;--d:${d}s">✦</i>`).join('');
    auRoot.innerHTML = `<div id="authWin" style="--pfC:${PF_STYLE.c};--pfL:${PF_STYLE.l};--pfS:${PF_STYLE.s}">
        <div class="au-emb">${pfAvHTML('round', 'data-k="1.34"')}<div class="pf-ring"></div>${tw}</div>
        <div class="pf-title"><b>${reg ? 'НОВЫЙ ИГРОК' : 'ВХОД'}</b><span>${reg ? 'Начни с классической совы. В полётах зарабатывай монеты и открывай новые облики.' : 'Войди в свой профиль совы'}</span></div>
        <div class="pf-fields">
            ${reg ? `<label class="pf-f" data-f="nick" style="--c:#C084FC"><i aria-hidden="true" class="fa-solid fa-user"></i><input id="auNick" aria-label="Никнейм" type="text" maxlength="16" placeholder="Никнейм" autocomplete="nickname" autocapitalize="off" spellcheck="false"></label>` : ''}
            <label class="pf-f" data-f="mail" style="--c:#5EEAD4"><i aria-hidden="true" class="fa-solid fa-envelope"></i><input id="auMail" aria-label="${reg ? 'Почта' : 'Почта или никнейм'}" type="email" maxlength="60" placeholder="${reg ? 'Почта' : 'Почта или никнейм'}" autocomplete="email" autocapitalize="off" spellcheck="false" inputmode="email"></label>
            <label class="pf-f" data-f="pass" style="--c:#FFB25C"><i aria-hidden="true" class="fa-solid fa-lock"></i><input id="auPass" aria-label="Пароль${reg ? ' (от 6 символов)' : ''}" type="password" maxlength="40" placeholder="Пароль${reg ? ' (от 6 символов)' : ''}" autocomplete="${reg ? 'new-password' : 'current-password'}"><button type="button" class="pf-eye" data-au="eye" aria-label="Показать пароль"><i class="fa-solid fa-eye"></i></button></label>
        </div>
        <div class="pf-err" role="status"></div>
        <button type="button" class="pf-main" data-au="go"><i aria-hidden="true" class="fa-solid ${reg ? 'fa-user-plus' : 'fa-right-to-bracket'}"></i>${reg ? 'СОЗДАТЬ ПРОФИЛЬ' : 'ВОЙТИ'}</button>
        <div class="pf-or">или</div>
        <button type="button" class="pf-vk" data-au="vk"><span class="vk-l" aria-hidden="true">VK</span>Войти через ВКонтакте</button>
        <div class="pf-link">${reg ? 'Уже есть аккаунт?' : 'Нет аккаунта?'}<button type="button" data-au="mode">${reg ? 'Войти' : 'Регистрация'}</button></div>
    </div>`;
    requestAnimationFrame(() => pfPaintAll(auRoot));
}
function auRenderVk() {
    const nick = auMode === 'vkNick';
    const heading = nick ? 'НИКНЕЙМ В ИГРЕ' : 'ВХОД ЧЕРЕЗ VK ID';
    auRoot.innerHTML = `<div id="authWin">
        <div class="pf-title"><b id="auVkHeading" tabindex="-1">${heading}</b></div>
        ${nick ? `<div class="pf-fields"><label class="pf-f" data-f="nick" style="--c:#C084FC"><i aria-hidden="true" class="fa-solid fa-user"></i><input id="auNick" type="text" maxlength="16" value="Сова" aria-label="Никнейм" autocomplete="nickname" autocapitalize="off" spellcheck="false"></label></div>
        <div class="pf-err" role="status"></div>
        <button type="button" class="pf-main" data-au="go"><i class="fa-solid fa-user-plus"></i>СОЗДАТЬ ПРОФИЛЬ</button>` :
        `<div class="pf-vk-status" id="auVkStatus" role="status" aria-atomic="true"></div>
        <div id="auVkWidget" hidden></div>
        <button type="button" class="pf-vk" data-au="vkRetry" hidden>Повторить вход</button>`}
        <div class="pf-note"><i class="fa-solid fa-circle-info"></i><span>Прогресс профиля VK хранится в этом браузере отдельно.</span></div>
        <div class="pf-link"><button type="button" data-au="vkBack">${BuboStorage.activeVkId ? 'Выйти из профиля VK' : 'Назад'}</button></div>
    </div>`;
    requestAnimationFrame(() => {
        const heading = document.getElementById('auVkHeading');
        if (heading) heading.focus({ preventScroll: true });
    });
}
function auVkStatus(message, retry = false) {
    document.getElementById('auVkStatus').textContent = message;
    document.getElementById('auVkWidget').hidden = true;
    auRoot.querySelector('[data-au="vkRetry"]').hidden = !retry;
}
function auStartVk() {
    if (auVkClose) auVkClose();
    if (!BuboVkAuth.supported) {
        auVkStatus('Вход через VK ID доступен в опубликованной игре.');
        return;
    }
    auVkClose = BuboVkAuth.render(document.getElementById('auVkWidget'), auVkStatus, id => {
        try {
            const profile = JSON.parse(BuboStorage.getForVk(id, PF_KEY));
            if (profile?.nick) { auSelectVk(id); return; }
        } catch (e) {
            auVkStatus(AU_VK_SAVE_ERROR, true);
            return;
        }
        auVkId = id;
        auMode = 'vkNick';
        auRender();
    });
}
function auOpenVk(returnMode, interrupted = false) {
    if (auBusy) return;
    auBuild();
    auVkReturn = returnMode;
    auMode = 'vk';
    auRender();
    auRoot.classList.remove('hidden');
    if (interrupted) auVkStatus('Вход через VK ID не завершился.', BuboVkAuth.supported);
    else auStartVk();
}
function auBackVk() {
    if (BuboStorage.activeVkId) {
        try { auSelectVk(''); } catch (e) { auBad('nick', AU_VK_SAVE_ERROR); }
        return;
    }
    auVkId = '';
    if (auVkReturn === 'profile') { closeAuth(); openProfile('prof'); return; }
    auMode = auVkReturn;
    auRender();
    auRoot.querySelector('[data-au="vk"]').focus();
}
function auSelectVk(id) {
    StorageManager.flushPending();
    BuboStorage.selectVk(id);
    location.reload();
}
function auSaveVkNick(nick) {
    const error = pfNickErr(nick);
    if (error) return auBad('nick', error);
    try {
        // Another tab may have created this profile while the nickname form was open.
        const existing = JSON.parse(BuboStorage.getForVk(auVkId, PF_KEY));
        if (!existing?.nick) {
            BuboStorage.setForVk(auVkId, PF_KEY, JSON.stringify({ nick, av: 'normal', created: Date.now(), vk: true, tutorialPending: true }));
        }
        auSelectVk(auVkId);
    } catch (e) { auBad('nick', AU_VK_SAVE_ERROR); }
}
async function pfHash(s) {
    try {
        const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('bubo:' + s));
        return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join('');
    } catch (e) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return 'd' + (h >>> 0).toString(16); }
}
const PF_NICK_RE = /^[A-Za-zА-Яа-яЁё0-9 _.\-]{3,16}$/, PF_MAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
function pfNickErr(n) { if (n.length < 3) return 'Никнейм — от 3 символов'; if (!PF_NICK_RE.test(n)) return 'В никнейме — буквы, цифры, пробел, _ . -'; return ''; }
function auBad(f, msg) {
    const el = auRoot.querySelector(`.pf-f[data-f="${f}"]`); if (el) { el.classList.add('bad'); const i = el.querySelector('input'); if (i) i.focus(); }
    const er = auRoot.querySelector('.pf-err'); if (er) er.textContent = msg;
    try { Haptics.hit(); } catch (e) {}
}
let auBusy = false;
async function auSubmit() {
    if (auBusy) return;
    const v = (id) => { const i = document.getElementById(id); return i ? i.value.trim() : ''; };
    const nick = v('auNick').replace(/\s+/g, ' '), mail = v('auMail'), pass = (document.getElementById('auPass') || {}).value || '';
    if (auMode === 'vkNick') { auSaveVkNick(nick); return; }
    if (auMode === 'login') {
        if (!mail) return auBad('mail', 'Введи почту или никнейм');
        if (!pass) return auBad('pass', 'Введи пароль');
        return auBad('mail', 'Профиль не найден на этом устройстве. Вход с других устройств появится вместе с сервером игры');
    }
    const ne = pfNickErr(nick); if (ne) return auBad('nick', ne);
    if (!PF_MAIL_RE.test(mail)) return auBad('mail', 'Проверь почту — например, owl@mail.ru');
    if (pass.length < 6) return auBad('pass', 'Пароль — от 6 символов');
    auBusy = true;
    const ph = await pfHash(pass);
    auBusy = false;
    const created = Date.now();
    pfSet({ nick, mail, ph, av: 'normal', created, vk: false, tutorialPending: true });
    if (pfGet()?.created !== created) {
        return auBad('nick', 'Не удалось сохранить профиль. Разреши хранение данных сайта в браузере и попробуй снова.');
    }
    try { AudioFX.playAttemptBonus(); Haptics.powerup(); } catch (e) {}
    closeAuth();
    pfWelcome(nick);
}
// приветствие говорит сова в логотипе — в своём облачке (одна подсказка, а не несколько поверх друг друга)
function pfWelcome(nick) {
    if (pfGet()?.tutorialPending) {
        window.__owlSayNext = null;
        window.logoAnimPlay?.('normal');
    } else {
        window.__owlSayNext = { id: 'welcome', text: `Привет, ${nick}! Летай, копи опыт и прокачивай сову` };
    }
    try { BuboStorage.setItem('bubo_hello_day', (() => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); })()); } catch (e) {}
}
function openAuth(mode) {
    auBuild();
    auVkId = BuboStorage.activeVkId;
    auMode = auVkId ? 'vkNick' : mode || 'reg';
    auRender();
    auRoot.classList.remove('hidden');
}
function closeAuth() {
    if (auVkClose) { auVkClose(); auVkClose = null; }
    if (auRoot) auRoot.classList.add('hidden');
    try { updateMenuVisibility(); } catch (e) {}
}

// ---- окно профиля ----
let pfRoot = null, pfTab = 'owl', pfSure = null, pfSureT = 0;

const PF_TABS = [
    { id: 'owl', name: 'Сова', icon: 'fa-feather', c: '#FE7600' },
    { id: 'skills', name: 'Навыки', icon: 'fa-graduation-cap', c: '#C084FC' },
    { id: 'awards', name: 'Цели', icon: 'fa-trophy', c: '#FFC53D' },
    { id: 'questions', name: 'Вопросы', icon: 'fa-book-open', c: '#7DD3FC' },
    { id: 'stats', name: 'Статистика', icon: 'fa-chart-simple', c: '#38BDF8' },
    { id: 'prof', name: 'Профиль', icon: 'fa-id-card', c: '#5EEAD4' }
];
function pfBuild() {
    if (pfRoot) return pfRoot;
    const host = document.getElementById('gameContainer') || document.body;
    pfRoot = document.createElement('div'); pfRoot.id = 'profModal'; pfRoot.className = 'hidden';
    pfRoot.innerHTML = `<div id="pfWin">
        <button type="button" class="pf-x" data-pf="close" aria-label="Закрыть"><i class="fa-solid fa-xmark"></i></button>
        <div class="pf-hero" id="pfHero"></div>
        <div class="pf-tabs ru-nav"><div class="ru-tabs" role="group" aria-label="Разделы профиля" id="pfTabs"></div></div>
        <div class="pf-pane" id="pfPane"></div>
        <div class="pf-foot"></div>
    </div>`;
    host.appendChild(pfRoot);
    ['click', 'pointerdown', 'touchstart', 'keydown'].forEach(ev => pfRoot.addEventListener(ev, e => e.stopPropagation()));
    pfRoot.addEventListener('click', (e) => {
        if (e.target === pfRoot) { closeProfile(); return; }
        const b = e.target.closest('[data-pf]'); if (!b) return;
        const a = b.dataset.pf;
        if (a.startsWith('info:') || a === 'skills-back' || (a.startsWith('tab:') && a.slice(4) !== pfTab)) pfFeedback();
        if (a === 'close') { if (!figureGallery.back()) closeProfile(); }
        else if (a.startsWith('tab:')) pfShowTab(a.slice(4));
        else if (a === 'shop') { closeProfile(); try { openShop(); } catch (er) {} }
        else if (a.startsWith('info:')) pfSkillInfo(a.slice(5),b);
        else if (a === 'skills-back') {
            const pane = document.getElementById('pfPane');
            pfRenderPane();
            const win = pane.closest('#pfWin'), scroll = Number(pane.dataset.skillScroll) || 0;
            const source = pane.querySelector('[data-pf="info:' + pane.dataset.skill + '"]');
            win.scrollTop = scroll;
            if (source) {
                // На дробном масштабе WebKit округляет scrollTop при каждом возврате.
                const drift = source.getBoundingClientRect().top - win.getBoundingClientRect().top - Number(pane.dataset.skillY);
                if (Math.abs(drift) > .5 && Math.abs(drift) <= 1) win.scrollTop = scroll + Math.sign(drift);
                source.focus({preventScroll:true});
            }
        }
        else if (a.startsWith('sk:')) pfSkTap(a.slice(3));
        else if (a === 'wardrobe') personalWardrobe.open();
        else if (a === 'figures') figureGallery.open();
        else if (a === 'eye') pfTogglePassword(b);
        else if (a === 'nick') pfSaveNick();
        else if (a === 'mail') pfSaveMail();
        else if (a === 'pass') pfSavePass();
        else if (a === 'vk') { closeProfile(); auOpenVk('profile'); }
        else if (a === 'vkOut') {
            try { auSelectVk(''); } catch (e) { pfToast(document.getElementById('pfWin'), AU_VK_SAVE_ERROR, 'bad'); }
        }
    });
    pfRoot.addEventListener('input', (e) => { const f = e.target.closest('.pf-f'); if (f) f.classList.remove('bad'); });
    pfRoot.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
        e.preventDefault(); const id = e.target.id;
        if (id === 'pfNick') pfSaveNick(); else if (id === 'pfMail') pfSaveMail(); else pfSavePass();
    });
    return pfRoot;
}
function pfFeedback(reward = false) {
    try { reward ? AudioFX.playAttemptBonus() : AudioFX.playRouletteTick(); } catch {}
    if (reward) Haptics.powerup();
    else Haptics.vibrate(18);
}
function pfFitHeroNick() {
    const nick=document.querySelector('#pfHero .pf-nick');
    if (!nick?.clientWidth) return;
    nick.style.fontSize='';
    for (let size=20; size>=15 && nick.scrollWidth>nick.clientWidth; size--)
        nick.style.fontSize=size+'px';
}
window.addEventListener('resize',pfFitHeroNick);
function pfRenderHero() {
    const h = document.getElementById('pfHero'); const p = pfGet(); if (!h || !p) return;
    pfTheme(document.getElementById('pfWin'));
    const info = pfLvInfo(PG.xp), max = info.L >= PF_LV_MAX;
    const tw = [[-40, -32, 7, 0], [42, -22, 6, 1.1], [36, 34, 5, .5]].map(([x, y, s, d]) => `<i class="pf-tw" style="left:calc(50% + ${x}px - ${s / 2}px);top:calc(50% + ${y}px - ${s / 2}px);--s:${s}px;--d:${d}s">✦</i>`).join('');
    h.innerHTML = `<div class="pf-hav" data-pf="tab:prof" title="Открыть профиль">${pfAvHTML('round', 'data-k="1.34"')}<div class="pf-ring"></div>${tw}</div>
        <div class="pf-hinfo"><div class="pf-nick">${pfEsc(p.nick)}</div>
            <div class="pf-lvrow">
                <span class="pf-lvl">УРОВЕНЬ ${info.L}</span>
                <span class="pf-xpn" aria-label="Опыт">${max ? 'максимум' : `${info.cur} / ${info.need}`}</span>
                <button type="button" class="pf-ptschip${PG.pts > 0 ? '' : ' hidden'}" data-pf="tab:skills" aria-label="Очки обучения, ${PG.pts}"><i class="fa-solid fa-graduation-cap"></i>${PG.pts}</button>
            </div>
            <div class="pf-xpbar"><i style="width:${info.pct}%"></i></div></div>`;
    pfFitHeroNick();
    pfPaintAll(h);
    pfRenderTabs();
}
function pfRenderTabs() {
    const t = document.getElementById('pfTabs'); if (!t) return;
    const fresh=newClothes(pfGet()).length>0;
    const dots = {skills: PG.pts};
    document.querySelector('#pfWin .pf-foot [data-pf=wardrobe]')?.classList.toggle('has-new',fresh);
    pfAwardBadge();
    const tabs = PF_TABS.map(x => `<button type="button" class="ru-tab pf-tab${x.id === pfTab ? ' on' : ''}" aria-pressed="${x.id === pfTab}" data-pf="tab:${x.id}" style="--c:${x.c}"><i class="fa-solid ${x.icon}"></i><span>${x.name}</span>${x.id==='owl' && fresh ? '<i class="wardrobe-dot" aria-label="Новинки в гардеробе"></i>' : dots[x.id] > 0 ? `<i class="wardrobe-dot" aria-label="${x.id==='skills'?'Очки обучения':'Награды'} · ${dots[x.id]}"></i>` : ''}</button>`).join('');
    if(t._tabs!==tabs){
        t.innerHTML=tabs;
        t._tabs=tabs;
    }
    syncSectionTabs(t,true);
}
function pfShowTab(id) {
    if (!PF_TABS.some(x => x.id === id)) id = 'owl';
    pfTab = id; pfSure = null; pfRenderTabs(); pfRenderPane();
    document.getElementById('pfWin').scrollTop = 0;
}
function pfFmt(n) { return String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
function pfCard(icon, c, val, lbl, plus) { return `<div class="pf-card" style="--c:${c}"><i class="fa-solid ${icon}"></i><div class="pf-cv"><b>${val}</b><span>${lbl}</span></div>${plus ? `<button type="button" class="pf-plus" data-pf="${plus}" aria-label="Пополнить"><i class="fa-solid fa-plus"></i></button>` : ''}</div>`; }
function pfFlightRecords() {
    const ids=PairBook.topics();
    const maps=CITIES.map((c,i)=>{
        const {total,stars}=FlightScore.city(c);
        const row=(name,n,points)=>`<span>${name}</span><b><i class="fa-solid fa-star"></i> ${n}</b><strong>${points ? pfFmt(points) : '—'}</strong>`;
        return `<details><summary>${row(c.name,stars+' / '+(3*ids.length),total)}<i class="fa-solid fa-chevron-down"></i></summary>
            ${ids.map(id=>{
                const f=PairBook.get(i,id,false)||{best:0,bestScore:0};
                return `<div>${row(qzTheme(id).name,f.best+' / 3',f.bestScore)}</div>`;
            }).join('')}</details>`;
    }).join('');
    return `<div class="pf-sec" style="--c:#FFD164"><i class="fa-solid fa-star"></i>Рекорды по картам</div>
        <div class="pf-records">${maps}<p>До ${pfFmt(FlightScore.max)} очков за тему и ${pfFmt(FlightScore.max * ids.length)} за карту. Здесь собраны лучшие результаты. Нажми на карту, чтобы увидеть темы.${Object.values(route.pairs).some(f=>f.best&&!f.bestScore)?' Звёзды за старые победы сохранены. Очки считаются с обновления.':''}</p></div>`;
}
function pfStatTile(icon, c, lbl, val) { return `<div class="pf-st" style="--c:${c}"><span><i class="fa-solid ${icon}"></i>${lbl}</span><b>${val}</b></div>`; }
function pfSkillOffer(s,coins){
    const rank=skRank(s.k);
    if(rank>=PF_SK_MAX)return {s,rank,group:2};
    const price=pfSkCost(s,rank),level=PG.lvl<price.level?price.level:0;
    const points=price.pts-PG.pts,money=price.coins-coins;
    const needs=[];
    if(points>0)needs.push(points+' '+ruPlural(points,['очко','очка','очков']));
    if(money>0)needs.push(money+' '+ruPlural(money,['монета','монеты','монет']));
    return {s,rank,price,level,needs,group:level||needs.length?1:0};
}
function pfTrainingHint(){
    const next=PG.lvl+1,n=Training.grant(PG,next);
    return n?'За уровень '+next+' +'+n+' '+pfPl(n,['очко','очка','очков']):'Все '+Training.cap+' очков начислены';
}
function pfSkillValue(s,rank){
    switch(s.k){
        case 'shield':return skDecimal(ADMIN_CFG.shieldSec+rank/2)+' с защиты';
        case 'coins':return rank?'Монеты +'+rank*2+'%':'Без прибавки';
        case 'stam':return rank?'Расход −'+rank*2+'%':'Обычный расход';
        case 'focus':return rank?'Расход −'+rank*2+'%':'Обычный расход';
        case 'reach':return rank?'Подбор +'+rank+'%':'Обычный радиус';
    }
    const reduction=PF_SHORTER[rank];
    if(s.k==='drunk')return (ADMIN_CFG.drunkEvery+pfExtraPortions('drunk',rank))+'-й напиток'+(rank?' · −'+reduction+'%':'');
    const effect=s.k==='cold'?'freeze':'overeat';
    const trigger=ADMIN_CFG[effect+'Every']+pfExtraPortions(s.k,rank);
    const seconds=ADMIN_CFG[effect+'Sec']*(100-PF_SHORTER[rank])/100;
    if(s.k==='cold'&&route.current===2)return skDecimal(5*(100-PF_SHORTER[rank])/100)+' с · '+(rank>=PF_SK_MAX?'3 касания':'5 касаний');
    if(s.k==='cold')return rank?(rank>=6?'−'+reduction+'% · +1 порция':'Время −'+reduction+'%'):'Обычное время';
    return trigger+'-я порция · '+skDecimal(seconds)+' с';
}
// На карточке и в подробностях — одно и то же кольцо из десяти делений.
function pfSkillRing(s, r, showRank = false) {
    const R = 29, C = 2 * Math.PI * R, seg = C / PF_SK_MAX, gap = 5;
    const arcs = Array.from({length:PF_SK_MAX}, (_, i) =>
        `<circle cx="33" cy="33" r="${R}" fill="none" stroke="${i<r?s.col:'rgba(255,255,255,.13)'}" stroke-width="4" stroke-linecap="round"
            stroke-dasharray="${(seg-gap).toFixed(2)} ${(C-seg+gap).toFixed(2)}" transform="rotate(${-90+i*360/PF_SK_MAX+gap/C*180} 33 33)"${i<r?` style="filter:drop-shadow(0 0 3px ${s.col})"`:''}/>`).join('');
    return `<div class="sk-ring"><svg aria-hidden="true" viewBox="0 0 66 66">${arcs}</svg>
        <div class="sk-ic"><i class="fa-solid ${s.icon}"></i></div>
        ${showRank?`<span class="sk-rk">${r} / ${PF_SK_MAX}</span>`:''}</div>`;
}
function pfSkillPrice({pts, coins}) {
    return `<div class="sk-price">
        <span role="img" aria-label="${pts} ${ruPlural(pts,['очко','очка','очков'])} обучения"><i class="fa-solid fa-graduation-cap"></i>${pts}</span>
        <span role="img" aria-label="${coins} ${ruPlural(coins,['монета','монеты','монет'])}"><i class="fa-solid fa-coins"></i>${coins}</span>
    </div>`;
}
function pfSkillSummary(s, r) {
    const {price, level, needs} = pfSkillOffer(s,coinsGet());
    const now = `<div class="sk-now">Сейчас<b>${pfSkillValue(s,r)}</b></div>`;
    const title = `<div class="sk-identity">${pfSkillRing(s,r)}
        <div><h3>${s.name}</h3><span class="sk-caption">${r?`Ступень ${r} из ${PF_SK_MAX}`:'Навык ещё не изучен'}</span></div></div>`;
    if (!price) return `${title}<div class="sk-compare">${now}<div class="sk-complete"><i class="fa-solid fa-crown"></i> Максимум</div></div>`;
    const state = level ? `С ${level}‑го уровня совы` : needs.length ? 'Ещё '+needs.join(' и ') : 'Можно изучить';
    return `${title}<div class="sk-compare">${now}<i class="fa-solid fa-arrow-right"></i>
            <div class="sk-after">Ступень ${r+1}<b>${pfSkillValue(s,r+1)}</b></div></div>
        <div class="sk-terms"><span><i class="fa-solid ${level?'fa-lock':needs.length?'fa-circle-info':'fa-check'}"></i>${state}</span>${pfSkillPrice(price)}</div>`;
}
function pfSkillInfo(key,source) {
    const s = PF_SK.find(x=>x.k===key);
    if (!s || pfTab !== 'skills') return;
    clearTimeout(pfSureT);
    pfSure = null;
    const inherited=[];
    if(PG.drinkFloor>skRank('cold'))inherited.push('опьянение короче на '+PF_SHORTER[PG.drinkFloor]+'%');
    if(PG.visionFloor>skRank('cold'))inherited.push('видения короче на '+PF_SHORTER[PG.visionFloor]+'%');
    const kept=inherited.length?' Сохранён прежний бонус. '+inherited.join(', ').replace(/^./,ch=>ch.toUpperCase())+'. Учитывается лучший результат.':'';
    const oldVision=PG.visionFloor===PF_SK_MAX&&skRank('drunk')<PF_SK_MAX?' Прежняя защита от видений уже на максимуме.':'';
    const desc = {
        cold:['Холод, опьянение, гиперактивность, галлюцинации, миражи, дрёма и атака пчёл длятся меньше.',
            'С 6-й ступени можно съесть ещё одно особое угощение.',
            'На 10-й взмахи на морозе сильнее, глыба разбивается за три касания, пчёлы не ранят, дрёма слабее, а шанс второго взмаха после энергетика ниже на 40%.',
            route.current===2?'Секунды — время холода от снежка, касания — удары по глыбе.':'', kept.trim()],
        drunk:['Сову меньше качает, галлюцинации и миражи слабее. С 6-й ступени до опьянения можно выпить ещё один напиток, с 10-й — два.',
            'Вино оазиса опьяняет сразу. Время опьянения сокращает «Стойкость».'+oldVision],
        food:['Еда даёт одну порцию, яблоко — половину. Переедание проходит быстрее. С шестой ступени до него можно съесть ещё одну порцию.'],
        stam:['Сова медленнее теряет силы в полёте. На один взмах уходит столько же сил, сколько и раньше.'],
        coins:['Бонус к монетам, собранным в небе. Доли копятся до целой монеты. Выигрыши и награды за ответы остаются прежними.'],
        shield:['Каждая ступень продлевает защиту на полсекунды. Работает и для щита из запаса.'],
        focus:['Когда остаётся 25% сил или меньше, на карте сова медленнее теряет силы между взмахами. Каждая ступень экономит 2% от расхода после «Выносливости».','В небе и в обучении навык не действует. На сам взмах уходит столько же сил.'],
        reach:['Проще собирать значки темы, монеты, сердца, перья, щиты, сжатие, кристаллы и находки. Радиус сбора «?» в небе прежний. Радиус столкновения с препятствиями не меняется.']
    };
    const el = document.getElementById('pfPane'), r = skRank(key);
    const win = el.closest('#pfWin');
    el.dataset.skillScroll = win.scrollTop;
    el.dataset.skillY = source.getBoundingClientRect().top - win.getBoundingClientRect().top;
    el.dataset.skill = key;
    const notes = desc[key].filter(Boolean).map(text=>`<p>${formatItemDescription(text)}</p>`).join('');
    el.innerHTML = `<div class="sk-details" style="--c:${s.col}">
        <div class="sk-summary">${pfSkillSummary(s,r)}</div>
        <div class="sk-description">${notes}</div>
        <div class="sk-tiers">
            <div class="sk-legend"><span>Все ступени</span>${r<PF_SK_MAX?'<span>Цена</span>':''}</div>
            ${Array.from({length:PF_SK_MAX}, (_, i) => {
                const cost = pfSkCost(s,i), locked = PG.lvl < cost.level;
                const state = i < r ? 'learned' : i === r ? 'next' : '';
                const lock = locked && i >= r ? '<i class="fa-solid fa-lock"></i>' : '';
                return `<div class="sk-row ${state}">
                    <b>${i+1}</b>
                    <div><strong>${pfSkillValue(s,i+1)}</strong>
                        <small>${lock}С ${cost.level}‑го уровня совы</small></div>
                    ${i<r?'<div class="sk-price"><i class="fa-solid fa-check"></i>Изучено</div>':pfSkillPrice(cost)}
                </div>`;
            }).join('')}
        </div>
    </div>`;
    win.scrollTop = 0;
    pfFooter(true);
    // В низком окне оставляем сравнение над закреплёнными кнопками.
    const bottom = el.querySelector('.sk-summary').getBoundingClientRect().bottom;
    if (bottom + 12 > win.querySelector('.pf-foot').getBoundingClientRect().top) {
        win.scrollTop = Math.max(0,win.querySelector('.pf-tabs').offsetTop - 59);
    }
    pfRoot.querySelector('[data-pf="skills-back"]').focus({preventScroll:true});
}
function pfFooter(detail = false) {
    const foot=pfRoot.querySelector('.pf-foot');
    const buttons = `
        ${pfTab === 'owl' ? `<div class="glinks"><button type="button" class="look-link${newClothes(pfGet()).length?' has-new':''}" data-pf="wardrobe"><i class="fa-solid fa-shirt"></i>Гардероб<i class="fa-solid fa-chevron-right"></i></button><button class="look-link" type="button" id="toys" data-pf="figures"><i class="fa-solid fa-gem" aria-hidden="true"></i>Фигурки<i class="fa-solid fa-chevron-right"></i></button></div>` : ''}
        ${detail ? '<button type="button" class="pf-fb st" data-pf="skills-back"><i class="fa-solid fa-arrow-left"></i>К НАВЫКАМ</button>' : ''}
        <button type="button" class="pf-fb" data-pf="close"><i class="fa-solid fa-house"></i>${detail ? 'В МЕНЮ' : 'В ГЛАВНОЕ МЕНЮ'}</button>`;
    foot.querySelectorAll('.pf-toast').forEach(t=>t.remove());
    if(foot._buttons!==buttons){
        foot.innerHTML=buttons;
        foot._buttons=buttons;
    }
}
// Сравниваем исходную разметку, а не сериализацию SVG. Порядок доступных
// навыков меняется при смене ранга, уровня или остатка монет.
function pfSkillGrid(el, header, offers, cards) {
    let grid=el.querySelector('.sk-grid');
    if(!grid){
        el.innerHTML=header+'<div class="sk-grid"></div><div class="sk-note">Очки обучения можно копить. Нажми на значок информации, чтобы посмотреть все десять ступеней.</div>';
        grid=el.querySelector('.sk-grid');
        grid.innerHTML=cards.join('');
        cards.forEach((text,i)=>grid.children[i]._card=text);
    }else{
        if(grid._header!==header){
            while(grid.previousElementSibling)grid.previousElementSibling.remove();
            grid.insertAdjacentHTML('beforebegin',header);
        }
        const byKey=new Map([...grid.children].map(card=>[card.dataset.sk,card]));
        offers.forEach(({s},i)=>{
            const card=byKey.get(s.k);
            if(card._card!==cards[i]){
                card.outerHTML=cards[i];
                const next=grid.querySelector('[data-sk="'+s.k+'"]');
                next._card=cards[i];
                byKey.set(s.k,next);
            }
        });
        offers.forEach(({s},i)=>{
            const card=byKey.get(s.k);
            if(grid.children[i]!==card)grid.insertBefore(card,grid.children[i]);
        });
    }
    grid._header=header;
}
function pfRenderPane() {
    medals.scroll(document.getElementById("pfWin"), false);
    pfFooter();
    const el = document.getElementById('pfPane'); if (!el) return;
    if(pfTab!=='owl')el._owl=null;
    if (pfTab === 'questions') return qzOpenCollection(el);
    if (pfTab === 'awards') return pfAwards.render(el);
    const p = pfGet() || {};
    let h = '';
    if (pfTab === 'owl') {
        figureGallery.preload();
        let lv = 3, ml = 3, st = 100, ms = 100, at = 0, sc = 0, th = 0, tt = 120;
        try { lv = lives; ml = maxLives; st = stamina; ms = maxStamina; at = FlightAttempts.free(); sc = score; th = collected.question; tt = FLIGHT_GOAL; } catch (e) {}
        const lvTxt = (x) => (Math.round(x * 2) / 2).toString().replace('.', ',');
        h += `<div class="pf-cards">`
            + pfCard('fa-heart', '#F43F5E', `${lvTxt(lv)} / ${lvTxt(ml)}`, 'Жизни', 'shop')
            + pfCard('fa-bolt', '#00F0FF', `${Math.round(st)}%`, `Силы из ${Math.round(ms)}%`, 'shop')
            + pfCard('fa-rotate-right', '#FE7600', at, 'Попытки', 'shop')
            + pfCard('fa-coins', '#FFC53D', pfFmt(coinsGet()), 'Монеты')
            + pfCard('fa-calendar-day', '#FE7600', pfFmt(sc), 'Значков сегодня')
            + pfCard('fa-layer-group', 'var(--pf-highlight,#A855F7)', `${th} / ${tt}`, 'Значки в полёте')
            + `</div>`;
        let inv = '';
        try { inv = INV_TYPES.map(t => { const n = invCount(t.key); return `<div class="pf-ii${n ? '' : ' zero'}" style="--c:${t.col}"><i class="fa-solid ${t.icon}"></i>${invLabel(t.key)}</div>`; }).join(''); } catch (e) {}
        if (inv) h += `<div class="pf-sec" style="--c:#4ADE80"><i class="fa-solid fa-box-open"></i>Запас эффектов</div><div class="pf-inv">${inv}</div>`;
        const bon = PF_SK.filter(s => skRank(s.k) > 0).map(s => `<span style="--c:${s.col}"><i class="fa-solid ${s.icon}"></i>${s.fx(skRank(s.k))}${skTrig(s.k) && s.topS ? ' · +' + skTrig(s.k) + ' ' + pfPortionLabel(s, skRank(s.k)) : ''}</span>`).join('');
        h += `<div class="pf-sec" style="--c:#C084FC"><i class="fa-solid fa-graduation-cap"></i>Навыки совы</div>`
            + (bon ? `<div class="pf-bon">${bon}</div>` : `<div class="pf-empty">Пока ничего не изучено. ${pfTrainingHint()}. Трать их во вкладке «Навыки».</div>`);
    } else if (pfTab === 'skills') {
        const c = coinsGet();
        h += `<div class="sk-head"><div class="sk-badge"><svg viewBox="0 0 54 54"><defs><linearGradient id="skBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C084FC"/><stop offset="1" stop-color="#6D28D9"/></linearGradient></defs><path d="M27 2 49 14.5v25L27 52 5 39.5v-25Z" fill="url(#skBg)" stroke="#E9D5FF" stroke-opacity=".7" stroke-width="1.5"/></svg><b class="${PG.pts>99?'three':''}">${PG.pts}</b></div>`
            + `<div class="sk-ht"><b>Очки обучения</b><span>${pfTrainingHint()}</span></div>`
            + `<div class="sk-wallet"><i class="fa-solid fa-coins"></i>${pfFmt(c)}</div></div>`;
        if(PG.trainingChange){
            const move=PG.trainingChange;
            const ranks=move.steps?'Одна прежняя ступень стала двумя. ':'';
            const coins=move.back?' Возврат за покупки — '+pfFmt(move.back)+' '+ruPlural(move.back,['монета','монеты','монет'])+'.':'';
            h+='<div class="sk-transfer"><b>Перенос навыков</b><span>'+ranks+'Очки после переноса — '+pfFmt(move.points)+'.'+coins+'</span></div>';
        }
        const offers = PF_SK.map(s=>pfSkillOffer(s,c)).sort((a,b)=>a.group-b.group);
        const cards = offers.map(({s,rank:r,group,price,level,needs}) => {
            const max = group===2;
            let btn, levelHint = '';
            if (max) btn = `<div class="sk-b done"><i class="fa-solid fa-crown"></i>МАКСИМУМ</div>`;
            else {
                const {pts,coins}=price;
                const label=pts+' '+ruPlural(pts,['очко','очка','очков'])+' обучения, '+coins+' '+ruPlural(coins,['монета','монеты','монет']);
                const cost=`<span class="c"><i class="fa-solid fa-graduation-cap"></i>${pts}</span><span class="c"><i class="fa-solid fa-coins"></i>${coins}</span>`;
                if(group===1){
                    const reasons=[];
                    if(level)reasons.push('С '+level+'‑го уровня совы');
                    if(needs.length)reasons.push('Ещё '+needs.join(' и '));
                    levelHint=`<div class="sk-level">${reasons.map(text=>'<span>'+text+'</span>').join('')}</div>`;
                    btn=`<div class="sk-b no" role="img" aria-label="Цена — ${label}"><i class="fa-solid fa-lock"></i>${cost}</div>`;
                }else{
                    const sure=pfSure===s.k;
                    btn=`<button type="button" class="sk-b${sure?' sure':''}" data-pf="sk:${s.k}" aria-label="${sure?'Подтвердить':'Изучить'} «${s.name}», ${label}">${sure?'Изучить?':'<i class="fa-solid fa-arrow-up"></i>'}${cost}</button>`;
                }
            }
            const fx = `<div class="sk-value">Сейчас<b>${pfSkillValue(s,r)}</b></div>`
                + (max ? '' : `<div class="sk-value next">После улучшения<b>${pfSkillValue(s,r+1)}</b></div>`);
            const info = `<button type="button" class="sk-info" data-pf="info:${s.k}" aria-label="Все ступени навыка «${s.name}»"><i class="fa-solid fa-circle-info"></i></button>`;
            return `<div class="sk-t${max ? ' max' : ''}${r ? ' has' : ''}" data-sk="${s.k}" style="--c:${s.col}">${info}${pfSkillRing(s,r,true)}`
                + `<div class="sk-n">${s.name}</div><div class="sk-d">${s.short}</div>${fx}<div class="sk-buy">${levelHint}${btn}</div></div>`;
        });
        return pfSkillGrid(el,h,offers,cards);
    } else if (pfTab === 'stats') {
        const daily = pfTodayXp();
        const subjects = PairBook.topics().filter(id=>id!=='all');
        const info = pfLvInfo(PG.xp), t = Math.round(PS.time || 0), hh = Math.floor(t / 3600), mm = Math.floor(t % 3600 / 60);
        const since = p.created ? new Date(p.created).toLocaleDateString('ru-RU') : '—';
        h += pfFlightRecords() + `<div class="pf-stats">`
            + pfStatTile('fa-dice','#FFC53D','Золотых вращений в запасе',goldCount())
            + pfStatTile('fa-calendar','#FFC53D','Золотых вращений за месяц',goldMonth().earned)
            + pfStatTile('fa-dice','#FFC53D','Использовано за месяц',route.gold.spent)
            + pfStatTile('fa-key','#FFC53D','Ключей в запасе',MapKeys.summary().keys)
            + pfStatTile('fa-map-location-dot','#38BDF8','Открыто карт',MapKeys.count()+' из '+CITIES.length)
            + pfStatTile('fa-flag-checkered','#38BDF8','Очки за все полёты',pfFmt(MapKeys.summary().total))
            + pfStatTile('fa-bolt', 'var(--pf-icon,#C084FC)', 'Опыта всего', pfFmt(PG.xp))
            + pfStatTile('fa-feather-pointed', '#67E8F9', 'Опыт за полёты сегодня', pfFmt(daily.flightXp))
            + pfStatTile('fa-comments', '#38BDF8', 'Опыт за ответы сегодня', pfFmt(daily.quiz))
            + pfStatTile('fa-coins', '#FFC53D', 'Монеты в небе сегодня', pfFmt(daily.found || 0))
            + pfStatTile('fa-layer-group', '#FE7600', 'Собрано значков', pfFmt(PS.q))
            + pfStatTile('fa-trophy', '#FACC15', 'Рекорд значков за день', pfFmt(PS.best))
            + pfStatTile('fa-layer-group', 'var(--pf-highlight,#A855F7)', 'Пройдено тем без «Обо всём»', subjects.filter(id=>CITIES.some((_,i)=>PairBook.get(i,id,false)?.wins>0)).length+' / '+subjects.length)
            + pfStatTile('fa-crown', '#FFD66B', 'Побед', pfFmt(PS.wins))
            + pfStatTile('fa-rotate-right', '#FB923C', 'Потрачено попыток', pfFmt(PS.att))
            + pfStatTile('fa-coins', '#FFC53D', 'Монет заработано', pfFmt(PS.coins))
            + pfStatTile('fa-comments', '#38BDF8', 'Верных ответов', `${pfFmt(PS.qzOk)} из ${pfFmt(PS.qzAll)}`)
            + pfStatTile('fa-clock', '#5EEAD4', 'Время в полёте', hh ? `${hh} ч ${mm} мин` : `${mm} мин`)
            + pfStatTile('fa-calendar', '#F472B6', 'Дней в игре', pfFmt(PS.days))
            + pfStatTile('fa-feather', 'var(--pf-label,#E9D5FF)', 'В игре с', since)
            + `</div>`;
    } else {
        const vk = !!BuboStorage.activeVkId;
        h += `<div class="pf-sec" style="--c:#C084FC"><i class="fa-solid fa-user"></i>Никнейм</div>`
            + `<div class="pf-row"><label class="pf-f" data-f="nick" style="--c:#C084FC"><i aria-hidden="true" class="fa-solid fa-user"></i><input id="pfNick" aria-label="Никнейм" type="text" maxlength="16" value="${pfEsc(p.nick)}" autocomplete="nickname" autocapitalize="off" spellcheck="false"></label><button type="button" class="pf-save" data-pf="nick" aria-label="Сохранить никнейм"><i class="fa-solid fa-check"></i></button></div>`
            + (vk ? '' : `<div class="pf-sec" style="--c:#5EEAD4"><i class="fa-solid fa-envelope"></i>Почта</div>`
            + `<div class="pf-row"><label class="pf-f" data-f="mail" style="--c:#5EEAD4"><i aria-hidden="true" class="fa-solid fa-envelope"></i><input id="pfMail" aria-label="Почта" type="email" maxlength="60" value="${pfEsc(p.mail)}" autocomplete="email" autocapitalize="off" spellcheck="false" inputmode="email"></label><button type="button" class="pf-save" data-pf="mail" aria-label="Сохранить почту"><i class="fa-solid fa-check"></i></button></div>`
            + `<div class="pf-sec" style="--c:#FFB25C"><i class="fa-solid fa-key"></i>Сменить пароль</div>`
            + `<div class="pf-fields"><label class="pf-f" data-f="old" style="--c:#FFB25C"><i aria-hidden="true" class="fa-solid fa-lock"></i><input id="pfOld" aria-label="Текущий пароль" type="password" maxlength="40" placeholder="Текущий пароль" autocomplete="current-password"><button type="button" class="pf-eye" data-pf="eye" aria-label="Показать пароль"><i class="fa-solid fa-eye"></i></button></label>`
            + `<div class="pf-row"><label class="pf-f" data-f="new" style="--c:#FFB25C"><i aria-hidden="true" class="fa-solid fa-lock"></i><input id="pfNew" aria-label="Новый пароль" type="password" maxlength="40" placeholder="Новый пароль" autocomplete="new-password"><button type="button" class="pf-eye" data-pf="eye" aria-label="Показать пароль"><i class="fa-solid fa-eye"></i></button></label><button type="button" class="pf-save" data-pf="pass" aria-label="Сохранить пароль"><i class="fa-solid fa-check"></i></button></div></div>`)
            + `<button type="button" class="pf-vk" data-pf="${vk ? 'vkOut' : 'vk'}"><span class="vk-l" aria-hidden="true">VK</span>${vk ? 'Выйти из профиля VK' : 'Войти через ВКонтакте'}</button>`
            + `<div class="pf-note"><i class="fa-solid fa-circle-info"></i><span>${vk ? 'Профиль VK и его прогресс хранятся в этом браузере.' : 'Локальный профиль и его прогресс хранятся в этом браузере.'}</span></div>`;
    }
    if(pfTab==='owl'){
        if(el._owl===h && el.querySelector('.pf-card'))return;
        el._owl=h;
    }
    el.innerHTML = h;
    pfPaintAll(el);
}
function pfFieldBad(id, msg) {
    const i = document.getElementById(id), f = i && i.closest('.pf-f'); if (f) f.classList.add('bad'); if (i) i.focus();
    pfToast(document.getElementById('pfWin'), msg, 'bad'); try { Haptics.hit(); } catch (e) {}
}
function pfSaveNick() {
    const p = pfGet(); if (!p) return;
    const n = ((document.getElementById('pfNick') || {}).value || '').trim().replace(/\s+/g, ' ');
    const er = pfNickErr(n); if (er) return pfFieldBad('pfNick', er);
    p.nick = n; pfSet(p); pfRenderHero(); pfToast(document.getElementById('pfWin'), 'Никнейм сохранён');
}
function pfSaveMail() {
    const p = pfGet(); if (!p) return;
    const m = ((document.getElementById('pfMail') || {}).value || '').trim();
    if (!PF_MAIL_RE.test(m)) return pfFieldBad('pfMail', 'Проверь почту — например, owl@mail.ru');
    p.mail = m; pfSet(p); pfToast(document.getElementById('pfWin'), 'Почта сохранена');
}
async function pfSavePass() {
    const p = pfGet(); if (!p) return;
    const o = (document.getElementById('pfOld') || {}).value || '', n = (document.getElementById('pfNew') || {}).value || '';
    if (!o) return pfFieldBad('pfOld', 'Введи текущий пароль');
    if (await pfHash(o) !== p.ph) return pfFieldBad('pfOld', 'Текущий пароль не подходит');
    if (n.length < 6) return pfFieldBad('pfNew', 'Новый пароль — от 6 символов');
    p.ph = await pfHash(n); pfSet(p);
    document.getElementById('pfOld').value = ''; document.getElementById('pfNew').value = '';
    pfToast(document.getElementById('pfWin'), 'Пароль изменён');
}
// изучение навыка: первое нажатие — «Изучить?», второе (в течение 3 с) — изучить
function pfSkTap(k) {
    const s = PF_SK.find(x => x.k === k); if(!s||BuboStorage.stopped||tutorialSession)return;
    const r = skRank(k); if (r >= PF_SK_MAX) return;
    const kc = pfSkCost(s, r), np = kc.pts, nc = kc.coins;
    const refresh=(hero=false)=>{
        const was=document.activeElement,focused=was?.dataset.pf==='sk:'+k;
        const keyboard=focused&&was.matches(':focus-visible');
        if(hero){
            const chip=pfRoot.querySelector('.pf-ptschip');
            chip.classList.toggle('hidden',PG.pts<=0);
            chip.setAttribute('aria-label','Очки обучения, '+PG.pts);
            chip.lastChild.textContent=String(PG.pts);
            pfRenderTabs();
        }
        pfRenderPane();
        const card=pfRoot.querySelector(`.sk-t[data-sk="${k}"]`);
        if(focused)card?.querySelector('button.sk-b:not([disabled])')?.focus({preventScroll:!keyboard});
        if(focused&&!card?.contains(document.activeElement))card?.querySelector('.sk-info')?.focus({preventScroll:!keyboard});
        return card;
    };
    if (PG.lvl < kc.level || PG.pts < np || coinsGet() < nc) { refresh(); return; }
    if (pfSure !== k) {
        pfSure=k;clearTimeout(pfSureT);
        pfSureT=setTimeout(()=>{
            if(pfSure!==k)return;
            pfSure=null;
            if(pfTab==='skills'&&!pfRoot.classList.contains('hidden'))refresh();
        },3000);
        refresh();pfFeedback();return;
    }
    pfSure = null; clearTimeout(pfSureT);
    if(BuboStorage.stopped||tutorialSession)return;
    const updated={...PG,pts:PG.pts-np,sk:{...PG.sk,[k]:r+1}};
    try{
        BuboStorage.transaction(()=>{
            BuboStorage.setItem(PG_KEY,JSON.stringify(updated));
            BuboStorage.setItem(COINS_KEY,String(coinsGet()-nc));
        });
    }catch{
        BuboStorage.freeze('Не удалось записать покупку. Монеты и очки остались на счёте.');
        return;
    }
    PG=updated;
    medals.sync();
    shopSyncBtn();
    pfFeedback(true);
    refresh(true)?.classList.add('up');
    pfPlateCoins();
    const footer = pfRoot.querySelector('.pf-foot');
    const notice = document.createElement('div');
    notice.className = 'pf-toast sk-toast';
    notice.setAttribute('role','status');
    notice.style.setProperty('--c',s.col);
    notice.innerHTML = `<div class="sk-stamp"><i class="fa-solid ${s.icon}"></i></div>
        <div class="sk-message"><b>${s.name}</b><span><i class="fa-solid fa-check"></i>Изучена ${r+1}‑я ступень</span></div>`;
    footer.prepend(notice);
    setTimeout(()=>notice.remove(),2500);
}
function pfToast(win, msg, kind) {
    if (!win) return;
    win.querySelectorAll('.pf-toast').forEach(t => t.remove());
    const t = document.createElement('div'); t.className = 'pf-toast' + (kind ? ' ' + kind : '');
    t.textContent = msg; t.style.top = (win.scrollTop + 96) + 'px';
    win.appendChild(t); setTimeout(() => t.remove(), 2500);
}
function openProfile(tab) {
    clearBonusBanners();
    if (!pfGet()) { openAuth('reg'); return; }
    try { AudioFX.resume(); } catch (e) {}
    pfBuild(); pfTab = tab || 'owl'; pfSure = null;
    medals.defer();
    pfRoot.classList.remove('hidden');
    pfRenderHero(); pfRenderPane();
    document.getElementById('pfWin').scrollTop = 0;
    AudioFX.setMode('profile', {fade:true});
}
function closeProfile() {
    if (!pfRoot || pfRoot.classList.contains('hidden')) return;
    figureGallery.close();
    personalWardrobe.close();
    if ((AudioFX._pendMode || AudioFX.mode) === 'profile') AudioFX.setMode('menu', {fade:true});
    pfRoot.classList.add('hidden');
    medals.resume();
    pfSure = null;
    pfPlateSync();
    try { updateHUDAll(); } catch (e) {}
}

// админка: +1 уровень (для проверки); сброс прогресса совы (уровень, навыки, статистика, запас — профиль остаётся)
// и полный сброс — ещё и профиль: снова регистрация
function profAdminLevel() { const i = pfLvInfo(PG.xp); pfXpAdd(i.need - i.cur); }
function profResetProgress() {
    if(tutorialSession||BuboStorage.stopped)return;
    BuboStorage.transaction(()=>{
        medals.reset();
        for(const k of [PG_KEY,PS_KEY,'bubo_inv',pfAwards.key,pfAwards.noticeKey,SHOP_STOCK_KEY])BuboStorage.removeItem(k);
    });
    pfProgDirty=pfStatsDirty=pfPlateDirty=false;
    PG = { v: 7, xp: 0, lvl: 1, pts: 0, sk: {} };
    PS = { q: 0, best: 0, themes: 0, att: 0, wins: 0, coins: 0, qzOk: 0, qzAll: 0, time: 0, days: 0, lastDay: '' };
    try { invRender(); } catch (e) {}
    pfPlateSync();
}
function profResetAll() {
    profResetProgress();
    try { [PF_KEY, 'bubo_hello_day'].forEach(k => BuboStorage.removeItem(k)); } catch (e) {}
    pfPlateSync();
}

// после экрана загрузки: нет профиля — сначала регистрация, есть — плашка игрока в меню
(function () {
    if (tutorialSession) return;
    pfPlateSync();
    const menu = document.getElementById('startScreen');
    const onReturn = () => {
        if (!document.hidden && !menu.matches('.hidden, .menu-under-pop') && !gameActive) pfAwardBadge();
    };
    new MutationObserver(onReturn).observe(menu, {attributes:true, attributeFilter:['class']});
    document.addEventListener('visibilitychange', onReturn);
    window.addEventListener('storage', e => {
        if (e.key?.endsWith(pfAwards.key) || e.key?.endsWith(PF_KEY)) onReturn();
    });
    const interrupted = location.hash === '#vk-login-interrupted';
    if (interrupted) history.replaceState(history.state, '', location.pathname + location.search);
    const iv = setInterval(() => {
        if (document.documentElement.classList.contains('booting')) return;
        pfPlateSync();
        const profile = pfGet();
        if (interrupted && !BuboStorage.activeVkId) auOpenVk(profile ? 'profile' : 'reg', true);
        else if (!profile) openAuth('reg');
        clearInterval(iv);
    }, 200);
    setInterval(() => { if (pfPlate && !pfPlate.classList.contains('hidden')) { const p = pfGet(); if (!p) pfPlateSync(); } }, 2000);
})();
