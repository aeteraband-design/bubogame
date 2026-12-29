// Чистый профиль с доступным обучением, Playwright hasTouch. Старт с последней главы.
const assert=require('node:assert/strict');
module.exports=async function checkLessonSky(page,shot=async()=>{}){
    if(typeof shot!=='function')shot=async()=>{};
    await page.evaluate(()=>{
        const profile=pfGet();
        if(!profile?.tutorialPending||pfTutorialStep(profile))throw Error('Нужен новый профиль');
        profile.tutorialStep='blitz';
        profile.tutorialStepVersion=PF_TUTORIAL_STEP_VERSION;
        pfSet(profile);
    });
    await page.tap('#menuTutorialBtn');
    const f=await (await page.waitForSelector('#tutorialFrame.ready')).contentFrame();
    await f.waitForSelector('#tutorialOverlay.speaking');
    await f.waitForFunction(()=>performance.now()>hazardUnlockAt&&!document.querySelector('#tapToStartMsg').classList.contains('reading'));
    await shot('intro');
    await f.evaluate(()=>{
        const lesson=tutorialSession.lesson,paint=lesson.paintSky;
        const bounce=SkyFlight.bounce;
        window.hops=0;
        SkyFlight.bounce=(k,b)=>{
            const down=owl.vy>0;
            bounce(k,b);
            if(down&&owl.vy<0)hops++;
        };
        // Ведём сову к первой паре, затем проверяем помощь без взмахов.
        window.pair=false;
        lesson.paintSky=now=>{
            const coin=items.find(m=>m.type==='coin'&&m.x>owl.x);
            if(!pair&&coin){owl.y=coin.y;owl.vy=0}
            return paint(now);
        };
    });
    const tap=()=>f.tap('#gameCanvas',{force:true,position:{x:120,y:190}});
    await tap();
    await f.waitForFunction(()=>document.querySelector('#skyCoins').textContent==='2');
    assert.equal(await f.innerText('.sky-earned span'),'В уроке');
    await f.evaluate(()=>window.pair=true);
    await shot('pair');
    await f.tap('#homeBtn');
    await f.waitForSelector('#skyContinue:visible');
    const snapshot=()=>f.evaluate(()=>[owl.y,document.querySelector('#tutorialProgress').getAttribute('aria-valuetext')]);
    const before=await snapshot();
    await page.waitForTimeout(380);
    assert.deepEqual(await snapshot(),before);
    // Возврат из альбомного режима не должен ставить плашку на сову.
    const viewport=page.viewportSize();
    if(viewport){
        for(const target of [{width:568,height:320},viewport]){
            await page.setViewportSize(target);
            await f.waitForFunction(()=>{
                const label=document.getElementById('skyContinue').getBoundingClientRect();
                const area=container.getBoundingClientRect(),scale=area.width/width;
                const y=area.top+owl.y*scale;
                return Math.max(label.top-y,y-label.bottom)>29*scale&&owl.y<=SkyFlight.lessonBounds().floor+.01;
            },null,{timeout:5000});
        }
    }
    await shot('pause');
    await tap();
    for(let i=0;i<3;i++){
        await f.waitForSelector('.fq-option:enabled');
        await f.tap('.fq-option[data-pick="'+[2,0,1][i]+'"]');
        await f.waitForSelector('[data-fq=next]:enabled');
        assert.equal(await f.locator('.fq-target .fa-star').count(),0);
        if(!i)await shot('answer');
        await f.tap('[data-fq=next]');
        await f.waitForSelector('#skyContinue:visible');
        await f.waitForSelector('.fq-panel:visible',{state:'hidden'});
        if(!i)await shot('resume');
        await tap();
    }
    await f.waitForSelector('#tutorialOverlay[data-step=done]');
    assert.match(await f.innerText('#lessonChapter'),/3 из 3/);
    const tally=f.locator('#lessonChapter .lesson-coins');
    assert.ok(await tally.locator('.fa-coins').isVisible());
    assert.match(await tally.locator('b').innerText(),/^\+([2-9]|1[0-2])\s+монет/);
    assert(await f.evaluate(()=>hops>0));
    await shot('finish');
};
