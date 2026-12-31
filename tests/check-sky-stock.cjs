// В чистом профиле из меню после пропуска урока выполнить
// await page.evaluate(require('./tests/check-sky-stock.cjs')).
// Подменяем в памяти только остаток и журнал. В хранилище не пишем.
module.exports = async function checkSkyStock() {
    if (gameActive || tutorialSession) throw Error('Нужно главное меню после обучения');
    await qzLoadBank();
    const bank = FlightQuestions;
    const ids = QUIZ_QUESTIONS.filter(q => q.theme === 'geo').map(q => q.id);
    const saved = {route, collected, quizSeen, qzBankReady};
    const passed = [];
    function check(ok, name) {
        if (!ok) throw Error(name);
        passed.push(name);
    }
    function stock(free, own = 0, other = 0) {
        const open = new Set(ids.slice(0, free + own + other));
        const seen = QUIZ_QUESTIONS.filter(q => !open.has(q.id)).map(q => q.id);
        quizSeen = () => seen;
        route.journal = {};
        for (let i=0; i<other; i++) {
            route.journal[ids[own+i]] = {key:'other/b'+i, theme:'geo', topic:'all', reserved:100};
        }
    }
    function sample(asked, right) {
        const s = {
            uid:'city/geo/1', closed:true, asked:4, right:4, skyDone:3,
            blitzAsked:asked, blitzRight:right, queue:[], answers:[],
            blitz:{aerial:true, size:5, target:4, levels:['l','m','m','x','x'], prices:bank.prices()},
            sky:{leg:3, phase:'fly', limit:5, opened:asked, elapsed:3.35, collected:9, total:9+24*asked}
        };
        for (let i=0; i<asked; i++) s.answers.push({id:ids.at(-1-i), key:s.uid+'/b'+(i+1), blitz:i+1, ok:i<right});
        collected = {quiz:s, question:100, points:FlightScore.restore({peak:100, first:100, clean:100},100)};
        return s;
    }
    function startSmall(size) {
        stock(size);
        const s = sample(0,0);
        if (size===1) Object.assign(s,{asked:0, right:0, noRoad:true});
        delete s.blitz;
        bank.startBlitz(s,true);
        s.sky.limit = s.blitz.size;
        return s;
    }
    const stars = s => FlightScore.result({...collected, quiz:{...s, complete:true}}).stars;
    const ring = document.querySelector('#flightTopic .topic-ring');
    try {
        route = {...route, current:0, selected:route.selected.map(() => 'geo'), journal:{}};
        // Три окна по три вопроса. Проверяем малый и полный банк, а также
        // неполное распределение карточек без расхода резерва Блица.
        for(const [available,expected] of [[0,[0,0,0]],[1,[0,0,0]],[2,[1,0,0]],[7,[1,1,0]],[9,[2,1,1]],[14,[3,3,3]],[20,[3,3,3]]]){
            const state=sample(0,0);
            delete state.blitz;
            delete state.sky;
            collected.skyStops=[19,47,79];
            Object.assign(state,{closed:false,asked:0,right:0,skyDone:0});
            stock(available);
            const size=SkyFlight.roadSize(state,bank.stock(state));
            check(size===expected.reduce((a,b)=>a+b,0),'Вопросы пути при запасе '+available);
            for(const [i,leg] of SkyFlight.legs().entries()){
                stock(available-state.asked);
                state.sky={leg,phase:'fly',opened:0,limit:3};
                bank.refresh(state);
                check(state.sky.limit===expected[i],'Запас '+available+', подъём '+(i+1));
                state.asked+=state.sky.limit;
                state.skyDone|=1<<(leg-1);
                delete state.sky;
            }
            stock(available-state.asked);
            check(bank.stock(state).size===Math.min(5,available-state.asked),'Блиц не вытеснен, запас '+available);
        }
        stock(2);
        let s = sample(0,0);
        const info = bank.stock(s);
        check(info.count===2 && info.size===2 && info.target===1 && s.blitz.size===5, 'Предстарт читает новый остаток без изменения записи');
        bank.refresh(s);
        check(s.sky.limit===2 && s.blitz.target===1 && s.sky.total===9 && s.sky.elapsed===3.35, 'После смены карты сохранён сбор');
        route.selected[0] = 'all';
        s = sample(0,0);
        bank.refresh(s);
        check(s.blitz.size===2 && s.sky.limit===2, 'Обо всём видит тот же остаток');
        route.selected[0] = 'geo';
        for (const [asked, right, free, size, expected] of [
            [1,0,0,1,2], [1,1,0,1,3], [2,0,0,2,2], [2,1,0,2,3], [2,1,1,3,2], [3,3,8,5,2], [4,4,1,5,3]
        ]) {
            stock(free);
            s = sample(asked,right);
            const before = JSON.stringify(s.answers);
            bank.refresh(s);
            bank.refresh(s);
            check(s.blitz.size===size && s.sky.limit===size && s.blitzAsked===asked && s.blitzRight===right &&
                JSON.stringify(s.answers)===before && stars(s)===expected, 'Сыграно '+right+'/'+asked+', свободно '+free);
        }

        stock(0,1,1);
        s = sample(1,0);
        const ev = {id:ids[0], key:s.uid+'/b2', sky:3, blitz:2, order:'BADC', phase:'ask', deadline:12345};
        s.queue.push(ev);
        route.journal[ev.id] = {key:ev.key, topic:'geo', theme:'geo', shown:10};
        s.sky.phase = 'question';
        const prev = JSON.stringify([s.queue,route.journal]);
        bank.refresh(s);
        check(!bank.eligible().length && s.blitz.size===2 && bank.reserve(s,ev).id===ev.id &&
            prev===JSON.stringify([s.queue,route.journal]), 'Своя бронь сохранена, чужая не заняла место в цели');
        ev.result = route.journal[ev.id].result = {id:ev.id, ok:false};
        ev.phase = 'explain';
        s.blitzAsked++;
        s.answers.push(ev.result);
        bank.refresh(s);
        check(s.blitz.size===2 && stars(s)===2, 'Показ разбора не дублирует ответ');

        stock(0);
        s = sample(0,0);
        s.right = 2;
        bank.refresh(s);
        check(!s.blitz.size && !s.sky.limit && stars(s)===2, 'Пустой Блиц не стирает ошибки в пути');
        FlightRing.paint();
        check(SkyFlight.progress(s)===0 && ring.getAttribute('role')==='img' && !ring.hasAttribute('aria-valuenow') &&
            !ring.getAttribute('aria-label').includes('До вопроса'), 'Пустой Блиц не обещает вопрос');
        s = sample(1,1);
        bank.refresh(s);
        FlightRing.paint(1);
        check(ring.getAttribute('aria-label').includes('открыты'), 'Последний вопрос уже открыт');
        stock(2);
        s = sample(0,0);
        bank.refresh(s);
        FlightRing.paint();
        check(ring.getAttribute('role')==='progressbar' && ring.getAttribute('aria-valuenow')==='37', 'Кольцо вернулось к сбору 9 из 24');

        s = sample(1,0);
        s.blitz.awaitingBank = true;
        qzBankReady = false;
        bank.refresh(s);
        SkyFlight.syncLimit(s);
        check(bank.stock(s)===null && s.blitz.size===5 && s.sky.limit===5, 'Загрузка банка не равна исчерпанию');
        qzBankReady = true;
        bank.refresh(s);
        check(!s.blitz.awaitingBank && s.blitz.size===3 && s.blitz.target===2 && s.sky.limit===3, 'После загрузки учтён уже данный ответ');
        stock(0);
        for (const state of ['complete','award','classic']) {
            s = sample(2,2);
            if (state==='classic') s.blitz.aerial=false;
            else s[state]=state==='award'?{stars:2}:true;
            const old = JSON.stringify(s);
            bank.refresh(s);
            SkyFlight.syncLimit(s);
            check(JSON.stringify(s)===old && bank.stock(s).size===5, 'Без пересчёта '+state);
        }
        stock(1);
        s = sample(0,0);
        delete s.blitz;
        Object.assign(s,{closed:false, asked:0, right:0, skyDone:0});
        Object.assign(s.sky,{leg:1, limit:1, chargedAt:3});
        bank.refresh(s);
        check(s.finalOnly && s.noRoad && s.sky.limit===0 && s.sky.chargedAt==null && s.sky.total===9 &&
            bank.stock(s).size===1, 'Последнее задание оставлено к Блицу, лишнего открытия нет');
        stock(0,1);
        s = sample(0,0);
        delete s.blitz;
        Object.assign(s,{closed:false, asked:0, right:0, skyDone:0});
        Object.assign(s.sky,{leg:1, phase:'question', limit:1});
        const held = {id:ids[0], key:s.uid+'/q1', sky:1, order:'DBAC', phase:'ask', deadline:8010};
        s.queue.push(held);
        route.journal[held.id] = {key:held.key, topic:'geo', theme:'geo', shown:10};
        SkyFlight.syncLimit(s);
        check(s.queue[0]===held && s.sky.limit===1 && bank.stock(s).size===0, 'Уже показанный вопрос в пути сохранён и не обещан в Блице');
        stock(1);
        s = sample(2,2);
        delete s.sky;
        s.finishing = true;
        SkyFlight.syncLimit(s);
        check(s.blitz.size===3 && stars(s)===3, 'Остаток уточнён до расчёта звёзд после закрытия неба');
        stock(8);
        s = sample(1,1);
        s.blitz.size = s.sky.limit = 2;
        s.blitz.target = 1;
        bank.refresh(s);
        check(s.sky.limit===2 && s.blitz.target===1, 'Запас не растёт сверх начального лимита');

        // Чужая бронь фото до показа может исчезнуть после подтверждённого «Заново».
        s = startSmall(2);
        const miss = {id:ids[1], key:s.uid+'/b1', blitz:1, ok:false, timeout:true};
        s.answers.push(miss);
        s.blitzAsked = s.sky.opened = 1;
        s.sky.total += 24;
        route.journal[miss.id] = {key:miss.key, topic:'geo', theme:'geo', shown:10, result:miss};
        const pending = {key:'other/b1', topic:'all', theme:'geo', reserved:100};
        route.journal[ids[0]] = pending;
        bank.refresh(s);
        const reduced = s.blitz.size===1 && s.sky.limit===1;
        delete route.journal[ids[0]];
        s = collected.quiz = structuredClone(s);
        const returned = bank.stock(s);
        bank.refresh(s);
        const restored = s.blitz.size===2 && s.sky.limit===2 && s.blitz.target===1;
        stock(6);
        route.journal[miss.id] = {key:miss.key, topic:'geo', theme:'geo', shown:10, result:miss};
        bank.refresh(s);
        check(reduced && returned.size===2 && returned.target===1 && restored && s.blitz.size===2 && s.sky.limit===2 &&
            s.blitzAsked===1 && !s.blitzRight && s.answers.length===1 && s.answers[0].timeout && stars(s)===2,
            'Снятие чужой брони возвращает второй шанс до исходного предела Блица, сохраняя ошибку');

        s = startSmall(1);
        route.journal[ids[0]] = pending;
        bank.refresh(s);
        const empty = s.empty && s.blitz.size===0 && s.sky.limit===0;
        delete route.journal[ids[0]];
        s = collected.quiz = structuredClone(s);
        const available = bank.stock(s);
        bank.refresh(s);
        check(empty && available.count===1 && available.size===1 && available.target===1 && !s.empty &&
            s.blitz.size===1 && s.blitz.target===1 && s.sky.limit===1 && stars(s)===2,
            'Возврат последней карточки снимает признак пустого банка и требует 1 из 1');

        s = startSmall(1);
        const only = bank.nextBlitz(s);
        Object.assign(only,{id:ids[0], sky:3, order:'DBAC', phase:'ask', deadline:8010});
        s.sky.phase = 'question';
        s.paused = true;
        route.journal[only.id] = {key:only.key, topic:'geo', theme:'geo', shown:10};
        s = collected.quiz = structuredClone(s);
        const asking = bank.stock(s);
        s.queue[0].phase = 'explain';
        s.queue[0].result = route.journal[only.id].result = {id:only.id, ok:false, timeout:true};
        s.answers.push(s.queue[0].result);
        s.blitzAsked = 1;
        const explaining = bank.stock(s);
        check(!s.asked && asking.count===1 && explaining.count===0 &&
            [asking,explaining].every(v => v.finalOnly && v.size===1 && v.target===1) && stars(s)===2,
            'При восстановлении единственной карточки и её разбора предстарт не добавляет 70% в пути');

        // «Обо всём» держит один ID. Второй остаётся в «Географии» для Блица.
        stock(1,0,1);
        s = sample(0,0);
        delete s.blitz;
        Object.assign(s,{closed:false, asked:0, right:0, skyDone:0});
        const lift = leg => {
            collected.question = SkyFlight.goal(leg);
            collected.points = FlightScore.restore(null,collected.question);
            s.sky = {leg, phase:'fly', opened:0, limit:3};
            bank.refresh(s);
            return s.sky.limit;
        };
        function land(leg) {
            s.skyDone |= 1<<(leg-1);
            delete s.sky;
            collected.points.peak = ++collected.question;
        }
        const first = lift(1);
        land(1);
        const beforeSecond = structuredClone(collected);
        const second = lift(2);
        land(2);
        check(first===0 && second===0 && !s.asked && s.noRoad, 'Оба подъёма прошли без доступных вопросов');
        delete route.journal[ids[0]];
        s = collected.quiz = structuredClone(s);
        const late = bank.stock(s);
        bank.refresh(s);
        check(late.finalOnly && late.size===2 && late.target===1 && s.noRoad,
            'После двух пустых подъёмов освобождённый вопрос идёт в Блиц без требования 70%');
        function winBlitz() {
            collected.question = 100;
            collected.points = FlightScore.restore({peak:100, first:100, clean:100},100);
            s.closed = true;
            bank.startBlitz(s,true);
            for (const q of bank.eligible().slice(0,s.blitz.size)) {
                const ev = bank.nextBlitz(s);
                const a = {id:q.id, key:ev.key, blitz:ev.blitz, ok:true};
                s.queue.shift();
                s.blitzAsked++;
                s.answers.push(a);
                s.blitzRight++;
                route.journal[q.id] = {key:a.key, topic:'geo', theme:'geo', shown:10, result:a};
            }
            bank.refresh(s);
            return stars(s);
        }
        check(winBlitz()===3 && s.blitz.size===2 && s.blitzRight===2 && !s.asked,
            'Два из двух в Блице дают третью звезду, когда в пути не предлагали заданий');

        stock(2);
        collected = beforeSecond;
        s = collected.quiz;
        const early = bank.stock(s);
        bank.refresh(s);
        check(!early.finalOnly && early.size===1 && !s.noRoad && lift(2)===1,
            'Возврат до второго подъёма оставляет по одному вопросу в пути и в Блице');
        const timeout = {id:ids[0], key:s.uid+'/q1', blitz:0, ok:false, timeout:true};
        s.answers.push(timeout);
        s.asked = 1;
        route.journal[timeout.id] = {key:timeout.key, topic:'geo', theme:'geo', shown:10, result:timeout};
        land(2);
        bank.refresh(s);
        check(winBlitz()===2 && s.blitzRight===1 && s.asked===1 && !s.right,
            'Настоящий таймаут в пути не прощается при идеальном Блице');

        // До последнего кадра банк общий. На спуске больше нельзя добрать знаки.
        for (const [before,after] of [[3,2],[2,3]]) {
            stock(before-1);
            s = sample(1,1);
            s.blitz.size = s.sky.limit = 3;
            s.blitz.target = 2;
            s.sky.elapsed = 59.99;
            bank.refresh(s);
            const live = s.blitz.size===before && s.blitz.target===before-1;
            Object.assign(s.sky,{phase:'down', elapsed:60});
            stock(after-1);
            s = collected.quiz = structuredClone(s);
            const preview = bank.stock(s);
            bank.refresh(s);
            const same = s.sky.limit===before && s.blitz.size===before;
            delete s.sky;
            s.skyDone = 7;
            s.finishing = true;
            SkyFlight.syncLimit(s);
            check(live && preview.size===before && preview.target===before-1 && same &&
                s.blitz.size===before && stars(s)===(before===3?2:3),
                'Пауза на спуске не меняет Блиц при сдвиге запаса '+before+' → '+after);
        }
        // Вопрос в последний миг ещё можно закрыть после 0:00.
        stock(0,1);
        s = sample(1,1);
        Object.assign(s.blitz,{size:3,target:2});
        Object.assign(s.sky,{phase:'question',limit:3,elapsed:60,collected:32});
        const finalCard = {id:ids[0],key:s.uid+'/b2',sky:3,blitz:2};
        s.queue.push(finalCard);
        route.journal[finalCard.id] = {key:finalCard.key,topic:'geo',theme:'geo',shown:10};
        bank.refresh(s);
        check(s.queue[0]===finalCard && s.blitz.target===2 && s.sky.limit===3 && stars(s)===2,
            'При 0:00 бронь последнего вопроса не меняет требование двух верных ответов');
        stock(1);
        s = sample(0,0);
        Object.assign(s.sky,{phase:'down',elapsed:60});
        s.blitz.awaitingBank = true;
        bank.refresh(s);
        check(s.blitz.size===1 && s.blitz.target===1 && !s.blitz.awaitingBank,
            'Предварительный размер всё ещё уточняется при первой загрузке банка после 0:00');

        s = sample(0,0);
        delete s.blitz;
        Object.assign(s,{closed:false,asked:0,right:0,skyDone:0});
        Object.assign(s.sky,{leg:1,phase:'up',limit:3,elapsed:0,clock:0,collected:0,total:0});
        collected.question = collected.points.peak = SkyFlight.goal(1);
        FlightRing.paint();
        check(ring.getAttribute('aria-label')==='Подъём в небо' && !ring.hasAttribute('aria-valuenow'),
            'Вход в облака не обещает готовый вопрос');
        try {
            const score = document.getElementById('skyScore');
            Object.assign(s.sky,{phase:'unlock',elapsed:60,clock:60,collected:29,total:29,chargedAt:60});
            SkyFlight.hud(s.sky);
            FlightRing.paint();
            check(ring.getAttribute('aria-label')==='Вопрос открывается' &&
                score.getAttribute('aria-label')==='Собрано знаков 29. Открыто вопросов 1 из 3',
                'Гарантированная карточка при 29 из 30 не обещает дальнейший сбор');
        } finally {
            SkyFlight.hide();
        }

        // В целях отличаем проигранный короткий Блиц от паузы на чужой брони.
        const prevPairs = route.pairs;
        try {
            route.pairs = {};
            stock(0);
            const only = sample(0,0);
            Object.assign(only,{asked:0, right:0, noRoad:true});
            Object.assign(only.blitz,{initialSize:1, size:1, target:1});
            Object.assign(only.sky,{opened:0, limit:1});
            route.pairs[PairBook.key(route.current,selectedTopic())] = {...PairBook.fresh(),...collected};
            function condition() {
                renderFigureGoals('info');
                try {
                    const guide=goalsDialog.querySelector('.goal-accuracy');
                    const color=sel=>guide.querySelector(sel)&&getComputedStyle(guide.querySelector(sel)).color;
                    return {text:guide.textContent.trim().replace(/\s+/g,' '),bolt:color('i'),label:color('b')};
                } finally { goalsDialog.close(); }
            }
            stock(1);
            const before=condition();
            check(before.text==='Только Блиц 1 из 1' && before.label==='rgb(216, 175, 255)' && before.bolt===before.label,
                'В целях одиночный Блиц сохраняет цвет счётчика и молнии');
            stock(0);
            only.blitzAsked=only.sky.opened=1;
            check(condition().text==='Блиц не пройден · 0 из 1','После последней ошибки виден результат');
            only.blitzRight=1;
            check(condition().text==='Только Блиц 1 из 1','Успешный ответ не показывает поражение');
            only.blitzRight=0;
            only.blitz.initialSize=2;
            stock(0,0,1);
            check(condition().text==='Только Блиц 1 из 1','Чужая бронь не означает поражение');
            delete route.journal[ids[0]];
            check(condition().text==='Только Блиц 1 из 2','После снятия брони виден второй шанс');
        } finally { route.pairs=prevPairs; }

        // После 0:00 новое кольцо уже не собрать, но готовых может быть два.
        const q = QUIZ_QUESTIONS.find(q => q.theme==='geo' && !q.photo);
        function hint(size,opened,charge,elapsed,ok) {
            const s = sample(opened,opened);
            Object.assign(s.blitz,{size,target:Math.max(1,size-1)});
            Object.assign(s.sky,{phase:'question',limit:size,collected:charge,elapsed});
            const ev = {id:q.id,order:'ABCD',sky:3,blitz:opened+1,prize:5,deadline:12345};
            if (ok!=null) {
                ev.result = {ok,chosen:ok?q.correct:q.correct==='A'?'B':'A'};
                s.blitzAsked++;
                if (ok) s.blitzRight++;
            }
            FlightCard.question(s,ev,q);
            return FlightCard.el.querySelector('.fq-target').textContent.trim().replace(/\s+/g,' ');
        }
        try {
            FlightCard.open();
            check(hint(5,0,24,1)==='Верно 0 · нужно 4' && !!FlightCard.el.querySelector('.fq-target .fa-star'),
                'До первого ответа видна цель Блица');
            check(hint(5,4,54,60,true)==='Блиц зачтён · 5 верных ответов' &&
                !!FlightCard.el.querySelector('.fq-target .fa-check'),'Итог идеального Блица');
            check(hint(5,3,46,59.99)==='Верно 3 · нужно 4',
                'До нуля четвёртый вопрос сохраняет подсказку полного Блица');
            check(hint(5,3,46,60)==='Нужен ещё 1 верный ответ' &&
                hint(5,3,46,60,false)==='Третья звезда недоступна.' && stars(collected.quiz)===2,
                'Последняя карточка в 0:00 не обещает запас ошибки или пятую после 3/4');
            check(hint(5,3,46,60,true)==='Блиц зачтён · 4 верных ответа' && stars(collected.quiz)===3,
                'Четвёртый верный в 0:00 выполняет цель без пятого');
            check(hint(2,0,24,60)==='Нужен ещё 1 верный ответ' &&
                hint(2,0,24,60,false)==='Третья звезда недоступна.' && stars(collected.quiz)===2,
                'Для цели 1 из 2 единственный заработанный вопрос обязателен');
            check(hint(2,0,55,60)==='Нужен ещё 1 верный ответ' &&
                hint(2,0,56,60)==='Верно 0 · нужно 1' &&
                hint(2,0,56,60,false)==='Нужен ещё 1 верный ответ',
                'Два заработанных кольца в 0:00 оставляют второй шанс');

            check(hint(1,0,24,18,false)==='Третья звезда недоступна.' &&
                !FlightCard.el.querySelector('.fq-missed'),
                'После единственного ответа Блица больше нет обещания монет');
            const gone=sample(3,1);
            Object.assign(gone.sky,{phase:'question',limit:5,elapsed:43});
            const ev={id:q.id,order:'ABCD',sky:3,blitz:4,prize:12,deadline:12345};
            FlightCard.question(gone,ev,q);
            check(FlightCard.el.querySelector('.fq-missed p')?.textContent.includes('монеты'),
                'При остатке вопросов без третьей звезды подсказка о монетах сохраняется');
            gone.blitzAsked=5;
            gone.sky.opened=4;
            FlightCard.question(gone,{...ev,blitz:5,result:{ok:false,timeout:true}},q);
            check(!FlightCard.el.querySelector('.fq-missed'),'После пятого ответа нет обещания монет');

            // Разбор помечает только нужные варианты в экранном порядке.
            // Проверяем и нижние кнопки перед ответом, и повторное открытие.
            function optionNames(question,order,mode) {
                const right = order.indexOf(question.correct), wrong = (right+1)%4;
                const ev = {id:question.id,order,sky:1,prize:5,deadline:12345};
                if (mode!=='ask') ev.result = {
                    ok:mode==='ok', timeout:mode==='timeout',
                    // Даже со старым непустым выбором тайм-аут не означает нажатие.
                    chosen:mode==='ok'?question.correct:order[wrong]
                };
                FlightCard.question(s,ev,question);
                const buttons = Array.from(FlightCard.el.querySelectorAll('.fq-option,.fq-key'));
                return buttons.length===(mode==='ask'?8:4) && buttons.every(button => {
                    const i = Number(button.dataset.pick);
                    const note = mode==='ask'?'':i===right?' — верный ответ':
                        mode==='wrong' && i===wrong?' — твой ответ, неверно':'';
                    return button.getAttribute('aria-label')===QZ_LABELS[i]+'. '+question.options[order[i]]+note &&
                        button.classList.contains('miss')===(mode==='wrong' && i===wrong);
                });
            }
            check(optionNames(q,'CABD','ask') && optionNames(q,'CABD','wrong') && optionNames(q,'CABD','wrong'),
                'Только в разборе отмечены верный и выбранный неверный варианты без повторов');
            check(optionNames(q,'BDAC','timeout') && optionNames(q,'DCBA','ok'),
                'При тайм-ауте и верном ответе отмечен только верный вариант');
            const another = QUIZ_QUESTIONS.find(a => a.theme==='geo' && !a.photo && a.id!==q.id);
            check(optionNames(another,'DBAC','ask'),
                'На следующей карточке все варианты снова без подсказок');
        } finally {
            FlightCard.close();
        }

        return passed;
    } finally {
        ({route, collected, quizSeen, qzBankReady} = saved);
        FlightRing.paint();
    }
};
