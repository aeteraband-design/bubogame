// Через page.evaluate на отдельном чистом профиле для каждой карты.
module.exports=function checkGate(map=4){
    if(!Number.isInteger(map)||map<0||map>5)throw Error('Неизвестная карта')
    if(gameActive||PG.xp||!pfGet()?.tutorialSkipped||!['localhost','127.0.0.1'].includes(location.hostname))throw Error('Нужен локальный профиль')
    const slider=document.querySelector('#gfxSlider');slider.value=2;slider.dispatchEvent(new Event('input'))
    route.unlocked=5
    chooseCity(map,false,'all')
    topicFlight().goalsSeen=true
    startOrResumeFlight(selectedTopic());handleTap({keyboard:true})
    const s=FlightRing.state()
    dtMult=1;items.length=pipes.length=0
    owl.y=height*.5;owl.visible=true
    const p={x:owl.x-40,width:80,top:height*.28,bottom:height*.28,gap:height*.44,artVariant:0,forestVariant:0}
    pipes.push(p)
    if(map===4){routeEffects.start();if(routeEffects.active()!==6)throw Error('Дрёма')}
    if(map===3||map===5||map===1)routeEffects.start()
    shieldTime=240
    if(map===0||map===3){drunkTime=500;currentDrunkFactor=1}
    WX.on=true;WX.left=120;WX.peak=stormIntensity=stormCover=STORM.wet=STORM.fade=1
    const leg=map===4?1:3
    if(leg===3){s.skyDone=11;waterTime=120;crystalTime=180}
    collected.question=collected.points.peak=SkyFlight.goal(leg)
    if(map===4)pipes.length=0
    const timer=routeEffects.buboSnapshot().left
    const paints=[]
    let n=0
    while(s.sky?.phase!=='ready'&&n++<900){
        dtMult=routeEffects.sleepFrame(1)
        if(!dtMult||!SkyFlight.transition())throw Error('Не вошли '+map+' '+SkyFlight.pending()+' '+routeEffects.status)
        const k=s.sky
        if(k.phase==='gate'&&n%31===0)SkyFlight.tap()
        if(n===1||n===16||k.phase==='up'&&[1,26,63].includes(Math.round(k.t*60))){draw();paints.push(k.phase)}
        if(!Number.isFinite(owl.y)||shieldTime!==240||map!==4&&routeEffects.buboSnapshot().left!==timer||leg===3&&(waterTime!==120||crystalTime!==180))throw Error(JSON.stringify({map,n,city:route.current,leg:k.leg,y:owl.y,shieldTime,waterTime,crystalTime,timer,left:routeEffects.buboSnapshot().left}))
    }
    if(n>=900||routeEffects.napping||routeEffects.active()===6)throw Error('Сон в небе '+map)
    owl.vy=2
    if(!SkyFlight.tap()||!(owl.vy<0))throw Error('Нет взмаха '+map)
    draw()
    return {map,frames:n,paints:paints.length,vy:owl.vy}
}
