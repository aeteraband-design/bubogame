const assert = require('node:assert/strict');
const preview = require('./quiz-summary-preview.cjs');
const checkWindow = require('./check-window.cjs');

// Playwright, одноразовый профиль после пропуска обучения. Готовим данные
// перед показом итогов без начислений. Кнопки проходим настоящими касаниями.
module.exports = async function checkShowcaseEntry(page) {
    assert(await page.evaluate(() => window.__buboPreviewProfile === true &&
        !gameActive && !goalsDialog.open && !tutorialSession && FLIGHT_GOAL === 100),
        'Нужно меню одноразового профиля с дистанцией 100');
    const dialog = '#goalsDialog[open][data-view="collection"]';
    const snapshot = () => page.evaluate(() => JSON.stringify([selectedTopic(), collected,
        GemBook.data(), coinsGet(), PG.xp, PG.pts, attempts, rouletteSpins, route.draw]));
    const rows = [];
    for (const [id, progress, gift] of [['all', 40, false], ['internet', 100, true], ['space', 100, false]]) {
        await page.evaluate(async ({id, progress, gift}) => {
            await qzLoadBank();
            chooseCity(0, false, id);
            const m = GemBook.data();
            Object.assign(m, {units:progress * GemBook.unit / 100, opened:progress === 100,
                stars:3, lastGift:gift ? 'preview/g1' : null});
            Object.assign(collected, {skyStops:[23, 57], nextSkyStops:[43, 77], wins:1, best:3, bestScore:6800});
            FlightRing.state().gemsPaid = gift ? [m.lastGift] : [];
        }, {id, progress, gift});
        await preview(page, {road:[6,6], blitz:[5,5], available:5});
        await page.waitForFunction(() => document.querySelector('#flightScore b').textContent === pfFmt(6800)
            && performance.now() >= document.getElementById('winModal').__lockUntil);
        const card = gift ? '#winWindow .prize' : '#winWindow .win-collection';
        const before = await snapshot();
        const win = await page.locator('#winWindow .win-stats').innerText();
        for (const back of ['.btn-bubo', '.win-x']) {
            await page.tap(card);
            await page.waitForSelector(dialog + ' .figstage:not([aria-busy]) img.figure[src*="/studio/"]');
            await page.evaluate(checkWindow, {
                root:dialog, controls:['.btn-bubo', '.win-x'],
                groups:['.goal-road-bar,.figure-display,.goal-shirt,.star-guide', '.goal-counter>span'],
                centered:['.figure-display', '.goal-shirt', '.btn-bubo']
            });
            assert.equal(await page.locator(dialog + ' .btn-bubo').innerText(), 'К ИТОГАМ');
            assert.equal(await page.locator(dialog + ' :is(.flight-launch,.goal-home,.symbol,.gem-art)').count(), 0);
            assert.equal(await page.locator(dialog + ' .figure-display .gem-track').getAttribute('aria-valuenow'), String(progress));
            assert.equal(await page.locator(dialog + ' .figure-display.revealed').count(), Number(progress === 100));
            assert.equal(await page.locator(dialog + ' .goal-road b>small').innerText(), '/100');
            assert.equal(await page.locator(dialog + ' .goal-road .goal-counter b').innerText(), '100/100');
            assert.deepEqual(await page.locator(dialog + ' .sky-stops span').evaluateAll(
                items => items.map(el => el.style.left)), ['23%', '57%', '100%']);
            assert.equal(await page.locator(dialog + ' .figure-display img.figure').evaluate(img =>
                new URL(img.src).pathname.split('/').slice(-2).join('/')), 'studio/' + id + '.webp');
            assert.equal(await page.locator(dialog + ' .plinth-reflection').count(), 1);
            await page.tap(dialog + ' ' + back);
            await page.waitForSelector(dialog, {state:'hidden'});
            assert(await page.locator(card).isVisible());
            assert.equal(await page.locator('#winWindow .win-stats').innerText(), win);
            assert.equal(await snapshot(), before, 'Открытие витрины изменило полёт или награду');
        }
        rows.push({id, progress, gift});
        await page.tap('#vicHomeBtn');
        await page.waitForSelector('#winModal', {state:'hidden'});
    }
    return rows;
};
