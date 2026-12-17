// Особые продукты используют общий счётчик. На Севере эффекты запускают броски. Обычная еда, напитки и снежная струя независимы.
function createRouteEffects(preview=false){
 const names=['Замерзание','Гиперактивность','Ледяной плен','Пчелиный переполох','Галлюцинации','Мираж','Дрёма'];
 const rng=cityRng(Date.now()^731);
 const {sin,cos,PI}=Math;
 let id=0,left=0,total=0,taps=0,stings=0,kick=0,burst=0,pulse=0,illusion=0,clean=true;
 const age=()=>(total-left)/60;
 const master=()=>skRank('cold')===5;
 let fading=0;
 const opacity=()=>fading?fading/24:1;
 // Улей и мухомор живут на одной карте, но используют разные эффекты.
 const effectMap=[0,1,2,3,3,5,4];
 let drowsy=0,awake=0;
 // Дрёма у колонны. Пока мир замер, только эта анимация получает реальное время.
 let nap=null, resume=0;
 const smoothNap=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
 let source=null,quiet=0,fatigue=0,pickupDt=0;
 // Во время дрёмы редкие взмахи дают высоту, но сонливость накапливается.
 function nextRest(){
    return pipes.find(p=>p!==source && p.x+p.width/2>owl.x);
 }
 function glide(dt,fall){
    if(active()!==6 || nap || shazamBusy() || left<24)return;
    const squeeze=currentDifficultySqueeze+currentCompressionFactor*compressionMaxForLevel();
    const resting=p=>height-p.bottom-squeeze-21;
    const ahead=nextRest();
    const dx=ahead?ahead.x+ahead.width/2-owl.x:FLIGHT_PIPE_STEP;
    const over=pipes.find(p=>p.x<owl.x+owl.radius && p.x+p.width>owl.x-owl.radius);
    // В начале снижения оставляем запас для дуги к следующей колонне.
    const drifting=smoothNap((quiet-27)/12);
    const first=source && total-left<=quiet+.01;
    if(first || drifting){
       const goal=ahead?resting(ahead):owl.y+30;
       const pace=Math.max(-4,Math.min(3,(goal-owl.y)*1.95/Math.max(60,dx)));
       const pull=first?1:drifting;
       owl.vy-=fall*pull;
       owl.vy+=(pace-owl.vy)*pull*(1-Math.exp(-dt*.32));
    }
    if(over && owl.vy>0 && (over===source || quiet>=30)){
       owl.vy=Math.min(owl.vy,Math.max(0,(resting(over)-owl.y-8)*.08));
    }
 }
 function approach(){
    if((quiet<42 && (fatigue<.82 || quiet<23)) || left<24 || shazamBusy())return;
    const p=nextRest();
    if(!p)return;
    const dx=p.x+p.width/2-owl.x;
    if(dx>103 || dx<owl.radius)return;
    const speed=FLIGHT_BASE_SPEED*getDifficultyMultipliers().speedMult*gameSpeedFactor;
    // Первую половину времени сохраняем скорость полёта. Затем плавно тормозим до центра опоры.
    const duration=4*dx/(3*speed);
    nap={p,dx,duration,elapsed:0,shift:0,step:'land',clock:0,vy:owl.vy,wing:owl.wing,y:owl.y,tilt:owl.rotation,count:0,wait:0,eye:0,lid:drowsy};
    owl.vy=0;
 }
 function sleepFrame(dt){
    if(!gameActive || flightHeld || quizActive() || waitingFirstTap)return dt;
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
       // Интеграл скорости 1 - smoothstep на второй половине времени.
       const brake=Math.max(0,2*u-1);
       const distance=(4*u-2*brake**3+brake**4)/3;
       const dx=n.dx*distance-n.shift;
       n.shift+=dx;cityOffset+=dx;pipeDistanceTracker+=dx;
       for(const p of pipes)p.x-=dx;
       for(const it of items){
          it.x-=dx;
          if(it.centerX!=null)it.centerX-=dx;
          if(it.trail)for(const dot of it.trail)dot.x-=dx;
       }
       drowsy=n.lid+(1-n.lid)*settle;
       const slope=Math.max(-56,Math.min(56,n.vy*n.duration));
       const clearance=Math.min(14,Math.max(0,n.y-n.p.top-squeeze-owl.radius-8));
       owl.y=n.y+(floor-n.y)*settle+slope*u*(1-u)**2-clearance*sin(PI*u)**2;
       // Сова притормаживает крыльями и подбирает лапки перед касанием.
       owl.rotation=n.tilt*(1-settle)+.13*sin(PI*u);
       owl.wing=n.wing*(1-settle)+.48*sin(PI*u)**2*(.68+.32*cos(4*PI*u));
       if(u===1){if(!preview)medals.add(33);n.step='sleep';n.elapsed=0;reading=!pfGet()?.hazardsSeen?.orchidSleep}
    }else if(n.step==='sleep'){
       n.wait=Math.max(0,n.wait-dt);
       if(!n.wait)n.count=0;
       const target=(n.count===1?.32:n.count===2?.62:0)*smoothNap(n.wait/14);
       n.eye+=(target-n.eye)*Math.min(1,dt*.35);
       drowsy=1-n.eye;
       const twitch=n.count?sin(PI*Math.min(1,(30-n.wait)/18))**2:0;
       owl.wing=twitch*.7;
       owl.y=floor-3*twitch;
       owl.rotation=.035*sin(n.elapsed*.075)-.055*twitch;
    }else{
       const u=Math.min(1,n.elapsed/32);
       drowsy=n.lid*(1-smoothNap(u*3));owl.wing=n.wing*(1-smoothNap(u*4))+sin(PI*2*u)**2;
       owl.y=n.y+(middle-n.y)*smoothNap(u);
       owl.rotation=n.tilt*(1-u)-.25*sin(PI*u);
       if(u===1){finish();resume=60;owl.vy=0}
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
    nap.wait=30;nap.count++;Haptics.flap();
    if(nap.count===3){if(!preview && nap.elapsed<=180)medals.add(34);nap.step='rise';nap.elapsed=0;nap.lid=drowsy;nap.y=owl.y;nap.tilt=owl.rotation;nap.wing=owl.wing;reading=false;hideIceHint()}
    return true;
 }
 function tapRing(t,around=false){
    const wave=.5+.5*sin(t*.12);
    ctx.beginPath();ctx.arc(0,0,around?23+6*wave:8+5*wave,0,2*PI);
    ctx.strokeStyle='#164379B0';ctx.lineWidth=4;ctx.stroke();
    ctx.strokeStyle='#E5FFFF';ctx.lineWidth=2;ctx.stroke();
 }
 function perched(){
    if(!nap)return 0;
    if(nap.step==='land')return smoothNap((nap.elapsed/nap.duration-.88)/.12);
    if(nap.step==='rise')return 1-smoothNap(nap.elapsed/10);
    return 1+.04*sin(nap.elapsed*.074)-.16*nap.eye;
 }
 function sleepMarks(){
    if(nap?.step!=='sleep')return;
    ctx.save();ctx.translate(owl.x,owl.y);
    nap.center=ctx.getTransform();placeIceHint(nap.center);
    ctx.textAlign='center';ctx.textBaseline='middle';
    for(let i=0;i<3;i++){
       const u=(nap.elapsed/102+i/3)%1;
       ctx.font='900 '+(10+6*u)+'px Onest,sans-serif';
       ctx.globalAlpha=sin(PI*u)*(1-nap.eye);ctx.fillStyle='#ffe2ff';
       ctx.fillText('Z',21+25*u+3*sin(6*u),-10-25*u);
    }
    ctx.translate(-2,6);
    ctx.globalAlpha=(.84-.38*sin(nap.elapsed*.12))*.79*(1-smoothNap(nap.eye*4));
    tapRing(nap.elapsed,true);
    ctx.restore();
 }

 const visible=()=>preview?id:gameActive && !tutorialSession && !quizActive() && effectMap[id]===route.current?id:0;
 const active=()=>fading?0:visible();
 const sway=()=>visible()===6 ? (1-perched())*sleepiness()*(.13+.035*sin(age()*3)) : visible()===5 ? .095*sin(age()*3.7)*Math.min(1,age()*2,left/30)*opacity():0;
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
    total=left=ADMIN_CFG.freezeSec*60*skDur('cold');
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
       if(!preview){routeScore.accent(AudioFX,id,attacks[stings-1].blocked,bites);Haptics.flap()}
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
    bites++;
    if(preview)return;
    owl.vy+=bite.dir*stingForce;
    // Только реальные укусы текущего роя. Остаток не переносится на следующий улей.
    if(bites%5===0&&!master()){
       if(lives<=.5){handleRunFailure('Сову ужалили пчёлы');return}
       lives-=.5;cityMarkDamage();
       spawnFlyingArrivalFX(owl.x,owl.y,'heart','−½ сердца','#ff667a','fa-heart-crack',null,'Укусы пчёл');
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
 function start(origin=null){
    const map=route.current;
    if(map===4&&shazamBusy())return;
    const effect=map===3&&!origin?4:map===4?6:map;
    prepare(effect,undefined,origin?.swarm);
    if(!preview)medals.effect(id);
    hiveOrigin=id===3?origin:null;
    if(id===6&&!preview)source=pipes.find(p=>Math.abs(p.x+p.width/2-owl.x)<65);
    if(id===2){
       reading=!preview && !pfGet()?.hazardsSeen?.iceBlock;
       owl.vy=0;AudioFX.playFreeze();Haptics.hit();
    }else routeScore.cue(AudioFX,id);
    if(id===5)sound([784,622,880,523]);
    Haptics.powerup();updateBuffHUD();
 }
 function finish(){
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
       body.querySelector('span').textContent=formatOwlSpeech(nap?'Я на минутку прикрою глаза… Если полетим дальше, разбуди меня!':'Помоги мне! Быстро жми на лёд, чтобы разбить глыбу!');
       hint.hidden=false;
       fitFlightSpeech(body,Math.min(222,container.clientWidth*.86));
       body.classList.add('v');
    }
    const scale=container.clientWidth/canvas.width;
    const x=m.e*scale,y=m.f*container.clientHeight/canvas.height,r=Math.hypot(m.a,m.b)*scale;
    const left=Math.max(8,Math.min(x-25,container.clientWidth-8-body.offsetWidth));
    const above=y-(nap?44:32)*r-16,below=above-body.offsetHeight<104;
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
       const pulse=Math.max(0,1-(idle-beat)/10);
       heart.style.scale=1+.38*pulse;
       heart.style.filter='drop-shadow(0 0 '+(2+4*pulse)+'px #ff143c) brightness('+(1+.35*pulse)+')';
    }
 }
 function loseHalf(reason,name,pair){
    AudioFX.playHit();Haptics.hit();
    if(lives<=.5){handleRunFailure(reason);return false}
    cityMarkDamage();lives-=.5;
    updateLivesHUD();triggerTopHUDPop('heart');StorageManager.save();
    spawnFlyingArrivalFX(owl.x,owl.y,'heart','−½ сердца','#ff667a','fa-heart-crack',pair,name);
    return true;
 }
 function northHit(kind){
    const pair=[];
    if(kind==='ice'){
       start();spawnFlyingArrivalFX(owl.x,owl.y,'other','Вы стали глыбой','#9DE5FF','fa-cube');
    }
    else if(kind==='snow' && loseHalf('В сову попал снежок','Снежок',pair)){
       invulnerableTime=70;
       applyFreeze(300);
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
    // Матрица последнего кадра учитывает зум, качание камеры и масштаб дисплея.
    if(!iceMatrix || !Number.isFinite(e?.clientX))return true;
    const rect=canvas.getBoundingClientRect();
    const p=iceMatrix.transformPoint({x:(e.clientX-rect.left)*canvas.width/rect.width,
                                      y:(e.clientY-rect.top)*canvas.height/rect.height});
    ctx.save();ctx.resetTransform();
    const hit=ctx.isPointInPath(ice[0],p.x,p.y);
    ctx.restore();
    if(!hit)return true;
    dismissHint('iceBlock');
    clearHeartbeat();
    Haptics.flap();AudioFX.playIceChip();strike(p.x,p.y);
    if(!taps){
       if(!preview)medals.add(27);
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
    return {key:'special'+id,left,text:nap?names[id]:names[id]+': '+Math.ceil(left/60)+'с',color:a.color,svgIcon:routeFood.svg(a.faClass,15)};
 }
 function flap(){
    const k=active();
    if(k===1){
       // Новый тап заменяет незавершённый дополнительный взмах.
       const chance=1.1*(.24+.065*flightIntensity())*(master()?.6:1);
       kick=rng()<chance?10+Math.floor(rng()*7):0;
    }
    if(k===6){
       fatigue=Math.max(0,Math.min(1,fatigue+(quiet-33)/19));
       owl.vy*=1-(master()?.045:.085)*drowsy;
       awake=8;quiet=0;
    }
    if(k===4)owl.vy*=1+(master()?.22:.35)*sin(age()*3.05);
 }
 function tick(dt){
    if(fleeing.length && (escapeFrame+=dt)>=30)fleeing.length=0;
    if(fading){
       total+=dt;fading=Math.max(0,fading-dt);
       if(!fading)reset();
       return;
    }
    if(!id||!active()||locked())return;
    const elapsed=total-left,before=elapsed/60;
    left=Math.max(0,left-dt);pulse=Math.max(0,pulse-dt);burst=Math.max(0,burst-dt);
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
    if(id===6){
       quiet+=dt;
       awake=Math.max(0,awake-dt);
       const lid=awake?0:smoothNap((quiet-6)/22);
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
       count=iceCreamCount;limit=(route.current===3?3:FREEZE_TRIGGER)+skTrig('cold');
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
    const f=sin(t*43+x)*.44;
    oval(-3,-5,2.4,4,'#B3EEFF',-.76+f);oval(1,-5,2.3,4,'#EEFAFF',.51-f);
    oval(0,0,7,5.2,'#241228');oval(0,0,6,4.2,'#FFB527');oval(-3,0,1.3,4,'#391837');
    oval(1,0,1.1,4.2,'#391837');oval(4,-1,1,1.2,'#241228');ctx.restore();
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
    const count=master()?3:5;
    for(let j=0;j<count;j++){
       ctx.beginPath();ctx.arc(8*(j-(count-1)/2),40,2.65,0,2*PI);
       ctx.fillStyle=j<taps?'#F0FFFF':'#173966';ctx.fill();ctx.strokeStyle='#9EDFFF';ctx.lineWidth=.9;ctx.stroke();
       if(j===taps&&refill>0){
          const x=8*(j-(count-1)/2);
          ctx.beginPath();ctx.moveTo(x,40);ctx.arc(x,40,2.65,-PI/2,-PI/2+refill*2*PI);
          ctx.fillStyle='#F0FFFF';ctx.fill();
       }
    }
 }
 // Игровой мир уже отрисован. Один снимок кадра, без чтения пикселей с GPU.
 let scene,ghost,visionFrame;
 function waves(canvas=ctx.canvas,worldWidth=width){
    if(visible()!==4)return;
    const t=age(),power=opacity()*Math.min(1,t*1.7,left/42)*(master()?.72:1);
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
    ctx.save();ctx.resetTransform();
    g.save();
    g.translate(W/2,H/2);g.rotate(roll);g.scale(zoom,zoom);
    g.drawImage(visionFrame,-W/2,-H/2);g.restore();
    ctx.drawImage(scene,0,0,canvas.width,canvas.height);
    ctx.restore();
 }
 function spiral(x,y){
    if(visible()!==4 && visible()!==5)return;
    ctx.save();ctx.globalAlpha*=opacity()*Math.min(1,left/24);ctx.translate(x,y);ctx.rotate(age()*5.6);
    ctx.fillStyle=id===5?'#FFDF91':'#FFF6D6';ctx.beginPath();ctx.arc(0,0,6.65,0,2*PI);ctx.fill();
    ctx.strokeStyle='#250638';ctx.lineWidth=1.48;ctx.lineCap='round';ctx.beginPath();
    for(let i=0;i<82;i++)ctx.lineTo(.074*i*cos(.16*i),.074*i*sin(.16*i));
    ctx.stroke();ctx.restore();
 }
 // Зарядка снимает урон сразу. Рой продолжает движение от места испуга.
 function cancelForShazam(){
    if(!id||fading)return;
    if(id===6){reset();return}
    if(id===1||id===4||id===5){fading=24;return}
    const bees=[];
    if(active()===3){if(!preview)medals.add(32);swarm(bees);}
    reset();
    fleeing=bees;
 }
 function drawEscape(){
    for(const b of fleeing){
       const u=Math.min(1,escapeFrame/b.duration);
       if(u>=1)continue;
       const d=b.reach*u*(1.55-.55*u),swerve=12*sin(PI*u)*b.curve;
       ctx.save();
       ctx.globalAlpha*=b.alpha*Math.min(1,(1-u)*2.6);
       drawBee(b.x+d*b.dx-swerve*b.dy,b.y+d*b.dy+swerve*b.dx,
           b.size*(1-.38*u),b.dx<0?-1:1,b.t+escapeFrame/40);
       ctx.restore();
    }
 }
 function swarm(escape){
    const t=age(),elapsed=total-left;
    const spread=1+Math.max(0,1-t*2,left<40?1-left/40:0)*2;
    const alpha=Math.min(1,hiveOrigin?1:t*3,left/24);
    if(!escape)ctx.globalAlpha*=alpha;
    const scale=owlBodyScale(),shield=shieldTime>0?owlShieldRadius()*scale:0;
    const previous=attacks[stings-1],next=attacks[stings];
    for(let i=0;i<swarmSize;i++){
       const a=beeAngle(i,t),r=(35+8*sin(i+6*t))*spread;
       const bite=next?.bee===i?next:previous?.bee===i?previous:null;
       let x=cos(a)*r,y=sin(a)*r,attack=0;
       if(orbitShield){
          // Вокруг щита рой летит по внешней орбите. Сближение и отскок идут по радиусу.
          const edge=shield||27.5*scale,orbit=edge+(16+6*sin(i+6*t))*spread;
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
          const k=Math.max(0,1-Math.abs(d)/(d<0?17:13));
          attack=k*k*(3-2*k);
          x+=(bite.x-x)*attack;
          y+=(-bite.dir*(bite.dir>0?16:21)-y)*attack;
       }
       if(hiveOrigin){
          const u=Math.min(1,t/(.38+i*.024)),v=u*u*(3-2*u);
          x=x*v+(hiveOrigin.x-owl.x)*(1-v);
          y=y*v+(hiveOrigin.y-owl.y)*(1-v)+sin(PI*u)*sin(i*4)*25;
       }
       const size=.76+.12*sin(a)+attack*.16;
       if(escape){
          const angle=Math.atan2(y,x);
          escape.push({x:owl.x+x,y:owl.y+y,dx:cos(angle),dy:sin(angle),size,t,alpha,
             reach:118+32*sin(i*7),duration:24,curve:sin(i*4+1)});
       }else drawBee(x,y,size,x>0?-1:1);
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
       ctx.globalAlpha=opacity()*(.57-.1*j)*Math.min(1,left/28,t*3);
       ctx.drawImage(tint,owl.x-48-15*j,owl.y-48+sin(t*5-j)*j*4,96,96);
    }
    ctx.restore();ctx.drawImage(echo,owl.x-48,owl.y-48,96,96);
 }
 function sleepiness(){
    return visible()===6 ? opacity()*Math.min(1,left/24)*drowsy : 0;
 }
 // После остановки полёта оба слоя дрёмы продолжают идти по часам посадки и сна.
 const dreamTime=()=>age()+(nap?.clock||0)/60;
 function pollen(){
    const t=dreamTime(),power=opacity()*Math.min(1,t*3,left/24);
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
    const t=age(),p=opacity()*Math.min(1,t*2,left/30);
    ctx.translate(width/2,height*.65);
    const s=k===4?.037:.011;
    ctx.transform(1+s*p*(1+sin(t*3)),0,s*p*sin(t*4),1+s*p*(1+cos(t*3)),0,0);
    ctx.translate(-width/2,-height*.65);
 }
 // Два плана пыльцы за колоннами и предметами. Распределение постоянно между кадрами.
 function sleepSky(w,h){
    const elapsed=dreamTime(),t=datePalmMotion.matches?0:elapsed,k=opacity()*Math.min(1,elapsed*2,left/30);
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
    const t=age(),p=opacity()*Math.min(1,t*1.6,left/42);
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
    const d=preview?80:pipe.x-owl.x-(master()?124:84);
    if(d<=0||pipe.x>width+65)return;
    const t=age(),u=Math.min(1,d/82),p=opacity()*Math.min(1,t*2,left/40)*u*u*(3-2*u);
    const dir=pipe.artVariant%2===0?1:-1;
    const dx=-46+5*sin(3*t),dy=dir*(61+8*sin(2*t+dir));
    ctx.save();ctx.globalAlpha*=.67*p;ctx.translate(dx,0);
    routeGates.draw(pipe,top+dy,bottom+dy,false,true);
    if(pipe.artVariant%2===0){
       ctx.save();ctx.translate(pipe.width*.5,(top+bottom)*.5+dy+17);
       ctx.strokeStyle='#79D3FD';ctx.fillStyle='#132944';ctx.lineWidth=1.8;
       ctx.beginPath();ctx.arc(0,0,24,0,2*PI);ctx.fill();ctx.stroke();
       routeFood.paint(ctx,routeFood.get('mocktail',5));ctx.restore();
    }
    ctx.restore();
    if(d<80){
       ctx.save();ctx.fillStyle='#FFCD73';ctx.globalAlpha*=opacity()*.8*sin(PI*d/80);
       for(let j=0;j<34;j++)ctx.fillRect(dx+pipe.width/2+cos(j*32+t)*45,((j%2)?top:bottom)+dy+sin(t*2+j)*29,2,1.25);
       ctx.restore();
    }
 }
 // Короткий отскок от точки укуса. Боковое смещение не меняет столкновения с трубами.
 function applyRecoil(){
    if(id!==3||pulse<=0)return;
    const bite=attacks[stings-1];
    if(bite.blocked)return;
    const k=sin((17-pulse)*PI/17);
    ctx.translate(-Math.sign(bite.x)*(2+Math.abs(bite.x)*.35)*k,bite.dir*4*k);
 }
 return {glide,sleepFrame,get pickupTime(){return pickupDt || dtMult},wake,perched,get napping(){return !!nap},get landing(){return nap?.step==='land'},sleepiness,get sleepGravity(){return active()===6?(master()?.16:.26)*drowsy:0},visible,sway,drawBee,hideIceHint,northHit,show,cancelForShazam,get scattering(){return fleeing.length>0},applyRecoil,get bites(){return id===3?bites:0},names,waves,refreeze,reset,start,tick,flap,chip,buff,locked,active,danger,warning,overlay,spiral,copies,bend,vision,mirage,
    hit(){clean=false},get status(){return id+'|'+Math.ceil(left/60)+'|'+taps},
    get startled(){return id===1||pulse>0}
 };
}
let routeEffects=createRouteEffects();