// Прежняя цена пары сохранена в семи группах. Места выдачи определяет SkyFlight.
const COIN_PATH_VALUES = [3, 4, 4, 5, 6, 8, 10];
let pipes = [];
let items = [];
let particles = [];
let stars = [];
let clouds = [
    { x: 40, y: 120, scale: 0.95, speed: 0.25, alpha: 0.35 },
    { x: 260, y: 80, scale: 1.3, speed: 0.17, alpha: 0.3 },
    { x: 440, y: 180, scale: 0.8, speed: 0.32, alpha: 0.32 }
];

// В мобильном WebKit до унификации CSS zoom размеры и позиции
// из разных zoom-контекстов могли возвращаться в разных координатах.
const scaleFlightHud = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
document.documentElement.classList.toggle('scale-flight-hud',scaleFlightHud);
let __uiFx = 0;
function uiFx() { return __uiFx || (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fx')) || 1); }
function resize() {
    const cw = container.clientWidth, ch = container.clientHeight;
    // Скрытый контейнер может вернуться к тем же размерам без второго resize.
    if (!cw || !ch) return;
    // На телефоне масштаб 1, на большом экране мир увеличивается по высоте окна
    // На ПК мир и интерфейс заметно крупнее (ноутбук ~800px по высоте → ×1.33, большой монитор → до ×2)
    // На телефоне всё (мир, сова, панели, шрифты) масштабируется от ширины 360px — картинка одинаковая на любом телефоне и в любом браузере
    const phone = cw <= 520, pgz = phone ? pageZoomFactor() : 1, pz = phone ? phoneZoom(cw * pgz, ch * pgz) : 1;
    document.documentElement.style.setProperty('--phone-zoom', pz.toFixed(3));
    document.documentElement.style.setProperty('--tb', (phone ? Math.max(1, Math.min(1.4, TEXT_TARGET / (measureTextScale() * pgz))) : 1).toFixed(3));
    viewScale = phone ? pz : Math.max(1, Math.min(2.0, ch / 600));
    document.documentElement.style.setProperty('--ui-zoom', String(phone ? pz.toFixed(3) : Math.max(1, Math.min(1.8, viewScale * 1.12)).toFixed(3)));
    // единый множитель для подсказок, летящих шариков и таймеров: один и тот же на любом телефоне и в любом браузере
    // (раньше подсказки масштабировались transform, а таймеры — zoom, и браузеры по-разному считали их размер и позицию)
    const fxStr = String(Math.min(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui-zoom')) || 1, 1.25).toFixed(3));
    // зум верхней панели — готовым числом: Safari на iPhone не понимает calc() в zoom и рисовал панель мельче, чем на Android
    document.documentElement.style.setProperty('--tophud-zoom', ((parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui-zoom')) || 1) * 1.1).toFixed(3));
    document.documentElement.style.setProperty('--fx', fxStr);
    __uiFx = parseFloat(fxStr) || 1;   // запоминаем — чтобы не спрашивать у браузера стили на каждом подборе
    // нижняя плашка с темами на ПК растёт меньше, чтобы не занимать много места
    document.documentElement.style.setProperty('--hud-zoom', String(phone ? pz.toFixed(3) : Math.max(1, Math.min(1.3, viewScale)).toFixed(3)));
    const oldWidth=width, oldHeight=height;
    width = cw / (viewScale * WORLD_K);
    height = ch / (viewScale * WORLD_K);
    if (oldHeight && height && !tutorialSession && !document.getElementById('bottomHud').classList.contains('hidden')) {
        if(!gameActive&&(oldWidth!==width||oldHeight!==height)){
            FlightRing.clear();
            window.FlightWallet?.clear();
        }
        fitFlightToScreen(oldWidth,oldHeight);
    }
    window.FlightWallet?.retarget();
    renderScale = computeRenderScale();
    const pixelW=Math.round(cw*renderScale), pixelH=Math.round(ch*renderScale);
    canvas.__resized=true;
    if(canvas.width!==pixelW)canvas.width=pixelW;
    if(canvas.height!==pixelH)canvas.height=pixelH;
    try { moonSprite = null; cloudSprite = null; } catch (e) {}
    stars.length = 0;
    for (let i = 0; i < Math.round((gfxQuality === 'low' ? 45 : 75) * Math.max(1, (width * height) / 356000)); i++) {
        stars.push({
            x: Math.random() * width, y: Math.random() * height,
            size: (Math.random() * 1.15 + 0.4) / (typeof WORLD_K === 'number' ? WORLD_K : 1), alpha: Math.random() * 0.8 + 0.2, twinkleSpeed: Math.random() * 0.04 + 0.01   // как на экране загрузки
        });
    }
}

// На iPhone Safari размеры страницы меняются без события resize (адресная строка, загрузка, поворот) — холст тогда растягивался.
// Следим за реальным размером колонки и пересчитываем, как только он изменился.
(function () {
    let lastSize = '';
    function chk() {
        const w = container.clientWidth, h = container.clientHeight;
        if (!w || !h) { lastSize = ''; return; }
        const key = [w,h,pageZoomFactor(),computeRenderScale()].join('|');
        if (key === lastSize) return;
        resize();
        if (typeof updateMenuZoom === 'function') updateMenuZoom();
        lastSize = key;
    }
    window.addEventListener('resize', chk);
    try { if (window.ResizeObserver) new ResizeObserver(() => requestAnimationFrame(chk)).observe(container); } catch (e) {}
    if (window.visualViewport) window.visualViewport.addEventListener('resize', chk);
    window.addEventListener('orientationchange', () => setTimeout(chk, 250));
    window.addEventListener('pageshow', chk);
    setInterval(chk, 700);
    chk();
})();

function getTotalCollectedThemes() {
    return collected.question;
}

function getDifficultyIndex(total=getTotalCollectedThemes()) {
    return Math.max(0, Math.min(DIFF_LEVELS.length - 1, roundAt(total)));
}

function getDifficultyMultipliers(total) {
    const idx = getDifficultyIndex(total);
    const L = DIFF_LEVELS[idx];
    return { speedMult: L.speedMult, targetSqueeze: L.targetSqueeze, musicTempoMult: L.musicTempoMult, level: L.name, color: L.color, idx: idx, negChance: L.negChance };
}

// Запас сил вырос до 130%: звук, подсказка и вспышка плашки сил
function triggerMaxStaminaUp() {
    AudioFX.playMaxStaminaChime();
    Haptics.powerup();
    const badge = document.getElementById('staminaBadge');
    if (badge) {
        restartClass(badge, ['stamina-up'], 'stamina-up');
        setTimeout(() => badge.classList.remove('stamina-up'), 1300);
    }
    StorageManager.save();
}

// Плашки полёта живут только вместе с игровыми индикаторами.
// В частности, отложенная награда за уровень может прийти уже в меню.
function flightHudVisible() {
    return document.getElementById('topHud')?.offsetParent &&
        !document.querySelector('#profModal:not(.hidden), #gameOverModal:not(.hidden), #rouletteModal:not(.hidden), #winModal:not(.hidden)');
}
const flightCues=[];
let flightCueTimer, activeCue;
function pauseFlightCues(ending) {
    window.FlightWallet?.clear();
    clearTimeout(flightCueTimer);
    flightCueTimer=null;
    if(ending){FlightRing.clear();flightCues.length=0}
    else if(activeCue)flightCues.unshift(activeCue);
    activeCue=null;
    document.getElementById('flightCue').classList.remove('visible');
}
function resumeFlightCues() {
    if(!flightCueTimer)nextFlightCue();
}
function showFlightCue(event) {
    if (!flightHudVisible()) return;
    flightCues.push(event);
    if (!flightCueTimer) nextFlightCue();
}
function nextFlightCue() {
    flightCueTimer=null;
    if (!flightCues.length || window.FlightQuiz?.frozen) return;
    if (!flightHudVisible()) { flightCues.length=0; return; }
    activeCue=flightCues.shift();
    const {title,detail,icon,color,paint,duration=2400}=activeCue;
    const cue=document.getElementById('flightCue');
    const canvas=cue.querySelector('canvas'), symbol=cue.querySelector('i');
    canvas.hidden=!paint;
    symbol.hidden=!!paint;
    if (paint) paint(canvas);
    else symbol.className='fa-solid '+icon;
    cue.style.setProperty('--accent',color);
    cue.querySelector('strong').textContent=title;
    cue.classList.toggle('split-cue',!!detail?.includes('\n'));
    cue.querySelector('span').textContent=detail;
    cue.classList.add('visible');
    // Пауза возвращает эту же плашку в очередь. Сигнал звучит только при первом показе.
    const onShow=activeCue.onShow;
    if(onShow){delete activeCue.onShow;onShow()}
    flightCueTimer=setTimeout(()=>{
        activeCue=null;cue.classList.remove('visible');
        flightCueTimer=setTimeout(nextFlightCue,240);
    },duration);
}
function clearBonusBanners() {
    pauseFlightCues(true);
    fxLayer?.querySelectorAll('.coin-pickup').forEach(el=>el.remove());
}

function showAttemptBanner() {
    AudioFX.playAttemptBonus();
    Haptics.powerup();
    showFlightCue({title:'Ещё одна попытка!',detail:'Попыток · '+FlightAttempts.free(),icon:'fa-rotate-right',color:'#FFAC55'});
}

function launchTourOnce(info) {
    const tour=info.idx+1;
    if(tutorialSession || (collected.fireworksTour||0)>=tour) return;
    collected.fireworksTour=tour;
    launchFireworkShow(info.color,tour);
    StorageManager.saveLocal();
    StorageManager.save();
}

function triggerDiffLevelUp(info) {
    launchTourOnce(info);
    AudioFX.playLevelUp(); AudioFX.playLevelShift();
    // если на новом уровне трубы сжимаются — вместе со звуком уровня играет и звук сжатия труб
    if (info.idx > 0 && DIFF_LEVELS[info.idx].targetSqueeze > DIFF_LEVELS[info.idx - 1].targetSqueeze) {
        let d = 0.8; try { d = Math.abs(DIFF_LEVELS[info.idx].targetSqueeze - currentDifficultySqueeze) / 0.4 / 60; } catch (e) {}   // звук — на всё время, пока трубы съезжаются
        AudioFX.playCompressStart(d);
    }
    Haptics.powerup();
    ['', 'menu'].forEach(prefix => {
        const card = document.getElementById(dId(prefix, 'Card'));
        if (!card || card.offsetParent === null) return;
        const panel = card.closest('.topic-panel') || card;
        panel.style.setProperty('--lvl', info.color);
        if (panel !== card) {
            restartClass(panel, ['levelup'], 'levelup');
            setTimeout(() => panel.classList.remove('levelup'), 1500);
        }
        const label = document.getElementById(dId(prefix, 'Label'));
        if (label) restartClass(label, ['diff-label-pop'], 'diff-label-pop');
        const bar = card.querySelector('.diff-bar');
        if (bar) {
            for (let i = 0; i < 2; i++) {
                const ring = document.createElement('div');
                ring.className = 'diff-ring';
                ring.style.left = `${(ROUND_ENDS[info.idx] / FLIGHT_GOAL) * 100}%`;
                ring.style.animationDelay = `${i * 0.18}s`;
                bar.appendChild(ring);
                setTimeout(() => { if (ring.parentNode) ring.parentNode.removeChild(ring); }, 1400);
            }
        }
    });
}

function updateDifficultyHUD() {
    const total = tutorialSession?getTotalCollectedThemes():FlightRing.shown();
    const p = Math.min(100, (total / TOTAL_THEMES) * 100);
    const percent = Math.round(p);
    const info = getDifficultyMultipliers(total);
    // сила свечения плавно растёт вместе с заполнением шкалы (а значит и с каждым уровнем)
    const g = Math.pow(p / 100, 0.85);

    ['', 'menu'].forEach(prefix => {
        const label = document.getElementById(dId(prefix, 'Label'));
        const pct = document.getElementById(dId(prefix, 'Percent'));
        const mask = document.getElementById(dId(prefix, 'Mask'));
        const glow = document.getElementById(dId(prefix, 'Glow'));
        const card = document.getElementById(dId(prefix, 'Card'));
        if (label && label.textContent !== String(info.idx + 1)) label.textContent = info.idx + 1;
        if (pct && pct.textContent !== percent+'%') pct.textContent=percent+'%';
        if (mask) mask.style.width = `${p}%`;
        if (card) {
            if(!prefix&&!tutorialSession){
                const stops=card.querySelectorAll('.diff-stop');
                const legs=SkyFlight.legs();
                for(let i=0;i<stops.length;i++){
                    const leg=i===stops.length-1?3:legs[i];
                    if (stops[i].hidden !== !leg) stops[i].hidden=!leg;
                    if(!leg)continue;
                    const at=SkyFlight.goal(leg);
                    stops[i].style.left=(at*100/FLIGHT_GOAL)+'%';
                    stops[i].classList.toggle('reached',total>=at);
                    const name=(leg===3?'Блиц':'Небо')+' · '+at;
                    if (stops[i].getAttribute('aria-label')!==name) stops[i].setAttribute('aria-label',name);
                }
            }
            card.style.setProperty('--lvl', info.color);
            card.style.setProperty('--tour-ink', CATEGORIES.question.color);
            card.querySelectorAll('.diff-tick').forEach(t => t.classList.toggle('lit', info.idx >= parseInt(t.dataset.k, 10)));
        }
        if (glow) {
            glow.style.left = `${p}%`;
            glow.style.width = `min(46px, ${p}%)`;
            const intensity = (0.16 + 0.32 * g).toFixed(2);
            glow.style.opacity = p < 1 ? '0' : prefix ? intensity : `calc(${intensity} * var(--energy, 0))`;
            glow.style.setProperty('--glow-color', info.color);
            glow.style.setProperty('--glow-dur', `${(2.6 - 1.8 * g).toFixed(2)}s`);
            glow.style.boxShadow = `0 0 ${(3 + 15 * g).toFixed(1)}px ${(0.5 + 3 * g).toFixed(1)}px color-mix(in srgb,${info.color} ${Math.round(45+50*g)}%,transparent)`;
        }
    });

    if (lastKnownDiffIdx < 0) {
        lastKnownDiffIdx = info.idx;
    } else if (info.idx !== lastKnownDiffIdx) {
        const wentUp = info.idx > lastKnownDiffIdx;
        lastKnownDiffIdx = info.idx;
        if (wentUp && gameActive) triggerDiffLevelUp(info);
    }
}

function spawnCollectionStarBurst(x, y, color) {
    particles.push({
        x: x, y: y, vx: 0, vy: 0, radius: 6, grow: 2.4, color: color, alpha: 0.9, decay: 0.055, isRing: true
    });

    const count = 10;
    for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 / count) * i + (Math.random() - 0.5) * 0.35;
        const speed = 2.0 + Math.random() * 2.8;
        const isWhiteCore = (i % 3 === 0);
        particles.push({
            x: x, y: y,
            vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
            color: isWhiteCore ? '#FFFFFF' : color,
            alpha: 1.0, size: 3.5 + Math.random() * 2.6, decay: 0.030 + Math.random() * 0.015, isStar: true
        });
    }

    for (let j = 0; j < 4; j++) {
        const spAngle = Math.random() * Math.PI * 2;
        const spSpeed = 0.8 + Math.random() * 1.4;
        particles.push({
            x: x, y: y,
            vx: Math.cos(spAngle) * spSpeed, vy: Math.sin(spAngle) * spSpeed,
            color: '#FFFFFF', alpha: 0.95, size: 2.2, decay: 0.04, isWisp: true
        });
    }
}

// ===== Раскладка подсказок =====
// Только один подбор может дать пару «предмет + эффект». Остальные
// подписи занимают свои места до исчезновения, даже если сова рядом.
function layoutHintTag(tag, sx, sy, pair) {
    const z=uiFx(), gap=4*z, frame=container.getBoundingClientRect();
    const scale=viewScale*WORLD_K*camZoom;
    const group=pair || [];
    group.unshift(tag);
    const w=Math.max(...group.map(el=>el.offsetWidth*z));
    const heights=group.map(el=>el.offsetHeight*z);
    const h=heights.reduce((sum,value)=>sum+value+gap,-gap);
    const topHud=document.getElementById('topHud'), bottomHud=document.getElementById('bottomHud');
    const minY=topHud.offsetHeight ? topHud.getBoundingClientRect().bottom-frame.top+6 : 8;
    const maxY=(bottomHud.offsetHeight ? bottomHud.getBoundingClientRect().top-frame.top-6 : frame.height-8)-h;
    const maxX=frame.width-w-8;
    const blocked=[];
    for(const el of document.querySelectorAll('#buffBar .buff-tag, #hudFxLayer .fly-label-tag, #skyClock:not([hidden])')){
        if(group.includes(el))continue;
        if(el.classList.contains('fly-label-tag')){
            // Резервируем также путь короткого всплытия при исчезновении.
            const x=parseFloat(el.style.left),y=parseFloat(el.style.top);
            blocked.push({left:x,right:x+el.offsetWidth*z,top:y-12*z,bottom:y+el.offsetHeight*z});
        }else{
            const r=el.getBoundingClientRect();
            if(r.width)blocked.push({left:r.left-frame.left,right:r.right-frame.left,top:r.top-frame.top,bottom:r.bottom-frame.top});
        }
    }
    const distance=26*scale+6*z;
    const above=sy-distance*2.2-h;
    const x0=above<minY ? sx+distance : sx-w/2;
    const y0=above<minY ? sy-h/2 : above;
    // Пока подпись видна, сова может несколько раз взмахнуть. Оставляем
    // свободным путь её головы, в том числе при уменьшении камеры.
    const owlX=(width*.5+(owl.x-width*.5)*camZoom)*viewScale*WORLD_K;
    const xs=[x0,sx+distance,owlX+distance,owlX-distance-w], ys=[y0];
    for(const r of blocked){
        xs.push(r.right+gap,r.left-gap-w);
        ys.push(r.top-gap-h-6*z,r.bottom+gap);
    }
    let best=Infinity,left=8,top=minY;
    for(const x of xs)for(const y of ys){
        const l=Math.max(8,Math.min(x,maxX)), t=Math.max(minY,Math.min(y,maxY));
        const hits=blocked.filter(r=>l<r.right+gap && l+w>r.left-gap && t<r.bottom+gap && t+h+6*z>r.top-gap).length;
        const coversPickup=l<sx+distance && l+w>sx-distance && t<sy+distance && t+h>sy-distance;
        const crossesOwl=l<owlX+distance-.01 && l+w>owlX-distance+.01;
        const cost=hits*10000+(coversPickup?1000:0)+(crossesOwl?800:0)+Math.abs(t-y0)+1.4*Math.abs(l-x0);
        if(cost<best){best=cost;left=l;top=t;}
    }
    for(const [index,el] of group.entries()){
        el.style.left=left+'px';
        el.style.top=top+'px';
        top+=heights[index]+gap;
    }
}

// «Щит 10с», «Макс. силы 10с»: первая буква заглавная, остальные строчные
function sentenceCase(s) {
    s = String(s == null ? '' : s).toLowerCase();
    const i = s.search(/[a-zа-яё]/i);
    return i < 0 ? s : s.slice(0, i) + s[i].toUpperCase() + s.slice(i + 1);
}
// таймеры эффектов двумя цифрами: 20, 19 … 02, 01; цифры при смене «сползают» вниз, новые приезжают сверху
function buffSplit(t) {
    const m = /^(.*?)[:\s]\s*(\d+)\s*с$/i.exec(String(t || ''));
    if (!m) return null;
    const sec = +m[2];
    return { label: m[1].trim(), time: String(sec).padStart(2, '0') };   // 20, 19 … 02, 01
}
function buffTxtHtml(text) {
    const sp = buffSplit(text);
    if (!sp) return /^[+−]\d+(?:,\d+)? (?:жизн[ьи]|сил)|^\+\d+% сил/.test(text) ? text : sentenceCase(text);
    return `<span class="bt-l">${sentenceCase(sp.label)}</span><span class="bt-t" data-v="${sp.time}">${sp.time.split('').map(c => `<span class="bt-c"><b>${c}</b></span>`).join('')}</span><span class="bt-s">с</span>`;
}
function buffTxtSet(el, text) {
    if (!el) return;
    const sp = buffSplit(text);
    if (!sp) { const t = sentenceCase(text); if (el.textContent !== t) el.textContent = t; return; }
    let lab = el.querySelector('.bt-l'), tm = el.querySelector('.bt-t');
    if (!lab || !tm) { el.innerHTML = buffTxtHtml(text); return; }
    const L = sentenceCase(sp.label); if (lab.textContent !== L) lab.textContent = L;
    if (tm.dataset.v === sp.time) return;
    tm.dataset.v = sp.time;
    const cells = [...tm.children];
    if (goalMotion.matches || cells.length !== sp.time.length || el.closest('.buff-tag')?.__arrival) { tm.innerHTML = sp.time.split('').map(c => `<span class="bt-c"><b>${c}</b></span>`).join(''); return; }
    sp.time.split('').forEach((c, i) => {
        const cell = cells[i], cur = cell.querySelector('b:not(.out)');
        if (cur && cur.textContent === c) return;
        cell.querySelector('b.out')?.remove();
        const nb = document.createElement('b'); nb.textContent = c; nb.className = 'in';
        if (cur) { cur.className = 'out'; setTimeout(() => { try { cur.remove(); } catch (e) {} }, 300); }
        cell.appendChild(nb);
    });
}
(function () {
    const st = document.createElement('style');
    st.textContent = '.buff-txt:has(.bt-t),.fly-label-tag span:has(>.bt-t){display:inline-flex!important;align-items:center;line-height:1;font-weight:900!important}'
        + '.bt-l{margin-right:.32em;font-weight:900}'
        + '.bt-t{display:inline-flex;align-items:center;justify-content:center;min-width:1.38em}'
        + '.bt-c{position:relative;display:inline-block;clip-path:inset(0 -.3em);text-align:center;height:1.15em;line-height:1.15em;font-weight:900}'
        + '.bt-c>b{display:block;font-weight:900}'
        + '.bt-s{font-weight:900;margin-left:.05em}'
        + '.bt-c>b.in{animation:btIn .26s cubic-bezier(.2,.8,.3,1)}'
        + '.bt-c>b.out{position:absolute;right:0;top:0;animation:btOut .26s ease-in forwards}'
        + '@keyframes btIn{from{transform:translateY(-100%);opacity:0}to{transform:none;opacity:1}}'
        + '@keyframes btOut{from{transform:none;opacity:1}to{transform:translateY(100%);opacity:0}}';
    document.head.appendChild(st);
})();
function findArrivalTarget(targetType) {
    let targetElem = null;
    let isThemeBadge = false;

    // Шарик летит ровно в иконку: значок темы — в кольцо, силы/перо — в значок пера, жизнь — в то сердечко, которое наполняется,
    // кристалл — к значку рядом со счётчиком.
    if (targetType === 'stamina') {
        targetElem = document.getElementById('staminaIcon') || document.getElementById('staminaBadge');
    } else if (targetType === 'heart') {
        const cont = document.getElementById('livesContainer');
        if (cont && cont.classList.contains('lives-compact')) targetElem = cont.querySelector('.lives-compact-heart') || cont;
        else if (cont && cont.children.length) {
            const hi = Math.max(0, Math.min(cont.children.length - 1, Math.ceil(lives - 0.001) - 1));   // 3-я жизнь → 3-е сердце, 6-я → 6-е
            targetElem = cont.children[hi];
        } else targetElem = cont;
    } else if (targetType === 'attempts') {
        targetElem = document.getElementById('attemptsVal');
    } else if (targetType === 'question') {
        targetElem = document.getElementById('flightTopicIcon');
        isThemeBadge = true;
    } else if (THEME_KEYS_ALL.includes(targetType)) {
        targetElem = document.getElementById(`icon_${targetType}`);
        isThemeBadge = true;
    }

    return { targetElem, isThemeBadge };
}
function flyCrystalShards(x,y) {
    const icon=document.getElementById('icon_relic');
    if(!icon || goalMotion.matches) return;
    const c=document.createElement('canvas'), g=c.getContext('2d');
    const box=container.getBoundingClientRect(), dpr=Math.min(devicePixelRatio,2);
    if(!g || !box.width || !box.height) return;
    c.width=Math.ceil(box.width*dpr);c.height=Math.ceil(box.height*dpr);
    c.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
    g.scale(dpr,dpr);
    c.style.zIndex='36';
    container.appendChild(c);
    const start=performance.now(), scale=uiFx();
    // Размах, высота броска, момент поворота, время прилёта, размер и цвет.
    const pieces=[
        [-124,-38,.41,860,1.08,'#76faff'],[-58,-104,.32,935,.9,'#b598ff'],
        [68,-86,.36,890,1.12,'#d9ffff'],[164,-23,.49,820,.85,'#78bbff'],
        [103,45,.38,765,1.04,'#d6aeff'],[12,75,.29,685,.86,'#80efff'],
        [-79,49,.46,730,.98,'#a4beff']
    ];
    const arrivals=pieces.map(piece=>piece[3]).sort((a,b)=>a-b);
    const flight=collected;
    let cancelled=false;
    const active=()=>!cancelled&&gameActive&&collected===flight&&!flightHeld&&!waitingFirstTap&&!deathFreeze&&
        !document.hidden&&!window.FlightQuiz?.frozen&&!goalMotion.matches;
    // Предсказуемые прилёты. Запрашиваем отдачу чуть раньше касания счётчика.
    const lead=12;
    let arrived=0,nextTone=0,pulsed=0,nextPulse=0;
    function flash(cx,cy,r,alpha){
        const halo=g.createRadialGradient(cx,cy,0,cx,cy,r);
        halo.addColorStop(0,'#fff');halo.addColorStop(.28,'#b4ffffcc');halo.addColorStop(1,'#699aff00');
        g.globalAlpha=alpha;g.fillStyle=halo;g.fillRect(cx-r,cy-r,2*r,2*r);
        g.save();g.translate(cx,cy);g.scale(r*.83,r);g.fillStyle='white';g.fill(crystalGlint);g.restore();
    }
    function tick(now){
        const ms=Math.max(0,now-start);
        cancelled=!c.isConnected || !active() || !icon.getClientRects().length;
        if(ms>=1040 || cancelled){
            c.remove();return;
        }
        // Планируем только ближайшие импульсы. После пропуска кадра не выдаём их пачкой.
        const live=Math.max(ms,performance.now()-start);
        while(pulsed<arrivals.length && ms+40>=arrivals[pulsed]){
            const at=Math.max(live,nextPulse,arrivals[pulsed]-lead);
            Haptics.schedule(6+pulsed,at-live,active);
            nextPulse=at+18;
            pulsed++;
        }
        while(arrived<arrivals.length && ms>=arrivals[arrived]){
            if(!arrived)triggerBadgeAnimation('relic');
            const at=Math.max(ms,nextTone);
            AudioFX.playCrystalChime(arrived,(at-ms)/1000);
            nextTone=at+18;
            arrived++;
        }
        // Иконка пульсирует, а при повороте размер слоя меняется и после старта.
        const rect=icon.getBoundingClientRect(), layer=c.getBoundingClientRect();
        if (!layer.width || !layer.height) { c.remove(); return; }
        const tx=(rect.left+rect.width/2-layer.left)*box.width/layer.width;
        const ty=(rect.top+rect.height/2-layer.top)*box.height/layer.height;
        g.clearRect(0,0,box.width,box.height);
        if(ms<125) flash(x,y,(12+ms*.06)*scale,.84*(1-ms/125));
        for(const [dx,dy,turn,duration,size,color] of pieces){
            if(ms>=duration) continue;
            const t=ms/duration;
            const reach=Math.min(box.width-16,Math.max(16,x+dx*scale));
            const lift=Math.max(16-y,Math.min(dy*scale,(ty-y)*.45));
            function point(time){
                // Мягко гасим скорость в конце дуги, сохраняя начальный разлёт.
                if(time>.8) time+=(1-time)*((time-.8)/.2)**2;
                // Горизонтальная скорость плавно меняет знак в крайней точке своей дуги.
                const px=time<turn
                    ? reach+(x-reach)*(1-time/turn)**2
                    : reach+(tx-reach)*((time-turn)/(1-turn))**2;
                const u=Math.max(0,(time-.17)/.83);
                const py=y+(ty-y)*u*u*(2-u)+lift*9.48*time*(1-time)**3;
                return [px,py];
            }
            const [px,py]=point(t), [ax,ay]=point(Math.max(0,t-.005));
            const angle=Math.atan2(py-ay,px-ax);
            g.save();
            g.globalAlpha=Math.min(1,(1-t)*10);
            if(t>.03){
                const [sx,sy]=point(Math.max(0,t-.085)), [mx,my]=point(Math.max(0,t-.0425));
                const tail=g.createLinearGradient(sx,sy,px,py);
                tail.addColorStop(0,color+'00');tail.addColorStop(1,color+'cf');
                const w=2*scale*size, nx=w*Math.sin(angle), ny=-w*Math.cos(angle);
                const cx=2*mx-(sx+px)/2, cy=2*my-(sy+py)/2;
                g.fillStyle=tail;g.beginPath();g.moveTo(sx,sy);
                g.quadraticCurveTo(cx,cy,px+nx,py+ny);g.lineTo(px-nx,py-ny);
                g.quadraticCurveTo(cx,cy,sx,sy);g.fill();
            }
            g.translate(px,py);g.rotate(angle);
            const r=(1-.48*t*t)*size*scale*Math.min(1,(1-t)*12);
            g.scale(r,r);
            g.shadowColor=color;g.shadowBlur=8;g.fillStyle=color;
            g.beginPath();g.moveTo(8,0);g.lineTo(-2,-4);g.lineTo(-6,0);g.lineTo(-1,4);g.fill();
            g.shadowBlur=0;g.fillStyle='#fff';g.globalAlpha*=.72+.28*Math.sin(t*15+dx);
            g.beginPath();g.moveTo(8,0);g.lineTo(-2,-4);g.lineTo(-6,0);g.fill();
            g.restore();
        }
        if(ms>650) flash(tx,ty,9*scale,.36*Math.sin(Math.PI*(ms-650)/390));
        requestAnimationFrame(tick);
    }
    tick(start);
}

function spawnFlyingArrivalFX(startX, startY, targetType, textLabel, color, faIcon, pair, mealName) {
    if (!fxLayer) return;
    if (tutorialSession && targetType === 'question') targetType = 'other';
    // координаты мира → экран: учитываем увеличение мира и приближение камеры, иначе подсказка и шарик появляются левее и выше нужного места
    {
        const SK = viewScale * (typeof WORLD_K === 'number' ? WORLD_K : 1), cz = (typeof camZoom === 'number') ? camZoom : 1;
        startX = ((startX - width / 2) * cz + width / 2) * SK;
        startY = ((startY - height / 2) * cz + height / 2) * SK;
    }

    if(targetType==='relic') return flyCrystalShards(startX,startY);

    // цель шарика меряем В САМОМ НАЧАЛЕ, до того как добавим подсказку: тогда браузеру не приходится пересчитывать вёрстку лишний раз
    let preTarget = null;
    if (targetType && targetType !== 'other') {
        preTarget = findArrivalTarget(targetType);
        if (preTarget.targetElem) { preTarget.targetRect = preTarget.targetElem.getBoundingClientRect(); preTarget.containerRect = container.getBoundingClientRect(); }
    }
    let iconHtml = `<i class="fa-solid ${faIcon} text-[10px]" style="color:${color}"></i>`;
    if (faIcon?.startsWith('meal-')) iconHtml = routeFood.svg(faIcon,14);
    else if (faIcon === 'svg-compress') {
        iconHtml = `<svg class="w-3 h-3 inline-block shrink-0" viewBox="0 0 24 24" fill=\"none\" stroke=\"${color}\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 2v7.5m-4-3.5L12 9.5l4-3.5M12 22v-7.5m-4 3.5L12 14.5l4 3.5\"/></svg>`;
    } else if (faIcon === 'svg-crystal') {
        iconHtml = `<svg class="w-3 h-3 inline-block shrink-0" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="${color}" opacity="0.35"/><circle cx="12" cy="12" r="7" fill="${color}"/><circle cx="10" cy="10" r="2.6" fill="#FFE4E6"/></svg>`;
    } else if (faIcon === 'svg-infinite-feather') {
        iconHtml = infiniteFeatherIcon();
    }

    if (textLabel) {
        const coin=faIcon==='fa-coins' && targetType==='other';
        const tag = document.createElement('div');
        tag.className = 'fly-label-tag text-[10px] font-black py-0.5 rounded-xl shadow-lg flex items-center border';
        if (coin) tag.classList.add('coin-pickup');
        tag.style.padding = '3px 6px 3px 6px';
        tag.style.gap = '3px';
        tag.style.backgroundColor = 'rgba(20, 3, 38, 0.95)';
        tag.style.color = color;
        tag.style.border = `1.5px solid ${color}`;
        tag.style.boxShadow = `0 0 12px ${color}88`;
        tag.innerHTML = `<span style="display:inline-flex;min-width:11px;height:14px;justify-content:center;align-items:center;flex-shrink:0">${iconHtml}</span><span style="font-weight:900!important;">${coin || THEME_KEYS_ALL.includes(targetType) ? textLabel : buffTxtHtml(textLabel)}</span>`; // иконки одной ширины — текст подсказок ровно по левому краю
        fxLayer.appendChild(tag);
        tag.style.justifyContent = 'flex-start';
        tag.style.textAlign = 'left';
        const bKey = buffKeyForLabel(textLabel);
        if (bKey) tag.dataset.key = bKey;   // улетающая подсказка в том же стиле, что и её таймер (вода, огонь)
        const timerEl0 = bKey && document.querySelector(`#buffBar [data-key="${bKey}"]:not([data-leaving])`);
        const refreshing = !!(bKey && ((buffRefreshed[bKey] && performance.now() < buffRefreshed[bKey]) || (timerEl0 && timerEl0.style.opacity !== '0' && !timerEl0.dataset.leaving)));
        if (mealName) {
            const label=tag.lastElementChild;
            const name=document.createElement('span'),value=document.createElement('span');
            name.textContent=mealName;value.append(...label.childNodes);
            label.replaceChildren(name,value);
            tag.classList.add('meal-arrival');
            const from=name.offsetWidth, to=value.offsetWidth;
            label.style.setProperty('--meal-from',from+'px');
            label.style.setProperty('--meal-to',to+'px');
        } else if (!bKey) tag.style.animationDuration='0.9s';
        layoutHintTag(tag, startX, startY, pair);
        if(mealName)tag.classList.add('meal-sized');

        if (bKey && refreshing) {   // таймер уже есть: он просто обновляется (и вздрагивает), а подсказка показывается и тает на месте, никуда не улетая
            delete buffRefreshed[bKey]; delete buffRefreshed[bKey + ':p'];
            try { pulseBuff(bKey); } catch (e) {}
        } else if (bKey) sendTagToTimer(tag, bKey);
        setTimeout(() => {
            if (!tag.__toTimer && tag.parentNode) tag.parentNode.removeChild(tag);
        }, mealName ? 1320 : bKey ? 880 : 940);
    }

    if (targetType === 'other' || !targetType || targetType==='question'&&goalMotion.matches) return;

    const { targetElem, isThemeBadge } = preTarget || { targetElem: null, isThemeBadge: false };
    if (!targetElem) return;
    const hudG = hudGroup(targetType);
    hudPending[hudG] = (hudPending[hudG] || 0) + 1;

    const { targetRect, containerRect } = preTarget;

    const endX = targetRect.left - containerRect.left + targetRect.width / 2;
    const endY = targetRect.top - containerRect.top + targetRect.height / 2;

    const orb = document.createElement('div');
    orb.className = 'flying-orb';
    orb.style.width = '20px';
    orb.style.height = '20px';
    orb.style.left = `${startX - 10}px`;
    orb.style.top = `${startY - 10}px`;
    orb.style.backgroundColor = 'rgba(29, 9, 54, 0.95)';
    orb.style.border = `2px solid ${color}`;
    orb.style.boxShadow = `0 0 10px ${color}`;
    
    if (faIcon?.startsWith('meal-')) orb.innerHTML = routeFood.svg(faIcon,13);
    else if (faIcon === 'svg-compress') {
        orb.innerHTML = `<svg class="w-2.5 h-2.5 inline-block shrink-0" viewBox="0 0 24 24" fill=\"none\" stroke=\"${color}\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 2v7.5m-4-3.5L12 9.5l4-3.5M12 22v-7.5m-4 3.5L12 14.5l4 3.5\"/></svg>`;
    } else if (faIcon === 'svg-crystal') {
        orb.innerHTML = `<svg class="w-2.5 h-2.5 inline-block shrink-0" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="${color}" opacity="0.35"/><circle cx="12" cy="12" r="7" fill="${color}"/><circle cx="10" cy="10" r="2.6" fill="#FFE4E6"/></svg>`;
    } else if (faIcon === 'svg-infinite-feather') {
        orb.innerHTML = infiniteFeatherIcon(14);
    } else {
        orb.innerHTML = `<i class="fa-solid ${faIcon} text-[9px]" style="color:${color}"></i>`;
    }
    
    fxLayer.appendChild(orb);

    // полёт — через transform, и каждый кадр шарик целится в ТЕКУЩУЮ позицию иконки (она может сдвигаться или пульсировать),
    // поэтому прилетает точно в иконку. Смещение переводим в систему самого шарика (его масштаб scale: --ui-zoom).
    const orbZ = uiFx();   // шарик масштабирован тем же множителем (scale: var(--fx)) — без запроса стилей у браузера
    orb.style.transition = 'none';   // полёт ведём сами по кадрам — без CSS-перехода
    const flyT0 = performance.now(), FLY_MS = 480;   // полёт заканчивается чуть раньше момента прилёта (500 мс), когда обновляется панель
    let flyStop = false;
    const flyEase = (t) => 1 - Math.pow(1 - t, 3);
    let flyDX = 0, flyDY = 0, ex = endX, ey = endY, flyMeasT = flyT0, flyLate = false;
    const flyTick = (now) => {
        if (flyStop) return;   // после прилёта положение больше не меняем: панель обновляется и иконки сдвигаются, шарик не должен за ними «уезжать»
        const t = Math.min(1, (now - flyT0) / FLY_MS);
        // положение иконки перемеряем раз в 120 мс и ещё раз перед самым прилётом (а не каждый кадр): замер заставляет браузер пересчитывать всю вёрстку — от этого были подёргивания
        if (now - flyMeasT > 120 || (t > 0.8 && !flyLate)) {
            flyMeasT = now; if (t > 0.8) flyLate = true;
            const tr = targetElem.getBoundingClientRect(), cr = container.getBoundingClientRect();
            ex = tr.left - cr.left + tr.width / 2; ey = tr.top - cr.top + tr.height / 2;
        }
        const k = flyEase(t);
        flyDX = ((startX + (ex - startX) * k) - startX) / orbZ;
        flyDY = ((startY + (ey - startY) * k) - startY) / orbZ;
        orb.style.transform = `translate(${flyDX}px, ${flyDY}px) scale(0.8)`;
        if (t < 1 && orb.parentNode) requestAnimationFrame(flyTick);
    };
    requestAnimationFrame(flyTick);

    setTimeout(() => {
        flyStop = true;
        // долетев, шарик не исчезает рывком: плавно растворяется и «уходит» внутрь иконки (на месте прилёта)
        orb.style.transition = 'opacity 0.26s ease-in, transform 0.26s cubic-bezier(0.55, 0, 0.9, 0.4)';   // впитывается: быстро сжимается в центр иконки и гаснет
        orb.style.opacity = '0';
        orb.style.transform = `translate(${flyDX}px, ${flyDY}px) scale(0.05)`;
        setTimeout(() => { if (orb.parentNode) orb.parentNode.removeChild(orb); }, 380);
        hudPending[hudG] = Math.max(0, hudPending[hudG] - 1);
        flushHud(); // цифра на плашке меняется в момент прилёта
        
        if (targetType === 'attempts') {
            // попытка долетела: цифра обновляется и «подпрыгивает»
            updateAttemptsHUD();
            restartClass(targetElem, ['attempt-pop'], 'attempt-pop');
        } else if (isThemeBadge) {
            triggerBadgeAnimation(targetType);
        } else {
            triggerTopHUDPop(targetType);
        }
        
        for (let i = 0; i < 5; i++) {
            particles.push({
                x: endX / viewScale, y: endY / viewScale,
                vx: (Math.random() - 0.5) * 2.5, vy: (Math.random() - 0.5) * 2.5,
                color: color, alpha: 0.9, size: Math.random() * 2 + 1
            });
        }
    }, 500);
}

function triggerTopHUDPop(type) {
    let elem = null;
    let animClass = '';
    let iconElem = null;

    if (type === 'stamina') {
        elem = document.getElementById('staminaBadge');
        animClass = 'hud-pop-stamina';
        iconElem = document.getElementById('staminaIcon');
    } else if (type === 'heart') {
        elem = document.getElementById('livesContainer');
        animClass = 'hud-pop-heart';
    }

    if (elem) {
        restartClass(elem, ['hud-pop-stamina', 'hud-pop-heart'], animClass);
        setTimeout(() => { elem.classList.remove(animClass); }, 480);
    }

    if (iconElem) {
        iconElem.style.transform = 'scale(1.4) rotate(15deg)';
        setTimeout(() => { iconElem.style.transform = 'scale(1) rotate(0deg)'; }, 300);
    }
}

// Раскалывающееся сердечко: вспыхивает, трескается по зигзагу, половинки разлетаются, кувыркаются вниз и тают; мелкие осколки сыплются следом
function spawnHeartBreak(slot, glyphPx) {
    try {
        if (!fxLayer || !slot) return;
        const sr = slot.getBoundingClientRect(), cr = container.getBoundingClientRect();
        if (!sr.width) return;
        const k = sr.width / 14;                        // масштаб панели на компьютере
        const size = glyphPx * k;
        const cx = sr.left - cr.left + sr.width / 2, cy = sr.top - cr.top + sr.height / 2;
        const wrap = document.createElement('div');
        wrap.style.cssText = `position:absolute;left:${cx}px;top:${cy}px;width:0;height:0;z-index:70;pointer-events:none;`;
        const half = (clip, dir) => {
            const h = document.createElement('i');
            h.className = 'fa-solid fa-heart';
            h.style.cssText = `position:absolute;left:${-size * 0.55}px;top:${-size / 2}px;font-size:${size}px;line-height:1;color:#EF4444;` +
                `text-shadow:0 0 ${4 * k}px rgba(239,68,68,0.9);clip-path:${clip};will-change:transform,opacity;`;
            wrap.appendChild(h);
            const sx = dir * 5 * k, fall = 46 * k;
            h.animate([
                { transform: 'translate(0,0) rotate(0deg)', opacity: 1, filter: 'brightness(1)' },
                { transform: 'translate(0,0) rotate(0deg)', opacity: 1, filter: 'brightness(2.2)', offset: 0.1 },
                { transform: `translate(${sx}px,${-3 * k}px) rotate(${dir * 16}deg)`, opacity: 1, filter: 'brightness(1)', offset: 0.28 },
                { transform: `translate(${sx * 2.2}px,${fall}px) rotate(${dir * 55}deg)`, opacity: 0 }
            ], { duration: 950, easing: 'cubic-bezier(0.45, 0, 0.75, 0.6)', fill: 'forwards' });
        };
        half('polygon(0 0, 52% 0, 44% 30%, 57% 50%, 44% 72%, 50% 100%, 0 100%)', -1);
        half('polygon(52% 0, 100% 0, 100% 100%, 50% 100%, 44% 72%, 57% 50%, 44% 30%)', 1);
        for (let s = 0; s < 6; s++) {                    // осколки
            const d = document.createElement('div');
            const ps = (1.6 + Math.random() * 1.6) * k;
            d.style.cssText = `position:absolute;left:${-ps / 2}px;top:${-ps / 2}px;width:${ps}px;height:${ps}px;background:#F87171;border-radius:1px;box-shadow:0 0 ${3 * k}px rgba(239,68,68,0.8);`;
            wrap.appendChild(d);
            const ang = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, sp = (6 + Math.random() * 8) * k;
            d.animate([
                { transform: 'translate(0,0) rotate(0deg)', opacity: 0 },
                { transform: 'translate(0,0) rotate(0deg)', opacity: 1, offset: 0.12 },
                { transform: `translate(${Math.cos(ang) * sp}px,${Math.sin(ang) * sp}px) rotate(90deg)`, opacity: 1, offset: 0.35 },
                { transform: `translate(${Math.cos(ang) * sp * 1.6}px,${Math.sin(ang) * sp + 40 * k}px) rotate(260deg)`, opacity: 0 }
            ], { duration: 900 + Math.random() * 200, easing: 'cubic-bezier(0.4, 0, 0.8, 0.6)', fill: 'forwards' });
        }
        fxLayer.appendChild(wrap);
        setTimeout(() => { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); }, 1250);
    } catch (e) {}
}

// Левый блок HUD (сердца, сила, вопросы) не должен доходить до кнопок справа: если не помещается
// (6 сердец, трёхзначный счёт) — всё в нём пропорционально уменьшается через --hk, высота плашек та же.
let _hudFitKey = '';
// Вертикальный отступ равен промежутку между жизнями и силой.
// Читаем раскладку, чтобы подпрыгивание одной из плашек не сдвигало таймеры.
// У верхнего края приглушаем только плашки над совой. Размеры берём
// из расчёта HUD, чтобы не измерять вёрстку на каждом кадре.
function clearOwlView(){
    const active=gameActive&&!tutorialSession&&!flightHeld&&!waitingFirstTap;
    const edge=(hudBoundsCache?.top||74)+owl.radius+19;
    const near=active&&owl.y<edge;
    const tags=active&&owl.y<edge+30*Math.max(1,document.getElementById('buffBar').childElementCount);
    container.classList.toggle('owl-near-hearts',near);
    container.classList.toggle('owl-near-timers',tags);
}
function positionHudTimers(hud, bounds) {
    const stats = document.getElementById('topHudStats');
    const row = hud.getBoundingClientRect();
    if (!row.height) return;
    // Safari может изменить масштаб без изменения offsetWidth. Берём реальные
    // края групп, включая зеркальный режим, без повторного умножения на zoom.
    const hearts = document.getElementById('livesContainer').getBoundingClientRect();
    const feather = document.getElementById('staminaBadge').getBoundingClientRect();
    const spacing = Math.max(hearts.left - feather.right, feather.left - hearts.right);
    const gap = spacing > 4 && spacing < 16 ? spacing : 6 * uiFx();
    const top = Math.ceil(Math.max(row.bottom, stats.getBoundingClientRect().bottom, hearts.bottom, feather.bottom) - bounds.top + gap);
    document.getElementById('buffBar').style.top = top + 'px';
    document.getElementById('skyClock').style.top = (scaleFlightHud ? top : top / uiFx()) + 'px';
}
// таймеры эффектов — ровно по краю верхней панели со своей стороны (по левому краю жизней или по правому краю кнопок)
function alignBuffBar() {
    try {
        const bb = document.getElementById('buffBar'), hud = document.getElementById('topHud');
        if (!bb || !hud || !hud.offsetWidth) return;
        const left = document.documentElement.classList.contains('hud-ll');
        const kids = [...hud.children].filter(e => e.offsetWidth);
        if (!kids.length) return;
        // край панели жизней/кнопок берём на экране (getBoundingClientRect), а отступ таймеров подбираем так,
        // чтобы край самих таймеров совпал с ним. Замеры только по экрану: без offset*, zoom и transform (на iPhone они расходятся)
        const prop = left ? 'left' : 'right', other = left ? 'right' : 'left';
        const edges = kids.map(e => e.getBoundingClientRect());
        const hudEdge = left ? Math.min(...edges.map(r => r.left)) : Math.max(...edges.map(r => r.right));
        const barEdge = () => { const r = bb.getBoundingClientRect(); return left ? r.left : r.right; };
        // При повторном подлёте сохраняем отступ, если физические края совпадают.
        const aligned = bb.style.getPropertyPriority(prop) === 'important' && !bb.style[other] &&
            Math.abs(barEdge() - hudEdge) < .3;
        positionHudTimers(hud, container.getBoundingClientRect());
        if (aligned) return;
        const gap = () => (left ? 1 : -1) * (barEdge() - hudEdge);   // 0 — края совпали
        const put = (v) => bb.style.setProperty(prop, Math.max(-40, v).toFixed(2) + 'px', 'important');
        const trSave = bb.style.transition; bb.style.transition = 'none';   // без анимации: иначе замер идёт по старому месту, а панель «едет»
        bb.style.removeProperty(other);
        let x = parseFloat(getComputedStyle(bb)[prop]); if (!isFinite(x)) x = 0;
        for (let i = 0; i < 3; i++) {                 // два-три шага секущей: подходит для любого масштаба экрана
            put(x); const g0 = gap(); if (Math.abs(g0) < 0.3) break;
            put(x + 20); const g1 = gap();
            const s = (g1 - g0) / 20; if (!isFinite(s) || Math.abs(s) < 1e-3) break;
            x = x - g0 / s;
        }
        put(x);
        void bb.offsetWidth; bb.style.transition = trSave;
    } catch (e) {}
}
window.addEventListener('resize', () => setTimeout(alignBuffBar, 60));
function fitTopHud() {
    const hud = document.getElementById('topHud'); if (!hud) return;
    const left = hud.firstElementChild, right = hud.lastElementChild; if (!left || !right || left === right) return;
    if (!left.offsetWidth) return;
    const key = [hud.offsetWidth, uiFx(), document.documentElement.style.getPropertyValue('--tb'), document.documentElement.style.getPropertyValue('--stam-k')].join('|') + '|' + Math.ceil(maxLives) + '|' + hud.classList.contains('hud-swap');
    if (key === _hudFitKey) return;
    let k = 1; hud.style.setProperty('--hk', '1');
    // меряем в координатах самой панели (offset*): у панели свой zoom, getBoundingClientRect тут врёт
    const gap = () => Math.max(right.offsetLeft - (left.offsetLeft + left.offsetWidth), left.offsetLeft - (right.offsetLeft + right.offsetWidth));   // зазор между группами (панель может быть зеркальной)
    for (let i = 0; i < 12 && gap() < 8; i++) {
        k = Math.max(0.7, k - 0.03); hud.style.setProperty('--hk', k.toFixed(2));
        if (k <= 0.7) break;
    }
    _hudFitKey = key;
    alignBuffBar();
}
(function () {
    const hud = document.getElementById('topHud'); if (!hud || typeof ResizeObserver === 'undefined') return;
    let raf = 0;
    const run = () => {
        if (!raf) raf = requestAnimationFrame(() => {
            raf = 0;
            const key = _hudFitKey;
            fitTopHud();
            if (key === _hudFitKey) alignBuffBar();
        });
    };
    window.visualViewport?.addEventListener('resize',run);
    window.addEventListener('pageshow',run);
    const ro = new ResizeObserver(run); ro.observe(hud); hud.querySelectorAll('#topHudStats,#livesContainer,#staminaBadge').forEach(e => ro.observe(e));
})();

function renderLivesHUD() {
    const cont = document.getElementById('livesContainer');
    if (!cont) return;
    // 5 жизней — рамка мягко светится красным; 1–1.5 жизни — рамка медленно мигает
    cont.classList.toggle('lives-max', lives >= maxLives);
    cont.classList.toggle('lives-danger', lives > 0 && lives <= 1.5);
    // 6 сердец (только из рулетки): ряд остаётся сердечками, но чуть плотнее — класс lives-six
    cont.classList.toggle('lives-six', maxLives >= 6);
    cont.classList.remove('lives-compact');
    // жизнь потеряна: сердечко (целое или половинка) раскалывается и падает вниз
    {
        const prev = window.__livesShown;
        if (typeof prev === 'number' && lives < prev - 0.01) {
            const kids = [...cont.children];
            // Раскалывается целое сердце, которое перестало быть целым (то, что рядом с половинкой слева).
            // Половинка, которая просто «переехала» левее, не раскалывается; маленькая трескается, только если пропала одна половинка
            const fullLost = [], halfLost = [];
            for (let i = 1; i <= Math.ceil(maxLives); i++) {
                const oR = Math.round((prev - (i - 1)) * 10) / 10, nR = Math.round((lives - (i - 1)) * 10) / 10;
                const fo = oR >= 1 ? 1 : (oR >= 0.5 ? 0.5 : 0), fn = nR >= 1 ? 1 : (nR >= 0.5 ? 0.5 : 0);
                if (fo === 1 && fn < 1) fullLost.push(i - 1);
                else if (fo === 0.5 && fn === 0) halfLost.push(i - 1);
            }
            if (fullLost.length) fullLost.forEach(k => kids[k] && spawnHeartBreak(kids[k], 12));
            else halfLost.forEach(k => kids[k] && spawnHeartBreak(kids[k], 6.5));
        }
        window.__livesShown = lives;
    }
    let html = '';   // собираем строку и вставляем один раз (раньше сердечки вставлялись по одному — страница перестраивалась 5–6 раз)
    for (let i = 1; i <= Math.ceil(maxLives); i++) {
        const rem = Math.round((lives - (i - 1)) * 10) / 10;
        if (rem >= 1.0) {
            html += '<div class="w-3.5 h-3.5 flex items-center justify-center shrink-0"><i class="fa-solid fa-heart text-red-500 text-[12px] filter drop-shadow-[0_0_4px_rgba(239,68,68,0.9)]"></i></div>';
        } else if (rem >= 0.5) {
            // половинка: маленькое красное сердце ровно вдвое меньше целого
            html += '<div class="w-3.5 h-3.5 flex items-center justify-center shrink-0"><i class="fa-solid fa-heart text-red-500 half-heart filter drop-shadow-[0_0_3px_rgba(239,68,68,0.9)]"></i></div>';
        } else {
            html += '<div class="w-3.5 h-3.5 flex items-center justify-center shrink-0"><i class="fa-solid fa-heart text-[12px]" style="color: rgba(196, 167, 255, 0.2)"></i></div>';
        }
    }
    if (cont.innerHTML !== html) cont.innerHTML = html;
}

let shownStamina, shownInfinite;
function staminaHudChanged() {
    return shownStamina !== Math.round(stamina) || shownInfinite !== (infiniteStaminaTime > 0);
}
function renderStaminaHUD() {
    if (!staminaHudChanged()) return;
    const badge = document.getElementById('staminaBadge');
    const icon = document.getElementById('staminaIcon');
    const val = document.getElementById('staminaVal');
    if (!badge || !val || !icon) return;
    const st = Math.round(stamina);
    const infOn = infiniteStaminaTime > 0;
    if (shownStamina !== st) val.textContent = st + '%';
    const band = n => n <= 25 ? 0 : n <= 50 ? 1 : 2;
    const recolor = shownInfinite !== infOn || band(shownStamina) !== band(st);
    shownStamina = st;
    shownInfinite = infOn;
    if (!recolor) return;
    badge.classList.toggle('stamina-max', infOn);

    badge.classList.remove('stamina-critical', 'border-yellow-400', 'border-[#22c55e]/60', 'border-[#00F0FF]/60');
    icon.classList.remove('text-red-400', 'text-yellow-400', 'text-[#22c55e]', 'text-[#00F0FF]', 'animate-bounce');

    if (st <= 25) {
        badge.classList.add('stamina-critical');
        icon.classList.add('text-red-400');
    } else if (st <= 50) {
        badge.classList.add('border-yellow-400');
        icon.classList.add('text-yellow-400');
    } else {
        badge.classList.add('border-[#22c55e]/60');
        icon.classList.add('text-[#22c55e]');
    }
    // во время эффекта волшебного пера само перо в плашке — его салатового цвета; без эффекта — обычные цвета по запасу сил
    icon.style.color = infOn ? '#00F0FF' : '';
    icon.style.filter = infOn ? 'drop-shadow(0 0 4px rgba(0, 240, 255, 0.85))' : '';
}

function updateAttemptsHUD() {
    if(gameActive)window.FlightWallet?.changed();
    else window.FlightWallet?.sync();
    if ((hudPending.attempts || 0) > 0) return; // цифра сменится, когда долетит анимация
    const attVal = document.getElementById('attemptsVal');
    if (attVal) attVal.innerText = String(FlightAttempts.free());
}

function triggerBadgeAnimation(key, isLoss) {
    if(key==='question'&&!isLoss)return FlightRing.pulse();
    const el = document.getElementById(`badge-${key}`);
    const icon = document.getElementById(key==='question'?'flightTopicIcon':`icon_${key}`);
    const col = (CATEGORIES[key] && CATEGORIES[key].color) || '#FE7600';
    if (el) {
        if (isLoss) {
            restartClass(el, ['badge-animate', 'badge-pop', 'badge-loss'], 'badge-loss');
            setTimeout(() => el.classList.remove('badge-loss'), 680);
        } else {
            el.style.setProperty('--pop-col', col);
            restartClass(el, ['badge-animate', 'badge-pop', 'badge-loss'], 'badge-pop');
            setTimeout(() => el.classList.remove('badge-pop'), 480);
        }
    }
    if (icon && !isLoss) {
        // У кристалла свой оптический сдвиг и масштаб по вертикали.
        if(key==='relic'){
            const ease='cubic-bezier(0.34,1.56,0.64,1)';
            icon.animate([
                {scale:'1',rotate:'0deg',easing:ease},
                {scale:'1.4',rotate:'15deg',easing:ease},
                {scale:'1',rotate:'0deg'}
            ],600);
            return;
        }
        // иконка слегка поворачивается и увеличивается, как наверху
        icon.style.transition = 'transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)';
        icon.style.display = 'inline-block';
        icon.style.transform = 'scale(1.4) rotate(15deg)';
        setTimeout(() => { icon.style.transform = 'scale(1) rotate(0deg)'; }, 300);
    }
    if (icon && isLoss && fxLayer && el && el.offsetParent !== null) {
        // копия иконки «отваливается» от плашки и падает вниз
        const cr = container.getBoundingClientRect();
        const ir = icon.getBoundingClientRect();
        const cx = ir.left + ir.width / 2 - cr.left, cy = ir.top + ir.height / 2 - cr.top;
        const fall = document.createElement('i');
        fall.className = `fa-solid ${CATEGORIES[key].faClass} icon-fall`;
        fall.style.cssText += `left:${cx}px;top:${cy}px;color:${col};font-size:15px;filter:drop-shadow(0 0 6px ${col});`;
        fxLayer.appendChild(fall);
        const minus = document.createElement('div');
        minus.className = 'loss-minus';
        minus.textContent = '-1';
        minus.style.left = `${cx}px`; minus.style.top = `${cy - 22}px`;
        fxLayer.appendChild(minus);
        setTimeout(() => { fall.remove(); minus.remove(); }, 1100);
    }
    const menuEl = document.getElementById(`menu-badge-${key}`);
    if (menuEl) {
        restartClass(menuEl, ['badge-animate'], 'badge-animate');
    }
}

function renderCollectionHUD() {
    if (tutorialSession) return;
    const n=FlightRing.shown();
    const counter=document.getElementById('flightCollected');
    if(counter.textContent!==String(n))counter.textContent=n;
    syncFlightGoals();
    FlightRing.paint(1);
    updateDifficultyHUD();
}

function checkVictoryCondition() {
    if (!gameActive) return;
    if (!tutorialSession && !route.pending && flightComplete(collected) && !hasWonGame) {
        return FlightQuiz.finish();
    }
    return false;
}

// Считаем до местной полуночи заново, в том числе после сна телефона.
let menuCountdown;
function syncAttemptCountdown() {
    clearTimeout(menuCountdown);
    const sub = document.getElementById('startBtnSub');
    if (!sub) return;
    if (attempts > 0 || FlightAttempts.occupied().length) {
        sub.textContent = 'ПОПЫТОК: ' + FlightAttempts.free();
        return;
    }
    function tick() {
        if (attempts > 0 || route.pending || FlightAttempts.occupied().length || collected.quiz?.finishing || collected.quiz?.paused) return;
        if (playDay && playDay !== todayKey() && !gameActive) {
            checkDailyReset();
            return;
        }
        const now = new Date();
        const seconds = Math.ceil((new Date(now).setHours(24,0,0,0) - now.getTime()) / 1000);
        const clock = [Math.floor(seconds/3600), Math.floor(seconds/60)%60, seconds%60]
            .map(n => String(n).padStart(2,'0')).join(':');
        sub.textContent = 'ОБНОВЯТСЯ ЧЕРЕЗ ' + clock;
        menuCountdown = setTimeout(tick, 1000 - now.getMilliseconds());
    }
    tick();
}

function updateMenuVisibility() {
    try { rwUpdateUI(); } catch (e) {}
    syncAttemptCountdown();
    try { const sbt = document.getElementById('startBtn'); if (sbt) sbt.classList.toggle('no-attempts', attempts <= 0); } catch (e) {}
    const resetProgressBtn = document.getElementById('resetProgressBtn');
    const startBtnLabel = document.getElementById('startBtnLabel');

    const total = getTotalCollectedThemes();
    const hasProgress = total > 0 || !!collected.rest || isFlightPaused;

    if (startBtnLabel) {
        startBtnLabel.innerText = (attempts <= 0) ? 'ПОПЫТКИ КОНЧИЛИСЬ' : (hasWonGame ? 'НАЧАТЬ НОВЫЙ ПОЛЕТ' : (hasProgress ? 'ПРОДОЛЖИТЬ ПОЛЁТ' : 'НАЧАТЬ ПОЛЕТ'));
    }

    if (resetProgressBtn) {
        if (false) {
            resetProgressBtn.classList.remove('hidden');
        } else {
            resetProgressBtn.classList.add('hidden');
        }
    }

    const menuAttemptsVal = document.getElementById('menuAttemptsVal');
    if (menuAttemptsVal) menuAttemptsVal.textContent = `${attempts}`;
    if (typeof syncCityMenu === 'function') syncCityMenu();

    updateCollectionHUD();
    updateAttemptsHUD();
}

function updateHUDAll() {
    updateLivesHUD();
    updateStaminaHUD();
    updateCollectionHUD();
    updateAttemptsHUD();
    updateMenuVisibility();
}

// Просвет между верхней и нижней трубой растёт с уровнем сложности: на старте 218, к Хард+ — 226
function pipeGapForLevel() {
    const k = Math.min(1, Math.max(0, getDifficultyIndex() / (DIFF_LEVELS.length - 1)));
    return Math.round(218 + (226 - 218) * k);
}
// Края труб не должны заходить под индикаторы сверху и под сложность и тему снизу.
// Отступ от шапки до панели такой же, как отступ самой панели от края экрана (сверху — до верхнего края, снизу — до нижнего).
// Считается по настоящему положению панелей, поэтому одинаково работает и на телефоне, и на ПК.
let hudBoundsCache = null;
function measureHudBounds() {
    const cont = document.getElementById('gameContainer'), th = document.getElementById('topHud'), bh = document.getElementById('bottomHud');
    if (!cont || !th || !bh || th.classList.contains('hidden') || bh.classList.contains('hidden')) return hudBoundsCache;
    const cr = cont.getBoundingClientRect(), tr = th.getBoundingClientRect(), br = bh.getBoundingClientRect();
    if (!cr.width || !tr.height || !br.height) return hudBoundsCache;
    const S = cr.width / width;                                   // CSS-пикселей на единицу мира
    const mTop = tr.top - cr.top, mBot = cr.bottom - br.bottom;   // отступы панелей от краёв экрана
    hudBoundsCache = { top: (tr.bottom - cr.top + mTop) / S, bottom: (br.top - cr.top - mBot) / S };
    return hudBoundsCache;
}
function pipeVerticalBounds(gap) {
    const capH = 19, hb = measureHudBounds();
    let lo, hi;
    // при замедлении камера приближает картинку на 7% от центра — учитываем это, чтобы и тогда шапки не уходили под панели
    const Z = 1.07, c = height / 2;
    if (hb) { lo = c + (hb.top - c) / Z + capH; hi = c + (hb.bottom - c) / Z - capH - gap; }
    else { lo = 60; hi = height - gap - 140; }                    // панели ещё не измерены — прежние отступы
    if (hi < lo) { const mid = (lo + hi) / 2; lo = hi = mid; }    // очень низкий экран — проём ровно посередине между панелями
    return { min: Math.round(lo), max: Math.round(hi) };
}
// После смены размера окна сохраняем просвет труб, включая продолжение с паузы.
// Нижняя труба отсчитывается от низа экрана, поэтому её высоту нужно вычислить заново.
function fitFlightToScreen(oldWidth,oldHeight) {
    if (tutorialSession || !oldHeight || (width===oldWidth && height===oldHeight)) return;
    if (route.current===2) measureHudBounds();
    const dx=width===oldWidth ? 0 : getOwlStartX()-owl.x;
    const k=height/oldHeight;
    let owlShift=owl.y*(k-1);
    const shifts=new Map();
    for (const pipe of pipes) {
        const half=pipe.gap/2, center=pipe.top+half;
        const {min,max}=pipeVerticalBounds(pipe.gap);
        // В низком окне все проёмы могут попасть в один ряд. При обратном
        // повороте восстанавливаем центр до ограничения высоты, даже после F5.
        const target = pipe.fitCenter == null ? center*k-half : pipe.fitCenter*height-half;
        const top = Math.max(min, Math.min(max, target));
        if (top !== target) pipe.fitCenter ??= center / oldHeight;
        else if (pipe.fitCenter != null) delete pipe.fitCenter;
        const dy=top-pipe.top;
        if (pipe.pickup) shifts.set(pipe.pickup,dy);
        if (pipe.findCompanion) shifts.set(pipe.findCompanion,dy);
        if (pipe.exitFind) shifts.set(pipe.exitFind,dy);
        if (owl.x+owl.radius>pipe.x && owl.x-owl.radius<pipe.x+pipe.width) owlShift=dy;
        pipe.x+=dx;
        pipe.top=top;
        pipe.bottom=height-top-pipe.gap;
    }
    owl.x+=dx; owl.y+=owlShift; owl.baseY+=owlShift;
    for(const pt of particles)if(pt.rebound){pt.x+=dx;pt.y*=k}
    if(routeEffects.napping)routeEffects.shiftRest(owlShift);
    // Вспышка рывка и искры магнита сохраняют расстояние до совы при смене высоты окна.
    for(const group of [SHZ.rings,SHZ.sparks]){
        for(const p of group){p.x+=dx;p.y+=owlShift}
    }
    for (const item of items) {
        const free=item.frost||item.kick||item.inPaw;
        const dy=free?item.y*(k-1):shifts.get(item) ?? item.baseY*(k-1);
        if(item.frost)item.frost.contact+=dy;
        item.x+=dx; item.y+=dy; item.baseY+=dy;
        if (item.pipeFall) {
            item.pipeFall.y+=dy;
            if(Number.isFinite(item.pipeFall.edge))item.pipeFall.edge+=dy;
        }
        if(Number.isFinite(item.kick?.home))item.kick.home+=dy;
        if(item.dent){item.dent.px+=dx;item.dent.py+=dy}
        if (item.centerX!==undefined) { item.centerX+=dx; item.centerY+=dy; }
        for (const point of item.trail || []) { point.x+=dx; point.y+=dy; }
    }
}
// Лиана, рука и банан выступают за край дерева. Вся группа входит из-за экрана.
function pipeSpawnX() {
    const margin = 25 + Math.ceil(width * .03);
    return width + (!tutorialSession && route.current===4 ? Math.max(116,margin) : margin);
}
function pipeLaneTop(vb,from,raw) {
    const low=Math.max(vb.min,from-90), high=Math.min(vb.max,from+90);
    const fraction=(raw-vb.min)/Math.max(1,vb.max-vb.min);
    if(high<=low)return raw;
    const step=low+(high-low)*fraction-from;
    // Больше средних перепадов без новых крайних высот и лишнего броска кубика.
    const room=step<0?from-low:high-from;
    const calm=!shazamBusy()&&speedBoostTime<=0&&gameSpeedFactor<=1.03;
    const gain=calm&&room>0?1+.65*Math.max(0,1-Math.abs(step)/room):1;
    return Math.round(from+step*gain);
}
// Редкий перепад только в свободном проёме на спокойном участке.
// Используем уже выпавшее число раскладки, не сдвигая ни один поток событий.
function rarePipeStep(pipe,prev,vb) {
    const seed=collected.quiz?.streams?.layout;
    if(!prev||pipe.stepRest||FlightSupply.lane!=='delta'||!Number.isInteger(seed)||
        collected.question<3||getDifficultyIndex()>3||lives<2||stamina<45||
        !prev.pickup||!['question','stamina','heart','shield','infinite','apple'].includes(prev.pickup.type)||
        prev.life?.action||prev.pickup.charm||prev.toucans||prev.wardrobe||prev.exitFind||
        flightGaps.plan.at(-1)!==false||speedBoostTime>0||slowMotionTime>0||shazamBusy()||
        Math.abs(gameSpeedFactor-1)>.001||compressionTime>0||currentCompressionFactor>.001||
        freezeTime>0||drunkTime>0||overeatTime>0||waterTime>0||crystalTime>0||
        currentFreezeFactor>.01||currentDrunkFactor>.01||currentOvereatFactor>.01||
        routeEffects.active()||encounters.drone||stormIntensity>.1||
        route.current===2&&(NorthShots.incoming||visitorArt.windingUp)||
        route.current===3&&forestLife.incoming||route.current===4&&routeFauna.incoming)return;
    const roll=FlightDice.next(seed^0x59d32af1);
    if(roll%100>=36)return;
    const from=prev.top+(prev.gap-pipe.gap)/2,span=vb.max-vb.min;
    const step=Math.min(138+((roll>>>10)%17),Math.round(span*(.84+.01*((roll>>>18)%9))));
    if(step<72||step<Math.abs(pipe.top-from)+10)return;
    let dir=roll&1?1:-1;
    if(from+dir*step<vb.min||from+dir*step>vb.max)dir=-dir;
    // Сохраняем выбранную сторону и частоту. Добавляем до 8 единиц только
    // при запасе высоты, оставляя прежний предел для низких экранов.
    const room=dir>0?vb.max-from:from-vb.min;
    const extra=Math.max(0,Math.min(8,Math.floor(room-step),Math.floor(span*.92)-step));
    const top=Math.round(from+dir*(step+extra));
    if(top<vb.min||top>vb.max)return;
    pipe.top=top;
    pipe.bottom=height-pipe.gap-top;
    pipe.stepRest=9;
    delete pipe.cityStep;
}
// Считаем только щиты на маршруте. Кубик и предметы в небе идут отдельно.
function routeShieldOpen(){
    const s=collected.quiz;
    return !tutorialSession&&FLIGHT_GOAL===100&&collected.question<FLIGHT_GOAL&&s&&
        s.routeShieldAt==null&&!s.sky&&!s.complete&&!s.finishing&&!items.some(it=>it.type==='badShield');
}
function routeShieldDue(){
    // Если случайных встреч мало, распределяем недостающие щиты по маршруту.
    if(!routeShieldOpen()||items.some(it=>it.type==='shield'&&!it.shieldSeen&&!it.collected))return false;
    const s=collected.quiz;
    const seen=s.greenShieldsSeen||0;
    if(collected.question<[16,40,65,85][seen])return false;
    if(collected.question>=94)return true;
    const recent=pickupHistory.recent;
    if(recent.length>=7&&recent.slice(0,7).every(Boolean))return false;
    return canStartBadShield()&&stamina>=24&&!crystalPending&&
        !recent.slice(0,4).includes('shield')&&lastSpawnedItemType!=='secret'&&pickupAllowed(seen>=3?'badShield':'shield')&&
        (s.lastBadShield==null||s.seconds-s.lastBadShield>=20);
}
function spawnPipe(startX) {
    const px = (startX !== undefined) ? startX : pipeSpawnX();
    const baseGap = pipeGapForLevel();   // просвет между верхней и нижней трубой: на старте чуть меньше, к Хард+ — как сейчас (234)
    const options = tutorialSession ? (tutorialSession.lesson.pipePlan({ x: px, gap: baseGap }) ?? {}) : null;
    let gap = baseGap;
    if (options) {
        const maxGap = Math.max(0, Math.floor(height - 38));
        const plannedGap = Number.isFinite(options.gap) ? Math.round(options.gap) : baseGap;
        gap = Math.max(Math.min(120, maxGap), Math.min(maxGap, plannedGap));
    }
    const pipeWidth = 86;   // трубы примерно на 5% у́же (было 90) 
    // Проём выбирается так, чтобы шапки труб никогда не заходили под верхнюю и нижнюю панели (см. pipeVerticalBounds)
    const vb = pipeVerticalBounds(gap);
    let topHeight = Number.isFinite(options?.lane)
        ? Math.round(vb.min + (vb.max - vb.min) * Math.max(0, Math.min(1, options.lane)))
        : vb.min + Math.floor(FlightDice.draw('layout') * Math.max(1, vb.max - vb.min + 1));
    // На высоких экранах сохраняем всю высоту маршрута, ограничивая
    // резкий перепад между соседями. Размер проёма и взмах не меняются.
    if(!options&&FlightSupply.lane==='delta'&&pipes.length){
        const prev=pipes[pipes.length-1], actual=prev.top+(prev.gap-gap)/2;
        // Поправка живёт ровно один проём. После смены размера окна сохраняем предел шага.
        const lift=prev.cityLift && route.current===0 && getDifficultyIndex()===0 ? prev.cityLift : 0;
        topHeight=pipeLaneTop(vb,actual-lift,topHeight);
        if (lift) topHeight=Math.max(actual-90,Math.min(actual+90,topHeight));
    }
    if (options) {
        const margin = Math.min(19, (height - gap) / 2);
        topHeight = Math.max(margin, Math.min(height - gap - margin, topHeight));
    }

    const pipe = {
        x: px,
        width: pipeWidth,
        top: topHeight,
        gap,
        bottom: height - (topHeight + gap),
        passed: false
    };
    if (options?.tag !== undefined) pipe.tutorialTag = options.tag;
    if(!options&&pipes.at(-1)?.stepRest>1)pipe.stepRest=pipes.at(-1).stepRest-1;
    routeGates.assignVariant(pipe);
    pipes.push(pipe);
    if (!options && StarBook.spawn(pipe)) {
        recordPickup('wardrobeFind');
        return;
    }
    if (!options && pipePickups.followsDrop(pipe)) {
        pipePickups.spawnTarget(pipe);
        return;
    }
    if (!options && pipePickups.quiet()) {
        pipePickups.spawnQuiet(pipe);
        return;
    }
    // Пауза выбирается до предметов и событий карты. Часы целей идут и в пустом проёме.
    const mustFill = pickupHistory.recent.length >= 3 && pickupHistory.recent.slice(0,3).every(t=>!t);
    const shieldDue=!options&&routeShieldDue();
    // Если свободное место долго не нашлось, добавляем отдельный проём.
    // Очередь помощи и обязательных предметов продолжится со следующей трубы.
    if(shieldDue){
        flightGaps.next(true);
        spawnPipeItem(pipe,'shield');
        routeGates.populate(pipe,true);
        recordPickup(pipe.pickup.type,pipe.pickup);
        return;
    }
    const empty = !options && flightGaps.next();
    // На второй и третьей паузе меняем коридор, не требуя резкого разворота.
    if (empty && pickupHistory.recent[0]===null && pipes.length>1) {
        const prev=pipes[pipes.length-2];
        const from=prev.top+(prev.gap-gap)/2;
        const range=Math.min(105,(vb.max-vb.min)*.45);
        const step=range*(.55+FlightDice.draw('layout')*.45);
        let sign=topHeight<from?-1:1;
        if (from+sign*step<vb.min || from+sign*step>vb.max) sign=-sign;
        pipe.top=Math.max(vb.min,Math.min(vb.max,Math.round(from+sign*step)));
        pipe.bottom=height-gap-pipe.top;
    }
    // Над крышами. Два тихих шага подряд в узкой полосе — усиливаем второй в его же сторону.
    else if (!options && route.current===0 && getDifficultyIndex()===0 && FlightSupply.lane==='delta' && pipes.length>1) {
        const prev=pipes[pipes.length-2], step=pipe.top-prev.top;
        const scale=Math.min(1,(vb.max-vb.min)/gap);
        if (scale>0 && Math.abs(step)<=31*scale) {
            pipe.cityStep=step;
            if (!empty && Number.isFinite(prev.cityStep) && Math.abs(prev.cityStep+step)<=40*scale &&
                Number.isInteger(collected.quiz?.streams?.layout)) {
                const dir=Math.sign(step) || -Math.sign(prev.cityStep) || (pipe.top<(vb.min+vb.max)/2?1:-1);
                const lift=Math.round((52+collected.question)*scale+Math.abs(step)*.55);
                const next=prev.top+dir*lift;
                // Смотрим следующий шаг без расхода случайного числа. Усиливаем только уже намеченный поворот.
                const ahead=FlightDice.next(collected.quiz.streams.layout)/4294967296;
                const end=pipeLaneTop(vb,pipe.top,vb.min+Math.floor(ahead*(vb.max-vb.min+1)));
                if (next>=vb.min && next<=vb.max && (end-pipe.top)*dir<=0 && Math.abs(next-end)<=90) {
                    pipe.cityLift=next-pipe.top;
                    pipe.top=next;
                    pipe.bottom=height-gap-next;
                    delete pipe.cityStep;
                }
            }
        }
    }
    const itemType = options ? options.itemType : desertDrink(rollPipeItemType(empty));
    if (options ? ['heart', 'question', 'stamina', 'drink', 'icecream', 'burger', 'hotdog', 'tutorialFinish'].includes(itemType) : itemType) {
        spawnPipeItem(pipe, itemType, options?.demo === true, options?.stationary === true);
    }
    if (!tutorialSession) {
        if(startX===undefined&&empty&&!pipe.pickup)rarePipeStep(pipe,pipes.at(-2),vb);
        routeGates.populate(pipe, empty);
        if (!empty) encounters.prepare(pipe);
        if (!empty && !pipe.pickup && !pipe.life?.action) {
            const extra=fillFlightGap();
            if (extra) spawnPipeItem(pipe,extra);
        }
        // После трёх пауз даже бросок обезьянки не заменяет значок.
        if (mustFill && !pipe.pickup) spawnPipeItem(pipe, fillFlightGap() || 'stamina');
        if(route.current===4)JungleHands.plan(pipe);
        recordPickup(pipe.pickup?.type || null,pipe.pickup);
    }
}

const pickupGaps = {
    secret:4, infinite:5, heart:3, apple:APPLE_GAP,
    pizza:2, burger:2, hotdog:2, drink:2, mocktail:2, egyptBeer:2, icecream:2, honey:2
};
function needsHealing(){return lives<maxLives}
const healingItems = ['heart','apple','pizza','burger','hotdog'];
const riskyItems = ['secret','badShield','drink','mocktail','egyptBeer','oasisWine','icecream'];
const pickupHistory = { recent:[], dry:0, risky:0, withoutHeal:0 };
// Пиво делит с чаем и водой их прежние места на маршруте.
function desertDrink(type){
    return route.current===5 && (type==='drink'||type==='mocktail') &&
        pickupAllowed('egyptBeer') && FlightDice.draw('gifts')<1/3 ? 'egyptBeer' : type;
}
// Перемешиваем только паузы. Вид предмета выбирается позже по состоянию совы.
const flightGaps = {
    plan: [],
    afterWater: false,
    reset(water=false) {
        this.plan.length=0;
        this.afterWater=water;
    },
    next(reserved=false) {
        const recent=pickupHistory.recent;
        if (this.afterWater && !reserved) {
            this.afterWater=false;
            return false;
        }
        if (!this.plan.length) {
            const n=12+Math.floor(FlightDice.draw('layout')*12);
            const blanks=Math.round(n*.28 + (FlightDice.draw('layout')-.5)*2);
            for (let i=0;i<n;i++) this.plan.push(i<blanks);
            for (let i=n-1;i>0;i--) {
                const j=Math.floor(FlightDice.draw('layout')*(i+1));
                [this.plan[i],this.plan[j]]=[this.plan[j],this.plan[i]];
            }
        }
        // Соблюдаем границы серий и на стыке участков, включая события карты.
        // Два соседних места для капли и цели. Если подряд уже шесть
        // значков, перед такой парой сначала ставим передышку.
        const pair=crystalPending==='water' && cityPipesActive();
        const limit=pair?6:7;
        const full=!reserved && recent.length>=limit && recent.slice(0,limit).every(Boolean);
        const dry=recent.length>=3 && recent.slice(0,3).every(t=>!t);
        if (reserved || full || dry) {
            const i=this.plan.indexOf(full);
            if(i!==-1)this.plan.splice(i,1);
            else if(!reserved)this.plan.length=0;
            return full;
        }
        return this.plan.pop();
    }
};
function resetPickupHistory() {
    flightGaps.reset();
    pickupHistory.withoutHeal = pickupHistory.recent.length = pickupHistory.dry = pickupHistory.risky = 0;
    lastSpawnedItemType = '';
    pipesSinceIceCream = 0;
    questionClock = relicClock = 0;
}

function pickupAllowed(type) {
    if(!FlightSupply.allowed(type))return false;
    if(type==='icecream' && route.current===3 && !forestLife.mushroomDue())return false;
    if ((type==='icecream'||type==='pizza') && routeFood.city()===2) return false;
    if (type === lastSpawnedItemType || shazamBlockedType(type)) return false;
    if (pickupHistory.risky >= 2 && riskyItems.includes(type)) return false;
    const ago = pickupHistory.recent.indexOf(type);
    return ago < 0 || ago >= (pickupGaps[type] || 1);
}

// Учитываем реальный проём после добавления событий карты, включая пустые.
function recordPickup(type,item) {
    if(route.current===3 && type==='icecream')forestLife.reserveMushroom();
    const h = pickupHistory;
    FlightSupply.record();
    h.recent.unshift(type);
    if (h.recent.length > APPLE_GAP) h.recent.pop();
    if (type) {
        lastSpawnedItemType = type;
        h.risky = riskyItems.includes(type) ? h.risky + 1 : 0;
    }
    if (healingItems.includes(type) || lives >= maxLives) h.dry = 0;
    else h.dry++;
    pipesSinceIceCream = type === 'icecream' ? 0 : pipesSinceIceCream + 1;
    if (type === 'question') questionClock=0;
    if (type?.startsWith('relic')) relicClock=0;
    if (type === 'compress') lastCompressSpawnTime = frame;
    if (type === 'speedup') lastSpeedSpawnTime = frame;
    if (type === 'slowmo') lastSlowSpawnTime = frame;
    if (type === 'shield'||type==='badShield') lastShieldSpawnTime = frame;
    if (type && type === crystalPending) crystalPending = false;
}

const specialKeys=['compress','speedup','slowmo','shield'];
function availableSpecials(lv) {
    const pickLv = arr => arr[Math.min(arr.length-1,lv)];
    const sec = s => s*60;
    return [
        { t: 'compress', since: frame - lastCompressSpawnTime, gap: sec(pickLv([30, 33, 35, 38, 41, 45, 48])), p: 0.25 },
        { t: 'speedup', since: frame - lastSpeedSpawnTime, gap: sec(pickLv([15,16,17,18,19,20,21])), p: 0.16 },
        { t: 'slowmo', since: frame - lastSlowSpawnTime, gap: sec(pickLv([16, 16.8, 17.7, 18.5, 19.3, 20.2, 21])), p: 0.2 },
        { t: 'shield', since: frame - lastShieldSpawnTime, gap: sec(pickLv([30,32,34,36,38,40,42])), p: 0.1125 }
    ];
}
// Берём только угощения текущей карты с обычными ограничениями повторов.
// Пустынное пиво выбирает desertDrink при создании предмета.
function energyTreat() {
    const pool=['drink','mocktail','icecream'].filter(pickupAllowed);
    return pool.length ? pool[Math.floor(FlightDice.draw('gifts')*pool.length)] : null;
}

// Сначала разрешаем событию карты занять свободный проём.
// Остаток заполняем только доступными предметами, не перезаписывая уже выбранные.
function fillFlightGap() {
    const canAsk=collected.question<FLIGHT_GOAL && pickupAllowed('question') &&
        !items.some(it=>it.type==='question' && !it.collected && it.x>owl.x);
    if (canAsk && questionClock>=5.2) return 'question';

    const lv=getDifficultyIndex();
    if (!specialKeys.includes(lastSpawnedItemType)) {
        const ready=availableSpecials(lv).filter(s=>s.since>=s.gap && pickupAllowed(s.t) && (s.t!=='shield'||FlightDice.draw('gifts')<.75));
        if (ready.length) return ready[Math.floor(FlightDice.draw('gifts')*ready.length)].t;
    }
    const recent=pickupHistory.recent;
    const feather=pickupAllowed('stamina') && !items.some(it=>!it.collected && it.x>owl.x &&
        (it.type==='stamina' || it.type==='infinite'));
    if (feather && stamina<50 && infiniteStaminaTime<=0) return 'stamina';
    if (needsHealing() && pickupHistory.dry>=13 && pickupAllowed('heart')) return 'heart';
    if (canAsk && questionClock>=5.0) return 'question';
    if (feather && stamina<75 && !recent.slice(0,6).includes('stamina') && infiniteStaminaTime<=0) return 'stamina';
    const choices=['mocktail','drink','icecream','secret'].filter(pickupAllowed);
    if (choices.length) return desertDrink(choices[Math.floor(FlightDice.draw('gifts')*choices.length)]);
    if (canAsk) return 'question';
    if (feather) return 'stamina';
    return pickupAllowed('infinite') ? 'infinite' : null;
}

function rollPipeItemType(empty,feathersOnly=false,afterDrop=false) {
    const pickLv = arr => arr[Math.min(arr.length-1,lv)];
    const lv = getDifficultyIndex();
    const injured = needsHealing();
    const forest = CITIES[route.current].scene === 'forest';
    const food = routeFood.city() === 3 ? ['pizza','burger'] : ['pizza','burger','hotdog'];
    const pick = list => list[Math.floor(FlightDice.draw('gifts')*list.length)];
    function treatment() {
        if (pickupAllowed('heart') && FlightDice.draw('gifts') < .25) return 'heart';
        if (forest && pickupAllowed('apple') && FlightDice.draw('gifts') < .25) return 'apple';
        return pick(food.filter(pickupAllowed)) || (pickupAllowed('heart') ? 'heart' : null);
    }

    // Два взмаха в секунду. Учитываем задержку до следующей трубы и подлёт пера.
    const speed = FLIGHT_BASE_SPEED * DIFF_LEVELS[lv].speedMult * Math.max(.7,gameSpeedFactor);
    const seconds=FLIGHT_PIPE_STEP/(60*speed);
    questionClock+=seconds;
    relicClock+=seconds;
    // Обычная неподвижная цель, без потери гарантированного лечения,
    // кристалла коллекции или следующего знака при смыве.
    if(afterDrop) return energyTreat()||'mocktail';
    if (empty) {
        // Чаще заполняем вторую паузу. После семи значков оставляем передышку.
        const recent=pickupHistory.recent;
        const mandatory=recent.length>=7 && recent.slice(0,7).every(Boolean);
        if (!mandatory && !(crystalPending==='water' && recent.length>=6 && recent.slice(0,6).every(Boolean)) && !feathersOnly && infiniteStaminaTime<=0 && stamina<60 &&
            FlightDice.draw('gifts')<(recent[0]===null ? .55 : .25)) return energyTreat();
        return null;
    }
    const rate = staminaDrainMult() * (60*.0462*skStamMul()*skFocusMul(stamina,SkyFlight.current())
        + 2*.399*(1 + .5*currentFreezeFactor + .5*currentOvereatFactor));
    const remaining = stamina / rate;
    const approach = Math.max(0,pipeSpawnX()+35+(feathersOnly ? 49 : 0)-owl.x) / (60*(speed+1.2));
    const margin = remaining - approach;
    const pendingFeather = items.some(it=>!it.collected && it.x>owl.x && (it.type==='stamina' || it.type==='infinite'));
    // Окно помощи сужается по турам. Время подлёта пера уже вычтено из margin.
    const reserve = (2.85 + FlightDice.draw('gifts')*2 - .16*flightIntensity())*seconds + .4;
    const requested = !pendingFeather && infiniteStaminaTime<=0 && stamina<maxStamina &&
        margin < reserve;
    const limit = lives<=.5 ? 4 : lives<=1.5 ? 8 : lives<=3 ? 13 : 18;
    const plan=feathersOnly?null:FlightSupply.assist(requested,margin,seconds,rate,limit,pendingFeather);
    const need=plan?plan.need:requested;
    const healDue=plan?.repair;
    if(plan?.first){
        const heal=FlightSupply.treatment(requested||stamina<40,treatment);
        if(heal)return heal;
    }
    if (need) {
        // При почти пустой шкале к моменту встречи чаще попадается волшебное перо.
        const magicChance = margin*rate<=10 ? .34 : .055;
        if (pickupAllowed('infinite') && FlightDice.draw('gifts')<magicChance) return 'infinite';
        // Под струёй остаются только летящие предметы. В обычном проёме
        // по мере расхода сил всё чаще чередуем перо с местными угощениями.
        if (feathersOnly) return pickupAllowed('stamina') ? 'stamina' : null;
        const variety=.45*Math.max(0,1-stamina/40);
        if (!pickupAllowed('stamina') || (variety>0 && FlightDice.draw('gifts')<variety)) {
            const treat=energyTreat();
            if (treat) return treat;
        }
        if(!FlightSupply.energy()||pickupAllowed('stamina'))return 'stamina';
    }
    if (feathersOnly) {
        return !pendingFeather && infiniteStaminaTime<=0 && stamina<62 && pickupAllowed('stamina') ? 'stamina' : null;
    }
    if (healDue && !plan.first) { const heal=FlightSupply.treatment(stamina<40,treatment); if (heal) return heal; }
    // На короткой дистанции оставляем время на сам эффект до следующего этапа.
    if (FLIGHT_GOAL<100 && crystalPending && cityPipesActive() && crystalTime<=0 &&
        waterTime<=0 && pickupAllowed(crystalPending)) return crystalPending;
    const goal=flightGoalToken();
    if (goal==='question') return goal;
    // Кристалл занимает случайный бонус или свободное место.
    // Лечение, еда, перья и назначенные препятствия сохраняют приоритет.
    if (crystalPending && !cityPipesActive()) crystalPending=false;
    if (crystalPending && crystalTime<=0 && waterTime<=0 &&
        stamina>=30 && pickupAllowed(crystalPending)) return crystalPending;

    if (!pendingFeather && infiniteStaminaTime<=0 && stamina<60 &&
        pickupAllowed('stamina') && FlightDice.draw('gifts') < (stamina<40 ? .4 : .10)) return 'stamina';
    const specials=availableSpecials(lv);
    if (!specialKeys.includes(lastSpawnedItemType)) {
        const hit = specials.find(s=>s.since>=s.gap && pickupAllowed(s.t) && FlightDice.draw('gifts')<s.p);
        if (hit) return goal||hit.t;
    }
    const r = FlightDice.draw('gifts');
    let type = null;
    if (r<.024) type='infinite';
    else if (r>=.044 && r<.110 && stamina<80) type='stamina';
    else if (r<.200) type='secret';
    else if (r<.255 && injured && !(plan?.stock?.hp)) type=FlightSupply.treatment(stamina<40,treatment);
    else if (r>=.89) type=pick(['drink','drink','drink','drink','mocktail','mocktail','mocktail','icecream','icecream','icecream']);
    if (forest && type==='icecream' && FlightDice.draw('gifts')<.5) type='honey';
    if (type && pickupAllowed(type) && !(pendingFeather && ['infinite','stamina'].includes(type))) {
        return goal&&type==='secret'?goal:type;
    }
    if (pickupAllowed('icecream') && (pipesSinceIceCream>=44 || FlightDice.draw('gifts')<pickLv([.075,.075,.068,.058,.043,.028,.02]))) return 'icecream';
    return goal;
}

function spawnPipeItem(pipe, itemType, demo = false, stationary = false) {
    if (PIPE_HAZARDS.includes(itemType) && !cityPipesActive()) return;
    const { x: px, top: topHeight, gap: baseGap, width: pipeWidth } = pipe;
    const tokenRadius = 26;
    if(itemType==='shield'&&collected.quiz?.greenShieldsSeen>=3&&routeShieldOpen())itemType='badShield';
    const fixedFeather = tutorialSession && stationary && itemType === 'stamina';
    if ((itemType === 'stamina' && !fixedFeather) || itemType === 'infinite') {
        items.push({
            x: px + 35 + (pipePickups.quiet() ? 49 : 0), y: topHeight + baseGap / 2, baseY: topHeight + baseGap / 2,
            radius: tokenRadius, type: itemType, isMoving: true, speedX: 1.2, waveAmp: 28, waveSpeed: 0.08, collected: false, floatOffset: FlightDice.draw('gifts') * Math.PI * 2,
            trail: []
        });
    } else {
        items.push({
            x: px + pipeWidth / 2, y: topHeight + baseGap / 2, baseY: topHeight + baseGap / 2,
            radius: tokenRadius, type: itemType, isMoving: false, collected: false, floatOffset: FlightDice.draw('gifts') * Math.PI * 2
        });
    }
    if(!tutorialSession&&itemType.startsWith('relic'))GemBook.assign(items.at(-1));
    if (!tutorialSession) pipe.pickup=items[items.length-1];
    else {
        pipe.tutorialItem = items[items.length - 1];
        if (itemType === 'question') pipe.tutorialItem.tutorialSign = true;
        pipe.tutorialItem.tutorialDemo = demo && ['drink', 'hotdog', 'icecream'].includes(itemType);
        if (fixedFeather) pipe.tutorialItem.tutorialStationary = true;
    }
}

// Стартовые трубы: на том же расстоянии от совы, что и на телефоне, с обычным шагом
function spawnInitialPipes({keepMasks=false}={}) {
    routeGates.resetWildlife();
    encounters.reset({keepMasks});
    // На повторной попытке у самого подъёма не вставляем ещё одну обычную трубу.
    if(!tutorialSession&&SkyFlight.pending()){pipeDistanceTracker=0;return}
    const spawnLine = pipeSpawnX();
    const firstX = tutorialSession ? spawnLine : Math.min(spawnLine, owl.x + 383);
    let px = firstX, last = firstX;
    while (px <= spawnLine) { spawnPipe(px); last = px; px += FLIGHT_PIPE_STEP; }
    pipeDistanceTracker = Math.max(0, spawnLine - last);
}

function createTapRipple(clientX, clientY) {
    const containerRect = container.getBoundingClientRect();
    const x = clientX - containerRect.left;
    const y = clientY - containerRect.top;

    const ripple = document.createElement('div');
    ripple.className = 'tap-ripple';
    ripple.style.width = '36px';
    ripple.style.height = '36px';
    ripple.style.left = `${x - 18}px`;
    ripple.style.top = `${y - 18}px`;
    fxLayer.appendChild(ripple);

    setTimeout(() => {
        if (ripple.parentNode) ripple.parentNode.removeChild(ripple);
    }, 500);
}

// Старые браузеры могут отсчитывать время от эпохи вместо открытия вкладки.
function flightInputTime(e) {
    return e?.timeStamp>1e12 ? e.timeStamp-performance.timeOrigin : e?.timeStamp;
}
function handleTap(e) {
    if(sceneUnavailable||window.FlightQuiz?.frozen)return;
    const soft=flightHeld||FlightWorld.waiting||!!(tutorialSession?.lesson?.paused&&!waitingFirstTap);
    if (container.inert || document.documentElement.classList.contains('needs-tutorial') || tutorialSession?.lesson?.interceptTap(e)) return;
    if (flightHeld) {
        // Событие из очереди до паузы может прийти уже после восстановления Canvas.
        const pressed=flightInputTime(e);
        if(pressed>0&&pressed<Math.max(heldAt,sceneRestoredAt))return;
        const waking=document.getElementById('tapToStartMsg').classList.contains('after-nap');
        const reading=!document.getElementById('hazardHint').hidden;
        if(reading && !canAcknowledgeHint(e))return;
        holdFlight(false);
        if(reading)hintResumeMs=320;
        else FlightQuiz.rampUp();
        // Продолжение после Дрёмы запускает плавный разгон без второго толчка к верхней колонне.
        if(waking){AudioFX.resume();return}
    }
    // Первый настоящий взмах — до подготовки звука, запаса и отрисовки касания.
    const launchPulse=waitingFirstTap && !FlightWorld.waiting && !routeEffects.locked() &&
        !routeFauna.held() && typeof navigator.vibrate==='function';
    if(launchPulse)Haptics.flap(true);
    AudioFX.resume();
    if (e && e.clientX && e.clientY && !routeEffects.locked()) {
        createTapRipple(e.clientX, e.clientY);
    }

    if (waitingFirstTap) {
        setFlightButton(true);
        waitingFirstTap = false;
        gameActive = true;
        window.FlightWallet?.sync();
        if (!tutorialSession) {
            medals.health();
            AudioFX.prepareLake();
            // После первого тапа кнопки запаса доступны сразу, до очередного обновления панели.
            if(document.getElementById('invBar')?.childElementCount)invRender();
            startTrial();
            launchTourOnce(getDifficultyMultipliers());
        }
        lastTime = 0; 
        const tapMsg = document.getElementById('tapToStartMsg');
        if (tapMsg) {
            tapMsg.classList.add('hidden');
            tapMsg.classList.remove('flight-resume');
        }
        
        if (!tutorialSession && FlightWorld.takeOff()) {
            // После возврата из меню этот же тап выполняет действие полёта,
            // как после обычной паузы. Не создаём трубы и не повторяем покупки.
            const sky = SkyFlight.current();
            if (sky?.retry) {
                delete sky.retry;
                shopOnFlightStart();
            }
            if (sky) SkyFlight.hud();
        } else {
            if (pipes.length === 0) spawnInitialPipes();
            if (typeof shopOnFlightStart === 'function') shopOnFlightStart();
            if (!routeEffects.chip(e) && !routeFauna.tug()) {flightMeter?.input(flightInputTime(e));owl.flap(false,launchPulse)}
            return;
        }
    }
    if (!gameActive) return;
    if (SkyFlight.tap(soft)) {
        if(SkyFlight.current()?.phase==='fly')flightMeter?.input(flightInputTime(e));
        return;
    }
    if (routeEffects.wake(e) || routeEffects.chip(e)) return;
    if (typeof shazamBlocksTap === 'function' && shazamBlocksTap()) return;   // на зарядке ШАЗАМа сова скачет сама
    if (!routeFauna.tug()) {flightMeter?.input(flightInputTime(e));owl.flap(soft)}
}

window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'ArrowUp') {
        // В меню waitingFirstTap уже выставлен, но попытка ещё не начата.
        if (!tutorialSession && (!document.getElementById('startScreen').classList.contains('hidden') ||
            (!gameActive && !waitingFirstTap) || document.querySelector('dialog[open]'))) return;
        if (goalsDialog.open || container.inert || document.documentElement.classList.contains('needs-tutorial')) return;
        if (flightHeld && e.repeat) return;
        if (e.defaultPrevented || e.target.closest?.('input, textarea, select, [contenteditable=true]')) return;
        if (e.code === 'Space' && e.target.closest?.('button')?.getClientRects().length) return;
        e.preventDefault(); if (!e.repeat || (!routeEffects.napping && !routeEffects.locked() && !routeFauna.held())) handleTap({keyboard:true,timeStamp:e.timeStamp});
    }
});

// Для подсказки проверяем и начало, и окончание одного касания.
// Взмах в полёте, пауза игрока и старт в облаках по-прежнему срабатывают сразу.
let hintPress = null;
const cancelHintPress = () => { hintPress = null; };
window.addEventListener('blur', cancelHintPress);
document.addEventListener('visibilitychange', cancelHintPress);
window.addEventListener('pointercancel', cancelHintPress);
canvas.addEventListener('contextlost', cancelHintPress);
window.addEventListener('pointerup', e => {
    const press = hintPress;
    if (!press || press.id !== e.pointerId) return;
    cancelHintPress();
    if (press.since !== hazardUnlockAt || Math.hypot(e.clientX-press.x, e.clientY-press.y) > 12 || !canAcknowledgeHint(e)) return;
    handleTap(e);
});

// В WebKit движение пальца может сдвигать страницу даже при overflow:hidden.
// Ограничиваем только игровые слои. Начало касания, взмахи и кнопки не трогаем.
function preventFlightPan(e) {
    if (e.cancelable) e.preventDefault();
}
for (const layer of container.querySelectorAll(
    '#gameCanvas, #topHud, #bottomHud, #buffBar, #skyClock, #skyContinue, #tapToStartMsg, #tutorialOverlay, #iceHint'
)) {
    layer.addEventListener('touchmove', preventFlightPan, {passive:false});
}

// На паузе отличаем одиночный тап от жеста диагностики до возобновления.
let heldTouch = null;
function cancelHeldTouch() { heldTouch = null; }
window.addEventListener('pointerdown', cancelHeldTouch, true);
window.addEventListener('pointercancel', cancelHeldTouch, true);
document.addEventListener('visibilitychange', cancelHeldTouch);
window.addEventListener('pointerup', e => {
    if (!heldTouch || heldTouch.pointerId !== e.pointerId) return;
    const press = heldTouch;
    cancelHeldTouch();
    if (flightHeld && gameActive && Math.hypot(e.clientX-press.clientX,e.clientY-press.clientY)<16) handleTap(press);
}, true);
container.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' && e.isPrimary === false) { cancelHintPress(); return; }
    if (e.target.closest('#tutorialControls, #rulesModal, #adminModal, #gameOverModal, #rouletteModal, #winModal, #resetConfirmModal, #startScreen, #homeBtn, #goalInfo, #goalsDialog, #musicToggleBtn')) return;
    if (!gameActive && !waitingFirstTap) return;
    if (document.getElementById('tapToStartMsg').classList.contains('hazard-hint')) {
        hintPress = canAcknowledgeHint(e) ? {id:e.pointerId, since:hazardUnlockAt, x:e.clientX, y:e.clientY} : null;
        return;
    }
    if (flightHeld && e.pointerType === 'touch') { heldTouch = e; return; }
    handleTap(e);
});

// Луна и облака не меняются — рисуем их один раз в готовые картинки и дальше просто ставим на экран
function makeSprite(w, h, k, paint, reuse) {
    const W = Math.ceil(w * k), H = Math.ceil(h * k);
    const c = (reuse && reuse.width === W && reuse.height === H) ? reuse : document.createElement('canvas');
    if (c !== reuse) { c.width = W; c.height = H; }
    const g = c.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
    g.scale(k, k);
    paint(g);
    return c;
}
