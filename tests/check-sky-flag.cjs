// Одноразовый профиль после пропуска урока и закрытия подсказки.
// await page.evaluate(require('./tests/check-sky-flag.cjs'))
// Подводим часы к 0:00 и задаём запас знаков. Карточки, журнал, полёт
// флага и завершение Блица проходят через обычные функции игры.
module.exports=async function checkSkyFlag(){
    let checks=0,scene='Старт';
    const rows=[],step=dtMult;
    const check=(v,why)=>{if(!v)throw Error(scene+' / '+why);checks++};
    check(!gameActive&&!tutorialSession&&pfGet()?.tutorialSkipped&&!PG.xp&&
        !FlightAttempts.occupied().length&&FLIGHT_GOAL===100,'Нужен чистый профиль');
    await qzLoadBank();
    const rewards=()=>{
        const s=collected.quiz;
        return JSON.stringify([coinsGet(),PG.xp,attempts,lives,collected.wins,collected.points.coins,
            collected.points.xp,s.blitzAsked,s.blitzRight,s.answers,s.coins,s.xp,s.sky?.total,s.sky?.pickedCoins]);
    };
    function saveAndReturn(){
        const before=rewards(),flag=JSON.stringify(collected.quiz.sky.finishFlag);
        holdFlight(true);
        FlightWorld.capture();
        collected.rest=JSON.parse(JSON.stringify(collected.rest));
        collected.quiz=JSON.parse(JSON.stringify(collected.quiz));
        check(flightHeld&&FlightWorld.restore(),'Нет восстановления');
        check(flag===JSON.stringify(collected.quiz.sky.finishFlag)&&rewards()===before,'После паузы изменились флаг или награды');
        delete collected.rest;
        holdFlight(false);
    }
    try{
        attempts=6;route.unlocked=5;
        for(let map=0;map<6;map++){
            scene='Карта '+map;
            chooseCity(map,false,'all');
            topicFlight().goalsSeen=true;
            startOrResumeFlight(selectedTopic());
            handleTap({keyboard:true});
            check(gameActive&&route.current===map,'Не начат полёт');
            let s=FlightRing.state();
            s.skyDone=SkyFlight.roadMask();s.closed=true;
            collected.question=collected.points.peak=FLIGHT_GOAL;
            pipes.length=items.length=0;dtMult=1;
            for(let i=0;i<800&&s.sky?.phase!=='ready';i++)SkyFlight.transition();
            check(s.sky?.leg===3&&s.sky.phase==='ready'&&SkyFlight.tap(),'Не начат Блиц');
            let k=s.sky;
            const questions=map%3,stock=[0,24,56][questions];
            Object.assign(k,{elapsed:59.94,collected:0,total:0,first:1000,bonus:1000,cool:0});
            SkyFlight.advance(k);
            check(!k.finishFlag&&k.phase==='fly'&&k.elapsed<60,'Ранний флаг');
            k.elapsed=59.995;k.total=k.collected=stock;
            SkyFlight.advance(k);
            for(let n=0;n<questions;n++){
                check(k.phase==='unlock'&&!k.finishFlag,'Флаг раньше заработанной карточки');
                for(let i=0;i<100&&k.phase==='unlock';i++)SkyFlight.transition();
                const ev=s.queue[0];
                check(k.phase==='question'&&s.queue.length===1&&ev.sky===3&&!k.finishFlag,'Очередь карточек');
                const q=FlightQuestions.reserve(s,ev);
                FlightQuestions.show(ev);
                const pick=ev.order.indexOf(q.correct);
                check(FlightQuestions.decide(s,ev,pick,ev.ready)&&ev.result.ok,'Ответ не засчитан');
                check(!FlightQuestions.decide(s,ev,pick,ev.ready)&&FlightQuestions.advance(s),'Повторная выплата');
                SkyFlight.afterCard(s);
            }
            check(k.elapsed===60&&k.phase==='fly'&&k.finishFlag&&!k.finishFlag.caught&&
                k.finishFlag.passes===0&&!s.finishing&&!s.queue.length&&s.blitzAsked===questions,'Нет флага после 0:00');
            check(document.getElementById('skyClock').hidden&&!items.length&&!k.crossing?.bird,
                'На финише остались часы, предметы или встреча');
            const paid=rewards(),origin=structuredClone(s);
            for(const miss of [false,true]){
                scene='Карта '+map+(miss?' / промах':' / сразу');
                s=collected.quiz=structuredClone(origin);k=s.sky;
                dtMult=map%2?2:1;
                let frames=0,restored=false,visible=false;
                while(k.phase==='fly'&&frames++<1300){
                    const f=k.finishFlag;
                    check(f&&!f.caught&&f.passes<=1&&Number.isFinite(f.x)&&Number.isFinite(f.y),'Состояние флага');
                    if(!visible&&f.x<width-30&&f.x>owl.x){
                        visible=true;draw();
                    }
                    if(miss&&f.passes===1&&!restored){
                        saveAndReturn();restored=true;
                        s=collected.quiz;k=s.sky;
                    }
                    // На втором проходе оставляем сову вдали от исходной высоты флага.
                    owl.y=miss?owl.radius:k.finishFlag.y;owl.vy=0;
                    SkyFlight.advance(k);
                    check(k.elapsed===60&&!s.queue.length&&!s.finishing&&!s.complete&&!s.award,'Изменилось время или открылись ранние итоги');
                }
                check(visible&&k.phase==='down'&&k.finishFlag?.caught&&k.finishFlag.passes===Number(miss),'Нет захвата на ожидаемом проходе');
                check(Math.hypot(k.finishFlag.x-owl.x,k.finishFlag.y-owl.y)<=owl.radius+17,'Финиш без касания');
                check(restored===miss&&rewards()===paid,'Лишняя награда или пропущенное продолжение');
                rows.push({map,questions,miss,frames,passes:k.finishFlag.passes});
            }
            if(map===5){
                for(let i=0;i<180&&s.sky;i++)SkyFlight.transition();
                check(!s.sky&&s.skyDone===(SkyFlight.roadMask()|4)&&s.finishing&&!flightHeld&&!s.queue.length,'Нет перехода к итогам');
            }
            returnToHome();
        }
        check(!BuboStorage.stopped,'Ошибка сохранения');
        return {checks,rows};
    }finally{
        dtMult=step;
        if(gameActive)holdFlight(true);
    }
};
