// Одноразовый профиль после пропуска урока и закрытия целей.
// await require('./tests/check-daily-exhaustion.cjs')(page)
// Заполняем журнал до последней карточки. Бронь, ответ, новый значок,
// смена попытки, начисления и перезагрузка проходят через игру.
module.exports = async function checkDailyExhaustion(page) {
    const assert = require('node:assert/strict');
    async function reload() {
        await page.reload({waitUntil:'domcontentloaded'});
        await page.tap('#blGo.ready');
        await page.waitForSelector('#startBtn:visible');
        await page.evaluate(() => qzLoadBank());
    }
    const setup = await page.evaluate(async () => {
        await qzLoadBank();
        let checks = 0;
        function check(ok, text) { if (!ok) throw Error(text); checks++; }
        check(!gameActive && pfGet()?.tutorialSkipped && !FlightAttempts.occupied().length &&
            !Object.keys(route.journal).length && FLIGHT_GOAL===100 && attempts===2, 'Нужен новый профиль');
        const day=todayKey(), R=pfAwards, d=pfTodayXp();
        const awards={...R.record(),day,last:day,days:4,paid:[true,true,false],total:99};
        const task=n=>d.tasks={a:'A01',map:0,kind:0,alt:35,n,counts:{mapSigns:35}};
        const goal=()=>R.goals(d,R.record())[2];
        const changed=()=>{R.menuReady();return !!d.tasks.signWin};
        pfStore(R.key,awards);
        d.wins=1;d.flightQuestions=35;
        d.answers={right:1,road:1,best:1,run:0};
        const coins=coinsGet();
        route.journal=Object.fromEntries(QUIZ_QUESTIONS.map(q=>{
            const key='old/'+q.id;
            return [q.id,{key,theme:q.theme,topic:q.theme,lvl:q.lvl,wanted:q.lvl,reserved:1,shown:2,answered:3,
                result:{key,id:q.id,blitz:0,ok:true,timeout:false,coins:5,xp:3,chosen:q.correct,wanted:q.lvl,actual:q.lvl,tour:3,ms:1}}];
        }));
        for(let i=12;i<=18;i++){
            const t=task('N'+i);
            check(changed() && t.n==='N'+i && t.signWin.day===day && !goal().done && goal().coins===10,'Замена N'+i);
            const first=JSON.stringify(t);R.update();R.menuReady();
            check(JSON.stringify(t)===first && !goal().paid && coinsGet()===coins,'Старая победа или повтор N'+i);
            task(t.n).legacy=[false,false,true];check(!changed(),'Старый слот');
            task(t.n).bank=true;check(!changed(),'Копилка');
            pfStore(R.key,{...awards,paid:[true,true,true]});task(t.n);check(!changed(),'Оплаченный слот');
            pfStore(R.key,awards);
        }
        task('N11');check(!changed(),'Обычная победа');
        task('N13');d.answers.right=2;check(!changed(),'Уже выполнено');d.answers.right=1;
        d.day='2000-01-01';check(!changed(),'Другой день');d.day=day;
        qzBankReady=false;check(!changed(),'Банк ещё грузится');qzBankReady=true;
        attempts=0;check(!changed(),'Нет попыток');attempts=1;
        route.pending=true;check(!changed(),'Идёт начисление');route.pending=false;
        check(FlightAttempts.start(),'Старт');
        const s=FlightRing.state(),key=PairBook.key(route.current,selectedTopic());
        s.practice=true;check(!changed(),'Тренировка');delete s.practice;
        collected.question=collected.points.peak=100;
        check(!DailyRoutes.available().some(r=>r.left>0) && changed(),'Новый маршрут только после победы');
        collected.question=collected.points.peak=12;
        task('N12').runs={[key]:{uid:s.uid,answers:5}};
        d.tasks.counts.flightAnswers=5;
        check(!changed(),'Можно победить с пятью верными');
        const prior=structuredClone(d);
        DailyProgress.track(prior.tasks,'win');
        check(DailyProgress.goals(prior,awards)[2].done,'Победа с пятью верными');
        FlightAttempts.loss();
        check(!changed(),'Не менять после потери последней попытки');
        attempts=2;
        check(!changed(),'После потери попытки осталось пять верных');
        d.tasks.runs[key].uid='другой';
        check(changed(),'Пять верных принадлежат прежнему полёту');
        check(FlightAttempts.start(),'Продолжение');
        task('N13');
        const q=QUIZ_QUESTIONS[0];
        delete route.journal[q.id];
        AnswerLog.changed(route.journal);
        check(!changed(),'Есть вопрос');
        const ev={key:s.uid+'/q1',tour:1,lvl:q.lvl,at:12,time:0,seed:1,sky:1};
        s.queue.push(ev);
        check(FlightQuestions.reserve(s,ev).id===q.id && !changed(),'Бронь до показа');
        FlightQuestions.show(ev);
        check(!changed(),'Показанная карточка ещё без ответа');
        const wrong=(ev.order.indexOf(q.correct)+1)%4;
        gameActive=true;
        check(FlightQuestions.decide(s,ev,wrong,ev.ready+1) && !ev.result.ok && !changed(),'Ответ до выхода в меню');
        FlightQuestions.advance(s);
        gameActive=false;
        check(!goal().done && !goal().paid && !d.tasks.signWin,'До стабильного меню');
        pfSaveProg();
        check(StorageManager.saveLocal(),'Запись перед F5');
        return {checks,coins:coinsGet(),day,uid:s.uid};
    });
    await reload();
    await page.waitForFunction(()=>!!PG.daily?.tasks?.signWin);
    const uid = await page.evaluate(({day,uid})=>{
        const R=pfAwards,d=pfTodayXp(),goal=()=>R.goals(d,R.record())[2];
        const s=collected.quiz;
        if(!s||s.uid!==uid||d.tasks.signWin.day!==day||d.tasks.n!=='N13'||goal().done)throw Error('После F5');
        collected.question=collected.points.peak-1;
        collectFlightQuestion();
        if(goal().parts[0][2])throw Error('Повтор после штрафа');
        collectFlightQuestion();
        if(!goal().parts[0][2]||goal().done)throw Error('Нужен новый значок и победа');
        const id=selectedTopic();
        chooseCity(0,false,'memes');
        if(!FlightAttempts.start()||FlightRing.state().uid===s.uid||goal().parts[0][2])throw Error('Значок другой пары');
        R.update('win');
        if(goal().paid||goal().done)throw Error('Победа другого полёта');
        FlightAttempts.release(collected);
        chooseCity(0,false,id);
        if(!goal().parts[0][2]||collected.quiz.uid!==s.uid)throw Error('Возврат к первой паре');
        FlightAttempts.loss();
        pfSaveProg();
        if(!StorageManager.saveLocal())throw Error('Запись после потери попытки');
        return s.uid;
    },setup);
    await reload();
    const reward = await page.evaluate(uid=>{
        const R=pfAwards,d=pfTodayXp(),goal=()=>R.goals(d,R.record())[2];
        if(!FlightAttempts.start()||FlightRing.state().uid!==uid||!goal().parts[0][2])throw Error('Потерян значок');
        const before=coinsGet();
        collected.question=collected.points.peak=FLIGHT_GOAL;
        collected.quiz.complete=true;
        cityFinish();
        R.update();R.menuReady();cityFinish();
        const r=R.record();
        if(!StorageManager.saveLocal()||!goal().paid||!goal().done)throw Error('Задание не оплачено');
        return {extra:coinsGet()-before,coins:coinsGet(),total:r.total,triple:r.triple,paid:r.paid};
    },uid);
    assert.equal(reward.extra,10);
    assert.equal(reward.total,100);
    assert.equal(reward.triple,true);
    assert.deepEqual(reward.paid,[true,true,true]);
    await reload();
    const again = await page.evaluate(()=>{
        pfAwards.update();pfAwards.menuReady();
        const r=pfAwards.record(),m=pfLoad('bubo_medals_v2',{});
        return [coinsGet(),r.total,r.paid[2],!!m.got?.[41],!!m.got?.[42]];
    });
    assert.deepEqual(again,[reward.coins,100,true,true,true]);
    return {setup,reward,again};
};
