// Редкая проделка злой обезьянки вместо броска камня.
// Положение предмета, плечо и запястье вычисляются в системе одного проёма.
const JungleHands=(()=>{
    const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
    const free=it=>!!it&&!it.collected&&!it.missed&&!it.isCollecting&&!it.fadeAway&&!it.charm&&!it.kick&&!it.pipeFall;
    function plan(p){
        const l=p.life,it=p.pickup;
        if(tutorialSession||route.current!==4||!l?.monkey||!l.grumpy||!l.action||!free(it)||
           p.exitFind||p.findCompanion||l.done||l.aim||l.grab||it.frost||it.type==='phantom'||lives<=.5||
           collected.question<3||collected.question>=FLIGHT_GOAL-2||stamina<27||
           routeFauna.protectedNow()||FlightQuiz.guarded)return false;
        // Используем долю уже разыгранной фазы. Потоки предметов и будущих встреч не сдвигаются.
        const n=Math.floor(l.phase*8)%8;
        if(n>2)return false;
        const mode=n?'toss':'take';
        l.side=it.findTopic||Math.floor(l.phase)%2===0?1:-1;
        l.thief=mode;
        l.grab={mode,reach:0,dx:it.x-(p.x+p.width/2),top:0,shift:0,side:l.side};
        it.inPaw=true;
        return true;
    }
    function sound(kind){
        const a=AudioFX;
        if(!a.sfxGain||a.ctx?.state!=='running'||a.isSfxMuted||a.sfxVolume===0)return;
        const t=a.ctx.currentTime;
        if(kind==='hold'){
            a._toneSweep(t,.105,450,285,1900,1000,.059,'triangle',.04);
            a._toneSweep(t+.062,.13,642,780,1940,1340,.042,'sine',.055);
        }else if(kind==='toss'){
            a._noiseBand(t,.176,550,1800,2,.07,.17);
            a._toneSweep(t,.136,792,396,2300,1280,.037,'sine',.08);
        }else a._toneSweep(t,.18,538,840,1200,1740,.045,'triangle',.07);
    }
    function relax(a,dt){
        a.reach=Math.max(0,a.reach-dt/27);
        a.follow=Math.max(0,(a.follow||0)-dt/16);
    }
    function release(it,l,a){
        if(it){delete it.holdingSide;delete it.inPaw}
        a.ended=l.done=true;
    }
    function tick(p,d,sq,speed,dt){
        const l=p.life,a=l.grab,it=p.pickup;
        if(a.ended){relax(a,dt);return}
        if(!it||!it.inPaw||it.collected||it.isCollecting||it.fadeAway||p.exitFind||p.findCompanion||shazamBusy()){
            if(it?.collected)l.miss=1;
            release(it,l,a);return;
        }
        const mid=p.x+p.width/2,cy=p.top+p.gap/2,half=p.gap/2-sq;
        const r=it.radius,flutter=Math.sin(frame*.07+it.floatOffset)*3.5;
        pipePickups.ageContact(it,dt,speed);
        if(!a.begun&&d<=267){
            if(d<212||half<85||routeFauna.protectedNow()||FlightQuiz.guarded||lives<=.5||stamina<18||
               collected.question>=FLIGHT_GOAL-2||collected.question<3){release(it,l,a);return}
            a.begun=true;
        }
        // Даже у летящего пера центр при хвате совпадает с видимым краем.
        if(!a.released){
            a.reach=smooth((264-d)/99);
            const hold=a.reach===1;
            if(hold&&!a.gripped){a.gripped=true;sound('hold')}
            const toss=a.mode==='toss',lift=smooth((165-d)/(toss?30:87));
            const exit=!toss?smooth((-d-r-owl.radius)/57):0;
            const swing=toss?7*lift:4*Math.sin(lift*Math.PI);
            const height=toss?19:Math.max(0,Math.min(it.findTopic?29:56,half-r-13));
            it.liftedByMonkey=lift*height+exit*68;
            it.x=mid+a.dx*(1-a.reach)+l.side*swing;
            it.y=cy+flutter-it.liftedByMonkey;
            if(exit>0){
                it.scale=1-.36*exit;
                if(!a.stolen){a.stolen=true;sound('take');l.success=1}
            }
            const radius=it.radius*(it.scale||1);
            a.shift=(it.x-mid)*l.side;
            a.top=it.y-p.top-sq-Math.sqrt(radius*radius-36);
            if(hold)it.holdingSide=l.side;
            if(toss&&d<=135){
                a.released=true;a.follow=1;a.gripped=false;
                a.dx=it.x-mid;a.dy=it.y-cy;
                a.vx=-l.side*3.22;a.vy=3.12;
                delete it.holdingSide;
                sound('toss');
            }
        }else{
            relax(a,dt);
            // Импульс поперёк проёма. Подшаги не позволяют перескочить торец на медленном кадре.
            const count=Math.ceil(dt),h=dt/count;
            const bound=Math.max(0,half-r);
            for(let i=0;i<count;i++){
                a.dx+=a.vx*h;a.vx*=.949**h;
                a.vy+=.153*h;a.dy+=a.vy*h;
                if(Math.abs(a.dy)>=bound){
                    const side=a.dy>0?1:-1;
                    a.dy=side*bound;
                    if(a.vy*side>0){
                        it.x=mid+a.dx;
                        pipePickups.rebound(it,side,Math.abs(a.vy),cy+a.dy);
                        a.vy*=-.79;a.vx*=-.53;
                        a.bounces=(a.bounces||0)+1;
                    }
                }
            }
            it.x=mid+a.dx;it.y=cy+a.dy;it.liftedByMonkey=-a.dy;
        }
        it.centerX=it.x;it.centerY=it.y;it.pawFrame=frame;
        if(it.x<owl.x-it.radius-owl.radius)a.passed=true;
    }
    // Ладонь и большой палец остаются у запястья. На лицевой стороне
    // диска видны только согнутые пальцы с общей светлой кромкой.
    function grip(g,it){
        if(!it.holdingSide||it.collected||it.radius<10)return;
        const r=it.radius*(it.scale||1);
        g.save();g.translate(it.x+6*it.holdingSide,it.y-Math.sqrt(r*r-36));
        g.scale(it.holdingSide,1);g.rotate(.26);
        g.fillStyle='#FEB26B';g.strokeStyle='#281328';g.lineWidth=1.2;
        g.fill(fingers);g.stroke(fingers);
        g.strokeStyle='#994426';g.lineWidth=.85;g.lineCap='round';g.stroke(creases);
        g.strokeStyle='#FFE9AB';g.stroke(light);
        g.restore();
    }
    const fingers=new Path2D('M-4.9 .1Q-4.4 -4 -.2 -4.1Q4.6 -4.3 5.2 .3L5.1 2.1Q4.6 4.7 2 3Q1 5.7 -1.5 3.62Q-4 5 -4.75 2.45Z');
    const creases=new Path2D('M-1.6 3.45L-1.7 .3M2 3L1.8 .12');
    const light=new Path2D('M-3.38 .15L-3.31 1.24M.1 .1L.17 1.8M3.55 .05L3.65 .91');
    return {plan,tick,grip};
})();
