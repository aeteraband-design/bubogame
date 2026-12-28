// Через page.evaluate на одноразовом профиле после пропуска урока.
// Проверяет границу между землёй и небом на реальном обработчике заданий.
module.exports=function checkDailyLink(){
    const check=(v,why)=>{if(!v)throw Error(why)};
    check(!tutorialSession&&!gameActive&&route.current===0&&pfGet()?.tutorialSkipped&&!PG.xp,'Нужен чистый профиль');
    check(FlightAttempts.start(),'Нет первой попытки');
    const q=FlightRing.state(),d=pfTodayXp(),uid=q.uid;
    gameActive=true;waitingFirstTap=false;
    const id=PairBook.key(route.current,selectedTopic());
    d.tasks={a:'A03',n:'N3',map:0,kind:2,alt:35,counts:{action:2}};
    const t=d.tasks;
    const run=()=>t.runs[id];
    const start=coinsGet();
    collected.question=collected.points.peak=SkyFlight.goal(1,collected);
    pfAwards.event('food','pizza');
    check(run().uid===uid&&run().food,'Начало связки');
    q.sky={leg:1,phase:'fly'};
    pfAwards.event('damage');
    check(!run().food,'Потеря сердца в небе не прервала связку');
    pfAwards.event('food','pizza');
    check(!run().food,'Подбор в небе начал новую связку');
    q.sky=null;
    pfAwards.update('sign',++collected.question);
    check(t.counts.action===2&&!pfAwards.record().paid[1]&&coinsGet()===start,'Лишняя награда после урона');
    pfAwards.event('food','pizza');
    pfAwards.update('sign',++collected.question);
    check(t.counts.action===3&&pfAwards.record().paid[1]&&coinsGet()===start+5,'Чистый проход должен дать 5 монет');
    pfAwards.event('damage');pfAwards.update('sign',++collected.question);
    check(coinsGet()===start+5,'Повторная выплата');
    return {action:t.counts.action,reward:coinsGet()-start};
};
