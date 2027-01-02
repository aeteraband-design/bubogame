// Через page.evaluate после пропуска обучения на отдельном локальном профиле.
module.exports=async function checkPipeSteps(){
    if(gameActive||PG.xp||!pfGet()?.tutorialSkipped||!['localhost','127.0.0.1'].includes(location.hostname))throw Error('Нужен локальный профиль')
    await qzLoadBank()
    route.unlocked=5
    const result=[]
    for(let map=0;map<6;map++){
        chooseCity(map,false,CITIES[map].topics[0])
        if(route.current!==map)throw Error('Карта '+map)
        collected=topicFlight()
        FlightDice.init(FlightRing.state())
        collected.question=5
        flightGaps.plan=[false]
        lives=5;stamina=100;gameSpeedFactor=1
        let up=0,down=0,max=0,passes=0
        for(let i=1;i<=2000;i++){
            const seed=Math.imul(i,2654435761)>>>0
            collected.quiz.streams.layout=seed
            const gap=pipeGapForLevel()
            function step(span=340,rest=0){
                const vb={min:60,max:60+span}
                const prev={pickup:{type:'question'},gap,top:i%2?vb.min:vb.max}
                const pipe={top:prev.top,gap,stepRest:rest}
                rarePipeStep(pipe,prev,vb)
                const d=pipe.top-prev.top
                if(d&&(pipe.top<vb.min||pipe.top>vb.max||Math.abs(d)>162||pipe.stepRest!==9||pipe.bottom!==height-pipe.top-gap))throw Error('Границы')
                if(collected.quiz.streams.layout!==seed)throw Error('Сдвиг генератора')
                return d
            }
            const delta=step()
            if(delta>0)down++
            if(delta<0)up++
            max=Math.max(max,Math.abs(delta))
            if(step(72)||step(340,1)||Math.abs(step(126))>116)throw Error('Короткий экран или передышка')
            for(const speed of [.7,1.3,2]){
                gameSpeedFactor=speed
                if(step())throw Error('Скорость '+speed)
            }
            gameSpeedFactor=1
            speedBoostTime=180
            if(step())throw Error('Разгон')
            speedBoostTime=0
        }
        if(!up||!down||max!==162)throw Error('Перепады '+map+' '+[up,down,max])
        // Самый резкий шаг, минимальный просвет, без щита. Находим хотя бы один путь
        // без касания по маскам карты, между взмахами не менее 10 тактов.
        for(const [speed,spacing] of [[.7,.75],[1,1],[1.3,1],[2,1]])for(const dir of [-1,1])for(const level of DIFF_LEVELS.slice(0,4)){
            const dist=FLIGHT_PIPE_STEP*spacing,vel=FLIGHT_BASE_SPEED*level.speedMult*speed,center=height/2-dir*81
            const pair=[0,1].map(n=>({width:86,top:center+162*n*dir-109,bottom:height-center-162*n*dir-109,gap:218,artVariant:0,forestVariant:0}))
            let paths=[{v:0,y:center,last:-10}]
            for(let t=0;t<Math.ceil((dist+100)/vel);t++){
                const next=new Map()
                pair.forEach((b,j)=>b.x=owl.x-43+j*dist-t*vel)
                for(const state of paths)for(const flap of [false,true]){
                    if(flap&&t-state.last<10)continue
                    const v=(flap?owl.jump*(speed===2 ? .90:1):state.v)+owl.gravity*(speed===2 ? .82:1),y=state.y+v
                    if(Math.abs(y-height/2)>160)continue
                    owl.y=y;owl.vy=v;owl.rotation=Math.min(.48,Math.max(-.38,v*.055))
                    if(pair.some(b=>routeGates.contact(b,level.targetSqueeze,false)))continue
                    const key=Math.round(y/5)*100+Math.round(v*2)
                    next.set(key,{y,v,last:flap?t:state.last})
                }
                paths=[...next.values()]
                if(!paths.length)throw Error('Нет пути '+[map,speed,dir,level.name,t])
            }
            passes++
        }
        result.push({map,up,down,max,passes})
    }
    return result
}
