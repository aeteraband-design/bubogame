// Снимок для подбора испытаний. Не открывает пары, не резервирует вопросы
// и не запускает загрузку. Один обход банка на все карты, только по запросу.
const DailyRoutes=(()=>{
    function stock(){
        if(!qzBankReady)return null;
        const counts={all:0};
        for(const q of FlightQuestions.eligible('all')){
            counts.all++;
            counts[q.theme]=(counts[q.theme]||0)+1;
        }
        return counts;
    }
    function reservation(s){
        const e=s?.queue?.[0],entry=e?.id&&route.journal[e.id];
        if(!entry||entry.key!==e.key||entry.result||e.result)return null;
        return e;
    }
    // Раскладка колец и базовая скорость из SkyFlight. Для уже начатой
    // минуты не обещаем обязательного ускорения или ШАЗАМа.
    const normal=[30,73,93],final=[24,32,39,46,54];
    const played=(s,progress,f)=>s?.skyDone??SkyFlight.legs(f).reduce((mask,leg)=>
        progress>SkyFlight.goal(leg,f)?mask|(1<<(leg-1)):mask,0);
    const lastMark=k=>((k.distance||0)+Math.max(0,60-k.elapsed)*60*3.03-206)/54;
    function reachable(k){
        if(k.phase==='down')return 0;
        const costs=k.leg===3?final:normal;
        const ahead=k.elapsed<60?Math.max(0,1+Math.floor(lastMark(k))-(k.first||0)):0;
        let marks=k.collected+ahead,n=k.opened;
        while(n<costs.length&&marks>=costs[n])marks-=costs[n++];
        // В обычном подъёме первый вопрос доступен и в 0:00 без кольца.
        return Math.max(n-k.opened,Number(k.leg!==3&&!k.opened),
            Number(k.phase==='question'||k.phase==='unlock'));
    }
    function forecast(s,progress,pool,now,f){
        const path=SkyFlight.legs(f),cap=FlightQuestions.plan().length;
        const legs=Array(path.length+1).fill(0),first=Array(path.length).fill(false);
        const k=s?.sky,ev=reservation(s);
        const expired=!!ev?.deadline&&ev.deadline<=now;
        const review=k?.phase==='question'&&(!!s.queue[0]?.result||!!s.returning);
        const done=played(s,progress,f);
        let asked=s?.asked||0;
        if(!s?.blitz&&!s?.finishing){
            for(let i=0;i<path.length;i++){
                const leg=path[i];
                if((done&(1<<(leg-1)))||k?.leg===3||path.indexOf(k?.leg)>i)continue;
                const current=k?.leg===leg;
                // Открытая карточка уже исключена из свободного банка. После
                // ответа asked изменился, а opened дождётся закрытия разбора.
                const own=Number(current&&!!ev);
                const opened=current?k.opened+Number(review):0;
                const spare=Math.max(asked||own?0:1,pool-cap);
                let free=pool<2?0:Math.min(3,Math.ceil(spare/(path.length-i)));
                if(current)free=Math.min(free,Math.max(0,Math.min(k.limit-opened,
                    reachable(k)-Number(review))-own));
                legs[i]=free+Number(own&&!expired);
                first[i]=legs[i]>0&&!opened&&!(own&&expired);
                pool-=free;
                asked+=free+own;
            }
        }
        if(!(done&4)){
            const b=s?.blitz,answered=s?.blitzAsked||0;
            const own=Number(!!ev?.blitz);
            let limit=b&&!b.awaitingBank?(b.initialSize??b.size):cap;
            if(k?.leg===3){
                const remaining=reachable(k)-Number(review);
                if(SkyFlight.collectionEnded(s)&&b)limit=Math.min(limit,b.size);
                limit=Math.min(limit,answered+remaining);
            }
            legs[path.length]=Math.max(0,Math.min(pool+own,limit-answered)-Number(own&&expired));
        }
        return {legs,first};
    }
    // Тур определяет значок темы, открывший небо. На границе это предыдущий
    // тур, в том числе VII при 100/100. Номер группы задаёт только номинал.
    const coinRound=(leg,f)=>roundAt(SkyFlight.goal(leg,f)-1);
    function coins(f,progress,s){
        const coinTours=Array(ROUND_GOAL).fill(0),coinCash=Array(ROUND_GOAL).fill(0);
        const done=played(s,progress,f),k=s?.sky;
        let coinPicks=0,coinBase=0,coinMax=0;
        const path=[...SkyFlight.legs(f),3];
        SkyFlight.coinsFor(f).forEach((plan,i)=>{
            const leg=path[i];
            if((done&(1<<(leg-1)))||path.indexOf(k?.leg)>i||s?.finishing||(s?.blitz&&leg!==3))return;
            const active=k?.leg===leg;
            if(active&&(k.phase==='down'||k.elapsed>=60))return;
            const tour=coinRound(leg,f),last=active?lastMark(k):Infinity;
            const layout=active?SkyFlight.coinPlan(k,f):plan;
            layout.forEach(({group,part,coins,shift=0},index)=>{
                // Выданное место расходуется даже при промахе. В старой паузе
                // до переноса монет часть индексов уже могла пройти без выдачи.
                if(f?.coins?.[group]>part)return;
                if(active&&(index<k.bonus||index*7+4.5+shift>last))return;
                coinTours[tour]++;coinCash[tour]+=coins;
                coinPicks++;coinBase+=coins;coinMax=Math.max(coinMax,coins);
            });
        });
        return {coinPicks,coinBase,coinMax,coinTours,coinCash};
    }
    function blocked(){
        return tutorialSession||BuboStorage.stopped||FLIGHT_GOAL<70||route.pending||route.draw;
    }
    function routes(counts,free,after=null,spent=0){
        const maps=PairBook.maps().filter(PairBook.open),topics=PairBook.topics();
        const rows=[],now=Date.now();
        for(const topic of topics){
            // На каждой карте свой полёт даже при совпадении темы. Банк вопросов общий.
            const flights=maps.map(i=>after?.city===i&&after.topic===topic?null:PairBook.get(i,topic,false));
            const shared=after&&(topic==='all'||after.topic==='all'||topic===after.topic);
            const pool=Math.max(0,(counts?.[topic]||0)-(shared?spent:0));
            for(let j=0;j<maps.length;j++){
                const city=maps[j],f=flights[j];
                const held=FlightAttempts.held(f),paused=FlightAttempts.ongoing(f);
                if(after&&paused)continue;
                const s=paused?f.quiz:null;
                if(s?.practice||(!free&&!held&&!s?.paused&&!s?.returning&&!s?.finishing))continue;
                const progress=paused?Math.min(FLIGHT_GOAL,Math.max(f.question,f.points?.peak||0)):0;
                const stops=f?.nextSkyStops||f?.skyStops;
                const trip=paused?f:stops?.length===3?{skyStops:stops}:null;
                const plan=forecast(s,progress,counts?pool:0,now,trip);
                if(!counts){plan.legs.fill(0);plan.first.fill(false)}
                const row={city,topic,paused,held,current:city===route.current&&topic===selectedTopic(),
                    progress,left:FLIGHT_GOAL-progress,leftTours:ROUND_GOAL-roundAt(progress),
                    canContinue:!after&&!!(free||(held&&FlightAttempts.current(f.attempt))),
                    ready:!!counts,...plan,...coins(trip,progress,s)};
                if(after)row.after={city:after.city,topic:after.topic};
                rows.push(row);
            }
        }
        return rows;
    }
    function available(){
        return blocked()?[]:routes(stock(),FlightAttempts.free());
    }
    // После победы в последнем туре можно начать и ту же тему. Вчерашняя
    // дневная попытка не возвращается в новый запас. Для «Обо всём» берём
    // осторожную оценку, все оставшиеся ответы могут затронуть нужную тему.
    function next(rows=available()){
        if(blocked())return [];
        const result=new Map();
        const sources=rows.filter(r=>r.canContinue&&r.paused&&r.leftTours<=1)
            .sort((a,b)=>Number(b.current)-Number(a.current)||b.progress-a.progress);
        let counts;
        for(const source of sources){
            const f=PairBook.get(source.city,source.topic,false);
            if(!f)continue;
            if(counts===undefined)counts=stock();
            const e=reservation(f.quiz);
            const used=source.legs.reduce((a,b)=>a+b,0)-Number(!!e&&(!e.deadline||e.deadline>Date.now()));
            for(const row of routes(counts,true,source,Math.max(0,used))){
                const key=PairBook.key(row.city,row.topic);
                if(!result.has(key))result.set(key,row);
            }
        }
        return Array.from(result.values());
    }
    // Ноль свободных вопросов недостаточен. Даже уже показанная карточка
    // остаётся доступной своему полёту, пока в журнале нет результата.
    function canReplace(t){
        if(blocked()||!qzBankReady||QUIZ_QUESTIONS.length!==QZ_TOTAL||
            !QUIZ_QUESTIONS.every(q=>route.journal[q.id]?.result))return false;
        // «Победа с умом» ещё возможна после паузы и после потери попытки.
        if(t.n==='N12'&&Object.entries(route.pairs).some(([id,f])=>{
            const s=f.quiz,r=t.runs?.[id];
            return s?.uid&&!s.practice&&!s.complete&&r?.uid===s.uid&&r.answers>=5;
        }))return false;
        const rows=available();
        return rows.some(r=>r.left>0&&(r.held||r.canContinue))||next(rows).some(r=>r.left>0);
    }
    return {available,next,coinRound,canReplace};
})();
