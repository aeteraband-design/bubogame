// attempts — весь неистраченный запас. В паузе за темой закреплена одна
// попытка. До потери её не вычитаем, поэтому за победу ничего не начисляем.
const FlightAttempts=(()=>{
    const held=f=>!!f?.attempt;
    const ongoing=f=>!!f&&!f.quiz?.complete&&!(f.wins&&f.question===FLIGHT_GOAL&&!f.quiz?.uid)&&(held(f)||!!f.rest||!!f.question||!!f.points?.peak||!!f.quiz?.paused);
    const current=a=>a.source!=='day'||a.day===playDay;
    function occupied(){
        const rows=[];
        for(const [key,f] of Object.entries(route.pairs)){
            if(!held(f))continue;
            const [map,id]=key.split('/');
            rows.push({f,i:route.ids.indexOf(map),id});
        }
        return rows;
    }
    function free(){
        let n=attempts;
        for(const f of Object.values(route.pairs))if(f.attempt&&current(f.attempt))n--;
        return Math.max(0,n);
    }
    function source(){
        const gift=savedGiftAttempt();
        let day=attempts-paidAttempts-gift, reserve=gift, paid=paidAttempts;
        for(const {f} of occupied()){
            const a=f.attempt;
            if(a.source==='paid')paid--;
            else if(a.source==='gift')reserve--;
            else if(current(a))day--;
        }
        return day>0?'day':reserve>0?'gift':paid>0?'paid':null;
    }
    function other(id=selectedTopic()){
        // Старые сохранения могут содержать несколько маршрутов одной темы.
        // Никогда не очищаем их при загрузке, выборе карты или листании.
        let prior;
        for(const i of PairBook.maps()){
            if(i===route.current||!PairBook.open(i))continue;
            const f=PairBook.get(i,id,false);
            if(!ongoing(f))continue;
            if(held(f))return {i,id,f};
            if(!prior)prior={i,id,f};
        }
        return prior;
    }
    function pilot(){
        return {lives,startLives,maxLives,sixHeartRun,heartOverflow,stamina,maxStamina,magicFeathersCaught,
            featherMaxBonus,runHelp:{...runHelp},half:!!route.medalAttempt?.half};
    }
    function apply(p){
        // Валюта, обучение, инвентарь и история ответов всегда общие.
        const initial={lives:3,startLives:3,maxLives:ADMIN_CFG.maxLives,stamina:100,maxStamina:100,
            magicFeathersCaught:0,featherMaxBonus:0,heartOverflow:0};
        const data=p?{...initial,...p}:initial;
        lives=data.lives;
        loadFlightBonuses(data);
        stamina=data.stamina;
        heartOverflow=data.heartOverflow;
        if(data.half)route.medalAttempt={half:true};else delete route.medalAttempt;
    }
    function swap(from,to){
        if(tutorialSession||from===to||(!held(from)&&!held(to)))return;
        if(held(from))from.attempt.pilot=pilot();
        else (route.readyPilots??=[]).push(pilot());
        if(held(to)){
            apply(to.attempt.pilot);
            delete to.attempt.pilot;
        }else apply(route.readyPilots?.pop());
    }
    function restore(prev){
        if(Array.isArray(prev?.readyPilots))route.readyPilots=prev.readyPilots.slice(0,99);
        for(const f of Object.values(route.pairs)){
            if(f.attempt&&(!['day','paid','gift'].includes(f.attempt.source)||f.quiz?.complete))delete f.attempt;
        }
        // До разделения у игрока было одно общее здоровье. Сохраняем его за
        // последним выбранным живым полётом. У остальных остаются их мир и знаки.
        if(!prev?.attemptVersion&&!held(collected)&&collected.rest&&!collected.quiz?.complete&&lives>0&&attempts>0){
            const kind=source();
            if(kind)collected.attempt={source:kind,day:playDay};
        }
        route.attemptVersion=1;
    }
    function release(f){
        delete f.attempt;
    }
    function spend(f,failed){
        const a=f.attempt;
        const kind=a?.source||source();
        release(f);
        // Вчерашний дневной полёт можно доиграть. Он не меняет новый запас.
        if((!a||current(a))&&attempts>0&&kind){
            attempts--;
            if(kind==='paid')paidAttempts=Math.max(0,paidAttempts-1);
            if(kind==='gift')pfAwards.spendReserve();
            if(!attempts){
                zeroDay=todayKey();
                failedTopic=PairBook.key(route.current,selectedTopic());
            }
        }
        if(failed)pfRecordAttemptLoss();
        else pfStat('att',1);
    }
    // Если у следующей попытки есть свой Искатель, откладываем только
    // неиспользованный бонус. Сердца и другая помощь с ним не переносятся.
    function keepSeeker(saved){
        if(!saved)return;
        if(runHelp.seeker)(route.readyPilots??=[]).push({runHelp:{seeker:true}});
        else runHelp.seeker=true;
    }
    function loss(){
        if(!held(collected)&&!attempts)return;
        BuboStorage.transaction(()=>{
            spend(collected,true);
            if(route.readyPilots?.length){
                const saved=runHelp.seeker;
                apply(route.readyPilots.pop());
                keepSeeker(saved);
            }
            if(!StorageManager.saveLocal())throw Error('Не удалось сохранить расход попытки');
        });
    }
    function abandon(f){
        if(held(f)){
            const help=f===collected?runHelp:f.attempt.pilot?.runHelp;
            const saved=help?.seeker&&!GemBook.eligible(f);
            spend(f,false);
            if(f===collected)apply(route.readyPilots?.pop());
            keepSeeker(saved);
        }
        for(const ev of f.quiz?.queue||[]){
            if(ev.id&&!ev.result)quizReleaseUnanswered(ev.id,ev.key);
        }
        resetTopicRun(f);
        f.goalsSeen=false;
        if(f===collected){
            isFlightPaused=false;pausedSnapshot=null;hasWonGame=false;
            pipes=[];items=[];particles=[];
        }
    }
    function start(old=null){
        if(BuboStorage.stopped||gameActive)return false;
        if(!old&&held(collected))return true;
        const prior=other();
        if(held(prior?.f)&&old!==prior.f)return false;
        if(old&&old!==collected&&(old!==prior?.f||held(collected)))return false;
        const kind=source();
        if(!kind||!free())return false;
        return BuboStorage.transaction(()=>{
            if(old){
                abandon(old);
                // До разделения у одной темы могли остаться знаки на обеих картах.
                // Второй маршрут сбрасываем только при явном старте с нуля.
                if(old!==collected&&ongoing(collected))abandon(collected);
            }
            if(hasWonGame){
                resetTopicRun(collected);
                hasWonGame=false;
            }
            SkyFlight.plan(collected);
            collected.attempt={source:kind,day:playDay};
            if(!StorageManager.saveLocal())throw Error('Не удалось сохранить начало полёта');
            return true;
        });
    }
    return {held,ongoing,occupied,current,free,other,swap,restore,release,loss,start};
})();
