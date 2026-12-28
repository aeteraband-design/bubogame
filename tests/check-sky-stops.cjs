// Playwright. Меняет одноразовый местный профиль после регистрации и пропуска урока.
// Проверяет реальные надписи, переходы через обработчики и сохранение, без игры автопилотом.
const assert=require('node:assert/strict');
module.exports=async function checkSkyStops(page){
    const sample=await page.evaluate(()=>{
        if(!['localhost','127.0.0.1','[::1]'].includes(location.hostname)||BuboStorage.activeVkId||
            FLIGHT_GOAL!==100||gameActive||attempts!==2||collected.question||collected.quiz?.uid)
            throw Error('Нужен новый локальный профиль после пропуска урока');
        const check=(v,msg)=>{if(!v)throw Error(msg)};
        const marks=f=>[1,2,3].map(leg=>SkyFlight.goal(leg,f));
        const count=new Map(),lengths=[new Set(),new Set(),new Set()];
        const random=Math.random;
        try{
            for(let i=0;i<2048;i++){
                Math.random=()=>(i+.5)/2048;
                const f=PairBook.fresh();
                check(SkyFlight.plan(f),'Выбор нового маршрута');
                const [a,b,c]=marks(f);
                check(c===100,'Финиш');
                [a,b-a,c-b].forEach((n,j)=>{
                    check(n>=23&&n<=43,'Промежуток '+j+' = '+n);
                    lengths[j].add(n);
                });
                check(!SkyFlight.plan(f)&&marks(f).join()===[a,b,c].join(),'Повторное открытие');
                count.set(a+'/'+b,(count.get(a+'/'+b)||0)+1);
                SkyFlight.renew(f);
                check(marks(f).join()!==[a,b,c].join(),'Перезапуск');
            }
        }finally{Math.random=random}
        check(lengths.every(set=>set.size===21),'Не все сдвиги достижимы');
        let expected=0;
        for(let a=23;a<=43;a++)for(let b=57;b<=77;b++)if(b-a>=23&&b-a<=43){
            check(count.has(a+'/'+b),'Пропущен маршрут '+a+'/'+b);
            expected++;
        }
        check(count.size===expected,'Лишние маршруты');
        check(count.get('33/67')>count.get('23/57'),'Редкие крайние положения');
        for(const f of [{question:25},{question:0,rest:{}},{question:0,quiz:{uid:'prev'}},{question:0,points:{peak:9}}]){
            check(!SkyFlight.plan(f)&&marks(f).join()==='33,67,100','Прежний активный полёт');
        }
        for(const skyStops of [[43,57],[1,1],[30,99],null,['25',66],{}])
            check(marks({skyStops}).join()==='33,67,100','Некорректные данные');
        const edge={skyStops:[23,57]},other={skyStops:[43,77]};
        for(let goal=10;goal<=100;goal+=10){
            check(changeFlightGoal(goal),'Выбор дистанции');
            for(const f of [edge,other]){
                const [a,b,c]=marks(f);
                const [x,y]=goal<70?[goal/3,goal*2/3]:f.skyStops.map(n=>goal*n/100);
                check(c===goal&&a===Math.round(x)&&b===Math.round(y),'Масштаб '+goal);
            }
        }
        return {routes:count.size,first:marks(edge),last:marks(other)};
    });
    const read=()=>page.evaluate(()=>({
        marks:[1,2,3].map(k=>SkyFlight.goal(k)),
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
        for(let leg=1;leg<=3;leg++){
            const n=SkyFlight.goal(leg);
            collected.question=collected.points.peak=n-1;
            const before=SkyFlight.pending();
            collected.question=collected.points.peak=n;
            const at=SkyFlight.pending();
            if(leg<3)collected.question-=2;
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
    assert.deepEqual(trace,[[0,1,1,0],[0,2,2,0],[0,3,3,0]]);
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
    return {sample,first,trace,next,replay};
};
