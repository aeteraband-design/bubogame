// Счётчики относятся к местной дате профиля. При паузе UID полёта
// сохраняется, а у повторного старта и у другой пары он свой.
const DailyProgress=(()=>{
    function attempt(t){
        const id=PairBook.key(route.current,selectedTopic()),uid=collected.quiz?.uid||id;
        const runs=t.runs??={};
        if(runs[id]?.uid!==uid)runs[id]={uid,signs:0,answers:0,sky:[0,0,0,0],tours:{}};
        return runs[id];
    }
    // Монеты, в том числе в Блице, принадлежат туру последнего значка темы.
    function currentTour(f){
        const k=f?.quiz?.sky;
        return k?DailyRoutes.coinRound(k.leg,f):roundAt(f.question);
    }
    function collect(t,kind,value){
        const r=attempt(t),sign=kind==='sign',m=t.counts??={};
        const i=sign?roundAt(value-1):currentTour(collected);
        const tour=r.tours[i]??={signs:0,picks:0,cash:0};
        const inc=key=>m[key]=(m[key]||0)+1;
        const best=(key,v)=>m[key]=Math.max(m[key]||0,v);
        if(sign){
            // Сюда попадают только знаки выше прежнего максимума полёта.
            if(t.signWin&&collected.quiz?.uid)r.signForWin=true;
            best('flightSigns',++r.signs);
            if(ROUND_ENDS.includes(value))inc('tours');
            if(++tour.signs===3)inc('signTours');
            if(t.map===route.current){
                inc('mapSigns');
                if(r.food){inc('action');r.food=false}
            }
        }else{
            tour.cash+=value;
            if(++tour.picks===1)inc('coinTours');
            if(tour.picks===3)inc('richTours');
            best('tourPicks',tour.picks);
            best('tourCash',tour.cash);
            best('bigCoin',value);
        }
        // Прогресс берём из одного тура. Нельзя соединить значки из двух полётов.
        if(t.a==='A05'||t.a==='A10'){
            const signs=t.a==='A05'?3:5,picks=t.a==='A05'?1:2;
            const score=Math.min(1,tour.signs/signs)+Math.min(1,tour.picks/picks);
            if(score>=(m.partial||0)){
                m.partial=score;
                m.signPart=tour.signs;
                m.pickPart=tour.picks;
            }
        }
    }
    function track(t,kind,value){
        if(!kind)return false;
        if(kind==='sign'||kind==='coin'){collect(t,kind,value);return true}
        const m=t.counts??={};
        if(kind==='answer'){
            if(!value.ok)return false;
            const r=attempt(t);
            r.answers++;
            m.flightAnswers=Math.max(m.flightAnswers||0,r.answers);
            if(value.leg===3)m.blitz=Math.max(m.blitz||0,++r.sky[2]);
            else if(value.leg===1||value.leg===2||value.leg===4){
                r.sky[value.leg-1]??=0;
                m.sky=Math.max(m.sky||0,++r.sky[value.leg-1]);
                if(value.first)m.firstRight=(m.firstRight||0)+1;
            }
            return true;
        }
        if(kind==='win'){
            const r=attempt(t);
            if(r.answers>=5)m.smartWin=1;
            if(t.signWin&&r.signForWin&&collected.quiz?.uid)t.signWin.won=true;
            return true;
        }
        if(t.map<0||t.map!==route.current)return false;
        const [action,n,,,item]=DailyTasks.maps[t.map][t.kind];
        if(m.action>=n||m.mapSigns>=t.alt)return false;
        if(kind==='damage'){
            if(action!=='link')return false;
            const r=attempt(t);
            if(!r.food)return false;
            r.food=false;
        }else if(kind==='food'){
            if(action==='basket'){
                const basket=m.items??=[];
                if(!DailyTasks.menus[t.map].includes(value)||basket.includes(value))return false;
                basket.push(value);
                m.action=basket.length;
            }else if(value===item&&action==='link'){
                const r=attempt(t);
                if(r.food)return false;
                r.food=true;
            }else if(value===item&&action==='food')m.action=(m.action||0)+1;
            else return false;
        }else if(kind===action)m.action=(m.action||0)+1;
        else return false;
        return true;
    }
    const icons={
        signs:'fa-feather',tours:'fa-stairs',flightSigns:'fa-route',signTours:'fa-stairs',
        mix:'fa-layer-group',combo:'fa-layer-group',wins:'fa-trophy',smartWin:'fa-trophy',
        right:'fa-brain',road:'fa-comment-dots',best:'fa-bolt',blitz:'fa-bolt',sky:'fa-feather',
        firstRight:'fa-brain'
    };
    function goals(d,r){
        const t=d.tasks,a=d.answers||{};
        const m={...t.counts,signs:d.flightQuestions,pickups:d.pickups,found:d.found,
            right:a.right,road:a.road,best:a.best,wins:d.wins};
        const rows=[];
        function add(title,icon,parts,both=false){
            const id=rows.length,paid=r.day===d.day&&!!r.paid[id],coins=id===2?10:5;
            if(paid&&t.legacy?.[id]){
                rows.push({id,title:'Задание выполнено',icon,parts:[['kept',1,1,'Зачтено до обновления']],both:false,coins,paid,done:true});
                return;
            }
            const ok=([,goal,count])=>count>=goal;
            rows.push({id,title,icon,parts,both,coins,paid,done:both?parts.every(ok):parts.some(ok)});
        }
        function general([,key,n,title,text]){
            const icon=icons[key]||'fa-coins';
            if(key==='smartWin')return add(title,icon,[
                ['flightAnswers',5,m.flightAnswers||0,'За полёт дай 5 верных ответов'],
                ['smartWin',1,m.smartWin||0,'победи в этом же полёте']
            ],true);
            if(key==='mix'||key==='combo'){
                const single=key==='mix';
                return add(title,icon,[
                    ['signPart',single?3:5,m.signPart||0,single?'За тур поймай 3 значка темы':'За тур поймай 5 значков темы'],
                    ['pickPart',single?1:2,m.pickPart||0,single?'подбери в небе монетный значок':'подбери в небе 2 монетных значка']
                ],true);
            }
            add(title,icon,[[key,n,m[key]||0,text]]);
        }
        if(t.first)add('На взлёт!','fa-feather',[['signs',5,m.signs||0,'Поймай 5 значков темы']]);
        else general(DailyTasks.short[t.a]);
        if(t.map>=0){
            const [action,n,label]=DailyTasks.maps[t.map][t.kind];
            const icon=['basket','food','link','bananaCatch'].includes(action)?'fa-apple-whole':
                action==='stone'?'fa-shield-halved':'fa-bolt';
            const signs=t.alt+' '+ruPlural(t.alt,['значок','значка','значков'])+' темы';
            add(CITIES[t.map].name,icon,[[action,n,m.action||0,label],['mapSigns',t.alt,m.mapSigns||0,'поймай '+signs+' на этой карте']]);
        }else general(DailyTasks.short[t.fallback]);
        if(t.signWin){
            const r=t.runs?.[PairBook.key(route.current,selectedTopic())],q=collected?.quiz;
            const won=!!t.signWin.won;
            const caught=won||!!(q?.uid&&!q.complete&&r?.signForWin&&r.uid===q.uid);
            add('Победный полёт','fa-trophy',[
                ['signForWin',1,Number(caught),'Поймай новый значок темы'],
                ['signWin',1,Number(won),'победи в этом же полёте']
            ],true);
        }else general(DailyTasks.long[t.n]);
        if(t.bank&&!t.legacy?.[2]){
            const g=rows[2],earned=g.paid?10+(r.extra||0):0;
            g.bank={earned,found:d.found||0};
        }
        return rows;
    }
    // Результат дня нужен для оплаты. В открытом полёте показываем, что
    // ещё надо сделать именно сейчас. Просмотр не создаёт запись полёта.
    function view(g,d){
        if(g.paid||g.done||g.id===1)return g;
        const [[kind,goal]]=g.parts;
        const f=collected,q=f?.quiz;
        const active=!!q?.uid&&!q.practice&&FlightAttempts.ongoing(f);
        const saved=d.tasks.runs?.[PairBook.key(route.current,selectedTopic())];
        const run=active&&saved?.uid===q.uid?saved:null;
        const sky=active&&q.sky?.phase!=='down'?q.sky?.leg:0;
        const tour=run?.tours?.[currentTour(f)];
        const inTour=active&&(f.question<FLIGHT_GOAL||sky===3);
        function current(values,labels){
            const parts=g.parts.map(([id,n],i)=>[id,n,values[i]||0,labels[i]]);
            return {...g,parts};
        }
        const best=scope=>g.parts.some(part=>part[2]>0)?{...g,scope}:g;
        switch(kind){
            case 'signPart':
                return inTour?current([tour?.signs,tour?.picks],['В этом туре поймай '+goal+' '+ruPlural(goal,['значок','значка','значков'])+' темы',g.parts[1][3]]):best('Лучший тур за день');
            case 'tourPicks':
                return inTour?current([tour?.picks],['В этом туре подбери в небе '+goal+' монетных значка']):best('Лучший тур за день');
            case 'tourCash':
                return inTour?current([tour?.cash],['В этом туре собери в небе '+goal+' монет']):best('Лучший тур за день');
            case 'flightAnswers':
                return active?current([run?.answers,0],['В этом полёте ответь верно '+goal+' раз','победи']):best('Лучший полёт за день');
            case 'flightSigns':
                return active?current([run?.signs],['В этом полёте поймай '+goal+' значков темы']):best('Лучший полёт за день');
            case 'sky':
                return sky===1||sky===2||sky===4?current([run?.sky?.[sky-1]],['В этом подъёме дай '+goal+' верных ответа']):best('Лучший подъём за день');
            case 'blitz':
                return sky===3||(active&&q.blitz&&!q.sky&&!q.finishing&&!(q.skyDone&4))
                    ?current([run?.sky?.[2]],['В этом Блице дай '+goal+' верных ответа']):best('Лучший Блиц за день');
            case 'best':
                return current([d.answers?.run],[g.parts[0][3]]);
            case 'bigCoin':
                return best('Крупнейший значок за день');
            default:return g;
        }
    }
    return {goals,track,view};
})();
