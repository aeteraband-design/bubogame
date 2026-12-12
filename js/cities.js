// Четыре ячейки коллекции. Вопросы по теме открывает первое прохождение города с ней.
const CITIES = [
    { name:'Ночной город', color:'#C799FF', icon:'city', rate:1, topics:['music','memes','kino','series'] },
    { name:'Лунная гавань', color:'#FFBD7A', icon:'anchor', rate:.9, topics:['history','geo','sport','food'] },
    { name:'Северное сияние', color:'#6AFBE5', icon:'mountain', rate:.8, topics:['space','nature','chem','phys'] },
    { name:'Ночной Петербург', scene:'petersburg', color:'#A8CCFF', shade:'#385CC6', icon:'bridge', rate:.8, topics:['lit','history','phys','series'] },
    { name:'Ночной Стамбул', scene:'istanbul', color:'#FFBE8B', shade:'#BC4630', icon:'mosque', rate:.8, topics:['humor','geo','food','nature'] },
    { name:'Ночной Париж', scene:'paris', color:'#FFDA88', shade:'#B45D21', icon:'champagne-glasses', rate:.8, topics:['art','music','kino','lit'] },
    { name:'Ночная Венеция', scene:'venice', color:'#91F7EA', shade:'#1B7194', icon:'masks-theater', rate:.8, topics:['hp','art','chem','humor'] },
    { name:'Ночной Токио', scene:'tokyo', color:'#FFA7EF', shade:'#B62A94', icon:'train', rate:.8, topics:['cartoons','hp','space','games'] },
    { name:'Ночной Нью-Йорк', scene:'manhattan', color:'#94DDFF', shade:'#2857B2', icon:'building', rate:.8, topics:['sport','games','memes','cartoons'] }
];
const CITY_GLYPHS = {
    music:0xf001, memes:0xf59b, kino:0xf008, series:0xe131, cartoons:0xf1b0, games:0xf11b,
    history:0xf66f, geo:0xf7a2, lit:0xf518, art:0xf53f, sport:0xf434, food:0xf805,
    space:0xf135, nature:0xf6ed, chem:0xf0c3, phys:0xf5d2, hp:0xf6e8, humor:0xf586
};
const CITY_SHORT = {cartoons:'Мультики', hp:'Поттер'};
function freshRoute() {
    return { layout:2, previousTopics:[], current:0, unlocked:0, cleared:0, runs:CITIES.map(()=>({})), records:CITIES.map(()=>({best:0, run:3})), hazards:CITIES.map(()=>null), pending:false, prize:null, history:[], draw:null };
}
let route = freshRoute();
function cityForTopic(id) { return CITIES.findIndex(c=>c.topics.includes(id)); }
function topicAvailable(id) { return id === 'all' || route.previousTopics.includes(id) || (cityForTopic(id) >= 0 && cityForTopic(id) < route.cleared); }
function cityCounts(values) {
    return Object.fromEntries(THEME_KEYS_ALL.map(k=>[k,Math.max(0,Math.min(CATEGORIES[k].count,Math.floor(+values?.[k]||0)))]));
}
// В прежних сохранениях шесть счётчиков на город. Не теряем значки или доступ
// к вопросам при переходе к четырём ячейкам. За старый финиш второй приз не выдаём.
const OLD_TOPICS = [
    ['music','memes','kino','series','cartoons','games'],
    ['history','geo','lit','art','sport','food'],
    ['space','nature','chem','phys','hp','humor']
];
function migrateCityCounts(i,values,complete) {
    const next=cityCounts({});
    if (!OLD_TOPICS[i]) return next;
    let spare=0;
    ['music','logic','kino','series','cartoons','fun'].forEach((key,j)=>{
        const n=Math.max(0,Math.min(99,Math.floor(+values?.[key]||0)));
        const same=THEME_KEYS_ALL[CITIES[i].topics.indexOf(OLD_TOPICS[i][j])];
        if (same) {
            next[same]=Math.min(n,CATEGORIES[same].count);
            spare+=n-next[same];
        } else spare+=n;
    });
    if (complete) for (const k of THEME_KEYS_ALL) next[k]=CATEGORIES[k].count;
    else while(spare>0) {
        const free=THEME_KEYS_ALL.filter(k=>next[k]<CATEGORIES[k].count);
        if (!free.length) break;
        const key=free.reduce((a,b)=>next[a]<=next[b]?a:b);
        next[key]++; spare--;
    }
    return next;
}
function saveRoute() {
    route.runs[route.current] = {...collected};
    return route;
}
function loadRoute(data) {
    route = freshRoute();
    if (tutorialSession) return;
    const prev = data.route;
    if (prev && Array.isArray(prev.runs)) {
        route.unlocked = Math.max(0,Math.min(CITIES.length-1,prev.unlocked|0));
        route.current = Math.max(0,Math.min(route.unlocked,prev.current|0));
        route.cleared = Math.max(0,Math.min(CITIES.length,prev.cleared|0));
        route.records = CITIES.map((_,i)=>{
            const r=prev.records?.[i];
            // Старые финиши подтверждают только факт прохождения.
            const best=i<route.cleared ? Math.min(3,Math.max(1,r?.best|0)) : 0;
            const run=[1,2,3].includes(r?.run) ? r.run : 3;
            return {best,run};
        });
        route.pending = !!prev.pending;
        route.prize = route.pending && typeof prev.prize === 'string' ? prev.prize : null;
        // RL_PRIZES загружается позже сценария восстановления профиля.
        const parseWin = win => win && typeof win.key==='string' && Number.isFinite(win.at)
            && Number.isFinite(new Date(win.at).getTime())
            && (win.city===null || (Number.isInteger(win.city) && CITIES[win.city])) ? win : null;
        route.history = Array.isArray(prev.history) ? prev.history.filter(parseWin) : [];
        route.draw = parseWin(prev.draw);
        if (prev.layout === 2) {
            route.previousTopics=Array.isArray(prev.previousTopics) ? prev.previousTopics.filter(id=>cityForTopic(id)>=0) : [];
            route.runs = CITIES.map((_,i)=>cityCounts(prev.runs[i]));
        } else {
            route.previousTopics=OLD_TOPICS.slice(0,route.cleared).flat();
            if (!route.pending && route.cleared===OLD_TOPICS.length) route.unlocked=route.cleared;
            route.runs=CITIES.map((_,i)=>{
                const old=prev.runs[i];
                const completed = i===route.current ? (route.pending || data.hasWonGame) :
                    i<route.cleared && Object.values(old||{}).reduce((a,b)=>a+(Number(b)||0),0)>=60;
                return migrateCityCounts(i,old,completed);
            });
        }
        route.hazards = CITIES.map((_,i)=>{
            const h = prev.hazards?.[i];
            return Array.isArray(h?.plan) && h.plan.length <= 12 && h.plan.every(p=>
                Number.isInteger(p?.at) && p.at>0 && p.at<TOTAL_THEMES && ['water','crystal'].includes(p.kind)) ? h : null;
        });
        collected = route.runs[route.current];
        hasWonGame = !!data.hasWonGame || route.pending;
        if (route.pending && !route.prize) rouletteSpins = Math.max(1, Math.min(100,data.rouletteSpins || 1));
    } else {
        // Старую коллекцию переносим по ячейкам. Старая победа уже награждена.
        collected = migrateCityCounts(0,data.collected,data.hasWonGame);
        if (data.hasWonGame) {
            route.previousTopics=OLD_TOPICS[0].slice();
            route.cleared = 1;
            route.unlocked = 1;
        }
    }
    saveRoute();
    if (typeof QZ_THEMES !== 'undefined') applyCityTopics();
}
function applyCityTopics() {
    if (tutorialSession) return;
    const city = CITIES[route.current];
    THEME_KEYS_ALL.forEach((key,i)=>{
        const id = city.topics[i], theme = QZ_THEMES.find(t=>t.id===id);
        const cat = CATEGORIES[key], icon = 'fa-solid ' + theme.icon;
        Object.assign(cat,{name:theme.name,color:theme.col,faClass:theme.icon,iconCode:String.fromCodePoint(CITY_GLYPHS[id]),weight:1});
        for (const prefix of ['', 'menu-']) {
            const badge = document.getElementById(prefix+'badge-'+key);
            if (!badge) continue;
            const pic = badge.querySelector('i'), label = badge.querySelector('.collection-theme-label');
            if (pic) pic.className = icon + ' text-gray-500 text-[12px] leading-none';
            if (label) label.textContent = CITY_SHORT[id] || theme.name;
            badge.title = theme.name;
        }
    });
    renderRulesGoal();
    if (typeof fitThemeLabels === 'function') requestAnimationFrame(fitThemeLabels);
}
// Отмечаем урон в момент попадания. Сердце, поднятое позже, не отменяет его.
function cityMarkDamage(lostAttempt=false) {
    if(tutorialSession || route.pending || hasWonGame) return;
    const r=route.records[route.current];
    r.run=Math.min(r.run,lostAttempt ? 1 : 2);
}
let cityNewRecord=false;
function cityFinish() {
    if (route.pending || hasWonGame || tutorialSession) return;
    const r=route.records[route.current];
    cityNewRecord=r.best>0 && r.run>r.best;
    r.best=Math.max(r.best,r.run);
    route.cleared = Math.max(route.cleared,route.current+1);
    route.pending = true;
    route.prize = null;
    rouletteSpins++;
    hasWonGame = true;
    stamina = maxStamina;
    lives = Math.max(startLives, lives);
    pfOnFlight('win');
    pfStore(PS_KEY, PS);
    pfSaveProg();
    StorageManager.saveLocal();
}
function chooseCity(i, restoreFocus = false) {
    if (route.pending || gameActive || !CITIES[i] || i>route.unlocked) return;
    if (i !== route.current) {
        saveRoute();
        crystalPending = false;
        route.current = i;
        cityOffset = 0;
        collected = cityCounts(route.runs[i]);
        hasWonGame = i < route.cleared && getTotalCollectedThemes() === TOTAL_THEMES;
        isFlightPaused = false;
        pausedSnapshot = null;
        if (typeof STORM !== 'undefined') STORM.pausedWx = null;
        if (typeof MFX !== 'undefined') MFX.stash = null;
        pipes = []; items = []; particles = [];
        pipesSinceTheme = 0; lastThemeKey = '';
        applyCityTopics();
        snapProgressVisuals();
        updateHUDAll();
        StorageManager.save();
    }
    closeCities(restoreFocus);
}
function cityClaimed() {
    if (!route.pending) return false;
    route.pending = false;
    route.prize = null;
    route.unlocked = Math.min(CITIES.length-1,Math.max(route.unlocked,route.current+1));
    return true;
}
