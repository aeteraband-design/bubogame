// Встреча происходит на фронте струи или при касании шара.
// Состояние хранится на самом значке и исчезает вместе с ним.
const pipePickups = (() => {
    const feather = it => it.type==='stamina' || it.type==='infinite';
    const available = it => !it.collected && !it.pipeFall && !it.kick && !PIPE_HAZARDS.includes(it.type);
    function jet(it,p,ice) {
        if (!available(it) || it.lastJet===p || !cityPipesActive() || shazamBusy()) return;
        if (feather(it)) {
            it.lastJet=p;
            it.drift=ice ? 2 : 2.8+.28*flightIntensity();
            return;
        }
        if (p.pickup!==it) return;
        it.pipeFall={p,ice,age:0,vy:ice?0:3+flightIntensity(),y:it.y};
    }
    function fire(c) {
        if (c.struck || !cityPipesActive()) return;
        for (const it of items) {
            if (!available(it) || it.fireHit) continue;
            const dx=it.x-c.x, dy=it.y-c.y, radius=it.radius+6;
            if (dx*dx+dy*dy>radius*radius) continue;
            c.struck=true;
            it.fireHit=true;
            const side=Math.max(-1,Math.min(1,dx/radius));
            if (feather(it)) {
                it.drift=c.d*4;
                it.sway=side*2;
            } else {
                const sign=dx<0?-1:1;
                it.kick={vx:side*3+sign*.8,vy:c.d*(3.8-Math.abs(side)),spin:sign*.075};
            }
            crystalBurst(c.x,c.y,5);
            break;
        }
    }
    function step(it,speed,sq) {
        const dt=dtMult;
        if (snowJetTime>0 && snowJetStrength()>0 && available(it)) {
            for (const p of pipes) {
                if (p.x>width+40 || Math.abs(it.x-p.x-p.width/2)>snowJetWidth(p,flightIntensity())/2+it.radius) continue;
                const top=p.top+sq;
                if (it.y>top && it.y<height-p.bottom-sq && it.y-it.radius<=top+(SNOWJET.SEC*60-snowJetTime)*8) jet(it,p,true);
            }
        }
        if (it.drift || it.offset || it.sway) {
            it.offset=((it.offset||0)+(it.drift||0)*dt)*Math.pow(.965,dt);
            it.drift*=Math.pow(.945,dt);
            it.x+=(it.sway||0)*dt;
            it.sway=(it.sway||0)*Math.pow(.93,dt);
            it.y+=Math.max(-38,Math.min(38,it.offset));
            const p=pipes.find(p=>it.x>p.x-it.radius && it.x<p.x+p.width+it.radius);
            if(p) it.y=Math.max(p.top+sq+it.radius,Math.min(height-p.bottom-sq-it.radius,it.y));
        }
        if (it.kick) {
            const k=it.kick;
            it.x+=k.vx*dt;
            k.vx*=Math.pow(.987,dt);
            k.vy+=.038*dt;
            it.baseY+=k.vy*dt;
            it.angle=(it.angle||0)+k.spin*dt;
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
            f.age+=dt;
            const bottom=height-f.p.bottom-sq;
            it.x=f.p.x+f.p.width/2;
            if (!f.ice || f.age>19) {
                f.vy+=dt*(f.ice ? .31 : .37+.07*flightIntensity());
                f.y+=f.vy*dt;
            }
            it.y=f.y;
            if (f.ice && it.y+it.radius>=bottom) {
                for(let i=0;i<13;i++) iceShards.push({
                    x:it.x+(Math.random()-.5)*36,y:bottom-4,
                    vx:(Math.random()-.5)*5-speed,vy:-1-Math.random()*4,g:.23,
                    size:3+Math.random()*5,rot:Math.random()*6,vr:Math.random()*.3,
                    life:1,decay:.033,color:i%2?'#b9efff':'#70caff'
                });
                return true;
            }
            if (!f.ice) {
                f.edge=bottom;
                if (it.y>=bottom+it.radius) {
                    waterSplash(it.x,bottom,9,-Math.PI/2,2,3);
                    return true;
                }
            }
        }
        it.centerX=it.x;
        it.centerY=it.y;
        return false;
    }
    return {jet,fire,step};
})();
