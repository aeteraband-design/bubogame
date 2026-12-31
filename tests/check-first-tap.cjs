// Изолированный профиль после пропуска урока и закрытия целей.
// await require('./tests/check-first-tap.cjs')(page) — Playwright с hasTouch.
module.exports = async function checkFirstTap(page) {
    const assert = require('node:assert/strict');
    assert(await page.evaluate(() => pfGet()?.tutorialSkipped && !gameActive &&
        !FlightAttempts.occupied().length && !BuboStorage.activeVkId && !PG.xp), 'Нужен новый профиль');
    const trace = [];
    async function launch() {
        await page.tap('#startBtn');
        await page.tap('#goalsDialog[open] .flight-launch');
        await page.waitForSelector('#tapToStartMsg:visible');
    }
    async function tap(mode) {
        const [x,y] = await page.evaluate(() => {
            const read = () => ({
                y:owl.y, vy:owl.vy, jump:owl.jump, stamina, lives, uid:collected.quiz.uid,
                free:FlightAttempts.free(), active:gameActive, held:flightHeld,
                guard:FlightQuiz.protection,collision:pipes.some(p=>!!routeGates.contact(p,currentDifficultySqueeze,false)),
                waiting:FlightWorld.waiting, prompt:!document.getElementById('tapToStartMsg').classList.contains('hidden')
            });
            const rect = canvas.getBoundingClientRect();
            const flap = owl.flap;
            const log = window.__flightTapCheck = {before:read(), flaps:0};
            owl.flap = function(...args) { log.flaps++; return flap.apply(this,args); };
            // Читаем скорость до следующего кадра с гравитацией.
            // Полёт стартует при нажатии, а пауза снимается при отпускании.
            window.addEventListener(log.before.held ? 'pointerup' : 'pointerdown', () => { log.after=read(); }, {once:true});
            window.addEventListener('pointerup', () => { owl.flap=flap; }, {once:true});
            return [Math.round(rect.left+rect.width*.5), Math.round(rect.top+rect.height*.44)];
        });
        await page.touchscreen.tap(x,y);
        const row = await page.evaluate(() => window.__flightTapCheck);
        const {before,after,flaps} = row;
        assert(before.prompt && after.active && !after.prompt && !after.held && !after.waiting,mode);
        assert.equal(before.held,mode==='pause');
        assert.equal(before.waiting,mode==='menu'||mode==='reload');
        if (before.waiting) {
            assert.equal(before.vy,0,'Падение при возврате из меню');
            assert(!before.collision&&after.guard>0,'Небезопасный возврат');
        }
        assert.equal(flaps,1,'Нужен один взмах — '+mode);
        assert.equal(after.vy,mode==='new'?before.jump:before.jump*.6,mode);
        assert(before.stamina>after.stamina && before.stamina-after.stamina<.5,mode);
        assert.equal(after.free,1);
        assert.equal(after.lives,before.lives);
        assert.equal(after.uid,trace[0]?.before.uid||before.uid);
        trace.push({mode,...row});
        await page.tap('#homeBtn');
        await page.waitForFunction(() => flightHeld);
    }
    async function menu() {
        // На паузе подготавливаем нисходящий участок. Сохраняет его сама игра.
        await page.evaluate(() => {
            const pipe=pipes[0];
            pipe.x=owl.x-pipe.width/2;
            owl.y=pipe.top+owl.radius+1;
            owl.vy=3;
        });
        await page.tap('#homeBtn');
        await page.waitForSelector('#startBtn:visible');
    }
    await launch();
    await tap('new');
    await tap('pause');
    await menu();
    await launch();
    await tap('menu');
    await menu();
    await page.reload({waitUntil:'domcontentloaded'});
    await page.tap('#blGo.ready');
    await launch();
    await tap('reload');
    return trace;
};
