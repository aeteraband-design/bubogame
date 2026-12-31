// Каждый сценарий на отдельном чистом локальном профиле после пропуска урока.
// await require('./tests/check-blitz-finale.cjs')(page, 'win')  // также 'zero' и 'cards'
// Контрольная точка перед 0:00. Меняет только тестовое сохранение.
const assert=require('node:assert/strict');

module.exports=async function checkBlitzFinale(page,mode='win'){
    assert.ok(['win','zero','cards'].includes(mode));
    const viewport=page.viewportSize();
    const start=await page.evaluate(async mode=>{
        if(gameActive||tutorialSession||!pfGet()?.tutorialSkipped||PS.wins||FlightAttempts.occupied().length||
            goldCount()||rouletteSpins||FLIGHT_GOAL!==100)throw Error('Нужен новый профиль на 100 знаков');
        await qzLoadBank();
        startOrResumeFlight(selectedTopic());
        handleTap({keyboard:true});
        const s=FlightRing.state();
        dtMult=1;
        function enter(leg){
            pipes.length=items.length=0;
            collected.question=collected.points.peak=SkyFlight.goal(leg);
            for(let i=0;i<800&&s.sky?.phase!=='ready';i++)SkyFlight.transition();
            if(s.sky?.phase!=='ready'||!SkyFlight.tap())throw Error('Нет подъёма '+leg);
            const k=s.sky;
            k.elapsed=59.995;k.first=k.bonus=1000;
            return k;
        }
        // Три обычных подъёма сохраняют обычный спуск и возврат на трассу.
        let done=0;
        for(const leg of [1,2,4]){
            done|=1<<(leg-1);
            const k=enter(leg);
            k.opened=1;k.total=30;
            SkyFlight.advance(k);
            for(let i=0;i<160&&s.sky;i++)SkyFlight.transition();
            if(flightHeld)handleTap({keyboard:true});
            if(s.sky||k.t<2.4||!pipes.length||s.finishing||s.skyDone!==done||blitzFrame)
                throw Error('Изменён спуск '+leg);
        }
        s.closed=true;s.asked=9;s.right=7;
        const k=enter(3);
        collected.points=FlightScore.restore({peak:100,first:89,clean:94,coins:77,xp:117},100);
        if(mode==='win'){
            s.blitzAsked=s.blitzRight=k.opened=4;k.total=141;
        }
        if(mode==='cards')k.total=k.collected=56; // Пороги 24 и 32, оба вопроса уже заработаны.
        owl.y=height*.55;
        SkyFlight.advance(k);
        if(k.elapsed!==60||!SkyFlight.collectionEnded(s))throw Error('Нет конца сбора');
        if(mode==='cards'){
            if(k.phase!=='unlock')throw Error('Потерян вопрос на 0:00');
        }else{
            if(!k.finishFlag||s.finishing||s.award)throw Error('Нет флага перед итогами');
            for(let i=0;i<160&&k.phase==='fly';i++){
                owl.y=k.finishFlag.y;SkyFlight.advance(k);
            }
            if(!k.finishFlag.caught)throw Error('Флаг не подобран');
        }
        if(mode!=='cards'&&!goalMotion.matches){
            const button=document.getElementById('homeBtn');
            const r=button.getBoundingClientRect();
            const before=owl.y;
            for(let i=0;i<36;i++)SkyFlight.transition();
            if(k.phase!=='down'||k.swoop||owl.y>=before||k.elapsed!==60)
                throw Error('Спуск в конце Блица вместо взлёта '+[k.phase,k.t,owl.y,before]);
            if(button.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))
                throw Error('Доступна скрытая пауза');
        }
        return {uid:s.uid,reduce:goalMotion.matches,score:FlightScore.result(collected).total};
    },mode);
    if(mode==='cards'){
        for(const label of ['Дальше','К финишу']){
            // На коротком экране у вопроса с фото ряд букв бывает скрыт.
            // Сами варианты доступны в обеих раскладках после чтения.
            await page.waitForSelector('.fq-panel[data-view=ask] .fq-option:enabled');
            const index=await page.evaluate(()=>{
                const ev=collected.quiz.queue[0];
                return ev.order.indexOf(FlightQuestions.find(ev.id).correct);
            });
            await page.locator('.fq-option[data-pick="'+index+'"]').click();
            const next=page.locator('[data-fq=next]');
            await next.waitFor();
            assert.equal((await next.textContent()).trim(),label);
            await page.waitForTimeout(300); // После ответа действует блокировка повторного касания на 240 мс.
            await next.click();
        }
    }
    await page.waitForSelector('#winModal:not(.hidden) #vicHomeBtn');
    await page.waitForFunction(score=>document.querySelector('#flightScore b')?.textContent===pfFmt(score),start.score);
    const result=await page.evaluate(()=>{
        const s=collected.quiz;
        return {award:s.award,done:s.skyDone,finished:s.complete,queued:s.queue.length,asked:s.blitzAsked,
            wins:collected.wins,held:FlightAttempts.occupied().length,coins:s.coins,gold:goldCount(),spin:rouletteSpins,
            stars:document.querySelectorAll('#winWindow .star-wrap.earned .shine').length,
            confetti:document.querySelectorAll('#vicConfetti i').length,
            sky:blitzFrame?.leg,cleared:!s.sky&&!collected.rest};
    });
    const gold=mode==='win';
    assert.equal(result.award.uid,start.uid);
    assert.equal(result.award.gold,gold);
    assert.equal(result.stars,gold?3:2);
    assert.equal(result.asked,gold?4:mode==='cards'?2:0);
    if(mode==='cards')assert.equal(result.coins,12);
    assert.ok(result.cleared&&result.finished&&!result.held&&!result.queued);
    assert.equal(result.done,15);assert.equal(result.wins,1);
    assert.equal(result.sky,3);
    assert.equal(result.gold,Number(gold));assert.equal(result.spin,Number(!gold));
    if(!start.reduce)assert.ok(result.confetti>0);
    if(viewport&&viewport.width!==viewport.height){
        const original=await page.evaluate(()=>[canvas.width,canvas.height]);
        try{
            await page.setViewportSize({width:viewport.height,height:viewport.width});
            await page.waitForFunction(([w,h])=>(canvas.width!==w||canvas.height!==h)&&!canvas.__resized&&
                blitzFrame?.leg===3&&getComputedStyle(document.getElementById('startScreen')).visibility==='hidden'&&
                ctx.getImageData(canvas.width>>1,canvas.height>>1,1,1).data[3]>0,original);
        }finally{await page.setViewportSize(viewport)}
        await page.waitForFunction(([w,h])=>canvas.width===w&&canvas.height===h&&!canvas.__resized,original);
    }
    await page.waitForFunction(()=>performance.now()>=document.getElementById('winModal').__lockUntil);
    await page.locator('#vicHomeBtn').click();
    await page.waitForFunction(()=>!blitzFrame&&!container.classList.contains('keep-blitz-sky')&&
        document.getElementById('winModal').classList.contains('hidden'));
    return result;
};
