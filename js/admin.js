// ===== АДМИНКА: окно настроек игры =====
(function () {
    const $ = (id) => document.getElementById(id);
    const modal = $('adminModal'), openBtn = $('openAdminBtn'), body = $('admBody'), tabsEl = $('admTabs');
    if (!modal || !openBtn || !body || !tabsEl) return;
    const SEC = ['секунда', 'секунды', 'секунд'];
    const unitSec = (n) => ruPlural(n, SEC);
    const rowDef = (k, t, s, i, c, unit) => ({ k, t, s, i, c, unit });

    const TABS = [
        { id: 'game', name: 'Игра', icon: 'fa-gamepad' },
        { id: 'quiz', name: 'Вопросы', icon: 'fa-circle-question' },
        { id: 'test', name: 'Тест', icon: 'fa-flask' },
        { id: 'food', name: 'Еда', icon: 'fa-burger' },
        { id: 'drinks', name: 'Напитки', icon: 'fa-martini-glass-citrus' },
        { id: 'cold', name: 'Особые', icon: 'fa-shield-heart' },
        { id: 'bonus', name: 'Бонусы', icon: 'fa-star' }
    ];
    const ROWS = {
        quiz: [],
        food: [
            rowDef('overeatEvery', 'До переедания', '', 'fa-burger', '#FB923C', (n) => ruPlural(n, ['порция еды', 'порции еды', 'порций еды'])),
            rowDef('overeatSec', 'Длительность', '', 'fa-stopwatch', '#FDBA74', unitSec)
        ],
        drinks: [
            rowDef('drunkEvery', 'До опьянения', '', 'fa-martini-glass-citrus', '#2DD4BF', (n) => ruPlural(n, ['напиток', 'напитка', 'напитков'])),
            rowDef('drunkSec', 'Длительность', '', 'fa-stopwatch', '#5EEAD4', unitSec)
        ],
        cold: [
            rowDef('freezeEvery', 'До эффекта', '', 'fa-ice-cream', '#B5E4FF', (n) => ruPlural(n, ['порция', 'порции', 'порций'])),
            rowDef('freezeSec', 'Длительность', '', 'fa-snowflake', '#E3F5FF', unitSec)
        ],
        bonus: [
            rowDef('shieldSec', 'Щит', '', 'fa-shield-halved', '#22C55E', unitSec),
            rowDef('slowSec', 'Замедление', '', 'fa-hourglass-half', '#38BDF8', unitSec),
            rowDef('speedSec', 'Ускорение', '', 'fa-bolt', '#FACC15', unitSec),
            rowDef('shazamEvery', 'До ШАЗАМа', '', 'fa-bolt-lightning', '#FF7A00', (n) => ruPlural(n, ['ускорение', 'ускорения', 'ускорений'])),
            rowDef('compressSec', 'Сжатие', '', 'fa-compress', '#D946EF', unitSec),
            rowDef('infiniteSec', 'Макс. силы', '', 'fa-feather-pointed', '#00F0FF', unitSec),
            rowDef('feathersForMax', 'Рост запаса сил', '', 'fa-wand-magic-sparkles', '#00F0FF', (n) => ruPlural(n, ['перо до +20%', 'пера до +20%', 'перьев до +20%']))
        ],
        game: [
            rowDef('attempts', 'Попыток в начале', '', 'fa-rotate-right', '#FE7600', (n) => ruPlural(n, ['попытка', 'попытки', 'попыток'])),
            rowDef('maxLives', 'Макс. сердечек', '', 'fa-heart', '#EF4444', (n) => ruPlural(n, ['сердечко', 'сердечка', 'сердечек'])),
            rowDef('stormFreq', 'Частота гроз', '', 'fa-cloud-rain', '#93C5FD', (n) => ['редко', 'по умолчанию', 'часто', 'очень часто'][n] || ''),
            rowDef('crystalFreq', 'Над крышами · эффекты труб', '', 'fa-fire', '#FF4A3D', (n) => ['по умолчанию', 'раз за уровень', '2 раза за уровень'][n] || ''),
        ]
    };
    let tab = 'game';

    const getVal=k=>ADMIN_CFG[k];
    const specOf=k=>ADMIN_SPEC[k];

    function rowHtml(r) {
        const v = getVal(r.k);
        return `<div class="adm-row" data-k="${r.k}">
            <div class="adm-ico" style="color:${r.c}"><i class="fa-solid ${r.i}"></i></div>
            <div class="adm-txt"><b>${r.t}</b><span class="adm-unit">${r.unit(v)}</span></div>
            <div class="adm-step"><button type="button" data-d="-1" aria-label="Меньше"><i class="fa-solid fa-minus"></i></button>
                <span class="adm-num">${v}</span>
                <button type="button" data-d="1" aria-label="Больше"><i class="fa-solid fa-plus"></i></button></div>
        </div>`;
    }
    function renderTabs() {
        tabsEl.innerHTML = TABS.map((t) => `<button type="button" class="adm-tab ru-tab${t.id === tab ? ' on' : ''}" aria-pressed="${t.id === tab}" data-tab="${t.id}"><i class="fa-solid ${t.icon}"></i><span>${t.name}</span></button>`).join('');
        syncSectionTabs(tabsEl,true);
    }
    // ===== Вкладка «Тест»: сова на звёздном небе — накидываем эффекты (можно несколько сразу) и смотрим, как она выглядит в игре =====
    // Рисуется настоящими функциями игры (owl.draw, drawFrozenOwl, звёздочки ускорения, щит, свечение пера). Игровое состояние на время
    // отрисовки подменяется и сразу возвращается обратно, так что на саму игру предпросмотр не влияет.
    const T_EFFECTS = [['drunk', 'Опьянение', 'fa-martini-glass-citrus'], ['freeze', 'Замерзание', 'fa-snowflake'], ['overeat', 'Переедание', 'fa-burger'],
                       ['shield', 'Щит', 'fa-shield-halved'], ['speed', 'Ускорение', 'fa-bolt'], ['feather', 'Перо силы', 'fa-feather'],
                       ['shazam','ШАЗАМ','fa-bolt-lightning'], ['wet','Мокрая сова','fa-droplet'],
                       ['hyper','Гиперактивность','fa-bolt'], ['ice','Ледяной плен','fa-cube'],
                       ['bees',routeEffects.names[3],'fa-bugs'], ['vision','Галлюцинации','fa-eye'], ['mirage','Мираж','fa-clone']];
    const specials=['freeze','hyper','ice','bees','vision','mirage'];
    const previewEffects=createRouteEffects(true);
    function clearTest(){
        pv.on={};
        Object.assign(pv,{drunk:0,freeze:0,overeat:0,rot:0,lean:0,boostK:0,stars:[],ramp:0,acc:0,shieldAnim:0,
            parts:[],flap:0,kick:0,bolts:[],boltT:0,touches:[],dent:0,angle:0,wob:0,wb:[],wbb:[],tap:false});
        previewEffects.reset();
    }
    const pv = {frame:0,bg:[],raf:0,last:0};
    function renderTest() {
        clearTest();
        body.innerHTML = '<div class="adm-prev"><canvas id="admPrevCv"></canvas>'
            + '<select id="admSwarm" aria-label="Сложность роя" hidden>'+DIFF_LEVELS.map((d,i)=>`<option value="${i}">${d.name}</option>`).join('')+'</select>'
            + '<span id="admBites" hidden></span></div>'
            + '<div class="adm-effs">' + T_EFFECTS.map((e) => `<button type="button" class="adm-chk${pv.on[e[0]] ? ' on' : ''}" aria-pressed="false" data-e="${e[0]}"><span class="adm-box"><i class="fa-solid fa-check"></i></span><i class="fa-solid ${e[2]} adm-ei"></i><span>${e[1]}</span></button>`).join('') + '</div>'
            + '<div class="adm-prev-reset"><button type="button" class="adm-chip-reset" data-e="reset"><i class="fa-solid fa-rotate-left"></i> Снять эффекты</button></div>';
        $('admSwarm').value=getDifficultyIndex();
        $('admSwarm').onchange=()=>previewEffects.reset();
        tabsEl.closest('.adm-panel').scrollTop = 0; prevStart();
    }
    function prevStop() { if (pv.raf) cancelAnimationFrame(pv.raf); pv.raf = 0; }
    function prevStart() { if (pv.raf) return; pv.last = performance.now(); pv.raf = requestAnimationFrame(prevTick); }
    function prevTick(now) {
        pv.raf = 0;
        const cv = $('admPrevCv');
        if (!cv || modal.classList.contains('hidden') || tab !== 'test') return;   // не крутим вхолостую
        pv.raf = requestAnimationFrame(prevTick);
        const W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
        try { if (typeof owl === 'undefined') return; } catch (er) { return; }
        const dpr = Math.min(3, window.devicePixelRatio || 1), dtF = Math.min(3, Math.max(0.3, (now - pv.last) / 16.667)); pv.last = now; pv.frame += dtF;
        if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
            cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
            pv.bg = []; for (let i = 0; i < Math.round(34 * Math.max(1, (W * H) / 70000)); i++) pv.bg.push({ x: Math.random() * W, y: Math.random() * H, size: Math.random() * 1.8 + 0.6, alpha: Math.random() * 0.8 + 0.2 });
        }
        const g = cv.getContext('2d'), on = pv.on;
        // плавные коэффициенты — такие же шаги, как в игре
        const stp = (c, t, st) => c + Math.max(-st * dtF, Math.min(st * dtF, t - c));
        pv.freeze = stp(pv.freeze, on.freeze ? 1 : 0, 0.025); pv.drunk = stp(pv.drunk, on.drunk ? 1 : 0, 0.02); pv.overeat = stp(pv.overeat, on.overeat ? 1 : 0, 0.02);
        if (pv.shieldAnim > 0) pv.shieldAnim = Math.max(0, pv.shieldAnim - dtF);
        // фон — небо игры и звёзды
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#1E0842'); sky.addColorStop(0.5, '#140326'); sky.addColorStop(1, '#090117');
        g.fillStyle = sky; g.fillRect(0, 0, W, H);
        g.fillStyle = '#FFFFFF';
        for (const st of pv.bg) { st.alpha += (Math.random() - 0.5) * 0.05 * dtF; st.alpha = Math.max(0.2, Math.min(0.95, st.alpha)); g.globalAlpha = st.alpha; g.beginPath(); g.arc(st.x, st.y, st.size, 0, Math.PI * 2); g.fill(); }
        g.globalAlpha = 1;
        const haze = g.createLinearGradient(0, H * 0.45, 0, H); haze.addColorStop(0, 'rgba(254,140,60,0)'); haze.addColorStop(1, 'rgba(254,140,60,0.11)'); g.fillStyle = haze; g.fillRect(0, H * 0.45, W, H * 0.55);
        // положение и вращение: заморозка — крутится вокруг центра (как в игре), иначе покачивается
        if (on.freeze) pv.rot += 0.035 * dtF;
        else { let r = pv.rot % (Math.PI * 2); if (r > Math.PI) r -= Math.PI * 2; if (r < -Math.PI) r += Math.PI * 2; pv.rot = r * Math.max(0, 1 - 0.08 * dtF); }
        const effect=Math.max(0,specials.findIndex(k=>on[k]));
        const S = Math.min(H/(on.bees?146:106),W/(on.vision?168:136),(typeof viewScale === 'number' ? viewScale : 1) * (typeof WORLD_K === 'number' ? WORLD_K : 1) * 1.7);   // тот же вид, что в игре, но крупнее — чтобы рассматривать детали
        pv.flap = Math.max(0, pv.flap - 0.04 * dtF); pv.kick *= Math.pow(0.86, dtF);   // после тапа: взмах крыла и лёгкий толчок вверх
        const bob = Math.sin(pv.frame * 0.05) * 3 + pv.kick, wing = Math.max(Math.max(0, Math.sin(pv.frame * 0.1)) * (1 - pv.freeze), pv.flap);
        for (let i = pv.parts.length - 1; i >= 0; i--) {   // частицы летят и тают так же, как в игре
            const pt = pv.parts[i]; pt.x += pt.vx * dtF; pt.y += pt.vy * dtF;
            if (pt.kind === 'snow') pt.angle += pt.vAngle * dtF;
            pt.alpha -= (pt.decay || 0.025) * dtF; if (pt.grow) pt.size += pt.grow * dtF;
            if (pt.alpha <= 0) pv.parts.splice(i, 1);
        }
        const saved={routeEffects,dtMult,shz:{...SHZ},shieldTouches,shieldDent,shieldDentAng,shieldWob,shieldFlash,
            wet:STORM.wet,ice:STORM.ice,wb:owl._wb,wbb:owl._wbb,water:owl._wWet,was:owl.__shzWas,relax:owl.shzRelax};
        const sv = { x: owl.x, y: owl.y, rotation: owl.rotation, visible: owl.visible, lean: owl.lean, boostK: owl.boostK, spinAngle: owl.spinAngle, wing: owl.wing, radius: owl.radius };
        const gv = { ctx, frame, gameActive, d: currentDrunkFactor, f: currentFreezeFactor, o: currentOvereatFactor, sh: shieldTime, sa: shieldAppearAnim, inf: infiniteStaminaTime, boost: speedBoostTime, vs: viewScale, rs: renderScale, ss: speedStars, ramp: speedRamp, acc: speedStarAcc, inv: invulnerableTime };
        try {
            dtMult=dtF;
            routeEffects=previewEffects;
            Object.assign(SHZ,{state:on.shazam?'active':'idle',k:on.shazam?1:0,shieldK:on.shazam?1:0,dx:0,
                depthBack:0,depthFront:0,bolts:pv.bolts,boltT:pv.boltT,warn:0});
            owl.__shzWas=!!on.shazam;owl.shzRelax=0;
            STORM.wet=0;STORM.ice=on.wet&&on.freeze?1:0;
            owl._wWet=on.wet?1:0;owl._wb=pv.wb;owl._wbb=pv.wbb;
            shieldTouches=pv.touches;shieldDent=pv.dent*.925**dtF;shieldDentAng=pv.angle;shieldWob=pv.wob*.94**dtF;shieldFlash=0;
            for(const t of shieldTouches)t.p*=.9**dtF;
            owl.x = 0; owl.y = bob; owl.visible = true; owl.lean = pv.lean; owl.boostK = pv.boostK; owl.spinAngle = 0; owl.wing = wing;
            owl.rotation = pv.rot + Math.sin(pv.frame * 0.04) * 0.05 * (1 - pv.freeze);
            owl.radius = owl.baseRadius * (1 + 0.16 * easeFactor(pv.overeat));
            frame = pv.frame; gameActive = true; invulnerableTime = 0;
            currentDrunkFactor = pv.drunk; currentFreezeFactor = pv.freeze; currentOvereatFactor = pv.overeat;
            // щит «дышит» так же, как в игре: штрихи зависят от времени с момента подбора щита (цикл 2,4 с, целое число циклов — без скачков)
            const shCyc = 2.4 * Math.max(1, Math.floor((ADMIN_CFG.shieldSec - 2.5) / 2.4));
            const shT = (pv.frame / 60) % shCyc;
            shieldTime = on.shield ? Math.max(130, ADMIN_CFG.shieldSec * 60 - shT * 60) : 0; shieldAppearAnim = pv.shieldAnim; infiniteStaminaTime = on.feather ? ADMIN_CFG.infiniteSec * 60 - 60 : 0; speedBoostTime = on.speed ? 9999 : 0;
            speedStars = pv.stars; speedRamp = pv.ramp; speedStarAcc = pv.acc;
            ctx=g;
            previewEffects.show(effect,dtF,pv.tap,Number($('admSwarm').value));pv.tap=false;
            if(on.bees){
                const hits=previewEffects.bites,loss=skRank('cold')>=PF_SK_MAX?0:Math.floor(hits/5)*.5;
                const label='Укусы '+hits+' · '+(loss?'−'+String(loss).replace('.',','):'0')+' ♥';
                if($('admBites').textContent!==label)$('admBites').textContent=label;
            }
            previewEffects.vision(W,H);
            g.setTransform(dpr * S, 0, 0, dpr * S, (W / 2) * dpr, (H / 2) * dpr - 3.7 * S * dpr);   // визуальный центр совы — в центре картинки
            viewScale = dpr * S; renderScale = 1;                       // лёд рисуется в масштабе предпросмотра — чётко
            drawParticleList(pv.parts);
            updateSpeedStars(); drawSpeedStars();
            if(on.mirage){
                g.save();g.scale(.52,.52);
                g.translate(W/(2*S*.52)-58+14*Math.sin(pv.frame*.03),-35);
                previewEffects.mirage({x:180,width:60,artVariant:0},-49,34);
                g.restore();
            }
            drawFlightOwl();
            previewEffects.overlay();
            if(on.vision)previewEffects.waves(cv,W/S);
            pv.bolts=SHZ.bolts;pv.boltT=SHZ.boltT;
            pv.dent=shieldDent;pv.angle=shieldDentAng;pv.wob=shieldWob;
            pv.lean = owl.lean; pv.boostK = owl.boostK; pv.stars = speedStars; pv.ramp = speedRamp; pv.acc = speedStarAcc;
        } finally {
            routeEffects=saved.routeEffects;dtMult=saved.dtMult;Object.assign(SHZ,saved.shz);
            shieldTouches=saved.shieldTouches;shieldDent=saved.shieldDent;shieldDentAng=saved.shieldDentAng;
            shieldWob=saved.shieldWob;shieldFlash=saved.shieldFlash;
            STORM.wet=saved.wet;STORM.ice=saved.ice;
            owl._wb=saved.wb;owl._wbb=saved.wbb;owl._wWet=saved.water;owl.__shzWas=saved.was;owl.shzRelax=saved.relax;
            ctx = gv.ctx; frame = gv.frame; gameActive = gv.gameActive; currentDrunkFactor = gv.d; currentFreezeFactor = gv.f; currentOvereatFactor = gv.o;
            shieldTime = gv.sh; shieldAppearAnim = gv.sa; infiniteStaminaTime = gv.inf; speedBoostTime = gv.boost; viewScale = gv.vs; renderScale = gv.rs;
            speedStars = gv.ss; speedRamp = gv.ramp; speedStarAcc = gv.acc; invulnerableTime = gv.inv;
            owl.x = sv.x; owl.y = sv.y; owl.rotation = sv.rotation; owl.visible = sv.visible; owl.lean = sv.lean; owl.boostK = sv.boostK; owl.spinAngle = sv.spinAngle; owl.wing = sv.wing; owl.radius = sv.radius;
        }
    }
    function renderBody() {
        toggleResets(false);
        if (tab === 'test') { renderTest(); return; }
        if (tab === 'quiz') { prevStop(); body.innerHTML = ROWS.quiz.map(rowHtml).join('') + (typeof quizAdminHtml === 'function' ? quizAdminHtml() : ''); tabsEl.closest('.adm-panel').scrollTop = 0; if (typeof quizAdminMount === 'function') quizAdminMount(body); return; }
        prevStop();
        const rows = ROWS[tab];
        let h = '';
        if (tab === 'game') {
            h += `<div class="adm-actions">
                <label class="adm-row adm-goal">
                    <i class="fa-solid fa-circle-question"></i>
                    <span>Знаков до финиша</span>
                    <select aria-label="Знаков до финиша" id="admGoal">
                        ${Array.from({length:10},(_,i)=>(i+1)*10).map(n=>`<option ${n===FLIGHT_GOAL?'selected':''}>${n}</option>`).join('')}
                    </select>
                </label>
                <div class="adm-goal-info" role="status">Для всех тем. Стандартная цель — 100 знаков.</div>
                <button type="button" data-g="maps" aria-live="polite">
                    <i class="fa-solid fa-map"></i><span></span><b></b>
                </button>
                <button type="button" data-g="figures" aria-live="polite">
                    <i class="fa-solid fa-gem"></i><span></span><b></b>
                </button>
                <p class="adm-figure-error" role="alert" hidden>Не удалось открыть фигурки. Попробуй ещё раз.</p>
                <p class="adm-map-error" role="alert" hidden>Не удалось сохранить доступ к картам. Попробуй ещё раз.</p>
            </div>
                <div class="adm-stats" aria-live="polite"></div><div class="adm-actions adm-awards">
                <button data-g="coins"><i class="fa-solid fa-coins"></i>+1 000 монет</button>
                <button data-g="lvl"><i class="fa-solid fa-star"></i>+1 уровень</button>
                <button data-g="spin1"><i class="fa-solid fa-dice"></i>+1 вращение</button>
                <button type="button" data-g="spin5" aria-label="Добавить 5 обычных вращений"><i class="fa-solid fa-dice"></i>+5 обычных</button>
                <button type="button" data-g="gold5" aria-label="Добавить 5 золотых вращений"><i class="fa-solid fa-dice"></i>+5 золотых</button>
                <p class="adm-spin-error" role="alert" hidden>Не удалось сохранить вращения.</p>
            </div>`;
        }
        h += rows.map(rowHtml).join('');
        if (tab==='cold') h+='<p class="adm-note">Настройки особых угощений не действуют на «Северном сиянии». Там замораживают броски пингвина.</p>';
        if (tab === 'game') h += `<div class="adm-actions"><button data-g="out"><i class="fa-solid fa-right-from-bracket"></i>Выйти из админки</button></div>`;
        body.innerHTML = h;
        if (tab === 'game') renderStats();
        tabsEl.closest('.adm-panel').scrollTop = 0;
    }
    body.addEventListener('change', e => {
        if (e.target.id!=='admGoal' || BuboStorage.getItem(AUTH)!=='1') return;
        const saved=changeFlightGoal(Number(e.target.value));
        e.target.value=String(FLIGHT_GOAL);
        body.querySelector('.adm-goal-info').textContent=saved
            ? 'Для всех тем. Стандартная цель — 100 знаков.'
            : 'Не удалось сохранить цель. Проверь свободное место.';
    });
    function renderStats() {
        const maps = body.querySelector('[data-g="maps"]');
        if (maps) {
            const allOpen = MapKeys.count()===CITIES.length;
            maps.disabled = allOpen;
            maps.querySelector('i').className = 'fa-solid ' + (allOpen ? 'fa-check' : 'fa-map');
            maps.querySelector('span').textContent = allOpen ? 'Все карты открыты' : 'Открыть все карты';
            maps.querySelector('b').textContent = MapKeys.count() + ' из ' + CITIES.length;
        }
        const figures = body.querySelector('[data-g="figures"]');
        if (figures) {
            const total = FLIGHT_TOPICS.length;
            const count = previewAllFigures() ? total : FLIGHT_TOPICS.filter(id => relicCount(route.flights[id]) >= CRYSTAL_GOAL).length;
            figures.disabled = count === total;
            figures.querySelector('i').className = 'fa-solid ' + (figures.disabled ? 'fa-check' : 'fa-gem');
            figures.querySelector('span').textContent = figures.disabled ? 'Все фигурки открыты' : 'Открыть все фигурки';
            figures.querySelector('b').textContent = count + ' из ' + total;
        }
        const plusFive=body.querySelector('[data-g=spin5]');
        if(plusFive)plusFive.disabled=rouletteSpins>94;
        const plusOne=body.querySelector('[data-g=spin1]');
        if(plusOne)plusOne.disabled=rouletteSpins>=99;
        const stats = body.querySelector('.adm-stats');
        if (stats) stats.innerHTML = [['Монеты', pfFmt(coinsGet())],['Уровень', PG.lvl],['Обычные',rouletteSpins],['Золотые',goldCount()]]
            .map(([label,n]) => `<div><span>${label}</span><b>${n}</b></div>`).join('');
    }
    function refreshRow(k) {
        const rows = ROWS[tab];
        const r = rows.find((x) => x.k === k); if (!r) return;
        const el = body.querySelector(`.adm-row[data-k="${k}"]`); if (!el) return;
        const v = getVal(k);
        el.querySelector('.adm-num').textContent = v;
        el.querySelector('.adm-unit').textContent = r.unit(v);
    }
    function change(k, d) {
        const sp = specOf(k); if (!sp) return;
        const cfg = JSON.parse(JSON.stringify(ADMIN_CFG));
        const cur = getVal(k);
        let nv = Math.round((cur + d * sp[2]) / sp[2]) * sp[2];
        nv = Math.max(sp[0], Math.min(sp[1], nv));
        if (nv === cur) return;
        cfg[k] = nv;
        window.applyAdminConfig(cfg);
        refreshRow(k);
    }

    // Применение настроек «на лету» + сохранение в браузере
    window.applyAdminConfig = function (cfgIn) {
        const oldMax = MAX_ATTEMPTS, oldStorm = (ADMIN_CFG && ADMIN_CFG.stormFreq) | 0;
        ADMIN_CFG = normalizeAdminCfg(cfgIn);
        try { if (typeof wxAdminFreqChanged === 'function') wxAdminFreqChanged(oldStorm, ADMIN_CFG.stormFreq | 0); } catch (e) {}
        try { BuboStorage.setItem(ADMIN_KEY, JSON.stringify(ADMIN_CFG)); } catch (e) {}
        MAX_ATTEMPTS = ADMIN_CFG.attempts;
        if (!hasStartedCampaign && !sixHeartRun) { maxLives = ADMIN_CFG.maxLives; lives = Math.min(lives, maxLives); }   // новая игра — сразу новый максимум сердечек
        FEATHERS_FOR_MAX_UP = ADMIN_CFG.feathersForMax;
        OVEREAT_TRIGGER = ADMIN_CFG.overeatEvery;
        DRUNK_TRIGGER = ADMIN_CFG.drunkEvery;
        FREEZE_TRIGGER = ADMIN_CFG.freezeEvery;
        if (attempts-paidAttempts-savedGiftAttempt() === oldMax) attempts = Math.min(99,MAX_ATTEMPTS+paidAttempts+savedGiftAttempt());                        // игра ещё не начата — берём новое число попыток
        syncAll();
    };
    function syncAll() {
        syncRulesCfg();
        try { renderLivesHUD(); } catch (e) {}
        try { renderRulesGoal(); } catch (e) {}
        try { updateCollectionHUD(); } catch (e) {}
        try { updateMenuVisibility(); } catch (e) {}
        try { StorageManager.save(); } catch (e) {}
    }
    // Числа и склонения в тексте правил берутся из настроек
    window.syncRulesCfg = function () {
        document.querySelectorAll('[data-num]').forEach((e) => { e.textContent = ADMIN_CFG[e.dataset.num]; });
        document.querySelectorAll('[data-pl]').forEach((e) => {
            const n = ADMIN_CFG[e.dataset.pl], f = (e.dataset.forms || '').split('|');
            if (f.length === 3) e.textContent = n + ' ' + ruPlural(n, f);
        });
    };

    // три кнопки сброса внизу окна (каждая — двумя нажатиями: первое — «Точно?»):
    //  ПРОГРЕСС — игра с нуля, как в новый день у нового игрока: попытки, темы, история вопросов, монеты, вращения, уровень совы, навыки, статистика, запас.
    //             Профиль (ник, аватар) и настройки админки остаются;
    //  АДМИНКА  — только настройки админки к стандартным;
    //  ВСЁ      — и то и другое, и выход из профиля: снова регистрация, как при первом запуске.
    function admResetProgress() {
        route = freshRoute(); collected = topicFlight();
        try { resetEntireGame({ attempts: MAX_ATTEMPTS }); playDay = todayKey(); zeroDay = ''; } catch (er) {}
        try { BuboStorage.removeItem('bubo_shop_earn_hidden'); } catch (er) {}   // подсказка в лавке снова покажется, как новичку
        try { if (typeof coinsSet === 'function') coinsSet(0); } catch (er) {}
        try { [FIGURE_PREVIEW_KEY, 'bubo_shop_pending', 'bubo_quiz_theme', 'bubo_quiz_lvl', 'bubo_last_prize', 'bubo_quiz_sub', 'bubo_quiz_prog', 'bubo_quiz_day10', 'bubo_quiz_collection', 'bubo_first_game_done', 'bubo_wx'].forEach(k => BuboStorage.removeItem(k)); } catch (er) {}
        applyCityTopics();
        try { if (typeof profResetProgress === 'function') profResetProgress(); } catch (er) {}   // уровень совы, навыки, статистика и запас — с нуля
        try { if (typeof quizResetSeen === 'function') quizResetSeen(); } catch (er) {}
        try { rouletteSpins = 0; if (typeof rwUpdateUI === 'function') rwUpdateUI(); } catch (er) {}
        try { StorageManager.save(); updateHUDAll(); updateMenuVisibility(); renderStats(); } catch (er) {}
    }
    function admResetCfg() {
        if (!changeFlightGoal(100)) return false;
        window.applyAdminConfig(ADMIN_DEFAULTS);
        renderBody();
        return true;
    }
    function admTwoTap(id, label, run) {
        const b = $(id); if (!b) return; let sure = false, t = 0;
        b.dataset.label = label;
        b.addEventListener('click', (e) => {
            e.stopPropagation();
            const lbl = b.querySelector('span');
            if (!sure || !b.classList.contains('sure')) { sure = true; b.classList.add('sure'); lbl.textContent = 'ТОЧНО?'; clearTimeout(t); t = setTimeout(() => { sure = false; b.classList.remove('sure'); lbl.textContent = label; }, 3000); return; }
            sure = false; clearTimeout(t); b.classList.remove('sure');
            if (run()===false) {
                lbl.textContent='ОШИБКА';
                setTimeout(()=>{lbl.textContent=label},1500);
                return;
            }
            renderStats();
            lbl.textContent = 'ГОТОВО'; setTimeout(() => { if (lbl.textContent === 'ГОТОВО') lbl.textContent = label; admResetSync(); }, 1500);
            admResetSync();
        });
    }
    admTwoTap('admAttBtn', 'ПРОГРЕСС', admResetProgress);
    admTwoTap('admCfgBtn', 'НАСТРОЙКИ', admResetCfg);
    admTwoTap('admAllBtn', 'ВСЁ', () => {
        if (!admResetCfg()) return false;
        admResetProgress();
        try { if (typeof profResetAll === 'function') profResetAll(); } catch (er) {}
        try { BuboStorage.removeItem('bubo_inv_side'); } catch (er) {}
        // окно админки закрываем — сразу регистрация, как при первом запуске
        setTimeout(() => { try { close(); } catch (er) { modal.classList.add('hidden'); } try { if (typeof openAuth === 'function') openAuth('reg'); } catch (er) {} }, 600);
    });
    // кнопка неактивна, пока сбрасывать нечего: игра как новая (попытки полные, прогресса и вопросов нет)
    function admResetSync() {
        const ab = $('admAttBtn'); if (!ab) return;
        let fresh = false;
        try {
            fresh = !previewAllFigures() && MapKeys.count()===1 && !route.keys.total && attempts >= MAX_ATTEMPTS && !score && !hasStartedCampaign && getTotalCollectedThemes() === 0 && !quizSeen().length && !Object.keys(route.journal).length && !(typeof coinsGet === 'function' && coinsGet()) && !rouletteSpins && !goldCount() && !(typeof PG !== 'undefined' && PG.xp);
        } catch (er) {}
        ab.disabled = fresh;
        ab.style.opacity = fresh ? '.4' : ''; ab.style.pointerEvents = fresh ? 'none' : ''; ab.style.filter = fresh ? 'saturate(.4)' : '';
    }
    setInterval(() => { if (!modal.classList.contains('hidden')) admResetSync(); }, 1000);
    // вкладка «Игра»: вернуть дневные попытки, тестовые монеты, выход
    body.addEventListener('click', (e) => {
        const b = e.target.closest('[data-g]'); if (!b || tab !== 'game') return;
        if (BuboStorage.getItem(AUTH) !== '1') return;
        if (b.dataset.g === 'maps') {
            if (gameActive || tutorialSession || MapKeys.count()===CITIES.length) return;
            const previous = route.unlocked;
            route.unlocked = CITIES.length - 1;
            const saved = StorageManager.saveLocal();
            if (!saved) route.unlocked = previous;
            else StorageManager.saveRemote();
            body.querySelector('.adm-map-error').hidden = saved;
        } else if (b.dataset.g === 'figures') {
            if (gameActive || tutorialSession || b.disabled) return;
            try { BuboStorage.setItem(FIGURE_PREVIEW_KEY, '1'); } catch {}
            prepareGoalFigures();
            body.querySelector('.adm-figure-error').hidden = previewAllFigures();
        } else if (b.dataset.g === 'lvl') profAdminLevel();
        else if (b.dataset.g === 'coins') { coinsAdd(1000); pfPlateCoins(); }
        else if (['spin1','spin5','gold5'].includes(b.dataset.g)) {
            if(gameActive || tutorialSession || b.disabled || BuboStorage.stopped)return;
            const g=route.gold, previous={stock:g.stock,waiting:g.waiting}, regular=rouletteSpins;
            if (b.dataset.g==='gold5') {
                // Сверх вместимости — в штатную очередь. Награды за карты и месячный учёт не трогаем.
                const room=Math.max(0,Math.min(5,goldLimit()-g.stock));
                g.stock+=room;
                g.waiting=(g.waiting||0)+5-room;
            } else {
                const count=b.dataset.g==='spin5'?5:1;
                if(rouletteSpins+count>99)return;
                rouletteSpins+=count;
            }
            const saved=StorageManager.saveLocal();
            if(!saved){rouletteSpins=regular;Object.assign(g,previous)}
            else {StorageManager.saveRemote();updateMenuVisibility()}
            body.querySelector('.adm-spin-error').hidden=saved;
            rwUpdateUI();
        } else if (b.dataset.g === 'out') { try { BuboStorage.removeItem(AUTH); } catch (er) {} close(); return; }
        renderStats();
        admResetSync();
    });
    // Сброс дня и истории вопросов — по второму нажатию.
    body.addEventListener('click', (e) => {
        const b = e.target.closest('[data-q]'); if (!b || tab !== 'quiz') return;
        if (!b.dataset.confirm) {
            const label = b.innerHTML;
            b.dataset.confirm = '1';
            b.textContent = 'Точно сбросить?';
            setTimeout(() => { delete b.dataset.confirm; b.innerHTML = label; }, 3000);
            return;
        }
        if (b.dataset.q === 'reset') { quizResetSeen(); renderBody(); }
    });
    body.addEventListener('click', (e) => {
        const c = e.target.closest('[data-e]'); if (!c || tab !== 'test') return;
        const k = c.dataset.e;
        if(k==='reset'||k==='shazam'){
            const shazam=k==='shazam'&&!pv.on.shazam;
            clearTest();
            pv.on.shazam=shazam;
        }
        else{
            if(pv.on.shazam)clearTest();
            const enable=!pv.on[k];
            if(specials.includes(k)){
                for(const key of specials)delete pv.on[key];
                previewEffects.reset();
                if(k!=='freeze')pv.freeze=pv.rot=0;
            }
            pv.on[k]=enable;
            if(k==='shield')pv.shieldAnim=enable?12:0;
        }
        $('admBites').hidden=$('admSwarm').hidden=!pv.on.bees;
        body.querySelectorAll('.adm-chk').forEach(button=>{
            const active=!!pv.on[button.dataset.e];
            button.classList.toggle('on',active);
            button.setAttribute('aria-pressed',String(active));
        });
    });

    // Тап по небу в окне предпросмотра: сова взмахивает и роняет частицы — снежинки (заморозка), пузырьки (опьянение) или обычные кружочки
    body.addEventListener('pointerdown', (e) => {
        if (tab !== 'test' || e.target.id!=='admPrevCv') return;
        e.preventDefault();
        pv.tap=true;
        if(pv.on.ice)return;
        pv.flap = 1; pv.kick = -7;
        const sn = !!(pv.on.freeze && pv.freeze > 0.05), bu = !!pv.on.drunk;
        const kind = (sn && bu) ? 'both' : (sn ? 'snow' : (bu ? 'bubble' : null));
        spawnFlapParticles(0, Math.sin(pv.frame * 0.05) * 3, kind, pv.parts);
    });

    // Вкладки, кнопки + и − (зажатие повторяет)
    tabsEl.addEventListener('click', (e) => {
        const b = e.target.closest('.adm-tab'); if (!b) return;
        tab = b.dataset.tab; renderTabs(); renderBody();
    });
    let holdT = null, holdI = null;
    const stopHold = () => { clearTimeout(holdT); clearInterval(holdI); holdT = holdI = null; };
    body.addEventListener('pointerdown', (e) => {
        const b = e.target.closest('.adm-step button'); if (!b) return;
        e.preventDefault();
        const k = b.closest('.adm-row').dataset.k, d = parseInt(b.dataset.d, 10);
        change(k, d); stopHold();
        holdT = setTimeout(() => { holdI = setInterval(() => change(k, d), 80); }, 380);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => body.addEventListener(ev, stopHold));
    body.addEventListener('click', (e) => { if (e.target.closest('.adm-step button')) e.preventDefault(); });

    function toggleResets(show) {
        $('admResets').hidden = !show;
        $('admReset').setAttribute('aria-expanded', String(show));
        if (!show) modal.querySelectorAll('.adm-resets .sure').forEach(b => {
            b.classList.remove('sure');
            b.querySelector('span').textContent = b.dataset.label;
        });
    }
    $('admReset').addEventListener('click', () => toggleResets($('admResets').hidden));

    const openReal = () => { try { AudioFX.resume(); } catch (er) {} renderTabs(); renderBody(); modal.classList.remove('hidden'); try { admResetSync(); } catch (er) {} };
    // вход по логину и паролю (запоминается на этом устройстве)
    const AUTH = 'bubo_adm_ok';
    let login = null;
    const showLogin = () => {
        if (!login) {
            const st = document.createElement('style');
            st.textContent = '#admLogin{position:absolute;inset:0;z-index:46;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(20,3,38,.6);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px)}'
                + '#admLogin.hidden{display:none}#admLogin .al-box{width:100%;max-width:300px;display:flex;flex-direction:column;gap:12px;padding:20px 18px;border-radius:22px;background:linear-gradient(180deg,rgba(36,10,66,.98),rgba(24,6,46,.98));border:1px solid rgba(254,118,0,.45);box-shadow:0 20px 50px rgba(0,0,0,.55);font-family:Onest,sans-serif;color:#fff}'
                + '#admLogin .al-t{display:flex;align-items:center;gap:8px;font-weight:900;font-size:14px;letter-spacing:.06em}#admLogin .al-t i{color:#FE7600}'
                + '#admLogin input{width:100%;padding:11px 12px;border-radius:12px;background:#140326;border:1px solid rgba(120,44,233,.5);color:#fff;font:700 14px Onest,sans-serif;outline:none}#admLogin input:focus{border-color:#FE7600}'
                + '#admLogin .al-err{min-height:14px;font-weight:700;font-size:11.5px;color:#F87171}#admLogin .al-row{display:flex;gap:8px}'
                + '#admLogin button{flex:1;padding:11px;border-radius:12px;font:900 12px Onest,sans-serif;letter-spacing:.05em;color:#fff;cursor:pointer;border:1px solid rgba(168,85,247,.5);background:rgba(45,14,82,.9)}'
                + '#admLogin button.pri{background:linear-gradient(180deg,#FF9F1C,#FE7600);border-color:rgba(255,214,150,.85)}'
                + '#admLogin .al-box.shake{animation:alShake .35s}@keyframes alShake{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}';
            document.head.appendChild(st);
            login = document.createElement('div'); login.id = 'admLogin'; login.className = 'hidden';
            login.innerHTML = '<form class="al-box" autocomplete="off"><div class="al-t"><i class="fa-solid fa-lock"></i>ВХОД В АДМИНКУ</div>'
                + '<input id="alU" type="text" placeholder="Логин" autocapitalize="off" spellcheck="false"><input id="alP" type="password" placeholder="Пароль">'
                + '<div class="al-err" id="alE"></div><div class="al-row"><button type="button" id="alC">ОТМЕНА</button><button type="submit" class="pri">ВОЙТИ</button></div></form>';
            (document.getElementById('gameContainer') || document.body).appendChild(login);
            ['click', 'pointerdown', 'touchstart', 'keydown'].forEach((ev) => login.addEventListener(ev, (e) => e.stopPropagation()));
            login.querySelector('#alC').addEventListener('click', () => login.classList.add('hidden'));
            login.querySelector('form').addEventListener('submit', (e) => {
                e.preventDefault();
                const u = login.querySelector('#alU').value.trim().toLowerCase(), p = login.querySelector('#alP').value.trim();
                if (u === 'admin' && p === '19881988') { try { BuboStorage.setItem(AUTH, '1'); } catch (er) {} login.classList.add('hidden'); openReal(); }
                else { login.querySelector('#alE').textContent = 'Неверный логин или пароль'; const b = login.querySelector('.al-box'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
            });
        }
        login.querySelector('#alU').value = ''; login.querySelector('#alP').value = ''; login.querySelector('#alE').textContent = '';
        login.classList.remove('hidden');
        setTimeout(() => { try { login.querySelector('#alU').focus(); } catch (er) {} }, 50);
    };
    const open = (e) => { if (e) e.stopPropagation(); let ok = false; try { ok = BuboStorage.getItem(AUTH) === '1'; } catch (er) {} if (ok) openReal(); else showLogin(); };
    const close = (e) => { if (e) e.stopPropagation(); stopHold(); prevStop(); modal.classList.add('hidden'); syncAll(); };
    openBtn.addEventListener('click', open);
    $('admClose').addEventListener('click', close);
    $('admDone').addEventListener('click', close);
    ['click', 'pointerdown', 'touchstart'].forEach((ev) => modal.addEventListener(ev, (e) => e.stopPropagation()));

    syncRulesCfg();
    try { updateCollectionHUD(); } catch (e) {}
})();
