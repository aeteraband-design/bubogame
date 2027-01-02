// Playwright. Меняет одноразовый местный профиль после регистрации и пропуска урока.
// Проверяет реальные надписи, переходы через обработчики и сохранение, без игры автопилотом.
const assert=require('node:assert/strict');
module.exports=async function checkSkyStops(page){
    const sample=await page.evaluate(()=>{
        if(!['localhost','127.0.0.1','[::1]'].includes(location.hostname)||BuboStorage.activeVkId||
            FLIGHT_GOAL!==100||gameActive||attempts!==2||collected.question||collected.quiz?.uid)
            throw Error('Нужен новый локальный профиль после пропуска урока');
        const check=(v,msg)=>{if(!v)throw Error(msg)};
        const marks=f=>[...SkyFlight.legs(f),3].map(leg=>SkyFlight.goal(leg,f));
        const count=new Map(),random=Math.random;
        try{
            for(let i=0;i<2048;i++){
                Math.random=()=>(i+.5)/2048;
                const f=PairBook.fresh();
                check(SkyFlight.plan(f),'Выбор нового маршрута');
                const stops=marks(f),[a,b,c,d]=stops;
                check(d===100&&a>=9&&b-a>=15&&c-b>=15&&d-c>=15,'Промежутки '+stops);
                const tours=[a,b,c].map(n=>roundAt(n-1)+1);
                check(tours.every((n,j)=>n===2*j+1||n===2*j+2),'Туры '+tours);
                check(!SkyFlight.plan(f)&&marks(f).join()===stops.join(),'Повторное открытие');
                count.set(tours.join(),(count.get(tours.join())||0)+1);
                SkyFlight.renew(f);
                check(marks(f).join()!==stops.join(),'Перезапуск');
            }
        }finally{Math.random=random}
        check(count.size===8&&[...count.values()].every(n=>n===256),'Восемь равновероятных сочетаний');
        const classic={skyStops:[23,57],question:25,quiz:{skyDone:1}};
        check(!SkyFlight.plan(classic)&&marks(classic).join()==='23,57,100','Прежние две границы сохранены');
        const saved={...PairBook.fresh(),question:13,skyStops:[38,73],quiz:{uid:'prev',skyDone:0}};
        for(const extra of [{question:38},{points:{peak:39}},{coins:[0,1]},{quiz:{skyDone:1}},
            {quiz:{sky:{leg:1}}},{quiz:{answers:[{id:2}]}},{quiz:{queue:[{key:'pending'}]}},
            {quiz:{blitz:{}}},{quiz:{complete:true}},{quiz:{practice:true}}]){
            const f={...saved,...extra},before=JSON.stringify(f);
            check(!SkyFlight.plan(f)&&JSON.stringify(f)===before,'Не изменять начатое небо '+JSON.stringify(extra));
        }
        let upgraded=0;
        for(let a=23;a<=43;a++)for(let b=57;b<=77;b++){
            if(b-a<23||b-a>43)continue;
            for(const q of [9,13,19,a-1]){
                const f={...saved,skyStops:[a,b],question:q};
                check(SkyFlight.plan(f),'Нет обновления '+[a,b,q]);
                const path=marks(f);
                check(path.length===4&&path[0]>q&&path.includes(a)&&path.includes(b)&&
                    path.every((n,i)=>!i||path[i-1]<n)&&!SkyFlight.plan(f),'Ошибочный путь '+path);
                upgraded++;
            }
        }
        check(SkyFlight.plan(saved)&&marks(saved).join()==='19,38,73,100','Прежние 38 и 73 сохранены');
        const fresh={skyStops:[23,57],question:0};
        check(SkyFlight.plan(fresh)&&marks(fresh).length===4,'Неначатый полёт получил три подъёма');
        for(const [f,sizes] of [[classic,[22,18,16]],[fresh,[19,13,12,12]],[saved,[19,13,12,12]]]){
            for(let seed=1;seed<=128;seed++){
                let slot=0,cash=0;
                [...SkyFlight.legs(f),3].forEach((leg,j)=>{
                    const k={leg,coinSeed:seed*48311};
                    const plan=SkyFlight.coinPlan(k,f);
                    check(plan.length<=26&&plan.filter(Boolean).length===sizes[j],'Потеря монеты '+leg);
                    check(JSON.stringify(plan)===JSON.stringify(SkyFlight.coinPlan({...k},f)),'Повтор плана');
                    plan.forEach(({group,part,coins})=>{
                        check(group*COINS_PER_ROUND+part===slot++,'Повтор или пропуск места');
                        cash+=coins;
                    });
                });
                check(slot===56&&cash===160,'Бюджет монет '+cash);
            }
        }
        for(const f of [{question:25},{question:0,rest:{}},{question:0,quiz:{uid:'prev'}},{question:0,points:{peak:9}}]){
            check(!SkyFlight.plan(f)&&marks(f).join()==='33,67,100','Прежний активный полёт');
        }
        for(const skyStops of [[43,57],[1,1],[30,99],null,['25',66],{}])
            check(marks({skyStops}).join()==='33,67,100','Некорректные данные');
        const edge={skyStops:[23,57]},other={skyStops:[43,77]};
        for(let goal=10;goal<=100;goal+=10){
            check(changeFlightGoal(goal),'Выбор дистанции');
            const scaled=marks(fresh);
            check(scaled.length===4&&scaled.every((n,i)=>n===Math.round((fresh.skyStops[i]??100)*goal/100)),
                'Масштаб трёх уже сохранённых подъёмов '+goal);
            for(const f of [edge,other]){
                const [a,b,c]=marks(f);
                const [x,y]=goal<70?[goal/3,goal*2/3]:f.skyStops.map(n=>goal*n/100);
                check(c===goal&&a===Math.round(x)&&b===Math.round(y),'Масштаб '+goal);
            }
        }
        return {routes:count.size,upgraded,first:marks(edge),last:marks(other)};
    });
    const read=()=>page.evaluate(()=>({
        marks:[...SkyFlight.legs(),3].map(k=>SkyFlight.goal(k)),
        seen:[...document.querySelectorAll('#goalsDialog[open] .sky-stops span')].map(e=>Number(e.textContent.match(/\d+/)[0])),
        attempts,free:FlightAttempts.free(),signs:collected.question,won:hasWonGame,stopped:BuboStorage.stopped
    }));
    const menu=async()=>{
        await page.tap('#startBtn');
        await page.waitForSelector('#goalsDialog[open] .sky-stops');
        return read();
    };
    const close=()=>page.tap('#goalsDialog[open] .win-x');
    const reload=async()=>{
        await page.reload();
        await page.tap('#blGo.ready');
        await page.waitForSelector('#openDailyBtn:visible');
    };
    const first=await menu();
    assert.deepEqual(first.seen,first.marks);
    assert.equal(first.free,2);
    await close();
    await reload();
    assert.deepEqual(await menu(),first);
    await page.tap('#goalsDialog .flight-launch');
    await page.waitForFunction(()=>waitingFirstTap&&!!collected.attempt);
    assert.deepEqual((await read()).marks,first.seen);
    const trace=await page.evaluate(()=>{
        const s=collected.quiz,trace=[];
        for(const leg of [...SkyFlight.legs(),3]){
            const n=SkyFlight.goal(leg);
            collected.question=collected.points.peak=n-1;
            const before=SkyFlight.pending();
            collected.question=collected.points.peak=n;
            const at=SkyFlight.pending();
            if(leg!==3)collected.question-=2;
            const after=SkyFlight.pending();
            s.skyDone|=1<<(leg-1);
            const done=SkyFlight.pending();
            trace.push([before,at,after,done]);
        }
        // Готовый результат для проверки нового полёта в той же теме.
        FlightAttempts.release(collected);
        s.complete=true;
        collected.wins++;
        hasWonGame=true;
        if(!StorageManager.saveLocal())throw Error('Не записана победа');
        return trace;
    });
    assert.deepEqual(trace,[[0,1,1,0],[0,2,2,0],[0,4,4,0],[0,3,3,0]]);
    await reload();
    const next=await menu();
    assert.equal(next.won,true);
    assert.equal(next.signs,100);
    assert.notDeepEqual(next.seen,first.seen);
    assert.equal(await page.locator('#goalsDialog .goal-counter span:last-child b').first().textContent(),'0/100');
    await close();
    await reload();
    assert.deepEqual(await menu(),next);
    await page.tap('#goalsDialog .flight-launch');
    await page.waitForFunction(()=>waitingFirstTap&&!!collected.attempt);
    const replay=await read();
    assert.deepEqual(replay.marks,next.seen);
    assert.equal(replay.signs,0);
    assert.equal(replay.stopped,false);
    // Сохраняем две пары до первого неба, включая текущий полёт с закреплённой попыткой.
    const snapshot=()=>page.evaluate(()=>['all','geo'].map(id=>{
        const f=PairBook.get(0,id);
        return {id,route:f.skyStops,question:f.question,peak:f.points.peak,coins:f.coins,uid:f.quiz?.uid,
            held:FlightAttempts.held(f),wallet:coinsGet(),xp:PG.xp,free:FlightAttempts.free(),journal:route.journal};
    }));
    await page.evaluate(()=>{
        for(const [id,n] of [['all',9],['geo',13]]){
            const f=PairBook.get(0,id);
            f.skyStops=[38,73];f.question=f.points.peak=n;
            if(id==='geo')f.quiz={uid:'city/geo/1',skyDone:0,queue:[],answers:[],asked:0};
        }
        if(!StorageManager.saveLocal())throw Error('Не записаны прежние отметки');
    });
    const old=await snapshot();
    await reload();
    const migrated=await snapshot();
    assert.deepEqual(migrated,old.map(f=>({...f,route:[19,38,73]})));
    assert.deepEqual((await menu()).seen,[19,38,73,100]);
    await close();
    await page.evaluate(()=>{if(!StorageManager.saveLocal())throw Error('Не сохранён новый план')});
    await reload();
    assert.deepEqual(await snapshot(),migrated);
    return {sample,first,trace,next,replay,migrated};
};
