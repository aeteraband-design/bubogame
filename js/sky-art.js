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
        if(!c||!output||AudioFX.isSfxMuted||c.state!=='running')return;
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
        if(kind==='tick'||kind==='timeout'){
            if(document.hidden||AudioFX.sfxVolume===0)return;
            // Короткий сухой щелчок и одиночный нисходящий сигнал на нуле.
            if(kind==='tick')ping(1440,1060,.085,.081);
            else ping(1030,360,.32,.098);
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
        if(kind==='mark'){ping(1090,1400,.14,.054);ping(2100,2360,.19,.021,.027);return}
        if(kind==='unlock'){ping(413,1455,.57,.07);ping(1740,1700,.48,.024,.23);return}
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
    function mark(g,k,i,x,y,scale=1,last=false){
        const u=k.clock*3.65-i*.75;
        const shine=last?(goalMotion.matches?.5:.5+.5*sin(k.clock*6)):0;
        const f=.755*scale*(goalMotion.matches?1:1+.044*sin(u))*(last?1.12+.09*shine:1);
        g.save();g.translate(x,y);g.rotate(goalMotion.matches?0:.075*sin(u*.81));g.scale(f,f);
        if(last){
            const r=22+2*shine;
            const halo=g.createRadialGradient(0,0,4,0,0,r*1.52);
            halo.addColorStop(0,k.color+'42');halo.addColorStop(.58,k.color+'91');halo.addColorStop(1,k.color+'00');
            g.fillStyle=halo;g.beginPath();g.arc(0,0,1.52*r,0,tau);g.fill();
            const a=goalMotion.matches?-.86:k.clock*2.7;
            for(let j=0;j<2;j++){
                const v=a+j*PI;
                g.lineWidth=1.5;g.strokeStyle=j?'#ffffffb5':k.color;
                g.beginPath();g.arc(0,0,r,v-1.17,v+.27);g.stroke();
                star(g,r*cos(v),r*sin(v),3.8+j+shine,j?'#fff':k.color);
            }
        }
        g.drawImage(token(k.color),-32,-32,64,64);
        if(!goalMotion.matches)star(g,6,-9,1.25+2.2*max(0,sin(u*1.6)),'#fffdeb');
        g.restore();
    }
    function glints(g,k,trail){
        if(goalMotion.matches)return;
        for(const p of trail){
            const t=k.clock-p.born;
            if(t>.31)continue;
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
        if(time>=p.travel){
            const a=(time-p.travel)/.18;
            if(a>1)return;
            g.save();g.globalAlpha=1-a*a;
            for(let i=0;i<5;i++){
                const dir=i*tau/5+.42,r=5+9*a;
                star(g,b.markX+r*cos(dir),b.markY+r*sin(dir),(1-a)*(p.last?3.5:2.55),i%2?k.color:'#fff');
            }
            g.restore();
            return;
        }
        // Едва разная дуга в начале, затем к значку слева от цифры.
        // Последние пиксели проходим со стороны кольца, в обход названия темы.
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
        const age=k.chargedAt==null?2:k.elapsed-k.chargedAt+(k.phase==='unlock'?k.t:0);
        const burst=age>=.36&&age<1.09;
        if(goalMotion.matches||!(k.phase==='fly'||k.phase==='unlock')||!burst&&!trail.length){
            if(flare)flare.hidden=true;
            return;
        }
        if(region?.b!==b)fitFlare(b);
        flare.hidden=false;
        const {g,left,top,w,h}=region;
        g.clearRect(left,top,w,h);
        for(const p of trail)credit(g,k,b,p);
        if(!burst)return;
        const s=smooth(.36,1.09,age);
        g.save();g.globalAlpha=sin(s*PI);
        for(let j=0;j<7;j++){
            const angle=(j-3)*.39,dist=20+(31+j%2*13)*s;
            const x=b.ringX+sin(angle)*dist,y=b.ringY-cos(angle)*dist;
            star(g,x,y,(j%2?2.6:4)*(1-s*.4),j%4?k.color:'#fff');
        }
        g.restore();
    }
    function drops(g,t){
        if(goalMotion.matches)return;
        for(let i=0;i<42;i++){
            const a=t-2.85-.44*rnd(i+11);if(a<=0||a>.68)continue;
            const u=tau*rnd(172+i),v=97+155*rnd(i+92),vx=cos(u)*v,vy=sin(u)*v-104;
            const x=owl.x+cos(u)*31+vx*a-45*a*a,y=owl.y+sin(u)*34+vy*a+275*a*a;
            g.save();g.globalAlpha*=(1-smooth(.25,.68,a))*smooth(0,.027,a);
            g.translate(x,y);g.rotate(Math.atan2(vy+550*a,vx));g.scale(1.45,1);
            const s=.85+2.03*rnd(i+32);dot(g,0,0,s,'#8ee5ff');dot(g,.22*s,-.22*s,.49*s,'#ffffff');g.restore();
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
            contact={at:k.bounceAt,x:owl.x,force:.67+.33*smooth(5.35,7.5,-owl.vy)};
        }
        const {x,force}=contact, gap=max(0,b.floor-owl.y);
        const press=smooth(-.017,.016,age)*(1-smooth(.016,.067,age));
        const lift=smooth(.024,.058,age)*(1-smooth(.058,.115,age));
        const settle=min(6,gap)*(1-smooth(.008,.047,age));
        const load=force*(1-smooth(18,36,gap));
        const depth=load*(15*press-4.5*lift);
        const turn=.28+(min(0,owl.rotation)-.28)*smooth(-.02,.07,age);
        return {x,depth,light:load*(press+.56*lift),settle,
            turn:turn-owl.rotation,squeeze:force*(.156*press-.057*lift)};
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
        highSide(g,t,rise,travel,slip,route.current,k.leg,release,span,k.windTravel||0);
        SkyAmbience.draw(g,t,rise,travel,route.current,k.leg,gfxQuality,span);
        g.restore();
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
    function front(g,t,rise,side,leg){
        if(rise<.1||rise>.999)return;
        g.save();g.scale(width/390,height/844);
        cloudBurst(g,t,owl.x*390/width,owl.y*844/height,rise,side,leg);g.restore();
    }
    function draw(g,k,b,each,trail){
        const gate=k.phase==='gate',up=k.phase==='up',down=k.phase==='down';
        const flying=!gate&&!up&&k.phase!=='ready'&&!down;
        const t=k.t+1.12,rise=gate?0:down?1-smooth(.53,2.28,k.t):up?smooth(1.46,2.68,t):1;
        const opening=up?smooth(2.24,3.8,t):1;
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
            const aim=width*k.startX-(2.45+.16*(k.leg-1))*60*u*(1-u/1.02);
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
            const fading=unlock?smooth(.14,.94,k.t):k.phase==='question'?1:0;
            if(g.globalAlpha>0&&fading<1){
                g.save();
                g.globalAlpha*=1-fading;
                airLines(g,k,b);
                shazamDrawStreaks();
                if(unlock||down)g.translate(-182*((k.coast||0)-(k.glide||0)),0);
                if(k.cool>0)g.globalAlpha*=smooth(0,.24,.55-k.cool);
                each(k,(i,x,y,last)=>mark(g,k,i,x,y,1,last),true);
                items.forEach(encounters.drawPickup);
                g.restore();
            }
            glints(g,k,trail);
            g.restore();
        }
        const coast=(down&&!k.fromCard)||k.phase==='unlock';
        if(gate||k.phase==='fly'||coast){
            g.save();
            if(coast)g.globalAlpha*=1-smooth(0,.46,k.t);
            if(!coast||k.t<.46){
                drawParticleList(particles);
                drawSpeedStars();
            }
            g.restore();
        }
        const zoom=gate?1:up||k.phase==='ready'?1+.36*smooth(1.37,1.91,t)+.34*smooth(2.33,2.76,t)-.32*smooth(3.21,3.86,t):
            down?1:1+.38*(1-smooth(0,.61,k.elapsed));
        const squint=owl.speedSquint;
        if(up)owl.speedSquint=max(squint||0,.59*smooth(1.34,1.67,t)*(1-smooth(2.15,2.74,t)),.98*pulse(t,3.09,.135));
        g.save();
        if(down||gate){
            const lens=1+(camZoom-1)*(down?smooth(1.38,2.39,k.t):1-smooth(0,.66,k.t));
            g.translate(width/2,height/2);g.scale(lens,lens);g.translate(-width/2,-height/2);
        }
        const squeeze=wave?.squeeze||0;
        g.translate(owl.x,owl.y+18*squeeze+(wave?.settle||0));
        if(wave)g.rotate(wave.turn);
        g.scale(zoom*(1+squeeze*.75),zoom*(1-squeeze));g.translate(-owl.x,-owl.y);
        try{drawFlightOwl()}finally{g.restore();owl.speedSquint=squint}
        if(k.phase==='fly'||coast&&k.t<.46){
            g.save();
            if(coast)g.globalAlpha*=1-smooth(0,.46,k.t);
            drawShieldBubbles();shazamDrawFx();drawIceShards();
            g.restore();
        }
        if(up||down)front(g,t,rise,true,k.leg);
        reveal(k,b,trail);
        if(up||k.phase==='ready'&&t<4.2)drops(g,t);
    }
    function release(){
        stamp=patch=contact=null;
        if(flare){flare.remove();flare=region=null}
        releaseSkyBanks();releaseSkyPuffs();SkyAmbience.release();
    }
    return {draw,sound,token,release};
})();
