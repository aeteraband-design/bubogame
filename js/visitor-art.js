// Художественные слои встреч. Все координаты, кроме озера, в единицах игрового мира.
const visitorArt=(()=>{
    const {sin,cos,PI}=Math, ink='#120e2a';
    function paint(fill,edge,w=1.5,p){
        if(fill){ctx.fillStyle=fill;p?ctx.fill(p):ctx.fill()}
        if(edge){ctx.strokeStyle=edge;ctx.lineWidth=w;p?ctx.stroke(p):ctx.stroke()}
    }
    const paths=new Map();
    function shape(d,fill,edge,w){
        if(!paths.has(d))paths.set(d,new Path2D(d));
        paint(fill,edge,w,paths.get(d));
    }
    function oval(x,y,w,h,fill,edge,l,rot=0){
        ctx.beginPath();ctx.ellipse(x,y,w,h,rot,0,2*PI);paint(fill,edge,l);
    }
    function box(x,y,w,h,r,...args){
        ctx.beginPath();ctx.roundRect(x,y,w,h,r);paint(...args);
    }
    function at(x,y,k,angle,fn,ky=k){
        ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(k,ky);
        ctx.lineJoin=ctx.lineCap='round';fn();ctx.restore();
    }
    function grad(y,h,...colors){
        const g=ctx.createLinearGradient(0,y,0,y+h);
        colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
    }
    function glow(x,y,r,col,alpha=1){
        const prev=ctx.globalAlpha;ctx.globalAlpha*=alpha;
        const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col+'00');
        oval(x,y,r,r,g);ctx.globalAlpha=prev;
    }
    function robot(x,y,k,c,look,dy,fly,tilt=0,d=null){
        const t=routeClock,trim=c||DRONE_COLORS[d.kind];
        at(x,y,k,tilt,()=>{
            const hull=grad(-15,31,'#f2fcff','#abbfd3','#586582','#252843');
            for(const s of [-1,1])at(0,0,s,0,()=>{
                if(fly){
                    const h=7+sin(t*39)*2;
                    oval(22,10,5,h,grad(3,14,trim,trim+'00'));
                    oval(22,7,2.4,h*.65,'#fff4ef');
                    oval(22,-9,10,1.8,trim+'88');
                    oval(22,-9,9*cos(t*42)**2+1,1.3,'#e6f4ff');
                }
                box(14,-7,14,13,5,hull,ink,1.7);
                box(18,-3,8,7,2,'#222c49');box(20,-2,4,3,1,trim);
                shape('M8 10L13 16H17',null,ink,3.8);
                shape('M8 10L13 16H17',null,trim,1.8);
            },1);
            shape('M0 -12V-18',null,trim,2.4);oval(0,-18,3,3,trim,ink,1);
            box(-19,-14,38,28,12,hull,ink,1.8);
            box(-16,-10,32,19,9,'#080f21','#414965',1);
            shape('M-12 -6Q-8 -10 6 -8',null,'#384568',1.7);
            const aim=d?.phase==='aim', attack=aim||d?.phase==='shot'||d?.phase==='dash';
            const focus=aim?easeLocal(1-d.left/(d.ram?47:34)+.18):attack?1:0;
            const blink=1-.87*Math.max(0,1-Math.abs(t%3.17-2.7)/.095);
            for(const s of [-1,1]){
                const u=s*6.6+look*(2-focus),v=dy-.5;
                if(!c){
                    box(u-3.1,-1.2+sin(t*3)*.4,6.2,1.8,.85,'#49526a');
                    continue;
                }
                glow(u,v,7+2*focus,trim);
                if(d?.target){
                    const r=3.5+.6*sin(t*20);
                    oval(u,v,r,r,null,trim,1.8);
                    oval(u,v,1.3,1.3,trim);
                }else if(attack){
                    const angle=d.ram?.59:.26;
                    at(u,v,1,-s*angle*focus,()=>{
                        const w=5+focus*(d.ram?5:4),h=8.8-focus*(d.ram?3.5:5.7);
                        box(-w/2,-h/2,w,h,1.4,trim);
                        box(-w/2+1,-h/2+.5,w-2,1.3,.6,'#fffbea');
                    });
                }else{
                    const h=8.9*blink;
                    box(u-2.6,v-h/2,5.2,h,2.4,trim);
                    if(h>4)box(u-1.6,v-h/2+.8,2.8,1.6,.8,'#ffffff');
                }
            }
            if(d.ram||d.kind==='ram'){
                shape('M-7 10L0 13L7 10',null,trim,2);
            }else if(d.kind==='thief'){
                for(let j=-1;j<=1;j++)oval(j*5,11,1.5,1.5,trim);
            }else box(-5,10,10,2,1,trim);
        });
    }
    // Боковые двигатели совпадают с центрами болтов (±20, 50) у всех трёх башен.
    function dock(p,c,top,bottom){
        const d=p.dock;
        if(d.away)return;
        const y=d.upper?top-50:bottom+50;
        robot(c,y,20/22,d.on?DRONE_COLORS[d.kind]:null,
            d.watch?Math.tanh((owl.x-c-p.x)/60):0, d.watch?Math.tanh((owl.y-y)/60)*2:0,false,0,d);
    }
    function patrol(d){
        const shot=d.phase==='shot',rush=d.phase==='dash',t=routeClock;
        const col=DRONE_COLORS[d.kind];
        ctx.save();
        if(shot){
            const b=d.bolt;
            at(b.x,b.y,1,Math.atan2(b.vy,b.vx),()=>{
                const length=Math.min(43,Math.hypot(b.x-d.x,b.y-d.y));
                const hue=ctx.createLinearGradient(-length-1,0,0,0);
                hue.addColorStop(0,'#ff002000');hue.addColorStop(.62,'#ff142d');hue.addColorStop(1,'#ff3353');
                ctx.beginPath();ctx.moveTo(-length,0);ctx.lineTo(0,0);
                ctx.shadowBlur=12;ctx.shadowColor='#ff0829';paint(null,hue,10);
                ctx.shadowBlur=4;paint(null,hue,7);
                ctx.beginPath();ctx.moveTo(-length*.77,0);ctx.lineTo(0,0);paint(null,'#fff6ed',3.3);
                glow(0,0,11,'#ff5876');oval(0,0,4,2.7,'#fff');
            });
        }
        if(d.target){
            const u=1-easeLocal(1-d.left/32);
            const x=d.x+(d.target.x-d.x)*u,y=d.y+(d.target.y-d.y)*u;
            for(let i=0;i<8;i++){
                const v=(t*2+i/8)%1;
                oval(x+(d.x-x)*v+5*sin(v*15),y+(d.y-y)*v,2,2,col);
            }
        }
        if(rush)at(d.x,d.y,1,Math.atan2(d.aim-d.fromY,owl.x-d.fromX),()=>{shape('M0 -10L-63 0L0 10Z',col+'99')});
        const look=d.target||owl;
        const eyeX=Math.tanh((look.x-d.x)/42),eyeY=Math.tanh((look.y-d.y)/42)*2;
        robot(d.x,d.y,1.04,col,eyeX,eyeY,true,rush?-.35:.07*sin(t*5),d);
        ctx.restore();
    }
    function sand(x,y,burst=0){
        const t=routeClock;
        ctx.save();ctx.globalAlpha*=1-burst;
        for(let i=0;i<19;i++){
            const a=t*3+i*2.4,r=32+4*sin(3*a)+burst*(20+i*2);
            oval(x+r*cos(a),y+r*sin(a)+burst*burst*34,1+i%3,.9+i%2,i%2?'#ffb345':'#fff7b0',null,0,a);
        }
        ctx.restore();
    }
    function branch(x,y,side){
        at(x,y,side,0,()=>{
            const twig='M33 8Q53 0 77 2L95 -3';
            shape(twig,null,ink,8);shape(twig,null,'#785446',5);
            shape('M38 5Q60 0 81 1',null,'#c99b65',1.6);
            shape('M49 4Q64 2 65 21Q54 16 49 4M83 2Q96 -1 102 11Q88 9 83 2','#269568',ink,1);
            shape('M47 6Q45 21 35 20L40 10M89 0Q91 -9 105 -9L99 -3Z','#82c35b',ink,1);
        },1);
    }
    function toucan(x,y,b,fly){
        const {crest,phase}=b,t=routeClock+phase;
        const k=.82*b.scale,dir=fly?b.side:-b.side;
        const beat=sin(t*22),lift=fly?beat:0;
        const dark=crest?'#201730':'#0e1227',back=crest?'#372950':'#1c2744';
        const rim=crest?'#57416e':'#334567',bib=crest?'#ffe3ce':'#fff7dd';
        // На взмахе меняется проекция крыла. Концы маховых перьев запаздывают.
        function wing(far){
            const sweep=sin(t*22-.32);
            const reach=.08+.92*Math.abs(sweep);
            at(far?-10:-4,-17,far?.77:1,0,()=>{
                ctx.transform(1,0,(far?.58:.15)*sweep,1,0,0);
                const cover=far?dark:grad(-27,30,rim,back,dark);
                shape('M-10 3Q-18 1 -21 -12Q-24 -20 -19 -17Q-24 -25 -17 -22Q-23 -31 -12 -26Q-16 -32 -8 -29C2 -25 11 -16 8 -5Q6 6 -10 3Z',cover,ink,1.35);
                if(!far){
                    shape('M-17 -21L-9 -12M-12 -25L-4 -13M-7 -25L0 -14',null,rim,1);
                    shape('M-13 -8Q-4 -14 5 -7Q7 -1 1 1Q-9 4 -13 -8',back);
                }
            },(sweep<0?-1:1)*reach*(far?.8:1));
        }
        at(x,y,k*dir,0,()=>{
            if(fly){
                ctx.translate(0,1.35*lift);
                wing(true);
                shape('M-16 -21L-38 -18Q-42 -16 -37 -14L-12 -13Z',back,ink);
                shape('M-21 -20L-13 -22L-12 -17L-24 -17Z',bib);
                shape('M-23 -16L-13 -16L-11 -11L-21 -12Z','#ed4740');
                shape('M-21 -19C-12 -29 2 -26 12 -26L15 -13Q-5 -4 -21 -13Z',grad(-25,17,back,dark),ink);
            }else{
                shape('M-12 -15L-29 5Q-30 8 -25 9L-19 8L-5 -9Z',back,ink);
                shape('M-19 -6L-10 -9L-9 -5L-17 -2Z','#ee493a');
                shape('M-5 -9L-6 0Q-3 -1 -2 1M3 -9L2 0Q5 -1 6 1',null,'#9daccc',2.4);
                shape('M-19 -12C-18 -23 -11 -28 0 -30Q15 -32 13 -17C12 -3 -9 1 -19 -12Z',grad(-27,22,back,dark),ink);
                at(-4,-18,1,.04*sin(t*4),()=>{
                    shape('M5 -3C0 -10 -10 -6 -14 2L-18 10Q-6 10 1 6Q6 3 5 -3Z',grad(-7,17,rim,back,dark),ink,1);
                    shape('M-13 7Q-6 6 -3 3M-10 4L-6 2',null,rim,1.15);
                });
            }
            const calling=b.sing>0;
            at(fly?11:5,fly?-22:-27,1,fly?.045*lift:.1*sin(t*2.7)-(calling?.2:0),()=>{
                if(crest)shape('M0 -8Q-4 -15 -12 -13L-7 -9Q-14 -11 -15 -7L-6 -5Z','#e37396',dark,1.2);
                shape('M-12 -1Q-10 -12 1 -11Q11 -11 11 0Q10 10 0 11L-9 10Z',dark);
                shape('M-5 0Q0 -7 10 -4L10 3Q9 15 -2 14Q-9 13 -7 5Z',bib);
                oval(2,-1,5.3,5.2,crest?'#ff8b89':'#ffb136');
                oval(2.4,-1,4,4,crest?'#a55379':'#39cbe0');
                if(sin(t*3)>.978)shape('M-1 -1Q2 1 6 -1',null,ink,1.8);
                else{oval(2.8,-1,3.2,3.5,ink);oval(3.9,-2.4,1.25,1.25,'white')}
                at(9,3,1,calling?.15+.13*sin(t*40):0,()=>{
                    shape('M0 -3Q20 -3 28 4Q13 3 2 4Z',crest?'#de4f60':'#fa7524',ink,1.2);
                });
                shape('M8 3L10 -8C24 -10 40 -6 38 11Q28 4 8 3Z',crest?grad(-8,18,'#ffec93','#ff7973','#ed4355'):grad(-8,18,'#fff37c','#ffb612','#ff6922'),ink,1.45);
                shape('M30 -5Q40 -1 38 11L31 7Q33 1 30 -5Z',dark);
                shape('M13 -6Q21 -7 27 -4',null,'#fff6b8',1.5);
            });
            if(fly)wing(false);
        },k);
    }
    // Сервисный люк расположен на корпусе, вдали от границы прохода.
    function repair(c,edge,v,dx){
        const t=routeClock+v.phase,sign=v.upper?-1:1;
        const progress=easeLocal((300-dx)/400),job=v.job;
        const cycle=progress*PI*(v.pace||1)+v.phase*.3;
        const approach=easeLocal((dx-144)/126),depart=easeLocal((64-dx)/124);
        const entering=job==='enter', exiting=job==='exit', patrol=job==='inspect';
        const hide=entering?easeLocal((112-dx)/92):exiting?easeLocal((dx-140)/100):0;
        const lid=entering?easeLocal((242-dx)/86)*(1-easeLocal((25-dx)/63)):exiting?easeLocal((302-dx)/62)*easeLocal((dx-44)/79):0;
        const work=entering||exiting||patrol?0:(1-approach)*(1-depart);
        const walk=1-work;
        at(c,edge+sign*104,v.side,0,()=>{
            box(-18,-16,36,32,5,'#4e5476',ink,2);
            box(-15,-13,30,26,3,'#15152b','#909abb',1);
            for(let i=0;i<3;i++)box(3+i*3,-9,2,6,1,i===1?'#ffcd47':'#79e5ee');
            for(const s of [-1,1]){
                const x=s>0?0:-14;
                at(s*14*lid,0,1,0,()=>{
                    box(x,-12,14,24,2,grad(-12,24,'#919fc4','#414560','#353749'),ink,1.3);
                    for(let i=0;i<3;i++)box(x+3,-5+i*4,8,2,1,'#191a32');
                    box(x+2,8,10,1.5,.7,'#ffc056');
                });
            }
            if(hide>=1)return;
            const y=sign*(patrol?-34+53*cos(cycle*1.7)
                :entering?(38*approach-30*(1-approach))*(1-hide)
                :exiting?-77*easeLocal((235-dx)/255)
                :34*approach-23*work-81*depart);
            at(-7*work+5*sin(cycle*2)*walk,y,1-.94*hide,.09*sin(t*9)*walk,()=>{
                const yellow=grad(-13,24,'#fff5b4','#ffc042','#d8631e');
                for(const s of [-1,1])at(0,0,s,0,()=>{
                    for(let i=0;i<2;i++)at(9,-3+7*i,1,.4*sin(t*22+i*PI+s)*walk,()=>{
                        shape('M0 0L6 -2L8 3',null,ink,4);
                        shape('M0 0L6 -2L8 3',null,'#b4c3dd',1.8);
                        box(6,1,5,4,1.6,'#ed9334',ink,1);
                    });
                },1);
                shape('M-6 -8L-9 -15',null,'#c7ddff',2);
                oval(-9,-15,2.4,2.4,'#67faff',ink,1.1);
                box(-11,-10,22,20,6,yellow,ink,1.8);
                box(-9,-6,18,11,4,'#141932',ink,1.2);
                for(const s of [-1,1])oval(s*3.6+1,sign*work-.6,1.8,hide>.3?.6:3,'#75fbff');
                shape('M-5 -8H5',null,'#fff8cd',1.5);
                box(-4,6,8,2,1,'#713c37');
                at(9,sign*4,1,0,()=>{
                    shape('M0 0L9 4L6 13',null,ink,5);
                    shape('M0 0L9 4L6 13',null,'#c3d7ec',2.4);
                    oval(9,4,3,3,'#ffb239',ink,1.3);
                    box(3.5,10,5,7,1.5,'#5e7091',ink,1);
                    if(job==='bolt' && work>.7){
                        at(6,18,1,1.3*sin(t*9),()=>{
                            oval(0,0,4,4,'#adbfd0',ink,1);
                            box(-2.8,-.7,5.6,1.4,.6,ink);
                            box(3,-1.3,6,2.6,1,'#ffb239',ink,.8);
                        });
                    }else if(job==='weld' && work>.7){
                        const flash=Math.max(0,sin(t*16));
                        glow(6,18,14,'#53e4ff',flash);
                        oval(6,18,2,2,'#eeffff');
                        for(let i=0;i<6;i++){
                            const a=(t*4+.17*i)%1;
                            oval(6+sin(i*8)*13*a,18+14*a*a-7*a*cos(i),1-a,2*(1-a),'#ffe885',null,0,i);
                        }
                    }
                },sign);
            });
        },1);
    }
    function scarab(x,y,v,age,open){
        const t=routeClock+v.phase,up=v.upper?-1:1;
        const angle=v.side*(.38+open*.95);
        at(x,y+sin(t*12)*.6,1,-angle*up,()=>{
            ctx.globalAlpha*=1-easeLocal((age-1.08)/.47);
            oval(0,1,7,10,'#135366',ink,1.3);
            for(const s of [-1,1])at(0,0,s,0,()=>{
                for(let j=0;j<3;j++)at(4,j*5-5,1,sin(t*24+j*3+s)*.25,()=>{
                    shape('M0 0L5 -2L7 1',null,ink,2.8);
                    shape('M0 0L5 -2L7 1',null,'#ffbf43',1.25);
                });
                shape('M2 -8Q7 -11 6 -14',null,'#ffd77b',1.3);
                if(open>.01)at(2,-4,open,.4*sin(t*53),()=>{
                    shape('M0 0Q20 -10 19 0Q17 5 0 3Z','#b3f6ffd9','#584951',1);
                    shape('M0 1L16 -2',null,'#fff6ca',1);
                });
                at(0,-5,1,-1.15*open,()=>{
                    shape('M0 0C11 -2 9 14 0 16Z',grad(0,16,'#fff9aa','#ffbf26','#be5215'), '#492331',1.25);
                    shape('M3 2Q7 6 3 12',null,'#fff0a1',1.35);
                });
            },1);
            oval(0,-8,5.4,4.2,'#153f56',ink,1.3);
            shape('M-6 -5Q0 -9 6 -5L5 -2Q0 1 -5 -2Z','#efab27',ink,1);
            oval(0,-4,2.3,2.3,'#48ead8','#633438',.9);
            for(const s of [-1,1])oval(3*s,-9,1,1,'#ffe184');
        },-up);
    }
    // Единый блик от хвоста до носа в локальных координатах силуэта.
    function moonRim(dx,dy,cx,rx,ry){
        const d=Math.hypot(dx,dy);
        // Когда луна прямо за объектом, не перескакиваем с одного края на другой.
        if(d<1)return '#a997c024';
        const ux=dx/d, uy=dy/d;
        const edge=Math.hypot(rx*ux,ry*uy)*Math.max(1,18/d);
        const g=ctx.createLinearGradient(cx-edge*ux,-edge*uy,cx+edge*ux,edge*uy);
        g.addColorStop(0,'#a997c000');
        g.addColorStop(.42,'#a997c024');
        g.addColorStop(.8,'#c7add193');
        g.addColorStop(1,'#ffe6c8d9');
        return g;
    }
    // Силуэт, заливка и отблеск используют один и тот же замкнутый путь.
    // Блик остаётся внутри корпуса, детали не могут выйти на небо.
    function moonHull(d,fill,rim,details){
        shape(d,fill,'#0c091e',1.45);
        const outline=paths.get(d);
        ctx.save();
        ctx.clip(outline);
        details();
        ctx.strokeStyle=rim;
        ctx.lineWidth=1.86;
        ctx.stroke(outline);
        ctx.restore();
    }
    function helicopter(t,dx,dy){
        const edge='#0d0920', rim=moonRim(dx,dy,-13,35,14);
        at(10,9,1,-.28+.17*sin(t*1.35),()=>{
            shape('M-2 0L-50 214H55L2 0Z',grad(0,214,'#ffe9ba25','#ffe4c210','#ffeeb000'));
        });
        // Шасси и ось винта уходят за корпус.
        const gear='M-10 6L-12 13M7 6L10 13M-18 13H14Q18 13 19 10M-2 -8V-16';
        shape(gear,null,'#221b36',2.2);
        shape(gear,null,rim,.72);
        const hull='M-48 -14H-44L-38 -6L-18 -4Q-16 -7 -13 -8V-10Q-13 -12 -10 -12H3Q6 -12 7 -9C14 -8 19 -3 21 2Q24 10 5 10H-6Q-14 10 -18 2L-45 -1Z';
        moonHull(hull,grad(-13,23,'#302544','#1d1732','#120e23'),rim,()=>{
            shape('M6 -7.5Q14 -6 18 2L8 1ZM3 -7.5L5 1L-6 0L-5 -7.5Z',grad(-8,10,'#4d4260','#302844','#1c1932'),edge,1);
            box(-14,-5,6,6,1.5,'#100d23');
            shape('M-10 -9H3M-35 -4L-21 -2.6',null,'#463553',.85);
        });
        at(-43,-5,1,t*31,()=>{
            oval(0,0,7,1.05,'#514465');
            oval(0,0,1.05,7,'#514465');
            oval(0,0,1.8,1.8,'#241b37',edge,.8);
        });
        oval(10,9,2,1.25,'#d7c1a8');
        glow(10,9,8,'#ffe9c9',.23);
        oval(-2,-16,3+33*Math.abs(cos(t*31)),1.08,'#433758');
        oval(-2,-16,3,2,'#382c47',edge,1);
        const blink=Math.max(0,cos(t*5))**8;
        oval(-46,-14,1.4,1.4,blink>.35?'#ff8b79':'#90445a');
        glow(-46,-14,7,'#ff485a',blink*.56);
    }
    function airship(t,dx,dy){
        // Вид строго сбоку. Верхняя и нижняя половины баллона симметричны.
        const hull='M-46 -16H-40L-29 -7C-17 -12 -4 -15 12 -15C29 -15 42 -9 42 0C42 9 29 15 12 15H-4Q-19 13 -29 7L-40 16H-46L-43 2L-49 1V-1L-43 -2Z';
        const rim=moonRim(dx,dy,-3,46,16);
        const cabin='M-5 12H20L18 17Q17 20 14 20H2Q-1 20 -2 18Z';
        moonHull(cabin,'#161127',rim,()=>{
            for(let i=0;i<5;i++)box(.6+i*3.35,15.7,2,1.9,.55,i===2?'#845b59':'#d69c70');
        });
        moonHull(hull,grad(-15,30,'#302544','#1d1732','#120e23'),rim,()=>{
            shape('M-43 0Q-12 -9 14 -8Q32 -8 39 0Q30 -5 14 -5Q-16 -5 -43 0','#2c2340');
            shape('M-43 0Q-15 7 15 7Q31 7 40 0M-29 -7Q-37 -3 -43 0Q-37 3 -29 7',null,'#120d26',1);
            shape('M-39 0H39',null,'#493651',.95);
            shape('M-42 -12H-40L-36 -9M-42 12H-40L-36 9',null,'#514263',1);
        });
        oval(41,0,1.05,1.05,'#bba491');
        const blink=Math.max(0,cos(t*3))**10;
        oval(-44,-16,1.25,1.25,blink>.35?'#e78780':'#774156');
        glow(-44,-16,6,'#ff6163',blink*.38);
    }
    function sky(t,{dir,altitude,zeppelin,duration}){
        const k=Math.min(height/725,width/338,1.38);
        const margin=(zeppelin?44:62)*k;
        const x=(width+2*margin)*t/duration-margin,px=dir>0?x:width-x;
        const y=height*altitude+k*(zeppelin?4*sin(t*.56):17*sin(t*.71));
        const size=(zeppelin?.59:.84)*k;
        const moon=window.__moonPos;
        const dx=moon?dir*(moon[0]+moon[2]*.5-px):0,dy=moon?moon[1]+moon[2]*.5-y:0;
        at(px,y,size*dir,0,()=>{
            ctx.globalAlpha=1;
            ctx.globalCompositeOperation='source-over';
            if(zeppelin)airship(t,dx,dy);
            else helicopter(t,dx,dy);
        },size);
    }
    function penguin(x,size,face,t,beat,paired=false){
        oval(x,-7,19*size,4,'#28599069');
        const dance=beat!=null, tilt=dance?cos(beat*PI)*face:sin(t*2.7);
        const wave=dance?.5+.5*tilt:Math.max(0,sin(t*1.7))**4;
        const bounce=dance?2*(1-cos(beat*2*PI)):0;
        at(x,-8,size*face,(dance?.155:.055)*tilt,()=>{
            for(const s of [-1,1])oval(7*s,-Math.max(0,s*tilt)*bounce,7,3,'#ffb047',ink,1.3,s*.12);
            ctx.translate(0,-bounce*.65);
            const coat=grad(-45,40,'#162040','#304778','#102044');
            const inner=paired?.22+.19*(1-wave):.55+.45*(1-wave);
            for(const s of [-1,1])at(s*12,-27,s,-s*(s===-1?.47+wave*1.36:inner),()=>{
                shape('M-4 -1C0 -8 6 -4 7 6Q8 16 3 21C0 23 -4 12 -4 -1Z',grad(0,21,'#385884','#192945','#10162f'),ink,1.6);
                shape('M3 -1Q8 9 3 18',null,'#7197c4',1.45);
                shape('M-3 5L2 19Q-3 16 -3 5','#9ebddd');
            },1);
            shape('M-14 -29C-24 3 -8 0 2 0Q25 1 14 -30Q0 -47 -14 -29Z',coat,ink);
            oval(2,-16,12,15,grad(-30,29,'#ffe7a4','#fff','#bedaef'));
            at(1,-39+2*tilt,1,tilt*.13,()=>{
                oval(0,0,17,16,coat,ink);
                shape('M2 -3C-10 -19 -20 11 1 14C20 15 18 -15 2 -3', '#f3fcff');
                shape('M-12 -7Q-8 -14 0 -13',null,'#648abc',1.4);
                for(const s of [-1,1]){
                    const blink=sin(t*3)>.98;
                    oval(2+s*6,-.3,2.7,blink?.5:3.5,ink);
                    if(!blink)oval(2.6+s*6,-1.6,1,1,'white');
                    oval(2+s*9,5,2.7,1.4,'#ffb0ac');
                }
                shape('M-3 4Q2 -1 8 4Q6 8 3 8Q0 8 -3 4Z','#f28733','#502436',1.1);
                shape('M-3 4Q2 -1 8 4L3 5.5Z','#ffcc57','#683433',.75);
                oval(1,3.2,1.3,.55,'#fff6b4');
            });
        },size);
    }
    function lake(){
        if(tutorialSession||route.current!==2)return;
        const t=routeClock,visit=Math.floor(t/38),phase=t%38;
        if(phase>19)return;
        // Дуга на воде. Размер и удаление от берега меняются вместе, скорость по X постоянна.
        const depth=.5+.46*sin(phase*.29+visit*2.37);
        const scale=Math.min(height/710,width/333,1);
        const k=scale*(.37+.21*depth);
        const dir=visit%4<2?1:-1, distance=(width+120*scale)*phase/19-60*scale;
        const y=height*(.783+.033*depth)+sin(2*t)*1.6*k;
        at(dir>0?distance:width-distance,y,k,0,()=>{
            for(let i=0;i<3;i++)oval(0,4+i*4,68+i*10+sin(2*t+i)*4,5+i*2,null,'#8bdafa55',1.2);
            at(0,0,1,.022*sin(t*2),()=>{
                const ice=grad(-16,25,'#f1ffff','#99dbff','#367abb');
                if(visit%3===0){
                    shape('M-67 -4L-48 -14L29 -16L65 -8L59 3L43 8L-35 9L-61 5Z',ice,'#438ebe');
                    shape('M-67 -4L-48 -14L29 -16L65 -8L42 -2L-32 0Z','#d4f5ff');
                }else if(visit%3===1){
                    shape('M-57 -6L-28 -16L29 -15L52 -9L59 -3L48 7L6 10L-46 6Z',ice,'#438ebe');
                    shape('M-57 -6L-28 -16L29 -15L52 -9L59 -3L18 0L-34 -1Z','#d4f5ff');
                }else{
                    shape('M-72 -2L-45 -15L14 -17L46 -12L61 -5L52 7L-29 10L-36 6L-61 7Z',ice,'#438ebe');
                    shape('M-72 -2L-45 -15L14 -17L46 -12L61 -5L3 1L-32 -2L-38 1Z','#d4f5ff');
                }
                shape('M-46 -7L-24 -13L19 -14L36 -11L-26 -6Z','#fff');
                shape('M-35 0L-21 1L-30 8M23 -1L31 -1L26 7','#67adce');
                if(visit%2===0)seal(t,phase,Math.floor(visit/2));
                else {
                    const beat=visit%6===1?AudioFX.flightBeat():null;
                    if(visit%4===1){
                        penguin(-26,1,1,t,beat,true);
                        penguin(26,.8,-1,t+.85,beat,true);
                    }else penguin(0,1.05,1,t,beat);
                }
            });
        },k);
    }
    function seal(t,phase,visit){
            const scene=visit%5,fish=scene===0||scene===3, gold=fish && visit%3===0 && visit!==0;
            const jump=scene===2||scene===3, wave=scene===1||scene===2;
            if(jump && phase<3.6)return;
            const enter=jump?Math.min(1,(phase-3.6)/1.44):1;
            const land=sin(enter*PI),greet=wave?easeLocal((phase-5.3)/.55)-easeLocal((phase-8.5)/.5):0;
            if(phase>12.85)return;
            const play=(phase-5.8)/1.24,arc=Math.max(0,Math.min(3,play))%1;
            const lift=fish?easeLocal((phase-5)/.65)-easeLocal((play-3.1)/.4):0;
            const bite=fish?easeLocal((play-2.78)/.19)-easeLocal((play-3.06)/.15):0;
            const dive=easeLocal((phase-10.74)/1.35),leap=sin(dive*PI);
            const bounce=(1-lift)*1.2*sin(t*3)+lift*(3*cos(arc*2*PI+.58)-1);
            const edge='#25395f',clap=phase>9.9&&phase<10.7?sin((phase-9.9)*5*PI)*.5:0;
            oval(0,-7,42*(1-dive)**3*enter,4,'#38587959');
            ctx.save();ctx.beginPath();ctx.rect(-148,-170,296,175);ctx.clip();
            at(-3+87*dive-106*(1-enter),-10+96*dive*dive-31*leap+58*(1-enter)**3-30*land,1,1.27*dive-.55*land*cos(enter*PI),()=>{
                const fur=grad(-41,42,'#e1f3ff','#abcbe0','#668bb8');
                at(-25,-7,1,.15*sin(t*4),()=>{
                    shape('M6 -3Q-7 -16 -18 -14Q-25 -9 -12 -3C-26 -2 -27 8 -14 6Q-3 6 6 2','#88acd2',edge,1.6);
                    shape('M-16 -10Q-9 -9 -4 -5M-17 2L-6 0',null,'#537da9',1.1);
                });
                at(20,-12,1,clap-.2,()=>{
                    shape('M-5 -3Q4 -6 15 1Q21 8 11 8Q3 7 -4 3','#739bc8',edge);
                });
                shape('M-32 -10C-14 -8 -9 -23 -1 -30Q15 -43 26 -24C32 0 11 5 -11 1Q-23 0 -32 -6',fur,edge,1.6);
                shape('M-16 -1Q3 0 7 -19L23 -21Q28 -1 9 1Q-2 2 -16 -1','#e3f3ff');
                for(let i=0;i<5;i++)oval(-22+i*5,-7-i*1.6,1.8,1.25,'#537eab');
                const finAngle=u=>!fish?-.28+greet*(2.45+.4*sin(t*9)):.83+.09*sin(u*3)-.32*easeLocal((u-4.28)/.36)
                    +1.24*easeLocal((u-4.64)/.30)-2.03*easeLocal((u-4.94)/.65);
                const tilt=.07*sin(t*3);
                at(-3,-13,1,finAngle(phase)-clap,()=>{
                    shape('M-1 -3C-6 1 -10 14 -6 15C0 16 6 6 6 0',grad(0,14,'#adcde1','#7098c6'),edge,1.4);
                    shape('M-4 12L-1 7M-2 12L1 8',null,'#51759b',1);
                });
                at(13,-32+bounce,1,tilt,()=>{
                    shape('M-16 5C-21 -23 20 -24 17 2Q16 15 1 15Q-14 16 -16 5Z',grad(-16,31,'#eefbff','#bbd8ee','#82a4c7'),edge,1.5);
                    shape('M-11 -9Q-6 -15 3 -14',null,'#f9ffff',1.7);
                    ctx.translate(0,-7*lift);
                    for(let s of [-1,1]){
                        const blink=sin(t*4)>.96||bite>.8;
                        oval(7*s,-2,3.35,blink?.6:4,ink);
                        if(!blink)oval(7*s+1,-3.3,1.25,1.25,'#fff');
                        oval(11*s,3,3,1.7,'#e6a3ae');
                        oval(3*s,5,5,4,'#fff');
                        for(let i=0;i<3;i++){
                            ctx.beginPath();ctx.moveTo(s*5,4+i);ctx.lineTo(s*(18+i),2+i*4);paint(null,'#344360',.8);
                        }
                    }
                    shape('M-4 1Q0 -1 4 1Q2 5 0 5Q-3 4 -4 1',ink);
                    if(bite>.04){
                        oval(0,8,5,5*bite,'#501f40',ink,1);
                        oval(0,8+3*bite,3,1.3*bite,'#fa8893');
                    }else shape('M0 5Q0 9 4 7M0 5Q0 9 -4 7',null,ink,1);
                });
                // До броска рыбка движется вместе с ластой, затем летит к носу по дуге.
                if(fish && play<3.12){
                    const launch=Math.max(0,Math.min(1,(phase-4.94)/.86));
                    const swallow=easeLocal((play-2.94)/.18),turn=easeLocal((play-2.46)/.51);
                    const h=4*arc*(1-arc)*(play>2?47:38);
                    const noseX=1-2*turn,noseY=-3-h+11*swallow-7*lift;
                    const x=13+noseX*cos(tilt)-noseY*sin(tilt);
                    const y=-32+bounce+noseY*cos(tilt)+noseX*sin(tilt);
                    const palm=Math.min(phase,4.94);
                    const hand=finAngle(palm);
                    const fromX=-3-5*cos(hand)-14*sin(hand),fromY=-17-5*sin(hand)+14*cos(hand);
                    const fx=fromX+(x-fromX)*launch;
                    const fy=fromY+(y-fromY)*launch-4*launch*(1-launch)*47;
                    const roll=launch*2*PI+arc*2*PI+turn*PI/2+tilt*launch;
                    at(fx,fy,1-swallow,roll,()=>{
                            shape('M-7 0L-16 -6L-14 0L-16 6ZM-5 -3L-4 -8L3 -4',gold?'#EA7625':'#409ede',ink,1);
                            shape('M-10 0Q1 -11 11 0Q2 11 -10 0Z',gold?grad(-5,10,'#D04C0F','#FFBF27','#FFF7B9'):grad(-5,10,'#2074cc','#70dcfa','#fff'),ink,1.3);
                            shape('M1 -4Q-2 1 1 4',null,'#f1ffff',1.3);
                            oval(5,-1,1.65,1.65,ink);
                    });
                }
            });
            ctx.restore();
            const r=(phase-11.53)/1.28;
            if(r>0&&r<1){
                ctx.globalAlpha*=1-r;
                oval(93,5,12+45*r,3+5*r,null,'#bdfaff',1.5);
                for(let i=0;i<12;i++)oval(93+sin(i*7)*42*r,4-(20+i*2)*4*r*(1-r),2,3,'#bdfaff');
            }
    }
    function easeLocal(v){v=Math.min(1,Math.max(0,v));return v*v*(3-2*v)}
    return {sky,repair,scarab,lake,dock,branch,toucan,patrol,sand};
})();
