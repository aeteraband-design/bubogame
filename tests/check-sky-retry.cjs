// Из нового локального профиля после пропуска урока. Вызвать через page.evaluate.
// Пропускаем дорогу к облакам. Игра сама проводит удар, поражение и продолжение.
module.exports=async function checkSkyRetry(){
    const check=(v,m)=>{if(!v)throw Error(m)};
    check(!gameActive&&pfGet()?.tutorialSkipped&&!FlightAttempts.occupied().length,'Нужен новый профиль');
    await qzLoadBank();
    const results=[];
    route.unlocked=5;
    const frame=dtMult;
    try{
        for(let map=0;map<6;map++){
            const leg=[1,3,2,3,4,2][map];
            attempts=3;
            chooseCity(map,false,'all');
            topicFlight().goalsSeen=true;
            startOrResumeFlight(selectedTopic());
            handleTap({keyboard:true});
            const s=FlightRing.state();
            check(gameActive&&FlightAttempts.held(collected),'Старт на карте '+map);
            collected.question=collected.points.peak=SkyFlight.goal(leg);
            delete s.sky;
            s.skyDone = leg===3 ? SkyFlight.roadMask() : leg===4 ? 3 : leg-1;
            pipes.length=items.length=0;dtMult=1;
            for(let i=0;i<800&&s.sky?.phase!=='ready';i++)SkyFlight.transition();
            check(s.sky?.leg===leg && s.sky.phase==='ready'&&SkyFlight.tap(),'Подъём '+leg);
            const k=s.sky;
            Object.assign(k,{elapsed:10,bonus:1000,first:1000,collected:3,total:3,pickedCoins:8});
            const light=map===0||map===2||map===3;
            const hit=()=>{
                k.crossing={next:k.elapsed,count:0,damage:0};
                shieldTime=invulnerableTime=0;
                FlightQuiz.restoreProtection(0);
                SkyFlight.advance(k);
                check(!!k.crossing.bird,'Пропущена встреча '+map);
                for(let i=0;gameActive&&i<160&&k.crossing.bird;i++){
                    owl.y=k.crossing.bird.y;
                    SkyFlight.advance(k);
                }
            };
            lives=light?1:1.5;
            hit();
            check(lives===.5&&gameActive&&lives>0,'Половина сердца');
            owl.update();draw();
            items.push({type:'heart',x:owl.x,y:owl.y,baseY:owl.y,sky:true,radius:26,floatOffset:0});
            updateFlightItems(0,0);
            check(lives===1.5&&items.at(-1)?.healedLastHalf,'Восстановление сердца');
            items.length=0;
            const balance=coinsGet(),before=attempts,questions=s.asked,uid=s.uid;
            const goal=collected.question;
            lives=light?.5:1;
            hit();
            const t=k.elapsed;
            check(!gameActive&&attempts===before-1&&!FlightAttempts.held(collected),'Неверный расход попытки');
            check(!s.finishing&&!s.complete&&!s.award&&s.sky?.retry&&s.sky.crossing.damage===(light?.5:1),'Ложный финиш или потеря подъёма');
            check(document.getElementById('skyPanel').hidden,'Не скрыли панель');
            handleRunFailure('Повтор');
            check(attempts===before-1,'Двойной расход');
            returnToHome();
            startOrResumeFlight(selectedTopic());
            check(waitingFirstTap&&FlightWorld.waiting&&!FlightQuiz.frozen,'Нет предпросмотра '+map);
            handleTap({keyboard:true});
            const next=SkyFlight.current();
            check(gameActive&&lives>0&&FlightAttempts.held(collected)&&attempts===before-1,'Не зарезервирована новая попытка');
            check(next&&next.leg===leg&&next.elapsed===t&&next.collected===3&&
                next.pickedCoins===8&&!next.retry&&!next.crossing.bird,'Чужой участок или сброс времени '+map);
            check(collected.quiz.uid===uid&&collected.quiz.asked===questions&&collected.question===goal&&
                coinsGet()===balance&&!hasWonGame&&!pipes.length,'Награды повторились или выход на землю');
            dtMult=1;
            owl.y=4;owl.vy=-4;
            SkyFlight.advance(next);
            check(owl.y===owl.radius&&owl.vy>0,'Отскок от верха');
            owl.y=height;owl.vy=14;
            SkyFlight.advance(next);
            check(owl.y<height-35&&owl.vy<=-5.7,'Отскок от облаков');
            results.push({map,leg,attempts,time:t});
            returnToHome();FlightAttempts.release(collected);resetTopicRun(collected);
        }
        const layouts=[];
        for(const leg of [...SkyFlight.legs(),3]){
            const seen=new Set();
            for(let seed=0;seed<1000;seed++){
                const k={leg,coinSeed:seed*702371};
                const plan=SkyFlight.coinPlan(k);
                check(plan.filter(Boolean).length===[19,13,12,12][leg-1]&&
                    plan.reduce((a,b)=>a+b.coins,0)===[35,37,68,52][leg-1],'Не сошлась сумма');
                let last=-1;
                plan.forEach((v,i)=>{check(i-last<=(leg===3||leg===4?3:2),'Пустой участок');last=i});
                const id=JSON.stringify(plan);
                check(id===JSON.stringify(SkyFlight.coinPlan({...k})),'Изменилось при повторном входе');
                seen.add(id);
            }
            check(seen.size>900,'Слишком мало раскладок');layouts.push(seen.size);
        }
        return {results,layouts};
    }finally{dtMult=frame}
};