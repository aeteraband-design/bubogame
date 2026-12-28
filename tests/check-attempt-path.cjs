// Через Playwright на новом локальном профиле после пропуска обучения и закрытия целей.
// await require('./tests/check-attempt-path.cjs')(page). Меняет профиль и часы страницы.
// Сбор значков темы, «?» в небе и урок вызваны напрямую. Монет с дороги, ответов и покупок до скидки нет.
const assert = require('node:assert/strict');
module.exports = async function checkAttemptPath(page) {
    const read = () => page.evaluate(() => ({
        coins:coinsGet(), xp:PG.xp, level:PG.lvl, free:FlightAttempts.free(), attempts,
        held:FlightAttempts.occupied().length, reserve:savedGiftAttempt(), paid:paidAttempts,
        days:pfAwards.record().days, price:attemptPrice(), used:shopStock().attemptUsed,
        signs:collected.question, tutorial:!!pfGet()?.tutorialPending, stopped:BuboStorage.stopped
    }));
    const history = [];
    async function point(label, expected) {
        const current = await read();
        assert.equal(current.stopped, false);
        for (const [k,v] of Object.entries(expected)) assert.equal(current[k],v,label+' / '+k);
        history.push({label,...current});
        return current;
    }
    const now = await page.evaluate(() => {
        if (!['localhost','127.0.0.1','[::1]'].includes(location.hostname) || BuboStorage.activeVkId ||
            gameActive || !pfGet()?.tutorialSkipped || FLIGHT_GOAL!==100 || pfTodayXp().tasks?.first===false)
            throw Error('Нужен новый тестовый профиль со стартовой тройкой');
        return new Date().setHours(12,0,0,0);
    });
    await page.clock.setFixedTime(new Date(now));
    await point('пропуск', {coins:0,xp:0,attempts:2,free:2,days:0,used:false,tutorial:true});
    const reload = async () => {
        await page.reload();
        await page.tap('#blGo.ready');
        await page.waitForSelector('#openDailyBtn:visible');
    };
    for(let i=1;i<=2;i++){
        await page.evaluate(() => {
            startOrResumeFlight(selectedTopic());
            handleTap();
            if(!gameActive)throw Error('Полёт не начался');
            for(let j=0;j<10;j++)collectFlightQuestion();
            // Положение совы и переход в небо не моделируем. Календарь даёт только «?».
            if(!pfAwards.record().days && coinsGet()!==5)throw Error('До неба нужна только выплата за задачу');
            pfAwards.update('skySign');
            handleRunFailure('Закончились силы',{delay:10});
        });
        await page.waitForSelector('#gameOverModal:not(.hidden)');
        await point('потеря '+i,{coins:10,xp:i*20,signs:i*10,days:1,attempts:2-i,free:2-i,price:i===1?350:60});
        await page.tap('#gameOverHomeBtn:visible,#gameOverOkBtn:visible,#earnAttemptBtn[data-action=home]:visible');
        await page.waitForSelector('#openDailyBtn:visible');
    }
    await reload();
    await point('возврат без попыток',{coins:10,price:60,attempts:0,signs:20});
    await page.tap('#openRulesBtn');
    await page.tap('#rulesTutorialBtn');
    await page.waitForSelector('#tutorialFrame.ready');
    await page.evaluate(() => {
        const lesson=document.getElementById('tutorialFrame').buboTutorial;
        for(const step of PF_TUTORIAL_STEPS)lesson.checkpoint(step);
        if(!lesson.complete())throw Error('Урок не завершён');
        lesson.complete();
        lesson.exit();
    });
    await reload();
    await point('после урока',{coins:60,price:60,xp:90,attempts:0,days:1,signs:20,tutorial:false});
    await page.tap('#openShopBtn');
    const buy='#shGrid button[data-sh="a1"]';
    await page.tap(buy);
    await point('подтверждение',{coins:60,price:60,used:false});
    await page.tap(buy+'.sure');
    await page.waitForFunction(()=>shopStock().attemptUsed);
    await reload();
    await point('покупка',{coins:0,attempts:1,free:1,paid:1,price:350,used:true});
    await page.evaluate(()=>{
        if(!FlightAttempts.start()||collected.attempt.source!=='paid')throw Error('Источник');
        FlightRing.state();
        FlightWorld.capture(true);
    });
    await page.clock.setFixedTime(new Date(now+86400000));
    await page.evaluate(()=>checkDailyReset());
    await point('смена дня',{coins:0,days:1,free:2,attempts:3,paid:1,held:1,reserve:0,used:true});
    await page.evaluate(()=>{
        if(!FlightAttempts.start())throw Error('Продолжение');
        collectFlightQuestion();
        if(coinsGet() || savedGiftAttempt())throw Error('Наземный знак дал подарок');
        pfAwards.update('skySign');
        pfAwards.update('skySign');
        pfAwards.update();
    });
    const final=await point('«?» второго дня',{coins:10,days:2,signs:21,xp:92,free:3,attempts:4,paid:1,held:1,reserve:1,used:true});
    await reload();
    await point('повторный вход',final);
    return history;
};
