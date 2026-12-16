// В чистой игре после обучения выполнить page.evaluate(require('./tests/check-flight-crystals.cjs')).
module.exports=function checkFlightCrystals(){
    const original=route,flight=collected,won=hasWonGame;
    const check=(ok,message)=>{if(!ok)throw Error(message)};
    try {
        const previous=freshRoute();
        const [full,partial,current]=FLIGHT_TOPICS;
        for(const key of [full,partial]) delete previous.flights[key].crystalVersion;
        previous.flights[full].relics=127;
        previous.flights[partial].relics=85;
        previous.flights[current].relics=127;
        loadRoute({route:previous});
        loadRoute({route:structuredClone(saveRoute())});
        check(relicCount(route.flights[full])===10,'Старая полная коллекция');
        check(relicCount(route.flights[partial])===4,'Неполная коллекция');
        const f=route.flights[current];
        resetTopicRun(f);
        check(f.crystalVersion===1 && relicCount(f)===7,'Семь новых кристаллов');
        check(CRYSTAL_MASK===1023 && CRYSTAL_GOAL===10,'Цель сбора');
        check(rwAvailablePrize('seeker'),'Искатель доступен при неполном наборе');
        for(const key of FLIGHT_TOPICS) route.flights[key].relics=CRYSTAL_MASK;
        check(!rwAvailablePrize('seeker'),'Искатель исключён при полном наборе');
        return true;
    }finally{
        route=original;
        collected=flight;
        hasWonGame=won;
        applyCityTopics();
    }
};
