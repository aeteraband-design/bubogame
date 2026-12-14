// Награды принадлежат профилю. Отдельная запись не затирается отложенным сохранением опыта.
const pfAwards = (() => {
    const key = 'bubo_achievements';
    const sections = [
        ['daily', 'fa-calendar-check', 'Испытания'],
        ['career', 'fa-medal', 'Достижения']
    ];
    let rollover;

    function goals() {
        const profile = pfGet(), record = pfLoad(key, {});
        const today = pfTodayXp(), quiz = quizDay();
        const rounds = Number(quiz.start > 0) + Number(qzBatchDone(quiz));
        const best = Math.max(...FLIGHT_TOPICS.map(id => route.flights[id].best));
        const bestCity = CITIES.map(({topics}) => ({count:topics.filter(topicAvailable).length, target:topics.length}))
            .sort((a, b) => b.count / b.target - a.count / a.target)[0];
        const maps = route.records.filter(r => r.best > 0).length;
        const topics = Object.values(today.byTopic || {});
        const right = quiz.res.reduce((a,b)=>a+b,0);
        const chain = Math.max(...quiz.res.join('').split('0').map(x=>x.length));
        const recovery = quiz.res.filter((ok,i)=>ok && quiz.res[i-1]===0).length;
        const halves = [quiz.res.slice(0,quiz.start || quiz.limit),quiz.res.slice(quiz.start || quiz.limit)];
        const day = Math.floor(Date.parse(today.day)/86400000);
        function pick(id, icon, color, coins, list) {
            // Не ставим на один день два порога одной и той же цели в полёте.
            const tour = day % 7;
            let index = day % list.length;
            if (id === 'sky') {
                const overlaps = [[0,3], [4], [1,6], [2]];
                if (overlaps[index].includes(tour)) index = (index + 1) % list.length;
            }
            const [title,text,count,target] = list[index];
            return {id,icon,color,coins,title,text,count:count || 0,target};
        }
        const daily = [
            pick('sky','fa-feather','#5DD9FF',5,[
                ['Пересадка','Поймай по знаку в двух разных темах',topics.length,2],
                ['Без царапин','Поймай 3 знака до первого урона в одной теме',today.bestClean || 0,3],
                ['Золотой след','Подбери 3 монетных значка в полёте',today.pickups,3],
                ['Вверх по лестнице','Заверши 2 ступени в любых темах',today.steps,2]
            ]),
            pick('mind','fa-comments','#C69AFF',10,[
                ['В ритме','Дай 3 верных ответа подряд в вопросах дня',chain,3],
                ['Второе дыхание','Ответь верно 3 раза во второй половине первого подхода',halves[0].slice(Math.floor((quiz.start || quiz.limit)/2)).filter(Boolean).length,3],
                ['Снова в игре','Ответь верно сразу после ошибки или дай 6 верных ответов за день', recovery ? 6 : right,6],
                ['Две серии','Дай хотя бы по 2 верных ответа в каждом подходе',halves.filter(a=>a.filter(Boolean).length>=2).length,2],
                ['На отлично','Заверши подход с точностью от 70%',Number(halves.some((a,i)=>a.length===(i?quiz.limit:quiz.start || quiz.limit) && a.filter(Boolean).length*10>=7*a.length)),1]
            ]),
            pick('tour','fa-route','#FFC359',10,[
                ['Два крыла','Поймай по 5 знаков в двух разных темах',topics.filter(x=>x>=5).length,2],
                ['Сова в деле','Заверши подход и собери 20 монет в полёте',Number(rounds>0)+Number(today.found>=20),2],
                ['Марафон','Пройди 4 ступени и дай 4 верных ответа за день',Math.min(4,today.steps||0)+Math.min(4,right),8],
                ['Три маршрута','Собери по 3 знака в трёх разных темах',topics.filter(x=>x>=3).length,3],
                ['Высший пилотаж','Поймай 8 знаков до первого урона в одной теме',today.bestClean || 0,8],
                ['На одном дыхании','Поймай 12 знаков в одной теме за день',Math.max(0,...topics),12],
                ['Сокровища','Подбери 6 монетных значков и заверши подход',Math.min(6,today.pickups||0)+Number(rounds>0),7]
            ])
        ];
        // Условие и право на предмет одни и те же здесь и в гардеробе.
        function look(item) {
            return {id:item.id, item, count:PS[item.goal], target:item.count, claimed:ownsLook(profile, item)};
        }
        const career = [
            {...look(LOOKS.plumage.find(it => it.id === 'dawn')), icon:'fa-feather', color:'#FF9775', title:'Оперение «Заря»', text:'Впервые пройди тему'},
            {id:'perfect', icon:'fa-star', color:'#FFC359', title:'Звёздный полёт', text:'Получи 3 звезды за одну тему', count:best, target:3, coins:20},
            {id:'city', icon:'fa-layer-group', color:'#C69AFF', title:'Знаток карты', text:'Открой все темы на одной карте', ...bestCity, coins:30},
            {...look(LOOKS.glasses.find(it => it.id === 'scholar')), icon:'fa-glasses', color:'#77E7D7', title:'Очки «Знаток»', text:'Ответь верно на 100 вопросов'},
            {id:'route', icon:'fa-route', color:'#5DD9FF', title:'Ночной маршрут', text:'Пройди все карты', count:maps, target:CITIES.length, coins:50},
            {id:'expert', icon:'fa-brain', color:'#F099DB', title:'Эрудит', text:'Ответь верно на 300 вопросов', count:PS.qzOk, target:300, coins:40}
        ];
        for (const goal of daily) goal.claimed = record.day === today.day && !!record.daily?.includes(goal.id);
        for (const goal of career) if (!goal.item) goal.claimed = !!record.career?.includes(goal.id);
        return {daily, career, day:today.day, record};
    }
    const ready = g => !g.claimed && g.count >= g.target;
    const noticeKey = 'bubo_award_notice';
    function available() {
        const {daily, career, day} = goals();
        return [...daily.filter(ready).map(g => ({...g, tag:day + '/' + g.id})),
            ...career.filter(ready).map(g => ({...g, tag:g.id}))];
    }
    function pending() { return available().length; }
    function notice() {
        if (!pfGet() || tutorialSession) return null;
        const seen = pfLoad(noticeKey, {});
        const rewards = available();
        const fresh = rewards.filter(g => !seen[g.tag]);
        if (!fresh.length) return null;
        const title = fresh.length === 1 ? fresh[0].title : '';
        return {
            id:'awards',
            text:title ? `${title}! Открой «Цели» в профиле и забери награду.`
                : 'Есть новые награды! Нажми на аватар и открой «Цели».',
            shown() { pfStore(noticeKey, Object.fromEntries(rewards.map(g => [g.tag,true]))); }
        };
    }

    // Перечитываем прогресс после получения блокировки, в том числе при двух открытых вкладках.
    function claim(section, id, day) {
        const state = goals(), goal = state[section].find(g => g.id === id);
        const profile = pfGet();
        if (!profile || !goal || !ready(goal) || tutorialSession || section === 'daily' && state.day !== day) return;
        if (goal.item) {
            receiveClothes(profile,[goal.id]);
            BuboStorage.setItem(PF_KEY, JSON.stringify(profile));
            return '«' + goal.item.name + '» в гардеробе';
        }
        const record = state.record;
        if (section === 'daily' && record.day !== day) {
            record.day = day;
            record.daily = [];
        }
        record[section] = [...(record[section] || []), id];
        const balance = coinsGet();
        const previous = BuboStorage.getItem(key);
        BuboStorage.setItem(key, JSON.stringify(record));
        try {
            BuboStorage.setItem(COINS_KEY, String(balance + goal.coins));
        } catch (error) {
            if (previous === null) BuboStorage.removeItem(key);
            else BuboStorage.setItem(key, previous);
            throw error;
        }
        pfStat('coins', goal.coins);
        shopSyncBtn();
        return '+' + goal.coins + ' монет';
    }

    function card(g) {
        const count = g.claimed ? g.target : Math.min(g.count, g.target);
        const progress = count / g.target * 100;
        const reward = g.item ? '<i class="fa-solid fa-shirt"></i> Облик' : `+${g.coins} <i class="fa-solid fa-coins" aria-label="монет"></i>`;
        const take = ready(g) ? `<button type="button" data-claim="${g.id}" aria-label="Забрать награду за «${g.title}»">Забрать</button>` : '';
        return `<div data-goal="${g.id}" class="goal-card${g.claimed ? ' done' : ''}" style="--ink:${g.color}">
            <span class="goal-icon"><i class="fa-solid ${g.icon}"></i></span>
            <div class="goal-copy"><strong>${g.title}</strong><span>${g.text}</span>
                <div class="goal-progress"><span><i style="width:${progress}%"></i></span>${count + ' / ' + g.target}</div>
            </div>
            <div class="goal-prize"><span>${reward}</span>${g.claimed ? '<small><i class="fa-solid fa-check"></i> Взято</small>' : take}</div>
        </div>`;
    }
    function render(pane, section) {
        const state = goals();
        if (!section) section = !state.daily.some(ready) && state.career.some(ready) ? 'career' : 'daily';
        const nav = sections.map(([id, icon, name]) => {
            const dot = state[id]?.some(ready) ? '<b aria-label="Есть награды"></b>' : '';
            return `<button type="button" class="ru-tab" style="--c:#ffd58b" data-goals="${id}" aria-pressed="${section === id}"><i class="fa-solid ${icon}"></i>${name}${dot}</button>`;
        });
        pane.innerHTML = `<div class="ru-nav"><div id="goalTabs" role="group" aria-label="Цели" class="goals-nav ru-tabs">${nav.join('')}</div></div><div class="goals-body"></div>`;
        syncSectionTabs(pane.querySelector('.goals-nav'));
        const body = pane.querySelector('.goals-body');
        pane.querySelector('.goals-nav').onclick = e => {
            const button = e.target.closest('[data-goals]');
            if (!button || section === button.dataset.goals) return;
            pfFeedback();
            render(pane, button.dataset.goals);
            pane.closest('#pfWin').scrollTop = 0;
            pane.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
        };
        clearTimeout(rollover);
        const midnight = new Date();
        midnight.setHours(24, 0, 0, 0);
        rollover = setTimeout(() => {
            if (body.isConnected && !pfRoot.classList.contains('hidden')) {
                pfRenderTabs();
                render(pane, section);
            }
        }, midnight.getTime() - Date.now() + 50);
        const daily = section === 'daily', list = state[section];
        const total = list.filter(g => g.claimed || ready(g)).length;
        const note = daily
            ? (list.every(g => g.claimed) ? 'Все награды получены. Новые испытания в полночь.' : 'Забери награды до полуночи.')
            : 'Награда за каждое достижение выдаётся один раз. Облик можно надеть в гардеробе.';
        if (!daily) body.classList.add('goals-career');
        body.innerHTML = `<div class="goals-heading">${daily ? 'Сегодня' : 'За всё время'}<b>${total} из ${list.length}</b></div>
            ${list.map(card).join('')}
            <div class="pf-note"><i class="fa-solid fa-circle-info"></i><span>${note}</span></div>`;
        body.onclick = async e => {
            const button = e.target.closest('[data-claim]');
            if (!button || button.disabled) return;
            button.disabled = true;
            const take = () => claim(section, button.dataset.claim, state.day);
            let message, error;
            try {
                message = navigator.locks ? await navigator.locks.request(key, take) : take();
            } catch {
                error = 'Не удалось сохранить награду';
            }
            if (message) pfFeedback(true);
            if (!body.isConnected) return;
            const scroll = pane.closest('#pfWin').scrollTop;
            pfRenderTabs();
            render(pane, section);
            pane.closest('#pfWin').scrollTop = scroll;
            // Результат появляется точно в ячейке нажатой кнопки и уходит вместе с ней.
            const prize = pane.querySelector(`[data-goal="${button.dataset.claim}"] .goal-prize`);
            if (error) {
                const note = document.createElement('div');
                note.className = 'goal-error';
                note.setAttribute('role', 'alert');
                note.textContent = error;
                prize?.parentElement.appendChild(note);
            } else if (message && prize) {
                const label = prize.querySelector('small');
                if (!label) return;
                label.setAttribute('role', 'status');
                label.setAttribute('aria-label', message);
                prize.classList.add('just-claimed');
            }
        };
    }

    return {key, noticeKey, pending, notice, render};
})();
