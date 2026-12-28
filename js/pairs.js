// Журнал растёт вместе с банком. Сохраняем один раз имена полей и не дублируем
// ID, уровень и ключ внутри каждого результата. Рабочие объекты остаются прежними.
const AnswerLog=(()=>{
    const memo=new WeakMap();
    function changed(journal){ memo.delete(journal); }
    function pack(journal){
        const ids=Object.keys(journal);
        if(ids.length<64)return journal;
        const prior=memo.get(journal);
        if(prior?.length===ids.length)return prior.data;
        const data={v:1,rows:[],other:{}};
        for(const id of ids){
            const e=journal[id],r=e.result;
            // Незаконченные события и неизвестные имена полей сохраняем целиком.
            if(!r||!e.answered||!e.shown||!e.reserved||r.key!==e.key||String(r.id)!==id||
                r.wanted!==e.wanted||r.actual!==e.lvl||Object.keys(e).length!==9||Object.keys(r).length!==12){
                data.other[id]=e; continue;
            }
            data.rows.push([r.id,e.key,e.theme,e.topic,e.lvl,e.wanted,e.reserved,
                e.shown-e.reserved,e.answered-e.shown,r.blitz,r.ok,r.timeout,r.coins,r.xp,r.chosen,r.tour,r.ms]);
        }
        memo.set(journal,{length:ids.length,data});
        return data;
    }
    function read(data){
        if(!data?.v)return data||{};
        if(data.v!==1||!Array.isArray(data.rows))throw Error('Неизвестный формат истории');
        const journal=data.other||{};
        for(const row of data.rows){
            const [id,key,theme,topic,lvl,wanted,reserved,delay,elapsed,blitz,ok,timeout,coins,xp,chosen,tour,ms]=row;
            const shown=reserved+delay;
            journal[id]={key,theme,topic,lvl,wanted,reserved,shown,answered:shown+elapsed,
                result:{key,id,blitz,ok,timeout,coins,xp,chosen,wanted,actual:lvl,tour,ms}};
        }
        return journal;
    }
    return {read,pack,changed};
})();
// Список тем берём из банка. Состав старых карт нужен для переноса истории.
const PairBook = (() => {
    const pilot = false;
    const maps = () => pilot ? [0,3] : CITIES.map((_,i)=>i);
    const collator=new Intl.Collator('ru');
    let cached,signature;
    function topics(){
        if(pilot)return ['all','hp'];
        const sig=QZ_THEMES.map(t=>t.id+':'+t.name).join('|');
        if(sig!==signature){
            signature=sig;
            cached=['all',...QZ_THEMES.filter(t=>t.id!=='all')
                .sort((a,b)=>collator.compare(a.name,b.name)).map(t=>t.id)];
        }
        return cached;
    }
    const valid = id => id==='all'||FLIGHT_TOPICS.includes(id)||topics().includes(id);
    const pageFor=id=>Math.ceil(Math.max(0,topics().indexOf(id))/4);
    const key = (i,id) => CITIES[i].id+'/'+id;
    const fresh = () => ({question:0,fireworksTour:0,goalsSeen:false,crystalVersion:1,relics:0,run:3,best:0,bestScore:0,points:FlightScore.restore(),wins:0,hazard:null,coins:Array(ROUND_GOAL).fill(0)});
    function open(i){return maps().includes(i) && (pilot||MapKeys.open(i))}
    function get(i,id,create=true){
        const k=key(i,id);
        if (!route.pairs[k] && create) route.pairs[k]={...fresh(),owner:id};
        return route.pairs[k];
    }
    function load(prev){
        const dual=prev?.pairVersion===1
        if(dual){
            for(const [k,f] of Object.entries(prev.pairs||{})){
                const [city,id]=k.split('/');
                if(!valid(id)||!CITIES.some(c=>c.id===city)||!f||typeof f!=='object')continue;
                const current=route.pairs[k]={...fresh(),...f};
                current.question=Math.min(FLIGHT_GOAL,Math.max(0,current.question|0));
                current.points=FlightScore.restore(f.points,current.question);
            }
            route.current=route.ids.indexOf(prev.ids?.[prev.current]);
            route.slider=Math.min(Math.ceil((topics().length-1)/4),Math.max(0,prev.slider|0));
            route.journal=AnswerLog.read(prev.journal);
            // В старых сохранениях при перезапуске показанный вопрос мог
            // остаться без полёта. Очереди всех карт и готовые ответы защищены.
            const pending=new Set(Object.values(route.pairs).flatMap(f=>(f.quiz?.queue||[]).map(ev=>ev.key)));
            for(const [id,entry] of Object.entries(route.journal)){
                if(!entry.result&&!pending.has(entry.key))quizReleaseUnanswered(id,entry.key);
            }
            route.serial=Math.max(0,prev.serial|0);
        }else if(prev){
            // Старый полёт достаётся только карте-владельцу. Общие права сохраняются в flights.
            for(const id of FLIGHT_TOPICS){
                const i=cityForTopic(id);
                route.pairs[key(i,id)]=structuredClone(route.flights[id]);
            }
        }
        if(!open(route.current))route.current=maps().find(open)??0;
        route.selected=route.ids.map(city=>{
            const id=prev?.selected?.[prev.ids?.indexOf(city)];
            return valid(id)&&(!pilot||id==='hp'||id==='all')?id:'all';
        });
        if(!dual||!Number.isInteger(prev.slider))route.slider=pageFor(route.selected[route.current]);
    }
    return {pilot,maps,topics,valid,pageFor,open,get,key,load,fresh};
})();
