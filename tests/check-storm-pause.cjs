// Одноразовый локальный профиль после пропуска урока. Через page.evaluate.
// Проверяем часы погоды при перерисовке, повторном сохранении и возврате из неба.
module.exports=function checkStormPause(){
    if(!['localhost','127.0.0.1'].includes(location.hostname)||gameActive||!pfGet()?.tutorialSkipped||
        PG.xp||FlightAttempts.occupied().length)throw Error('Нужен новый локальный профиль');
    chooseCity(0,false,'all');
    topicFlight().goalsSeen=true;
    startOrResumeFlight(selectedTopic());
    handleTap({keyboard:true});
    const s=FlightRing.state(),rows=[];
    const clock=Object.getOwnPropertyDescriptor(performance,'now');
    let now=performance.now();
    function setup(){
        WX.on=true;WX.left=120;WX.peak=stormIntensity=stormCover=STORM.wet=STORM.fade=1;
        STORM.flashT0=now-110;STORM.flash=.55;STORM.nextAt=now+700;
        drunkTime=455;shieldTime=300;speedBoostTime=240;
    }
    function check(phase){
        const values=[Math.round(now-STORM.flashT0),Math.round(STORM.nextAt-now),WX.left,drunkTime,shieldTime,speedBoostTime];
        if(JSON.stringify(values)!=='[110,700,120,455,300,240]')throw Error(phase+' '+values);
        rows.push({phase,values});
    }
    Object.defineProperty(performance,'now',{configurable:true,value:()=>now});
    try{
        setup();
        holdFlight(true);now+=2000;dtMult=0;draw();
        FlightWorld.capture();
        holdFlight(false);check('Поворот на паузе');
        now+=3000;
        AudioFX._lastSpeedState='normal';
        FlightWorld.restore();check('Продолжение');
        if(AudioFX._lastSpeedState!=='boost')throw Error('Звук разгона');
        dtMult=1;items.length=pipes.length=0;
        collected.question=collected.points.peak=SkyFlight.goal(1);
        for(let i=0;i<800&&s.sky?.phase!=='ready';i++)SkyFlight.transition();
        const k=s.sky;
        if(k.phase!=='ready'||!SkyFlight.tap())throw Error('Нет входа в небо');
        setup();draw();
        now+=8000;holdFlight(true);now+=6000;StorageManager.saveLocal();holdFlight(false);
        // Вопрос уже сдвигает часы. Время над облаками не должно учитываться дважды.
        const suspended=now;now+=15000;FlightWorld.shift(suspended);
        now+=7000;FlightWorld.capture();now+=3000;FlightWorld.restore();draw();
        now+=12000;
        Object.assign(k,{phase:'down',t:2.1,initX:.4,initY:.5,initWing:0,initTilt:0,glide:0});
        draw();check('Спуск');
        return rows;
    }finally{
        if(clock)Object.defineProperty(performance,'now',clock);
        else delete performance.now;
    }
};
