// Три участка и финальный Блиц в одном вылете. Положение совы, предметы, эффекты и скорость
// принадлежат обычному миру. В quiz храним только путь и фазу подъёма.
const SkyFlight=(()=>{
    const duration=60, thresholds=[30,73,93], finalThresholds=[24,32,39,46,54], spacing=54, speed=3.03;
    const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
    const smooth=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
    const lerp=(a,b,t)=>a+(b-a)*t;
    const current=()=>!tutorialSession&&gameActive&&collected.quiz?.sky||null;
    // Блиц сохраняет ID 3, бит 4 и журнал прошлых версий. Новому подъёму
    // принадлежит свободный ID 4. Его позиция в пути определяется списком.
    const classic=Object.freeze([1,2]), extended=Object.freeze([1,2,4]);
    const defaultStops=Object.freeze([19,47,79]);
    const windows=[[[9,11],[18,20]],[[35,38],[46,48]],[[63,67],[76,82]]];
    const oldPair=(a,b)=>Number.isInteger(a)&&Number.isInteger(b)&&a>=23&&a<=43&&
        b>=57&&b<=77&&b-a>=23&&b-a<=43;
    function validStops(stops){
        if(!Array.isArray(stops))return false;
        const [a,b,c]=stops;
        if(stops.length===2)return oldPair(a,b);
        if(stops.length!==3)return false;
        if(windows.every((pair,i)=>Number.isInteger(stops[i])&&
            pair.some(([from,to])=>stops[i]>=from&&stops[i]<=to)))return true;
        // Прежние отметки могут быть вне новых окон. Принимаем только
        // те тройки, которые могла создать миграция старой пары.
        return a===19&&b>=34&&oldPair(b,c)||
            oldPair(a,c)&&c-a>=100-c&&b===Math.round((a+c)/2)||
            oldPair(a,b)&&b-a<100-b&&c===Math.round((b+100)/2);
    }
    const expanded=stops=>stops?.length===3&&validStops(stops);
    const legs=(f=collected)=>!tutorialSession&&(f===null?FLIGHT_GOAL>=70:expanded(f?.skyStops))?extended:classic;
    const roadMask=(f=collected)=>legs(f)===extended?11:3;
    function roll(previous){
        // По одному взлёту в I–II, III–IV и V–VI туре, все восемь сочетаний равновероятны.
        const pattern=Math.floor(Math.random()*8);
        const stops=windows.map((pair,i)=>{
            const [from,to]=pair[(pattern>>i)&1];
            return from+Math.floor(Math.random()*(to-from+1));
        });
        if(previous&&stops.every((n,i)=>n===previous[i])){
            const [from,to]=windows[0][pattern&1];
            stops[0]=stops[0]===to?from:stops[0]+1;
        }
        return stops;
    }
    function goal(leg,f=collected){
        if(leg===3)return FLIGHT_GOAL;
        const path=legs(f), index=path.indexOf(leg);
        if(index<0)return FLIGHT_GOAL;
        const stops=f===null?defaultStops:f?.skyStops;
        if(path===extended||!tutorialSession&&FLIGHT_GOAL>=70&&validStops(stops))
            return Math.round(FLIGHT_GOAL*stops[index]/100);
        return Math.round(FLIGHT_GOAL*leg/3);
    }
    // Сохраняем обе обещанные границы. Не трогаем уже начатое небо,
    // розданные монеты, историю вопросов и старые полёты без плана.
    function upgrade(f){
        const s=f.quiz;
        if(tutorialSession||FLIGHT_GOAL<70||f.skyStops?.length!==2||!validStops(f.skyStops)||
            s?.skyDone||s?.sky||s?.asked||s?.answers?.length||s?.queue?.length||s?.blitz||
            s?.finishing||s?.complete||s?.practice||s?.award||f.coins&&(!Array.isArray(f.coins)||f.coins.some(Boolean)))return false;
        const [a,b]=f.skyStops,peak=Math.max(f.question||0,f.points?.peak||0);
        if(peak>=Math.round(a*FLIGHT_GOAL/100))return false;
        // Если ранняя граница уже позади или слишком близко к первой,
        // делим пополам более длинный из двух оставшихся отрезков.
        if(a>=34&&peak<Math.round(19*FLIGHT_GOAL/100))f.skyStops=[19,a,b];
        else if(b-a>=100-b)f.skyStops=[a,Math.round((a+b)/2),b];
        else f.skyStops=[a,b,Math.round((b+100)/2)];
        return true;
    }
    function plan(f){
        if(tutorialSession||FLIGHT_GOAL<70||expanded(f.skyStops)||f.quiz?.complete)return false;
        if(f.quiz?.uid||FlightAttempts.ongoing(f))return upgrade(f);
        f.skyStops=roll();
        return true;
    }
    function preview(f){
        if(tutorialSession||BuboStorage.stopped)return f;
        if(hasWonGame&&f===collected){
            // Сохраняем результат победы до реального старта следующего полёта.
            if(FLIGHT_GOAL>=70&&!expanded(f.nextSkyStops)){
                f.nextSkyStops=roll(f.skyStops);
                StorageManager.saveLocal();
            }
            return {...f,question:0,points:FlightScore.restore(),quiz:null,skyStops:f.nextSkyStops};
        }
        if(plan(f))StorageManager.saveLocal();
        return f;
    }
    function renew(f){
        if(!tutorialSession&&FLIGHT_GOAL>=70)f.skyStops=expanded(f.nextSkyStops)?f.nextSkyStops:roll(f.skyStops);
        else delete f.skyStops;
        delete f.nextSkyStops;
    }
    const peak=()=>Math.max(collected.question,collected.points?.peak||0);
    const nextLeg=s=>s.skyDone&4?0:legs().find(id=>!(s.skyDone&(1<<(id-1))))||3;
    const gateSpeed=leg=>2.45+.16*(leg===4?1.5:leg-1);
    const collectionEnded=s=>!!(s.skyDone&4)||s.sky?.leg===3&&(s.sky.phase==='down'||s.sky.elapsed>=duration);
    const count=k=>k.leg===3?finalThresholds[Math.min(k.opened,4)]:thresholds[Math.min(k.opened,2)];
    // Пока сбор идёт, можно открыть все доступные вопросы. В 0:00 остаются
    // текущая карточка и те, на которые уже хватает собранных знаков.
    function blitzLeft(s){
        const k=s.sky;
        let limit=s.blitz.size;
        if(k?.leg===3&&k.phase==='question'&&k.elapsed>=duration){
            limit=k.opened+1;
            let extra=k.collected-count(k);
            while(limit<k.limit&&extra>=finalThresholds[limit]){
                extra-=finalThresholds[limit];
                limit++;
            }
        }
        return limit-s.blitzAsked;
    }
    const level=k=>k.leg===3?FlightRing.state().blitz?.levels[k.opened]:k.leg===1?(k.opened===2?'m':'l'):(k.leg===4||k.opened?'m':'l');
    const byId=id=>document.getElementById(id);
    const clock=byId('skyClock'),caption=byId('skyContinue'),panel=byId('flightTopic');
    let bounds=null,layout='',lastSeconds=-1,lastPhase='',trail=[];
    function init(s){
        upgrade(collected);
        // У начатой в 0.19.0 пары остаются уже заработанные карточки и ответы.
        // Давно пройденную границу задним числом не вставляем.
        if(!Number.isInteger(s.skyDone)){
            s.skyDone=0;
            for(const id of legs())if(peak()>goal(id))s.skyDone|=1<<(id-1);
            s.charge=0;s.idle=0;
        }
        trail=[];layout='';lastPhase='';
        if(s.sky&&!collected.rest&&!s.sky.retry){
            if(s.sky.leg===3&&s.blitz?.aerial&&!s.blitzAsked)delete s.blitz;
            delete s.sky;
        }
        if(!s.sky)hide();
    }
    function hide(landed=false){
        container.classList.remove('blitz-finale','blitz-clear');
        container.style.removeProperty('--blitz-alpha');
        SkyPanel.hide(landed);
        if(!clock.hidden)clock.hidden=true;
        if(!caption.hidden)caption.hidden=true;
        panel.classList.remove('sky-flight');
        window.FlightWallet?.sync();
        BlitzIntro.hide();SkyArt.release();AudioFX.skyMix(false);FlightQuestions.cool();
        layout='';lastPhase='';lastSeconds=-1;
        trail=[];
    }
    function pending(s=collected?.quiz){
        if(tutorialSession||!s||s.sky||s.finishing||s.complete||s.blitz||s.queue.length||s.skyDone==null)return 0;
        const leg=nextLeg(s);
        return leg&&(leg===3?flightComplete(collected):peak()>=goal(leg))?leg:0;
    }
    function progress(s,visiblePeak=peak()){
        const k=s.sky;
        if(!k||k.phase==='gate'||k.phase==='up'){
            const leg=nextLeg(s);
            if(!leg)return 0;
            const route=legs(),idx=leg===3?route.length:route.indexOf(leg);
            const start=idx>0?goal(route[idx-1]):0;
            return 100*clamp((visiblePeak-start)/Math.max(1,goal(leg)-start));
        }
        if(k.finishFlag)return 100;
        if(!k.limit||k.phase==='down'&&k.leg!==3)return 0;
        if(k.chargedAt!=null||k.phase==='unlock'||k.phase==='question'||k.opened>=k.limit)return 100;
        return 100*clamp(k.collected/count(k));
    }
    // Доступные вопросы всех подъёмов вместе с уже заданными.
    // Банк не бронируем. Пропущенное окно не переносим в следующий подъём.
    function roadSize(s,stock,f=collected){
        const answered=s?.asked||0, k=s?.sky;
        if(s?.blitz||s?.finishing||s?.complete||stock.finalOnly)return answered;
        let left=0;
        const route=legs(f);
        for(const leg of route){
            if((s?.skyDone&(1<<(leg-1)))||k?.leg===3||route.indexOf(k?.leg)>route.indexOf(leg))continue;
            if(k?.leg!==leg){left+=thresholds.length;continue}
            if(k.phase==='down')continue;
            const review=k.phase==='question'&&(s.queue?.[0]?.result||s.returning);
            let limit=k.limit;
            if(k.elapsed>=duration){
                // В 0:00 гарантирован первый вопрос, остальные только за собранные кольца.
                let extra=k.collected;
                limit=k.opened;
                while(limit<k.limit&&extra>=thresholds[limit])extra-=thresholds[limit++];
                if(k.limit&&!k.opened)limit=Math.max(1,limit);
            }
            left+=Math.max(0,limit-k.opened-Number(!!review));
        }
        const available=Math.max(0,stock.count-stock.size);
        return Math.max(answered,Math.min(route.length*thresholds.length,answered+Math.min(available,left)));
    }
    function measure(force=false){
        const key=width+'/'+height+'/'+viewScale+'/'+SkyPanel.geometry+'/'+document.documentElement.classList.contains('hud-ll');
        if(!force&&bounds&&layout===key)return bounds;
        layout=key;
        const hb=measureHudBounds()||{top:65,bottom:height-120};
        const top=hb.top+43, floor=Math.max(top+72,hb.bottom-25);
        const mid=(top+floor)/2;
        const inv=container.getBoundingClientRect();
        const scale=inv.width/width;
        positionHudTimers(byId('topHud'),inv);
        const center=SkyPanel.center();
        const markX=(center.x-inv.left)/scale,markY=(center.y-inv.top)/scale;
        const restY=clamp(height*.43,top+24,Math.max(top+24,floor-85));
        // В уроке та же плашка привязана к фактической позиции совы на паузе.
        if(!tutorialSession&&!caption.hidden){
            const inset=caption.offsetHeight/2+12;
            const y=continuePromptY(inv.height,restY*scale,43*scale+inset,hb.top*scale+inset,hb.bottom*scale-inset);
            caption.style.top=100*y/inv.height+'%';
        }
        return bounds={top,floor,mid,restY,gateY:mid+Math.min(91,(floor-top)*.27),
            ringX:markX,ringY:markY,markX,markY};
    }
    function hud(k=current()){
        if(!k){if(lastPhase)hide();return}
        const finish=k.phase==='down'&&k.leg===3;
        const running=['fly','unlock','question'].includes(k.phase)||finish;
        if(finish){
            const fade=!flightHeld&&!waitingFirstTap&&!goalMotion.matches;
            container.classList.toggle('blitz-finale',fade);
            container.classList.toggle('blitz-clear',fade&&k.t>=.40);
            if(fade)container.style.setProperty('--blitz-alpha',String(1-smooth(.03,.46,k.t)));
        }
        if(k.phase!==lastPhase){
            // До раскрытия вопроса звучит небо. Мелодию карточки
            // включает только FlightQuiz, при ответе возвращается тот же участок.
            AudioFX.skyMix(k.phase!=='gate'&&k.phase!=='down');
            if((k.phase==='gate'||k.phase==='fly'||k.phase==='unlock')&&k.opened<k.limit){
                FlightQuestions.warm(FlightRing.state(),level(k));
            }
            if(k.phase==='ready'){
                caption.style.setProperty('--city',CITIES[route.current].color);
                caption.querySelector('.prompt-text').textContent=continueFlightText;
            }
            clock.hidden=!running||!!k.finishFlag;
            clock.style.setProperty('--sky-accent',k.leg===3?'#ff785f':k.color);
            panel.classList.toggle('sky-flight',running);
            window.FlightWallet?.sync();
            lastPhase=k.phase;layout='';
        }
        // В WebKit повторная запись hidden всё равно создаёт мутацию DOM.
        if(k.finishFlag&&!clock.hidden)clock.hidden=true;
        const hidePrompt=k.phase!=='ready';
        if(caption.hidden!==hidePrompt)caption.hidden=hidePrompt;
        if(!caption.hidden&&waitingFirstTap)byId('tapToStartMsg').classList.add('hidden');
        measure();
        if(!running){SkyPanel.update(k,0,count(k),k.opened);return}
        const secs=Math.max(0,Math.ceil(duration-k.elapsed));
        if(secs!==lastSeconds){
            clock.lastElementChild.textContent=Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0');
            clock.classList.toggle('last',secs<=10);
            lastSeconds=secs;
        }
        const total=!!k.finishFlag||k.opened>=k.limit,opening=k.chargedAt!=null||k.phase==='unlock'||k.phase==='question';
        const pending=arrivals(k),wanted=count(k);
        const n=Math.max(0,total?k.total-pending:Math.min(wanted,k.collected-pending));
        const credits=Math.min(k.limit,k.opened+Number(opening&&(!pending||n===wanted)));
        SkyPanel.update(k,n,wanted,credits);
    }
    function capacity(s,leg,available,reserved=false){
        if(leg===3){
            FlightQuestions.startBlitz(s,true);
            return s.blitz.size;
        }
        if(!qzBankReady)return 3;
        const n=available??FlightQuestions.eligible().length;
        if(n<2||s.empty)return 0;
        // Сохраняем резерв финала. При малом остатке действуют правила Блица.
        const pool=Math.max(s.asked||reserved?0:1,n-FlightQuestions.plan().length);
        const route=legs();
        return Math.min(3,Math.ceil(pool/(route.length-route.indexOf(leg))));
    }
    // До загрузки банка лимит предварительный. К моменту брони у темы уже
    // мог остаться только запас Блица. Показанную карточку не подменяем.
    function syncLimit(s,remaining){
        if(!qzBankReady||s.complete||s.award)return;
        // Вызывается и перед итогом, когда небо уже закрыто.
        if(s.blitz?.aerial){FlightQuestions.syncBlitz(s);return}
        const k=s.sky,ev=s.queue[0];
        if(!k||k.leg===3)return;
        const asking=k.phase==='question';
        if(asking&&ev?.sky!==k.leg)return;
        // Свой текущий вопрос уже исключён из свободного банка. В opened
        // он попадёт только после закрытия разбора.
        const reserved=asking&&!!(ev.id||ev.result);
        const earned=k.opened+Number(reserved);
        const available=earned+capacity(s,k.leg,remaining,reserved);
        const limit=Math.max(earned,Math.min(k.limit,available));
        if(limit!==k.limit){
            k.limit=limit;
            s.dirty=true;
            if(asking)hud(k);
        }
        if(k.opened<k.limit)return;
        if(!asking){
            if(k.phase==='fly')delete k.chargedAt;
            return;
        }
        s.queue.shift();s.wait=0;
        FlightQuestions.refresh(s);
    }
    function enter(s,leg){
        routeEffects.leaveRest();
        const k=s.sky={leg,phase:'gate',t:0,clock:0,elapsed:0,distance:0,first:0,bonus:0,pickedCoins:0,
            coinSeed:FlightDice.next((s.origin||0)^Math.imul(leg,0x9e3779b9)),
            x:Math.min(width+75,owl.x+416),limit:capacity(s,leg),opened:0,collected:0,
            total:0,lastTap:-10};
        k.color=flightColor(qzTheme(selectedTopic()));
        k.approachSpeed=FLIGHT_BASE_SPEED*getDifficultyMultipliers().speedMult*gameSpeedFactor*shazamSpeedMul();
        if(leg===3){
            // Сотый знак взят между трубами. Видимые препятствия доезжают
            // за левый край с прежней скоростью. Ещё не вошедшие не выпускаем.
            // После финиша остаётся свободный пролёт до вентиляции без урона.
            pipes=pipes.filter(p=>p.x-14<width);
            const last=pipes.reduce((right,p)=>Math.max(right,p.x+p.width),0);
            k.x=Math.max(k.x+FLIGHT_PIPE_STEP,last+Math.max(FLIGHT_PIPE_STEP,owl.x+107));
            k.exitPipes=pipes.length>0;
            k.exitSpeed=clamp(k.approachSpeed,2.77,4.6);
        }
        layout='';trail=[];
        pipeDistanceTracker=0;items=items.filter(it=>it.isCollecting);
        if(!qzBankReady)qzLoadBank().then(()=>{
            // Во время загрузки игрок мог уже выбрать другую карту или тему.
            if(collected?.quiz!==s||s.sky!==k||k.phase==='question')return;
            FlightQuestions.refresh(s);
            if(k.opened<k.limit)FlightQuestions.warm(s,level(k));
        }).catch(()=>{});
        hud(k);s.dirty=true;
        return k;
    }
    function clear(){
        return !pipes.length&&!items.some(it=>it.isCollecting||(!it.collected&&it.x>=-40))&&
            !routeEffects.locked()&&!routeEffects.napping&&!routeFauna.held()&&
            !(route.current===1&&encounters.drone)&&!(route.current===2&&(NorthShots.incoming||visitorArt.windingUp))&&
            !(route.current===3&&forestLife.incoming)&&!(route.current===4&&routeFauna.incoming)&&
            !approachingHint&&!StarBook.blocking()&&!deathFreeze&&!flightHeld;
    }
    function change(k,phase){
        if(phase==='fly' && (freezeTime>0||owl.spinAngle)){
            // Продолжаем с видимого угла, не возвращаясь к позе до облаков или вопроса.
            owl.spinAngle=owl.rotation;
            owl.spinVel=freezeTime>0?clamp(owl.spinVel||.035,-.045,.045):0;
        }
        k.phase=phase;k.t=0;
        hud(k);FlightRing.state().dirty=true;
    }
    const pull=dx=>smooth(236,73,dx);
    function gateTap(k,soft=false){
        const energy=stamina,vy=owl.vy;
        owl.flap(soft);
        // У самого устья взмах виден, но уже не сбивает подъём.
        owl.vy=lerp(owl.vy,vy,pull(k.x-owl.x));
        stamina=energy;updateStaminaHUD();
        k.lastTap=k.elapsed;
    }
    function tap(soft=false){
        const k=current();
        if(!k)return false;
        if(k.phase==='ready'){
            soft=true;FlightQuiz.rampUp();
            k.originX=owl.x/width;
            change(k,'fly');
        }
        if(k.phase==='gate')gateTap(k,soft);
        if(k.phase==='fly'){
            const vy=owl.vy;
            owl.flap(soft);
            // Сохраняем более сильный из двух импульсов. Даже в ШАЗАМе
            // за 0,24 с скорость отскока успевает упасть ниже обычного взмаха.
            if(!soft&&k.phase==='fly'&&k.clock-k.bounceAt<.24)owl.vy=Math.min(vy,owl.vy);
            k.lastTap=k.elapsed;
        }
        return true;
    }
    function snap(k){
        k.initX=owl.x/width;k.initY=owl.y/height;k.initTilt=Math.atan2(Math.sin(owl.rotation),Math.cos(owl.rotation));
        k.initWing=owl.wing;k.initV=owl.vy;
    }
    function rise(k){
        FlightRing.clear();
        snap(k);k.air=1.12;
        if(freezeTime>0)k.iceSpin=clamp(owl.spinVel||0,-.16,.16);
        k.entryMoon=moonPhase<0?moonPhaseTarget():moonPhase;
        k.startX=k.x/width;
        change(k,'up');SkyArt.sound('up');
    }
    // Перед всеми шестью входами один и тот же поток. Его сила зависит от
    // расстояния до устья. Взмах работает, но уже не выводит сову из потока.
    function approach(k,h,b,pace){
        const dx=k.x-owl.x,prevY=owl.y,prevTilt=owl.rotation;
        owl.update();
        const guide=pull(dx);
        if(guide>0&&h>0){
            const depth=clamp((b.gateY-b.top)*.295,74,114);
            const aim=b.gateY-depth;
            // Направляем скорость, не переставляем координату. Перед вылетом
            // начинается небольшой набор высоты, подхват сохраняет инерцию.
            const remaining=Math.max(11,(dx-64)*.58/pace);
            const lift=smooth(112,40,dx);
            const speed=clamp((aim-prevY)/remaining,-8.25,8.25)-lift*1.95;
            const influence=1-Math.pow(1-guide,h);
            const freeY=owl.y;
            owl.vy=lerp(owl.vy,speed,influence);
            owl.y=lerp(freeY,prevY+owl.vy*h,guide);
            if(!freezeTime&&!owl.spinAngle){
                const tilt=clamp(owl.vy*.055,-.38,.42)-.1*lift;
                owl.rotation=lerp(prevTilt,tilt,1-Math.exp(-h*.33));
            }
            owl.wing=Math.max(owl.wing,guide*(.36+.32*Math.sin(k.clock*14)));
        }
        if(owl.y>b.floor){owl.y=b.floor;owl.vy=-5.4;owl.wing=1}
        if(owl.y<b.top){owl.y=b.top;owl.vy=Math.max(0,owl.vy)}
        return dx<=42;
    }
    function drift(k,h,b){
        if(route.current===1)encounters.departDrone(h,true);
        // Первые кадры продолжают скорость карты, затем плавно переходят к потоку.
        const ease=smooth(0,.64,k.t);
        const pace=lerp(k.approachSpeed??gateSpeed(k.leg),gateSpeed(k.leg),ease),step=pace*h;
        k.x-=step;
        if(route.current===0&&k.x-owl.x<=134&&k.x+step-owl.x>134)SkyArt.sound('vent');
        const flow=lerp(k.approachSpeed??2.32,2.32,ease);
        const speed=k.exitPipes?lerp(k.approachSpeed??flow,k.exitSpeed??flow,ease):flow;
        if(k.exitPipes){
            for(let i=pipes.length-1;i>=0;i--){
                const pipe=pipes[i];
                pipe.x-=speed*h;
                if(pipe.x+pipe.width< -64)pipes.splice(i,1);
            }
            if(!pipes.length)delete k.exitPipes;
        }
        encounters.advanceBackdrop(h,speed);
        const squeeze=currentDifficultySqueeze+currentCompressionFactor*compressionMaxForLevel();
        crystalUpdate(speed,squeeze,true);
        waterUpdate(speed,squeeze,true);
        cityOffset+=flow*h;
        if(approach(k,h,b,pace))rise(k);
    }
    function pose(k,b){
        const t=k.t+1.12,close=smooth(1.12,1.48,t),rise=smooth(1.46,2.68,t);
        const frozen=freezeTime>0, dry=shieldTime>0||frozen;
        if(frozen){
            // Тот же иней, что в дождь. Облачный слой не утяжеляет сову.
            currentFreezeFactor=Math.max(currentFreezeFactor,smooth(0,.62,k.t));
            if(shieldTime<=0)k.cloudIce=.52*smooth(1.23,2.1,k.t);
        }
        const sway=Math.sin((t-2.84)*53),shake=dry?0:Math.exp(-(((t-3.1)/.2)**2));
        const scale=Math.min(1.25,height/844),settle=smooth(3.21,3.55,t);
        const lift=smooth(1.14,1.97,t),dive=smooth(1.96,2.49,t),hop=smooth(2.44,2.84,t);
        owl.x=lerp(k.initX*width,width*.5,smooth(1.12,2.89,t))+(sway*shake*4.2+Math.sin(t*3)*4*smooth(2.6,3.6,t))*scale;
        // Скорость в момент касания плавно гасится потоком. Пройденное
        // по инерции расстояние сохраняется до подхвата без обратного кивка.
        const u=k.t,y0=k.initY*height,v=clamp(k.initV,-8,8)*60;
        const crest=Math.min(y0-8*scale,b.restY-116*scale);
        const room=v>0?Math.max(.5,b.gateY-y0-4):.8*(y0-crest);
        const tau=Math.min(.125,room/Math.max(1,Math.abs(v)));
        const inertia=-v*tau*Math.expm1(-u/tau);
        const bob=138*dive-94*hop+72*smooth(2.8,3.32,t)+Math.sin(5*t)*6*settle;
        owl.y=Math.min(b.gateY-4,lerp(y0+inertia,crest,lift)+bob*scale+(b.restY-116*scale-crest)*dive);
        if(k.phase==='up'&&u<.65)cityOffset+=2.32*dtMult*(1-smooth(.02,.65,u));
        if(!k.rustled&&u>=1.74){k.rustled=true;if(!dry)SkyArt.sound('shake')}
        const tilt=smooth(1.25,1.66,t)*(1-smooth(2.04,2.71,t));
        if(frozen||owl.spinAngle){
            const entry=k.initTilt+(k.iceSpin||0)*5*(1-Math.exp(-12*u));
            owl.rotation=lerp(entry,-.32*tilt+.045*Math.sin(t*5),smooth(0,1.12,u));
        }else owl.rotation=lerp(k.initTilt,-.66*tilt+.24*shake*sway+.045*Math.sin(t*5),close);
        owl.wing=lerp(k.initWing,.5+.5*Math.sin(t*14.8+rise*9.4+(dry?0:3.1*smooth(2.71,3.34,t))),close);
        owl.vy=0;
        if(k.leg===3&&k.phase==='up'&&t>=3.83&&!k.introduced){
            k.introduced=true;
            const s=FlightRing.state();
            if(s.blitz)s.blitz.intro=true;
            k.introUntil=t+BlitzIntro.show(true)/1000;
            SkyArt.sound('blitz');
        }
        if(k.phase==='up'&&t>=(k.introUntil||3.89)){
            if(k.leg===3)BlitzIntro.hide();
            // Позу и фазу взмаха продолжаем от фактического кадра.
            const now=k.t;
            change(k,'ready');k.t=now;
        }
    }
    function land(k){
        const s=FlightRing.state();
        s.skyDone|=1<<(k.leg-1);delete s.sky;s.dirty=true;
        if(owl.spinAngle||freezeTime>0)owl.spinAngle=owl.rotation;
        owl.x=getOwlStartX();owl.vy=-1.65;owl.wing=1;owl.baseY=owl.y;
        items.length=0;hide(k.leg!==3);
        if(k.leg===3){
            // Переходим к общим итогам без новой серии фиксированных вопросов.
            s.finishing=true;
            return;
        }
        // Не создаём трубу рядом с совой. Первая входит с края по обычным правилам.
        pipeDistanceTracker=0;spawnInitialPipes({keepMasks:true});
        if(lives<=1&&stamina<16&&infiniteStaminaTime<=0){
            items.push({type:'stamina',skyRescue:true,x:owl.x+144,y:owl.y,baseY:owl.y,
                radius:26,isMoving:false,collected:false,floatOffset:0});
        }
        FlightRing.paint();
        // На карте ждём один мягкий взмах. Пока полёт остановлен, разгон не расходуется.
        holdFlight(true);
        // Показать итог сразу при приземлении, пока сова ждёт касания.
        window.FlightWallet?.deposited(k.pickedCoins);
        FlightQuiz.rampUp();
    }
    // Сбор уже завершён. Оставляем управление до касания, без новых предметов и вопросов.
    function descend(k){
        if(k.leg===3&&!k.finishFlag){
            k.elapsed=duration;
            k.finishFlag={x:width+30,y:measure().mid,progress:0,passes:0,caught:false};
            delete k.chargedAt;
            if(k.crossing)delete k.crossing.bird;
            items=items.filter(it=>it.isCollecting);trail=[];
            change(k,'fly');
            return;
        }
        snap(k);
        k.glide=k.coast||0;
        k.fromCard=k.phase==='question';
        change(k,'down');
    }
    function approachFlag(k,b,dt){
        const f=k.finishFlag;
        // Прогресс хранится в долях пути до совы, в том числе при повороте экрана.
        f.progress+=dt/(f.passes?1.26:1.75);
        const start=width+30;
        f.x=lerp(start,owl.x,f.progress);
        f.y=lerp(b.mid,owl.y,f.passes?smooth(.22,.96,f.progress):0);
        if(Math.hypot(f.x-owl.x,f.y-owl.y)<=owl.radius+17){
            f.caught=true;
            descend(k);
            AudioFX.playStarCollect();
            Haptics.powerup();
        }else if(f.x< -30){
            f.passes++;f.progress=0;f.x=start;f.y=b.mid;
            FlightRing.state().dirty=true;
        }
    }
    function transition(){
        if(!gameActive||tutorialSession||waitingFirstTap)return false;
        const s=collected.quiz;
        if(!s)return false;
        let k=s.sky;
        if(k && routeEffects.active()===6)routeEffects.leaveRest();
        if(!k){
            const leg=pending(s);
            if(!leg||leg!==3&&!clear())return false;
            if(leg===3&&(routeEffects.napping||routeFauna.held()||StarBook.blocking()||approachingHint||flightHeld||deathFreeze))return false;
            k=enter(s,leg);
        }
        if(k.phase==='fly')return false;
        const h=dtMult,b=measure();
        const wasVisible=SkyArt.mapVisible(k);
        if(k.phase!=='question')routeEffects.travel(h);
        k.t+=h/60;k.clock+=h/60;
        // Фон живёт до перекрытия облаками. Новые встречи и столкновения не запускаем.
        if(k.phase==='gate'||k.phase==='up'||k.phase==='unlock'||k.phase==='down'&&k.t<.46){
            updateSpeedStars();updateIceShards();shazamAdvanceFx();
        }
        if(k.phase!=='question')frame+=h;
        if(SkyArt.mapVisible(k)){
            if(k.phase!=='gate')encounters.advanceBackdrop(h);
        }else if(wasVisible)AudioFX.stopLake();
        if(k.air)k.air+=h/60;
        // Во время смены сцены завершаем только уже состоявшиеся подборы.
        if(items.length&&['gate','unlock','down'].includes(k.phase))updateFlightItems(0,0,true);
        if(k.phase==='gate')drift(k,h,b);
        else if(k.phase==='up'||k.phase==='ready'){
            pose(k,b);
            if(k.phase==='up')SkyPanel.stage(k);
        }
        else if(k.phase==='unlock'){
            // Мягкий выбег. Останавливаем физику, но даём закончить взмах и движение облаков.
            const span=k.arcTime??.46;
            const glide=1-(1-clamp(k.t/span))**3;
            k.coast=k.glide+glide*.23*(k.pace||1);
            owl.x=k.initX*width+11*glide;
            owl.y=clamp(k.initY*height+clamp(k.initV,-6,6)*3.9*glide-3*Math.sin(k.t*4)*glide,b.top,b.floor);
            owl.wing=lerp(k.initWing,.62+.29*Math.sin(10*k.t),smooth(0,.27,k.t));
            owl.rotation=lerp(k.initTilt,-.045,glide);
            if(k.t>=span)openCard(s,k);
            else hud(k);
        }else if(k.phase==='down'&&k.leg===3){
            // Фазу down сохраняем для паузы и завершения сбора. После Блица взлетаем над облаками.
            if(!goalMotion.matches){
                const u=smooth(0,.96,k.t),coast=1-(1-clamp(k.t/.84))**3;
                const y0=k.initY*height,room=Math.max(0,y0-b.top-8);
                const lift=Math.min(room,Math.max(y0-b.restY,Math.min(96,(b.floor-b.top)*.18)));
                k.coast=(k.glide||0)+(k.fromCard?0:.28)*(k.pace||1)*coast;
                owl.x=lerp(k.initX*width,width*.50,u);
                owl.y=y0-lift*u;
                owl.rotation=lerp(k.initTilt,-.035-.19*Math.sin(Math.PI*u),smooth(0,.33,k.t));
                owl.wing=lerp(k.initWing,.5+.48*Math.sin(k.t*13.6),smooth(0,.24,k.t));
            }
            hud(k);
            if(k.t>=(goalMotion.matches?.15:1.04)){
                // Сохраняем на экране последний кадр основного canvas.
                holdBlitzFrame(k);
                land(k);
            }
        }else if(k.phase==='down'){
            // Остаток ускорения сохраняется. Сначала гасим движение вперёд,
            // затем ныряем под облака и подхватываем скорость карты у крыш.
            const f=smooth(.46,2.4,k.t),coast=1-(1-clamp(k.t/.84))**3;
            const v=k.fromCard?0:clamp(k.initV,-6,6);
            k.coast=(k.glide||0)+(k.fromCard?0:.28)*(k.pace||1)*coast;
            if(k.t>=.55&&!k.swoop){k.swoop=true;SkyArt.sound('down')}
            const y=clamp(k.initY*height+v*5*coast-13*smooth(.03,.54,k.t),b.top,b.floor);
            owl.x=lerp(k.initX*width,getOwlStartX(),f)+10*coast*(1-f);
            owl.y=lerp(y,b.mid,f)+Math.sin(f*Math.PI)*39;
            owl.rotation=lerp(k.initTilt,-.1+.48*Math.sin(f*Math.PI),smooth(0,.58,k.t));
            owl.wing=lerp(k.initWing,.5+.5*Math.sin(13*k.t),smooth(0,.38,k.t));
            owl.wing=lerp(owl.wing,1,smooth(.88,1,f));
            if(k.t>=2.4)land(k);
        }
        return true;
    }
    // Один знак каждые 54 единицы мира. Частоты трёх волн не совпадают,
    // поэтому ряды меняют уклон, но при развороте не образуют вертикальных стен.
    function lane(k,i,b=measure()){
        const u=i/3,second=k.leg===2||k.leg===4;
        if(k.leg===3){
            // Длинная дуга, смена уклона, короткое обратное движение.
            // Размах ограничен доступным пространством между панелями.
            const bend=u+.28*Math.sin(u*.75);
            const wave=-.61*Math.sin(1.59*bend)+.28*Math.sin(2.24*u+.62)+.11*Math.sin(3.21*u);
            return b.mid+Math.min((b.floor-b.top)*.39,142)*wave;
        }
        const span=Math.min((b.floor-b.top)*.34,second?124:110);
        const wave=second
            ?-.65*Math.sin((u-.35)*1.69)+.23*Math.sin(u*2.7+.3)-.19*Math.sin(u*.87)
            :-.62*Math.sin((u-.41)*1.51)+.22*Math.sin(u*2.39+.74)-.19*Math.sin(.82*u+.5);
        return b.mid+span*(k.leg===4?-wave:wave);
    }
    const position=(k,i)=>getOwlStartX()+206+spacing*i-k.distance;
    // Одно и то же положение для рисования и касания. Пролетевшие мимо знаки
    // остаются видны до левого края, но повторно поймать их уже нельзя.
    const markY=(k,i,b)=>lane(k,i,b)+Math.sin(k.clock*3.2+i*.64)*2;
    function pass(k,until){
        if(k.first>=until)return;
        const missed=k.missedMarks??=[];
        while(k.first<until)missed.push(k.first++);
    }
    function forEachMark(k,fn,paint=false){
        if(k.finishFlag||k.opened>=k.limit)return;
        const b=measure();
        if(paint&&k.missedMarks)for(const i of k.missedMarks){
            const x=position(k,i);
            if(x>=-32)fn(i,x,markY(k,i,b),false);
        }
        // Два обычных знака перед пузырьком. При подборе first растёт,
        // оставшееся число падает — подсветка едет с тем же знаком.
        // При промахе цель сдвигается на один, недостающий знак не дарим.
        const need=count(k)-k.collected;
        const target=paint&&k.phase==='fly'&&k.chargedAt==null&&need>0&&need<=3?k.first+need-1:-1;
        for(let i=k.first,x;(x=position(k,i))<width+32;i++){
            if(paint&&x< -32)continue;
            let y=markY(k,i,b);
            // Угол ряда остаётся узнаваемым. Притяжение одинаково в кадре и при подборе.
            if(shazamActive()&&x<owl.x+165){
                const dx=x-owl.x,dy=y-owl.y,d=Math.hypot(dx,dy);
                const power=smooth(0,8,Math.min(SHZ.t,SHZ.left))*smooth(-owl.radius-31,0,dx);
                const pull=power*smooth(165,32,d)*Math.min(.46,28/Math.max(1,d));
                x-=dx*pull*.42;
                y-=dy*pull;
            }
            fn(i,x,y,i===target);
        }
    }
    // 56 мест за вылет. Данные прежнего кошелька и уже показанные значки
    // читаются по старым группам, даже если тема начата до переноса в небо.
    // Держим отдельную дорожку между угощениями, не вытесняя их и вопросы.
    function makePlans(counts){
        let slot=0;
        return counts.map(n=>{
            const plan=[];
            for(let j=0;j<n;j++,slot++){
                const group=Math.floor(slot/COINS_PER_ROUND),part=slot%COINS_PER_ROUND;
                const coins=Math.floor((COIN_PATH_VALUES[group]+part%2)/2);
                plan[Math.round(j*25/(n-1))]={group,part,coins};
            }
            return plan;
        });
    }
    const coinPlans=makePlans([22,18,16]), newPlans=makePlans([19,13,12,12]);
    const coinsFor=(f=collected)=>legs(f)===extended?newPlans:coinPlans;
    const layouts=new WeakMap();
    function coinPlan(k,f=collected){
        const plans=coinsFor(f);
        const base=plans[k.leg===3?plans.length-1:legs(f).indexOf(k.leg)];
        if(k.coinSeed==null)return base;
        const old=layouts.get(k);
        if(old?.seed===k.coinSeed&&old.base===base)return old.plan;
        const offers=base.filter(Boolean),slots=26,empty=slots-offers.length;
        const omit=new Set();
        let seed=k.coinSeed;
        if(plans===newPlans){
            // Одна монета на каждый отрезок. При 12 монетах пропусков
            // больше, чем монет, поэтому не пытаемся разнести сами пропуски.
            const plan=[];
            seed=FlightDice.next(seed);
            const offset=seed/4294967296;
            for(let i=0;i<offers.length;i++){
                const index=Math.floor((i+offset)*slots/offers.length);
                seed=FlightDice.next(seed);
                plan[index]={...offers[i],shift:seed%3-1,side:seed<0x60000000?-1:1};
            }
            layouts.set(k,{seed:k.coinSeed,base,plan});
            return plan;
        }
        // Сохранённые полёты продолжаем с прежней последовательностью.
        for(let i=0;i<empty;i++){
            seed=FlightDice.next(seed);
            const first=Math.max(1,Math.floor(i*slots/empty)),last=Math.floor((i+1)*slots/empty)-1;
            const start=omit.has(first-1)?first+1:first;
            omit.add(start+Math.floor(seed/4294967296*(last-start+1)));
        }
        let j=0;
        const plan=[];
        for(let i=0;i<slots;i++){
            if(omit.has(i))continue;
            seed=FlightDice.next(seed);
            plan[i]={...offers[j++],shift:seed%3-1,side:seed<0x60000000?-1:1};
        }
        layouts.set(k,{seed:k.coinSeed,base,plan});
        return plan;
    }
    function offerCoin(k,b,pace,index){
        if(FLIGHT_GOAL<70||collected.quiz?.practice)return;
        const offer=coinPlan(k)[index];
        if(!offer)return;
        const {group,part,coins}=offer;
        if(collected.coins[group]>part)return;
        collected.coins[group]=part+1;
        const i=index*7+4.5+(offer.shift||0);
        // Вдоль нормали к отрезку, иначе на крутом склоне монета задевает
        // верхний или нижний «?». Между центрами остаётся минимум 46 ед.
        const a=lane(k,i-.5,b),c=lane(k,i+.5,b),mid=(a+c)*.5;
        const dir=mid>b.mid?-1:1;
        const room=Math.min(mid-b.top,b.floor-mid);
        const offset=dir*(room>65?(offer.side||1):1)*38/Math.hypot(spacing,c-a);
        const x=position(k,i)+pace*dtMult-(c-a)*offset,y=mid+spacing*offset;
        items.push({type:'coin',coins,sky:true,x,y,baseY:y,
            radius:26,isMoving:false,collected:false,floatOffset:(index*2.7)%6.28});
    }
    // Время до пересечения с совой. Повторный запуск и пауза используют
    // те же часы и отдельную последовательность, что и при первом показе.
    const plumage=[
        ['#15243E','#6782AD','#E6E5EC','#7ED9C9'],null,
        ['#16203E','#919DC8','#F4F6FD','#FFCC44'],
        ['#224462','#3A94CF','#98EAFC','#FCD469'],
        ['#0E1227','#1C2744','#FFF7DD','#F19524'],
        ['#332035','#AB6643','#FFDBA9','#F9B438']
    ];
    const interval=()=>7+FlightDice.draw('visitors')*3;
    function crossing(k,b,pace){
        const map=route.current;
        const age=k.elapsed,left=count(k)-k.collected;
        const f=k.crossing??={next:age+interval(),count:0,damage:0};
        if(!f.bird){
            if(f.count>=3||f.damage>=1||age>=56||k.opened>=k.limit||k.cool>0)return;
            // Быстрее ряда «?». Даже на узком экране виден полный подлёт.
            const lead=clamp((width+38-getOwlStartX())/258,1.14,2.25);
            if(age+lead<f.next)return;
            // Не накапливаем очередь встреч в карточке, перед вопросом
            // оставляем свободными минимум три секунды текущей скорости.
            f.next=age+lead+interval();
            if(shazamBusy()||invulnerableTime>0||window.FlightQuiz?.guarded||
                k.chargedAt!=null||left<pace*60/spacing*(lead+3)+1)return;
            const i=Math.round((k.distance+pace*60*lead-206)/spacing);
            const y=lane(k,i,b),offset=52+29*FlightDice.draw('visitors');
            const line=clamp(y+(y>b.mid?-offset:offset),b.top+40,b.floor-40);
            // Крупная чайка не может превысить лимит в одно сердце за подъём.
            const coast=map===0||map===2;
            const kind=coast&&f.count===1&&!f.damage?'gull':coast&&f.count===2?'tern':'local';
            const path=map===1?0:(map+k.leg+f.count)%3;
            f.bird={start:age,lead,line:(line-b.top)/(b.floor-b.top),kind,path};
            f.count++;
        }
        const m=f.bird,t=age-m.start;
        const x=width+38-(width+38-getOwlStartX())*t/m.lead;
        if(x< -46){delete f.bird;return}
        const large=m.kind==='gull'||map===1||map===4||map===5;
        // К моменту встречи гость уже вышел на линию. Не доворачиваем за совой.
        const u=clamp(t/m.lead),base=lerp(b.top,b.floor,m.line);
        const wave=2*Math.PI*u,fall=smooth(.08,.81,u);
        const y=base+(m.path===1?18*Math.sin(wave)*(1-smooth(.62,.95,u)):
            m.path===2?-31*(1-fall):4*Math.sin(t*5.2));
        if(m.path)m.tilt=m.path===1?-.22*Math.cos(wave)*(1-smooth(.62,.95,u)):-.24*Math.sin(Math.PI*fall);
        // Внезапный разгон может приблизить вопрос.
        // Встречная уходит вверх, столкновение с ней уже невозможно.
        if(left<=4||k.opened>=k.limit||k.chargedAt!=null)m.avoid??=age;
        m.x=x;m.y=y;
        if(m.avoid!=null){
            const u=clamp((age-m.avoid)/.36);
            m.y-=96*u*u;m.fade=1-smooth(.25,1,u);
            if(u===1)delete f.bird;
            return;
        }
        // В том числе при поражении сохраняем уже израсходованную
        // встречу до того, как общий обработчик запишет потерю попытки.
        if(routeGates.birdContact(x,y,large,plumage[m.kind==='gull'||m.kind==='tern'?2:map],loss=>{
            f.damage+=loss;
            delete f.bird;
        })){
            delete f.bird;
            AudioFX.playSkyScatter(map===1,large);
        }
    }
    function bonus(k,b,pace){
        // Те же роли и рисунки, что на земле. В пустыне действуют местные напитки.
        const offers=['stamina','speedup','apple','drink','stamina','burger','drink','speedup',
            'stamina','heart','drink','stamina','pizza','speedup','drink','stamina','apple','drink',
            'speedup','stamina','drink','hotdog','drink','stamina','speedup','drink','heart','stamina'];
        while(position(k,k.bonus*7+1.5)<width+34){
            const index=k.bonus++,i=index*7+1.5;
            let type=offers[index%offers.length];
            if(type==='drink'&&route.current===5)type='egyptBeer';
            if((type==='heart'&&lives>=maxLives)||shazamBlockedType(type))type='stamina';
            const x=position(k,i)+pace*dtMult;
            const y0=lane(k,i,b),dir=y0>b.mid?-1:1;
            const delta=type==='speedup'?60:type==='stamina'?56:81;
            const y=clamp(y0+delta*dir,b.top+15,b.floor-14);
            items.push({type,x,y,baseY:y,radius:26,isMoving:false,collected:false,
                floatOffset:(1.71*index)%6.28,sky:true});
            offerCoin(k,b,pace,index);
        }
    }
    // Как в обычном полёте, число меняется при попадании в иконку. Сама добыча
    // сразу записана в полёт. Перезагрузка и пауза не могут дать её второй раз.
    function arrivals(k){
        let pending=0,waitingLast=false;
        for(const p of trail){
            if(p.credited)continue;
            // Для особого знака попадание и открытие — один и тот же кадр.
            const last=p.last&&k.chargedAt!=null;
            if(!goalMotion.matches&&(last?k.phase!=='question':k.clock-p.born<p.travel)){
                pending++;if(last)waitingLast=true;
                continue;
            }
            p.credited=true;
            if(goalMotion.matches||window.__quiet019)continue;
            if(p.last&&k.opened>=k.limit)continue;
            if(p.last)SkyArt.sound('ringHit');
        }
        // Лишний знак на разгоне может обогнать особый на пути к счётчику.
        return waitingLast?Math.max(pending,k.collected-count(k)+1):pending;
    }
    function charge(k){
        k.chargedAt=k.elapsed;
        SkyArt.sound('unlock');
    }
    function unlock(k,last){
        if(k.chargedAt==null)charge(k);
        // Без дуги (запас, гарантированный вопрос, сокращение движения)
        // остаётся прежнее время остановки совы.
        k.arcTime=last&&!goalMotion.matches?last.travel-(k.clock-last.born):.46;
        // Оставляем время на сжатие предмета и полёт к счётчику.
        if(!goalMotion.matches){
            const coin=window.FlightWallet?.remaining()||0;
            k.arcTime=Math.max(k.arcTime,coin?coin+.09:0,items.some(it=>it.isCollecting) ? .62 : 0);
            if(last)last.travel=k.clock-last.born+k.arcTime;
        }
        snap(k);
        k.glide=k.coast||0;
        Haptics.vibrate(14);
        change(k,'unlock');
    }
    function waitingForBoost(k){
        // ШАЗАМ на любой стадии замирает вместе с небом при заполнении кольца.
        if(shazamBusy()||k.elapsed>=duration||k.elapsed-k.chargedAt>5)return false;
        // Закончить разгон. Стабильное ускорение замрёт вместе с полётом
        // и продолжится с тем же остатком после карточки.
        return speedBoostTime>0&&gameSpeedFactor<1.28&&gameSpeedT<1;
    }
    function openCard(s,k){
        delete k.arcTime;
        if(k.leg===3)k.limit=capacity(s,3);
        if(k.opened>=k.limit||s.empty){
            k.limit=k.opened;delete k.chargedAt;trail=[];
            if(k.elapsed>=duration)descend(k);else change(k,'fly');return;
        }
        // Карточка проходит обычный журнал, бронь, отсчёт и начисление один раз.
        if(k.leg===3){
            const ev=FlightQuestions.nextBlitz(s);
            if(!ev){k.limit=k.opened;descend(k);return}
            ev.sky=3;s.wait=0;change(k,'question');
            return;
        }
        const lvl=level(k);
        const ev={key:s.uid+'/q'+(++s.serial),tour:getDifficultyIndex()+1,lvl,at:collected.question,
            time:s.seconds,sky:k.leg};
        s.queue.push(ev);s.wait=0;change(k,'question');
    }
    function nextRing(k,s){
        k.collected=Math.max(0,k.collected-count(k));
        if(k.leg===3)k.opened=s.blitzAsked;
        else if(s.empty&&!s.answers.some(a=>a.key===s.uid+'/q'+s.serial))k.limit=k.opened;
        else if(k.opened<k.limit)k.opened++;
        delete k.chargedAt;
        if(s.empty||k.leg!==3&&s.finalOnly)k.limit=k.opened;
    }
    function afterCard(s){
        const k=s.sky;
        if(!k||k.phase!=='question'||s.queue.length)return;
        // За карточкой часы неба остановлены. Остаток знаков сохраняем,
        // но погасшие перед вылетом следы на возврате не рисуем.
        trail=[];
        nextRing(k,s);
        k.cool=.55;
        if(k.crossing){
            delete k.crossing.bird;
            // После чтения не выпускаем птицу прямо на сову.
            k.crossing.next=Math.max(k.crossing.next,k.elapsed+1.85);
        }
        k.rejoin=owl.x/width;
        owl.vy=clamp(k.initV*.45,-2.5,2.5);
        // В сохранении или после разгона может быть запас на следующее кольцо. После 0:00
        // выдаём его без дополнительного кадра сбора или продления полёта.
        if(k.elapsed<duration)change(k,'fly');
        else if(k.opened<k.limit&&k.collected>=count(k))unlock(k);
        else descend(k);
    }
    function collect(k,i,x,y,recovered=false){
        if(!recovered){pass(k,i);k.first=i+1;}
        k.total++;k.collected++;
        const live=k.opened<k.limit&&k.chargedAt==null;
        const last=live&&k.collected>=count(k);
        const b=measure(),travel=.315+Math.min(.086,Math.hypot(b.markX-x,b.markY-y)*.000145);
        trail.push({x,y,born:k.clock,turn:i%2?1:-1,last,travel});
        if(last)charge(k);
        pfAwards.update('skySign');
    }
    function bounce(k,b){
        // Полоса знаков остаётся ниже интерфейса. Сова долетает до
        // самого верха экрана и отскакивает от него без потери сердца.
        const ceiling=owl.radius;
        if(owl.y<ceiling){
            owl.y=ceiling;
            if(owl.vy<0){
                owl.vy=clamp(-owl.vy*.78,2.4,4.35);
                if(!freezeTime&&!owl.spinAngle)owl.rotation=.08;
                owl.wing=.32;
                if(shieldTime>0)shieldBump(-Math.PI/2,.45);
            }
        }
        if(owl.y>b.floor){
            // Сильное падение даёт более высокий отскок. Вычитаем разгон за кромкой
            // кадра, чтобы отдача не зависела от глубины пересечения облака.
            const speedAtEdge=Math.sqrt(Math.max(0,owl.vy**2-2*owl.gravity*(owl.y-b.floor)));
            owl.y=b.floor;owl.vy=-clamp(.9*speedAtEdge,5.7,7.95);owl.wing=1;
            k.bounceAt=k.clock;
        }
    }
    function advance(k){
        const b=measure(),h=dtMult;
        const dt=Math.min(h/60,Math.max(0,duration-k.elapsed));
        if(k.cloudIce&&freezeTime<=0)k.cloudIce=Math.max(0,k.cloudIce-.025*h);
        k.clock+=h/60;k.air+=h/60;k.t+=h/60;
        k.cool=Math.max(0,(k.cool||0)-h/60);
        if(k.cool===0)k.elapsed=Math.min(duration,k.elapsed+dt);
        owl.x=k.cool>0?lerp(k.rejoin*width,getOwlStartX(),smooth(0,.55,.55-k.cool)):
            lerp(k.originX*width,getOwlStartX(),smooth(0,.91,k.elapsed));
        bounce(k,b);
        const pace=speed*(1+(gameSpeedFactor-1)*.66)*shazamSpeedMul();
        k.distance+=h*pace;
        k.pace=pace/speed;
        // Интегрируем только избыток скорости, чтобы при окончании эффекта
        // передние гряды не скакнули назад. На ход игры это не влияет.
        const extra=Math.max(0,k.pace-1);
        k.wind=(k.wind||0)+(clamp(extra/.22)-(k.wind||0))*(1-Math.exp(-h/10));
        k.windTravel=(k.windTravel||0)+extra*h/60*1.52;
        if(k.finishFlag){if(items.length)updateFlightItems(0,0,true);approachFlag(k,b,h/60);return}
        while(k.missedMarks?.length&&position(k,k.missedMarks[0])< -32)k.missedMarks.shift();
        for(let i=trail.length-1;i>=0;i--){
            const p=trail[i];
            if(k.clock<p.born||k.clock-p.born>=p.travel+.19)trail.splice(i,1);
        }
        bonus(k,b,pace);
        updateFlightItems(pace,0);
        if(!gameActive)return;
        crossing(k,b,pace);
        if(!gameActive)return;
        // Ореол шире рисунка. Берём сам знак, у ШАЗАМа сохраняем прежний охват.
        const radius=owl.radius+(shazamActive()?31:9);
        const before=k.collected;
        for(let j=particles.length-1;j>=0;j--){
            const pt=particles[j],it=pt.rebound;
            if(it?.type!=='skySign'||it.leg!==k.leg||!catchBounce(pt))continue;
            particles.splice(j,1);
            if(k.opened<k.limit)collect(k,it.index,pt.x,pt.y,true);
        }
        // Щит шире зоны подбора. Знак ещё может коснуться задней кромки,
        // пока виден в ряду пропущенных. При отскоке оставляем только частицу.
        const red=badShieldTime>0,reach=red?pickupShieldRadius({type:'skySign',radius:10}):0;
        const reflect=(i,x,y)=>Math.abs(x-owl.x)<=reach&&
            deflectPickup({type:'skySign',sky:true,index:i,leg:k.leg,radius:10,x,y},pace);
        if(red&&k.opened<k.limit&&k.missedMarks?.length){
            for(let j=k.missedMarks.length-1;j>=0;j--){
                const i=k.missedMarks[j],x=position(k,i);
                if(x<owl.x-reach)break;
                if(reflect(i,x,markY(k,i,b)))k.missedMarks.splice(j,1);
            }
        }
        forEachMark(k,(i,x,y)=>{
            if(k.phase!=='fly'||i<k.first)return;
            if(red&&reflect(i,x,y)){
                pass(k,i);k.first=i+1;
            }else if(x<owl.x-radius)pass(k,i+1);
            else if(!red&&Math.hypot(x-owl.x,y-owl.y)<=radius)collect(k,i,x,y);
        });
        // В ШАЗАМе можно поймать сразу два знака. Звук относится к итогу
        // этого шага, при заполнении уже прозвучал только захват.
        const forced=k.elapsed>=duration&&k.leg!==3&&!k.opened&&k.limit;
        const left=count(k)-k.collected;
        const picked=before!==k.collected&&k.chargedAt==null&&!forced;
        if(!k.warning&&k.elapsed>=duration-5){
            k.warning=true;
            if(k.chargedAt==null&&!forced&&(!picked||left>3))SkyArt.sound('return');
        }
        if(picked&&k.elapsed<duration){
            SkyArt.sound(left===1?'readyMark':left===2?'nearMark':left===3?'bubble':'mark');
            Haptics.skyMark();
        }
        if(k.chargedAt==null&&k.opened<k.limit&&k.collected>=count(k))charge(k);
        if(k.chargedAt!=null){
            const last=trail.find(p=>p.last&&!p.credited);
            // Обычный разгон не прерываем. Пока он идёт, растягиваем дугу
            // последнего знака, оставляя время на плавную остановку.
            if(last)last.travel=Math.max(last.travel,k.clock-last.born+.17);
            if(!waitingForBoost(k))unlock(k,last);
        }else if(k.elapsed>=duration){
            if(k.leg!==3&&!k.opened&&k.limit)unlock(k);
            else descend(k);
        }
        hud(k);
    }
    function loss(){
        const s=collected?.quiz;
        if(!s?.sky)return;
        // Жизни закончились, но счётчик знаков, ответы и часы этого
        // подъёма остаются. Без новой попытки продолжение недоступно.
        const k=s.sky;
        if(k.phase==='fly'){
            if(k.crossing){
                delete k.crossing.bird;
                k.crossing.next=Math.max(k.crossing.next,k.elapsed+7);
            }
            k.retry={y:owl.y/height,w:width,h:height,
                items:items.filter(it=>it.sky&&!it.collected&&!it.isCollecting).map(it=>({...it}))};
            k.cool=0;k.pace=1;k.wind=0;
            delete k.bounceAt;
        }else{
            if(k.leg===3)s.finishing=true;
            s.skyDone|=1<<(k.leg-1);delete s.sky;
        }
        hide();
    }
    function retry(){
        const k=collected.quiz?.sky,r=k?.retry;
        if(!r||collected.rest)return;
        const b=measure();
        owl.y=owl.baseY=clamp(r.y*height,b.top,b.floor);
        pipes.length=0;
        items=r.items.map(it=>({...it,x:it.x+getOwlStartX()-Math.max(90,Math.round(r.w*.2)),
            y:it.y*height/r.h,baseY:it.baseY*height/r.h}));
        // Обычный предпросмотр паузы даёт рассмотреть оставшиеся предметы.
        invulnerableTime=70;
        FlightWorld.capture(true);
    }
    function draw(g,k){
        // Выше облаков нет осадков. На спуске погоду снова ведёт stormUpdate.
        const visible=SkyArt.mapVisible(k);
        FlightWorld.weatherVisible(visible);
        if(!visible&&(STORM.sndRain||STORM.sndWind||STORM.sndSand)){
            STORM.sndRain=STORM.sndWind=STORM.sndSand=STORM.sndT=0;
            AudioFX.weatherSet(0,0,false,true);
        }
        // На отсчёте показываем ту же дорожку без хода часов и подбора.
        if(k.phase==='question'&&FlightQuiz.returning&&k.elapsed<duration){
            const next={...k,phase:'fly',cool:0,t:0,crossing:null};
            nextRing(next,FlightRing.state());
            SkyArt.draw(g,next,measure(),forEachMark,[]);
            return;
        }
        SkyArt.draw(g,k,measure(),forEachMark,trail);
    }
    return {gateTap,approach,lessonPose:pose,lessonBounds:measure,bounce,init,retry,goal,legs,roadMask,gateSpeed,defaultStops,plan,upgrade,preview,renew,coinPlans,coinsFor,coinPlan,roadSize,pending,current,progress,collectionEnded,blitzLeft,transition,advance,tap,syncLimit,afterCard,loss,hide,hud,draw};
})();
