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
        if(list.id==='pfTabs'){
            const body=panel.querySelector('.pf-pane'),foot=panel.querySelector('.pf-foot');
            const fit=new ResizeObserver(()=>fitTabScroll(panel,nav,body,foot));
            for(const node of [panel,nav,body,foot])fit.observe(node);
        }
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

// Короткий список тоже должен докручиваться до верхнего поля вкладок.
// Измеряем только при изменении размеров. Внешний отступ не меняет размеры карточек.
function fitTabScroll(panel,nav,body,foot=null){
    if(!panel.clientHeight||!body.offsetHeight||nav.parentElement!==panel)return;
    if(foot&&!body.querySelector('.goals-nav')){
        body.style.removeProperty('--tab-end');
        return;
    }
    const css=getComputedStyle(panel);
    const gap=parseFloat(css.rowGap)||0;
    const top=parseFloat(css.paddingTop)+parseFloat(getComputedStyle(nav).top);
    const footer=foot?gap+foot.offsetHeight+parseFloat(getComputedStyle(foot).marginTop):0;
    const used=top+nav.offsetHeight+gap+body.offsetHeight+parseFloat(getComputedStyle(body).marginTop)
        +footer+parseFloat(css.paddingBottom);
    const previous=parseFloat(body.style.getPropertyValue('--tab-end'))||0;
    const space=Math.ceil(panel.clientHeight-used-parseFloat(getComputedStyle(body).marginBottom)+previous);
    // offsetHeight округляет каждую строку отдельно при дробном масштабе.
    const extra=panel.scrollHeight-previous>panel.clientHeight+1?Math.max(0,space+2):0;
    if(previous!==extra)body.style.setProperty('--tab-end',extra+'px');
}

function syncPinnedTabs(panel) {
    const profile=panel.closest('#pfWin');
    if(profile)panel=profile.querySelector('.med-roll')||profile;
    const style = getComputedStyle(panel);
    // В лавке масштаб задан родителю прокрутки. Границы viewport уже учитывают его.
    const zoom = panel.currentCSSZoom || (panel.offsetWidth && panel.getBoundingClientRect().width / panel.offsetWidth) || 1;
    const top = panel.getBoundingClientRect().top + (panel.clientTop + parseFloat(style.paddingTop)) * zoom;
    panel.querySelectorAll('.ru-nav').forEach(nav => {
        if(panel.id==='shScroll' && nav.parentElement===panel)return;
        const limit = parseFloat(getComputedStyle(nav).top);
        const distance=(nav.getBoundingClientRect().top-top)/zoom-limit;
        if(profile||nav.parentElement===panel&&panel.id==='rlWin'){
            // Подложка набирает плотность ещё до закрепления вкладок.
            const t=Math.max(0,Math.min(1,panel.scrollTop/36,1-distance/28));
            nav.style.setProperty('--tab-shade',t*t*(3-2*t));
            if(profile)nav.classList.toggle('pinned',t>0);
        }else nav.classList.toggle('pinned',panel.scrollTop>0&&distance<=9);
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
        const art = key==='fa-cube' ? '<canvas width="120" height="120" class="ru-cube"></canvas>'
            : key.startsWith('meal-') ? routeFood.svg(key,34)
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
                <p>Пройди все ${count}. Выбирай любую из ${QZ_THEMES.length-1} тем или летай в режиме «Обо всём».</p>
                <p>За каждый финиш получишь одно вращение рулетки.</p>
            </section>`
            + section('fa-feather-pointed', 'Как лететь',
                paragraph(`Проведи сову между препятствиями и собери <strong>${FLIGHT_GOAL} значков темы за 7 туров</strong>.`)
                + `<div class="ru-fly">
                    <div>${ruleIcon('fa-hand-pointer')}<b>${tap}</b><span>Взмах вверх</span></div>
                    <div>${ruleIcon('down')}<b>Без нажатий</b><span>Снижение</span></div>
                </div>`
                + paragraph('Тур, значки и очки сохраняются. После поражения продолжи с новой попыткой. Её можно купить в лавке или выиграть в обычной рулетке. В полночь попытки восстановятся бесплатно.'), '#c69aff')
            + section('fa-comments', 'Вопросы в полёте',
                paragraph('На карте лови значки выбранной темы. Когда кольцо заполнится, сова поднимется в небо. Там собирай «?» для вопросов и золотые монеты.')
                + paragraph('Для трёх звёзд набери '+pfFmt(FlightScore.thresholds[2])+' очков и ответь верно хотя бы на 70% доступных вопросов до Блица. Пропущенные тоже считаются. Если доступны 9 вопросов, дай 7 верных ответов. На финише — Блиц над облаками. При полном запасе вопросов нужно '+(FlightQuestions.plan().length-1)+' верных ответа из '+FlightQuestions.plan().length+'.'), '#70ddff')
            + section('fa-key', 'Ключи от карт',
                paragraph('Карта «Над крышами» открыта сразу. За каждые '+pfFmt(MapKeys.price)+' очков полёта получаешь ключ, пока есть закрытые карты. Очки копятся на всех картах и во всех темах. Учитываются и повторные полёты.')
                + paragraph('Выбери закрытую карту и нажми «Открыть за 1 ключ». После открытия доступны все темы.'), '#ffc65f')
            + section('fa-coins', 'Монеты и опыт',
                paragraph('Полёты и верные ответы приносят опыт и монеты. Опыт повышает уровень совы. Монеты нужны для навыков, усилений и нарядов.'), '#75edbc')
            + fold('themes', 'Карты и темы', paragraph('Выбери тему на любой открытой карте. Разные темы можно поставить на паузу. Нажми «Попытки» над темами, чтобы вернуться к полёту. Фигурку и редкую вещь собирай в одной теме на разных картах.')
                + paragraph(PairBook.topics().map(id=>qzTheme(id).name).join(', ')+'.'));
    }

    function buildFlight() {
        const c = ADMIN_CFG;
        const effects = [
            'Сова кувыркается и быстрее падает.',
            'После взмаха возможен второй, более слабый. На высоких сложностях он случается чаще.',
            null,
            'Укус сверху толкает сову вниз, снизу — вверх. Чем выше сложность, тем чаще укусы. Щит отбивает пчёл. На ускорении пчёлы нагонят сову. С начала зарядки ШАЗАМа они отстают и уже не жалят.' + (skRank('cold')>=PF_SK_MAX ? '' : ' Каждый пятый укус одного роя сразу отнимает 0,5 жизни. Удары о щит не считаются.'),
            'Изображение плывёт, сила взмахов меняется.',
            'Прозрачные колонны и значки — миражи. Сквозь них можно пролететь.'
        ];
        const attempts = plural(c.attempts, ['попытка', 'попытки', 'попыток']);
        const everyNth = n => n === 1 ? 'Каждое' : 'Каждое ' + n + '‑е';
        return section('fa-layer-group', 'Цель полёта',
                paragraph('Собери ' + FLIGHT_GOAL + ' значков темы за 7 туров. Их можно узнать по искрам и рисунку в кольце. Облака на шкале показывают подъёмы, молния — Блиц. Нажми на диаграмму рядом с темой, чтобы увидеть цели и счёт.'), '#79dbff')
            + section('fa-gem', 'Кристаллы',
                paragraph('Собери '+CRYSTAL_GOAL+' кристаллов в одной теме на любых картах, чтобы открыть фигурку. Фигурки есть во всех 26 темах.'), '#80e7ff')
            + section('fa-shirt','Майки и образы',
                paragraph('В каждой из 26 тем есть своя редкая вещь. Набери 100 звёзд одной темы на любых картах. Когда очков в полёте хватит до сотни, появится майка. Подбери её, чтобы открыть вещь в гардеробе.')
                + paragraph('Пропустишь майку — она вернётся через 10 проёмов. Отсчёт сохранится и на следующий день.')
                + paragraph('За пять финишей на три звезды на одной карте ты получишь её образ. Темы можно менять.'),'#ffcd5f')
            + section('fa-heart', 'Сердца и силы',
                paragraph('Столкновение с препятствием или потеря всех сил отнимает сердце. С 0,5 жизни можно лететь дальше. Без сердец попытка заканчивается.')
                + paragraph('Перья и напитки восполняют силы. Еда возвращает 0,5 жизни.'), '#ff668b')
            + section('fa-rotate-right', `${attempts} в день`,
                paragraph('Каждый полёт занимает одну попытку. На паузе она ждёт тебя вместе с жизнями и силами. Победишь — попытка освободится. Проиграешь — значки сохранятся, для продолжения понадобится новая попытка.')
                + paragraph('Одна тема на разных картах — отдельные полёты. У каждого своя попытка и свои значки. Начнёшь заново — потеряешь попытку и значки только этого полёта.')
                + paragraph('В полночь дневные попытки обновляются. Вчерашний полёт можно доиграть без расхода новых попыток. Сначала тратятся дневные попытки, потом запасные, затем купленные. Запасные и купленные не сгорают. В запасе два места, с 5-го уровня — три, с 10-го — четыре.'), '#ffbb61')
            + fold('bonus', 'Значки и их действие',
                token('heart', 'Возвращает одно сердце.')
                + token('stamina', 'Возвращает до 40% сил.')
                + hint('infinite','#63edff','Волшебное перо',`Полный запас сил на ${time(c.infiniteSec)}. ${everyNth(c.feathersForMax)} перо увеличивает запас на ${MAX_STAMINA_STEP}% до конца попытки.`)
                + token('shield', `В течение ${time(shieldSecs())} сова отскакивает от препятствий без потери сердец.`)
                + token('badShield', 'Четвёртый щит на карте — красный. Ещё может выпасть из кубика. На 10 секунд защищает от труб, но отбивает предметы при каждом касании. Подобрать их можно, когда щит исчезнет. В небе таймер щита продолжится.')
                + token('slowmo', `Замедляет полёт на ${time(c.slowSec)}.`)
                + token('speedup', `Ускоряет полёт на ${time(c.speedSec)}. Молния и песочные часы отменяют действие друг друга. В небе скорость меняется слабее. Ускорения на карте и в небе считаются отдельно.`)
                + hint('fa-bolt-lightning','#ffa031','ШАЗАМ',`${everyNth(shzEvery())} ускорение позволяет пролетать сквозь препятствия и притягивать значки. До конца отсчёта нужно вернуться в проём.`)
                + token('compress', `На любой карте проходы между препятствиями становятся уже на ${time(c.compressSec)}.`)
                + hint('fa-cube','#ff855e','Секретный кубик', 'Даёт случайный бонус или штраф. С ростом сложности риск штрафа увеличивается.'))
            + fold('food', 'Еда и напитки',
                paragraph('Еда возвращает 0,5 жизни, напитки пополняют силы. От переедания сова тяжелеет и тратит больше сил. Коктейль, пиво, глинтвейн, медовуха и «Тропик» идут в общий счёт. Три мигающие дуги предупреждают, что этот напиток вызовет опьянение.')
                + paragraph('Молочный коктейль, лимонад, горячий шоколад, морс, кокосовая вода, мятный чай и вода из оазиса только восстанавливают силы.')
                + hint('meal-egyptBeer','#FFB546','Египетское пиво','В пустыне даёт 10% сил и учитывается в шкале опьянения.')
                + hint('meal-oasisWine','#FF6399','Вино оазиса','Только у кобры. Сразу опьяняет и отнимает 10% сил.')
                + `<dl class="ru-list"><dt>До переедания</dt><dd>${plural(c.overeatEvery + skTrig('food'), ['порция','порции','порций'])}</dd>
                    <dt>До опьянения</dt><dd>${plural(c.drunkEvery + skTrig('drunk'), ['напиток','напитка','напитков'])}</dd></dl>`
                + paragraph('«Стойкость» сокращает опьянение и действие особых угощений, в том числе сонной орхидеи. «Ясная голова» позволяет выпить больше, ослабляет качку, галлюцинации и миражи.')
                + paragraph('Два лесных яблока считаются за одну порцию. Чем больше дуг вокруг значка, тем ближе эффект. Три мигающие дуги означают, что этот предмет его вызовет.'))
            + fold('special', 'Особые угощения',
                paragraph(`Угощение на пути даёт 20% сил. Кроме мухоморов, каждое угощение действует по общему правилу. ${everyNth(c.freezeEvery + skTrig('cold'))} отмечено тремя дугами и вызывает особый эффект.`)
                + CITIES.map((city, i) => {
                    if (i===2) return '';
                    const item = routeFood.get('icecream',i);
                    const description=i===3 ? 'Галлюцинации после '+(3+skTreatLimit(3))+' мухоморов. Считаются и грибы от белок. '+effects[4] : i===4 ? 'Сонная сова сядет на следующую колонну. Быстро тапни по сове пять раз. Когда она проснётся и отряхнётся, тапни по экрану, чтобы продолжить полёт.' : effects[i];
                    return hint(item.faClass, item.color, item.name, description);
                }).join(''))
            + fold('danger', 'Опасности на картах',
                hint('fa-bugs','#ffbf47',routeEffects.names[3], 'Облетай улей и пчёл вокруг него. Заденешь их — рой бросится в погоню. '+effects[3])
                + hint('fa-leaf','#73e4bc','Лесные угощения','Медовые соты дают 20% сил. Добрая белка бросает мухомор, злая — шишку. Попадание шишки отнимает 0,5 жизни.')
                + hint('fa-spider','#a7dfff','Ночной лес', 'Паутина между пнями задерживает сову. Чтобы быстрее выбраться, нужно от 2 до 4 взмахов. Чем выше сложность, тем крепче нить. Щит защищает от удара о пень. Только ШАЗАМ рвёт паутину сразу.',
                    'Столкновение с летящей птицей отнимает 0,5 жизни. Щит защищает от удара.')
                + hint('fa-fire','#ff9359','Над крышами', 'Подберёшь огонёк — из труб полетят шары. Шар сбивает значок или отнимает 0,5 жизни. Отскочивший значок можно поймать. После капли трубы дрожат, а затем вода смывает один значок и сносит сову вниз.',
                    'Щит отбивает огненные шары и ослабляет напор воды. Струя отклоняет летящие перья.')
                + hint('fa-robot','#ff485b','Парк будущего','Подберёшь значок робота — дрон взлетит. Жёлтый сбивает значки и идёт на таран. Красный крадёт значки и стреляет лазером. Таран и лазер отнимают по полсердца. Собранные значки темы и кристаллы останутся у тебя.')
                + hint('fa-snowflake','#7aeaff','Северное сияние','Лови рыбок от тюленя! Обычная возвращает 0,5 жизни, золотая — до 2 жизней.',
                    'Уворачивайся от бросков пингвинов. Бутылка разбивается о лёд. Если попадёт в сову, отнимет одну жизнь. Снежок отнимает 0,5 жизни и на время ослабляет взмахи. Если попадёт ледышка, быстро жми на глыбу. Промедлишь — начнёшь терять сердца.',
                    'Пингвин может попасть в значок. После снежка его ещё можно поймать до третьего отскока. Ледышка расколет значок сразу.')
                + hint('fa-sun','#ffd37a','Ночная пустыня','Светящиеся глаза кобры предупреждают об иллюзии. Следи за золотой рябью. Под маской может быть другой предмет или пустышка. Вино оазиса сразу опьяняет и отнимает 10% сил.')
                + hint('fa-leaf','#69edac','Ночные джунгли', 'Обезьянки бросают бананы и камни. Банан от обезьянки возвращает 0,5 жизни и 10% сил. Банан в проёме возвращает 0,5 жизни и 5% сил. Без защиты камень отнимает 0,5 жизни. Иногда злая обезьянка хватает значок. Забери его из лапы или поймай после броска.',
                    'Столкновение с летящим туканом отнимает одну жизнь. Щит защищает от удара.')
                + hint('fa-cloud-bolt','#a5b4fc','Погода','Под дождём быстрее проходит опьянение. Если мокрая сова замёрзнет, на крыльях нарастёт лёд и сова начнёт падать быстрее.'))
            + fold('levels', 'Туры и пауза',
                paragraph('С каждым туром полёт ускоряется, а проходы сужаются. После поражения прогресс сохраняется. Повторное прохождение начинается с первого тура.')
                + paragraph('После паузы вернись к той же карте и теме. Сова продолжит полёт с места остановки.'))
            + fold('score', 'Очки и звёзды', buildScore());
    }

    function buildScore() {
        const rows = FlightScore.thresholds.map((points,i) => {
            const stars = '<i aria-hidden="true" class="fa-solid fa-star"></i>'.repeat(i + 1);
            const label = plural(i + 1, ['звезда','звезды','звёзд']);
            return `<dt><span role="img" aria-label="${label}">${stars}</span></dt><dd>${i?pfFmt(points)+' очков':'За финиш'}</dd>`;
        });
        return paragraph('Собирай значки темы подряд и лети без столкновений, чтобы набрать больше очков. Расчёт можно посмотреть после победы, нажав на счёт.')
            + `<dl class="ru-list ru-stars">${rows.join('')}</dl>`
            + paragraph('Для третьей звезды важны и верные ответы. Условия видны в целях полёта.');
    }

    function buildQuiz() {
        const plan = FlightQuestions.plan();
        return section('fa-comments','Вопросы в полёте',
                paragraph('В новом полёте до Блица три подъёма в небо. Отметки видны перед стартом. Лови «?» и заполняй кольцо. За минуту можно открыть до трёх вопросов.')
                + paragraph('Уворачивайся от птиц и дронов. Маленькая птица отнимает полсердца, крупная птица или дрон — целое. Щит защищает. За подъём при столкновениях можно потерять не больше одного сердца. Потеряешь последнее — на следующей попытке продолжишь тот же подъём.')
                + paragraph('Сова отскакивает от облаков и верхнего края экрана. Если силы закончатся в небе, поток сбережёт последнее сердце.')
                + paragraph('Пока читаешь и отвечаешь, полёт, эффекты и отсчёт минуты приостановлены. Если вопросы закончились, до конца минуты можно восстановить жизни и силы.'),'#75dcff')
            + section('fa-clock','Как отвечать',
                paragraph('На чтение даётся 5 или 10 с, на ответ — от 10 до 30 с. Нажми на вариант ответа или на его букву. Если свернуть игру, отсчёт продолжится.'),'#ffbd67')
            + section('fa-bolt','Блиц',
                paragraph(`После ${FLIGHT_GOAL} значков темы снова взлетай над облаками. Дорожка станет извилистее. Лови «?», чтобы за минуту открыть до ${plan.length} вопросов.`)
                + paragraph(`Для третьей звезды нужно ${plan.length-1} верных ответа из ${plan.length}. Если ошибся, открой ещё один вопрос и ответь верно. В коротком Блице можно пропустить или неверно решить один вопрос. Если остался только один, ответь верно.`),'#bb9aff')
            + fold('quizRewards', 'Сложность и награды',
                paragraph('В обычном полёте за верные ответы получаешь монеты и опыт. В пути награда зависит от сложности вопроса.')
                + QZ_LEVELS.map(l => hint('fa-circle-question',l.col, l.name,`${coins(l.coins)} и ${PF_XP.quiz[l.id]} опыта`)).join('')
                + paragraph('В Блице цена ответа по порядку — '+FlightQuestions.prices().join(', ')+' монет.'))
            + fold('collection', 'История вопросов',
                paragraph('В профиле открой «Вопросы». Там сохраняются ответы и пояснения, даже если время вышло.')
                + paragraph('На всех картах вопросы общие. В «Обо всём» темы чередуются. Если нужная сложность закончилась, появится ближайшая в этой теме. Когда закончатся и эти вопросы, можно продолжать полёт без них.'));
    }

    function buildWheel() {
        return section('fa-rotate-right','Обычная рулетка',
                paragraph('Заверши полёт с одной или двумя звёздами и получи одно обычное вращение.'),'#d0abff')
            + section('fa-dice','Золотая рулетка',
                paragraph('Три звезды за полёт дают одно золотое вращение. Повторные прохождения тоже считаются.'),'#ffcd5f')
            + section('fa-gift','Как забрать приз',
                paragraph('Нажми «Забрать приз». Если запас полон, нажми «Отложить приз». Для тестовых призов выбери «Сохранить в истории».'),'#ff94bc')
            + fold('wheel','Как отложить вращение',
                paragraph('Обычные вращения можно отложить. Для золотых сначала есть одно место, с уровнем запас растёт до десяти. Если места нет, новое золотое вращение разыграешь сразу после победы. Остальные сохранятся даже в следующем месяце.')
                + paragraph('Кубики вверху открывают рулетку. Золотые кубики над темами показывают запас золотых вращений и открывают золотую рулетку.'))
            + fold('prizes','Что можно выиграть',
                paragraph('Выигранная попытка попадёт в запас. Если он полон, ею можно воспользоваться до полуночи. Если нет места ни для одного приза, вращение сохранится.')
                + paragraph('В золотой можно выиграть 100, 200, 350 или 700 монет, одно из пяти оперений или Ледяную корону. Призы на квиз и в бар пока тестовые.')
                + paragraph('Вещи не повторяются. Когда соберёшь все шесть, вместо вещи получишь 100 монет. Полученные призы видны в «Истории».'));
    }

    function buildProfile() {
        const values=SkyFlight.coinsFor().flat().map(item=>item.coins);
        const price=key=>coins(SHOP_ITEMS.find(item=>item.key===key).price);
        return section('fa-coins', 'Как заработать монеты',
                paragraph(`Лови монеты над облаками, в том числе в Блице. За значок получишь от ${Math.min(...values)} до ${coins(Math.max(...values))}. За весь полёт можно собрать ${coins(values.reduce((sum,n)=>sum+n,0))} без учёта навыков. Счётчик «За полёт в небе» показывает только пойманные монеты текущего подъёма. Новые значки темы на карте дают опыт.`)
                + paragraph('Монеты также дают за верные ответы и задания. Ещё их можно выиграть в золотой рулетке.'),'#ffce60')
            + section('fa-store', 'Лавка',
                paragraph(`Попытка стоит ${price('a1')}. На первых трёх уровнях, если попытки закончились, проверь лавку. До первой победы за день там может появиться разовое предложение за ${coins(FIRST_ATTEMPT_PRICE)}.`)
                + paragraph(`Ускорение стоит ${price('speed')}, замедление — ${price('slow')}. «Лёгкие крылья» снижают расход сил на 20%. Нажми ⓘ у товара, чтобы узнать подробности.`)
                + paragraph(`На паузе нажми на домик и открой лавку. «Второе дыхание» восстановит все сердца за ${price('breath')} один раз за попытку. Если выиграл его в рулетке, нажми «Из запаса» — это бесплатно.`)
                + paragraph(`«Искатель сокровищ» удваивает шанс найти кристалл. Если фигурка уже открыта, он не расходуется. В разделе «В запас» можно купить усиления. Кнопки усилений в полёте находятся сбоку.`),'#dfa0ff')
            + fold('prof','Уровень совы и навыки',
                paragraph(`Новый значок темы на карте даёт ${PF_XP.question} очка опыта, первый финиш дня — ${PF_XP.firstWin}, следующие — по ${PF_XP.win}. Дневного лимита опыта нет.`)
                + paragraph('Нажми на имя в меню, чтобы открыть профиль. За каждый новый уровень получаешь монеты. Очки обучения начисляются со 2‑го по 10‑й уровень по 5, с 11‑го по 49‑й по 7, за 50‑й ещё 5, с 51‑го по 89‑й по 3.')
                + paragraph('«Концентрация» помогает на карте, когда осталось 25% сил или меньше. Каждая ступень снижает расход сил между взмахами на 2%. Стоимость взмахов остаётся прежней.')
                + paragraph('В «Навыках» за очки обучения и монеты можно продлить действие щита или снизить расход сил. В «Целях» — ' + plural(medalArt.length, ['достижение','достижения','достижений']) + ' и ежедневные испытания.'))
            + fold('daily','Испытания и подарки',
                paragraph('Нажми на ракету в меню. За три испытания получишь 5, 5 и 10 монет. Два задания можно выполнять на любой карте. Если указана карта, выбери на ней любой из двух способов. Награду получишь один раз. В полночь задания меняются.')
                + paragraph('Считаются новые значки темы на карте и монеты, собранные в небе. Раз в 24 дня в «Полной копилке» есть продолжение. За 35 монет задание зачтётся и ты получишь 10. Собери 200, 500 и 1 000 за день, чтобы получить ещё 10, 30 и 50 монет. Всего до 100 за одно задание.')
                + paragraph('Подарок начисляется при первом входе в главное меню за день. В первый раз — после обучения или его пропуска. Пропустишь день — серия начнётся заново.')
                + paragraph('На 3-й и 7-й дни подряд получишь по одной запасной попытке. В остальные дни — 5, 10, 15, 20 и 25 монет по порядку. Затем неделя начнётся заново. В запасе два места, с 5-го уровня — три, с 10-го — четыре.')
                + paragraph('Если запас заполнен или всего у тебя 99 попыток, вместо каждой подарочной попытки получишь '+coins(pfAwards.reserveCoins)+'.'))
            + fold('shop','Гардероб и облик',
                paragraph('Пять раз заверши полёт на три звезды на одной карте, чтобы получить оперение и головной убор. Темы можно менять. Другие вещи можно примерить в лавке. Внешность совы меняется в гардеробе и не влияет на полёт.'));
    }

    const TABS = [
        { id: 'main', icon: 'fa-star', color: '#ffaf59', name: 'Главное', build: buildMain },
        { id: 'flight', icon: 'fa-feather', color: '#83e7ff', name: 'Полёт', build: buildFlight },
        { id: 'quiz', icon: 'fa-comments', color: '#75dcff', name: 'Вопросы', build: buildQuiz },
        { id: 'rewards', icon: 'fa-dice', color: '#ffd166', name: 'Рулетка', build: buildWheel },
        { id: 'profile', icon: 'fa-store', color: '#d99dff', name: 'Лавка и профиль', build: buildProfile }
    ];
    const sections = {themes:'main', bonus:'flight', danger:'flight', levels:'flight', prof:'profile', daily:'profile', shop:'profile'};

    let renderedRules;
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
        const html=tab.build();
        if(renderedRules!==html){
            renderedRules=html;
            fillRules(html);
        } else {
            for(const detail of paneEl.querySelectorAll('details[open]'))detail.open=false;
        }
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
    function fillRules(html){
        paneEl.innerHTML = html;
        const cube=paneEl.querySelector('.ru-cube');
        if(cube){
            const g=cube.getContext('2d');
            g.setTransform(3,0,0,3,60,59);
            drawSecretCube(g,{cubeTime:0},3,true);
        }
        // Объединяем короткие предлоги и единицы с соседним словом, не ломая разметку.
        for(const row of paneEl.querySelectorAll('p, .ru-hint p>span')){
            if(row.childElementCount)continue;
            let text=formatOwlSpeech(formatOwlSpeech(row.textContent))
                .replace(/(\d) (?=жиз|серд|сил|единиц|секунд|монет|очк|попыт|звёзд|знак)/gu,'$1\u00a0');
            // Начало следующего предложения не оставляем одним словом на предыдущей строке.
            text=text.replace(/([.!?] )([А-ЯЁ][а-яё]+,?) (?=\S)/gu,'$1$2\u00a0');
            row.textContent=text;
        }
    }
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
