module.exports=function checkDrone(){
    if(gameActive||PG.xp||!pfGet()?.tutorialSkipped||!['localhost','127.0.0.1'].includes(location.hostname))throw Error('Нужен чистый локальный профиль');
    route.unlocked=5;
    chooseCity(1,false,'all');
    topicFlight().goalsSeen=true;
    startOrResumeFlight(selectedTopic());handleTap({keyboard:true});
    dtMult=1;items.length=pipes.length=0;
    owl.y=height*.5;stamina=90;lives=4;invulnerableTime=0;
    const token=()=>({type:'question',x:owl.x+116,y:owl.y,baseY:owl.y,radius:16,floatOffset:0});
    const p={x:owl.x,width:80,top:200,bottom:200,dock:{kind:'ram',upper:true},pickup:{}};
    pipes.push(p);encounters.launch(p.pickup,0);pipes.length=0;
    const d=encounters.drone;
    const dash=()=>Object.assign(d,{phase:'dash',left:19,fromX:owl.x+200,x:owl.x+200,fromY:owl.y,y:owl.y,toX:owl.x-60,aim:owl.y,hit:false});
    const it=token();items.push(it);dash();
    encounters.tick(2,0,13);encounters.tick(2,0,6);
    if(!it.kick||!items.includes(it)||lives!==3.5||stamina!==90)throw Error(JSON.stringify({it,lives,stamina,d,protected:routeFauna.protectedNow()}));
    updateFlightItems(2,0);
    if(it.baseY===owl.y)throw Error('Нет движения после удара');
    shieldTime=120;invulnerableTime=0;dash();encounters.tick(2,0,19);
    if(lives!==3.5)throw Error('Щит не спас');
    shieldTime=0;
    for(const ram of [true,false]){
        const target=token();items.length=0;items.push(target);
        Object.assign(d,{kind:ram?'ram':'laser',ram,phase:'lift',left:10,liftFrames:10,target,fromX:owl.x+200,fromY:owl.y-86});
        for(let i=0;i<10;i++)encounters.tick(2,0,1);
        if(items.includes(target)!==ram||!!target.kick!==ram||d.target)throw Error('Перехват '+d.kind);
    }
    Object.assign(d,{phase:'shot',left:10,hit:false,bolt:{x:owl.x+12,y:owl.y,vx:-10,vy:0}});
    encounters.tick(2,0,2);
    if(lives!==3||stamina!==90)throw Error('Лазер');
    // Силы упали во время рывка. Низкий запас запрещает новую атаку, но не отменяет контакт.
    d.ram=true;d.kind='ram';invulnerableTime=0;stamina=14;dash();encounters.tick(2,0,19);
    if(lives!==2.5||stamina!==14)throw Error('Таран при низком запасе сил');
    return {lives,stamina,ram:true,shield:true,laser:true};
};
