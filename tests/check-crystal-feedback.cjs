// Одноразовый профиль после пропуска урока. await page.evaluate(require('./tests/check-crystal-feedback.cjs'))
// Задаём время кадров и записываем команды звука и вибрации. Сила отклика зависит от устройства.
module.exports=async function checkCrystalFeedback(){
    const check=(v,why)=>{if(!v)throw Error(why)};
    check(!gameActive&&!tutorialSession&&pfGet()?.tutorialSkipped&&!goalMotion.matches,'Нужен новый профиль с движением');
    await qzLoadBank();
    chooseCity(0,false,'all');
    topicFlight().goalsSeen=true;
    startOrResumeFlight(selectedTopic());
    handleTap({keyboard:true});
    check(gameActive&&!flightHeld&&!waitingFirstTap,'Не начат полёт');
    const original={raf:requestAnimationFrame,vibrate:Haptics.vibrate,schedule:Haptics.schedule,
        tone:AudioFX.playCrystalChime,now:Object.getOwnPropertyDescriptor(performance,'now')};
    const base=performance.now(),timings=[685,730,765,820,860,890,935];
    let time,draw,calls,guards;
    function frame(ms){
        time=ms;
        const next=draw;
        draw=null;
        if(next)next(base+ms);
    }
    function pickup(){
        time=0;calls={sounds:[],pulses:[]};guards=[];
        const gem={type:'relic0',x:owl.x+12,y:owl.y,baseY:owl.y,radius:20,floatOffset:0};
        const before=relicCount(collected);
        items.push(gem);updateFlightItems(0,0);
        collectFlightExtra(gem);
        check(gem.paidGem&&relicCount(collected)===before+1,'Повторный зачёт кристалла');
        check(draw&&calls.sounds.length===1&&calls.pulses.length===1,'Нет единственного отклика при касании');
        check(calls.sounds[0][0]===-1&&calls.pulses[0][0]===20,'Сигналы подбора');
        return calls;
    }
    function compare(starts,lead=0){
        check(calls.sounds.length===starts.length+1&&calls.pulses.length===starts.length+1,'Число откликов');
        starts.forEach((start,i)=>{
            const [note,audio]=calls.sounds[i+1],[power,at]=calls.pulses[i+1];
            check(note===i&&audio===start&&at===(lead?timings[i]-lead:audio)&&power===6+i,'Осколок '+i+' '+JSON.stringify(calls));
        });
    }
    try{
        Object.defineProperty(performance,'now',{configurable:true,value:()=>base+time});
        requestAnimationFrame=fn=>{
            if(fn.name==='tick'&&String(fn).includes('playCrystalChime')){draw=fn;return 0}
            return original.raf.call(window,fn);
        };
        AudioFX.playCrystalChime=(index=-1,delay=0)=>calls.sounds.push([index,time+Math.round(delay*1000)]);
        Haptics.vibrate=ms=>calls.pulses.push([ms,time]);
        Haptics.schedule=(ms,delay,valid)=>{guards.push(valid);calls.pulses.push([ms,time+delay])};
        const normal=pickup();
        frame(640);compare([]);
        for(let ms=650;ms<960;ms+=10)frame(ms);
        compare(timings.map(t=>Math.ceil(t/10)*10),12);
        frame(1040);
        const skipped=pickup();
        frame(936);compare(timings.map((_,i)=>936+18*i));
        check(guards.every(fn=>fn()),'Прилёты отменены без причины');
        flightHeld=true;
        check(guards.every(fn=>!fn()),'Отложенный отклик на паузе');
        frame(950);flightHeld=false;
        check(!draw&&guards.every(fn=>!fn()),'Отложенный отклик после возврата');
        const paused=pickup();
        flightHeld=true;frame(750);flightHeld=false;compare([]);
        const late=pickup();
        frame(2000);compare([]);
        return {normal,skipped,paused,late};
    }finally{
        flightHeld=false;requestAnimationFrame=original.raf;
        Haptics.vibrate=original.vibrate;
        if(original.schedule)Haptics.schedule=original.schedule;else delete Haptics.schedule;
        AudioFX.playCrystalChime=original.tone;
        if(original.now)Object.defineProperty(performance,'now',original.now);else delete performance.now;
    }
};
