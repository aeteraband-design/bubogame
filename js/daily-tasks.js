// На день выбираем конкретные условия, а в профиле храним только их коды.
// «c» — подбор монет, «p» — путь, «q» — ответы, «w» — победа.
const DailyTasks=(()=>{
    const short={
        A01:['p','signs',12,'На взлёт!','Поймай 12 новых значков темы'],
        A02:['c','pickups',3,'Золотой след','Подбери в небе 3 монетных значка'],
        A03:['c','found',10,'Первые монеты','Собери 10 монет в небе, включая Блиц'],
        A04:['p','tours',1,'Первый рубеж','Заверши один тур'],
        A05:['p','mix',1,'Двойной улов','За тур поймай 3 значка темы и монетный значок в небе'],
        A06:['c','coinTours',2,'Дважды в цель','В двух турах подбери в небе по монетному значку'],
        A07:['c','tourCash',8,'Богатый тур','За тур собери в небе 8 монет'],
        A08:['p','signTours',2,'Держи темп','В двух турах поймай по 3 значка темы'],
        A09:['c','tourPicks',3,'Три находки','За тур подбери в небе 3 монетных значка'],
        A10:['p','combo',1,'Всё успеть','За тур поймай 5 значков темы и 2 монетных значка в небе'],
        A11:['p','flightSigns',10,'На одном дыхании','За полёт поймай 10 значков темы'],
        A12:['c','bigCoin',4,'Крупная монета','Подбери в небе значок на 4 монеты или больше']
    };
    const long={
        N1:['c','found',35,'Полная копилка','Собери 35 монет в небе, включая Блиц'],
        N2:['c','pickups',15,'Искатель золота','Подбери в небе 15 монетных значков'],
        N3:['c','found',100,'Полная копилка','Собери 100 монет в небе, включая Блиц'],
        N4:['c','found',200,'Золотой запас','Собери 200 монет в небе, включая Блиц'],
        N5:['c','richTours',2,'Золотая пара','В двух турах подбери в небе по 3 монетных значка'],
        N6:['p','signs',33,'Выше облаков','Поймай 33 новых значка темы'],
        N7:['p','signs',75,'Дальний рейс','Поймай 75 новых значков темы'],
        N8:['p','signs',100,'Сотня в пути','Поймай 100 новых значков темы'],
        N9:['p','tours',4,'Четыре рубежа','Заверши 4 тура'],
        N10:['p','flightSigns',90,'Большой перелёт','За полёт поймай 90 значков темы'],
        N11:['w','wins',1,'Победный полёт','Победи в одном полёте'],
        N12:['w','smartWin',1,'Победа с умом','Победи, дав сегодня 5 верных ответов за полёт'],
        N13:['q','right',2,'Знаток','Дай 2 верных ответа'],
        N14:['q','best',3,'Три подряд','Ответь верно 3 раза подряд'],
        N15:['q','road',2,'Разминка','Дай 2 верных ответа до Блица'],
        N16:['q','blitz',4,'Мастер Блица','Дай 4 верных ответа за один Блиц'],
        N17:['q','sky',2,'На высоте','Дай 2 верных ответа за один подъём в небо'],
        N18:['q','firstRight',2,'С первого раза','Дважды ответь верно на первый вопрос в небе']
    };
    const menus=[
        ['pizza','burger','hotdog'],['pop','donut','candy'],['cocoa','bun'],
        ['apple','berry','nut'],['banana','pine','mango'],['dates','fig','water']
    ];
    // Событие, порог, подпись, запасной путь в новых знаках, нужный предмет.
    const maps=[
        [
            ['basket',3,'Собери пиццу, бургер и хот-дог',35],
            ['hazard',5,'Пройди 5 проёмов с огнём или водой без касания',35],
            ['link',3,'После пиццы долети до значка темы без урона 3 раза',35,'pizza']
        ],[
            ['basket',3,'Собери попкорн, пончик и сладкую вату',35],
            ['laserClear',2,'Дважды увернись от лазера дрона',35],
            ['link',3,'После лимонада долети до значка темы без урона 3 раза',50,'lemon']
        ],[
            ['basket',2,'Собери горячий шоколад и булочку',70],
            ['food',3,'Собери 3 кружки горячего шоколада',35,'cocoa'],
            ['link',5,'После шоколада долети до значка темы без урона 5 раз',50,'cocoa']
        ],[
            ['basket',3,'Собери яблоко, ягоды и орехи',70],
            ['hiveClean',1,'Облети улей, не разбудив пчёл',35],
            ['link',3,'После морса долети до значка темы без урона 3 раза',35,'juice'],
            ['swarm',1,'Разгони рой ШАЗАМом',35]
        ],[
            ['basket',3,'Собери банан, ананас и манго',35],
            ['toucanGate',3,'Пролети 3 арки с туканами без касания',35],
            ['bananaCatch',1,'Поймай банан от обезьянки',70],
            ['stone',1,'Отрази камень обезьянки щитом',35]
        ],[
            ['basket',3,'Собери финики, инжир и воду',35],
            ['cobraGate',5,'Пройди 5 арок с иллюзией кобры без касания',35],
            ['link',3,'После мятного чая долети до значка темы без урона 3 раза',50,'mint']
        ]
    ];
    const bankDay=day=>(Date.parse(day)-Date.UTC(2026,11,28))%(24*86400000)===0;
    const tiers=[[35,10],[200,20],[500,50],[1000,100]];
    const count=(arr,id)=>arr.filter(v=>v===id).length;
    // Случайность заданий не должна расходовать генератор карты или вопросов.
    function draw(day){
        let s=Math.floor(Date.parse(day)/86400000)>>>0;
        return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296};
    }
    function choose(ids,cost,random){
        let best=Infinity,chosen;
        for(const id of ids){
            const v=cost(id)+random();
            if(v<best){best=v;chosen=id}
        }
        return chosen;
    }
    function route(rows,history,random,next){
        let paths=rows.filter(x=>x.left>0);
        const paused=rows.filter(x=>x.paused||x.held);
        const saved=paused.filter(x=>x.left>0&&x.leftTours>1);
        if(saved.length)paths=saved;
        else if(paused.length){
            const future=next(rows).filter(x=>x.left>0);
            if(future.length)paths=future;
            else if(paused.some(x=>x.left>0))paths=paused.filter(x=>x.left>0);
        }
        const cities=[...new Set(paths.map(p=>p.city))];
        if(!cities.length)return null;
        const visits=history.slice(-6).map(v=>v.map);
        const city=choose(cities,i=>100*Number(i===visits.at(-1))+3*count(visits,i),random);
        const options=paths.filter(p=>p.city===city);
        return options.find(p=>p.current)||options.find(p=>p.held)||options.find(p=>p.topic===selectedTopic())||options[0];
    }
    // Считаем возможности одной пары, включая оставшиеся места под значки.
    // Для накопительной суммы можно захватить ещё один путь после победы,
    // если он доступен без покупки. Два приостановленных полёта не суммируем.
    function coinBudget(p){
        const full=SkyFlight.coinPlans.reduce((sum,plan)=>plan.reduce((n,offer)=>n+offer.coins,sum),0);
        const base=p.coinBase+(p.canContinue?full:0);
        return base+Math.floor(((PG.coinCarry||0)+base*skRank('coins')*2)/100);
    }
    function fits(id,p){
        if(!p)return ['A01','A02','A03','A04','N1','N2','N11'].includes(id);
        const b=p.legs.at(-1), road=p.legs.slice(0,-1), path=road.reduce((a,v)=>a+v,0), total=path+b;
        const lengths=ROUND_ENDS.slice(1).map((end,i)=>Math.max(0,end-Math.max(p.progress,ROUND_ENDS[i])));
        const [,key,n]=short[id]||long[id];
        switch(key){
            case 'flightSigns':case 'signs':return p.left>=n;
            case 'coinTours':return p.coinTours.filter(v=>v>0).length>=n;
            case 'richTours':return p.coinTours.filter(v=>v>=3).length>=n;
            case 'signTours':return lengths.filter(v=>v>=3).length>=n;
            case 'tours':return p.leftTours>=n;
            case 'mix':return lengths.some((v,i)=>v>=3&&p.coinTours[i]);
            case 'combo':return lengths.some((v,i)=>v>=5&&p.coinTours[i]>=2);
            case 'tourPicks':return p.coinTours.some(v=>v>=n);
            case 'tourCash':return p.coinCash.some(v=>v>=n);
            case 'bigCoin':return p.coinMax>=n;
            case 'smartWin':return total>=5;
            case 'right':return total>=n;
            case 'best':return total>=n+2;
            case 'road':return path>=n;
            case 'blitz':return b>=n;
            case 'sky':return Math.max(...road)>=n;
            case 'firstRight':return p.first.filter(Boolean).length>=n;
            case 'found':return coinBudget(p)>=n;
            case 'pickups':return p.coinPicks>=n;
            default:return true;
        }
    }
    function pick(day,first,history,rows,next){
        const random=draw(day),p=route(rows,history,random,next);
        const map=p?.city??-1,bank=!!p&&bankDay(day)&&fits('N1',p);
        const previous=history.filter(v=>v.map===map).map(v=>v.kind);
        let kind=-1,alt=0;
        if(p){
            kind=first&&map===0?1:choose(maps[map].map((_,i)=>i),i=>
                100*Number(i===previous.at(-1))+3*count(previous,i),random);
            alt=Math.min(p.left,maps[map][kind][3]);
        }
        const recentA=history.map(t=>t.a),recentN=history.map(t=>t.n);
        const easy=!!p&&first&&p.left>=5&&fits('N1',p);
        const choices=Object.keys(short).filter(id=>fits(id,p)&&(!bank||short[id][0]!=='c'));
        const a=easy?'A01':choose(choices,id=>100*Number(recentA.slice(-3).includes(id))+2*count(recentA,id),random)||'A04';
        const possible=Object.keys(long).filter(id=>fits(id,p)&&long[id][0]!==short[a][0]);
        const n=!p?'N11':bank||easy?'N1':choose(possible,id=>100*Number(recentN.slice(-5).includes(id))+
            25*Number(long[recentN.at(-1)]?.[1]===long[id][1])+
            9*history.filter(t=>t.a===a&&t.n===id).length+2*count(recentN,id),random)||'N11';
        const fallback=map<0?(short[a][0]==='p'?'A02':'A04'):null;
        return {a,n,map,kind,alt,first:easy,bank,fallback};
    }
    return {short,long,menus,maps,tiers,bankDay,pick};
})();
