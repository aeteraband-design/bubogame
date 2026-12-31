// Из меню одноразового профиля после пропуска урока.
// await page.evaluate(require('./tests/check-daily-coins.cjs'))
// Автоматически ведём сову за монетами. Пропускаем землю и вопросы,
// используем игровые выдачу, подбор, начисление в профиль и счётчики дня.
module.exports=async function checkDailyCoins(legacy=false){
    const check=(ok,label)=>{if(!ok)throw Error(label)};
    check(!gameActive&&!tutorialSession&&!PG.xp&&pfGet()?.tutorialSkipped&&!FlightAttempts.occupied().length,
        'Нужен новый профиль');
    await qzLoadBank();
    startOrResumeFlight(selectedTopic());
    handleTap({keyboard:true});
    const d=pfTodayXp(),s=FlightRing.state(),step=dtMult;
    const id=PairBook.key(route.current,selectedTopic()),out=[];
    collected.skyStops=legacy?[25,68]:[19,47,79];
    d.tasks={a:'A10',n:'N3',map:0,kind:1,alt:35};
    try{
        let done=0;
        for(const [leg,tour,amount,price] of legacy?[[1,1,22,43],[2,4,18,61],[3,6,16,88]]:[[1,1,19,35],[2,3,13,37],[4,5,12,52],[3,6,12,68]]){
            delete s.sky;
            s.skyDone=done;done|=1<<(leg-1);
            pipes.length=items.length=0;
            const goal=SkyFlight.goal(leg);
            collected.question=collected.points.peak=goal-5;
            for(let n=0;n<5;n++)collectFlightQuestion();
            dtMult=1;
            for(let i=0;i<800&&s.sky?.phase!=='ready';i++)SkyFlight.transition();
            check(s.sky?.phase==='ready'&&SkyFlight.tap(),'Вход в небо '+leg);
            const k=s.sky,found=d.found||0,picks=d.pickups||0;
            check(k.pickedCoins===0&&FlightWallet.skyTotal()===0,'Ненулевой счётчик на входе '+leg);
            k.limit=0;
            dtMult=3;
            for(let i=0;i<1300&&k.phase==='fly'&&(d.pickups||0)<picks+amount;i++){
                for(let j=items.length-1;j>=0;j--)if(items[j].type!=='coin')items.splice(j,1);
                const next=items.find(item=>!item.collected);
                if(next)owl.y=next.y;
                SkyFlight.advance(k);
                check(k.pickedCoins===(d.found||0)-found,'Задание или иной доход в счётчике '+leg);
                if(leg===1)check(!!pfAwards.record().paid[0]===(d.pickups>=2),'A10 на '+d.pickups);
            }
            const run=d.tasks.runs[id],part=run.tours[tour];
            check(part?.signs===5&&part.picks===amount&&part.cash===price,
                'Тур '+(tour+1)+' на '+goal+' — '+JSON.stringify(run.tours));
            check(d.pickups-picks===amount&&d.found-found===price,'Сумма и число монет '+leg);
            check(!!pfAwards.record().paid[2]===(d.found>=100),'N3 на '+d.found);
            check(k.pickedCoins===price,'Сумма за отдельный подъём '+leg);
            out.push({leg,tour:tour+1,amount,price});
            if(leg===3){
                const paid=coinsGet();
                k.elapsed=59.995;k.first=k.bonus=1000;dtMult=1;
                SkyFlight.advance(k);
                check(k.finishFlag&&!k.finishFlag.caught&&!s.finishing&&coinsGet()===paid,
                    'До флажка нет итогов и повторной выплаты');
                for(let i=0;i<1300&&k.phase==='fly';i++){
                    owl.y=k.finishFlag.y;owl.vy=0;
                    SkyFlight.advance(k);
                }
                check(k.finishFlag.caught&&k.phase==='down','Нет захвата флажка');
                for(let i=0;i<180&&s.sky;i++)SkyFlight.transition();
                check(!s.sky&&s.finishing&&!k.swoop&&!document.querySelector('.wallet-deposit')&&coinsGet()===paid,
                    'Блиц должен вести к итогам без спуска и повторной выплаты');
            }
        }
        check(d.found===192&&d.pickups===56&&collected.points.coins===192,'Полная сумма и выдача');
        check(d.tasks.counts.coinTours===(legacy?3:4)&&d.tasks.counts.richTours===(legacy?3:4)&&d.tasks.counts.bigCoin===6,
            'Разные туры, включая Блиц');
        check(pfLoad(PG_KEY,{}).daily.found===192,'Доход дня сохранён');
        return out;
    }finally{
        dtMult=step;
        holdFlight(true);
    }
};
