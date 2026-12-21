// Настройка локального опыта. A — прежние пороги, H — только лечение,
// E — только силы, B — оба изменения, C — с учётом предметов и бросков на пути.
const FlightSupply=(()=>{
    const policy={mode:'g',waterBreak:true,lane:'delta'};
    const tuned=()=>policy.mode==='d'||policy.mode==='f'||policy.mode==='g';
    const healing=()=>tuned()||['h','b','c'].includes(policy.mode);
    const energy=()=>tuned()||['e','b','c'].includes(policy.mode);
    const combined=()=>policy.mode==='c'||tuned();
    const bounded=x=>Math.max(0,Math.min(1,x));
    const feather=t=>t==='stamina'||t==='infinite';
    const drink=t=>t==='drink'||t==='mocktail'||t==='egyptBeer';
    const fuel=t=>feather(t)||drink(t)||t==='icecream'||t==='honey';
    const meal=t=>t==='heart'||t==='apple'||t==='pizza'||t==='burger'||t==='hotdog';
    function value(t,thrown=false){
        if(t==='infinite')return maxStamina;
        if(t==='stamina')return 40;
        if(t==='icecream'||t==='honey')return 20;
        if(t==='drink')return 15;
        if(drink(t)||t==='apple')return 10;
        if(route.current===4&&t==='pizza')return thrown?10:5;
        return 0;
    }
    function pending(){
        let hp=0,power=0;
        // Прогноз только для выбора следующего предмета. Награду даёт лишь подбор.
        for(const it of items){
            if(it.x<=owl.x||it.collected||it.inPaw||it.pipeFall||it.fadeAway||it.frost||
               it.kick||it.charm||pipePickups.reserved(it))continue;
            if(meal(it.type))hp+=it.type==='heart'?1:.5;
            power+=value(it.type);
        }
        if(route.current===2){
            const b=NorthShots.buboSnapshot().shot;
            if(b&&!b.resolved)hp+=b.kind==='fish'?.5:b.kind==='gold'?2:0;
        }else if(route.current===3){
            const b=forestLife.buboSnapshot().cone;
            if(b&&!b.angry)power+=value('icecream',true);
        }else if(route.current===4){
            const b=routeFauna.buboSnapshot().toss;
            if(b&&!b.l.grumpy){power+=value('pizza',true);hp+=.5}
        }
        return {hp,power};
    }
    function credit(){
        // Отдельно от dry, измеряющего интервал между предложениями.
        pickupHistory.withoutHeal=0;
    }
    function record(){
        const h=pickupHistory;
        h.withoutHeal=lives<maxLives?Math.min(64,(h.withoutHeal||0)+1):0;
    }
    function assist(need,margin,seconds,rate,limit,pendingFeather){
        const h=pickupHistory,r=h.recent;
        const stock=combined()?pending():null;
        let repair=lives<maxLives&&h.dry+1>=limit;
        if(healing()&&lives<maxLives){
            const hp=lives+(stock?.hp||0)*.75;
            const interval=(tuned()?4.4:4)+(tuned()?3.94:3.6)*(hp-.5);
            const missed=combined()?Math.max(0,(h.withoutHeal||0)-h.dry):0;
            const step=h.dry+1+Math.min(interval*.23,missed*.24);
            const weight=bounded((step/interval-.71)/.32);
            repair=hp<maxLives&&weight>0&&FlightDice.draw('supply')<weight;
        }
        const previous=fuel(r[0])||r[0]===null&&fuel(r[1]);
        if(tuned()){
            const available=margin+.62*stock.power/rate;
            const canOffer=!pendingFeather&&infiniteStaminaTime<=0&&stamina<maxStamina;
            // Запас в пролётах до истощения учитывает подлёт и расход сил.
            const horizon=available/seconds,soon=horizon<2.1;
            const urgent=horizon<1;
            if(canOffer&&policy.mode!=='d'){
                const advance=(policy.mode==='g'?5.08:4.62)-.12*flightIntensity();
                need=soon||horizon<advance+1&&FlightDice.draw('supply')<bounded(.5+(advance-horizon)*.63);
            }
            if(stock.power>=10&&!soon&&previous)need=false;
            const chain=fuel(r[0])&&fuel(r[1]);
            if(chain&&(!urgent||fuel(r[2])))need=false;
            if(need&&previous&&!soon&&questionClock>=9.6)need=false;
            const first=repair&&(!need||!soon&&previous&&lives<=1.5||chain&&lives<=.5);
            return {need,repair,first,stock,urgent};
        }
        if(energy()&&need){
            const available=margin+.72*(stock?.power||0)/rate;
            const demand=bounded(.5+(3.8-.16*flightIntensity()-available/seconds)*.62);
            need=demand>0&&FlightDice.draw('supply')<demand;
            if(previous&&fuel(r[1])&&fuel(r[0]))need=false;
            if(previous&&questionClock>=8.7&&collected.question<FLIGHT_GOAL)need=false;
        }
        // При одновременном дефиците после первой возможности пополнить силы
        // оставляем окно для лечения. Пустые проёмы не заполняем принудительно.
        const first=healing()&&repair&&(!need||previous||stock?.power>0);
        return {need,repair,first,stock};
    }
    function treatment(prefer,normal){
        if(!healing())return normal();
        if(prefer&&combined()){
            if(route.current===3&&pickupAllowed('apple'))return 'apple';
            if(route.current===4&&pickupAllowed('pizza'))return 'pizza';
        }
        if(lives===maxLives-.5){
            const choices=(route.current===3?['pizza','burger','apple']:['pizza','burger','hotdog']).filter(pickupAllowed);
            if(choices.length)return choices[Math.floor(FlightDice.draw('supply')*choices.length)];
        }
        return normal();
    }
    function allowed(type){
        if(!energy()||!fuel(type))return true;
        const r=pickupHistory.recent;
        if(tuned()&&stamina<=24&&feather(type)&&!feather(r[1])&&!(fuel(r[1])&&fuel(r[2])))return true;
        if(feather(type)&&feather(r[0]))return false;
        if(drink(type)&&drink(r[0]))return false;
        if(fuel(r[0])&&fuel(r[1]))return false;
        return true;
    }
    return Object.assign(policy,{healing,energy,combined,assist,record,credit,allowed,treatment});
})();
