// BUBO Quiz Owl Flight — основная игра: состояние, сова, трубы, предметы, отрисовка, правила, сохранение


// ===== Общие настройки =====
// Качество графики: low / medium / high (сохраняется в браузере)
const GFX_KEY = 'bubo_gfx_quality';
let gfxQuality = 'medium';
try { const q = BuboStorage.getItem(GFX_KEY); if (q === 'low' || q === 'medium' || q === 'high') gfxQuality = q; } catch (e) {}
// Прямоугольное отсечение прозрачных полей ускоряет WebKit. В Blink
// дополнительный clip меняет округление при фильтрации изображений.
const clipSpriteMargins = /AppleWebKit/.test(navigator.userAgent) &&
    !/Chrome|Chromium|Android/.test(navigator.userAgent);
let renderScale = 1;
function computeRenderScale() {
    const dpr = window.devicePixelRatio || 1;
    if (gfxQuality === 'high') return Math.min(dpr, 3);     // максимальная чёткость
    if (gfxQuality === 'medium') return Math.min(dpr, 1.5); // середина
    return 1;                                               // низкая: как раньше, без лишней нагрузки
}
// ===== Настройки игры, которые меняются в админке (хранятся в браузере) =====
const ADMIN_KEY = 'bubo_admin_cfg_v1';
// Сброс старых тестовых профилей уже выполнен через отдельное пространство сохранений.
const ADMIN_DEFAULTS = {
    overeatEvery: 3, overeatSec: 10,     // порций еды до переедания / его длительность
    drunkEvery: 6, drunkSec: 10,         // напитков до опьянения / его длительность
    freezeEvery: 3, freezeSec: 10,       // порций мороженого до заморозки / её длительность
    shieldSec: 10, slowSec: 10, speedSec: 10, compressSec: 10, infiniteSec: 10,   // длительности бонусов
    crystalFreq: 0,                      // огонь / вода: 0 — по парам уровней 1, 2, 3, 1 — раз за уровень, 2 — дважды за уровень
    stormFreq: 1,                        // частота гроз: 0 — редко, 1 — обычно, 2 — часто, 3 — очень часто
    stormTest: 0,                        // проверка погоды: 0 — случайные грозы, 10–100 — сила грозы вручную
    shazamEvery: 5,                      // какое по счёту взятое ускорение включает ШАЗАМ
    feathersForMax: 6,                   // волшебных перьев до роста максимума сил
    attempts: 2,
    maxLives: 5                          // максимум сердечек: 5 или 6
};
const ADMIN_SPEC = {   // [минимум, максимум, шаг]
    overeatEvery: [1, 20, 1], overeatSec: [3, 60, 1], drunkEvery: [1, 30, 1], drunkSec: [3, 60, 1], freezeEvery: [1, 20, 1], freezeSec: [3, 60, 1],
    shieldSec: [3, 60, 1], slowSec: [3, 60, 1], speedSec: [3, 60, 1], compressSec: [3, 60, 1], infiniteSec: [3, 60, 1],
    crystalFreq: [0, 2, 1], stormFreq: [0, 3, 1], shazamEvery: [1, 20, 1], feathersForMax: [1, 30, 1], attempts: [1, 9, 1], maxLives: [5, 6, 1]
};
function normalizeAdminCfg(raw) {
    const out = JSON.parse(JSON.stringify(ADMIN_DEFAULTS));
    raw = (raw && typeof raw === 'object') ? raw : {};
    const cl = (v, sp, d) => { v = Math.round(Number(v)); return isFinite(v) ? Math.max(sp[0], Math.min(sp[1], v)) : d; };
    for (const k in ADMIN_SPEC) if (k in raw) out[k] = cl(raw[k], ADMIN_SPEC[k], out[k]);
    return out;
}
let ADMIN_CFG = (function () { try { return normalizeAdminCfg(JSON.parse(BuboStorage.getItem(ADMIN_KEY))); } catch (e) { return normalizeAdminCfg(null); } })();
function ruPlural(n, f) { const a = Math.abs(n) % 100, b = a % 10; return (a > 10 && a < 20) ? f[2] : (b > 1 && b < 5) ? f[1] : (b === 1) ? f[0] : f[2]; }
let MAX_ATTEMPTS = ADMIN_CFG.attempts; // сколько попыток в новой игре

// Семь туров. Интенсивность 0…5 сохраняет исходные пределы физических эффектов.
const DIFF_LEVELS = [
    ['#22C55E', '#53E99A', .92,  0, .95, .20],
    ['#84CC16', '#A9E951', .99,  5, .99, .30],
    ['#D4DE19', '#DFED55', 1.05, 9, 1.05, .40],
    ['#FACC15', '#FFD65A', 1.12,14, 1.12, .50],
    ['#FB923C', '#FFA75E', 1.19,18, 1.19, .60],
    ['#EF4444', '#FF8672', 1.25,23, 1.25, .70],
    ['#E11D48', '#FF7199', 1.32,27, 1.32, .80]
].map(([color,ink,speedMult,targetSqueeze,musicTempoMult,negChance],i)=>({
    name: 'ТУР '+(i+1), color, ink, speedMult, targetSqueeze, musicTempoMult, negChance
}));
function flightIntensity(index=getDifficultyIndex()) { return index * 5 / (ROUND_GOAL - 1); }
function compressionMaxForLevel() { return 32 - 1.6 * flightIntensity(); }
// Цвет шкалы по мере заполнения: зелёный → салатовый → жёлтый → красный
function dId(prefix, name) { return (prefix ? 'menuDiff' : 'diff') + name; }
// Меняем параметры, пока частица за краем шкалы. В полёте работает только CSS.
function scatterTourParticle(dot) {
    const random = Math.random;
    dot.style.setProperty('--travel', (105 + random()*55).toFixed(1)+'cqw');
    dot.style.setProperty('--drift', (random()*1.4-.7).toFixed(2)+'px');
    dot.style.top = (1 + random()*2.6).toFixed(2)+'px';
    dot.style.opacity = (.19 + random()*.32).toFixed(2);
    dot.style.setProperty('--size', (.95 + random()*.85).toFixed(2)+'px');
}
function buildDiffBars() {
    document.querySelectorAll('.diff-card[data-prefix]').forEach(card => {
        const prefix = card.dataset.prefix;
        let ticks = '';
        for (let k = 1; k < DIFF_LEVELS.length; k++) {
            ticks += `<div class="diff-tick" data-k="${k}" style="left:${(ROUND_ENDS[k] / FLIGHT_GOAL) * 100}%"></div>`;
        }
        card.innerHTML = `
            <div class="flex justify-between items-center font-black">
                <div class="flex items-center tour-caption text-cyan-400 uppercase tracking-tight">
                    <i class="fa-solid fa-flag-checkered" aria-hidden="true"></i>
                    <span>ТУР <strong id="${dId(prefix, 'Label')}" class="diff-label font-black"></strong> <b class="tour-total font-black">ИЗ ${ROUND_GOAL}</b></span>
                </div>
                <div id="${dId(prefix, 'Percent')}" class="diff-percent font-black"></div>
            </div>
            <div class="diff-bar">
                <div class="diff-track">
                    <div class="diff-mask" id="${dId(prefix, 'Mask')}"><div class="diff-shine"></div></div>
                </div>
                ${ticks}
                ${prefix||tutorialSession?'':'<i class="diff-stop fa-solid fa-cloud"></i><i class="diff-stop fa-solid fa-cloud"></i><i class="diff-stop fa-solid fa-cloud" hidden></i><i class="diff-stop fa-solid fa-bolt"></i>'}
                <div class="diff-glow" id="${dId(prefix, 'Glow')}"></div>
            </div>`;
        const mask=card.querySelector('.diff-mask');
        for (let i=0; i<16; i++) {
            const dot=document.createElement('span');
            dot.className='tour-particle';
            const seconds=8 + Math.random()*9;
            dot.style.animationDuration=seconds+'s';
            dot.style.animationDelay=-Math.random()*seconds+'s';
            scatterTourParticle(dot);
            dot.addEventListener('animationiteration',()=>scatterTourParticle(dot));
            mask.appendChild(dot);
        }
    });
}
buildDiffBars();

// Перезапуск CSS-анимации без принудительного пересчёта всей вёрстки (раньше: remove → offsetWidth → add, на каждом подборе).
// Класс снимается сразу, а ставится через два кадра — анимация начинается на долю кадра позже, зато без подтормаживания.
function restartClass(el, removeList, addCls) {
    if (!el) return;
    el.classList.remove(...removeList);
    const tok = (el.__rcTok = (el.__rcTok || 0) + 1);
    requestAnimationFrame(() => requestAnimationFrame(() => { if (el.__rcTok === tok) el.classList.add(addCls); }));
}

// ===== Отложенное обновление цифр на плашках =====
// Игра засчитывает подбор сразу, и цифры на плашках тоже меняются сразу (шарик-иконка долетает отдельно).
const HUD_THEME_KEYS = ['question','relic'];
const hudPending = { score: 0, stamina: 0, heart: 0, theme: 0 };
const hudDirty = {};
function hudGroup(t) { return HUD_THEME_KEYS.includes(t) ? 'theme' : t; }
function hudBlocked(g) {
    return false;   // цифры меняются сразу при подборе; шарик-иконка просто долетает сам по себе
    if ((hudPending[g] || 0) > 0) return true;
    try { for (const it of items) if (it.pendingFX && hudGroup(it.pendingFX.target) === g) return true; } catch (e) {}
    return false;
}
function flushHud() {
    for (const g in hudDirty) {
        if (!hudDirty[g] || hudBlocked(g)) continue;
        hudDirty[g] = false;
        if (g === 'heart') renderLivesHUD();
        else if (g === 'stamina') renderStaminaHUD();
        else if (g === 'theme') renderCollectionHUD();
    }
}
function scheduleHud(g) {
    hudDirty[g] = true;
    let active = false;
    try { active = gameActive; } catch (e) {}
    if (!active) flushHud();   // вне полёта (меню, загрузка, сброс) — сразу
}
function updateLivesHUD() {
    scheduleHud('heart');
    if (gameActive && !tutorialSession) medals.health();
}

// Снимок мира и начисление сохраняются вместе, включая повышение уровня при подборе.
function saveFlightReward(apply){
    if(BuboStorage.stopped)return 0;
    if(tutorialSession)return apply();
    try{
        return BuboStorage.transaction(()=>{
            const result=apply();
            if(!StorageManager.saveLocal())throw Error('Не удалось сохранить находку');
            return result;
        });
    }catch(error){
        if(!BuboStorage.stopped)throw error;
        return 0;
    }
}
function collectFlightQuestion(secret=false){
    if(tutorialSession||collected.question>=FLIGHT_GOAL)return;
    saveFlightReward(()=>recordFlightQuestion(secret));
}
function recordFlightQuestion(secret){
    const practice=FlightRing.practice();
    collected.question++;
    // Возврат после штрафа восстанавливает прогресс без повторной выдачи наград.
    if (collected.question > collected.points.peak) {
        FlightScore.question();
        MapKeys.credit();
        FlightRing.add("sign",FlightRing.config.progress);
        StarBook.check();
        if(!practice){score++;pfOnFlightQuestion(collected.question)}
        crystalOnTheme();
    }
    if(!practice)medals.question();
    updateCollectionHUD();
}
// Шарик долетел до «ПОПЫТКИ»: плашка вспыхивает золотом (отдельным слоем — не обрезается), стрелка делает оборот, число переливается
function flashAttemptsBadge() {
        setTimeout(() => {   // шарик долетел: плашка «ПОПЫТКИ» вспыхивает золотом, стрелка делает оборот, число переливается
            const ab = document.getElementById('attemptsBadge');
            if (ab) {
                restartClass(ab, ['attempts-up'], 'attempts-up'); setTimeout(() => ab.classList.remove('attempts-up'), 1400);
                // свечение рисуем отдельно поверх всего интерфейса — его ничто не обрезает
                try {
                    const layer = document.getElementById('hudFxLayer') || fxLayer, lr = layer.getBoundingClientRect(), r = ab.getBoundingClientRect();
                    const g = document.createElement('div');
                    g.className = 'attempts-glow';
                    g.style.left = (r.left - lr.left - 6) + 'px'; g.style.top = (r.top - lr.top - 4) + 'px';
                    g.style.width = (r.width + 12) + 'px'; g.style.height = (r.height + 8) + 'px';
                    layer.appendChild(g);
                    setTimeout(() => { if (g.parentNode) g.parentNode.removeChild(g); }, 1300);
                } catch (e) {}
            }
        }, 500);
}
function updateStaminaHUD() { scheduleHud('stamina'); }
function updateCollectionHUD() { scheduleHud('theme'); }


const canvas = document.getElementById('gameCanvas');
let ctx = canvas.getContext('2d', { alpha: false }); // let: замёрзшая сова рисуется через отдельный холст
const container = document.getElementById('gameContainer');
const fxLayer = document.getElementById('hudFxLayer');

let width = 0;
let height = 0;

let lastTime = 0;
function lifeChangeText(amount) {
    if (!amount) return 'Здоровье полное';
    const n = Math.abs(amount);
    return (amount < 0 ? '−' : '+') + String(n).replace('.', ',') + (n === 1 ? ' жизнь' : ' жизни');
}
const HALF_HEART_LOSS = lifeChangeText(-0.5);
let dtMult = 1.0;
const DRONE_COLORS = {laser:'#FF4056', ram:'#FFCB37'};
const FLIGHT_BASE_SPEED = 2.24, FLIGHT_PIPE_STEP = 262;
let pipeDistanceTracker = 0;
let viewScale = 1;
const WORLD_K = 1.16;   // во сколько раз крупнее мир (сова, трубы, луна, город); интерфейс не меняется
// Телефонный масштаб: игра свёрстана под ширину 360px; на более широком телефоне всё пропорционально крупнее, на узком — мельче.
// Ограничение по высоте (600px) — чтобы на очень низких экранах мир не становился слишком тесным
const PHONE_BASE_W = 394, PHONE_MIN_H = 600;
function phoneZoom(cw, ch) { return Math.max(0.85, Math.min(1.3, cw / PHONE_BASE_W, ch / PHONE_MIN_H)); }
// Эталон — Android с крупным системным текстом (шрифты и иконки ×1.3). Замеряем, во сколько раз устройство уже увеличивает текст,
// и добавляем недостающее (--tb), чтобы на iPhone и в любом браузере подписи и иконки панелей были такого же размера
const TEXT_TARGET = 1.3;
let deviceTextScale = 0;
// Некоторые браузеры (Chrome на Android с крупным системным шрифтом) увеличивают всю страницу целиком — тогда страница «уже»
// экрана. Учитываем это, чтобы не увеличивать второй раз
function pageZoomFactor() {
    try {
        const sw = Math.min(screen.width, screen.height), iw = window.innerWidth;
        if (!sw || !iw) return 1;
        const r = sw / iw;
        return (r > 1.05 && r < 2) ? r : 1;
    } catch (e) { return 1; }
}
function measureTextScale() {
    if (deviceTextScale) return deviceTextScale;
    try {
        const sp = document.createElement('span');
        sp.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;white-space:nowrap;font:100px sans-serif;-webkit-text-size-adjust:100%;text-size-adjust:100%;';
        sp.textContent = 'WWWWWWWWWW';
        document.body.appendChild(sp);
        const w = sp.getBoundingClientRect().width;
        document.body.removeChild(sp);
        const c = document.createElement('canvas').getContext('2d'); c.font = '100px sans-serif';
        const cwid = c.measureText('WWWWWWWWWW').width;
        deviceTextScale = (cwid > 0 && w > 0) ? Math.max(0.8, Math.min(2, w / cwid)) : 1;
    } catch (e) { deviceTextScale = 1; }
    return deviceTextScale;
}
const SPEED_RAMP_FRAMES = 54;   // Общая длительность разгона для физики и звука.
let gameSpeedFactor = 1, gameSpeedFrom = 1, gameSpeedTarget = 1, gameSpeedT = 1;
// расстояние между трубами меняется медленнее, чем скорость игры (около 2.5 секунд), чтобы трубы плавно сходились и расходились
let spacingFactor = 1, spacingFrom = 1, spacingTarget = 1, spacingT = 1;
const SPACING_RAMP_FRAMES = 150;
function getOwlStartX() { return Math.max(90, Math.round(width * 0.2)); }

let frame = 0;
let gameActive = false;
let waitingFirstTap = true;
let hoverAngle = 0;
let hasStartedCampaign = false;
let hasWonGame = false;
let rouletteSpins = 0;
let isFlightPaused = false;
let deathFreeze = 0, deathFreezeReason = '';   // короткая пауза после секрета, забравшего последнюю жизнь
let lastKnownDiffIdx = -1;

let attempts = MAX_ATTEMPTS;
// Купленные попытки входят в общий запас. Сначала расходуется дневная часть.
let paidAttempts = 0;
// Смена дня возможна до загрузки окна профиля. Резерв не входит в покупки.
function savedGiftAttempt(){
    if(tutorialSession)return 0;
    try{return giftReserveCount(JSON.parse(BuboStorage.getItem('bubo_achievements'))?.reserve)??0}
    catch{return 0}
}
let score = 0;
let lives = 3.0;
let maxLives = ADMIN_CFG.maxLives;
let startLives = 3.0;   // старые покупки со стартом в 4 сердца действуют до смены дня
let sixHeartRun = false;   // бонус лавки или рулетки переходит между городами до гибели
// Помощь действует до потери попытки. Спасение нельзя купить повторно в той же попытке.
function restoreRunHelp(raw) {
    return {wings:raw?.wings===true, seeker:raw?.seeker===true,
        breath:['ready','used'].includes(raw?.breath) ? raw.breath : null};
}
let runHelp=restoreRunHelp();
function loadFlightBonuses(data) {
    runHelp=restoreRunHelp(data.runHelp);
    if (typeof data.maxStamina === 'number') maxStamina = Math.max(100, data.maxStamina);
    if (typeof data.magicFeathersCaught === 'number') magicFeathersCaught = Math.max(0, data.magicFeathersCaught);
    if (typeof data.featherMaxBonus === 'number') featherMaxBonus = Math.max(0, data.featherMaxBonus);
    if (typeof data.startLives === 'number') startLives = Math.max(3, Math.min(99, data.startLives));
    if (typeof data.maxLives === 'number') maxLives = Math.max(5, Math.min(99, data.maxLives));
    sixHeartRun = data.sixHeartRun === true && lives > 0;
    if (sixHeartRun) maxLives = Math.max(6, maxLives);
}
function canGrantSixHearts() { return !sixHeartRun && maxLives < 6; }
function grantHeartBonus(key) {
    // Между попытками сначала восстановить стартовый запас, как при обычном взлёте.
    if (lives <= 0) { lives = startLives; stamina = maxStamina; }
    if (key === 'hearts') {
        sixHeartRun = true;
        maxLives = Math.max(6, maxLives);
        lives = maxLives;
    } else {
        lives = Math.min(maxLives, lives + 1);
    }
    if (route?.medalAttempt?.half) medals.health();
}
let heartOverflow = 0;   // сердца, пойманные при полном запасе: каждые 2 → «Макс. жизнь +1»
let zeroDay = '', failedTopic = '', playDay = '';   // playDay — день попыток и временных усилений. Коллекции сохраняются
function todayKey() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
let stamina = 100.0;
// Прибавки из лавки, рулетки и за перья действуют до потери попытки.
const MAX_STAMINA_STEP = 10; // Проценты от стартовых 100, уже накопленный запас не пересчитываем.
let FEATHERS_FOR_MAX_UP = ADMIN_CFG.feathersForMax;
let featherMaxBonus = 0;
let maxStamina = 100;
let magicFeathersCaught = 0;
function resetRunStamina() {
    magicFeathersCaught = 0;
    featherMaxBonus = 0;
    maxStamina = 100;
    stamina = maxStamina;
}
// Расход сил растёт от первого тура к седьмому.
const STAMINA_DRAIN_BY_LEVEL = [1, 1.21, 1.42, 1.625, 1.88, 2.19, 2.4];   // чем выше сложность, тем быстрее уходят силы (чуть сильнее, чем было)
function staminaDrainMult() {
    const factor=runHelp.wings && !tutorialSession ? .8 : 1;
    try { return factor * (STAMINA_DRAIN_BY_LEVEL[getDifficultyIndex()] || 1); }
    catch (e) { return factor; }
}
let invulnerableTime = 0;
let shieldTime = 0;
const BAD_SHIELD_FRAMES = 10*60;
let badShieldTime = 0;
function endBadShield(){
    if(badShieldTime>0){shieldTime=badShieldTime=shieldAppearAnim=0}
}
let shieldAppearAnim = 0;
let infiniteStaminaTime = 0;
let speedBoostTime = 0;
let slowMotionTime = 0;
let compressionTime = 0;
let currentCompressionFactor = 0.0;
const COMPRESS_STEP = 0.024;   // скорость сжатия/разжатия труб за кадр: ≈0,7 с от начала до конца (под неё рассчитан звук)
let currentDifficultySqueeze = 0.0;
let lastBuffStateKey = '';

// --- Новые состояния: Переедание и Опьянение ---
const TUTORIAL_EFFECT_FRAMES = 300;
let OVEREAT_TRIGGER = ADMIN_CFG.overeatEvery;      // порог в порциях с учётом половинок
let DRUNK_TRIGGER = ADMIN_CFG.drunkEvery;        // каждый N-й коктейль (любого вида) вызывает опьянение
let foodPortions = 0;
let drinkCount = 0;
let overeatTime = 0;
let drunkTime = 0;
let currentOvereatFactor = 0.0;
let currentDrunkFactor = 0.0;
// Замерзание: каждое 4-е мороженое (по умолчанию)
let FREEZE_TRIGGER = ADMIN_CFG.freezeEvery; // каждое N-е мороженое (по умолчанию 3)
let iceCreamCount = 0;
let freezeTime = 0;
let currentFreezeFactor = 0.0;
function registerIceCream(tutorialDemo = false, squirrel = false, item = null) {
    if (typeof shazamBusy === 'function' && shazamBusy()) return null;   // в ШАЗАМе не мёрзнем
    if (!tutorialSession && route.current===3 && routeEffects.active()===3) return null; // Не прерываем рой.
    const forest=!tutorialSession && route.current===3;
    const threshold = (forest?3:FREEZE_TRIGGER) + (window.skTreatLimit ? skTreatLimit() : 0);
    const demo = tutorialSession && tutorialDemo;
    if (demo) iceCreamCount = threshold - 1;
    if(forest)iceCreamCount=topicFlight().mushroomCount||0;
    iceCreamCount++;
    if(forest)topicFlight().mushroomCount=iceCreamCount%threshold;
    if (iceCreamCount >= threshold) {   // навык «Стойкость», с 6-й ступени ещё одна порция
        iceCreamCount = 0;
        if (!tutorialSession && route.current) {
            routeEffects.start(null,item);
            return null;
        }
        applyFreeze(demo ? TUTORIAL_EFFECT_FRAMES : ADMIN_CFG.freezeSec * 60 * (window.skDur ? skDur('cold') : 1));
        return { target: 'other', text: 'Вы замёрзли!', color: '#B5E4FF', icon: 'fa-snowflake' };
    }
    return null;
}
// Одна физика и один таймер. Повторный контакт со снегом только продлевает холод.
function applyFreeze(frames) {
    const starting = freezeTime <= 0;
    freezeTime = Math.max(freezeTime, frames);
    if (!starting) return;
    if (gameActive && !tutorialSession) topicFlight().points.freezeHit=false;
    owl.spinVel = (FlightDice.draw('spin') < 0.5 ? -1 : 1) * 0.07;
    AudioFX.playFreeze();
    spawnIceBurst('freeze');
    Haptics.powerup();
}
function easeFactor(f) { return f * f * (3 - 2 * f); }
let lowStaminaSoundTimer = 0;
let lastCompressSpawnTime = -9999;
let lastSpawnedItemType = '';
let prevDistMult = 1;
// Прогиб щита при ударе о трубу
let shieldDent = 0, shieldDentAng = 0, shieldBumpSoundT = 0, shieldHitPower = 0;
// ang — откуда удар (0 — спереди, -π/2 — сверху, π/2 — снизу), power 0..1 — насколько сильный
// касания сферы щита: место касания подсвечивается и плавно гаснет (вода, огоньки, трубы)
let shieldTouches = [];
let shieldWob = 0;   // упругая «рябь» по сфере после удара
// пузырьки, отлетающие от сферы щита в месте удара (как от мыльного пузыря)
const shieldBubbles = [];
let shieldFlash = 0;   // общая вспышка всей сферы при ударе
function shieldPop(ang, pw, n) {
    if (typeof owl === 'undefined' || shieldBubbles.length > 70) return;
    const R = owl.radius * 1.5;
    for (let i = 0; i < n; i++) {
        const a0 = ang + (Math.random() - 0.5) * 0.9;   // точка на поверхности рядом с ударом
        const side = Math.random() < 0.5 ? -1 : 1;
        const a = a0 + side * (1.3 + Math.random() * 1.1);   // разлетаются вдоль сферы и назад, от препятствия
        const sp = 0.6 + Math.random() * (1.2 + 1.6 * pw);
        shieldBubbles.push({ bad:badShieldTime>0, x: owl.x + Math.cos(a0) * R, y: owl.y + Math.sin(a0) * R, vx: Math.cos(a) * sp + (Math.random() - 0.5) * 0.3, vy: Math.sin(a) * sp - 0.15,
            r: 1.4 + Math.random() * (2.2 + 2.2 * pw), life: 1, decay: 0.012 + Math.random() * 0.014, ph: Math.random() * 6.28 });
    }
}
// Только окончание по таймеру. Замена эффекта и выход из игры тихие.
function advanceShield(dt){
    if(shieldTime<=0)return;
    const red=badShieldTime>0;
    shieldTime=Math.max(0,shieldTime-dt);
    if(red)badShieldTime=shieldTime;
    if(shieldAppearAnim>0)shieldAppearAnim=Math.max(0,shieldAppearAnim-dt);
    if(shieldTime>0)return;
    AudioFX.playShieldEnd(red);
    if(goalMotion.matches)return;
    const scale=owlBodyScale(SHZ),r=owlShieldRadius()*scale;
    const cx=owl.x+OWL_CX*scale,cy=owl.y+OWL_CY*scale;
    // Отдельный поток не меняет последующие игровые события.
    const rng=cityRng((frame|0)^0x518a);
    // Кромка рвётся на дуги. Из каждой вылетают крупная капля и мелкие брызги.
    const groups=gfxQuality==='low'?6:9,step=2*Math.PI/groups,offset=rng()*step;
    for(let i=0;i<groups;i++){
        const angle=offset+step*(i+.22*rng()),size=3.1+2.2*rng();
        const spread=rng()<.5?2:3;
        for(let j=0;j<spread&&shieldBubbles.length<96;j++){
            const a=angle+(j===0?0:j===1?-.14:.17),dx=Math.cos(a),dy=Math.sin(a);
            const speed=j?3.3+2.4*rng():1.8+1.6*rng(),side=(rng()-.5)*1.6;
            shieldBubbles.push({bad:red,x:cx+dx*r,y:cy+dy*r,
                vx:dx*speed-dy*side-.25,vy:dy*speed+dx*side-.27,
                r:j?1.1+1.35*rng():size,life:1,decay:j ? .05+.025*rng():.028+.013*rng(),
                ph:rng()*Math.PI*2,burstAge:0,
                rim:j?null:{cx,cy,r,angle,arc:step*.44}});
        }
    }
}
function updateShieldBubbles(dt) {
    for (let i = shieldBubbles.length - 1; i >= 0; i--) {
        const b = shieldBubbles[i];
        const burst=b.burstAge!==undefined;
        if(burst)b.burstAge+=dt;
        const drag=Math.pow(burst ? .90 : .965,dt);
        b.x+=b.vx*dt;b.y+=b.vy*dt;b.vx*=drag;b.vy=b.vy*drag-.012*dt;   // тормозят и чуть всплывают
        b.ph += 0.15 * dt; b.life -= b.decay * dt;
        if (b.life <= 0) shieldBubbles.splice(i, 1);
    }
    shieldFlash *= Math.pow(0.88, dt);
}
function drawShieldBubbles() {
    if (!shieldBubbles.length) return;
    ctx.save();
    for (const b of shieldBubbles) {
        const a = Math.min(1, b.life * 1.6), r = b.r * (1 + 0.06 * Math.sin(b.ph)) * (b.life < 0.15 ? 1 + (0.15 - b.life) * 4 : 1);   // в конце чуть раздуваются и лопаются
        if(b.rim&&b.burstAge<9){
            const rim=b.rim,k=1-b.burstAge/9,arc=rim.arc*k;
            ctx.save();
            ctx.globalAlpha*=k;
            ctx.strokeStyle=b.bad?'#ff8b9b':'#8affce';
            ctx.lineWidth=1.9*k+.5;ctx.lineCap='round';
            ctx.beginPath();
            ctx.arc(rim.cx,rim.cy,rim.r+10*(1-k*k),rim.angle-arc,rim.angle+arc);
            ctx.stroke();ctx.restore();
        }
        const g = ctx.createRadialGradient(b.x - r * 0.3, b.y - r * 0.35, 0, b.x, b.y, r);
        g.addColorStop(0, `rgba(${b.bad?'255,227,231':'230,255,240'},${(0.10 * a).toFixed(3)})`); g.addColorStop(0.75, `rgba(${b.bad?'255,105,130':'134,239,172'},${(0.16 * a).toFixed(3)})`); g.addColorStop(1, `rgba(${b.bad?'255,66,95':'94,234,212'},${(0.5 * a).toFixed(3)})`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, Math.PI * 2); ctx.fill();
        ctx.lineWidth = 0.9; ctx.strokeStyle = `rgba(${b.bad?'255,156,165':'187,247,208'},${(0.75 * a).toFixed(3)})`; ctx.stroke();
        ctx.fillStyle = `rgba(255,255,255,${(0.85 * a).toFixed(3)})`; ctx.beginPath(); ctx.arc(b.x - r * 0.38, b.y - r * 0.4, Math.max(0.5, r * 0.22), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
}
function shieldTouch(ang, p) {
    for (const t of shieldTouches) {   // рядом уже светится — просто подпитываем это место
        let d = Math.abs(ang - t.a) % (Math.PI * 2); if (d > Math.PI) d = Math.PI * 2 - d;
        if (d < 0.35) { t.p = Math.min(1, Math.max(t.p, p) + p * 0.15); t.a += (ang - t.a) * 0.3; return; }
    }
    if (shieldTouches.length >= 8) shieldTouches.shift();
    shieldTouches.push({ a: ang, p: Math.min(1, p) });
}
function shieldBump(ang, power) {
    const pw = Math.max(0.3, Math.min(1, power == null ? 0.7 : power));
    shieldTouch(ang, Math.min(1, pw + 0.3)); shieldWob = Math.max(shieldWob, pw);
    shieldFlash = Math.max(shieldFlash, 0.5 + 0.5 * pw);
    shieldDent = Math.max(shieldDent, pw);
    shieldHitPower = Math.max(shieldHitPower * 0.6, pw);
    shieldDentAng = ang;
    const t = performance.now();
    if (t - shieldBumpSoundT > 220) {
        shieldBumpSoundT = t;
        AudioFX.playShieldBump();
        Haptics.vibrate(16);
        shieldPop(ang, pw, 4 + Math.round(6 * pw));   // от удара отлетают пузырьки
        // маленькие, еле заметные искорки из точки удара
        const R = owl.radius * 1.5;
        const cx = owl.x + Math.cos(ang) * R, cy = owl.y + Math.sin(ang) * R;
        const n = 3 + Math.round(4 * pw);
        for (let i = 0; i < n; i++) {
            const a = ang + Math.PI + (Math.random() - 0.5) * 2.2;
            const sp = 0.8 + Math.random() * 1.8 * pw;
            speedStars.push({
                x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
                size: 0.9 + Math.random() * 1.0, rot: Math.random() * 3, vr: (Math.random() - 0.5) * 0.3,
                life: 0.8, decay: 0.045 + Math.random() * 0.03,
                color: Math.random() < 0.5 ? (badShieldTime>0?'#FF8194':'#BBF7D0') : '#FFFFFF'
            });
        }
    }
}
let pipesSinceIceCream = 0;
const APPLE_GAP = 8;   // минимум восемь других проёмов между яблоками
let pipesSinceTheme = 0;   // сколько труб прошло с последней темы
// момент (в кадрах игры, 60 = 1 с) последнего выпадения сжатия / ускорения / замедления / щита — чтобы между ними проходило время
let lastSpeedSpawnTime = -99999, lastSlowSpawnTime = -99999, lastShieldSpawnTime = -99999;
// при новой игре отсчёт времени между эффектами начинается заново (первое сжатие — не сразу)
function resetSpecialTimers() { resetPickupHistory(); lastCompressSpawnTime = frame; lastSpeedSpawnTime = frame; lastSlowSpawnTime = frame; lastShieldSpawnTime = frame; }

const CATEGORIES = {
    music:        { name: 'Музыка',     color: '#E056FD', iconCode: '\uf001', faClass: 'fa-music', weight: 1 },
    logic:        { name: 'Мемы',       color: '#FACC15', iconCode: '\uf59b', faClass: 'fa-face-laugh-squint', weight: 1 },
    kino:         { name: 'Кино',       color: '#00D2FF', iconCode: '\uf008', faClass: 'fa-film', weight: 1 },
    series:       { name: 'Сериалы',    color: '#F43F5E', iconCode: '\ue131', faClass: 'fa-clapperboard', weight: 1 },
    secret:       { name: 'Секрет',     color: '#FF855E', iconCode: '\uf1b2', faClass: 'fa-cube' },
    shield:       { name: 'Щит',        color: '#22C55E', iconCode: '\uf3ed', faClass: 'fa-shield-halved' },
    badShield:    { name: 'Плохой щит', color: '#FF485B', iconCode: '\uf3ed', faClass: 'fa-shield-halved' },
    infinite:     { name: 'Макс. силы', color: '#00F0FF', faClass: 'fa-feather-pointed' },
    drone:        { name: 'Дрон', color: '#FF485B', iconCode: '\uf544', faClass: 'fa-robot' },
    compress:     { name: 'Сжатие',     color: '#D946EF', iconCode: '\\uf066', faClass: 'fa-compress' },
    stamina:      { name: 'Перо силы',  color: '#67E8F9', iconCode: '\uf56b', faClass: 'fa-feather-pointed' },
    drink:        { name: 'Коктейль',   color: '#2DD4BF', iconCode: '\uf561', faClass: 'fa-martini-glass-citrus' },
    mocktail:     { name: 'Пиво',       color: '#F4B942', iconCode: '\uf0fc', faClass: 'fa-beer-mug-empty' },
    crystal:      { name: 'Опасные трубы', color: '#FF4A3D', iconCode: '\uf06d', faClass: 'fa-fire' },
    water:        { name: 'Водонапор',  color: '#38BDF8', iconCode: '\uf043', faClass: 'fa-droplet' },
    icecream:     { name: 'Мороженое',  color: '#B5E4FF', iconCode: '\uf810', faClass: 'fa-ice-cream' },
    heart:        { name: 'Жизнь',      color: '#EF4444', iconCode: '\uf004', faClass: 'fa-heart' },
    coin:         { name: 'Монеты',     color: '#FFC53D', iconCode: '\uf51e', faClass: 'fa-coins' },
    apple:        { portion: 0.5, energy: 10, name: 'Яблоко', color: '#FB4661', iconCode: '\uf5d1', faClass: 'fa-apple-whole' },
    pizza:        { portion: 1, name: 'Пицца',      color: '#F97316', iconCode: '\uf818', faClass: 'fa-pizza-slice' },
    burger:       { portion: 1, name: 'Бургер',     color: '#F59E0B', iconCode: '\uf805', faClass: 'fa-burger' },
    hotdog:       { portion: 1, name: 'Хот-дог',    color: '#FB923C', iconCode: '\uf80f', faClass: 'fa-hotdog' },
    speedup:      { name: 'Ускорение',  color: '#FACC15', iconCode: '\uf0e7', faClass: 'fa-bolt' },
    slowmo:       { name: 'Замедление', color: '#38BDF8', iconCode: '\uf252', faClass: 'fa-hourglass-half' },
    question:     { name: 'Знак вопроса',     color: '#FE7600', iconCode: '\uf128', faClass: 'fa-circle-question' }
};
CATEGORIES.question.count = FLIGHT_GOAL;
const THEME_KEYS_ALL = HUD_THEME_KEYS;
let TOTAL_THEMES = FLIGHT_GOAL;
function renderRulesGoal() {
    const html = 'Выбери любую тему на открытой карте. За <b>7 туров</b> собери <b>'+FLIGHT_GOAL+' значков темы</b> и сыграй в Блиц. Очки всех полётов приносят ключи к новым картам.';
    const el=document.getElementById('rulesGoalText');
    if (el) el.innerHTML=html;
}
renderRulesGoal();
let collected = tutorialSession ? {question:0} : topicFlight();

function loadAttemptDay(data) {
    // Подарки уже входят в attempts. В старой записи с продажами их нельзя учесть повторно.
    const nonGift = Math.max(0, attempts - savedGiftAttempt());
    if(Number.isSafeInteger(data.paidAttempts)){
        paidAttempts=Math.max(0,Math.min(nonGift,data.paidAttempts));
    }else{
        // В старой версии нет счётчика остатка. Засчитываем лишние попытки
        // только в рамках фактических продаж за тот же день.
        const stock=JSON.parse(BuboStorage.getItem('bubo_shop_stock')||'null');
        const sold=stock?.day===data.playDay?stock?.sold?.a1:0;
        paidAttempts=Number.isSafeInteger(sold)?Math.max(0,Math.min(sold,2,nonGift-MAX_ATTEMPTS)):0;
    }
    playDay = typeof data.playDay === 'string' ? data.playDay : '';
    zeroDay = typeof data.zeroDay === 'string' ? data.zeroDay : '';
    // Старые сохранения не знают тему поражения. Выбранная в меню может быть другой.
    failedTopic = !attempts && typeof data.failedTopic==='string' && (data.route?.pairs?.[data.failedTopic] || FLIGHT_TOPICS.includes(data.failedTopic)) ? data.failedTopic : '';
}
const StorageManager = {
    LOCAL_KEY: 'bubo_owl_flight_progress_v4',
    db: null,
    auth: null,
    userId: null,
    appId: typeof __app_id !== 'undefined' ? __app_id : 'bubo-quiz-app',

    loadLocal() {
        try {
            const raw = BuboStorage.getItem(this.LOCAL_KEY);
            if (!raw && !tutorialSession) {
                // Переносим только пользовательские настройки, без старого маршрута.
                const settings = JSON.parse(BuboStorage.getItem('bubo_owl_flight_progress_v3') || 'null')?.settings;
                if (settings) BuboStorage.setItem(this.LOCAL_KEY, JSON.stringify({settings}));
            }
            const current = raw || BuboStorage.getItem(this.LOCAL_KEY);
            if (current) {
                const data = JSON.parse(current);
                if (typeof data.attempts === 'number') attempts = Math.max(0, Math.min(99, data.attempts));
                if (typeof data.score === 'number') score = data.score;
                if (typeof data.lives === 'number') lives = data.lives;
                if (typeof data.stamina === 'number') stamina = data.stamina;
                hasStartedCampaign = !!data.hasStartedCampaign;
                hasWonGame = !!data.hasWonGame;
                loadFlightBonuses(data);
                if (typeof data.heartOverflow === 'number') heartOverflow = Math.max(0, Math.min(1, data.heartOverflow));
                loadAttemptDay(data);
                if (Number.isSafeInteger(data.rouletteSpins)) rouletteSpins = Math.max(0,data.rouletteSpins);
                loadRoute(data);
                if (data.settings) {
                    if (typeof data.settings.musicVolume === 'number') AudioFX.setMusicVolume(data.settings.musicVolume);
                    if (typeof data.settings.sfxVolume === 'number') AudioFX.setSfxVolume(data.settings.sfxVolume);
                    const {lastMusicVolume,lastSfxVolume}=data.settings;
                    if(!AudioFX.musicVolume&&lastMusicVolume>0&&lastMusicVolume<=1)AudioFX.lastMusicVolume=Number(lastMusicVolume);
                    if(!AudioFX.sfxVolume&&lastSfxVolume>0&&lastSfxVolume<=1)AudioFX.lastSfxVolume=Number(lastSfxVolume);
                    if (typeof data.settings.isMusicMuted === 'boolean') AudioFX.setMuted(data.settings.isMusicMuted||!AudioFX.musicVolume);
                    if (typeof data.settings.hapticsEnabled === 'boolean') Haptics.enabled = data.settings.hapticsEnabled;
                }
            }
        } catch(e) {
            console.warn('Не удалось восстановить полёт',e);
            BuboStorage.freeze?.('Не удалось восстановить полёт. Исходные данные сохранены.');
            return false;
        }
        snapProgressVisuals();
        return true;
    },

    saveLocal() {
        try {
            if(gameActive&&!tutorialSession&&window.FlightWorld&&!window.FlightQuiz?.frozen)FlightWorld.capture();
            const payload = {
                attempts, paidAttempts, score, lives, stamina, hasStartedCampaign, hasWonGame, maxStamina, magicFeathersCaught, featherMaxBonus, startLives, maxLives, sixHeartRun, runHelp, rouletteSpins, heartOverflow, zeroDay, failedTopic, playDay,
                route: saveRoute(),
                settings: {
                    musicVolume: AudioFX.musicVolume,
                    sfxVolume: AudioFX.sfxVolume,
                    lastMusicVolume: AudioFX.lastMusicVolume,
                    lastSfxVolume: AudioFX.lastSfxVolume,
                    isMusicMuted: AudioFX.isMusicMuted,
                    isSfxMuted: AudioFX.isSfxMuted,
                    hapticsEnabled: Haptics.enabled
                },
                updatedAt: Date.now()
            };
            if(tutorialSession)BuboStorage.setItem(this.LOCAL_KEY,JSON.stringify(payload));
            else BuboStorage.transaction(()=>{
                // Знак и его опыт должны восстановиться вместе, в том числе при сбое следующей записи.
                if(typeof pfSaveProg==='function'){
                    if(pfProgDirty){pfSaveProg();pfProgDirty=false}
                    if(pfStatsDirty){pfStore(PS_KEY,PS);pfStatsDirty=false}
                }
                BuboStorage.writeFlightMedals();
                BuboStorage.setItem(this.LOCAL_KEY,JSON.stringify(payload));
            });
            return true;
        } catch(e) { return false; }
    },

    async init() {
        if(!this.loadLocal())return;
        updateMenuVisibility();
        updateHUDAll();

    },

    // Во время полёта сохранение собирается в одно раз в ~1,5 с (запись в память браузера и обновление скрытого меню
    // на каждый подобранный вопрос давали подёргивания). Плашки в игре обновляются сразу, как раньше.
    _saveTimer: 0,
    flushPending() {
        if (!this._saveTimer) return;
        clearTimeout(this._saveTimer); this._saveTimer = 0;
        this.saveLocal();
    },
    async save() {
        let inFlight = false;
        try { inFlight = gameActive; } catch (e) {}
        if (inFlight) {
            try { updateCollectionHUD(); updateAttemptsHUD(); } catch (e) {}
            if (!this._saveTimer) this._saveTimer = setTimeout(() => { this._saveTimer = 0; this.saveLocal(); this.saveRemote(); }, 1500);
            return;
        }
        if (this._saveTimer) { clearTimeout(this._saveTimer); this._saveTimer = 0; }
        this.saveLocal();
        updateMenuVisibility();
        return this.saveRemote();
    },
    async saveRemote() {}
};

// Читаем профиль один раз в render.js после загрузки тем, подсчёта звёзд и оформления.

// Частицы взмаха: снежинки (заморозка), пузырьки (опьянение) или привычные кружочки; общая для игры и для тестовой вкладки админки
