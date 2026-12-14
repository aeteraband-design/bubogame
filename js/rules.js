// Общая лента разделов. Прокручивается только лента, положение окна не меняется.
function syncSectionTabs(list, smooth = false) {
    if (!list) return;
    const nav = list.parentElement;
    const panel = nav.closest('#rlWin,#pfWin,#shWin,#qzWin,.adm-panel');
    if (!panel.dataset.tabsPanel) {
        panel.dataset.tabsPanel = '1';
        panel.addEventListener('scroll', () => syncPinnedTabs(panel), {passive:true});
    }
    const motion = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    const fade = () => {
        list.classList.toggle('fl', list.scrollLeft > 2);
        list.classList.toggle('fr', list.scrollWidth - list.clientWidth - list.scrollLeft > 2);
    };
    function center(animate) {
        const tab = list.querySelector('.on,[aria-pressed="true"]');
        if (tab && list.clientWidth) {
            const left = tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2;
            list.scrollTo({left:Math.max(0,left), behavior:animate ? motion() : 'auto'});
        }
        fade();
    }
    const first = !nav.dataset.tabsReady;
    if (first) {
        nav.dataset.tabsReady = '1';
        for (const [side,dir,label] of [['prev',-1,'Предыдущие разделы'],['next',1,'Следующие разделы']]) {
            let arrow = nav.querySelector('.ru-' + side);
            if (!arrow) {
                arrow = document.createElement('button');
                arrow.type = 'button';
                arrow.className = 'ru-arrow ru-' + side;
                arrow.setAttribute('aria-label',label);
                arrow.setAttribute('aria-controls',list.id);
                arrow.innerHTML = `<i class="fa-solid fa-chevron-${dir < 0 ? 'left' : 'right'}"></i>`;
                nav.appendChild(arrow);
            }
            arrow.addEventListener('click', e => {
                e.stopPropagation();
                list.scrollBy({left:dir*list.clientWidth*.68,behavior:motion()});
            });
        }
        nav.addEventListener('wheel', e => {
            if (e.ctrlKey || !e.deltaY || Math.abs(e.deltaX)>=Math.abs(e.deltaY) || list.scrollWidth-list.clientWidth<=2) return;
            e.preventDefault();
            list.scrollLeft += e.deltaY * (e.deltaMode===1 ? 18 : e.deltaMode===2 ? list.clientWidth : 1);
        }, {passive:false});
        list.addEventListener('keydown', e => {
            const i = Array.prototype.indexOf.call(list.children, e.target.closest('.ru-tab'));
            const last = list.children.length - 1;
            const j = {ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:last}[e.key];
            if (i<0 || j==null) return;
            e.preventDefault();
            const idx = Math.min(last,Math.max(0,j));
            list.children[idx].click();
            // При смене раздела профиль и примерка могут перерисовать кнопки.
            document.getElementById(list.id)?.children[idx]?.focus({preventScroll:true});
        });
        list.addEventListener('scroll', fade, {passive:true});
        if (window.ResizeObserver) new ResizeObserver(() => center(false)).observe(list);
    }
    center(!first && smooth);
    syncPinnedTabs(panel);
}

function syncPinnedTabs(panel) {
    const style = getComputedStyle(panel);
    const zoom = parseFloat(style.zoom) || 1;
    const top = panel.getBoundingClientRect().top + (panel.clientTop + parseFloat(style.paddingTop)) * zoom;
    panel.querySelectorAll('.ru-nav').forEach(nav => {
        const limit = parseFloat(getComputedStyle(nav).top);
        nav.classList.toggle('pinned', panel.scrollTop > 0 && nav.getBoundingClientRect().top <= top + (limit + 9)*zoom);
    });
}

// ===== ОКНО ПРАВИЛ: разделы-вкладки, текст собирается из настоящих значений игры при каждом открытии =====
// Числа берутся из ADMIN_CFG, DIFF_LEVELS, CATEGORIES, CRYSTAL, WATERFX, SHZ, SHOP_ITEMS, RL_PRIZES, QZ_LEVELS и т.д. —
// поменяли значение в коде или в админке, правила поменялись сами.
// Шапка уходит за верхний край, вкладки остаются доступны.
(function () {
    const modal = document.getElementById('rulesModal');
    const win = document.getElementById('rlWin');
    if (!modal || !win) return;
    const tabsEl = document.getElementById('ruTabs'), paneEl = document.getElementById('ruPane');
    if (!tabsEl || !paneEl) return;
    // ---------- помощники ----------
    const has = (fn) => { try { return fn(); } catch (e) { return undefined; } };
    const CFG = () => (typeof ADMIN_CFG !== 'undefined' ? ADMIN_CFG : {});
    const pl = (n, f) => (typeof ruPlural === 'function' ? ruPlural(n, f) : f[2]);
    const num = (n) => String(Math.round(n * 100) / 100).replace('.', ',');
    const secs = (n) => `${n} ${pl(n, ['секунду', 'секунды', 'секунд'])}`;          // «на 10 секунд»
    const secN = (n) => `${n} ${pl(n, ['секунда', 'секунды', 'секунд'])}`;          // «10 секунд»
    const coinsW = (n) => `${n} ${pl(n, ['монета', 'монеты', 'монет'])}`;
    const stageReward = () => `За каждые ${PF_THEME_BONUS.every} знака вопроса в одной теме получаешь ${coinsW(PF_THEME_BONUS.coins)}. За ступени на всех картах можно получить до ${coinsW(PF_THEME_BONUS.dailyLimit)} в день.`;
    // «каждая 3-я порция» / «каждый 6-й напиток» / «каждое 4-е ускорение»; при 1 — просто «каждая порция»
    const every = (n, g, noun) => {
        const e = { f: ['каждая', 'я'], m: ['каждый', 'й'], n: ['каждое', 'е'] }[g];
        return n <= 1 ? `${e[0]} ${noun}` : `${e[0]} ${n}-${e[1]} ${noun}`;
    };
    const half = (v) => (v === 0.5 ? 'пол-сердца' : `${num(v)} сердца`);
    const LV = () => (typeof DIFF_LEVELS !== 'undefined' ? DIFF_LEVELS : []);
    const lvChip = (i, extra) => { const l = LV()[i]; return l ? `<span class="ru-chip" style="--c:${l.color}">${l.name}${extra != null ? ` <em>${extra}</em>` : ''}</span>` : ''; };
    const lvChips = (fn) => `<div class="ru-chips">${LV().map((l, i) => lvChip(i, fn(l, i))).join('')}</div>`;
        const capFirst = (s) => { s = String(s || '').toLowerCase(); return s.charAt(0).toUpperCase() + s.slice(1); };

    // ---------- иконки ----------
    const SVG_COMPRESS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v7.5m-4-3.5L12 9.5l4-3.5M12 22v-7.5m-4 3.5L12 14.5l4 3.5"/></svg>';
    function glyph(icon) {
        if(icon.startsWith('meal-'))return routeFood.svg(icon,17);
        if (icon === 'compress') return SVG_COMPRESS;
        if (icon === 'inf') return infiniteFeatherIcon(18);
        return `<i class="fa-solid ${icon}"></i>`;
    }
    const ball = (icon, c) => `<span class="ru-ic" style="--c:${c}">${glyph(icon)}</span>`;
    // строка: иконка, жирный заголовок цветом иконки, текст; side — что-то справа (цена, шанс)
    const row = (icon, c, title, text, side) => `<div class="ru-row">${ball(icon, c)}<div class="ru-tx"><span>${title ? `<b style="color:${c}">${title}</b>${text ? ' — ' : ''}` : ''}${text || ''}</span></div>${side ? `<div class="ru-side">${side}</div>` : ''}</div>`;
    const sec = (icon, c, title, inner) => `<section class="ru-sec" style="--c:${c}"><h3><span class="ru-hi">${glyph(icon)}</span>${title}</h3>${inner}</section>`;
    const p = (html) => `<p class="ru-p">${html}</p>`;
    const coin = (n) => `<span class="ru-price"><i class="fa-solid fa-coins"></i>${n}</span>`;

    // ---------- значения из игры ----------
    const V = {
        themes() { const C = typeof CATEGORIES !== 'undefined' ? CATEGORIES : {}; const keys = typeof THEME_KEYS_ALL !== 'undefined' ? THEME_KEYS_ALL : []; return keys.map(k => ({ k, ...C[k] })); },
        total() { return typeof TOTAL_THEMES !== 'undefined' ? TOTAL_THEMES : this.themes().reduce((a, t) => a + (t.count || 0), 0); },
        attempts() { return CFG().attempts || 2; },
        maxLives() { return CFG().maxLives || 5; },
        drain() { return typeof STAMINA_DRAIN_BY_LEVEL !== 'undefined' ? STAMINA_DRAIN_BY_LEVEL : []; },
        shop(key) { return typeof SHOP_ITEMS !== 'undefined' ? SHOP_ITEMS.find(i => i.key === key) : null; },
        price(key) { const it = this.shop(key); return it ? it.price : null; },
        shzEvery() { return Math.max(1, CFG().shazamEvery || 4); },
        shz() { const S = typeof SHZ !== 'undefined' ? SHZ : { INTRO: 60, DUR: 900, FADE: 300 }; return { intro: Math.round(S.INTRO / 60), full: Math.round(S.DUR / 60), fade: Math.round(S.FADE / 60), total: Math.round((S.DUR + S.FADE) / 60) }; },
        crystal() { return typeof CRYSTAL !== 'undefined' ? CRYSTAL : { SEC: 10, HIT_DMG: 0.5, PER_PIPE: [1, 1, 2, 2, 3, 3] }; },
        water() { return typeof WATERFX !== 'undefined' ? WATERFX : { SEC: 10 }; },
        levelStart(i) { return Math.ceil(i * this.total() / Math.max(1, LV().length)); },
        coinOnPath(i) { return COIN_PATH_VALUES[Math.max(0, Math.min(5, i))]; },
        quizLevels() { return has(() => (typeof qzLevelsOn === 'function' ? qzLevelsOn() : QZ_LEVELS)) || []; },
        quizPerDay() { return qzDayLimit(); },
        quizRead() { return typeof QZ_READ !== 'undefined' ? QZ_READ : 5; },
        quizTimes() { return QZ_LEVELS.map(l => l.name + ' — ' + qzSeconds(l.id) + ' с').join(', '); },
        prizes() { return typeof RL_PRIZES !== 'undefined' ? RL_PRIZES : {}; }
    };

    // ---------- вкладки ----------
    const TABS = [
        { id: 'main', name: 'Главное', icon: 'fa-star', c: '#FE7600', build: buildMain },
        { id: 'themes', name: 'Значки и темы', icon: 'fa-layer-group', c: '#A855F7', build: buildThemes },
        { id: 'bonus', name: 'Бонусы и состояния', icon: 'fa-bolt', c: '#FACC15', build: buildBonus },
        { id: 'danger', name: 'Опасности', icon: 'fa-triangle-exclamation', c: '#F43F5E', build: buildDanger },
        { id: 'levels', name: 'Сложность и уровни', icon: 'fa-gauge-high', c: '#84CC16', build: buildLevels },
        { id: 'quiz', name: 'Вопросы дня и монеты', icon: 'fa-circle-question', c: '#38BDF8', build: buildQuiz },
        { id: 'prof', name: 'Уровень и навыки', icon: 'fa-graduation-cap', c: '#C084FC', build: buildProf },
        { id: 'shop', name: 'Лавка и рулетка', icon: 'fa-store', c: '#F472B6', build: buildShop }
    ];

    function buildMain() {
        const A = V.attempts(), drain = V.drain(), maxDrain = drain.length ? Math.max(...drain) : 1;
        const aPrice = V.price('a1');
        return sec('fa-flag-checkered', '#FE7600', 'Цель игры',
                p('На каждой из шести карт выбери одну из четырёх тем. Собери 24 знака вопроса за один или несколько полётов. Для каждой темы прогресс сохраняется отдельно.')
                + p('Чтобы открыть следующую карту, пройди одну тему, затем забери приз или сохрани золотое вращение. Пройденная тема станет доступна в «Вопросах дня». К остальным можно вернуться позже.'))
            + sec('fa-star', '#FFC53D', 'Звёзды за тему',
                p(`Собери 24 знака и получи первую звезду за ${pfFmt(FlightScore.thresholds[0])} очков. Для второй нужно ${pfFmt(FlightScore.thresholds[1])} очков. Максимум за тему — ${pfFmt(FlightScore.max)}.`)
                + p(`Для третьей звезды набери не меньше ${pfFmt(FlightScore.thresholds[2])} очков и пройди всю тему без потери попытки. Терять сердца можно. Если потеряешь попытку, получишь максимум две звезды. После финиша тему можно пройти заново.`)
                + p('Бери знаки без пропусков и проходи трубы без касаний. После победы нажми на счёт ⓘ, чтобы узнать, за что получил очки.')
                + p('На карте складываются рекорды четырёх тем. Максимум — 24 000 очков. Собери все 12 звёзд, и в гардеробе появятся оперение и головной убор этой карты.'))
            + sec('fa-hand-pointer', '#FE7600', 'Как летать',
                row('fa-hand-pointer', '#FE7600', 'Нажимай на экран', 'сова взмахивает крыльями и подлетает вверх. Не нажимаешь — падает. Полёт начинается с первого касания.')
                + row('fa-feather-pointed', '#67E8F9', 'Силы', `каждый взмах тратит немного сил, и понемногу они уходят даже без взмахов. Чем выше уровень сложности, тем быстрее (до ×${num(maxDrain)}).`)
                + row('fa-battery-quarter', '#F43F5E', 'Силы на нуле', 'минус сердце, а силы снова полные. Когда сил остаётся четверть, звучит тревожный сигнал.'))
            + sec('fa-heart', '#EF4444', 'Сердца',
                row('fa-heart', '#EF4444', 'Полёт начинается с 3 сердец', `обычный максимум — ${V.maxLives()}. В лавке или рулетке можно получить 6 полных сердец до потери попытки. Бывают и половинки сердца.`)
                + row('fa-heart-crack', '#F43F5E', 'Удар', 'о трубу, землю или верхний край — минус сердце и около 2 секунд неуязвимости.')
                + row('fa-skull', '#E11D48', 'Полтора сердца или меньше', 'следующий удар заканчивает полёт.'))
            + sec('fa-rotate-right', '#FFC53D', 'Попытки',
                row('fa-rotate-right', '#FE7600', `На день — ${A} ${pl(A, ['попытка', 'попытки', 'попыток'])}`, 'теряешь одну попытку только при поражении.')
                + row('fa-floppy-disk', '#22C55E', 'Прогресс сохраняется', 'после поражения продолжаешь с теми же знаками и сложностью, но с полным запасом сил. Счётчик волшебных перьев обнуляется.')
                + row('fa-store', '#FFC53D', 'Ещё попытки', `${aPrice ? `купить в лавке за ${coinsW(aPrice)} или ` : ''}выиграть в рулетке. Бесплатные попытки обновляются в 00:00.`)
                + row('fa-store', '#67E8F9', 'Скидка на попытку', `Если за сегодня нет побед и попытки закончились, заверши подход в «Вопросах дня» хотя бы с одним верным ответом. Если монет меньше ${aPrice}, цена составит половину остатка с округлением вверх. Цена действует до полуночи. Скидкой можно воспользоваться раз в семь суток.`)
                + row('fa-sun', '#FACC15', 'Новый день', `снова ${A} ${pl(A, ['попытка', 'попытки', 'попыток'])}, дневной счётчик знаков обнуляется. Очки за тему, звёзды, монеты и вращения сохраняются. Смена дня не снимает бонусы на попытку.`)
                + row('fa-pause', '#C4A1FF', 'Пауза', 'продолжишь с того же места, если оставишь вкладку открытой и не сменишь тему или карту.'))
            + sec('fa-trophy', '#FACC15', 'Победа',
                row('fa-trophy', '#FACC15', 'Собраны 24 знака вопроса', 'попытка не тратится, а ты получаешь 1 вращение рулетки призов.')
                + row('fa-route', '#A855F7', 'Следующий полёт', 'забери приз или сохрани золотое вращение, затем выбери карту и тему. Одну тему можно пройти несколько раз. Открытые темы останутся.'));
    }

    function buildThemes() {
        const lv=LV();
        const c0 = V.coinOnPath(0), c1 = V.coinOnPath(Math.max(0, lv.length - 1));
        return sec('fa-circle-question', '#FE7600', 'Значки на пути',
                row('fa-circle-question', CATEGORIES.question.color, 'Знак вопроса', 'совпадает по цвету с выбранной темой. Между знаками есть минимум три других проёма.')
                + row('fa-circle-notch', CATEGORIES.question.color, 'Кольцо темы', 'с каждым знаком кольцо внизу заполняется, а значок и рамка светятся ярче. Цель — 24 знака.')
                + row('fa-coins', '#FFC53D', 'Награда за ступень', stageReward())
                + row('fa-coins', '#FFD66B', 'Монеты', `за один значок получаешь от ${c0} до ${c1} монет в зависимости от сложности. На каждые два уровня приходится до четырёх таких значков.`)
                + row('fa-heart-circle-plus', '#EF4444', 'Сердца и еда', 'появляются, только пока сердца не полные.')
                + row('fa-battery-quarter', '#67E8F9', 'Сил меньше 30%', 'на пути только то, что их восстанавливает: перья, напитки, особые угощения и лесные яблоки.'))
            + sec('fa-route', '#C4A1FF', 'Карты и темы',
                CITIES.map(c => row('fa-' + c.icon, c.color, c.name, c.topics.map(id => qzTheme(id).name).join(', '))).join(''))
            + sec('fa-star', '#FFD700', 'Секретная звезда',
                p('Сюрприз: бонус или штраф. Чем выше уровень, тем чаще штраф:') + lvChips(l => Math.round(l.negChance * 100) + '%')
                + row('fa-gift', '#22C55E', 'Бонус', 'полные силы, +1 или +½ сердца, щит или замедление.')
                + row('fa-triangle-exclamation', '#F43F5E', 'Штраф', 'минус сердце (если их полтора или меньше — конец полёта), −35% сил, сжатие или ускорение — оно может включить ШАЗАМ.'));
    }

    function mapFood(c) {
        const rank=skRank('cold'), taps=rank===5?3:5;
        const effects=[
            'Сова кувыркается, быстрее падает и тратит больше сил. На пятой ступени взмахи сильнее.',
            'После вспышки через четверть секунды возможен второй слабый взмах. На пятой ступени он случается реже.',
            'Полёт замирает. Тапни подряд '+taps+' раз, чтобы расколоть лёд. Если замешкаешься, трещины затянутся. На пятой ступени хватает трёх тапов.',
            'От укусов сова дёргается. В конце рой отнимает полсердца. Щит или пятая ступень защищают от этой потери.',
            'Изображение плывёт, сила взмахов меняется волнами. На пятой ступени перепады слабее.',
            'Прозрачные колонны и значки исчезают при приближении. Пролетай сквозь них. На пятой ступени миражи исчезают раньше.'
        ];
        const one=(i,t,label)=>{
            const a=routeFood.get(t,i);
            return row(a.faClass,a.color,a.name,label);
        };
        const city=routeFood.city();
        const cards=CITIES.map((_,n)=>{
            const i=(city+n)%CITIES.length, a=routeFood.get('icecream',i);
            const food=['pizza','burger',i===3?'apple':'hotdog'];
            return '<details class="ru-meals"'+(n===0?' open':'')+'><summary>'+CITIES[i].name+'</summary>'+
                food.map(t=>one(i,t,t==='apple'?'½ сердца и до 10% сил. Полпорции.':'½ сердца. Одна порция.')).join('')+
                one(i,'drink','+15% сил.')+one(i,'mocktail','+10% сил.')+
                one(i,'icecream','+20% сил. '+routeEffects.names[i]+'. '+effects[i])+'</details>';
        });
        return sec('fa-utensils','#FFBC66','Еда и напитки',
            p('Еда появляется, когда не хватает сердец. Напитки дают 10% или 15% сил. Сердце восстанавливает одну жизнь.')+
            p('Особое угощение даёт 20% сил и считается отдельно. '+capFirst(every(c.freezeEvery+skTrig('cold'),'f','порция'))+' вызывает эффект карты. Перед ней вокруг значка вращаются три дуги.')+
            p('Со «Стойкостью» эффект длится '+num(c.freezeSec*skDur('cold'))+' с. Ледяной плен длится до последнего тапа. С третьей ступени до эффекта можно взять на одну порцию больше.')+cards.join(''));
    }

    function buildBonus() {
        const c = CFG(), S = V.shz(), N = V.shzEvery(), fm = c.feathersForMax || 6;
        return sec('fa-feather-pointed', '#67E8F9', 'Силы',
                row('fa-feather-pointed', '#67E8F9', 'Перо силы', '+50% сил. Летит волной — лови!')
                + row('inf', '#00F0FF', 'Волшебное перо', `силы сразу полные и ${secs(c.infiniteSec)} не тратятся. ${capFirst(every(fm, 'n', 'волшебное перо'))} — ещё +20 к запасу сил до конца попытки.`) )
            + mapFood(c)
            + sec('fa-wand-magic-sparkles', '#22C55E', 'Эффекты',
                row('fa-shield-halved', '#22C55E', `Щит · ${shieldSecs()} с`, 'сердца не теряются: от труб, земли и верхнего края сова отскакивает, огненные шары отбиваются, вода сносит слабее, снег не подмораживает крылья.')
                + row('fa-hourglass-half', '#38BDF8', `Замедление · ${c.slowSec} с`, 'игра идёт на 30% медленнее, трубы ближе друг к другу. Отменяет ускорение.')
                + row('fa-bolt', '#FACC15', `Ускорение · ${c.speedSec} с`, 'игра в 1,3 раза быстрее, трубы дальше друг от друга. Отменяет замедление.')
                + row('fa-arrows-rotate', '#C4A1FF', 'Взял ещё раз', 'таймер эффекта снова полный. Таймеры видны под верхней панелью.'))
            + sec('fa-bolt-lightning', '#FF7A00', 'ШАЗАМ',
                row('fa-bolt-lightning', '#FF7A00', every(N, 'n', 'ускорение'), `включает ШАЗАМ: ${S.intro} с зарядки и ${secN(S.total)} суперскорости. Такое ускорение на пути — оранжевая молния с искрами.`)
                + row('fa-ghost', '#FFB347', 'Насквозь', 'сова мчится вдвое быстрее, пролетает трубы насквозь и не разбивается о землю и верхний край.')
                + row('fa-magnet', '#FACC15', 'Магнит', 'значки впереди сами притягиваются к сове.')
                + row('fa-clock', '#F43F5E', `Последние ${S.fade} с`, 'скорость плавно спадает и звучит отсчёт. Успей вылететь из трубы — после ШАЗАМа защиты нет.')
                + row('fa-ban', '#C4A1FF', 'Пока идёт ШАЗАМ', 'все другие эффекты снимаются (кроме огня, воды и снежного напора). Щит, замедление, сжатие, ускорение и особые угощения не появляются. Еда и напитки не приближают переедание и головокружение. Волшебное перо только наполняет силы. Силы тратятся как обычно.'))
            + sec('fa-face-dizzy', '#FB923C', 'Состояния',
                row('fa-burger', '#FB923C', `Переедание · ${num(c.overeatSec * skDur('food'))} с`, `${capFirst(every(c.overeatEvery + skTrig('food'), 'f', 'порция'))} еды вызывает переедание. Еда суммируется, два яблока равны одной порции. Сова становится крупнее, быстрее падает и тратит больше сил на взмах.`)
                + row('fa-martini-glass-citrus', '#2DD4BF', `Головокружение · ${num(c.drunkSec * skDur('drunk'))} с`, `${capFirst(every(c.drunkEvery + skTrig('drunk'), 'm', 'напиток'))} вызывает головокружение. Сову качает вверх и вниз.`));
    }

    function buildDanger() {
        const c = CFG(), K = V.crystal(), W = V.water(), lv = LV();
        const per = lvChips((l, i) => (K.PER_PIPE && K.PER_PIPE[i]) || 1);
        const f = c.crystalFreq | 0;
        const plan = f <= 0 ? 'до шести раз за тему. Одна опасность за первые два уровня сложности, две за средние и три за последние'
            : (f === 1 ? 'по 1 разу на каждом уровне' : 'по 2 раза на каждом уровне');
        const sf = has(() => WX.FREQ[Math.max(0, Math.min(3, c.stormFreq | 0))]);
        const stormNone = sf && sf.none > 0 ? ' А бывает — ни разу за полёт.' : '';
        const dmg = K.HIT_DMG === 0.5 ? 'пол-сердца' : `${num(K.HIT_DMG)} сердца`;
        return sec('fa-heart-crack', '#F43F5E', 'Удары',
                row('fa-heart-crack', '#F43F5E', 'Трубы, земля и верхний край', 'удар отнимает сердце, потом около 2 секунд сова неуязвима.')
                + row('fa-skull', '#E11D48', 'Полтора сердца или меньше', 'удар заканчивает полёт и сжигает попытку.')
                + row('fa-battery-empty', '#FB923C', 'Кончились силы', 'тоже минус сердце, а силы снова полные.')
                + row('fa-shield-halved', '#22C55E', 'Спасают', 'щит и ШАЗАМ.'))
            + sec('compress', '#D946EF', 'Сжатие',
                row('compress', '#D946EF', `Значок сжатия · ${c.compressSec} с`, 'проходы между трубами заметно уже. Сжатие бывает и штрафом секретной звезды.')
                + row('fa-gauge-high', '#A855F7', 'С уровнем', 'проходы понемногу сужаются и сами по себе.'))
            + sec('fa-fire', '#FF4A3D', 'Опасные трубы',
                row('fa-fire', '#FF4A3D', `Значок с огнём · ${K.SEC} с`, 'шляпки труб краснеют, и из труб вылетают огненные шары — пролетают проём насквозь, в другую трубу.')
                + row('fa-heart-crack', '#F43F5E', 'Попал шар', `минус ${dmg} и около секунды неуязвимости. Если сердце одно или меньше — конец полёта.`)
                + p('Сколько шаров летит из одной трубы сразу (на высоких уровнях они ещё и вылетают чаще):') + per
                + row('fa-shield-halved', '#22C55E', 'Щит', 'отбивает шары, ШАЗАМ сбивает их.'))
            + sec('fa-droplet', '#38BDF8', 'Водонапор',
                row('fa-droplet', '#38BDF8', `Значок-капля · ${W.SEC} с`, 'из каждой верхней трубы в нижнюю льётся поток воды.')
                + row('fa-arrow-down', '#7DD3FC', 'Напор', 'вода не ранит, но сбивает сову вниз — прямо к нижней трубе. С уровнем поток шире и напор сильнее.')
                + row('fa-bolt', '#FACC15', 'Помогает', 'на ускорении сова режет воду, щит сносит слабее, ШАЗАМ пробивает поток насквозь.')
                + row('fa-snowflake', '#B5E4FF', 'Мокрая и замёрзшая', 'сова обрастает льдом и тяжелеет (в щите лёд не налипает).'))
            + sec('fa-snowflake', '#B7ECFF', 'Снежный напор',
                row('fa-snowflake', '#B7ECFF', `Снежинка · ${SNOWJET.SEC} с`, `на карте «Северное сияние» струя сносит сову вниз. Каждая труба при попадании добавляет ${SNOWJET.FREEZE_SEC} с заморозки. Снежная струя ослабляет взмахи, но не запирает сову в глыбе. Общий предел — ${SNOWJET.MAX_FREEZE_SEC} с.`)
                + row('fa-shield-halved', '#22C55E', 'Защита', 'щит защищает от замерзания в струе. Ускорение ослабляет напор, с ШАЗАМом можно пролететь насквозь.'))
            + sec('fa-dice', '#FB923C', 'Как чередуются опасности',
                p(`На карте «Северное сияние» огонь чередуется со снегом, на остальных пяти — с водой. Всего ${plan}.`))
            + sec('fa-paw','#FFE08E','Редкие встречи',
                row('fa-spider','#C3EDFF','Ночной лес','паутина между пнями задержит сову на 1,6 с. Три тапа помогут вырваться раньше. Щит и ШАЗАМ разрывают сеть с ходу. Птицы просто любопытные.')
                + row('fa-leaf','#64EAB2','Ночные джунгли','улыбчивая обезьянка может бросить банан. Поймай его, чтобы вернуть 10% сил без переедания. Хмурая бросает камешки. Первые два попадания за полёт отнимают до 5% сил каждое, третье — полсердца. Затем счёт начинается заново. Последние полсердца останутся. Щит и ШАЗАМ защищают от попаданий.')
                + row('fa-eye','#FFCA80','Ночная пустыня','змеи на колоннах поглядывают на сову. Они безобидны.'))
            + sec('fa-cloud-bolt', '#A5B4FC', 'Погода',
                row('fa-cloud-showers-heavy', '#A5B4FC', 'Погода', `непогода длится 30–45 секунд. В городе, парке и лесу дождь бывает от мороси до грозы, а в джунглях часто льёт стеной.${stormNone}`)
                + row('fa-snowflake', '#91E9EB', 'Северное сияние', 'в горах вместо дождя идёт снег. Молний и грома здесь нет.')
                + row('fa-wind', '#FFBB74', 'Пустыня', 'песчаная буря надвигается около 20 секунд, держится 30–45 секунд и постепенно стихает. Сова остаётся сухой.')
                + row('fa-umbrella', '#7DD3FC', 'Дождь и снег', 'сами по себе не отнимают сердца. Головокружение проходит быстрее, а замёрзшая сова покрывается льдом и тяжелеет.'));
    }

    function buildLevels() {
        const lv = LV(), dr = V.drain(), n = lv.length;
        const rows = lv.map((l, i) => `<tr><td>${lvChip(i)}</td><td>${V.levelStart(i)}</td><td>×${num(l.speedMult)}</td><td>×${num(dr[i] || 1)}</td><td>${Math.round(l.negChance * 100)}%</td></tr>`).join('');
        return sec('fa-gauge-high', '#84CC16', 'Уровни',
                p(`Уровень зависит от того, сколько знаков вопроса собрано в теме. На шкале ${n} ступеней по четыре знака.`)
                + `<div class="ru-tblw"><table class="ru-tbl"><thead><tr><th>Уровень</th><th>вопросы от</th><th>Скорость</th><th>Силы</th><th><i class="fa-solid fa-star"></i> штраф</th></tr></thead><tbody>${rows}</tbody></table></div>`
                + row('fa-floppy-disk', '#22C55E', 'Проиграл', 'уровень сохраняется — продолжаешь с него.')
                + row('fa-trophy', '#FACC15', 'Победил', 'при повторном прохождении этой темы начнёшь с первого уровня. Лучший результат сохранится.'))
            + sec('fa-arrow-trend-up', '#FB923C', 'Что растёт с уровнем',
                row('fa-gauge-high', '#FACC15', 'Скорость', 'полёт и темп музыки быстрее.')
                + row('fa-feather-pointed', '#67E8F9', 'Расход сил', 'силы уходят быстрее.')
                + row('compress', '#D946EF', 'Проходы', 'между трубами уже.')
                + row('fa-circle-question', CATEGORIES.question.color, 'Знаки вопроса', 'попадаются реже.')
                + row('fa-star', '#FFD700', 'Секретная звезда', 'чаще штрафует.')
                + row('fa-fire', '#FF4A3D', 'Огонь и вода', 'шаров больше и они чаще, поток воды сильнее.')
                + row('fa-coins', '#FFC53D', 'Монеты на пути', 'дороже:') + lvChips((l, i) => V.coinOnPath(i)));
    }

    // уровень совы и навыки — числа берутся из js/profile.js
    function buildProf() {
        if (typeof PF_SK === 'undefined') return '';
        const need = [1, 2, 3, 4, 9].map(l => `<span class="ru-chip" style="--c:#C084FC">${l} → ${l + 1} <em>${pfNeed(l)}</em></span>`).join('');
        const costs = (t, col) => PF_SK_COST[t].pts.map((p, i) => `<span class="ru-chip" style="--c:${col}">${i + 1}-я · ур. ${PF_SK_COST[t].levels[i]} <em><i class="fa-solid fa-graduation-cap"></i>${p} · <i class="fa-solid fa-coins"></i>${PF_SK_COST[t].coins[i]}</em></span>`).join('');
        const names = (t) => PF_SK.filter(s => s.tier === t).map(s => s.name).join(', ');
        return sec('fa-star', '#C084FC', 'Уровень совы',
                row('fa-user', '#C084FC', 'Профиль', 'плашка вверху главного меню: сова, ник и уровень. Нажми — откроется окно совы.')
                + row('fa-graduation-cap', '#C084FC', 'Первое обучение', `+${PF_XP.tutorial} опыта и ${coinsW(PF_XP.tutorialCoins)}. Повторять можно без награды.`)
                + row('fa-feather-pointed', '#67E8F9', 'В полёте', `+${PF_XP.question} опыта за каждый знак вопроса, +${PF_XP.firstWin} за первую победу дня и +${PF_XP.win} за каждую следующую.`)
                + row('fa-arrow-trend-up', '#FFB25C', 'Дневной лимит', `За полёты можно заработать до ${PF_XP.flightLimit} опыта в день. Дальше знаки по-прежнему засчитываются, а за финиш получаешь вращение рулетки.`)
                + row('fa-comments', '#38BDF8', 'Вопросы дня', `до ${pfQuizLimit()} опыта в день за верные ответы. Награды по сложности смотри в разделе «Вопросы дня и монеты».`)
                + row('fa-infinity', '#5EEAD4', 'Не сгорает', 'уровень копится всегда — новый день его не сбрасывает.')
                + row('fa-stairs', '#C084FC', 'До нового уровня', 'каждый следующий требует больше опыта:') + `<div class="ru-chips">${need}</div>`
                + row('fa-gift', '#FFC53D', 'Награда за уровень', `очко обучения и ${coinsW(pfCoinsFor(2))} на 2-м (+5 за уровень до ${pfCoinsFor(PF_LV_MAX)} монет). На каждом 5-м — 2 очка.`))
            + sec('fa-graduation-cap', '#4ADE80', 'Навыки',
                row('fa-graduation-cap', '#C084FC', 'Очки обучения', 'тратятся во вкладке «Навыки» вместе с монетами. У навыка 5 ступеней, для каждой нужен определённый уровень совы.')
                + row('fa-seedling', '#7DD3FC', 'Простые навыки', `${names('minor')}:`) + `<div class="ru-chips">${costs('minor', '#7DD3FC')}</div>`
                + row('fa-gem', '#FFC53D', 'Сильные навыки', `${names('major')} — на них надо копить:`) + `<div class="ru-chips">${costs('major', '#FFC53D')}</div>`
                + PF_SK.map(s => row(s.icon, s.col, s.name, (s.step + (s.top ? ' ' + s.top : '')).replace(/\.$/, '').replace(/^./, c => c.toLowerCase()) + '.')).join('')
                + row('fa-scale-balanced', '#94A3B8', 'Баланс', 'навыки облегчают полёт понемногу — сложность игры остаётся.'));
    }

    function buildQuiz() {
        const L = V.quizLevels(), N = V.quizPerDay();
        const lchips = `<div class="ru-chips">${L.map(l => `<span class="ru-chip" style="--c:${l.col}">${l.name} · ур. ${l.level} <em><i class="fa-solid fa-coins"></i>${l.coins} · ${PF_XP.quiz[l.id]} опыта</em></span>`).join('')}</div>`;
        const lv = LV(), c0 = V.coinOnPath(0), c1 = V.coinOnPath(Math.max(0, lv.length - 1));
        const prizes = Object.values(V.prizes()).filter(p=>p.coins);
        return sec('fa-calendar-day', '#38BDF8', 'Вопросы дня',
                row('fa-list-ol', '#38BDF8', `${N} ${pl(N, ['вопрос', 'вопроса', 'вопросов'])} в день`, `Два подхода в день. Перерыв после первого подхода — 3 часа, с 20-го уровня совы — 2 часа. В полночь начинается новый день, остаток не переносится. Размер подхода зависит от уровня совы и фиксируется при первом вопросе. ${QZ_BATCH_LEVELS.map(l=>'Ур. '+l+' — '+qzSizeForLevel(l)).join(' · ')}.`)
                + row('fa-clock', '#FACC15', 'Время', `${secN(V.quizRead())} на чтение. Затем нажми на вариант ответа или на кружок с его буквой. Время на ответ зависит от сложности. ${V.quizTimes()}.`)
                + row('fa-layer-group', '#A855F7', 'Тема и сложность', 'В «Обо всём» на старте по 10 вопросов из каждой темы, всего 240. Фото и эмблемы входят в свои темы. Пройди тему в полёте, чтобы выбирать её отдельно. «Суперлайт» доступен сразу, другие сложности открываются с ростом уровня совы. Вопросы не повторяются.')
                + row('fa-layer-group','#ffc968','Моя подборка','с 10-го уровня выбери две или больше открытых тем. Во всех режимах общие вопросы, лимит и награды. Когда вопросы заканчиваются, пройди тему в полёте или выбери другую сложность.')
                + row('fa-coins', '#FFC53D', 'За верный ответ', 'монеты и опыт по сложности:') + lchips
                + row('fa-fire', '#FE7600', 'Бонусы за день', `+${QZ_STREAK_COINS} монет за первую серию из ${QZ_STREAK} верных ответов подряд и ещё +${QZ_PERFECT_COINS} за первый подход без ошибок. Каждый бонус начисляется один раз за день.`)
                + row('fa-door-open', '#C4A1FF', 'Выйти', 'можно между вопросами. Закрыл окно посреди вопроса — он засчитан как неотвеченный.'))
            + sec('fa-book-open', '#C4A1FF', 'Моя коллекция',
                row('fa-layer-group', '#C084FC', 'За полёты', 'каждое прохождение темы даёт до 24 новых вопросов, до 6 на каждом уровне сложности. Тему можно проходить снова, пока не откроешь все вопросы.')
                + row('fa-eye', '#67E8F9', 'Разбор', 'на экране выбора темы нажми «Моя коллекция». Там можно посмотреть только сыгранные вопросы, ответы и пояснения.'))
            + sec('fa-trophy', '#FFC53D', 'Цели в профиле',
                row('fa-calendar-day', '#67E8F9', 'Испытания', 'каждый день в профиле в разделе «Цели» появляются три задания. Забери до 25 монет за их выполнение до полуночи.')
                + row('fa-medal', '#FFC53D', 'Достижения', 'получай разовые награды за победы, звёзды и верные ответы.'))
            + sec('fa-coins', '#FFC53D', 'Где взять монеты',
                row('fa-circle-question', '#38BDF8', 'Вопросы дня', 'за верные ответы.')
                + row('fa-layer-group', '#C084FC', 'За ступени', stageReward())
                + row('fa-coins', '#FFD66B', 'Значок монет', `От ${c0} до ${c1} монет. Каждая ступень навыка «Монетный нюх» добавляет 4% к находкам. Доли монеты копятся.`)
                + (prizes.length ? row('fa-dice', '#F472B6', 'Рулетка', prizes.map(p=>coinsW(p.coins)).join(' / ')+'.') : '')
                + row('fa-piggy-bank', '#22C55E', 'Не сгорают', 'монеты остаются и на следующий день. Тратятся в лавке.'));
    }

    function buildShop() {
        const items = typeof SHOP_ITEMS !== 'undefined' ? SHOP_ITEMS : [];
        const NOTE = { life: 'После гибели добавится к стартовым сердцам следующей попытки.', hearts: 'Сразу даёт 6 полных сердец. Повторно купить или выиграть бонус можно после гибели.', stamina: 'Сразу восполняет силы. В лавке можно увеличить запас до 200%.' };
        const shopRows = items.map(it => row(it.icon, it.col, it.name, `${it.inv ? 'Эффект в запас: до 3 штук, включается кнопкой сбоку экрана, когда нужно (сторону выбираешь в настройках).' : it.desc + '.'}${NOTE[it.key] ? ' ' + NOTE[it.key] : ''}`, coin(it.price))).join('');
        const P = V.prizes();
        const prizeRows = weights => Object.keys(weights).sort((a,b)=>weights[b]-weights[a]).map(k =>
            row(P[k].icon,P[k].col,capFirst(P[k].title),GOLD_FUND[k]?'в месяц '+GOLD_FUND[k]+' шт.':'',
            `<span class="ru-pct">${String(weights[k]/1000).replace('.',',')}%</span>`)).join('');
        return sec('fa-store', '#FFC53D', 'Лавка',
                p('В разделе «Помощь» можно купить попытку, пополнить сердца или увеличить запас сил. Усиления сохраняются при переходе между картами до конца попытки. В разделе «В запас» продаются золотые вращения и эффекты для полёта. Нажми на цену, затем подтверди покупку.') + shopRows)
            + sec('fa-shirt', '#C084FC', 'Облик совы',
                p('В профиле открой «Гардероб». Оперение, головные уборы и очки остаются у тебя. Собери свой образ, нажми «Сохранить» и дай ему название. В разделе «Образы» выбери его и нажми «Надеть». Цвет оправы и наушников меняется бесплатно. Значок цепочки подбирает цвет наушников в тон очкам. Точка у аватара подскажет, когда в гардеробе появится обновка. Новые вещи можно примерить и купить в лавке в разделе «Облик».')
                + row('fa-star', '#FFC53D', 'За достижения', '«Заря» доступна за первую победу, очки «Знаток» — за 100 верных ответов в «Вопросах дня». Выбери награду и нажми «Получить и надеть».')
                + row('fa-crown', '#FFC53D', 'Корона из лавки', 'пока доступна только для примерки. Золотую корону, очки, алмазное оперение и эффекты взмаха можно выиграть в золотой рулетке. Выбери «Взмах» в гардеробе. Внешность не меняет способности совы.'))
            + sec('fa-dice','#ffcf69','Золотая рулетка',
                p('Первый финиш в каждой теме месяца даёт золотое вращение. За темы можно получить до 24 вращений в месяц. Нажми на золотые кости над темами, чтобы увидеть прогресс. Первого числа все темы снова дают золотые вращения. Запас переносится.')
                + p(`Ещё одно золотое вращение можно купить в лавке за ${coinsW(V.price('spin'))}, если в запасе есть место. Покупка не влияет на награды за темы.`)
                + p('Крути сразу или сохрани на потом. Если запас полон, новое вращение нужно использовать, чтобы продолжить полёты. Накопленные останутся у тебя.')
                + p('Сколько вращений можно хранить на разных уровнях совы')
                + '<div class="ru-chips">'+GOLD_LEVELS.map((l,i)=>'<span class="ru-chip">Ур. '+l+' · '+(i+1)+'</span>').join('')+'</div>'
                + p('Проходки, скидки и сертификаты пока тестовые. Все доступны с начала месяца. Когда карточки приза заканчиваются, он исчезает до следующего месяца. Уже полученные вещи не повторяются. Вместо выбывшего приза выпадает 300 монет.')
                + prizeRows(GOLD_WEIGHTS))
            + sec('fa-dice', '#F472B6', 'Обычная рулетка',
                p(`За каждое повторное прохождение в этом месяце — одно обычное вращение. Вращения не сгорают.`)
                + prizeRows(NORMAL_WEIGHTS))
            + sec('fa-gift','#ffbe65','Замены в обеих рулетках',
                p('Если бонус не помещается в запас или уже достигнут лимит, вместо него выпадут монеты. Шансы остальных призов сохраняются.')
                + row('fa-circle-info', '#C4A1FF', '', 'Щит, ускорение, замедление и ШАЗАМ попадают в запас. Если уже есть три заряда, получишь 150 монет за щит, 300 за ШАЗАМ или 100 за ускорение и замедление. При полных сердцах вместо «+1 жизнь» получишь 100 монет. Шесть сердец действуют до потери попытки. Если максимум уже 6, получишь 300 монет. При 200 силах вместо прибавки получишь 150 монет, при 99 попытках вместо ещё одной — 300. Результаты сохраняются в «Истории». Проходки и сертификаты пока доступны только как карточки на этом устройстве.'));
    }

    // ---------- отрисовка ----------
    let cur = 'main';
    function renderTabs() {
        tabsEl.innerHTML = TABS.map(t => `<button type="button" class="ru-tab${t.id === cur ? ' on' : ''}" data-ru-tab="${t.id}" role="tab" aria-selected="${t.id === cur}" style="--c:${t.c}"><i class="fa-solid ${t.icon}"></i><span>${t.name}</span></button>`).join('');
    }
    function renderPane() {
        const t = TABS.find(x => x.id === cur) || TABS[0];
        let html = '';
        try { html = t.build(); } catch (e) { html = p('Не удалось показать раздел.'); }
        paneEl.innerHTML = html;
        paneEl.classList.remove('ru-in'); void paneEl.offsetWidth; paneEl.classList.add('ru-in');
    }
    function selectTab(id, smooth) {
        if (!TABS.some(t => t.id === id)) id = 'main';
        const same = id === cur && paneEl.childElementCount;
        cur = id;
        tabsEl.querySelectorAll('.ru-tab').forEach(b => { const on = b.dataset.ruTab === id; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
        syncSectionTabs(tabsEl, smooth);
        if (same) { win.scrollTo({top:0, behavior:'smooth'}); return; }
        renderPane();
        win.scrollTop = 0;
        try { Haptics.flap(); } catch (e) {}
    }
    // низкое окно (с учётом масштаба интерфейса) — шапка компактнее, чтобы тексту оставалось место
    function syncCompact() {
        const z = parseFloat(getComputedStyle(win).zoom) || 1;
        win.classList.toggle('ru-compact', (window.innerHeight - 24) / z < 720);
    }
    function onOpen() {
        syncCompact();
        renderTabs();
        win.style.transition = 'none'; win.style.height = '';
        renderPane(); win.scrollTop = 0;
        void win.offsetHeight; win.style.transition = '';
        requestAnimationFrame(() => { syncSectionTabs(tabsEl); });
    }

    tabsEl.addEventListener('click', (e) => {
        const b = e.target.closest('.ru-tab'); if (!b) return;
        e.stopPropagation();
        selectTab(b.dataset.ruTab, true);
    });
    window.addEventListener('resize', () => { if (!modal.classList.contains('hidden')) { syncCompact(); } });
    // окно открыли (ui.js снимает класс hidden) — собираем текст заново из текущих значений
    let wasOpen = !modal.classList.contains('hidden');
    new MutationObserver(() => {
        const open = !modal.classList.contains('hidden');
        if (open && !wasOpen) onOpen();
        wasOpen = open;
    }).observe(modal, { attributes: true, attributeFilter: ['class'] });
    if (wasOpen) onOpen();
    window.rulesSelectTab = (id) => selectTab(id, !modal.classList.contains('hidden'));
})();
