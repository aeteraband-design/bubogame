// Одноразовый профиль сразу после регистрации.
module.exports = async function checkFirstChoice(page, capture=async()=>{}) {
    const assert=require('node:assert/strict');
    await page.tap('#skipLesson');
    await page.waitForSelector('#startBtn:visible');
    const state=()=>page.evaluate(()=>({
        opened:CITIES.map((_,i)=>MapKeys.open(i)), keys:MapKeys.summary().keys,
        free:FlightAttempts.free(), topic:selectedTopic(), city:route.current,
        modal:!!document.querySelector('#cityModal:not(.hidden),dialog[open]')
    }));
    const first=await state();
    assert.deepEqual(first,{opened:[true,false,false,false,false,false],keys:0,free:2,topic:'all',city:0,modal:false});
    await capture('home');
    await page.tap('#cityButton');
    await page.waitForTimeout(500);
    await capture('route');
    await page.tap('#cityList [data-city="1"]');
    await page.tap('#closeCitiesBtn');
    assert.deepEqual(await state(),first);
    await page.tap('#topicDots [data-page="1"]');
    await page.tap('#topicChoices [data-topic="geo"]');
    assert.deepEqual(await state(),{...first,topic:'geo'});
    await page.tap('#startBtn');
    await page.waitForSelector('#goalsDialog[open] .sky-stops');
    assert.equal((await state()).free,2);
    return state();
};
