// Одноразовый локальный профиль после пропуска урока. Закрыть после прогона.
module.exports=async function checkPickupTargets(page){
    await page.evaluate(()=>{
        if(!['localhost','127.0.0.1','[::1]'].includes(location.hostname)||BuboStorage.activeVkId||
            !pfGet()?.tutorialSkipped||gameActive||PG.xp||FlightAttempts.occupied().length)
            throw Error('Нужен новый локальный профиль');
        topicFlight().goalsSeen=true;
        startOrResumeFlight(selectedTopic());handleTap({keyboard:true});
        const raf=requestAnimationFrame;
        window.requestAnimationFrame=cb=>cb.name==='gameLoop'?0:raf.call(window,cb);
    });
    const results=[];
    for(const [w,h] of [[440,894],[390,844],[320,568],[375,760],[412,839],[894,440],[1024,768],[440,894]]){
        await page.setViewportSize({width:w,height:h});
        await page.waitForTimeout(360);
        const row=await page.evaluate(()=>{
            const rect=s=>document.querySelector(s).getBoundingClientRect();
            const mid=r=>[r.left+r.width/2,r.top+r.height/2];
            const delta=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
            const hud=rect('#bottomHud'),host=container.getBoundingClientRect();
            const bar=document.querySelector('#relicBadge');
            bar.hidden=false;
            const gem=rect('#icon_relic');
            const err={};
            if(!gem.width||hud.left<host.left-1||hud.right>host.right+1||hud.bottom>host.bottom+1)throw Error('Границы HUD '+JSON.stringify(hud));
            if(!FlightRing.launch(owl.x,owl.y,0))throw Error('Нет значка');
            FlightRing.tick(37.99);
            const goal=mid(rect('#flightTopic .topic-ring'));
            err.topic=delta(goal,mid(rect('.route-pickup')));
            err.stars=delta(goal,mid(rect('.route-pickup + .route-pickup')));
            FlightRing.tick(.02);
            const raf=requestAnimationFrame;
            let tick;
            try{
                window.requestAnimationFrame=cb=>{tick=cb};
                const start=performance.now();
                flyCrystalShards(100,140);
                const layer=container.lastElementChild,ctx2=layer.getContext('2d'),create=ctx2.createRadialGradient;
                const r=layer.getBoundingClientRect();
                ctx2.createRadialGradient=function(x,y,...args){
                    const pt=new DOMPoint(x,y).matrixTransform(this.getTransform());
                    err.crystal=delta(mid(rect('#icon_relic')),[r.left+pt.x*r.width/layer.width,r.top+pt.y*r.height/layer.height]);
                    return create.call(this,x,y,...args);
                };
                tick(start+955);tick(start+1100);
            }finally{window.requestAnimationFrame=raf}
            const k={phase:'fly',color:'#abcdef',clock:1,opened:0,limit:3,leg:1};
            SkyPanel.update(k,0,30,0);
            for(const a of document.querySelector('#skyPanel').getAnimations({subtree:true}))if(a.effect.getTiming().iterations!==Infinity)a.finish();
            const ring=rect('#skyScore canvas'),dest=SkyPanel.center(),point=mid(ring);
            point[1]-=8.5*ring.height/152;
            err.question=delta(point,[dest.x,dest.y]);
            SkyPanel.hide();
            return {ios:scaleFlightHud,w:innerWidth,h:innerHeight,err};
        });
        if(Object.keys(row.err).length!==4||Object.values(row.err).some(x=>!Number.isFinite(x)||x>1))throw Error(JSON.stringify(row));
        results.push(row);
    }
    return results;
};
