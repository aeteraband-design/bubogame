// Встречи принадлежат конкретному полёту. Время в кадрах симуляции, пауза его не расходует.
const encounters = (() => {
    const random=cityRng(Date.now()^1705), pick=n=>Math.floor(random()*n);
    const clamp=u=>Math.max(0,Math.min(1,u));
    const ease=v=>{const u=clamp(v);return u*u*(3-2*u)};
    let drone, nextDock, firstDock, nextActivation, nextBird, nextSpell, dust, lastMask, maskHistory;
    const kinds=Object.keys(DRONE_COLORS);
    let lastKind,deck=[];
    function nextKind(){
        if(!deck.length)deck=kinds.slice();
        const choices=deck.filter(k=>k!==lastKind);
        lastKind=choices[pick(choices.length)];
        deck.splice(deck.indexOf(lastKind),1);
        return lastKind;
    }
    // У фоновых встреч свой генератор, чтобы они не меняли последовательность атак.
    const sceneryRandom=cityRng(Date.now()^8463), decorPick=n=>Math.floor(sceneryRandom()*n);
    let nextDecor,skyTime,pass,liner;
    function nextPlane(n=0){
        const origin=collected?.quiz?.origin??1705;
        const roll=cityRng(origin^Math.imul(n+1,190339));
        return {n,dir:roll()>.5?1:-1,bank:roll()<.5?1:-1,
            duration:27+3*roll(),wait:n?60+roll()*37:17+roll()*16,elapsed:0,altitude:.137+roll()*.041};
    }
    function farSky(dt){
        if(!liner)liner=nextPlane();
        if(liner.wait>0){liner.wait-=dt/60;return}
        if(!liner.elapsed&&(pass||stormCover>.42||shazamBusy()))return;
        liner.elapsed+=dt/60;
        if(liner.elapsed>=liner.duration)liner=nextPlane(liner.n+1);
    }
    // Один общий пролёт на ступень темы. После нового финиша ступени открываются заново.
    // Отдельное время проезда, чтобы не менять последовательность встреч.
    const streetDuration=9;
    // Секунды, положение на улице и скорость звука. Площадь под каждой кривой скорости — 9 с.
    const patrols=[
        [[0,0,1],[9,1,1]],
        [[0,1,1],[3,2/3,1.15],[6,1/3,.85],[9,0,1]],
        [[0,0,1],[3,.41,1],[4,.46,.78],[5,.46,1.22],[6,.51,1],[9,1,1]]
    ];
    let streetTime=-20,streetVoice,streetKind=-1;
    const patrolRandom=cityRng(Date.now()^9371);
    function streetPosition(t){
        const path=patrols[streetKind]||patrols[0];
        for(let i=1;i<path.length;i++){
            const [a,x]=path[i-1],[b,y]=path[i];
            if(t<=b)return x+(y-x)*clamp((t-a)/(b-a));
        }
        return path[path.length-1][1];
    }
    function citySky(dt,transition=false){
        const previous=streetTime;
        if(!transition||streetTime>=0)streetTime+=dt/60;
        if(previous<0&&streetTime>=0){
            streetVoice=null;
            streetKind=streetKind<0?Math.floor(patrolRandom()*3):(streetKind+1+Math.floor(patrolRandom()*2))%3;
        }
        if(streetTime>=0&&streetTime<streetDuration&&(!streetVoice||streetVoice.interrupted)
            &&AudioFX.ctx?.state==='running'&&!AudioFX.isSfxMuted&&AudioFX.sfxVolume){
            streetVoice=AudioFX.playLake('siren',streetTime,patrols[streetKind]);
        }
        if(streetTime>=streetDuration)streetTime=-65;
        if(!transition||liner?.elapsed>0)farSky(dt);
        if(transition&&!pass)return;
        const before=skyTime;
        skyTime+=dt/60;
        if(skyTime<0||liner?.elapsed>0&&!pass)return;
        if(!pass){
            const f=topicFlight(),level=getDifficultyIndex(),last=f.sky;
            const seen=last?.wins===f.wins?last.seen:0;
            if((seen & (1<<level)) || stormCover>.55 || shazamBusy())return;
            const zeppelin=last?!last.zeppelin:!!decorPick(2);
            pass={zeppelin,dir:decorPick(2)?1:-1,duration:zeppelin?19:11,
                altitude:(zeppelin?.19:.24)+sceneryRandom()*.07};
            skyTime=0;
            f.sky={wins:f.wins,seen:seen|(1<<level),zeppelin};
            StorageManager.save();
        }else if(skyTime>pass.duration){
            skyTime=-16-decorPick(13);
            pass=null;
        }else if(!pass.zeppelin)rotor(before);
    }
    const flyers=[],beetles=[];
    function reset({keepMasks=false}={}){
        nextDecor=4+decorPick(3);
        const delay=-5-decorPick(10);
        if(!keepMasks||route.current!==0){
            streetTime=-20;skyTime=delay;pass=null;liner=null;
        }
        beetles.length=0;
        drone=dust=null; flyers.length=0;
        // После спуска с небес продолжается та же попытка.
        if(!keepMasks){lastMask=null;maskHistory={}}
        firstDock=true; nextDock=2+pick(2); nextActivation=6+pick(3); nextBird=4+pick(5); nextSpell=6+pick(4);
    }
    reset();
    function sound(kind){
        const a=AudioFX;
        if(!a.sfxGain || a.ctx?.state!=='running'||a.isSfxMuted)return;
        const t=a.ctx.currentTime;
        const note=(delay,len,x,y,v=.04)=>a._glide(t+delay,len,x,y,v,'triangle');
        switch(kind){
            case 'eyes':note(0,.09,520,760,.026);break;
            case 'wake':note(0,.11,420,780);note(.12,.2,810,1260);break;
            case 'aim':note(0,.19,360,630,.026);break;
            case 'shot':note(0,.19,1640,180,.07);break;
            case 'dash':a._noiseBand(t,.26,400,2100,1.3,.085,.14);break;
            case 'steal':note(0,.36,320,1350);note(.32,.08,1500,1750);break;
            case 'spell':a._noiseBand(t,.46,4200,1600,1.4,.065,.16);note(0,.42,550,830);note(.12,.38,830,1100);break;
            case 'dust':a._noiseBand(t,.19,4100,700,1.2,.06,.12);break;
            // Короткий свист на вдохе и более тихий ответ второй птицы.
            case 'echo':case 'call':case 'reply':{
                const f=(kind==='reply'?1560:kind==='call'?1280:1390)+Math.random()*90;
                a._glide(t,.089,f,1.42*f,.022);
                a._glide(t+.082,.075,1.42*f,1.24*f,.016);
                if(kind!=='echo')a._glide(t+.21,.13,1.33*f,.94*f,.018);
                break;
            }
        }
    }
    function flock(){
        const side=pick(2)?1:-1,first=pick(2),upper=random()<.35;
        const shallow=44+pick(12),deep=81+pick(16),swap=pick(2);
        return Array.from({length:1+pick(2)},(_,i)=>{
            const crest=(i+first)%2===1;
            return {side:i?-side:side, upper:i&&random()<.42?!upper:upper,
                depth:i===swap?deep:shallow, phase:random()*6.28,crest,
                scale:crest?.81:1.04, fly:random()<.6, call:i?'reply':pick(5)?'call':'echo'};
        });
    }
    function prepare(p){
        if(tutorialSession)return;
        plan(p);
        if(route.current===4){
            if(--nextDecor>0||p.life?.monkey||p.toucans)return;
            const upper=p.top>=178 && (p.bottom<178||!!decorPick(2));
            if((upper?p.top:p.bottom)<178)return;
            p.bug={upper,side:decorPick(2)?1:-1,kind:decorPick(3),phase:sceneryRandom()*6.28,age:0};
            nextDecor=6+decorPick(6);
            return;
        }
        if(route.current!==1 && route.current!==5)return;
        if(--nextDecor>0 || p.dock || p.life?.snake)return;
        const upper=p.top>175 && (p.bottom<=175 || !!decorPick(2));
        if((upper?p.top:p.bottom)<160)return;
        p.visitor={upper,side:decorPick(2)?1:-1,phase:sceneryRandom()*6};
        if(route.current===5)p.visitor.behavior=['rest','climb','watch','fly'][Math.floor(p.visitor.phase/1.5)];
        if(route.current===1){
            const r=decorPick(100);
            p.visitor.job=r<30?'inspect':r<75?'weld':r<90?'enter':'exit';
            p.visitor.pace=.8+sceneryRandom()*.44;
        }
        nextDecor=7+decorPick(7);
    }
    const lootTypes=new Set(['shield','slowmo','speedup','infinite','heart','coin','apple','pizza','burger','hotdog','question']);
    function canSteal(it){
        return !it.collected && !it.fireHit && !it.fadeAway && !it.recovered && !it.isCollecting && !it.missed && (lootTypes.has(it.type) || it.type==='stamina' && stamina>35);
    }
    function plan(p){
        const item=p.pickup;
        if(route.current===1 && !drone){
            // Отсчёт между активациями идёт только вне погони. Предметы не заменяем.
            nextActivation--;
            const ready=nextActivation<=0 && !shazamBusy() && compressionTime<=0 && stamina>=30;
            const active=ready && !item;
            if((--nextDock<=0 && !ready) || active){
                // Только сторона стартующего дрона меняет траекторию. Подсветка и пустые доки живут отдельно.
                const upper=p.top>=74 && (p.bottom<74 || !!(active?pick(2):decorPick(2)));
                const state=firstDock?2:decorPick(3);
                const kind=active?nextKind():kinds[decorPick(kinds.length)];
                p.dock={upper,on:state===1,watch:state===2,kind};
                if(active){
                    spawnPipeItem(p,'drone');
                    p.pickup.droneKind=kind;
                    nextActivation=11+pick(5);
                }
                nextDock=4+decorPick(3);
                firstDock=false;
            }
        }
        if(route.current===4 && --nextBird<=0 && !p.life?.monkey){
            p.toucans=flock();nextBird=9+pick(9);
        }
        if(route.current!==5 || shazamBusy() || stamina<35)return;
        if(--nextSpell>0 || stormCover>=.8 || routeEffects.active())return;
        // Прячем только обычные предметы. Вино и мираж занимают свободный проём.
        const danger=['compress','slowmo','oasisWine'];
        const bait=['heart','shield','speedup','drink','mocktail','stamina'];
        if(item && ![...danger,'shield','speedup','drink','mocktail','icecream','egyptBeer'].includes(item.type))return;
        if(!item)spawnPipeItem(p,random()<.52?'phantom':'oasisWine');
        const it=p.pickup;
        const risky=danger.includes(it.type)||it.type==='phantom'||routeEffects.danger(it.type);
        const pool=(risky?bait:['compress','slowmo','secret']).filter(k=>k!==lastMask);
        // Не повторяем одну пару, пока есть другая маска для этого предмета.
        // Решение расходует ровно один шаг прежнего потока встреч.
        const history=maskHistory[it.type]??=[];
        let choices=pool.filter(k=>!history.includes(k));
        if(!choices.length){
            const avoid=history.slice(-2);
            choices=pool.filter(k=>!avoid.includes(k));
            if(!choices.length)choices=pool.filter(k=>k!==history.at(-1));
            history.length=0;
        }
        it.charm=lastMask=choices[pick(choices.length)];
        history.push(lastMask);
        p.life={snake:1,upper:p.top>=116 && (p.bottom<116 || !!pick(2)),side:pick(2)?1:-1,phase:random()*5,scale:1.04,spell:true};
        nextSpell=10+pick(8);
    }
    function dockY(p,sq){return p.dock.upper?p.top+sq-50:height-p.bottom-sq+50}
    function launch(it,sq){
        const p=pipes.find(p=>p.pickup===it);
        if(!p||!p.dock||drone||shazamBusy())return;
        p.dock.away=true;
        const kind=p.dock.kind;
        drone={x:p.x+p.width/2,y:dockY(p,sq),kind,ram:kind==='ram',age:0,phase:'follow',left:kind==='ram'?54:85,
            intercept:pick(3)===0,above:p.dock.upper?-1:1,offset:pick(29)-14};
        sound('wake');
    }
    function leave(d,boost=false){
        // Сразу освобождаем предмет и убираем угрозу из HUD. Дальше
        // только движение, без наведения на новые координаты совы.
        if(boost){
            const rushing=d.phase==='dash';
            const push=Math.max(0,Math.min(26,width-38-d.x));
            const lift=Math.min(36,Math.max(-36,(owl.y-d.y)*.31));
            d.chase={x:d.x,y:d.y,push,lift,t:0,
                vx:rushing?(d.toX-d.fromX)/19:0,
                vy:rushing?(d.aim-d.fromY)/19:0};
        }
        d.phase='leave';d.target=null;d.bolt=null;
    }
    function departDrone(dt,gate=false){
        const d=drone;
        if(!d)return;
        // На подлёте к порталу продолжается только безопасный выход.
        if(d.phase!=='leave')leave(d,shazamBusy());
        const a=d.chase;
        if(a){
            // На узком экране до подхвата порталом остаётся около 100 кадров.
            a.t+=dt*(gate?1.15:1);
            // После короткого броска тяги нарастает снос влево. Таран
            // сохраняет начальную скорость, затем её гасит сопротивление.
            const inertia=3*(1-Math.exp(-a.t/3)),thrust=ease(a.t/32);
            const lag=Math.max(0,(a.t-16)/91);
            d.x=a.x+a.push*thrust+a.vx*inertia-(a.x+a.push+60)*lag*lag;
            d.y=a.y+a.lift*thrust+a.vy*inertia-31*lag*lag;
            if(d.x< -52)drone=null;
        }else{
            d.x+=dt*6;d.y-=dt*2;
            if(d.x>width+52||d.y< -52)drone=null;
        }
    }
    function hit(d){
        if(!d.hit && (d.ram || stamina>=15) && !routeFauna.protectedNow()){
            d.hit=true;
            AudioFX.playHit();Haptics.hit();
            if(lives<=.5){handleRunFailure(d.ram?'Таран дрона':'В сову попал лазер дрона');return}
            cityMarkDamage();lives-=.5;invulnerableTime=70;
            updateLivesHUD();triggerTopHUDPop('heart');StorageManager.save();
            spawnFlyingArrivalFX(owl.x,owl.y,'heart',HALF_HEART_LOSS,'#ff667a','fa-heart-crack',null,d.ram?'Таран дрона':'Лазер дрона');
        }
    }
    function updateDrone(dt,speed,sq){
        const d=drone;
        if(!d)return;
        if(shazamBusy()&&d.phase!=='leave'){leave(d,true);updateBuffHUD()}
        if(d.phase==='leave'){departDrone(dt);return}
        d.age+=dt;d.left-=dt;
        if(d.age>=600 && d.phase==='follow'){leave(d);return}
        // Начатый рывок и выстрел доигрываем. Защиту проверяем при попадании.
        if(d.phase==='follow'){
            // После последнего знака тура уходим, пока игра ждёт свободный вход в небо.
            if(SkyFlight.pending()){leave(d);updateBuffHUD();return}
            const k=1-Math.pow(.94,dt);
            d.x+=(Math.min(width-45,owl.x+184+d.offset)-d.x)*k;
            d.y+=(Math.min(height-78,Math.max(84,owl.y+d.above*(d.ram?68:96)+23*Math.sin(d.age*.047)))-d.y)*k;
            if(d.x<owl.x+65)return;
            // Не подменяем предметы и не забираем их за краем экрана.
            // Один перехват заменяет атаку, если есть время подлететь до касания совы.
            if(d.intercept && d.age>=20 && !routeFauna.protectedNow()){
                for(const it of items){
                    if(!canSteal(it) || it.x+it.radius>width || it.y<it.radius || it.y>height-it.radius)continue;
                    const travel=(it.x-owl.x-owl.radius-it.radius-16)/(speed+(it.speedX||0));
                    if(travel<16 || travel>38)continue;
                    d.fromX=d.x;d.fromY=d.y;
                    d.target=it;d.phase='lift';d.left=d.liftFrames=travel;
                    return;
                }
            }
            if(d.left>0)return;
            if(d.age>(d.ram?545:520) || stamina<15 || routeFauna.protectedNow())return;
            // Не целимся, если к моменту атаки сова будет в узком проходе.
            const flight=36-flightIntensity()*2.6;
            const arrival=d.ram?48:34+flight;
            if(pipes.some(p=>Math.abs(p.x+p.width/2-owl.x-speed*arrival)<p.width/2+42 && p.gap-2*sq<185))return;
            d.phase='aim';d.left=34;d.flight=flight;d.aim=owl.y;d.readyX=d.x;d.hit=false;sound('aim');return;
        }
        if(d.phase==='lift'){
            const it=d.target;
            if(!items.includes(it) || !canSteal(it) || routeFauna.protectedNow() ||
                it.x<=owl.x+owl.radius+it.radius || it.x+it.radius>width){
                d.target=null;d.phase='follow';d.left=45;return;
            }
            const u=ease(1-d.left/d.liftFrames),x=d.x,y=d.y;
            d.x=d.fromX+(it.x-d.fromX)*u;
            d.y=d.fromY+(it.y-d.fromY)*u-28*Math.sin(Math.PI*u);
            if(d.ram){
                if(!pipePickups.ram(it,x,y,d.x-x,d.y-y)&&d.left>0)return;
            }else if(d.left<=0){
                items.splice(items.indexOf(it),1);
                sound('steal');
                spawnFlyingArrivalFX(d.x,d.y,'other','Дрон украл значок','#ffbd86','fa-robot');
            }else return;
            d.intercept=false;d.target=null;d.phase='follow';d.left=75;d.above*=-1;
            return;
        }
        if(d.phase==='aim' && d.ram)d.x=Math.min(width-34,d.readyX+25*ease(1-d.left/34));
        if(d.phase==='aim' && d.left<=0){
            d.phase=d.ram?'dash':'shot';d.left=d.ram?19:d.flight*1.52;
            d.fromX=d.x;d.fromY=d.y;d.toX=owl.x-60;
            sound(d.phase);
            if(!d.ram){
                d.bolt={x:d.x,y:d.y,vx:(owl.x-d.x)/d.flight,vy:(d.aim-d.y)/d.flight};
                return;
            }
        }
        if(d.phase==='shot'){
            // Проверяем весь путь за кадр, чтобы импульс не перескакивал через сову.
            const b=d.bolt,dx=b.vx*dt,dy=b.vy*dt;
            const u=clamp(((owl.x-b.x)*dx+(owl.y-b.y)*dy)/(dx*dx+dy*dy));
            if(Math.hypot(b.x+dx*u-owl.x,b.y+dy*u-owl.y)<owl.radius*.83+3){
                hit(d);d.above*=-1;d.phase='follow';d.left=98;return;
            }
            b.x+=dx;b.y+=dy;
        }
        if(d.phase==='dash'){
            const u=clamp(1-d.left/19),x=d.x,y=d.y;
            d.x=d.fromX+(d.toX-d.fromX)*u;
            d.y=d.fromY+(d.aim-d.fromY)*(d.x-d.fromX)/(owl.x-d.fromX);
            // Контакт с корпусом на всей траектории кадра, без конуса следа.
            const dx=d.x-x,dy=d.y-y;
            for(const it of items)if(canSteal(it))pipePickups.ram(it,x,y,dx,dy);
            const v=clamp(((owl.x-x)*dx+(owl.y-y)*dy)/(dx*dx+dy*dy||1));
            if(Math.hypot(x+dx*v-owl.x,y+dy*v-owl.y)<=owl.radius+15)hit(d);
        }
        if((d.phase==='shot'||d.phase==='dash')&&d.left<=0){
            const clear=d.phase==='shot' && !d.hit && !routeFauna.protectedNow();
            d.above*=-1;d.phase='follow';d.left=98;
            if(clear)pfAwards.event('laserClear');
        }
    }
    const toucanFeathers=[['#0e1227','#1c2744','#fff7dd','#F19524'],['#201730','#57416e','#ffe3ce','#ED4740']];
    function perch(b,p,sq){return (b.upper?p.top+sq-b.depth:height-p.bottom-sq+b.depth)}
    // На подходе к потоку двигаем уже видимых персонажей без новых встреч и попаданий.
    // После отрыва остаётся только городской фон.
    function advanceBackdrop(dt,speed){
        if(route.current===0){citySky(dt,true);return}
        if(speed==null||tutorialSession||!gameActive||dt<=0)return;
        if(route.current===2){
            NorthShots.tick(dt,speed,true);
            visitorArt.tickLake(dt,speed,true);
        }
        if(route.current>=3)routeFauna.tick(speed,0,dt,true);
        if(route.current===4||route.current===5)tick(speed,0,dt,true);
    }
    function tick(speed,sq,dt,transit=false){
        if(!gameActive||tutorialSession||dt<=0)return;
        if(route.current===0){citySky(dt);return}
        if(route.current!==1 && route.current!==4 && route.current!==5)return;
        if(route.current===1)updateDrone(dt,speed,sq);
        if(dust && (dust.left-=dt)<=0)dust=null;
        for(let i=flyers.length-1;i>=0;i--){
            const b=flyers[i];b.age+=dt;
            const lift=ease(b.age/24);
            b.x+=(-speed+(b.side*2.7+speed*.5)*lift)*dt;
            b.y-=dt*(.4+1.55*lift+.25*Math.sin(b.age*.1));
            if(!transit && route.current===4 && routeGates.birdContact(b.x,b.y-14*b.scale,true,toucanFeathers[b.crest?1:0])){
                flyers.splice(i,1);
                if(!gameActive)return;
                continue;
            }
            // При ускорении сова может догнать тукана. Оставляем запас под крылья и клюв.
            if(b.x< -56||b.x>width+56||b.y< -56||b.y>height+56)flyers.splice(i,1);
        }
        for(let i=beetles.length-1;i>=0;i--){
            const b=beetles[i];
            b.age+=dt/60;
            b.x+=(b.side*2.35-speed*.4)*dt;
            b.y-=dt*(1.15+.45*Math.sin(7*b.age));
            if(b.age>1.55 || b.x< -30 || b.x>width+30)beetles.splice(i,1);
        }
        for(const p of pipes){
            const x=p.x+p.width/2,dx=x-owl.x;
            const v=p.visitor;
            if(p.bug)p.bug.age+=dt/60;
            if(transit){
                if(p.toucans)for(const b of p.toucans)if(b.sing>0)b.sing-=dt;
                continue;
            }
            if(v && route.current===5 && v.behavior==='fly' && !v.gone && dx<87){
                const edge=v.upper?p.top+sq:height-p.bottom-sq;
                v.gone=true;
                beetles.push({...v,x:x+v.side*14,y:edge+(v.upper?-1:1)*126,age:0});
            }
            if(p.dock && !p.dock.away && p.dock.watch && !p.dock.on && dx<175){
                p.dock.on=true;sound('eyes');
            }
            if(p.life?.spell && !p.life.lit && dx<Math.min(280,width-owl.x-18) && stormCover<.8 && !shazamBusy()){
                p.life.lit=true;sound('spell');
            }
            if(p.life?.spell && p.life.lit && !p.life.warnChecked && stormCover<.8){
                const edge=p.life.upper?p.top+sq-21:height-p.bottom-sq+21;
                warnHazard('cobra',p.life,x+43*p.life.side,edge);
            }
            if(!p.toucans)continue;
            p.toucans.forEach((b,i)=>{
                if(!b.called && dx<214-i*64){b.called=true;b.sing=23;sound(b.call)}
                if(b.sing>0)b.sing-=dt;
                if(b.fly&&!b.gone&&dx<80-i*34){
                    b.gone=true;flyers.push({...b,side:-b.side,sing:0,x:x+b.side*72,y:perch(b,p,sq),age:0});
                }
            });
        }
    }
    function crumble(it){dust={x:it.x,y:it.y,left:27,empty:it.type==='phantom'};sound('dust')}
    // Оставляем время на манёвр после раскрытия, в том числе на ускорении.
    function reveal(it,speed){
        const fake=it.type==='phantom';
        if(!it.charm)return false;
        // Происхождение сохраняется и при раннем снятии маски. Достижение
        // выдаётся только если сова действительно выпила это вино.
        if(it.type==='oasisWine')it.cobraWine=true;
        if(shazamBusy()||stormCover>=.8||routeEffects.active()){
            it.charm=null;
            return fake;
        }
        const remaining=it.x-owl.x;
        const safe=Math.max(116,Math.min(width-owl.x-57,44*speed));
        it.ripple=Math.max(it.ripple||0,ease(1-(remaining-safe)/54));
        if(remaining>safe)return false;
        it.charm=null;
        crumble(it);
        return fake;
    }
    function drawPickup(it){
        if(drone?.target===it&&!drone.ram){
            const u=ease(1-drone.left/9);
            drawToken({...it,x:it.x+(drone.x-it.x)*u,y:it.y+(drone.y-it.y)*u,scale:1-.93*u});
            return;
        }
        if(!it.charm){drawToken(it);if(it.holdingSide)JungleHands.grip(ctx,it);return}
        const fake=it.type==='phantom';
        if(shazamBusy()||stormCover>=.8||routeEffects.active()){
            if(!fake)drawToken(it);
            return;
        }
        if(it.collected){drawToken(it);return}
        const wave=it.ripple||0;
        drawToken({...it,type:it.charm,scale:1-.23*wave});
        visitorArt.sand(it.x,it.y);
        if(wave){
            ctx.save();ctx.translate(it.x,it.y);ctx.globalAlpha*=Math.sin(wave*Math.PI);
            ctx.strokeStyle='#FFE49C';ctx.lineWidth=2;
            ctx.beginPath();ctx.ellipse(0,0,26+13*wave,24-14*wave,-.26,0,2*Math.PI);ctx.stroke();
            ctx.restore();
        }
    }
    function drawGate(p,top,bottom){
        const c=p.width/2;
        const v=p.visitor;
        if(v && !v.gone){
            const edge=v.upper?top:bottom,dx=p.x+c-owl.x;
            if(route.current===1)visitorArt.repair(c,edge,v,dx);
            if(route.current===5){
                const s=v.upper?-1:1,u=ease((dx-87)/158);
                const fly=v.behavior==='fly', climb=v.behavior==='climb';
                const travel=ease((300-dx)/370);
                const depth=fly?126-43*u:climb?64+66*travel:96+12*Math.sin(v.phase);
                const shift=fly?14-22*u:climb?5*Math.sin(4*travel):0;
                const heading=fly?Math.atan2(v.side*22,-s*43):climb?Math.atan2(v.side*20*Math.cos(4*travel),-s*66):v.side*.22;
                visitorArt.scarab(c+v.side*shift,edge+s*depth,v,0,fly?ease((135-dx)/48):0,heading,fly?4*u*(1-u):climb?4*travel*(1-travel):0);
            }
        }
        if(p.bug)visitorArt.jungleBug(c,p.bug.upper?top:bottom,p.bug);
        if(p.dock)visitorArt.dock(p,c,top,bottom);
        if(p.toucans)for(const b of p.toucans){
            const y=b.upper?top-b.depth:bottom+b.depth;
            visitorArt.branch(c,y,b.side);
            if(!b.gone)visitorArt.toucan(c+b.side*72,y,b,false);
        }
    }
    // Короткие перекрывающиеся импульсы затихают сами при паузе и выходе в меню.
    let rotorVoice;
    function rotor(before){
        const t=skyTime;
        const a=AudioFX;
        if(!a.sfxGain || a.ctx?.state!=='running' || a.isSfxMuted || document.hidden)return;
        if(a._lakeBuffers.get('heli')){
            if(!a._lakeVoices.has(rotorVoice)||before===0)rotorVoice=a.playLake('heli',t);
            return;
        }
        const pulse=Math.floor(skyTime*10);
        if(pulse===Math.floor(before*10))return;
        const gain=Math.sin(Math.PI*t/pass.duration)**2*(1-.82*stormCover);
        if(gain<.035)return;
        const time=a.ctx.currentTime+.012,pitch=1.04-.08*ease((t-4)/3);
        a.rotorPulse(time,pitch,gain,pulse%2===0);
    }
    function sky(){
        if(!gameActive || tutorialSession || route.current!==0)return;
        if(liner?.elapsed>0)visitorArt.airliner(liner);
        else if(pass)visitorArt.sky(skyTime,pass);
    }
    function draw(){
        if(tutorialSession)return;
        for(const b of flyers)visitorArt.toucan(b.x,b.y,b,true);
        for(const b of beetles)visitorArt.scarab(b.x,b.y,b,b.age,1);
        if(drone)visitorArt.patrol(drone);
        if(dust){
            visitorArt.sand(dust.x,dust.y,1-dust.left/27);
            if(dust.empty){
                ctx.save();ctx.translate(dust.x,dust.y-32+dust.left);
                ctx.globalAlpha*=Math.min(1,dust.left/9);ctx.font='900 16px Onest,sans-serif';
                ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#351932';ctx.fillStyle='#ffe69c';
                ctx.strokeText('Мираж!',0,0);ctx.fillText('Мираж!',0,0);ctx.restore();
            }
        }
    }
    return {advanceBackdrop,streetDuration,streetPosition,get streetKind(){return streetKind},get streetTime(){return streetTime},seed(n){random.state=n;sceneryRandom.state=n^8463;lastKind=null;deck=[]},buboSnapshot(){return {streetTime,streetKind,drone,nextDock,firstDock,nextActivation,nextBird,nextSpell,dust,lastMask,maskHistory,lastKind,deck,nextDecor,skyTime,pass,liner,flyers,beetles,seed:random.state,decor:sceneryRandom.state}},
    buboRestore(data){streetVoice=null;({streetTime=-20,streetKind=0,drone,nextDock,firstDock,nextActivation,nextBird,nextSpell,dust,lastMask,maskHistory={},lastKind,deck,nextDecor,skyTime,pass,liner}=data);flyers.splice(0,flyers.length,...data.flyers);beetles.splice(0,beetles.length,...data.beetles);random.state=data.seed;sceneryRandom.state=data.decor;},
    departDrone,drawDeparture(){if(drone?.phase==='leave')visitorArt.patrol(drone)},
    get drone(){return drone && drone.phase!=='leave'?drone:null},reset,prepare,sky,tick,launch,reveal,drawGate,drawPickup,draw};
})();
