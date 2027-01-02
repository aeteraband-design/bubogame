// Все встречи привязаны к реальному проёму. Рисование не определяет попадания.
const routeFauna = (() => {
    const clamp = v => Math.max(0, Math.min(1, v));
    const smooth = v => { const p=clamp(v); return p*p*(3-2*p); };
    const {sin, cos, PI} = Math;
    const recoveryTime = 29;
    let recoil=0, releasePace=1;
    let trap = null, toss = null, flash = null;
    const held = () => !!trap && gameActive && !tutorialSession && route.current===3;
    const count = () => held() ? trap.left : 0;
    // Две струны с разными обертонами. Высота зависит от растяжения и рывков.
    let strings=null;
    function silence() {
        if(!strings)return;
        const {ctx,out,voices}=strings,t=ctx.currentTime;
        out.gain.setTargetAtTime(.0001,t,.009);
        for(const v of voices)v.stop(t+.06);
        strings=null;
    }
    function tension(){
        const a=AudioFX, c=a.ctx;
        if(!c||!a.sfxGain||c.state!=='running'||a.isSfxMuted){silence();return;}
        const t=c.currentTime;
        if(!strings){
            const out=c.createGain();out.gain.value=.0001;out.connect(a.sfxGain);
            const voices=['triangle','sine'].map(type=>{
                const v=c.createOscillator();v.type=type;v.frequency.value=142;
                v.connect(out);v.start();return v;
            });
            strings={ctx:c,out,voices};
        }
        const u=clamp(trap.life.silk.pressure/96);
        const f=155+322*u*u+trap.age*1.35+trap.strain*49+4*sin(38*u);
        strings.voices[0].frequency.setTargetAtTime(f,t,.027);
        strings.voices[1].frequency.setTargetAtTime(f*(1.5+.018*sin(u*52)),t,.023);
        strings.out.gain.setTargetAtTime(.019+.022*u+.014*trap.strain,t,.024);
    }
    function reset(newFlight=true) {
        recoil=0;
        forestLife.reset(newFlight);
        silence();
        if (trap) { snap(trap.pipe,trap.life); if(!newFlight)cue('break'); }
        trap=toss=flash=null;
    }
    function cue(name, n=0) {
        const a=AudioFX;
        if(!a.sfxGain || a.ctx?.state!=='running' || a.isSfxMuted)return;
        const t=a.ctx.currentTime;
        switch(name) {
            case 'web': a._glide(t,.23,560,185,.082,'triangle'); break;
            case 'tug': a._glide(t,.13,390+120*n,720+130*n,.072,'triangle'); break;
            case 'break': a._noiseBand(t,.095,5100,1050,1.4,.15,.035);a._glide(t,.13,1150,265,.096,'triangle');a._glide(t+.038,.18,580,164,.074); break;
            case 'swing': a._noiseBand(t,.25,390,1800,2,.088,.26);break;
            case 'bump': a._glide(t,.16,220,70,.105,'triangle');a._noiseBand(t,.16,1500,380,1,.094,.1);break;
            case 'bird': a._glide(t,.076,1530+180*n,2160+180*n,.023);a._glide(t+.095,.123,2260,1470+190*n,.019);break;
        }
    }
    // Ни одна встреча не забирает последнюю единицу сил и не меняет счётчик порций.
    function energy(amount,icon,impact=false,name) {
        const diff=amount>0?Math.min(amount,maxStamina-stamina):-Math.min(-amount,Math.max(0,stamina-1));
        const good=amount>0, color=good?'#96FF99':'#FF9870';
        if(good)AudioFX.playCollect(true);
        else if(impact){AudioFX.playHit();Haptics.hit();}
        else {cue('bump');Haptics.flap();}
        flash={left:25,color};
        if(!diff)return;
        stamina+=diff;updateStaminaHUD();StorageManager.save();
        const value=Math.abs(diff)<1?'<1':Math.round(Math.abs(diff));
        spawnFlyingArrivalFX(owl.x,owl.y,'stamina',(good?'+':'−')+value+'% сил',color,icon,null,name);
    }
    // Проблемные сцены не складываются. Если уже началась опасность, не атакуем вдогонку.
    function protectedNow() {
        return shieldTime>0 || invulnerableTime>0 || infiniteStaminaTime>0 || shazamBusy() ||
            crystalTime>0 || waterTime>0 || compressionTime>0 || speedBoostTime>0 ||
            routeEffects.active() || drunkTime>0 || overeatTime>0 || freezeTime>0 || deathFreeze>0;
    }

    function snap(pipe,l) {
        l.done=true;l.snapped=1;l.shock=1;
        l.breakY=Math.max(pipe.top+18,Math.min(pipe.top+pipe.gap-18,owl.y));
    }
    function release() {
        if (trap && pipes.includes(trap.pipe)) medals.add(24);
        const {pipe,life:l}=trap;
        if(shieldTime>0){
            shieldTouch(0,.98);
            shieldWob=Math.max(shieldWob,.64);
            shieldDent*=.25;
        }
        releasePace=trap.pace;
        snap(pipe,l);
        silence();trap=null;recoil=shazamBusy()?0:recoveryTime;
        // Даем время вернуть управление. Высоту последнего взмаха ограничивает верхний пень.
        const margin=currentDifficultySqueeze+currentCompressionFactor*compressionMaxForLevel()+owl.radius;
        const clearance=Math.max(0,owl.y-pipe.top-margin-5);
        const position=clamp((owl.y-pipe.top-margin)/Math.max(1,pipe.gap-2*margin));
        owl.vy=-Math.min(Math.sqrt(2*owl.gravity*clearance),.4+4.4*Math.sqrt(position));
        owl.wing=1;
        cue('break');flash={left:21,color:'#C2F6FF'};
    }
    function tug() {
        if(!held())return false;
        const counted=trap.left>0;
        if(counted)trap.left--;
        trap.strain=1;
        owl.vy=-1.87+Math.min(0,owl.vy)*.12;
        Haptics.flap();owl.wing=1;
        if(shieldTime>0){
            shieldTouch(0,.9);
            shieldWob=Math.max(shieldWob,.43);
        }
        if(counted)cue('tug',trap.total-trap.left);
        return true;
    }
    // Сопротивление нити гасит скорость, но каждый взмах продолжает поднимать сову.
    function drift(dt) {
        // Скорость снижена, обычные столкновения с пнями остаются в update().
        const steps=Math.max(1,Math.ceil(dt)), step=dt/steps;
        for(let i=0;i<steps;i++){
            owl.vy+=(.091-.05*owl.vy)*step;
            owl.y+=owl.vy*step;
        }
        owl.rotation+=(owl.vy*.072-owl.rotation)*(1-Math.exp(-.32*dt));
    }
    // Отсчёт идёт по времени активного полёта до замедления.
    // Быстрые тапы засчитываем сразу, рвём лишь после видимого натяжения.
    function pull(dt) {
        if(!held()){
            if(!recoil || !gameActive || tutorialSession || route.current!==3)return dt;
            recoil=Math.max(0,recoil-dt);
            return dt*(1-(1-releasePace)*smooth(recoil/recoveryTime));
        }
        const pace=trap.pace;
        trap.age+=dt;
        trap.life.catchAge=trap.age;
        owl.wing=Math.max(0,owl.wing-.079*dt);
        trap.strain=Math.max(0,trap.strain-dt/12);
        const taut=!trap.left && trap.age>=trap.minStretch && trap.life.silk.pressure>=trap.pressure;
        if(shazamBusy() || !pipes.includes(trap.pipe) || trap.age>=trap.limit || taut)release();
        else {
            drift(dt);
            const advance=19*(1-Math.exp(-trap.age/13))+17*clamp(trap.age/trap.limit)+12*(1-trap.left/trap.total)+trap.strain*2.5;
            owl.x+=(getOwlStartX()+advance-owl.x)*(1-Math.exp(-.4*dt));
            tension();
        }
        return dt*pace;
    }
    // Подвес между спилами. Нагрузка идёт от клюва на соседние участки нити.
    // Моделируем горизонтальные смещения, оба конца закреплены на дереве.
    const rows=40, nose=21.7, hub=-6;
    // Сфера встречает нить раньше клюва. Её радиус учитывает рост щита и сытость.
    function shieldReach() {
        return shieldTime>0 ? Math.max(nose,(OWL_CX+owlShieldRadius())*owlBodyScale()) : nose;
    }
    function slackX(l,u,v) {
        return sin(l.phase)*2+u+sin(PI*v)*(1.55*sin(routeClock*2+l.phase+v*3)-u*.06);
    }
    function leftEdge(l,v){
        // Левая дуга идёт в обратном порядке вдоль обода.
        for(let i=rim.length-1;i>=13;i--){
            const [u0,v0]=rim[(i+1)%rim.length], [u1,v1]=rim[i];
            if(v>v1)continue;
            const t=(v-v0)/(v1-v0);
            return slackX(l,u0+(u1-u0)*t,v);
        }
        return slackX(l,-30,1);
    }
    function flex(l,d,top,bottom,elapsed) {
        const {offset,velocity,contact}=l.silk;
        const reach=shieldReach(), shielded=reach>nose;
        const cy=shielded?OWL_CY*owlBodyScale():-1+nose*sin(owl.rotation);
        const h=bottom-top+30, center=owl.y+cy-top+15;
        const push=reach-d-slackX(l,hub,clamp(center/h));
        if(shielded){
            // Мягкое вдавливание и блик в точке давления без штрафа за удар.
            const load=smooth((push+19)/48);
            shieldDentAng=0;
            shieldDent=Math.max(shieldDent,.045+.115*load+.06*trap.strain);
        }
        const pressure=push-(shielded?1+.5*shieldDent*owlShieldRadius()*owlBodyScale():2);
        l.silk.cy=cy;
        l.silk.pressure=pressure;
        l.silk.load=smooth((pressure+15)/29);
        for(let i=1;i<rows;i++){
            const v=i/rows, dy=v*h-center;
            contact[i]=Math.max(0,pressure-dy*dy/(shielded?2*reach:53));
        }
        const steps=Math.max(1,Math.ceil(elapsed*3)), dt=elapsed*2.15/steps;
        const damping=Math.pow(.915,dt);
        for(let n=0;n<steps;n++){
            for(let i=1;i<rows;i++){
                const tension=offset[i-1]+offset[i+1]-2*offset[i];
                velocity[i]=(velocity[i]+(.68*tension-.001*offset[i])*dt)*damping;
            }
            for(let i=1;i<rows;i++){
                const x=offset[i]+velocity[i]*dt;
                if(x<contact[i])velocity[i]=Math.max(0,velocity[i]);
                offset[i]=Math.max(x,contact[i]);
            }
        }
    }
    const webThreads=()=>({offset:new Float32Array(rows+1),velocity:new Float32Array(rows+1),contact:new Float32Array(rows+1)});
    function web(p,l,d,top,bottom,dt,speed) {
        if(l.done || trap || d>74)return;
        const v=clamp((owl.y-1-top+15)/(bottom-top+30));
        if(d+leftEdge(l,v)>shieldReach())return;
        if(d< -20 || shazamBusy()) {snap(p,l);cue('break');return;}
        if(owl.y-owl.radius<top || owl.y+owl.radius>bottom)return;
        // Дальше летим сквозь проём, сохраняя запас до следующего препятствия.
        const pace=Math.min(.49,.71/Math.max(1,speed));
        const level=Math.round(flightIntensity()),total=2+Math.floor(level/2);
        trap={pipe:p,life:l,total,left:total,age:0,strain:0,pace,
            minStretch:76+level*6,limit:103+level*6,pressure:59+level*4};
        l.silk=webThreads();
        owl.vy=Math.max(-.84,Math.min(.84,owl.vy*.23));owl.rotation*=.33;
        if(shieldTime>0){ shieldTouch(0,.85);shieldWob=Math.max(shieldWob,.38); }
        flex(l,d,top,bottom,dt);
        cue('web');tension();
        spawnFlyingArrivalFX(owl.x,owl.y,'other','Паутина!','#d0baff','fa-spider');
    }
    // Геометрия замаха общая для отрисовки кисти и точки выпуска.
    function monkeyPose(l,t) {
        const swing=sin(t*2.65+l.phase);
        const reach=l.reach||l.action;
        if(l.grab){
            const a=l.grab,u=a.reach,b=a.follow||0;
            // Корпус с наружной стороны. Рабочее плечо всегда ближе к предмету.
            const hx=-24-7*u-1.6*b,hy=16+2*u+1.35*b;
            const x=(62+11*swing)*(1-u)+(6-hx+a.shift)*u;
            const y=(-27-4*swing*swing)*(1-u)+(a.top-hy)*u;
            return {x,y,hx,hy,swing,angle:0,size:1,ox:0,oy:0};
        }
        const x=(reach?-67:-51)+swing*(reach?17:9);
        const y=(reach?-25:-27)-5*swing*swing+(reach?2*swing:0);
        const wind=l.wind||0, follow=l.follow||0;
        const hx=-29-2*wind-10*follow;
        const hy=(8+4*cos(t*2.65+l.phase))*(1-wind-follow)-26*wind-5*follow;
        // Держим за кожуру в точке (-4,6), а камень снизу. Вращение вокруг пальцев.
        const angle=-.5-wind*.72, size=l.grumpy?.64:.98;
        const ox=l.grumpy?-1:size*(4*cos(angle)+6*sin(angle));
        const oy=l.grumpy?-4:size*(4*sin(angle)-6*cos(angle));
        return {x,y,swing,hx,hy,angle,size,ox,oy};
    }
    function stoneProtected(){
        return shieldTime>0||invulnerableTime>0||shazamBusy();
    }
    function incoming(){
        return !!toss?.l.grumpy || pipes.some(p=>p.lifeCity===4&&p.life?.monkey&&p.life.grumpy&&!p.life.done&&(p.life.aim||p.life.grab?.begun&&!p.life.grab.passed));
    }
    // Не начинаем опасный бросок в узкое место и во время других угроз.
    // У уже летящего камня проверяем фактическую защиту в момент касания.
    function skipStone(p,gap){
        return gap<158 || p.pickup?.type==='icecream'||crystalTime>0||waterTime>0||compressionTime>0||
            speedBoostTime>0||routeEffects.active()||drunkTime>0||overeatTime>0||freezeTime>0||deathFreeze>0;
    }
    function monkey(p,l,c,top,bottom,d,speed,dt) {
        if(!l.action||l.done||toss||d>274)return;
        // При отмене замаха банан остаётся в лапе до ухода обезьянки.
        if(l.grumpy?skipStone(p,bottom-top):!needsHealing()){
            if(!l.grumpy)l.keptBanana=true;
            l.done=true;l.wind=0;l.follow=0;return;
        }
        if(!l.aim){
            if(d<206 && !l.grumpy){l.done=true;l.keptBanana=true;return;}
            l.aim={elapsed:0, level:Math.round(flightIntensity())};
        }
        l.aim.elapsed+=dt;
        const remaining=(d-64)/speed-51;
        // Не откладываем бросок камня до момента, когда кисть уже за совой.
        const late=l.grumpy && d<=208;
        const release=l.grumpy?Math.min(remaining,(d-208)/speed):remaining;
        l.wind=smooth(l.aim.elapsed/12)*smooth((release-2)/8);
        l.follow=smooth(l.aim.elapsed/12)*(1-smooth(release/4))*(1-l.wind);
        if(!late && (remaining>0 || l.aim.elapsed<23))return;
        l.done=true;l.wind=0;l.follow=1;
        if(d<139 && !l.grumpy){l.keptBanana=true;return;}
        const pose=monkeyPose(l,routeClock+(p.artVariant||0)%3*1.41);
        const x=c+pose.x+pose.hx+pose.ox, y=top+pose.y+pose.hy+pose.oy;
        const frames=l.grumpy?Math.max(32,(d-117)/speed):(d-62)/speed;
        if(x-owl.x<38 || frames<32){
            if(!l.grumpy)l.keptBanana=true;
            return;
        }
        // Выбранная при броске точка не следует за совой. После неё снаряд летит дальше по дуге.
        const target=top+(bottom-top)*(l.grumpy?.27:.49);
        toss={l,x,y,angle:pose.angle,size:pose.size,x0:x,y0:y,dx:owl.x-x,dy:target-y,age:0,frames:l.grumpy?frames*(1.06-.064*l.aim.level):frames};
        cue('swing');
    }
    function stoneHit() {
        cue('bump');Haptics.flap();
        const color='#FF797E';
        flash={left:25,color};
        if(lives<=.5){handleRunFailure('В сову попал камень');return}
        lives-=.5;
        cityMarkDamage();
        updateLivesHUD();triggerTopHUDPop('heart');StorageManager.save();
        spawnFlyingArrivalFX(owl.x,owl.y,'heart',HALF_HEART_LOSS,color,'fa-heart-crack',null,'Камень');
    }
    function moveToss(dt,transit) {
        const b=toss;
        if(!b)return;
        if(route.current!==4 || (!transit && !b.l.grumpy && shazamBusy())){toss=null;return;}
        const covered=!transit&&b.l.grumpy&&stoneProtected();
        b.age+=dt;
        const u=b.age/b.frames;
        const flight=b.l.grumpy && u<1 ? u+.55*u*(1-u)**2 : u;
        b.x=b.x0+flight*b.dx;b.y=b.y0+b.dy*u+(b.l.grumpy?158:94)*u*(u-1);
        const gone=u>1.85 || b.x< -20 || b.y>height+24;
        if(transit){if(gone)toss=null;return}
        const distance=Math.hypot(b.x-owl.x,b.y-owl.y);
        const scale=owlBodyScale(),sx=b.x-owl.x-OWL_CX*scale,sy=b.y-owl.y-OWL_CY*scale;
        if(b.l.grumpy && shieldTime>0 && Math.hypot(sx,sy)<=owlShieldRadius()*scale+10*b.size){
            shieldBump(Math.atan2(sy,sx),.9);
            medals.combo(2);
            cue('bump');Haptics.flap();b.l.miss=1;toss=null;
            pfAwards.event('stone');
            return;
        }
        if(distance<owl.radius+(b.l.grumpy?4:9)){
            if(covered){b.l.miss=1;toss=null;return;}
            b.l.success=1;
            toss=null; // Снимок при получении награды уже не должен содержать летящий банан.
            if(b.l.grumpy)stoneHit();
            else catchMeal('pizza',b.x,b.y);
        }else if(gone){if(b.l.grumpy&&!covered)FlightRing.add('dodge',1.5,b);b.l.miss=1;toss=null;}
    }
    // У сидящей птицы трель синхронизирована с раскрытием клюва.
    const songs=[
        [[0,1540,2310],[.13,2180,1700],[.37,1530,1980]],
        [[0,1730,2090],[.16,1500,2290],[.31,2110,1800],[.53,1950,1420]],
        [[0,1380,1820],[.19,1800,2320],[.32,2130,1800]]
    ];
    function birds(p,l,d,squeeze,dt){
        for(const b of l.birds){
            if(b.gone)continue;
            const distance=d+b.side*(b.perch?56:16);
            const y=routeGates.birdY(b,p.top+squeeze,p.top+p.gap-squeeze,p.forestVariant||0);
            const limit=b.behavior===1?52:Math.min(96,b.near);
            if(b.behavior!==0 && Math.hypot(distance,owl.y-y+5)<limit) {
                routeGates.takeOff(p,b,squeeze);
                if(b.chirp&&!b.sung)cue('bird',b.tint%3);
                continue;
            }
            if(!b.chirp || b.sung || !b.perch || distance>154 || distance< -42)continue;
            b.songTime=(b.songTime||0)+dt/60;
            b.note=b.note||0;
            const notes=songs[b.tint%3];
            const [when,lo,hi]=notes[b.note];
            if(b.songTime>=when){
                b.openUntil=frame+5;
                const a=AudioFX;
                if(a.sfxGain && a.ctx?.state==='running' && !a.isSfxMuted){
                    const now=a.ctx.currentTime;
                    a._glide(now,.116,lo,hi,.022);
                    a._glide(now+.071,.082,hi,hi*.94,.01);
                }
                if(++b.note===notes.length)b.sung=true;
            }
        }
    }
    function relax(l,dt){
        if(l.shock)l.shock=Math.max(0,l.shock-dt/48);
        if(l.snapped)l.snapped=Math.max(0,l.snapped-dt/23);
        if(l.follow)l.follow=Math.max(0,l.follow-dt/24);
        if(l.miss)l.miss=Math.max(0,l.miss-dt/29);
        if(l.success)l.success=Math.max(0,l.success-dt/39);
    }
    function tick(speed,squeeze,dt,transit=false) {
        if(tutorialSession || !gameActive || dt<=0)return;
        if(flash && (flash.left-=dt)<=0)flash=null;
        if(route.current<3)return;
        if(route.current===3){routeGates.advanceBirds(transit);forestLife.tick(squeeze,dt,transit)}
        moveToss(dt,transit);
        for(const p of pipes){
            const l=p.life;
            if(!l || p.lifeCity!==route.current)continue;
            const c=p.x+p.width/2,d=c-owl.x;
            if(l.hive || l.squirrel)continue;
            if(transit){
                relax(l,dt);
                continue;
            }
            if(l.birds)birds(p,l,d,squeeze,dt);
            // Во время торможения сохраняем актуальную точку головы вплоть до остановки.
            if(l.monkey&&(!l.warnChecked||approachingHint?.source===l)){
                const pose=monkeyPose(l,datePalmMotion.matches&&!l.action?0:routeClock+(p.artVariant||0)%3*1.41);
                warnHazard('monkey',l,c+pose.x*l.side,p.top+squeeze+pose.y);
            }
            if(l.grab){
                JungleHands.tick(p,d,squeeze,speed,dt);
                if(l.miss)l.miss=Math.max(0,l.miss-dt/29);
                if(l.success)l.success=Math.max(0,l.success-dt/39);
                continue;
            }
            if(!l.action)continue;
            if(l.spider && !l.done)warnHazard('web',l,c,p.top+p.gap/2);
            relax(l,dt);
            if(trap?.life===l){
                const top=p.top+squeeze, bottom=p.top+p.gap-squeeze;
                // После потери сердца не даём сове проскользнуть в древесину
                // в период неуязвимости. Сам удар уже учтён обычной физикой.
                if(invulnerableTime>0 && Math.abs(d)<p.width/2+owl.radius){
                    if(owl.y<top+owl.radius){owl.y=top+owl.radius;owl.vy=1.3;}
                    if(owl.y>bottom-owl.radius){owl.y=bottom-owl.radius;owl.vy=-2.2;}
                }
                flex(l,d,top,bottom,dt/trap.pace);
            }
            if(l.done || d>274 || trap)continue;
            const top=p.top+squeeze, bottom=p.top+p.gap-squeeze;
            if(l.spider){web(p,l,d,top,bottom,dt,speed);continue;}
            const harmful=l.grumpy;
            if(shazamBusy() && !harmful){
                l.done=true;l.wind=0;continue;
            }
            if(l.monkey)monkey(p,l,c,top,bottom,d,speed,dt);
        }
    }
    const rock=new Path2D('M-10 1L-6 -7L2 -9L9 -4L10 3L4 9L-6 7Z');
    const banana=new Path2D('M-11 4.5C-3 5.2 4 1.15 5.13 -6.28Q5.3 -7.5 4.25 -10.73Q3.91 -11.9 5.2 -12.35L7.46 -12.93Q8.55 -13.1 8.86 -11.9L9.48 -7.7C14.3 .25 7.3 12.12 -2.94 10.77Q-7.88 10.31 -11.44 7.65Q-13.35 6.35 -11 4.5Z');
    const peel=[
        ['M-11 4.5C-2 5.25 4 1 5.3 -6.9L7 -7.14C6.16 4.48 -.54 8.98 -11 6.47Z','#FFF293'],
        ['M-9.76 7.23C-1 11.46 8.49 5.21 9.55 -5.96C12.81 6.8 1.12 15.43 -9.76 7.23Z','#EF8423'],
        ['M-7.15 7.96C3.77 9.39 9.22 -1.12 8.49 -5.7C9.71 -.17 4.82 11.12 -7.15 7.96Z','#FFB408'],
        ['M4 -11.6L8.57 -12.67Q8.55 -8.87 10.19 -6.61L8.35 -7.18L7.61 -5.41L6.6 -6.44L5 -5.38Z','#A8C833'],
        ['M4 -11.83L8.65 -13.2L8.87 -11.43L4.38 -10.25Z M-12 3.97L-9.05 4.54L-8.54 6.48L-9.92 8.7L-12.72 7Z','#854324'],
        ['M5.66 -10.26L6.46 -10.52L7.05 -7.57L6.35 -7.82Z M-.76 4.24Q3.91 1.81 5.04 -3.22Q5.24 2.02 1.16 4.13Q-.35 4.91 -.76 4.24Z','#FFFFDA'],
        ['M4 6.19a.69 .69 0 1 1 .01 .01 M5.76 4.45a.43 .43 0 1 1 .01 .01 M7 4.96a.45 .45 0 1 1 .01 .01','#AC5021']
    ].map(([d,c])=>[new Path2D(d),c]);
    function object(g,x,y,stone,angle,scale=1) {
        g.save();g.translate(x,y);g.rotate(angle);g.scale(scale,scale);
        g.lineJoin=g.lineCap='round';
        const grad=g.createLinearGradient(-4,-8,3,9);
        grad.addColorStop(0,stone?'#DCB6AF':'#FFF9A8');grad.addColorStop(.6,stone?'#846377':'#FFD333');grad.addColorStop(1,stone?'#46374C':'#FF861D');
        g.fillStyle=grad;g.strokeStyle='#1C1424';g.lineWidth=1.8;
        const path=stone?rock:banana;
        g.fill(path);
        if(!stone){
            g.save();g.clip(banana);
            for(const [shape,c] of peel){g.fillStyle=c;g.fill(shape)}
            g.restore();g.stroke(banana);g.restore();return;
        }
        g.stroke(path);g.beginPath();
        {
            g.moveTo(-9,0);g.lineTo(-2,3);g.lineTo(5,0);g.lineTo(8,-5);g.lineTo(9,3);g.lineTo(4,8);g.lineTo(-6,6);
            g.fillStyle='#42263A80';g.fill();
            g.beginPath();g.moveTo(-6,-4);g.lineTo(-1,-6);g.lineTo(3,-5);
        }
        g.strokeStyle='#FFE8C5';g.lineWidth=1.4;g.stroke();
        function facet(d,fill){
            g.fillStyle=fill;g.fill(new Path2D(d));
        }
        if(stone){
            facet('M-9 1L-6 -6L-1 -8L-3 -2Z','#FFE0B880');
            facet('M-3 -2L-1 -8L7 -4L4 -1Z','#C2A0A9');
            facet('M-2 -1L4 -1L3 3L-2 5Z','#977289');
            facet('M4 0L8 -3L8 3L3 7Z','#513954');
            facet('M-6 2L-2 3L0 1L-2 5Z','#654B68');
            facet('M-4 -1L-2 -2L-3 0Z M1 -4L3 -5L2 -3Z','#FFF4D4');
        }
        g.restore();
    }
    // В проекции сбоку видны вытянутые дуги. Крайние радиусы сходятся на коре,
    // промежуточные опираются на продольные растяжки между спилами.
    const rim=[[-26,0],[-13,0],[4,0],[19,0],[29,0],[27,.21],[24,.38],[22,.54],[22,.74],
               [23,1],[9,1],[-6,1],[-20,1],[-30,1],[-28,.79],[-26,.62],[-25,.46],[-25,.28]];
    function silk(g,l,x,y,c,top,bottom,topTilt,bottomTilt) {
        if(!l.action || (l.done&&!l.snapped))return;
        const caught=trap?.life===l, broken=l.snapped||0;
        const z=broken?1-broken:0;
        const y0=top-15, h=bottom+15-y0;
        const hit=clamp(((broken?l.breakY:owl.y)-y0)/h);
        // Ближняя часть полотна уходит за щёку. Узел, в котором сходятся
        // радиусы, смещается к точке приложения силы, включая наклон спилов.
        const offsets=l.silk?.offset;
        const load=l.silk?.load||0;
        const rest=.41+.075*sin(l.phase*7);
        let contactY=hit;
        for(let i=0;i<2;i++){
            const tilt=topTilt*(1-contactY)+bottomTilt*contactY;
            contactY=clamp(hit+((l.silk?.cy??-1)-slackX(l,hub,contactY)*tilt)/h);
        }
        const center=[hub,rest+(contactY-rest)*load];
        const point=(u,v)=>{
            const sx=slackX(l,u,v);
            const off=sx*(topTilt*(1-v)+bottomTilt*v);
            const py=y0+h*v+off;
            let stretch=0;
            if(offsets){
                // Интерполяция по высоте. Наклон спила учитывается ещё до деформации.
                const t=rows*clamp(v+off/h*4*v*(1-v)), i=Math.min(rows-1,Math.floor(t)), f=t-i;
                const a=offsets[Math.max(0,i-1)], b=offsets[i], q=offsets[i+1], r=offsets[Math.min(rows,i+2)];
                const dx=b+.5*f*(q-a+f*(2*a-5*b+4*q-r+f*(3*(b-q)+r-a)));
                // Дальняя половина поворачивается ребром от натяжения.
                const delta=sx-slackX(l,hub,v);
                const front=delta<=-6?0:delta>=6?delta:(delta+6)**2/24;
                stretch=(dx-.64*front*smooth(dx/23))*(1-z);
            }
            return [c+sx+stretch,py];
        };
        // Дуги и радиусы прогибаются по одной поверхности. При обрыве
        // делим каждую пересечённую нить в месте касания и отпускаем оба конца.
        function strand(a,b,bend,weight,color) {
            const ay=a[1],by=b[1];
            const mu=(a[0]+b[0])*.5*(1-bend)+center[0]*bend;
            const mv=(ay+by)*.5*(1-bend)+center[1]*bend;
            g.beginPath();
            if(!broken&&!caught){
                const start=point(...a),end=point(...b);
                g.moveTo(...start);
                if(bend)g.quadraticCurveTo(...point(mu,mv),...end);
                else g.lineTo(...end);
            }else{
                const height=h*(Math.abs(ay-mv)+Math.abs(by-mv));
                const n=Math.max(bend?5:2,Math.ceil(height/4));
                let prev=-1,control=null;
                for(let j=0;j<=n;j++){
                    const t=j/n,r=1-t;
                    const u=a[0]*r*r+2*mu*r*t+b[0]*t*t;
                    const v=ay*r*r+2*mv*r*t+by*t*t;
                    const side=v<hit?0:1;
                    const w=z*(1+.11*sin(u*.48+v*7));
                    const pt=point(u+z*4*sin(u*1.6+z*9)*sin(v*PI),v+(side-v)*Math.min(1,w));
                    // Скругляем нить через середины отрезков, оставляя концы разрыва свободными.
                    if(!j || (broken && side!==prev)){
                        if(control)g.lineTo(...control);
                        g.moveTo(...pt);
                        control=null;
                    }else{
                        if(control)g.quadraticCurveTo(...control,(control[0]+pt[0])/2,(control[1]+pt[1])/2);
                        control=pt;
                    }
                    prev=side;
                }
                if(control)g.lineTo(...control);
            }
            g.strokeStyle=color;g.lineWidth=weight;g.stroke();
        }
        g.save();
        if(broken)g.globalAlpha*=Math.sqrt(broken);
        const ax=point(l.side<0?(l.upper?-26:-20):19,l.upper?0:1);
        g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(c+l.side*15,y,ax[0],ax[1]);
        g.strokeStyle='#D3ECFFB3';g.lineWidth=1.05;g.stroke();
        for(let i=0;i<rim.length;i++){
            const a=rim[i],b=rim[(i+1)%rim.length];
            strand(center,a,0,i%3?.83:1.04,'#D6EDFFD6');
            if(a[1]!==b[1])strand(a,b,.055,1.12,'#DFF4FFD6');
            else{
                const [px,py]=point(a[0],a[1]);
                g.beginPath();g.arc(px,py,1.22,0,2*PI);g.fillStyle='#F3FEFF';g.fill();
            }
            for(let j=1;j<=6;j++){
                const along=(at,n)=>{
                    const r=(j+.06*sin(n*3.1)+.07*sin(j+n*1.3))/7;
                    return [center[0]+(at[0]-center[0])*r,center[1]+(at[1]-center[1])*r];
                };
                const u=along(a,i),v=along(b,(i+1)%rim.length);
                strand(u,v,.09+.025*cos(i*4),.79,'#CAF0FFAD');
                if((i*3+j*13)%14===0 && !broken){
                    const [px,py]=point(u[0],u[1]);
                    g.beginPath();g.arc(px,py,1+.32*sin(routeClock*3+i),0,2*PI);
                    g.fillStyle='#F2FFFF';g.fill();
                }
            }
        }
        g.restore();
    }
    function overlay() {
        if(!gameActive || tutorialSession || (!toss&&!flash))return;
        const g=ctx;
        g.save();g.lineCap='round';g.lineJoin='round';
        if(toss) {
            const b=toss,u=b.age/b.frames,stone=b.l.grumpy;
            object(g,b.x,b.y,stone,b.angle-u*5,b.size);
        }
        g.translate(owl.x,owl.y);
        if(flash) {
            const f=flash.left/25;
            g.globalAlpha=f;g.strokeStyle=flash.color;g.lineWidth=2*f;
            for(let j=0;j<10;j++){
                g.rotate(PI/5);const r=28+(1-f)*19;
                g.beginPath();g.moveTo(r,0);g.lineTo(r+7*f,0);g.stroke();
            }
        }
        g.restore();
    }
    return {buboSnapshot(){return {recoil,releasePace,trap,toss,flash}},
    buboRestore(data){
        ({recoil,releasePace,trap,toss,flash}=data);
        // Старый снимок мог хранить сам захват без координат нитей.
        if(trap){
            const l=trap.life;
            if(['offset','velocity','contact'].some(k=>l.silk?.[k]?.length!==rows+1))
                l.silk={...l.silk,...webThreads()};
        }
    },
    get incoming(){return incoming()},reset,energy,protectedNow,silence,held,count,tug,pull,tick,overlay,monkeyPose,object,silk,holding:l=>trap?.life===l};
})();
