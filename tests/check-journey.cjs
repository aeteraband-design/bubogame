// Сверка записи одного полёта на чистом профиле, без покупок и пауз вне журнала.
// node tests/check-journey.cjs .tmp/ГГГГ-ММ-ДД/branches/journey/direct [--json] [--lesson]
// Для --lesson нужен journey-entry.json с регистрацией, концом урока и перезагрузкой.
// Читаем только локальные записи пилота. Не запускаем игру и не пишем в сохранение.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

function checkJourney({route, questions, pauses, verify, onboarding}) {
    const {events, funds, ticks, obs, answers, daily} = route;
    const {initial, reloaded} = verify;
    const start = events[0];
    const sum = (arr,fn) => arr.reduce((n,x)=>n+fn(x),0);
    const seconds = (t,cutoff=t) => Math.round((t/60 + sum(questions,x=>x.q.t<cutoff?x.ms:0)/1000 +
        sum(pauses,x=>x.s.t<cutoff?x.ms:0)/1000)*100)/100;
    if (onboarding!==undefined) {
        const {entry,lesson,return:restored}=onboarding;
        assert.ok(entry.profile && entry.lessons,'Ожидался первый выбор обучения');
        for (const [step,money,keys] of [[entry,0,0],[lesson,50,1],[restored,50,1]]) {
            assert.deepEqual([step.coins,step.xp,step.keys.keys],[money,money,keys],'Награда за урок');
            assert.deepEqual([step.stats,step.journal,step.n,step.attempts,step.trialStart],
                [0,0,0,2,null],'Урок затронул обычный полёт');
        }
        assert.ok(!lesson.lessons && !restored.lessons && restored.keys.lesson,'Урок не завершён');
        assert.deepEqual([start.coins,start.xp],[restored.coins,restored.xp],'Баланс изменился до старта');
    } else {
        assert.equal(start.coins,0,'Нужен старт с пустым кошельком');
        assert.equal(start.xp,0,'Нужен чистый профиль');
    }
    assert.ok(obs.complete && obs.won,'Нет итога полёта');
    assert.equal(sum(Object.values(ticks),x=>x),obs.t,'Не совпадает длительность этапов');
    assert.equal(questions.length,answers.length,'Разное число открытых карточек и ответов');
    assert.equal(new Set(answers.map(x=>String(x.id))).size,answers.length,'Повтор вопроса');
    assert.equal(new Set(answers.map(x=>x.key)).size,answers.length,'Повтор события');
    assert.equal(initial.history,answers.length,'Нет ответа в истории');
    const legs = (events.some(e=>e.leg===4)||questions.some(e=>e.q.leg===4)?[1,2,4,3]:[1,2,3]).map(leg=>({leg,opened:0,right:0,coins:0,xp:0,times:[]}));
    for (const [j,{q,picked,ms}] of questions.entries()) {
        const a = answers[j], row = legs.find(v=>v.leg===q.leg);
        assert.equal(q.key,a.key,'Порядок выдачи');
        assert.equal(q.id,a.id,'Карточка и журнал');
        assert.equal(picked.ok,a.ok,'Результат на экране');
        assert.equal(q.leg===3,!!a.blitz,'Этап Блица');
        assert.ok(ms>=0 && q.t===picked.t,'Полёт остановлен на время ответа');
        if(!a.ok)assert.equal(a.coins+a.xp,0,'Выплата за ошибку');
        row.opened++;
        row.right+=Number(a.ok);
        row.coins+=a.coins;
        row.xp+=a.xp;
        row.times.push(Math.round(q.elapsed*100)/100);
    }
    const income={pickups:0,answers:0,goals:0,levels:0};
    let balance=start.coins;
    for(const [tick,,before,amount,after,source] of funds){
        const owner=source.join(' ');
        const kind=owner.includes('recordFlightCoins')?'pickups':owner.includes('pfLevelUp')?'levels':
            owner.includes('achievements.js')?'goals':owner.includes('flight-questions.js')?'answers':null;
        assert.ok(kind,'Неизвестный источник монет на шаге '+tick);
        assert.equal(before,balance,'Разрыв кошелька на шаге '+tick);
        assert.equal(before+amount,after,'Начисление на шаге '+tick);
        balance=after;
        income[kind]+=amount;
    }
    assert.equal(income.pickups,daily.found,'Подборы за день');
    assert.equal(income.answers,sum(answers,x=>x.coins),'Выплаты за ответы');
    assert.equal(income.pickups+income.answers,initial.coinsFlight,'Монеты в окне итога');
    assert.equal(balance,obs.coins,'Конечный баланс');
    assert.equal(daily.quiz,sum(answers,x=>x.xp),'Опыт за ответы');
    assert.equal(daily.flightXp+daily.quiz,obs.xp-start.xp,'Опыт обычного полёта');
    assert.equal(obs.xp-start.xp,initial.xpFlight,'Опыт на финише');
    for(const k of ['coins','level','xp','pts','attempts','spins','golden','topic','map','tag']){
        assert.deepEqual(initial[k],obs[k],'Открытие итога изменило '+k);
        assert.deepEqual(reloaded[k],initial[k],'Повторный вход изменил '+k);
    }
    for(const k of ['keys','history'])assert.deepEqual(reloaded[k],initial[k],'После загрузки изменились '+k);
    assert.equal(initial.result.total,obs.current,'Очки за полёт');
    const ascents=new Set(events.filter(x=>x.phase==='up' && (x.leg===1||x.leg===2||x.leg===4)).map(x=>x.n));
    const checkpoints=events.filter(x=>x.why==='sign' && (x.n%10===0||x.n===obs.goal||ascents.has(x.n)))
        .map(x=>({sign:x.n,seconds:seconds(x.t),coins:x.coins,xp:x.xp,score:x.current,hp:x.hp}));
    return {map:obs.mapName,topic:obs.topic,seed:obs.origin,checks:checkpoints,legs,income,
        ...(onboarding?{lesson:{coins:start.coins,xp:start.xp,keys:onboarding.lesson.keys.keys}}:{}),
        finish:{seconds:seconds(obs.t,Infinity),coins:balance,xp:obs.xp,level:obs.level,points:obs.pts,
            score:obs.current,stars:initial.result.stars,attempts:obs.attempts,keys:initial.keys.keys}};
}
module.exports=checkJourney;
if(require.main===module){
    const folder=process.argv[2];
    if(!folder)throw Error('Укажи папку с route.json, questions.json, pauses.json и verify.json');
    const read=file=>JSON.parse(fs.readFileSync(path.join(folder,file+'.json'),'utf8'));
    const result=checkJourney({route:read('route'),questions:read('questions'),pauses:read('pauses'),verify:read('verify'),
        onboarding:process.argv.includes('--lesson')?read('journey-entry'):undefined});
    if(process.argv.includes('--json'))console.log(JSON.stringify(result,null,2));
    else {
        console.log(result.map,result.topic,result.seed,'· модельное время в секундах');
        console.table(result.checks);
        console.table(result.legs.map(row=>({...row,times:row.times.join(' ')})));
        console.table([result.income]);
        console.table([result.finish]);
    }
}
