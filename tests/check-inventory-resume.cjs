// Чистый профиль после пропуска урока и закрытия целей. Playwright с hasTouch.
// await require('./tests/check-inventory-resume.cjs')(page)
module.exports = async function checkInventoryResume(page) {
    const assert = require('node:assert/strict');
    const {w,h} = await page.evaluate(() => {
        if (gameActive || tutorialSession || !pfGet()?.tutorialSkipped || PG.xp || invCount('speed')) throw Error('Нужен новый профиль');
        invSetCount('speed', 2);
        startOrResumeFlight(selectedTopic());
        return {w:innerWidth, h:innerHeight};
    });
    const status = () => page.evaluate(() => ({
        active:gameActive, held:flightHeld, stock:invCount('speed'), series:SHZ.count
    }));
    await page.touchscreen.tap(Math.round(w/2),Math.round(h*.46));
    await page.tap('#homeBtn');
    await page.waitForFunction(() => flightHeld && document.getElementById('invBar').inert);
    const speed = page.locator('#invBar button[data-k="speed"]');
    const box = await speed.boundingBox();
    assert(box);
    const paused = await status();
    assert(paused.active && paused.held && paused.stock === 2);
    // Даём предыдущему жесту паузы завершиться. На паузе кнопка недоступна.
    await page.waitForTimeout(400);
    await page.touchscreen.tap(Math.round(box.x+box.width/2),Math.round(box.y+box.height/2));
    await page.waitForFunction(() => !flightHeld);
    await page.waitForTimeout(75);
    const resumed = await status();
    assert.deepEqual(resumed, {...paused,held:false},'Снятие паузы потратило ускорение');
    await speed.tap();
    const used = await status();
    assert.deepEqual(used, {...resumed,stock:1,series:resumed.series+1},'Отдельное нажатие должно тратить один заряд');
    await speed.press('Space');
    const repeated = await status();
    assert.deepEqual(repeated, {...used,stock:0,series:used.series+1},'Повтор с клавиатуры должен продвинуть серию');
    // С полным запасом после поворота щит раньше попадал на кнопку паузы.
    await page.evaluate(() => {
        gameLoop = () => {};
        BuboStorage.setItem(INV_SIDE_KEY,'0');
        for (const {key} of INV_TYPES) invSetCount(key,2);
        invRender();
    });
    let turns=0;
    for (const [width,height] of [[568,320],[844,390]]) {
        await page.setViewportSize({width,height});
        await page.evaluate(async () => {
            await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
            invPlace();
        });
        const point = await page.evaluate(() => {
            const pause = document.getElementById('homeBtn');
            const r = pause.getBoundingClientRect();
            const x = Math.round(r.x+r.width/2), y = Math.round(r.y+r.height/2);
            if(!pause.contains(document.elementFromPoint(x,y)))throw Error('Запас перекрыл паузу');
            if(invEl.childElementCount!==4)throw Error('Запас неполный');
            const a=document.getElementById('bottomHud').getBoundingClientRect();
            for(const b of invEl.querySelectorAll('button')){
                const q=b.getBoundingClientRect();
                if(Math.min(q.width,q.height)<23.9)throw Error('Слишком мелкая кнопка запаса');
                const hit=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2);
                if(!b.contains(hit))throw Error('Недоступная кнопка запаса');
                if(q.left<a.right&&q.right>a.left&&q.bottom>a.top)throw Error('Запас перекрыл нижнюю панель');
            }
            return [x,y];
        });
        await page.touchscreen.tap(...point);
        assert.deepEqual(await page.evaluate(()=>[flightHeld,...INV_TYPES.map(t=>invCount(t.key))]),[true,2,2,2,2]);
        await page.evaluate(()=>holdFlight(false));
        turns++;
    }
    await page.setViewportSize({width:w,height:h});
    return {paused,resumed,used,repeated,turns};
};
