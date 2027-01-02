// Встреча происходит на фронте струи или при касании шара.
// Состояние хранится на самом значке и исчезает вместе с ним.
const pipePickups = (() => {
    const feather = it => it.type==='stamina' || it.type==='infinite';
    const loose = it => !it.fadeAway && !it.collected && !it.missed && !it.pipeFall && !it.kick;
    // Под струю не подставляем гарантированную награду или её источник.
    // Случайное попадание огненного шара может отразить любой видимый значок.
    const available = it => loose(it) && !it.findTopic && !PIPE_HAZARDS.includes(it.type);
    let charge=null, wash=null;
    const quiet=()=>cityPipesActive() && !!(charge || waterTime>0);
    function reset() { charge=null; wash=null; }
    const reserved=it=>wash?.item===it;
    function detach(p) {
        if(wash?.pipe===p)wash=null;
        if(charge?.target===p)charge.target=null;
    }
    // Сначала создаётся обычный предмет в следующем проёме. Он остаётся
    // доступен, если каплю пропустили. Пустую трубу из старой партии не заполняем.
    function prepare(p) {
        if(p.wardrobe||!charge)return;
        charge.target=p;
        const it=p.pickup;
        if(!it || it.isMoving || !available(it) || !items.includes(it))return;
        wash={item:it,pipe:p,elapsed:0};
    }
    function followsDrop(p) {
        if(!cityPipesActive())return false;
        if(charge&&!charge.target)return true;
        const prev=pipes[pipes.length-2];
        return prev!==p && prev?.pickup?.type==='water' && !prev.pickup.pipeFall;
    }
    function spawnTarget(p) {
        flightGaps.next(true);
        const type=rollPipeItemType(false,false,true);
        spawnPipeItem(p,type);
        routeGates.populate(p,false);
        recordPickup(type,p.pickup);
        if(charge&&!charge.target)prepare(p);
    }
    function prime(source,speed) {
        if (!cityPipesActive()) return;
        const origin=pipes.find(p=>p.pickup===source);
        const next=pipes.find(p=>!p.wardrobe&&p.x>(origin?.x ?? source.x)+50);
        const distance=(next ? next.x+next.width/2 : source.x+FLIGHT_PIPE_STEP)-owl.x;
        // Дать струе дойти до значка и смыть его до встречи с совой.
        const lead=58-16*flightIntensity()/5;
        const wait=Math.max(16,Math.min(115,distance/speed-lead));
        charge={wait,lead,duration:wait,target:null};
        // Уже запланированные пустые проёмы сохраняются. Предметы вдалеке
        // смывает только настоящая струя, когда долетит до них.
        flightGaps.afterWater=true;
        if(next)prepare(next);
        try { AudioFX.playJetCharge(wait/60); Haptics.powerup(); } catch {}
    }
    function advance(speed) {
        if (!charge) return;
        charge.wait-=dtMult;
        const p=charge.target;
        if (!p || p.x+p.width/2>width-30) return;
        if (charge.wait>0 && p.x+p.width/2-owl.x>charge.lead*speed) return;
        charge=null;
        registerWater();
    }
    function shake(pipe) {
        if (pipe.wardrobe || (!charge && !(waterTime>0 && pipe._wFlow))) return 0;
        // Только смещение рисунка. Одна фаза при наборе давления и после открытия струи.
        const wave=Math.sin(frame*.94+pipe.top);
        if(charge){
            const progress=Math.min(1,1-charge.wait/charge.duration);
            return (.5+1.6*progress)*wave;
        }
        const surge=Math.max(0,1-(WATERFX.SEC*60-waterTime)/22);
        return (1.45+.65*surge)*Math.min(1,waterTime/15)*wave;
    }
    function spawnQuiet(p) {
        if(p.wardrobe)return;
        if(charge&&!charge.target){spawnTarget(p);return}
        // Счётчики вопросов и кристаллов идут, перо остаётся доступным.
        const due=FlightSupply.waterBreak&&pickupHistory.recent.length>=3&&pickupHistory.recent.slice(0,3).every(t=>!t);
        // Если струя длится дольше трёх пауз, четвёртый проём сразу
        // создаётся с летящим пером. Струя может его отбить.
        const type=rollPipeItemType(false,true)||(due?'stamina':null);
        if (type) spawnPipeItem(p,type);
        routeGates.populate(p,true);
        recordPickup(type||null);
    }
    // Нормаль к кромке останется прежней, даже если знак отлетит в сторону.
    function press(it,kind,x,y) {
        const angle=Math.atan2(y,x);
        const px=it.x+Math.cos(angle)*it.radius,py=it.y+Math.sin(angle)*it.radius;
        it.dent={kind,angle,t:0,px,py};
        if(kind==='water')waterSplash(px,py,goalMotion.matches||gfxQuality==='low'?3:6,angle,2.7,2.1,1,1.12);
        AudioFX.playTokenContact(kind);
    }
    // Только визуальный отклик и звук. Скорость меняет физика конкретного столкновения.
    function rebound(it,dir,velocity,limit=it.y){
        if(it.collected||it.fadeAway||velocity<.62)return;
        if(it.dent?.kind==='rim'&&it.dent.t<6)return;
        it.dent={kind:'rim',angle:dir*Math.PI/2,t:0,power:Math.min(1,.48+velocity*.16),px:it.x,py:limit+it.radius*dir};
        AudioFX.playTokenContact('rim');
    }
    function ageContact(it,dt,speed){
        const h=it.dent;
        if(!h)return;
        if(Number.isFinite(h.px))h.px-=speed*dt;
        if((h.t+=dt)>=19)delete it.dent;
    }
    function washDown(it,p,ox=0,oy=-1){
        it.pipeFall={p,dir:1,kind:'water',vy:3+flightIntensity(),y:it.y};
        press(it,'water',ox,oy);
    }
    function jet(it,p,ox=0,oy=-1) {
        if (!available(it) || it.lastJet===p || !cityPipesActive() || shazamBusy()) return;
        if (feather(it)) {
            // Реакция должна начаться в кадре, когда перо уже видно целиком.
            if (it.x>width-it.radius) return;
            it.lastJet=p;
            press(it,'water',ox,oy);
            it.drift=5.5+.25*flightIntensity();
            return;
        }
        if (p.pickup!==it) return;
        washDown(it,p,ox,oy);
    }
    function knock(it,dx,dy,radius,dir) {
        it.fireHit=true;
        const side=Math.max(-1,Math.min(1,dx/radius));
        if (feather(it)) {
            it.drift=dir*5;
            it.sway=side*2;
        } else {
            const sign=Math.max(-1,Math.min(1,dx/4));
            // Майка остаётся в своём окне подбора. Возврат в десятом проёме
            // по-прежнему определён самим проходом, а не случайным ударом.
            it.kick=it.findTopic?{vx:0,vy:dir*2.35,home:it.baseY}:
                {vx:side*3+sign*.8,vy:dir*(3.8-Math.abs(side))};
        }
        press(it,'fire',-dx,dy?-dy:-dir);
    }
    // Проверяем весь путь корпуса за кадр, включая рывки при низком FPS.
    function ram(it,x,y,dx,dy){
        if(!loose(it)||it.fireHit||it.isCollecting||it.recovered||it.x>width-it.radius)return false;
        const u=Math.max(0,Math.min(1,((it.x-x)*dx+(it.y-y)*dy)/(dx*dx+dy*dy||1)));
        const rx=it.x-x-u*dx,ry=it.y-y-u*dy,r=it.radius+15;
        if(rx*rx+ry*ry>r*r)return false;
        knock(it,rx,ry,r,Math.sign(ry)||Math.sign(dy)||1);
        return true;
    }
    function fire(c,advance=0) {
        if (c.struck || !cityPipesActive()) return;
        for (const it of items) {
            if (reserved(it) || !loose(it) || it.fireHit || it.x>width-it.radius) continue;
            // Шары уже передвинулись на шаг мира, предметы ещё нет.
            const dx=it.x-advance-c.x, dy=it.y-c.y, radius=it.radius+6;
            if (dx*dx+dy*dy>radius*radius) continue;
            c.struck=true;
            knock(it,dx,dy,radius,c.d);
            break;
        }
    }
    // Если весь диск проходит между бортиками, он уходит за переднюю
    // кромку устья. Зацепив край, сохраняет обычный упругий отскок.
    function fitsMouth(it,p){
        return !it.findTopic&&!p.wardrobe&&Math.abs(it.x-p.x-p.width/2)+it.radius<=p.width/2-5;
    }
    function enter(it,p,dir,vy,y){
        if(!it.fireHit||it.pipeFall||vy<=0||!fitsMouth(it,p))return false;
        const dx=it.x-p.x-p.width/2;
        it.pipeFall={p,dir,kind:'fire',dx,vy:Math.max(2.6,vy),y};
        delete it.kick;delete it.drift;delete it.sway;delete it.offset;
        AudioFX.playTokenContact('sink');
        return true;
    }
    function sink(it,f,dt,sq){
        const p=f.p,dir=f.dir||1;
        const edge=dir>0?height-p.bottom-sq:p.top+sq;
        f.dx=(f.dx||0)*.88**dt;
        it.x=p.x+p.width/2+f.dx;
        f.vy+=dt*(f.kind==='fire'?.16:.37+.07*flightIntensity());
        f.y+=dir*f.vy*dt;
        it.y=f.y;f.edge=edge;
        it.centerX=it.x;it.centerY=it.y;
        if((it.y-edge)*dir<it.radius)return false;
        if(reserved(it))wash=null;
        if(f.kind!=='fire')waterSplash(it.x,edge,9,-Math.PI/2,2,3);
        return true;
    }
    function step(it,speed,sq) {
        const dt=dtMult;
        ageContact(it,dt,speed);
        if (it.fadeAway) {
            it.fadeAway-=dt;
            it.scale=Math.max(0,it.fadeAway/12);
            return it.fadeAway<=0;
        }
        // Не зависим от того, пересекла ли отдельная капля значок между кадрами.
        if (reserved(it) && !it.pipeFall && !charge) {
            wash.elapsed+=dt;
            if (wash.elapsed>=24-2*flightIntensity()) {
                washDown(it,wash.pipe);
            }
        }
        if(it.pipeFall)return sink(it,it.pipeFall,dt,sq);
        if (it.drift || it.offset || it.sway) {
            it.offset=((it.offset||0)+(it.drift||0)*dt)*Math.pow(.979,dt);
            it.drift*=Math.pow(.945,dt);
            it.x+=(it.sway||0)*dt;
            it.sway=(it.sway||0)*Math.pow(.93,dt);
            it.y+=Math.max(-51,Math.min(51,it.offset));
            const p=pipes.find(p=>it.x>p.x-it.radius && it.x<p.x+p.width+it.radius);
            let side=0;
            if(p){
                const lo=p.top+sq+it.radius,hi=height-p.bottom-sq-it.radius;
                side=it.y<lo?-1:it.y>hi?1:0;
                if(side&&side!==it.rimSide){
                    const limit=side<0?lo:hi;
                    if(enter(it,p,side,it.drift*side,limit))return sink(it,it.pipeFall,dt,sq);
                    rebound(it,side,Math.abs(it.drift||0)+1,limit);
                    if(it.drift*side>0)it.drift*=-.59;
                }
                it.y=Math.max(lo,Math.min(hi,it.y));
            }
            it.rimSide=side;
        }
        if (it.kick) {
            const k=it.kick;
            it.x+=k.vx*dt;
            k.vx*=Math.pow(.987,dt);
            if(Number.isFinite(k.home))k.vy=(k.vy+(k.home-it.baseY)*.025*dt)*.95**dt;
            else k.vy+=.038*dt;
            it.baseY+=k.vy*dt;
            for (const p of pipes) {
                if (it.x<p.x-it.radius || it.x>p.x+p.width+it.radius) continue;
                const a=p.top+sq+it.radius,b=height-p.bottom-sq-it.radius;
                if (it.baseY<a || it.baseY>b) {
                    const side=it.baseY<a?-1:1;
                    if(enter(it,p,side,k.vy*side,side<0?a:b))return sink(it,it.pipeFall,dt,sq);
                    rebound(it,side,k.vy*side,side<0?a:b);
                    it.baseY=Math.max(a,Math.min(b,it.baseY));
                    k.vy*=-.6;
                }
            }
            it.y=it.baseY;
            if (it.y>height+40 || it.y< -40) return true;
        }
        it.centerX=it.x;
        it.centerY=it.y;
        return false;
    }
    return {buboSnapshot(){return {charge,wash}},
    buboRestore(data){({charge,wash}=data);},
    followsDrop,spawnTarget,detach,reserved,shake,jet,fire,ram,fitsMouth,step,rebound,ageContact,prime,quiet,advance,spawnQuiet,reset};
})();
