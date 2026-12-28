// Очки за прохождение одной темы. Дневной счёт, опыт и кошелёк живут отдельно.
let FLIGHT_GOAL = (typeof BuboStorage !== 'undefined' && BuboStorage.initialGoal) || 100;
let FIND_AT = Math.round(FLIGHT_GOAL * .9);
const tourEnds = goal => [0,12,25,39,53,68,84,100].map(n => Math.round(n * goal / 100));
let ROUND_ENDS = tourEnds(FLIGHT_GOAL);
const ROUND_GOAL = ROUND_ENDS.length-1;
function roundAt(n) {
    for(let i=1;i<=ROUND_GOAL;i++) if(n<ROUND_ENDS[i])return i-1;
    return ROUND_GOAL;
}
function completedRounds(f) { return roundAt(f.question); }
function migrate77(n) {
    n=Math.max(0,Math.min(77,n|0));
    if(n===77)return FLIGHT_GOAL;
    const r=Math.floor(n/11);
    return ROUND_ENDS[r]+Math.round((n%11)*(ROUND_ENDS[r+1]-ROUND_ENDS[r])/11);
}
function flightComplete(f) { return f.question === FLIGHT_GOAL; }
function flightShare(f) { return f.question / FLIGHT_GOAL; }
function createFlightScore() {
    const prices = [25, 17, 26], limit = 12, unit = FLIGHT_GOAL;
    const baseMax = FLIGHT_GOAL * prices.reduce((a,b)=>a+b), bonusMax = limit * unit;
    const max = baseMax + bonusMax;
    const thresholds = [1950, 4550, 6250].map(n => n * FLIGHT_GOAL / 100);
    // Рекорд очков сам по себе не подтверждает прохождение без поражений.
    const stars = (points, noLoss) => points >= thresholds[2] && noLoss ? 3 :
        points >= thresholds[1] ? 2 : points >= thresholds[0] ? 1 : 0;
    const keys = ['pipes','cool','narrow','energy','shazam','series','finish'];
    const clamp = (v,cap) => Number.isSafeInteger(v) ? Math.min(cap, Math.max(0,v)) : 0;
    function restore(raw, q=0) {
        const peak=Math.max(q,clamp(raw?.peak,FLIGHT_GOAL));
        const s = {
            peak, first:clamp(raw?.first,peak), clean:clamp(raw?.clean,peak),
            xp:clamp(raw?.xp,10000), coins:clamp(raw?.coins,1000000),
            missed:!!raw?.missed, hit:!!raw?.hit, exhausted:!!raw?.exhausted,
            afterShazam:!!raw?.afterShazam,drunkHit:!!raw?.drunkHit,freezeHit:!!raw?.freezeHit,
            broken:!!raw?.broken, damaged:!!raw?.damaged,
            previous:clamp(raw ? raw.previous : q,peak), bonuses:{}
        };
        // Не присваиваем неизвестные серии за этапы, начатые до обновления.
        if (!raw && !ROUND_ENDS.includes(q)) s.broken=s.damaged=s.exhausted=true;
        const stages = ROUND_GOAL;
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
        let value=f.quiz?.uid?0:stars(total,noLoss);
        if(f.quiz?.complete){
            const {normal,blitz}=FlightQuestions.marks(f);
            value=total>=thresholds[2]&&normal&&blitz?3:total>=thresholds[1]?2:1;
        }
        return {base,earned,extra,bonus,total,noLoss,stars:value};
    }
    function city(c) {
        const i=CITIES.indexOf(c);
        return PairBook.topics().reduce((a,id)=>{
            const f=PairBook.get(i,id,false);
            if(f){
                a.stars+=f.best;
                a.total+=f.bestScore;
            }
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
        if(!FlightRing.practice())medals.bonus(key);
    }
    function event(key) {
        const s=current();
        if (!s || collected.question>=FLIGHT_GOAL) return;
        const before=s.count;
        add(s,key,roundAt(collected.question));
        if (s.count!==before) {MapKeys.credit();StarBook.check();StorageManager.save()}
    }
    function question() {
        const s=current(), n=collected.question;
        if (!s || n<=s.peak) return;
        s.peak=n;
        if (!s.missed) s.first++;
        if (!s.hit) s.clean++;
        s.missed=s.hit=false;
        if (!ROUND_ENDS.includes(n)) return;
        const stage=roundAt(n)-1;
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
            if (crystalTime>0 || waterTime>0) p.dangerous=true;
            if (compressionTime>0 && currentCompressionFactor>0) p.narrow=true;
            return;
        }
        p.judged=true;
        if (!p.entered) return;
        StarBook.pass(p);
        const s=current();
        if (!s) return;
        if (!p.touched && !shazamBusy() && invulnerableTime<=0) {
            if(Math.abs(owl.y-p.top-p.gap/2)<p.gap*.23)FlightRing.add('gate',1,p);
            if (p.dangerous) event('pipes');
            if (p.narrow) event('narrow');
            if (s.afterShazam) {
                // Серия учитывает и чистый проём после повторного ШАЗАМа в том же туре.
                s.afterShazam=false;
                medals.add(23);
                event('shazam');
            }
            if (pipes.includes(p) && !p.preview && !p.shieldPass && !p.shzPass) {
                if (route.current===0 && p.dangerous) pfAwards.event('hazard');
                if (route.current===4 && p.toucans?.some(b=>b.fly && b.gone)) pfAwards.event('toucanGate');
                if (route.current===5 && p.life?.spell && p.life.lit) pfAwards.event('cobraGate');
            }
        }
        s.afterShazam=false;
    }
    return {restore,result,city,current,event,question,miss,hit,gate,stars,thresholds,max,baseMax,bonusMax};
}
// Перестраиваем пороги звёзд и стоимость бонусов вместе с длиной дистанции.
let FlightScore = createFlightScore();
function setFlightDistance(goal) {
    FLIGHT_GOAL = goal;
    FIND_AT = Math.round(goal * .9);
    ROUND_ENDS = tourEnds(goal);
    FlightScore = createFlightScore();
    CATEGORIES.question.count = TOTAL_THEMES = goal;
}
