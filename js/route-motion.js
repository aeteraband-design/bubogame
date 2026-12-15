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
    function haze(col,x,y,w,h,a) {
        if(a<=.003)return;
        let c=brushes.get(col);
        if(!c)c=sprite(col,96,96,g=>{
            const f=g.createRadialGradient(48,48,0,48,48,48);
            f.addColorStop(0,col);f.addColorStop(.4,col+'85');f.addColorStop(1,col+'00');
            g.fillStyle=f;g.fillRect(0,0,96,96);
        });
        ctx.globalAlpha=opacity*a;
        ctx.drawImage(c,x-w,y-h,w*2,h*2);
    }
    // Два разных полога: светлые складки движутся поперёк более медленной фиолетовой волны.
    // Мелкие вертикальные лучи уже нарисованы в текстуре, на кадр — два прохода.
    function curtain(back){
        return sprite(back?'veil':'arc',2000,510,(g,w,h)=>{
            const rng=cityRng(back?763:1208);
            for(let x=0;x<w;x++){
                const v=tau*x/w;
                const y=back ? 131+26*cos(2*v)+21*sin(v*4+1.3)+13*cos(7*v) :
                    140+33*cos(v*3)+23*sin(v*5)+6*sin(v*11+.5);
                const len=back?123+23*sin(4*v):133+14*cos(23*v)+12*rng();
                const f=g.createLinearGradient(0,(y-len)*2,0,(y+31)*2);
                f.addColorStop(0,'#5D6EFF00');
                f.addColorStop(.36,back?'#8071FF39':'#3399E21B');
                f.addColorStop(.69,back?'#B494FF8E':'#31E3D583');
                f.addColorStop(.8,back?'#BDACFF76':'#6AFFCEA5');
                f.addColorStop(.87,back?'#627AFF3B':'#4CDFBD55');
                f.addColorStop(1,'#44E5BE00');
                g.globalAlpha=.54+.17*sin(11*v)+.07*sin(55*v)+.045*sin(183*v)+.15*rng();
                g.fillStyle=f;g.fillRect(x,0,1,h);
            }
        });
    }
    function aurora(){
        const k=ctx.globalAlpha,time=routeClock,unit=height/540;
        const level=getDifficultyIndex();
        const p=level/(ROUND_GOAL-1);
        ctx.save();ctx.scale(unit,unit);
        ctx.globalCompositeOperation='screen';
        for(let i=1;i>=0;i--){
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
            // Целое число пикселей на луч убирает вертикальные швы между полосами.
            const scale=Math.abs(ctx.getTransform().a)||1;
            const dx=Math.max(1,Math.round(.48*scale))/scale;
            for(let j=0;j*dx<width/unit;j++){
                const x=j*dx;
                const a=(x+cityOffset*.045/unit)/68+time*(i?-.09:.12)+i*3.1;
                const f=a+(.28+p*.38)*sin(a*1.65+time*.33)+.14*sin(a*3.6-time*.29);
                const y=(i?101:144)+(17+p*17)*cos(f*1.15)+14*sin(2*f+.6)+p*7*cos(4*f);
                const l=(i?154:129)+19*cos(a*3)+8*sin(12*a)+p*17;
                const power=(.77+.22*sin(a*3.4+time*.54))*(.86+.06*cos(45*a+7*sin(4*a))+.046*sin(139*a)+.047*cos(a*187));
                ctx.globalAlpha=Math.min(1,k*power*(i?1.52:1.9));

                ctx.drawImage(beam,x,y-l*.84,dx,l);
            }
        }
        ctx.restore();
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
        for(const [u,v] of roof)ctx.lineTo(x+u*k,389+v*k);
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
                    haze('#FF8B31',x,q.y,29*k,24*k,.51);
                    haze('#FFE787',x,q.y-2,5,8*k,k);
                    for(let i=0;i<5;i++){
                        const v=wrap(t*(.38+.07*i)+i*.26+f);
                        ctx.fillStyle='#FFC362';ctx.globalAlpha=opacity*(1-v)*.93;
                        ctx.fillRect(x+v*(i*2+4)+2*sin(t*2+f+i),q.y-v*27,1,1.6);
                    }
                }else if(j%step===0){
                    const a=.5+.5*sin(t*(1.15+.63*q.r)+f);
                    const px=x+3*cos(t*.72+f),py=q.y+3.6*sin(.99*t+q.x);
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
                    for(const [dx,dy] of NORTH_CABINS[kind].windows)windowLight(x+dx*z,northBase(u,z)+dy*z,.64*z,a);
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
    function shore(id,off,unit,span){
        shoreOffset=off;shoreUnit=unit;
        frame(id,off,unit);
        if(id==='north'||id==='harbour')moonPath(396,137);
        for(let base=Math.floor((lo-220)/1000)*1000;base<=hi+220;base+=1000){
            if(id==='north'){
                for(const [u,k,kind] of NORTH_HOMES){
                    const x=base+u;
                    if(x<lo-26 || x>hi+26)continue;
                    if(step!==3)chimney(x+8*k,northBase(u,k)-NORTH_CABINS[kind].stack*k,.39*k,u);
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
                    else palmCrown(ctx,x,p.y,p.s,p.flip,t,p.x*.017);
                }
            }
        }
        if(id==='desert'){
            lights(id,span);
            ctx.globalAlpha=opacity;
            desertArt.walk(ctx,lo,hi,span,datePalmMotion.matches?0:t,sandStrength());
        }
        if(id==='forest'||id==='jungle')lights(id,span);
        ctx.restore();
    }
    return {aurora,lagoon,shore,windows};
})();
