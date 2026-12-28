// Выполнить через page.evaluate на отдельном тестовом профиле после обучения.
module.exports=function checkFlightGaps(){
    const check=(v,msg)=>{if(!v)throw Error(msg)};
    const rnd=Math.random;
    let seed=501,empty=0,doubles=0,triples=0;
    try {
        Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
        gameActive=false;waterReset();
        route=freshRoute();
        collected=topicFlight();
        route.unlocked=5;
        for(let m=0;m<6;m++){
            chooseCity(m,false,CITIES[m].topics[0]);
            check(route.current===m,'Карта '+m);
            resetPickupHistory();
            pipes=[];items=[];
            let streak=0;
            for(let n=0;n<500;n++){
                spawnPipe(width+40);
                const p=pipes.at(-1),prev=pipes.at(-2);
                streak=p.pickup?Math.max(1,streak+1):Math.min(-1,streak-1);
                check(streak>=-3 && streak<=7,'Серия '+streak);
                if(streak<0)empty++;
                if(streak===-2)doubles++;
                if(streak===-3)triples++;
                if(streak<=-2){
                    const {min,max}=pipeVerticalBounds(p.gap);
                    check(p.top>=min && p.top<=max,'Границы');
                    // Активная обезьянка занимает проём без предмета, но это не пауза.
                    if(!p.life?.action&&max-min>=20)check(Math.abs(prev.top-p.top)>=4,'Высота');
                }
                pipes=[p];items=[];
            }
        }
        check(empty>750 && empty<1000 && triples>0 && doubles>triples,'Распределение пауз');
        chooseCity(0,false,'kino');
        dtMult=1;
        for(const kind of ['empty','moving','question','late']){
            waterReset();resetPickupHistory();items=[];
            const make=x=>({x,width:86,top:120,gap:220,bottom:height-340});
            const first=make(owl.x-43),next=make(first.x+262);
            pipes=kind==='late'?[first]:[first,next];
            spawnPipeItem(first,'water');
            if(kind==='moving')spawnPipeItem(next,'stamina');
            if(kind==='question')spawnPipeItem(next,'question');
            pipePickups.prime(first.pickup,2.24);
            if(kind==='late'){pipes.push(next);pipePickups.spawnQuiet(next)}
            const token=next.pickup;
            // Воду не сопровождает принудительная монета. Запланированное
            // пустое место и летящее независимо перо остаются прежними.
            if(kind==='empty')check(!token,'Пустой проём при разгоне воды');
            if(kind==='moving')check(token?.type==='stamina' && token.isMoving,'Сохранение пера');
            if(kind==='question')check(token?.type==='question','Сохранение вопроса');
            if(kind==='late')check(!!token,'Предмет в первом проёме после струи');
            const moving=!!token?.isMoving;
            if(token)check(pipePickups.reserved(token)===!moving,'Цель '+kind);
            check(!waterTime && pipePickups.quiet(),'Разгон');
            let gone=false;
            for(let i=0;i<180&&!gone;i++){
                next.x-=2.24;
                pipePickups.advance(2.24);
                if(token&&!moving)gone=pipePickups.step(token,2.24,0);
            }
            check(waterTime>0,'Струя '+kind);
            if(!token)check(!next.pickup,'Пустой проём после струи');
            else if(moving)check(!pipePickups.reserved(token)&&!token.pipeFall,'Перо '+kind);
            else check(gone && !token.collected && !pipePickups.reserved(token),'Смыв '+kind);
            check(!flightGaps.next(),'Пауза сразу после воды');
        }
        return {empty,doubles,triples};
    }finally{waterReset();Math.random=rnd}
}
