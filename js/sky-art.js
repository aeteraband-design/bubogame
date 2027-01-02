// Небесная область поверх той же карты. Сова и её одежда всегда рисуются движком.
const SkyArt=(()=>{
    const {sin,cos,min,max,exp,PI}=Math,tau=2*PI;
    const clamp=n=>min(1,max(0,n));
    const smooth=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
    const rnd=n=>{const x=sin(n*245.173+7.13)*8341.523;return x-Math.floor(x)};
    const pulse=(t,c,d)=>exp(-(((t-c)/d)**2));
    function dot(g,x,y,r,color){
        g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,tau);g.fill();
    }
    const starPath=new Path2D('M0 -1.23Q.15 -.13 1 0Q.15 .14 0 1.23Q-.12 .16 -1 0Q-.1 -.15 0 -1.23');
    function star(g,x,y,r,c){
        g.save();g.translate(x,y);g.scale(r,r);g.fillStyle=c;g.fill(starPath);g.restore();
    }
    function sound(kind){
        const c=AudioFX.ctx,output=AudioFX.sfxGain;
        if(AudioFX.isSfxMuted||AudioFX.sfxVolume===0||document.hidden)return;
        if(!c||!output||c.state!=='running'){
            tutorialSession?.playQuestionSound?.(kind);
            return;
        }
        const now=c.currentTime;
        function ping(a,b,life,power,delay=0,type='sine'){
            const t=now+delay,o=c.createOscillator(),v=c.createGain();
            o.type=type;o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+life);
            v.gain.setValueAtTime(.00001,t);v.gain.exponentialRampToValueAtTime(power,t+.011);v.gain.exponentialRampToValueAtTime(.00001,t+life);
            o.connect(v);v.connect(output);o.start(t);o.stop(t+life+.02);
        }
        if(kind==='shake'){
            // Шелест перьев по движению корпуса и тихие капли с кончиков крыльев.
            const buf=c.createBuffer(1,Math.ceil(c.sampleRate*.142),c.sampleRate),d=buf.getChannelData(0);
            let seed=79;
            for(let i=0;i<d.length;i++){seed=Math.imul(seed,1664525)+1013904223>>>0;d[i]=seed/2147483648-1}
            for(let j=0;j<4;j++){
                const v=c.createGain(),src=c.createBufferSource(),bp=c.createBiquadFilter(),t=now+.079*j;
                src.buffer=buf;src.playbackRate.value=.87+.1*(j%3);bp.type='bandpass';bp.Q.value=1.1;
                bp.frequency.setValueAtTime(1030+450*(j%2),t);bp.frequency.exponentialRampToValueAtTime(4100-j*330,t+.1);
                v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(.13-j*.016,t+.024);
                v.gain.exponentialRampToValueAtTime(.0001,t+.119);
                src.connect(bp);bp.connect(v);v.connect(output);src.start(t);
            }
            ping(1280,2060,.09,.037,.13);ping(1860,2610,.105,.026,.29);
            return;
        }
        if(kind==='readStart'){
            ping(615,650,.18,.044);
            return;
        }
        if(kind==='answerStart'){
            ping(730,748,.12,.038);
            ping(940,956,.17,.036,.087);
            return;
        }
        if(kind==='tick'||kind==='timeout'){
            if(document.hidden||AudioFX.sfxVolume===0)return;
            // Короткий сухой щелчок и одиночный нисходящий сигнал на нуле.
            if(kind==='tick')ping(1100,810,.058,.039);
            else ping(770,490,.25,.068);
            return;
        }
        if(kind==='return'){
            ping(960,740,.21,.045);ping(720,550,.34,.043,.19);return;
        }
        if(kind==='vent'){
            // Тихий шелест лопастей различим ещё до подхвата струёй.
            AudioFX._whoosh(now,.64,330,680,.074);
            AudioFX._whoosh(now+.19,.49,480,1080,.052);
            return;
        }
        if(kind==='card'||kind==='exit'){
            // Тот же воздушный шелест, что у приза. На выходе порыв догоняет
            // нижний край окна при разгоне, перед первой цифрой уже тишина.
            if(kind==='card')AudioFX._whoosh(now,.37,590,3450,.133);
            else{
                ping(687,338,.19,.027);
                AudioFX._whoosh(now+.23,.46,480,4330,.161);
            }
            return;
        }
        if(kind==='blitz'){ping(143,476,.3,.085,.0,'triangle');ping(746,1809,.31,.045,.24);return}
        // Два последних подбора перед кольцом поднимают тон без наложения
        // второго сигнала на обычный звук знака.
        if(kind==='bubble'){
            ping(510,1320,.104,.062);ping(970,1610,.098,.024,.044);return;
        }
        if(kind==='nearMark'){ping(1190,1550,.123,.052);ping(1860,1930,.14,.023,.032);return}
        if(kind==='readyMark'){
            ping(790,1210,.15,.07);ping(1480,1670,.16,.043,.063);return;
        }
        if(kind==='mark'){ping(1090,1400,.14,.054);ping(2100,2360,.19,.021,.027);return}
        if(kind==='unlock'){
            // Захват и короткий взлёт. Отклик играет при попадании в счётчик.
            ping(681,484,.15,.088);ping(530,1530,.47,.064,.034);
            return;
        }
        if(kind==='ringHit'){
            ping(1520,1536,.49,.038);ping(2280,2304,.31,.016,.004);
            return;
        }
        const up=kind==='up',duration=up?1.54:1.04;
        const n=c.createBuffer(1,Math.ceil(c.sampleRate*duration),c.sampleRate),channel=n.getChannelData(0);
        let seed=552;
        for(let i=0;i<channel.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;channel[i]=seed/2147483648-1}
        const src=c.createBufferSource(),bp=c.createBiquadFilter(),v=c.createGain();
        src.buffer=n;bp.type='bandpass';bp.Q.value=.82;
        bp.frequency.setValueAtTime(up?120:920,now);bp.frequency.exponentialRampToValueAtTime(up?1780:160,now+duration);
        v.gain.setValueAtTime(.001,now);v.gain.linearRampToValueAtTime(up?.35:.19,now+.48);
        v.gain.exponentialRampToValueAtTime(.001,now+duration);
        src.connect(bp);bp.connect(v);v.connect(output);src.start(now);
        if(up){
            const f=[77,303,520,438,135,97][route.current];
            ping(f,f*2.9,1.1,.055,.12,route.current===0?'triangle':'sine');
            ping(330,1512,.64,.035,.61);
        }
    }
    // Объёмный знак со светлой гранью. Один атласный рисунок на текущую тему.
    let stamp,ink;
    const hook=new Path2D('M-7.3 -5.8 C-6.2 -10.7 -.8 -12.4 3.8 -10.7 C8.6 -9.1 9.5 -3.4 5.2 .1 C3.1 1.8 2.45 1.9 2.36 4.1 Q2.31 4.65 1.13 4.65 L-1.42 4.65 Q-2.85 4.65 -2.82 3.45 C-2.78 .25 -1.8 -.55 .6 -2.34 C2.97 -4.11 2.73 -6.31 .1 -6.31 Q-1.86 -6.27 -2.66 -4.34 Q-3.1 -3.26 -4.26 -3.61 L-6.52 -4.31 Q-7.64 -4.67 -7.3 -5.8 Z');
    hook.moveTo(2.25,10.05);hook.arc(-.25,10.05,2.5,0,tau);
    function token(color){
        if(stamp&&ink===color)return stamp;
        ink=color;stamp=document.createElement('canvas');stamp.width=stamp.height=192;
        const g=stamp.getContext('2d',{willReadFrequently:true});g.translate(96,96);g.scale(3,3);
        const halo=g.createRadialGradient(0,0,3,0,0,30);
        halo.addColorStop(0,color+'c4');halo.addColorStop(.49,color+'54');halo.addColorStop(1,color+'00');
        g.fillStyle=halo;g.fillRect(-32,-32,64,64);
        g.lineJoin='round';g.lineCap='round';g.strokeStyle='#200b45e8';g.lineWidth=3.95;g.stroke(hook);
        g.strokeStyle=color;g.lineWidth=2.3;g.stroke(hook);
        const face=g.createLinearGradient(-5,-10,7,9);
        face.addColorStop(0,'#ffffff');face.addColorStop(.5,'#fff');face.addColorStop(1,color);
        g.fillStyle=face;g.fill(hook);
        g.lineWidth=.85;g.strokeStyle='#fffef9';g.stroke(hook);
        return stamp;
    }
    // Оболочка отделяется от знака только при переходе к соседнему.
    function questionMark(g,color,clock,scale=1,age=1,ready=true,shellOnly=false){
        const still=goalMotion.matches,shine=still?.5:.5-.5*cos(clock*8);
        const angle=still?-.98:clock*3.55;
        const t=still?1:clamp(age/.29);
        const rise=smooth(0,.44,t),pop=rise*(1-smooth(.44,1,t));
        const size=.75+.25*rise+.145*pop;
        const flex=.102*sin(t*tau)*(1-t);
        const r=22+1.4*shine;
        g.save();
        g.scale(scale*size*(1-flex),scale*size*(1+flex));
        g.save();
        g.globalAlpha*=smooth(0,.26,t);
        // Пульсирующий светлый обод не зависит от контраста цвета темы с небом.
        g.save();
        g.globalAlpha*=.48+.38*shine;
        g.beginPath();g.arc(0,0,r+4+1.5*shine,0,tau);
        g.strokeStyle='#fffade';g.lineWidth=ready?2.3:1.55;g.stroke();
        g.restore();
        const glow=g.createRadialGradient(0,0,r-2,0,0,r+11);
        glow.addColorStop(0,color+'c4');glow.addColorStop(1,color+'00');
        dot(g,0,0,r+11,glow);
        const glass=g.createRadialGradient(0,-2,6,0,0,r);
        glass.addColorStop(0,'#130d32f5');glass.addColorStop(.63,'#181431e8');
        glass.addColorStop(1,color+'80');
        dot(g,0,0,r,glass);
        g.strokeStyle='#251339';g.lineWidth=4.4;g.stroke();
        g.strokeStyle=color;g.lineWidth=2.6;g.stroke();
        g.lineCap='round';
        g.beginPath();g.arc(0,0,r-4,3.55,4.2);g.strokeStyle='#ffffffe0';g.lineWidth=2.5;g.stroke();
        dot(g,4-r,0,1.15,'#ffffffaa');
        for(let j=0;j<2;j++){
            const a=angle+j*PI;
            g.beginPath();g.arc(0,0,r,a-.94,a+.1);
            g.strokeStyle='#fffade';g.lineWidth=2.4;g.stroke();
            star(g,r*cos(a),r*sin(a),j?2.45:3.5+shine,'#fffef1');
        }
        g.restore();
        if(!shellOnly)g.drawImage(token(color),-38,-38,76,76);
        g.restore();
    }
    function mark(g,k,i,x,y,scale=1,last=false){
        const u=k.clock*3.65-i*.75;
        g.save();g.translate(x,y);
        if(last)questionMark(g,k.color,k.clock,scale);
        else{
            const f=.755*scale*(goalMotion.matches?1:1+.044*sin(u));
            g.rotate(goalMotion.matches?0:.075*sin(u*.81));g.scale(f,f);
            g.drawImage(token(k.color),-32,-32,64,64);
            if(!goalMotion.matches)star(g,6,-9,1.25+2.2*max(0,sin(u*1.6)),'#fffdeb');
        }
        g.restore();
    }
    // Время и позиции знаков берём из текущего кадра полёта, включая
    // паузу и ускорение. По дуге перескакивает только стекло.
    let bubble;
    function drawMarks(g,k,each){
        let target,prev;
        each(k,(i,x,y,last)=>{
            if(last)target={i,x,y};
            else if(bubble?.sky===k&&(i===bubble.i||i===bubble.from)){
                // Два промаха подряд. Прежний знак не исчезает из ряда.
                if(prev)mark(g,k,prev.i,prev.x,prev.y);
                prev={i,x,y};
            }
            else mark(g,k,i,x,y);
        },true);
        if(!target){
            if(prev)mark(g,k,prev.i,prev.x,prev.y);
            bubble=null;
            return;
        }
        const {i,x,y}=target,ready=i===k.first;
        if(bubble?.sky!==k||bubble.i!==i){
            const move=prev&&prev.i===bubble.i&&!goalMotion.matches;
            bubble={sky:k,i,born:k.clock,from:move?prev.i:null};
            if(move)bubble.span=(ready ? .134 : .205)/max(1,k.pace||1);
        }
        const age=k.clock-bubble.born;
        if(prev&&bubble.from!=null&&age<bubble.span&&!goalMotion.matches){
            const u=smooth(0,bubble.span,age),lift=sin(PI*u);
            const dx=x-prev.x,dy=y-prev.y;
            const a=Math.atan2(dy,dx);
            g.save();
            g.translate(prev.x+u*dx,prev.y+u*dy-13*lift);
            g.rotate(a);
            g.scale(1+.22*lift,1-.16*lift);
            g.rotate(-a);
            // На просвет виден фон. Подсветка внутри не выглядит как ещё один предмет.
            g.globalAlpha*=1-.38*lift;
            questionMark(g,k.color,k.clock,1,1,ready,true);
            g.restore();
            // При переходе стекла оба вопроса видны на своих местах.
            mark(g,k,prev.i,prev.x,prev.y,1+.32*(1-u));
            mark(g,k,i,x,y,1+.32*u);
            return;
        }
        if(prev)mark(g,k,prev.i,prev.x,prev.y);
        bubble.from=null;
        g.save();g.translate(x,y);
        questionMark(g,k.color,k.clock,1,bubble.span?1:age,ready);
        g.restore();
    }
    function glints(g,k,trail){
        if(goalMotion.matches)return;
        for(const p of trail){
            const t=k.clock-p.born;
            if(t<0||t>.31)continue;
            for(let r=0;r<6;r++){
                const a=r*tau/6+2*t,rad=12+98*t;
                star(g,p.x+rad*cos(a),p.y+rad*sin(a),max(0,3.8-12*t),r%2?k.color:'#fff');
            }
        }
    }
    // Один прозрачный слой над HUD. До полёта его нет, в полёте он занимает
    // только коридор между совой и маленьким знаком выбранной раскладки.
    let flare,region;
    function fitFlare(b){
        const left=max(0,Math.floor(min(b.ringX-82,b.markX-72,getOwlStartX()-102)));
        const right=min(width,Math.ceil(max(b.ringX+82,b.markX+72,width*.5+102)));
        const top=max(0,Math.floor(b.top-80)),bottom=min(height,Math.ceil(max(b.markY,b.ringY)+48));
        const w=right-left,h=bottom-top,d=min(gfxQuality==='low'?1.25:2,1380/h);
        if(!flare){
            flare=document.createElement('canvas');flare.id='skyFlare';flare.setAttribute('aria-hidden','true');
            container.appendChild(flare);
        }
        flare.width=Math.ceil(w*d);flare.height=Math.ceil(h*d);
        flare.style.width=100*w/width+'%';flare.style.height=100*h/height+'%';
        flare.style.left=100*left/width+'%';flare.style.top=100*top/height+'%';
        const g=flare.getContext('2d'),sx=flare.width/w,sy=flare.height/h;
        g.setTransform(sx,0,0,sy,-left*sx,-top*sy);
        region={g,b,left,top,w,h};
    }
    function credit(g,k,b,p){
        const time=k.clock-p.born;
        if(time<0)return;
        if(time>=p.travel){
            const a=(time-p.travel)/.18;
            if(a>1)return;
            g.save();g.globalAlpha*=1-a*a;
            for(let i=0;i<5;i++){
                const dir=i*tau/5+.42,r=5+9*a;
                star(g,b.markX+r*cos(dir),b.markY+r*sin(dir),(1-a)*(p.last?3.5:2.55),i%2?k.color:'#fff');
            }
            g.restore();
            return;
        }
        // Дуги из разных точек сходятся у знака над счётчиком в центре кольца.
        const v=smooth(0,p.travel,time),step=min(.031,8/max(80,b.markY-p.y));
        const dx=b.markX-p.x,dy=b.markY-p.y;
        for(let j=7;j>=0;j--){
            const a=max(0,v-j*step),arc=sin(PI*a);
            const x=p.x+dx*a+arc*(16*p.turn*(1-a)-min(72,dy*.193)*a*a);
            const y=p.y+dy*a;
            if(j)dot(g,x,y,(p.last?2.8:2.15)*(1-j/8)*arc,j<3?'#ffffffe6':k.color+'bb');
            else mark(g,k,0,x,y,1-.36*smooth(.42,1,v),p.last&&v<.87);
        }
    }
    function reveal(k,b,trail){
        const remaining=k.phase==='unlock'?(k.arcTime??.46)-k.t:Infinity;
        const burst=remaining<=.16&&remaining>0;
        if(goalMotion.matches||!(k.phase==='fly'||k.phase==='unlock')||!burst&&!trail.length){
            if(flare)flare.hidden=true;
            return;
        }
        if(region?.b!==b)fitFlare(b);
        flare.hidden=false;
        const {g,left,top,w,h}=region;
        g.clearRect(left,top,w,h);
        // Сам особый знак виден до счётчика. Остальные следы успевают погаснуть.
        g.save();
        for(const p of trail){
            g.globalAlpha=p.last?1:smooth(0,.055,remaining);
            credit(g,k,b,p);
        }
        g.restore();
        if(!burst)return;
        const s=1-smooth(0,.16,remaining);
        g.save();g.globalAlpha=sin(s*PI);
        for(let j=0;j<7;j++){
            const angle=(j-3)*.39,dist=20+(31+j%2*13)*s;
            const x=b.ringX+sin(angle)*dist,y=b.ringY-cos(angle)*dist;
            star(g,x,y,(j%2?2.6:4)*(1-s*.4),j%4?k.color:'#fff');
        }
        g.restore();
    }
    // Держим каплю на пере до рывка. После отрыва начало дуги уже не зависит от совы.
    const rainPath=new Path2D('M0 -1.74C-.23 -1.03 -1.05 -.29 -1 .31C-.95 1.52 .96 1.52 1 .31C1.05 -.29 .23 -1.03 0 -1.74Z');
    const beads=[[-6,-11,3.35,2.994],[-11,1.3,3.15,3.026,1],[.6,-14,2.6,3.13],[-5,4,2.35,3.16,1],[9,6.4,2.5,3.078]];
    // Точки отрыва нужны и после восстановления Canvas. В сохранение они не попадают.
    const sprayByAscent=new WeakMap();
    function rain(g,x,y,r,turn,opacity){
        g.save();g.globalAlpha*=opacity;g.translate(x,y);g.rotate(turn);g.scale(r,r);
        g.fillStyle='#72d9ff';g.fill(rainPath);
        g.lineWidth=.2;g.strokeStyle='#2365a8';g.stroke(rainPath);
        g.beginPath();g.ellipse(-.29,-.18,.23,.55,.49,0,tau);g.fillStyle='white';g.fill();
        g.restore();
    }
    function drops(g,k,t,zoom){
        if(shieldTime>0||freezeTime>0||goalMotion.matches||t<2.39||t>3.885)return;
        let origins=sprayByAscent.get(k);
        if(!origins)sprayByAscent.set(k,origins=[]);
        const rot=owl.rotation+(owl.lean||0),sc=zoom*owlBodyScale(SHZ);
        for(let i=0;i<beads.length;i++){
            const [bx,by,r,at,wing]=beads[i],a=t-at;
            if(a>.68)continue;
            let x=bx,y=by+.8*smooth(2.4,at,t);
            if(wing){
                const w=.52*owl.wing-.16*(owl.boostK||0)-.1;
                x=-4+cos(w)*bx-sin(w)*by;
                y=1.5+sin(w)*bx+cos(w)*by;
            }
            const dx=x-OWL_CX,dy=y-OWL_CY;
            const px=owl.x+sc*(OWL_CX+dx*cos(rot)-dy*sin(rot)),py=owl.y+sc*(OWL_CY+dx*sin(rot)+dy*cos(rot));
            if(a<0){
                origins[i]=null;
                rain(g,px,py,r,-.12+rot*.33,smooth(2.42+i*.026,2.58+i*.026,t));
                continue;
            }
            const start=origins[i]??={x:px,y:py};
            for(let j=0;j<4;j++){
                const age=a-.015*j;if(age<0||age>.62)continue;
                const z=i*11+j,d=i===2||i===4?1:-1;
                const vx=d*(95+129*rnd(z+39)+(j?0:42)),vy=-55-174*rnd(z+5)-(wing?-81:18);
                const x=start.x+vx*age,y=start.y+vy*age+317*age*age;
                const dir=Math.atan2(-vx,vy+634*age);
                rain(g,x,y,(j?1.32+rnd(z+2)*.79:r*1.1)*(1-.32*age),dir*smooth(0,.068,age),1-smooth(.26,.62,age));
            }
        }
    }
    function streaks(g,k,rise){
        const strength=sin(PI*rise);
        if(strength<.002||goalMotion.matches)return;
        g.save();g.globalAlpha*=strength;g.lineCap='round';
        for(let j=0;j<39;j++){
            const x=rnd(j+61)*width;
            if(Math.abs(owl.x-x)<39)continue;
            const y=(rnd(j+29)*1200+rise*1820)%1200-140;
            g.strokeStyle=j%4?'#c3d9ff65':'#f3d9ffad';g.lineWidth=.5+1.5*rnd(j+77);
            g.beginPath();g.moveTo(x,y);g.lineTo(x+2,y+(26+62*rnd(j))*strength);g.stroke();
        }
        for(let i=0;i<24;i++){
            const u=(.75*rnd(16+i)+k.clock*1.5)%1,x=owl.x-9+sin(9*u+i+3*k.clock)*(21+u*52);
            const y=owl.y+(k.phase==='down'?-1:1)*(u*234+11);
            g.globalAlpha=strength*(1-u);
            if(i%3===0)star(g,x,y,3.8,'#fff2a1');
            else dot(g,x,y,2.2*(1-u)+.7,i%2?'#7af7ff':'#ffb4fe');
        }
        g.restore();
    }
    // Сжимаем только слой под лапками. Взлёт и возврат облака идут по часам полёта.
    let patch,contact;
    function cloudWave(k,b){
        if(goalMotion.matches||k.phase!=='fly'||k.bounceAt==null)return null;
        const age=k.clock-k.bounceAt;
        if(age<0||age>=.115)return null;
        if(!contact||contact.at!==k.bounceAt){
            contact={at:k.bounceAt,x:owl.x,force:.67+.33*smooth(5.7,7.95,-owl.vy)};
        }
        const {x,force}=contact, gap=max(0,b.floor-owl.y);
        const press=smooth(-.017,.016,age)*(1-smooth(.016,.067,age));
        const lift=smooth(.024,.058,age)*(1-smooth(.058,.115,age));
        const settle=min(6,gap)*(1-smooth(.008,.047,age));
        const load=force*(1-smooth(18,36,gap));
        const depth=load*(15*press-4.5*lift);
        const turn=.28+(min(0,owl.rotation)-.28)*smooth(-.02,.07,age);
        return {x,depth,light:load*(press+.56*lift),settle,
            turn:freezeTime>0||owl.spinAngle?0:turn-owl.rotation,squeeze:force*(.156*press-.057*lift)};
    }
    function pressCloud(g,b,wave){
        if(!wave.light)return;
        const {a,d,e,f}=g.getTransform();
        const rx=Math.round(42*a),ry=Math.round(42*d);
        const x=Math.round(wave.x*a+e)-rx,y=Math.round((b.floor+11)*d+f)-ry;
        if(!patch)patch=document.createElement('canvas');
        if(patch.width!==2*rx||patch.height!==2*ry){patch.width=2*rx;patch.height=2*ry}
        const c=patch.getContext('2d',{alpha:false});
        c.drawImage(g.canvas,x,y,2*rx,2*ry,0,0,2*rx,2*ry);
        // Мягкий блик ложится на рисунок до сжатия, повторяя прогиб.
        c.save();c.translate(rx,ry-5*d);c.scale(36*a,12*d);
        c.globalAlpha=wave.light*.24;
        c.globalCompositeOperation='screen';
        const rim=c.createRadialGradient(0,0,0,0,0,1);
        rim.addColorStop(0,'#ffeced');rim.addColorStop(.52,'#ffe9efb0');rim.addColorStop(1,'#ffeaff00');
        c.fillStyle=rim;c.fillRect(-1,-1,2,2);
        c.restore();
        // Делим исходный рисунок на уровне удара. На краях сдвиг нулевой,
        // а целые столбцы экрана стыкуются без швов при любом масштабе.
        g.save();
        g.resetTransform();
        for(let i=0;i<2*rx;i++){
            const t=(i+.5-rx)/rx;
            const y0=ry-wave.depth*d*(1-t*t)**2;
            g.drawImage(patch,i,0,1,y0,x+i,y,1,ry);
            g.drawImage(patch,i,y0,1,2*ry-y0,x+i,y+ry,1,ry);
        }
        g.restore();
    }
    function backdrop(g,k,t,rise,release){
        const scale=height/844,span=max(390,width/scale);
        const travel=k.distance/182+(k.coast||0);
        const slip=goalMotion.matches?0:(k.phase==='down'?1-smooth(0,.61,k.t):1)*
            (.73*pulse(k.elapsed,.32,.176)+.16*pulse(k.elapsed,k.lastTap+.087,.086)+.22*max(0,gameSpeedFactor-1));
        g.save();g.translate((width-span*scale)*.5,0);g.scale(scale,scale);
        const start=k.entryMoon??(moonPhase<0?moonPhaseTarget():moonPhase);
        const phase=k.leg===3?start+(1-start)*smooth(0,55,k.elapsed):start;
        highSide(g,t,rise,travel,slip,route.current,k.leg,release,span,k.windTravel||0,phase);
        SkyAmbience.draw(g,t,rise,travel,route.current,k.leg,gfxQuality,span);
        if(route.current===1&&!tutorialSession){
            const {x,y,size}=skyMoon.planet(span,travel);
            const planet=planetForScreen(size,scale*viewScale*renderScale*WORLD_K);
            g.drawImage(planet,x-size/2,y-size/2,size,size);
        }
        g.restore();
        if(tutorialSession){g.save();drawMoon();g.restore()}
    }
    function airLines(g,k,b){
        if(!k.wind||k.wind<.02||goalMotion.matches)return;
        // Короткие блики набегают по периферии. В центре остаётся чистая дорожка.
        const alpha=g.globalAlpha,span=width+166;
        const distance=k.distance+(k.coast||0)*182;
        g.save();g.lineCap='round';
        for(let i=0;i<15;i++){
            const layer=rnd(i+46),length=22+60*layer;
            const x=width+55-((rnd(i+201)*span+distance*(1.85+1.54*layer))%span);
            const y=(i%2?b.top:b.floor)+(i%2?1:-1)*(.055+.166*rnd(i+14))*(b.floor-b.top);
            const a=k.wind*alpha*(.2+.22*layer)*smooth(0,62,Math.abs(y-owl.y));
            if(a<.008)continue;
            g.lineWidth=.7+layer*1.1;
            g.strokeStyle=i%3?'#eff4ff':'#c6dcff';
            for(let j=0;j<3;j++){
                g.globalAlpha=a*(1-j*.3);
                g.beginPath();g.moveTo(x+length*j/3,y);g.lineTo(x+length*(j+1)/3,y);g.stroke();
            }
            if(i%4===0){g.globalAlpha=a*1.7;star(g,x,y,2.4+1.8*layer,'#fff')}
        }
        g.restore();
    }
    // Смешиваем гряду целиком. Иначе наложенные клубы закроют сову даже при низкой альфе.
    let veil;
    function front(g,t,rise,side,leg,up=false){
        if(rise<.1||rise>.999)return;
        g.save();g.scale(width/390,height/844);
        const x=owl.x*390/width,y=owl.y*844/height;
        const ascending=up&&side&&!goalMotion.matches;
        if(ascending&&rise>.25&&rise<.77){
            if(!veil){
                const layer=document.createElement('canvas');
                layer.width=585;layer.height=1266;
                veil=layer.getContext('2d');
                veil.setTransform(1.5,0,0,1.5,0,0);
            }
            veil.clearRect(0,0,390,844);
            cloudBurst(veil,t,x,y,rise,true,leg,true);
            g.globalAlpha*=1-.27*smooth(.28,.44,rise)*(1-smooth(.57,.74,rise));
            g.drawImage(veil.canvas,0,0,390,844);
        }else cloudBurst(g,t,x,y,rise,side,leg,ascending);
        g.restore();
    }
    function drawFinishFlag(g,time){
        g.save();
        g.rotate(goalMotion.matches?0:.045*Math.sin(time*5));
        g.font='900 38px "Font Awesome 6 Free"';
        g.textAlign='center';g.textBaseline='middle';
        g.fillStyle='#ffe28a';g.shadowColor='#46123e';g.shadowBlur=6;
        g.fillText('\uf11e',0,0);
        g.restore();
    }
    function riseAt(k){
        if(k.phase==='gate')return 0;
        if(k.phase==='up')return smooth(1.46,2.68,k.t+1.12);
        if(k.phase==='down'&&k.leg!==3)return 1-smooth(.53,2.28,k.t);
        return 1;
    }
    const mapVisible=k=>riseAt(k)<.585;
    function draw(g,k,b,each,trail){
        const unlockTime=k.phase==='unlock'?(k.arcTime??.46):0;
        const gate=k.phase==='gate',up=k.phase==='up',down=k.phase==='down';
        const flying=!gate&&!up&&k.phase!=='ready'&&!down,finish=down&&k.leg===3;
        const t=k.t+1.12,rise=riseAt(k);
        const opening=up?smooth(2.24,3.8,t):1;
        if(gate&&!tutorialSession){
            // До подхвата продолжается та же сцена с погодой, водой, щитом и последними трубами.
            const lens=1+(camZoom-1)*(1-smooth(0,.66,k.t));
            drawScene(null,g,false,0,{lens,paint(){
                g.save();
                SkyGates.draw(g,k.clock,k.x,b.gateY,0,route.current,gfxQuality);
                g.restore();
            }});
            reveal(k,b,trail);
            return;
        }
        if(rise<.585){
            g.save();
            drawScene(null,g,true,rise*height*.96);
            if(gate&&k.exitPipes)pipes.forEach(drawPipe);
            if(gate&&route.current===1)encounters.drawDeparture();
            g.restore();
        }
        const wave=cloudWave(k,b);
        if(rise>.415){
            g.save();g.globalAlpha*=smooth(.415,.585,rise);
            backdrop(g,k,k.air||0,rise,opening);g.restore();
            if(wave)pressCloud(g,b,wave);
        }
        if((gate||up)&&rise<.44){
            const u=min(.51,k.t);
            const aim=width*k.startX-SkyFlight.gateSpeed(k.leg)*60*u*(1-u/1.02);
            const x=gate?k.x:aim+smooth(1.44,2.14,t)*(width*.39-aim);
            g.save();g.globalAlpha*=1-smooth(.26,.43,rise);
            SkyGates.draw(g,k.clock,x,b.gateY+rise*height*1.73,up?smooth(1.19,1.61,t):0,route.current,gfxQuality);
            g.restore();
        }
        if(up||down){
            front(g,t,rise,false,k.leg);
            streaks(g,k,rise);
        }
        if(flying||down){
            g.save();
            const unlock=k.phase==='unlock';
            if(down)g.globalAlpha*=k.fromCard?0:1-smooth(.14,.72,k.t);
            const fading=unlock?smooth(.08,unlockTime,k.t):k.phase==='question'?1:0;
            if(g.globalAlpha>0&&fading<1){
                g.save();
                g.globalAlpha*=1-fading;
                airLines(g,k,b);
                shazamDrawStreaks();
                if(unlock||down)g.translate(-182*((k.coast||0)-(k.glide||0)),0);
                // Во время притяжения ШАЗАМа предметы пересекают дорожку.
                // Оставляем вопрос и его пузырёк на переднем плане.
                for(const it of items)encounters.drawPickup(it);
                const visitor=k.crossing?.bird;
                if(visitor){
                    g.save();g.globalAlpha*=visitor.fade??1;
                    SkyVisitors.draw(g,visitor.x,visitor.y,k.clock,route.current,visitor);
                    g.restore();
                }
                drawMarks(g,k,each);
                g.restore();
            }
            glints(g,k,trail);
            g.restore();
        }
        if(gate){
            for(const it of items)if(it.isCollecting&&!it.ringFlight)encounters.drawPickup(it);
            FlightRing.behindOwl(g,1);
        }
        const coast=(down&&!k.fromCard)||k.phase==='unlock';
        const coastTime=unlockTime||.46;
        const departing=up&&rise<.585;
        const weather=1-smooth(.06,.585,rise);
        if(gate||k.phase==='fly'||coast||departing){
            g.save();
            if(departing)g.globalAlpha*=weather;
            if(coast)g.globalAlpha*=1-smooth(0,coastTime,k.t);
            if(!coast||k.t<coastTime){
                drawParticleList(particles);
                drawSpeedStars();
            }
            g.restore();
        }
        if(k.finishFlag&&!k.finishFlag.caught){
            g.save();g.translate(k.finishFlag.x,k.finishFlag.y);
            drawFinishFlag(g,k.clock);
            g.restore();
        }
        const zoom=gate?1:up||k.phase==='ready'?1+.36*smooth(1.37,1.91,t)+.34*smooth(2.33,2.76,t)-.32*smooth(3.21,3.86,t):
            down?1+(finish&&!goalMotion.matches?.36*smooth(0,.93,k.t):0):1+.38*(1-smooth(0,.61,k.elapsed));
        const squint=owl.speedSquint;
        if(up)owl.speedSquint=max(squint||0,.59*smooth(1.34,1.67,t)*(1-smooth(2.15,2.74,t)),.98*pulse(t,3.09,.135));
        g.save();
        if(gate||down&&!finish){
            const lens=1+(camZoom-1)*(down?smooth(1.38,2.39,k.t):1-smooth(0,.66,k.t));
            g.translate(width/2,height/2);g.scale(lens,lens);g.translate(-width/2,-height/2);
        }
        const squeeze=wave?.squeeze||0;
        g.translate(owl.x,owl.y+18*squeeze+(wave?.settle||0));
        if(wave)g.rotate(wave.turn);
        g.scale(zoom*(1+squeeze*.75),zoom*(1-squeeze));g.translate(-owl.x,-owl.y);
        try{drawFlightOwl()}finally{g.restore();owl.speedSquint=squint}
        if(gate||k.phase==='fly'||coast&&k.t<coastTime||departing){
            g.save();
            if(departing)g.globalAlpha*=weather;
            if(coast)g.globalAlpha*=1-smooth(0,coastTime,k.t);
            drawShieldBubbles();shazamDrawFx();drawIceShards();
            g.restore();
        }
        if(!tutorialSession && (up||down) && weather>0){
            if(!citySnow() && gfxQuality==='high' && stormGradeK()>=.02){
                stormGrade(weather);
                if(up){
                    g.save();
                    g.translate(owl.x,owl.y);g.scale(zoom,zoom);g.translate(-owl.x,-owl.y);
                    stormDrawLitOwl(stormGradeK()*weather,1);
                    g.restore();
                }
            }
            stormDrawRain(weather,1);
        }
        if(up||down)front(g,t,rise,true,k.leg,up);
        reveal(k,b,trail);
        if(up||k.phase==='ready'&&t<4.2)drops(g,k,t,zoom);
    }
    function release(){
        stamp=patch=contact=bubble=null;
        veil=null;
        if(flare){flare.remove();flare=region=null}
        releaseSkyBanks();releaseSkyPuffs();SkyAmbience.release();
    }
    function drawFinalSky(g,k){backdrop(g,k,k.air,1,1)}
    return {draw,mapVisible,drawFinishFlag,drawFinalSky,sound,token,mark,questionMark,release};
})();
