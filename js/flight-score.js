// Очки за прохождение одной темы. Дневной счёт, опыт и кошелёк живут отдельно.
const ROUND_GOAL = 7, QUESTIONS_PER_ROUND = 11, FLIGHT_GOAL = ROUND_GOAL * QUESTIONS_PER_ROUND, QUIZ_REWARD = 20;
function completedRounds(f) { return Math.floor(f.question / QUESTIONS_PER_ROUND); }
function flightComplete(f) { return f.question === FLIGHT_GOAL; }
function flightShare(f) { return f.question / FLIGHT_GOAL; }
const FlightScore = (() => {
    const prices = [25, 17, 26], stageSize = QUESTIONS_PER_ROUND, limit = 12, unit = 100;
    const baseMax = FLIGHT_GOAL * prices.reduce((a,b)=>a+b), bonusMax = limit * unit;
    const max = baseMax + bonusMax;
    const thresholds = [1950, 4550, 6250];
    // Рекорд очков сам по себе не подтверждает прохождение без поражений.
    const stars = (points, noLoss) => points >= thresholds[2] && noLoss ? 3 :
        points >= thresholds[1] ? 2 : points >= thresholds[0] ? 1 : 0;
    const keys = ['pipes','cool','narrow','energy','shazam','series','finish'];
    const clamp = (v,cap) => Number.isSafeInteger(v) ? Math.min(cap, Math.max(0,v)) : 0;
    function restore(raw, q=0) {
        const s = {
            first:clamp(raw?.first,q), clean:clamp(raw?.clean,q),
            xp:clamp(raw?.xp,10000), coins:clamp(raw?.coins,1000000),
            missed:!!raw?.missed, hit:!!raw?.hit, exhausted:!!raw?.exhausted,
            broken:!!raw?.broken, damaged:!!raw?.damaged,
            previous:clamp(raw ? raw.previous : q,q), bonuses:{}
        };
        // Не присваиваем неизвестные серии за этапы, начатые до обновления.
        if (!raw && q%stageSize) s.broken=s.damaged=s.exhausted=true;
        const stages = Math.ceil(FLIGHT_GOAL/stageSize);
        let left=limit;
        for (const k of keys) {
            let mask = clamp(raw?.bonuses?.[k],(1<<stages)-1);
            if (k==='finish') mask &= 1<<(stages-1);
            s.bonuses[k]=0;
            for (let i=0;i<stages && left;i++) {
                if (mask & (1<<i)) { s.bonuses[k]|=1<<i; left--; }
            }
        }
        s.count=limit-left;
        return s;
    }
    function result(f) {
        const s=f.points;
        const base=[f.question,s.first,s.clean].map((n,i)=>[n,prices[i]]);
        const earned=base.reduce((sum,[n,v])=>sum+n*v,0);
        const extra=keys.map(k=>[s.bonuses[k].toString(2).split('1').length-1,unit]);
        const bonus=s.count*unit, total=earned+bonus;
        const noLoss = f.run === 3 || f.run === 2;
        return {base,earned,extra,bonus,total,noLoss,stars:stars(total,noLoss)};
    }
    function city(c) {
        return c.topics.reduce((a,id)=>{
            const f=route.flights[id];
            a.stars+=f.best;
            a.total+=f.bestScore;
            return a;
        },{stars:0,total:0});
    }
    function current() {
        return !tutorialSession && !hasWonGame && !route.pending ? topicFlight().points : null;
    }
    // Один бит на этап. Учитываем первые 12 событий, включая повторы на разных этапах.
    function add(s,key,stage) {
        const bit=1<<stage;
        if (s.count>=limit || s.bonuses[key]&bit) return;
        s.bonuses[key]|=bit;
        s.count++;
    }
    function event(key) {
        const s=current();
        if (!s || collected.question>=FLIGHT_GOAL) return;
        const before=s.count;
        add(s,key,Math.floor(collected.question/stageSize));
        if (s.count!==before) StorageManager.save();
    }
    function question() {
        const s=current(), n=collected.question;
        if (!s) return;
        if (!s.missed) s.first++;
        if (!s.hit) s.clean++;
        s.missed=s.hit=false;
        if (n%stageSize) return;
        const stage=n/stageSize-1;
        // При одновременных бонусах на последнем знаке сначала отмечаем финиш.
        if (n===FLIGHT_GOAL && !s.broken && !s.damaged) add(s,'finish',stage);
        if (!s.exhausted) add(s,'energy',stage);
        if (!s.broken) add(s,'series',stage);
        s.exhausted=s.broken=s.damaged=false;
    }
    function miss() {
        const s=current();
        if (!s || s.missed) return;
        s.missed=s.broken=true;
        StorageManager.save();
    }
    function hit() {
        const s=current();
        if (!s) return;
        routeEffects.hit();
        if (freezeTime>0) s.freezeHit=true;
        if (drunkTime>0) s.drunkHit=true;
        s.afterShazam=false;
        if (s.hit) return;
        s.hit=s.damaged=true;
        StorageManager.save();
    }
    // Проверяем всю ширину проёма, включая выход. Через стенки в ШАЗАМе очки не даём.
    function gate(p) {
        if (tutorialSession || p.judged || p.x>owl.x+owl.radius) return;
        if (p.x+p.width>=owl.x-owl.radius) {
            p.entered=true;
            if (shazamBusy() || invulnerableTime>0 || p.shieldPass || p.shzPass) p.touched=true;
            if (crystalTime>0 || waterTime>0 || snowJetTime>0) p.dangerous=true;
            if (compressionTime>0 && currentCompressionFactor>0) p.narrow=true;
            return;
        }
        p.judged=true;
        if (!p.entered) return;
        const s=current();
        if (!s) return;
        if (!p.touched && !shazamBusy() && invulnerableTime<=0) {
            if (p.dangerous) event('pipes');
            if (p.narrow) event('narrow');
            if (s.afterShazam) event('shazam');
        }
        s.afterShazam=false;
    }
    return {restore,result,city,current,event,question,miss,hit,gate,stars,thresholds,max,baseMax,bonusMax};
})();
