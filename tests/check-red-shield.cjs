// На чистом профиле после пропуска урока и закрытия подсказки.
// await page.evaluate(require('./tests/check-red-shield.cjs'))
// Задаём координаты и три исхода рулетки. Подбор, отскок, таймер,
// запись паузы и вход в небо проходят через настоящие функции игры.
module.exports=async function checkRedShield(){
    let checks=0;
    const check=(ok,why)=>{if(!ok)throw Error(why);checks++};
    check(!gameActive&&!tutorialSession&&pfGet()?.tutorialSkipped&&!PG.xp&&
        !FlightAttempts.occupied().length&&FLIGHT_GOAL===100,'Нужен новый профиль');
    await qzLoadBank();
    chooseCity(0,false,'all');
    topicFlight().goalsSeen=true;
    startOrResumeFlight(selectedTopic());
    handleTap({keyboard:true});
    check(gameActive&&!flightHeld&&!waitingFirstTap,'Не начат полёт');
    const oldStep=dtMult;
    function center(){
        owl.x=getOwlStartX();owl.y=height*.5;owl.vy=0;
    }
    function pickup(type,extra={}){
        const it={type,x:owl.x+12,y:owl.y,baseY:owl.y,radius:20,floatOffset:0,...extra};
        items.push(it);
        updateFlightItems(0,0);
        return it;
    }
    function forcePenalty(run){
        const previous=FlightDice.draw,rolls=[.9,0,.99];
        try{
            FlightDice.draw=key=>key==='secret'&&rolls.length?rolls.shift():previous(key);
            const result=run();
            check(!rolls.length,'Кубик не разыгран');
            return result;
        }finally{FlightDice.draw=previous}
    }
    function checkActivation(activate){
        const before=[lives,stamina,coinsGet(),PG.xp].join();
        const calls=[],restore=[];
        try{
            for(const [owner,key] of [[AudioFX,'playShieldCollect'],[AudioFX,'playHit'],[Haptics,'hit'],[Haptics,'powerup']]){
                const fn=owner[key];
                owner[key]=function(...args){calls.push([key,...args]);return fn.apply(this,args)};
                restore.push(()=>owner[key]=fn);
            }
            activate();
            check(before===[lives,stamina,coinsGet(),PG.xp].join(),'Щит изменил ресурсы');
            check(JSON.stringify(calls)===JSON.stringify([['playShieldCollect',true],['powerup']]),'Отклик щита: '+JSON.stringify(calls));
        }finally{restore.forEach(fn=>fn())}
    }
    function cube(){
        const it=forcePenalty(()=>pickup('secret'));
        check(it.collected&&it.isCollecting,'Кубик не подобран');
        items.length=0;
    }
    function bar(){
        updateBuffHUD();
        return document.querySelector('#buffBar [data-key="badShield"]:not([data-leaving])');
    }
    function rewardState(){
        return JSON.stringify([lives,stamina,coinsGet(),PG.xp,PS.q,collected.question,collected.points.peak,
            collected.quiz.asked,collected.quiz.queue.length,GemBook.data(),pfAwards.record(),
            BuboStorage.getItem('bubo_medals_v2'),__lastPick.neg]);
    }
    const kinds=['question','coin','secret','heart','stamina','shield','pizza','drink',
        'infinite','speedup','slowmo','compress','relic0','wardrobeFind','drone'];
    try{
        clearAllBuffs();
        pipes.length=items.length=0;pipeDistanceTracker=-50000;
        dtMult=1;center();lives=2;stamina=60;invulnerableTime=0;
        const s=FlightRing.state();
        const q0=collected.question;
        collected.question=15;
        check(!routeShieldDue(),'Резервный щит слишком рано');
        for(let i=1;i<=4;i++){
            const pipe={x:width+90,width:74,top:height*.25,gap:180};
            spawnPipeItem(pipe,'shield');
            const it=pipe.pickup;
            check(it.type===(i===4?'badShield':'shield'),'Порядок щитов '+i);
            if(i<4){
                it.x=width-45;
                updateFlightItems(0,0);updateFlightItems(0,0);
                check(s.greenShieldsSeen===i,'Считаем только видимые, один раз');
            }
            items.length=0;
        }
        delete s.greenShieldsSeen;
        for(const [i,n] of [16,40,65].entries()){
            collected.question=n;
            resetPickupHistory();
            spawnPipe();
            const green=pipes.at(-1).pickup;
            check(green?.type==='shield','Пропущен зелёный щит '+i);
            check(!routeShieldDue(),'Повтор до появления на экране');
            green.x=width-45;
            updateFlightItems(0,0);
            check(s.greenShieldsSeen===i+1,'Не учтён зелёный щит '+i);
            items.length=pipes.length=0;
        }
        collected.question=85;
        resetPickupHistory();
        stamina=10;
        check(!routeShieldDue(),'Нет места для срочной помощи');
        stamina=60;
        shieldTime=120;
        check(!routeShieldDue(),'Слишком близко к обычному щиту');
        shieldTime=0;
        s.lastBadShield=s.seconds;
        check(!routeShieldDue(),'Появление сразу после кубика');
        s.seconds+=21;
        spawnPipe();
        const red=pipes.at(-1).pickup;
        check(red?.type==='badShield'&&!routeShieldDue(),'Нет отдельного щита или запланирован дубль');
        check(s.routeShieldAt==null,'Засчитали невидимый щит');
        FlightWorld.capture();
        collected.rest=JSON.parse(JSON.stringify(collected.rest));
        pipes.length=items.length=0;
        check(FlightWorld.restore()&&pipes.at(-1).pickup===items.at(-1),'Потерян отдельный щит при восстановлении');
        delete collected.rest;
        const icon=items.at(-1);
        icon.x=owl.x;icon.y=icon.baseY=owl.y;
        checkActivation(()=>updateFlightItems(0,0));
        check(buffKeyForLabel(icon.pendingFX?.text)==='badShield','Нет подсказки для таймера');
        check(icon.collected&&badShieldTime===600&&shieldTime===600,'Нет эффекта отдельного щита');
        items.length=pipes.length=0;
        check(s.routeShieldAt===s.seconds&&!routeShieldDue(),'Второй щит на том же маршруте');
        endBadShield();shieldTime=120;
        check(!pickup('badShield').collected&&shieldTime===120&&!badShieldTime,'Красный щит заменил защиту');
        items.length=0;shieldTime=0;
        collected.question=q0;
        s.seconds+=21;
        checkActivation(cube);
        check(shieldTime===600&&badShieldTime===600&&__lastPick.neg==='badShield','Ожидался красный щит на 10 секунд');
        check(/Плохой\s+щит/i.test(bar()?.textContent)&&bar()?.querySelector('.bt-t')?.dataset.v==='10','Нет красного щита на панели');
        // Подсчитываем и сами обращения к обработчикам, даже если на сегодня
        // выпало другое задание или до награды не хватает нескольких подборов.
        const before=rewardState(),events=[],restore=[];
        try{
            for(const [owner,names] of [[pfAwards,['event','update']],[medals,['meal','add','crystal','question']],
                [FlightRing,['pickup']],[StarBook,['collect']]]){
                for(const name of names){
                    const original=owner[name];
                    owner[name]=(...args)=>{events.push(name);return original(...args)};
                    restore.push(()=>{owner[name]=original});
                }
            }
            for(const type of kinds){
                const it=pickup(type,type==='wardrobeFind'?{findTopic:'all'}:{});
                const trail=particles.filter(p=>p.kind==='ricochet'&&p.token.type===type);
                check(!it.collected&&!it.isCollecting&&!items.includes(it),'Подбор вместо отбоя '+type);
                check(trail.length===1&&trail[0].vx>0&&Number.isFinite(trail[0].vy),'Нет отскока '+type);
                if(type==='question')check(!it.missed,'Рано считать отскок промахом');
            }
            check(!events.length,'События от отбитых предметов '+events.join());
            check(before===rewardState()&&badShieldTime===600,'Отбитые предметы изменили награды или полёт');
        }finally{for(const restoreMethod of restore)restoreMethod()}
        const sign=particles.find(p=>p.rebound?.type==='question'),n=collected.question;
        sign.age=12;sign.x=owl.x;sign.y=owl.y;
        updateFlightItems(0,0);
        check(collected.question===n&&particles.includes(sign),'Повторное касание пробило красный щит');
        const deflections=particles.filter(p=>p.rebound);
        // Возвращаем каждый предмет с разных сторон при 30, 60 и 120 Гц.
        for(const pt of deflections)for(const dt of [.5,1,2])for(const side of [-1,1]){
            const reach=Math.max(skPickupRadius(pt.rebound),owlShieldRadius()*owlBodyScale()+pt.token.radius);
            Object.assign(pt,{x:owl.x+side*(reach+.2),y:owl.y,vx:-4*side,vy:0});
            const spin=pt.spin;
            check(advanceRicochet(pt,dt,0,0)&&pt.vx*side>0&&pt.spin===-spin&&
                !catchBounce(pt)&&!pt.rebound.collected,'Повторный удар '+pt.token.type+' / '+dt);
        }
        // Предмет с почти погашенной скоростью не лежит на краю щита.
        Object.assign(sign,{x:owl.x,y:owl.y-pickupShieldRadius(sign.rebound),vx:0,vy:0});
        check(advanceRicochet(sign,1,0,0)&&sign.vy< -1.99,'Значок прилип к щиту');
        check(rewardState()===before,'За отскок начислена награда');
        particles.length=0;particles.push(sign);
        endBadShield();
        Object.assign(sign,{x:owl.x,y:owl.y});
        updateFlightItems(0,0);updateFlightItems(0,0);
        check(collected.question===n+1&&!particles.includes(sign),'Повторный подбор ровно один раз');
        particles.length=items.length=0;
        badShieldTime=shieldTime=600;
        // Подводим сову к верхнему краю настоящего проёма.
        const p={x:owl.x-43,width:86,top:owl.y+2,gap:200,bottom:height-owl.y-202,artVariant:0};
        pipes.push(p);update();
        check(p.touched&&owl.vy>0&&lives===2&&invulnerableTime===0,'Щит не отразил сову от трубы');
        check(shieldTime===599&&badShieldTime===599,'Длительность изменилась от удара');
        draw();
        pipes.length=0;
        holdFlight(true);
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        check(flightHeld&&badShieldTime===599,'Таймер идёт на паузе');
        FlightWorld.capture();
        collected.rest=JSON.parse(JSON.stringify(collected.rest));
        endBadShield();
        check(FlightWorld.restore()&&badShieldTime===599&&shieldTime===599,'Щит не вернулся из сохранения');
        delete collected.rest;
        holdFlight(false);
        dtMult=2;
        for(let i=0;i<299;i++){center();update()}
        check(badShieldTime===1&&shieldTime===1&&gameActive,'Щит закончился раньше 10 секунд');
        const playEnd=AudioFX.playShieldEnd,pops=[];
        AudioFX.playShieldEnd=red=>pops.push(red);
        try{
            dtMult=1;center();update();
            check(!badShieldTime&&!shieldTime&&!bar(),'Щит остался на 601-м кадре');
            advanceShield(1);
            check(pops.length===1&&pops[0]===true,'Нужен один хлопок красного щита');
            shieldTime=1.5;
            advanceShield(2);
            advanceShield(1);
            check(pops.length===2&&pops[1]===false,'Нужен один хлопок обычного щита');
            shieldTime=badShieldTime=60;
            endBadShield();advanceShield(1);
            check(pops.length===2,'Отмена щита вызвала хлопок');
        }finally{AudioFX.playShieldEnd=playEnd}
        const q=collected.question;
        check(pickup('question').collected&&collected.question===q+1,'Значок темы после окончания щита');
        items.length=0;
        cube();
        check(!badShieldTime&&__lastPick.neg!=='badShield','Два одинаковых штрафа подряд');
        clearAllBuffs();__lastPick.neg=null;
        shieldTime=120;cube();
        check(shieldTime===120&&!badShieldTime,'Кубик заменил обычный щит');
        clearAllBuffs();__lastPick.neg=null;
        cube();
        check(badShieldTime===600,'Нет щита перед подъёмом');
        collected.question=collected.points.peak=SkyFlight.goal(1);
        for(let i=0;i<800&&!SkyFlight.current();i++)SkyFlight.transition();
        check(SkyFlight.current()?.leg===1&&badShieldTime===600&&shieldTime===600,'На подъёме потеряно время щита');
        const sky=SkyFlight.current();
        for(let i=0;i<800&&sky.phase!=='ready';i++)SkyFlight.transition();
        check(sky.phase==='ready'&&SkyFlight.tap(),'Старт в небе');
        sky.elapsed=2;sky.distance=192;
        const art=SkyArt.draw;
        let first;
        try{
            SkyArt.draw=(g,k,b,each)=>each(k,(i,x,y)=>{first??={i,x,y}});
            SkyFlight.draw(ctx,sky);
        }finally{SkyArt.draw=art}
        check(!!first,'Нет видимого знака');
        center();owl.y=first.y;
        const total=sky.total;
        SkyFlight.advance(sky);
        const mark=particles.find(p=>p.rebound?.type==='skySign');
        check(mark&&sky.total===total&&sky.first>first.i,'Нет отбоя в небе');
        draw();
        Object.assign(mark,{x:owl.x,y:owl.y,age:12});
        SkyFlight.advance(sky);
        check(particles.includes(mark)&&sky.total===total,'Щит пропустил отбитый знак в небе');
        endBadShield();
        Object.assign(mark,{x:owl.x,y:owl.y});
        SkyFlight.advance(sky);SkyFlight.advance(sky);
        check(!particles.includes(mark)&&sky.total===total+1,'Повторный подбор знака в небе');
        endBadShield();__lastPick.neg=null;
        forcePenalty(()=>handleSecretRoulette(owl.x,owl.y));
        check(!badShieldTime,'Красный щит выпал в небе');
        return {checks,types:kinds,seconds:10};
    }finally{
        dtMult=oldStep;
        returnToHome();
    }
};
