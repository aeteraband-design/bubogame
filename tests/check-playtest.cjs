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
    check(checkDailyReset() && attempts === 2 && route.flights.series.question === 0 &&
          route.flights.series.relics === 7 && topicFlight().question === 9, 'reset failed topic only');
    check(!checkDailyReset() && attempts === 2, 'no second reset');
    attempts = 1;
    playDay = '2000-12-31';
    check(checkDailyReset() && attempts === 2 && topicFlight().question === 9, 'carry progress');
    for (const [lv, count] of [[1,10],[6,10],[7,12],[15,14],[25,16],[40,18],[60,20],[99,20]])
        check(qzSizeForLevel(lv) === count, 'quiz size '+lv);
    for (const lv of [19,20]) {
        PG.lvl = lv;
        check(qzBreakHours() === (lv === 19 ? 3 : 2), 'break '+lv);
    }
    PG.lvl = 1;
    attempts = 0;
    zeroDay = todayKey();
    BuboStorage.removeItem(SHOP_STOCK_KEY);
    quizResetDay();
    const d = quizDay();
    d.ids = Array.from({length:10},(_,i)=>i+1);
    d.res = d.ids.map(id=>id<=3);
    d.nextAt = Date.now()-1;
    quizSaveDay(d);
    const second = quizDay();
    check(second.start === 10 && attemptPrice() === 350, 'three correct');
    second.ids.push(11);
    second.res.push(true);
    quizSaveDay(second);
    check(attemptPrice() === 350, 'unfinished second batch');
    for(let i=12;i<=20;i++){second.ids.push(i);second.res.push(false);}
    quizSaveDay(second);
    check(attemptPrice() === 60, '3+1 discount');
    openShop();
    const balance = coinsGet();
    buy('a1',60);
    check(attempts === 1 && coinsGet() === balance-60 && shopStock().attemptUsed, 'buy discounted attempt');
    closeShop();
    attempts = 0;
    zeroDay = todayKey();
    check(attemptPrice() === 350, 'no second discount');
    for(const {key} of INV_TYPES){
        invSetCount(key,2);
        invAdd(key);
        invAdd(key);
        check(invCount(key) === 3,'inventory cap '+key);
    }
    for(const [pts,n] of [[1949,0],[1950,1],[4549,1],[4550,2],[6249,2],[6250,3],[8000,3]])
        check(FlightScore.stars(pts,true)===n && FlightScore.stars(pts,false)===Math.min(n,2),'stars '+pts);
    route.unlocked=5;
    attempts=2;
    for(const [i,c] of CITIES.entries()) for(const topic of c.topics){
        chooseCity(i,false,topic);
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
