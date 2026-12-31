// Из меню после обучения — await page.evaluate(require('./tests/check-daily-routes.cjs')).
// Подставляем только состояние в памяти. Сохранение и меню не меняем.
module.exports=async function checkDailyRoutes(){
    if(gameActive||tutorialSession||FLIGHT_GOAL!==100)throw Error('Нужно меню при длине 100');
    await qzLoadBank();
    const saved={route,collected,attempts,quizSeen,qzBankReady,playDay};
    const passed=[],api=DailyRoutes,ids=t=>QUIZ_QUESTIONS.filter(q=>q.theme===t).map(q=>q.id);
    const a=ids('internet'),b=ids('kino');
    function check(ok,label){
        if(!ok)throw Error(label);
        passed.push(label);
    }
    function pair(rows,city=0,topic='internet'){
        return rows.find(r=>r.city===city&&r.topic===topic);
    }
    function setup(n=2){
        attempts=n;playDay=todayKey();quizSeen=()=>[];
        route={...saved.route,current:0,unlocked:0,keys:MapKeys.fresh(),selected:CITIES.map(()=>'internet'),
            pairs:{},journal:{},pending:false,draw:null};
        route.keys.opened=[CITIES[0].id,CITIES[5].id];
        collected=PairBook.get(0,'internet');
    }
    function keep(x,y=0){
        const open=new Set([...a.slice(0,x),...b.slice(0,y)]);
        const seen=QUIZ_QUESTIONS.filter(q=>!open.has(q.id)).map(q=>q.id);
        quizSeen=()=>seen;
    }
    function pause(city,topic,n,stops){
        const f=PairBook.get(city,topic);
        if(stops)f.skyStops=stops;
        f.attempt={source:'day',day:playDay};
        f.quiz={uid:PairBook.key(city,topic)+'/12',asked:0,blitzAsked:0,queue:[]};
        const first=SkyFlight.goal(1,f),second=SkyFlight.goal(2,f);
        f.question=f.points.peak=n??first;
        f.quiz.skyDone=f.question>=second?3:f.question>=first?1:0;
        return f;
    }
    const here=()=>pair(api.available());
    const plan=()=>here().legs.join('');
    try{
        setup();
        const original=JSON.stringify(route);
        let reads=0;
        quizSeen=()=>{reads++;return []};
        const open=api.available();
        check(open.length===52&&open.every(r=>r.city===0||r.city===5),'Две открытые карты без выдачи новых ключей');
        check(open.filter(r=>r.current).length===1&&pair(open).current&&!pair(open).paused,'Выбранная пара');
        check(JSON.stringify(route)===original&&reads<=1,'Один обход истории без создания пар');
        check(here().left===100&&here().leftTours===7&&plan()==='3335','Вся дистанция и 14 вопросов');
        const full=here();
        check(full.coinPicks===56&&full.coinBase===192&&full.coinMax===6,'Полёт с 56 монетными значками');
        check(full.coinTours.join()==='0,19,0,13,0,12,12'&&full.coinCash.join()==='0,35,0,37,0,52,68',
            'Монеты в небе и Блице отнесены к турам 19, 47, 79, 100');
        const coins=pause(0,'internet',66);
        coins.coins[4]=7;
        const lateCoins=here();
        check(lateCoins.coinBase===121&&lateCoins.coinPicks===27&&lateCoins.coinTours.join()==='0,0,0,0,11,0,16',
            'Семь значков пятой группы уже выданы, первый подъём закрыт');
        coins.question=28;coins.coins[2]=1;
        check(here().progress===66&&here().coinCash[4]===33&&here().coinCash[2]===0,
            'Штраф не возвращает выданные монеты или пройденное небо');
        coins.coins[2]=7;
        check(here().coinBase===119&&here().coinPicks===26,
            'Вторая часть разделённой группы начинается с уже выданного места');
        coins.question=coins.points.peak=99;coins.quiz.skyDone=3;
        coins.coins[5]=coins.coins[6]=8;
        check(!here().coinBase&&!here().coinPicks&&!here().coinMax,'Все оставшиеся значки уже выпущены');
        setup();
        const edge=pause(0,'internet',25,[25,68]);
        edge.quiz.skyDone=0;
        check(here().coinTours.join()==='0,22,0,0,18,0,16','Границы II, V и VII туров');
        edge.quiz.sky={leg:1,phase:'fly',elapsed:9,bonus:4,distance:1636,opened:0,limit:3,collected:0};
        const rest=here(),skipped=SkyFlight.coinPlans[0].slice(0,4).filter(Boolean);
        check(rest.coinPicks===56-skipped.length&&rest.coinBase===192-skipped.reduce((v,o)=>v+o.coins,0),
            'Пауза старой версии исключает прошедшие места');
        edge.coins[0]=6;
        check(here().coinTours[1]===16&&here().coinBase===183,'Пролёт и группа вместе не вычитаются дважды');
        edge.quiz.sky.elapsed=60;
        check(here().coinTours[1]===0&&here().coinPicks===34,'В 0:00 остаются второй подъём и Блиц');
        edge.quiz.sky.phase='down';edge.quiz.sky.elapsed=15;
        check(here().coinBase===149,'На спуске первому подъёму не добавляем монеты');
        delete edge.quiz.sky;edge.quiz.skyDone=1;
        edge.skyStops=[43,77];edge.question=edge.points.peak=43;
        check(here().coinTours.join()==='0,0,0,0,0,18,16','Поздний второй подъём относится к VI туру');
        edge.quiz.skyDone=3;edge.question=edge.points.peak=100;
        edge.quiz.sky={leg:3,phase:'fly',elapsed:0,bonus:0,opened:0,limit:5,collected:0};
        check(here().coinBase===88&&here().coinPicks===16&&here().coinTours[6]===16,'Блиц открыт при 100/100');
        edge.quiz.sky.elapsed=60;edge.quiz.sky.phase='question';
        check(here().coinBase===0,'Последний оплаченный вопрос не продлевает сбор');
        edge.quiz.skyDone=7;delete edge.quiz.sky;
        check(here().coinPicks===0,'Блиц сыгран');
        setup();
        qzBankReady=false;
        const loading=here();
        check(!loading.ready&&loading.legs.join('')==='0000','До сборки банка нет обещания вопросов');
        qzBankReady=true;
        const table=['0000','0001','1001','1002','1003','1004','1005','1105','1115','2115','2215','2225','3225','3325','3335'];
        table.forEach((value,i)=>{
            keep(i);
            const row=here();
            check(row.ready&&row.legs.join('')===value&&row.first.join()===[i>=2,i>=7,i>=8].join(),'Остаток '+i+' → '+value);
        });

        setup();
        const city=pause(0,'internet',31,[43,77]),desert=pause(5,'kino',31,[23,57]);
        delete city.quiz.skyDone;delete desert.quiz.skyDone;
        keep(12,12);
        const parallel=api.available();
        check(pair(parallel).legs.join('')==='335'&&pair(parallel,5,'kino').legs.join('')==='035',
            'При одинаковом прогрессе без skyDone учитываем рубежи каждой паузы');
        desert.question=desert.points.peak=SkyFlight.goal(1,desert)-1;
        keep(0,5);
        let rows=api.available();
        check(rows.length===2&&rows.every(r=>r.held&&r.paused),'Все попытки заняты, свободны только два продолжения');
        check(pair(rows).legs.join('')==='000'&&pair(rows,5,'kino').legs.join('')==='104','Остатки у двух пауз независимы');
        attempts=4;
        rows=api.available();
        check(rows.length===52&&!pair(rows,0,'kino').paused&&!pair(rows,5).paused,'При наличии попытки другая карта той же темы доступна с нуля');
        delete city.attempt;
        city.question=30;city.points.peak=39;
        city.quiz.skyDone=Number(city.points.peak>=SkyFlight.goal(1,city));
        check(!here().held&&here().paused&&here().left===61&&here().leftTours===4,'После штрафа считаются только новые знаки');
        attempts=1;
        check(!here()&&api.available().length===1,'Продолжение после потери требует попытки');
        attempts=2;
        const mirror=pause(5,'internet',9);
        check(!here()&&pair(api.available(),5).held,'При всех занятых попытках незакреплённый маршрут недоступен');
        attempts=3;
        check(here().paused&&!here().held&&pair(api.available(),5).held,'Свободная попытка разрешает продолжение этой же темы на другой карте');
        delete mirror.attempt;
        check(here().paused&&pair(api.available(),5).paused,'Два старых остатка без закрепления не стирают друг друга');
        city.quiz.practice=true;
        check(!here(),'Учебный полёт исключён');
        route.draw={};
        check(!api.available().length,'Незакрытый приз не позволяет стартовать');

        setup(1);
        const f=pause(0,'internet',null,[43,66]),s=f.quiz;
        s.skyDone=0;
        const k=s.sky={leg:1,phase:'fly',elapsed:0,limit:3,opened:0,collected:0};
        check(plan()==='335'&&here().first[0],'Первый подъём ещё не начат');
        k.elapsed=59.99;
        check(plan()==='135','В последнюю секунду остаётся первый обычный вопрос');
        k.elapsed=60;k.phase='question';
        const ev={key:'inside',id:a[0],sky:1,deadline:Date.now()+60000};
        s.queue=[ev];route.journal[ev.id]={key:ev.key};
        keep(2);
        check(plan()==='101'&&here().first[0],'Своя бронь возвращена один раз');
        check(pair(api.available(),0,'all')===undefined,'Защита последней попытки');
        attempts=2;
        check(pair(api.available(),0,'all').legs.join('')==='0001','В «Обо всём» чужая бронь недоступна');
        ev.deadline=Date.now()-1;
        check(plan()==='001'&&!here().first[0],'Истёкший вопрос не даёт нового верного ответа');
        ev.result=route.journal[ev.id].result={ok:true};s.asked=1;
        check(plan()==='001'&&!here().first[0],'Разбор уже начисленного ответа');
        s.queue=[];s.returning=true;
        check(plan()==='001','До закрытия разбора не даём вторую карточку');
        delete s.returning;keep(12);
        Object.assign(k,{opened:1,phase:'fly',elapsed:10,distance:1818,first:30,collected:0});
        check(plan()==='235'&&!here().first[0]&&here().first[1],'Первый вопрос отвечен, остаются два в первом подъёме');
        k.phase='down';
        check(plan()==='035','Спуск первого подъёма');
        s.skyDone=1;f.question=f.points.peak=SkyFlight.goal(2,f);
        Object.assign(k,{leg:2,phase:'fly',limit:0,opened:0});
        check(plan()==='005','Нулевой лимит второго неба уже не растёт');

        f.question=f.points.peak=100;s.skyDone=3;
        Object.assign(k,{leg:3,phase:'fly',limit:5,elapsed:0,opened:0});
        s.blitz={aerial:true,size:5};
        check(plan()==='005'&&here().leftTours===0,'Знаки закончились, Блиц доступен');
        s.blitz.size=0;
        check(plan()==='000','Изначально пустой Блиц');
        s.blitz.initialSize=5;
        check(plan()==='005','После снятия чужой брони можно восстановить исходный предел');
        s.blitz.size=5;k.phase='question';k.elapsed=60;
        for(const [marks,left] of [[24,1],[55,1],[56,2],[95,3],[195,5]]){
            k.collected=marks;
            check(plan()==='00'+left,'Блиц 0:00, в кольце '+marks);
        }
        s.blitzAsked=1;s.queue=[{blitz:1,result:{ok:false}}];
        check(plan()==='004','На разборе Блица первый уже учтён');
        k.phase='down';s.queue=[];
        check(plan()==='000','Спуск Блица закрывает сбор');
        s.complete=true;f.wins=1;delete f.attempt;
        check(!here().paused&&here().progress===0&&plan()==='2225','После победы начинается новый полёт с остатком 11 вопросов, прогноз '+plan());

        setup();
        const late=pause(0,'internet',83);
        pause(5,'kino',21);keep(7,1);
        check(!api.next().length,'До VII тура поздняя замена не нужна');
        late.question=late.points.peak=84;late.quiz.asked=4;
        const copy=JSON.stringify(route),now=api.available(),later=api.next(now);
        const replay=pair(later);
        check(pair(now).leftTours===1&&pair(now).legs.join('')==='005','VII тур и остаток вопросов текущей паузы');
        check(pair(now).canContinue&&later.length&&later.every(r=>!r.canContinue)&&!api.next(later).length,
            'После победы не строим цепочку из нескольких новых полётов');
        check(replay.after.city===0&&replay.after.topic==='internet'&&!replay.paused&&replay.left===100,'Своя карта доступна после победы');
        check(replay.legs.join('')==='1001'&&pair(later,0,'all').legs.join('')==='1002','Следующий заход учитывает расход своей и общей темы');
        check(pair(later,0,'kino')&&!pair(later,5,'kino'),'Следующий запуск не трогает другую паузу');
        check(JSON.stringify(route)===copy&&new Set(later.map(r=>r.city+'/'+r.topic)).size===later.length,'Прогноз не меняет профиль и не дублирует пары');
        late.attempt.day='2000-01-01';attempts=1;
        check(here().held&&!here().canContinue&&!api.next().length,'Вчерашняя дневная попытка не добавится к сегодняшним');
        attempts=2;
        check(here().canContinue&&api.next().length>0,'Вчерашнюю паузу можно доиграть при свободной сегодняшней');
        return passed;
    }finally{
        ({route,collected,attempts,quizSeen,qzBankReady,playDay}=saved);
    }
};
