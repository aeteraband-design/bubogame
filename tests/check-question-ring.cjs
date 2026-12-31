// Одноразовый профиль, меню после пропуска урока и закрытия подсказки.
// await page.evaluate(require('./tests/check-question-ring.cjs'))
// Меняем только начальную позицию, запас и режим полёта. Координаты знаков,
// касания, переход к вопросу и возврат считаются функциями игры.
module.exports = async function checkQuestionRing() {
    const check = (v, why) => { if (!v) throw Error(why); };
    check(!gameActive && !tutorialSession && !BuboStorage.stopped && pfGet()?.tutorialSkipped &&
        !FlightAttempts.occupied().length && !PG.xp, 'Нужен новый профиль');
    await qzLoadBank();
    startOrResumeFlight(selectedTopic());
    handleTap({keyboard:true});
    const rows = [], sounds = [];
    const draw = SkyArt.draw, sound = SkyArt.sound, step = dtMult;
    function marks(k,checkReturn=false) {
        const list = [];
        SkyArt.draw = (g, sky, b, each, trail) => {
            if(checkReturn)check(!trail.length, "Вернулись следы прошлых знаков");
            each(sky, (i,x,y,last) => list.push({i,x,y,last}), true);
        };
        try { SkyFlight.draw(null,k); }
        finally { SkyArt.draw = draw; }
        return list;
    }
    const lit = list => list.filter(m=>m.last).map(m=>m.i).join();
    const cues = ['unlock','readyMark','nearMark','bubble','mark'];
    try {
        dtMult = 1;
        SkyArt.sound = kind => sounds.push(kind);
        let done=0;
        for (const leg of [1,2,4,3]) {
            const base = FlightRing.state();
            delete base.sky;
            base.skyDone = done;done|=1<<(leg-1);
            pipes.length = items.length = 0;
            collected.question = collected.points.peak = SkyFlight.goal(leg);
            for (let i=0; i<800 && base.sky?.phase!=='ready'; i++) SkyFlight.transition();
            check(base.sky?.phase==='ready' && SkyFlight.tap(), 'Нет входа в небо ' + leg);
            const target = leg===3 ? 24 : 30;
            function run(mode, need, cue) {
                const name = leg+' '+mode+' за '+need;
                const test = (v, why) => check(v,name+' — '+why);
                const s = collected.quiz = structuredClone(base), k = s.sky;
                const two = mode==='двойной', miss = mode==='промах', empty = mode==='пусто';
                const end = mode==='финиш', chain = mode==='подряд', warning = mode==='5 секунд';
                SkyFlight.hide();
                shazamReset();
                speedBoostTime = 0;
                gameSpeedFactor = 1;
                items.length = 0;
                if (two || end) {
                    shazamStart(); SHZ.t=SHZ.INTRO; shazamUpdate(); SHZ.left=720;
                }
                Object.assign(k, {elapsed:end?59.995:warning?54.995:12, clock:12, collected:target-need,
                    total:target-need, bonus:1000, warning:end});
                if (empty) { s.empty=true; k.limit=0; }
                // Подводим первый знак к сове за один обычный шаг. Для двойного
                // подбора сова посередине соседней пары, для промаха знак уже позади.
                k.distance=206+(two?27:miss?65:0)-3.03*shazamSpeedMul();
                const before = marks(k);
                test(lit(before)===(need<=3&&!empty?String(need-1):''), 'Начальная подсветка');
                if (empty) test(!before.length, 'Знаки после лимита');
                owl.x=getOwlStartX(); owl.vy=0;
                owl.y=miss?50:two?(before[0].y+before[1].y)/2:before[0]?.y??height*.45;
                sounds.length = 0;
                SkyFlight.advance(k);
                const got = empty || miss ? 0 : two ? 2 : 1;
                test(k.total===target-need+got, 'Число подобранных знаков');
                test(sounds.join()===cue, 'Сигнал в кадре подбора — '+sounds.join());
                const show = !empty && !end && need>got && need-got<=3;
                const index = need-1+Number(miss);
                test(lit(marks(k))===(show?String(index):''), 'Подсветка после подбора');
                if (miss) test(k.first===1 && k.missedMarks.includes(0), 'Пропущенный знак остался доступен');
                if (warning) test(k.warning, 'Нет предупреждения о времени');
                if (end && !cue) test(k.elapsed===60 && (leg===3 ? k.finishFlag && k.phase==='fly' : k.phase==='down') && !s.queue.length, 'Лишняя карточка Блица');
                if (chain) {
                    // После первого подбора ведём сову за знаками, не меняя
                    // скорость, счёт и дистанцию. Цель остаётся четвёртой.
                    for (let frame=0;frame<90 && k.phase==='fly';frame++) {
                        const next = marks(k);
                        test(lit(next)==='3', 'Пузырёк сместился при последовательном сборе');
                        owl.y=next.find(m=>m.i===k.first).y;
                        SkyFlight.advance(k);
                    }
                    test(k.phase==='unlock' && k.first===4 && k.collected===target && !lit(marks(k)),
                        'Пузырёк должен открыться на четвёртом знаке');
                    test(sounds.join()==='bubble,nearMark,readyMark,unlock', 'Последовательность — '+sounds.join());
                    rows.push({leg,mode,need,got:k.first,cues:sounds.slice()});
                    return;
                }
                if (cue==='unlock') {
                    const left=SHZ.left, time=k.elapsed;
                    test(k.phase==='unlock' && (!end || time===60), 'Не началось открытие');
                    const noStock = mode==='последняя бронь';
                    if (noStock) {
                        s.empty=true;
                        SkyFlight.syncLimit(s,0);
                    }
                    holdFlight(true);
                    for (let i=0;i<5;i++) SkyFlight.hud();
                    test(flightHeld && sounds.length===1, 'Звук на паузе');
                    holdFlight(false);
                    const pickedAt=k.clock;
                    let arrivedAt;
                    for (let i=0;i<75 && k.phase==='unlock';i++) {
                        SkyFlight.transition();
                        if(arrivedAt==null && sounds.includes('ringHit'))arrivedAt=k.clock;
                    }
                    test(k.clock-pickedAt<=.49,'Пауза перед вылетом дольше полусекунды');
                    if(arrivedAt!=null)test(k.clock===arrivedAt,
                        'Попадание в счётчик и вылет должны совпадать в одном кадре');
                    if (noStock) {
                        test(k.phase==='fly' && !s.queue.length && sounds.length===1, 'Неверный отклик при пустом банке');
                        rows.push({leg,mode,need,got,cues:sounds.slice()});
                        return;
                    }
                    test(k.phase==='question' && s.queue.length===1 && s.queue[0].sky===leg, 'Число карточек');
                    test(left===SHZ.left && time===k.elapsed, 'Потеря времени');
                    const hit=got>=need && !goalMotion.matches && !window.__quiet019;
                    test(sounds.join()===(hit?'unlock,ringHit':'unlock'), 'Сигналы при открытии — '+sounds.join());
                    const n = sounds.length;
                    s.queue.length=0;
                    if (leg===3) s.blitzAsked=1;
                    SkyFlight.afterCard(s);
                    marks(k,true);
                    k.clock+=1;
                    SkyFlight.hud();
                    test(sounds.length===n && k.collected===Math.max(0,got-need), 'Задержанный сигнал или неверный остаток');
                }
                rows.push({leg,mode,need,got,cues:sounds.slice()});
            }
            for (const need of [5,4,3,2,1]) {
                run('обычный',need,cues[need-1]);
                run('двойной',need,cues[Math.max(0,need-2)]);
                if (need<=4) run('5 секунд',need,cues[need-1]);
                if (need<=3) {
                    run('промах',need,'');
                    run('пусто',need,'');
                }
            }
            run('подряд',4,'bubble');
            run('финиш',1,'unlock');
            // Первый вопрос обычного неба гарантирован. В Блице нужен весь набор.
            run('финиш',2,leg===3?'':'unlock');
            if (leg!==3) run('последняя бронь',1,'unlock');
            collected.quiz = base;
        }
        return rows;
    } finally {
        SkyArt.draw=draw;
        SkyArt.sound=sound;
        dtMult=step;
        holdFlight(true);
    }
};
