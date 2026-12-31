// Из нового локального профиля после пропуска урока. Пороги подводим вручную,
// но карточки, их оплату и спуски обрабатывает игра.
module.exports=async function checkSkySequence(){
 if(gameActive||tutorialSession||!pfGet()?.tutorialSkipped||PG.xp||FLIGHT_GOAL!==100)throw Error('Нужен новый профиль');
 await qzLoadBank();
 topicFlight().goalsSeen=true;
 startOrResumeFlight(selectedTopic());
 handleTap({keyboard:true});
 const s=FlightRing.state(),ids=new Set(),counts=[];
 dtMult=1;
 for(const leg of [1,2,4,3]){
    collected.question=collected.points.peak=SkyFlight.goal(leg);
    pipes.length=items.length=0;
    for(let i=0;i<800&&s.sky?.phase!=='ready';i++)SkyFlight.transition();
    const k=s.sky;
    if(k?.leg!==leg||!SkyFlight.tap())throw Error('Вход '+leg);
    const costs=leg===3?[24,32,39,46,54]:[30,73,93];
    if(k.limit!==costs.length)throw Error('Лимит '+leg+' '+k.limit);
    for(const [index,cost] of costs.entries()){
        k.elapsed=10+index*10;k.collected=cost;k.total+=cost;k.cool=0;
        SkyFlight.advance(k);
        for(let i=0;i<100&&k.phase==='unlock';i++)SkyFlight.transition();
        if(k.phase!=='question'||s.queue.length!==1||s.queue[0].sky!==leg)throw Error([leg,index,k.phase,s.queue.length]);
        const ev=s.queue[0],q=FlightQuestions.reserve(s,ev);
        if(!q||ids.has(q.id))throw Error('Карточка '+q?.id);
        ids.add(q.id);
        FlightQuestions.show(ev);
        const pick=ev.order.indexOf(q.correct);
        if(!FlightQuestions.decide(s,ev,pick,ev.ready)||!ev.result.ok||
           FlightQuestions.decide(s,ev,pick,ev.ready)||!FlightQuestions.advance(s))throw Error('Зачёт '+leg);
        SkyFlight.afterCard(s);
        if(k.opened!==index+1)throw Error('Счётчик '+leg);
    }
    counts.push(k.opened);
    if(leg!==3){
        k.elapsed=59.995;k.first=k.bonus=1000;
        for(let j=0;j<40&&k.phase==='fly';j++)SkyFlight.advance(k);
        for(let i=0;i<180&&s.sky;i++)SkyFlight.transition();
        if(s.sky||!flightHeld)throw Error(['Спуск',leg,k.phase,k.elapsed,k.t,dtMult,!!s.sky,flightHeld,waitingFirstTap]);
        handleTap({keyboard:true});
    }
 }
 if(s.right!==9||s.blitzRight!==5||ids.size!==14||s.skyDone!==11||s.answers.length!==14)throw Error('Итог');
 const k=s.sky;
 k.elapsed=59.995;k.first=k.bonus=1000;
 for(let j=0;j<40&&!k.finishFlag;j++)SkyFlight.advance(k);
 if(!k.finishFlag||k.finishFlag.caught||s.finishing)throw Error('Флаг после Блица');
 for(let i=0;i<140&&k.phase==='fly';i++){
    owl.y=k.finishFlag.y;owl.vy=0;
    SkyFlight.advance(k);
 }
 if(!k.finishFlag.caught||k.phase!=='down')throw Error('Касание');
 for(let j=0;j<240&&s.sky;j++)SkyFlight.transition();
 if(!s.finishing||s.sky||s.answers.length!==14||s.skyDone!==15)throw Error('Финиш');
 return {counts,coins:s.coins,xp:s.xp,unique:ids.size};
}
