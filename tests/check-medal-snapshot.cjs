// Одноразовый локальный профиль через page.evaluate после пропуска обучения.
// Проверяем именно диск. Внутренний счётчик виден игре уже в кадре подбора.
module.exports=async function checkMedalSnapshot(){
    const check=(v,why)=>{if(!v)throw Error(why)};
    check(!gameActive&&!tutorialSession&&pfGet()?.tutorialSkipped&&!BuboStorage.activeVkId&&
        !BuboStorage.stopped&&!PG.xp&&localStorage.getItem('bubo-local-v6:guest'),'Нужен чистый локальный профиль');
    await qzLoadBank();
    topicFlight().goalsSeen=true;
    startOrResumeFlight(selectedTopic());
    handleTap({keyboard:true});
    const key='bubo_medals_v2', store='bubo-local-v6:guest';
    const count=value=>JSON.parse(value||'{}').counts?.[28]||0;
    const disk=()=>{
        const data=JSON.parse(localStorage.getItem(store));
        const game=JSON.parse(data[StorageManager.LOCAL_KEY]);
        const table=game.route.pairs[PairBook.key(route.current,selectedTopic())].rest;
        const burgers=table.filter(o=>o?.type==='burger');
        return [count(data[key]),burgers.filter(o=>!o.collected).length];
    };
    const seen=(n,items)=>check(String(disk())===n+','+items,'Диск '+disk()+' вместо '+[n,items]);
    const oldEvent=pfAwards.event;
    try{
        // Выключаем только попутное сохранение за цель дня.
        pfAwards.event=()=>{};
        owl.y=height*.5;owl.vy=0;dtMult=1;items.length=0;
        function take(){
            items.push({type:'burger',x:owl.x+12,y:owl.y,baseY:owl.y,radius:20,floatOffset:0});
            check(StorageManager.saveLocal(),'Снимок перед подбором');
            updateFlightItems(0,0);
        }
        take();
        check(count(BuboStorage.getItem(key))===1,'Не виден текущий счётчик');
        seen(0,1);
        await Promise.resolve();
        seen(1,0);
        take();
        seen(1,1);
        BuboStorage.transaction(()=>BuboStorage.setItem('test-medal-note','ok'));
        seen(1,1);
        try{
            BuboStorage.transaction(()=>{StorageManager.saveLocal();throw Error('откат')});
        }catch(e){if(e.message!=='откат')throw e}
        seen(1,1);
        check(count(BuboStorage.getItem(key))===2,'Отмена транзакции потеряла счётчик');
        check(StorageManager.saveLocal(),'Синхронный снимок');
        seen(2,0);
        await Promise.resolve();
        seen(2,0);
        take();
        seen(2,1);
        BuboStorage.transaction(()=>{medals.add(7);StorageManager.saveLocal()});
        await Promise.resolve();
        seen(3,0);
        check(JSON.parse(JSON.parse(localStorage.getItem(store))[key]).counts[7]===1,'Нет второй медали');
        take();
        profResetAll();
        await Promise.resolve();
        check(!BuboStorage.getItem(key)&&!JSON.parse(localStorage.getItem(store))[key],'После сброса вернулись медали');
        return {burgers:3,rollback:true,reset:true};
    }finally{pfAwards.event=oldEvent}
};
