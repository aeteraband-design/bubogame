// Из чистого меню. await page.evaluate(require('./tests/check-daily-rotation.cjs')).
// Настоящий прогноз для первого пути, затем виртуальные даты и варианты открытия карт.
module.exports=async function checkDailyRotation(){
    if(gameActive||tutorialSession||FLIGHT_GOAL!==100)throw Error('Нужно меню при длине 100');
    await qzLoadBank();
    const check=(v,s)=>{if(!v)throw Error(s)};
    const {pick,short,long,maps}=DailyTasks;
    const path=DailyRoutes.available().find(p=>p.current&&p.left===100);
    check(path?.coinBase===192&&path.legs.join()==='3,3,3,5'&&path.canContinue,'Нужен новый профиль');
    const date=i=>new Date(Date.UTC(2026,11,27+i)).toISOString().slice(0,10);
    const all=maps.map((_,city)=>({...path,city,current:city===0}));
    const empty=()=>[];
    const first=pick(date(0),true,[],[path],empty);
    check(first.first&&first.a==='A01'&&first.n==='N1'&&first.kind===1&&first.alt===35&&!first.bank,'Первый день');
    const ids=new Set(),variants=new Set();
    let sets=0,banks=0;
    for(let mask=0;mask<32;mask++){
        const rows=all.filter(p=>!p.city||(mask&(1<<(p.city-1))));
        const history=[],seen=new Set();
        for(let i=0;i<180;i++){
            const t=pick(date(i),i===0,history,rows,empty);
            const tag=mask+' '+date(i),prev=history.at(-1),last=history.findLast(v=>v.map===t.map);
            check(rows.some(p=>p.city===t.map)&&!t.fallback,'Карта '+tag);
            check(!last||last.kind!==t.kind,'Повтор на карте '+tag);
            check(rows.length<2||t.map!==prev?.map,'Повтор карты '+tag);
            check(t.alt===maps[t.map][t.kind][3],'Порог на карте '+tag);
            check(t.bank===(i%24===1)&&(!t.bank||t.n==='N1'),'Дата копилки '+tag);
            check(short[t.a][0]!==long[t.n][0]&&t.a!==prev?.a,'Дублирование заданий '+tag);
            if(i%30===0)check(JSON.stringify(t)===JSON.stringify(pick(date(i),i===0,history,rows,empty)),'Повторный подбор '+tag);
            if(t.bank)banks++;
            ids.add(t.a);ids.add(t.n);variants.add(t.map+'-'+t.kind);seen.add(t.map);
            history.push(t);
            if(history.length>24)history.shift();
            sets++;
        }
        check(seen.size===rows.length,'Не задействована вся ротация карт '+mask);
    }
    check(ids.size===30&&variants.size===20,'Неполная ротация '+ids.size+'/'+variants.size);
    const paused={...all[4],paused:true,held:true,canContinue:false,progress:66,left:34,leftTours:3,
        coinBase:92,coinPicks:16,coinCash:[0,0,0,0,8,36,48],coinTours:[0,0,0,0,2,6,8],
        legs:[0,0,0],first:[false,false]};
    const late={...paused,progress:99,left:1,leftTours:1,coinPicks:0,coinBase:0,coinMax:0,
        coinCash:Array(7).fill(0),coinTours:Array(7).fill(0)};
    const history=[];
    for(let i=0;i<180;i++){
        const day=date(i);
        const t=pick(day,false,history,[all[0],paused],empty);
        check(t.map===4&&t.alt===34,'Не учтена пауза '+day);
        check(!['N3','N4','N7','N8','N9','N10','N12'].includes(t.n)&&long[t.n][0]!=='q','Недоступная цель '+day);
        const one=pick(day,false,history,[late],empty);
        check(one.map===4&&one.alt===1&&one.a==='A04'&&one.n==='N11'&&!one.bank,'Один знак '+day);
        const end=pick(day,false,history,[{...late,left:0,leftTours:0,progress:100}],empty);
        check(end.map===-1&&end.fallback&&end.n==='N11'&&!end.bank,'Только финал '+day);
        const next=pick(day,false,history,[{...late,canContinue:true}],()=>[all[1]]);
        check(next.map===1&&next.alt>=35,'Новая карта после финала '+day);
        history.push(t);
        if(history.length>24)history.shift();
    }
    return {sets,banks,common:ids.size,variants:variants.size,paused:4*180};
}
