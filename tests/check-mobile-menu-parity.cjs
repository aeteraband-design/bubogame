// После пропуска обучения на чистом профиле. Проверяет первый кадр после смены ширины.
const assert = require('node:assert/strict');

module.exports = async function checkMobileMenu(page) {
    const initial = page.viewportSize();
    const rows = [];
    try {
        for (const goals of [false,true]) {
            if (goals) await page.evaluate(() => showFlightGoals('menu'));
            await page.waitForTimeout(650);
            for (const [width,height] of [[320,568],[440,894],[360,640],[390,844],[440,894],[320,568]]) {
                await page.setViewportSize({width,height});
                const row = await page.evaluate(async goals => {
                    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
                    const box = id => document.getElementById(id).getBoundingClientRect();
                    if (goals) {
                        const r = box('goalsDialog');
                        return {width:innerWidth,left:r.left,right:innerWidth-r.right,dialog:r.width};
                    }
                    const label = box('startBtnLabel'), btn = box('startBtn');
                    return {width:innerWidth,gap:box('openShopBtn').left-box('profPlate').right,
                        label:label.width,ratio:label.height/btn.width};
                }, goals);
                rows.push(row);
                assert.equal(row.width,width);
                if (goals) {
                    assert.ok(row.left>0 && Math.abs(row.left-row.right)<2,JSON.stringify(row));
                    assert.ok(Math.abs(row.dialog-(width<=390?356*width/390:360))<2,JSON.stringify(row));
                } else {
                    assert.ok(row.gap>=5,JSON.stringify(row));
                    assert.ok(row.ratio>.064 && row.ratio<.076,JSON.stringify(row));
                }
            }
        }
        return rows;
    } finally {
        await page.evaluate(()=>document.getElementById('goalsDialog')?.close());
        await page.setViewportSize(initial);
    }
};
