// Playwright. Вызывать на чистом профиле после пропуска урока.
const assert = require('node:assert/strict');

module.exports = async function checkShopShortfall(page) {
    await page.evaluate(() => {
        invSetCount('shield', 1);
        coinsSet(5);
        openShop(null, 1);
    });
    const dialog = page.locator('dialog.shop-info-modal[open]');
    const state = () => page.evaluate(() => [coinsGet(), invCount('shield'), shopLeft('shield', shopStock())]);
    const explain = async selector => {
        await page.locator(selector).click();
        const text = (await dialog.innerText()).replace(/\s+/g,' ');
        await dialog.locator('button').click();
        return text;
    };
    const first = await explain('[data-shortfall="shield"]');
    assert.match(first, /Не хватает 115 монет/);
    assert.match(first, /В лавке 2 из 2 Твой запас 1 из 3/);
    assert.deepEqual(await state(), [5,1,2]);
    await page.evaluate(() => { coinsSet(119); shopRefreshItems(); });
    assert.match(await explain('[data-shortfall="shield"]'), /Не хватает 1 монеты/);
    await page.evaluate(() => { coinsSet(120); shopRefreshItems(); });
    const icon = await page.locator('[data-it="shield"] .sh-ic').elementHandle();
    await page.locator('[data-sh="shield"]').click();
    // У подтверждения окно 3 с. В WebKit ожидание неподвижной кнопки может занять дольше.
    await page.locator('[data-sh="shield"].sure').evaluate(button => button.click());
    await page.waitForFunction(() => coinsGet() === 0, null, { timeout: 5000 });
    assert.deepEqual(await state(), [0,2,1]);
    assert(await icon.evaluate(el => el.isConnected), 'Покупка заменила иконку');
    const next = await explain('[data-info="shield"]');
    assert.match(next, /В лавке 1 из 2 Твой запас 2 из 3/);
    assert.match(next, /Не хватает 120 монет/);
    await page.evaluate(() => closeShop());
};
