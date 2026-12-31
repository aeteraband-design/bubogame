// Одноразовые локальные профили. Передать функцию fresh(), возвращающую новую
// вкладку после пропуска урока. Каждая проверка ошибки намеренно блокирует запись.
const assert=require('node:assert/strict');
module.exports=async function checkQuizSuspend(fresh){
    const results=[];
    for(const mode of ['ordinary','full','conflict','onHide','deadline']){
        const page=await fresh();
        await require('./check-scene-resize.cjs')(page);
        await page.waitForSelector('.fq-option:enabled');
        const result=await page.evaluate(mode=>{
            const key='bubo-local-v6:guest';
            if(!['127.0.0.1','localhost','[::1]'].includes(location.hostname)||BuboStorage.activeVkId||!localStorage.getItem(key))
                throw Error('Нужен локальный тестовый профиль');
            const errors=[],saved=Storage.prototype.setItem,hidden=AudioFX.onHidden,save=FlightQuestions.save;
            let audio=0,writes=0;
            const onError=e=>errors.push(e.message);
            window.addEventListener('error',onError);
            AudioFX.onHidden=function(...args){audio++;return hidden.apply(this,args)};
            FlightQuestions.save=function(...args){writes++;return save.apply(this,args)};
            try{
                if(mode==='conflict'){
                    const o=JSON.parse(localStorage.getItem(key));
                    o.qa='second';localStorage.setItem(key,JSON.stringify(o));
                    dispatchEvent(new StorageEvent('storage',{key}));
                }
                if(['full','onHide','deadline'].includes(mode))
                    Storage.prototype.setItem=function(){throw new DOMException('full','QuotaExceededError')};
                if(mode==='full')FlightQuiz.pick(0);
                if(mode==='deadline')collected.quiz.queue[0].deadline=Date.now()-1;
                const original=localStorage.getItem(key);
                Object.defineProperty(document,'hidden',{value:true,configurable:true});
                writes=0;
                document.dispatchEvent(new Event('visibilitychange'));
                const first=writes;
                dispatchEvent(new Event('pagehide'));
                document.dispatchEvent(new Event('freeze'));
                dispatchEvent(new Event('blur'));
                return {mode,audio,errors,first,writes,stopped:!!BuboStorage.stopped,unchanged:original===localStorage.getItem(key)};
            }finally{
                Storage.prototype.setItem=saved;AudioFX.onHidden=hidden;FlightQuestions.save=save;
                delete document.hidden;window.removeEventListener('error',onError);
            }
        },mode);
        results.push(result);
        assert.deepEqual(result.errors,[],mode);assert.equal(result.audio,2,mode);
        assert.equal(result.stopped,mode!=='ordinary',mode);
        if(mode==='ordinary')assert.equal(result.first,1,mode);
        else{
            assert.equal(result.unchanged,true,mode);
            assert.equal(result.writes,result.first,mode);
            if(mode==='full'||mode==='conflict')assert.equal(result.first,0,mode);
        }
    }
    return results;
};
