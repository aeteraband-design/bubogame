// Одноразовый профиль после пропуска обучения. Выдача ключа на границе и повторный показ.
module.exports=async function checkProgressFeedback(){
    const out=[],calls=[],audio=AudioFX.playProgressReward;
    const saved=Object.getOwnPropertyDescriptor(navigator,'vibrate');
    const check=(v,m)=>{if(!v)throw Error(m+' '+JSON.stringify([out,calls]))};
    await qzLoadBank();
    topicFlight().goalsSeen=true;
    startOrResumeFlight(selectedTopic());handleTap({keyboard:true});
    try{
        Haptics.cancel();pauseFlightCues(true);
        AudioFX.playProgressReward=(...a)=>out.push(a);
        Object.defineProperty(navigator,'vibrate',{configurable:true,value:v=>{if(v)calls.push(v);return true}});
        route.keys.total=19999;
        collectFlightQuestion();
        check(MapKeys.summary().keys===1 && activeCue?.icon==='fa-key','Ключ');
        check(out.length===1 && out[0][0] && !out[0][1] && calls.length===1,'Звон');
        pauseFlightCues(false);resumeFlightCues();MapKeys.credit();
        check(out.length===1&&!collected.quiz.keyCuePending,'Повторный показ');
        pauseFlightCues(true);Haptics.cancel();
        pfLevelUp(2,0);
        await new Promise(resolve=>setTimeout(resolve,35));
        check(out.length===2&&!out[1][0]&&out[1][1]&&calls.length===2,'Уровень');
        pauseFlightCues(true);Haptics.cancel();
        collected.quiz.keyCuePending=true;
        collected.quiz.levelReward={level:3,coins:10,points:1};
        triggerVictory();
        check(out.length===3&&out[2][0]&&out[2][1]&&calls.length===3,'Общий финиш');
        return {out,calls};
    }finally{
        AudioFX.playProgressReward=audio;
        if(saved)Object.defineProperty(navigator,'vibrate',saved);else delete navigator.vibrate;
    }
}
