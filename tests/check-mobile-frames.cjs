// Изолированный профиль Playwright после пропуска обучения. Запускать последовательно.
// await require('./tests/check-mobile-frames.cjs')(page). Тест меняет профиль.
// Интервалы между вызовами draw включают физику и интерфейс, не замер дисплея.
module.exports = async function checkMobileFrames(page) {
    await page.evaluate(() => {
        if (!['localhost','127.0.0.1','[::1]'].includes(location.hostname) ||
            BuboStorage.activeVkId || !pfGet()?.tutorialSkipped || PG.xp || gameActive ||
            FlightAttempts.occupied().length || attempts !== 2 || coinsGet() !== 5) {
            throw Error('Нужен новый локальный профиль после пропуска урока');
        }
    });
    const results = [];
    for (const map of [0,3]) {
        await page.evaluate(async map => {
            await qzLoadBank();
            const slider = document.querySelector('#gfxSlider');
            slider.value = 2;
            slider.dispatchEvent(new Event('input'));
            route.unlocked = 5;
            chooseCity(map,false,'all');
            topicFlight().goalsSeen = true;
            startOrResumeFlight(selectedTopic());
            handleTap({keyboard:true});
            if (!gameActive || gfxQuality !== 'high' || route.current !== map) throw Error('Не запущена карта '+map);
        },map);
        for (const scene of map ? ['forest','vision','tipsy','combined'] : ['normal','storm']) {
            const result = await page.evaluate(async scene => {
                const rain = ['storm','combined'].includes(scene);
                const drunk = ['tipsy','combined'].includes(scene);
                routeEffects.reset();
                if (scene==='vision') {
                    routeEffects.start(null);
                    const effect = routeEffects.buboSnapshot();
                    effect.left -= 90;
                    effect.reading = false;
                    routeEffects.buboRestore(effect);
                }
                WX.on = rain;
                WX.left = 120;
                WX.peak = stormIntensity = stormCover = STORM.wet = STORM.fade = Number(rain);
                drunkTime = drunk ? 1500 : 0;
                currentDrunkFactor = Number(drunk);
                const original = draw, frames = [], start = performance.now();
                // Считаем возможности отрисовки отдельно от кадров игры на том же интервале.
                let last, peak = 0, firstTick, lastTick, ticks = 0, pending;
                function sample() {
                    const now = performance.now();
                    if (now-start > 800) { firstTick ??= now; lastTick = now; ticks++; }
                    pending = requestAnimationFrame(sample);
                }
                const warn = warnHazard;
                warnHazard = () => {}; // вводные подсказки ставят полёт на паузу
                pending = requestAnimationFrame(sample);
                try {
                    draw = function(...args) {
                        const t = performance.now();
                        if (t-start > 800 && last) frames.push(t-last);
                        last = t;
                        // Удерживаем сову в центре, чтобы проигрыш не изменил длительность сцены.
                        invulnerableTime = 300;
                        owl.y = height*.49;
                        owl.vy = 0;
                        if (rain && STORM.flashT0 < 0) stormStrike(1);
                        original(...args);
                        peak = Math.max(peak,STORM.flash);
                    };
                    await new Promise(resolve => setTimeout(resolve,3600));
                } finally { cancelAnimationFrame(pending); warnHazard = warn; draw = original; }
                if (ticks<3 || scene==='vision' && routeEffects.visible()!==4 || frames.length<3 || !gameActive || flightHeld || document.hidden ||
                    gfxQuality!=='high' || rain && !peak || drunk && !currentDrunkFactor) {
                    throw Error('Неполный замер '+scene);
                }
                const mean = frames.reduce((x,y)=>x+y)/frames.length;
                frames.sort((a,b)=>a-b);
                return {scene, rafHz:Math.round((ticks-1)*1000/(lastTick-firstTick)), fps:+(1000/mean).toFixed(1), p95:Math.round(frames[Math.ceil(frames.length*.95)-1]),
                    n:frames.length, peak, quality:gfxQuality, res:[innerWidth,innerHeight,devicePixelRatio,canvas.width,canvas.height]};
            },scene);
            results.push(result);
        }
        await page.evaluate(()=>{holdFlight(true);returnToHome()});
    }
    return results;
};
