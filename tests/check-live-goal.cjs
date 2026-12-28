// Запуск через page.evaluate на одноразовом локальном профиле после обучения.
module.exports = function checkLiveGoal() {
    const check = (v, msg) => { if (!v) throw new Error(msg); };
    const wallet = [coinsGet(), PG.xp, PG.pts, attempts].join();
    const counts = FLIGHT_TOPICS.map((id,i)=>i===0?99:i===1?100:i*3);
    check(FLIGHT_GOAL===100 && counts.length===24, 'Начальное состояние');
    FLIGHT_TOPICS.forEach((id,i)=>{
        const f=route.flights[id];
        f.question=counts[i];
        f.points=FlightScore.restore(null,f.question);
        f.relics=3;
        if(i===1){ f.wins=1; f.best=3; f.bestScore=7533; }
    });
    check(!changeFlightGoal(15),'Шаг');
    const save=StorageManager.saveLocal;
    try {
        StorageManager.saveLocal=()=>false;
        check(!changeFlightGoal(20) && FLIGHT_GOAL===100 && collected===topicFlight(),'Откат');
    } finally { StorageManager.saveLocal=save; }
    for(let n=10;n<=100;n+=10){
        check(changeFlightGoal(n) && collected===topicFlight(),'Смена цели');
        check(FLIGHT_GOAL===n && TOTAL_THEMES===n && CATEGORIES.question.count===n,'Счётчик');
        check(ROUND_ENDS[7]===n && FIND_AT===n*.9 && FlightScore.max===n*80,'Туры');
        const state=JSON.parse(BuboStorage.getItem(StorageManager.LOCAL_KEY));
        check(state.route.flightGoal===n,'Сохранение');
        FLIGHT_TOPICS.forEach((id,i)=>{
            const f=state.route.flights[id];
            const expected=i===1?n:Math.min(n-1,Math.round(counts[i]*n/100));
            check(f.question===expected && f.relics===3 && f.wins===Number(i===1),id);
        });
    }
    check(route.flights[FLIGHT_TOPICS[1]].bestScore===7533,'Рекорд');
    check(wallet===[coinsGet(),PG.xp,PG.pts,attempts].join(),'Ресурсы');
    return '24 темы, 10 целей, откат, рекорд, ресурсы OK';
};
