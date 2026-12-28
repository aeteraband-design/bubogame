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
        check(relicCount(route.flights[full])===100,'Старая полная коллекция');
        check(relicCount(route.flights[partial])===57,'Неполная коллекция');
        const f=route.flights[current];
        resetTopicRun(f);
        check(f.crystalVersion===1 && relicCount(f)===70,'Семь из десяти при переносе коллекции');
        check(GemBook.unit===2100 && CRYSTAL_GOAL===100,'Цель сбора');
        check(GemBook.data(full).units===2100 && GemBook.data(partial).units===1200 && GemBook.data(current).units===1470,'точная доля');
        check(rwAvailablePrize('seeker'),'Искатель доступен при неполном наборе');
        for(const key of PairBook.topics().filter(hasTopicFigure)) Object.assign(GemBook.data(key),{units:GemBook.unit,opened:true});
        check(!rwAvailablePrize('seeker'),'Искатель исключён при полном наборе');
        return true;
    }finally{
        route=original;
        collected=flight;
        hasWonGame=won;
        applyCityTopics();
    }
};
