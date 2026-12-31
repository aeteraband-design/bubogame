// Playwright. Одноразовый локальный профиль с пропущенным уроком.
// Долгий перерыв и очередь ввода воспроизводятся синтетически, без сброса GPU.
module.exports=async function checkPauseInput(page){
    const assert=require('node:assert/strict');
    const trace=await page.evaluate(()=>{
        if(!['localhost','127.0.0.1','[::1]'].includes(location.hostname)||BuboStorage.activeVkId||
            gameActive||collected.attempt||!pfGet()?.tutorialSkipped)throw Error('Нужен новый тестовый профиль');
        startOrResumeFlight(selectedTopic());
        handleTap();
        if(!gameActive)throw Error('Полёт не начался');
        const result=[];
        for(const keyboard of [false,true]){
            canvas.dispatchEvent(new Event('contextlost'));
            const glow=stormFlashSprites();
            sceneLostAt=performance.now()-350;
            canvas.dispatchEvent(new Event('contextrestored'));
            const rebuilt=stormFlashSprites();
            if (rebuilt.front===glow.front || rebuilt.back===glow.back) throw Error('Не восстановлены вспышки грозы');
            const paused=flightHeld;
            const fire=t=>{
                const event=keyboard?new KeyboardEvent('keydown',{code:'ArrowUp',bubbles:true,cancelable:true}):
                    new PointerEvent('pointerdown',{button:0,isPrimary:true,bubbles:true});
                if(t!=null)Object.defineProperty(event,'timeStamp',{value:t});
                canvas.dispatchEvent(event);
                return flightHeld;
            };
            const old=fire(heldAt-20);
            const epoch=fire(performance.timeOrigin+heldAt-20);
            const began=heldAt;
            // У паузы и следующего восстановления разные часы.
            heldAt-=50;
            canvas.dispatchEvent(new Event('contextlost'));
            canvas.dispatchEvent(new Event('contextrestored'));
            const repeat=fire(sceneRestoredAt-8);
            const same=heldAt===began-50;
            const fresh=fire(sceneRestoredAt+1);
            result.push({keyboard,paused,old,epoch,repeat,same,fresh});
        }
        holdFlight(true);
        return result;
    });
    for(const entry of trace)assert.deepEqual(entry,{keyboard:entry.keyboard,paused:true,old:true,epoch:true,repeat:true,same:true,fresh:false});
    // На узком экране точка может попасть на плашку поверх холста.
    const box=await page.locator('#gameCanvas').boundingBox();
    await page.touchscreen.tap(box.x+140,box.y+273);
    assert.equal(await page.evaluate(()=>flightHeld),false);
    return trace;
};
