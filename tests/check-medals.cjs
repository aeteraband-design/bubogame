// Для одноразового локального профиля. Пропусти урок и закрой окно целей.
// await page.evaluate(require('./tests/check-medals.cjs'))
// Меняет сохранение. Подставляем счётчики и состояния перед событием, затем
// вызываем игровые обработчики. Сценарий списка из 51 награды сохранён внизу.
module.exports = async function checkMedals() {
    const key='bubo_medals_v2', legacy='bubo_medals_v1';
    const state=()=>pfLoad(key,{got:{},counts:{}});
    const write=(k,s)=>BuboStorage.setItem(k,JSON.stringify(s));
    function check(ok,label){if(!ok)throw Error(label);}
    check(!gameActive && !tutorialSession && !BuboStorage.stopped && pfGet()?.tutorialSkipped &&
        !PG.xp && !PS.q && !PS.qzOk && !PS.att && !coinsGet() && !route.pending && !route.draw &&
        !Object.keys(state().got).length && !BuboStorage.getItem(legacy) &&
        FLIGHT_GOAL===100 && CRYSTAL_GOAL===100 && FlightRing.config.blitz===5,
        'Нужен новый профиль после пропуска урока и обычные дистанции');
    gameLoop=()=>{};
    await qzLoadBank();
    const goals=[0,1,10,3,6,20,100,100,40,5,15,5,50,50,2,2000,75,2,24,10,10,
        1,6,2,10,1,10,100,100,100,10,50,10,3,750,750,1,24,24,8,99,1,100];
    function expect(n,yes=true,count){
        const s=state(), value=s.counts[n]||0;
        check(!!s.got[n]===yes && (count===undefined||value===count),
            'Медаль №'+n+' «'+medalArt[n-1].name+'» — ожидалось '+[yes,count]+', получено '+[!!s.got[n],value]);
    }
    function near(n,left=1){
        const s=state();
        expect(n,false);
        s.counts[n]=goals[n]-left;
        write(key,s);
    }
    function gallery(done){
        const panel=document.createElement('div');
        panel.innerHTML=medals.list();
        const cards=panel.querySelectorAll('[data-medal]');
        check(cards.length===42 && panel.querySelector('.goals-heading b').textContent===done+' из 42','Счётчик достижений');
        cards.forEach((card,i)=>{
            const n=i+1,meter=card.querySelector('.meter');
            check(+card.dataset.medal===n && !!card.classList.contains('open')===!!state().got[n],'Карточка №'+n);
            check(goals[n]===1?!meter:meter?.textContent===(done?goals[n]:Number(n===40))+' / '+goals[n],'Шкала №'+n);
        });
    }
    gallery(0);
    // В архиве №4 означал 500 знаков, №13 — 50 опьянений, №42 — одно восстановление.
    const old={got:{1:101,4:102,13:103,18:104,42:105,47:106},counts:{},food:{}};
    medals.reset();write(legacy,old);medals.sync(true);
    expect(1);expect(15,false,500);expect(29,false,50);expect(16,true,75);
    expect(14,false,1);expect(30,false,1);
    check(state().got[16]===104 && BuboStorage.getItem(legacy)===JSON.stringify(old),'Перенос архива v1');
    medals.reset();medals.sync(true);
    route.unlocked=5;
    function enter(i,id){
        if(gameActive)returnToHome();
        chooseCity(i,false,id);
        startOrResumeFlight(id);
        handleTap({keyboard:true});
        check(gameActive && route.current===i && selectedTopic()===id && FlightAttempts.held(collected),'Старт '+id);
    }
    function toss(grumpy){
        const toss={l:{grumpy},age:0,frames:1,x0:owl.x,y0:owl.y,dx:0,dy:0,size:1};
        routeFauna.buboRestore({...routeFauna.buboSnapshot(),toss});
        routeFauna.tick(0,0,1);
    }
    // У отдельных попыток свои жизни и комбинации. Еда из проёма не является броском.
    enter(4,'geo');
    collectMeal({type:'pizza'});
    shieldTime=120;toss(true);expect(21,false);
    lives=.5;updateLivesHUD();cityMarkDamage(true);
    lives=maxLives;updateLivesHUD();expect(14,false,0);
    shieldTime=0;toss(false);expect(21,false);
    lives=.5;updateLivesHUD();
    enter(4,'geo');
    check(collected.medalRun?.bananaStone===1 && route.medalAttempt?.half,'Обычная пауза');
    enter(0,'all');
    lives=maxLives;updateLivesHUD();expect(14,false,0);
    enter(4,'geo');
    check(lives===.5 && route.medalAttempt?.half,'Возврат к половинке жизни в своей теме');
    shieldTime=120;toss(true);expect(21);
    lives=maxLives-.5;updateLivesHUD();expect(14,false,0);
    grantHeartBonus('life');updateLivesHUD();expect(14,false,1);
    lives=.5;updateLivesHUD();lives=maxLives;updateLivesHUD();expect(14,true,2);
    enter(0,'all');
    const q=FlightRing.state();
    // Обычный бросок до тренировки мог закрыть испытание джунглей.
    const beforePractice=pfAwards.record().total;
    expect(42,false,beforePractice);
    q.practice=true;
    medals.bonus('pipes');medals.meal({type:'burger'});medals.daily(100,true);
    expect(9,false,0);expect(28,false,0);expect(42,false,beforePractice);
    delete q.practice;
    const wallet=coinsGet();
    medals.daily(99,false);expect(41,false);expect(42,false,99);
    // Выполнено два задания из трёх. Третье — 35 монет по пути, без доплат.
    write('bubo_achievements',{...pfAwards.record(),day:todayKey(),last:todayKey(),days:1,total:99,paid:[true,true,false]});
    Object.assign(pfTodayXp(),{found:35,tasks:{a:'A01',n:'N1',map:0,kind:1,alt:35,bank:false}});
    pfAwards.update();pfAwards.update();
    expect(41);expect(42);
    check(coinsGet()===wallet+10 && pfAwards.record().total===100,'Одно испытание, без выплат за медали');
    for(let i=1;i<ROUND_ENDS[1];i++)collectFlightQuestion();
    expect(1,false);collectFlightQuestion();expect(1);
    PS.q=1999;medals.sync(true);expect(15,false,1999);
    applySecretChange(-1);collectFlightQuestion();expect(15,false,1999);
    collectFlightQuestion();expect(15,true,2000);

    // Банк, чтение, тайм-аут, верные варианты и повторное решение одной карточки.
    function answer(ok=true){
        const ev=q.queue[0]||{key:q.uid+'/r'+(q.asked+1),tour:1,lvl:'s'};
        if(!q.queue.length)q.queue.push(ev);
        const card=FlightQuestions.reserve(q,ev);
        FlightQuestions.show(ev);
        const index=ev.order.indexOf(card.correct);
        check(FlightQuestions.decide(q,ev,index,ok?ev.ready:ev.deadline) && ev.result.ok===ok,'Решение '+ev.key);
        check(!FlightQuestions.decide(q,ev,index,ev.ready),'Повтор решения '+ev.key);
        check(FlightQuestions.advance(q),'Переход '+ev.key);
    }
    for(let i=0;i<9;i++)answer();
    expect(2,false,9);answer();expect(2);
    for(let i=0;i<4;i++)answer();
    expect(10,false,14);answer(false);answer();
    check(state().streak===1,'Тайм-аут разрывает серию');
    PS.qzOk=99;answer();expect(6);
    for(let i=0;i<12;i++)answer();
    expect(10,false,14);
    PS.qzOk=749;answer();expect(35);expect(10);
    near(30);
    medals.answer({blitzAsked:4,blitzRight:4,blitz:{size:4}},true);
    medals.answer({blitzAsked:5,blitzRight:4,blitz:{size:5}},false);
    expect(30,false,9);
    FlightQuestions.startBlitz(q);
    for(let i=0;i<4;i++)answer();
    expect(30,false,9);answer();expect(30,true,10);
    check(q.perfectCounted,'Идеальный Блиц отмечен один раз');

    // Для редких столкновений готовим мир перед событием, без замены исходников.
    function scene(i,id='all'){
        route.current=i;route.selected.fill(id);collected=topicFlight();
        routeEffects.reset();NorthShots.reset();routeFauna.reset();clearAllBuffs();shazamReset();
        FlightDice.init(FlightRing.state());
        items=[];pipes=[];owl.y=height*.45;owl.vy=0;frame=100;
        invulnerableTime=deathFreeze=0;flightHeld=waitingFirstTap=false;
        stamina=70;lives=2;maxLives=5;dtMult=1;pipeDistanceTracker=-5000;
    }
    scene(0);
    near(7);near(29);near(5);
    drunkTime=.1;update();expect(29);expect(5);
    function gate(extra){
        FlightScore.gate({entered:true,x:owl.x-200,width:10,top:owl.y-80,gap:160,...extra});
    }
    near(9);near(12);near(8,2);
    collected.points.afterShazam=true;
    gate({touched:true,dangerous:true,narrow:true});gate({});
    expect(9,false,4);expect(12,false,49);expect(23,false,0);
    for(let i=1;i<=2;i++){
        collected.points.afterShazam=true;
        gate({dangerous:true,narrow:true});expect(23,i===2,i);
    }
    expect(9);expect(12);
    // За выносливость даётся один бонус на тур даже при повторном событии.
    FlightScore.event('energy');FlightScore.event('energy');expect(8,false,39);
    collected.question=ROUND_ENDS[2];FlightScore.event('energy');expect(8);
    spawnPipeItem({x:owl.x-43,width:86,top:owl.y-150,gap:300},'secret');
    update();expect(7);
    scene(2);
    near(11);routeEffects.start();
    for(let i=0;i<4;i++)routeEffects.chip({keyboard:true});
    expect(11,false,4);routeEffects.chip({keyboard:true});expect(11);
    near(20,2);
    for(const kind of ['fish','gold']){
        lives=2;
        check(NorthShots.launch({kind,x:width*.78,y:height*.7}),'Бросок '+kind);
        for(let i=0;i<=NORTH_THROW_FRAMES;i++)NorthShots.tick(1);
        expect(20,kind==='gold',kind==='gold'?10:9);
    }
    scene(3);
    near(24);
    const pipe={top:100,gap:300};
    pipes=[pipe];
    const trap={pipe,life:{},age:0,total:2,left:1,limit:10,pace:.5,strain:0,minStretch:6,pressure:5};
    routeFauna.buboRestore({...routeFauna.buboSnapshot(),trap});
    routeFauna.tug();expect(24,false,9);routeFauna.pull(10);expect(24);
    routeEffects.start();routeEffects.cancelForShazam();expect(36,false);
    routeEffects.start({swarm:3});routeEffects.cancelForShazam();expect(36);
    scene(0);
    near(28);near(16);near(13);
    collectMeal({type:'burger'});expect(28);
    collectMeal({type:'icecream'});expect(16);expect(13,false,49);
    scene(5);collectMeal({type:'icecream'});expect(13);
    // На севере два вида рыбы уже пойманы. В лесу pizza и hotdog означают одну ягоду.
    for(const [i,roles] of ['burger hotdog icecream drink mocktail','pizza burger hotdog drink mocktail',
        'burger hotdog drink','pizza hotdog burger icecream honey drink','pizza burger hotdog drink mocktail',
        'pizza burger hotdog hotdog'].entries()){
        scene(i);
        for(const type of roles.split(' '))medals.meal({type});
    }
    expect(4,false,5);medals.meal({type:'drink'});expect(4,true,6);

    // Повторная победа на той же карте увеличивает число побед, но не тем.
    const subjects=FLIGHT_TOPICS.slice();
    const win=(map,id,wins=1,best=3)=>Object.assign(PairBook.get(map,id),{wins,best});
    win(0,'all',5);win(1,'all',5);medals.sync(true);
    expect(3,false,2);expect(18,false,0);expect(32,false,1);
    for(let i=2;i<6;i++)win(i,'all',i===5?4:5);
    for(const id of subjects.slice(0,8))win(0,id);
    medals.sync(true);expect(3);expect(22,false,5);expect(32,false,9);
    win(5,'all',5);win(0,subjects[8]);
    for(const id of subjects.slice(9,23))win(1,id);
    win(2,subjects[0]);medals.sync(true);
    expect(22);expect(32);expect(18,false,23);expect(37,false,23);
    win(2,subjects[23],1,2);medals.sync(true);expect(18);expect(37,false,23);
    win(3,subjects[23]);medals.sync(true);expect(37);

    // Один id кристалла засчитывается единожды. Последний открывает и фигурку.
    scene(0,subjects[23]);near(34,2);
    const gem={type:'relic0',x:owl.x,y:owl.y};
    collectFlightExtra(gem);expect(34,false,749);
    collectFlightExtra({type:gem.type,gemId:gem.gemId,x:owl.x,y:owl.y});expect(34,false,749);
    for(const id of subjects.slice(0,23))GemBook.data(id).units=GemBook.unit;
    GemBook.data().units=GemBook.unit-GemBook.unit/CRYSTAL_GOAL;
    medals.sync(true);expect(38,false,23);
    collectFlightExtra({type:'relic0',x:owl.x,y:owl.y});expect(34);expect(38);

    // Нужны все восемь навыков. Для первого порога достаточно одного.
    PG.lvl=98;
    for(const skill of PF_SK)PG.sk[skill.k]=9;
    medals.sync(true);expect(19,false,9);expect(40,false,98);
    for(const skill of PF_SK.slice(0,7))PG.sk[skill.k]=10;
    medals.sync(true);expect(19);expect(39,false,7);
    PG.sk[PF_SK[7].k]=10;PG.lvl=99;medals.sync(true);expect(39);expect(40);

    // Финиши на границе. Звёзды вычисляет тот же FlightScore, что и в игре.
    scene(4,'geo');lives=1;
    function finish(first,clean,count,run,asked,right,size,correct){
        const f={question:100,run,points:{...FlightScore.restore(),first,clean,count},
            quiz:{complete:true,asked,right,blitz:{size},blitzAsked:size,blitzRight:correct}};
        const result=FlightScore.result(f);
        medals.finish(f,result);medals.finish(f,result);
        return result;
    }
    near(26);near(31);near(33);
    const lower=finish(85,79,10,1,4,4,5,5);
    check(lower.total===6999 && lower.stars===3 && !lower.noLoss,'Три звезды после потери попытки');
    expect(17,false,0);expect(25,false);expect(26,false,9);expect(31,false,49);expect(33,false,2);
    expect(27,false,3);
    finish(85,79,10,2,5,4,4,4);expect(17,false,0);expect(33,false,2);
    finish(85,79,10,2,5,4,5,4);expect(17,false,0);
    finish(85,79,10,2,5,4,5,5);expect(17,false,1);
    finish(83,80,10,2,5,5,5,4);expect(26);expect(33);expect(17,false,1);expect(31,false,49);
    // Настоящая запись победы и ведомость наград, включая контроль второго вызова.
    near(27,3);lives=.5;
    const f=collected;
    Object.assign(f,{question:100,run:2});
    Object.assign(f.points,{first:82,clean:81,peak:100,count:10});
    Object.assign(f.quiz,{complete:true,asked:5,right:5,blitz:{size:5},blitzAsked:5,blitzRight:5});
    check(FlightScore.result(f).total===7000,'Ровно 7 000');
    cityFinish();cityFinish();
    for(const n of [17,25,27,31])expect(n,true,goals[n]);
    const ids=f.quiz.finishPrizes?.ids||[];
    check([17,25,27,31].every(id=>ids.includes(id)) && new Set(ids).size===ids.length,'Медали в итогах');
    check(medals.receipt(f.quiz).includes('resultsSheet'),'Список наград в итогах');
    gallery(42);
    const saved=BuboStorage.getItem(key);
    for(let n=1;n<=42;n++){expect(n,true,goals[n]);medals.add(n);}
    medals.sync(true);
    check(saved===BuboStorage.getItem(key) && Object.keys(state().got).length===42,'Повторная выдача');
    check(!BuboStorage.stopped,'Ошибка записи');
    return {opened:42,finish:ids,foods:Object.values(state().food).map(menu=>menu.length)};
};

/* АРХИВ. 51 достижение до версии 0.19.0. Сохранено для истории, не выполняется.
// Только для нового одноразового профиля, через page.evaluate после пропуска обучения.
// Для закрытых состояний столкновений см. installMedalFixtures ниже.
module.exports = function checkMedals() {
    gameLoop=()=>{};
    returnToHome();
    route.unlocked=5;
    chooseCity(0);
    topicFlight().goalsSeen=true;
    startOrResumeFlight(selectedTopic());
    handleTap({});
    medals.reset();
    const key='bubo_medals_v1';
    const state=()=>pfLoad(key,{got:{},counts:{}});
    function expect(n,yes=true) {
        if (!!state().got[n]!==yes) throw Error('№'+n+' expected '+yes+' '+JSON.stringify(state()));
    }
    const before=(n,target)=>{
        const s=state();
        s.counts[n]=target-1;
        BuboStorage.setItem(key,JSON.stringify(s));
        expect(n,false);
    };
    function prep(map){
        route.current=map;
        collected=topicFlight();
        routeEffects.reset();NorthShots.reset();clearAllBuffs();shazamReset();
        gameActive=owl.visible=true;waitingFirstTap=flightHeld=false;
        invulnerableTime=deathFreeze=0;
        frame=100;items=[];pipes=[];owl.y=height*.45;owl.vy=0;
        stamina=70;lives=2;maxLives=5;attempts=2;dtMult=1;pipeDistanceTracker=-5000;
    }
    function pickup(type,mask=false){
        const g={x:owl.x-43,width:86,top:owl.y-150,gap:300};
        items=[];
        spawnPipeItem(g,type);
        if(mask){items.at(-1).charm={};encounters.reveal(items.at(-1),2);}
        dtMult=0;update();dtMult=1;
    }
    prep(0);
    medals.sync(true);
    expect(5,false);
    lives=.5;updateLivesHUD();
    for(let i=0;i<9;i++)collectFlightQuestion();
    expect(43,false);
    medals.miss();
    collectFlightQuestion();
    expect(43,false);
    collectFlightQuestion();expect(1,false);
    collectFlightQuestion();expect(1);
    applySecretChange(-1);expect(45);
    for(let i=0;i<9;i++)collectFlightQuestion();
    expect(43,false);collectFlightQuestion();
    expect(43);
    lives=4.5;updateLivesHUD();expect(42,false);
    pickup('heart');expect(42);
    PS.q=99;collectFlightQuestion();expect(3);
    PS.q=499;collectFlightQuestion();expect(4);
    before(10,100);
    pickup('burger');expect(10);
    cityMarkDamage(true);
    pickup('pizza');pickup('hotdog');expect(11,false);
    pickup('burger');expect(11);
    before(9,50);registerFood(OVEREAT_TRIGGER);expect(9);
    for(let j=0;j<4;j++)FlightScore.gate({entered:true,});
    FlightScore.gate({entered:true,touched:true});
    for(let j=0;j<4;j++)FlightScore.gate({entered:true,});
    expect(16,false);FlightScore.gate({entered:true,});expect(16);
    for(let j=0;j<10 && !drunkTime;j++)registerDrink();
    expect(12);expect(15);
    before(13,50);before(20,25);
    drunkTime=freezeTime=.1;update();expect(13);expect(14);expect(20);
    before(18,100);pickup('icecream');expect(18);
    pickup('drink');expect(51,false);pickup('mocktail');expect(51);
    prep(0);
    pickup('crystal');cityMarkDamage(true);expect(19,false);pickup('water');expect(19);
    shieldTime=100;crystals.push({x:owl.x,y:owl.y,d:1,vy:0,age:0});crystalUpdate(0,0);expect(21);
    prep(1);
    before(23,20);routeEffects.start();expect(23);routeEffects.reset();
    encounters.testDrone();expect(22);expect(24);
    prep(2);
    for(const kind of ['snow','ice','bottle','fish','gold']){
        prep(2);
        const old=Date.prototype.getDay;
        try{
            Date.prototype.getDay=()=>kind==='fish'?3:4;
            if(!NorthShots.launch({kind,x:width*.78,y:height*.7}))throw Error(kind);
            for(let i=0;i<80;i++)NorthShots.tick(1);
            if(kind==='fish')expect(26,false);
        }finally{Date.prototype.getDay=old;}
    }
    expect(25);expect(26);expect(28);
    prep(2);before(27,5);routeEffects.start();routeEffects.testIce();expect(27);
    prep(3);before(30,10);topicFlight().mushroomCount=0;
    catchMeal('icecream',owl.x,owl.y);expect(29,false);
    catchMeal('icecream',owl.x,owl.y);expect(29,false);
    catchMeal('icecream',owl.x,owl.y);expect(29);expect(30);
    prep(3);before(31,10);routeFauna.testWeb();expect(31);
    routeEffects.start({swarm:3});routeEffects.cancelForShazam();expect(32);
    prep(4);before(33,10);routeEffects.start();routeEffects.testNap();expect(33);expect(34);
    prep(4);before(35,20);pickup('pizza');expect(35,false);catchMeal('pizza',owl.x,owl.y);expect(35);
    shieldTime=100;routeFauna.testStone();expect(36);
    prep(5);before(39,50);pickup('icecream');expect(39);
    pickup('oasisWine');expect(38,false);pickup('oasisWine',true);expect(38);
    routeEffects.start();expect(37);expect(40);
    for(const [m,roles] of ['','pizza burger hotdog drink mocktail icecream','burger hotdog drink mocktail',
        'apple pizza burger icecream honey drink mocktail','pizza burger hotdog drink mocktail icecream',
        'pizza burger hotdog drink mocktail icecream egyptBeer'].entries()){
        if(!m)continue;
        for(const type of roles.split(' ')){prep(m);pickup(type);}
    }
    expect(17);
    const d={ids:[1,2],res:[0,1],limit:2,start:0};
    medals.answer(d,true,1001);expect(47,false);expect(49,false);
    d.res=[1,1];PS.qzOk=99;profOnQuiz(true,1);medals.answer(d,true,1000);
    expect(47);expect(48);expect(49);
    prep(0);collected.question=99;applySecretChange(1);expect(46);
    lives=.5;cityFinish();expect(41);expect(2);expect(44,false);
    prep(1);collected.run=3;collected.question=100;collected.points.damaged=false;
    medals.finish(collected);expect(44);
    for(const id of FLIGHT_TOPICS.slice(0,-1))Object.assign(route.flights[id],{best:3,wins:1,relics:CRYSTAL_MASK});
    medals.sync();expect(5);expect(6);expect(7,false);expect(8,false);expect(50,false);
    Object.assign(route.flights[FLIGHT_TOPICS.at(-1)],{best:2,wins:1,relics:CRYSTAL_MASK});
    medals.sync();expect(7);expect(8,false);expect(50);
    route.flights[FLIGHT_TOPICS.at(-1)].best=3;medals.sync();expect(8);
    const snapshot=JSON.stringify(state());
    for(let n=1;n<=51;n++){expect(n);medals.add(n);}
    if(snapshot!==JSON.stringify(state()))throw Error('Повторная выдача');
    return [Object.keys(state().got).length,Object.values(state().food).flat().length];
};

// Только в памяти тестовой страницы. Подставляем позиции и время, оставляем игровые обработчики.
module.exports.installMedalFixtures=async function installMedalFixtures(page) {
    const fs=require('node:fs');
    const replacements={
        'route-encounters':['return {get drone()',`return {testDrone(){
            const target={type:'question',x:width-50,y:owl.y,radius:12};
            items.push(target);
            drone={target,phase:'lift',left:1,liftFrames:10,age:40,fromX:0,fromY:0};
            updateDrone(1,0,0);drone=null;hit({ram:true});hit({ram:false});
        },get drone()`],
        'route-fauna':['return {reset,energy',`return {testWeb(){
            const pipe={top:100,gap:300};pipes.push(pipe);
            trap={pipe,life:{},pace:1};release();
        },testStone(){
            toss={l:{grumpy:true},age:0,frames:1,x0:owl.x,y0:owl.y,dx:0,dy:0,size:1};
            moveToss(1);
        },reset,energy`],
        'route-effects':['return {glide',`return {testIce(){
            const r=canvas.getBoundingClientRect();
            iceMatrix=new DOMMatrix();
            for(let i=0;i<5;i++)chip({clientX:r.left,clientY:r.top});
        },testNap(){
            const p={top:50,bottom:100,x:owl.x};pipes.push(p);
            nap={p,step:'land',duration:1,elapsed:0,clock:0,shift:0,dx:0,y:owl.y,vy:0,wing:0,lid:0,tilt:0,count:0};
            sleepFrame(1);wake();wake();wake();
        },glide`]
    };
    for(const [file,[start,value]] of Object.entries(replacements)){
        const source=fs.readFileSync('js/'+file+'.js','utf8');
        if(!source.includes(start))throw Error(file);
        await page.route('**'+'/js/'+file+'.js*',r=>r.fulfill({contentType:'application/javascript',body:source.replace(start,value)}));
    }
};

// Отдельный чистый профиль с installMedalFixtures. Настоящие переходы через меню.
module.exports.checkBoundaries=function checkBoundaries(){
    gameLoop=()=>{};
    returnToHome();
    route.unlocked=5;
    const expect=(n,yes)=>{
        if (!!pfLoad('bubo_medals_v1',{got:{}}).got[n]!==yes) throw Error('Граница №'+n);
    };
    function enter(map){
        if(gameActive)returnToHome();
        chooseCity(map);
        topicFlight().goalsSeen=true;
        startOrResumeFlight(selectedTopic());
        handleTap({});
        items=[];pipes=[];pipeDistanceTracker=-5000;
        owl.y=height*.45;owl.vy=0;dtMult=1;
    }
    enter(0);
    medals.meal({type:'pizza'});medals.meal({type:'burger'});
    enter(1);enter(0);medals.meal({type:'hotdog'});expect(11,false);
    medals.meal({type:'pizza'});enter(0);medals.meal({type:'burger'});expect(11,true);
    enter(4);catchMeal('pizza',owl.x,owl.y);
    lives=.5;updateLivesHUD();
    for(let i=0;i<9;i++)collectFlightQuestion();
    enter(1);handleRunFailure('test');enter(4);
    shieldTime=120;routeFauna.testStone();expect(36,false);
    lives=maxLives;updateLivesHUD();expect(42,false);
    lives=.5;updateLivesHUD();collectFlightQuestion();expect(43,false);
    enter(4);for(let i=0;i<8;i++)collectFlightQuestion();expect(43,false);
    enter(1);collectFlightQuestion();expect(43,true);
    enter(0);lives=3;shieldTime=invulnerableTime=0;
    registerDrink(false,'oasisWine');handleHit();
    drunkTime=1;registerDrink(false,'oasisWine');
    if(drunkTime<=1)throw Error('Нет продления');
    drunkTime=.1;update();expect(14,false);
    registerDrink(false,'oasisWine');shieldTime=120;invulnerableTime=0;owl.y=0;update();
    if(lives!==2||!topicFlight().points.drunkHit)throw Error('Касание под щитом');
    owl.y=height*.45;drunkTime=.1;update();expect(14,true);
    const old=structuredClone(route);
    delete old.medalAttempt;
    const active=selectedTopic(),other=selectedTopic(4);
    old.flights[active].medalRun={19:7,attempt:{half:true,chain:6}};
    old.flights[other].medalRun={28:1,attempt:{36:1,chain:9}};
    loadRoute({route:old});
    if(route.medalAttempt.chain!==6||!route.medalAttempt.half||topicFlight().medalRun[19]!==3||
        route.flights[other].medalRun.attempt||route.flights[other].medalRun[28]!==1)throw Error('Перенос серий');
    return 'OK';
};
*/
