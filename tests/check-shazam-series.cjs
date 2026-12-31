// Playwright, чистый локальный профиль после пропуска урока и закрытия целей.
// await require('./tests/check-shazam-series.cjs')(page)
// Пропускаем дорогу к облакам, подводим молнии к сове. Отрисовка, подбор,
// запуск ШАЗАМа, посадка и восстановление используют обработчики игры.
module.exports = async function checkShazamSeries(page) {
    const assert = require('node:assert/strict');
    async function stage(resume) {
        return page.evaluate(async resume => {
            const check = (v, why) => { if (!v) throw Error(why); };
            check(['localhost','127.0.0.1','[::1]'].includes(location.hostname) && !BuboStorage.activeVkId &&
                !gameActive && !tutorialSession && !BuboStorage.stopped && pfGet()?.tutorialSkipped &&
                shzEvery()===5 && FLIGHT_GOAL===100 && (resume || !FlightAttempts.occupied().length && !PG.xp),
                'Нужен новый локальный профиль с обычными настройками');
            await qzLoadBank();
            startOrResumeFlight(selectedTopic());
            handleTap({keyboard:true});
            const s=FlightRing.state(), rows=[];
            check(gameActive && FlightAttempts.held(collected), 'Нет полёта');
            dtMult=1;
            const expect=(ground,sky)=>{
                check((s.boosts||0)===ground && SHZ.count===ground && (s.skyBoosts||0)===sky,
                    'Ожидались серии '+ground+'/'+sky+', получены '+SHZ.count+'/'+s.skyBoosts);
            };
            function pickup(charged=false) {
                const it={type:'speedup',x:owl.x,y:owl.y,baseY:owl.y,sky:!!s.sky,
                    radius:26,floatOffset:-frame*.07,scale:1};
                items.length=pipes.length=0;
                items.push(it);
                drawToken(it);
                check(it.__shzLatch===charged,'Подсветка молнии до подбора');
                updateFlightItems(0,0);
                check(it.collected && (SHZ.state==='intro')===charged,'Срабатывание при подборе');
                drawToken(it);
                check(it.__shzLatch===charged,'Подсветка сменилась во время подбора');
                rows.push([s.sky?.leg||0,SHZ.count,s.skyBoosts||0,SHZ.state]);
                items.length=0;
            }
            function climb(leg) {
                pipes.length=items.length=0;
                collected.question=collected.points.peak=SkyFlight.goal(leg);
                for(let i=0;i<800 && s.sky?.phase!=='ready';i++)SkyFlight.transition();
                check(s.sky?.leg===leg && s.sky.phase==='ready' && SkyFlight.tap(),'Вход в небо '+leg);
            }
            function land() {
                const k=s.sky;
                Object.assign(k,{opened:1,limit:1,elapsed:59.999,first:1000,warning:true,bonus:1000});
                SkyFlight.advance(k);
                for(let i=0;i<160 && s.sky;i++)SkyFlight.transition();
                check(!s.sky && flightHeld,'Нет паузы после спуска');
                holdFlight(false);
            }
            if (!resume) {
                for(let i=0;i<4;i++)pickup();
                expect(4,0);
                check(shazamNextCharged(),'Пятая на карте');
                climb(1);
                pickup();pickup();expect(4,2);
                land();
                pickup(true);expect(5,2);
                shazamOnSpeedup();expect(5,2);
                shazamReset();
                climb(2);
                pickup();FlightQuiz.check();
                check(!s.dirty,'Полёт не записан после третьей молнии');
                pickup();expect(5,4);
                check(s.dirty,'Четвёртая молния не отмечена для записи');
                FlightQuiz.check();
                check(shazamNextCharged(),'Ожидается пятая в небе');
                holdFlight(true);
                check(!s.dirty,'Не сохранена четвёртая молния');
            } else {
                check(s.sky?.leg===2 && shazamNextCharged(),'После F5 пропала заряженная молния');
                expect(5,4);
                land();
                pickup();expect(6,4);
                climb(4); // Третий обычный подъём, ID 3 оставлен Блицу.
                expect(6,4);
                check(shazamNextCharged(),'Заряд потерян на третьем подъёме');
                land();
                climb(3);
                pickup(true);expect(6,5);
                shazamOnSpeedup();expect(6,5);
                shazamReset();
                for(let i=0;i<4;i++)pickup();
                pickup(true);expect(6,10);
                check(!BuboStorage.stopped,'Остановка записи');
                holdFlight(true);
            }
            return {uid:s.uid,rows};
        },resume);
    }
    const before=await stage(false);
    await page.reload();
    await page.tap('#blGo.ready');
    await page.waitForSelector('#startBtn:visible');
    const after=await stage(true);
    assert.equal(before.uid,after.uid);
    return [...before.rows,...after.rows];
};
