// Чистый профиль после пропуска урока. await page.evaluate(require('./tests/check-secret-shazam.cjs'))
module.exports=function checkSecretShazam(){
    const check=(v,msg)=>{if(!v)throw Error(msg)};
    check(!gameActive&&!tutorialSession&&pfGet()?.tutorialSkipped,'Нужен новый профиль');
    startOrResumeFlight(selectedTopic());
    handleTap({keyboard:true});
    const s=FlightRing.state(),before=FlightDice.draw,results=[];
    pipes.length=items.length=0;
    dtMult=1;
    function roll(negative,weight){
        const rolls=[.8,negative?0:.999,weight];
        FlightDice.draw=key=>key==='secret'?rolls.shift():before(key);
        const result=handleSecretRoulette(owl.x,owl.y);
        check(!rolls.length,'Изменилось число бросков кубика');
        return result.icon;
    }
    try{
        for(const place of ['map','sky']){
            if(place==='sky'){
                collected.question=collected.points.peak=SkyFlight.goal(1);
                for(let i=0;i<800&&s.sky?.phase!=='ready';i++)SkyFlight.transition();
                check(s.sky?.phase==='ready'&&SkyFlight.tap(),'Нет входа в небо');
            }
            // Кубик в небе не генерируется. Проверяем общий обработчик и в этом состоянии.
            for(const phase of ['intro','active']){
                SHZ.state=phase;
                lives=maxLives;stamina=maxStamina;__lastPick.neg=null;
                for(const weight of [.6,.85,.999])check(roll(false,weight)==='fa-feather-pointed','Лечение при полном здоровье');
                check(roll(true,0)==='fa-heart-crack'&&lives===maxLives-1,'Нет потери жизни');
                check(roll(true,.999)==='fa-feather-pointed'&&stamina===maxStamina-35,'Нет штрафа силы');
                check(roll(false,.999)==='fa-pizza-slice'&&lives===maxLives-.5,'Нет половины жизни');
                check(roll(false,.65)==='fa-heart'&&lives===maxLives,'Нет прибавки жизни');
                check(roll(false,0)==='fa-feather-pointed'&&stamina===maxStamina,'Нет прибавки силы');
                check(!compressionTime&&!shieldTime&&!speedBoostTime&&!slowMotionTime&&SHZ.state===phase,
                    'Конфликт эффектов '+place+'/'+phase);
                results.push(place+'/'+phase);
            }
            shazamReset();
        }
        check(roll(false,.6)==='fa-shield-halved'&&shieldTime>0,'Пропал обычный щит');
        check(roll(false,.99)==='fa-hourglass-half'&&slowMotionTime>0,'Пропало замедление');
        check(roll(true,.73)==='svg-compress'&&compressionTime>0,'Пропало сжатие');
        check(roll(true,.99)==='fa-bolt'&&speedBoostTime>0,'Пропало ускорение');
        return results;
    }finally{FlightDice.draw=before}
};
