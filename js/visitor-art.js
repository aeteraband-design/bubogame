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
    function glow(x,y,r,col){
        const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col+'00');
        oval(x,y,r,r,g);
    }
    function robot(x,y,k,c,look,dy,fly,tilt=0,d=null){
        const t=routeClock;
        at(x,y,k,tilt,()=>{
            const hull=grad(-15,31,'#ffb9bc','#fa4651','#9f132e','#4b1023');
            for(const s of [-1,1])at(0,0,s,0,()=>{
                if(fly){
                    const h=7+sin(t*39)*2;
                    oval(22,10,5,h,grad(3,14,'#ff183b','#ff143500'));
                    oval(22,7,2.4,h*.65,'#ff707c');
                    oval(22,-9,10,1.8,'#ff153e88');
                    oval(22,-9,9*cos(t*42)**2+1,1.3,'#ff8591');
                }
                box(14,-7,14,13,5,hull,ink,1.7);
                box(18,-3,8,7,2,'#521325');box(20,-2,4,3,1,c||'#702437');
                shape('M8 10L13 16H17',null,ink,3.8);
                shape('M8 10L13 16H17',null,'#e83449',1.8);
            },1);
            shape('M0 -12V-18',null,'#d33047',2.4);oval(0,-18,3,3,c||'#95132c',ink,1);
            box(-19,-14,38,28,12,hull,ink,1.8);
            box(-16,-10,32,19,9,'#200b17','#a62135',1);
            shape('M-12 -6Q-8 -10 6 -8',null,'#641c35',1.7);
            const aim=d?.phase==='aim', attack=aim||d?.phase==='shot'||d?.phase==='dash';
            const focus=aim?easeLocal(1-d.left/(d.ram?47:34)+.18):attack?1:0;
            const blink=1-.87*Math.max(0,1-Math.abs(t%3.17-2.7)/.095);
            for(const s of [-1,1]){
                const u=s*6.6+look*(2-focus),v=dy-.5;
                if(!c){
                    box(u-3.1,-1.2+sin(t*3)*.4,6.2,1.8,.85,'#a3273d');
                    continue;
                }
                glow(u,v,7+2*focus,'#ff0025');
                if(d?.target){
                    const r=3.5+.6*sin(t*20);
                    oval(u,v,r,r,null,'#ff4151',1.8);
                    oval(u,v,1.3,1.3,'#ff7180');
                }else if(attack){
                    const angle=d.ram?.59:.26;
                    at(u,v,1,-s*angle*focus,()=>{
                        const w=5+focus*(d.ram?5:4),h=8.8-focus*(d.ram?3.5:5.7);
                        box(-w/2,-h/2,w,h,1.4,'#ff203c');
                        box(-w/2+1,-h/2+.5,w-2,1.3,.6,'#ff9da3');
                    });
                }else{
                    const h=8.9*blink;
                    box(u-2.6,v-h/2,5.2,h,2.4,'#ff2b43');
                    if(h>4)box(u-1.6,v-h/2+.8,2.8,1.6,.8,'#ff9399');
                }
            }
            box(-5,10,10,2,1,c||'#811832');
        });
    }
    // Боковые двигатели совпадают с центрами болтов (±20, 50) у всех трёх башен.
    function dock(p,c,top,bottom){
        const d=p.dock;
        if(d.away)return;
        const y=d.upper?top-50:bottom+50;
        robot(c,y,20/22,d.on?CATEGORIES.drone.color:null,
            d.watch?Math.tanh((owl.x-c-p.x)/60):0, d.watch?Math.tanh((owl.y-y)/60)*2:0,false);
    }
    function patrol(d){
        const shot=d.phase==='shot',rush=d.phase==='dash',t=routeClock;
        const col=CATEGORIES.drone.color;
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
                oval(x+(d.x-x)*v+5*sin(v*15),y+(d.y-y)*v,2,2,'#ff485b');
            }
        }
        if(rush)at(d.x,d.y,1,Math.atan2(d.aim-d.fromY,owl.x-d.fromX),()=>{shape('M0 -10L-63 0L0 10Z','#ff173699')});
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
    // Под берегом — отдельный план с льдиной. Ласты и рыбка движутся относительно носа.
    function lake(){
        if(tutorialSession||route.current!==2)return;
        const t=routeClock,loop=t%24;
        const k=Math.min(height/710,width/333,1.4);
        const x=width+95*k-loop*(width+190*k)/24;
        if(x< -100*k||x>width+100*k)return;
        const y=height*.821+sin(2*t)*2,phase=t%12;
        at(x,y,k,0,()=>{
            for(let i=0;i<3;i++)oval(0,4+i*4,68+i*10+sin(2*t+i)*4,5+i*2,null,'#8bdafa55',1.2);
            at(0,0,1,.022*sin(t*2),()=>{
                shape('M-67 -4L-48 -14L29 -16L65 -8L59 3L43 8L-35 9L-61 5Z',grad(-16,25,'#f1ffff','#99dbff','#367abb'),'#438ebe');
                shape('M-67 -4L-48 -14L29 -16L65 -8L42 -2L-32 0Z','#d4f5ff');
                shape('M-60 -5L-43 -13L22 -14L36 -11L-26 -6Z','#fff');
                shape('M-35 0L-21 1L-30 8M23 -1L31 -1L26 7','#67adce');
            });
            // Плавный переход от хвоста к шее. Голова и обе ласты следуют за корпусом.
            const play=phase>1.3&&phase<5.8,arc=play?((phase-1.3)/1.5)%1:0;
            const leap=phase>7.5&&phase<8.6?sin((phase-7.5)*PI/1.1):0;
            const dive=easeLocal((phase-7.5)/1.1)-easeLocal((phase-10.4)/1.2);
            const bounce=play?-3*cos(arc*2*PI):1.2*sin(t*3);
            const edge='#25395f',clap=phase>6&&phase<7.5?sin(t*17)*.6:0;
            oval(0,-7,42*(1-dive),4,'#38587959');
            ctx.save();ctx.beginPath();ctx.rect(-148,-170,296,175);ctx.clip();
            at(-3+77*dive,-10+62*dive-27*leap,1,1.22*leap,()=>{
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
                at(-3,-13,1,-clap-.28,()=>{
                    shape('M-1 -3C-6 1 -10 14 -6 15C0 16 6 6 6 0',grad(0,14,'#adcde1','#7098c6'),edge,1.4);
                    shape('M-4 12L-1 7M-2 12L1 8',null,'#51759b',1);
                });
                at(13,-32+bounce,1,.07*sin(t*3),()=>{
                    shape('M-16 5C-21 -23 20 -24 17 2Q16 15 1 15Q-14 16 -16 5Z',grad(-16,31,'#eefbff','#bbd8ee','#82a4c7'),edge,1.5);
                    shape('M-11 -9Q-6 -15 3 -14',null,'#f9ffff',1.7);
                    for(let s of [-1,1]){
                        const blink=sin(t*4)>.96;
                        oval(7*s,-2,3.35,blink?.6:4,ink);
                        if(!blink)oval(7*s+1,-3.3,1.25,1.25,'#fff');
                        oval(11*s,3,3,1.7,'#e6a3ae');
                        oval(3*s,5,5,4,'#fff');
                        for(let i=0;i<3;i++){
                            ctx.beginPath();ctx.moveTo(s*5,4+i);ctx.lineTo(s*(18+i),2+i*4);paint(null,'#344360',.8);
                        }
                    }
                    shape('M-4 1Q0 -1 4 1Q2 5 0 5Q-3 4 -4 1',ink);
                    shape('M0 5Q0 9 4 7M0 5Q0 9 -4 7',null,ink,1);
                });
                if(play)at(13,-54+bounce-156*arc*(1-arc),1,arc*2*PI,()=>{
                    shape('M-8 0L-15 -6L-14 6ZM-4 -3L-2 -8L4 -4','#ff9156',ink,1);
                    oval(0,0,10,5,grad(-5,10,'#ffec87','#ff963c'),ink,1.2);
                    shape('M1 -4Q-2 1 1 4',null,'#fff3ad',1.5);
                    oval(5,-1,1.6,1.6,ink);
                });
            });
            ctx.restore();
            const r=(phase-8.32)/.72;
            if(r>0&&r<1)for(let i=0;i<12;i++){
                oval(76+sin(i*7)*35*r,-(20+i*2)*4*r*(1-r),2,3,'#bdfaff');
            }
        });
    }
    function easeLocal(v){v=Math.min(1,Math.max(0,v));return v*v*(3-2*v)}
    return {lake,dock,branch,toucan,patrol,sand};
})();
