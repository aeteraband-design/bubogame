// Состояния перехода независимы от ручной паузы и полётного времени.
window.FlightQuiz=(()=>{
    const conf=FlightRing.config,bank=FlightQuestions,card=FlightCard;
    let active=false,epoch=0,frameId=0,waitForTap=false,suspendedAt=0,epochStart=0;
    let correction=null,current=null,brake=0,ramp=0,protect=0,countAt=0,countLast=0;
    const pressed=new Set();
    addEventListener('pointerdown',e=>pressed.add(e.pointerId),true);
    for(const ev of ['pointercancel','pointerup'])addEventListener(ev,e=>pressed.delete(e.pointerId),true);
    let sample=null;
    const state=()=>sample||FlightRing.state();
    const event=()=>state().queue[0];
    const audio=on=>{
        const a=AudioFX;
        if(!sample&&!tutorialSession){
            a._inQuestion=on;
            a.setMode(on?'quiz':a._inSky?'sky':'game');
        }
        if(!a.ctx||!a.questionGain)return;
        const gain=a.questionGain.gain,t=a.ctx.currentTime;
        gain.cancelScheduledValues(t);
        gain.setTargetAtTime(on?.38:1,t,on?.085:.19);
    };
    function safe(){
        if(deathFreeze||flightHeld||approachingHint||document.hidden||routeEffects.locked()||routeEffects.napping||routeFauna.held()||shazamBusy())return false;
        const drone=route.current===1&&encounters.drone;
        if(drone&&drone.phase!=='follow')return false;
        if(route.current===2&&(NorthShots.incoming||visitorArt.windingUp))return false;
        if(route.current===3&&forestLife.incoming)return false;
        if(route.current===4&&routeFauna.incoming)return false;
        const pad=owl.radius+12,near=owl.y+owl.vy*9;
        if(Math.min(owl.y,near)<pad+16||Math.max(owl.y,near)>height-pad-16)return false;
        if(waterStreams.some(s=>s.on&&Math.abs((s.pipe.x+s.pipe.width*s.fx)-owl.x)<55)||crystals.some(s=>Math.hypot(s.x-owl.x,s.y-owl.y)<80))return false;
        return !pipes.some(p=>p.x+p.width>owl.x-pad&&p.x<owl.x+pad+64);
    }
    function scale(dt){
        if(!gameActive||tutorialSession||flightHeld)return 1;
        if(brake){
            brake=Math.max(.001,brake-dt);
            return .1+.9*(brake/conf.brakeMs)**1.35;
        }
        if(ramp){
            ramp=Math.max(0,ramp-dt);
            return .24+.76*(1-ramp/540);
        }
        return 1;
    }
    function check(){
        if(tutorialSession||active||!gameActive||waitingFirstTap||hasWonGame||BuboStorage.stopped)return;
        const s=state();
        if(s.closed&&!s.finishing&&!s.blitz&&!s.queue.length&&!s.sky)bank.warm(s,'l');
        if(s.dirty){delete s.dirty;bank.save()}
        if(document.hidden||flightHeld||deathFreeze||lives<=0)return;
        if(stopDue(s))freeze();
    }
    function stopDue(s){
        if(s.finishing)return true;
        const ev=s.queue[0];
        if(!ev){brake=0;return}
        // В небе эффекты карты уже заморожены и не могут закончиться сами.
        if(ev.sky){brake=0;return s.sky?.phase==='question'}
        if(routeEffects.active()===6||StarBook.blocking()){brake=0;return}
        if(approachingHint||s.seconds<s.next&&!s.closed)return;
        const limit=s.closed?.75:2.6;
        // У границы 90/63 не даём следующему знаку или звезде обогнать
        // заработанную карточку. В тесном месте действует тот же защищённый возврат.
        const imminent=s.closed&&items.some(it=>(it.type==='question'||it.type==='secret')&&
            !it.collected&&!it.fadeAway&&!it.pipeFall&&Math.abs(it.x-owl.x)<owl.radius+it.radius+66);
        if(!imminent){
            if(s.wait<.26||!brake&&s.wait<limit&&!safe())return;
            if(!brake&&conf.entry==='brake'&&!goalMotion.matches){brake=conf.brakeMs;return}
            if(brake>.001)return;
        }
        ev.forced=!safe();ev.wait=s.wait;ev.entry=conf.entry;
        return true;
    }
    function freeze(reload=false){
        if(active)return;
        const s=state();
        if(!reload)FlightWorld.capture();
        medals.defer();pauseFlightCues(s.finishing);delete s.dirty;
        s.paused=true;active=true;suspendedAt=performance.now();epochStart=suspendedAt;brake=0;
        gameActive=true;waitingFirstTap=false;lastTime=0;
        document.getElementById('tapToStartMsg').classList.add('hidden');
        FlightRing.paint();flushHud();setFlightButton(true);
        bank.save();audio(true);card.open();load();
    }
    function finish(){
        if(tutorialSession||hasWonGame||route.pending||!flightComplete(collected))return false;
        const s=state();
        s.closed=true;s.dirty=true;
        // Сотый знак открывает последний подъём. Сохранённый классический
        // Блиц версии 0.19 доигрывается без смены уже выданных вопросов.
        if(!s.finishing&&!s.complete&&!s.blitz&&!s.queue.length&&!(s.skyDone&4)){
            s.skyDone|=SkyFlight.roadMask();
            return false;
        }
        if(s.sky)return false;
        s.finishing=true;
        return true;
    }
    function restore(){
        if(tutorialSession)return;
        const s=state();
        if(!s.paused&&!s.finishing&&!s.returning)return;
        waitingFirstTap=false;gameActive=true;
        document.getElementById('tapToStartMsg').classList.add('hidden');
        const liveDt=dtMult;
        try{
            dtMult=0;
            // Первое изображение после обновления строим из сохранённого состояния.
            draw();
            if(collected.rest)FlightWorld.restore();
        }finally{dtMult=liveDt}
        freeze(true);
    }
    async function load(){
        const token=++epoch,s=state();
        cancelAnimationFrame(frameId);
        current=null;
        if(s.returning){askReturn();return}
        // При обычной загрузке остаётся кадр полёта или предыдущий ответ.
        // Подсказка появляется только при действительно медленной сети.
        const late=setTimeout(()=>{
            if(active&&token===epoch&&!current)card.message('Вопрос','Ждём загрузку задания…');
        },2400);
        try{
            await qzLoadBank();
            if(!active||token!==epoch)return;
            if(s.blitz?.awaitingBank)bank.syncBlitz(s);
            SkyFlight.syncLimit(s);
            if(!s.queue.length&&s.finishing){
                if(!s.blitz)bank.startBlitz(s);
                if(!s.queue.length){settle();return}
            }
            if(!s.queue.length){resume();return}
            const ev=event();
            const q=await bank.prepare(s,ev);
            if(!active||token!==epoch)return;
            if(!q){
                if(s.finishing){settle();return}
                card.message(bank.emptyTitle(),'Продолжай полёт. Звёзды зависят от очков и уже данных ответов.','fly','К полёту');return;
            }
            await qzWaitForAsset(document.fonts.ready);
            if(!active||token!==epoch)return;
            if(!ev.sky&&ev.blitz===1&&!ev.deadline&&!s.blitz.intro&&!document.hidden){
                const duration=BlitzIntro.show();
                SkyArt.sound('blitz');
                await new Promise(resolve=>setTimeout(resolve,duration));
                BlitzIntro.hide();
                if(!active||token!==epoch)return;
                s.blitz.intro=true;
            }
            if(!ev.deadline&&document.hidden){
                waitForTap=true;card.message('Вопрос готов','Начни, когда будешь готов.','open','Открыть вопрос');return;
            }
            current=q;
            card.question(s,ev,q);
            if(ev.result)return;
            const img=card.el.querySelector('.fq-photo img');
            if(img){
                // Не показываем готовую панель на мгновение перед её взлётом.
                card.el.classList.add('waiting');
                await qzWaitForAsset(img.decode(),bank.find(ev.id)?.photo?.src);
                if(!active||token!==epoch)return;
                card.el.classList.remove('waiting');
            }
            if(!ev.deadline){
                if(document.hidden){waitForTap=true;card.message('Вопрос готов','Начни, когда будешь готов.','open','Открыть вопрос');return}
                if(ev.sky)Haptics.vibrate(24);
                const intro=ev.sky||ev.blitz?card.unfold():0;
                bank.show(ev,Date.now(),intro);
                if(ev.blitz&&ev.blitz<s.blitz.size)bank.warm(s,s.blitz.levels[ev.blitz]);
            }
            tick();
        }catch(e){
            if(token!==epoch||BuboStorage.stopped)return;
            console.warn('Вопрос не готов',e.message);
            card.message('Не удалось открыть вопрос','Сохранили полёт. Попробуй загрузить задание ещё раз.','open','Повторить');
        }finally{clearTimeout(late)}
    }
    function tick(){
        if(!active||BuboStorage.stopped)return;
        const ev=event();
        if(!ev||ev.phase!=='ask')return;
        const now=Date.now();
        if(now>=ev.deadline){pick(-1);return}
        // Один сигнал на границе каждой фазы, без повтора при возврате из фона.
        if(now>=ev.open&&!ev.readCue){
            ev.readCue=true;
            if(!document.hidden&&now<ev.ready&&now-ev.open<300)SkyArt.sound('readStart');
        }
        if(now>=ev.ready&&!ev.answerCue){
            ev.answerCue=true;
            if(!document.hidden&&now-ev.ready<300)SkyArt.sound('answerStart');
        }
        // Как на циферблате. При возврате не воспроизводим пропущенные тики.
        const left=ev.deadline-now,second=Math.ceil(left/1000);
        if(now>=ev.ready&&second<=5&&second<(ev.tickSecond??(ev.warned?3:6))){
            ev.tickSecond=second;
            if(!document.hidden&&second*1000-left<300){
                SkyArt.sound('tick');
            }
        }
        card.timer(ev,now);
        frameId=requestAnimationFrame(tick);
    }
    // Только внутри учебной сцены. У примера нет ID, брони, записи и выплаты.
    // Таймер, панель, удержание пальца и отсчёт те же, что в обычном полёте.
    function example(q,index,size,right,done,lessonAnswers=[]){
        if(!tutorialSession||active)return;
        const blitz=index+1,lv=qzLevel(q.lvl);
        const ev={sample:true,tour:1,blitz,order:'ABCD',phase:'ask',prize:bank.prices()[index]};
        sample={queue:[ev],done,lessonAnswers,blitz:{size,target:size-1},blitzRight:right,blitzAsked:index};
        active=true;current=q;lastTime=0;
        audio(true);card.open(blitz);card.question(sample,ev,q);
        // Как в небе, оставляем всё время на чтение после прилёта карточки.
        Haptics.vibrate(24);
        ev.open=Date.now()+card.unfold();
        ev.ready=ev.open+conf.read*1000;
        ev.deadline=ev.ready+lv.seconds*1000;
        tick();
    }
    function finishExample(){
        const done=sample.done,right=sample.blitzRight,result=sample.queue[0].result;
        sample=null;
        close();
        done(right,result);
    }
    function pick(i){
        if(!active||!current||!event())return;
        const s=state(),ev=event();
        if(sample){
            const now=Date.now();
            if(ev.result||now<ev.ready||now<ev.deadline&&(!Number.isInteger(i)||i<0||i>3))return;
            const timeout=now>=ev.deadline,chosen=timeout?'':ev.order[i];
            ev.result={timeout,chosen,ok:chosen===current.correct};
            ev.phase='explain';
            if(ev.blitz){s.blitzAsked++;if(ev.result.ok)s.blitzRight++}
        }else try{if(!bank.decide(s,ev,i))return}
        catch(e){if(BuboStorage.stopped)return;throw e}
        cancelAnimationFrame(frameId);card.question(s,ev,current);card.outcomeMotion();
        if(document.hidden)return;
        if(ev.result.timeout){
            // Срок мог истечь давно, пока вкладка была заморожена.
            if(Date.now()-ev.deadline<300){
                Haptics.vibrate(24);
                SkyArt.sound('timeout');
            }
            return;
        }
        Haptics.answer(ev.result.ok);
        AudioFX.playQuizFeedback(ev.result.ok);
    }
    function settle(){
        const s=state();
        if(!s.finishing||s.complete)return;
        BuboStorage.transaction(()=>{
            s.complete=true;s.finishing=false;s.paused=false;s.unseen=true;
            delete collected.rest;
            gameActive=false;waitingFirstTap=false;cityFinish();bank.save();
        });
        close();
        triggerVictory();
    }
    function close(){
        ++epoch;cancelAnimationFrame(frameId);BlitzIntro.hide();card.close();audio(false);bank.cool();
        active=false;current=null;waitForTap=false;lastTime=0;brake=0;countAt=0;
    }
    function askReturn(){
        waitForTap=true;countAt=0;cancelAnimationFrame(frameId);
        canvas.__resized=true;
        card.continuePrompt();
    }
    // На 0:00 сразу переходим к следующей заработанной карточке или полёту за флагом.
    const noMoreFlight=()=>sample?!!event()?.blitz:state().sky?.leg===3&&SkyFlight.collectionEnded(state());
    function resume(){
        if(sample&&countAt)return;
        const s=state();s.returning=true;if(!sample)bank.save();
        if(document.hidden||sceneUnavailable||waitForTap){askReturn();return}
        if(s.sky||sample)canvas.__resized=true;
        if(s.sky){AudioFX.skyMix(true);audio(false)}
        if((s.sky||sample)&&card.el.querySelector('.fq-panel')?.dataset.view==='answer')SkyArt.sound('exit');
        const fold=(s.sky||sample)&&!goalMotion.matches&&card.el.querySelector('.fq-panel')?.dataset.view==='answer';
        countLast=performance.now();
        const travel=fold?card.fold():0;
        countAt=countLast+travel;
        if(!travel&&!noMoreFlight())card.count(3);
        frameId=requestAnimationFrame(countdown);
    }
    function countdown(now){
        if(!active||!countAt||BuboStorage.stopped)return;
        if(document.hidden||sceneUnavailable){askReturn();return}
        // Заморозка вкладки или процесса может прийти без visibilitychange.
        // Скачок часов не заменяет игроку пропущенный отсчёт.
        if(now-countLast>420){askReturn();return}
        countLast=now;
        if(now<countAt){frameId=requestAnimationFrame(countdown);return}
        const step=Math.floor((now-countAt)/500);
        if(!noMoreFlight()&&(step<3||pressed.size)){
            card.count(step>=3?'•':3-step);
            frameId=requestAnimationFrame(countdown);return;
        }
        if(sample)return finishExample();
        const s=state();motion(s);
        FlightWorld.shift(suspendedAt);
        close();FlightRing.paint(s.sky?1:0);bank.save();medals.resume();resumeFlightCues();
    }
    function act(action){
        if(!active||BuboStorage.stopped)return;
        if(action==='open'){
            const button=card.el.querySelector('[data-fq="open"]');
            if(button?.disabled)return;
            if(button)button.disabled=true;
            waitForTap=false;load();return;
        }
        if(action==='fly'){waitForTap=false;resume();return}
        if(action!=='next')return;
        const s=state(),ev=event();
        if(!ev?.result)return;
        if(sample){
            resume();
            return;
        }
        if(ev.forced)s.guard=true;
        if(ev.blitz)s.lastBlitzKey=ev.key;
        if(!bank.advance(s))return;
        if(s.finishing){bank.save();load()}
        else {waitForTap=false;resume()}
    }
    function suspend(){
        pressed.clear();
        if(!active||BuboStorage.stopped)return;
        if(countAt)askReturn();
        if(event()?.phase==='ask'&&Date.now()>=event().deadline)pick(-1);
        // Просроченный ответ выше тоже мог остановить запись профиля.
        if(!sample&&!BuboStorage.stopped){
            try{bank.save()}catch(e){if(!BuboStorage.stopped)throw e}
        }
    }
    addEventListener('blur',suspend);
    canvas.addEventListener('contextlost',suspend);
    document.addEventListener('freeze',suspend);
    document.addEventListener('resume',()=>{
        if(active&&event()?.phase==='ask'){cancelAnimationFrame(frameId);tick()}
    });
    addEventListener('pageshow',()=>{if(active&&event()?.phase==='ask'){cancelAnimationFrame(frameId);tick()}});
    document.addEventListener('visibilitychange',()=>{
        // При скрытии suspend уже вызывается общим обработчиком в ui.js.
        if(!document.hidden&&active&&event()?.phase==='ask'){cancelAnimationFrame(frameId);tick()}
    });
    // Вариант опыта. В чистом воздухе взмах может только ускорить подъём.
    // Считаем нижнюю границу подъёма на самом крупном шаге движка.
    function clearPath(){
        if(route.current!==0||routeEffects.active()||routeEffects.napping||routeFauna.held()||shazamBusy()||
            stormIntensity>.01||STORM.wet>0||STORM.ice>0||waterTime>0||crystalTime>0||
            currentOvereatFactor||currentFreezeFactor||currentDrunkFactor||freezeTime||overeatTime||drunkTime||
            shieldTime>0||deathFreeze||speedBoostTime||slowMotionTime)return false;
        const margin=owl.radius+105;
        return !pipes.some(p=>p.x+p.width>=owl.x-margin&&p.x<=owl.x+margin)&&
            !items.some(it=>!it.collected&&Math.abs(it.x-owl.x)<margin+it.radius)&&
            !crystals.length&&!waterStreams.some(s=>s.on);
    }
    function planReturn(){
        const u=-owl.vy,g=owl.gravity,space=owl.y-owl.radius;
        if(u<=0||u>-owl.jump||space<=0||invulnerableTime>0||!clearPath())return null;
        const rise=u*u/(2*g),dy=rise+2-space;
        // За кадр проходит максимум 100 мс, или чуть больше шести шагов.
        // Квадратичная погрешность вблизи вершины тоже вычтена.
        if(rise-3.1*u-5*g<=space||dy>24)return null;
        return {dy,total:Math.min(space/u*1.6,u/g*.65),elapsed:0};
    }
    function step(dt){
        if(protect>0)protect=Math.max(0,protect-dt);
        if(!correction)return;
        if(!clearPath()){correction=null;return}
        const c=correction,next=Math.min(c.total,c.elapsed+dt);
        owl.y+=c.dy*(next-c.elapsed)/c.total;
        c.elapsed=next;
        if(next>=c.total)correction=null;
    }
    function rampUp(){brake=0;ramp=540}
    function motion(s){
        delete s.paused;delete s.returning;rampUp();
        SkyFlight.afterCard(s);
        correction=s.guard&&conf.returnMode==='correct'?planReturn():null;
        if(s.guard)protect=120;
        s.guard=false;
    }
    function reset(){correction=null;protect=0;brake=0;ramp=0}
    function restoreProtection(left){
        protect=Number.isFinite(left)?Math.min(120,Math.max(0,left)):0;
    }
    return {get protection(){return protect},restoreProtection,get frozen(){return active},get returning(){return active&&!!state().returning},get guarded(){return protect>0},get braking(){return brake>0},
        safe,planReturn,step,reset,check,scale,finish,restore,pick,act,suspend,stopDue,motion,rampUp,example};
})();
