// Playwright. Одноразовый профиль с пропущенным уроком.
module.exports=async function checkFpsGesture(page){
    const assert=require('node:assert/strict');
    await page.evaluate(()=>{
        window.adminCalls=0;
        document.getElementById('openAdminBtn').addEventListener('click',e=>{
            e.stopImmediatePropagation();window.adminCalls++;
        },true);
    });
    const gesture=(n,cancel=false)=>page.evaluate(([n,cancel])=>{
        const el=document.getElementById(gameActive?'gameCanvas':'startScreen');
        const touch=(type,count)=>{
            const event=new Event(type,{bubbles:true,cancelable:true});
            Object.assign(event,{touches:Array(count),changedTouches:[{}]});
            el.dispatchEvent(event);
        };
        for(let i=1;i<=n;i++)touch('touchstart',i);
        if(cancel)touch('touchcancel',0);
        else for(let i=n-1;i>=0;i--)touch('touchend',i);
    },[n,cancel]);
    const meter=page.locator('#flightMeter');
    assert.equal(await meter.count(),0);
    await gesture(3);await gesture(4,true);await gesture(5);
    assert.equal(await meter.count(),0);
    await gesture(4);
    await page.waitForFunction(()=>/[0-9]+ FPS · Меню/.test(document.getElementById('flightMeter')?.innerText));
    assert.equal(await page.evaluate(()=>window.adminCalls),1);
    await page.evaluate(async()=>{
        await qzLoadBank();topicFlight().goalsSeen=true;
        startOrResumeFlight(selectedTopic());handleTap({keyboard:true});invulnerableTime=600;
    });
    await page.waitForFunction(()=>document.getElementById('flightMeter').innerText.includes('Зазор'));
    await gesture(4);assert.equal(await meter.count(),0);
    await gesture(4);await page.waitForTimeout(1200);
    await page.evaluate(()=>holdFlight(true));
    await page.waitForFunction(()=>document.getElementById('flightMeter').innerText.includes('p95'));
    const report=await meter.locator('pre').textContent();
    assert.ok(report.includes('1% Low')&&report.includes('Касание')&&report.includes(await page.title()));
    assert.ok(report.includes('DPR')&&report.includes('Логика')&&report.includes('Рисование'));
    assert.equal(report.split('Долгие кадры')[1].trim().split('\n').length,6);
    await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{
        writeText:async text=>{window.copiedReport=text}
    }}));
    await meter.locator('.fps-copy').tap();
    assert.equal(await page.evaluate(()=>window.copiedReport),report);
    await meter.locator('.fps-head button').tap();
    assert.ok(await meter.locator('pre').isVisible());
    await gesture(4);assert.equal(await meter.count(),0);
    assert.ok(await page.evaluate(()=>flightHeld&&window.adminCalls===1));
    await page.touchscreen.tap(155,310);
    assert.ok(await page.evaluate(()=>!flightHeld));
    return true;
}
