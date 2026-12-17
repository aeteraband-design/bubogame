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
    pickup('crystal');cityMarkDamage(true);pickup('water');expect(19,false);pickup('snowjet');expect(19);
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
        await page.route('**/js/'+file+'.js*',r=>r.fulfill({contentType:'application/javascript',body:source.replace(start,value)}));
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
    old.flights[active].medalRun={19:3,attempt:{half:true,chain:6}};
    old.flights[other].medalRun={28:1,attempt:{36:1,chain:9}};
    loadRoute({route:old});
    if(route.medalAttempt.chain!==6||!route.medalAttempt.half||topicFlight().medalRun[19]!==3||
        route.flights[other].medalRun.attempt||route.flights[other].medalRun[28]!==1)throw Error('Перенос серий');
    return 'OK';
};
