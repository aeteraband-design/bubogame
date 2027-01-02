// Изолированный профиль после пропуска урока. await page.evaluate(require('./tests/check-sky-shield.cjs'))
module.exports=async function checkSkyShield(){
    const check=(v,m)=>{if(!v)throw Error(m)};
    check(!gameActive&&!tutorialSession&&pfGet()?.tutorialSkipped&&!PG.xp&&!FlightAttempts.occupied().length,'Нужен новый профиль');
    await qzLoadBank();
    startOrResumeFlight(selectedTopic());
    handleTap({keyboard:true});
    const oldStep=dtMult,art=SkyArt.draw;
    const signs=()=>particles.filter(p=>p.rebound?.type==='skySign');
    function visible(k){
        const row=[];
        SkyArt.draw=(g,s,b,each)=>each(s,(i,x,y)=>row.push({i,x,y}),true);
        try{SkyFlight.draw(ctx,k)}finally{SkyArt.draw=art}
        return row;
    }
    try{
        dtMult=1;
        startBadShield();
        pipes.length=items.length=0;
        collected.question=collected.points.peak=SkyFlight.goal(1);
        for(let i=0;i<800&&SkyFlight.current()?.phase!=='ready';i++)SkyFlight.transition();
        const k=SkyFlight.current();
        check(k?.phase==='ready'&&SkyFlight.tap()&&badShieldTime>0,'Нет щита после подъёма');
        k.elapsed=2;k.bonus=1000;shieldAppearAnim=0;
        owl.x=getOwlStartX();owl.vy=0;
        const total=k.total,charged=k.collected;
        // Пропущенный знак ещё виден позади совы. Задеваем его краем щита сверху.
        k.first=1;k.missedMarks=[0];k.distance=206+30;
        const first=visible(k).find(p=>p.i===0);
        owl.y=first.y+28;
        SkyFlight.advance(k);
        const pt=signs().find(p=>p.rebound.index===0);
        check(pt&&!visible(k).some(p=>p.i===0),'Видимый знак прошёл сквозь задний край щита');
        check(k.total===total&&k.collected===charged,'Ложный зачёт при отскоке');
        // Повторные удары одного и того же знака не создают копии и не начисляют очки.
        for(const dt of [.5,1,2.4]){
            Object.assign(pt,{x:owl.x+34,y:owl.y,vx:-4,vy:0});
            dtMult=dt;
            advanceFlightParticles();
            SkyFlight.advance(k);
            check(pt.vx>0&&signs().filter(p=>p.rebound.index===0).length===1&&k.total===total,'Повторный контакт '+dt);
        }
        endBadShield();
        Object.assign(pt,{x:owl.x,y:owl.y});
        dtMult=1;
        SkyFlight.advance(k);SkyFlight.advance(k);
        check(!particles.includes(pt)&&k.total===total+1&&k.collected===charged+1,'Нужен один зачёт');
        // Форсируем остаток перенесённого щита на финише Блица.
        k.leg=3;k.finishFlag={x:width+30,y:owl.y,progress:.99,passes:1,caught:false};
        shieldTime=badShieldTime=60;
        SkyFlight.advance(k);
        check(k.finishFlag.caught&&k.phase==='down','Щит отбил флажок');
        return {total:k.total,repeated:3,flag:k.finishFlag.caught};
    }finally{dtMult=oldStep;SkyArt.draw=art}
};
