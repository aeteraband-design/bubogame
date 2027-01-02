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
            const focus=aim?easeLocal(1-d.left/34+.18):attack?1:0;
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
        const col=DRONE_COLORS[d.kind],still=goalMotion.matches;
        const aim=d.phase==='aim',power=aim?easeLocal(1-d.left/34):0;
        const lock=aim?Math.atan2(d.aim-d.y,owl.x-d.x):0;
        const fly=rush?Math.atan2(d.aim-d.fromY,owl.x-d.fromX):lock;
        ctx.save();
        if(aim && d.ram){
            // Таран заранее выдаёт тяга. Стрелки сходятся вдоль оси рывка.
            at(d.x,d.y,1,lock,()=>{
                const thrust=still?1:power;
                ctx.globalAlpha*=.25+.75*thrust;
                glow(-23,0,15+thrust*6,col,.7);
                const plume=ctx.createLinearGradient(-9-16*thrust,0,7,0);
                plume.addColorStop(0,col+'00');plume.addColorStop(.58,col);plume.addColorStop(1,'#fffbe6');
                for(const sign of [-1,1]){
                    at(-22,sign*6,1,0,()=>{
                        const edge=9+16*thrust;
                        box(-edge,-2.5,edge+12,5,2.5,plume);
                        oval(3,0,5+7*thrust,1.4,'#fffbe6');
                    });
                }
                at(26+thrust*4,0,.91,0,()=>{
                    const shapeD='M0 -7L6 0L0 7 M7 -7L13 0L7 7';
                    shape(shapeD,null,ink,4.4);shape(shapeD,null,col,2.4);
                });
            });
        }
        if(d.target){
            const it=d.target,u=easeLocal(1-d.left/d.liftFrames);
            at(it.x,it.y,1,still?0:.75*(u-1),()=>{
                ctx.globalAlpha*=Math.min(1,d.left/9)*Math.min(1,u*7);
                const r=it.radius+4+(still?0:8*(1-u));
                for(let j=0;j<3;j++){
                    ctx.rotate(PI*2/3);
                    ctx.beginPath();ctx.arc(0,0,r,-.33,.33);
                    paint(null,ink,4);paint(null,col,2.2);
                }
            });
        }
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
        if(rush)at(d.x,d.y,1,fly,()=>{
            const length=still?34:27+39*sin(PI*d.left/19);
            const tail=ctx.createLinearGradient(-length,0,-12,0);
            tail.addColorStop(0,col+'00');tail.addColorStop(1,col+'dc');
            for(const sign of [-1,1]){
                at(0,sign*6,1,0,()=>{
                    box(-length,-2.5,length,5,2.5,tail);
                    box(-length*.7,-1,length*.7,2,1,'#fffbe6');
                });
            }
        });
        const look=d.target||owl;
        const eyeX=Math.tanh((look.x-d.x)/42),eyeY=Math.tanh((look.y-d.y)/42)*2;
        const recoil=shot&&!still?Math.max(0,1-(d.flight*1.52-d.left)/13):0;
        const tilt=still?0:(rush?-.32:aim&&d.ram?-.32*power:.07*sin(t*5)*(1-power)+.13*recoil);
        robot(d.x+4*recoil,d.y,1.04,col,eyeX,eyeY,true,tilt,d);
        // Выстрел начинает путь в корпусе. Держим свет, пока импульс не минует объектив.
        const firing=shot?Math.hypot(d.bolt.x-d.x,d.bolt.y-d.y):0;
        if(aim&&!d.ram||shot&&firing<39){
            const v=still||shot?1:power;
            at(d.x,d.y,1,shot?Math.atan2(d.bolt.vy,d.bolt.vx):lock,()=>{
                ctx.globalAlpha*=shot?1-easeLocal((firing-21)/18):.36+.64*v;
                const m=24+5*v;
                glow(m,0,12+9*v,col,.9);
                oval(m,0,4+2*v,4+2*v,'#841234',ink,2);
                oval(m,0,4+2*v,4+2*v,null,col,1.8);
                oval(m,0,1.8+2*v,1.8+2*v,'#fff7e2');
                if(!still)for(const side of [-1,1]){
                    const x=m+11-8*v,y=side*(15-9*v);
                    oval(x,y,1.55,1.55,col);
                }
            });
        }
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
        const {crest,phase}=b,reduced=datePalmMotion.matches,t=(reduced?0:routeClock)+phase;
        const k=.82*b.scale,dir=fly?b.side:-b.side;
        const rise=fly?easeLocal(b.age/14):0;
        const cycle=t*(crest?23.6:20.8)+.53*sin(t*4.1);
        const lift=rise*sin(cycle);
        // Два свиста со вздохом. У короткого эха только первая нота.
        const syllable=(23-b.sing)/60;
        const call=b.sing>0&&!reduced ? easeLocal(syllable/.047)*(1-easeLocal((syllable-.095)/.084))+
            (b.call==='echo'?0:.78*easeLocal((syllable-.185)/.064)*(1-easeLocal((syllable-.269)/.09))) : 0;
        const dark=crest?'#201730':'#0e1227',back=crest?'#372950':'#1c2744';
        const rim=crest?'#57416e':'#334567',bib=crest?'#ffe3ce':'#fff7dd';
        // На взмахе меняется проекция крыла. Концы маховых перьев запаздывают.
        function wing(far){
            const sweep=sin(cycle-.32-(far?.085:0));
            const reach=sweep*(.92+.08*cos(cycle));
            // При прохождении горизонтали остаётся кромка сложенных перьев.
            if(!far&&Math.abs(sweep)<.3){
                ctx.save();ctx.globalAlpha*=1-easeLocal(Math.abs(sweep)/.3);
                shape('M-3 -18Q-19 -22 -28 -17Q-13 -13 -3 -16Z',back,ink,1);
                ctx.restore();
            }
            at(far?-10:-4,-17,far?.77:1,0,()=>{
                ctx.transform(1,0,(far?.58:.15)*sweep,1,0,0);
                const cover=far?dark:grad(-27,30,rim,back,dark);
                shape('M-10 3Q-18 1 -21 -12Q-24 -20 -19 -17Q-24 -25 -17 -22Q-23 -31 -12 -26Q-16 -32 -8 -29C2 -25 11 -16 8 -5Q6 6 -10 3Z',cover,ink,1.35);
                if(!far){
                    shape('M-17 -21L-9 -12M-12 -25L-4 -13M-7 -25L0 -14',null,rim,1);
                    shape('M-13 -8Q-4 -14 5 -7Q7 -1 1 1Q-9 4 -13 -8',back);
                    rainBead(ctx,-8,-14,1.42,t+.94,2,9);
                }
            },reach*(far?.8:1));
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
                at(-9,-12,1,.075*sin(t*3.1)+.09*call,()=>{
                    shape('M-3 -3L-20 17Q-21 20 -16 21L-10 20L4 3Z',back,ink);
                    shape('M-10 6L-1 3L0 7L-8 10Z','#ee493a');
                });
                shape('M-5 -9L-6 0Q-3 -1 -2 1M3 -9L2 0Q5 -1 6 1',null,'#9daccc',2.4);
                shape('M-19 -12C-18 -23 -11 -28 0 -30Q15 -32 13 -17C12 -3 -9 1 -19 -12Z',grad(-27,22,back,dark),ink);
                at(-4,-18,1,.04*sin(t*4),()=>{
                    shape('M5 -3C0 -10 -10 -6 -14 2L-18 10Q-6 10 1 6Q6 3 5 -3Z',grad(-7,17,rim,back,dark),ink,1);
                    shape('M-13 7Q-6 6 -3 3M-10 4L-6 2',null,rim,1.15);
                    rainBead(ctx,-6,-3.2,1.49,t+.94,-3.7,7.1);
                });
            }
            at(5+6*rise,-27+5*rise-.85*call,1,fly?.045*lift:.1*sin(t*2.7)-.186*call,()=>{
                if(crest)shape('M0 -8Q-4 -15 -12 -13L-7 -9Q-14 -11 -15 -7L-6 -5Z','#e37396',dark,1.2);
                shape('M-12 -1Q-10 -12 1 -11Q11 -11 11 0Q10 10 0 11L-9 10Z',dark);
                shape('M-5 0Q0 -7 10 -4L10 3Q9 15 -2 14Q-9 13 -7 5Z',bib);
                oval(2,-1,5.3,5.2,crest?'#ff8b89':'#ffb136');
                oval(2.4,-1,4,4,crest?'#a55379':'#39cbe0');
                if(sin(t*3)>.978)shape('M-1 -1Q2 1 6 -1',null,ink,1.8);
                else{oval(2.8,-1,3.2,3.5,ink);oval(3.9,-2.4,1.25,1.25,'white')}
                at(9,3,1,.29*call,()=>{
                    shape('M0 -3Q20 -3 28 4Q13 3 2 4Z',crest?'#de4f60':'#fa7524',ink,1.2);
                });
                shape('M8 3L10 -8C24 -10 40 -6 38 11Q28 4 8 3Z',crest?grad(-8,18,'#ffec93','#ff7973','#ed4355'):grad(-8,18,'#fff37c','#ffb612','#ff6922'),ink,1.45);
                shape('M30 -5Q40 -1 38 11L31 7Q33 1 30 -5Z',dark);
                shape('M13 -6Q21 -7 27 -4',null,'#fff6b8',1.5);
                rainBead(ctx,-1,-9.2,1.6,t,-5,3);
                rainBead(ctx,-1,5.8,1.38,t+.32,-1.6,5.3);
                rainBead(ctx,24,-5.7,1.65,t+1.47,6.5,5.2);
            });
            rainBead(ctx,fly?-7:4,fly?-19:-13.5,1.35,t+.68,-2,4.1);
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
        // Жук проходит сквозь открытый люк. Пока створки сходятся,
        // он целиком в нише, и видимая часть совпадает с реальным проёмом.
        const depth=entering?easeLocal((174-dx)/87):exiting?easeLocal((dx-108)/80):0;
        const lid=entering?easeLocal((250-dx)/72)*easeLocal((dx-12)/68)
            :exiting?easeLocal((274-dx)/78)*easeLocal((dx-35)/66):0;
        const work=entering||exiting||patrol?0:(1-approach)*(1-depart);
        const walk=1-work;
        at(c,edge+sign*104,v.side,0,()=>{
            box(-18,-16,36,32,5,'#4e5476',ink,2);
            box(-15,-13,30,26,3,'#15152b','#909abb',1);
            for(let i=0;i<3;i++)box(3+i*3,-9,2,6,1,i===1?'#ffcd47':'#79e5ee');
            // Раздвижные панели уходят под боковые направляющие.
            ctx.save();ctx.beginPath();ctx.roundRect(-14.65,-12.65,29.3,25.3,2.4);ctx.clip();
            for(const s of [-1,1]){
                const x=s>0?0:-14;
                at(s*14.65*lid,0,1,0,()=>{
                    box(x,-12,14,24,2,grad(-12,24,'#919fc4','#414560','#353749'),ink,1.3);
                    for(let i=0;i<3;i++)box(x+3,-5+i*4,8,2,1,'#191a32');
                    box(x+2,8,10,1.5,.7,'#ffc056');
                });
            }
            ctx.restore();
            if(depth===1&&!lid)return;
            // Край створки в локальной системе люка. При обратном ходе шов остаётся.
            const seam=easeLocal((144-dx)/80), tip=-8+16*seam;
            // Сопло на штатной лапке. К шву подводим весь корпус.
            const paw=v.upper?0:1, nozzleX=6, nozzleY=3+sign*6;
            const bodyX=14-(9+nozzleX), bodyY=tip-sign*(-3+7*paw+nozzleY);
            const welding=job==='weld' && dx<=144 && dx>=64;
            if(job==='weld' && seam>0){
                box(13.45,sign>0?-8:-tip,1.1,16*seam,.5,'#c7e6ff');
            }
            const y=sign*(patrol?-34+53*cos(cycle*1.7)
                :entering?(38*approach-25*(1-approach))*(1-depth)
                :exiting?-77*easeLocal((188-dx)/234)
                :34*approach+bodyY*work-81*depart);
            if(depth===1){
                const half=Math.max(0,14.65*lid-.65);
                ctx.beginPath();ctx.rect(-half,-12,half*2,24);ctx.clip();
            }
            at(bodyX*work+5*sin(cycle*2)*walk*(1-depth),y,1-.42*depth,.09*sin(t*9)*walk*(1-depth),()=>{
                const yellow=grad(-13,24,'#fff5b4','#ffc042','#d8631e');
                for(const s of [-1,1])at(0,0,s,0,()=>{
                    for(let i=0;i<2;i++)at(9,-3+7*i,1,.4*sin(t*22+i*PI+s)*walk,()=>{
                        const torch=job==='weld' && s===1 && i===paw;
                        shape('M0 0L6 -2L8 3',null,ink,4);
                        shape('M0 0L6 -2L8 3',null,'#b4c3dd',1.8);
                        if(torch){
                            ctx.beginPath();ctx.moveTo(8.5,3);ctx.lineTo(nozzleX,nozzleY);
                            paint(null,ink,3);paint(null,'#aec3d9',1.4);
                        }
                        box(6,1,5,4,1.6,'#ed9334',ink,1);
                        if(torch && welding){
                            ctx.translate(nozzleX,nozzleY);
                            glow(0,0,9,'#53e4ff',.4+.4*Math.abs(sin(t*16)));
                            oval(0,0,1.25,1.25,'#eeffff');
                            for(let n=0;n<5;n++){
                                const a=(t*4+.2*n)%1;
                                oval((3+sin(n*8)*10)*a,11*a*a-7*a*cos(n),.8*(1-a),1.6*(1-a),'#ffe885',null,0,n);
                            }
                        }
                    });
                },1);
                shape('M-6 -8L-9 -15',null,'#c7ddff',2);
                oval(-9,-15,2.4,2.4,'#67faff',ink,1.1);
                box(-11,-10,22,20,6,yellow,ink,1.8);
                box(-9,-6,18,11,4,'#141932',ink,1.2);
                for(const s of [-1,1])oval(s*3.6+1,sign*work-.6,1.8,depth>.3?.6:3,'#75fbff');
                shape('M-5 -8H5',null,'#fff8cd',1.5);
                box(-4,6,8,2,1,'#713c37');
            });
        },1);
    }
    function jungleBug(c,edge,v){
        const {kind,phase,side}=v,age=datePalmMotion.matches?.45:v.age;
        const start=.47+.11*kind+.19*(1+sin(phase)),stop=.21+.08*kind;
        const pause=easeLocal((age-start+.07)/.14)-easeLocal((age-start-stop+.07)/.14);
        const ramp=x=>x<-.07?0:x>.07?x:(x+.07)**2/.28;
        const walk=age-ramp(age-start)+ramp(age-start-stop);
        const u=Math.min(1,walk/(2.35+.14*kind)), a=u*(3+kind)+phase;
        const x=side*(15*sin(a)+4*(2*u-1)), dx=side*(15*(3+kind)*cos(a)+8);
        const dir=kind===1?-1:1, s=v.upper?-1:1;
        const depth=112+dir*(u-.5)*68;
        at(c+x,edge+s*depth,.92,Math.atan2(dx,-s*dir*68)+.17*pause*sin(11*age),()=>{
            oval(.7,1.4,6,8,'#0e122c66');
            for(const sign of [-1,1]){
                const twitch=sin(age*(8+kind)+phase+sign)*(1+.63*pause);
                ctx.beginPath();ctx.moveTo(sign,-5);ctx.quadraticCurveTo(sign*2,-9,sign*(4+twitch),-10+twitch);
                paint(null,ink,1.2);
                for(let j=-1;j<=1;j++){
                    const step=sin(walk*(23+2*kind)+phase)*sign*(j===0?-1:1)*(1-pause*.76);
                    ctx.beginPath();ctx.moveTo(sign*3,j*2);ctx.lineTo(sign*(6+.7*step),j*4+step);
                    ctx.lineTo(sign*8,j*5+step*1.6+1);paint(null,ink,1.45);
                }
            }
            oval(0,-5,3.8,3.2,ink);
            for(const sign of [-1,1])oval(sign*1.8,-6.1,.65,.82,'#e1fff3');
            const shell=kind===0?grad(-4,12,'#ffc075','#ef5550','#842850'):
                kind===1?grad(-4,12,'#afffa5','#22b398','#11576c'):grad(-4,12,'#ffec8c','#eda738','#bb4833');
            oval(0,1.4,kind===0?5.8:5,6.6,shell,ink,1.25);
            if(kind===2)shape('M-4 -1 Q0 1 4 -1 M-4 3 Q0 5 4 3',null,ink,1.7);
            else for(const sign of [-1,1]){
                if(kind===0){oval(sign*3,0,1.15,1.2,ink);oval(sign*2.5,4,1,1,ink)}
                else oval(sign*2.5,1.3,.65,3.5,'#ffdf78');
            }
            shape('M0 -4V7',null,ink,1);
            oval(-2,-2.4,1.6,.7,'#fffada',null,0,-.55);
        });
    }
    function scarab(x,y,v,age,open,heading,walking=0){
        const t=routeClock+v.phase;
        const start=Math.atan2(v.side*22,v.upper?43:-43);
        const angle=heading??(start+(v.side*1.1-start)*easeLocal(age/.22));
        const active=walking*(1-open);
        at(x,y+sin(t*12)*.35*active,1,angle,()=>{
            ctx.globalAlpha*=1-easeLocal((age-1.08)/.47);
            oval(0,1,7,10,'#135366',ink,1.3);
            for(const s of [-1,1])at(0,0,s,0,()=>{
                for(let j=0;j<3;j++)at(4,j*5-5,1,sin(t*24+j*3+s)*.29*active,()=>{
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
        },1);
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
        g.addColorStop(.8,'#b39cd963');
        g.addColorStop(1,'#e1bdee96');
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
        ctx.lineWidth=1.15;
        ctx.stroke(outline);
        ctx.restore();
    }
    function helicopter(t,dx,dy){
        const edge='#0d0920', rim=moonRim(dx,dy,-13,35,14);
        at(10,9,1,-.28+.17*sin(t*1.35),()=>{
            ctx.globalAlpha*=.86;
            shape('M-2 0L-50 214H55L2 0Z',grad(0,214,'#ffe9ba25','#ffe4c210','#ffeeb000'));
        });
        // Шасси и ось винта уходят за корпус.
        const gear='M-10 6L-12 13M7 6L10 13M-18 13H14Q18 13 19 10M-2 -8V-16';
        shape(gear,null,'#221b36',2.2);
        shape(gear,null,rim,.72);
        const hull='M-48 -14H-44L-38 -6L-18 -4Q-16 -7 -13 -8V-10Q-13 -12 -10 -12H3Q6 -12 7 -9C14 -8 19 -3 21 2Q24 10 5 10H-6Q-14 10 -18 2L-45 -1Z';
        moonHull(hull,grad(-13,23,'#382254','#27183E','#190E2E'),rim,()=>{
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
        glow(10,9,8,'#ffe9c9',.23*.86);
        oval(-2,-16,3+33*Math.abs(cos(t*31)),1.08,'#433758');
        oval(-2,-16,3,2,'#382c47',edge,1);
        const blink=Math.max(0,cos(t*5))**8;
        oval(-46,-14,1.4,1.4,blink>.35?'#ff8b79':'#90445a');
        glow(-46,-14,7,'#ff485a',blink*.56*.86);
    }
    function airship(t,dx,dy){
        // Вид строго сбоку. Верхняя и нижняя половины баллона симметричны.
        const hull='M-46 -16H-40L-29 -7C-17 -12 -4 -15 12 -15C29 -15 42 -9 42 0C42 9 29 15 12 15H-4Q-19 13 -29 7L-40 16H-46L-43 2L-49 1V-1L-43 -2Z';
        const rim=moonRim(dx,dy,-3,46,16);
        const cabin='M-5 12H20L18 17Q17 20 14 20H2Q-1 20 -2 18Z';
        moonHull(cabin,'#161127',rim,()=>{
            for(let i=0;i<5;i++)box(.6+i*3.35,15.7,2,1.9,.55,i===2?'#845b59':'#d69c70');
        });
        moonHull(hull,grad(-15,30,'#392357','#281645','#1A0F32'),rim,()=>{
            shape('M-43 0Q-12 -9 14 -8Q32 -8 39 0Q30 -5 14 -5Q-16 -5 -43 0','#2c2340');
            shape('M-43 0Q-15 7 15 7Q31 7 40 0M-29 -7Q-37 -3 -43 0Q-37 3 -29 7',null,'#120d26',1);
            shape('M-39 0H39',null,'#493651',.95);
            shape('M-42 -12H-40L-36 -9M-42 12H-40L-36 9',null,'#514263',1);
        });
        oval(41,0,1.05,1.05,'#bba491');
        const blink=Math.max(0,cos(t*3))**10;
        oval(-44,-16,1.25,1.25,blink>.35?'#e78780':'#774156');
        glow(-44,-16,6,'#ff6163',blink*.38*.77);
    }
    // Дальний борт виден снизу. Чем ближе к луне, тем темнее читается силуэт.
    function airliner({altitude,elapsed:t,duration,dir,bank}){
        const scale=Math.min(height/725,width/338,1.38);
        // Параметры маршрута уже сохранены в полёте. Высота определяет дальность.
        const far=altitude<.157,k=(far?.35:.49)*scale;
        const drift=.022*bank,tail=79*scale;
        const u=t/duration, along=u*(width+2*tail)-tail;
        const x=dir>0?along:width-along,y=height*altitude+along*drift;
        const moon=window.__moonPos;
        const dx=moon?moon[0]+moon[2]*.5-x:width,dy=moon?moon[1]+moon[2]*.5-y:height;
        const light=Math.max(0,1-Math.hypot(dx/(width*.53),dy/(height*.85)));
        at(x,y,k*dir,Math.atan(drift*dir),()=>{
            const haze=(1-.9*stormCover)*(far?.79:1);
            ctx.globalAlpha=haze;
            at(0,0,1,0,()=>glow(0,0,91,dir>0?'#9b69bf':'#8c69cc',.15+.09*light),.63);
            const trail=ctx.createLinearGradient(-230,0,-13,0);
            trail.addColorStop(0,'#8468b000');trail.addColorStop(.54,'#ac8ece13');trail.addColorStop(1,'#c7ade632');
            shape('M-3 5.3L-220 2.4L-220 6.8L-3 6.6ZM-1 8.6L-231 9L-231 14L-1 10Z',trail);
            // Профиль лайнера. Киль выступает над фюзеляжем, гондола видна под крылом.
            const ink=dir>0?'#140920':'#0e0926';
            const body='M-31 -3L-37 -18Q-37 -19 -35 -19H-31L-18 -4.5L19 -4.5Q25 -4.5 29 -1L35 2Q38 5 31 6H-8Q-21 6 -29 1L-38 -1.5L-40 -5L-31 -3Z';
            shape(body,ink);
            shape('M9 2L-15 8L-21 7L-4 1ZM-3 5L-1 8H5L6 5ZM-4 7H6Q7 7 7 9.5V12H-4Q-7 11 -7 9Q-7 7 -4 7Z',ink);
            shape('M-19 6.8L-2 2H10L-12 6.8Z',dir>0?'#26102f':'#201337');
            ctx.globalAlpha=haze*(.35+.24*light);
            shape('M21 -3L25 -2.6L28 -.3L22 -.4Z','#b7a4d5');
            const blink=Math.max(0,cos(4.2*t))**14;
            for(const [a,b,color] of [[-34,-18,'#ff8fa8'],[-18,7,dir>0?'#9accee':'#e6b2df']]){
                ctx.globalAlpha=haze*(.32+.68*blink);
                glow(a,b,5.8,color,.62);
                oval(a,b,1.45,1.35,color);
                if(blink>.06){
                    ctx.globalAlpha=haze*blink*.88;
                    at(a,b,1,0,()=>shape('M-6 0L-.8 -.7L0 -4.7L.8 -.7L6 0L.8 .7L0 4.7L-.8 .7Z','#ffdeee'));
                }
            }
        },k);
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
    function penguin(x,size,face,t,beat,paired=false,pose=null,type=0,singer=0,voice=0){
        oval(x,-7,19*size,4,'#28599069');
        const tilt=cos(beat*PI)*face, step=.5-.5*cos(beat*2*PI);
        const chat=paired&&!singer?easeLocal((t-3.1)/.4)-easeLocal((t-6.1)/.45):0;
        const talk=chat*Math.max(0,sin(t*4))*Math.abs(sin(t*15));
        const wave=.5+.5*tilt, march=paired?0:easeLocal((t-4)/.6)-easeLocal((t-8)/.5);
        const bounce=pose?0:4*step*(1-chat);
        at(x+march*14*sin(beat*.25*PI),pose?pose.y:-8,size*face,pose?pose.lean:.15*tilt*(1-chat)+.15*chat,()=>{
            for(const s of [-1,1])oval(7*s+march*3*sin(beat*PI)*s,-Math.max(0,s*tilt)*bounce*(1.6+march*1.4),7,3,grad(-3,6,'#ffd267','#f8952b'),'#99491c',.75,s*.12);
            if(!pose)ctx.translate(0,-bounce*.65);
            const coat=grad(-45,40,'#162040','#304778','#102044');
            const inner=paired?.22+.19*(1-wave):.55+.45*(1-wave);
            function wings(){
                for(const s of [-1,1]){
                    const a=pose?(s<0?pose.left:pose.right):
                        s===-1?.47+wave*(paired?.63:1.55)+chat*.48:inner+talk*.48;
                    at(s*12,-27+(pose?pose.dy:0),s,-s*a,()=>{
                        const plumage=ctx.createLinearGradient(-4,5,8,2);
                        plumage.addColorStop(0,'#111d3b');
                        plumage.addColorStop(.38,'#243d69');
                        plumage.addColorStop(.8,'#486fa2');
                        plumage.addColorStop(1,'#243858');
                        shape('M-4 0C-4 -7 5 -7 7 2C9 10 7 17 3 21C1 23 0 20 -1 17Q-5 8 -4 0Z',plumage,ink,1.35);
                        shape('M-3 1Q0 14 6 14Q5 18 2 21Q-2 17 -3 1','#12234b99');
                        shape('M0 -4Q6 -4 6 7Q4 -1 0 -4','#8cb7dc');
                    },1);
                }
            }
            if(!pose)wings();
            ctx.save();if(pose)ctx.scale(1,1-pose.dy/36);
            shape('M-14 -29C-24 3 -8 0 2 0Q25 1 14 -30Q0 -47 -14 -29Z',coat,ink);
            oval(2,-16,12,15,grad(-30,29,'#ffe7a4','#fff','#bedaef'));
            ctx.restore();
            if(pose)wings();
            if(singer){
                const red=singer===1;
                const cloth=grad(-28,12,...(red?['#ffb678','#f4514b','#982344']:['#91fff4','#25c2ce','#2063a0']));
                ctx.save();ctx.translate(0,-3.3+1.6*tilt-voice*1.35);
                shape('M-8 -24Q-10 -18 -14 -15L-8 -12Q-3 -18 -3 -23Z',cloth,ink,1.2);
                shape('M-15 -28Q0 -20 15 -28L15 -22Q0 -14 -15 -22Z',cloth,ink,1.2);
                shape('M-10 -18L-8 -17M-9 -24Q-5 -23 0 -23',null,'#fff2c7',1.25);
                ctx.restore();
            }
            at(pose?-1:1,-39+(pose?pose.dy:2*tilt+talk*2)-voice*2,1,pose?pose.nod:tilt*.13,()=>{
                const joy=pose?.joy??0, sorrow=pose?.down??0, anger=pose?1-joy-sorrow:0;
                const gaze=pose?.gaze??0, turn=pose?cos(gaze)*(1-sorrow):.7;
                const blink=pose&&t<3?0:easeLocal((sin(t*3.23)-.97)/.03)*(1-.9*joy);
                // Силуэт хохолка и радужка отличают троих даже без аксессуаров.
                const plumage=grad(-19,34,'#567db1','#243c6a','#101c38','#284875');
                const crest=pose?.tipsy?'Q3 -18 8 -15':pose?'Q-6 -19 -10 -20Q-2 -22 3 -17Q6 -21 11 -20L7 -15':
                    type===0?'Q-8 -22 -14 -21Q-4 -26 3 -18Q8 -20 11 -18L7 -15':
                    type===1?'Q-6 -20 -4 -24L0 -20Q1 -24 6 -26L5 -19Q9 -22 12 -21L7 -15':
                    'C-13 -23 5 -28 6 -20Q6 -17 2 -18Q5 -21 0 -21Q-3 -18 7 -15';
                shape('M-16 5C-21 -10 -10 -18 -3 -16'+crest+'C21 -10 23 10 8 14Q-9 20 -16 5Z',plumage,ink,1.45);
                shape('M-14 -6Q-12 -13 -4 -14Q-11 -10 -14 -6','#88b3dc');
                if(pose?.tipsy){
                    // Project one continuous ridge from the facial notch back over the crown.
                    at(1.7*turn,-5,turn>0?-1:1,0,()=>{
                        const d=Math.abs(turn);
                        ctx.beginPath();
                        ctx.moveTo(0,0);
                        // At zero yaw both sides meet in the same symmetric silhouette.
                        ctx.bezierCurveTo(-4,-5,-5,-11,-4+d,-19);
                        ctx.lineTo(-2+d,-16);
                        ctx.lineTo(-2+6*d,-22);
                        ctx.lineTo(-1+5*d,-19);
                        ctx.lineTo(9*d,-24);
                        ctx.lineTo(1+7*d,-19);
                        ctx.lineTo(2+12*d,-22+d);
                        ctx.lineTo(2+10*d,-16);
                        ctx.lineTo(4+14*d,-19+2*d);
                        ctx.bezierCurveTo(5+11*d,-11,4+4*d,-5,0,0);
                        paint(grad(-24,24,'#ff7789','#ff2857','#da094c','#690839'),ink,1.15);
                        ctx.beginPath();
                        ctx.moveTo(0,-2);ctx.quadraticCurveTo(-3,-8,-3+d,-15);
                        ctx.lineTo(3*d,-10);ctx.lineTo(3+8*d,-15);ctx.closePath();
                        paint('#ad063d');
                        ctx.beginPath();ctx.moveTo(-1+5*d,-17);ctx.lineTo(9*d,-21);
                        ctx.lineTo(1+5*d,-17);ctx.lineTo(3*d,-12);
                        paint('#ff8793');
                    },1);
                }else shape(pose?'M-6 -19Q-1 -19 1 -16Z':type===0?'M-9 -21Q-3 -22 0 -17Z':
                    type===1?'M1 -17Q1 -21 4 -23Z':'M-4 -18Q-5 -23 1 -23Q-3 -22 -4 -18','#88b3dc');
                const iris=type===0?'#149aff':type===1?'#1bd778':'#ff9820';
                at(1.7*turn,0,1,0,()=>{
                    shape('M0 -5C-4 -14 -14 -8 -14 2Q-13 13 0 14Q14 13 14 2C14 -8 4 -14 0 -5Z',
                        grad(-9,23,'#c7e4ff','#fff','#f8fbff','#b5d6f1'));
                    for(const s of [-1,1]){
                        oval(s*10,5,2.95,1.35+.4*joy,'#f9938d',null,0,-s*.2);
                        if(pose?.tipsy)oval(s*10,5,4,2.4,'#ef6466bb');
                        const eyeHeight=pose?.tipsy?(.55+.15*sin(t*4+s))*(1-.91*blink):1-.91*blink-.11*anger;
                        at(s*6.28+.89*turn,.65+(pose?sin(gaze):0)+sorrow,1,0,()=>{
                            oval(0,0,pose?3.8:4.35,pose?4.7:5,pose?grad(-4,9,'#070d26','#11224c','#4488b9'):grad(-5,10,'#23345a',iris,iris),ink,.85);
                            oval(0,-.55,pose?3:2.15,pose?3.55:2.72,'#080d20');
                            if(blink<.6){
                                oval(-1.1,-1.9,1.43,1.56,'#fff');
                                oval(1.45,1.18,.79,.79,'#c8f7ff');
                            }
                        },eyeHeight);
                        if(pose && !pose.tipsy){
                            // Сердитый излом брови мягко расправляется при попадании.
                            at(s*6.75,-6.4+1.9*anger-.53*joy,s,s*(.42*sorrow-.54*anger),()=>{
                                shape('M-5 0Q-4 -3 1 -2L6 -1Q2 -.5 -2 1Q-5 2 -5 0Z',ink,'#a6cbeb',.66);
                            },1-.47*joy);
                        }
                    }
                    // Нижняя створка клюва движется вокруг основания, без отдельного рта.
                    at(0,5.6,1,0,()=>{
                        shape('M-4.8 0L0 1L4.8 0Q1 7 0 6Q-2 6 -4.8 0Z','#e47121','#582837',1.1);
                    },.62+.23*joy+.33*talk+.74*voice);
                    if(voice>.04)oval(0,7.5+voice,3.55,2.7*voice,'#511b35');
                    shape('M-5.6 5.6Q0 -.45 5.6 5.6Q3.5 7.3 0 8.55Q-3.5 7.3 -5.6 5.6Z',
                        grad(2,7,'#fff69c','#ffbe3c','#ff8326'),'#502736',1.05);
                    oval(-1.3,4.8,1.42,.65,'#fffad1',null,0,-.36);
                });
            });
        },size);
    }
    // Часы озера идут только в активном полёте. Рисование (в том числе
    // повторное во время паузы) не запускает бросок и не меняет исход.
    let lakeScene=null, lakeTime=0, lakeIndex=0;
    const releaseTime=5.5;
    function nextLakeScene(){
        const flight=topicFlight();
        if(flight.hazard?.key!=='north-1'||!flight.hazard.tours){
            // Preserve a paused flight's completed part and schedule future visits by tour.
            const plan=[], firstDrunk=FlightDice.draw('lake')<.5;
            for(let i=0;i<ROUND_GOAL;i++){
                const start=ROUND_ENDS[i],end=ROUND_ENDS[i+1];
                const twice=i>1 && FlightDice.draw('lake')<.22;
                const drunk=i<2 ? (i===0)===firstDrunk : FlightDice.draw('lake')<.38;
                for(let j=0;j<=(twice?1:0);j++){
                    const at=start+(j?8:2)+Math.floor(FlightDice.draw('lake')*(twice?3:end-start-6));
                    const tipsy=j?!drunk:drunk;
                    plan.push({at,tipsy,kind:tipsy||FlightDice.draw('lake')<.58?'snow':'ice',done:at<flight.question});
                }
            }
            flight.hazard={key:'north-1',tours:true,plan};
        }
        const point=flight.hazard.plan.find(p=>!p.done && p.at<=flight.question);
        const roll=FlightDice.draw('lake');
        const quiet=!point && roll>=.42 && roll<.54;
        const tipsy=point?.tipsy;
        const role=quiet?'quiet':tipsy?'tipsy':point?'bully':roll<.30?'seal':roll<.73?'empty':
            ['solo','pair','group'][Math.floor(FlightDice.draw('lake')*3)];
        const near=tipsy||role==='bully'||FlightDice.draw('lake')<.58;
        const kind=point?(tipsy?'bottle':point.kind):
            role==='seal'&&near&&needsHealing()&&FlightDice.draw('lake')<.55?(FlightDice.draw('lake')<.12?'gold':'fish'):null;
        const duet=role==='pair' && FlightDice.draw('lake')<.2;
        return {role,kind,point,near,duet,shape:(firstShelf+lakeIndex)%shelves.length,dir:-1, collision:role==='empty' && FlightDice.draw('lake')<.46,
            feint:FlightDice.draw('lake')<.32, wave:!near&&FlightDice.draw('lake')<.26};
    }
    // The music scheduler calls this ahead of playback. Use the same audio clock for both beaks.
    function sing(step,start,duration){
        const scene=lakeScene;
        const solo=scene?.role==='tipsy';
        if((!scene?.duet && !solo) || !gameActive || flightHeld || deathFreeze || tutorialSession || document.hidden ||
            lakeTime<(solo?2.8:3.6) || lakeTime>(solo&&scene.kind?4.7:8.2) || start<AudioFX.ctx.currentTime)return 0;
        if(solo)start+=.56*duration;
        const notes=scene.notes??=[];
        if(notes.length>=4 || (notes.length && start-notes[notes.length-1].start<duration*(solo?2:1.5)))return 0;
        if(!notes.length && step%2)return 0;
        const singer=solo?3:notes.length<2?1:2;
        notes.push({singer,start,length:duration*1.35});
        return singer;
    }
    function beak(scene,singer){
        if(!scene.notes || AudioFX.isMusicMuted || !AudioFX.musicVolume)return 0;
        for(const note of scene.notes){
            if(note.singer!==singer)continue;
            const p=(AudioFX.ctx.currentTime-note.start)/note.length;
            if(p>=0 && p<1)return Math.min(1,p*6,(1-p)*2.5);
        }
        return 0;
    }
    // Each shelf shares its front edge with the submerged face.
    const shelves=[
        ['M-69 -3L-50 -14L22 -17L66 -8','L42 -2L-32 0','L60 9L43 14L-35 15L-61 11','M-46 -7L-24 -13L19 -14L36 -11L-26 -6Z'],
        ['M-56 -5L-47 -13L-23 -17L36 -15L55 -6','L38 0L5 1L-39 -1','L51 13L37 18L8 20L-36 17L-52 12','M-44 -9L-22 -15L24 -13L44 -8L21 -6L-23 -5Z'],
        ['M-77 -1L-62 -11L-42 -12L-33 -18L14 -16L43 -13L73 -5','L43 -2L-12 0L-47 0','L64 8L42 11L-46 11L-68 10','M-61 -6L-38 -10L-31 -15L11 -14L-14 -7ZM21 -12L44 -10L57 -6L39 -5Z'],
        ['M-66 -5L-55 -13L-18 -16L34 -14L45 -21L61 -16L68 -4','L48 0L-18 2L-46 -1','L61 14L46 17L-17 19L-44 15L-56 13','M-46 -7L-29 -14L30 -12L21 -6L-9 -4ZM35 -11L46 -19L54 -16L43 -11Z'],
        ['M-71 -7L-60 -19L-42 -23L-27 -15L22 -13L57 -6','L29 0L-25 1L-56 -1','L49 10L29 14L-25 16L-51 13L-58 12','M-65 -9L-56 -18L-43 -21L-30 -14L-47 -13ZM-36 -8L-15 -13L27 -10L14 -6Z'],
        ['M-70 -4L-45 -15L-7 -16L10 -20L55 -14L75 -4','L47 0L25 1L-39 0','L70 9L47 13L25 15L-38 14L-60 11','M-50 -8L-41 -13L-15 -13L-6 -9ZM-1 -13L12 -18L51 -12L63 -7L26 -7Z']
    ].map(([back,edge,bottom,snow])=>{
        const right=back.slice(back.lastIndexOf('L')+1);
        const left=back.slice(1,back.indexOf('L'));
        const front=edge.split('L').slice(1),base=bottom.split('L').slice(1);
        const west='M'+left+'L'+front.at(-1)+'L'+base.at(-2)+'L'+base.at(-1)+'Z';
        const east='M'+right+'L'+front[0]+'L'+base[1]+'L'+base[0]+'Z';
        return {west,east,wall:back+bottom+'Z',top:back+edge+'Z',snow,rim:'M'+right+edge+'L'+back.slice(1,back.indexOf('L'))};
    });
    let firstShelf=0;
    function resetLake(){
        firstShelf=(firstShelf+1+Math.floor(Math.random()*(shelves.length-1)))%shelves.length;
        lakeTime=lakeIndex=0;
        lakeScene=null;
    }
    function floe(scene,t,index=lakeIndex,menu=false){
        const scale=Math.min(height/710,width/333,1);
        const depth=scene.near?.79:.28;
        const k=scale*(scene.role==='seal'||scene.role==='empty' ? .44+.36*depth : .30+.20*depth);
        // Keep the entire back edge in water, including at the tallest crest on narrow screens.
        const limit=menu?height:(hudBoundsCache?.bottom??height);
        const shore=399*northSceneUnit(limit)-northLift()+19*k;
        const y=shore+Math.max(0,limit-13*k-shore)*depth*.68+1.6*k*sin(2*t+index);
        const x=width/2-(width+172*k)*(t/12-.5);
        return {x,y,k,angle:.014*sin(t*2+index)};
    }
    function bullyPose(scene,t){
        const age=t-(scene.resultTime??t);
        const joy=scene.hit===true?easeLocal(age/.14)-easeLocal((age-1.6)/.65):0;
        const down=scene.hit===false?easeLocal(age/.38)-easeLocal((age-1.78)/.74):0;
        // Два прыжка, с коротким приседом перед отрывом и амортизацией посадки.
        const jump=u=>u>0&&u<1?4*u*(1-u):0;
        const cheer=joy*(jump((age-.15)/.48)+.72*jump((age-.82)/.43));
        const compress=joy*(jump(age/.15)+jump((age-.63)/.19)+.7*jump((age-1.25)/.17));
        const tipsy=scene.role==='tipsy';
        const scoop=tipsy?0:easeLocal((t-2.4)/.55)-easeLocal((t-3.54)/.62);
        const feint=scene.feint?easeLocal((t-4.39)/.26)-easeLocal((t-4.65)/.35):0;
        const load=easeLocal((t-3.68)/.7)-easeLocal((t-5.26)/.28);
        const throwArm=easeLocal((t-5.27)/.26)-easeLocal((t-5.55)/.52);
        const pack=scoop*sin(22*t), flap=joy*(.64+.24*sin(9*age)+1.2*cheer);
        const base=floe(scene,t);
        const sway=tipsy?.25*sin(t*3.6)+.09*sin(t*5.2):0;
        const aim=tipsy&&!scene.kind?0:1;
        // Глазами ведёт летящий значок. Победный взмах меняет ласту при каждом отскоке.
        const target=scene.struck??NorthShots.buboSnapshot().shot?.target;
        const follow=target&&t>=releaseTime?1-easeLocal((age-1.08)/.25):0;
        const wave=goalMotion.matches?0:follow*joy*sin(13*age);
        const focus=follow?target:owl;
        return {tipsy,gaze:Math.atan2(focus.y-base.y+47*base.k,focus.x-base.x),
            y:-8-12*cheer, lean:sway+.10*wave+aim*(.2*load-.17*feint-.27*throwArm)+.16*joy*sin(7*age)-.08*down,
            dy:11*scoop+7*down+4*compress, nod:-sway*.65+.24*down+.12*scoop+.12*load-.08*throwArm-.1*joy*sin(7*age),
            left:tipsy?1.14+.15*sin(t*4.3)+aim*(.87*load+.64*throwArm):.36-1.11*scoop+.15*pack+1.23*load+.87*feint+2.16*throwArm+flap-.38*down+.5*wave,
            right:.43-1.18*scoop-.15*pack+aim*.58*throwArm+sway+flap-.38*down-.5*wave,
            joy,down};
    }
    function sealFin(t){
        return .7+.45*sin((t-3.5)*7)-.5*easeLocal((t-4.95)/.28)
            +1.88*easeLocal((t-5.24)/.28)-1.4*easeLocal((t-5.58)/.44);
    }
    // Локальные центры предметов на ласте относительно льдины. Один и тот
    // же расчёт для рисунка до выпуска и первого кадра свободного полёта.
    function held(scene,t){
        if(scene.role==='seal'){
            const a=sealFin(t);
            return {x:-6-5*cos(a)-15*sin(a),y:-23-5*sin(a)+15*cos(a),
                angle:a-.85,scale:.91*easeLocal((t-3.58)/.3)};
        }
        const {y,lean,dy,left}=bullyPose(scene,t);
        const hx=-12-3*cos(left)-21*sin(left),hy=dy-27-3*sin(left)+21*cos(left);
        return {x:hx*cos(lean)-hy*sin(lean),y:y+hx*sin(lean)+hy*cos(lean),
            angle:scene.role==='tipsy'?lean+.25*sin(4*t):lean+left*.54,scale:scene.role==='tipsy'?.88:.85*easeLocal((t-2.85)/(scene.kind==='snow'?.87:.42))};
    }
    // Если замах придётся на ворота, чуть растягиваем подготовку до просвета.
    function releasePace(scene,speed){
        const {x}=floe(scene,releaseTime);
        const center=width/2+(x-width/2)/camZoom;
        const lead=(releaseTime-lakeTime)*60;
        for(const p of pipes){
            const dx=p.x+p.width/2-speed*lead-center;
            if(dx> -p.width/2-48 && dx<p.width/2+35){
                const wait=(dx+p.width/2+54)/speed;
                const prep=(5.24-lakeTime)*60;
                return prep/(prep+wait);
            }
        }
        return 1;
    }
    function lakeCue(g){
        const scene=lakeScene;
        if(!scene?.armed||scene.released||lakeTime>releaseTime)return;
        const {x,y,k}=floe(scene,lakeTime);
        NorthFrost.cue(g,scene.kind,width/2+(x-width/2)/camZoom,height/2+(y-height/2-67*k)/camZoom-15,
            (lakeTime-4.58)/(releaseTime-4.58));
    }
    function lakeResult(hit,target){
        if(!lakeScene)return;
        lakeScene.hit=hit;
        if(hit&&target)lakeScene.struck=target;
        lakeScene.resultTime=lakeTime;
    }
    // Жонглирование растянуто между выходом на льдину и нырком.
    // Для звука всплеска и для рисунка нужна одна и та же фаза.
    function sealPhase(t){
        return t<3.35?5.04+(t-3.35)*1.6:
            t<8.3?5.04+(t-3.35)*5.7/4.95:10.74+(t-8.3)*1.35;
    }
    function tickLake(dt,speed,transit=false){
        if(tutorialSession||route.current!==2)return;
        // Keep the throwing animation on its original clock; larger empty slabs drift slower.
        if(lakeScene&&!lakeScene.kind)dt*=lakeScene.role==='empty'?(lakeScene.near?.63:.81):.88;
        if(speed>0 && lakeScene?.kind && lakeTime>=4.5 && lakeTime<5.24){
            lakeScene.pace??=releasePace(lakeScene,speed);
            dt*=lakeScene.pace;
        }
        lakeTime+=dt/60;
        if(lakeTime>=12){
            lakeTime%=12;
            lakeIndex++;
            lakeScene=null;
        }
        if(transit&&!lakeScene)return;
        const scene=lakeScene??=nextLakeScene();
        if(scene.role==='seal'&&dt>0&&dt<30){
            const now=sealPhase(lakeTime),prev=sealPhase(lakeTime-dt/60);
            const dx=prev<3.6&&now>=3.6?-122:prev<11.56&&now>=11.56?106:0;
            if(dx){
                const {x,k}=floe(scene,lakeTime);
                if(x+k*dx>0&&x+k*dx<width)AudioFX.playLake('splash');
            }
        }
        // Если сова успела вылечиться, тюлень оставляет рыбку себе.
        if(scene.role==='seal' && scene.kind && scene.released===undefined && !needsHealing())scene.kind=null;
        if(!scene.kind)scene.beat=AudioFX.flightBeat()??lakeTime*1.82;
        if(transit){
            if(scene.kind&&lakeTime>=releaseTime)scene.released??=false;
            return;
        }
        if(scene.kind&&scene.point&&lakeTime>=3.9&&lakeTime<releaseTime){
            const {x,y,k}=floe(scene,lakeTime);
            // Во время объяснения льдина не должна закрывать лапу и снежок.
            const center=width/2+(x-width/2)/camZoom;
            if(!pipes.some(p=>Math.abs(center-p.x-p.width/2)<p.width/2+27))
                warnHazard('penguin',scene,x,y-50*k);
            if(lakeTime>=4.58&&!scene.armed&&!shazamBusy()){
                scene.armed=true;
                AudioFX.playFrost('ready');
            }
        }
        if(!scene.kind||lakeTime<releaseTime||scene.released!==undefined)return;
        const {x,y,k,angle}=floe(scene,releaseTime),h=held(scene,releaseTime);
        scene.released=NorthShots.launch({kind:scene.kind,speed,x:x+k*(h.x*cos(angle)-h.y*sin(angle)),
            y:y+k*(h.y*cos(angle)+h.x*sin(angle)),angle:angle+h.angle,scale:k*h.scale,
            onResult:lakeResult});
        if(scene.released && scene.point){
            scene.point.done=true;
            StorageManager.save();
        }
    }
    function lake(){
        if(tutorialSession||route.current!==2)return;
        // В меню озеро продолжает жить отдельно от остановленной попытки.
        const menu=drawScene.__wasMenu;
        if(!menu&&!lakeScene)return;
        const index=menu?Math.floor(routeClock/17):lakeIndex;
        const scene=menu?{role:['pair','quiet','seal','empty','quiet','solo','seal','quiet'][index%8],
            dir:-1,near:index%3===0,shape:index%shelves.length,wave:index%5===4}:lakeScene;
        if(scene.role==='quiet')return;
        const t=menu?(routeClock%17)*12/17:lakeTime,visit=scene.shape;
        let {x,y,k,angle}=floe(scene,t,index,menu);
        if(scene.role==='empty' && (menu||scene.collision)){
            // A small faster floe catches the large one, then loses speed without reversing.
            const small=k*.49,other=(visit+1)%shelves.length;
            const radii=[[69,66],[56,55],[77,73],[66,68],[71,57],[70,75]];
            const contact=4.25+.39*(index%5),delta=t-contact;
            const v=(width+172*k)/12,impact=Math.max(0,delta);
            const reach=radii[visit][1]*k+radii[other][0]*small;
            const sx=x+reach+v*(delta<0?-.63:-.21)*delta;
            x-=impact*v*.34;
            const rock=sin(impact*7)*Math.exp(-impact*2.7);
            angle+=.035*rock;
            at(sx,y+1.4*sin(delta*2)+2*rock,small,-angle*1.6,()=>{
                const shelf=shelves[other];
                oval(0,6,78,12,'#13345991','#91d8ff66',1.5);
                ctx.scale(1,.59);
                shape(shelf.wall,grad(-4,22,'#95d4f4','#599fd3','#204f89'),'#438ebe');
                shape(shelf.top,'#bde6fa');shape(shelf.snow,'#eefaff');
            });
        }
        at(x,y,k,0,()=>{
            for(let i=0;i<3;i++)oval(0,1+i*.7,67+i*10+sin(2*t+i)*3,5+i*2.6,null,'#8bdafa48',.95);
            at(0,0,1,angle,()=>{
                ctx.save();
                ctx.translate(0,-2.8);
                ctx.scale(1,.59);
                const ice=grad(-4,22,'#95d4f4','#599fd3','#204f89');
                const shelf=shelves[visit];
                shape(shelf.wall,ice,'#438ebe');
                ctx.clip(paths.get(shelf.wall));
                shape(shelf.west,'#143e755e');
                shape(shelf.east,'#a6efff55');
                shape(shelf.top,'#d4f5ff');
                shape(shelf.snow,'#fff');
                shape(shelf.rim,null,'#b9ecff',1.2);
                ctx.restore();
                if(scene.role==='seal'){
                    seal(t,sealPhase(t),scene,index);
                }else if(scene.role==='tipsy'){
                    penguin(0,1,1,t,0,false,bullyPose(scene,t),2,0,beak(scene,3));
                    if(!scene.released){
                        const h=held(scene,t);
                        NorthShots.draw(ctx,'bottle',h.x,h.y,h.angle,h.scale);
                    }
                }else if(scene.role==='bully'){
                    penguin(0,1,1,t,null,false,bullyPose(scene,t));
                }else if(scene.role!=='empty'){
                    const beat=scene.beat??t*1.82;
                    if(scene.role==='pair'){
                        const duet=scene.duet;
                        penguin(-26,1,1,t,beat,true,null,index%3,duet?1:0,beak(scene,1));
                        penguin(26,duet?1:.8,-1,t+.85,beat,true,null,(index+1)%3,duet?2:0,beak(scene,2));
                    }else if(scene.role==='group'){
                        // Ласты высокого пингвина проходят за головами соседей.
                        penguin(0,.92,1,t+1,beat,true,null,1);
                        penguin(-41,.73,1,t,beat,true);
                        penguin(41,.73,-1,t+.47,beat,true,null,2);
                    }else penguin(0,1,1,t,beat,false,null,index%3);
                }
                if(scene.role!=='tipsy'&&scene.kind&&!scene.released&&t<releaseTime+.25){
                    const h=held(scene,t);
                    if(t>releaseTime)h.scale*=1-easeLocal((t-releaseTime)/.25);
                    if(h.scale>.01)NorthShots.draw(ctx,scene.kind,h.x,h.y,h.angle,h.scale);
                }
            });
        },k);
    }
    function seal(t,phase,scene,index){
            const fish=!scene.kind&&!scene.wave, gold=fish&&index%7===2;
            if(phase<3.6)return;
            const enter=Math.min(1,(phase-3.6)/1.44);
            const land=sin(enter*PI),greet=scene.wave?easeLocal((phase-5.3)/.55)-easeLocal((phase-8.5)/.5):0;
            if(phase>12.85)return;
            const play=(phase-5.8)/1.24,arc=Math.max(0,Math.min(3,play))%1;
            const lift=fish?easeLocal((phase-5)/.65)-easeLocal((play-3.1)/.4):0;
            const bite=fish?easeLocal((play-2.78)/.19)-easeLocal((play-3.06)/.15):0;
            const dive=easeLocal((phase-10.74)/1.35),leap=sin(dive*PI);
            const settle=phase>5.04?Math.exp(-8*(phase-5.04))*sin(16*(phase-5.04)):0;
            const bounce=5*settle+(1-lift)*1.2*sin(t*3)+lift*(3*cos(arc*2*PI+.58)-1);
            const caught=scene.hit&&t-scene.resultTime<1.1;
            const edge='#25395f',clap=caught?.52*sin((t-scene.resultTime)*18):
                phase>9.9&&phase<10.7?sin((phase-9.9)*5*PI)*.5:0;
            oval(0,-7,42*(1-dive)**3*enter,4,'#38587959');
            ctx.save();ctx.beginPath();ctx.rect(-193,-170,386,175);ctx.clip();
            at(-3+124*dive-125*(1-easeLocal(enter)),-10+96*dive**3-34*leap+63*(1-enter)**4-37*land,1,1.27*dive-.55*land*cos(enter*PI),()=>{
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
                const finAngle=u=>scene.kind?sealFin(t):!fish?-.28+greet*(2.45+.4*sin(t*9)):.83+.09*sin(u*3)-.32*easeLocal((u-4.28)/.36)
                    +1.24*easeLocal((u-4.64)/.30)-2.03*easeLocal((u-4.94)/.65);
                const success=caught?Math.sin(Math.PI*(t-scene.resultTime)/1.1):0;
                const tilt=.07*sin(t*3)+(goalMotion.matches?0:success*.18*cos(9*(t-scene.resultTime)));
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
                    // Вдали тюлень меняет высоту и сторону подброса, возвращая рыбку точно на нос.
                    const flourish=index%3;
                    const h=4*arc*(1-arc)*(play>2?47:flourish===1?29:flourish===2?43:38);
                    const noseX=1-2*turn+(flourish-1)*h*.2*sin(play*PI),noseY=-3-h+11*swallow-7*lift;
                    const x=13+noseX*cos(tilt)-noseY*sin(tilt);
                    const y=-32+bounce+noseY*cos(tilt)+noseX*sin(tilt);
                    const palm=Math.min(phase,4.94);
                    const hand=finAngle(palm);
                    const fromX=-3-5*cos(hand)-14*sin(hand),fromY=-17-5*sin(hand)+14*cos(hand);
                    const fx=fromX+(x-fromX)*launch;
                    const fy=fromY+(y-fromY)*launch-4*launch*(1-launch)*47;
                    const roll=launch*2*PI+arc*2*PI+turn*PI/2+tilt*launch;
                    at(fx,fy,1-swallow,roll,()=>{
                        ctx.scale(-1,1);
                        NorthShots.draw(ctx,gold?'gold':'fish',2,0,0,.81);
                    });
                }
            });
            ctx.restore();
            const splash=(phase-3.6)/.88;
            if(splash<1){
                ctx.save();ctx.globalAlpha*=1-splash;
                oval(-122,5,11+30*splash,3+5*splash,null,'#bdfaff',1.5);
                for(let i=0;i<8;i++)oval(-122+sin(i*7)*35*splash,4-(16+i*3)*4*splash*(1-splash),2,3,'#bdfaff');
                ctx.restore();
            }
            const r=(phase-11.56)/1.28;
            if(r>0&&r<1){
                ctx.globalAlpha*=1-r;
                oval(106,5,12+45*r,3+5*r,null,'#bdfaff',1.5);
                for(let i=0;i<12;i++)oval(106+sin(i*7)*42*r,4-(20+i*2)*4*r*(1-r),2,3,'#bdfaff');
            }
    }
    function easeLocal(v){v=Math.min(1,Math.max(0,v));return v*v*(3-2*v)}
    return {
        buboSnapshot(){return route.current===2?{lakeTime,lakeIndex,firstShelf,lakeScene}:null},
        buboRestore(data){
            if(route.current!==2||!data)return;
            ({lakeTime,lakeIndex,firstShelf,lakeScene}=data);
            const {shot}=NorthShots.buboSnapshot();
            if(shot)shot.onResult=lakeResult;
        },
        get windingUp(){return !!(lakeScene?.armed&&!lakeScene.released&&lakeTime<releaseTime)},
        lakeCue,sing,sky,airliner,repair,scarab,jungleBug,lake,tickLake,resetLake,dock,branch,toucan,patrol,sand
    };
})();
