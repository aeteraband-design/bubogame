// Тропа лежит между лагерем и ближними барханами. Координаты в единицах панорамы.
const desertArt=(()=>{
    const {sin,cos,abs,min,max,PI}=Math,tau=2*PI;
    const clamp=v=>min(1,max(0,v));
    const floorAt=x=>438+2.6*sin(x*tau/250)+1.4*sin(x*tau/500+1);
    const dune=(x,j)=>473+32*j+11*sin(x*PI/125+2*j)+8*cos(x*PI/200+j)+3*sin(x*PI/62.5+j);
    const boats=[89,631,1158,1697];
    // Один и тот же ход относительно берега при прохождении стыка панорамы.
    function sail(g,lo,hi,span,t){
        for(const start of boats){
            const u=start+t*3.6;
            for(let x=u+Math.ceil((lo-30-u)/span)*span;x<hi+30;x+=span){
                const phase=t*1.65+start;
                g.save();g.translate(x,384+.45*sin(phase));g.scale(.68,.68);
                for(let j=0;j<8;j++){
                    g.fillStyle=j%3?'#F9B98152':'#18132D88';
                    g.fillRect(-18+9*sin(phase*.6+j*3),2+j*1.22,5+4*sin(j+phase),.85);
                }
                g.fillStyle='#FEC57077';g.fillRect(9+2*cos(phase),3,5,1.1);
                g.fillStyle='#17132996';g.beginPath();g.ellipse(-2,1,24,1.6,0,0,tau);g.fill();
                g.rotate(.034*sin(phase+.6));
                function fill(d,c){g.fillStyle=c;g.fill(new Path2D(d))}
                fill('M-25 -5Q-3 -1 21 -5L15 0H-16Z','#170E24');
                fill('M-3.6 -4L-1.6 -39H-.4L-2.4 -4Z','#1B1330');
                const cloth=g.createLinearGradient(-20,-26,0,-14);
                cloth.addColorStop(0,'#FAC987');cloth.addColorStop(1,'#985563');
                fill('M-1 -38Q-13 -23 -22 -12L-3 -7Z',cloth);
                fill('M0 -30L15 -9L0 -7Z','#854658');
                g.strokeStyle='#F3B278';g.lineWidth=.69;g.stroke(new Path2D('M-22 -12L-1 -38L16 -9'));
                const glow=g.createRadialGradient(12,-5,0,12,-5,8);
                glow.addColorStop(0,'#FFDF93');glow.addColorStop(1,'#FFB65C00');
                g.fillStyle=glow;g.fillRect(4,-13,16,16);
                g.fillStyle='#FFE5A6';g.fillRect(11,-6,2,2);
                g.restore();
            }
        }
    }
    // Координаты основания на песке по обе стороны от тропы.
    const plants=[[116,474,1,1],[336,423,2,.79],[682,474,0,1.08],[814,426,2,.83],[1107,486,1,1],[1283,452,2,.91],[1554,425,0,.76],[1716,477,1,.95],[1891,459,2,.88]];
    function cacti(g,span){
        for(const [x,y,kind,s] of plants){
            if(x>=span)continue;
            g.save();g.translate(x,y);g.scale(s,s);
            function oval(u,v,w,h,c,r=0){
                g.fillStyle=c;g.beginPath();g.ellipse(u,v,w,h,r,0,tau);g.fill();
            }
            oval(-3,0,14,1.8,'#180F2699');
            function flower(u,v){
                oval(u-1,v,1.2,2,'#B94D55',-.55);oval(u+1,v,1.2,2,'#E87962',.55);
                oval(u+.3,v-.5,.8,.9,'#F9B975');
            }
            if(kind===1){
                g.lineCap='round';g.lineJoin='round';
                const arms=new Path2D('M0 -1V-21M0 -8Q-8 -8 -8 -12V-15M1 -5Q7 -5 7 -9V-11');
                for(const [c,w] of [['#19172D',6],['#375057',4],['#263441',1.8]]){
                    g.strokeStyle=c;g.lineWidth=w;g.stroke(arms);
                }
                g.strokeStyle='#C9A27399';g.lineWidth=.85;
                g.stroke(new Path2D('M1.8 -21V-11M8.8 -11V-9M-6.2 -15V-13'));
                flower(-8,-18);
            }else{
                const pads=kind===0?[[0,-6,4,7,0],[-6,-10,3.8,5.4,-.6],[5,-12,4,6,.56],[-1,-17,4,6,-.18],[9,-17,2.4,4,.54]]:
                    [[-6,-4,5,5,.3],[6,-4,4,5,.2],[0,-7,6,8,0]];
                for(const [u,v,w,h,r] of pads){
                    g.save();g.translate(u,v);g.rotate(r);
                    oval(0,0,w,h,'#19172D');oval(.3,0,w-.9,h-1,'#344856');
                    oval(1,-1,w*.54,h*.77,'#496061');
                    oval(w*.53,-h*.55,.57,h*.26,'#D6A47299',-.36);
                    for(const j of [-1,0,1])oval(j%2?-1:1,j*h*.46,.5,.65,'#D3B17EAA');
                    g.restore();
                }
                if(kind===0){flower(-2,-23);flower(10,-20)}else flower(1,-15);
            }
            g.restore();
        }
    }
    function moonlight(g,lo,hi,unit){
        const pos=window.__moonPos;if(!pos)return;
        const x=lo+(pos[0]+pos[2]*.5)/unit;
        g.save();
        const t=routeClock,air=1-sandStrength(),lit=moonPhase*air;
        // Мягкий свет на обращённых к луне склонах без светлой обводки гребня.
        if(lit>.08){
            const left=Math.floor(lo/3)*3;
            for(let j=0;j<2;j++){
                for(let u=left;u<hi;u+=3){
                    const v=dune(u,j),dx=x-u,slope=(dune(u+3,j)-v)/3;
                    const facing=clamp(.24+slope*dx/100)/(1+(dx/193)**2);
                    if(facing<.04)continue;
                    const tint=g.createLinearGradient(0,v,0,v+32);
                    tint.addColorStop(0,'rgba(255,209,159,'+(.11*lit*facing)+')');
                    tint.addColorStop(1,'#FFCE9800');
                    g.fillStyle=tint;g.fillRect(u,v,3,32);
                }
            }
            g.globalAlpha=1;
        }
        // Отражения рассчитываются в тех же координатах, что и берег.
        const {span,riverLights}=activeNight;
        g.beginPath();g.rect(lo-35,364,hi-lo+70,29);
        g.clip();
        // Короткие разреженные штрихи, не вертикальные дорожки под каждым окном.
        function glints(u,width,alpha,colour,seed,count){
            g.fillStyle=colour;
            for(let i=0;i<count;i++){
                const v=(i+.5)/count;
                const drift=sin(i*17.24+seed)*.72+.21*cos(t*1.6+i*7);
                const w=(2.1+4.4*abs(sin(i*3.67+seed)))*(.8+.2*sin(t*2+i));
                g.globalAlpha=air*alpha*(1-.82*v)*(.64+.36*sin(t*1.65+seed+i*3.7));
                g.fillRect(u+drift*width*(.5+v)-w/2,365+24*v+.65*sin(i*3.2+t),w,.75);
            }
        }
        for(let base=Math.floor((lo-30)/span)*span;base<=hi+30;base+=span){
            for(const q of riverLights){
                const u=base+q.x;
                if(u>lo-22&&u<hi+22)glints(u,q.width,q.intensity,'#FFB568',q.x,16);
            }
        }
        glints(x,10+moonPhase*9,.14+.55*moonPhase,'#FFE9B3',2,27);
        g.restore();
    }
    // За один цикл шагов животное продвигается ровно на длину шага.
    // При опоре ступня остаётся в одной точке панорамы, при переносе описывает дугу.
    const herd=[
        {start:414,size:.59,dir:-1,period:1.652,phase:.14,two:false},
        {start:1390,size:.52,dir:-1,period:1.456,phase:.41,two:true},
        {start:1740,size:.44,dir:-1,period:1.232,phase:.76,two:false},
    ];
    const stride=32, camelScale=.72;
    const paths=new Map();
    function camel(g,c,x,time,wind){
        // Длина видимого шага меняется с масштабом, скорость по тропе остаётся прежней.
        const {size,dir,two}=c,stepSize=size*camelScale,cycle=time/(c.period*camelScale)+c.phase;
        const angle=c.rest?time*.8+c.phase:tau*cycle, y=floorAt(x);
        const beat=(time+c.phase*8)%8;
        const gesture=(1-wind)*sin(PI*clamp(beat/2.5))**2;
        const nod=gesture*(two ? .23+.11*sin(beat*7):-.26);
        const rock=sin(angle*2),bob=.57*rock+.32*sin(angle);
        const back=(floorAt(x-20*dir*stepSize)-y)/stepSize;
        const front=(floorAt(x+20*dir*stepSize)-y)/stepSize;
        const pitch=(front-back)/40;
        const ink='#211429',coat=two?'#904952':'#A05640',lit=two?'#CA8160':'#DD955F';
        function path(d,fill,line,w=1.75){
            if(!paths.has(d))paths.set(d,new Path2D(d));
            const p=paths.get(d);
            if(fill){g.fillStyle=fill;g.fill(p)}
            if(line){g.strokeStyle=line;g.lineWidth=w;g.stroke(p)}
        }
        function oval(x,y,w,h,col){
            g.fillStyle=col;g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.fill();
        }
        function line(points,col,w){
            g.beginPath();g.moveTo(points[0],points[1]);
            for(let j=2;j<points.length;j+=2)g.lineTo(points[j],points[j+1]);
            g.strokeStyle=col;g.lineWidth=w;g.stroke();
        }
        g.save();
        g.translate(x,y);g.scale(dir*size,size);
        g.lineCap='round';g.lineJoin='round';
        g.save();g.transform(1,pitch,0,1,0,0);
        oval(-3,0,36,3.8,'#190F2C62');
        oval(0,0,26,2.1,'#180F2F87');g.restore();
        function leg(fore,far){
            const hip=fore?17:-18,hy=-39+bob+hip*pitch;
            const phase=c.rest?(far?.18:.41):(cycle+(far?.5:0)+(fore?.88:0))%1;
            const swing=clamp((phase-.62)/.38),lift=sin(PI*swing)**2;
            const reach=hip+stride*(.31-phase+swing*swing*(3-2*swing));
            const footY=(floorAt(x+reach*stepSize*dir)-y)/stepSize-1.6-(fore?6:5)*lift;
            // Бедро задней ноги идёт вперёд к колену под брюхом.
            // От колена голень уходит назад к скакательному суставу.
            const advance=(reach-hip)*.36+3.1*lift;
            const thigh=fore?0:3.2+advance*.87;
            const ax=hip+thigh,ay=fore?hy:hy+Math.sqrt(13**2-thigh**2);
            const dx=reach-ax,dy=footY-ay,len=Math.hypot(dx,dy);
            const upper=fore?19.5:13.25,lower=fore?19.5:13.7;
            const along=(upper**2-lower**2+len**2)/(2*len);
            const bend=Math.sqrt(1.3+max(0,upper**2-along**2));
            const jointX=ax+(dx*along-dy*bend)/len,jointY=ay+(dy*along+dx*bend)/len;
            const base=far?'#583044':coat;
            function segment(x0,y0,x1,y1,w0,w1,color){
                const a=Math.atan2(y1-y0,x1-x0),u=sin(a),v=-cos(a);
                g.beginPath();g.moveTo(x0+u*w0,y0+v*w0);
                g.lineTo(x1+u*w1,y1+v*w1);
                g.arc(x1,y1,w1,a-PI/2,a+PI/2);
                g.lineTo(x0-u*w0,y0-v*w0);
                g.arc(x0,y0,w0,a+PI/2,a+1.5*PI);
                g.fillStyle=color;g.fill();
            }
            for(const outline of [true,false]){
                const r=outline?1:0,c=outline?ink:base;
                segment(jointX,jointY,reach,footY,1.95+r,1.38+r,c);
                segment(ax,ay,jointX,jointY,(fore?4.1:2.9)+r,2.1+r,c);
                if(!fore)segment(hip,hy,ax,ay,6+r,3.35+r,c);
            }
            if(!far)line([jointX+1,jointY,reach+.7,footY-1],two?'#AE6252':'#C07A51',.85);
            g.save();g.translate(reach,footY);
            g.rotate(pitch+lift*(.96-1.35*swing));
            oval(1.7,0,4.2,2,ink);
            oval(1.7,-.63,3.2,1.12,far?'#613346':'#945042');
            g.restore();
        }
        leg(false,true);leg(true,true);
        g.save();g.translate(0,bob);g.transform(1,pitch,0,1,0,0);
        g.save();g.translate(-25,-48);g.rotate(.26*sin(angle+.4)+wind*.48);
        path('M0 0Q-7 6 -5 19',null,ink,3.8);
        path('M0 0Q-7 6 -5 19',null,coat,2.2);
        path('M-5 15Q-10 18 -7 25Q-1 22 -5 15','#432139',ink,1);g.restore();
        const body=two?
            'M-25 -37Q-32 -51 -24 -56C-20 -60 -21 -72 -14 -72C-6 -72 -9 -60 -2 -60C4 -60 3 -74 11 -73Q17 -73 19 -58Q32 -53 23 -35Q14 -28 -2 -30Q-18 -26 -25 -37Z':
            'M-25 -37Q-32 -51 -22 -56C-14 -59 -15 -73 -5 -75C7 -77 8 -60 17 -58Q33 -54 23 -35Q12 -28 -2 -30Q-18 -26 -25 -37Z';
        const fur=g.createLinearGradient(0,-71,0,-29);
        fur.addColorStop(0,lit);fur.addColorStop(.55,coat);fur.addColorStop(1,'#663343');
        path(body,fur,ink,2.4);
        path(two?'M-24 -55Q-19 -58 -17 -67Q-14 -73 -11 -67M2 -60Q9 -77 14 -67':'M-21 -55C-13 -59 -12 -78 0 -72',null,lit,2.6);
        g.restore();
        leg(false,false);leg(true,false);
        g.save();g.translate(0,bob);g.transform(1,pitch,0,1,0,0);
        oval(-18,-39,6.3,7,coat);oval(17,-39,6.3,7,coat);
        path('M-18 -54Q0 -49 16 -55L16 -38Q-2 -31 -18 -38Z',two?'#155267':'#982F44',ink,1.8);
        path('M-17 -50Q-1 -44 15 -51M-17 -41Q-1 -35 15 -42',null,'#DC9857',2);
        path('M-12 -44L-8 -47L-5 -44L-8 -41ZM-4 -44L0 -49L4 -44L0 -39ZM5 -44L9 -47L12 -44L9 -41Z',two?'#F99656':'#3FA9A7','#DBA96B',1.25);
        for(let j=-12;j<=12;j+=12)oval(j+sin(angle)*1.3,-34-abs(j)*.12,1.65,2.7,'#F3AC52');
        g.translate(19,-45);
        g.transform(1,-pitch,0,1,0,0);
        const neck=.045*sin(angle*2-.86)+wind*.31+nod;
        if(c.rest){
            c.tieX=19+13*cos(neck)+12*sin(neck);
            c.tieY=bob+19*pitch-45+13*sin(neck)-12*cos(neck);
        }
        g.rotate(neck);
        path('M-5 -11C11 -10 6 -37 21 -41L26 -34C17 -27 26 15 0 12',coat,ink,2.4);
        path('M-4 -10C11 -10 7 -35 21 -39',null,lit,2.3);
        path('M5 8Q18 6 19 -19Q15 -1 5 8','#F2B674');
        path('M9 -14L18 -10',null,two?'#34B8B8':'#D34349',3);
        if(c.rest){
            const loop='M8 -19Q13 -12 21 -14Q22 -7 17 -8L12 -10Q7 -12 8 -19Z';
            path(loop,null,ink,3.8);path(loop,null,'#FFD18C',2);
            oval(13,-12,2.4,2.4,ink);oval(13,-12,1.35,1.35,'#FFE29F');
        }
        g.translate(21,-36);g.rotate(.07*sin(angle*2-.5)+wind*.21+gesture*(two ? .12:-.18));
        path('M-5 -3Q-11 -13 -8 -13Q-4 -14 -1 -9Q8 -12 12 -5L18 -3Q23 3 17 6L9 6L4 4Q-4 6 -6 0Z',coat,ink,2.1);
        path('M-2 -8Q5 -11 10 -5',null,lit,1.8);
        path('M9 -3Q17 -5 19 0Q21 5 16 5H10Q6 1 9 -3','#DF9C72');
        oval(16,-.6,1.45,1.1,ink);
        if(two){
            g.save();g.translate(0,gesture*(1+sin(beat*11)));
            oval(13,4,5.6,2.8,ink);oval(13,3.3,5.3,2.5,'#DF9C72');
            g.restore();
        }
        path('M10 1.5Q12 4 18 2.5',null,ink,1.15);
        if(wind>.63 || (time+c.start)%4.7<.15)path('M0 -3Q3 -1 6 -3',null,ink,1.7);
        else{oval(3,-4,3.2,3.65,'#FFE9C8');oval(3.6,-4,2.55,3.06,ink);oval(4.4,-5.1,.95,1,'#fff')}
        g.restore();g.restore();
    }
    // Тонируем только силуэт, сохраняя прозрачность фона и контактной тени.
    let animal;
    const fires=[424,958,1633];
    function nightCamel(g,c,x,t,wind,span){
        if(!animal){
            animal=document.createElement('canvas');
            animal.width=256;animal.height=200;
        }
        const m=animal.getContext('2d'),y=floorAt(x);
        m.clearRect(0,0,256,200);
        m.save();m.translate(128,181);m.scale(2.5,2.5);m.translate(-x,-y);
        camel(m,c,x,t,wind);m.restore();
        m.save();m.globalCompositeOperation='source-atop';
        const shade=m.createLinearGradient(130,55,96,182);
        shade.addColorStop(0,'#1A12314D');shade.addColorStop(.52,'#20133262');
        shade.addColorStop(1,'#20112F77');
        m.fillStyle=shade;m.fillRect(0,0,256,200);
        for(const fire of fires){
            const dx=fire+span*Math.round((x-fire)/span)-x;
            if(abs(dx)>86)continue;
            const glow=m.createRadialGradient(128+dx*2.5,63,1,128+dx*2.5,63,160);
            glow.addColorStop(0,'#FF934451');glow.addColorStop(1,'#F6933800');
            m.fillStyle=glow;m.fillRect(0,0,256,200);
        }
        m.restore();
        const k=camelScale, ground=c.rest?y-13:y;
        if(c.rest){
            const px=x+c.rest, py=398+4*sin(px*PI/125)+2*cos(px*PI/50);
            const tx=x+c.dir*c.tieX*c.size*k,ty=ground+c.tieY*c.size*k;
            g.save();g.lineCap='round';
            g.fillStyle='#2A1628';g.fillRect(px-1.6,py-5,3.2,12);
            g.fillStyle='#C37B55';g.fillRect(px-1,py-5,1.2,11);
            g.beginPath();g.moveTo(px,py);
            g.quadraticCurveTo((px+tx)/2,Math.max(py,ty)+10,tx,ty);
            g.lineWidth=1.6;g.strokeStyle='#27162A';g.stroke();
            g.lineWidth=.87;g.strokeStyle='#F9B970';g.stroke();
            g.fillStyle='#FFD496';for(let j=-1;j<2;j++)g.fillRect(px-2.5,py+1.6*j,5,1);g.restore();
        }
        g.drawImage(animal,x-51.2*k,ground-72.4*k,102.4*k,80*k);
    }
    // Один привал на две панорамы. Выбираем его по координате мира за пределами кадра.
    const camp=[
        {...herd[0],start:299,rest:41,dir:1,size:.51},
        {...herd[2],start:1050,rest:40,dir:1,size:.52}
    ];
    const companion={...herd[1],start:389,rest:-49,size:.49};
    let visit=null;
    const walkers=herd.slice(0,2);
    function walk(g,lo,hi,span,t,wind){
        const world=720+(cityOffset*.15-.55*width)*(hi-lo)/width;
        // Выбираем лагерь до въезда в кадр. Проходящий верблюд движется независимо.
        const f=gameActive && !tutorialSession && route.current===5 ? topicFlight() : null;
        const pass=Math.ceil((world-453)/span);
        const palm=pass*span+340-world;
        const view=hi-lo;
        if(visit && (visit.lap!==pass || visit.flight!==f || palm>view+130))visit=null;
        if(f && !visit && f.question>=20 && f.campSeen!==f.wins &&
           palm>view+55 && palm<=view+105){
            visit={lap:pass,flight:f};
        }
        if(visit){
            if(palm<=view-50 && f.campSeen!==f.wins){
                f.campSeen=f.wins;
                StorageManager.save();
            }
            nightCamel(g,camp[0],lo+palm-41,t,wind,span);
            nightCamel(g,companion,lo+palm+49,t,wind,span);
        }
        for(const c of camp){
            if(visit && c===camp[0])continue;
            const x=c.start+Math.ceil((lo-58-c.start)/span)*span;
            if(x>hi+58)continue;
            const lap=Math.round((world+x-lo-c.start)/span);
            if(lap%2===0 && (lap%4===0)===(c===camp[1]))nightCamel(g,c,x,t,wind,span);
        }
        for(const c of walkers){
            const u=c.start+c.dir*t/c.period*stride*c.size;
            for(let x=u+Math.ceil((lo-42-u)/span)*span;x<=hi+42;x+=span)nightCamel(g,c,x,t,wind,span);
        }
    }
    return {walk,moonlight,dune,sail,cacti};
})();
