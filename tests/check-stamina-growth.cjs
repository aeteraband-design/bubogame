// Одноразовый профиль после пропуска урока. Вызвать через page.evaluate.
module.exports=async function checkStaminaGrowth(){
    const check=(v,why)=>{if(!v)throw Error(why)};
    check(!gameActive&&!tutorialSession&&pfGet()?.tutorialSkipped,'Нужен новый профиль после пропуска обучения');
    await qzLoadBank();
    chooseCity(0,false,'all');
    topicFlight().goalsSeen=true;
    startOrResumeFlight(selectedTopic());
    handleTap({keyboard:true});
    check(gameActive&&!flightHeld&&!waitingFirstTap,'Не начат полёт');
    const pickup=type=>{
        items.length=0;
        infiniteStaminaTime=0;
        const it={type,x:owl.x,y:owl.y,baseY:owl.y,radius:16,floatOffset:0};
        items.push(it);
        updateFlightItems(0,0);
        check(it.isCollecting,'Не подобрано перо '+type);
    };
    check(maxStamina===100&&FEATHERS_FOR_MAX_UP===6,'Исходный максимум и частота');
    stamina=12;
    pickup('stamina');
    check(stamina===52&&maxStamina===100&&!magicFeathersCaught,'Обычное перо восстанавливает 40');
    for(let i=1;i<=12;i++){
        stamina=7;
        pickup('infinite');
        const growth=10*Math.floor(i/6);
        check(maxStamina===100+growth&&featherMaxBonus===growth&&stamina===maxStamina,'Максимум за перо '+i);
        check(infiniteStaminaTime===ADMIN_CFG.infiniteSec*60,'Длительность бесконечных сил');
    }
    const p=RL_PRIZES.stamina;
    for(const text of [p.card,p.title,p.desc,rwDetails.stamina,rwTitles.stamina])
        check(text.includes('10%')&&!text.includes('20%'),text);
    check(rwDetails.wings.includes('20%'),'Скидка расхода крыльев');
    rwGrant('stamina',p);
    check(maxStamina===130&&stamina===130&&featherMaxBonus===20,'Приз рулетки не увеличивает счётчик перьев');
    loadFlightBonuses({magicFeathersCaught:17,featherMaxBonus:40,maxStamina:180});
    check(maxStamina===180&&featherMaxBonus===40,'Старые прибавки пересчитаны');
    pickup('infinite');
    check(maxStamina===190&&stamina===190&&featherMaxBonus===50,'Прибавка поверх старого запаса');
    check(rwAvailablePrize('stamina'),'Приз доступен до 200');
    rwGrant('stamina',p);
    check(stamina===200&&maxStamina===200&&!rwAvailablePrize('stamina'),'Порог приза рулетки');
    resetRunStamina();
    check(stamina===100&&maxStamina===100&&!featherMaxBonus&&!magicFeathersCaught,'Сброс попытки');
    return 'Перо 40, волшебные перья 100→110→120, рулетка 130, старый запас 180→190→200, сброс 100';
};
