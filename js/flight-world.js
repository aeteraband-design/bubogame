// На паузе предмет, его труба и источник эффекта остаются теми же объектами.
// Жизни и силы сохраняет FlightAttempts. Валюта и инвентарь остаются общими.
window.FlightWorld=(()=>{
    function pack(root){
        const refs=new Map(),table=[];
        function node(v){
            if(typeof v==='number'&&!Number.isFinite(v))return {n:String(v)};
            if(v===null||typeof v!=='object')return typeof v==='function'?undefined:v;
            if(v.c instanceof HTMLCanvasElement || typeof OffscreenCanvas!=='undefined'&&v.c instanceof OffscreenCanvas)return;
            // Три ряда из 41 числа задают натяжение паутины, скорость и место контакта.
            if(v instanceof Float32Array)return {floats:Array.from(v)};
            if(refs.has(v))return {r:refs.get(v)};
            const arr=Array.isArray(v);
            if(!arr&&![Object.prototype,null].includes(Object.getPrototypeOf(v)))return;
            const obj=arr?[]:{},r=table.push(obj)-1;refs.set(v,r);
            for(const k of Object.keys(v)){
                if(k==='__proto__'||k==='constructor'||k==='prototype')continue;
                const value=node(v[k]);if(value!==undefined)obj[k]=value;
            }
            return {r};
        }
        node(root);return table;
    }
    function unpack(table){
        const objects=table.map(o=>Array.isArray(o)?[]:{});
        table.forEach((v,i)=>{
            for(const [k,val] of Object.entries(v)){
                if(k==='__proto__'||k==='constructor'||k==='prototype')continue;
                objects[i][k]=val&&typeof val==='object'?(val.n?Number(val.n):Array.isArray(val.floats)?Float32Array.from(val.floats):objects[val.r]):val;
            }
        });
        return objects[0];
    }
    const parts=()=>[forestLife,routeFauna,routeEffects,pipePickups,NorthShots,encounters,routeGates,visitorArt];
    // Пока не видно карты, обе метки грозы заморожены. Паузы и вопросы
    // внутри облаков не должны сдвигать их вторично.
    let coveredAt=null;
    const flightTime=()=>flightHeld?heldAt:performance.now();
    function delayStorm(storm,ms){
        if(storm.flashT0>=0)storm.flashT0+=ms;
        if(storm.nextAt)storm.nextAt+=ms;
    }
    function weatherVisible(visible){
        if(!visible){coveredAt??=flightTime();return}
        if(coveredAt===null)return;
        delayStorm(STORM,flightTime()-coveredAt);
        coveredAt=null;STORM.lastT=0;
    }
    function capture(restoring=false){
        if(tutorialSession||hasWonGame||lives<=0||deathFreeze||!gameActive&&!restoring)return;
        const {on,left,peak}=WX;
        const {flashT0,flashX,flashPow,flash,bolt,nextAt,wet,ice,fade}=STORM;
        const {count,...shazam}=SHZ;
        const storm={flashT0,flashX,flashPow,flash,bolt,nextAt,wet,ice,fade};
        const t=flightTime();
        if(coveredAt!==null)delayStorm(storm,t-coveredAt);
        const world={width,height,cityOffset,lake:route.current===3?routeMotion.lakeState():null,protection:FlightQuiz.protection,routeClock,camZoom,sobRate:window.__sobRate,soberLv:window.__soberLv,inWater:window.__owlInWater,
            hazard:collected.hazard,questionClock,relicClock,lastPick:{...__lastPick},t,owl,wx:{on,left,peak},storm,shazam,pickupHistory,flightGaps,
            waterId:WATERFX.id,waterWet:WATERFX.wetT,crystalId:CRYSTAL.id,crystalHeat:crystalRedK,flightT:STORM.flightT,modules:parts().map(m=>m.buboSnapshot()),pipes,items,frame,pipeDistanceTracker,gameSpeedFactor,gameSpeedFrom,gameSpeedTarget,gameSpeedT,spacingFactor,spacingFrom,spacingTarget,spacingT,
            invulnerableTime,shieldTime,badShieldTime,shieldAppearAnim,infiniteStaminaTime,speedBoostTime,slowMotionTime,compressionTime,currentCompressionFactor,currentDifficultySqueeze,
            foodPortions,drinkCount,overeatTime,drunkTime,currentOvereatFactor,currentDrunkFactor,iceCreamCount,freezeTime,currentFreezeFactor,
            lowStaminaSoundTimer,lastCompressSpawnTime,lastSpawnedItemType,prevDistMult,pipesSinceIceCream,pipesSinceTheme,lastSpeedSpawnTime,lastSlowSpawnTime,lastShieldSpawnTime,
            waterTime,waterStreams,crystalTime,crystals,crystalPending,stormCover,stormIntensity,flightCoinBalance,flightStartingCoins,lastKnownDiffIdx};
        // После отскока предмет ещё можно подобрать. Декоративные частицы не сохраняем.
        const rebounds=particles.filter(p=>p.rebound);
        if(rebounds.length)world.rebounds=rebounds;
        collected.rest=pack(world);
    }
    function shift(t){
        const pause=performance.now()-t;
        if(SHZ.state==='armed')SHZ.armUntil+=pause;
        if(coveredAt===null)delayStorm(STORM,pause);
        STORM.lastT=0;lastTime=0;
    }
    function restore(){
        if(!collected.rest)return false;
        const o=unpack(collected.rest);
        ({pipes,items,frame,pipeDistanceTracker,gameSpeedFactor,gameSpeedFrom,gameSpeedTarget,gameSpeedT,spacingFactor,spacingFrom,spacingTarget,spacingT,
            invulnerableTime,shieldTime,shieldAppearAnim,infiniteStaminaTime,speedBoostTime,slowMotionTime,compressionTime,currentCompressionFactor,currentDifficultySqueeze,
            foodPortions,drinkCount,overeatTime,drunkTime,currentOvereatFactor,currentDrunkFactor,iceCreamCount,freezeTime,currentFreezeFactor,
            lowStaminaSoundTimer,lastCompressSpawnTime,lastSpawnedItemType,prevDistMult,pipesSinceIceCream,pipesSinceTheme,lastSpeedSpawnTime,lastSlowSpawnTime,lastShieldSpawnTime,
            waterTime,waterStreams,crystalTime,crystals,crystalPending,stormCover,stormIntensity,flightCoinBalance,flightStartingCoins,lastKnownDiffIdx}=o);
        badShieldTime=o.badShieldTime||0;
        particles=o.rebounds||[];
        Object.assign(owl,o.owl);Object.assign(WX,o.wx);Object.assign(STORM,o.storm);
        FlightQuiz.restoreProtection(o.protection);
        camZoom=o.camZoom??1;
        routeClock=o.routeClock??routeClock;
        cityOffset=o.cityOffset??cityOffset;
        if(route.current===3)routeMotion.restoreLake(o.lake);
        window.__sobRate=o.sobRate??1; window.__soberLv=o.soberLv??-1; window.__owlInWater=o.inWater??0;
        STORM.pausedWx=null;
        Object.assign(SHZ,o.shazam);Object.assign(pickupHistory,{withoutHeal:0},o.pickupHistory);
        Object.assign(flightGaps,o.flightGaps);WATERFX.id=o.waterId;WATERFX.wetT=o.waterWet||0;CRYSTAL.id=o.crystalId||0;crystalRedK=o.crystalHeat||0;STORM.flightT=o.flightT||0;
        parts().forEach((m,i)=>m.buboRestore(o.modules[i]));
        if(o.hazard)collected.hazard=o.hazard;
        questionClock=o.questionClock||0;relicClock=o.relicClock||0;
        for(const k of Object.keys(__lastPick))delete __lastPick[k];
        Object.assign(__lastPick,o.lastPick);
        coveredAt=null;
        AudioFX._lastSpeedState=speedBoostTime>0?'boost':slowMotionTime>0?'slow':'normal';
        shift(o.t);
        fitFlightToScreen(o.width,o.height);
        // Запоминаем резерв в самом снимке, чтобы предпросмотр не создавал его снова.
        if(StarBook.sync())capture(true);
        owl.visible=true;lastBuffStateKey='';
        return true;
    }
    function resizePlan(f,resize){
        const o=unpack(f.rest);
        if(!o.hazard)return;
        resize(o.hazard);
        f.rest=pack(o);
    }
    let waiting=false,when=0;
    // Сохраняем дистанцию и расстановку предметов. Под ближайшим сводом
    // оставляем место для первого взмаха (подъём примерно на 18 единиц).
    const nearbyGate=()=>pipes.find(p=>p.x+p.width>=owl.x-owl.radius&&p.x<owl.x+145);
    function safeReturn(){
        if(SkyFlight.current()||routeEffects.locked()||routeFauna.held()||shazamBusy())return;
        const near=nearbyGate();
        const mid=near?near.top+near.gap/2:height*.5;
        const room=near?near.gap/2-currentDifficultySqueeze-currentCompressionFactor*compressionMaxForLevel()-owl.radius-12:0;
        owl.y=owl.baseY=Math.max(owl.radius+56,Math.min(height-owl.radius-8,mid+Math.min(10,Math.max(0,room))));
        owl.vy=0;owl.rotation=0;
    }
    function preview(){
        if(!collected.rest||tutorialSession||!waitingFirstTap||window.FlightQuiz?.frozen)return;
        waiting=true;
        const old=dtMult;
        try{
            dtMult=0;gameActive=true;waitingFirstTap=false;
            safeReturn();
            draw();
        }finally{
            restore();safeReturn();dtMult=old;gameActive=false;waitingFirstTap=true;
        }
        when=performance.now();
    }
    function takeOff(){
        if(!waiting)return false;
        waiting=false;shift(when);
        FlightQuiz.motion(FlightRing.state());
        if(!SkyFlight.current()&&nearbyGate())FlightQuiz.restoreProtection(Math.max(FlightQuiz.protection,48));
        return true;
    }
    return {capture,restore,shift,weatherVisible,resizePlan,preview,takeOff,get waiting(){return waiting},reset(){weatherVisible(true);waiting=false}};

})();
