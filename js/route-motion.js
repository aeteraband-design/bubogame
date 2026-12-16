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
    const clamp01=v=>Math.min(1,Math.max(0,v));
    function fade(v){v=clamp01(v);return v*v*(3-2*v)}
    let lastCroak=-Infinity;
    function croak(variant){
        const a=AudioFX;
        if(!gameActive||waitingFirstTap||flightHeld||tutorialSession||a.isSfxMuted||a.ctx?.state!=='running'||t-lastCroak<10)return;
        lastCroak=t;
        const pitch=[228,176,205][variant],now=a.ctx.currentTime;
        for(let i=0;i<(variant===2?2:1);i++){
            const start=now+i*.21,f=pitch*(1-i*.15);
            for(let j=0;j<6;j++){
                const v=sin((j+.5)*PI/6),hz=f*(.93+.26*v-j*.018);
                a._toneSweep(start+j*.027,.049,hz,hz*.84,1250,520,.037*v,'triangle',.36);
                a._toneSweep(start+j*.027,.042,hz*2.9,hz*2.35,1700,800,.012*v,'sine',.22);
            }
        }
    }
    function lilyFrog(g,age,puff){
        const jump=clamp01(age/.52),arc=4*jump*(1-jump);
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
            g.translate(-39,13);g.globalAlpha=opacity*(1-v);
            g.strokeStyle='#78d8cd';g.lineWidth=.9;
            g.beginPath();g.ellipse(0,0,3+v*20,1+v*4,0,0,tau);g.stroke();
            for(let j=0;j<7;j++){
                const u=clamp01(v*(1.5+j%3*.32));
                oval((j-3)*6*u,-4*u*(1-u)*(6+j%3*3),1-u,1.8*(1-u),'#8edbd7');
            }
            g.restore();return;
        }
        const crouch=fade((age+.19)/.19)*(1-fade(jump*5));
        g.beginPath();g.rect(-72,-80,120,93);g.clip();
        g.translate(-41*jump,27*jump*jump-22*arc);
        g.rotate(-.16*arc-1.08*fade((jump-.38)/.58));
        g.scale(1+.1*crouch,1-.21*crouch+.08*sin(3*t)*.3);
        g.lineCap='round';g.lineJoin='round';
        for(const dir of [-1,1]){
            g.save();g.scale(dir,1);
            const stretch=fade(jump*5)*(1-fade((jump-.74)*4));
            const kneeX=8+2*stretch,kneeY=-3+stretch*4;
            const footX=9+stretch*7,footY=stretch*6;
            const leg='M5 -4L'+kneeX+' '+kneeY+'L'+(footX-3)+' '+footY+'H'+footX;
            if(dir<0)g.scale(1-stretch*.64,1);
            oval(kneeX,kneeY,3.8,3.1,'#439358',ink);
            paint(leg,null,ink,3.5);
            paint(leg,null,'#81be5b',1.9);
            g.restore();
        }
        oval(0,-5,7.3,5.3,'#37865a',ink);
        oval(0,-4,4.6,3.8,'#ffde87');
        for(const dir of [-1,1]){
            g.save();g.scale(dir,1);
            paint('M5 -6Q6 -4 3 0L5 0',null,ink,3.6);
            paint('M5 -6Q6 -4 3 0L5 0',null,'#78bb59',2.1);
            oval(7,-7,1.5+3*puff,2.4+2.6*puff,'#e6ce70',ink);
            if(puff>.3)oval(8,-8,1.1*puff,.8*puff,'#fff6b8');
            g.restore();
        }
        g.translate(0,-.7*puff);
        paint('M-8 -8Q-10 -10 -8 -12Q-8 -19 -2 -15L2 -15Q8 -19 8 -12Q11 -9 7 -7Q0 -3 -8 -8Z','#62b957',ink,1.1);
        paint('M-7 -9Q0 -6 7 -9Q1 -2 -7 -9Z','#ffedaa');
        paint('M-6 -9Q0 -6 6 -9',null,ink,.86);
        const open=fade(Math.abs((t+.6)%3.6-.3)*7);
        for(const x of [-5,5]){
            oval(x,-13,3.05,.44+open*2.7,'#fff5b4',ink);
            oval(x+.55,-13,1.94,.38+open*1.94,ink);
            oval(x,-14,open*.78,open*.78,'white');
            oval(x*.24,-10.7,.45,.5,'#144533');
        }
        g.restore();
    }
    function swim(g,t,x,y,gape,asleep,cruising,alert){
        const wave=Math.sin(t*2),phase=t*1.65;
        g.save();g.translate(x,y);g.scale(.88,.88);g.lineCap='round';
        const shape=(d,f,b,w=1)=>{const a=new Path2D(d);if(f){g.fillStyle=f;g.fill(a)}if(b){g.strokeStyle=b;g.lineWidth=w;g.stroke(a)}};
        for(let j=0;j<4&&cruising;j++){
            const u=(t*.46+j/4)%1;g.globalAlpha=opacity*(1-u)*.55;g.strokeStyle='#66bac0';g.lineWidth=.85;
            g.beginPath();g.ellipse(32+21*u,2+2*u,12+18*u,1+3*u,0,0,Math.PI*1.45);g.stroke()
        }
        g.globalAlpha=opacity;
        const dive=Math.min(1,Math.max(0,(t%14-8)/1.35),Math.max(0,(14-t%14)/1.55));
        g.save();g.beginPath();g.rect(-60,-42,155,44);g.clip();
        g.save();g.translate(0,wave*.6+17*dive*dive*(3-2*dive));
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
        const blink=(1-asleep)*(alert?1:fade(Math.abs((t+.2)%3.8-.2)*10));

        g.save();g.translate(-19,-9);g.scale(1,blink);
        shape('M-3 -1Q0 -4 3 -1Q2 3 -2 1Z','#ffbd4f');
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
        g.restore();g.restore();g.restore();g.restore();
        g.globalAlpha=opacity*(1-dive);
        shape('M-59 1Q-37 3 -23 2T10 1M-19 4Q0 6 22 3M28 3L49 2M52 2Q58 1 67 2M-44 6L-30 6',null,'#438a9a',1);
        g.restore()
    }
    function jungleRiver(){
        // Один эпизод на всплытие. Смена места происходит под водой.
        const cycle=Math.floor((t+3)/14),age=(t+3)%14;
        const roll=(cycle*7+2)%20;
        const cruising=roll<9, resting=roll>=14, yawning=roll>=18;
        const pads=[613,765,223,348,888,73];
        const target=pads[cycle%pads.length];
        const snap=cruising&&roll%3===2;
        const lunge=snap?fade((age-8.52)/.54):0;
        const position=target+(cruising?201-14*age-25*lunge:128-12*Math.min(age,2));
        const gape=yawning?fade((age-4)/.85)*(1-fade((age-5.45)/.75)):snap?fade((age-8.44)/.36)*(1-fade((age-8.95)/.18)):0;
        // Не начинать моргание во время зевка и броска. Сон наступает после закрытия пасти.
        const alert=yawning ? age>=3.75&&age<6.7 : snap&&age>=8.25&&age<9.35;
        const asleep=resting?fade((age-(yawning?6.55:3))/.65)*(1-fade((age-10)/.7)):0;
        ctx.save();ctx.globalAlpha=opacity;
        for(let base=Math.floor((lo-80)/1000)*1000;base<=hi+80;base+=1000){
            for(const [u,y,size] of [[35,425,.7],[185,412,1],[379,407,.64],[575,420,.82],[796,411,.95],[919,420,1.1]]){
                if(base+u<lo-70||base+u>hi+70)continue;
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
                ctx.translate(pad,8+sin(t*1.7+u)*.7);
                const encounter=u+pad===target&&cruising;
                const visitor=encounter||u===379||u===919;
                const jump=encounter?age-8.65:-1;
                const ripple=jump>0?sin(jump*17)*Math.exp(-jump*3):0;
                ctx.save();
                ctx.rotate(ripple*.27);
                ctx.translate(0,ripple*3);
                const main=visitor?1.55:1;

                for(const [x,v,k] of [[0,0,main],[12,4,.72],[-9,6,.55]]){
                    ctx.save();ctx.translate(x,v);ctx.scale(k,k);
                    fill('M-9 0A9 3 0 1 0 9 0Z','#082534');
                    fill('M0 0L-8 -1A9 2.8 0 1 1 -8 1Z','#227365');
                    fill('M-7 -1Q0 -5 8 -1Q0 -3 -7 -1','#64ad91');
                    ctx.restore();
                }
                ctx.restore();
                if(visitor){
                    // Сначала показывается из воды, после прыжка лист остаётся пустым.
                    const resident=!encounter&&(u===379||u===919);
                    const visibility=resident?1:fade((age-1)/.7);
                    if(visibility>0&&jump<1.4){
                        const call=(t+(encounter?0:u%11))%14-2.1;
                        const puff=fade((call+.38)/.36)*(1-fade((call-.1)/.35));
                        const screenX=base+u+pad;
                        if(call>=0&&call<.15&&screenX>lo+10&&screenX<hi-10)croak((cycle+u)%3);
                        ctx.save();ctx.globalAlpha=opacity*visibility;
                        ctx.scale(1.05/size,1.05/size);
                        lilyFrog(ctx,jump,puff);
                        ctx.restore();
                    }
                }else if(u%3===1){
                    fill('M0 0Q-6 -4 -5 -6L-2 -4L0 -9L2 -4L6 -6Q5 -1 0 0','#c78dbd');
                    fill('M-3 -3L0 -1L4 -3Q0 3 -3 -3','#ffcf95');
                }
                ctx.restore();
            }
        }
        for(let x=position+Math.floor((lo-position-80)/1000)*1000;x<hi+60;x+=1000)
            if(x>lo-80)swim(ctx,t,x,443,gape,asleep,cruising,alert);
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
        if(id==='jungle')jungleRiver();
        if(id==='forest'||id==='jungle')lights(id,span);
        ctx.restore();
    }
    return {aurora,lagoon,shore,windows};
})();
