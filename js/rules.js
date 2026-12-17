// Общая лента разделов. Прокручивается только лента, положение окна не меняется.
function syncSectionTabs(list, smooth = false) {
    if (!list) return;
    const nav = list.parentElement;
    const panel = nav.closest('#rlWin,#pfWin,#shScroll,#shWin,#qzWin,.adm-panel');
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
            // В правилах вертикальное колесо листает текст даже над вкладками.
            if (panel.id === 'rlWin' && panel.scrollHeight > panel.clientHeight && !e.shiftKey) return;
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
(function () {
    const modal = document.getElementById('rulesModal');
    const win = document.getElementById('rlWin');
    if (!modal || !win) return;
    const tabsEl = document.getElementById('ruTabs'), paneEl = document.getElementById('ruPane');
    if (!tabsEl || !paneEl) return;
    const plural = (n, words) => n + ' ' + ruPlural(n, words);
    const coins = n => plural(n, ['монета', 'монеты', 'монет']);
    const time = seconds => Number(seconds.toFixed(2)).toLocaleString('ru') + ' с';
    // Крупные знаки без теней внутри рисунка.
    const symbols = {
        infinite: '<path d="M1.8 18.5 15 5.3 4.1 14.1C1.7 7.1 9.7.7 19 .7q1.2 0 1 1.3-.4 3.4-1.6 6.1l-4.1 1h3.5q-1.5 3.1-4.7 4.5l-3.1.1 1.8.6q-2.6.9-5 .3L3 19.7a.87.87 0 0 1-1.2-1.2Z"/><path d="M15.7 19.2c-1.6-2-2.6-3.1-4-3.1a3.1 3.1 0 1 0 0 6.2c3.1 0 4.9-6.2 8-6.2a3.1 3.1 0 1 1 0 6.2c-1.4 0-2.4-1.1-4-3.1Z" stroke="#fff" fill="none" stroke-width="1.85"/>',
        'fa-compress': '<path d="M12 1V10M8 6L12 10L16 6M12 23V14M8 18L12 14L16 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
        down: '<path d="M12 3v17M4 13l8 8 8-8" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>',
        'fa-heart': '<path d="M12 21.8C10 20 1 13.8 1 8.2 1 2 8 .1 12 5.5 16 .1 23 2 23 8.2c0 5.6-9 11.8-11 13.6Z"/>',
        'fa-dice': '<rect x="1" y="1" width="22" height="22" rx="5"/><g fill="#301b39"><circle cx="6.5" cy="6.5" r="2"/><circle cx="17.5" cy="6.5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="6.5" cy="17.5" r="2"/><circle cx="17.5" cy="17.5" r="2"/></g>'
    };
    function ruleIcon(key) {
        const art = key.startsWith('meal-') ? routeFood.svg(key,34)
            : symbols[key]
            ? `<svg viewBox="0 0 24 24" fill="currentColor">${symbols[key]}</svg>`
            : `<i class="fa-solid ${key}"></i>`;
        return `<span class="ru-symbol" data-icon="${key}" aria-hidden="true">${art}</span>`;
    }
    const paragraph = text => `<p>${text}</p>`;
    const fold = (id, label, content) =>
        `<details data-rule="${id}"><summary>${label}</summary><div class="ru-more">${content}</div></details>`;
    const section = (icon, title, content, tone = '#c9acff') =>
        `<section class="ru-section" style="--tone:${tone}"><h3>${ruleIcon(icon)}${title}</h3>${content}</section>`;
    const hint = (icon, color, name, ...lines) =>
        `<div class="ru-hint" style="--tone:${color}">${ruleIcon(icon)}<p><b>${name}</b>${lines.map(line => `<span>${line}</span>`).join('')}</p></div>`;
    const token = (key, text) => {
        const item = CATEGORIES[key];
        return hint(item.faClass, item.color, item.name, text);
    };
    const topicCount = n => plural(n, ['тема','темы','тем']);
    const questionCount = n => plural(n, ['вопрос','вопроса','вопросов']);

    function buildMain() {
        const tap = 'Тап или клик';
        const count = plural(CITIES.length, ['карта','карты','карт']);
        return `<section class="ru-target">
                <h2>${ruleIcon('fa-flag-checkered')}Цель игры</h2>
                <p>Пройти все ${count} и открыть ${topicCount(FLIGHT_TOPICS.length)} в «Вопросах дня».</p>
                <p>Каждая пройденная тема даёт одно вращение рулетки с призами.</p>
            </section>`
            + section('fa-feather-pointed', 'Как открыть тему',
                paragraph(`Игрок выбирает карту и одну из ${CITIES[0].topics.length} тем. В полёте нужно провести сову между препятствиями и собрать <strong>${FLIGHT_GOAL} знаков вопроса за 7 туров</strong>.`)
                + `<div class="ru-fly">
                    <div>${ruleIcon('fa-hand-pointer')}<b>${tap}</b><span>Взмах вверх</span></div>
                    <div>${ruleIcon('down')}<b>Без нажатий</b><span>Снижение</span></div>
                </div>`
                + paragraph('Тему можно пройти за несколько попыток. Если к полуночи попыток не останется, заново придётся начать только ту тему, где потерял последнюю попытку.'), '#c69aff')
            + section('fa-comments', 'Вопросы дня',
                paragraph('Сначала доступна только подборка <b>«Обо всём»</b> — по 10 вопросов из каждой темы.')
                + paragraph('Пройденную тему можно выбрать отдельно. Каждое прохождение добавляет до 20 новых вопросов.'), '#70ddff')
            + section('fa-map-location-dot', 'Следующая карта',
                paragraph('Пройди одну тему, чтобы открыть следующую карту. Крутить рулетку для этого не нужно.'), '#ffc65f')
            + section('fa-coins', 'Монеты и опыт',
                paragraph('Полёты и верные ответы приносят опыт и монеты. Опыт повышает уровень совы. Монеты нужны для навыков, усилений и нарядов.'), '#75edbc')
            + fold('themes', 'Карты и темы', CITIES.map(c =>
                hint(c.park ? 'fa-gamepad' : 'fa-' + c.icon, c.color, c.name,
                    c.topics.map(id => qzTheme(id).name).join(', '))).join(''));
    }

    function buildFlight() {
        const c = ADMIN_CFG;
        const effects = [
            'Сова кувыркается и быстрее падает.',
            'После взмаха возможен второй, более слабый. На высоких сложностях он случается чаще.',
            null,
            'Укус сверху толкает сову вниз, снизу — вверх. Чем выше сложность, тем чаще укусы. Щит отбивает пчёл. При зарядке ШАЗАМа рой разлетается.' + (skRank('cold') === 5 ? '' : ' Каждый пятый укус одного роя сразу отнимает полсердца. Удары о щит не считаются.'),
            'Изображение плывёт, сила взмахов меняется.',
            'Прозрачные колонны и значки — миражи. Сквозь них можно пролететь.'
        ];
        const attempts = plural(c.attempts, ['попытка', 'попытки', 'попыток']);
        const everyNth = n => n === 1 ? 'Каждое' : 'Каждое ' + n + '-е';
        return section('fa-circle-question', 'Цель полёта',
                paragraph('Собери ' + FLIGHT_GOAL + ' знаков вопроса с искрами за 7 туров. На паузе нажми ⓘ, чтобы посмотреть цели.'), '#79dbff')
            + section('fa-gem', 'Кристаллы',
                paragraph('Собери 10 кристаллов за один или несколько полётов по одной теме, чтобы открыть коллекционную фигурку! Кристаллы появляются случайно. Для финиша они не нужны.')
                + paragraph('После ' + FIND_AT + '-го знака может появиться майка. Подбери её, чтобы открыть вещь этой темы в гардеробе. Шанс появления — 10%, а при ' + pfFmt(FlightScore.thresholds[2]) + ' очках без потери попытки — 25%. Если пропустишь, попробуй в следующем полёте.'), '#ffcd5f')
            + section('fa-heart', 'Сердца и силы',
                paragraph('При ударе или потере всех сил сова теряет сердце. Даже с половиной сердца можно лететь дальше. Когда сердец не остаётся, попытка заканчивается.')
                + paragraph('Перья и напитки восполняют силы. Еда возвращает полсердца.'), '#ff668b')
            + section('fa-rotate-right', `${attempts} в день`,
                paragraph('Попытка тратится только при поражении. Запас обновляется в полночь. Ещё попытки можно купить или выиграть.'), '#ffbb61')
            + fold('bonus', 'Значки и их действие',
                token('heart', 'Возвращает одно сердце.')
                + token('stamina', 'Добавляет 50 единиц сил.')
                + hint('infinite','#63edff','Волшебное перо',`Полный запас сил на ${time(c.infiniteSec)}. ${everyNth(c.feathersForMax)} перо увеличивает запас на 20 до конца попытки.`)
                + token('shield', `В течение ${time(shieldSecs())} сова отскакивает от препятствий без потери сердец.`)
                + token('slowmo', `Замедляет полёт на ${time(c.slowSec)}.`)
                + token('speedup', `Ускоряет полёт на ${time(c.speedSec)}. Молния и песочные часы отменяют действие друг друга.`)
                + hint('fa-bolt-lightning','#ffa031','ШАЗАМ',`${everyNth(shzEvery())} ускорение позволяет пролетать сквозь препятствия и притягивать значки. До конца отсчёта нужно вернуться в проём.`)
                + token('compress', `На любой карте проходы между препятствиями становятся уже на ${time(c.compressSec)}.`)
                + hint('fa-star','#ffd65e','Секретная звезда', 'Даёт случайный бонус или штраф. С ростом сложности риск штрафа увеличивается.'))
            + fold('food', 'Еда и напитки',
                paragraph('Еда возвращает полсердца, напитки пополняют силы. От переедания сова тяжелеет и тратит больше сил. От избытка напитков её качает. Морс, кокосовая вода, мятный чай и вода из оазиса только восстанавливают силы.')
                + hint('meal-egyptBeer','#FFB546','Египетское пиво','В пустыне даёт 10% сил и учитывается в шкале опьянения.')
                + hint('meal-oasisWine','#FF6399','Вино оазиса','Только у кобры. Сразу опьяняет и отнимает 10% сил.')
                + `<dl class="ru-list"><dt>До переедания</dt><dd>${plural(c.overeatEvery + skTrig('food'), ['порция','порции','порций'])}</dd>
                    <dt>До опьянения</dt><dd>${plural(c.drunkEvery + skTrig('drunk'), ['напиток','напитка','напитков'])}</dd></dl>`
                + paragraph('Два лесных яблока считаются за одну порцию. Чем больше дуг вокруг значка, тем ближе эффект. Три мигающие дуги означают, что этот предмет его вызовет.'))
            + fold('special', 'Особые угощения',
                paragraph(`Угощение на пути даёт 20 единиц сил. Кроме мухоморов, каждое угощение действует по общему правилу. ${everyNth(c.freezeEvery + skTrig('cold'))} отмечено тремя дугами и вызывает особый эффект.`)
                + CITIES.map((city, i) => {
                    if (i===2) return '';
                    const item = routeFood.get('icecream',i);
                    const description=i===3 ? 'Галлюцинации после '+(3+skTrig('cold'))+' мухоморов. Считаются и грибы от белок. '+effects[4] : i===4 ? 'В джунглях сову клонит в сон, она быстрее снижается. Частые тапы ненадолго отсрочат сон. Когда сова сядет, тапни по ней трижды.' : effects[i];
                    return hint(item.faClass, item.color, item.name, description);
                }).join(''))
            + fold('danger', 'Опасности на картах',
                hint('fa-bugs','#ffbf47','Улей', 'Облетай улей и пчёл вокруг него. Заденешь их — рой бросится в погоню. '+effects[3])
                + hint('fa-leaf','#73e4bc','Лесные угощения','Медовые соты дают 20 единиц сил. Добрая белка бросает мухомор, злая — шишку. Попадание шишки отнимает полсердца.')
                + hint('fa-spider','#a7dfff','Ночной лес', 'Паутина между пнями задерживает сову. Чтобы быстрее выбраться, нужно от 2 до 4 взмахов. Чем выше сложность, тем крепче нить. Щит защищает от удара о пень. Только ШАЗАМ рвёт паутину сразу.')
                + hint('fa-fire','#ff9359','Ночной город', 'Только здесь значки огня, капли и снежинки включают ловушки в трубах. Огонь отнимает полсердца. Вода и снег сносят вниз, а снег ещё и ослабляет взмахи.',
                    'Щит отбивает огненные шары, ослабляет напор струй и защищает от заморозки.')
                + hint('fa-robot','#ff485b','Парк будущего','Подберёшь значок робота — дрон взлетит. Красный щурится и стреляет лазером (−½ сердца). Жёлтый отлетает назад и таранит (−5 сил). Иногда вместо атаки дрон перехватывает один бонус или знак вопроса перед совой. Собранные вопросы и кристаллы в безопасности.')
                + hint('fa-snowflake','#7aeaff','Северное сияние','Лови рыбок от тюленя! Обычная возвращает полсердца, золотая — до двух сердец.',
                    'Уворачивайся от бросков пингвинов. Бутылка отнимает одно сердце. Снежок отнимает полсердца и на 5 секунд ослабляет взмахи. Если попадёт ледышка, быстро жми на глыбу. Промедлишь — начнёшь терять сердца.')
                + hint('fa-sun','#ffd37a','Ночная пустыня','Светящиеся глаза кобры предупреждают об иллюзии. Следи за золотой рябью. Под маской может быть другой предмет или пустышка. Вино оазиса сразу опьяняет и отнимает 10% сил.')
                + hint('fa-leaf','#69edac','Ночные джунгли', 'Обезьянки бросают бананы и камни. Пойманный банан возвращает полсердца. Банан в проёме даёт ещё 5 единиц сил. Камень отнимает от 5 до 10 единиц сил. Каждое третье попадание вместо сил отнимает полсердца, в шестом и седьмом турах — каждое второе.')
                + hint('fa-cloud-bolt','#a5b4fc','Погода','Под дождём быстрее проходит опьянение. Если мокрая сова замёрзнет, на крыльях нарастёт лёд и сова начнёт падать быстрее.'))
            + fold('levels', 'Туры и пауза',
                paragraph('С каждым туром полёт ускоряется, а проходы сужаются. После поражения прогресс сохраняется. Повторное прохождение начинается с первого тура.')
                + paragraph('После паузы полёт продолжится с того же места, если оставить вкладку открытой и не менять карту или тему.'))
            + fold('score', 'Очки и звёзды', buildScore());
    }

    function buildScore() {
        const rows = FlightScore.thresholds.map((points,i) => {
            const stars = '<i aria-hidden="true" class="fa-solid fa-star"></i>'.repeat(i + 1);
            const label = plural(i + 1, ['звезда','звезды','звёзд']);
            return `<dt><span role="img" aria-label="${label}">${stars}</span></dt><dd>${pfFmt(points)} очков</dd>`;
        });
        return paragraph('Серии знаков без пропусков и пролёты без столкновений приносят больше очков. Расчёт можно посмотреть после победы, нажав на счёт.')
            + `<dl class="ru-list ru-stars">${rows.join('')}</dl>`
            + paragraph('Для третьей звезды нужно ещё и пройти тему без потери попытки. Терять сердца можно.');
    }

    function buildQuiz() {
        const day = quizDay();
        const size = day.start || day.limit;
        const second = day.start ? day.limit : qzSizeForLevel();
        const batches = size === second ? `По ${questionCount(size)} в каждом.`
            : `В первом ${questionCount(size)}, во втором — ${questionCount(second)}.`;
        return section('fa-comments','Вопросы дня',
                paragraph('В «Обо всём» вопросы из разных тем. Пройденную тему, например «Музыку», можно выбрать отдельно.'),'#75dcff')
            + section('fa-clock','Как отвечать',
                paragraph(`На чтение даётся ${time(QZ_READ)}. Когда кнопки загорятся, нужно нажать на ответ или его букву до конца отсчёта.`),'#ffbd67')
            + section('fa-calendar-day','Два подхода в день',
                paragraph(`${batches} Второй подход — через ${qzBreakHours()} ч после первого. В полночь лимит обновляется.`),'#bb9aff')
            + fold('quizRewards', 'Сложность и награды',
                paragraph('Чем выше уровень совы, тем больше вариантов сложности. Награда указана за один верный ответ.')
                + qzLevelsOn().map(l => hint('fa-clock',l.col, `${l.name} · ${time(qzSeconds(l.id))}`,`С ${l.level}-го уровня · ${coins(l.coins)} и ${PF_XP.quiz[l.id]} опыта`)).join('')
                + paragraph(`Раз в день за ${QZ_STREAK} верных ответов подряд начисляется ещё ${coins(QZ_STREAK_COINS)}, за подход без ошибок — ${coins(QZ_PERFECT_COINS)}.`))
            + fold('collection', 'Подборка и коллекция',
                paragraph('С 10-го уровня «Моя подборка» позволяет объединить две или больше открытых тем.')
                + paragraph('В «Моей коллекции» можно пересмотреть сыгранные вопросы, ответы и пояснения. Сыгранные вопросы не повторяются.'));
    }

    function buildWheel() {
        return section('fa-rotate-right','Обычная рулетка',
                paragraph('За каждую из первых трёх разных тем карты и за повторные прохождения ты получаешь обычное вращение.'),'#d0abff')
            + section('fa-dice','Золотая рулетка',
                paragraph('Пройди четвёртую тему той же карты за календарный месяц и получи золотое вращение. Первого числа отсчёт тем начинается заново.'),'#ffcd5f')
            + section('fa-gift','Как забрать приз',
                paragraph('После вращения нужно нажать «Забрать приз». Тестовые призы можно только сохранить в истории.'),'#ff94bc')
            + fold('wheel','Как отложить вращение',
                paragraph(`Лимит золотых вращений на твоём уровне — ${plural(goldLimit(), ['вращение','вращения','вращений'])}. Если место есть, награда сохраняется автоматически. Если запас полон, можно использовать новое вращение сразу или продолжить без него. Накопленные вращения сохранятся.`)
                + paragraph('Запас сохраняется и в следующем месяце. Кнопка с костями в главном меню открывает рулетку, а золотые кубики над темами открывают список наград за месяц.'))
            + fold('prizes','Что можно выиграть',
                paragraph('Обычная рулетка даёт попытки и помощь в полёте. Если все запасы полны, вращение сохранится. В золотой можно выиграть 300, 500, 700 или 1 000 монет, одно из пяти оперений или Ледяную корону. Призы на квиз и в бар пока тестовые.')
                + paragraph('Вещи не повторяются. Когда соберёшь все шесть, вместо вещи получишь 500 монет. Полученные призы видны в «Истории».'));
    }

    function buildProfile() {
        return section('fa-coins', 'Как заработать монеты',
                paragraph(`Подбирай золотые монеты в полёте. В зависимости от тура ты получаешь от 1 до 6 монет за значок без учёта навыков. Знаки вопроса дают опыт.`)
                + paragraph('Монеты также дают за верные ответы и задания. Ещё их можно выиграть в рулетке.'),'#ffce60')
            + section('fa-store', 'Лавка',
                paragraph('Нажми ⓘ у товара, чтобы узнать, как он работает. «Лёгкие крылья» снижают расход сил на 20%. Поставь полёт на паузу, нажми на домик и открой лавку. Выбери «Второе дыхание», чтобы сразу заполнить все сердца. Доступно один раз за попытку.')
                + paragraph(`«Искатель сокровищ» удваивает шанс появления кристалла в любой теме. В разделе «В запас» можно купить усиления. Кнопки усилений в полёте находятся сбоку.`),'#dfa0ff')
            + fold('prof','Уровень совы и навыки',
                paragraph(`Знак вопроса в полёте даёт ${PF_XP.question} очка опыта, первый финиш дня — ${PF_XP.firstWin}, следующие — по ${PF_XP.win}. Дневного лимита опыта нет.`)
                + paragraph('Нажми на имя в меню, чтобы открыть профиль. За новый уровень сова получает монеты и очки обучения.')
                + paragraph('В «Навыках» за очки обучения и монеты можно продлить действие щита или снизить расход сил. В «Целях» можно забрать награды за ежедневные испытания и посмотреть 51 достижение.'))
            + fold('shop','Гардероб и облик',
                paragraph('За все звёзды карты сова получает новое оперение и головной убор. Другие вещи можно примерить в лавке. Внешность совы меняется в гардеробе и не влияет на полёт.'));
    }

    const TABS = [
        { id: 'main', icon: 'fa-star', color: '#ffaf59', name: 'Главное', build: buildMain },
        { id: 'flight', icon: 'fa-feather', color: '#83e7ff', name: 'Полёт', build: buildFlight },
        { id: 'quiz', icon: 'fa-comments', color: '#75dcff', name: 'Вопросы', build: buildQuiz },
        { id: 'rewards', icon: 'fa-dice', color: '#ffd166', name: 'Рулетка', build: buildWheel },
        { id: 'profile', icon: 'fa-store', color: '#d99dff', name: 'Лавка и профиль', build: buildProfile }
    ];
    const sections = {themes:'main', bonus:'flight', danger:'flight', levels:'flight', prof:'profile', shop:'profile'};

    function selectTab(id, smooth = false) {
        const tab = TABS.find(t => t.id === (sections[id] || id)) || TABS[0];
        const cur = tab.id;
        for (const button of tabsEl.children) {
            const active = button.dataset.ruTab === cur;
            button.classList.toggle('on', active);
            button.setAttribute('aria-selected', active);
            button.tabIndex = active ? 0 : -1;
        }
        syncSectionTabs(tabsEl, smooth);
        paneEl.innerHTML = tab.build();
        paneEl.setAttribute('aria-label', tab.name);
        win.scrollTop = 0;
        syncRulesFade();
        if (sections[id]) {
            const detail = paneEl.querySelector(`[data-rule="${id}"]`);
            detail.open = true;
            if (!modal.classList.contains('hidden')) detail.scrollIntoView({block:'start'});
        }
    }
    tabsEl.innerHTML = TABS.map(t =>
        `<button type="button" class="ru-tab" data-ru-tab="${t.id}" role="tab" aria-controls="ruPane" style="--c:${t.color}"><i aria-hidden="true" class="fa-solid ${t.icon}"></i><span>${t.name}</span></button>`).join('');
    tabsEl.addEventListener('click', e => {
        const button = e.target.closest('.ru-tab');
        if (!button) return;
        e.stopPropagation();
        selectTab(button.dataset.ruTab, true);
    });
    // При нативной прокрутке браузер сам пришлёт pointercancel.
    // Мышью и в WebView без нативного жеста текст можно двигать за любую строку.
    let drag = null;
    win.addEventListener('pointerdown', e => {
        if (!e.isPrimary || e.button !== 0 || e.target.closest('button, summary, .ru-nav')) return;
        if (win.scrollHeight <= win.clientHeight) return;
        drag = { id:e.pointerId, y:e.clientY, top:win.scrollTop,
            scale:win.getBoundingClientRect().height / win.offsetHeight };
        win.setPointerCapture(e.pointerId);
    });
    win.addEventListener('pointermove', e => {
        if (drag?.id !== e.pointerId) return;
        const dy = drag.y - e.clientY;
        if (!drag.started && Math.abs(dy) < 10) return;
        drag.started = true;
        win.scrollTop = drag.top + dy / drag.scale;
    });
    win.addEventListener('lostpointercapture', e => {
        if (drag?.id === e.pointerId) drag = null;
    });

    const footer = win.querySelector('.ru-btns');
    function syncRulesFade() {
        win.classList.toggle('has-more-below', win.scrollHeight - win.clientHeight - win.scrollTop > 2);
    }
    win.addEventListener('scroll', syncRulesFade, {passive:true});
    window.addEventListener('resize', syncRulesFade);
    if (window.ResizeObserver) {
        const observer = new ResizeObserver(syncRulesFade);
        observer.observe(win);
        observer.observe(paneEl);
    }
    paneEl.addEventListener('toggle', e => {
        syncRulesFade();
        if (e.target.open && e.target.getBoundingClientRect().bottom > Math.min(footer.getBoundingClientRect().top, win.getBoundingClientRect().bottom))
            e.target.scrollIntoView({block:'start'});
    }, true);
    let pending = 'main';
    function onOpen() {
        selectTab(pending);
        pending = 'main';
    }
    let wasOpen = !modal.classList.contains('hidden');
    new MutationObserver(() => {
        const open = !modal.classList.contains('hidden');
        if (open && !wasOpen) onOpen();
        wasOpen = open;
    }).observe(modal, { attributes: true, attributeFilter: ['class'] });
    if (wasOpen) onOpen();
    window.rulesSelectTab = id => {
        if (!wasOpen) pending = id;
        else selectTab(id, true);
    };
})();
