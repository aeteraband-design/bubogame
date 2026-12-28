// Свежая регистрация до первого запуска урока. Playwright с hasTouch и общим HTTP-источником.
// await require('./tests/check-lesson-input.cjs')(page)
module.exports = async function checkLessonInput(page) {
    const assert = require('node:assert/strict');
    assert(await page.evaluate(() => pfGet()?.tutorialPending && !pfTutorialStep(pfGet())), 'Нужен новый профиль');
    await page.tap('#menuTutorialBtn');
    const frame = await (await page.waitForSelector('#tutorialFrame.ready')).contentFrame();
    const [x,y] = await frame.evaluate(() => {
        const panel = document.querySelector('#tapToStartMsg .glass-panel').getBoundingClientRect();
        const field = container.getBoundingClientRect();
        const x = Math.round(field.left + 24), y = Math.round(field.top + field.height * .25);
        if (y >= panel.top || document.elementFromPoint(x,y).closest('button')) throw Error('Нужна точка над плашкой');
        const flap = owl.flap;
        window.lessonFlaps = 0;
        owl.flap = function(...args) {
            window.lessonFlaps++;
            return flap.apply(this, args);
        };
        return [x,y];
    });
    const check = async (label, paused, flaps) => {
        assert.deepEqual(await frame.evaluate(() => [
            tutorialSession.lesson.paused,
            document.getElementById('tutorialOverlay').classList.contains('speaking'),
            window.lessonFlaps
        ]), [paused, paused, flaps], label);
    };
    await page.touchscreen.tap(x,y);
    await check('Ранний тап', true, 0);
    await page.mouse.move(x,y);
    await page.mouse.down();
    await frame.waitForFunction(() => !document.getElementById('tapToStartMsg').classList.contains('reading') &&
        performance.now() >= hazardUnlockAt);
    await page.mouse.up();
    await check('Удержание с начала чтения', true, 0);
    await page.mouse.down();
    await page.mouse.move(x+55,y);
    await page.mouse.up();
    await check('Протяжка по экрану', true, 0);
    // Даже при поздней доставке клавиша из времени чтения не начинает полёт.
    await frame.evaluate(() => {
        for (const base of [0, performance.timeOrigin]) {
            const event = new KeyboardEvent('keydown', {code:'ArrowUp', bubbles:true, cancelable:true});
            Object.defineProperty(event, 'timeStamp', {value:base + hazardUnlockAt - 20});
            canvas.dispatchEvent(event);
        }
    });
    await check('Отложенная клавиша', true, 0);
    await page.mouse.down();
    await frame.evaluate(() => {
        canvas.dispatchEvent(new Event('contextlost'));
        canvas.dispatchEvent(new Event('contextrestored'));
    });
    await page.mouse.up();
    await check('Отпускание после восстановления холста', true, 0);
    await page.touchscreen.tap(x,y);
    await check('Касание над плашкой, один взмах на старте', false, 1);
    await frame.tap('#homeBtn');
    await frame.waitForSelector('#skyContinue:visible');
    assert(await frame.evaluate(()=>tutorialSession.lesson.paused));
    await frame.tap('#homeBtn');
    await page.waitForSelector('#tutorialFrame', {state:'detached'});
    await page.waitForSelector('#menuTutorialBtn:visible');
    assert.equal(await page.evaluate(() => pfTutorialStep(pfGet())), 'gate');
};
