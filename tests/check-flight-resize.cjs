// На чистом профиле после пропуска урока. await page.evaluate(require('./tests/check-flight-resize.cjs'))
// Моделируем размеры мира при неизменном интерфейсе. Поворот экрана отдельно проверяет check-inventory-resume.
module.exports=function checkFlightResize(){
    const check=(v,name)=>{if(!v)throw Error(name)};
    check(!gameActive&&!tutorialSession&&route.current===0&&pfGet()?.tutorialSkipped&&!PG.xp,'Нужен новый профиль');
    check(FlightAttempts.start(),'Не удалось начать полёт');
    const original={width,height,hudBoundsCache,gameActive,waitingFirstTap,pipes,items,owl:{...owl}};
    const near=(a,b)=>Math.abs(a-b)<1e-6;
    const fit=(w,h)=>{
        const oldW=width,oldH=height;
        width=w;height=h;
        hudBoundsCache=null;
        fitFlightToScreen(oldW,oldH);
    };
    let trials=0;
    try{
        FlightRing.state();
        gameActive=true;waitingFirstTap=false;
        for(const [w,h] of [[340,735],[325,576]])for(const top of [93,116,194])for(const inside of [false,true]){
            width=w;height=h;hudBoundsCache=null;
            owl.x=getOwlStartX();owl.y=owl.baseY=top+80;
            const x=owl.x+owl.radius+(inside?-3:3);
            const pipe={x,top,gap:218,bottom:h-top-218,width:86};
            pipe.pickup={type:'question',x:x+43,y:top+110,baseY:top+109};
            pipes=[pipe];items=[pipe.pickup];
            const initial={x:owl.x,y:owl.y};
            for(let i=0;i<3;i++){
                fit(718,313);
                check(!near(pipes[0].top,top),'Проба не изменила высоту');
                if(i===1){
                    FlightWorld.capture();
                    collected.rest=JSON.parse(JSON.stringify(collected.rest));
                    check(FlightWorld.restore(),'Сохранение на узком экране');
                    check(pipes[0].pickup===items[0],'Потеря привязки предмета к проёму');
                }
                if(i===2)fit(506,302);
                fit(w,h);
                const p=pipes[0],item=items[0];
                check(near(p.x,x)&&near(p.top,top)&&near(p.bottom,h-top-218)&&p.gap===218,'После поворота сместилась труба');
                check(near(item.x,x+43)&&near(item.y,top+110)&&near(item.baseY,top+109),'После поворота сместился знак');
                check(near(owl.x,initial.x)&&near(owl.y,initial.y)&&near(owl.baseY,initial.y),'После поворота сместилась сова');
                trials++;
            }
        }
        return {trials};
    }finally{
        // Следующий кадр не должен рисовать неполные объекты теста.
        gameActive=original.gameActive;waitingFirstTap=original.waitingFirstTap;
        pipes=original.pipes;items=original.items;Object.assign(owl,original.owl);
        width=original.width;height=original.height;hudBoundsCache=original.hudBoundsCache;
    }
};
