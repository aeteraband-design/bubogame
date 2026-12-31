// После чистого старта и первого касания. Повторять на отдельных профилях.
// Варианты timeout, late, hidden, correct, wrong, off.
module.exports=async function checkQuestionHaptics(page,mode='timeout'){
    const assert=require('node:assert/strict');
    await require('./check-scene-resize.cjs')(page);
    const result=await page.evaluate(async mode=>{
        const state=FlightRing.state(),ev=state.queue[0],q=FlightQuestions.find(ev.id);
        const events=[],sounds=[],old=Object.getOwnPropertyDescriptor(navigator,'vibrate');
        const fx=SkyArt.sound,feedback=AudioFX.playQuizFeedback;
        try{
            Haptics.cancel();
            Haptics.enabled=mode!=='off';
            Object.defineProperty(navigator,'vibrate',{configurable:true,value:p=>{if(p)events.push([...p]);return true}});
            SkyArt.sound=k=>sounds.push(k);
            AudioFX.playQuizFeedback=ok=>sounds.push(ok?'correct':'wrong');
            if(mode==='hidden')Object.defineProperty(document,'hidden',{value:true,configurable:true});
            const right=ev.order.indexOf(q.correct);
            ev.open=ev.ready=Date.now()-10000;
            if(mode==='timeout'){
                ev.readCue=ev.answerCue=false;
                ev.open=Date.now()-5;
                ev.ready=ev.open+5000;
                ev.deadline=ev.ready+10000;
                for(let i=0;i<2;i++)window.dispatchEvent(new Event('pageshow'));
                ev.ready=Date.now()-5;
                for(let i=0;i<2;i++)window.dispatchEvent(new Event('pageshow'));
                for(const left of [5000,4000,3000,2000,1000]){
                    ev.deadline=Date.now()+left;
                    window.dispatchEvent(new Event('pageshow'));
                    await Promise.resolve();
                }
            }
            ev.deadline=Date.now()+(mode==='correct'||mode==='wrong'?1500:mode==='late'?-900:-1);
            const pick=mode==='wrong'?(right+1)%4:right;
            FlightQuiz.pick(pick);
            FlightQuiz.pick(pick);
            await Promise.resolve();
            return {events,sounds,timeout:ev.result.timeout};
        }finally{
            SkyArt.sound=fx;AudioFX.playQuizFeedback=feedback;
            if(mode==='hidden')delete document.hidden;
            Haptics.cancel();
            if(old)Object.defineProperty(navigator,'vibrate',old);else delete navigator.vibrate;
        }
    },mode);
    const expected={
        timeout:[[[24]],['readStart','answerStart','tick','tick','tick','tick','tick','timeout'],true],
        late:[[],[],true],hidden:[[],[],true],off:[[],['timeout'],true],
        correct:[[[17]],['correct'],false],wrong:[[[15,32,13]],['wrong'],false]
    };
    assert.deepEqual([result.events,result.sounds,result.timeout],expected[mode],mode);
    return result;
};
