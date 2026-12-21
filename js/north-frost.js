// Пингвин выбирает одну цель при замахе. Для попадания снаряду ещё надо с ней встретиться.
const NorthFrost=(()=>{
    const ordinary=new Set(['question','coin','drink','mocktail','slowmo','compress']);
    const chance=.26, radius=27;
    function open(it){
        return !!it&&!it.frost&&!it.isMoving&&!it.isCollecting&&!it.collected&&!it.fadeAway&&
            !it.charm&&!it.findTopic&&ordinary.has(it.type)&&!pipePickups.reserved(it);
    }
    function choose(kind,speed,fromX){
        const frames=NORTH_THROW_FRAMES;
        if(!speed||kind!=='snow'&&kind!=='ice'||FlightDice.draw('frost')>=chance)return;
        for(const p of pipes){
            const it=p.pickup;
            if(!open(it)||p.exitFind||p.findCompanion||!items.includes(it))continue;
            if(it.type==='question'&&collected.question>=FLIGHT_GOAL-2)continue;
            const x=it.x-speed*(frames+dtMult);
            if(x<owl.x+100||x>width-33)continue;
            // Меткость меняется у броска. Смещение цели видно по дуге до удара.
            // Снаряд встречает оболочку чуть раньше расчётного центра.
            // Компенсируем движение цели, чтобы были доступны оба бока.
            const lead=Number.isFinite(fromX)?(it.x-fromX)*.10:0;
            const aim=kind==='snow'?lead+Math.sin(17.3*it.floatOffset+1.71)*24:0;
            return {target:it,frames,x:x+aim,y:it.baseY+3.5*Math.sin((frame+frames)*.07+it.floatOffset)};
        }
    }
    // Свой бросок кубика у замёрзшего предмета. Состояние едет вместе
    // с ним в сохранении и не влияет на будущие встречи или награды.
    function roll(s){
        s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;
        return s.seed/4294967296;
    }
    function impact(b,speed,dt){
        const it=b.target;
        if(!open(it)||!items.includes(it))return false;
        const x=it.x-speed*dt, y=it.y;
        if(Math.hypot(x-owl.x,y-owl.y)<skPickupRadius(it)+5)return false;
        const dx=b.x-x,dy=b.y-y;
        if(dx*dx+dy*dy>(radius+10)**2)return false;
        const ice=b.kind==='ice';
        const s=it.frost={kind:b.kind,age:0,hits:0,pulse:0,dx:0,
            vx:ice?Math.max(-1.6,Math.min(1.6,b.dx/60)):0,vy:0,
            angle:Math.atan2(dy,dx),contact:0};
        if(!ice){
            s.seed=((FlightRing.state().origin||0)^Math.imul(0x9E3779B1,Math.floor(it.floatOffset*1048576)))>>>0;
            // Импульс от места попадания. Почти боковой бросок может
            // выбить диск из проёма. Разброс задаётся при замахе.
            const distance=Math.hypot(dx,dy);
            const power=3.62+.47*roll(s);
            s.vx=distance>1e-4?-power*dx/distance:Math.sign(b.dx||1)*power;
            s.vy=distance>1e-4?-power*dy/distance:0;
            s.limit=roll(s)<.44?2:3;
            s.contactX=24*Math.cos(s.angle);
            s.contact=it.y+24*Math.sin(s.angle);
        }
        AudioFX.playFrost(ice?'crack':'snow');
        if(ice)breakOpen(it,s);
        return true;
    }
    function breakOpen(it,s){
        s.crack=s.age;
        it.fadeAway=true;
        s.vy=0;
    }
    function reflect(it,s,nx,ny,depth){
        it.x+=nx*depth;
        it.y+=ny*depth;
        s.dx+=nx*depth;
        const inward=s.vx*nx+s.vy*ny;
        if(inward>=0)return;
        // Теряем часть скорости по нормали, сохраняем скольжение по касательной.
        s.vx-=1.86*inward*nx;
        s.vy-=1.86*inward*ny;
        if(inward>-.32||s.hits&&s.age-s.pulse<3)return;
        s.angle=Math.atan2(-ny,-nx);
        s.contactX=s.dx-radius*nx;
        s.contact=it.y-radius*ny;
        s.pulse=s.age;
        s.hits++;
        if(s.hits>=(s.limit||3)&&(s.age>=50||s.hits>=3)){
            breakOpen(it,s);
            AudioFX.playFrost('crack');
        }else AudioFX.playFrost('tap',s.hits);
    }
    function step(it,speed,squeeze,dt){
        const s=it.frost;
        const last=s.age;
        s.age+=dt;
        it.x-=speed*dt;
        if(s.crack!=null){
            const delay=s.kind==='ice'?8:4;
            if(last<s.crack+delay&&s.age>=s.crack+delay)AudioFX.playFrost('burst');
            it.centerX=it.x;it.centerY=it.y;
            return s.age>=s.crack+delay+28||it.x< -80;
        }
        // Скорость задана относительно движущегося мира. Шаг не длиннее
        // кадра, чтобы при просадке частоты не прошить узкую льдину.
        const steps=Math.ceil(dt),h=dt/steps;
        for(let i=0;i<steps&&s.crack==null;i++){
            const advance=s.vx*h;
            it.x+=advance;
            s.dx+=advance;
            s.vx*=.987**h;
            s.vy=Math.min(5.2,s.vy+.038*h);
            it.y+=s.vy*h;
            for(const p of pipes){
                const hit=routeGates.iceContact(p,it.x,it.y,radius,squeeze);
                if(!hit)continue;
                reflect(it,s,hit.nx,hit.ny,hit.depth);
                break;
            }
        }
        it.centerX=it.x;it.centerY=it.y;
        // Край кадра не является поверхностью. Освобождаем предмет за
        // видимой областью со всеми бликами, без трещин, звука или штрафа.
        const margin=48+Math.max(width,height)*Math.max(0,1/camZoom-1)/2;
        return it.x< -margin||it.x>width+margin||it.y< -margin||it.y>height+margin;
    }
    function cue(g,kind,x,y,age){
        if(age<0||age>1)return;
        g.save();
        g.translate(x,y);
        const t=Math.min(1,age*5,(1-age)*8);
        const f=goalMotion.matches?1:.92+.08*t+.07*Math.sin(age*Math.PI*4);
        g.globalAlpha*=t;
        g.scale(f,f);
        g.beginPath();g.roundRect(-8.5,-11,17,22,8.5);
        g.fillStyle='#19273F';g.fill();
        g.lineWidth=1.55;g.strokeStyle=kind==='bottle'?'#FFE59B':'#C4F9FF';g.stroke();
        g.lineCap='round';g.lineWidth=3.1;g.strokeStyle='#FFE597';
        g.beginPath();g.moveTo(0,-5.7);g.lineTo(0,.8);g.moveTo(0,5.1);g.lineTo(0,5.2);g.stroke();
        g.restore();
    }
    const facets=[[-27,-10],[-18,-23],[-4,-29],[12,-27],[24,-18],[29,-3],[26,12],[15,24],[-1,29],[-16,25],[-26,14],[-30,2]];
    const rim=new Path2D();
    for(const [x,y] of facets)rim.lineTo(x,y);
    rim.closePath();
    const borders=facets.map(([x,y],i)=>{
        const [u,v]=facets[(i+1)%facets.length];
        return new Path2D('M'+x+' '+y+'L'+u+' '+v+'L'+(x+u)*.36+' '+(y+v)*.36+'Z');
    });
    const cracks=[
        new Path2D('M1 -3L-6 -6L-7 -14L-18 -23M-7 -14L-3 -19L-5 -24M1 -3L9 -7L12 -4L18 -9L27 -7'),
        new Path2D('M1 -3L7 5L4 13L10 22L8 27M5 11L-3 15L-4 19M-2 -4L-11 0L-14 8L-26 14'),
        new Path2D('M7 5L14 10L18 8L26 12M-11 0L-18 -5L-28 -7M9 -7L7 -15L12 -27M-3 15L-16 25')
    ];
    const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
    function star(g,x,y,r){
        g.save();g.translate(x,y);g.scale(r,r);
        g.fillStyle='#F8FFFF';
        g.beginPath();g.moveTo(-1,0);g.quadraticCurveTo(0,-.08,0,-1.3);
        g.quadraticCurveTo(0,-.08,1,0);g.quadraticCurveTo(.03,.07,0,1.3);
        g.quadraticCurveTo(-.03,.07,-1,0);g.fill();g.restore();
    }
    function frost(g,s,phase){
        const age=s.age, quiet=goalMotion.matches,ice=s.kind==='ice';
        const k=smooth(age/(ice?3:6));
        g.save();g.globalAlpha*=.25+.75*k;
        g.lineJoin=g.lineCap='round';
        const glass=g.createLinearGradient(-18,-29,11,30);
        glass.addColorStop(0,'#F1FFFFD6');glass.addColorStop(.27,'#65DDF448');
        glass.addColorStop(.53,'#BAFEFF89');glass.addColorStop(.6,'#459FF748');
        glass.addColorStop(1,'#2277DCF5');
        g.fillStyle=glass;g.fill(rim);
        g.lineWidth=3.8;g.strokeStyle='#285287';g.stroke(rim);
        g.lineWidth=1.8;g.strokeStyle='#C8FFFF';g.stroke(rim);
        for(let i=0;i<12;i++){
            g.fillStyle=['#7CDBFFC7','#F4FFFFC9','#2396F1B3','#D9FEFF8B'][i%4];
            g.fill(borders[i]);
        }
        if(!quiet){
            g.save();g.clip(rim);
            g.translate(-41+Math.min(82,age*4.8),0);g.rotate(.39);
            g.fillStyle='#E9FDFF50';g.fillRect(-6,-44,7,88);g.fillRect(4,-44,2,88);g.restore();
        }
        const level=s.crack!=null?3:Math.min(2,s.hits);
        for(let i=0;i<level;i++){
            const t=phase>=0?smooth((phase+1-i*.52)/3):i===level-1?smooth((age-s.pulse+1)/4):1;
            if(t<=0)continue;
            g.setLineDash([35*t,48]);
            g.lineWidth=2.5;g.strokeStyle='#133668C9';g.stroke(cracks[i]);
            g.lineWidth=1.15;g.strokeStyle='#F3FFFF';g.stroke(cracks[i]);
        }
        g.setLineDash([]);
        star(g,-17,-22,quiet?4:4.7+1.6*Math.sin(.28*age));
        star(g,23,13,quiet?2:2.6+Math.sin(.36*age));
        g.restore();
    }
    function crumbs(g,s,y){
        const t=s.age-s.pulse;
        if(t>14||goalMotion.matches)return;
        g.save();
        if(s.hits||s.kind==='snow'&&s.contactX!=null)g.translate((s.contactX??s.dx)-s.dx,s.contact-y);
        else g.translate(24*Math.cos(s.angle),24*Math.sin(s.angle));
        const count=gfxQuality==='low'?5:10;
        g.globalAlpha*=1-smooth(t/14);
        if(s.kind==='snow'&&s.hits&&t<9){
            g.save();
            g.globalAlpha*=1-smooth(t/9);
            const shine=g.createRadialGradient(0,0,0,0,0,19);
            shine.addColorStop(0,'#FFFFFF');shine.addColorStop(.33,'#BCFFFFD6');shine.addColorStop(1,'#52CCFF00');
            g.fillStyle=shine;g.scale(1.34,.57);g.fillRect(-20,-20,40,40);
            g.restore();
            star(g,0,0,5.7*(1-t/9));
        }
        for(let i=0;i<count;i++){
            const a=(s.hits?Math.PI+s.angle:s.angle)+(i%2===0?1:-1)*(.18+.118*i);
            const d=(1.1+(i*19%7)*.5)*t;
            g.save();g.translate(Math.cos(a)*d,Math.sin(a)*d+t*t*.066);g.rotate(a+t*.17);
            g.fillStyle=i%2?'#9CE8FF':'#F7FFFF';
            g.beginPath();
            if(s.kind==='snow'&&s.hits){
                const w=2.3+i%3;
                g.moveTo(-w,-.6);g.lineTo(.6,-1.7);g.lineTo(w,.5);g.lineTo(-1,1.8);g.closePath();
                g.fillStyle=i%2?'#71D3FE':'#DCF9FF';g.strokeStyle='#FCFFFF';g.lineWidth=.68;g.stroke();
            }else g.ellipse(0,0,2.4+i%3,.9+i%3*.45,0,0,Math.PI*2);
            g.fill();g.restore();
        }
        g.restore();
    }
    // Соседние обломки встречаются на изломах тех же прожилок. У каждого
    // свой центр вращения, вес и отблеск кромки, в том числе у мелких осколков.
    const fragments=[
        [[-27,-10],[-18,-23],[-7,-14],[-6,-6],[-11,0],[-18,-5]],
        [[-18,-23],[-4,-29],[12,-27],[7,-15],[9,-7],[1,-3],[-6,-6],[-7,-14]],
        [[12,-27],[24,-18],[27,-7],[18,-9],[12,-4],[9,-7],[7,-15]],
        [[27,-7],[29,-3],[26,12],[18,8],[14,10],[7,5],[1,-3],[9,-7],[12,-4],[18,-9]],
        [[26,12],[15,24],[8,27],[4,13],[7,5],[14,10],[18,8]],
        [[8,27],[-1,29],[-16,25],[-3,15],[4,13]],
        [[-16,25],[-26,14],[-14,8],[-11,0],[-6,-6],[1,-3],[7,5],[4,13],[-3,15]],
        [[-26,14],[-30,2],[-27,-10],[-18,-5],[-11,0],[-14,8]]
    ].map((points,i)=>{
        const shape=new Path2D(),glint=new Path2D();
        let x=0,y=0;
        for(const [a,b] of points){x+=a;y+=b;shape.lineTo(a,b)}
        shape.closePath();x/=points.length;y/=points.length;
        glint.moveTo(...points[0]);glint.lineTo(...points[1]);
        glint.lineTo(x*1.14,y*1.14);glint.closePath();
        const spin=[.076,-.14,.11,-.064,.18,-.173,.092,-.102][i];
        const speed=[2.5,1.58,3.8,2.4,1.6,3.2,1.93,3.5][i]/Math.hypot(x,y);
        return {shape,glint,x,y,spin,vx:x*speed+spin*5,vy:y*speed-.95};
    });
    function shards(g,t,color){
        const quiet=goalMotion.matches,u=t/28;
        if(t<0||u>=1)return;
        g.save();
        const size=quiet?.38:1;
        g.globalAlpha*=1-smooth(u);
        for(let i=0;i<fragments.length;i++){
            const {shape,glint,x,y,spin,vx,vy}=fragments[i];
            const scale=1-smooth((u+.065*(i%3))/.99);
            g.save();
            g.translate(x+size*t*vx,y+size*t*(vy+.093*t));
            g.rotate(t*size*spin);
            g.scale(scale,scale*Math.max(.2,Math.cos(t*spin*.42)));g.translate(-x,-y);
            g.fillStyle=['#81EBFA','#1E97DD','#A0F9FC','#467BCF'][i%4];
            g.fill(shape);g.strokeStyle='#DEFDFF';g.lineJoin='round';g.lineWidth=1.2;g.stroke(shape);
            g.fillStyle=i%3?'#CEFFFF':color;g.fill(glint);
            g.restore();
        }
        if(!quiet&&gfxQuality!=='low'){
            for(let i=0;i<18;i++){
                const v=i*2.4,r=7+i%4*4+(1.6+i%3)*t;
                const x=r*Math.sin(v),y=r*Math.cos(v)+.065*t*t-t;
                if(i%3===0)star(g,x,y,2+i%4);
                else{
                    g.fillStyle=i%2?'#A1F2FF':'#FAFFFF';
                    g.beginPath();g.ellipse(x,y,1,1.8+i%4,v+t*.33,0,Math.PI*2);g.fill();
                }
            }
        }
        g.restore();
    }
    function draw(g,it,paint){
        const s=it.frost, phase=s.crack==null?-1:s.age-s.crack;
        const t=phase-(s.kind==='ice'?8:4);
        g.save();g.translate(it.x,it.y);
        if(t<3){
            g.save();
            const p=s.age-s.pulse;
            const squash=s.kind==='snow'||goalMotion.matches?0:Math.sin(p*.51)*Math.exp(-p*.21);
            g.rotate(s.angle);g.translate(3*squash,0);
            g.scale(1-.27*squash,1+.15*squash);g.rotate(-s.angle);
            if(t>=0)g.globalAlpha*=1-smooth(t/3);
            paint(g,{...it,x:0,y:0});
            frost(g,s,phase);
            g.restore();
        }
        crumbs(g,s,it.y);
        if(t>=0)shards(g,t,routeFood.get(it.type)?.color||'#A6F5FF');
        g.restore();
    }
    return {choose,impact,step,cue,draw};
})();
