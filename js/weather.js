// ===== Погода: случайная гроза =====
// stormCover — сколько туч собралось (небо, тучи); stormIntensity (0..1) — сила дождя и молний. Цель задают случайные «грозы»:
// в любой момент полёта может начаться дождь (иногда сразу в начале игры, иногда ни разу за игру), идёт 30–45 с и проходит.
// Сила каждой грозы своя: от мороси до ливня с молниями. От сложности не зависит.
// От stormIntensity зависят: тёмное небо, тучи, дождь, мокрые крыши, зарницы с подсветкой домов и звук (ветер, дождь, гром).
let stormIntensity = -1;   // -1 — ещё не задано: в первом кадре сразу ставим цель (без «наплыва» грозы при загрузке)
const STORM = {
    LIGHT_FROM: 0.6,           // молнии начинаются выше этой силы
    LIGHT_MIN: 8, LIGHT_MAX: 18, // пауза между разрядами, секунды (при максимальной грозе чаще, при слабой — реже)
    flashT0: -1, flashX: 0, flashPow: 1, flash: 0, bolt: null, nextAt: 0,
    drops: [], snow: [], snowHits: [],
    cl: null, cloudSpr: null, wet: 0,
    sndT: 0, sndSand: 0, sndRain: -1, sndWind: -1
};
const stormClamp = (v) => Math.max(0, Math.min(1, v));
function stormSmooth(a, b, x) { const t = stormClamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }

// Время погоды идёт в полёте. Длительности в секундах.
const WX = {
    RAMP: 20, FADE: 30,          // нарастание (~20 с тучи плавно наплывают сбоку) и уход (тучи медленно тают), с
    DUR_MIN: 54, DUR_MAX: 69,    // сколько гроза «включена» (24 с нарастания + 30–45 с грозы), с
    // частота (настройка в админке): шанс начать игру сразу в дождь, первая пауза, пауза между грозами, с
    FREQ: [
        { none: 0.5, start: 0.04, first: [180, 800], gap: [520, 1000] },   // редко
        { none: 0.3, start: 0.12, first: [60, 480], gap: [300, 620] },     // по умолчанию: случайно, нечасто (пауза между грозами 5–10 мин), а бывает — ни разу за игру
        { none: 0, start: 0.4, first: [10, 70], gap: [40, 100] },        // часто
        { none: 0, start: 0.7, first: [3, 20], gap: [15, 35] }           // очень часто
    ],
    on: false, left: -1, peak: 0
};
let stormCover = 0;   // 0..1: сколько туч собралось (темнеют облака, небо, наплывают тучи)
function wxRand(a, b) { return a + FlightDice.draw('storm') * (b - a); }
function wxFreq() { let f = 1; try { f = ADMIN_CFG.stormFreq; } catch (e) {} return WX.FREQ[Math.max(0, Math.min(3, f | 0))] || WX.FREQ[1]; }
// админка поменяла частоту гроз — применяем сразу к текущей игре (и к погоде, сохранённой на время паузы)
function wxAdminFreqChanged(oldF, newF) {
    try {
        if (oldF === newF) return;
        const F = wxFreq(), up = newF > oldF;
        const fix = (o) => {   // o — {on, left}
            if (up && !o.on) o.left = Math.min(o.left, newF >= 2 ? 1.5 : wxRand(F.first[0], F.first[1]));   // чаще — гроза почти сразу
            if (!up && o.on && newF === 0) o.left = Math.min(o.left, 4);                                     // реже — текущая гроза скоро стихнет
            if (!up && !o.on) o.left = Math.max(o.left, wxRand(F.gap[0], F.gap[1]) * 0.5);
        };
        if (STORM.pausedWx) fix(STORM.pausedWx);
        else if (WX.left >= 0) fix(WX);
        try { BuboStorage.removeItem('bubo_wx'); } catch (e) {}
    } catch (e) {}
}
function wxStart() { WX.on = true; WX.peak = wxRand(0.55, 1); WX.left = citySand() ? WX.RAMP + wxRand(30,45) : wxRand(WX.DUR_MIN, WX.DUR_MAX); }
// самая первая игра игрока: дождь не начинается в первые ~1,5 минуты. Флаг ставится, когда первая игра закончилась (поражение) или игрок вышел в меню
function wxFirstGame() {
    if (WX.firstDone) return false;
    try { WX.firstDone = BuboStorage.getItem('bubo_first_game_done') === '1'; } catch (e) { WX.firstDone = true; }
    return !WX.firstDone;
}
function wxMarkFirstDone() {
    if (WX.firstDone || !(STORM.flightT > 0)) return;
    WX.firstDone = true;
    try { BuboStorage.setItem('bubo_first_game_done', '1'); } catch (e) {}
}
function wxDt() {   // настоящие секунды с прошлого кадра (замедление и прочие эффекты на длительность грозы не влияют)
    const now = performance.now(), d = STORM.lastT ? (now - STORM.lastT) / 1000 : 0;
    STORM.lastT = now; STORM.rdt = Math.min(0.1, Math.max(0, d));
    return STORM.rdt;
}
function wxTick() {
    if (document.hidden) return;
    const dt = STORM.rdt, F = wxFreq();
    // решаем сразу, как только открылся экран игры (ещё до первого тапа): если игра начинается в дождь —
    // тучи уже на месте, дождь идёт и шумит с первой секунды
    if (WX.left < 0 && STORM.pausedWx) {   // вернулись из меню — погода ровно та же, что была в момент паузы
        const sv = STORM.pausedWx; STORM.pausedWx = null;
        WX.on = sv.on; WX.left = sv.left; WX.peak = sv.peak;
        stormCover = sv.cover; stormIntensity = sv.si; STORM.fade = sv.fade; STORM.wet = sv.wet; STORM.ice = sv.ice;
        STORM.cl = null; STORM.sndFast = stormIntensity > 0.2;
        return;
    }
    if (WX.left < 0) {
        // продолжение сохранённой игры: погода — та же, что была, когда вышли (дождём внезапно не начинается)
        let themes = 0; try { themes = getTotalCollectedThemes(); } catch (e) {}
        if (themes > 0) {
            let sv = null; try { sv = JSON.parse(BuboStorage.getItem('bubo_wx') || 'null'); } catch (e) {}
            if (sv && typeof sv.left === 'number') {
                WX.on = !!sv.on; WX.left = sv.left; WX.peak = sv.peak || 0.7;
                stormCover = sv.cover || 0; stormIntensity = sv.si || 0; STORM.fade = sv.fade || 0; STORM.wet = sv.wet || 0;
                STORM.cl = null; STORM.sndFast = stormIntensity > 0.2;
            } else WX.left = wxRand(F.first[0], F.first[1]);   // старое сохранение без погоды — ясно, гроза позже, как обычно
            return;
        }
        try { BuboStorage.removeItem('bubo_wx'); } catch (e) {}   // новая игра — своя случайная погода
        if (wxFirstGame()) { WX.left = Math.max(wxRand(F.first[0], F.first[1]), wxRand(75, 100)); return; }   // самая первая игра: первые ~1,5 мин без дождя
        if (FlightDice.draw('storm') < F.none) WX.left = 1e9;   // в этой игре грозы не будет
        else if (FlightDice.draw('storm') < F.start) {
            wxStart(); if (citySand()) return;
            stormCover = 1; stormIntensity = WX.peak; STORM.fade = 1;
            STORM.cl = null; STORM.sndFast = true; STORM.wet = 1;   // тучи расставятся сразу по всему небу, звук — без нарастания
        }
        else WX.left = wxRand(F.first[0], F.first[1]);
        return;
    }
    if (!gameActive) return;   // дальше время грозы идёт только в полёте
    STORM.flightT = (STORM.flightT || 0) + dt;
    // раз в ~2 с запоминаем погоду, чтобы при продолжении игры она была той же
    if ((STORM.saveT = (STORM.saveT || 0) + dt) > 2) {
        STORM.saveT = 0;
        try { BuboStorage.setItem('bubo_wx', JSON.stringify({ on: WX.on, left: WX.left, peak: WX.peak, cover: stormCover, si: Math.max(0, stormIntensity), fade: STORM.fade || 0, wet: STORM.wet || 0 })); } catch (e) {}
    }
    WX.left -= dt;
    if (WX.left > 0) return;
    if (WX.on) { WX.on = false; WX.left = wxRand(F.gap[0], F.gap[1]) + WX.FADE + 5; }
    else wxStart();
}

// в главном меню погода всегда ясная; каждая игра начинается с чистого неба и своего случайного расписания гроз
function stormInMenu() {
    const el = STORM.menuEl || (STORM.menuEl = document.getElementById('startScreen'));
    return !!el && !el.classList.contains('hidden');
}
function stormClearNow() {
    STORM.snow.length=0; STORM.snowHits.length=0;
    stormIntensity = 0; stormCover = 0; STORM.fade = 0; STORM.drops.length = 0; STORM.flashT0 = -1; STORM.flash = STORM.cityF = 0; STORM.bolt = null; STORM.nextAt = 0; STORM.wet = 0;
    STORM.cl = null; WX.on = false; WX.left = -1; WX.peak=0;
}
function stormUpdate() {
    if (!WX.firstDone && STORM.flightT > 0 && !gameActive) {   // первая игра закончилась: поражение или выход в меню
        const go = STORM.goEl || (STORM.goEl = document.getElementById('gameOverModal'));
        if (stormInMenu() || (go && !go.classList.contains('hidden'))) wxMarkFirstDone();
    }
    if (stormInMenu()) {
        if (stormIntensity !== 0 || stormCover !== 0 || WX.left >= 0 || (STORM.wet || 0) > 0) stormClearNow();   // в меню сова всегда сухая
        if (STORM.sndRain || STORM.sndWind || STORM.sndSand) { STORM.sndRain = STORM.sndWind = STORM.sndSand = 0; try { AudioFX.weatherSet(0, 0, false, true); } catch (e) {} }   // в меню звук дождя стихает за ~1 с
        return;
    }
    if (stormIntensity < 0) stormIntensity = 0;
    const dt = wxDt();
    wxTick();
    const test = 0;   // ручная «проверка грозы» убрана: для теста — «Частота гроз: очень часто»
    if (test > 0) {   // проверка из админки: тучи сразу, сила вручную
        stormCover = Math.min(1, stormCover + dt / 3); STORM.fade = 1;
        stormIntensity += (test / 100 * stormSmooth(0.5, 1, stormCover) - stormIntensity) * Math.min(1, 0.05 * dtMult);
    } else if (WX.on) {
        // Дождь начинается после того, как соберётся основная часть туч.
        if (!citySand() || gameActive) stormCover = Math.min(1, stormCover + dt / WX.RAMP); STORM.fade = 1;
        stormIntensity = WX.peak * stormSmooth(0.65, 1, stormCover);
    } else {
        // На спаде дождь и молнии стихают раньше, чем расходятся тучи.
        STORM.fade = Math.max(0, (STORM.fade || 0) - dt / WX.FADE);
        const fr = stormSmooth(0.3, 1, STORM.fade);
        stormIntensity = Math.min(stormIntensity, WX.peak * fr);
        stormCover = Math.min(stormCover, citySand()?STORM.fade:stormSmooth(0.25, 1, STORM.fade));   // постепенно открывается небо
    }
    const si = stormIntensity;
    // намокание: крыши мокнут вслед за дождём и медленно сохнут
    const rainK = stormRainK(si);
    if(citySand()) STORM.wet=0;
    else STORM.wet += ((rainK > 0 ? Math.min(1, rainK * 1.4) : 0) - STORM.wet) * Math.min(1, 0.004 * dtMult);

// молнии: случайный таймер, только при сильной грозе
    const now = performance.now();
    const pk = WX.on || STORM.fade >= 1 ? si : WX.peak;   // при затихании молнии зависят от силы грозы, а не от остатка дождя
    const fd = STORM.fade || 0;
    if (!citySnow() && !citySand() && pk > STORM.LIGHT_FROM && fd > 0.4 && stormCover > 0.9) {
        const k = (pk - STORM.LIGHT_FROM) / (1 - STORM.LIGHT_FROM);
        // при затихании паузы между разрядами растут, удары слабее
        const nextDelay = () => Math.max(STORM.LIGHT_MIN, Math.min(STORM.LIGHT_MAX, STORM.LIGHT_MIN + (1 - k) * 6 + Math.random() * 4)) * 1000 / Math.max(0.2, (fd - 0.3) / 0.7);
        if (!STORM.nextAt) STORM.nextAt = now + 2500 + Math.random() * 3000;
        if (now >= STORM.nextAt && !document.hidden) { stormStrike(k * Math.max(0.4, fd)); STORM.nextAt = now + nextDelay(); }
    } else STORM.nextAt = 0;
    // яркость вспышки: быстрый подъём (~0,07 с), дрожание, мягкое затухание (~0,55 с)
    if (STORM.flashT0 >= 0) {
        const t = (now - STORM.flashT0) / 1000;
        let v;
        if (t < 0.07) v = t / 0.07;
        else if (t < 0.25) { const fl = [1, 0.55, 0.92, 0.62, 1, 0.8]; v = fl[Math.min(fl.length - 1, Math.floor((t - 0.07) / 0.03))]; }
        else if (t < 0.8) { const u = 1 - (t - 0.25) / 0.55; v = u * u; }
        else { v = 0; STORM.flashT0 = -1; STORM.bolt = null; }
        STORM.flash = v * STORM.flashPow;
    } else STORM.flash = 0;

    // звук: ветер и дождь плавно нарастают с грозой (только в полёте)
    if ((STORM.sndT -= dtMult) <= 0) {
        STORM.sndT = 12;
        const on = (gameActive || (typeof waitingFirstTap !== 'undefined' && waitingFirstTap)) && !document.hidden;
        // звук затихает вместе с видимым дождём: почти нет капель — звука нет совсем
        const dropsK = citySand()?1:Math.min(1, (citySnow()?STORM.snow:STORM.drops).length / 40);
        const r = on && !citySnow() && !citySand() ? rainK * dropsK : 0;
        // Тихий снег без шума, только в метель слышны приглушённые порывы.
        const wind = citySnow() ? .23 * stormSmooth(.72, 1, si) : stormSmooth(.2, 1, si);
        const w = on ? wind * Math.min(1, dropsK + (si > .5 ? 1 : 0)) : 0;
        const sand = on && citySand() ? sandStrength() : 0;
        if (sand || STORM.sndSand || Math.abs(r - STORM.sndRain) > 0.002 || Math.abs(w - STORM.sndWind) > 0.002 || (r === 0 && STORM.sndRain !== 0) || (!w && STORM.sndWind)) {
            STORM.sndSand = sand; STORM.sndRain = r; STORM.sndWind = w;
            try { AudioFX.weatherSet(r, w, STORM.sndFast && (r > 0 || w > 0), false, sand, sand ? sandPulse() : 0); if (r > 0 || w > 0) STORM.sndFast = false; } catch (e) {}
        }
    }
}
// сила дождя: до 0,2 — нет; 0,2–0,5 — морось (до 0,25); 0,5–1 — до ливня (1)
function stormRainK(si) {
    if (si < 0.2) return 0;
    if(cityJungle()) return Math.pow(stormSmooth(.2,.82,si),.65);
    if (si < 0.5) return 0.25 * stormSmooth(0.2, 0.5, si);
    return 0.25 + 0.75 * stormSmooth(0.5, 1, si);
}

function stormStrike(k) {
    STORM.flashT0 = performance.now();
    STORM.flashX = width * (0.12 + Math.random() * 0.76);
    STORM.flashPow = (0.65 + 0.35 * Math.random()) * Math.max(0.5, Math.min(1, STORM.fade || 1));
    STORM.bolt = Math.random() < 0.6 ? stormMakeBolt(STORM.flashX) : null;   // иногда — только зарница в тучах, без видимого разряда
    if (gameActive) {
        const dist = Math.random();   // дальше — позже и тише гром
        try { AudioFX.playThunder(0.7 + dist * 2.0, (0.55 + 0.45 * k) * (1 - 0.45 * dist)); } catch (e) {}
    }
}
// силуэт разряда: ломаная от низа туч к горизонту (сам низ спрячется за домами), с одной-двумя ветками
function stormMakeBolt(x0) {
    // Прячем начало внутри ближайшей тучи переднего плана.
    const layer=stormCloudSet().near;
    let gap=Infinity, y0=0, origin=x0;
    for (const c of layer.clouds) {
        const x=stormCloudX(layer,c), d=Math.abs(x-x0);
        if (d>=gap) continue;
        gap=d;
        origin=x+Math.max(-30,Math.min(30,x0-x));
        y0=stormCloudY(c,stormCover);
    }
    x0=Math.max(8,Math.min(width-8,origin));
    const y1 = height * (0.6 + Math.random() * 0.12);
    const main = [[x0, y0]];
    let x = x0, y = y0;
    const steps = 9 + Math.floor(Math.random() * 4), dy = (y1 - y0) / steps;
    for (let i = 0; i < steps; i++) { x += (Math.random() - 0.5) * 34; y += dy * (0.7 + Math.random() * 0.6); main.push([x, y]); }
    const branches = [];
    for (let b = 0; b < 1 + (Math.random() < 0.5 ? 1 : 0); b++) {
        const s = main[2 + Math.floor(Math.random() * Math.max(1, main.length - 5))], br = [s.slice()];
        let bx = s[0], by = s[1]; const dir = Math.random() < 0.5 ? -1 : 1;
        for (let i = 0; i < 4; i++) { bx += dir * (8 + Math.random() * 16); by += 12 + Math.random() * 16; br.push([bx, by]); }
        branches.push(br);
    }
    return { main, branches };
}

// ---------- тучи ----------
// Тучи — те же облака, что плывут по небу в игре (тот же силуэт), только тёмные и крупнее; чем сильнее гроза, тем их больше и гуще
function stormCloudBottom() { const c = stormSmooth(0.05, 0.9, stormCover); return 90 + c * height * 0.2; }
// Грозовые облака рисуются один раз с запасом разрешения, затем прямо в игровой холст.
// У каждого силуэта своя полутень и верхняя кромка в лунном свете.
function stormBuildClouds() {
    const palette=cityCloudPalette();
    if (STORM.cloudSpr && STORM.palette===palette) return STORM.cloudSpr;
    STORM.palette=palette;
    const outlines = [
        'M12 63 C10 47 23 35 40 36 C47 13 73 10 89 21 C110 1 148 10 154 36 C185 32 201 68 180 83 Q164 96 138 88 C127 105 85 105 74 92 C52 99 40 90 36 83 Q15 84 12 63Z',
        'M12 65 C9 48 25 40 37 40 C42 27 57 21 72 26 C92 -2 130 10 134 30 C154 21 171 35 172 49 C199 55 189 88 168 85 Q147 106 122 90 C109 103 83 105 66 86 C52 94 40 92 32 82 Q16 83 12 65Z',
        'M11 68 C8 52 21 41 36 42 C39 19 75 4 95 26 C111 19 134 26 137 42 C154 27 177 43 176 57 C199 64 188 89 167 86 Q149 101 120 91 C95 106 73 100 59 87 Q43 96 28 83 Q15 84 11 68Z'
    ];
    STORM.cloudSpr = outlines.map(outline=>{
        const body = new Path2D(outline);
        const base=makeSprite(200,114,3,g=>{
            const grad=g.createLinearGradient(0,6,0,101);
            grad.addColorStop(0,palette[2]); grad.addColorStop(.42,palette[3]);
            grad.addColorStop(.8,palette[4] || '#382c55'); grad.addColorStop(1,palette[5] || '#291f46');
            g.fillStyle=grad;
            g.shadowColor=palette[4]?palette[3]+'77':'#44327477'; g.shadowBlur=17;
            g.fill(body); g.shadowBlur=0;
            g.fillStyle='#100c3030'; g.fill(body);
        });
        function light(dir) {
            return makeSprite(200,114,2,g=>{
                g.clip(body);
                const x=100+dir*67;
                const halo=g.createRadialGradient(x,16,5,x,12,108);
                halo.addColorStop(0,'#fbf8ffd2'); halo.addColorStop(.35,'#dfeaff85');
                halo.addColorStop(.70,'#c7cfff25'); halo.addColorStop(1,'#aaaaff00');
                g.fillStyle=halo;g.fillRect(0,0,200,114);
            });
        }
        return {base,left:light(-1),right:light(1)};
    });
    return STORM.cloudSpr;
}

// Плотность зависит от ширины мира. Все облака одного плана летят с одинаковой
// скоростью, чтобы при длительном дожде в небе не собирались комки и разрывы.
function stormCloudSet() {
    if (STORM.cl && STORM.clW === width) return STORM.cl;
    let seed=23;
    const rand=()=> (seed=seed*16807%2147483647)/2147483647;
    function band(y, size, spacing, speed, opacity, delay) {
        const span=width+240*size, n=Math.ceil(span/spacing);
        const clouds=Array.from({length:n},(_,i)=>({
            x:(i+.3*rand())*span/n, y:y+(rand()-.5)*.064,
            w:size*(.89+.2*rand()), h:size*(.88+.24*rand()),
            threshold:delay+.16*rand(), shape:(i+Math.floor(y*13))%3
        }));
        return {span,clouds,speed,opacity,offset:rand()*span};
    }
    STORM.clW=width;
    return STORM.cl={
        low:band(.405,.79,120,6,.47,.23),
        far:band(.222,1.08,134,10,.81,.11),
        near:band(.083,1.46,162,15,.94,0)
    };
}
function stormCloudX(layer,c) {
    return (c.x-layer.offset+layer.span)%layer.span-(layer.span-width)/2;
}
function stormCloudY(c,cover) {
    return height*c.y-(1-stormSmooth(c.threshold,c.threshold+.62,cover))*28;
}
function stormDrawCloudLayer(layer, sprites, cover) {
    // Только полностью невидимые блики. Для повёрнутого холста оставляем оба.
    const m=clipSpriteMargins && ctx.getTransform();
    const straight=m && !m.b && !m.c && m.a>0;
    const leftEdge=straight ? (-2-m.e)/m.a : -Infinity;
    const rightEdge=straight ? (ctx.canvas.width+2-m.e)/m.a : Infinity;
    layer.offset=(layer.offset+layer.speed*dtMult/60)%layer.span;
    const mp=window.__moonPos;
    const mx=mp ? mp[0]+mp[2]/2 : width*.8;
    const my=mp ? mp[1]+mp[2]/2 : height*.18;
    for (const c of layer.clouds) {
        const density=stormSmooth(c.threshold,c.threshold+.62,cover);
        if (density<.001) continue;
        const x=stormCloudX(layer,c);
        const w=c.w*200;
        if (x+w/2<0 || x-w/2>width) continue;
        const y=stormCloudY(c,cover);
        const light=Math.exp(-Math.hypot(x-mx,(y-my)*1.3)/190);
        ctx.globalAlpha=layer.opacity*density*(1-.34*light);
        const cloud=sprites[c.shape], h=c.h*114, ox=x-w/2, oy=y-h/2;
        ctx.drawImage(cloud.base,ox,oy,w,h);
        const side=Math.max(-1,Math.min(1,(mx-x)/(w*.47)));
        const glow=layer.opacity*density*(.19+light*.76);
        if(citySnow() && glow<.08) continue;
        if (!clipSpriteMargins) {
            if(side<1){ctx.globalAlpha=glow*(1-side)*.5;ctx.drawImage(cloud.left,ox,oy,w,h)}
            if(side>-1){ctx.globalAlpha=glow*(1+side)*.5;ctx.drawImage(cloud.right,ox,oy,w,h)}
            continue;
        }
        // Радиусы бликов заканчиваются у x=141 и x=59 в спрайте 200×114.
        // Отсекаем прозрачный край с запасом на фильтрацию, сохраняя матрицу.
        if (side<1 && ox+w*.74+3>=leftEdge) {
            ctx.save();
            ctx.beginPath(); ctx.rect(ox+w*.035-3,oy+h*.02-3,w*.705+6,h*.92+6); ctx.clip();
            ctx.globalAlpha=glow*(1-side)*.5;
            ctx.drawImage(cloud.left,ox,oy,w,h);
            ctx.restore();
        }
        if (side>-1 && ox+w*.26-3<=rightEdge) {
            ctx.save();
            ctx.beginPath(); ctx.rect(ox+w*.26-3,oy+h*.02-3,w*.705+6,h*.92+6); ctx.clip();
            ctx.globalAlpha=glow*(1+side)*.5;
            ctx.drawImage(cloud.right,ox,oy,w,h);
            ctx.restore();
        }
    }
    ctx.globalAlpha=1;
}

// Грозовое небо: цвета неба плавно уходят в глубокие сине-серые тона (сам градиент неба пересобирается при заметном изменении — без лишнего слоя поверх)
function stormSkyGrad() {
    const si = Math.max(0, stormCover), q = Math.round(stormSmooth(0, 1, si) * 40) / 40;
    if (STORM.skyGrad && STORM.skyH === height && STORM.skyQ === q) return STORM.skyGrad;
    const mix = (a, b) => 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * q * 0.85)).join(',') + ')';
    const g = ctx.createLinearGradient(0, 0, 0, height);
    g.addColorStop(0, mix([30, 8, 66], [28, 14, 52]));
    g.addColorStop(0.5, mix([20, 3, 38], [22, 10, 42]));
    g.addColorStop(1, mix([9, 1, 23], [12, 5, 26]));
    STORM.skyGrad = g; STORM.skyH = height; STORM.skyQ = q;
    return g;
}
function stormStarK() { return 1 - 0.85 * stormSmooth(0, 0.85, stormCover); }

// Два мягких ореола постоянного цвета. Во время вспышки меняется только яркость.
function stormFlashSprites() {
    if (STORM.glows) return STORM.glows;
    function glow(inner, start, mid, end) {
        const c = document.createElement('canvas');
        c.width = c.height = 256;
        const g = c.getContext('2d');
        const fill = g.createRadialGradient(128,128,128*inner,128,128,128);
        fill.addColorStop(0,start);
        if (mid) fill.addColorStop(.5,mid);
        fill.addColorStop(1,end);
        g.fillStyle = fill;
        g.fillRect(0,0,256,256);
        return c;
    }
    return STORM.glows = {
        back: glow(20/420,'rgba(120,210,255,.42)','rgba(80,150,230,.16)','rgba(60,120,220,0)'),
        front: glow(10/300,'rgba(150,225,255,.28)',null,'rgba(150,225,255,0)')
    };
}

// Сначала дальние планы, затем молния между тучами и ближний план.
function stormDrawBack() {
    const cv=stormCover;
    if (cv<.001 || citySand()) return;
    if (!STORM.glows && cv > .12) stormFlashSprites();
    const sprites=stormBuildClouds(), L=stormCloudSet(), yb=stormCloudBottom();
    ctx.save();
    try {
        ctx.imageSmoothingEnabled=true;
        stormDrawCloudLayer(L.low,sprites,cv);
        stormDrawCloudLayer(L.far,sprites,cv);
        if (STORM.flash>.01) stormDrawFlashBack(yb);
        stormDrawCloudLayer(L.near,sprites,cv);
        // луна сквозь плотные тучи лишь иногда проглядывает: то чуть видна, то почти скрыта
        const mp = window.__moonPos;
        if (mp && moonSprite && cv > 0.01) {
            const tt = performance.now() / 1000, peek = 0.5 + 0.5 * Math.sin(tt * 0.21) * Math.sin(tt * 0.13 + 1.3);
            moonDrawAt(mp[0], mp[1], mp[2], stormSmooth(0.05, 0.9, cv) * (0.08 + 0.42 * peek * peek));   // уже белая в дождь
        }
        // вспышка подсвечивает и ближние тучи
        if (STORM.flash > 0.01) {
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = STORM.flash;
            ctx.drawImage(stormFlashSprites().front, STORM.flashX - 300, yb - 340, 600, 600);
            ctx.globalCompositeOperation = 'source-over';
        }
    } finally { ctx.restore(); }
}
function stormDrawFlashBack(yb) {
    const f = STORM.flash, x = STORM.flashX;
    ctx.globalCompositeOperation = 'lighter';
    // широкая мягкая зарница: небо и тучи вокруг разряда загораются холодным светом
    ctx.globalAlpha = f;
    ctx.drawImage(stormFlashSprites().back, x - 420, yb - 440, 840, 840);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    const b = STORM.bolt;
    if (!b) return;
    const stroke = rgb => {
        const y=b.main[0][1], g=ctx.createLinearGradient(0,y,0,y+42);
        g.addColorStop(0,'rgba('+rgb+',0)');
        g.addColorStop(1,'rgb('+rgb+')');
        return g;
    };
    // Геометрия разряда неизменна до затухания, меняются только цвет и яркость.
    if (!b.paths) {
        b.paths = [b.main,...b.branches].map(pts => {
            const path = new Path2D();
            for (let i=0; i<pts.length; i++) {
                const [x,y] = pts[i];
                if (i) path.lineTo(x,y); else path.moveTo(x,y);
            }
            return path;
        });
    }
    // Начало разряда неизменно на всём протяжении вспышки.
    if (!b.inks) b.inks = [stroke('120,220,255'), stroke('232,251,255')];
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.globalAlpha = 0.35 * f; ctx.strokeStyle = b.inks[0]; ctx.lineWidth = 7; ctx.stroke(b.paths[0]);   // ореол без размытия (дёшево)
    ctx.globalAlpha = 0.9 * f; ctx.strokeStyle = b.inks[1]; ctx.lineWidth = 2; ctx.stroke(b.paths[0]);
    ctx.lineWidth = 1.1; ctx.globalAlpha = 0.7 * f;
    for (let i=1;i<b.paths.length;i++) ctx.stroke(b.paths[i]);
    ctx.globalAlpha = 1;
}

// Город: в грозу темнее и холоднее; в дождь луна мягко засвечивает края крыш и стены со стороны луны (мокрые грани блестят),
// вспышка молнии делает засветы ярче. Затемнение — здесь (после drawCity), засветы — по слоям внутри drawCity (stormCityLayerLight),
// чтобы свет дальних домов не ложился поверх ближних
function stormDrawCityLight() {
    if(citySand()){sandGusts(false);return;}
    const si = Math.max(0, stormCover);
    // вспышка для домов гаснет мягче самой зарницы: засветы плавно возвращаются
    const fd = (STORM.cityF || 0) - (STORM.rdt || 0.016) / 0.9;
    STORM.cityF = Math.max(STORM.flash || 0, fd, 0);
    if (si < 0.01 || !citySprites) return;
    const sk = stormSmooth(0, 1, si);
    const cityTop = height * 0.3;
    if (!STORM.cityGrad || STORM.cityGradH !== height) {   // мягкий переход сверху — без видимой границы
        const g = ctx.createLinearGradient(0, cityTop, 0, height * 0.62);
        g.addColorStop(0, 'rgba(16, 6, 30, 0)'); g.addColorStop(1, 'rgba(16, 6, 30, 1)');
        STORM.cityGrad = g; STORM.cityGradH = height;
    }
    ctx.globalAlpha = 0.28 * sk;
    fillMist(STORM.cityGrad,cityTop,height-cityTop);
    ctx.globalAlpha = 1;
}
// Маски засветов слоя (строятся один раз на слой, в половинном разрешении — мягкие края без «лесенок»):
// top — верхние кромки крыш и надстроек, l/r — левые/правые грани стен (свет гаснет книзу). Яркость: у самой кромки 1, внутрь — плавно к 0
function stormRimMasks(L) {
    if (L.rim) return L.rim;
    const MS = 0.5, W = Math.ceil(L.tileW * MS), H = Math.ceil(L.H * MS);
    const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
    const sil = mk(), sg = sil.getContext('2d');
    sg.drawImage(L.canvas, 0, 0, W, H);
    sg.globalCompositeOperation = 'source-in'; sg.fillStyle = 'rgb(214, 206, 255)'; sg.fillRect(0, 0, W, H);   // холодный лунный цвет по силуэту
    const tmp = mk(), tg = tmp.getContext('2d');
    const edge = (dx, dy, n) => {
        const c = mk(), g = c.getContext('2d');
        g.globalCompositeOperation = 'lighter';
        for (let k = 1; k <= n; k++) {
            tg.globalCompositeOperation = 'source-over'; tg.clearRect(0, 0, W, H); tg.drawImage(sil, 0, 0);
            tg.globalCompositeOperation = 'destination-out'; tg.drawImage(sil, dx * k, dy * k);   // остаётся полоса шириной k у кромки
            g.globalAlpha = 1 / n; g.drawImage(tmp, 0, 0);
        }
        return c;
    };
    const top = edge(0, 1, 3), l = edge(1, 0, 3), r = edge(-1, 0, 3);
    // грани стен светятся у крыши и гаснут книзу
    const fade = mk(), fg = fade.getContext('2d');
    for (const bd of L.bodies) {
        const t = (L.H - bd.h) * MS, fl = Math.min(bd.h * 0.55, L.H * 0.3) * MS;
        const gr = fg.createLinearGradient(0, t - 16 * MS, 0, t + fl);
        gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.25, 'rgba(0,0,0,0.85)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
        fg.fillStyle = gr; fg.fillRect((bd.x - 4) * MS, 0, (bd.w + 8) * MS, t + fl + 1);
    }
    for (const c of [l, r]) { const g = c.getContext('2d'); g.globalCompositeOperation = 'destination-in'; g.drawImage(fade, 0, 0); }
    sil.width = sil.height = tmp.width = tmp.height = fade.width = fade.height = 0;   // временные холсты освобождаем
    return (L.rim = { top, l, r, MS });
}
// Засветы от луны на домах одного слоя (вызывается из drawCity сразу после слоя). Ближе к луне — ярче; серп светит слабее полной луны;
// высокая луна освещает в основном крыши, низкая — больше стены. При вспышке молнии засветы ярче
function stormCityLayerLight(L, li, off, y0) {
    if (!L.bodies || stormCover < 0.02) return;
    const rain = stormSmooth(0.2, 1, stormCover) * (0.55 + 0.45 * Math.min(1, STORM.wet || 0));
    const fl = STORM.cityF || 0;
    if (rain < 0.01 || (!window.__stormRims && fl <= 0.01)) return;
    const mp = window.__moonPos;
    const mx = mp ? mp[0] + mp[2] / 2 : width * 0.66, my = mp ? mp[1] + mp[2] / 2 : height * 0.2;
    const ph = typeof moonPhase === 'number' && moonPhase > 0 ? Math.max(0, Math.min(1, (moonPhase - 0.06) / 0.94)) : 0.5;
    const moonK = 0.35 + 0.65 * ph;
    const far = li === 0 && citySprites.length > 1;
    const base = rain * (far ? 0.72 : 0.9) * (1 + 1.8 * fl);
    // Для обычной молнии достаточно готовой панорамы. Маски нужны только при подсветке кромок.
    const R = window.__stormRims ? stormRimMasks(L) : null, reach = Math.max(width, height) * 0.55;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const blit = (img, a, x0, sx, sw, sy, sh) => {
        if (a < 0.006) return;
        ctx.globalAlpha = Math.min(1, a);
        const MS = R.MS;
        ctx.drawImage(img, sx * MS, sy * MS, sw * MS, sh * MS, x0 + sx, y0 + sy, sw, sh);
    };
    // размытые лунные засветы по силуэтам отключены — луна теперь меняет яркость «родных» светлых граней домов (scenery.js)
    // размытые засветы по силуэтам выключены: молния подсвечивает чёткие «родные» грани домов (scenery.js)
    if (R) for (let x = -off; x < width; x += L.tileW) {
        for (let bi = 0; bi < L.bodies.length; bi++) {
            const bd = L.bodies[bi], bx = x + bd.x;
            if (bx + bd.w + 6 < 0 || bx - 6 > width) continue;
            const top = y0 + L.H - bd.h, cx = bx + bd.w / 2;
            const vx = mx - cx, vy = top - my, len = Math.hypot(vx, vy) || 1;
            const fall = Math.exp(-Math.hypot(vx, vy * 0.8) / reach);
            // вспышка подсвечивает дома рядом с разрядом сильнее
            const fk = fl > 0.01 ? 1 + 1.2 * fl * Math.exp(-Math.abs(cx - STORM.flashX) / 380) : 1;
            const k = base * fk * Math.min(1, moonK * (0.25 + 0.75 * fall) + 0.35 * fl);
            const sx = Math.max(0, bd.x - 6), sw = Math.min(L.tileW, bd.x + bd.w + 6) - sx;
            const sy = Math.max(0, L.H - bd.h - 30), sh = L.H - sy;
            // кромки крыш: тем ярче, чем выше луна над крышей
            blit(R.top, k * (0.45 + 0.55 * Math.max(0, vy / len)), x, sx, sw, sy, sh);
            // грань со стороны луны (у дома прямо под луной — обе, плавно)
            const side = 0.3 + 0.7 * Math.abs(vx) / len, t = stormClamp(0.5 + vx / Math.max(40, bd.w * 1.2));
            blit(R.r, k * side * t, x, sx, sw, sy, sh);
            blit(R.l, k * side * (1 - t), x, sx, sw, sy, sh);
        }
    }
    ctx.restore();
}

// ---------- дождь (поверх всего: труб, значков и совы) ----------
// в дождь краски приглушаются: сова и трубы становятся серее и чуть темнее (фон и так серый — его почти не трогает)
function stormGradeK() { if(citySnow()) return stormSmooth(.06,.92,stormCover); if(citySand()) return 0; return Math.min(1, Math.max(0, STORM.wet || 0) * 1.2) * Math.min(1, stormCover || 0); }
function stormGrade(visibility=1) {
    const k = stormGradeK()*visibility;
    if (k < 0.02) return;
    ctx.save();
    // В обычном режиме один холодный полупрозрачный слой вместо двух
    // полноэкранных операций смешивания, дорогих для мобильного WebKit.
    if(citySnow()){
        ctx.globalAlpha=.39*k;
        ctx.fillStyle='#131823';
        ctx.fillRect(0,0,width,height);
        ctx.restore();
        return;
    }
    if(gfxQuality!=='high') {
        ctx.globalAlpha=.27*k;
        ctx.fillStyle='#24233F';
        ctx.fillRect(0,0,width,height);
        ctx.restore();
        return;
    }
    // Для нейтрального серого оба режима дают яркость фона без насыщенности.
    // В WebKit для этой однотонной заливки быстрее режим color.
    ctx.globalCompositeOperation = clipSpriteMargins ? 'color' : 'saturation';
    ctx.fillStyle = `rgba(128,128,128,${(0.42 * k).toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = `rgba(156,164,185,${(0.5 * k).toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
}
// в дождь огонь «Опасных труб» и вода «Водонапора» не тускнеют: перерисовываются поверх серой пелены (только в проёмах, не на трубах)
function stormDrawHotFx(k, cz) {
    const hot = (typeof crystalRedK === 'number' && crystalRedK > 0.02) || (typeof crystals !== 'undefined' && crystals.length) || (typeof crystalMist !== 'undefined' && crystalMist.length);
    const wet = typeof waterStreams !== 'undefined' && waterStreams.length;
    if (!hot && !wet) return;
    ctx.save();
    if (Math.abs(cz - 1) > 0.0005) { ctx.translate(width / 2, height / 2); ctx.scale(cz, cz); ctx.translate(-width / 2, -height / 2); }
    let sq = 0; try { sq = crystalSqueeze(); } catch (e) {}
    if (hot) {
        // обрезка для огоньков: весь экран, кроме тел труб (чтобы шары не легли поверх труб)
        ctx.save();
        ctx.beginPath(); ctx.rect(-50, -50, width + 100, height + 100);
        for (const p of pipes) {
            if (p.x + p.width < -40 || p.x > width + 40) continue;
            ctx.rect(p.x - 5, -50, p.width + 10, p.top + sq + 50);
            ctx.rect(p.x - 5, height - (p.bottom + sq), p.width + 10, p.bottom + sq + 50);
        }
        ctx.clip('evenodd');
        try { ctx.globalAlpha = 0.5 * k; drawCrystals(); ctx.globalAlpha = 1; } catch (e) {}   // огоньки — в своём цвете, чуть светятся
        ctx.restore();
    }
    if (wet) {
        // вода — в своих цветах и чуть светится, будто сзади луна. В дождь вода рисуется только здесь (в основном проходе её нет), в полную яркость.
        // Каждый поток обрезается простым прямоугольником — щелью между своими трубами (это почти бесплатно, в отличие от сложной
        // обрезки «весь экран без труб», под которой раньше рисовались сотни капель и тормозил дождь)
        const all = waterStreams;
        try {
            for (const st of all) {
                const p = st.pipe; if (!p || p.x + p.width < -80 || p.x > width + 80) continue;
                const y0 = p.top + sq, yb = height - (p.bottom + sq);
                ctx.save(); ctx.beginPath(); ctx.rect(p.x - 70, y0, p.width + 140, Math.max(0, yb - y0)); ctx.clip();
                waterStreams = [st];
                ctx.globalAlpha = 1;
                __steamOn = false; __steamBack = true;
                if (typeof drawWater === 'function') drawWater();
                ctx.globalAlpha = Math.min(1, 0.75 * k);
                if (typeof drawWaterFront === 'function') drawWaterFront();
                __steamOn = true;
                if (st.on) {
                    const x = p.x + p.width * st.fx, w = st.w || p.width * 0.8;
                    ctx.globalCompositeOperation = 'lighter';
                    const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
                    g.addColorStop(0, 'rgba(170, 220, 255, 0)'); g.addColorStop(0.5, `rgba(190, 230, 255, ${(0.07 * k).toFixed(3)})`); g.addColorStop(1, 'rgba(170, 220, 255, 0)');
                    ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(x - w / 2 - 6, y0, w + 12, yb - y0);
                    ctx.globalCompositeOperation = 'source-over';
                }
                ctx.restore();
            }
        } catch (e) {} finally { waterStreams = all; __steamOn = true; }
    }
    ctx.restore();
    // жар труб — поверх и на самих трубах: в дождь ярче
    if (hot && typeof crystalDrawHeat === 'function') {
        ctx.save();
        if (Math.abs(cz - 1) > 0.0005) { ctx.translate(width / 2, height / 2); ctx.scale(cz, cz); ctx.translate(-width / 2, -height / 2); }
        // в дождь трубы не «горят», а просто остаются цветными: шляпки — красные, у устья — лёгкое свечение
        const rk = typeof crystalRedK === 'number' ? crystalRedK : 0;
        if (rk > 0.02) {
            let sq2 = 0; try { sq2 = crystalSqueeze(); } catch (e) {}
            const hs = crystalHeatSprite();
            for (const p of pipes) {
                if (p.x + p.width < -40 || p.x > width + 40) continue;
                const yT = p.top + sq2, yB = height - (p.bottom + sq2), w = p.width;
                // в дождь свечение труб шире и ярче (только в дождь)
                // перекрашиваем только саму шляпку (её точный контур: 19 px высотой, на 5 px шире трубы, скругление 6) — без прямоугольника вокруг
                ctx.globalCompositeOperation = 'color'; ctx.globalAlpha = Math.min(1, 0.9 * rk * k); ctx.fillStyle = '#FF3A2E';
                const cap = (x, y, cw, ch, r) => { ctx.moveTo(x + r, y); ctx.arcTo(x + cw, y, x + cw, y + ch, r); ctx.arcTo(x + cw, y + ch, x, y + ch, r); ctx.arcTo(x, y + ch, x, y, r); ctx.arcTo(x, y, x + cw, y, r); ctx.closePath(); };
                ctx.beginPath(); cap(p.x - 5, yT - 19, w + 10, 19, 6); cap(p.x - 5, yB, w + 10, 19, 6); ctx.fill();
                ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, 0.4 * rk * k);
                const R = w * 1.0; ctx.drawImage(hs, p.x + w / 2 - R, yT - R * 0.5, R * 2, R * 1.1); ctx.drawImage(hs, p.x + w / 2 - R, yB - R * 0.5, R * 2, R * 1.1);
            }
            ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
        }
        if (typeof crystalMist !== 'undefined' && crystalMist.length) { const ms = crystalMistSprite(); for (const m of crystalMist) { ctx.globalAlpha = Math.max(0, Math.min(1, m.a * 0.6 * k)); ctx.drawImage(ms, m.x - m.r, m.y - m.r, m.r * 2, m.r * 2); } ctx.globalAlpha = 1; }
        ctx.restore();
    }
}
// в дождь значки не тускнеют: рисуются поверх серой «пелены» в полную яркость и мягко светят вокруг, как огоньки в темноте.
// Сова, подлетая к значку, плавно возвращает свои цвета и окрашивается его светом с той стороны, где значок.
let __owlLitCv = null;
// Дополнительные проходы света не должны двигать капли.
let stormLightPass=false;
function stormLightOwlLayer(cv, box, frozen) {
    const S=viewScale*renderScale, px=Math.ceil(box*S);
    if(!cv || cv.width!==px){
        cv=document.createElement('canvas');
        cv.width=cv.height=px;
    }
    const fc=cv.getContext('2d'), main=ctx;
    fc.resetTransform();
    fc.clearRect(0,0,px,px);
    fc.save();
    fc.setTransform(S,0,0,S,(box/2-owl.x)*S,(box/2-owl.y)*S);
    ctx=fc;
    stormLightPass=true;
    try {
        if(frozen && typeof drawFrozenOwl==='function') drawFrozenOwl();
        else owl.draw();
    } finally { stormLightPass=false; ctx=main; fc.restore(); }
    return cv;
}
function stormDrawLitTokens(k, cz, share) {
    let litOwl=null;
    if (!items.length) return;
    ctx.save();
    if (Math.abs(cz - 1) > 0.0005) { ctx.translate(width / 2, height / 2); ctx.scale(cz, cz); ctx.translate(-width / 2, -height / 2); }
    const lowQ = gfxQuality === 'low';
    let best = null, bestA = 0;
    ctx.globalCompositeOperation = 'lighter';
    for (const it of items) {
        if ((it.scale !== undefined && it.scale <= 0.01) || it.x < -80 || it.x > width + 80) continue;
        const col = (routeFood.get(it.type) || CATEGORIES.question).color, sc = (it.scale !== undefined ? it.scale : 1);
        if (!lowQ) { const R = it.radius * 3.2 * sc; ctx.globalAlpha = 0.26 * k; ctx.drawImage(tokenHalo(col), it.x - R, it.y - R, R * 2, R * 2); }   // мягкий свет вокруг
        if (owl && owl.visible && !it.collected) {
            const dist = Math.hypot(it.x - owl.x, it.y - owl.y), D = 190;
            if (dist < D) { const a = Math.pow(1 - dist / D, 1.4); if (a > bestA) { bestA = a; best = { col, dx: it.x - owl.x, dy: it.y - owl.y, dist }; } }
        }
    }
    if (owl && owl.visible && typeof crystals !== 'undefined') for (const c of crystals) {   // огненные шары тоже освещают сову
        const dist = Math.hypot(c.x - owl.x, c.y - owl.y), D = 170;
        if (dist < D) { const a = Math.pow(1 - dist / D, 1.3); if (a > bestA) { bestA = a; best = { col: '#FF5A3D', dx: c.x - owl.x, dy: c.y - owl.y, dist }; } }
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    // сова у значка: поверх серой — та же сова в цвете (тем сильнее, чем ближе), с цветным бликом со стороны значка
    if (best && bestA > 0.02 && (currentFreezeFactor || 0) < 0.05 && owl.visible) {
        try {
            const S = viewScale * renderScale, box = 150, px = Math.ceil(box * S);
            // Обе подсветки используют один силуэт только при точном совмещении пикселей.
            const inset=40*S;
            if(share && gameActive && (shieldTime>0 || SHZ.k>.05) && !(currentFreezeFactor>.01)
                && Math.abs(inset-Math.round(inset))<1e-6){
                litOwl=__owlShCv=stormLightOwlLayer(__owlShCv,230,false);
                if(!__owlLitCv || __owlLitCv.width!==px){
                    __owlLitCv=document.createElement('canvas');
                    __owlLitCv.width=__owlLitCv.height=px;
                }
                const crop=__owlLitCv.getContext('2d');
                crop.resetTransform();
                crop.clearRect(0,0,px,px);
                crop.drawImage(litOwl,-Math.round(inset),-Math.round(inset));
            } else __owlLitCv=stormLightOwlLayer(__owlLitCv,box,false);
            const fc=__owlLitCv.getContext('2d');
            fc.globalCompositeOperation = 'source-atop';
            const ux = best.dx / (best.dist || 1), uy = best.dy / (best.dist || 1);
            const gx = px / 2 + ux * px * 0.16, gy = px / 2 + uy * px * 0.16;
            const g = fc.createRadialGradient(gx, gy, 0, gx, gy, px * 0.3);
            g.addColorStop(0, best.col + '73'); g.addColorStop(1, best.col + '00');   // цветной свет от значка
            fc.fillStyle = g; fc.fillRect(0, 0, px, px);
            fc.globalCompositeOperation = 'source-over';
            ctx.globalAlpha = Math.min(0.85, bestA * k * 1.1);
            ctx.drawImage(__owlLitCv, owl.x - box / 2, owl.y - box / 2, box, box);
            ctx.globalAlpha = 1;
        } catch (e) {}
    }
    items.forEach(encounters.drawPickup);   // сами значки — в полную яркость
    ctx.restore();
    return litOwl;
}
// в дождь щит и ШАЗАМ не тускнеют: сова в сфере щита (или в ШАЗАМе) рисуется поверх серой «пелены» в своих цветах,
// подсвеченная светом щита (зелёным) или ШАЗАМа (оранжевым); искры и кольца ШАЗАМа — тоже яркие
let __owlShCv = null;
function stormDrawLitOwl(k, cz, litOwl) {
    if (!owl || !owl.visible || !gameActive) return;
    const shz = (typeof SHZ !== 'undefined' && SHZ.k > 0.05) ? SHZ.k : 0, sh = shieldTime > 0;
    if (!sh && !shz) return;
    try {
        ctx.save();
        if (Math.abs(cz - 1) > 0.0005) { ctx.translate(width / 2, height / 2); ctx.scale(cz, cz); ctx.translate(-width / 2, -height / 2); }
        const S = viewScale * renderScale, box = 230, px = Math.ceil(box * S);
        __owlShCv=litOwl || stormLightOwlLayer(__owlShCv,box,currentFreezeFactor>.01);
        const fc=__owlShCv.getContext('2d');
        // свет щита/ШАЗАМа ложится на сову
        fc.setTransform(1, 0, 0, 1, 0, 0); fc.globalCompositeOperation = 'source-atop';
        const col = shz ? '#FF8A1F' : '#4ADE80';
        const g = fc.createRadialGradient(px / 2, px / 2, 0, px / 2, px / 2, px * 0.18);
        g.addColorStop(0, col + '40'); g.addColorStop(1, col + '00');
        // За радиусом свет прозрачен. Оставляем по пикселю под сглаживание.
        const pad = Math.max(0, Math.floor(px * .32) - 1);
        fc.fillStyle = g; fc.fillRect(0, pad, px, px-2*pad);
        fc.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = Math.min(0.92, k * 1.15);
        ctx.drawImage(__owlShCv, owl.x - box / 2, owl.y - box / 2, box, box);
        ctx.globalAlpha = 1;
        if (shz && typeof shazamDrawFx === 'function') shazamDrawFx();
        if (typeof drawShieldBubbles === 'function') drawShieldBubbles();
        ctx.restore();
    } catch (e) { try { ctx.restore(); } catch (e2) {} }
}
// Снег использует тот же таймер и интенсивность непогоды, что дождь.
// Частицы и их следы существуют только в кадре и не меняют физику полёта.
function citySand(){return !tutorialSession && route.current===5;}
function cityJungle(){return !tutorialSession && route.current===4;}

// Широкие гребни пыли за колоннами. Песчинки ближе к камере рисуем двумя путями.
const sandFx={height:0,grains:[]};
function sandStrength(){return stormSmooth(.04,1,stormCover);}
function sandPulse(){return .78+.15*Math.sin(routeClock*2.7)+.07*Math.sin(routeClock*5.2);}
function sandGusts(front,visibility=1){
    if(stormCover<.001)return;
    const t=routeClock, strength=sandStrength()*visibility;
    const gust=sandPulse();
    ctx.save();
    if(!front){
        if(sandFx.height!==height){
            sandFx.height=height;
            const haze=ctx.createLinearGradient(0,0,0,height);
            haze.addColorStop(0,'#301C4240');
            haze.addColorStop(.4,'#AD5A426B');
            haze.addColorStop(.67,'#DF8856AE');
            haze.addColorStop(1,'#4A203DAA');
            sandFx.haze=haze;
        }
        ctx.globalAlpha=strength*(.74+.26*gust);
        ctx.fillStyle=sandFx.haze;
        ctx.fillRect(0,0,width,height);
        if(!sandFx.plume){
            const c=document.createElement('canvas');
            c.width=512;c.height=128;
            const g=c.getContext('2d');
            g.scale(4,1);
            const dust=g.createRadialGradient(64,64,0,64,64,64);
            dust.addColorStop(0,'#FFD28B');dust.addColorStop(.48,'#FFB77484');dust.addColorStop(1,'#F4885200');
            g.fillStyle=dust;g.fillRect(0,0,128,128);
            sandFx.plume=c;
        }
        for(let j=0;j<10;j++){
            const wide=380+90*(j%3), h=40+14*(j%4);
            const x=width-((t*(73+j*13)+j*277)%(width+wide));
            const y=height*(.26+.049*j)+15*Math.sin(t*1.7+j);
            ctx.globalAlpha=strength*gust*(.09+.025*j);
            ctx.save();ctx.translate(x,y);ctx.rotate(-.08+.035*Math.sin(t+j));
            ctx.drawImage(sandFx.plume,0,-h/2,wide,h);ctx.restore();
        }
    }else{
        // Одна пелена на весь передний план, без отдельной струи перед совой.
        ctx.globalAlpha=strength*(.1+.08*gust);
        ctx.fillStyle='#D99256';ctx.fillRect(0,0,width,height);
        if(sandFx.plume){
            for(let j=0;j<4;j++){
                const w=width*(1.55+.18*j),h=height*(.18+.04*j);
                const x=width-((t*(126+31*j)+j*324)%(width+w));
                const y=height*(.12+j*.19)+31*Math.sin(t*.85+j*2);
                ctx.globalAlpha=strength*gust*(.16+.025*j);
                ctx.drawImage(sandFx.plume,x,y-h/2,w,h);
            }
        }
        const count=Math.floor((gfxQuality==='low'?76:183)*strength);
        const a=sandFx.grains;
        while(a.length<count)a.push({x:Math.random(),y:Math.random(),z:Math.random()});
        ctx.lineCap='round';ctx.strokeStyle='#FFD194';
        for(let pass=0;pass<2;pass++){
            ctx.beginPath();
            for(let j=pass;j<count;j+=2){
                const d=a[j],speed=100+140*d.z+pass*180;
                const x=width+20-((d.x*(width+40)+speed*(t-.055*Math.cos(t*2.7)))%(width+40));
                const y=d.y*height+14*Math.sin(t*2+j)-.09*(x-width*.5);
                const len=1+d.z*(pass?9:4)*gust;
                // Знаки читаются сквозь пелену, без длинных штрихов на самом значке.
                let blocked=false;
                for(const it of items){
                    if(!it.collected && Math.hypot(width/2+(it.x-width/2)*camZoom-x-len*.5,height/2+(it.y-height/2)*camZoom-y)<28){blocked=true;break;}
                }
                if(blocked)continue;
                ctx.moveTo(x,y);ctx.lineTo(x+len,y-len*.09);
            }
            ctx.globalAlpha=strength*gust*(pass ? .54 : .32);
            ctx.lineWidth=pass?1.18:.82;ctx.stroke();
        }
    }
    ctx.restore();
}

function citySnow() { return !tutorialSession && route.current===2; }
let snowFlake, snowDust;
function prepareSnow(){
    if (snowFlake) return;
    snowDust=makeSprite(12,12,2,g=>{
        const color=g.createRadialGradient(6,6,.4,6,6,6);
        color.addColorStop(0,'#FFFFFF');color.addColorStop(.4,'#C9FFFFDF');color.addColorStop(1,'#C9FFFF00');
        g.fillStyle=color;g.fillRect(0,0,12,12);
    });
    snowFlake=makeSprite(20,20,2,g=>{
        g.drawImage(snowDust,0,0,20,20);
        g.translate(10,10);g.strokeStyle='#EDFEFF';g.lineCap='round';g.lineWidth=1.65;
        g.beginPath();
        for(let i=0;i<6;i++) {
            g.moveTo(0,0);g.lineTo(0,-8);
            g.moveTo(-2.2,-6.2);g.lineTo(0,-4.5);g.lineTo(2.2,-6.2);
            g.rotate(Math.PI/3);
        }
        g.stroke();
    });
}
function drawSnow(rk,visibility,lens){
    const flakes=STORM.snow, hits=STORM.snowHits;
    if(rk<=0 && !hits.length && !flakes.length)return;
    prepareSnow();
    const dt=Math.max(0,Math.min(3,dtMult));
    const density=gfxQuality==='low'?60:gfxQuality==='medium'?84:108;
    const target=Math.round(density*Math.min(2.3,Math.max(1,width/430))*Math.sqrt(rk));
    while(flakes.length<target)flakes.push({x:Math.random()*width,y:Math.random()*height,z:Math.random(),phase:Math.random()*6.28,alpha:0});
    const cz=lens || 1, ox=width/2+(owl.x-width/2)*cz, oy=height/2+(owl.y-height/2)*cz;
    const shielded=shieldTime>0, radius=(shielded?28:15)*cz;
    const canLand=(gameActive||waitingFirstTap)&&owl.visible;
    const wind=.24+.57*rk+.16*Math.sin(frame*.014);
    ctx.save();
    for(let i=flakes.length-1;i>=0;i--){
        const f=flakes[i], z=f.z;
        f.alpha=Math.min(1,f.alpha+dt*(i>=target?-.04:.04));
        if(f.alpha<=0 && i>=target){flakes[i]=flakes[flakes.length-1];flakes.pop();continue;}
        f.phase+=dt*(.014+z*.013);
        f.x+=dt*((.32+z*.19)*Math.sin(f.phase)-wind*(.5+z));
        f.y+=dt*(.54+z*1.12+rk*.3);
        if(f.y>height+7){f.y=-7;f.x=Math.random()*width}
        if(f.x< -6)f.x=width+6;
        if(f.x>width+6)f.x=-6;
        const dx=f.x-ox, dy=f.y-oy;
        if(canLand && dx*dx+dy*dy<radius*radius){
            if(dy<=1 && z>.28 && hits.length<8) {
                const a=Math.atan2(dy,dx);
                hits.push({x:Math.cos(a)*radius,y:Math.sin(a)*radius,t:0,shielded});
                if(shielded && typeof shieldTouch==='function')shieldTouch(a,.08);
            }
            f.y=-7;f.x=Math.random()*width;continue;
        }
        const big=z>.86, size=(big?7+z*3:2.4+z*4.6);
        ctx.globalAlpha=visibility*(.4+z*.56)*f.alpha;
        ctx.drawImage(big?snowFlake:snowDust,f.x-size/2,f.y-size/2,size,size);
    }
    for(let i=hits.length-1;i>=0;i--) {
        const h=hits[i]; h.t+=dt;
        const t=h.t/(h.shielded?16:32);
        if(t>=1 || !canLand || h.shielded!==shielded){hits.splice(i,1);continue;}
        const x=ox+h.x, y=oy+h.y;
        ctx.globalAlpha=visibility*(1-t*t);
        ctx.drawImage(snowFlake,x-4,y-4,8,8);
        if(t<.6)for(let k=-1;k<=1;k++){
            ctx.drawImage(snowDust,x+k*13*t-1.6,y-19*t+20*t*t-1.6,3.2,3.2);
        }
    }
    ctx.restore();
}
function stormDrawRain(visibility=1,lens=camZoom) {
    const si = Math.max(0, stormIntensity), rk = stormRainK(si);
    if(citySand()){sandGusts(true,visibility);return;}
    if(citySnow()){drawSnow(rk,visibility,lens);return;}
    const lowQ = gfxQuality === 'low', tropical=cityJungle(), N = tropical ? (lowQ?156:318) : (lowQ?110:220);
    const n = Math.round(N * rk);
    const D = STORM.drops;
    while (D.length < n) D.push({ x: Math.random() * (width + 120), y: Math.random() * height, z: 0.4 + Math.random() * 0.6 });
    if (D.length > n) D.length = n;
    if (!D.length) return;
    const heavy = tropical ? rk : stormSmooth(0.5, 1, si), wind = -(0.12 + 0.3 * si);
    for (const d of D) {
        const v = (8 + (tropical?14:10) * heavy) * (0.6 + 0.4 * d.z);
        d.y += v * dtMult; d.x += v * wind * dtMult;
        if (d.y > height + 20 || d.x < -40) { d.y = -Math.random() * 60; d.x = Math.random() * (width + 120); }
    }
    // щит не пропускает дождь: внутри сферы штрихов нет, сверху о неё разбиваются капли
    const shOn = shieldTime > 0 && gameActive && owl && owl.visible;
    ctx.save();
    if (shOn) {
        const cz = lens, ox = width / 2 + (owl.x - width / 2) * cz, oy = height / 2 + (owl.y - height / 2) * cz, R = 28 * cz;
        ctx.beginPath(); ctx.rect(-50, -50, width + 100, height + 100); ctx.arc(ox, oy, R, 0, Math.PI * 2, true); ctx.clip('evenodd');
        // капля долетела до сферы: на этом месте — маленький всплеск, сама капля дальше не летит
        for (const d of D) {
            const dx = d.x - ox, dy = d.y - oy;
            if (dy < R * 0.35 && dx * dx + dy * dy < R * R) {
                if (d.z > 0.6 && typeof waterSplash === 'function') {
                    const a = Math.atan2(dy, dx);
                    waterSplash(owl.x + Math.cos(a) * 28, owl.y + Math.sin(a) * 28, 1, a + (Math.random() - 0.5) * 0.7, 0.6, 1 + Math.random(), 0.2, 0.7);
                    if (typeof shieldTouch === 'function' && Math.random() < 0.15) shieldTouch(a, 0.2);
                }
                d.y = -Math.random() * 60; d.x = Math.random() * (width + 120);
            }
        }
    }
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgb(163, 187, 217)';
    for (let pass = 0; pass < 2; pass++) {   // дальние капли тоньше и прозрачнее, ближние — чуть ярче
        ctx.beginPath();
        for (const d of D) {
            if ((d.z > 0.75) !== (pass === 1)) continue;
            const len = (4 + (tropical?24:20) * heavy) * d.z;
            ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - len * wind, d.y - len);
        }
        // толщина — не тоньше ~1,2 экранного пикселя: иначе при пониженном качестве косые штрихи «рвутся» лесенкой
        const S = Math.max(0.5, (typeof viewScale === 'number' ? viewScale : 1) * renderScale * (typeof WORLD_K === 'number' ? WORLD_K : 1));
        const lw = Math.max(pass ? 1.1 : 0.8, (pass ? 1.5 : 1.2) / S);
        ctx.globalAlpha = visibility * (pass ? (0.2 + 0.28 * heavy) : (0.14 + 0.22 * heavy)) * Math.min(1, (pass ? 1.1 : 0.8) / lw * 1.15);
        ctx.lineWidth = lw;
        ctx.stroke();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
}

// ---------- мокрая сова: крошечные капли лежат прямо на контуре совы (как бусинки на трубах), медленно стекают вниз и срываются ----------
// вызывается из owl.draw в координатах тела совы; контур — тот же, что у тела (OWL_BODY_PTS)
// Локальные точки на оперении, ушках и клюве двигаются вместе с рисунком.
// Без отдельного генератора частиц. Влажность нарастает и уходит вместе с совой.
function rainBead(g,x,y,r,phase,dx=0,dy=0) {
    const wet=STORM.wet;
    if(!(wet>.025)||citySnow()||citySand()||tutorialSession||!gameActive)return;
    const t=(datePalmMotion.matches?.46:(phase*.53)%1);
    const slide=stormSmooth(.38,.93,t);
    const k=stormSmooth(0,.3,t)*(1-stormSmooth(.87,1,t));
    const a=wet*(.06+.88*k);
    x+=dx*slide;y+=dy*slide;
    r*=.66+.34*k;
    g.save();
    g.globalAlpha*=a;
    g.beginPath();g.ellipse(x,y,r,r*1.14,0,0,Math.PI*2);
    g.strokeStyle='#203C60C0';g.lineWidth=.54;g.stroke();
    g.fillStyle='#87C6EBC6';g.fill();
    g.beginPath();g.arc(x-.28*r,y-.38*r,.53*r,0,Math.PI*2);
    g.fillStyle='#F4FFFF';g.fill();
    g.restore();
}
function stormDrawOwlWet(g, o) {
    const wet = Math.max(citySnow() || citySand() ? 0 : STORM.wet || 0, o._wWet || 0), P = (typeof OWL_BODY_PTS !== 'undefined') ? OWL_BODY_PTS.p : null;   // мокнет в дождь или под «Водонапором»
    const B = o._wb || (o._wb = []);
    if (!P || (wet < 0.03 && !B.length && !(o._wbb && o._wbb.length))) return;
    const n = P.length, dt = stormLightPass ? 0 : (typeof dtMult === 'number' ? dtMult : 1);
    const at = (t) => { const i = ((Math.floor(t) % n) + n) % n, j = (i + 1) % n, f = t - Math.floor(t); return [P[i][0] + (P[j][0] - P[i][0]) * f, P[i][1] + (P[j][1] - P[i][1]) * f, i, j]; };
    // новые капли — на верхней половине контура (голова, спина, грудка)
    const shielded = typeof shieldTime !== 'undefined' && shieldTime > 0;   // щит прикрывает: новые капли на сову не садятся
    if (!stormLightPass && !shielded && wet > 0.1 && B.length < 6 + Math.round(wet * 8) && Math.random() < 0.05 * wet * dt) {
        let t = 0, tries = 0;
        do { t = Math.random() * n; tries++; } while (at(t)[1] > 3 && tries < 8);
        if (at(t)[1] <= 3) B.push({ t, r: 0.4 + Math.random() * 1.15, age: 0, v: 0 });
    }
    // капли и на самом теле: на голове, боку, крыле — разного размера, медленно сползают вниз и пропадают
    const BB = o._wbb || (o._wbb = []);
    const inBody = (x, y) => { let c = false; for (let i = 0, j = n - 1; i < n; j = i++) { const xi = P[i][0], yi = P[i][1], xj = P[j][0], yj = P[j][1]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
    if (!stormLightPass && !shielded && wet > 0.1 && BB.length < 3 + Math.round(wet * 7) && Math.random() < 0.04 * wet * dt) {
        for (let tr = 0; tr < 10; tr++) {
            const x = -13 + Math.random() * 24, y = -13 + Math.random() * 24;
            if (inBody(x, y) && Math.hypot(x - 5.2, y + 4) > 6.5) { BB.push({ x, y, r: 0.35 + Math.random() * 1.0, age: 0, v: 0.004 + Math.random() * 0.012 }); break; }
        }
    }
    for (let k = BB.length - 1; k >= 0; k--) {
        const b = BB[k]; b.age += dt;
        b.v = Math.min(0.09, b.v + 0.00012 * dt * b.r);   // крупная капля сползает быстрее
        b.y += b.v * dt; b.x -= b.v * 0.15 * dt;          // чуть назад по ходу полёта
        const wv = b.own ? 1 : Math.min(1, wet * 2);   // капля с трубы видна и на сухой сове
        const life = Math.min(1, b.age / 25) * (wet < 0.02 && !b.own ? 0 : 1);
        if (!inBody(b.x, b.y + b.r) || b.age > 700 || life <= 0) { BB.splice(k, 1); continue; }
        const r = b.r * (0.5 + 0.5 * Math.min(1, b.age / 30)), st = 1 + Math.min(0.5, b.v * 8);   // в движении чуть вытягивается
        g.save(); g.translate(b.x, b.y);
        g.globalAlpha = 0.55 * wv * life; g.fillStyle = 'rgb(150, 196, 240)';
        g.beginPath(); g.ellipse(0, 0, r, r * st, 0, 0, Math.PI * 2); g.fill();
        g.globalAlpha = 0.5 * wv * life; g.strokeStyle = 'rgba(90, 140, 200, 0.9)'; g.lineWidth = Math.max(0.12, r * 0.18);
        g.beginPath(); g.ellipse(0, 0, r, r * st, 0, 0.2, Math.PI - 0.2); g.stroke();   // тень снизу
        g.globalAlpha = 0.95 * wv * life; g.fillStyle = '#F4FBFF';
        g.beginPath(); g.arc(-r * 0.35, -r * 0.35 * st, Math.max(0.15, r * 0.28), 0, Math.PI * 2); g.fill();   // блик
        g.restore();
    }
    g.save();
    for (let k = B.length - 1; k >= 0; k--) {
        const b = B[k]; b.age += dt;
        // стекает вниз по контуру: в сторону соседней точки, которая ниже; набирая вес, чуть быстрее
        const [x0, y0] = at(b.t), yF = at(b.t + 0.5)[1], yB = at(b.t - 0.5)[1];
        const dir = yF > yB ? 1 : -1, slope = Math.abs(yF - yB);
        if (!stormLightPass) b.v = Math.min(0.06, b.v + 0.0006 * dt * (0.3 + slope)) * (slope < 0.15 ? 0.9 : 1);
        b.t += dir * b.v * dt;
        const [x, y, i, j] = at(b.t);
        // внизу капля срывается
        const wv = b.own ? 1 : Math.min(1, wet * 2);   // капля с трубы видна и на сухой сове
        if ((y > 13 && slope > 0.3) || b.age > 900 || (wet < 0.02 && !b.own)) {
            if (y > 13 && gameActive && typeof particles !== 'undefined') particles.push({ x: o.x + x * 1.29, y: o.y + (y + 2.7) * 1.29, vx: -0.2, vy: 1.2, color: '#ACD0F5', alpha: 0.8, size: 0.9, decay: 0.03 });
            B.splice(k, 1); continue;
        }
        // капля лежит на контуре: купол наружу, плоское основание по линии контура
        const tx = P[j][0] - P[i][0], ty = P[j][1] - P[i][1], ang = Math.atan2(ty, tx);
        let nx = -ty, ny = tx; if (nx * (x + 1) + ny * (y - 3) < 0) { nx = -nx; ny = -ny; }   // нормаль наружу (от центра тела)
        const out = Math.atan2(ny, nx), gr = Math.min(1, b.age / 30), r = b.r * (0.5 + 0.5 * gr);
        g.save(); g.translate(x, y); g.rotate(out + Math.PI / 2);
        g.globalAlpha = 0.75 * wv; g.fillStyle = 'rgb(172, 208, 245)';
        g.beginPath(); g.ellipse(0, 0, r, r * 1.1, 0, Math.PI, 0); g.ellipse(0, 0, r, r * 0.35, 0, 0, Math.PI); g.fill();
        g.globalAlpha = 0.9 * wv; g.fillStyle = '#F2FAFF';
        g.fillRect(-r * 0.45, -r * 0.8, Math.max(0.18, r * 0.4), Math.max(0.18, r * 0.4));
        g.restore();
    }
    g.restore();
}
