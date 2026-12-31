// Для одноразового локального профиля. Пропусти урок и закрой окно целей.
// const test = require('./tests/check-daily-payout.cjs');
// await page.evaluate(test);  // обычный день либо «Копилка» по местной дате
// На 28.12.2026 и далее через 24 дня можно остановиться на ступени:
// const expected = await page.evaluate(test, {to: 200});
// После загрузки страницы и входа в меню того же профиля:
// await page.evaluate(test, {step: 'continue', expected, to: 1000});
// После смены местного дня — {step: 'tomorrow', expected: <последний результат>}.
// Режимы jump, skill, practice, shop запускать на отдельных профилях.
// В особый день v2 проверяется парами legacy → oldPaid и legacyOpen → partial.
// Между вызовами пары перезагрузи страницу под тем же локальным профилем.
// Монеты начисляем напрямую через обработчик подбора. Число доступных
// значков за реальный полёт и время прохождения здесь не оцениваются.
module.exports = async function checkDailyPayout({step='full', to=1001, expected}={}) {
    const assert = (ok, text) => { if (!ok) throw Error(text); };
    const eq = (actual, wanted, label) => assert(JSON.stringify(actual)===JSON.stringify(wanted),
        label+' — ожидалось '+JSON.stringify(wanted)+', получено '+JSON.stringify(actual));
    const day = todayKey(), book = pfAwards.record;
    const bank = (Date.parse(day)-Date.UTC(2026,11,28)) % (24*86400000) === 0;
    const gift = n => !bank || n<200 ? 0 : n<500 ? 10 : n<1000 ? 40 : 90;
    const medalsState = () => pfLoad('bubo_medals_v2',{got:{},counts:{}});
    const read = () => {
        const d=pfTodayXp(), r=book(), m=medalsState();
        return {
            day, coins:coinsGet(), earned:PS.coins, found:d.found||0, pickups:d.pickups||0,
            signs:d.flightQuestions, xp:PG.xp, total:r.total, days:r.days, last:r.last,
            paid:r.paid, extra:r.extra||0, triple:r.triple, m41:m.got[41]||0, m42:m.got[42]||0,
            progress:m.counts[42]||0, attempts, free:FlightAttempts.free(), paidAttempts,
            reserve:savedGiftAttempt(), price:attemptPrice(), used:!!shopStock().attemptUsed
        };
    };
    function stable() {
        const before=read();
        for(let i=0;i<2;i++){
            pfAwards.goals(pfTodayXp(),book());
            pfAwards.update();
            medals.sync(true);
        }
        eq(read(),before,'Повтор чтения, начисления и синхронизации');
        assert(!BuboStorage.stopped,'Запись профиля остановлена');
        return before;
    }
    function pickup(amount) {
        const before=pfTodayXp().found||0;
        eq(pfFlightCoins(amount),amount,'Сумма подбора');
        eq(pfTodayXp().found,before+amount,'Только дорожные монеты');
    }
    function reach(amount) {
        while((pfTodayXp().found||0)<amount)pickup(Math.min(6,amount-(pfTodayXp().found||0)));
    }
    function completed(n) {
        const r=stable();
        eq([r.found,r.coins,r.earned,r.extra],[n,n+25+gift(n),n+25+gift(n),gift(n)],'Итог при '+n);
        eq([r.paid,r.total,r.triple,r.progress],[[true,true,true],100,true,100],'Три зачёта, 100 испытаний');
        const card=pfAwards.goals(pfTodayXp(),book())[2];
        eq(card.bank||null,bank?{earned:10+gift(n),found:n}:null,'Фактические суммы на карточке');
        assert(r.m41 && r.m42,'Нужны медали №41 и №42');
        eq([r.days,r.last,r.attempts,r.reserve,r.price],[1,day,2,0,350],'Календарь и попытки');
        eq(topicFlight().points.coins,n,'В итог полёта входят только подборы');
        eq(pfLoad(PG_KEY,{}).daily?.found,n,'Сохранение подбора');
        eq(pfLoad(PS_KEY,{}).coins,r.earned,'Сохранение статистики дохода');
        return r;
    }
    assert(['localhost','127.0.0.1','[::1]'].includes(location.hostname) && !BuboStorage.activeVkId &&
        !gameActive && !tutorialSession && !BuboStorage.stopped && pfGet()?.tutorialSkipped &&
        FLIGHT_GOAL===100 && !route.pending && !route.draw,'Нужен изолированный локальный профиль после пропуска урока');
    eq(DailyTasks.bankDay(day),bank,'Местная дата копилки');
    if(step==='check' || step==='continue') {
        eq(read(),expected,'Состояние после перезагрузки');
        if(step==='check')return stable();
    } else if(step==='tomorrow') {
        assert(Date.parse(day)-Date.parse(expected.day)===86400000 && expected.signs===35 && expected.days===1,'Нужен следующий день после первой тройки');
        checkDailyReset();
        eq([coinsGet(),PS.coins,pfTodayXp().found||0,pfTodayXp().flightQuestions],
            [expected.coins,expected.earned,0,0],'Смена дня не даёт денег и не переносит подборы');
        eq(book().days,1,'Вход без «?»');
        collectFlightQuestion();
        eq([book().days,coinsGet(),savedGiftAttempt()],[1,expected.coins,0],'Значок темы не даёт подарок');
        pfAwards.update('skySign');
        pfAwards.update('skySign');
        const r=stable();
        eq([r.days,r.last,r.signs,r.reserve,r.attempts,r.price],[2,day,1,0,2,350],'Второй день без добавочной попытки');
        eq([r.paid,r.total,r.extra,r.coins],[[false,false,false],100,0,expected.coins+10],'Новые места, без повторного начисления');
        eq([r.m41,r.m42],[expected.m41,expected.m42],'Награды не переоткрыты');
        return r;
    } else if(step==='partial') {
        const r=stable();
        assert(bank && r.found===20 && r.coins===30 && r.total===99,'Нужен снимок с двумя оплаченными местами v2');
        eq(r.paid,[true,true,false],'Два прежних зачёта');
        reach(35);
        const first=stable();
        eq([first.coins,first.progress,first.total,first.triple,first.extra],[55,100,100,true,0],'Третье место после перехода');
        assert(first.m41 && first.m42,'Обе медали после перехода');
        reach(200);
        const last=stable();
        eq([last.coins,last.earned,last.total,last.extra],[230,230,100,10],'Следующая ступень той же цели');
        return last;
    } else if(step==='oldPaid') {
        const r=stable();
        assert(!pfAwards.goals(pfTodayXp(),book())[2].bank,'Оплаченное старое задание без ступеней');
        assert(bank && r.paid[2] && r.found===240 && r.coins===260 && r.total===3,'Снимок оплаченного дня v2');
        reach(1001);
        const later=stable();
        eq([later.coins,later.earned,later.total,later.paid,later.extra],[1021,1021,3,r.paid,0],'Старая тройка без новых доплат');
        return later;
    } else {
        assert(coinsGet()===5 && PS.coins===5 && !PG.xp && book().days===1 && !book().total &&
            !FlightAttempts.occupied().length && attempts===2 && !paidAttempts && !shopStock().attemptUsed,
            'Сценарий требует нового профиля');
        assert(FlightAttempts.start(),'Первая попытка');
        FlightRing.state();
        if(step==='practice') {
            collected.quiz.practice=true;
            const before=read();
            eq(pfFlightCoins(35),0,'Подбор в тренировке');
            collectFlightQuestion();
            pfAwards.update('skySign');
            eq(stable(),before,'Тренировка без календаря и наград');
            return before;
        }
        if(step==='legacy'||step==='legacyOpen') {
            assert(bank,'Для старой копилки нужен особый день');
            const paid=step==='legacy', found=paid?240:20;
            const old={v:2,day,paid:[true,true,paid],total:paid?3:99,days:1,last:day,triple:paid,reserve:false};
            BuboStorage.setItem(pfAwards.key,JSON.stringify(old));
            PG.daily={day,flightXp:20,flightQuestions:10,wins:0,quiz:0,found,pickups:paid?50:5};
            PG.xp=20;
            coinsAdd(found+(paid?20:10)-5);
            medals.daily(old.total,paid);
            pfSaveProg();
            assert(StorageManager.saveLocal(),'Старый профиль v2');
            return read();
        }
        if(step==='jump' || step==='skill') {
            assert(bank,'Для проверки ступеней нужен особый день');
            coinsAdd(1000);
            pfAwards.update();
            eq([coinsGet(),pfTodayXp().found||0,book().total],[1005,0,0],'Прочие доходы не засчитываются');
            if(step==='skill') {
                PG.sk.coins=10;
                for(let i=0;i<5;i++)eq(pfFlightCoins(5),6,'Прибавка навыка');
                eq([pfFlightCoins(4),pfTodayXp().found,PG.coinCarry],[4,34,80],'Сохранённая доля монеты');
                eq([pfFlightCoins(1),PG.coinCarry],[2,0],'Целая монета за накопленные доли');
                eq([pfTodayXp().found,coinsGet(),book().total],[36,1051,1],'Первый порог с «Монетным нюхом»');
            } else {
                reach(34);
                eq([coinsGet(),book().total],[1039,0],'До первого порога');
                // Синтетически пересекаем все четыре ступени одним зачислением.
                pickup(969);
                eq([coinsGet(),book().total,book().extra],[2108,1,90],'Один зачёт и всего 100');
            }
            const r=stable();
            eq([r.days,r.reserve,r.progress,r.paid],[1,0,1,[false,false,true]],'Монеты не дают день календаря');
            return r;
        }
        assert(['full','shop'].includes(step),'Неизвестный шаг теста');
        collectFlightQuestion();
        eq([book().days,coinsGet()],[1,5],'Первый подарок уже получен при входе');
        pfAwards.update('skySign');
        const r=book(), d=pfTodayXp();
        eq([r.days,d.tasks.a,d.tasks.n,d.tasks.map,d.tasks.kind,d.tasks.alt,d.tasks.first,d.tasks.bank],
            [1,'A01','N1',0,1,35,true,bank],'Задания первого дня');
        // До суммарного порога осталось три задания, полной тройки ещё не было.
        r.total=97;
        BuboStorage.setItem(pfAwards.key,JSON.stringify(r));
        medals.daily(97,false);
        for(let i=2;i<=4;i++)collectFlightQuestion();
        applySecretChange(-1);
        collectFlightQuestion();
        eq([d.flightQuestions,book().total,coinsGet()],[4,97,5],'Повтор знака после штрафа');
        collectFlightQuestion();
        eq([book().paid,coinsGet()],[[true,false,false],10],'Пятый новый знак');
        for(let i=6;i<=35;i++)collectFlightQuestion();
        eq([book().paid,coinsGet(),book().total],[[true,true,false],15,99],'Запасной путь карты');
        reach(34);
        const before=stable();
        eq([before.coins,before.total,before.m41,before.m42],[49,99,0,0],'До 35 монет');
        pickup(1);
        completed(35);
    }
    if(step==='shop') {
        // За 35 подобранных монет, 3 задания и первый день хватает ровно на скидку.
        const lose=()=>{assert(FlightAttempts.start(),'Продолжение');FlightAttempts.loss();};
        lose();lose();
        eq([attempts,coinsGet(),attemptPrice()],[0,60,60],'Первый подарок дополняет 55 до 60');
        const buy='#shGrid button[data-sh="a1"]';
        openShop();
        try {
            assert(document.querySelector(buy),'За 60 можно купить');
            const btn=()=>document.querySelector(buy).click();
            btn();btn();
            if(navigator.locks)await navigator.locks.request(SHOP_STOCK_KEY,()=>{});
        } finally { closeShop(); }
        const r=stable();
        eq([r.coins,r.earned,r.attempts,r.paidAttempts,r.price,r.used,r.found,r.total],
            [0,60,1,1,350,true,35,100],'Покупка не меняет статистику дохода и счётчик испытания');
        lose();
        const spent=stable();
        eq([spent.attempts,spent.paidAttempts,spent.price,spent.used],[0,0,350,true],'Повторной скидки нет');
        return spent;
    }
    assert(Number.isSafeInteger(to) && to>=pfTodayXp().found && to<=2000,'Неверный порог');
    const start=completed(pfTodayXp().found);
    for(const n of [199,200,499,500,999,1000,to]){
        if(n<=pfTodayXp().found || n>to)continue;
        reach(n);
        const after=completed(n);
        eq([after.m41,after.m42],[start.m41,start.m42],'Ступени не переоткрывают медали');
    }
    return completed(to);
};
