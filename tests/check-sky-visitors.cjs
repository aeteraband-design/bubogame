// Из меню одноразового профиля после пропуска урока и закрытия подсказки.
// await page.evaluate(require('./tests/check-sky-visitors.cjs'))
// Задаём состояния неба и ведём сову к встрече или мимо. Появление, движение,
// защита, столкновение, пауза и разбор работают через функции игры.
module.exports=async function checkSkyVisitors(){
    let checks=0,scene='';
    const check=(ok,why)=>{if(!ok)throw Error(scene+' / '+why);checks++};
    check(!gameActive&&!tutorialSession&&pfGet()?.tutorialSkipped&&!PG.xp&&
        !FlightAttempts.occupied().length&&FLIGHT_GOAL===100,'Нужен новый профиль');
    await qzLoadBank();
    const step=dtMult,rows=[],losses=[.5,1,.5,.5,1,1];
    const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
    const sky=()=>collected.quiz.sky;
    function reset(source,immediate=true){
        SkyFlight.hide();
        const s=collected.quiz=structuredClone(source),k=s.sky;
        items.length=pipes.length=particles.length=0;
        delete collected.rest;
        shazamReset();
        FlightQuiz.restoreProtection(0);
        speedBoostTime=shieldTime=invulnerableTime=0;
        lives=3;gameSpeedFactor=1;dtMult=2;
        // Изолируем столкновения от лечения и сбора. Прохождение последних
        // знаков моделируем отдельно ниже через остаток до карточки.
        Object.assign(k,{bonus:1000,first:1000,elapsed:immediate?10:0});
        if(immediate)k.crossing={next:10,count:0,damage:0};
        owl.x=getOwlStartX();owl.y=0;owl.vy=0;
        return k;
    }
    function advance(k,hit=false){
        const b=k.crossing?.bird;
        owl.y=hit&&b?b.y:0;
        SkyFlight.advance(k);
    }
    function pass(k,hit=true,kind=hit?'hit':'miss'){
        const sounds=[],original={},large=k.crossing.bird.kind==='gull'||losses[route.current]===1;
        for(const name of ['playHit','playShieldBump','playSkyScatter']){
            original[name]=AudioFX[name];
            AudioFX[name]=(...args)=>{sounds.push([name,...args]);original[name].apply(AudioFX,args)};
        }
        try{
            for(let i=0;i<140&&k.crossing.bird;i++)advance(k,hit);
        }finally{Object.assign(AudioFX,original)}
        check(!k.crossing.bird,'Гость остался на экране');
        const expected=[];
        if(kind==='hit')expected.push(['playHit']);
        if(kind==='shield')expected.push(['playShieldBump']);
        if(kind!=='miss')expected.push(['playSkyScatter',route.current===1,large]);
        check(JSON.stringify(sounds)===JSON.stringify(expected),'Звук '+kind+' '+JSON.stringify(sounds));
    }
    function scheduled(k){
        for(let i=0;i<400&&!k.crossing?.bird;i++)advance(k);
        check(!!k.crossing.bird,'Нет очередной встречи');
    }
    try{
        attempts=6;route.unlocked=5;
        for(let map=0;map<6;map++){
            const topic=CITIES[map].topics[0],loss=losses[map];
            scene=map+' / старт';
            chooseCity(map,false,topic);
            topicFlight().goalsSeen=true;
            startOrResumeFlight(selectedTopic());
            handleTap({keyboard:true});
            check(gameActive&&route.current===map,'Не начат полёт');
            for(const leg of [...SkyFlight.legs(),3]){
                scene=map+' / небо '+leg;
                dtMult=1;
                const s=FlightRing.state();
                delete s.sky;
                s.skyDone = leg===3 ? SkyFlight.roadMask() : leg===4 ? 3 : leg-1;
                pipes.length=items.length=0;
                collected.question=collected.points.peak=SkyFlight.goal(leg);
                for(let i=0;i<800&&s.sky?.phase!=='ready';i++)SkyFlight.transition();
                check(s.sky?.leg===leg && s.sky.phase==='ready'&&SkyFlight.tap(),'Вход в небо');
                FlightDice.init(s,521+map*3+leg);
                const base=structuredClone(s),cost=leg===3?24:30;
                let k=reset(base,false);
                const times=[];
                for(let i=0;i<3;i++){
                    scheduled(k);
                    const m=k.crossing.bird,when=m.start+m.lead;
                    const gap=when-(times.at(-1)||0);
                    check(gap>=7-1e-6&&gap<=10+(i?1:2)*dtMult/60+1e-6,'Интервал '+gap);
                    check(m.lead>=1.14&&m.lead<=2.25&&Number.isFinite(m.y),'Подлёт');
                    times.push(when);
                    if(!i){
                        for(let t=0;t<12;t++)advance(k);
                        draw();
                        const before=JSON.stringify([k,collected.quiz.streams,lives]);
                        holdFlight(true);
                        if(map===0&&leg===1){await frame();await frame()}
                        FlightWorld.capture();
                        collected.rest=JSON.parse(JSON.stringify(collected.rest));
                        check(flightHeld&&FlightWorld.restore(),'Остановка и возврат');
                        check(before===JSON.stringify([sky(),collected.quiz.streams,lives]),'Пауза изменила полёт');
                        holdFlight(false);dtMult=2;
                    }
                    pass(k,false);
                }
                k.elapsed=50;k.crossing.next=50;advance(k);
                check(k.crossing.count===3&&!k.crossing.bird&&k.crossing.damage===0&&lives===3,
                    'Лимит трёх встреч или урон при уклонении');
                if(map===0||map===2){
                    const trial=reset(base);
                    scheduled(trial);pass(trial,false);scheduled(trial);
                    check(trial.crossing.bird.kind==='gull','Нет крупной чайки');
                    pass(trial);check(lives===2&&trial.crossing.damage===1,'Чайка должна снять одну жизнь');
                    k=reset(base);k.crossing.count=2;scheduled(k);
                    check(k.crossing.bird.kind==='tern','Нет крачки');
                    pass(k);check(lives===2.5&&k.crossing.damage===.5,'Урон крачки');
                }
                k=reset(base);
                for(let i=0;i<1/loss;i++){
                    invulnerableTime=0;
                    scheduled(k);
                    const count=particles.length;
                    pass(k);
                    check(lives===3-loss*(i+1)&&invulnerableTime>0,'Неверный урон');
                    check(particles.slice(count).some(p=>map===1?p.kind==='glass':p.isFeather),'Нет искр или перьев');
                }
                invulnerableTime=0;k.crossing.next=k.elapsed;advance(k);
                check(!k.crossing.bird&&k.crossing.damage===1,'Лимит урона в одно сердце');
                k=reset(base);lives=loss;advance(k);
                check(!!k.crossing.bird&&k.crossing.count===1,'Нет встречи на последней жизни');
                k=reset(base);advance(k);lives=loss;advance(k,false);
                check(k.crossing.bird&&k.crossing.bird.avoid==null,'Встреча отменена при потере здоровья');
                pass(k,false);check(lives===loss&&k.crossing.damage===0,'Урон при уклонении на последней жизни');
                for(const protection of ['щит','неуязвимость','разбор','ШАЗАМ']){
                    k=reset(base);
                    advance(k);
                    check(!!k.crossing.bird,'Нет встречи перед защитой');
                    if(protection==='щит')shieldTime=600;
                    if(protection==='неуязвимость')invulnerableTime=600;
                    if(protection==='разбор')FlightQuiz.restoreProtection(120);
                    if(protection==='ШАЗАМ'){shazamStart();SHZ.t=SHZ.INTRO;shazamUpdate();SHZ.left=720}
                    pass(k,true,protection==='щит'?'shield':'guarded');
                    check(lives===3&&k.crossing.damage===0,'Не сработала защита '+protection);
                }
                for(const mode of ['близко','ускорение','конец','лимит','заряд','неуязвимость','разбор','ШАЗАМ']){
                    k=reset(base);
                    if(mode==='близко')k.collected=cost-10;
                    if(mode==='ускорение'){gameSpeedFactor=1.5;k.collected=cost-17}
                    if(mode==='конец')k.elapsed=56;
                    if(mode==='лимит')k.opened=k.limit;
                    if(mode==='заряд')k.chargedAt=k.elapsed;
                    if(mode==='неуязвимость')invulnerableTime=60;
                    if(mode==='разбор')FlightQuiz.restoreProtection(60);
                    if(mode==='ШАЗАМ'){shazamStart();SHZ.t=SHZ.INTRO;shazamUpdate();SHZ.left=720}
                    advance(k);
                    check(!k.crossing.bird&&k.crossing.count===0,'Не пропущен слот '+mode);
                }
                k=reset(base);advance(k);k.collected=cost-4;advance(k,true);
                check(k.crossing.bird?.avoid!=null,'Нет ухода перед вопросом');
                pass(k,true,'miss');check(lives===3,'Урон перед вопросом');
                k.crossing.next=k.elapsed;
                k.collected=cost;advance(k);
                check(!k.crossing.bird&&k.phase==='unlock','Встреча перед карточкой');
                for(let i=0;i<60&&k.phase==='unlock';i++)SkyFlight.transition();
                const q=collected.quiz;
                check(k.phase==='question'&&q.queue.length===1,'Открытие карточки');
                q.queue.length=0;if(leg===3)q.blitzAsked=1;
                const at=k.elapsed;
                SkyFlight.afterCard(q);
                check(!k.crossing.bird&&k.crossing.next>=at+1.5,'Встреча при выходе из разбора');
                if(k.opened<k.limit){
                    scheduled(k);
                    const b=k.crossing.bird;
                    check(b.start+b.lead>=at+1.5,'Пересечение сразу после разбора');
                }
                rows.push({map,leg,loss,times:times.map(t=>+t.toFixed(3))});
                collected.quiz=base;
                FlightQuiz.restoreProtection(0);
            }
            returnToHome();
        }
        return {checks,rows};
    }finally{
        dtMult=step;
        if(gameActive)holdFlight(true);
    }
};
