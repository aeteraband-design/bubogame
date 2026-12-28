// Сразу после пропуска урока на новом локальном профиле и закрытия целей.
// await require('./tests/check-lesson-discount.cjs')(page)
// Часы, начальный опыт, сбор пяти знаков и контрольные точки урока заданы в тесте.
const assert=require('node:assert/strict');
module.exports=async function checkLessonDiscount(page){
    const read=()=>page.evaluate(()=>({
        price:attemptPrice(), balance:coinsGet(), xp:PG.xp, level:PG.lvl, attempts,
        days:pfAwards.record().days, used:shopStock().attemptUsed, stopped:BuboStorage.stopped
    }));
    const day=await page.evaluate(()=>{
        if(!['localhost','127.0.0.1','[::1]'].includes(location.hostname)||BuboStorage.activeVkId||
            gameActive||!pfGet()?.tutorialSkipped||PG.xp||attempts!==2||coinsGet()||FLIGHT_GOAL!==100)
            throw Error('Нужен новый локальный профиль');
        return new Date().setHours(12,0,0,0);
    });
    const reload=async()=>{
        await page.reload();
        await page.tap('#blGo.ready');
        await page.waitForSelector('#openDailyBtn:visible');
    };
    await page.clock.setFixedTime(new Date(day));
    await page.tap('#openDailyBtn');
    await page.tap('#pfWin .pf-x');
    assert.equal((await read()).days,0);
    await page.clock.setFixedTime(new Date(day+86400000));
    await reload();
    await page.evaluate(()=>{pfXpAdd(420);coinsSet(0);StorageManager.saveLocal()});
    for(const n of [3,2]){
        await page.evaluate(count=>{
            startOrResumeFlight(selectedTopic());
            handleTap();
            if(!gameActive)throw Error('Полёт не начался');
            for(let i=0;i<count;i++)collectFlightQuestion();
            handleRunFailure('Закончились силы',{delay:10});
        },n);
        await page.waitForSelector('#gameOverModal:not(.hidden)');
        if(n===3)await page.tap('#gameOverHomeBtn');
    }
    const before=await read();
    assert.deepEqual(before,{price:60,balance:10,xp:430,level:3,attempts:0,days:1,used:false,stopped:false});
    await page.tap('#earnAttemptBtn[data-action="lesson"]');
    await page.waitForSelector('#tutorialFrame.ready');
    await page.evaluate(()=>{
        const lesson=document.getElementById('tutorialFrame').buboTutorial;
        for(const step of PF_TUTORIAL_STEPS)lesson.checkpoint(step);
        if(!lesson.complete()||lesson.complete())throw Error('Награда за урок должна быть однократной');
        lesson.exit();
    });
    const after=await read();
    assert.deepEqual(after,{...before,balance:100,xp:480,level:4});
    await reload();
    assert.deepEqual(await read(),after);
    assert.equal(await page.evaluate(()=>shopPrice(SHOP_ITEMS.find(i=>i.key==='life'),shopStock())),80);
    await page.tap('#openShopBtn');
    await page.tap('#shGrid [data-info="a1"]');
    assert.match(await page.locator('dialog.attempt-info').innerText(),/До\s+полуночи.*60\s+монет/);
    await page.tap('dialog.attempt-info button');
    const buy='#shGrid button[data-sh="a1"]';
    await page.tap(buy);
    await page.tap(buy+'.sure');
    await page.waitForFunction(()=>shopStock().attemptUsed);
    await reload();
    const bought=await read();
    assert.deepEqual(bought,{...after,balance:40,price:350,attempts:1,used:true});
    await page.evaluate(()=>{FlightAttempts.start();FlightAttempts.loss()});
    assert.equal((await read()).price,350);
    return {before,after,bought};
};
