// Обитатели карт и прибрежные птицы. Сцена передаёт центр корпуса и время в секундах.
// Встречи, траектории, столкновения и паузы обрабатываются отдельно.
const SkyVisitors=(()=>{
    const {sin,cos}=Math,tau=2*Math.PI;
    const sizes=[.67,.76,.68,.67,.75,.73];
    const cache=new Map();
    function paint(g,p,fill,edge,width){
        if(fill){g.fillStyle=fill;p?g.fill(p):g.fill()}
        if(edge){g.strokeStyle=edge;g.lineWidth=width;p?g.stroke(p):g.stroke()}
    }
    function shape(g,d,fill,edge,width=1.5){
        if(!cache.has(d))cache.set(d,new Path2D(d));
        paint(g,cache.get(d),fill,edge,width);
    }
    function line(g,d,color,w=1){shape(g,d,null,color,w)}
    function oval(g,x,y,w,h,fill,edge,width=1){
        g.beginPath();g.ellipse(x,y,w,h,0,0,tau);
        paint(g,null,fill,edge,width);
    }
    function circle(g,x,y,r,color){oval(g,x,y,r,r,color)}
    function box(g,x,y,w,h,r,fill,edge,width=1.5){
        g.beginPath();g.roundRect(x,y,w,h,r);
        paint(g,null,fill,edge,width);
    }
    function at(g,x,y,scale,angle,fn,sy=scale){
        g.save();g.translate(x,y);g.rotate(angle);g.scale(scale,sy);
        fn();g.restore();
    }
    function gradient(g,x0,y0,x1,y1,...colors){
        const f=g.createLinearGradient(x0,y0,x1,y1);
        colors.forEach((v,i)=>f.addColorStop(i/(colors.length-1),v));
        return f;
    }
    function grad(g,a,b,...colors){return gradient(g,0,a,0,b,...colors)}

    // Голубь, чайка и сокол.
    const poses=[
        {f:3.85,top:'#BDC2E5',light:'#F3F4FF',middle:'#888FB7',shade:'#475276',tip:'#29314E',far:'#586384'},
        {f:2.86,top:'#FFFFFF',light:'#FFFFFF',middle:'#D5E4F6',shade:'#90A2C0',tip:'#27334F',far:'#ACBED9'},
        {f:2.43,top:'#E3A275',light:'#FFD9A2',middle:'#AB6150',shade:'#703F43',tip:'#372642',far:'#84505A'}
    ];
    function bird(g,timeSec,map,kind){
        const tern=kind==='tern', big=kind==='gull';
        const id=map===5?2:map===2?1:0,c=poses[id];
        const pigeon=id===0,gull=id===1,hawk=id===2;
        const ink='#150F29',phase=timeSec*tau*(big?2.08:tern?4.3:c.f),beat=phase+.105*sin(phase*2);
        g.translate(0,-.55*cos(beat));
        g.rotate(.028*sin(beat-.4));
        function wing(far){
            // Три сустава. На возврате кисть складывается к хвосту раньше плеча.
            const p=beat+(far?.065:0),lift=cos(p),flex=sin(p);
            const reach=(far?.79:1)*(tern?1.22:gull?1.12:hawk?1.05:1);
            const sweep=(far?-.43:.07)+(gull?.13:.2)*(1-lift*lift)+.045*flex;
            const size=far?.82:1;
            const X=(u,v)=>u*size+v*sweep;
            const Y=(u,v)=>-reach*v*(.1+.86*cos(p-.63*v/30))-.052*u*flex;
            g.save();g.translate(far?-5:-2.2,far?-4:-1);
            let pen=new Path2D();
            const M=(u,v)=>pen.moveTo(X(u,v),Y(u,v)), L=(u,v)=>pen.lineTo(X(u,v),Y(u,v));
            const Q=(u,v,a,b)=>pen.quadraticCurveTo(X(u,v),Y(u,v),X(a,b),Y(a,b));
            const C=(u,v,a,b,r,t)=>pen.bezierCurveTo(X(u,v),Y(u,v),X(a,b),Y(a,b),X(r,t),Y(r,t));
            const fill=(f,s,w=1.38)=>{
                if(f){g.fillStyle=f;g.fill()}
                if(s){g.lineWidth=w;g.strokeStyle=s;g.stroke()}
            };
            const cover=far?c.far:grad(g,Y(4,4),Y(12,26)||1,c.middle,c.top,c.light);
            M(-3,0);
            if(pigeon){
                C(-7,9,-4,21,5,26); Q(13,31,16,30); Q(19,29,15,24);
                Q(23,28,18,21); Q(25,23,19,16); Q(25,16,19,10); C(17,7,13,2,8,0);
            }else if(gull){
                C(-6,13,-4,20,4,24); Q(13,29,23,29); Q(24,28,17,24);
                Q(23,24,16,20); Q(20,19,12,16); C(9,13,15,3,8,0);
            }else{
                C(-7,9,-7,19,2,23); Q(11,28,22,30); Q(24,30,15,23);
                Q(22,26,22,24); L(14,18); Q(23,21,17,16); L(13,13);
                Q(20,15,17,12); Q(13,4,8,0);
            }
            C(4,-2.5,-1.7,-3.6,-3,0);
            pen.closePath();
            const silhouette=pen;
            pen=g;
            g.save();g.clip(silhouette);paint(g,silhouette,cover);
            if(pigeon){
                g.beginPath();M(-8,21);Q(5,14,24,12);L(27,36);L(-8,37);g.closePath();fill(c.shade);
                g.beginPath();M(-6,13);Q(6,9,17,5);M(-5,17);Q(3,14,20,9);fill(null,c.tip,2.4);
                g.beginPath();M(7,18);L(14,27);M(12,16);L(18,21);M(15,14);L(21,17);fill(null,c.middle,1.05);
            }else{
                g.beginPath();M(-4,28);Q(9,24,10,9);L(27,14);L(28,36);L(-2,33);g.closePath();fill(c.tip);
                g.beginPath();M(13,23);L(16,25);M(12,20);L(14,21);M(11,17);L(12,17.4);fill(null,gull?'#F7FCFF':c.top,1.3);
                if(hawk){
                    g.beginPath();M(-3,12);Q(4,13,12,8);M(-3,16);Q(4,16,12,11);fill(null,c.shade,1.7);
                }
            }
            g.beginPath();M(-2,5);Q(-3,18,5,22);fill(null,far?c.middle:c.light,1.12);
            g.restore();
            paint(g,silhouette,null,ink,1.35);
            g.restore();
        }
        wing(true);
        // Хвост остаётся продолжением корпуса и слегка пружинит на развороте крыла.
        g.save();g.translate(10,0);g.rotate(-.07+.085*sin(beat-.63));
        if(pigeon){
            shape(g,'M-3 -3Q9 -5 19 -3Q23 -2 20 1L18 2Q21 5 15 5L-2 2Z',c.shade,ink,1.4);
            shape(g,'M14 -3L19 -2Q21 -2 19 1L17 2L17 4L13 4Z',c.tip);
            line(g,'M-1 -2L12 -2M1 0L11 1',c.top,1);
        }else if(gull){
            shape(g,tern?'M0 -3L26 -6L12 0L24 6L0 2Z':'M0 -3Q9 -4 19 -2L14 0L18 3Q10 4 0 2Z',c.light,ink,1.4);
            line(g,'M6 -.5L13 0M3 .5L12 2',c.shade,1);
        }else{
            shape(g,'M-3 -4L18 -2Q22 -1 18 2L15 2Q17 5 12 5L-2 2Z',c.shade,ink,1.4);
            line(g,'M9 -2L7 3M14 -1L12 3',c.top,1.65);
        }
        g.restore();
        // Грудка и светлый низ крыла.
        if(pigeon){
            shape(g,'M-16 -2C-15 -9 -6 -10 1 -7Q9 -7 18 0C11 4 6 9 -4 9Q-19 9 -16 -2Z',grad(g,-7,9,'#66749C','#9DA8C9','#E9E5FB'),ink,1.55);
            shape(g,'M-12 5Q-4 9 10 3Q-2 11 -12 5','#F7F1FF');
            const sheen=.5+.5*sin(beat-.7);
            const glaze='rgb('+Math.round(52-33*sheen)+','+Math.round(128+72*sheen)+','+Math.round(188-30*sheen)+')';
            shape(g,'M-16 -6L-7 -10L-1 -6Q-10 -2 -5 5Q-13 9 -16 2Z',grad(g,-6,6,'#293461',glaze,'#7652A6'));
            g.save();g.globalAlpha*=.46+.54*sheen;
            line(g,'M-13 1Q-11 3 -8 2M-12 3Q-11 4.4 -9 4.2','#86FBE4',1.22);g.restore();
            shape(g,'M-17 -2Q-19 -11 -11 -12Q-4 -12 -3 -5L-6 -2Q-12 2 -17 -2Z',grad(g,-12,0,'#939BC8','#39486F','#28365B'),ink,1.35);
            line(g,'M-15 -9Q-11 -12 -7 -9','#D0EDFF',1.08);
            shape(g,'M-17 -6Q-21 -5 -23 -2Q-21 -.7 -16 -2Z','#42405B',ink,1.14);
            oval(g,-17.8,-4.95,2,1.4,'#FFECCF',ink,.8);
        }else if(gull){
            shape(g,'M-18 -1Q-19 -12 -10 -11Q-6 -11 -1 -6C8 -6 14 -5 18 0Q10 5 3 7C-7 11 -17 7 -18 -1Z',grad(g,-8,9,'#FFFFFF','#FFFCF1','#B9D2EA'),ink,1.42);
            if(tern){
                shape(g,'M-18 -5Q-16 -14 -7 -11L0 -6Q-8 -7 -12 -3Z','#242943',ink,1);
                shape(g,'M-17 -5L-29 -2L-17 -1Z','#ff6646',ink,1);
            }else{
                shape(g,big?'M-17 -6Q-29 -6 -28 0L-25 2L-23 0L-17 0Z':'M-17 -5Q-23 -5 -26 -2L-25 -.4Q-22 -1 -17 0Z','#FFB634',ink,1.12);
            }
            line(g,'M-24 -2L-17 -2.35','#B55723',.78);
            oval(g,-22,-1.3,.96,.78,'#F05831');
            shape(g,'M-9 -6Q-6 -3 -10 -1Q-3 -2 0 -5Z','#B7D3E5');
            line(g,'M-9 5Q-3 7 3 5','#FFFFFF',1.44);
        }else{
            shape(g,'M-17 1Q-19 -11 -9 -11Q-4 -10 0 -7Q11 -6 17 0Q7 9 -5 9Q-15 9 -17 1Z',grad(g,-6,9,'#DB9D59','#FFF0C4','#F3B969'),ink,1.48);
            shape(g,'M-17 -4Q-20 -11 -11 -12C-5 -13 -3 -8 4 -8L2 -4L-5 -1L-7 3L-10 -3L-17 -2Z',grad(g,-12,0,'#905043','#452435','#30192C'),ink,1.22);
            shape(g,'M-16.5 -6C-22.8 -7 -25 -3.2 -23.2 1.8Q-22 -.7 -16 .25Z','#FFBA37',ink,1.1);
            shape(g,'M-23.9 -2.7Q-25 1 -21.7 3.2Q-22.8 .2 -20.6 -.8Z',ink);
            line(g,'M-21.4 -4.5Q-20.2 -5.3 -18.2 -4.9','#FFF3A2',.95);
            line(g,'M-15.5 -9.8Q-12.5 -12.4 -7.5 -10.1','#D4864D',1.22);
            line(g,'M-15 -5.8L-11 -5L-6 -8.7','#FFCB62',1.68);
            shape(g,'M-12 2Q-11 6 -10 3M-8 4Q-7 8 -6 5M-4 5L-3 7L-2 5M0 4L1 6L2 4',c.shade);
        }
        const ex=pigeon?-12.35:gull?-12.9:-12.25,ey=pigeon?-5.7:gull?-4.5:-4;
        oval(g,ex,ey,3.54,3.52,gull?'#FFC951':hawk?'#FFAD23':'#FFA436',ink,1);
        oval(g,ex-.65,ey,2.4,2.54,'#151023');
        oval(g,ex-1.42,ey-1,.98,1,'#FFFFFF');
        if(hawk)shape(g,'M-16.4 -7.5L-13 -6.8L-5.8 -9L-7.7 -7L-13 -5.3Z','#FFE28C',ink,.61);
        wing(false);
    }

    // Лесная птица из route-gates. В небе всегда летит влево.
    function forest(g,time){
        const navy='#150F25',plum='#224462',back='#3A94CF',light='#98EAFC',belly='#FCD469';
        const stroke=sin(time*23)*(.68+.32*cos(time*6)),size=1.095;
        g.translate(0,12*size);g.scale(-size,size);
        function wing(){
            shape(g,'M-5 -3Q-14 -10 -20 -28Q-19 -31 -10 -22Q-16 -32 -11 -30Q-6 -28 -3 -22Q-5 -30 0 -25Q6 -21 6 -12Q6 -2 -5 -3Z',gradient(g,-9,-25,0,-5,plum,back,light),navy,1.7);
            line(g,'M-10 -22Q-7 -17 -6 -14M-3 -22Q-2 -17 0 -12',plum,1.26);
            line(g,'M-17 -24L-13 -17M-9 -26L-6 -20M-1 -23L1 -17',light,.95);line(g,'M-11 -15Q-7 -7 2 -11','#FFECBD',2.4);
        }
        at(g,-1,-12,.61,.44+.38*stroke,wing,.68);
        at(g,-9,-7,1,0,()=>{shape(g,'M0 -4L-15 0L-17 5L-12 4L-14 8L1 1Z',back,navy,1.7);line(g,'M-12 4L-5 1',light,1.2)});
        shape(g,'M-12 -10Q-9 -21 3 -22Q12 -24 13 -15Q14 -4 3 -3Q-7 -1 -12 -10Z',gradient(g,0,-20,1,-2,back,belly,belly,'#FFF1C8'),navy,1.8);
        shape(g,'M-7 -6Q2 -6 6 -10Q9 -12 12 -12Q11 -4 3 -4Q-4 -3 -7 -6Z','#FFF1D1');
        shape(g,'M-4 -16Q-5 -27 6 -26Q15 -25 14 -14Q11 -16 8 -14L6 -11L2 -15L-3 -13Z',navy,navy,1.4);
        shape(g,'M-2 -17Q2 -22 8 -20L13 -18Q13 -14 7 -12Q1 -11 -2 -17Z','#FFF6DD');
        shape(g,'M-3 -21Q1 -28 10 -24L13 -21Q7 -24 4 -22Z',back);
        line(g,'M0 -23Q3 -25 8 -24',light,1.2);
        shape(g,'M12 -19Q17 -20 20 -17L18 -16.6Q14 -15 12 -15Z','#A74436',navy,1.33);
        shape(g,'M12 -17.5L19 -16.6Q15 -14.9 12 -15Z','#F5952E',navy,.75);
        shape(g,'M12 -19.3Q16 -21 20 -17.5L12 -16.9Z','#FFCD60',navy,1.08);
        circle(g,7.7,-18,3.55,navy);circle(g,7.9,-17.4,2.2,'#553545');circle(g,8,-18,1.97,'#090819');circle(g,8.8,-19.2,1.18,'#FFFFFF');
        line(g,'M14 -18.5L16.3 -18.3','#FFF0AB',.63);
        at(g,-3,-11,.9,-.2+.65*stroke,wing,.95);
    }

    // Дрон и тукан из visitor-art, только летящие состояния.
    function drone(g,t){
        const trim='#FFCB37',ink='#120e2a';
        at(g,0,0,1.04,-.28+.04*sin(t*5),()=>{
            const hull=grad(g,-15,16,'#f2fcff','#abbfd3','#586582','#252843');
            for(const s of [-1,1])at(g,0,0,s,0,()=>{
                const h=7+sin(t*39)*2;
                oval(g,22,10,5,h,grad(g,3,17,trim,trim+'00'));
                oval(g,22,7,2.4,h*.65,'#fff4ef');
                oval(g,22,-9,10,1.8,trim+'88');
                oval(g,22,-9,9*cos(t*42)**2+1,1.3,'#e6f4ff');
                box(g,14,-7,14,13,5,hull,ink,1.7);
                box(g,18,-3,8,7,2,'#222c49');box(g,20,-2,4,3,1,trim);
                shape(g,'M8 10L13 16H17',null,ink,3.8);
                shape(g,'M8 10L13 16H17',null,trim,1.8);
            },1);
            shape(g,'M0 -12V-18',null,trim,2.4);oval(g,0,-18,3,3,trim,ink,1);
            box(g,-19,-14,38,28,12,hull,ink,1.8);
            box(g,-16,-10,32,19,9,'#080f21','#414965',1);
            shape(g,'M-12 -6Q-8 -10 6 -8',null,'#384568',1.7);
            for(const s of [-1,1]){
                const u=s*6.6-1,v=-.5;
                const glow=g.createRadialGradient(u,v,0,u,v,9);
                glow.addColorStop(0,trim);glow.addColorStop(1,trim+'00');
                circle(g,u,v,9,glow);
                at(g,u,v,1,-s*.59,()=>{
                    const h=5.3;
                    box(g,-5,-h/2,10,h,1.4,trim);
                    box(g,-4,-h/2+.5,8,1.3,.6,'#fffbea');
                });
            }
        });
    }
    function toucan(g,t){
        const ink='#120e2a',dark='#0e1227',back='#1c2744',rim='#334567',bib='#fff7dd';
        const k=.82*.90,cycle=t*20.8+.53*sin(t*4.1),lift=sin(cycle);
        const ease=v=>v*v*(3-2*v);
        // На взмахе меняется проекция крыла. Концы маховых перьев запаздывают.
        function wing(far){
            const sweep=sin(cycle-.32-(far?.085:0));
            const reach=sweep*(.92+.08*cos(cycle));
            // При прохождении горизонтали остаётся кромка сложенных перьев.
            if(!far&&Math.abs(sweep)<.3){
                g.save();g.globalAlpha*=1-ease(Math.abs(sweep)/.3);
                shape(g,'M-3 -18Q-19 -22 -28 -17Q-13 -13 -3 -16Z',back,ink,1);
                g.restore();
            }
            at(g,far?-10:-4,-17,far?.77:1,0,()=>{
                g.transform(1,0,(far?.58:.15)*sweep,1,0,0);
                const cover=far?dark:grad(g,-27,3,rim,back,dark);
                shape(g,'M-10 3Q-18 1 -21 -12Q-24 -20 -19 -17Q-24 -25 -17 -22Q-23 -31 -12 -26Q-16 -32 -8 -29C2 -25 11 -16 8 -5Q6 6 -10 3Z',cover,ink,1.35);
                if(!far){
                    shape(g,'M-17 -21L-9 -12M-12 -25L-4 -13M-7 -25L0 -14',null,rim,1);
                    shape(g,'M-13 -8Q-4 -14 5 -7Q7 -1 1 1Q-9 4 -13 -8',back);
                }
            },reach*(far?.8:1));
        }
        at(g,0,12.9,-k,0,()=>{
            g.translate(0,1.35*lift);
            wing(true);
            shape(g,'M-16 -21L-38 -18Q-42 -16 -37 -14L-12 -13Z',back,ink);
            shape(g,'M-21 -20L-13 -22L-12 -17L-24 -17Z',bib);
            shape(g,'M-23 -16L-13 -16L-11 -11L-21 -12Z','#ed4740');
            shape(g,'M-21 -19C-12 -29 2 -26 12 -26L15 -13Q-5 -4 -21 -13Z',grad(g,-25,-8,back,dark),ink);
            at(g,11,-22,1,.045*lift,()=>{
                shape(g,'M-12 -1Q-10 -12 1 -11Q11 -11 11 0Q10 10 0 11L-9 10Z',dark);
                shape(g,'M-5 0Q0 -7 10 -4L10 3Q9 15 -2 14Q-9 13 -7 5Z',bib);
                oval(g,2,-1,5.3,5.2,'#ffb136');
                oval(g,2.4,-1,4,4,'#39cbe0');
                if(sin(t*3)>.978)shape(g,'M-1 -1Q2 1 6 -1',null,ink,1.8);
                else{oval(g,2.8,-1,3.2,3.5,ink);oval(g,3.9,-2.4,1.25,1.25,'white')}
                at(g,9,3,1,0,()=>{
                    shape(g,'M0 -3Q20 -3 28 4Q13 3 2 4Z','#fa7524',ink,1.2);
                });
                shape(g,'M8 3L10 -8C24 -10 40 -6 38 11Q28 4 8 3Z',grad(g,-8,10,'#fff37c','#ffb612','#ff6922'),ink,1.45);
                shape(g,'M30 -5Q40 -1 38 11L31 7Q33 1 30 -5Z',dark);
                shape(g,'M13 -6Q21 -7 27 -4',null,'#fff6b8',1.5);
            });
            wing(false);
        },k);
    }

    function draw(g,x,y,timeSec,map,visitor){
        const kind=visitor?.kind;
        if(kind==='tern'||kind==='gull')map=2;
        const scale=kind==='gull'?.96:kind==='tern'?.63:sizes[map]*(map===5?1.245:1);
        g.save();
        try{
            g.translate(x,y);g.rotate(visitor?.tilt||0);g.scale(scale,scale);
            g.lineCap=g.lineJoin='round';
            if(map===1)drone(g,timeSec);
            else if(map===3)forest(g,timeSec);
            else if(map===4){
                g.shadowColor='#dbb4fe80';g.shadowBlur=6;
                toucan(g,timeSec);
            }else bird(g,timeSec,map,kind);
        }finally{g.restore()}
    }
    return {draw};
})();
