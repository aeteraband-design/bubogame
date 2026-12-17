// Встреча происходит на фронте струи или при касании шара.
// Состояние хранится на самом значке и исчезает вместе с ним.
const pipePickups = (() => {
    const feather = it => it.type==='stamina' || it.type==='infinite';
    const available = it => !it.fadeAway && !it.collected && !it.pipeFall && !it.kick && !PIPE_HAZARDS.includes(it.type);
    let charge=null, wash=null;
    const quiet=()=>cityPipesActive() && !!(charge || waterTime>0);
    function reset() { charge=null; wash=null; }
    const reserved=it=>wash?.item===it;
    function prepare(p) {
        // Пустой проём или улетевшее перо — оставляем под струёй обычную монету.
        if (!p.pickup || p.pickup.isMoving || !available(p.pickup) || !items.includes(p.pickup)) {
            spawnPipeItem(p,'coin');
        }
        wash={item:p.pickup,pipe:p,elapsed:0};
        charge.target=p;
    }
    function prime(source,speed) {
        if (!cityPipesActive()) return;
        const origin=pipes.find(p=>p.pickup===source);
        const next=pipes.find(p=>p.x>(origin?.x ?? source.x)+50);
        const distance=(next ? next.x+next.width/2 : source.x+FLIGHT_PIPE_STEP)-owl.x;
        // Дать струе дойти до значка и смыть его до встречи с совой.
        const lead=58-16*flightIntensity()/5;
        const wait=Math.max(16,Math.min(115,distance/speed-lead));
        charge={wait,lead,duration:wait,target:null};
        flightGaps.reset(true);
        if (next) {
            prepare(next);
            // На широком экране часть следующих труб уже в кадре.
            for (const p of pipes) {
                const it=p.pickup;
                if (p.x>next.x && it && !it.isMoving && !it.collected) it.fadeAway=12;
            }
        }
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
        if (!charge) return 0;
        const age=charge.duration-charge.wait;
        return (.3+1.05*Math.min(1,age/charge.duration))*Math.sin(age*1.35+pipe.top);
    }
    function spawnQuiet(p) {
        // Счётчики вопросов и кристаллов идут, перо остаётся доступным.
        const type=rollPipeItemType(false,true);
        if (type) spawnPipeItem(p,type);
        if (charge && !charge.target) prepare(p);
        routeGates.populate(p,true);
        recordPickup(p.pickup?.type || null);
    }
    function jet(it,p) {
        if (!available(it) || it.lastJet===p || !cityPipesActive() || shazamBusy()) return;
        if (feather(it)) {
            // Реакция должна начаться в кадре, когда перо уже видно целиком.
            if (it.x>width-it.radius) return;
            it.lastJet=p;
            it.drift=5.5+.25*flightIntensity();
            return;
        }
        if (p.pickup!==it) return;
        it.pipeFall={p,vy:3+flightIntensity(),y:it.y};
    }
    function fire(c) {
        if (c.struck || !cityPipesActive()) return;
        for (const it of items) {
            if (reserved(it) || !available(it) || it.fireHit || it.x>width-it.radius) continue;
            const dx=it.x-c.x, dy=it.y-c.y, radius=it.radius+6;
            if (dx*dx+dy*dy>radius*radius) continue;
            c.struck=true;
            it.fireHit=true;
            const side=Math.max(-1,Math.min(1,dx/radius));
            if (feather(it)) {
                it.drift=c.d*5;
                it.sway=side*2;
            } else {
                const sign=dx<0?-1:1;
                it.kick={vx:side*3+sign*.8,vy:c.d*(3.8-Math.abs(side))};
            }
            crystalBurst(c.x,c.y,5);
            break;
        }
    }
    function step(it,speed,sq) {
        const dt=dtMult;
        if (it.fadeAway) {
            it.fadeAway-=dt;
            it.scale=Math.max(0,it.fadeAway/12);
            return it.fadeAway<=0;
        }
        // Не зависим от того, пересекла ли отдельная капля значок между кадрами.
        if (reserved(it) && !it.pipeFall && !charge) {
            wash.elapsed+=dt;
            if (wash.elapsed>=24-2*flightIntensity()) {
                it.pipeFall={p:wash.pipe,vy:3+flightIntensity(),y:it.y};
            }
        }
        if (it.drift || it.offset || it.sway) {
            it.offset=((it.offset||0)+(it.drift||0)*dt)*Math.pow(.979,dt);
            it.drift*=Math.pow(.945,dt);
            it.x+=(it.sway||0)*dt;
            it.sway=(it.sway||0)*Math.pow(.93,dt);
            it.y+=Math.max(-51,Math.min(51,it.offset));
            const p=pipes.find(p=>it.x>p.x-it.radius && it.x<p.x+p.width+it.radius);
            if(p) it.y=Math.max(p.top+sq+it.radius,Math.min(height-p.bottom-sq-it.radius,it.y));
        }
        if (it.kick) {
            const k=it.kick;
            it.x+=k.vx*dt;
            k.vx*=Math.pow(.987,dt);
            k.vy+=.038*dt;
            it.baseY+=k.vy*dt;
            for (const p of pipes) {
                if (it.x<p.x-it.radius || it.x>p.x+p.width+it.radius) continue;
                const a=p.top+sq+it.radius,b=height-p.bottom-sq-it.radius;
                if (it.baseY<a || it.baseY>b) {
                    it.baseY=Math.max(a,Math.min(b,it.baseY));
                    k.vy*=-.6;
                }
            }
            it.y=it.baseY;
            if (it.y>height+40 || it.y< -40) return true;
        }
        const f=it.pipeFall;
        if (f) {
            const bottom=height-f.p.bottom-sq;
            it.x=f.p.x+f.p.width/2;
            f.vy+=dt*(.37+.07*flightIntensity());
            f.y+=f.vy*dt;
            it.y=f.y;
            f.edge=bottom;
            if (it.y>=bottom+it.radius) {
                if (reserved(it)) wash=null;
                waterSplash(it.x,bottom,9,-Math.PI/2,2,3);
                return true;
            }
        }
        it.centerX=it.x;
        it.centerY=it.y;
        return false;
    }
    return {reserved,shake,jet,fire,step,prime,quiet,advance,spawnQuiet,reset};
})();
