// На новом локальном профиле после пропуска обучения. Через Playwright:
// await require('./tests/check-gold-cap.cjs')(page). Меняет тестовое сохранение.
const assert=require('node:assert/strict');
module.exports=async function checkGoldCap(page,inspect=async()=>{}){
    const read=()=>page.evaluate(()=>({
        stock:goldCount(), waiting:route.gold.waiting, spent:route.gold.spent, earned:route.gold.earned,
        draw:route.draw, coins:coinsGet(), history:route.history.length, unseen:!!collected.quiz?.unseen
    }));
    const restart=async()=>{
        await page.reload();
        await page.locator('#blGo.ready').click();
        await page.waitForSelector('#winModal:not(.hidden) #vicGoldFull:visible');
    };
    await page.evaluate(async()=>{
        if(tutorialSession||gameActive||!pfGet()?.tutorialSkipped||route.draw||goldCount()||PS.wins)
            throw Error('Требуется новый локальный профиль после пропуска урока');
        await qzLoadBank();
        const level=PG.lvl;
        for(let l=1;l<=99;l++){
            PG.lvl=l;
            const cap=[1,3,5,8,11,14,17,20,25,30].filter(n=>n<=l).length;
            route.gold={...goldFresh(),stock:cap-1};
            earnFinishGold(CITIES[0].id);
            if(goldCount()!==cap||route.draw)throw Error('Последнее место, уровень '+l);
            earnFinishGold(CITIES[0].id);
            if(!route.draw?.overflow||!route.draw.gold||goldCount()!==cap||route.gold.spent!==1)
                throw Error('Переполнение, уровень '+l);
            route.draw=null;
        }
        PG.lvl=level;
        route.gold={...goldFresh(),stock:1,waiting:2};
        const f=collected;
        Object.assign(f,{question:100,run:2});
        Object.assign(f.points,{first:95,clean:95,peak:100,count:0});
        Object.assign(FlightRing.state(),{complete:true,unseen:true,asked:5,right:5,
            blitz:{size:5},blitzAsked:5,blitzRight:5});
        const draw=rwPickPrize;
        try{
            rwPickPrize=gold=>{
                if(!gold)throw Error('Выбрана обычная рулетка');
                return 'coins200';
            };
            BuboStorage.transaction(()=>{cityFinish();cityFinish()});
        }finally{rwPickPrize=draw}
        triggerVictory();
    });
    const first=await read();
    assert.equal(first.draw?.key,'coins200');
    assert(first.draw.overflow&&first.draw.gold&&first.unseen);
    assert.deepEqual([first.stock,first.waiting,first.earned,first.spent],[3,2,1,1]);
    assert(!await page.locator('#vicHomeBtn').isVisible());
    await inspect('full','#winWindow');
    await restart();
    assert.deepEqual(await read(),first);
    await page.waitForTimeout(1100);
    await page.evaluate(()=>{
        const spin=document.getElementById('vicSpinBtn');
        spin.click();spin.click();spinRoulette();closeRoulette();
        if(!rw.spinning||!rw.gold)throw Error('Ожидалась анимация золотого выигрыша');
    });
    await restart();
    assert.deepEqual(await read(),first);
    await page.evaluate(()=>{leaveVictoryForMenu();closeRoulette()});
    await page.waitForSelector('#rwClaimBtn:enabled:visible');
    await page.waitForFunction(()=>!PrizeReveal.active);
    assert.equal(await page.locator('#rwResCard .pr-meta span').innerText(),await page.evaluate(()=>CITIES[route.current].name));
    await inspect('prize','#rwResCard');
    await page.evaluate(()=>{document.getElementById('rwClaimBtn').click();claimRoulettePrize()});
    const after=await read();
    assert.equal(after.coins,first.coins+200);
    assert.equal(after.history,first.history+1);
    assert.equal(after.draw,null);
    assert(!after.unseen);
    assert.deepEqual([after.stock,after.waiting,after.spent],[3,2,1]);
    await page.evaluate(()=>{if(!StorageManager.loadLocal())throw Error('Сохранение не восстановилось')});
    assert.deepEqual(await read(),after);
    return {first,after};
};
