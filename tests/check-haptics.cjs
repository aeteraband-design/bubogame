// Одноразовый профиль после пропуска урока, page.evaluate. Проверяем команды, не мотор телефона.
module.exports=async function checkHaptics(){
    const same=(a,b,title)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(title+' '+JSON.stringify(a))};
    const wait=ms=>new Promise(r=>setTimeout(r,ms));
    const key=Object.getOwnPropertyDescriptor(navigator,'vibrate');
    const hidden=Object.getOwnPropertyDescriptor(document,'hidden');
    const restore=(o,k,d)=>{if(d)Object.defineProperty(o,k,d);else delete o[k]};
    const api=fn=>Object.defineProperty(navigator,'vibrate',{value:fn,configurable:true});
    const old=Haptics.enabled;
    const commands=[],events=[],pointer=(type,id=1,primary=true)=>document.dispatchEvent(new PointerEvent(type,{pointerId:id,isPrimary:primary}));
    const original=HTMLLabelElement.prototype.click;
    const switchProp=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'switch');
    let labels=0;
    try{
        Haptics.cancel();Haptics.enabled=true;
        api(p=>{commands.push(p);return true});
        Haptics.skyMark();Haptics.skyMark();Haptics.flap(true);await Promise.resolve();
        same(commands,[[11]],'Серия знаков и взмах');
        Haptics.cancel();commands.length=0;
        Haptics.flap(true);Haptics.skyMark();await Promise.resolve();
        same(commands,[[10]],'Одновременный взмах и подбор');
        Haptics.cancel();commands.length=0;
        const clock=Object.getOwnPropertyDescriptor(performance,'now');
        try {
            let time=1000;
            Object.defineProperty(performance,'now',{configurable:true,value:()=>time});
            Haptics.skyMark();
            same(commands,[[11]],'Знак в момент касания');
            time+=30;Haptics.flap(true);
            time+=30;Haptics.skyMark();
            time+=45;Haptics.collectTheme(false,true);
            time+=50;Haptics.collectTheme(false,true);
            time+=50;Haptics.collectTheme(true,true);
            time+=64;Haptics.flap(true);
            same(commands,[[11],[10],[11],[13],[13],[19,29,10],[10]],'Быстрые взмахи и сборы без ожидания кадра');
            Haptics.cancel();commands.length=0;
            Haptics.collectTheme(false,true);Haptics.cancel();commands.length=0;
            Haptics.collectTheme(false,true);
            same(commands,[[13]],'После паузы нет блокировки подбора');
        } finally {restore(performance,'now',clock)}
        Haptics.cancel();commands.length=0;
        Haptics.collectTheme();Haptics.collectTheme(true);await Promise.resolve();
        Haptics.flap(true);Haptics.collectTheme(true);await Promise.resolve();
        same(commands,[[19,29,10]],'Значок темы и быстрый повтор');
        Haptics.cancel();commands.length=0;
        Haptics.flap();Haptics.powerup();Haptics.hit();await Promise.resolve();
        Haptics.flap();await Promise.resolve();
        same(commands,[[37,26,55]],'Защита удара от взмаха');
        Haptics.death();await Promise.resolve();Haptics.enabled=false;
        same(commands.slice(1),[[60,42,90],0],'Остановка');
        commands.length=0;Haptics.answer(true);await Promise.resolve();
        Haptics.enabled=true;Haptics.answer(false);Haptics.enabled=false;await Promise.resolve();
        same(commands,[],'Отключение до кадра');Haptics.enabled=true;
        Haptics.schedule(7,15);Haptics.schedule(9,24,()=>false);
        await wait(60);same(commands,[[7]],'Проверка события перед импульсом');
        commands.length=0;
        for(const e of ['blur','pagehide','visibilitychange','pointercancel','touchcancel']){
            Haptics.schedule(8,20);
            if(e==='blur'||e==='pagehide')window.dispatchEvent(new Event(e));
            else document.dispatchEvent(new Event(e));
            await wait(35);
        }
        Object.defineProperty(document,'hidden',{value:true,configurable:true});
        Haptics.hit();await Promise.resolve();restore(document,'hidden',hidden);
        same(commands,[],'Лишняя отдача в фоне');
        api(undefined);
        const supported='switch' in document.createElement('input');
        HTMLLabelElement.prototype.click=function(){if(this.querySelector('input[switch]'))labels++;return original.call(this)};
        pointer('pointerdown');Haptics.flap();await Promise.resolve();pointer('pointercancel');pointer('pointerup');
        pointer('pointerdown');Haptics.flap();await Promise.resolve();pointer('pointerdown',2,false);pointer('pointerup');
        same(labels,0,'Отменённое касание');
        pointer('pointerdown');Haptics.flap();await Promise.resolve();pointer('pointerup');
        same(labels,supported?1:0,'Резервное действие');
        // В настольном WebKit часто нет свойства switch. Моделируем только ветку JS.
        if(!supported)Object.defineProperty(HTMLInputElement.prototype,'switch',{configurable:true,value:false});
        const start=labels;
        pointer('pointerdown');Haptics.flap();await Promise.resolve();Haptics.hit();await Promise.resolve();
        same(labels,start,'Касание ещё не закончено');
        pointer('pointerup');pointer('pointerup');same(labels,start+1,'Ровно один щелчок');
        pointer('pointerdown');Haptics.flap();await Promise.resolve();pointer('pointercancel');pointer('pointerup');
        same(labels,start+1,'Отменённое нажатие');
        pointer('pointerdown');Haptics.flap();await Promise.resolve();await wait(210);pointer('pointerup');
        same(labels,start+2,'Обычное касание дольше 180 мс');
        Haptics.enabled=false;Haptics.hit();await Promise.resolve();Haptics.enabled=true;
        same(labels,start+2,'Вибрация отключена');
        same(document.querySelectorAll('input[switch]').length,0,'Остались переключатели');
        HTMLLabelElement.prototype.click=original;
        api(p=>{if(p)events.push(['pulse',p]);return true});
        await qzLoadBank();route.unlocked=5;chooseCity(3,false,'all');
        topicFlight().goalsSeen=true;startOrResumeFlight(selectedTopic());handleTap({keyboard:true});
        await Promise.resolve();Haptics.cancel();events.length=0;
        const hit=AudioFX.playHit,bump=AudioFX.playShieldBump;
        try{
            AudioFX.playHit=()=>events.push('hit');AudioFX.playShieldBump=()=>events.push('shield');
            const bird=()=>routeGates.birdContact(owl.x,owl.y,false,['red','blue','green','white']);
            const life=lives;
            shieldTime=120;bird();await Promise.resolve();same(lives,life,'Щит');
            shieldTime=invulnerableTime=0;bird();await Promise.resolve();same(lives,life-.5,'Столкновение');
            bird();await Promise.resolve();
            same(events,['shield',['pulse',[16]],'hit',['pulse',[37,26,55]]],'Звук и вибрация');
            Haptics.schedule(40,20);holdFlight(true);await wait(55);same(events.length,4,'Поздний сигнал паузы');
        }finally{AudioFX.playHit=hit;AudioFX.playShieldBump=bump}
        return {supported,labels,events};
    }finally{
        Haptics.cancel();Haptics.enabled=old;
        HTMLLabelElement.prototype.click=original;
        restore(HTMLInputElement.prototype,'switch',switchProp);
        restore(navigator,'vibrate',key);restore(document,'hidden',hidden);
    }
};
