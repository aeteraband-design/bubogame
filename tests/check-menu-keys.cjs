// Новый одноразовый профиль, после пропуска урока и закрытия целей.
// await require('./tests/check-menu-keys.cjs')(page) — нужен Playwright с клавиатурой.
module.exports = async function checkMenuKeys(page) {
    const assert = require('node:assert/strict');
    const status = () => page.evaluate(() => ({
        active: gameActive, free: FlightAttempts.free(), held: !!collected.attempt,
        trial: !!pfGet()?.trialStart, lives, stamina, menu: !document.getElementById('startScreen').classList.contains('hidden')
    }));
    const before = await status();
    assert(before.menu && !before.active && before.free===2 && !before.held && !before.trial);
    await page.evaluate(() => document.activeElement.blur());
    for (const key of ['ArrowUp','Space']) {
        await page.keyboard.press(key);
        assert.deepEqual(await status(),before,'Полёт за меню при '+key);
    }
    await page.locator('#startBtn').press('Space');
    await page.waitForSelector('#goalsDialog[open]');
    await page.keyboard.press('ArrowUp');
    assert.deepEqual(await status(),before,'Просмотр целей запустил полёт');
    await page.locator('#goalsDialog[open] .flight-launch').click();
    await page.waitForSelector('#tapToStartMsg:visible');
    const launch = await status();
    assert(!launch.menu && !launch.active && launch.free===1 && launch.held);
    await page.keyboard.press('ArrowUp');
    const flight = await status();
    assert(flight.active && flight.trial && flight.free===1 && flight.held);
    await page.locator('#homeBtn').press('Space');
    assert(await page.evaluate(()=>flightHeld),'Пробел на паузе не должен делать взмах');
    return {before,launch,flight};
};
