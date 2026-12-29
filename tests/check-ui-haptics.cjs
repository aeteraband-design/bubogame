// Одноразовый профиль после пропуска урока и первого касания. Изменяет настройки, запас и кошелёк.
// Проверяются команды браузеру, физическая отдача зависит от устройства.
module.exports=async function checkUiHaptics(){
    const saved=Object.getOwnPropertyDescriptor(navigator,'vibrate'),events=[],checks=[];
    const frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const expect=async(name,pulses)=>{
        await frame();
        const seen=events.splice(0);
        if(JSON.stringify(seen)!==JSON.stringify(pulses))throw Error(name+' '+JSON.stringify(seen));
        checks.push(name);
    };
    const tap=id=>document.getElementById(id).click();
    const power=[23,24,32];
    try{
        Haptics.cancel();
        Object.defineProperty(navigator,'vibrate',{configurable:true,value:p=>{if(p)events.push([...p]);return true}});
        tap('openSettingsBtn');await frame();
        const toggle=document.getElementById('settingsVibeToggle');
        if(!toggle.getAttribute('aria-label')||toggle.getAttribute('aria-pressed')!=='true')throw Error('Виброотдача без подписи или состояния');
        tap('settingsMusicToggle');tap('settingsSfxToggle');toggle.click();
        await expect('Отключение',[]);
        if(!AudioFX.isMusicMuted||!AudioFX.isSfxMuted||Haptics.enabled||toggle.getAttribute('aria-pressed')!=='false')throw Error('Выключатели');
        tap('closeSettingsBtn');openProfile('awards');pfFeedback(true);closeProfile();
        medals.notify(['Проверка'],5);await expect('Выключено в профиле и наградах',[]);
        medals.defer();tap('openSettingsBtn');toggle.click();await expect('Включение',[[30]]);
        if(toggle.getAttribute('aria-pressed')!=='true'||!AudioFX.isMusicMuted||!AudioFX.isSfxMuted)throw Error('Раздельные настройки');
        tap('closeSettingsBtn');medals.resume();await expect('Повтор прерванной плашки',[]);
        await new Promise(r=>setTimeout(r,3100));
        medals.notify(['Цель'],5);medals.notify(['Вторая цель'],10);
        await expect('Один отклик на несколько наград',[[18]]);
        medals.defer();medals.resume();await expect('Дочитывание',[]);
        medals.defer();
        coinsAdd(500);openShop();await expect('Открытие лавки',[]);
        const buy=()=>document.querySelector('#shGrid button[data-sh="a1"]').click();
        buy();await expect('Подтверждение покупки',[[8]]);
        buy();await expect('Покупка',[power]);closeShop();
        await new Promise(r=>setTimeout(r,140));
        openProfile('awards');await expect('Открытие профиля',[]);
        pfFeedback(true);await expect('Награда профиля',[power]);closeProfile();
        openRoulette();await expect('Открытие рулетки',[]);
        rw.prize='coins100';rwShowResult(rw.prize,rwCenterSlot(rw.pos));
        await expect('Выигрыш',[power]);
        rwShowResult(rw.prize);await expect('Возврат к выигрышу',[]);
        return checks;
    }finally{
        Haptics.cancel();
        if(saved)Object.defineProperty(navigator,'vibrate',saved);else delete navigator.vibrate;
    }
};
