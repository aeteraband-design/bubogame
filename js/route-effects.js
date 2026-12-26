// Особые продукты используют общий счётчик. На Севере эффекты запускают броски. Обычная еда и напитки независимы.
function createRouteEffects(preview=false){
 const names=['Замерзание','Гиперактивность','Ледяной плен','Пчелиный рой','Галлюцинации','Мираж','Дрёма'];
 const rng=cityRng(Date.now()^731);
 const {sin,cos,PI}=Math;
 let id=0,left=0,total=0,taps=0,stings=0,kick=0,burst=0,pulse=0,illusion=0,clean=true;
 const age=()=>(total-left)/60;
 const master=()=>skRank('cold')>=PF_SK_MAX;
 let fading=0;
 const opacity=()=>fading?fading/24:1;
 // Улей и мухомор живут на одной карте, но используют разные эффекты.
 const effectMap=[0,1,2,3,3,5,4];
 let drowsy=0,awake=0;
 // Дрёма у колонны. Пока мир замер, только эта анимация получает реальное время.
 let nap=null, resume=0;
 const wardGoal=3;
 const wakeGoal=5,wakeWindow=28,wakeDecay=18;
 const liftTime=n=>32*(n.recovery??1),rustleTime=30;
 const smoothNap=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
 let source=null,quiet=0,fatigue=0,pickupDt=0;
 // Пока сова ещё не пошла на посадку, три отдельных взмаха отгоняют сон.
 // Для пробуждения на самой опоре по-прежнему нужны пять точных нажатий.
 function warded(){return id===6&&!preview&&taps>=wardGoal}
 function wakeFlap(first){
    // Третий взмах не отправляет сову в потолок исходной колонны.
    // Дальше сразу действует обычная гравитация. Нет скрытого автопилота.
    const squeeze=currentDifficultySqueeze+currentCompressionFactor*compressionMaxForLevel();
    const speed=FLIGHT_BASE_SPEED*getDifficultyMultipliers().speedMult*gameSpeedFactor;
    let room=owl.y-owl.radius-8;
    for(const p of pipes){
       if(p.x+p.width<owl.x-owl.radius||p.x>owl.x+owl.radius+speed*24)continue;
       room=Math.min(room,owl.y-p.top-squeeze-owl.radius-10);
    }
    const safe=Math.sqrt(2*owl.gravity*Math.max(0,room));
    owl.vy=Math.max(-safe,first?owl.jump*.68:owl.vy);
 }
 function nextRest(){
    return pipes.find(p=>p!==source && p.x+p.width/2>owl.x);
 }
 function glide(dt,fall){
    if(active()!==6 || nap || shazamBusy() || warded())return;
    const ahead=nextRest(),dx=ahead?ahead.x+ahead.width/2-owl.x:FLIGHT_PIPE_STEP;
    const squeeze=currentDifficultySqueeze+currentCompressionFactor*compressionMaxForLevel();
    const speed=FLIGHT_BASE_SPEED*getDifficultyMultipliers().speedMult*gameSpeedFactor;
    const easing=smoothNap((300-dx)/170);
    fatigue=Math.max(fatigue,easing);
    // В просвете исходной колонны держимся подальше от краёв даже при качке.
    const over=source && source.x+source.width>=owl.x-owl.radius-4 && source.x<=owl.x+owl.radius+6;
    const mid=ahead?ahead.top+ahead.gap/2:owl.y;
    const impulse=awake/18*(1-.72*fatigue);
    let goal=mid+8*(1-fatigue)-impulse*28;
    if(over){
       const clearance=Math.max(0,source.gap/2-squeeze-owl.radius-12);
       const center=source.top+source.gap/2;
       goal=Math.max(center-clearance,Math.min(center+clearance,goal));
    }
    const pace=(goal-owl.y)/Math.max(9,(dx-90)/speed*.57);
    const steady=Math.max(-4.75,Math.min(4.45,pace));
    owl.vy-=fall;
    owl.vy+=(steady-owl.vy)*(1-Math.exp(-dt*.27));
    if(over){
       const cap=source.top+squeeze+owl.radius+6;
       const floor=height-source.bottom-squeeze-owl.radius-6;
       owl.vy=Math.max(Math.min(0,(cap-owl.y)*.27),Math.min(Math.max(0,(floor-owl.y)*.27),owl.vy));
    }
 }
 function landingGate(p,dx,y,squeeze){
    const rim=p.width/2+owl.radius+4;
    const join=Math.max(.16,Math.min(.46,(1-rim/dx)*.75));
    const middle=p.top+p.gap/2,margin=Math.max(0,p.gap/2-squeeze-owl.radius-13);
    const level=Math.max(middle-margin,Math.min(middle+margin*.72,y-9));
    return {join,level,margin};
 }
 function approach(){
    if(shazamBusy()||warded())return;
    const p=nextRest();
    if(!p)return;
    const dx=p.x+p.width/2-owl.x;
    if(dx>135)return;
    const speed=FLIGHT_BASE_SPEED*getDifficultyMultipliers().speedMult*gameSpeedFactor;
    // «Стойкость» сокращает замедление и взлёт. Сама опора остаётся той же.
    const recovery=1-PF_SHORTER[skSpecial(6)]/100;
    const sq=currentDifficultySqueeze+currentCompressionFactor*compressionMaxForLevel();
    const entry=landingGate(p,dx,owl.y,sq);
    // Крутой перепад начинаем гасить заранее, не срываемся к краю ступенькой.
    const duration=Math.max(24,dx*(1+recovery/3)/speed,Math.abs(owl.y-entry.level)*.25/entry.join);
    nap={p,dx,duration,recovery,elapsed:0,shift:0,step:'land',clock:0,vy:owl.vy,wing:owl.wing,y:owl.y,tilt:owl.rotation,count:0,wait:0,eye:0,lid:drowsy};
    owl.vy=0;
    updateBuffHUD();
 }
 function sleepFrame(dt){
    if(!gameActive || flightHeld || waitingFirstTap)return dt;
    pickupDt=0;
    if(resume>0){
       pickupDt=dt;
       resume=Math.max(0,resume-dt);
       return dt*smoothNap(1-resume/60);
    }
    if(!nap && active()===6 && !deathFreeze)approach();
    const n=nap;
    if(!n || active()!==6)return dt;
    if(!pipes.includes(n.p)||shazamBusy()){reset();return dt}
    const squeeze=currentDifficultySqueeze+currentCompressionFactor*compressionMaxForLevel();
    const floor=height-n.p.bottom-squeeze-21;
    const middle=(n.p.top+height-n.p.bottom)/2;
    n.elapsed+=dt;
    n.clock+=dt;
    owl.vy=0;
    if(n.step==='land'){
       const u=Math.min(1,n.elapsed/n.duration),settle=smoothNap(u);
       // Интеграл плавного торможения с тем же начальным темпом, что в полёте.
       const tail=2*(n.recovery??1)/(3+(n.recovery??1));
       const brake=Math.max(0,1+(u-1)/tail);
       const distance=(u-tail*(brake**3-.5*brake**4))/(1-.5*tail);
       const dx=n.dx*distance-n.shift;
       n.shift+=dx;cityOffset+=dx;pipeDistanceTracker+=dx;
       for(const p of pipes)p.x-=dx;
       for(const it of items){
          it.x-=dx;
          if(it.centerX!=null)it.centerX-=dx;
          if(it.trail)for(const dot of it.trail)dot.x-=dx;
       }
       drowsy=n.lid+(1-n.lid)*settle;
       // Входим в проём до края. Вертикальная скорость обеих дуг
       // совпадает на стыке, лапки касаются только у центра колонны.
       const {join,level,margin}=landingGate(n.p,n.dx,n.y,squeeze);
       if(u<join){
           const f=u/join;
           const slope=Math.max(-38,Math.min(38,n.vy*n.duration*join));
           owl.y=n.y+(level-n.y)*smoothNap(f)+slope*f*(1-f)**2;
       }else{
           const f=(u-join)/(1-join);
           owl.y=level+(floor-level)*smoothNap(f)-Math.min(10,Math.max(0,level-middle+margin))*sin(PI*f)**2;
       }
       // Сова притормаживает крыльями и подбирает лапки перед касанием.
       owl.rotation=n.tilt*(1-settle)+.13*sin(PI*u);
       owl.wing=n.wing*(1-settle)+.48*sin(PI*u)**2*(.68+.32*cos(4*PI*u));
       if(u===1){n.step='sleep';n.elapsed=0;reading=!pfGet()?.hazardsSeen?.orchidSleep}
    }else if(n.step==='sleep'){
       // Частые тапы накапливают бодрость. Если замедлиться, сначала гаснет
       // крайняя точка, затем по одной остальные. Закрывается и глаз.
       n.sinceTap=(n.sinceTap??100)+dt;
       if(n.count){
          n.wait-=dt;
          while(n.wait<=0 && n.count){n.count--;n.wait+=wakeDecay}
          if(!n.count)n.wait=0;
       }
       const effort=n.count? n.count-1+smoothNap(n.wait/12):0;
       const target=effort*.94/wakeGoal;
       n.eye+=(target-n.eye)*(1-Math.exp(-dt*.39));
       drowsy=1-n.eye;
       const twitch=sin(PI*Math.min(1,n.sinceTap/16))**2;
       owl.wing=twitch*.7;
       owl.y=floor-3*twitch;
       owl.rotation=.035*sin(n.elapsed*.075)-.055*twitch;
    }else{
       // Взлетает сонной. В середине проёма отряхивает перья и только потом открывает глаза.
       const lift=liftTime(n),u=Math.min(1,n.elapsed/lift);
       const t=Math.max(0,Math.min(1,(n.elapsed-lift)/rustleTime));
       const swell=sin(PI*t)**2,shake=datePalmMotion.matches?0:swell*sin(8*PI*t);
       const close=smoothNap((u-.75)*4),open=smoothNap((t-.53)/.41);
       drowsy=(n.lid+(.63-n.lid)*smoothNap(3*u)+.37*close)*(1-open);
       owl.wing=n.wing*(1-smoothNap(u*4))+sin(PI*2*u)**2+swell*.39+shake*.29;
       owl.y=n.y+(middle-n.y)*smoothNap(u);
       owl.rotation=n.tilt*(1-u)-.25*sin(PI*u)+.23*shake;
       n.shake=shake;
       if(t>0&&!n.rustled&&!preview){n.rustled=true;SkyArt.sound('shake')}
       if(t===1){
          finish();resume=60;owl.vy=0;
          if(!preview)holdFlight(true,'wake');
       }
    }
    return 0;
 }
 function wake(e){
    if(!nap||active()!==6)return false;
    if(nap.step!=='sleep')return true;
    if(Number.isFinite(e?.clientX)){
       const r=canvas.getBoundingClientRect(),m=nap.center;
       if(!m||Math.hypot((e.clientX-r.left)*canvas.width/r.width-m.e,(e.clientY-r.top)*canvas.height/r.height-m.f)>36*Math.hypot(m.a,m.b))return true;
    }
    dismissHint('orchidSleep');
    nap.wait=wakeWindow;nap.sinceTap=0;nap.count++;Haptics.flap();
    if(nap.count>=wakeGoal){nap.step='rise';nap.wakeTime=nap.elapsed;nap.elapsed=0;nap.lid=drowsy;nap.y=owl.y;nap.tilt=owl.rotation;nap.wing=owl.wing;reading=false;hideIceHint()}
    return true;
 }
 function tapRing(t,around=false){
    const wave=.5+.5*sin(t*.12);
    ctx.beginPath();ctx.arc(0,0,around?22+2*wave:8+5*wave,0,2*PI);
    if(around){
       // Контур сна в палитре орхидеи. Маленькая цель во льду остаётся голубой.
       ctx.strokeStyle='#531545d9';ctx.lineWidth=4;ctx.stroke();
       ctx.shadowColor='#FF48BC';ctx.shadowBlur=6;
       ctx.strokeStyle='#FF79CF';ctx.lineWidth=2.3;ctx.stroke();
    }else{
       ctx.strokeStyle='#164379B0';ctx.lineWidth=4;ctx.stroke();
       ctx.strokeStyle='#E5FFFF';ctx.lineWidth=2;ctx.stroke();
    }
 }
 function perched(){
    if(!nap)return 0;
    if(nap.step==='land')return smoothNap((nap.elapsed/nap.duration-.88)/.12);
    if(nap.step==='rise')return 1-smoothNap(nap.elapsed/10);
    return 1+.04*sin(nap.elapsed*.074)-.16*nap.eye;
 }
 // Центр ряда на девять единиц ниже опоры совы или нижнего угла ледяной глыбы.
 function tapDots(count,lit,edge,sleep,partial){
    const y=edge+9;
    for(let i=0;i<count;i++){
       const x=8*(i-(count-1)/2);
       const bright=sleep?'#FFF0FF':'#F0FFFF';
       const dim=sleep?'#432454':'#173966';
       const fading=sleep&&i===lit-1&&partial<1;
       ctx.beginPath();ctx.arc(x,y,2.65,0,2*PI);
       ctx.fillStyle=i<lit&&!fading?bright:dim;ctx.fill();
       ctx.strokeStyle=sleep?'#F9AEF5':'#9EDFFF';ctx.lineWidth=.9;ctx.stroke();
       if((fading||!sleep&&i===lit)&&partial>0){
          ctx.beginPath();ctx.moveTo(x,y);ctx.arc(x,y,2.65,-PI/2,-PI/2+partial*2*PI);
          ctx.fillStyle=bright;ctx.fill();
       }
    }
 }
 function sleepMarks(){
    if(!nap&&!preview){
       ctx.save();ctx.translate(owl.x-2,owl.y);
       ctx.globalAlpha*=warded()?smoothNap((pulse-8)/18):smoothNap(age()*9);
       tapDots(wardGoal,taps,26,true,1);
       ctx.restore();
    }
    if(!nap||nap.step==='land')return;
    const rising=nap.step==='rise';
    // Точки остаются на опоре. На пятом тапе виден полностью заполненный ряд.
    ctx.save();
    ctx.translate(owl.x,nap.p.top+nap.p.gap-currentDifficultySqueeze-currentCompressionFactor*compressionMaxForLevel());
    ctx.globalAlpha=rising?1-smoothNap((nap.elapsed-5)/10):smoothNap(nap.elapsed/9);
    tapDots(wakeGoal,nap.count,0,true,rising?1:smoothNap(nap.wait/12));
    ctx.restore();
    const appear=rising?1-smoothNap(nap.elapsed/9):smoothNap(nap.elapsed/8);
    if(rising && !appear)return;
    ctx.save();ctx.translate(owl.x,owl.y);
    if(!rising){nap.center=ctx.getTransform();placeIceHint(nap.center)}
    const time=rising?(nap.wakeTime||0)+nap.elapsed:nap.elapsed;
    ctx.textAlign='center';ctx.textBaseline='middle';
    for(let i=0;i<3;i++){
       const u=(time/102+i/3)%1;
       ctx.font='900 '+(10+6*u)+'px Onest,sans-serif';
       ctx.globalAlpha=appear*sin(PI*u)*(1-nap.eye);ctx.fillStyle='#ffe2ff';
       ctx.fillText('Z',21+25*u+3*sin(6*u),-10-25*u);
    }
    ctx.translate(-2,1);
    ctx.globalAlpha=appear*(.79-.19*sin(time*.12))*(1-smoothNap(nap.eye*4));
    tapRing(time,true);
    ctx.restore();
 }

 const visible=()=>preview?id:gameActive && !tutorialSession && effectMap[id]===route.current?id:0;
 const active=()=>fading?0:visible();
 const sway=()=>visible()===6 ? (1-perched())*sleepiness()*(.13+.035*sin(age()*3)) : visible()===5 ? .095*skVisionScale()*sin(age()*3.7)*Math.min(1,age()*2,left/30)*opacity():0;
 // Та же огибающая, что у волн мухомора. Иллюзии остаются только в рисунке.
 const pickupVision=()=>visible()===4?opacity()*skVisionScale()*Math.min(1,age()*1.7,left/42):0;
 const locked=()=>active()===2;
 let fleeing=[],escapeFrame=0;
 function reset(){
    nap=source=null;quiet=fatigue=resume=pickupDt=0;drowsy=awake=0;fading=0;fleeing.length=escapeFrame=0;
    idle=refill=iceClock=0;
    iceMatrix=null;chips.length=0;reading=false;
    hideIceHint();clearHeartbeat();
    left=id=total=taps=stings=kick=burst=pulse=0;
 }
 function sound(sequence){
    const c=AudioFX.ctx;
    if(!c||c.state!=='running'||!AudioFX.sfxGain||AudioFX.isSfxMuted)return;
    sequence.forEach((f,j)=>{
       const osc=c.createOscillator(),gain=c.createGain(),now=c.currentTime+j*.067;
       osc.type=id===3?'triangle':'sine';
       osc.frequency.setValueAtTime(f,now);
       osc.frequency.exponentialRampToValueAtTime(f*(id===5?.72:1.13),now+.12);
       gain.gain.setValueAtTime(.0001,now);
       gain.gain.exponentialRampToValueAtTime(.065,now+.012);
       gain.gain.exponentialRampToValueAtTime(.0001,now+.18);
       osc.connect(gain);gain.connect(AudioFX.sfxGain);osc.start(now);osc.stop(now+.19);
    });
 }
 // Фиксируем сложность на момент касания улья. Одна очередь задаёт и полёт пчёл, и толчки.
 let swarmSize=6,stingForce=1.52,bites=0,orbitShield=0;
 const attacks=[];
 function beeAngle(i,t){return t*(2.8+.15*i)+i*2*PI/swarmSize+.21*sin(i+t*2)}
 function planSwarm(level=getDifficultyIndex(),size){
    level=flightIntensity(level);
    const count=5+Math.round(level);
    swarmSize=size ?? (6+Math.floor(level/2)); // В предпросмотре нет конкретного улья.
    stingForce=(1.52+.09*level)*1.12;
    bites=0;
    orbitShield=shieldTime>0?1:0;
    const start=.17-.016*level;
    attacks.length=0;
    for(let n=0;n<count;n++){
       const at=total*(start+n*(1-2*start)/(count-1));
       const last=attacks[n-1],prev=attacks[n-2];
       const dir=prev&&prev.dir===last.dir?-last.dir:rng()<.5?1:-1;
       // Выбираем свободную пчелу со стороны укуса, чтобы она не пролетала сквозь сову.
       let bee=0,best=-Infinity;
       for(let i=0;i<swarmSize;i++){
          if(i===last?.bee)continue;
          const score=-dir*sin(beeAngle(i,at/60))+rng()*.24;
          if(score>best){best=score;bee=i}
       }
       attacks.push({at,dir,bee,x:(rng()-.5)*16});
    }
 }
 function prepare(effect,level,size){
    reset();id=effect;clean=true;
    total=left=ADMIN_CFG.freezeSec*60*(1-PF_SHORTER[skSpecial(id)]/100);
    if(id===3)planSwarm(level,size);
    illusion=Math.floor(rng()*3);
    if(id===2)taps=master()?3:5;
 }
 function advanceSwarm(elapsedBefore,dt){
    if(id!==3)return;
    // После исчезновения щита рой плавно сужает круг, без скачка к сове.
    orbitShield=shieldTime>0?1:Math.max(0,orbitShield-dt/14);
    while(stings<attacks.length && total-left>=attacks[stings].at){
       sting(elapsedBefore);
       if(!preview && !gameActive)return;
       const bite=attacks[stings-1];
       if(!preview&&!bite.passed){routeScore.accent(AudioFX,id,bite.blocked,bites);Haptics.flap()}
    }
 }
 function sting(elapsedBefore){
    const bite=attacks[stings++];
    pulse=17;
    // Таймер щита уменьшается после tick. На самой границе защита уже закончилась.
    bite.blocked=shieldTime>Math.max(0,bite.at-elapsedBefore);
    if(bite.blocked){
       const angle=-bite.dir*(PI/2-bite.x*.038)-(owl.lean||0);
       shieldDentAng=angle;
       shieldDent=Math.max(shieldDent,.25);
       shieldWob=Math.max(shieldWob,.62);
       shieldTouch(angle,.97);
       return;
    }
    // При защищённом возврате после вопроса рой продолжает кружить.
    // Пропущенный укус не толкает сову, не копится и не тратит щит.
    if(!preview&&window.FlightQuiz?.guarded){
       bite.passed=true;
       pulse=0;
       return;
    }
    bites++;
    if(preview)return;
    owl.vy+=bite.dir*stingForce;
    // Только реальные укусы текущего роя. Остаток не переносится на следующий улей.
    if(bites%5===0&&!master()){
       if(lives<=.5){handleRunFailure('Сову настиг пчелиный рой');return}
       lives-=.5;cityMarkDamage();
       spawnFlyingArrivalFX(owl.x,owl.y,'heart',HALF_HEART_LOSS,'#ff667a','fa-heart-crack',null,names[3]);
       updateLivesHUD();triggerTopHUDPop('heart');StorageManager.save();
    }
 }
 // Отдельные часы предпросмотра, без физики, звука, наград и списания сердец.
 function show(effect,dt,tap=false,level){
    if(effect!==id||(!left&&effect))prepare(effect,level);
    if(!id)return;
    if(id===2){
       advanceIce(dt);
       if(tap&&taps)strike(0,0);
       if(!taps && (idle+=dt)>48)reset();
       return;
    }
    left=Math.max(0,left-dt);
    pulse=Math.max(0,pulse-dt);
    if(id===1)kick=tap?15:Math.max(0,kick-dt);
    advanceSwarm(total-left-dt,dt);
 }
 let hiveOrigin=null;
 function start(origin=null,item=null){
    const map=route.current;
    if(map===4&&shazamBusy())return;
    const effect=map===3&&!origin?4:map===4?6:map;
    prepare(effect,undefined,origin?.swarm);
    hiveOrigin=id===3?origin:null;
    if(id===6&&!preview)source=(item && pipes.find(p=>p.pickup===item)) || pipes.find(p=>Math.abs(p.x+p.width/2-owl.x)<65);
    if(id===2){
       reading=!preview && !pfGet()?.hazardsSeen?.iceBlock;
       owl.vy=0;AudioFX.playFreeze();Haptics.hit();
    }else routeScore.cue(AudioFX,id);
    if(id===5)sound([784,622,880,523]);
    Haptics.powerup();updateBuffHUD();
 }
 function finish(){
    if(!preview&&id===4)FlightRing.add('effect',4);
    if(id!==2)routeScore.cue(AudioFX,id,true);
    if(clean)FlightScore.event('cool');
    reset();updateBuffHUD();
 }
 // В плену мир не движется. Отдельные часы льда идут только при активном полёте.
 const chips=[];
 let idle=0,refill=0,iceClock=0,iceMatrix=null;
 const warnAt=90,hurtAt=150;
 let reading=false,heart=null;
 const hint=preview?null:document.getElementById('iceHint');
 function hideIceHint(){
    if(!hint || hint.hidden)return;
    hint.hidden=true;
    hint.firstElementChild.classList.remove('v');
 }
 function dismissHint(key){
    if(!reading)return;
    reading=false;hideIceHint();
    const profile=pfGet();
    if(profile){
       profile.hazardsSeen={...profile.hazardsSeen,[key]:true};
       pfStore(PF_KEY,profile);
    }
 }
 function placeIceHint(m){
    if(!reading || flightHeld)return;
    const body=hint.firstElementChild;
    if(hint.hidden){
       body.querySelector('span').textContent=formatOwlSpeech(nap?'Я на минутку прикрою глаза… Если захочешь меня разбудить, тапай по мне.':'Помоги мне! Быстро жми на лёд, чтобы разбить глыбу!');
       hint.hidden=false;
       fitFlightSpeech(body,Math.min(222,container.clientWidth*.86));
       body.classList.add('v');
    }
    const scale=container.clientWidth/canvas.width;
    const x=m.e*scale,y=m.f*container.clientHeight/canvas.height,r=Math.hypot(m.a,m.b)*scale;
    const left=Math.max(8,Math.min(x-25,container.clientWidth-8-body.offsetWidth));
    const above=y-(nap?44:32)*r-16;
    const token=nap?.p.pickup;
    const below=above-body.offsetHeight<104 || !!(token && !token.collected && !token.missed &&
        y+44*r+16+body.offsetHeight<container.clientHeight-149);
    hint.classList.toggle('below',below);
    hint.style.left=left+'px';
    hint.style.top=(below?y+44*r+16+body.offsetHeight:above)+'px';
    body.style.setProperty('--tx',(x-left)+'px');
 }
 function clearHeartbeat(){
    if(!heart)return;
    heart.style.scale=heart.style.filter='';
    heart=null;
 }
 function heartbeat(prev){
    const t=idle-warnAt;
    if(t<0)return;
    const slot=document.getElementById('livesContainer').children[Math.ceil(lives)-1];
    if(slot!==heart){clearHeartbeat();heart=slot}
    if(prev<warnAt)Haptics.vibrate([28,95,36]);
    const beat=warnAt+Math.floor(t/30)*30+(t%30>=11?11:0);
    if(prev<beat)AudioFX.playIceHeartbeat();
    if(heart){
       const phase=Math.min(1,(idle-beat)/10);
       const pulse=phase<.26?smoothNap(phase/.26):smoothNap((1-phase)/.74);
       heart.style.scale=1+.23*pulse;
       heart.style.filter='drop-shadow(0 0 '+(2+3.5*pulse)+'px #ff143c) brightness('+(1+.24*pulse)+')';
    }
 }
 function loseHalf(reason,name,pair){
    AudioFX.playHit();Haptics.hit();
    if(lives<=.5){handleRunFailure(reason);return false}
    cityMarkDamage();lives-=.5;
    updateLivesHUD();triggerTopHUDPop('heart');StorageManager.save();
    spawnFlyingArrivalFX(owl.x,owl.y,'heart',HALF_HEART_LOSS,'#ff667a','fa-heart-crack',pair,name);
    return true;
 }
 function northHit(kind){
    const pair=[];
    if(kind==='ice'){
       start();spawnFlyingArrivalFX(owl.x,owl.y,'other','Вы стали глыбой','#9DE5FF','fa-cube');
    }
    else if(kind==='snow' && loseHalf('В сову попал снежок','Снежок',pair)){
       invulnerableTime=70;
       applyFreeze(300*skDur('cold'));
       spawnFlyingArrivalFX(owl.x,owl.y,'other','Вы замёрзли','#9DE5FF','fa-snowflake',pair);
       updateBuffHUD();
    }
 }
 function advanceIce(dt){
    iceClock+=dt;
    while(chips.length && iceClock-chips[0].born>22)chips.shift();
 }
 function refreeze(dt){
    if(!locked())return;
    advanceIce(dt);
    if(reading)return;
    const prev=idle;idle+=dt;
    if(idle>=hurtAt){
       idle=0;clearHeartbeat();
       loseHalf('Сова замёрзла в ледяной глыбе','Ледяной плен');
       return;
    }
    heartbeat(prev);
    const limit=master()?3:5;
    if(taps>=limit)return;
    refill+=Math.max(0,idle-Math.max(prev,27))/30;
    if(refill>=1-1e-8){
       taps++;refill=taps===limit?0:Math.max(0,refill-1);
       updateBuffHUD();
    }
 }
 function strike(x,y){
    taps--;idle=refill=0;
    for(let i=0;i<6;i++){
       const a=i*PI/3+rng()*.6,v=1.2+1.6*rng();
       chips.push({born:iceClock,x,y,vx:v*cos(a),vy:v*sin(a)-1,a});
    }
 }
 function chip(e){
    if(!locked())return false;
    // Одиночный пробел или стрелка вверх бьёт по центру. Указатель должен попасть в лёд.
    let p={x:0,y:0};
    if(!e?.keyboard){
       if(!iceMatrix || !Number.isFinite(e?.clientX)||!Number.isFinite(e?.clientY))return true;
       const rect=canvas.getBoundingClientRect();
       p=iceMatrix.transformPoint({x:(e.clientX-rect.left)*canvas.width/rect.width,
                                   y:(e.clientY-rect.top)*canvas.height/rect.height});
       ctx.save();ctx.resetTransform();
       const hit=ctx.isPointInPath(ice[0],p.x,p.y);
       ctx.restore();
       if(!hit)return true;
    }
    dismissHint('iceBlock');
    clearHeartbeat();
    Haptics.flap();AudioFX.playIceChip();strike(p.x,p.y);
    if(!taps){
       if(!preview)medals.add(11);
       spawnIceBurst('thaw');AudioFX.playFreezeEnd();
       finish();
    }else{
       updateBuffHUD();
    }
    return true;
 }
 function buff(){
    if(!active() || id===2)return null;
    const a=routeFood.get(id===3?'honey':'icecream',effectMap[id]);
    if(id===5)return {key:'special',left,text:'Мираж: '+Math.ceil(left/60)+'с',color:'#FFC675',svgIcon:'<svg width="16" height="14" viewBox="0 0 24 20"><path fill="#FFE5AA" d="M1 17L9 3L17 17ZM15 9L18 5L24 17H20Z"/><path fill="#D88A48" d="M9 3L7 17H17ZM18 5L17 12L20 17H24Z"/></svg>'};
    const napText=preview||nap?names[id]:warded()?'Сон прошёл!':'Быстро тапай!';
    return {key:'special'+id,left,text:id===6?napText:names[id]+': '+Math.ceil(left/60)+'с',color:a.color,svgIcon:routeFood.svg(a.faClass,15)};
 }
 function flap(previous=owl.vy){
    const k=active();
    if(k===1){
       // Новый тап заменяет незавершённый дополнительный взмах.
       const chance=1.1*(.24+.065*flightIntensity())*(master()?.6:1);
       kick=rng()<chance?10+Math.floor(rng()*7):0;
    }
    if(k===6){
       if(!preview&&!nap&&awake<18&&taps<wardGoal&&++taps===wardGoal){
          pulse=42;updateBuffHUD();wakeFlap(true);return;
       }
       if(warded()){wakeFlap(false);return}
       const effort=(master()?.63:.53)*(1-.81*fatigue);
       owl.vy=previous+(owl.vy-previous)*effort;
       awake=18;quiet=0;
    }
    if(k===4)owl.vy*=1+(skVision()===PF_SK_MAX?.22:.35*skVisionScale())*sin(age()*3.05);
 }
 function tick(dt){
    if(fleeing.length){
       escapeFrame+=dt;
       if(escapeFrame>=192)fleeing.length=0;
       else for(let j=fleeing.length-1;j>=0;j--)if(followBee(fleeing[j],dt))fleeing.splice(j,1);
    }
    if(fading){
       total+=dt;fading=Math.max(0,fading-dt);
       if(!fading)reset();
       return;
    }
    if(!id||!active()||locked())return;
    const elapsed=total-left,before=elapsed/60;
    left=Math.max(0,left-dt);pulse=Math.max(0,pulse-dt);burst=Math.max(0,burst-dt);
    if(id===6&&!preview&&source&&left<24){total+=24-left;left=24}
    if(id===4 && left>54 && Math.floor(age()/2.25)>Math.floor(before/2.25))routeScore.accent(AudioFX,id);
    if(kick>0 && (kick-=dt)<=0){
       let ceiling=0;
       const squeeze=currentDifficultySqueeze+currentCompressionFactor*compressionMaxForLevel();
       for(const p of pipes)if(p.x<owl.x+100 && p.x+p.width>owl.x-owl.radius)ceiling=Math.max(ceiling,p.top+squeeze);
       const free=owl.y-owl.radius-ceiling-12;
       const safe=Math.sqrt(2*owl.gravity*Math.max(0,free));
       // Не увеличиваем подъём выше безопасной баллистической дуги.
       const vy=Math.min(owl.vy,0);
       if(safe>-.99*vy+.25){
          owl.vy=Math.max(-safe,vy+owl.jump*.4);owl.wing=1;burst=10;sound([940]);
       }
    }
    if(warded()){
       drowsy*=Math.exp(-dt/4);
       if(!pulse)finish();
       return;
    }
    if(id===6){
       quiet+=dt;
       awake=Math.max(0,awake-dt);
       const lid=.48*fatigue+(awake?0:.49*smoothNap((quiet-5)/28));
       drowsy+=(lid-drowsy)*(1-Math.exp(-dt/4));
    }
    advanceSwarm(elapsed,dt);
    if(id && !left)finish();
 }
 // Оцениваем именно следующий предмет: две половинки еды дают порцию.
 function warningStage(type){
    if(tutorialSession || shazamBusy())return 0;
    if((route.current===2 || active()===3) && type==='icecream')return 0;
    let count,limit,portion=1;
    if(type==='icecream'){
       count=iceCreamCount;limit=(route.current===3?3:FREEZE_TRIGGER)+skTreatLimit();
    }else if(type==='oasisWine')return 3;
    else if(type==='drink'||type==='mocktail'||type==='egyptBeer'){
       if(!routeFood.intoxicating(type))return 0;
       count=drinkCount;limit=DRUNK_TRIGGER+skTrig('drunk');
    }else{
       portion=CATEGORIES[type]?.portion;
       if(!portion)return 0;
       count=foodPortions;limit=OVEREAT_TRIGGER+skTrig('food');
    }
    if(count+portion>=limit)return 3;
    return count>=(limit-portion)/2?2:1;
 }
 function danger(type){return warningStage(type)===3}
 function warning(color,phase,type){
    const n=warningStage(type);
    if(!n)return;
    const t=frame*.048+phase;
    ctx.save();ctx.shadowBlur=0;ctx.lineWidth=1.6;ctx.strokeStyle=color;ctx.lineCap='round';
    ctx.globalAlpha*=n===3?.62+.26*sin(t*2):n===2?.55:.39;
    for(let i=0;i<n;i++){
       const a=t+i*PI*2/n;
       ctx.beginPath();ctx.arc(0,0,30+sin(t*2),a,a+.9);ctx.stroke();
    }
    ctx.restore();
 }
 function drawBee(x,y,k,flip,t=age()){
    ctx.save();ctx.translate(x,y);ctx.scale(k*flip,k);
    function oval(x,y,w,h,c,r=0){
       ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,w,h,r,0,2*PI);ctx.fill();
    }
    const f=datePalmMotion.matches?0:sin(t*36+flip*1.7)*.54;
    ctx.rotate(.09*sin(t*9+flip));
    oval(-3,-5+.6*f,2.25,4.2,'#A7DCF4',-.76+f);oval(1,-5-.6*f,2.4,4.2,'#EEFAFF',.51-f);
    ctx.strokeStyle='#25132F';ctx.lineWidth=1.1;ctx.beginPath();
    ctx.moveTo(-2,3);ctx.lineTo(-4,5.8-f);ctx.moveTo(2,3);ctx.lineTo(3.2,5.6+f);
    ctx.moveTo(4,-3);ctx.quadraticCurveTo(4,-6,6,-6.8);ctx.stroke();
    oval(0,0,7,5.2,'#241228');oval(0,0,6,4.2,'#FFB527');oval(-3,0,1.3,4,'#391837');
    oval(1,0,1.1,4.2,'#391837');oval(4,-1,1.18,1.38,'#241228');oval(4.25,-1.45,.46,.51,'#fff');ctx.restore();
 }
 const facets=['M-27 -17L-8 -32L19 -27L30 -8L24 21L6 31L-23 23L-31 6Z',
 'M-27 -17L-8 -32L-12 -20L-31 6ZM-23 23L6 31L24 21L-10 21Z',
 'M-8 -32L19 -27L30 -8L10 -19L-12 -20ZM30 -8L24 21L14 12Z',
 'M-27 -17L-12 -20L-22 -8L-26 7L-31 6Z'];
 const cracks=['M-22 23L-12 11L-12 5L-3 -1M-12 11L-3 15','M-8 -32L-1 -22L-4 -14L-3 -1M-4 -14L-16 -15','M24 21L18 8L6 5L-3 -1M18 8L26 4','M18 -26L11 -17L18 -12L-3 -1M-31 6L-19 0L-3 -1'].map(d=>new Path2D(d));
 const ice=facets.map(d=>new Path2D(d));
 function block(){
    if(!preview){
       const m=ctx.getTransform();
       iceMatrix=m.inverse();placeIceHint(m);
    }

    const accent='#B9F4FF';
    ctx.lineJoin='round';
    for(let j=0;j<ice.length;j++){
       ctx.fillStyle=['#7FCFFF58','#AAECFFAB','#E4FBFF99','#FFFFFFCC'][j];ctx.fill(ice[j]);
    }
    ctx.strokeStyle=accent;ctx.lineWidth=1.7;ctx.stroke(ice[0]);
    const n=Math.min(cracks.length,master()?(3-taps)*2:5-taps);
    for(let j=0;j<n;j++){
       ctx.globalAlpha=(j>=n-(master()?2:1))?1-refill:1;
       ctx.lineWidth=2.6;ctx.strokeStyle='#204578';ctx.stroke(cracks[j]);
       ctx.lineWidth=1.1;ctx.strokeStyle='#F0FFFF';ctx.stroke(cracks[j]);
    }
    ctx.globalAlpha=1;
    if(taps){
       // Центр между крайними вершинами глыбы.
       ctx.save();ctx.translate(-.5,-.5);
       tapRing(iceClock);
       ctx.restore();
    }
    for(const c of chips){
       const t=iceClock-c.born;
       ctx.save();ctx.translate(c.x+t*c.vx,c.y+t*c.vy+.07*t*t);ctx.rotate(c.a+.18*t);
       ctx.globalAlpha=Math.max(0,1-t/22);
       ctx.beginPath();ctx.moveTo(-2,-3);ctx.lineTo(3,-1);ctx.lineTo(-1,4);ctx.closePath();
       ctx.fillStyle='#A2ECFF';ctx.fill();ctx.strokeStyle='#F4FFFF';ctx.lineWidth=.85;ctx.stroke();ctx.restore();
    }
    tapDots(master()?3:5,taps,31,false,refill);
 }
 // Игровой мир уже отрисован. Один снимок кадра, без чтения пикселей с GPU.
 let scene,ghost,visionFrame;
 function waves(canvas=ctx.canvas,worldWidth=width,output=ctx){
    if(visible()!==4)return;
    const t=age(),power=opacity()*Math.min(1,t*1.7,left/42)*skVisionScale();
    if(!power)return;
    const low=gfxQuality==='low';
    const rain=stormIntensity>.1;
    // Смешиваем слои один раз в размере эффекта, независимо от плотности дисплея.
    const limit=low?480:rain?560:gfxQuality==='high'?880:680;
    const scale=Math.min(1,limit/Math.max(canvas.width,canvas.height));
    const W=Math.round(canvas.width*scale),H=Math.round(canvas.height*scale);
    if(!scene){scene=document.createElement('canvas');ghost=document.createElement('canvas');visionFrame=document.createElement('canvas')}
    if(scene.width!==W||scene.height!==H){
       scene.width=visionFrame.width=W;scene.height=visionFrame.height=H;
       ghost.width=Math.ceil(W/2);ghost.height=Math.ceil(H/2);
    }
    const layer=visionFrame.getContext('2d');
    const g=scene.getContext('2d'),d=ghost.getContext('2d');
    g.drawImage(canvas,0,0,W,H);
    const hue=(t*67+illusion*78)%360;
    const wave=sin(t*3.05);
    layer.save();
    const row=Math.max(2,Math.ceil(H/(low?90:rain?120:180)));
    // Смещение по горизонтали не меняет высоту реального проёма.
    const px=W/worldWidth,amp=px*power*(9+3*wave),pad=amp*1.48;
    for(let y=0;y<H;y+=row){
       const v=y/H,hh=Math.min(row,H-y);
       const dx=amp*(sin(v*15+t*3.05)+.37*sin(v*26-t*2.7));
       layer.drawImage(scene,0,y,W,hh,dx-pad,y,W+2*pad,hh);
    }
    const a=layer.createLinearGradient(0,0,W*.35,H);
    for(let j=0;j<=6;j++)a.addColorStop(j/6,'hsl('+((hue+80*j)%360)+',100%,55%)');
    layer.globalCompositeOperation='color';layer.globalAlpha=.64*power;layer.fillStyle=a;layer.fillRect(0,0,W,H);
    layer.globalCompositeOperation='screen';
    for(let k of [-1,1]){
       if(rain && low && k===1)break;
       d.globalCompositeOperation='copy';d.drawImage(scene,0,0,ghost.width,ghost.height);
       d.globalCompositeOperation='multiply';
       d.fillStyle='hsl('+((hue+(k===1?184:0))%360)+',100%,55%)';d.fillRect(0,0,ghost.width,ghost.height);
       layer.globalAlpha=.56*power;
       const dx=k*px*power*(9+5*sin(t*3.7)),dy=px*power*(k*5*cos(t*3.05)+2);
       layer.drawImage(ghost,dx-pad,dy-9*px,W+2*pad,H+18*px);
    }
    layer.restore();
    // Лёгкое покачивание только пейзажа и полёта. Угол и запас по краям
    // плавно уходят в ноль. С опьянением два наклона не складываются.
    const roll=.012*sin(t*2.1)*power*(1-currentDrunkFactor);
    const zoom=1+.012*power*(1-currentDrunkFactor)*Math.max(H/W,W/H);
    output.save();output.resetTransform();
    g.save();
    g.translate(W/2,H/2);g.rotate(roll);g.scale(zoom,zoom);
    g.drawImage(visionFrame,-W/2,-H/2);g.restore();
    output.drawImage(scene,0,0,output.canvas.width,output.canvas.height);
    output.restore();
 }
 function spiral(x,y){
    if(visible()!==4 && visible()!==5)return;
    ctx.save();ctx.globalAlpha*=opacity()*Math.min(1,left/24);ctx.translate(x,y);ctx.rotate(age()*5.6);
    ctx.fillStyle=id===5?'#FFDF91':'#FFF6D6';ctx.beginPath();ctx.arc(0,0,6.65,0,2*PI);ctx.fill();
    ctx.strokeStyle='#250638';ctx.lineWidth=1.48;ctx.lineCap='round';ctx.beginPath();
    for(let i=0;i<82;i++)ctx.lineTo(.074*i*cos(.16*i),.074*i*sin(.16*i));
    ctx.stroke();ctx.restore();
 }
 // Зарядка сразу снимает урон. Уходящие пчёлы продолжают погоню из текущих поз.
 function cancelForShazam(){
    if(!id||fading)return;
    if(id===6){reset();return}
    if(id===1||id===4||id===5){fading=24;return}
    const bees=[];
    if(active()===3){
       if(!preview)medals.add(36);
       swarm(bees);
       // Соседи сверху и снизу обгоняют друг друга по своей стороне.
       const order=lanes.slice(0,bees.length).map((_,i)=>i).sort((a,b)=>lanes[a][1]-lanes[b][1]);
       bees.slice().sort((a,b)=>a.y-b.y).forEach((b,j)=>{
          b.lane=order[j%order.length];
          b.duration=lanes[b.lane][3];
       });
    }
    reset();
    fleeing=bees;
 }
 // Следуем за совой с инерцией. Только координаты рисунка, столкновения уже отключены.
 function followBee(b,dt){
    const tau=9+((b.j||0)%5)*1.25;
    b.trackY??=b.y;
    b.trackY+=(owl.y-b.trackY)*(1-Math.exp(-dt/tau));
    // При ШАЗАМе завершаем только декоративную погоню до следующего ствола.
    // Ориентир — его ближний край. Разлёт не откатывается, если меняется скорость.
    const finish=owl.radius+10;
    for(const p of pipes){
       if(p.x<=owl.x||p.life?.awake)continue;
       const lead=105+7*((b.j||0)%5);
       b.exit=Math.max(b.exit||0,phaseIn(finish+lead-(p.x-owl.x),0,lead));
    }
    return b.exit>=1;
 }
 function pursuer(x,y,j,size=.91,t=0,alpha=1,face=1){
    const lane=j%lanes.length;
    return {x,y,j,size,t,alpha,face,lane,trackY:owl.y,age:0,duration:lanes[lane][3]};
 }
 // Отступ, высота, начало отставания и длительность погони в тактах.
 // Пчела в центре сначала сдаёт позиции, затем рывком догоняет передних.
 const lanes=[[48,-1,96,189],[47,-23,41,134],[61,22,57,152],[48,48,38,141],
              [75,-33,45,129],[54,-54,79,172],[77,42,47,158],[35,18,65,161]];
 function phaseIn(t,at,len){
    const u=Math.max(0,Math.min(1,(t-at)/len));
    return u*u*(3-2*u);
 }
 function chaseBee(b,elapsed=b.age){
    const i=b.j||0,life=b.duration>=120?b.duration:138;
    if(elapsed>=life)return;
    const lane=b.lane??(i%lanes.length),[back,lift,drift]=lanes[lane];
    const phase=i*2.39,t=elapsed/60,beat=datePalmMotion.matches?0:1;
    const u=Math.min(1,elapsed/(22+(i*7)%17)),join=u*u*(3-2*u);
    const chase=Math.max(b.exit||0,(elapsed-drift)/(life-drift));
    const extra=(owl.x+width*.26)*chase*chase;
    let push=6*sin(t*7+phase)+2.6*sin(t*11+phase*.47);
    let wave=5*sin(phase+t*7.6);
    if(lane===0){
       const lag=phaseIn(elapsed,16,28),dash=phaseIn(elapsed,49,32),ease=phaseIn(elapsed,83,27);
       push=-36*lag+55*dash-16*ease+2*sin(phase+t*9);
       wave+=6*lag-11*dash;
    }else if(lane===5){
       push+=-16*phaseIn(elapsed,26,26)+32*phaseIn(elapsed,62,29);
       wave+=10*phaseIn(elapsed,74,25);
    }
    const dx=back+extra-beat*push;
    const arch=lift+beat*wave;
    const x=b.x+(owl.x-dx-b.x)*join;
    const y=b.y+((b.trackY??owl.y)+arch-b.y)*join+lift*.58*sin(PI*join);
    const k=(b.size||.9)*(1-.18*chase),alpha=b.alpha??1;
    ctx.save();ctx.globalAlpha*=alpha+(1-alpha)*join;
    drawBee(x,y,k,u<.23?b.face||1:1,(b.t||phase)+t*1.36);
    ctx.restore();
 }
 function drawEscape(){
    for(const b of fleeing)chaseBee(b,escapeFrame);
 }
 function swarm(escape){
    const t=age(),elapsed=total-left;
    const spread=1+Math.max(0,1-t*2,left<40?1-left/40:0)*2;
    const alpha=Math.min(1,hiveOrigin?1:t*3,left/24);
    if(!escape)ctx.globalAlpha*=alpha;
    const scale=owlBodyScale(),shield=shieldTime>0?owlShieldRadius()*scale:0;
    const previous=attacks[stings-1],next=attacks[stings];
    // На обычной молнии скорость плавно растёт до ×1,3. В первый рывок
    // рой растягивается за совой и снова смыкается к следующему укусу.
    let draft=0;
    if(!preview&&gameSpeedFactor>1&&!shazamBusy()&&speedBoostTime>0){
       const sprint=Math.min(elapsed,Math.max(0,ADMIN_CFG.speedSec*60-speedBoostTime));
       const start=Math.min(1,sprint/34),end=Math.min(1,Math.max(0,(sprint-35)/64));
       const wave=start*start*(3-2*start)*(1-end*end*(3-2*end));
       draft=Math.min(1,(gameSpeedFactor-1)/.15)*Math.min(1,speedBoostTime/28)*
          (.14+.86*wave)*(datePalmMotion.matches?.45:1);
    }
    for(let i=0;i<swarmSize;i++){
       const base=beeAngle(i,t),r=(35+8*sin(i+6*t))*spread;
       const wake=draft*(.9+.1*sin(i*2.7+t*6));
       const a=base+1.14*wake*sin(base),tail=wake*Math.max(0,-cos(a));
       const bite=next?.bee===i?next:previous?.bee===i?previous:null;
       let x=cos(a)*(r+23*tail),y=sin(a)*r,attack=0;
       if(orbitShield){
          // Вокруг щита рой летит по внешней орбите. Сближение и отскок идут по радиусу.
          const edge=shield||27.5*scale,orbit=edge+(16+6*sin(i+6*t))*spread+19*tail;
          let radius=orbit,angle=a;
          if(bite && (shield||bite.blocked)){
             const d=elapsed-bite.at;
             const k=Math.max(0,1-Math.abs(d)/(d<0?17:20));
             attack=k*k*(3-2*k);
             const da=-bite.dir*(PI/2-bite.x*.038)-a;
             angle+=Math.atan2(sin(da),cos(da))*attack;
             const contact=edge+5-(d>=0&&bite.blocked?shield*shieldDent*.5:0);
             radius+=(contact-orbit)*attack;
             if(d>0&&d<20)radius+=16*sin(PI*d/20)*(1-d/20);
          }
          x+=(OWL_CX*scale+cos(angle)*radius-x)*orbitShield;
          y+=(OWL_CY*scale+sin(angle)*radius-y)*orbitShield;
       }
       if(!shield && bite && !bite.blocked){
          const d=elapsed-bite.at;
          const passing=bite.passed||(!preview&&d<0&&window.FlightQuiz?.protection>-d);
          const k=Math.max(0,1-Math.abs(d)/(d<0?17:13))*(passing?.32:1);
          attack=k*k*(3-2*k);
          x+=(bite.x-x)*attack;
          y+=(-bite.dir*(bite.dir>0?16:21)-y)*attack;
       }
       if(hiveOrigin){
          const u=Math.min(1,t/(.38+i*.024)),v=u*u*(3-2*u);
          x=x*v+(hiveOrigin.x-owl.x)*(1-v);
          y=y*v+(hiveOrigin.y-owl.y)*(1-v)+sin(PI*u)*sin(i*4)*25;
       }
       const size=.76+.12*sin(base)+attack*.16,face=x>0?-1:1;
       if(escape)escape.push(pursuer(owl.x+x,owl.y+y,i,size,t+i*.29,alpha,face));
       else drawBee(x,y,size,face,t+i*.29);
    }
    if(escape)return;
    if(pulse>0 && previous && !previous.blocked){
       ctx.save();ctx.translate(previous.x,previous.dir>0?-17:21);
       ctx.globalAlpha*=pulse/17;
       ctx.strokeStyle='#FFE474';ctx.lineWidth=1.6;
       for(let j=0;j<7;j++){
          const a=j*PI*2/7,r=4+(17-pulse)*.6;
          ctx.beginPath();ctx.moveTo(cos(a)*r,sin(a)*r);ctx.lineTo(cos(a)*(r+5),sin(a)*(r+5));ctx.stroke();
       }
       ctx.restore();
    }
 }
 function sparks(){
    const t=age();
    ctx.strokeStyle=kick>0?'#DCFFFF':'#48EAFF';
    ctx.shadowColor='#12CFFF';ctx.shadowBlur=6;ctx.lineWidth=kick>0?2:1.15;
    for(let j=0;j<3;j++){
       ctx.beginPath();
       for(let m=0;m<8;m++){
          const a=t*3+j*2.09+m*.15,r=25+3*sin(j+m*4+t*26);
          ctx.lineTo(cos(a)*r,sin(a)*r);
       }
       ctx.stroke();
    }
    if(kick>0||burst>0){
       ctx.fillStyle='#DFFFFF';ctx.fill(new Path2D('M-16 -23L-26 -13L-20 -13L-25 -5L-11 -17L-18 -17Z'));
    }
 }
 // Силуэт с текущей позой и экипировкой рисуется только один раз.
 let echo;
 function copies(){
    if(!echo){echo=document.createElement('canvas');echo.width=echo.height=192}
    const g=echo.getContext('2d'),main=ctx,t=age();
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,192,192);
    g.save();g.translate(96,96);g.scale(2,2);g.translate(-owl.x,-owl.y);
    ctx=g;try{owl.draw()}finally{ctx=main;g.restore()}
    ctx.save();
    // Отдельный буфер сохраняет нетонированную сову для последнего прохода.
    const tint=copies.tint||(copies.tint=document.createElement('canvas'));
    if(tint.width!==192)tint.width=tint.height=192;
    const layer=tint.getContext('2d');
    for(let j=3;j>=1;j--){
       layer.globalCompositeOperation='copy';layer.drawImage(echo,0,0);
       layer.globalCompositeOperation='source-atop';layer.fillStyle=['','#2CFFDDB3','#FF50EDB3','#9C70FFB3'][j];layer.fillRect(0,0,192,192);
       ctx.globalAlpha=opacity()*skVisionScale()*(.57-.1*j)*Math.min(1,left/28,t*3);
       ctx.drawImage(tint,owl.x-48-15*j,owl.y-48+sin(t*5-j)*j*4,96,96);
    }
    ctx.restore();ctx.drawImage(echo,owl.x-48,owl.y-48,96,96);
 }
 function sleepiness(){
    return visible()===6 ? opacity()*Math.min(1,left/24)*drowsy : 0;
 }
 // После остановки полёта оба слоя дрёмы продолжают идти по часам посадки и сна.
 const dreamTime=()=>age()+(nap?.clock||0)/60;
 // Убираем свет по мере взлёта, а последние искры — при встряхивании.
 const dreamFade=()=>warded()?smoothNap((pulse-25)/17):nap?.step==='rise'?1-smoothNap(nap.elapsed/(liftTime(nap)+rustleTime*.65)):1;
 function pollen(){
    const elapsed=dreamTime(),t=datePalmMotion.matches?0:elapsed,power=dreamFade()*opacity()*Math.min(1,elapsed*3,left/24);
    ctx.save();ctx.translate(owl.x,owl.y);
    ctx.globalAlpha*=power;
    const radius=94+28*drowsy+6*sin(3*t);
    const glow=ctx.createRadialGradient(0,0,12,0,0,radius);
    glow.addColorStop(0,'#FF97D945');glow.addColorStop(.32,'#FF67CB66');glow.addColorStop(1,'#D454FC00');
    ctx.fillStyle=glow;ctx.fillRect(-radius,-radius,2*radius,2*radius);
    for(let i=0;i<36;i++){
       const p=(i*.618+t*(.28+i%4*.033))%1;
       const x=70-188*p+11*sin(i*7+t), y=sin(i*31+t*.9)*58-22*p;
       ctx.globalAlpha=power*sin(PI*p)*.85;
       ctx.fillStyle=['#FFCCFA','#FF89CC','#FFE5F6'][i%3];
       const r=.9+i%4*.34;
       ctx.beginPath();ctx.arc(x,y,r,0,PI*2);ctx.fill();
       if(i%5===0){ctx.fillRect(x-.45,y-4,.9,8);ctx.fillRect(x-3,y-.45,6,.9)}
    }
    ctx.restore();
 }
 function overlay(){
    if(fleeing.length)drawEscape();
    const k=visible();if(k===6&&owl.visible){pollen();sleepMarks();return}
    if(!k||k>3||!owl.visible)return;
    ctx.save();ctx.translate(owl.x,owl.y);
    if(k===1){ctx.globalAlpha*=opacity();sparks()}else if(k===2)block();else swarm();
    ctx.restore();
 }
 function bend(){
    const k=visible();
    if(k!==4&&k!==5)return;
    const t=age(),p=opacity()*skVisionScale()*Math.min(1,t*2,left/30);
    ctx.translate(width/2,height*.65);
    const s=k===4?.037:.011;
    ctx.transform(1+s*p*(1+sin(t*3)),0,s*p*sin(t*4),1+s*p*(1+cos(t*3)),0,0);
    ctx.translate(-width/2,-height*.65);
 }
 // Два плана пыльцы за колоннами и предметами. Распределение постоянно между кадрами.
 function sleepSky(w,h){
    const elapsed=dreamTime(),t=datePalmMotion.matches?0:elapsed,k=dreamFade()*opacity()*Math.min(1,elapsed*2,left/30);
    ctx.save();ctx.globalCompositeOperation='screen';
    const veil=ctx.createLinearGradient(0,0,0,h);
    veil.addColorStop(0,'#512485');veil.addColorStop(.52,'#572876');veil.addColorStop(1,'#14547D');
    ctx.globalAlpha=k*(.23+.14*drowsy);ctx.fillStyle=veil;ctx.fillRect(0,0,w,h);
    ctx.globalCompositeOperation='source-over';
    const count=gfxQuality==='low'?58:98;
    for(let i=0;i<count;i++){
       const f=i*2.39996, p=(i*.754878+t*(.019+.004*(i%5)))%1;
       const x=w*((i*.618034+.08)%1)+sin(f+t*.64)*13;
       const y=h*(1-p),a=.5+.5*cos(f+t*(1.15+.23*(i%4)));
       const r=(.65+1.15*a)*(i%3===0?1.45:.73);
       ctx.globalAlpha=k*(.21+.68*a)*Math.min(1,p*9,(1-p)*9);
       ctx.fillStyle=['#FFD68D','#EFB1FF','#BCB1FF','#FFE8ED'][i%4];
       ctx.beginPath();
       if(i%3===0){
          ctx.moveTo(x,y-2.25*r);
          ctx.quadraticCurveTo(x+.1*r,y-.25*r,x+1.45*r,y);
          ctx.quadraticCurveTo(x+.1*r,y+.25*r,x,y+2.25*r);
          ctx.quadraticCurveTo(x-.1*r,y+.25*r,x-1.45*r,y);
          ctx.quadraticCurveTo(x-.1*r,y-.25*r,x,y-2.25*r);
       }else ctx.arc(x,y,r,0,2*PI);
       ctx.fill();
    }
    ctx.restore();
 }
 function vision(w=width,h=height){
    if(visible()===6)return sleepSky(w,h);
    const k=visible();if(k!==4&&k!==5)return;
    const t=age(),p=opacity()*skVisionScale()*Math.min(1,t*1.6,left/42);
    ctx.save();ctx.globalAlpha=p;ctx.globalCompositeOperation='screen';
    if(k===5){
       for(let j=0;j<6;j++){
          const y=h*(.45+j*.055)+sin(t*2+j)*6;
          const g=ctx.createLinearGradient(0,y-18,0,y+18);
          g.addColorStop(0,'#FFC46900');g.addColorStop(.5,'#FFB45220');g.addColorStop(1,'#FFC46900');
          ctx.fillStyle=g;ctx.fillRect(0,y-18,w,36);
       }
    }else{
       const g=ctx.createLinearGradient(0,0,w*.5,h);
       for(let j=0;j<=4;j++)g.addColorStop(j/4,'hsla('+((t*68+j*84)%360)+',95%,55%,.13)');
       ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    }
    ctx.restore();
 }
 // Копии колонн не добавляются в массив столкновений. Ближний проход всегда чист.
 function mirage(pipe,top,bottom){
    if(visible()!==5)return;
    const d=preview?80:pipe.x-owl.x-(84+4*skVision());
    if(d<=0||pipe.x>width+65)return;
    const t=age(),u=Math.min(1,d/82),p=opacity()*skVisionScale()*Math.min(1,t*2,left/40)*u*u*(3-2*u);
    const dir=pipe.artVariant%2===0?1:-1;
    const dx=-46+5*sin(3*t),dy=dir*(61+8*sin(2*t+dir));
    ctx.save();ctx.globalAlpha*=.67*p;ctx.translate(dx,0);
    routeGates.draw(pipe,top+dy,bottom+dy,false,true);
    ctx.restore();
    if(d<80){
       ctx.save();ctx.fillStyle='#FFCD73';ctx.globalAlpha*=opacity()*skVisionScale()*.8*sin(PI*d/80);
       for(let j=0;j<34;j++)ctx.fillRect(dx+pipe.width/2+cos(j*32+t)*45,((j%2)?top:bottom)+dy+sin(t*2+j)*29,2,1.25);
       ctx.restore();
    }
 }
 // Короткий отскок от точки укуса. Боковое смещение не меняет столкновения с трубами.
 function applyRecoil(){
    // Покачивание при пробуждении не смещает сову относительно её проёма.
    if(nap?.shake)ctx.translate(3.2*nap.shake,-1.2*Math.abs(nap.shake));
    if(id!==3||pulse<=0)return;
    const bite=attacks[stings-1];
    if(bite.blocked)return;
    const k=sin((17-pulse)*PI/17);
    ctx.translate(-Math.sign(bite.x)*(2+Math.abs(bite.x)*.35)*k,bite.dir*4*k);
 }
 return {seed(n){rng.state=n},buboSnapshot(){return {seed:rng.state,id,left,total,taps,stings,kick,burst,pulse,illusion,clean,fading,drowsy,awake,nap,resume,source,quiet,fatigue,pickupDt,fleeing,escapeFrame,swarmSize,stingForce,bites,orbitShield,hiveOrigin,idle,refill,iceClock,reading,heart,attacks,chips}},
    buboRestore(data){rng.state=data.seed;({id,left,total,taps,stings,kick,burst,pulse,illusion,clean,fading,drowsy,awake,nap,resume,source,quiet,fatigue,pickupDt,fleeing,escapeFrame,swarmSize,stingForce,bites,orbitShield,hiveOrigin,idle,refill,iceClock,reading,heart}=data);attacks.splice(0,attacks.length,...data.attacks);chips.splice(0,chips.length,...data.chips);iceMatrix=null;},
    shiftRest(dy){if(nap){nap.y+=dy;nap.center=null}},glide,sleepFrame,get pickupTime(){return pickupDt || dtMult},wake,perched,get napping(){return !!nap},get landing(){return nap?.step==='land'},sleepiness,get sleepGravity(){return active()===6?(master()?.16:.26)*drowsy:0},visible,sway,pickupVision,drawBee,pursuer,followBee,chaseBee,hideIceHint,northHit,show,cancelForShazam,get scattering(){return fleeing.length>0},applyRecoil,get bites(){return id===3?bites:0},names,waves,refreeze,reset,start,tick,flap,chip,buff,locked,active,danger,warning,overlay,spiral,copies,bend,vision,mirage,
    hit(){clean=false},get status(){return id+'|'+(nap?'sleep':Math.ceil(left/60))+'|'+taps},
    get startled(){return id===1||pulse>0}
 };
}
let routeEffects=createRouteEffects();