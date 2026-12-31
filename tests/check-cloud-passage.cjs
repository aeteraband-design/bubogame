// Запуск в одноразовом профиле после пропуска урока и закрытия целей.
// await page.evaluate(require('./tests/check-cloud-passage.cjs'), 1)
// Для проверки шага кадра передать, например, 0.5 или 2. Снижение движения задаёт браузер.
module.exports = async function checkCloudPassage(step=1) {
    const shield=typeof step==='object'?step.shield:null;
    if(typeof step==='object')step=step.step||1;
    const check = (v, why) => { if (!v) throw Error(why); };
    check(!gameActive && !tutorialSession && !BuboStorage.stopped && pfGet()?.tutorialSkipped &&
        !FlightAttempts.occupied().length && !PG.xp, 'Нужен новый профиль');
    await qzLoadBank();
    startOrResumeFlight(selectedTopic());
    handleTap({keyboard:true});
    const rows = [], state = FlightRing.state(), reduced = goalMotion.matches;
    const original = {burst:window.cloudBurst, sound:SkyArt.sound, fill:ctx.fill, draw:ctx.drawImage, step:dtMult};
    const free = FlightAttempts.free(), hp = lives, coins = coinsGet();
    let sheet, drops, row;
    try {
        dtMult = step;
        SkyArt.sound = kind => row.sounds.push(kind);
        window.cloudBurst = function(g, t, x, y, rise, front, leg, ascending) {
            if (front && ascending && g!==ctx) sheet=g.canvas;
            if (front && row.down) {
                check(!ascending, 'Подъём включился на спуске');
                row.returnClouds++;
            }
            return original.burst.apply(this, arguments);
        };
        ctx.drawImage = function(image) {
            if (sheet && image===sheet) {
                check(!row.down && !reduced, 'Просвет на спуске или при снижении движения');
                row.opacity = Math.min(row.opacity,this.globalAlpha);
            }
            return original.draw.apply(this, arguments);
        };
        ctx.fill = function(path) {
            if (path instanceof Path2D && this.fillStyle==='#72d9ff' && this.globalAlpha>.1) drops++;
            return original.fill.apply(this, arguments);
        };
        let done=0;
        for (const leg of [1,2,4,3]) {
            if(shield){
                shieldTime=240;
                badShieldTime=shield==='red'?shieldTime:0;
            }
            sheet = null;
            row = {leg,step,reduced,sounds:[],opacity:1,attached:0,spray:0,returnClouds:0};
            rows.push(row);
            state.skyDone = done;done|=1<<(leg-1);
            pipes.length = items.length = particles.length = 0;
            collected.question = collected.points.peak = SkyFlight.goal(leg);
            for (let n=0; n<1800 && state.sky?.phase!=='ready'; n++) {
                SkyFlight.transition();
                const k=state.sky;
                if (k?.phase!=='up') continue;
                // Замеряем середину гряды, затем капли на перьях и отрыв.
                if (Math.abs(k.t-.95)<.041 || Math.abs(k.t-1.68)<.041 || Math.abs(k.t-2.21)<.041) {
                    drops=0;
                    draw();
                    if (k.t>2) row.spray=Math.max(row.spray,drops);
                    else if (k.t>1.5) row.attached=Math.max(row.attached,drops);
                }
            }
            const k=state.sky;
            check(k?.phase==='ready' && k.leg===leg, 'Не завершён подъём '+leg);
            row.ready=k.t;
            drops=0;
            draw();
            check(!drops && !k.elapsed && !k.total, 'Сбор или капли до касания');
            check(row.sounds.filter(x=>x==='shake').length===(shield?0:1), 'Нарушена синхронизация отряхивания');
            if (reduced) check(!row.attached && !row.spray && !sheet,'Эффекты при снижении движения');
            else {
                check(row.opacity>.6 && row.opacity<.85, 'Сова скрыта облаком или облако исчезло');
                if(shield)check(!row.attached&&!row.spray&&shieldTime===240,'Щит пропустил капли или потерял время');
                else check(row.attached===5 && row.spray>5, 'Капли не осели на сове или не разлетелись');
            }
            check(SkyFlight.tap() && k.phase==='fly', 'Нет полёта после касания');
            // В обычном небе после одного вопроса нет обязательного разбора в 0:00.
            if (leg!==3) k.opened=1;
            k.elapsed=60-step/120;
            SkyFlight.advance(k);
            if(leg===3)for(let i=0;i<650&&k.phase==='fly';i++){
                owl.y=k.finishFlag.y;SkyFlight.advance(k);
            }
            check(k.phase==='down','Нет выхода из неба');
            row.down=true;
            for (let n=0; n<600 && state.sky; n++) {
                SkyFlight.transition();
                if (state.sky && Math.abs(k.t-1.4)<.06) {
                    drops=0;
                    draw();
                    check(!drops,'Капли повторились на спуске');
                }
            }
            check(!state.sky && (state.skyDone & (1<<(leg-1))), 'Завис возврат на карту или финиш');
            check(leg===3 ? state.finishing && !row.returnClouds : row.returnClouds>0,
                'Неверный переход после неба '+leg);
            if(leg!==3){
                check(flightHeld,'Спуск без ожидания касания');
                handleTap({keyboard:true});
                check(!flightHeld,'Не продолжается после спуска');
            }
            check(lives===hp && coinsGet()===coins && FlightAttempts.free()===free, 'Переход изменил ресурсы');
        }
    } finally {
        window.cloudBurst=original.burst;
        SkyArt.sound=original.sound;
        ctx.fill=original.fill;
        ctx.drawImage=original.draw;
        dtMult=original.step;
    }
    return rows;
};
