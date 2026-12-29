// Одноразовый профиль после пропуска урока. Выполнять через page.evaluate.
module.exports=async function checkReboundPause(){
    await qzLoadBank();
    const check=(v,why)=>{if(!v)throw Error(why)};
    check(!gameActive&&!FlightAttempts.occupied().length&&pfGet()?.tutorialSkipped&&!PG.xp,'Нужен новый профиль');
    topicFlight().goalsSeen=true;
    startOrResumeFlight(selectedTopic());
    handleTap({keyboard:true});
    const q=FlightRing.state();
    const bounced=()=>particles.filter(p=>p.rebound);
    dtMult=1;
    for(const sky of [false,true]){
        pipes.length=items.length=particles.length=0;
        if(sky){
            q.skyDone=0;
            collected.question=collected.points.peak=SkyFlight.goal(1);
            for(let i=0;i<800&&q.sky?.phase!=='ready';i++)SkyFlight.transition();
            check(q.sky?.phase==='ready'&&SkyFlight.tap(),'Нет входа в небо');
        }
        const t={type:sky?'skySign':'question',x:owl.x+12,y:owl.y,baseY:owl.y,radius:20,floatOffset:0};
        if(sky)Object.assign(t,{sky:true,leg:q.sky.leg,index:q.sky.first++});
        shieldTime=badShieldTime=400;
        check(deflectPickup(t,2.4),'Нет отскока');
        const pt=bounced()[0],score=sky?q.sky.total:collected.question;
        holdFlight(true);returnToHome();
        collected.rest=JSON.parse(JSON.stringify(collected.rest));
        startOrResumeFlight(selectedTopic());
        check(bounced().length===1,'После паузы пропал отбитый значок '+t.type);
        const b=bounced()[0];
        check(b.x===pt.x&&b.y===pt.y&&b.vx===pt.vx&&b.vy===pt.vy&&b.rebound.type===t.type,'Смещение при возврате');
        handleTap({keyboard:true});
        Object.assign(b,{x:owl.x,y:owl.y,age:12});
        sky?SkyFlight.advance(q.sky):updateFlightItems(0,0);
        check(badShieldTime>0&&bounced().includes(b)&&(sky?q.sky.total:collected.question)===score,'Подбор при активном щите после паузы');
        endBadShield();
        Object.assign(b,{x:owl.x,y:owl.y});
        for(let i=0;i<2;i++)sky?SkyFlight.advance(q.sky):updateFlightItems(0,0);
        check((sky?q.sky.total:collected.question)===score+1&&!bounced().includes(b),'Зачёт после паузы '+t.type);
    }
    return true;
};
