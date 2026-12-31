// Движущиеся детали панорам. Время в секундах, координаты те же, что у исходных рисунков.
const routeMotion=(()=>{
    const {sin,cos,PI}=Math, tau=2*PI;
    const random=cityRng(48619);
    const seeds=Array.from({length:240},()=>({p:random(),x:random()-.5,s:random(),a:random()*tau}));
    const brushes=new Map();
    let t,opacity,lo,hi,step,moon,moonLight;
    const wrap=v=>v-Math.floor(v);
    function sprite(key,w,h,paint) {
        if(!brushes.has(key)){
            const c=document.createElement('canvas');
            c.width=w;c.height=h;
            paint(c.getContext('2d'),w,h);
            brushes.set(key,c);
        }
        return brushes.get(key);
    }
    // Границы считаем один раз на план. При наклоне камеры не отсекаем.
    let hazeLeft=-Infinity,hazeRight=Infinity;
    function haze(col,x,y,w,h,a) {
        if(a<=.003)return;
        ctx.globalAlpha=opacity*a;
        if(x+w<hazeLeft || x-w>hazeRight)return;
        let c=brushes.get(col);
        if(!c)c=sprite(col,96,96,g=>{
            const f=g.createRadialGradient(48,48,0,48,48,48);
            f.addColorStop(0,col);f.addColorStop(.4,col+'85');f.addColorStop(1,col+'00');
            g.fillStyle=f;g.fillRect(0,0,96,96);
        });
        ctx.drawImage(c,x-w,y-h,w*2,h*2);
    }

    // Compose narrow beams offscreen. Only two screen blends touch the game canvas.
    const curtains=[];
    function aurora(){
        const k=ctx.globalAlpha,time=routeClock,unit=height/540;
        const level=getDifficultyIndex(), span=width/unit;
        const low=gfxQuality==='low',high=gfxQuality==='high';
        const w=Math.min(1536,Math.ceil(span*(low ? .8 : high ? 1.9 : 1.35)));
        const h=236, tick=Math.floor(time*(low?15:high?30:24));
        ctx.save();ctx.scale(unit,unit);
        ctx.globalCompositeOperation='screen';
        ctx.globalAlpha=Math.min(1,k/.4);
        for(let i=1;i>=0;i--){
            const c=curtains[i]??=document.createElement('canvas');
            if(c.width!==w||c.height!==h){c.width=w;c.height=h;c.tick=null}
            if(c.tick!==tick||c.level!==level||c.span!==span){
                const g=c.getContext('2d');
                g.clearRect(0,0,w,h);
                paintCurtain(g,i,level,time,unit,span/w,w);
                c.tick=tick;c.level=level;c.span=span;
            }
            ctx.drawImage(c,0,0,span,h);
        }
        ctx.restore();
    }
    function paintCurtain(layer,i,level,time,unit,dx,w){
        const p=level/(ROUND_GOAL-1);
        const key='aurora'+level+'-'+i;
        const beam=sprite(key,24,360,(g,w,h)=>{
            const f=g.createLinearGradient(0,0,0,h);
            const colors=i?['#8556FC','#B167FF','#F189FF','#DD70FF','#C756FF','#FF467C','#FF364D']:['#54FFB3','#59FBD5','#6EFBE7','#6EFFD2','#70FFC0','#90FFC7','#97FFF2'];
            f.addColorStop(0,'#1D285500');f.addColorStop(.33,(level>=5?'#FC2E58':i?'#735FFF':'#148CC4')+'33');
            f.addColorStop(.67,colors[level]+'AA');f.addColorStop(.83,colors[level]+'F5');
            f.addColorStop(.86,!i&&level>=2?'#FF79E8BE':colors[level]+'BE');
            f.addColorStop(.91,colors[level]+'32');f.addColorStop(1,'#12368800');
            g.fillStyle=f;g.fillRect(0,0,w,h);
        });
        for(let j=0;j<w;j++){
            const x=j*dx;
            const a=(x+cityOffset*.045/unit)/68+time*(i?-.09:.12)+i*3.1;
            const f=a+(.28+p*.38)*sin(a*1.65+time*.33)+.14*sin(a*3.6-time*.29);
            const y=(i?101:144)+(17+p*17)*cos(f*1.15)+14*sin(2*f+.6)+p*7*cos(4*f);
            const l=(i?154:129)+19*cos(a*3)+8*sin(12*a)+p*17;
            const power=(.77+.22*sin(a*3.4+time*.54))*(.86+.06*cos(45*a+7*sin(4*a))+.046*sin(139*a)+.047*cos(a*187));
            layer.globalAlpha=Math.min(1,.4*power*(i?1.52:1.9));
            layer.drawImage(beam,j,y-l*.84,1,l);
        }
    }
    function frame(id,off,unit) {
        t=routeClock;
        step=gfxQuality==='low'?3:gfxQuality==='medium'?2:1;
        lo=off/unit;hi=lo+width/unit;
        opacity=ctx.globalAlpha;
        const pos=window.__moonPos;
        moon=lo+(pos?pos[0]+pos[2]*.5:width*.8)/unit;
        moonLight=(.31+.69*Math.max(0,moonPhase))*(1-stormCover*.9);
        ctx.save();
        ctx.translate(-off,id==='north'?-northLift():(id==='forest'||id==='jungle'||id==='desert')?60*unit:0);
        ctx.scale(unit,unit);
        hazeLeft=-Infinity;hazeRight=Infinity;
        if(id==='forest'){
            const m=ctx.getTransform();
            if(!m.b&&!m.c&&m.a>0){
                hazeLeft=(-2-m.e)/m.a;
                hazeRight=(ctx.canvas.width+2-m.e)/m.a;
            }
        }
    }
    // Дорожка расходится к зрителю. Всплески колеблются в обе стороны вокруг источника.
    function reflection(x,y,len,spread,col,strength,phase=0) {
        if(x<lo-spread*1.6 || x>hi+spread*1.6 || strength<.015)return;
        haze(col,x,y+len*.28,spread*.92,len*.34,.16*strength);
        const count=Math.ceil(Math.min(135,len*.78+10));
        ctx.fillStyle=col;
        for(let j=0;j<count;j+=step){
            const q=seeds[j],v=(j+q.p)/count;
            const wave=sin(v*23-t*1.65+phase), f=.5+.5*cos(q.a+t*(1.9+q.s*1.5)+wave);
            const a=strength*(.2+.8*f*f)*(1-.88*v);
            if(a<.045)continue;
            const w=(.14+q.s*.33)*spread*(.64+v*.78)*(.52+.64*f);
            const dx=spread*(q.x*(.52+1.18*v)+wave*.095+.12*sin(q.a+t*1.4));
            ctx.globalAlpha=opacity*a;
            ctx.fillRect(x+dx-w*.5,y+len*v+.75*wave,w,.5+.74*q.p+.26*v);
        }
    }
    function moonPath(y,depth){
        reflection(moon,y,depth,32,'#CCDFFF',.78*moonLight,.3);
        reflection(moon,y+2,depth*.72,19,'#FFF1BA',.62*moonLight,2);
    }
    const warmth=u=>.5+.5*sin(t*.94+u)*sin(t*1.43+u*.36);
    // Неподвижная луна и смещающийся берег отражаются в разных системах координат.
    function lagoon(id,off,unit){
        frame(id,off,unit);
        const forest=id==='forest',y=forest?390:386;
        const water=sprite(id+'Water',4,420,(g,w,h)=>{
            const f=g.createLinearGradient(0,0,0,h);
            f.addColorStop(0,NIGHT_SCENES[id].bank);f.addColorStop(.5,'#211943');f.addColorStop(1,'#0C1028');
            g.fillStyle=f;g.fillRect(0,0,w,h);
        });
        ctx.drawImage(water,lo,y,hi-lo,600-y);
        moonPath(y+3,180);
        for(let base=Math.floor((lo-80)/1000)*1000;base<=hi+80;base+=1000){
            ctx.fillStyle=forest?'#AACBFF':'#71F5EE';
            for(let j=0;j<seeds.length;j+=step){
                const q=seeds[j],x=base+(q.x+.5)*1000;
                if(x<lo-19 || x>hi+9)continue;
                const wave=sin(t*1.36+q.a);
                ctx.globalAlpha=opacity*(.11+.095*wave)*(1-q.p*.75);
                ctx.fillRect(x+wave*3,y+1+q.p*174+wave,3+q.s*12,.56+q.p*.65);
            }
            if(forest){
                for(const {x,k,windows,lamp} of FOREST_HOMES){
                    for(const u of windows)reflection(base+x+(u+5.5)*k,401,87*k,17*k,'#FFB46B',.64+.39*warmth(u)+.45*stormCover,u);
                    if(lamp)reflection(base+x+lamp,396,59,12,'#FFDF94',.68+.17*sin(t*3));
                }
            }else{
                for(const pos of FALLS){
                    const x=base+pos;
                    for(const [u,w] of streamsAt(x))reflection(x+u+w/2,388,72+w*.52,w*1.1,'#79FFF7',.77,u);
                }
            }
        }
        if(forest)lakeLife(activeNight.span);
        ctx.restore();
    }
    // Озеро рисуем до панорамы: ближние ели заслоняют всё, что плывёт за ними.
    const lakePaths=new Map();
    function lakeShape(d,fill,stroke,w=.85){
        if(!lakePaths.has(d))lakePaths.set(d,new Path2D(d));
        const path=lakePaths.get(d);
        if(fill){ctx.fillStyle=fill;ctx.fill(path)}
        if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke(path)}
    }
    function ripple(x,y,w,h,alpha,color='#9EB7E2'){
        ctx.globalAlpha=opacity*alpha;ctx.strokeStyle=color;ctx.lineWidth=.55;
        ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,tau);ctx.stroke();
        ctx.globalAlpha=opacity;
    }
    function duck(x,y,size,age,dip,chick,turn=0,call=0,rush=0){
        if(x<lo-26||x>hi+35)return;
        const ink='#0D102B', k=size;
        y+=sin(age*2.7)*.48;
        ctx.save();ctx.translate(x,y);ctx.scale(k,k);ctx.lineJoin='round';
        ripple(-3,.5,14,1.65,.33+.24*rush);
        if(rush>0)ripple(-15,1,16,3,.43*rush);
        const wake=wrap(age*.5);
        ripple(-9-wake*7,1,13+wake*7,1.7+wake*2,.24*(1-wake));
        // Отражение разорвано рябью.
        for(let i=0;i<4;i++){
            ctx.globalAlpha=opacity*(.39-.08*i);
            ctx.fillStyle=i%2?'#8C7997':'#0E102B';
            ctx.fillRect(-10+i*3+sin(age*2+i)*1.8,1+i*1.65,19-3*i,1);
        }
        ctx.globalAlpha=opacity;
        ctx.beginPath();ctx.rect(-24,-31,50,31.4);ctx.clip();
        // При кормлении над водой видна округлая спинка с приподнятым хвостом.
        if(dip>.15){
            ctx.save();ctx.translate(1,8*(1-dip));
            lakeShape('M-8 1C-8 -8 6 -11 9 1Z','#8D6F73',ink);
            lakeShape('M-6 -3Q0 -10 6 -4Q0 -6 -6 -3','#D9AF90');
            ctx.restore();
        }
        ctx.translate(0,4.6*dip);
        ctx.rotate(1.13*dip);
        lakeShape('M-14 -8Q-12 -7 -8 -7C-2 -10 3 -5 5 -11Q9 -12 10 -8L11 -6C14 3 2 4 -6 1Q-11 0 -14 -8Z',chick?'#B99C68':'#89675D',ink);
        lakeShape('M-8 -3Q1 0 7 -5L10 -7Q13 1 4 2L-5 2Z',chick?'#E7BF72':'#BA9181');
        // Короткое встряхивание крыла идёт из плеча. В кормлении и на повороте крыло прижато.
        const flap=datePalmMotion.matches?0:Math.pow(Math.max(0,cos((age-3.85)*(chick?1.12:.84))),9)*(1-dip)*(1-turn);
        if(flap>.01){
            ctx.save();ctx.translate(3,-6);ctx.rotate(flap*(.52+.39*cos(age*21)));ctx.translate(-3,6);
        }
        lakeShape('M-12 -7C-8 -6 -4 -10 2 -6Q6 -4 1 -2Q-8 -1 -12 -7',chick?'#725365':'#443952',ink,.65);
        lakeShape('M-10 -6Q-5 -9 1 -6Q-3 -7 -10 -6','#CBAC92');
        if(!chick)lakeShape('M-8 -5L-1 -5L-4 -3L-7 -3Z','#6479AC');
        if(!chick)rainBead(ctx,-3,-6.3,.81,age+.33,-1,2.2);
        if(flap>.01){
            lakeShape('M-10 -6L-7 -5M-7 -7L-4 -5',null,'#DEB992',.57);ctx.restore();
        }
        if(!chick){
            lakeShape('M-7 -4Q-4 -5 0 -4M-5 -3L-2 -3',null,'#A594A0',.52);
            lakeShape('M4 -7Q7 -9 6 -11L9 -10Q9 -9 10 -7Q7 -5 4 -7','#CFA88D');
        }
        ctx.translate(7-3*turn,-10-1.2*turn+.8*sin(Math.PI*turn));ctx.rotate(dip*.54);
        if(chick)ctx.scale(1.27,1.27);
        const facing=1-2*turn;
        ctx.save();ctx.scale(facing,1);
        ctx.rotate(-.16*call);
        if(call>0){
            ctx.save();ctx.rotate(.38*call);
            lakeShape('M3 1L9 1Q8 3 3 3Z','#B57248',ink,.65);ctx.restore();
        }
        lakeShape('M3 -1Q6 1 10 1Q10 3 5 3L2 2Z','#CB894D',ink);
        ctx.restore();
        ctx.scale(facing<0?-1:1,1);
        lakeShape('M-3 2C-6 0 -5 -6 0 -6Q5 -6 5 0Q2 1 4 3L2 5Q-4 4 -3 2',chick?'#E4B96F':'#9D786E',ink);
        lakeShape('M-4 -2Q-1 -6 4 -3Q1 -8 -3 -5Z',chick?'#956548':'#604454');
        lakeShape('M-4 -1L4 -2L3 0L-3 .5Z','#53394B');
        lakeShape('M-3 1L4 0Q2 4 -2 3Z',chick?'#F9D586':'#D7B08E');
        ctx.translate(1.65*(Math.abs(facing)-1),0);
        ctx.fillStyle=ink;ctx.beginPath();ctx.arc(1.65,-1.55,1.2,0,tau);ctx.fill();
        ctx.fillStyle='#FFF5D4';ctx.fillRect(1.77,-2.16,.54,.54);
        ctx.restore();
    }
    function rushes(x,y,k,time,seed){
        // Координата повторяющейся панорамы меняется на 1000, форма куста должна остаться той же.
        const edge=moonLight*Math.max(0,1-Math.abs(x-moon)/220);
        ctx.save();ctx.translate(x,y);ctx.scale(k,k);
        ripple(1,.4,14,1,.22);
        for(let i=-1;i<=1;i+=2){
            ctx.save();ctx.scale(i,1);
            lakeShape('M6 0Q9 -5 9 -9L10 -3Q12 -7 17 -8L12 -2L19 -4L14 0Z','#263450','#12152D',.5);
            lakeShape('M8 -1Q10 -4 15 -7',null,'#51617A',.6);
            ctx.restore();
        }
        for(let j=-2;j<=2;j++){
            ctx.save();ctx.translate(j*2.2,0);
            ctx.rotate(.24*j+.06*sin(time*1.1+seed+j*.5));
            ctx.scale(1,.66+.3*cos(seed+j*4));
            lakeShape('M0 0Q-5 -10 -4 -17Q0 -11 1 0M0 0Q2 -12 7 -14L1 0Z',j%2?'#222747':'#2e3654','#17172F',.38);
            if(j%2){
                lakeShape('M0 0Q0 -16 2 -24',null,'#46445A',.92);
                ctx.lineCap='round';
                lakeShape('M1.5 -18L2 -24',null,'#1B182D',3.3);
                lakeShape('M1.5 -18L2 -24',null,'#63414B',2);
                ctx.globalAlpha*=.28+.72*edge;
                lakeShape('M1.5 -21L2 -24',null,'#EFC899',.7);
                lakeShape('M1 0Q2 -12 7 -14',null,'#919BC5',.5);
            }
            ctx.restore();
        }
        ctx.restore();
    }
    let lastLakeTime=-1,fishX=0,fishStart=-100,fishDirection=1;
    function lakeLife(span){
        const calm=datePalmMotion.matches, time=calm?0:t;
        ctx.save();ctx.globalAlpha=opacity;ctx.lineJoin='round';
        for(let base=Math.floor((lo-50)/1000)*1000;base<=hi+50;base+=1000){
            for(let j=0;j<20;j++){
                const q=seeds[80+j],x=base+(q.x+.5)*1000+5*sin(q.a+time*.25);
                if(x<lo-10||x>hi+10)continue;
                const y=409+q.p*54+(q.p>.18?26:0)+.75*sin(q.a+time);
                ctx.save();ctx.translate(x,y);ctx.scale(.58+q.s*.53,.57);
                ctx.fillStyle='#11162F';ctx.fillRect(-6,1,13,1.4);
                ctx.rotate(.27*sin(q.a+time*.38));
                lakeShape('M-6 0Q-1 -6 6 0Q1 5 -6 0',j%5?'#39565F':'#9E704F','#151734');
                lakeShape('M-4 0L6 0Q-1 4 -4 0',j%5?'#263652':'#674453');
                lakeShape('M-7 0L2 -.5',null,j%5?'#6F8983':'#D99E61',.65);
                ctx.restore();
            }
            for(const u of [186,522,798]){
                const x=base+u, v=wrap(time/10+u*.023);
                if(x<lo-25||x>hi+25||v>.24)continue;
                for(const delay of [0,.05]){
                    const p=(v-delay)/.19;
                    if(p>0&&p<1)ripple(x,446+u%29,2+22*p,.6+4*p,.32*sin(PI*p));
                }
            }
        }
        // Семейство медленно движется относительно берега, не привязано к экрану.
        const cycle=time%30,lead=696+5*time;
        const smooth=v=>.5-.5*cos(PI*clamp01(v));
        const turn=smooth((cycle-11.55)/.86)-smooth((cycle-13.3)/.86);
        const note=v=>sin(PI*clamp01(v/.21));
        const call=note(cycle-12.5)+note(cycle-12.86);
        const prev=lastLakeTime;
        const running=!calm&&gameActive&&!waitingFirstTap&&!flightHeld&&!tutorialSession;
        const crossed=(period,offset)=>running&&prev>=0&&time>prev&&time-prev<.5&&
            Math.floor((time-offset)/period)>Math.floor((prev-offset)/period);
        let duckOnScreen=false;
        for(let n=Math.ceil((lo-25-lead)/1000);lead+1000*n<hi+121;n++){
            const x=lead+1000*n;
            const dip=Math.pow(Math.max(0,cos((time-6)*tau/15)),14);
            duck(x,434,.96,time,dip,false,turn,call);
            if(x>lo+15&&x<hi-15)duckOnScreen=true;

            // Число утят меняется за деревьями при следующем проходе.
            const count=2+Math.abs(Math.floor((lead-955)/1000)%2);
            for(let j=1;j<=count;j++){
                const v=cycle-.18*j, catchUp=smooth((v-12.55)/1.6);
                const lag=smooth((v-7.5)/5)-catchUp,rush=sin(PI*catchUp);
                duck(x-14-19*j+2*sin(time*.78-j)+dip*4-lag*(16+5*j),
                     435+3*sin(j*2.7+time*.54)+rush*sin(time*14+j),.52+.034*cos(j),time+j,0,true,0,.7*rush*note(v-13.35),rush);
            }
        }
        lastLakeTime=time;
        if(calm||time<prev||time-prev>.5)fishStart=-100;
        else if(running&&time>prev){
            if(duckOnScreen&&crossed(30,12.5))AudioFX.playLake('duck');
            if(duckOnScreen&&crossed(30,12.86))AudioFX.playLake('reply');
            // Голос совы не перебивает короткую реплику утки на озере.
            if(moonPhase>=.995&&crossed(64,36)&&stormCover<.5)AudioFX.playLake('wolf');
            if(crossed(49,16)&&stormCover<.5&&(cycle<8.7||cycle>13.7))AudioFX.playLake('owl');
            if(crossed(21,9)&&stormCover<.5){
                const cycle=Math.floor(time/21);
                fishDirection=cycle%2?-1:1;
                fishX=lo+(hi-lo)*(.62+.09*cos(cycle*4));
                // Не запускаем прыжок за ближней елью.
                const center=(fishX+fishDirection*16)%1000;
                if([84,438,893].every(a=>Math.abs(center-a)>68))fishStart=9+21*cycle;
            }
        }
        const age=time-fishStart;
        if(!calm&&(gameActive||waitingFirstTap)&&age>=0&&age<2.2){
            const phase=Math.floor(fishStart/21)%3;
            const duration=[.76,.66,.82][phase],reach=[39,33,43][phase],lift=[84,68,93][phase];
            const x=fishX+span*Math.round(((lo+hi)*.5-fishX)/span),y=459;
            if(age<duration){
                const v=age/duration;
                ctx.save();ctx.translate(x,y);ctx.scale(fishDirection,1);
                ctx.beginPath();ctx.rect(-15,-45,72,45);ctx.clip();
                ctx.translate(reach*v,-lift*v*(1-v));ctx.rotate(Math.atan2(lift*(2*v-1),reach));
                ctx.scale(1.16,1.16);
                lakeShape('M-4 -2Q-4 -6 -1 -5L2 -2M-3 2L-1 5L2 2','#667EA1','#131735',.65);
                ctx.save();ctx.translate(-5,0);ctx.rotate(.36*sin(v*13));
                lakeShape('M1 -1L-5 -4L-4 0L-5 4L1 1Z','#678BAC','#101631');ctx.restore();
                lakeShape('M-6 -1Q2 -7 8 0Q4 6 -6 1Z','#507D94','#111933');
                lakeShape('M-4 -1Q1 -4 5 -2L0 -1Z','#8EB7CC');
                lakeShape('M3 -2Q1 0 3 2',null,'#2A455F',.64);
                lakeShape('M-4 0Q1 1 7 0Q2 5 -4 0','#B4CFDF');
                ctx.fillStyle='#0A1533';ctx.beginPath();ctx.arc(4.8,-.81,.95,0,tau);ctx.fill();ctx.restore();
            }
            const end=x+fishDirection*reach;
            if(running&&age>=duration&&prev<fishStart+duration&&end>lo&&end<hi)AudioFX.playLake('splash');
            for(const [u,start] of [[x,0],[end,duration]]){
                const p=age-start;
                if(p<0||p>1.3)continue;
                ripple(u,y,2+14*p,.5+3*p,.41*(1-p/1.3));
                for(let j=0;j<6;j++){
                    const v=p/(.29+.17*seeds[j].s);
                    if(v>=1)continue;
                    ctx.fillStyle='#A7C6DA';ctx.globalAlpha=opacity*.75*(1-v);
                    ctx.fillRect(u+(j-2.5)*v*5,y-(19+23*seeds[j].p)*v*(1-v),1,1.7);
                }
                ctx.globalAlpha=opacity;
            }
        }
        ctx.restore();
    }
    function chimney(x,y,size=1,phase=0){
        // Один клуб поднимается шесть секунд. Ветер сносит его сильнее вдали от трубы.
        const count=step===1?11:7;
        const time=t+phase;
        for(let j=0;j<count;j++){
            const v=wrap(time/6+j/count);
            const dx=size*(v*18+(3+v*6)*sin(11*v-time*.93)*Math.min(1,6*v));
            const r=(4.2+v*12)*size;
            const a=(1-v)*Math.min(1,22*v);
            haze('#E9D7FC',x+dx,y-(1+68*v)*size,r,r*1.16,.41*a);
            if(step===1&&size===1)haze('#FCE5EE',x+dx-r*.36,y-2-68*v,r*.84,r*.9,.12*a);
        }
    }
    // Тёплое рассеяние вокруг стёкол до отрисовки переднего плана.
    // Компенсируем холодную тонировку в непогоду, сохраняя тёмные рамы.
    function windowLight(x,y,k,pulse){
        haze('#FF701B',x,y,20*k,17*k,.16+.08*pulse+.13*stormCover);
        haze('#FFAC36',x,y,8*k,10*k,.20+.11*pulse+.29*stormCover);
    }
    function cabin(base,{x:pos,k,chimney:[cx,cy],roof,lamp}){
        const x=base+pos;
        if(x<lo-120||x>hi+90)return;
        chimney(x+cx*k,389+cy*k,k,pos);
        if(lamp)haze('#FFBD58',x+lamp,377,13,13,.4+.16*sin(t*3));
        const cold=window.__moonWhite||0;
        ctx.beginPath();
        for(let i=0;i<roof.length;i++){
            const [u,v]=roof[i];
            if(lamp&&i===2)ctx.moveTo(x+u*k,389+v*k); // за трубой блик скрыт
            else ctx.lineTo(x+u*k,389+v*k);
        }
        ctx.lineJoin='round';
        for(const [color,weight] of [[MOON_COL.y.glow,1-cold],['#C1C9D4',cold]]){
            if(weight<=0)continue;
            ctx.strokeStyle=color;
            ctx.lineWidth=6*k;ctx.globalAlpha=opacity*weight*.0325;ctx.stroke();
            ctx.lineWidth=1.35*k;ctx.globalAlpha=opacity*weight*(.27+.08*moonLight);ctx.stroke();
        }
    }
    function cascade(x){
        if(x<lo-105||x>hi+105)return;
        const y=fallLip(x),h=386-y;
        haze('#62F9EB',x,386,87,42,.49+.05*sin(t*2.7));
        const trail=sprite('waterfall',12,80,(g,w,h)=>{
            const f=g.createLinearGradient(0,0,0,h);
            f.addColorStop(0,'#E7FFFF00');f.addColorStop(.8,'#E7FFFF');f.addColorStop(1,'#FFFFFF00');
            g.fillStyle=f;g.fillRect(0,0,w,h);
        });
        for(const [u,w] of streamsAt(x)){
            // Вода заворачивается через кромку скалы, ускоряясь при падении.
            for(let j=0;j<(w>20?13:5);j+=step){
                const q=seeds[130+j],a=wrap(q.p+t*(1.15+.68*q.s));
                const dx=x+u+w*(.5+.86*q.x);
                const dy=y-1.6+q.x*q.x*4+10*a*a;
                ctx.globalAlpha=opacity*.56*sin(a*PI);
                ctx.fillStyle='#ECFFFC';ctx.beginPath();
                ctx.ellipse(dx,dy,.75+1.5*(1-a),.45+2*a*a,0,0,tau);ctx.fill();
            }
            const count=Math.ceil(w*.83);
            for(let j=0;j<count;j+=step){
                const q=seeds[j+(u>0?60:0)];
                const a=wrap(t*(.66+.36*q.s)+q.p+x*.019);
                const v=a*(.38+.62*a);
                const l=(7+20*q.s)*(1+v*.45);
                const pos=x+u+w*(.51+q.x*.9)+q.x*v*v*6;
                ctx.globalAlpha=opacity*(.33+.53*q.s)*Math.min(1,a*8,(1-a)*10);
                ctx.drawImage(trail,pos,y+1+v*(h-l-2),.6+1.6*q.p,l);
            }
            // Пена и брызги поднимаются дугой, расходящиеся круги гаснут на воде.
            for(let j=0;j<16;j+=step){
                const q=seeds[80+j],v=wrap(q.p+t*(.65+q.s*.53));
                const dx=q.x*(w+27*v), f=sin(v*PI);
                haze('#D4FFFF',x+u+w*.5+dx,386-f*(4+9*q.s),6+v*11,5+v*10,.7*f);
                if(step===1){
                    ctx.globalAlpha=opacity*.75*f;ctx.fillStyle='#DFFFFF';
                    ctx.fillRect(x+u+w*.5+dx*1.28,384-v*(1-v)*(30+76*q.s),1.1,1.8);
                }
            }
        }
        for(let j=0;j<4;j++){
            const v=wrap(t*.45+j*.25);
            ctx.strokeStyle='#CCFFFA';ctx.lineWidth=.85;
            ctx.globalAlpha=opacity*.57*(1-v);
            ctx.beginPath();ctx.ellipse(x-3,387+v*16,22+47*v,2+6*v,0,.03,PI-.03);ctx.stroke();
        }
    }
    function port(x,phase){
        if(x<lo-210||x>hi+210)return;
        // Азимут фонаря задаёт проекцию луча и редкую вспышку, когда линза обращена к игроку.
        const angle=t*tau/19+phase, dx=cos(angle), front=sin(angle);
        const facing=Math.pow(Math.max(0,front),16);
        const power=.53+.3*front+.16*facing;
        if(Math.abs(dx)>.01){
            const beam=sprite('beacon',400,160,(g,w,h)=>{
                const f=g.createLinearGradient(0,0,w,0);
                f.addColorStop(0,'#FFF1B6BA');f.addColorStop(.52,'#FFDD8955');f.addColorStop(1,'#FFE9B000');
                g.fillStyle=f;
                g.beginPath();g.moveTo(0,72);g.lineTo(w,6);g.lineTo(w,154);g.lineTo(0,88);g.fill();
                g.fillStyle='#FFFBE647';
                g.beginPath();g.moveTo(0,77);g.lineTo(w,63);g.lineTo(w,97);g.lineTo(0,83);g.fill();
                g.globalCompositeOperation='destination-in';g.fillStyle=f;g.fillRect(0,0,w,h);
            });
            ctx.save();ctx.translate(x,250.5);
            ctx.transform(dx,front*.14-.08,0,1,0,0);
            ctx.globalAlpha=opacity*power;
            ctx.drawImage(beam,0,-38,208,76);ctx.restore();
        }
        haze('#FFB55B',x,250,39+facing*34,38+facing*30,.26+.46*facing);
        haze('#FFFDD7',x,250,12+facing*26,11+facing*22,.52+.43*facing);
        reflection(x,391,119,23,'#FFBD68',.62+.34*power,phase);
        if(facing>.025)reflection(x+dx*19,393,137,37,'#FFF0AC',facing*.9);
    }
    function lights(id,span){
        const list=activeNight.lights;
        for(let n=Math.floor((lo-50)/span);n<=Math.floor((hi+50)/span);n++){
            for(let j=0;j<list.length;j++){
                const q=list[j], x=q.x+n*span;
                if(x<lo-42 || x>hi+42)continue;
                const f=q.x*.36+q.y*2;
                if(id==='desert'){
                    const k=.74+.13*sin(t*5+f)+.09*sin(t*9.5+f);
                    ctx.save();
                    ctx.translate(x,q.y+4);
                    ctx.globalAlpha=opacity;
                    for(let layer=0;layer<3;layer++){
                        const w=5.5-layer*1.6,h=(16-3*layer)*(k+.23+.14*sin(12*t+f+layer));
                        const lean=3*sin(6*t+f+layer)+2*sin(10*t-f);
                        ctx.fillStyle=['#FF5220','#FFAC25','#FFF69D'][layer];
                        ctx.beginPath();ctx.moveTo(-w,0);
                        ctx.bezierCurveTo(-w-1,-h*.35,-w,-h*.44,-w*.46,-h*.64);
                        ctx.quadraticCurveTo(-w*.26,-h*.34,lean,-h);
                        ctx.bezierCurveTo(w,-h*.59,w+2,-h*.27,w,0);
                        ctx.fill();
                    }
                    ctx.restore();
                    haze('#FF8B31',x,q.y,29*k,24*k,.51);
                    haze('#FFE787',x,q.y-2,5,8*k,k);
                    for(let i=0;i<5;i++){
                        const v=wrap(t*(.38+.07*i)+i*.26+f);
                        ctx.fillStyle='#FFC362';ctx.globalAlpha=opacity*(1-v)*.93;
                        ctx.fillRect(x+v*(i*2+4)+2*sin(t*2+f+i),q.y-v*27,1,1.6);
                    }
                }else if(j%step===0){
                    const a=.5+.5*sin(t*(1.15+.63*q.r)+f);
                    const px=x+3*cos(t*.72+f);
                    let py=q.y+3.6*sin(.99*t+q.x);
                    if(id==='forest'&&q.y<390&&j%6===0&&!datePalmMotion.matches){
                        const v=Math.max(0,cos(t*.39+f))**5;
                        py+=(404-py)*v;
                        if(v>.72){
                            const strength=(v-.72)*a;
                            haze('#FFD780',px,413+(404-py)*.45,4,.9,strength);
                            haze('#FFD780',px+1,416+(404-py)*.45,2,.8,strength*.7);
                        }
                    }
                    haze('#FFC850',px,py,8*q.r,8*q.r,.07+.56*a*a);
                    haze('#FFF5AB',px,py,1.9*q.r,1.9*q.r,.18+.82*a);
                }
            }
        }
    }
    // Координаты той же панорамы. Свет рисуем после затемнения берега, до препятствий.
    let shoreOffset=0, shoreUnit=1;
    function windows(id){
        const k=shoreUnit;
        frame(id,shoreOffset,k);
        opacity=1;
        ctx.globalCompositeOperation='lighter';
        for(let base=Math.floor((lo-220)/1000)*1000;base<=hi+220;base+=1000){
            if(id==='north'){
                for(const [u,z,kind] of NORTH_HOMES){
                    const x=base+u;
                    if(x<lo-32 || x>hi+32)continue;
                    const a=.5+.5*sin(t*.89+u*1.5);
                    haze('#FF7721',x-2*z,northBase(u,z)-8*z,29*z,18*z,.13+.04*a+.14*stormCover);
                    for(const [dx,dy] of NORTH_CABINS[kind].windows){
                        const wx=x+dx*z,wy=northBase(u,z)+dy*z;
                        windowLight(wx,wy,.64*z,a);
                    }
                }
            }else{
                for(const {x:pos,k,windows,attic,lamp} of FOREST_HOMES){
                    const x=base+pos;
                    if(x<lo-120||x>hi+90)continue;
                    for(const u of windows)windowLight(x+(u+5.5)*k,389-21*k,1.42*k,warmth(u));
                    if(attic)windowLight(x+attic[0]*k,389+attic[1]*k,.96*k,.58);
                    if(lamp)haze('#FF9D35',x+lamp,377,12,12,.2+.32*stormCover);
                }
            }
        }
        ctx.restore();
    }
    const clamp01=v=>Math.min(1,Math.max(0,v));
    function fade(v){v=clamp01(v);return v*v*(3-2*v)}
    let lastCroak=-Infinity, croakClock;
    function croak(variant){
        const a=AudioFX;
        if(!gameActive||waitingFirstTap||flightHeld||isFlightPaused||tutorialSession||document.hidden||
           a.isSfxMuted||!a.sfxVolume||a.ctx?.state!=='running'||SkyFlight.current())return;
        // На другом маршруте и после восстановления время панорамы может пойти назад.
        const now=a.ctx.currentTime;
        if(a.ctx===croakClock&&now-lastCroak<10)return;
        croakClock=a.ctx;lastCroak=now;
        const pitch=[228,176,205][variant];
        for(let i=0;i<(variant===2?2:1);i++){
            const start=now+i*.21,f=pitch*(1-i*.15);
            for(let j=0;j<6;j++){
                const v=sin((j+.5)*PI/6),hz=f*(.93+.26*v-j*.018);
                a._toneSweep(start+j*.027,.049,hz,hz*.84,1250,520,.030*v,'triangle',.36);
                a._toneSweep(start+j*.027,.042,hz*2.9,hz*2.35,1700,800,.012*v,'sine',.22);
            }
        }
    }
    let riverTime = -Infinity;
    function catchFly(){
        const a=AudioFX;
        if(!gameActive||waitingFirstTap||flightHeld||isFlightPaused||tutorialSession||document.hidden||
           a.isSfxMuted||!a.sfxVolume||!a.sfxGain||a.ctx?.state!=='running')return;
        a._toneSweep(a.ctx.currentTime,.059,870,285,2400,690,.022,'sine',.075);
    }
    const frogs=[
        {size:.86,skin:'#7ccb51',thigh:'#41934b',belly:'#ffe89f',eye:'#ffeb9c',pupil:1.75,tongue:'#ff94ae'},
        {size:.90,skin:'#39cfac',thigh:'#148779',belly:'#fff4b7',eye:'#ffbc62',pupil:1.43,tongue:'#ff8294'},
        {size:.84,skin:'#a6ce48',thigh:'#588f41',belly:'#fff5af',eye:'#b6faff',pupil:1.88,tongue:'#ff9ab9'}
    ];
    function rockFrog(g,age,puff,variant,catching,arrival,t){
        const jump=clamp01(age/.52),arc=4*jump*(1-jump);
        const {size,skin,thigh,belly,eye,pupil,tongue}=frogs[variant];
        const landing=fade((arrival-.87)/.13)*(1-fade((arrival-1)/.22));
        const incoming=4*clamp01(arrival)*(1-clamp01(arrival));
        puff*=fade((arrival-.9)/.24)*(1-fade((age+.3)/.28));
        const ink='#061c30';
        function oval(x,y,w,h,c,b){
            g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.fillStyle=c;g.fill();
            if(b){g.strokeStyle=b;g.lineWidth=.85;g.stroke()}
        }
        function paint(d,c,b,w=1){
            const p=new Path2D(d);
            if(c){g.fillStyle=c;g.fill(p)}
            if(b){g.strokeStyle=b;g.lineWidth=w;g.stroke(p)}
        }
        g.save();
        if(jump===1){
            const v=clamp01((age-.52)/.84);
            g.translate(-43,9);g.globalAlpha=opacity*(1-v);
            g.strokeStyle='#78d8cd';g.lineWidth=.9;
            g.beginPath();g.ellipse(0,0,3+v*20,1+v*4,0,0,tau);g.stroke();
            for(let j=0;j<7;j++){
                const u=clamp01(v*(1.5+j%3*.32));
                oval((j-3)*6*u,-4*u*(1-u)*(6+j%3*3),1-u,1.8*(1-u),'#8edbd7');
            }
            g.restore();return;
        }
        // Муха летит относительно камня. До касания она не повторяет движение головы.
        const crouch=fade((age+.19)/.19)*(1-fade(jump*5))+.8*landing;
        const bodyY=1-.21*crouch+.024*sin((2.7+.26*variant)*t+2*variant);
        const approach=fade((catching+2.35)/3.18);
        const flyX=-68+49*approach+5*sin(catching*4.6)*(1-.55*approach);
        const flyY=-20+4*sin(5.2*catching)+1.4*cos(8*catching)+7*approach;
        function fly(x,y,k){
            g.save();g.translate(x,y);g.scale(k,k);
            const beat=.42+.56*Math.abs(sin(53*t));
            oval(-1.85,-1.7,2.1,beat*1.65,'#b3eff3');
            oval(1.85,-1.7,2.1,beat*1.65,'#b3eff3');
            oval(0,0,1.9,1.65,ink);oval(.66,-.42,.55,.48,'#ecfbab');
            g.restore();
        }
        if(catching> -2.35 && catching<.89){
            g.save();g.globalAlpha*=fade((catching+2.35)/.48);
            fly(flyX,flyY,.78);g.restore();
        }
        g.beginPath();g.rect(-72,-80,120,89);g.clip();
        // Кромка воды на 9 единиц ниже камня. Голова касается воды до погружения лап.
        g.translate(-43*jump,9*jump-22*arc+7*fade((jump-.89)/.11));
        g.scale(size,size);
        g.rotate(.26*incoming*(1-2*arrival)+.33*fade(jump/.25)-1.49*fade((jump-.29)/.64));
        g.scale(1+.1*crouch,bodyY);
        g.lineCap='round';g.lineJoin='round';
        for(const dir of [-1,1]){
            // Дальняя лапа уходит за корпус, сохраняя толщину при развороте.
            const far=dir<0;
            // Перед толчком дальняя лапа подбирается под живот.
            const turn=fade((age+.13)/.21)+incoming;
            const reach=fade(jump/.22)+incoming;
            const tuck=fade((jump-.52)/.38);
            const hip=dir*5+(far?6:0)*turn;
            const kneeX=dir*8+(far?10:0)*turn+2*reach-2*tuck;
            const kneeY=-3+(far?5:3)*reach-2*tuck;
            const footX=dir*9+(far?8:0)*turn+(far?11:6)*reach-5*tuck;
            const footY=(far?10:7)*reach-5*tuck;
            const ankleX=footX-dir*3-(far?5:0)*turn;
            const ankleY=footY-1.6*reach;
            const leg='M'+hip+' -4L'+kneeX+' '+kneeY+' Q'+(kneeX-.6)+' '+(ankleY-1)+' '+ankleX+' '+ankleY+' L'+footX+' '+footY;
            oval(kneeX,kneeY,3.8-1.1*reach,3.1-.8*reach,far?'#29694e':thigh,ink);
            paint(leg,null,ink,3.5);
            paint(leg,null,far?thigh:skin,1.9);
        }
        oval(0,-5,7.3,5.3,thigh,ink);
        oval(0,-4,4.6,3.8,belly);
        rainBead(g,-1.7,-5,.82,t+variant*.83,-.4,2.6);
        for(const dir of [-1,1]){
            g.save();g.scale(dir,1);
            paint('M5 -6Q6 -4 3 0L5 0',null,ink,3.6);
            paint('M5 -6Q6 -4 3 0L5 0',null,skin,2.1);
            oval(7,-7,1.5+3*puff,2.4+2.6*puff,skin,ink);
            if(puff>0)oval(8,-8,1.1*puff,.8*puff,'#d4ffcd');
            g.restore();
        }
        g.translate(0,-.7*puff);
        paint('M-8 -8Q-10 -10 -8 -12Q-8 -19 -2 -15L2 -15Q8 -19 8 -12Q11 -9 7 -7Q0 -3 -8 -8Z',skin,ink,1.1);
        paint('M-7 -9Q0 -6 7 -9Q1 -2 -7 -9Z',belly);
        paint('M-8 -13Q-7 -17 -3 -15M3 -15Q6 -17 8 -13',null,'#e3ffac',.75);
        const mouth=fade((catching-.58)/.19)*(1-fade((catching-1.11)/.17));
        if(mouth>0){
            oval(0,-8,5.7,.45+mouth*2.7,'#431731',ink);
            oval(0,-8+mouth*1.5,3.8,mouth,'#df647d');
        }else paint('M-6 -9Q0 -6 6 -9',null,ink,.86);
        const tracking=fade((catching+2.23)/.46)*(1-fade((catching-.96)/.36));
        const open=Math.max(tracking,fade(Math.abs((t+.6+variant*.83)%3.6-.3)*7));
        const gaze=-1.07*tracking+(1-tracking)*1.04*sin(t*1.6+variant*2);
        const lookY=-.65*tracking+(1-tracking)*.54*cos(t*1.94);
        if(catching>.72 && catching<1.10){
            const reach=fade((catching-.72)/.17)*(1-fade((catching-.89)/.21));
            const dx=flyX/size,dy=flyY/(size*bodyY)+.7*puff;
            const tx=dx*reach,ty=-7.8+(dy+7.8)*reach;
            g.beginPath();g.moveTo(-.5,-7.8);g.quadraticCurveTo(tx*.53,-7.8+(ty+7.8)*.18,tx,ty);
            g.strokeStyle='#531c42';g.lineWidth=2.65;g.stroke();
            g.strokeStyle=tongue;g.lineWidth=1.85;g.stroke();
            oval(tx,ty,1.14*reach,.96*reach,tongue);
            if(catching>=.89)fly(tx,ty,.78/size*(1-fade((catching-.94)/.16)));
        }
        for(const x of [-5,5]){
            oval(x,-13,3.26,.42+open*2.91,eye,ink);
            oval(x+gaze,-13+lookY*open,pupil,.38+open*1.75,ink);
            oval(x+gaze-.6,-14+lookY*open,open*.84,open*.84,'white');
            oval(x*.24,-10.7,.45,.5,'#144533');
        }
        g.restore();
    }
    function swim(g,t,x,y,gape,asleep,cruising,alert,miss,variant,watch){
        const wave=Math.sin(t*2),phase=t*1.65;
        g.save();g.translate(x,y);g.scale(.88,.88);g.lineCap='round';
        const shape=(d,f,b,w=1)=>{const a=new Path2D(d);if(f){g.fillStyle=f;g.fill(a)}if(b){g.strokeStyle=b;g.lineWidth=w;g.stroke(a)}};
        for(let j=0;j<4&&cruising;j++){
            const u=(t*.46+j/4)%1;g.globalAlpha=opacity*(1-u)*.55;g.strokeStyle='#66bac0';g.lineWidth=.85;
            g.beginPath();g.ellipse(32+21*u,2+2*u,12+18*u,1+3*u,0,0,Math.PI*1.45);g.stroke()
        }
        g.globalAlpha=opacity;
        const age=(t+3)%17;
        const dive=Math.max(1-fade(age/1.1),fade((age-11)/1.4));
        // В дозоре то ныряет почти до глаз, то на выдохе вскидывает морду.
        const sniff=watch===1,dip=watch?fade((age-2.85)/.96)*(1-fade((age-(sniff?4.4:6.7))/(sniff?.41:1.04))):0;
        const lift=sniff?fade((age-4.52)/.36)*(1-fade((age-5.22)/.86)):0;
        if(watch&&age>3&&age<7.8){
            for(let i=0;i<3;i++){
                const u=(age-3-i*.37)/1.31;
                if(u<=0||u>=1)continue;
                g.globalAlpha=opacity*.64*Math.sin(u*Math.PI);
                g.beginPath();g.ellipse(-46,1+u,5+u*24,1+u*3,0,.1,3.06);
                g.strokeStyle=i===1?"#83e3d3":"#408f9e";g.lineWidth=.9;g.stroke();
            }
            g.globalAlpha=opacity;
        }
        g.save();g.beginPath();g.rect(-60,-42,155,44);g.clip();
        g.save();g.translate(0,wave*.6+36*dive*dive*(3-2*dive)+dip*(sniff?7.2:8.4));
        // Плавный силуэт от затылка до хвоста. Мелкие щитки лежат под контуром.
        const back=u=>-7+.023*u+.00145*u*u+sin(phase-u*.09)*.48*Math.max(0,u)/60;
        let contour='M-11 3L-10 -10Q-2 -7 5 '+back(5);
        for(let u=10;u<=60;u+=5)contour+='L'+u+' '+back(u);
        shape(contour+'Q63 1 64 5H-48Z','#245852','#071928',1.35);
        shape('M-9 -3Q0 -7 21 -4Q43 -3 61 2L58 4H-6Z','#133c40');
        for(let u=-3;u<53;u+=5){
            const k=1-Math.max(0,u-22)*.012;
            g.save();g.translate(u,back(u)+.5);g.rotate(.023+.0029*u);g.scale(1,k);
            shape('M0 0L3 -1L5 1L2 3Z','#34645a','#143640',.65);
            g.restore();
        }
        // При зевке из воды выходит и нижняя челюсть. Внутренний угол
        // раскрывается за зубами, просвет между кончиками остаётся свободным.
        g.save();
        g.translate(0,-.8*gape);
        if(lift)g.rotate(lift*.205);
        if(gape>.01){
            shape('M-32 -2Q-20 '+(-1-4*gape)+' -24 '+(-2-9*gape)+'Q-18 -6 -12 -4Q-16 -2 -29 -2Z','#642138');
            shape('M-51 -1Q-32 -6 -14 -3L-19 -1L-48 1Z','#cc6361','#260e24',.86);
            for(let j=0;j<5;j++){
                const v=-48+j*6,h=(j%2?3.7:5.25)*gape;
                shape('M'+v+' -1l2.05 '+(-h)+' 2.05 '+h+'Z','#ffeacd');
            }
        }
        shape('M-53 0Q-48 -2 -38 -1Q-25 0 -12 -3L-7 4L-44 4Q-52 3 -53 0Z','#678966','#091d32',1.22);
        shape('M-50 0Q-36 1 -24 0Q-37 3 -50 0Z','#b0ba7e');
        g.save();g.translate(-5,-8);g.rotate(gape*.47);g.translate(5,8);
        for(let j=0;j<5&&gape>.03;j++){
            const h=1.6+gape*(j%2?3.9:5.7);
            shape('M'+(-51+j*6)+' -1l2.2 '+h+' 2.2 '+(-h)+'Z','#fff3ce');
        }
        shape('M-54 0Q-56 -4 -52 -7Q-49 -10 -45 -6Q-39 -5 -31 -7L-25 -9Q-19 -19 -12 -12L-4 -9L-4 -2L-47 2Z','#245852');
        shape('M-54 0Q-56 -4 -52 -7Q-49 -10 -45 -6Q-39 -5 -31 -7L-25 -9Q-19 -19 -12 -12Q-8 -10 -4 -8',null,'#071928',1.25);
        shape('M-53 -5Q-51 -9 -46 -6L-48 -5L-51 -5L-53 -3ZM-43 -5Q-27 -6 -23 -10L-27 -6L-38 -4Z','#649d7e');
        shape('M-54 -1Q-48 1 -42 -2Q-39 -4 -33 -2Q-29 0 -21 -3L-9 -5Q-18 3 -32 3L-53 2Z','#729275','#092833',.85);
        shape('M-52 -5Q-50 -8 -48 -5L-50 -4Z M-25 -8Q-21 -14 -14 -11L-11 -10Q-15 -7 -21 -7Z','#081a29');
        const sad=fade(miss/.22)*(1-fade((miss-.55)/.4));
        const blink=(1-.42*sad)*(1-asleep)*(alert?1:fade(Math.abs((t+.2)%3.8-.2)*10));

        g.save();g.translate(-19,-9);g.scale(1,blink);
        shape('M-3 -1Q0 -4 3 -1Q2 3 -2 1Z',['#ffbd4f','#ade889','#ff9055'][variant]);
        g.translate(alert?-.8:.76*sin(t*1.45+variant),0);
        shape('M0 -2Q1.5 -1 0 2Q-1.6 0 0 -2','#18132b');
        shape('M-2 -1H-1V0H-2Z','#fff2c4');g.restore();
        shape('M-25 -9Q-20 -17 -14 -12L-9 -10L-15 -11Q-19 -13 -25 -9Z','#75a582');
        if(blink<.5){
            g.save();g.globalAlpha*=1-2*blink;
            shape('M-25 -9Q-19 -14 -10 -10Q-16 -4 -24 -7Z','#366358');
            shape('M-23 -9Q-20 -6 -14 -9',null,'#071928',1.22);
            g.restore();
        }
        shape('M-15 -6L-9 -9L-4 -7L-8 -7Z M-8 -4L-4 -6L1 -4L-4 -3Z M-33 -5L-31 -6L-30 -4Z','#14383d');
        if(!gape)shape('M-41 -2L-40 1L-39 -2ZM-30 -1L-29 1L-28 -1Z','#c7c78c');
        // Одна слезинка после промаха. Координаты привязаны к глазу.
        if(miss>0&&miss<.95){
            const slide=fade((miss-.18)/.77),size=fade(miss/.24)*(1-fade((miss-.81)/.14));
            g.save();g.translate(-20-2*slide,-7.8+10*slide);g.scale(size,size);
            shape('M0 -1Q-3.3 2.8 0 3.2Q3.3 2.8 0 -1Z','#72d9f4','#12354b',.55);
            shape('M-.75 1Q-1.6 2.6 -.35 2.35Z','#eeffff');
            g.restore();
        }
        g.restore();g.restore();g.restore();g.restore();
        g.globalAlpha=opacity*(1-dive);
        // Вылет от поднятой ноздри. За границей силуэта капля летит по своей дуге.
        if(sniff&&age>4.86&&age<6.12)for(let j=0;j<7;j++){
            const flight=.56+.057*(j%4),u=(age-4.86-.021*j)/flight;
            if(u<=0)continue;
            const dx=(j-3.85)*6.7,h=12+(j*5%12)+9*(j%2);
            if(u>=1){
                const water=(u-1)*flight/.34;
                if(water<1&&j%2){
                    g.save();g.globalAlpha*=.73*(1-water);
                    g.beginPath();g.ellipse(-48+dx,1,1+12*water,.5+2*water,0,0,Math.PI);
                    g.lineWidth=.85;g.strokeStyle='#7edddf';g.stroke();g.restore();
                }
                continue;
            }
            const a=Math.atan2(16+4*h*(2*u-1),dx);
            g.save();g.translate(-48+dx*u,-(16+4*h*u)*(1-u));
            g.rotate(a);g.scale(1.34-u*.46,1.34-u*.46);
            shape('M-3.1 0Q1 -2.6 2 0Q1 2.6 -3.1 0Z',j%2?'#9af0e5':'#53cbe6','#13304e',.6);
            g.restore();
        }

        shape('M-59 1Q-37 3 -23 2T10 1M-19 4Q0 6 22 3M28 3L49 2M52 2Q58 1 67 2M-44 6L-30 6',null,'#438a9a',1);
        g.restore()
    }
    const riverScenes=[2,9,16,3,10,4,17,7,18,5,12,19,6,13,0,11,1,14,8,15];
    function jungleRiver(t){
        // Один эпизод на всплытие. Смена места происходит под водой.
        const cycle=Math.floor((t+3)/17),age=(t+3)%17;
        const delta=t-riverTime;
        riverTime=t;
        let caught=false;
        // Сохраняем 9 заплывов, 5 дозоров, 4 сна, 2 зевка и прежние три броска.
        const roll=riverScenes[cycle%riverScenes.length];
        const watch=roll>=9&&roll<14&&!datePalmMotion.matches?(roll%2?1:2):0;
        const cruising=roll<9, resting=roll>=14, yawning=roll>=18;
        const pads=[613,765,223,348,888,73];
        const target=pads[cycle%pads.length];
        const snap=cruising&&roll%3===2;
        // Перед рывком крокодил притормаживает и отводит голову.
        const brace=snap?fade((age-8.09)/.4)*(1-fade((age-8.49)/.29)):0;
        const lunge=snap?fade((age-8.52)/.54):0;
        const reverse=cruising&&!snap&&cycle%2;
        const position=target-(watch===1?15:watch===2?34*fade((age-3.1)/3.76):0)+(reverse?-1:1)*(cruising?201-14*age+5*brace-25*lunge:128-12*Math.min(age,2));
        const gape=yawning?fade((age-4)/.85)*(1-fade((age-5.45)/.75)):snap?fade((age-8.44)/.36)*(1-fade((age-8.95)/.18)):0;
        // Не начинать моргание во время зевка и броска. Сон наступает после закрытия пасти.
        const alert=yawning ? age>=3.75&&age<6.7 : snap&&age>=8.25&&age<9.35;
        const asleep=resting?fade((age-(yawning?6.55:3))/.65)*(1-fade((age-10)/.7)):0;
        ctx.save();ctx.globalAlpha=opacity;
        for(let base=Math.floor((lo-80)/1000)*1000;base<=hi+110;base+=1000){
            for(const [u,y,size] of [[35,425,.7],[185,412,1],[379,407,.64],[575,420,.82],[796,411,.95],[919,420,1.1]]){
                if(base+u<lo-80||base+u>hi+110)continue;
                ctx.save();ctx.translate(base+u,y);ctx.scale(size,size);
                const fill=(d,c)=>{ctx.fillStyle=c;ctx.fill(new Path2D(d))};
                for(const [x,k] of (u%3===1?[[0,.72],[11,.34]]:u%3?[[0,1],[-19,.48],[13,.65]]:[[-14,.45],[0,.65],[9,1.08],[24,.56]])){
                    ctx.save();ctx.translate(x,Math.abs(x)*.17);ctx.scale(k,k);
                    fill('M-17 1Q0 11 19 1Z','#0a1e35');
                    fill('M-17 1L-10 -9L2 -12L12 -8L17 1Z','#09192e');
                    fill('M-17 1L-10 -9L2 -12L12 -8L-4 -6Z','#234656');
                    fill('M-4 -6L12 -8L4 0H-12Z','#112b42');
                    ctx.restore();
                }
                ctx.fillStyle='#4b929895';ctx.fillRect(-28,3,14,1);ctx.fillRect(4,4,22,1);
                const pad=u%3===1?-31:38;
                ctx.translate(pad/size,10);
                const encounter=u+pad===target&&cruising;
                const visitor=encounter||u===379||u===919;
                const jump=age-(encounter?8.65:u===379?12.4:14.1);
                // Камень остаётся на месте и после прыжка. Плоскость под лапами на 9 единиц выше воды.
                ctx.save();ctx.scale(1.05/size,1.05/size);
                fill('M-20 1Q-8 6 19 1L11 -2L-15 -2Z','#071B32');
                fill('M-19 0L-16 -7L-10 -11L9 -11L15 -8L19 -1L12 1L-14 1Z','#0A1C32');
                fill('M-18 0L-15 -7L-9 -10L10 -10L16 -6L11 -4L-8 -4L-12 0Z','#163046');
                fill('M-16 -7L-9 -11L9 -11L15 -8L10 -6L-10 -6Z','#274B5B');
                fill('M-16 -7L-9 -11L2 -11L-8 -10L-12 -7Z','#426675');
                fill('M-10 -6L10 -6L6 -1L-13 0Z','#112B42');
                fill('M8 -2L13 -6L16 -6L18 -2Z','#10293F');
                ctx.fillStyle='#4B929895';ctx.fillRect(-21,1,16,.7);ctx.fillRect(6,1,14,.7);
                ctx.restore();
                ctx.save();
                ctx.translate(pad<0?-26:28,3+sin(t*1.7+u)*.7);
                for(const [x,v,k] of [[0,0,1],[12,4,.72],[-9,6,.55]]){
                    ctx.save();ctx.translate(x,v);ctx.scale(k,k);
                    fill('M-9 0A9 3 0 1 0 9 0Z','#082534');
                    fill('M0 0L-8 -1A9 2.8 0 1 1 -8 1Z','#227365');
                    fill('M-7 -1Q0 -5 8 -1Q0 -3 -7 -1','#64ad91');
                    ctx.restore();
                }
                if(u%3===1){
                    fill('M0 0Q-6 -4 -5 -6L-2 -4L0 -9L2 -4L6 -6Q5 -1 0 0','#c78dbd');
                    fill('M-3 -3L0 -1L4 -3Q0 3 -3 -3','#ffcf95');
                }
                ctx.restore();
                if(visitor){
                    const since=age-(u===379?.35:1.15);
                    const arrival=clamp01(since/.56);
                    if(since>=0&&jump<1.4){
                        const call=(t+(encounter?0:u%11))%14-2.1;
                        const puff=fade((call+.38)/.36)*(1-fade((call-.1)/.35));
                        const screenX=base+u+pad;
                        if(call>=0&&call<.15&&screenX>lo+10&&screenX<hi-10)croak((cycle+u)%3);
                        ctx.save();ctx.globalAlpha=opacity;
                        ctx.scale(1.05/size,1.05/size);
                        ctx.translate(0,-9);
                        if(jump<=0&&arrival===1){
                            ctx.fillStyle='#071C30A6';ctx.beginPath();ctx.ellipse(0,1,11,1.45,0,0,tau);ctx.fill();
                        }
                        // Линия воды скрывает тело при всплытии. Кольцо от нырка замыкается ниже неё.
                        if(arrival<1){ctx.beginPath();ctx.rect(-80,-70,140,79);ctx.clip()}
                        ctx.translate(26*(1-arrival),21*(1-arrival)-108*arrival*(1-arrival));
                        const catchTime=age-3.1-u%3*.45;
                        // Одна атака в момент касания. Повторная отрисовка того же кадра беззвучна.
                        if(!caught&&delta>0&&delta<.25&&catchTime>=.89&&catchTime-delta<.89&&
                           screenX>lo+24&&screenX<hi-10){
                            catchFly();caught=true;
                        }
                        rockFrog(ctx,jump,puff,(u+cycle)%3,catchTime,since/.56,t);
                        ctx.restore();
                    }
                }
                ctx.restore();
            }
        }
        for(let x=position+Math.floor((lo-position-100)/1000)*1000;x<hi+100;x+=1000)
            if(x>lo-100&&age<14.5){
                ctx.save();
                if(reverse){ctx.translate(2*x,0);ctx.scale(-1,1)}
                swim(ctx,t,x,443,gape,asleep,cruising,alert,snap?age-9.16:-1,cycle%3,watch);
                ctx.restore();
            }
        ctx.restore();
    }
    function shore(id,off,unit,span){
        shoreOffset=off;shoreUnit=unit;
        frame(id,off,unit);
        if(id==='north'||id==='harbour')moonPath(396,137);
        for(let base=Math.floor((lo-220)/1000)*1000;base<=hi+220;base+=1000){
            if(id==='north'){
                for(const [u,k,kind] of NORTH_HOMES){
                    const x=base+u;
                    if(x<lo-26 || x>hi+26)continue;
                    if(step!==3)chimney(x+(NORTH_CABINS[kind].vent??8)*k,northBase(u,k)-NORTH_CABINS[kind].stack*k,.39*k,u);
                    const a=.5+.5*sin(t*.89+u*1.5);

                    reflection(x-2,395,61*k,16*k,'#FFCD78',.77+.26*a+.41*stormCover,u);
                }
            }else if(id==='harbour'){
                port(base+PORT_TOWERS[0],.52);
                port(base+PORT_TOWERS[1],2.42);
                for(let u=82;u<1000;u+=250){
                    const x=base+u;
                    if(x<lo-32||x>hi+32)continue;
                    const a=.5+.5*cos(t*1.38+u);
                    for(const d of [-5,8])haze('#FF875B',x+d,277,12,11,.4*a);
                    reflection(x,389,74,16,'#FFB475',.53+.16*a,u);
                }
            }else if(id==='forest')for(const home of FOREST_HOMES)cabin(base,home);
            else if(id==='jungle')for(const x of FALLS)cascade(base+x);
        }
        if(id==='desert'){
            // Освещённая кромка шпиля меняется при проходе под луной.
            ctx.save();
            ctx.strokeStyle='#FFD194';ctx.lineWidth=.85;ctx.lineCap='round';
            for(const [u,h] of NILE_TOWERS){
                const x=1008+(u+3)*.98,y=362-h*.98;
                for(let a=x+Math.ceil((lo-5-x)/span)*span;a<hi+5;a+=span){
                    const side=Math.tanh((moon-a)/38);
                    ctx.globalAlpha=opacity*(.48+.38*moonLight)*Math.abs(side);
                    ctx.beginPath();ctx.moveTo(a,y-9.8);ctx.lineTo(a+Math.sign(side)*2.94,y);ctx.stroke();
                }
            }
            ctx.restore();
            desertArt.moonlight(ctx,lo,hi,unit);
            desertArt.sail(ctx,lo,hi,span,datePalmMotion.matches?0:t);
        }
        if(id==='jungle'||id==='desert'){
            ctx.globalAlpha=opacity;
            for(let base=Math.floor((lo-120)/span)*span;base<=hi+120;base+=span){
                for(const p of activeNight.palms){
                    const x=base+p.x;
                    if(x<lo-110 || x>hi+110)continue;
                    if(id==='desert')drawDatePalm(ctx,x,p,t);
                    else palmCrown(ctx,x,p.y,p.s,p.flip,datePalmMotion.matches?0:t,p.x*.017);
                }
            }
        }
        if(id==='desert'){
            lights(id,span);
            ctx.globalAlpha=opacity;
            desertArt.walk(ctx,lo,hi,span,datePalmMotion.matches?0:t,sandStrength());
        }
        if(id==='jungle')jungleRiver(datePalmMotion.matches?4.18:t);
        if(id==='forest'){
            for(let b=Math.floor((lo-25)/1000)*1000;b<hi+25;b+=1000){
                for(const [u,y,k] of [[22,398,.78],[149,396,.58],[351,397,.9],[408,400,.66],[611,395,.85],[836,395,.95],[951,397,.6]]){
                    if(b+u>lo-22&&b+u<hi+22)rushes(b+u,y,k,datePalmMotion.matches?0:t,u);
                }
            }
        }
        if(id==='forest'||id==='jungle')lights(id,span);
        ctx.restore();
    }
    return {aurora,lagoon,shore,windows,
        releasePictures(){brushes.clear();curtains.length=0},
        lakeState(){return {lastLakeTime,fishX,fishStart,fishDirection}},
        restoreLake(o){
            lastLakeTime=o?.lastLakeTime??-1;fishX=o?.fishX??0;
            fishStart=o?.fishStart??-100;fishDirection=o?.fishDirection??1;
        }
    };
})();
