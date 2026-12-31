// Запуск в одноразовом профиле после пропуска урока и закрытия целей.
// await page.evaluate(require('./tests/check-sky-bounce.cjs'))
// Задаём скорость на кромке. Траекторию считают обычные шаги совы и неба.
module.exports = function checkSkyBounce() {
    const check = (v, msg) => { if (!v) throw Error(msg); };
    check(!gameActive && !tutorialSession && !BuboStorage.stopped && pfGet()?.tutorialSkipped &&
        !FlightAttempts.occupied().length && !PG.xp, 'Нужен чистый профиль');
    startOrResumeFlight(selectedTopic());
    handleTap({keyboard:true});
    const s = FlightRing.state(), rows = [];
    const free = FlightAttempts.free(), hp = lives, coins = coinsGet();
    const before = dtMult;
    try {
        for (const leg of [...SkyFlight.legs(),3]) {
            delete s.sky;
            s.skyDone = leg===3 ? SkyFlight.roadMask() : leg===4 ? 3 : leg-1;
            collected.question = collected.points.peak = SkyFlight.goal(leg);
            dtMult = 1;
            pipes.length = items.length = 0;
            for (let i=0; i<800 && s.sky?.phase!=='ready'; i++) SkyFlight.transition();
            check(s.sky?.leg===leg && s.sky.phase==='ready' && SkyFlight.tap(), 'Нет входа в небо ' + leg);
            const k = s.sky;
            // Предметы и знаки за пределами проверяемой дистанции.
            k.first = k.bonus = 1000;
            // Изолируем столкновения с краями от встречных птиц.
            k.crossing = {next:1000, count:0, damage:0};
            owl.y = 0;
            owl.vy = -9;
            SkyFlight.advance(k);
            check(owl.y===owl.radius && owl.vy===4.35 && lives===hp, 'Верхняя граница неба');
            owl.y = height;
            owl.vy = 1;
            SkyFlight.advance(k);
            const floor = owl.y;
            check(floor < height && owl.vy===-5.7, 'Мягкий контакт');
            const drop = v => {
                owl.y = floor + .01;
                owl.vy = v;
                SkyFlight.advance(k);
                check(owl.y===floor && owl.wing===1 && k.phase==='fly', 'Отрыв от кромки');
            };
            for (const step of [.5,1,2]) {
                dtMult = step;
                drop(12);
                check(owl.vy===-7.95, 'Предел сильного удара');
                const heights = [];
                for (let n=0; n<5; n++) {
                    let top = floor;
                    for (let i=0; i<160; i++) {
                        owl.update();
                        SkyFlight.advance(k);
                        top = Math.min(top, owl.y);
                        if (owl.y===floor) break;
                    }
                    check(owl.y===floor && owl.vy<0, 'Нет возврата на облака');
                    heights.push(+(floor-top).toFixed(2));
                }
                check(heights[0]>113 && heights[0]<120 && heights[0]>heights[1] &&
                    heights[1]>heights[2] && heights[2]>=heights[3] && heights[3]===heights[4] &&
                    heights[3]>56 && heights[3]<62, 'Затухание ' + leg + ' / ' + step + ' ' + heights);
                rows.push({leg,step,heights});
            }
            dtMult = 1;
            drop(8);
            check(Math.abs(owl.vy + .9*Math.sqrt(64-2*owl.gravity*.01))<1e-6, 'Зависимость от скорости падения');
            // Сравниваем облака на одном такте, без совы. Читаем копию кадра,
            // чтобы тест не переключал режим рисования игрового canvas.
            if (leg===1) {
                const shown=owl.visible, at=k.bounceAt;
                const image=document.createElement('canvas');
                const w=image.width=canvas.width, h=image.height=canvas.height;
                const copy=image.getContext('2d',{alpha:false,willReadFrequently:true});
                const capture=t=>{
                    k.bounceAt=t;
                    // При дробном масштабе крайний столбец частично прозрачен.
                    // Для обеих отрисовок используем одну и ту же подложку.
                    ctx.save();ctx.resetTransform();ctx.clearRect(0,0,w,h);ctx.restore();
                    draw();
                    copy.drawImage(canvas,0,0);
                    return new Uint32Array(copy.getImageData(0,0,w,h).data.buffer);
                };
                try {
                    owl.visible=false;
                    // Первый кадр создаёт дальние слои панорамы для широких экранов.
                    capture(null);
                    const still=capture(null), hits=capture(at), end=capture(at-.12);
                    const scale=viewScale*renderScale*WORLD_K;
                    let moved=0;
                    for (let i=0; i<w*h; i++) {
                        if (still[i]!==end[i]) throw Error('Прогиб остался после отрыва');
                        if (still[i]===hits[i]) continue;
                        const x=i%w/scale, y=Math.floor(i/w)/scale;
                        check(Math.abs(x-owl.x)<44 && Math.abs(y-floor-11)<44,
                            'Колебание вышло за область касания');
                        moved++;
                    }
                    check(goalMotion.matches ? moved===0 : moved>0, 'Отклик облаков и настройка движения');
                } finally {
                    k.bounceAt=at;
                    owl.visible=shown;
                }
            }
            const v = owl.vy, energy = stamina;
            check(SkyFlight.tap() && owl.vy===v && stamina<energy, 'Взмах затормозил отскок');
            for (let i=0; i<16; i++) { owl.update(); SkyFlight.advance(k); }
            check(SkyFlight.tap() && owl.vy===owl.jump, 'Обычный взмах после отрыва');
            // В ШАЗАМе обычный взмах слабее. Даже в конце подъёма он не тормозит сову.
            try {
                SHZ.state='active';
                drop(12);
                for (let i=0; i<11; i++) { owl.update(); SkyFlight.advance(k); }
                const fast=owl.vy;
                check(fast>-5.7 && fast<owl.jump*.9 && SkyFlight.tap() && owl.vy===fast,
                    'Потеря скорости под ШАЗАМом');
            } finally { shazamReset(); }
            check(lives===hp && coinsGet()===coins && !PG.xp && !k.total &&
                FlightAttempts.free()===free, 'Отскок изменил ресурсы');
        }
    } finally { dtMult = before; }
    return rows;
};
