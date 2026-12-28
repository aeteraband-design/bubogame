// Через page.evaluate на чистом профиле после пропуска урока.
// В игре задаём позиции, таймеры и состояние встреч. Сигналы пишем до фильтра заданий дня.
module.exports=function checkDailyEvents() {
    const results=[], events=[], original=pfAwards.event;
    const kinds=['food','bananaCatch','swarm','stone','hazard','hiveClean','laserClear','toucanGate','cobraGate'];
    const check=(v,m)=>{if(!v)throw Error(route.current+' / '+m)};
    function expect(name,...wanted){
        check(events.join()===wanted.join(),name+' → '+events+' вместо '+wanted);
        results.push({city:route.current,name,events:events.splice(0)});
    }
    function reset(){
        pipes.length=items.length=0;
        pipeDistanceTracker=-500;
        clearAllBuffs();waterReset();crystalReset();routeEffects.reset();routeFauna.reset();encounters.reset();
        owl.x=getOwlStartX();owl.y=height*.5;owl.vy=0;
        dtMult=1;lives=3;stamina=maxStamina;
    }
    function restore(){
        FlightWorld.capture();
        collected.rest=JSON.parse(JSON.stringify(collected.rest));
        check(FlightWorld.restore(),'Снимок мира не открыт');
        delete collected.rest;
    }
    function pipe(extra={}){
        const p={x:owl.x-43,width:86,top:owl.y-120,gap:240,bottom:height-owl.y-120,artVariant:0,...extra};
        pipes.push(p);return p;
    }
    function pass(p){
        FlightScore.gate(p);
        p.x=owl.x-owl.radius-p.width-5;
        FlightScore.gate(p);FlightScore.gate(p);
    }
    function meals(menu){
        for(const [role,id] of Object.entries(menu)){
            reset();
            const p=pipe();
            spawnPipeItem(p,role);
            updateFlightItems(0,0);
            check(p.pickup.collected,'Пропуск '+role);
            medals.meal(p.pickup);
            restore();
            medals.meal(items[0]);
            updateFlightItems(0,0);
            expect(role,'food:'+id);
        }
    }
    function hazard(name,wet,shield,contact){
        reset();
        const p=pipe();
        if(wet)waterTime=120;else crystalTime=120;
        if(shield)shieldTime=300;
        if(contact)owl.y=p.top+2;
        update();
        check(p.entered&&p.dangerous&&!!p.touched===contact,name+' / вход');
        restore();
        pipes[0].x=owl.x-owl.radius-94;
        update();
        check(pipes[0].judged,name+' / выход');
        restore();
        FlightScore.gate(pipes[0]);
        expect(name,...(contact?[]:['hazard']));
    }
    function laser(phase,hit,shield){
        reset();
        if(shield)shieldTime=80;
        const x=owl.x+100,y=owl.y-95;
        const drone={kind:phase==='shot'?'laser':'ram',ram:phase==='dash',flight:30,
            phase,x,y,offset:0,age:40,above:1,left:.5,fromX:x,fromY:y,toX:owl.x-60,aim:y,
            bolt:{x:owl.x+6,y:hit?owl.y:y,vx:-12,vy:0}};
        encounters.buboRestore({...encounters.buboSnapshot(),drone});
        encounters.tick(2,0,1);
        check(drone.phase==='follow','Фаза дрона');
        restore();
        encounters.tick(2,0,1);
        expect([phase,hit,shield].join('/'),...(phase==='shot'&&!hit&&!shield?['laserClear']:[]));
    }
    function hive(touch){
        reset();
        const life={hive:true,warnChecked:true,variant:1,depth:71,anchor:{x:7,y:-10,r:4,angle:0},side:1,phase:0,bees:2};
        const p=pipe({life,lifeCity:3});
        owl.y=p.top+(touch?71:170);
        routeFauna.tick(2,0,1);
        p.x-=100;
        routeFauna.tick(2,0,1);
        check(life.done&&(routeEffects.active()===3)===touch,'Касание улья');
        restore();
        routeFauna.tick(2,0,1);
        expect(touch?'Разбудили':'Облетели',...(touch?[]:['hiveClean']));
        shazamStart();restore();routeEffects.cancelForShazam();
        expect(touch?'Разогнали':'Пустой ШАЗАМ',...(touch?['swarm']:[]));
    }
    // До броска ведём обезьянку к сове со штатной скоростью. Цель фиксируется при замахе.
    function toss(stone,shield,safe=false,miss=false){
        reset();
        const life={monkey:true,action:true,grumpy:stone,side:1,phase:0,warnChecked:true};
        const p=pipe({x:owl.x+274-43,life,lifeCity:4});
        owl.y=p.top+p.gap*(miss?.87:stone?.27:.49);
        if(shield)shieldTime=300;
        if(safe)invulnerableTime=80;
        let thrown=false;
        for(let i=0;i<160;i++){
            routeFauna.tick(2.5,0,1);
            p.x-=2.5;
            if(routeFauna.buboSnapshot().toss)thrown=true;
        }
        check(thrown&&!routeFauna.buboSnapshot().toss&&life.done,'Обезьянка не завершила бросок');
        check(lives===(stone&&!safe&&!miss&&!shield?2.5:stone?3:3.5),'Урон или лечение '+lives);
        restore();
        routeFauna.tick(2.5,0,1);
        expect(['Бросок',stone,shield,safe,miss].join('/'),...(!stone?['food:banana','bananaCatch']:shield&&!miss?['stone']:[]));
    }

    check(typeof original==='function','Нет pfAwards.event');
    pfAwards.event=(kind,value)=>{if(kinds.includes(kind))events.push(kind+(value?':'+value:''))};
    try {
        attempts+=4;paidAttempts+=4;
        const menus=[
            {pizza:'pizza',burger:'burger',hotdog:'hotdog'},
            {pizza:'pop',burger:'donut',hotdog:'candy',mocktail:'lemon'},
            {mocktail:'cocoa',hotdog:'bun'},
            {apple:'apple',pizza:'berry',burger:'nut',mocktail:'juice'},
            {pizza:'banana',burger:'pine',hotdog:'mango'},
            {pizza:'dates',hotdog:'fig',mocktail:'water',drink:'mint'}
        ];
        for(const [city,topic] of ['all','internet','math','geo','logic','russian'].entries()){
            returnToHome();
            route.unlocked=5;
            chooseCity(city,false,topic);
            topicFlight().goalsSeen=true;
            startOrResumeFlight(selectedTopic());
            handleTap({});
            check(gameActive&&!flightHeld&&route.current===city,'Старт полёта '+city);
            meals(menus[city]);
            reset();
            if(city===0){
                medals.meal({type:'pizza',collected:true});
                medals.meal({type:'pizza',preview:true,thrown:true});
                medals.meal({type:'pizza',tutorialDemo:true,thrown:true});
                pass({...pipe(),dangerous:true});
                pass(pipe({dangerous:true,preview:true}));
                pass(pipe({dangerous:true,shieldPass:true}));
                pass(pipe({dangerous:true,shzPass:true}));
                pass(pipe());
                expect('Предпросмотр, манекен, обход и обычная труба');
                hazard('Огонь',false,false,false);
                hazard('Вода со щитом',true,true,false);
                hazard('Удар щитом',false,true,true);
                hazard('Удар без щита',true,false,true);
            }
            if(city===1){
                laser('shot',false,false);laser('shot',true,false);
                laser('shot',true,true);laser('shot',false,true);laser('dash',false,false);
            }
            if(city===3){
                const preview=createRouteEffects(true);
                preview.show(3,10,false,1);preview.cancelForShazam();
                expect('Предпросмотр роя');
                hive(false);hive(true);
            }
            if(city===4){
                shieldTime=100;routeFauna.tick(2.5,0,1);
                pass(pipe({toucans:[{fly:true}]}));
                pass(pipe({toucans:[{fly:true,gone:true}],touched:true}));
                expect('Пустой щит, тукан сидит или задета арка');
                pass(pipe({toucans:[{fly:true,gone:true},{fly:true,gone:true}]}));
                expect('Два тукана, одна арка','toucanGate');
                toss(true,true);toss(true,false);toss(true,false,true);toss(true,true,false,true);toss(false,true);
            }
            if(city===5){
                pass(pipe({life:{spell:true}}));
                pass(pipe({life:{spell:true,lit:true},touched:true}));
                expect('Спящая кобра или задета колонна');
                pass(pipe({life:{spell:true,lit:true}}));
                expect('Светящиеся глаза','cobraGate');
            }
        }
        return results;
    }finally{pfAwards.event=original}
};
