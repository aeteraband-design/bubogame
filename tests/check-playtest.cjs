// Run only in a clean, disposable game profile after skipping the lesson.
module.exports = async function checkPlaytest() {
    const passed = [];
    function check(ok, label) {
        if (!ok) throw Error(label);
        passed.push(label);
    }
    returnToHome();
    const heart = SHOP_ITEMS.find(i => i.key === 'life');
    const price = () => shopPrice(heart, shopStock());
    const buy = (key, amount) => {
        const button = document.createElement('button');
        button.dataset.price = amount;
        shopTap(key, button);
        shopTap(key, button);
    };
    PG.lvl = 3;
    playDay = todayKey();
    lives = 1;
    maxLives = 5;
    coinsSet(29);
    openShop();
    buy('life',30);
    check(coinsGet() === 29 && lives === 1 && price() === 30, 'insufficient funds');
    coinsSet(500);
    buy('life',30);
    check(coinsGet() === 470 && lives === 2 && price() === 80, 'first heart');
    buy('life',30);
    check(coinsGet() === 470 && lives === 2, 'reject stale price');
    buy('life',80);
    check(coinsGet() === 390 && lives === 3 && shopLeft('life',shopStock()) === 1, 'second heart');
    BuboStorage.setItem(SHOP_STOCK_KEY, JSON.stringify({...shopStock(),day:'2001-01-01',attemptUsed:true}));
    check(price() === 30 && shopLeft('life',shopStock()) === 3 && shopStock().attemptUsed, 'restock preserves one-time attempt');
    PG.lvl = 4;
    check(price() === 80, 'level 4');
    PG.lvl = 3;
    buy('life',30);
    check(coinsGet() === 360 && lives === 4 && price() === 80, 'next day purchase');
    closeShop();
    topicFlight().goalsSeen = true;
    startOrResumeFlight(selectedTopic());
    handleTap({});
    lives = .5;
    stamina = 37;
    returnToHome();
    check(isFlightPaused, 'pause');
    startOrResumeFlight(selectedTopic());
    check(lives === .5 && stamina === 37, 'resume half heart');
    returnToHome();
    check(rwAvailablePrize('life'), 'wheel heart available');
    grantHeartBonus('life');
    check(lives === 1.5 && stamina === 37, 'heart on pause');
    lives = 0;
    grantHeartBonus('life');
    check(lives === startLives+1 && stamina === maxStamina, 'heart after loss');
    attempts = 0;
    playDay = zeroDay = '2000-12-31';
    failedTopic = 'series';
    Object.assign(route.flights.series,{question:37,relics:7});
    topicFlight().question = 9;
    check(checkDailyReset() && attempts === 2 && route.flights.series.question === 37 &&
          route.flights.series.relics === 7 && topicFlight().question === 9, 'midnight carries progress');
    check(!checkDailyReset() && attempts === 2, 'no second reset');
    attempts = 1;
    playDay = '2000-12-31';
    check(checkDailyReset() && attempts === 2 && topicFlight().question === 9, 'carry progress');
    PG.lvl = 1;
    attempts = 0;
    zeroDay = todayKey();
    BuboStorage.removeItem(SHOP_STOCK_KEY);
    check(FlightAttempts.held(collected) && !attemptDiscount(), 'no discount while a flight is paused');
    // Дальше проверяем нулевой остаток без полётов, которые можно доиграть.
    FlightAttempts.release(collected);
    // В скидку попадают зачётные ответы за день. Тренировка, повторы
    // одного ID в двух журналах и невручённые карточки не засчитываются.
    const now = new Date();
    const d = [now.getFullYear(), now.getMonth()+1, now.getDate()].join('-');
    const old = {d, ids: Array.from({length:10}, (_,i)=>i+1), start:0, limit:10};
    old.res = old.ids.map(id=>id<=3);
    const saveOld = () => pfStore('bubo_quiz_day10',old);
    saveOld();
    route.journal = {};
    const record = (id,ok,practice=false)=>({key:'day/'+id,answered:Date.now(),result:{ok},practice});
    route.journal[1] = record(1,true);
    route.journal[11] = record(11,true,true);
    route.journal[12] = {key:'day/12',reserved:Date.now()};
    check(attemptDiscount()?.right===3 && attemptPrice()===300,'three correct, practice and duplicate excluded');
    old.start=10;
    old.ids.push(13);
    old.res.push(true);
    saveOld();
    check(attemptPrice()===300,'unfinished legacy batch');
    route.journal[14] = record(14,true);
    check(attemptDiscount()?.right===4 && attemptPrice()===60,'3+1 discount');
    BuboStorage.removeItem('bubo_quiz_day10');
    for (const id of [2,3]) route.journal[id] = record(id,true);
    check(attemptDiscount()?.right===4 && attemptPrice()===60,'four in flight');
    openShop();
    const balance = coinsGet();
    buy('a1',60);
    check(attempts === 1 && coinsGet() === balance-60 && shopStock().attemptUsed, 'buy discounted attempt');
    closeShop();
    check(FlightAttempts.start() && collected.attempt.source === 'paid', 'start with paid attempt');
    FlightAttempts.loss();
    check(!attempts && !paidAttempts && zeroDay === todayKey(), 'paid attempt spent once');
    check(attemptPrice() === 300, 'no second discount');
    for(const {key} of INV_TYPES){
        invSetCount(key,2);
        invAdd(key);
        invAdd(key);
        check(invCount(key) === 3,'inventory cap '+key);
    }
    for(const [pts,n] of [[1949,0],[1950,1],[4549,1],[4550,2],[6249,2],[6250,3],[8000,3]])
        check(FlightScore.stars(pts,true)===n && FlightScore.stars(pts,false)===Math.min(n,2),'stars '+pts);
    const finish = (right,blitzRight,size=5)=>FlightScore.result({
        question:100, points:FlightScore.restore({peak:100,first:100,clean:100},100),
        quiz:{uid:'test',complete:true,asked:6,right,blitzRight,blitzAsked:blitzRight,
            blitz:{aerial:true,size,target:Math.max(1,size-1)}}
    }).stars;
    check(finish(4,5)===2 && finish(5,3)===2 && finish(5,4)===3,'both question goals');
    check(finish(5,0,1)===2 && finish(5,1,1)===3,'last available question');
    route.unlocked=5;
    attempts=2;
    for(const [i,c] of CITIES.entries()) for(const topic of c.topics){
        chooseCity(i,false,topic);
        check(route.current===i,'actual map '+i);
        for(const [r,n] of [0,12,25,39,53,68,84].entries()){
            collected.question=n;
            check(selectedTopic()===topic && getDifficultyIndex()===r && roundAt(n)===r,topic+' round '+r);
            items=[];pipes=[];frame+=120;
            spawnPipe(width);
            const pipe=pipes[0];
            check(pipe && pipe.gap>0 && Number.isFinite(pipe.top+pipe.bottom) && pipe.top>=0 && pipe.bottom>=0,topic+' pipe '+r);
        }
    }
    return passed.length;
};
