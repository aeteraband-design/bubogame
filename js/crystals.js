// ===== Эффект «Опасные трубы» (в коде — crystal) =====
// Редкий значок с огнём. Берём — 10 секунд шляпки труб плавно краснеют, и из труб начинают вылетать яркие огненные шары:
// из верхней трубы вниз или из нижней вверх, пролетают проём и уходят в противоположную трубу. Вылетают случайно, раз за разом —
// в них можно врезаться. Сколько одновременно летит в одной трубе — по сложности: Суперлайт/Лайт — 1, Медиум/Медиум+ — 2, Хард/Хард+ — 3
// (дорожки на равном расстоянии по ширине трубы). Попадание снимает пол-жизни. Щит отбивает, ШАЗАМ сдувает.
// Общий график огня и воды хранится отдельно для каждой темы.
const CRYSTAL = { SEC: 10, GAP: [[80, 140], [68, 123], [58, 107], [50, 93], [42, 80], [35, 68], [28, 58]],   // пауза между шарами из одной трубы, кадры — по уровню сложности (сначала реже)
    COLOR: '#FF4A3D', HIT_DMG: 0.5, PER_PIPE: [1, 1, 2, 2, 2, 3, 3], id: 0 };
let crystalTime = 0;          // сколько кадров ещё идёт эффект
let crystals = [];            // огненные шары
let crystalPending = false;   // следующий подходящий значок на пути запускает один из двух эффектов труб
let crystalRedK = 0;          // 0..1 — насколько покраснели трубы (плавно)

// Оба эффекта принадлежат обычным городским трубам. Погода от них независима.
const PIPE_HAZARDS = ['crystal','water'];
function cityPipesActive() { return !tutorialSession && CITIES[route.current].id==='city'; }
function crystalPlanBuild() {
    if (!cityPipesActive()) return [];
    const total = TOTAL_THEMES, f = ADMIN_CFG.crystalFreq | 0;
    const flight = topicFlight(), cached = flight.hazard;
    const kind = i => PIPE_HAZARDS[(i + flight.wins) % PIPE_HAZARDS.length];
    const oldKey = total + '|' + f, key = oldKey + '|city-duo';
    if (cached?.key === key) return cached.plan;
    if (cached?.key === oldKey + '|city-trio' || cached?.key === oldKey || cached?.key === oldKey + '|snow' || cached?.key === oldKey + '|climate|city') {
        // У начатой темы оставляем прежние точки и отметки о пройденных событиях.
        cached.plan.forEach((point, i) => { if (!point.done) point.kind = kind(i); });
        cached.key = key;
        return cached.plan;
    }
    // Одна, две и три опасности по третям полёта.
    const counts = f <= 0 ? [1, 2, 3] : Array(ROUND_GOAL).fill(f === 1 ? 1 : 2);
    const plan = flightHazardPlan(counts,kind);
    flight.hazard = { key, plan };
    return plan;
}
// Разброс внутри каждого отрезка сохраняет расстояние между событиями.
function flightHazardPlan(counts,kind) {
    const total = TOTAL_THEMES, plan = [], now = getTotalCollectedThemes();
    if (total < 100) {
        // В коротком полёте сохраняем разные эффекты, оставляем место до финиша.
        const normal = counts.reduce((a,b)=>a+b,0);
        const size = Math.min(normal, Math.floor(total/3), Math.max(3,Math.round(normal*total/100)));
        for (let i=0;i<size;i++) {
            const jitter = FlightDice.draw('fire') * Math.max(0,total/size-4);
            const at = Math.round((i+.5)*total/size + jitter/2 - Math.max(0,total/size-4)/4);
            plan.push({at,done:at<now,kind:kind(i)});
        }
        return plan;
    }
    counts.forEach((count, group) => {
        const length = total / counts.length / count;
        for (let j = 0; j < count; j++) {
            const middle = (group * count + j + .5) * length;
            const at = Math.round(middle + (FlightDice.draw('fire') - .5) * length * .25);
            if (at < 1 || at >= total || at === plan.at(-1)?.at) continue;
            plan.push({ at, done: at < now, kind: kind(plan.length) });
        }
    });
    return plan;
}
function crystalOnTheme() {
    if (!cityPipesActive()) { crystalPending=false; return; }
    const n = getTotalCollectedThemes();
    const point = crystalPlanBuild().find(p => !p.done && p.at === n);
    if (point) {
        point.done = true;
        crystalPending = point.kind;
    }
}
function crystalReset() { crystalTime = 0; crystals.length = 0; crystalRedK = 0; crystalMist.length = 0; }

// значок взят: включаем эффект
function registerCrystal() {
    if (!cityPipesActive()) return null;
    crystalTime = CRYSTAL.SEC * 60; CRYSTAL.id++;
    try { AudioFX.playStarCollect(); AudioFX.playPipesHeat(); Haptics.powerup(); } catch (e) {}
    return { target: 'other', text: `Опасные трубы ${CRYSTAL.SEC}с`, color: CRYSTAL.COLOR, icon: 'fa-fire' };
}

// ---- рисование ----
// огненный шар: внутри раскалённый жёлто-оранжевый, к краям красный, вокруг ореол (рисуется «светом» — режим lighter)
let __orbSpr = null;
function crystalSprite() {
    if (__orbSpr) return __orbSpr;
    const S = 3, W = 48, c = document.createElement('canvas'); c.width = c.height = W * S;
    const g = c.getContext('2d');
    g.scale(S, S); g.translate(W / 2, W / 2);
    const h = g.createRadialGradient(0, 0, 2, 0, 0, W / 2);
    h.addColorStop(0, 'rgba(255, 140, 50, 0.95)'); h.addColorStop(0.22, 'rgba(255, 70, 40, 0.55)'); h.addColorStop(0.55, 'rgba(230, 20, 40, 0.18)'); h.addColorStop(1, 'rgba(200, 0, 30, 0)');
    g.fillStyle = h; g.beginPath(); g.arc(0, 0, W / 2, 0, Math.PI * 2); g.fill();
    const b = g.createRadialGradient(0, 0, 0.3, 0, 0, 7.5);
    b.addColorStop(0, '#FFF6C8'); b.addColorStop(0.2, '#FFD35A'); b.addColorStop(0.45, '#FF9A2E'); b.addColorStop(0.72, '#FF4A2A'); b.addColorStop(1, 'rgba(210, 20, 40, 0)');
    g.fillStyle = b; g.beginPath(); g.arc(0, 0, 7.5, 0, Math.PI * 2); g.fill();
    return (__orbSpr = c);
}
function drawCrystals() {
    if (!crystals.length) return;
    const sp = crystalSprite();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const c of crystals) {
        ctx.globalAlpha = c.kn&&!c.reflected ? Math.min(1, c.kl / 25) : 1;
        const s = 34 * (1 + 0.12 * Math.sin(c.age * 0.45 + c.ph));   // мерцает
        ctx.drawImage(sp, c.x - s / 2, c.y - s / 2, s, s);
    }
    ctx.restore();
}
// таймер эффекта — красно-оранжевая плашка с пульсирующим огненным свечением
(function () {
    try {
        const st = document.createElement('style');
        const C = '.buff-tag[data-key="crystal"],.fly-label-tag[data-key="crystal"]';
        // обычная плашка своего цвета; иногда по контуру по кругу пробегает светлый блик (как у плашки сил при увеличении максимума).
        // Свою animation у плашки не трогаем (у улетающей подсказки это её полёт)
        st.textContent = '@property --dngA{syntax:"<angle>";inherits:false;initial-value:0deg}'
            + '#buffBar .buff-tag[data-key="crystal"]{position:relative}'
            + C.split(',').map(x => x + '::after').join(',') + '{content:"";position:absolute;inset:-1.5px;border-radius:inherit;padding:1.5px;pointer-events:none;'
            + 'background:conic-gradient(from var(--dngA),transparent 0deg,rgba(255,255,255,.95) 30deg,#FF4A3D 62deg,transparent 105deg,transparent 360deg);'
            + '-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude;'
            + 'animation:dngRun 5s linear infinite}'
            + '@keyframes dngRun{0%{--dngA:0deg;opacity:1}24%{--dngA:360deg;opacity:1}27%{--dngA:360deg;opacity:0}100%{--dngA:360deg;opacity:0}}';
        document.head.appendChild(st);
    } catch (e) {}
})();

// ---- логика ----
function crystalBurst(x, y, n) {
    for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, v = 0.8 + Math.random() * 2.6;
        particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.6, color: Math.random() < 0.5 ? '#FFD27A' : '#FF4A3D', alpha: 0.95, size: 1.6 + Math.random() * 1.8, decay: 0.05, isStar: true });
    }
}
// вызывается каждый кадр после движения труб: speed — скорость, с которой уезжают трубы, squeeze — текущее сужение проёма
// ===== жар труб: красный туман из устьев и лёгкое свечение раскалённых труб =====
const crystalMist = [];
let __cMistSpr = null, __cHeatSpr = null;
function crystalMistSprite() {
    if (__cMistSpr) return __cMistSpr;
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255, 90, 60, 0.5)'); gr.addColorStop(0.5, 'rgba(240, 40, 50, 0.2)'); gr.addColorStop(1, 'rgba(220, 20, 40, 0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return (__cMistSpr = c);
}
function crystalHeatSprite() {   // мягкое красное пятно у устья
    if (__cHeatSpr) return __cHeatSpr;
    const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d');
    const gr = g.createRadialGradient(48, 48, 0, 48, 48, 48);
    gr.addColorStop(0, 'rgba(255, 120, 70, 0.75)'); gr.addColorStop(0.35, 'rgba(255, 60, 50, 0.35)'); gr.addColorStop(1, 'rgba(200, 10, 30, 0)');
    g.fillStyle = gr; g.fillRect(0, 0, 96, 96);
    return (__cHeatSpr = c);
}
function crystalSqueeze() { try { return currentDifficultySqueeze + (currentCompressionFactor * compressionMaxForLevel()); } catch (e) { return 0; } }
// boost: 1 — обычно; в дождь рисуется ещё раз поверх серой пелены — ярко
function crystalDrawHeat(boost) {
    const rk = typeof crystalRedK === 'number' ? crystalRedK : 0;
    if (rk < 0.02 && !crystalMist.length) return;
    const sq = crystalSqueeze(), hs = crystalHeatSprite(), ms = crystalMistSprite();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (rk > 0.02) {
        const t = (typeof frame === 'number' ? frame : 0);
        for (const p of pipes) {
            if (p.x + p.width < -40 || p.x > width + 40) continue;
            const w = p.width, cx = p.x + w / 2, flick = 0.88 + 0.12 * Math.sin(t * 0.13 + p.x * 0.05);
            const yT = p.top + sq, yB = height - (p.bottom + sq);
            // раскалённая труба: красный отсвет по телу, сильнее у устья
            for (const [y0, dir] of [[yT, -1], [yB, 1]]) {
                const L = 150, g = ctx.createLinearGradient(0, y0, 0, y0 + dir * L);
                g.addColorStop(0, `rgba(255, 60, 40, ${(0.16 * rk * boost * flick).toFixed(3)})`); g.addColorStop(1, 'rgba(255, 40, 40, 0)');
                ctx.globalAlpha = 1; ctx.fillStyle = g;
                ctx.fillRect(p.x - 5, Math.min(y0, y0 + dir * L), w + 10, L);
                ctx.globalAlpha = Math.min(1, 0.55 * rk * boost * flick);
                const R = w * 0.95; ctx.drawImage(hs, cx - R, y0 - R * 0.55, R * 2, R * 1.1);   // свечение из устья
            }
        }
    }
    for (const m of crystalMist) { ctx.globalAlpha = Math.max(0, Math.min(1, m.a * boost)); ctx.drawImage(ms, m.x - m.r, m.y - m.r, m.r * 2, m.r * 2); }
    ctx.restore();
}
function crystalMistUpdate(speed, squeeze) {
    const dt = dtMult, rk = typeof crystalRedK === 'number' ? crystalRedK : 0;
    if (rk > 0.1 && gfxQuality !== 'low') {
        for (const p of pipes) {
            if (p.x + p.width < -30 || p.x > width + 30) continue;
            if (Math.random() < 0.12 * rk * dt && crystalMist.length < 36) {
                const top = Math.random() < 0.5, y0 = top ? p.top + squeeze : height - (p.bottom + squeeze);
                crystalMist.push({ x: p.x + 6 + Math.random() * (p.width - 12), y: y0 + (top ? 4 : -4), vy: (top ? 1 : -1) * (0.12 + Math.random() * 0.3), vx: (Math.random() - 0.5) * 0.2, r: 14 + Math.random() * 12, a: 0.2 + 0.14 * rk });
            }
        }
    }
    for (let i = crystalMist.length - 1; i >= 0; i--) {
        const m = crystalMist[i];
        m.x += (m.vx - speed) * dt; m.y += m.vy * dt; m.r += 0.13 * dt; m.a -= 0.0032 * dt;
        if (m.a <= 0 || m.x < -60) crystalMist.splice(i, 1);
    }
}
function crystalUpdate(speed, squeeze, transit=false) {
    const dt = dtMult, shz = typeof shazamBusy === 'function' && shazamBusy();
    crystalRedK = Math.max(0, Math.min(1, crystalRedK + (crystalTime > 0 ? 1 : -1) * dt / 50));   // трубы краснеют и остывают ~0,8 с
    crystalMistUpdate(speed, squeeze);
    if (crystalTime > 0) {
        if(!transit)crystalTime -= dt;
        if (crystalTime <= 0 && !shz) { try { AudioFX.playPipesCool(); } catch (e) {} }   // трубы остывают
        let lv = 0; try { lv = getDifficultyIndex(); } catch (e) {}
        const N = CRYSTAL.PER_PIPE[lv] || 1;
        for (const p of pipes) {
            if (p.x + p.width < owl.x - 30 || p.x > width - 10) continue;   // трубы на экране впереди и рядом с совой
            if (p.wardrobe) continue;
            if (p._cId !== CRYSTAL.id) { p._cId = CRYSTAL.id; p._cT = 10 + FlightDice.draw('fire') * 50; }
            // из устьев труб всё время вылетают крошечные огненные искорки
            if (Math.random() < 0.3 * dt && particles.length < 500) {
                const top = Math.random() < 0.5, sx = p.x + 4 + Math.random() * (p.width - 8), sy = top ? p.top + squeeze + 1 : height - (p.bottom + squeeze) - 1;
                particles.push({ x: sx, y: sy, vx: (Math.random() - 0.5) * 0.25 - speed, vy: (top ? 1 : -1) * (0.7 + Math.random() * 1.1), color: Math.random() < 0.5 ? '#FFD27A' : (Math.random() < 0.6 ? '#FF4A3D' : '#FFFFFF'), alpha: 0.95, size: 0.6 + Math.random() * 0.9, decay: 0.03 + Math.random() * 0.025, isStar: true });
            }
            p._cT -= dt;
            if (p._cT > 0) continue;
            const G = CRYSTAL.GAP[lv] || CRYSTAL.GAP[0];
            p._cT = G[0] + FlightDice.draw('fire') * (G[1] - G[0]);   // случайно; с ростом сложности — чаще
            const used = new Set(); for (const o of crystals) if (o.pipe === p && !o.kn) used.add(o.lane);
            if (used.size >= N) continue;   // в трубе уже летит столько, сколько можно
            const free = []; for (let k = 0; k < N; k++) if (!used.has(k)) free.push(k);
            const lane = free[Math.floor(FlightDice.draw('fire') * free.length)], d = FlightDice.draw('fire') < 0.5 ? 1 : -1;
            const x = p.x + (lane + 1) / (N + 1) * p.width;
            crystals.push({ pipe: p, lane, x:x+speed*dt, y: d > 0 ? p.top + squeeze - 20 : height - (p.bottom + squeeze) + 20, d, vy: d * (1.6 + FlightDice.draw('fire') * 0.8), age: 0, ph: FlightDice.draw('fire') * 6.28 });
        }
    }
    for (let i = crystals.length - 1; i >= 0; i--) {
        const c = crystals[i];
        c.age += dt; c.x -= speed * dt;
        const rr = 6;
        if (c.kn) {
            if(c.reflected){
                // Трубы уже сдвинулись. Начинаем шаг с прежней позиции огонька.
                c.x+=speed*dt;
                c.vx=c.kvx-speed;c.vy=c.kvy;
                if(!advanceRicochet(c,dt,speed,squeeze,rr,true,shieldTime>0)){crystals.splice(i,1);continue}
                c.kvx=c.vx+speed;c.kvy=c.vy;
            }else{
                c.x+=c.kvx*dt;c.y+=c.kvy*dt;c.kvy+=.06*dt;c.kvx*=Math.pow(.985,dt);c.kl-=dt;
            }
            if (particles.length < 450 && Math.random() < 0.8 * dt) particles.push({ x: c.x, y: c.y, vx: -c.kvx * 0.15 + (Math.random() - 0.5) * 0.6, vy: -c.kvy * 0.15 + (Math.random() - 0.5) * 0.6, color: Math.random() < 0.5 ? '#FFD27A' : '#FF4A3D', alpha: 0.9, size: 0.8 + Math.random() * 1.1, decay: 0.07, isStar: true });
            if ((!c.reflected&&c.kl <= 0) || c.x < -40 || c.x > width + 40 || c.y < -40 || c.y > height + 40) crystals.splice(i, 1);
            continue;
        }
        c.vy = c.d > 0 ? Math.min(6, c.vy + 0.07 * dt) : Math.max(-6, c.vy - 0.07 * dt); c.y += c.vy * dt;
        // в проёме между трубами? (внутри труб шар скрыт за ними)
        let inGap = true;
        if (c.pipe) { const p = c.pipe; inGap = c.y > p.top + squeeze && c.y < height - (p.bottom + squeeze); }
        // шар сыплет искрами, они летят строго назад — короткий искрящийся хвост
        if (inGap && particles.length < 450) {
            c.sp = (c.sp || 0) - dt;
            while (c.sp <= 0) {
                c.sp += 1.3 + Math.random() * 1.5;   // искр меньше, хвост — рассыпчатый, а не тонкая струйка
                particles.push({ x: c.x + (Math.random() - 0.5) * 7, y: c.y - c.d * Math.random() * 4, vx: -speed + (Math.random() - 0.5) * 0.9,   /* искры едут вместе с трубой и чуть разлетаются в стороны */ vy: -c.vy * (0.04 + Math.random() * 0.32) + (Math.random() - 0.5) * 0.5, color: Math.random() < 0.55 ? '#FFD27A' : (Math.random() < 0.5 ? '#FF4A3D' : '#FFFFFF'), alpha: 1, size: 0.7 + Math.random() * 2, decay: 0.05 + Math.random() * 0.06, isStar: true });
            }
        }
        // пролетел проём и скрылся в противоположной трубе
        if (c.pipe) {
            const p = c.pipe, edge = c.d > 0 ? height - (p.bottom + squeeze) : p.top + squeeze;
            if (c.d > 0 ? c.y > edge + 22 : c.y < edge - 22) { crystals.splice(i, 1); continue; }
        }
        let gone = c.x < -40 || c.y > height + 30 || c.y < -30;
        if (!inGap) { if (gone) crystals.splice(i, 1); continue; }
        if (!gone && !transit && gameActive && !shz) {
            pipePickups.fire(c,speed*dt);
            if(c.struck){crystals.splice(i,1);continue}
        }
        const knock = (pow) => {
            const a = Math.atan2(c.y - owl.y, c.x - owl.x);
            c.kn = true; c.reflected=!shz; c.kl = 60; c.kvx = Math.cos(a) * pow + (shz ? 2 : 0); c.kvy = Math.sin(a) * pow - 1;
            crystalBurst(c.x, c.y, shz ? 8 : 5);
        };
        if (!gone && !transit && gameActive && shz) {
            if (Math.hypot(owl.x - c.x, owl.y - c.y) < owl.radius * 2.4) knock(9);   // ШАЗАМ сдувает шары
        } else if (!gone && !transit && gameActive) {
            const d = Math.hypot(owl.x - c.x, owl.y - c.y);
            if (shieldTime > 0) {
                if (d < owl.radius * 1.45 + rr * 0.5) { try { shieldBump(Math.atan2(c.y - owl.y, c.x - owl.x), 0.45); } catch (e) {} knock(5); }
            } else if (invulnerableTime <= 0 && d < owl.radius * 0.85 + rr) {
                crystalBurst(c.x, c.y, 9); gone = true;
                crystalHit();
                if (!gameActive) return; // При поражении crystalReset уже очистил весь массив.
            }
        }
        if (!gone && !gameActive && window.MENU_OBST) {   // главное меню: огненный шар отскакивает от логотипа
            const o = window.MENU_OBST, nx = Math.max(o.x0, Math.min(c.x, o.x1)), ny = Math.max(o.y0, Math.min(c.y, o.y1)), dx = c.x - nx, dy = c.y - ny;
            if (dx * dx + dy * dy < rr * rr * 1.5) {
                const a = (dx || dy) ? Math.atan2(dy, dx) : (c.d > 0 ? -Math.PI / 2 : Math.PI / 2);
                const pw = 3.2 + Math.random() * 1.6;
                c.kn = true; c.kl = 60; c.kvx = Math.cos(a) * pw + (Math.random() - 0.5) * 1.6; c.kvy = Math.sin(a) * pw - (Math.sin(a) < 0 ? 0.6 : 0);
                crystalBurst(c.x, c.y, 6);
            }
        }
        if (gone) crystals.splice(i, 1);
    }
}
// попадание: огонь обжигает сову — минус пол-жизни
function crystalHit() {
    try { AudioFX.playHit(); Haptics.hit(); } catch (e) {}
    if (lives <= CRYSTAL.HIT_DMG) {
        showFlightLoss(lives, CRYSTAL.COLOR);
        lives = 0; updateLivesHUD();
        handleRunFailure('Сову обжёг огонь из трубы');
        return;
    }
    cityMarkDamage();
    lives = Math.round((lives - CRYSTAL.HIT_DMG) * 10) / 10;
    invulnerableTime = 70;
    updateLivesHUD(); StorageManager.save();
    triggerTopHUDPop('heart');
    try { spawnFlyingArrivalFX(owl.x, owl.y, 'other', HALF_HEART_LOSS, CRYSTAL.COLOR, 'fa-heart-crack'); } catch (e) {}
}
