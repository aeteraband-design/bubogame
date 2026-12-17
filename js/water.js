// ===== Эффект «Водонапор» =====
// Берём значок-каплю — 7 секунд из каждой верхней трубы
// непрерывно льётся поток воды вниз, в нижнюю трубу. Вода не ранит: сова, влетев телом в поток, чувствует напор — её сбивает вниз
// и она мокнет. Со сложностью поток шире и напор сильнее: на Суперлайте чуть-чуть, к Хард+ — сильно. Щит тоже сносит, но слабее;
// на ускорении сова режет воду и её почти не сбивает; в ШАЗАМе пробивает поток насквозь. Трубы цвет не меняют.
const WATERFX = { SEC: 7, COLOR: '#38BDF8', id: 0 };
let waterTime = 0;          // сколько кадров ещё идёт эффект
let waterStreams = [];      // потоки воды (каждый — свой набор капель)
let waterK = 0;             // (не используется для цвета труб)
function waterReset() { STORM.jetIce=0; snowJetTime = 0; waterTime = 0; waterStreams.length = 0; waterK = 0; WATERFX.wetT = 0; }
// насколько мокрые все трубы после «Водонапора» (0..1) — плавно высыхают
function waterPipeWet() { return WATERFX.wetT > 0 ? Math.min(0.85, WATERFX.wetT / 600) : 0; }

// значок взят: включаем эффект
function registerWater() {
    if (!cityPipesActive()) return null;
    waterTime = WATERFX.SEC * 60; WATERFX.id++;
    try { AudioFX.playStarCollect(); AudioFX.playWaterStart(); Haptics.powerup(); } catch (e) {}
    return { target: 'other', text: `Водонапор ${WATERFX.SEC}с`, color: WATERFX.COLOR, icon: 'fa-droplet' };
}

// ---------- картинки: капля-слеза (острый верх, круглый низ, синий контур, голубая заливка, блик) и голубой пузырёк ----------
let __wDrop = null, __wBub = null;
function waterDropSprite() {
    if (__wDrop) return __wDrop;
    const c = document.createElement('canvas'); c.width = 40; c.height = 56; const g = c.getContext('2d');
    g.translate(20, 36);   // центр круглой части; острый кончик вверху
    const path = () => { g.beginPath(); g.moveTo(0, -33); g.bezierCurveTo(4, -22, 16, -12, 16, 0); g.arc(0, 0, 16, 0, Math.PI); g.bezierCurveTo(-16, -12, -4, -22, 0, -33); g.closePath(); };
    const gr = g.createLinearGradient(-16, -30, 16, 16);
    gr.addColorStop(0, '#B8F0FF'); gr.addColorStop(0.45, '#5CCBF2'); gr.addColorStop(1, '#2C9BDB');
    path(); g.fillStyle = gr; g.fill();
    g.lineWidth = 3; g.strokeStyle = '#1F7FC2'; g.stroke();
    // тень снизу справа и блик слева сверху
    g.fillStyle = 'rgba(20, 100, 180, 0.35)'; g.beginPath(); g.ellipse(5, 6, 8, 7, -0.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255, 255, 255, 0.9)'; g.beginPath(); g.ellipse(-7, -4, 3.2, 6, 0.35, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255, 255, 255, 0.7)'; g.beginPath(); g.arc(-3, -16, 1.8, 0, Math.PI * 2); g.fill();
    return (__wDrop = c);
}
function waterBubbleSprite() {
    if (__wBub) return __wBub;
    const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d');
    const grd = g.createRadialGradient(13, 12, 1, 16, 16, 14);
    grd.addColorStop(0, 'rgba(255,255,255,0.6)'); grd.addColorStop(0.55, 'rgba(56,189,248,0.2)'); grd.addColorStop(1, 'rgba(56,189,248,0.06)');
    g.fillStyle = grd; g.beginPath(); g.arc(16, 16, 13, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(160, 230, 255, 0.95)'; g.lineWidth = 2; g.beginPath(); g.arc(16, 16, 13, 0, Math.PI * 2); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.ellipse(11, 10, 3.2, 2, -0.6, 0, Math.PI * 2); g.fill();
    return (__wBub = c);
}
// одна капля: r — радиус круглой части; ang — куда летит (0 — вниз); st — вытягивание от скорости
function waterDrawDrop(x, y, r, ang, st) {
    const spr = waterDropSprite(), k = r / 16, w = 40 * k, h = 56 * k * st;
    if (ang) { ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.drawImage(spr, -w / 2, -36 * k * st, w, h); ctx.restore(); }
    else ctx.drawImage(spr, x - w / 2, y - 36 * k * st, w, h);
}
function waterDrawBubble(x, y, r) { const s2 = r * 2.4; ctx.drawImage(waterBubbleSprite(), x - s2 / 2, y - s2 / 2, s2, s2); }
// брызги и пузырьки в общем списке частиц (рисуются поверх совы) — вызывается из drawParticleList
// живая капля, как бусинки дождя на трубах: неровный комочек воды, который в полёте тянется, сплющивается и покачивается.
// Сама капля (заливка, тень снизу, блик) — готовая картинка: раньше каждая капля каждый кадр рисовалась тремя кривыми,
// а их в потоке больше сотни (в дождь ещё и под обрезкой вокруг труб) — это и давало тормоза. Вид тот же.
let __wBlob = null;
function waterBlobSprite() {
    if (__wBlob) return __wBlob;
    const c = document.createElement('canvas'); c.width = c.height = 80; const g = c.getContext('2d');
    g.translate(40, 40); g.scale(2, 2);   // радиус 16 → 32 пикселя картинки, по краям запас
    const rx = 16, ry = 16;
    g.beginPath(); g.moveTo(0, -ry);
    g.bezierCurveTo(rx * 0.55, -ry, rx * 0.95, -ry * 0.25, rx, ry * 0.2);
    g.bezierCurveTo(rx * 1.02, ry * 0.75, rx * 0.55, ry * 0.95, 0, ry * 0.95);
    g.bezierCurveTo(-rx * 0.55, ry * 0.95, -rx * 1.02, ry * 0.75, -rx, ry * 0.2);
    g.bezierCurveTo(-rx * 0.95, -ry * 0.25, -rx * 0.55, -ry, 0, -ry);
    g.closePath();
    g.globalAlpha = 0.84; g.fillStyle = 'rgb(172, 208, 245)'; g.fill();
    g.globalAlpha = 0.32; g.fillStyle = 'rgb(80, 140, 215)';
    g.beginPath(); g.ellipse(rx * 0.18, ry * 0.4, rx * 0.6, ry * 0.45, 0, 0, Math.PI * 2); g.fill();   // тень внизу справа
    g.globalAlpha = 0.95; g.fillStyle = '#F2FAFF';
    g.fillRect(-rx * 0.5, -ry * 0.15, rx * 0.38, ry * 0.32);   // блик
    return (__wBlob = c);
}
function waterDrawBlob(x, y, r, d, t) {
    // падающая капля: смотрит туда, куда летит; снизу круглая и толще, кверху сужается; на скорости вытягивается;
    // после слияния или разрыва дрожит, потом успокаивается
    const jg = d.jig || 0, w = Math.sin(t * (0.25 + jg * 0.35) + (d.ph || 0)) * (0.07 + 0.3 * jg);
    const sp = Math.hypot(d.vx || 0, d.vy || 0), st = Math.min(0.95, sp * 0.075);   // на скорости вытягивается, как капля, срывающаяся с трубы
    const rx = r * (d.sx || 1) * (1 + w - st * 0.32), ry = r * (1 - w * 0.8 + st);
    const rot = sp > 0.3 ? Math.atan2(-(d.vx || 0), d.vy || 1) : 0;
    const hw = rx * 1.25, hh = ry * 1.25, spr = waterBlobSprite();   // картинка: радиус 16 из 20 по полуширине
    if (rot) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.drawImage(spr, -hw, -hh, hw * 2, hh * 2); ctx.restore(); }
    else ctx.drawImage(spr, x - hw, y - hh, hw * 2, hh * 2);
}
// «перемычка» между каплями, которые сливаются или только что разорвались: вода тянется ниточкой
function waterDrawNeck(ax, ay, bx, by, w, A) {
    if (w < 0.25) return;
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, nx = -dy / L * w, ny = dx / L * w;
    ctx.globalAlpha = A * 0.84; ctx.fillStyle = 'rgb(172, 208, 245)';
    ctx.beginPath(); ctx.moveTo(ax + nx, ay + ny);
    ctx.quadraticCurveTo((ax + bx) / 2 + nx * 0.35, (ay + by) / 2 + ny * 0.35, bx + nx, by + ny);
    ctx.lineTo(bx - nx, by - ny);
    ctx.quadraticCurveTo((ax + bx) / 2 - nx * 0.35, (ay + by) / 2 - ny * 0.35, ax - nx, ay - ny);
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = A;
}
function waterDrawPart(pt) {
    ctx.globalAlpha = Math.max(0, Math.min(1, pt.alpha));
    if (pt.kind === 'wbub') waterDrawBubble(pt.x, pt.y, pt.size);
    else { if (!pt.sx) { pt.sx = 0.75 + Math.random() * 0.5; pt.sy = 0.75 + Math.random() * 0.5; pt.rot = Math.random() * 3; pt.ph = Math.random() * 6.28; } const a0 = ctx.globalAlpha; ctx.save(); ctx.globalAlpha = a0; waterDrawBlob(pt.x, pt.y, pt.size, pt, typeof frame === 'number' ? frame : 0); ctx.restore(); }
    ctx.globalAlpha = 1;
}
// ---------- живой поток ----------
// Вода выходит прямо из трубы: капли-слёзы и пузырьки рождаются внутри шляпки (их прикрывает труба) и вываливаются наружу,
// летят вниз, покачиваясь. Между ними проносятся тонкие штрихи, как у дождя, — видно, куда и как быстро несётся вода.
// Сова — препятствие: всё, что в неё попадает, разбивается брызгами. Внизу на шляпке — шапка пены и водяная пыль
// (их рисуем поверх труб, чтобы ничего не обрезалось).
let __wMist = null;
function waterMistSprite() {
    if (__wMist) return __wMist;
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(215, 245, 255, 0.5)'); gr.addColorStop(0.5, 'rgba(160, 220, 250, 0.18)'); gr.addColorStop(1, 'rgba(160, 220, 250, 0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return (__wMist = c);
}
// пар рисуется один раз за кадр: в дождь вода перерисовывается поверх серой пелены, а пар — нет (он и так светлый)
let __steamOn = true, __steamBack = true;   // пар над трубой / пар из нижней трубы (за трубами)
// штрих потока — готовая картинка (светлая голова, хвост тает вверх) вместо нового градиента на каждый штрих каждый кадр
let __wStreak = null;
function waterStreakSprite() {
    if (__wStreak) return __wStreak;
    const c = document.createElement('canvas'); c.width = 4; c.height = 64; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(170, 230, 255, 0)'); gr.addColorStop(1, 'rgba(200, 240, 255, 1)');
    g.fillStyle = gr; g.fillRect(0, 0, 4, 64);
    return (__wStreak = c);
}
// за трубами: штрихи потока, капли, пузырьки
function drawWater() {
    if (!waterStreams.length) return;
    const t = (typeof frame === 'number' ? frame : 0);
    ctx.save();
    {   // пар, выходящий из нижней трубы — за трубами: появляется прямо из устья
        const mist = waterMistSprite();
        if (__steamBack) for (const st of waterStreams) { const p = st.pipe; if (!p) continue; for (const m of st.mist) { if (!m.back) continue; ctx.globalAlpha = Math.max(0, m.a); ctx.drawImage(mist, p.x + m.x - m.r, m.y - m.r, m.r * 2, m.r * 2); } }
        ctx.globalAlpha = 1;
    }
    ctx.lineCap = 'round';
    for (const s of waterStreams) {
        const p = s.pipe; if (!p) continue;
        // штрихи-«дождь» внутри потока: светлая голова, хвост растворяется вверх
        {
            const spS = waterStreakSprite(), A0 = ctx.globalAlpha;
            for (const k of s.streaks) { ctx.globalAlpha = A0 * k.a; ctx.drawImage(spS, p.x + k.x - k.w / 2, k.y - k.len, k.w, k.len); }
            ctx.globalAlpha = A0;
        }
        // перемычки: сливающиеся пары и только что разорвавшиеся
        for (const d of s.drops) {
            if (d.lk) waterDrawNeck(p.x + d.x, d.y, p.x + d.lk.x, d.lk.y, Math.min(d.r, d.lk.r) * (0.45 + 0.4 * Math.min(1, d.lkT / 6)), 1);
            if (d.sep && d.sepT > 0) waterDrawNeck(p.x + d.x, d.y, p.x + d.sep.x, d.sep.y, Math.min(d.r, d.sep.r) * 0.55 * (d.sepT / 9), 1);
        }
        for (const d of s.drops) {
            const dx = p.x + d.x + (d.b ? Math.sin(t * 0.18 + d.ph) * 0.6 : 0);
            if (d.b) waterDrawBubble(dx, d.y, d.r);
            else waterDrawBlob(dx, d.y, d.r, d, t);
        }
    }
    ctx.restore();
}
// поверх труб: шапка пены на нижней шляпке и водяная пыль
function drawWaterFront() {
    if (!waterStreams.length) return;
    const t = (typeof frame === 'number' ? frame : 0);
    const mist = waterMistSprite();
    ctx.save();
    for (const s of waterStreams) {
        const p = s.pipe; if (!p) continue;
        const x = p.x + s.fx * p.width, w = s.w;
        for (const m of (__steamOn ? s.mist : [])) {
            if (m.back) continue;   // пар из нижней трубы рисуется за трубами (drawWater)
            ctx.globalAlpha = Math.max(0, m.a);
            ctx.drawImage(mist, p.x + m.x - m.r, m.y - m.r, m.r * 2, m.r * 2);
        }
        ctx.globalAlpha = 1;
        // кольца от ударов капель по воде на нижней шляпке
        if (s.rip.length) {
            const yb = height - (p.bottom + s.sq);
            ctx.lineWidth = 0.9;
            for (const q of s.rip) {
                ctx.strokeStyle = `rgba(210, 245, 255, ${Math.max(0, q.a)})`;
                ctx.beginPath(); ctx.ellipse(p.x + q.x, yb - 1, q.r, q.r * 0.28, 0, 0, Math.PI * 2); ctx.stroke();
            }
        }
        // пена: живые пузырьки у выхода из верхней трубы и на нижней шляпке — расползаются в стороны, покачиваются, лопаются
        for (const f of s.foam) {
            ctx.globalAlpha = Math.max(0, Math.min(1, f.a));
            waterDrawBubble(p.x + f.x + Math.sin(t * 0.3 + f.ph) * 0.5, f.y, f.r);
        }
        ctx.globalAlpha = 1;
    }
    ctx.restore();
}
// таймер эффекта — синяя «водяная» плашка: по ней бегут волны и поднимаются пузырьки
(function () {
    try {
        const st = document.createElement('style');
        const W = '.buff-tag[data-key="water"],.fly-label-tag[data-key="water"]';
        // обычная плашка своего цвета; иногда по контуру по кругу пробегает светлый блик (как у плашки сил при увеличении максимума).
        // Свою animation у плашки не трогаем (у улетающей подсказки это её полёт)
        st.textContent = '@property --wtrA{syntax:"<angle>";inherits:false;initial-value:0deg}'
            + '#buffBar .buff-tag[data-key="water"]{position:relative}'
            + W.split(',').map(x => x + '::after').join(',') + '{content:"";position:absolute;inset:-1.5px;border-radius:inherit;padding:1.5px;pointer-events:none;'
            + 'background:conic-gradient(from var(--wtrA),transparent 0deg,rgba(255,255,255,.95) 30deg,#38BDF8 62deg,transparent 105deg,transparent 360deg);'
            + '-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude;'
            + 'animation:wtrRun 5s linear infinite}'
            + '@keyframes wtrRun{0%{--wtrA:0deg;opacity:1}24%{--wtrA:360deg;opacity:1}27%{--wtrA:360deg;opacity:0}100%{--wtrA:360deg;opacity:0}}';
        document.head.appendChild(st);
    } catch (e) {}
})();

// брызги: капли-слёзы, летящие веером, вперемешку с пузырьками; на них действует тяжесть
function waterSplash(x, y, n, dir, spread, power, bubK, sizeK) {
    const sk = sizeK || 1;
    for (let i = 0; i < n; i++) {
        if (particles.length >= 520) return;
        const a2 = dir + (Math.random() - 0.5) * spread, v = power * (0.5 + Math.random() * 0.8), bub = Math.random() < (bubK === undefined ? 0.4 : bubK);
        particles.push({ kind: bub ? 'wbub' : 'wdrop', x: x + (Math.random() - 0.5) * 4, y: y + (Math.random() - 0.5) * 4,
            vx: Math.cos(a2) * v, vy: Math.sin(a2) * v, grav: bub ? 0.03 : 0.16, alpha: 0.95, decay: 0.028 + Math.random() * 0.02,
            size: (bub ? 1.2 + Math.random() * 2 : 1.1 + Math.random() * 1.9) * sk });
    }
}
// капля попала в сову: на теле появляется бусинка воды в месте удара (контур OWL_BODY_PTS, масштаб тела 1.29)
function waterWetOwl(hx, hy) {
    owl._wWet = Math.min(1, Math.max(owl._wWet || 0, 0.5) + 0.02);   // мокнет только сова, на трубы капли не ложатся
    if (freezeTime > 0 && shieldTime <= 0 && typeof STORM !== 'undefined') STORM.ice = Math.min(1, (STORM.ice || 0) + 0.012);   // в щите лёд не налипает   // замёрзшая сова под струёй — сразу налипают льдинки
    const P = (typeof OWL_BODY_PTS !== 'undefined') ? OWL_BODY_PTS.p : null; if (!P) return;
    const lx = (hx - owl.x) / 1.29, ly = (hy - owl.y) / 1.29;
    const BB = owl._wbb || (owl._wbb = []);   // иногда капля остаётся прямо на теле, в месте удара
    if (BB.length < 12 && Math.random() < 0.25 && Math.hypot(lx - 5.2, ly + 4) > 6.5) BB.push({ x: lx * 0.85, y: ly * 0.85, r: 0.35 + Math.random() * 1.0, age: 0, v: 0.004 + Math.random() * 0.012 });
    const B = owl._wb || (owl._wb = []); if (B.length >= 16 || Math.random() > 0.35) return;
    let bi = 0, bd = 1e9;
    for (let i = 0; i < P.length; i++) { const d = (P[i][0] - lx) ** 2 + (P[i][1] - ly) ** 2; if (d < bd) { bd = d; bi = i; } }
    B.push({ t: bi + Math.random() * 0.8, r: 0.4 + Math.random() * 1.15, age: 0, v: 0 });
}
// капля, сорвавшаяся с трубы, попала в сову: капелька садится в месте удара и стекает по контуру (сова целиком при этом не промокает)
function waterDripOwl(hx, hy) {
    const P = (typeof OWL_BODY_PTS !== 'undefined') ? OWL_BODY_PTS.p : null; if (!P) return;
    const lx = (hx - owl.x) / 1.29, ly = (hy - owl.y) / 1.29;
    let bi = 0, bd = 1e9;
    for (let i = 0; i < P.length; i++) { const d = (P[i][0] - lx) ** 2 + (P[i][1] - ly) ** 2; if (d < bd) { bd = d; bi = i; } }
    const B = owl._wb || (owl._wb = []);
    if (B.length < 18) B.push({ t: bi + Math.random() * 0.5, r: 0.9 + Math.random() * 0.7, age: 0, v: 0, own: 1 });
}
function waterUpdate(speed, squeeze) {
    const dt = dtMult, shz = typeof shazamBusy === 'function' && shazamBusy();
    let lv0 = 0; try { lv0 = getDifficultyIndex(); } catch (e) {}
    // сила по ступеням: Суперлайт/Лайт — слабый напор, Медиум/Медиум+ — средний, Хард/Хард+ — сильный (внутри ступени чуть растёт)
    const lv = [0, .67, 1.47, 2.3, 3.2, 4.17, 5][lv0];
    if (waterTime > 0) {
        waterTime -= dt;
        if (waterTime <= 0) { WATERFX.wetT = 900; if (!shz) { try { AudioFX.playWaterEnd(); } catch (e) {} } }   // после «Водонапора» трубы ещё ~15 с мокрые, как после дождя
        for (const p of pipes) {
            if (p.x + p.width < -40 || p.x > width + 40) continue;
            if (p._wId !== WATERFX.id) {
                p._wId = WATERFX.id;
                waterStreams.push({ pipe: p, fx: 0.5, on: true, ph: Math.random() * 6.28, sq: squeeze, drops: [], streaks: [], mist: [], foam: [], rip: [], hitK: 0, acc: 0, sacc: 0 });
            }
        }
    }
    // поток во всю ширину трубы; со сложностью — гуще, быстрее и сильнее давит
    const WK = Math.min(0.95, 0.66 + 0.058 * lv), DENS = 0.045 + lv * 0.021, V0 = 2.6 + lv * 0.45, G = 0.22;
    const PUSH = 0.035 + 0.045 * lv;   // в начале — лёгкий напор, к Хард+ сильный, но пролететь можно
    const R = shz ? owl.radius * 1.2 : (shieldTime > 0 ? owl.radius * 1.4 : owl.radius * 0.95);   // в ШАЗАМе прорезает чуть шире совы
    let imp = 0, hits = 0;
    for (let i = waterStreams.length - 1; i >= 0; i--) {
        const s = waterStreams[i], p = s.pipe;
        const W = p.width * WK, RATE = DENS * W, IMP = PUSH / (RATE * Math.min(1, 2 * R / W) * 1.8);
        s.sq = squeeze; s.w = W;
        if (s.on && waterTime <= 0) s.on = false;
        const cx = p.width * s.fx, y0 = p.top + squeeze, yb = height - (p.bottom + squeeze);
        // пар: плавно набирается, пока льётся вода (~2 с), и так же плавно сходит на нет, когда вода кончилась
        s.ramp = Math.max(0, Math.min(1, (s.ramp || 0) + (s.on ? 0.009 : -0.012) * dt));
        if (s.on) {
            // капли и пузырьки рождаются внутри трубы, над краем шляпки — наружу они выходят уже целыми
            s.acc += RATE * dt;
            while (s.acc >= 1) {
                s.acc -= 1;
                const b = Math.random() < 0.55;
                s.drops.push({ x: cx + (Math.random() - 0.5) * W, y: y0 - 4 - Math.random() * 10, vx: (Math.random() - 0.5) * 0.18, vy: V0 * (0.55 + Math.random() * 0.5) * (b ? 0.85 : 1), r: b ? 1.1 + Math.random() * 1.8 : 1 + Math.pow(Math.random(), 1.7) * 3.4, sx: 0.85 + Math.random() * 0.3, b, ph: Math.random() * 6.28 });   // капли разные: мелкие, крупные, круглые и вытянутые
            }
            // штрихи «дождя» в потоке
            s.sacc += (0.4 + lv * 0.3) * dt;
            while (s.sacc >= 1) {
                s.sacc -= 1;
                s.streaks.push({ x: cx + (Math.random() - 0.5) * W * 0.95, y: y0 - Math.random() * 6, vy: V0 * 2 + 3 + Math.random() * 3, len: 18 + Math.random() * 22, w: 0.6 + Math.random() * 0.6, a: 0.16 + Math.random() * 0.18 });
            }
        }
        let hb = 0;
        const D = s.drops;
        // значки в проёме — тоже препятствия: вода их обтекает
        const obst = [];
        if (typeof items !== 'undefined') for (const it of items) if (!it.collected && Math.abs(it.x - (p.x + cx)) < W / 2 + (it.radius || 16) + 6) obst.push(it);
        for (let k = D.length - 1; k >= 0; k--) {
            const d = D[k];
            if (d.b) { d.vy += G * 0.45 * dt; d.vy *= Math.pow(0.992, dt); d.x += (d.vx + Math.sin(d.y * 0.06 + d.ph) * 0.35) * dt; }   // пузырёк покачивается из стороны в сторону
            else { d.vy += G * dt; d.vy *= Math.pow(0.996, dt); d.x += d.vx * dt; }   // капле немного мешает воздух
            d.y += d.vy * dt;
            if (d.y >= yb) {
                hb++;
                // брызги летят в свою сторону: упала слева — плещет влево и стекает за край, справа — вправо
                const rel = (d.x - cx) / (W / 2), side = rel < 0 ? -1 : 1;
                if (Math.random() < 0.45) waterSplash(p.x + d.x, yb - 2, 1, -Math.PI / 2 + side * (0.75 + Math.abs(rel) * 0.45), 0.7, 1.8 + d.vy * 0.14 + Math.abs(rel) * 0.8, 0.3);
                // от удара по воде на шляпке расходится кольцо
                // на шляпке рождается пузырёк пены и ползёт к краю
                if (Math.random() < 0.35 && s.foam.length < 60) s.foam.push({ x: d.x, y: yb - 1.5, vx: side * (0.25 + Math.random() * 0.55) + rel * 0.2, vy: -0.4 - Math.random() * 0.5, r: 0.8 + Math.random() * 1.4, a: 0.95, life: 50 + Math.random() * 50, bot: true, ph: Math.random() * 6.28 });
                if (Math.random() < 0.05 && s.mist.length < 12) s.mist.push({ x: d.x + (Math.random() - 0.5) * 10, y: yb - 8, r: 9 + Math.random() * 8, a: 0.3, vy: -0.22 - Math.random() * 0.2 });
                D.splice(k, 1); continue;
            }
            // значок под струёй: вода чуть-чуть стекает по нему в стороны (капля лишь немного отклоняется и летит дальше)
            if (!d.nudged) for (const it of obst) {
                const ox = p.x + d.x - it.x, oy = d.y - it.y, rr = (it.radius || 16) + d.r * 0.5;
                if (ox * ox + oy * oy < rr * rr) { if (gameActive && s.on && !shz) pipePickups.jet(it,p,false); d.nudged = true; d.vx += (ox >= 0 ? 1 : -1) * (0.18 + Math.random() * 0.22); d.vy *= 0.92; break; }
            }
            if (gameActive) {
                const wx = p.x + d.x, ddx = wx - owl.x, ddy = d.y - owl.y;
                if (ddx * ddx + ddy * ddy < R * R) {
                    if (shz) {   // ШАЗАМ прорезает струю: капля на пути совы исчезает, а брызги отлетают вперёд, чуть вверх или вниз
                        if (Math.random() < 0.6) waterSplash(wx + owl.radius * 0.4, d.y, 1, (ddy < 0 ? -0.35 : 0.3) + (Math.random() - 0.5) * 0.3, 0.4, 2.6 + Math.random() * 1.6, 0.15);
                        D.splice(k, 1); continue;
                    }
                    hits++; imp += IMP;
                    if (shieldTime > 0 && typeof shieldTouch === 'function') { shieldTouch(Math.atan2(ddy, ddx), 0.45); if (Math.random() < 0.08) shieldPop(Math.atan2(ddy, ddx), 0.3, 1); }   // капля попала в сферу щита — место касания подсвечивается
                    const out = Math.atan2(ddy, ddx);
                    if (shieldTime > 0) { if (Math.random() < 0.6) waterSplash(wx, d.y, 1, out < 0 ? out : -Math.PI / 2 + (ddx >= 0 ? 0.9 : -0.9), 1.2, 1.8 + d.vy * 0.2, 0.25, 0.75); }   // о щит — аккуратный всплеск
                    else waterSplash(wx, d.y, d.b ? 1 : 2, out < 0 ? out : -Math.PI / 2 + (ddx >= 0 ? 0.9 : -0.9), 1.6, 2.4 + d.vy * 0.25);
                    if (Math.random() < 0.03 && s.mist.length < 12) s.mist.push({ x: d.x, y: d.y, r: 7 + Math.random() * 6, a: 0.28, vy: -0.2 });
                    if (shieldTime <= 0) waterWetOwl(wx, d.y);
                    D.splice(k, 1); continue;
                }
            } else if (window.MENU_OBST) {   // главное меню: вода разбивается о логотип и брызгает в стороны
                const o = window.MENU_OBST, wx = p.x + d.x;
                if (wx > o.x0 - d.r && wx < o.x1 + d.r && d.y + d.r > o.y0 && d.y < o.y1) {
                    const side = wx < (o.x0 + o.x1) / 2 ? -1 : 1, edgeK = Math.min(1, Math.min(wx - o.x0, o.x1 - wx) / 30);
                    waterSplash(wx, o.y0 - 1, d.b ? 1 : 2, -Math.PI / 2 + side * (0.5 + Math.random() * 0.7) * (0.6 + 0.4 * edgeK), 1.3, 1.8 + d.vy * 0.28);
                    if (Math.random() < 0.02 && s.mist.length < 12) s.mist.push({ x: d.x, y: o.y0 - 4, r: 7 + Math.random() * 6, a: 0.22, vy: -0.2 });
                    D.splice(k, 1); continue;
                }
            }
        }
        // живая вода: близкие капли притягиваются и тянутся друг к другу ниточкой, через миг сливаются в одну (она дрожит);
        // крупная капля на скорости иногда вытягивается и рвётся надвое — половинки расходятся, между ними тает перемычка
        {
            const idx = [];
            let links = 0;
            for (let k = 0; k < D.length; k++) {
                const d = D[k]; if (d.b) continue; idx.push(k);
                if (d.jig) d.jig = Math.max(0, d.jig - 0.035 * dt);
                if (d.sepT > 0) d.sepT -= dt;
                if (d.lk) links++;
            }
            idx.sort((a, b) => D[a].y - D[b].y);
            const dead = new Set();
            // новые пары
            for (let a = 0; a < idx.length && links < 6; a++) {
                const A = D[idx[a]]; if (A.lk || A.lkd) continue;
                for (let b = a + 1; b < idx.length; b++) {
                    const B = D[idx[b]]; if (B.y - A.y > 10) break; if (B.lk || B.lkd) continue;
                    const dx = B.x - A.x, dy = B.y - A.y, rr = (A.r + B.r) * 1.25;
                    if (dx * dx + dy * dy < rr * rr && Math.random() < 0.35) { A.lk = B; A.lkT = 0; B.lkd = true; links++; break; }
                }
            }
            // пары тянутся друг к другу и сливаются
            for (const k of idx) {
                const A = D[k], B = A.lk; if (!B) continue;
                const dx = B.x - A.x, dy = B.y - A.y, dist = Math.hypot(dx, dy);
                if (dist > (A.r + B.r) * 2.4) { A.lk = null; B.lkd = false; continue; }   // разошлись
                A.lkT += dt;
                const pull = 0.06 * dt; A.vx += dx * pull * 0.5; A.vy += dy * pull * 0.5; B.vx -= dx * pull * 0.5; B.vy -= dy * pull * 0.5;
                if (A.lkT >= 6 || dist < Math.max(A.r, B.r) * 0.7) {
                    const ma = A.r * A.r * A.r, mb = B.r * B.r * B.r, m = ma + mb;
                    A.x = (A.x * ma + B.x * mb) / m; A.y = (A.y * ma + B.y * mb) / m;
                    A.vx = (A.vx * ma + B.vx * mb) / m; A.vy = (A.vy * ma + B.vy * mb) / m;
                    A.r = Math.min(5.2, Math.cbrt(m)); A.jig = 1; A.lk = null;
                    const bi = D.indexOf(B); if (bi >= 0) dead.add(bi);
                }
            }
            if (dead.size) for (let k = D.length - 1; k >= 0; k--) if (dead.has(k)) D.splice(k, 1);
            // разрыв
            for (let k = D.length - 1; k >= 0; k--) {
                const d = D[k];
                if (!d.b && !d.lk && !d.lkd && d.r > 3.6 && d.vy > 4 && Math.random() < 0.01 * dt) {
                    const r2 = d.r / 1.26; d.r = r2; d.vx -= 0.3; d.jig = 1;
                    const c = { x: d.x + 0.5, y: d.y - r2 * 1.6, vx: d.vx + 0.6, vy: d.vy * 0.93, r: r2, sx: d.sx, b: false, ph: d.ph + 1, jig: 1 };
                    D.push(c); d.sep = c; d.sepT = 9;
                }
            }
        }
        // штрихи летят быстрее капель; о сову и нижнюю трубу просто гаснут
        for (let k = s.streaks.length - 1; k >= 0; k--) {
            const m = s.streaks[k];
            m.y += m.vy * dt;
            let gone = m.y - m.len > yb;
            if (!gone && m.y > yb) m.len = Math.max(0, m.len - (m.y - yb)), m.y = yb;
            if (!gone && gameActive && !shz) { const ddx = p.x + m.x - owl.x, ddy = m.y - owl.y; if (ddx * ddx + ddy * ddy < R * R) gone = true; }
            if (!gone && !gameActive && window.MENU_OBST) { const o = window.MENU_OBST, mx = p.x + m.x; if (mx > o.x0 && mx < o.x1 && m.y > o.y0 && m.y - m.len < o.y1) { if (m.y - m.len < o.y0) { m.len = Math.max(0, m.len - (m.y - o.y0)); m.y = o.y0; } else gone = true; } }   // о логотип штрих обрывается
            if (!gone) for (const it of obst) { const ox = p.x + m.x - it.x, oy = m.y - it.y, rr = (it.radius || 16); if (ox * ox + oy * oy < rr * rr) { gone = true; break; } }   // о значок штрих гаснет
            if (gone || m.len <= 0) s.streaks.splice(k, 1);
        }
        s.hitK += ((hb > 0 ? 1 : 0) - s.hitK) * Math.min(1, 0.15 * dt);
        if (s.hitK > 0.3) p._wet = 1;   // нижняя труба после воды остаётся мокрой: на шляпке капли, с неё капает
        p._wFlow = s.on;
        // пузырьки у выхода сверху: выскакивают из трубы, расходятся в стороны и тают
        if (s.on && s.foam.length < 60 && Math.random() < (0.6 + lv * 0.1) * dt) s.foam.push({ x: cx + (Math.random() - 0.5) * W, y: y0 + 1, vx: (Math.random() - 0.5) * 0.7, vy: 0.15 + Math.random() * 0.35, r: 0.5 + Math.random() * 0.8, a: 0.95, life: 22 + Math.random() * 26, bot: false, ph: Math.random() * 6.28 });
        for (let k = s.foam.length - 1; k >= 0; k--) {
            const f = s.foam[k];
            f.life -= dt;
            if (f.bot) {
                const onCap = Math.abs(f.x - cx) < p.width / 2 + 5;
                if (onCap && !f.fall) {
                    // прыгает и садится на шляпку, ползёт к краю
                    f.vy += 0.12 * dt; f.y += f.vy * dt;
                    if (f.y > yb - f.r) { f.y = yb - f.r; f.vy = -Math.abs(f.vy) * 0.3; }
                    f.vx *= Math.pow(0.985, dt);
                } else { f.fall = true; f.vy += 0.18 * dt; f.y += f.vy * dt; }   // с края — вниз
                f.x += f.vx * dt;
            } else { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= Math.pow(0.97, dt); f.vy += 0.01 * dt; }
            if (f.life < 15) f.a = Math.max(0, f.life / 15);
            if (f.life <= 0 || f.y > height) s.foam.splice(k, 1);
        }
        for (let k = s.rip.length - 1; k >= 0; k--) { const q = s.rip[k]; q.r += 0.45 * dt; q.a -= 0.035 * dt; if (q.a <= 0) s.rip.splice(k, 1); }
        // водяная пыль по всей высоте потока
        // пар по всей длине струи: крупные мягкие клубы, вверху реже и легче, внизу гуще; у нижней трубы — выходит прямо из неё (за трубой)
        if (s.ramp > 0.02 && gfxQuality !== 'low') {
            const R = s.ramp;
            // оптимизация: немного крупных медленных клубов вместо множества мелких — тот же туман, в разы меньше рисования
            // меньше клубов, но крупнее: площадь тумана та же, а частиц вдвое меньше (быстрее при дожде)
            const cap = (gfxQuality === 'high' ? 8 : 6) + (lv >> 1);
            if (Math.random() < (0.06 + lv * 0.015) * R * dt && s.mist.length < cap) {
                const f = Math.pow(Math.random(), 0.6);   // ближе к низу — чаще
                s.mist.push({ x: cx + (Math.random() - 0.5) * W * 0.9, y: y0 + 14 + f * (yb - y0 - 34), r: 26 + 16 * f + Math.random() * 10, a: (0.11 + 0.12 * f + lv * 0.01) * R, vy: -0.04 - Math.random() * 0.06, vx: (Math.random() - 0.5) * 0.15, dec: 0.0013 });
            }
            if (Math.random() < 0.05 * R * dt && s.mist.length < cap + 2)   // из нижней трубы
                s.mist.push({ back: 1, x: cx + (Math.random() - 0.5) * W * 0.8, y: yb + 12, r: 24 + Math.random() * 12, a: (0.2 + lv * 0.012) * R, vy: -0.18 - Math.random() * 0.12, vx: (Math.random() - 0.5) * 0.2, dec: 0.002 });
        }
        // вода переливается через края нижней шляпки и стекает каплями по бокам
        if (s.hitK > 0.3 && Math.random() < 0.3 * s.hitK * dt && particles.length < 520) {
            const side = Math.random() < 0.5 ? -1 : 1;
            particles.push({ kind: Math.random() < 0.3 ? 'wbub' : 'wdrop', x: p.x + cx + side * (p.width / 2 + 4 + Math.random() * 2), y: yb + 4 + Math.random() * 10, vx: side * (0.3 + Math.random() * 0.5), vy: 0.5 + Math.random(), grav: 0.14, alpha: 0.95, decay: 0.02, size: 1.1 + Math.random() * 1.3 });
        }
        for (let k = s.mist.length - 1; k >= 0; k--) {
            const m = s.mist[k];
            m.y += m.vy * dt; m.x += (m.vx || 0) * dt; m.r += (m.dec ? 0.1 : 0.18) * dt; m.a -= (m.dec || 0.004) * dt;
            if (m.a <= 0) s.mist.splice(k, 1);
        }
        if ((!s.on && !(s.ramp > 0) && !D.length && !s.streaks.length && !s.mist.length && !s.foam.length && !s.rip.length) || p.x + p.width < -60) { waterStreams.splice(i, 1); continue; }
    }
    window.__owlInWater = hits;   // сова под струёй — для протрезвления (update.js)
    if (owl._wWet) owl._wWet = Math.max(0, owl._wWet - 0.0015 * dt);
    if (WATERFX.wetT > 0) WATERFX.wetT = Math.max(0, WATERFX.wetT - dt);   // сова понемногу обсыхает
    if (hits && gameActive && !shz) {
        let k = imp;
        if (shieldTime > 0) k *= 0.55;            // щит тоже сносит, но слабее
        if (speedBoostTime > 0) k *= 0.4;         // на ускорении сова режет воду
        owl.vy = Math.min(4 + lv * 0.5, owl.vy + k);
        if (owl.vy < 0) owl.vy *= Math.max(0.85, 1 - 0.012 * hits * (speedBoostTime > 0 ? 0.4 : 1));   // взлёт сквозь воду гасится
    }
}

// Снежный напор. Время работы труб и замерзание совы отсчитываются отдельно.
// Частицы — только картинка. Давление зависит от ширины струи и времени в ней,
// так что на низком качестве графики и при разной частоте кадров напор одинаков.
const SNOWJET = { SEC: 7, FREEZE_SEC: 5, MAX_FREEZE_SEC: 10 };
let snowJetTime = 0;

function registerSnowJet() {
    if (!cityPipesActive()) return null;
    snowJetTime = SNOWJET.SEC * 60;
    const token = CATEGORIES.snowjet;
    try { AudioFX.playStarCollect(); AudioFX.playSnowJetStart(); Haptics.powerup(); } catch (e) {}
    return { target: 'other', text: token.name + ' ' + SNOWJET.SEC + 'с', color: token.color, icon: token.faClass };
}
function snowJetStrength() {
    // Короткое предупреждение при старте и плавный спад перед окончанием.
    return Math.max(0, Math.min(1, (SNOWJET.SEC * 60 - snowJetTime - 10) / 18, snowJetTime / 22));
}
function snowJetWidth(p, level) {
    return p.width * (.56 + .05 * level);
}
function snowJetUpdate(squeeze) {
    if(freezeTime<=0) STORM.jetIce=Math.max(0,(STORM.jetIce||0)-dtMult*.05);
    if (snowJetTime <= 0) return;
    snowJetTime = Math.max(0, snowJetTime - dtMult);
    const shield = shieldTime > 0, immune = shazamBusy();
    if (!snowJetTime && !immune && gameActive && !tutorialSession) {
        try { AudioFX.playSnowJetEnd(); } catch (e) {}
    }
    if (!snowJetTime || !gameActive || immune || tutorialSession) return;
    const level = flightIntensity(), strength = snowJetStrength();
    if (!strength) return;
    for (const p of pipes) {
        const half = snowJetWidth(p, level) / 2;
        const dx = Math.abs(owl.x - p.x - p.width / 2);
        if (dx >= half + owl.radius || owl.y <= p.top + squeeze || owl.y >= height - p.bottom - squeeze) continue;
        if (owl.y - owl.radius > p.top + squeeze + (SNOWJET.SEC * 60 - snowJetTime) * 8) continue;
        const overlap = Math.min(1, (half + owl.radius - dx) / (2 * owl.radius));
        // Не усугубляем полную заморозку и не тянем сову на нижнюю кромку трубы.
        const clearance = height - p.bottom - squeeze - owl.y - owl.radius;
        const push = (.019 + .007 * level) * Math.max(0, Math.min(1, clearance / 25));
        const protection = (shield || freezeTime > 0 ? .45 : 1) * (speedBoostTime > 0 ? .4 : 1);
        if (owl.vy < 4) owl.vy = Math.min(4, owl.vy + push * overlap * strength * protection * dtMult);
        // Контакт длится несколько кадров. Каждая труба даёт прибавку лишь один раз.
        if (!shield && !p.snowHit && overlap * strength > .35) {
            p.snowHit = true;
            applyFreeze(Math.min(SNOWJET.MAX_FREEZE_SEC * 60, freezeTime + SNOWJET.FREEZE_SEC * 60));
        }
        if (!shield && freezeTime>0 && p.snowHit) {
            STORM.jetIce=Math.min(1,(STORM.jetIce||0)+dtMult*overlap*strength/42);
        }
        break;
    }
}

// Рисуем в проёме за трубами. Снежинки и снежная пыль общие с северной погодой.
// Положения считаются по таймеру эффекта: на паузе струя замирает вместе с трубами.
function drawSnowJet(squeeze) {
    if (snowJetTime <= 0 || tutorialSession) return;
    prepareSnow();
    const age = SNOWJET.SEC * 60 - snowJetTime, level = flightIntensity();
    const alpha = Math.min(1, age / 12, snowJetTime / 16);
    const mist = waterMistSprite(), low = gfxQuality === 'low';
    ctx.save();
    for (const p of pipes) {
        if (p.x + p.width < -12 || p.x > width + 12) continue;
        const x = p.x + p.width / 2, top = p.top + squeeze;
        const gap = height - p.bottom - squeeze - top, w = snowJetWidth(p, level);
        if (gap <= 0) continue;
        const t = age + (p._snowPhase ??= Math.random() * 60);
        const reach = Math.min(gap, age * 8);
        ctx.globalAlpha = .5 * alpha;
        ctx.drawImage(mist, x - w * .72, top - 15, w * 1.44, reach + 30);
        ctx.drawImage(mist, x - w * .81, top - 22, w * 1.62, 56);
        if (reach >= gap) ctx.drawImage(mist, x - w, top + gap - 43, w * 2, 60);
        // Две глубины снежной пыли и передний слой крупных хлопьев. Отдельно
        // распределяем каждый слой по высоте, иначе хлопья собираются в полосы.
        for (let layer = 0; layer < 3; layer++) {
            const big = layer === 2;
            const n = Math.ceil(gap * (big ? .044 : low ? .08 : .145) * (1 + level * .08));
            const offset = t * (4.8 + level * .2 - layer * .85);
            ctx.globalAlpha = alpha * (.63 + layer * .16);
            for (let i = 0; i < n; i++) {
                const phase = i * 2.4 + layer * 1.8;
                const d = (gap * (i + .4 + .32 * Math.sin(phase)) / n + offset) % gap;
                if (d > reach) continue;
                const r = big ? 5 + i % 4 : 1.4 + (i % 4) * .58;
                const dx = (((i * .618 + layer * .43) % 1) - .5) * w +
                    Math.sin(phase + t * .07 + d * .03) * (3 + d / gap * 4);
                ctx.drawImage(big ? snowFlake : snowDust, x + dx - r, top + d - r, r * 2, r * 2);
            }
        }
        if (reach < gap) continue;
        for (let i = 0; i < 16; i++) {
            const u = (t / 26 + i * .381) % 1, side = i % 2 ? 1 : -1;
            const dx = side * w * (.12 + (i % 5) * .07 + u * .36);
            ctx.globalAlpha = alpha * (1 - u);
            ctx.drawImage(snowDust, x + dx - 4, top + gap - 4 - 72 * u * (1 - u), 8, 8);
        }
    }
    ctx.restore();
}
