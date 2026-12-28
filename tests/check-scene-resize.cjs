// Одноразовый профиль после пропуска урока и открытия первой карты.
// await require('./tests/check-scene-resize.cjs')(page)
const assert=require('node:assert/strict');
module.exports=async function checkSceneResize(page){
    const viewport=page.viewportSize();
    const snapshot=()=>page.evaluate(()=>({
        width:canvas.width,height:canvas.height,
        alpha:ctx.getImageData(canvas.width>>1,canvas.height>>1,1,1).data[3],
        frozen:FlightQuiz.frozen,question:collected.quiz?.queue[0]?.id,
        coins:coinsGet(),xp:PG.xp
    }));
    const before=await snapshot();
    assert.ok(before.width&&before.height&&before.alpha);
    // Встроенное окно исчезает и возвращается с прежними размерами.
    // Браузер может не прислать второе событие resize.
    await page.evaluate(async()=>{
        const value=container.style.display,priority=container.style.getPropertyPriority('display');
        try{
            container.style.setProperty('display','none','important');
            window.dispatchEvent(new Event('resize'));
            await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        }finally{container.style.setProperty('display',value,priority)}
    });
    assert.deepEqual(await snapshot(),before);
    await page.evaluate(async()=>{
        await qzLoadBank();
        startOrResumeFlight(selectedTopic());
        handleTap({keyboard:true});
        const s=FlightRing.state();
        dtMult=1;
        collected.question=collected.points.peak=SkyFlight.goal(1);
        pipes.length=items.length=0;
        for(let i=0;i<800&&s.sky?.phase!=='ready';i++)SkyFlight.transition();
        if(!SkyFlight.tap())throw Error('Не начался полёт в небе');
        Object.assign(s.sky,{elapsed:59.995,bonus:1000,first:1000,collected:29,total:29,opened:0});
        owl.y=height*.5;
        SkyFlight.advance(s.sky);
    });
    await page.waitForSelector('.fq-panel[data-view=ask] .fq-option');
    const question=await snapshot();
    assert.ok(question.frozen&&question.question);
    try{
        for(const size of [{width:viewport.height,height:viewport.width},viewport]){
            await page.setViewportSize(size);
            await page.waitForFunction(()=>!canvas.__resized&&
                canvas.width===Math.round(container.clientWidth*renderScale)&&
                canvas.height===Math.round(container.clientHeight*renderScale),null,{timeout:5000});
            const current=await snapshot();
            assert.ok(current.alpha>0,'Потерян кадр под вопросом');
            for(const key of ['question','frozen','coins','xp'])assert.equal(current[key],question[key],key);
        }
    }finally{await page.setViewportSize(viewport)}
};
