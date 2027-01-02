// Запуск на чистом профиле после пропуска урока и закрытия целей.
// await page.evaluate(require('./tests/check-attempt-discount.cjs'))
// Только тестовый профиль. Сложные сочетания воспроизводим в памяти страницы.
module.exports=function checkAttemptDiscount(){
    const check=(v,m)=>{if(!v)throw Error(m)};
    const fa=FlightAttempts, initial=shopStock();
    check(!gameActive && !tutorialSession && !BuboStorage.stopped && pfGet()?.tutorialSkipped &&
        attempts===2 && !fa.occupied().length && !PG.xp && coinsGet()===5 && !initial.attemptUsed,'Нужен новый профиль');
    const lose=kind=>{
        check(fa.start() && collected.attempt.source===kind,'Источник '+kind);
        fa.loss();
    };
    const now=Date.now(), start=new Date().setHours(0,0,0,0), next=new Date().setHours(24,0,0,0);
    const record=(n,ok,more={})=>({key:'test/'+n,answered:now,result:{ok},...more});
    const calendar=pfAwards.record();
    calendar.days=2;calendar.last=new Date(Date.parse(todayKey()+'T00:00:00Z')-86400000).toISOString().slice(0,10);
    BuboStorage.setItem(pfAwards.key,JSON.stringify(calendar));
    pfOnFlightQuestion(1);
    pfAwards.update('skySign');
    check(attempts===3 && savedGiftAttempt()===1,'Запасная попытка');
    lose('day');
    check(!pfTodayXp().shortStart && attemptPrice()===300,'Первое поражение');
    route.journal={1:record(1,false),2:record(2,true),3:record(3,true),
        4:record(4,true,{practice:true}),5:record(5,true,{answered:start-1}),
        6:record(6,true,{answered:next}),7:{reserved:now,key:'test/7'}};
    check(attemptAnswerStats().seen===3 && attemptAnswerStats().right===2,'Отбор по местной дате');
    lose('day');
    check(pfTodayXp().shortStart && attempts===1 && attemptPrice()===300,'Запас откладывает скидку');
    route.journal[8]=record(8,false);
    lose('gift');
    check(!attempts && !savedGiftAttempt() && attemptDiscount()?.early &&
        attemptPrice()===60 && pfTodayXp().losses===3,'Третья потеря не отменяет раннюю скидку');
    const saved={level:PG.lvl,day:playDay,zero:zeroDay,journal:route.journal,daily:{...pfTodayXp()}};
    let count=0, deals=0;
    try{
        for(const level of [1,2,3,4])
        for(const won of [0,1])
        for(const early of [false,true])
        for(const right of [0,3,4,5]){
            PG.lvl=level;
            Object.assign(pfTodayXp(),{wins:won,shortStart:early});
            route.journal={};
            for(let i=1;i<=5;i++)route.journal[i]=record(i,i<=right,{answered:i===1?start:i===5?next-1:now});
            for(const used of [false,true])
            for(const sold of [0,1,2]){
                const stock={...initial,sold:{a1:sold},attemptUsed:used};
                const ok=level<=3 && !won && (early||right>=4) && !used && sold<2;
                check(attemptPrice(stock)===(ok?60:300),'Цена '+[level,won,early,right,used,sold]);
                deals+=Number(ok);count++;
            }
        }
        PG.lvl=1;pfTodayXp().wins=0;pfTodayXp().shortStart=true;
        zeroDay='2001-02-03';check(attemptPrice()===300,'Ноль вчера');
        zeroDay=todayKey();playDay='2001-02-03';check(attemptPrice()===300,'Старый игровой день');
        playDay=todayKey();
        collected.attempt={source:'day',day:'2001-02-03'};
        check(attemptPrice()===300,'Незаконченная тема прошлого дня');
    } finally {
        fa.release(collected);route.journal=saved.journal;PG.lvl=saved.level;
        playDay=saved.day;zeroDay=saved.zero;Object.assign(pfTodayXp(),saved.daily);
    }
    check(count===384 && deals===36 && attemptPrice()===60 && !shopStock().attemptUsed,'Сводка и цена');
    return {count,deals,price:attemptPrice(),losses:pfTodayXp().losses};
};
