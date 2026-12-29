// Одноразовый профиль после пропуска урока, page.evaluate. При ошибке повторить с тем же seed.
module.exports=async function checkShieldSequences(){
    await qzLoadBank();
    if(gameActive||!pfGet()?.tutorialSkipped||FlightAttempts.occupied().length)throw Error('Нужен новый профиль');
    topicFlight().goalsSeen=true;
    startOrResumeFlight(selectedTopic());
    handleTap({keyboard:true});
    const oldCity=route.current,originalStep=dtMult;
    let hits=0,restores=0,expired=0;
    try{
        items.length=pipes.length=particles.length=0;
        owl.x=width/2;owl.y=height/2;
        for(let seed=1;seed<=600;seed++){
            let state=seed;
            const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
            const check=(ok,msg)=>{if(!ok)throw Error('seed '+seed+', карта '+route.current+': '+msg)};
            route.current=seed%6;
            owl.vy=0;
            shieldTime=badShieldTime=20;
            const type=['question','heart','coin','skySign','wardrobeFind'][Math.floor(rand()*5)];
            const it={type,x:owl.x+4,y:owl.y,radius:type==='skySign'?10:20};
            check(deflectPickup(it,2),'нет первого отскока');
            // Чередуем повторный контакт, сохранение частицы и ускорение движения.
            while(badShieldTime>0){
                if(rand()<.18){
                    particles[0]=JSON.parse(JSON.stringify(particles[0]));
                    restores++;
                }
                const pt=particles[0],angle=rand()*2*Math.PI,x=Math.cos(angle),y=Math.sin(angle);
                const speed=rand()*4,v=.8+rand()*5;
                const dt=[.5,1,2][Math.floor(rand()*3)];
                shieldAppearAnim=Math.max(0,badShieldTime-8);
                const r=pickupShieldRadius(pt.rebound);
                owl.vy=rand()*3-1.5;
                Object.assign(pt,{x:owl.x+x*(r-.5),y:owl.y+y*(r-.5),vx:-x*v,vy:owl.vy-y*v});
                check(advanceRicochet(pt,dt,speed,0),'видимый предмет пропал');
                check((pt.vx*x+(pt.vy-owl.vy)*y)>0,'не отлетел');
                check(pt.alpha===1&&pt.token.radius===it.radius&&Number.isFinite(pt.angle),'повреждение частицы');
                pt.x=owl.x;pt.y=owl.y;
                check(!catchBounce(pt)&&particles.length===1,'подбор или дубль до конца щита');
                hits++;
                shieldTime=badShieldTime=Math.max(0,badShieldTime-dt);
            }
            check(catchBounce(particles[0]),'предмет недоступен после окончания щита');
            particles.length=0;
            expired++;
        }
    }finally{
        route.current=oldCity;dtMult=originalStep;returnToHome();
    }
    return {hits,restores,expired};
};
