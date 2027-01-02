// Банк один на профиль. Бронируется только текущая карточка.
// Срок ответа абсолютный, счётчик полёта на него не влияет.
const FlightQuestions=(()=>{
    const levels=['s','l','m','x'];
    const conf=FlightRing.config;
    const plan=()=>conf.blitz===3?['s','m','x']:['s','l','m','m','x'];
    const prices=()=>conf.blitz===3?(conf.shortBudget?[5,9,15]:[10,16,22]):[5,7,9,12,15];
    function save(){
        AnswerLog.changed(route.journal);
        if(!StorageManager.saveLocal())throw Error('Не удалось записать этап вопроса');
    }
    function find(id){return QUIZ_QUESTIONS.find(q=>q.id===id)}
    function eligible(topic=selectedTopic()){
        if(!qzBankReady)throw Error('Банк ещё не загружен');
        const seen=new Set(quizSeen());
        return QUIZ_QUESTIONS.filter(q=>(topic==='all'||q.theme===topic)&&!seen.has(q.id)&&!route.journal[q.id]);
    }
    // При пустой выборке часть карточек может ещё ждать ответа в другом полёте.
    function emptyTitle(topic=selectedTopic()){
        const pending=QUIZ_QUESTIONS.some(q=>{
            if(topic!=='all'&&q.theme!==topic)return false;
            const entry=route.journal[q.id];
            return entry&&!entry.result;
        });
        return pending?'Нет доступных вопросов':'Все вопросы сыграны';
    }
    // Последние вопросы оставляем к финишу без бронирования конкретных ID.
    // Банк по-прежнему общий. В другой паре игрок может встретить их раньше.
    const target=size=>size?Math.max(1,size-1):0;
    function stock(s, topic=selectedTopic(), f=collected){
        if(!qzBankReady)return null;
        const left=eligible(topic).length;
        // Общий журнал уже исключил из left и свою, и чужую бронь.
        // В разборе результат уже входит в число ответов, второй раз его не считаем.
        const held=new Set();
        for(const e of s?.queue||[]){
            const entry=e.id&&route.journal[e.id];
            if(entry&&entry.key===e.key&&!e.result&&!entry.result)held.add(e.id);
        }
        const count=left+held.size, cap=plan().length;
        const keep=conf.reserveFinish!==false;
        const road=s?.asked||0;
        const roadCard=s?.queue?.some(e=>!e.blitz);
        // После последнего обычного подъёма карточки остаются только для Блица.
        const mask=SkyFlight.roadMask(f);
        const roadOver=(s?.skyDone&mask)===mask||s?.sky?.leg===SkyFlight.legs(f).at(-1)&&s.sky.limit===0||s?.blitz?.aerial;
        const finalOnly=!roadCard&&(count===0||!!(roadOver&&s?.noRoad)||
            keep&&(count<=1||road>0&&count<=cap));
        const needed=held.size||(keep&&!roadOver&&!s?.closed&&!s?.finishing&&!road&&count>1?1:0);
        const b=s?.blitz;
        let size=b?.size??Math.min(cap,count-needed);
        // После 0:00 остаются заработанные карточки и спуск. Смена темы
        // больше не меняет цель. При первой загрузке размер ещё предварительный.
        if(b?.aerial&&!s.complete&&!s.award&&(b.awaitingBank||!SkyFlight.collectionEnded(s))){
            // Меняется только доступный запас. Пропущенные знаки не снижают цель.
            const answered=s.blitzAsked||0;
            // Бронь в другой теме может освободиться до показа карточки.
            // Разрешаем вернуть вопрос в пределах исходного размера Блица.
            size=Math.max(answered+held.size,Math.min(b.initialSize??size,answered+count));
        }
        return {count,finalOnly,size,target:target(size)};
    }
    // До Блица фиксируем и пропущенные слоты. Уменьшить цель может
    // нехватка вопросов в общем банке, но не истечение минуты подъёма.
    function roadSize(s,info,f=collected){
        const asked=s?.asked||0;
        // Старые итоги и начатые Блицы не пересчитываем задним числом.
        const fixed=Number.isSafeInteger(s?.roadAvailable)?Math.max(asked,s.roadAvailable):asked;
        if(!info||s?.blitz||s?.complete||s?.award||s?.finishing)return fixed;
        const reachable=SkyFlight.roadSize(s,info,f);
        const pool=Math.max(!asked&&info.count>1?1:0,info.count-info.size);
        return Math.max(reachable,Math.min(fixed,asked+pool));
    }
    function rememberRoad(s,info){
        const n=roadSize(s,info);
        if(n!==s.roadAvailable){s.roadAvailable=n;s.dirty=true}
    }
    function refresh(s){
        if(!qzBankReady||s.complete||s.award)return;
        if(s.blitz?.aerial){syncBlitz(s);return}
        if(s.blitz||s.finishing)return;
        const info=stock(s);
        rememberRoad(s,info);
        if(s.queue.length)return;
        s.empty=info.count===0;
        s.finalOnly=info.finalOnly;
        s.noRoad=!s.asked&&info.finalOnly&&(!s.closed||!!s.noRoad);
        if(s.sky&&s.sky.phase!=='question')SkyFlight.syncLimit(s,info.count);
    }
    function mix(a,rand){
        for(let i=a.length-1;i>0;i--){
            const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]];
        }
        return a;
    }
    function nextBlitz(s){
        const i=s.blitzAsked;
        if(!s.blitz||i>=s.blitz.size)return;
        const ev={key:s.uid+'/b'+(i+1),tour:ROUND_GOAL,lvl:s.blitz.levels[i],at:FLIGHT_GOAL,
            blitz:i+1,prize:s.blitz.prices[i],time:s.seconds};
        s.queue.push(ev);return ev;
    }
    function startBlitz(s,aerial=false){
        if(!s.blitz){
            // Пока сеть догружает темы, сохраняем заработанный порог.
            // Число доступных карточек уточняется до первой брони.
            const info=stock(s);
            if(aerial&&info)rememberRoad(s,info);
            const size=info?Math.min(plan().length,info.count):plan().length;
            const track=aerial?(plan().length===3?['l','m','x']:['l','m','m','x','x']):plan();
            s.blitz={size,levels:track,prices:prices(),target:target(size),aerial};
            if(!qzBankReady)s.blitz.awaitingBank=true;
            if(!size)s.empty=true;
        }
        if(s.blitz.awaitingBank)syncBlitz(s);
        if(!aerial){
            if(!s.queue.length)nextBlitz(s);
            save();
        }
    }
    function syncBlitz(s){
        const b=s.blitz;
        if(!b||!qzBankReady||s.complete||s.award||!b.aerial&&!b.awaitingBank)return;
        const size=b.aerial?stock(s).size:Math.min(b.levels.length,eligible().length);
        if(b.aerial)b.initialSize??=b.awaitingBank?size:b.size;
        if(b.size!==size)s.dirty=true;
        b.size=size;
        b.target=target(size);
        if(b.aerial||!size)s.empty=!size;
        const k=s.sky;
        if(k?.leg===3){
            k.limit=size;
            if(k.phase==='fly'&&k.opened>=size)delete k.chargedAt;
        }
        delete b.awaitingBank;
    }
    // Предпочитаем ближайший уровень. При равной дистанции растём, не опускаемся.
    // Редакционные номера объединяют косвенные формулировки, фотокадры
    // и разные переводы названия. Выбор сохраняется через журнал ответов вылета.
    const works=[
        [241,246,268,278,279,289,305,307,317,333,339,344,2865,3821], // Игра престолов
        [242,274,276,318,328,2862,3820], // Во все тяжкие
        [243,286,3436],[244,283,297],[245,251,262,3298,3437,4116],
        [247,302,3670],[249,259,287,348,2858],[252,306,313,316,325,3297,3673,4115],
        [253,294,341,3299,3438],[255,3357],[256,265,275],[258,273,300,314,2859,3672,3899],
        [261,280,331],[263,323],[266,321,352],[269,340],[271,315],[272,327,360,2860],
        [277,2864,3439],[281,355,2861],[282,3869],[284,301,359],[288,291,342,2857],
        [290,3876],[296,349],[298,320],[309,347,358],[310,2051,311,336,337,2863,2866],
        [329,3206,4127],[335,2868,3855],[357,2867],[3203,3900],
        [122,38,625,633,123,136,158,197,3154,3550],[126,161,195,221,4102],[127,154,2057,2106,2905,200,2851],
        [131,6,176,3433],[132,169],[135,2080,2847,3668],[137,213,636,683,147,166,4111],[140,3964],
        [141,4075],[142,3551],[144,3434],[145,2062,2083,3666],[150,223,3552],[151,170],
        [155,3432],[159,2078,2852,3435],[165,199,3664],[175,2056,3661,2848],[177,3152],
        [182,2854],[205,3667],[225,190,3665],[227,2856],[2855,3765],[334,470,2058],[2139,3669]
    ];
    const workByNumber=new Map(works.flatMap(group=>group.map(n=>[n,'#'+group[0]])));
    const subjects=new WeakMap();
    function subjectKeys(q){
        if(subjects.has(q))return subjects.get(q);
        const keys=new Set(),work=workByNumber.get(q.number);
        if(work)keys.add(work);
        // Для всех тем учитываем названия в условии и верном ответе.
        // Ложные варианты и пояснение часто упоминают совсем другие произведения.
        const answer=q.options?.[q.correct]||'';
        function add(text){
            const name=text.toLowerCase().replaceAll('ё','е').replace(/[^а-яa-z0-9]+/g,' ').trim();
            if(name.length<3 || /^\d+$/.test(name))return;
            keys.add(name);
        }
        for(const m of (q.question+' '+answer).matchAll(/«([^»]+)»|“([^”]+)”|"([^"]+)"/g))add(m[1]||m[2]||m[3]);
        if(answer.length<=80)add(answer);
        subjects.set(q,keys);
        return keys;
    }
    function diverse(pool,s){
        const used=new Set();
        for(const answer of s.answers||[]){
            const q=find(answer.id);
            if(q)for(const key of subjectKeys(q))used.add(key);
        }
        if(!used.size)return pool;
        const fresh=pool.filter(q=>{
            for(const key of subjectKeys(q))if(used.has(key))return false;
            return true;
        });
        // У исчерпанной темы не отнимаем оставшиеся новые вопросы.
        return fresh.length?fresh:pool;
    }
    function reserve(s,ev,failed=new Set(),preview=false){
        if(ev.id){
            const same=find(ev.id);
            if(!same||route.journal[ev.id]?.key!==ev.key)throw Error('Нужна прежняя карточка');
            return same;
        }
        if(!preview)FlightRing.practice(s);
        const all=eligible();
        if(!all.length){
            if(preview)return null;
            s.empty=true;
            if(ev.blitz){
                s.blitz.size=s.blitzAsked;s.blitz.target=target(s.blitzAsked);
            }
            s.queue.length=0;save();return null;
        }
        let pool=all.filter(q=>!failed.has(q.id));
        if(failed.size>=2&&pool.some(q=>!q.photo))pool=pool.filter(q=>!q.photo);
        if(!pool.length)throw Error('Нет готовых изображений');
        pool=diverse(pool,s);
        const seed=ev.seed??(ev.seed=FlightDice.draw('card')*4294967296>>>0);
        const rand=cityRng(seed);
        const wanted=levels.indexOf(ev.lvl);
        const nearest=levels.slice().sort((a,b)=>Math.abs(levels.indexOf(a)-wanted)-Math.abs(levels.indexOf(b)-wanted)||levels.indexOf(b)-levels.indexOf(a));
        const order=selectedTopic()==='all'?new Map():null;
        if(order){
            let recent=null;
            for(const a of Object.values(route.journal)){
                if(a.topic!=='all')continue;
                order.set(a.theme,Math.max(order.get(a.theme)||0,a.shown||1));
                if(a.shown&&(!recent||recent.shown<a.shown))recent=a;
            }
            if(recent&&pool.some(q=>q.theme!==recent.theme))pool=pool.filter(q=>q.theme!==recent.theme);
        }
        const lvl=nearest.find(l=>pool.some(q=>q.lvl===l));
        let group=pool.filter(q=>q.lvl===lvl);
        if(order){
            const least=Math.min(...group.map(q=>order.get(q.theme)||0));
            group=group.filter(q=>(order.get(q.theme)||0)===least);
        }
        const q=group[Math.floor(rand()*group.length)];
        if(preview)return q;
        const level=qzLevel(q.lvl);
        Object.assign(ev,{id:q.id,order:q.fixedOrder?'ABCD':mix(['A','B','C','D'],rand).join(''),actual:q.lvl,
            prize:s.practice?0:ev.blitz?ev.prize:level.coins,seconds:q.timerSeconds,phase:'loading'});
        route.journal[q.id]={key:ev.key,theme:q.theme,topic:selectedTopic(),lvl:q.lvl,wanted:ev.lvl,reserved:Date.now()};
        save();return q;
    }
    // Смотрим следующий шаг потока, не тратя его. Бронь и журнал пока не меняются.
    let warmKey='',picture=null;
    function cool(){warmKey='';picture=null}
    function warm(s,lvl){
        if(!qzBankReady||!lvl||s.empty||s.streams?.card==null||s.complete)return;
        const seed=FlightDice.next(s.streams.card),key=s.uid+'/'+lvl+'/'+seed;
        if(warmKey===key)return;
        warmKey=key;picture=null;
        const q=reserve(s,{lvl,seed},new Set(),true);
        if(!q)return;
        document.fonts.load('900 18px Onest',q.question).catch(()=>{});
        if(q.photo&&!q.anagramRows){
            const img=new Image();picture=img;img.src=qzAssetURL(q.photo.src);
            img.decode().catch(()=>{if(picture===img)picture=null});
        }
    }
    async function prepare(s,ev){
        await qzLoadBank();
        if(ev.blitz&&s.blitz?.awaitingBank)syncBlitz(s);
        const failed=new Set();
        for(;;){
            const q=reserve(s,ev,failed);
            if(!q||!q.photo||q.anagramRows)return q;
            try{
                const src=qzAssetURL(q.photo.src);
                const img=picture?.getAttribute('src')===src?picture:new Image();
                if(img!==picture)img.src=src;
                await qzWaitForAsset(img.decode(),q.photo.src);
                if(!img.naturalWidth)throw Error('Нет фото');
                if(src===q.photo.src)return q;
                const photo={...q.photo,src};
                if(photo.zoomSrc===q.photo.src)photo.zoomSrc=src;
                return {...q,photo};
            }catch(err){
                // Уже увиденный вопрос при перезагрузке никогда не подменяем.
                if(ev.deadline){
                    if(!ev.result&&Date.now()>=ev.deadline)decide(s,ev,-1);
                    // На уже сыгранной карточке не задерживаем игрока из-за сбоя иллюстрации.
                    if(ev.result)return {...q,photo:null};
                    throw err;
                }
                // Медленный снимок можно запросить повторно с тем же ID, порядком и ключом.
                if(err.name==='TimeoutError'){
                    cool();
                    throw err;
                }
                if(failed.size>=2)throw err;
                failed.add(q.id);delete route.journal[q.id];
                delete ev.id;delete ev.order;delete ev.actual;save();
            }
        }
    }
    function readMs(q){return q.readSeconds*1000}
    function show(ev,now=Date.now(),intro=0){
        if(ev.deadline)return;
        BuboStorage.transaction(()=>{
            ev.open=now+intro;
            ev.ready=ev.open+readMs(find(ev.id));
            if(ev.hint)BuboStorage.setItem('bubo_replacement_seen','1');
            ev.deadline=ev.ready+ev.seconds*1000;
            ev.phase='ask';
            route.journal[ev.id].shown=now;
            quizMarkSeen(ev.id);save();
        });
    }
    function decide(s,ev,index,now=Date.now()){
        if(ev!==s.queue[0]||ev.phase!=='ask'||now<ev.ready||BuboStorage.stopped)return false;
        const item=route.journal[ev.id],q=find(ev.id);
        if(!q||!item||item.key!==ev.key||item.result)return false;
        const timeout=now>=ev.deadline;
        if(!timeout&&(!Number.isInteger(index)||index<0||index>=4))return false;
        const ok=!timeout&&ev.order[index]===q.correct;
        BuboStorage.transaction(()=>{
            const practice=FlightRing.practice(s);
            const complete=ev.blitz&&s.blitz.size===s.blitz.levels.length&&s.blitzRight+1===s.blitz.size;
            const bonus=ok&&!practice&&complete?Math.max(0,conf.perfectBonus|0):0;
            const coins=ok&&!practice?ev.prize+bonus:0;
            if(coins)coinsAdd(coins);
            if(ev.blitz){s.blitzAsked++;if(ok)s.blitzRight++}
            else{s.asked++;if(ok)s.right++}
            const xp=practice?0:profOnQuiz(ok,ev.actual,ev.blitz);
            const a={key:ev.key,id:ev.id,blitz:ev.blitz||0,ok,timeout,coins,xp,
                chosen:timeout?'':ev.order[index],wanted:ev.lvl,actual:ev.actual,tour:ev.tour,ms:Math.min(now,ev.deadline)-ev.ready};
            if(practice)item.practice=true;
            if(bonus)a.bonus=bonus;
            ev.result=a;ev.phase='explain';item.result=a;item.answered=now;
            s.answers.push(a);
            if(!practice){
                medals.answer(s,ok);
                pfAwards.update('answer',{ok,leg:ev.blitz?3:ev.sky,first:s.sky?.opened===0});
            }
            s.coins+=coins;s.xp+=xp;
            collected.points.coins+=coins;collected.points.xp+=xp;
            pfSaveProg();pfStore(PS_KEY,PS);
            save();
        });
        return true;
    }
    function advance(s){
        const ev=s.queue[0];
        if(!ev?.result||ev.phase!=='explain')return false;
        s.queue.shift();s.next=s.seconds+conf.minimum;s.wait=0;
        if(ev.blitz){
            if(!ev.sky)nextBlitz(s);
        }else refresh(s);
        return true;
    }
    const needed=asked=>Math.ceil(7*asked/10);
    function marks(f){
        const s=f.quiz;
        const road=roadSize(s);
        const normal=road>0?s.right>=needed(road):!!(s.noRoad||s.empty);
        const b=s.blitz;
        // Учитываем доступный запас с сохранёнными ответами. Четыре верных
        // уже выполняют цель 4/5, даже если пятую карточку не открыли.
        const blitz=b?.aerial&&b.size>0?s.blitzRight>=b.target:
            s.blitzAsked?s.blitzAsked===b?.size&&s.blitzRight>=target(s.blitzAsked):!!s.empty;
        return {normal,blitz};
    }
    return {find,eligible,emptyTitle,plan,prices,stock,roadSize,refresh,save,startBlitz,nextBlitz,syncBlitz,reserve,warm,cool,prepare,show,readMs,decide,advance,marks,needed};
})();
