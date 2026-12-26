// Входы в небо. Координата (x,y) — основание восходящего потока.
// Все частицы зависят только от времени. Генератор и состояние карты не затрагиваются.
window.SkyGates=(()=>{
    'use strict';
    const {sin,cos,min,max,PI,floor}=Math, tau=2*PI;
    const clamp=n=>min(1,max(0,n)), frac=n=>n-floor(n);
    const smooth=(a,b,n)=>{const u=clamp((n-a)/(b-a));return u*u*(3-2*u)};
    const noise=Float32Array.from({length:1100},(_,i)=>frac(sin(245.173*i+7.13)*8341.523));
    const rand=i=>noise[i];
    const spark=new Path2D('M0 -1.23Q.15 -.13 1 0Q.15 .14 0 1.23Q-.12 .16 -1 0Q-.1 -.15 0 -1.23');
    const arrow=new Path2D('M-10 0L0 -6.2L10 0');
    function gradient(fill,colors){
        for(let i=0;i<colors.length;i++)fill.addColorStop(i/(colors.length-1),colors[i]);
        return fill;
    }
    const linear=(g,a,b,c,d,...colors)=>gradient(g.createLinearGradient(a,b,c,d),colors);
    function oval(g,x,y,w,h,fill,angle=0){
        g.fillStyle=fill;g.beginPath();g.ellipse(x,y,w,h,angle,0,tau);g.fill();
    }
    function disk(g,x,y,r,fill){
        g.fillStyle=fill;g.beginPath();g.arc(x,y,r,0,tau);g.fill();
    }
    function fillPath(g,path,color){
        g.fillStyle=color;g.fill(path);
    }
    function stroke(g,path,color,width){
        g.lineWidth=width;g.strokeStyle=color;g.stroke(path);
    }
    function star(g,x,y,r,color){
        g.save();g.translate(x,y);g.scale(r,r);fillPath(g,spark,color);g.restore();
    }
    function glow(g,x,y,r,color){
        disk(g,x,y,r,gradient(g.createRadialGradient(x,y,0,x,y,r),[color,color.slice(0,7)+'00']));
    }
    function haze(g,x,y,w,h,color,angle=0){
        g.save();g.translate(x,y);if(angle)g.rotate(angle);g.scale(w,h);
        glow(g,0,0,1,color);
        g.restore();
    }
    function arrows(g,t,power,edge,face){
        if(power>=1)return;
        for(let j=0;j<2;j++){
            g.save();
            g.translate(0,-15-j*11+cos(t*6-j*1.35)*1.8);
            g.globalAlpha*=(1-power)*(.84+.16*cos(t*6-j*1.35));
            stroke(g,arrow,edge,5.25);
            stroke(g,arrow,face,3.15);
            g.restore();
        }
    }
    // Свет следующего участка виден ещё до взлёта. Цвет самого входа
    // на каждой карте сохраняется, меняется отражение неба вокруг него.
    const skyTones=[
        {halo:'80',base:'76',glow:'#8262ff',rim:'#ba9aff',air:'#ddd1ff',star:'#faf7ff',spark:'#f1cfff',edge:'#462983'},
        {halo:'99',base:'77',glow:'#d04eac',rim:'#ff94bc',air:'#ffc7cc',star:'#fff9f4',spark:'#ffdaaf',edge:'#762865'},
        {halo:'bf',base:'86',glow:'#ff244f',rim:'#ff7049',air:'#ffac91',star:'#fff5d3',spark:'#ffda77',edge:'#842549'}
    ];
    const mapLight=['','#5caaff','#23ecda','#bcfe61','#38edab','#ffb947'];
    function skyLight(g,t,p,q,map,level){
        const final=level===2,tone=skyTones[level],h=215+254*p;
        const breath=.5+.5*sin(t*3.1),alpha=g.globalAlpha;
        g.save();
        // Подсветка повторяет три оттенка облаков предстоящего участка.
        g.globalAlpha=alpha*(.89+.11*breath);
        for(const side of [-1,1]){
            haze(g,side*40,-h*.397,final?77:62,h*.67,tone.glow+(final?'9a':level?'71':'52'),side*.13);
        }
        haze(g,0,-19,94,64,mapLight[map]+'5c');
        // Выход частиц выше силуэта помогает прочесть высоту следующего подъёма.
        for(let i=0;i<5+level*3+4*q;i++){
            const u=frac(rand(i+286)+t*(.31+.46*rand(i+218))+.51*p);
            const x=(i%2?1:-1)*(26+rand(i+300)*26+18*u+4*sin(8*u+i)),y=-h*u;
            const size=1.6+rand(i+271)*2.1;
            g.globalAlpha=alpha*sin(u*PI)*(.73+.24*sin(t*4+i));
            const ink=i%3?tone.rim:mapLight[map];
            glow(g,x,y,3.8*size,ink+'bb');
            star(g,x,y,size,i%3?tone.star:mapLight[map]);
        }
        g.restore();
    }
    // Над крышами. Боковое окно вытяжной шахты и струи воздуха.
    function wind(g,t,k,q,level,c){
        const h=201+level*14+390*k,alpha=g.globalAlpha;
        g.save();
        haze(g,0,-h*.39,89+9*level,h*.66,c.glow+c.halo);
        haze(g,0,-h*.15,73,h*.49,c.rim+c.base);
        const air=g.createLinearGradient(0,-h,0,0);
        air.addColorStop(0,c.glow+'00');air.addColorStop(.52,c.glow+'52');
        air.addColorStop(.87,c.rim+'85');air.addColorStop(1,c.air+'ea');
        g.fillStyle=air;
        const count=q>.4?7:4;
        g.globalAlpha=alpha/count;
        for(let i=0;i<count;i++){
            const j=i/count,a=31+j*16,b=26+j*51,w=2*sin(t*3+j*5);
            g.beginPath();g.moveTo(-a,0);
            g.bezierCurveTo(-a+1,-h*.19,-a+w,-h*.59,-b,-h);
            g.lineTo(b,-h);g.bezierCurveTo(a+w,-h*.59,a-1,-h*.19,a,0);g.fill();
        }
        // Свет от щели рассеивается в воздухе, в середине остаётся вид на крыши.
        g.globalAlpha=alpha;
        haze(g,0,-3,66,33,c.rim+'e6');
        haze(g,0,-1,50,12,c.star+'c4');
        for(let j=0;j<11+q*10;j++){
            const u=frac(rand(j+991)+.81*t+.42*k),x=72*(rand(j+3)-.5);
            g.globalAlpha=alpha*(1-u)*smooth(0,.14,u);g.strokeStyle=j%3?c.air:c.star;
            g.lineWidth=.9+1.25*rand(j);g.beginPath();
            for(let n=0;n<4;n++){
                const v=u+.033*n;g.lineTo(x+sin(v*8+j+t*3)*6*v,-h*v);
            }
            g.stroke();
        }
        for(let i=0;i<20+23*q+level*4;i++){
            const u=frac(rand(i+153)+(.53+.7*rand(i+111))*t+k*.91);
            const x=(rand(i+373)-.5)*(76+u*52)+sin(9*u+i+t*4)*6,y=-u*h;
            g.globalAlpha=alpha*(1-u*u)*smooth(0,.08,u);
            if(i%6===0){glow(g,x,y,11,c.rim+'a9');star(g,x,y,2.4+rand(i)*2,c.star)}
            else disk(g,x,y,.6+rand(i)*1.24,i%4?c.air:c.spark);
        }
        g.restore();
    }
    const fanBlade=new Path2D('M-3 -4 Q-4 -9 -9 -16 C-14 -24 -8 -29.8 2 -29.8 Q10 -29.7 12 -25 Q13 -22 8 -18 Q2 -13 3 -5Z');
    const rimLight=new Path2D('M-9 -21 Q-10 -28 2 -28.4 Q6 -28.4 9.5 -26.4');
    const bladeRoot=new Path2D('M-2 -6 Q-2 -12 -6 -17');
    const topLight=new Path2D('M-33.8 -15V-23Q-33.8 -33.8 -23 -33.8H-9');
    const bottomLight=new Path2D('M12 33.9H23Q33.8 33.8 33.8 23V19');
    const roofLine=new Path2D('M-36 19H-26V25H-17V31H10V28H23V22H30V16H36V36H-36Z');
    const glassLight=new Path2D('M-12 -36H3L-36 29V4Z M9 -36H13L-31 36H-35Z');
    function city(g,t,p,q,level){
        const lightSource=skyTones[level];
        wind(g,t,p,q,level,lightSource);
        const grad=(x0,y0,x1,y1,stops)=>{
            const f=g.createLinearGradient(x0,y0,x1,y1);
            for(const [at,color] of stops)f.addColorStop(at,color);
            return f;
        };
        const box=(cx,cy,w,h,r,fill,edge,lw=1)=>{
            g.beginPath();g.roundRect(cx-w/2,cy-h/2,w,h,r);
            if(fill){g.fillStyle=fill;g.fill()}
            if(edge){g.lineWidth=lw;g.strokeStyle=edge;g.stroke()}
        };
        const disk=(cx,cy,r,fill)=>{
            g.beginPath();g.arc(cx,cy,r,0,tau);g.fillStyle=fill;g.fill();
        };
        const stroke=(path,color,width)=>{
            g.strokeStyle=color;g.lineWidth=width;g.stroke(path);
        };
        g.lineCap='round';g.lineJoin='round';
        // Гладкий крашеный металл. Мягкое отражение луны справа.
        const h=900;
        const stem=grad(-44,0,44,0,[
            [0,'#55377b'],[.025,'#30184c'],[.10,'#25103d'],[.31,'#36175a'],
            [.58,'#492378'],[.76,'#693e9a'],[.815,'#7756a7'],[.9,'#432367'],
            [.975,'#301747'],[1,'#755496']]);
        g.fillStyle=stem;g.fillRect(-44,9,88,h);
        for(let cy=127;cy<h+9;cy+=111){
            box(0,cy,88,1.3,0,'#180b318f');
            box(0,cy+1.15,87,.9,0,'#ebd7ff32');
        }
        box(0,22,88,15,0,grad(0,15,0,30,[[0,'#120624d9'],[1,'#12062400']]));
        // Боковое окно врезано заподлицо, без наружных креплений.
        const bezel=grad(-16,29,18,104,[[0,'#281538'],[.52,'#170f29'],[1,'#ac89d8']]);
        box(0,64,76,76,15,bezel);
        box(0,64,73,73,14,'#140c27');
        g.save();
        g.translate(0,64);
        g.beginPath();g.roundRect(-35,-35,70,70,12);g.clip();
        box(0,0,70,70,0,grad(0,-35,0,35,[[0,'#100d22'],[.66,'#292442'],[1,'#393256']]));
        disk(0,.6,32.8,'#9284ba49');
        disk(0,-.4,32.5,'#0c0a23');
        const well=g.createRadialGradient(0,0,0,0,0,31.7);
        well.addColorStop(0,'#453871');well.addColorStop(.79,'#151430');well.addColorStop(1,'#09071c');
        disk(0,0,31.7,well);
        // Лопасти под стеклом. Статичный свет даёт разные оттенки при вращении.
        g.save();g.rotate(4.3*t+.18*p);
        for(let j=0;j<5;j++){
            const angle=4.3*t+.18*p+j*tau/5;
            const c=Math.cos(angle),s=Math.sin(angle);
            const blade=grad(26*s,-26*c,-25*s,25*c,[
                [0,'#e1f4ff'],[.22,'#bbd2f2'],[.54,'#8890cb'],[.87,'#a9b5df'],[1,'#c7cfee']]);
            g.fillStyle=blade;g.fill(fanBlade);
            stroke(rimLight,'#f2faffc4',1.25);
            stroke(bladeRoot,'#39418196',1.6);
            g.rotate(tau/5);
        }
        g.restore();
        disk(0,.4,8.35,'#17132f');
        disk(0,0,6.6,grad(-2,-6,3,6,[[0,'#f1f3ff'],[.4,'#aaa9d9'],[1,'#514c7a']]));
        disk(0,0,4.2,grad(-2,-4,3,3,[[0,'#837fba'],[1,'#444065']]));
        // Дымчатое стекло отражает небо, края соседних крыш и тёплые окна.
        box(0,0,70,70,0,grad(-8,-35,11,35,[
            [0,'#5e8bc15c'],[.40,'#303a5c1a'],[.8,'#27154255'],[1,'#422a538a']]));
        g.fillStyle='#27183686';
        g.fill(roofLine);
        for(const [u,v] of [[-32,23],[-28,27],[-23,29],[26,26],[31,22],[31,29]])
            box(u,v,1.6,2.1,.3,'#ffdea776');
        const glint=grad(-30,-20,17,15,[[0,'#ddf5ff00'],[.5,'#d7f0ff2b'],[1,'#e3f1ff00']]);
        g.fillStyle=glint;
        g.fill(glassLight);
        // Отражение потока в стекле, лопасти остаются контрастными.
        haze(g,0,-37,49,31,lightSource.rim+'68');
        stroke(topLight,'#e1eaff86',1.1);
        stroke(bottomLight,'#eed9ff55',1);
        g.restore();
        // Лаконичный тёплый обод как у труб на городской карте.
        const cap=grad(-55,0,55,0,[
            [0,'#a24622'],[.06,'#773017'],[.26,'#b34c16'],[.54,'#e66c20'],
            [.75,'#ffad5c'],[.82,'#f5964f'],[.94,'#9b3b0d'],[1,'#b95527']]);
        box(0,10,110,16,5.7,cap,'#ffce9880',.85);
        box(0,4,103,1.5,.75,'#ffe5baa6');
        box(0,16.3,104,1.4,.7,'#6d29063d');
        box(0,1.8,92,4.5,2.25,'#281630');
        box(0,1.05,87,1.8,.9,lightSource.star);
        haze(g,0,1,67,10,lightSource.rim+'98');
        haze(g,0,1,46,3.4,'#ffffffcd');
        arrows(g,t,p,lightSource.edge,lightSource.star);
    }

    // Парк будущего. Разомкнутый контур и световые частицы над магнитным диском.
    const emitter=new Path2D('M-42 -3Q-47 -2 -39 7L-29 12Q0 21 29 12L39 7Q47 -2 42 -3Z');
    function park(g,t,p,q){
        const alpha=g.globalAlpha,h=194+p*229,cy=-h/2-2;
        const pulse=.5+.5*sin(t*4);
        const pink='#ff84e9',ice='#80fdff';
        haze(g,0,cy,81,.83*h,'#467cff76');
        oval(g,0,cy,48,.5*h,linear(g,-46,cy,46,cy,'#2478ae93','#1a1543be','#692b9ab2'));
        haze(g,0,-34,42,113,'#5dffff6b');
        // Мелкие квадраты движутся вверх по параллельным дорожкам.
        for(let i=0;i<18+28*q;i++){
            const u=frac(rand(i+100)+t*(.33+.36*rand(i+190))+.5*p);
            const x=(rand(i+490)-.5)*79*Math.sqrt(4*u*(1-u)),y=-h*u;
            const size=.7+rand(381+i)*2.1;
            g.globalAlpha=alpha*sin(u*PI)*(.64+.3*sin(6*t+i));
            g.fillStyle=i%3?ice:'#ffaff9';g.fillRect(x,y,size,size);
            if(!(i%5)){g.globalAlpha*=.39;g.fillRect(x,y+size,size*.6,9+.022*h)}
        }
        g.globalAlpha=alpha;
        const rim=linear(g,-48,cy,48,cy,ice,'#b3baff',pink);
        function arc(rx,ry,a,b,width,color){
            g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.ellipse(0,cy,rx,ry,0,a,b);g.stroke();
        }
        const radius=h*.5;
        arc(48,radius,0,tau,10,'#7cbaff20');
        arc(48,radius,0,tau,4,'#47a3f066');
        arc(48,radius,0,tau,1.7,rim);
        for(let j=0;j<4;j++){
            const a=t*1.03+j*PI/2,color=j%2?pink:ice;
            const b=a+1.10;
            arc(54,radius+6,a,b,4.7,'#171839da');
            arc(54,radius+6,a,b,2,color);
            arc(54,radius+6,b-.18,b,2.4,'#ffecff');
            const x=54*cos(b),y=cy+(radius+6)*sin(b);
            glow(g,x,y,10,color+'ba');disk(g,x,y,2.2,'#fff8ff');
            arc(43,radius-7,-b*1.5+j*PI/4,-b*1.5+j*PI/4+.68,1.1,color+'bd');
        }
        const mask=linear(g,0,0,0,18,'#8fd4ff','#3a2a82','#1c104c','#201747');
        fillPath(g,emitter,mask);stroke(g,emitter,'#100830',1.45);
        oval(g,0,-2,43.2,6,linear(g,-42,0,42,0,ice,'#efffff',pink));
        oval(g,0,-2,38,4,'#39275a');
        oval(g,0,-1.7,30,2.2,'#90edff');
        oval(g,0,12,16,1.25,ice);
        haze(g,0,-1.5,50,12+6*pulse,'#82e9ff9f');
        arrows(g,t,p,'#3a266d','#eaffff');
    }

    // Север. Волна полярного света поднимается вдоль сложенного полотна.
    const iceStar=new Path2D('M-5 0H5M-2.5 -4.33L2.5 4.33M-2.5 4.33L2.5 -4.33M-4 -1.35L-2.65 0L-4 1.35M4 -1.35L2.65 0L4 1.35');
    function north(g,t,p,q){
        const alpha=g.globalAlpha,h=221+335*p;
        const dt=t*1.34+.5*p;
        const colors=['#68ffbf','#51e4fc','#c4a0ff'];
        haze(g,0,-h*.5,71,h*.64,'#14c8c75b');
        // Слои вырастают из общего светлого основания. У каждого свой изгиб.
        for(let j=2;j>=0;j--){
            const edge=colors[j],a=dt+j*.76;
            const n=20+floor(q*10);
            const body=new Path2D(),rim=new Path2D();
            function point(i,offset){
                const u=i/n,curve=sin(PI*u);
                const x=(17+j*4)*sin(2.4*PI*u-a)+sin(11*u+dt)*3+(-21+j*19)*(.4+.6*u);
                const w=(13+23*curve)*(1+.4*cos(2.4*PI*u-a));
                return [x+offset*w,-h*u];
            }
            const side=j===0?1:-1;
            for(let i=0;i<=n;i++){
                const v=point(i,side*.5);body.lineTo(...v);rim.lineTo(...v);
            }
            for(let i=n;i>=0;i--)body.lineTo(...point(i,-side*.5));
            body.closePath();
            const shine=linear(g,0,0,0,-h,edge+'00',edge+'60',edge+'4d',edge+'32',edge+'00');
            fillPath(g,body,shine);
            stroke(g,rim,linear(g,0,0,0,-h,edge+'00',edge+'b8',edge+'79',edge+'00'),1.8);
            g.save();g.clip(body);
            const count=9+floor(13*q);
            for(let i=0;i<count;i++){
                const x=116*i/count-54;
                const phase=frac(rand(22*j+i)+.18*t),f=.24+.57*phase;
                g.globalAlpha=alpha*(.07+.085*sin(i+t)**2)*smooth(0,.14,phase)*smooth(1,.86,phase);
                g.fillStyle=linear(g,x,-h*f+50,x,-h*f-98,edge+'00','#ebffff',edge+'00');
                g.fillRect(x,-h*f-98,1+rand(30+i)*2,148);
            }
            g.restore();
        }
        // Снежная пыль подхватывается от нижнего края.
        for(let i=0;i<22+36*q;i++){
            const u=frac(rand(i*4)+(.21+.21*rand(i+332))*t+p*.42);
            const x=(rand(i*3+12)-.5)*(86+25*u)+sin(t*3+i+u*5)*6;
            const y=-u*h;
            g.globalAlpha=alpha*smooth(0,.1,u)*smooth(1,.74,u)*(.68+.31*sin(3*t+i));
            if(i%11===0){
                g.save();g.translate(x,y);g.rotate(i-.85*t);glow(g,0,0,12,'#66fdffac');
                stroke(g,iceStar,'#f2ffff',1.45);g.restore();
            }else if(i%5===1)star(g,x,y,2.8,'#d7faff');
            else disk(g,x,y,.6+1.18*rand(i+362),'#f1ffff');
        }
        g.globalAlpha=alpha;
        haze(g,0,-12,58,27,'#58feebb0');
        for(let j=0;j<3;j++){
            const angle=sin(t*1.3+j*2)*.22;
            haze(g,sin(dt+j)*6,-5+j*2,44-j*4,5+j*.7,['#b7ffe9','#83f7ff','#f4f9ff'][j]+'af',angle);
        }
        arrows(g,t,p,'#125976','#efffff');
    }

    // Лес. Ближние жучки крупнее, дальние гаснут перед выходом на свет.
    const leaf=new Path2D('M0 0Q-8 -3 -12 -15Q-8 -14 -6 -15Q4 -12 0 0Z');
    const vein=new Path2D('M-9 -13Q-4 -9 0 0');
    function forest(g,t,p,q){
        const alpha=g.globalAlpha,h=211+293*p;
        const ph=t*2.35+p*2;
        const fly=(u,j)=>{
            const a=tau*(u*1.52+j*.5)-ph;
            const x=(24+23*sin(PI*u))*sin(a)+6*sin(u*6+ph);
            return [x,-h*u+cos(a)*8,cos(a)];
        };
        haze(g,0,-h*.43,73,h*.64,'#51da7646');
        haze(g,0,-22,50,59,'#85ff414d');
        for(let j=0;j<2;j++){
            const light=j?'#e1fc6f':'#6dff9f';
            const trail=new Path2D();
            for(let i=0;i<=55;i++){
                const [x,y]=fly(i/55,j);trail.lineTo(x,y);
            }
            stroke(g,trail,linear(g,0,0,0,-h,light+'00',light+'1f',light+'16',light+'00'),7);
            stroke(g,trail,linear(g,0,0,0,-h,light+'00',light+'60',light+'45',light+'00'),1.2);
        }
        // Небольшие листочки позволяют читать подъём, даже когда рой повёрнут ребром.
        for(let j=0;j<4;j++){
            const u=frac(.25*j+t*.29+p*.6);
            const [x,y,z]=fly(u,j%2);
            g.save();
            g.translate(x+sin(j*3+t)*13,y);g.rotate(-t*3+j+.6*u);g.scale(.49+.24*z,.54);
            g.globalAlpha*=smooth(0,.15,u)*smooth(1,.7,u)*.85;
            fillPath(g,leaf,'#4ddd7a');stroke(g,vein,'#d9ff87',1.45);
            g.restore();
        }
        for(let i=0;i<47+31*q;i++){
            const flyBig=i%5===0;
            const rise=flyBig&&i<50?i/50+t*.355+sin(t*3+i)*.017:rand(i+946)+t*(.33+.14*rand(i+101));
            const u=frac(rise+.42*p);
            const [x0,y0,z]=fly(u,i%2);
            const a=flyBig?3:12;
            const x=x0+(rand(i+41)-.5)*a+sin(5*t+i)*2.5;
            const y=y0+(rand(i+17)-.5)*a;
            const flicker=.73+.27*sin(4.5*t+1.9*i);
            const gold=i%3!==0,tone=gold?'#ffcd24':'#8dff54';
            const r=(flyBig?2.45:.64+rand(i+923)*.89)*(.87+z*.22);
            g.globalAlpha=alpha*flicker*(.81+.19*z)*smooth(0,.1,u)*smooth(1,.84,u);
            if(flyBig){
                glow(g,x,y,r*6,tone+'9a');
                const a=.8+.36*sin(t*34+i);
                oval(g,x-r*.96,y-r*1.05,r*.57,1.31*r,'#fffddfbb',-a);
                oval(g,x+r*.96,y-r*1.05,r*.57,1.31*r,'#fffddfbb',a);
                disk(g,x,y-r*.94,r*.59,'#443712');
                disk(g,x,y,r*1.05,tone);
                disk(g,x-.09*r,y-.18*r,r*.68,'#fffde7');
            }else{
                if(i%3===0)glow(g,x,y,6,tone+'86');
                disk(g,x,y,r,gold?'#ffed86':'#bafd70');
            }
        }
        g.globalAlpha=alpha;
        // Кольцо мелких огоньков на месте начала спирали.
        for(let i=0;i<12;i++){
            const a=i/12*tau+ph*.58,x=34*cos(a),y=7*sin(a)-6;
            glow(g,x,y,7,'#c7fd5477');disk(g,x,y,1.08+.39*sin(a),'#fff4ad');
        }
        arrows(g,t,p,'#314829','#fffacd');
    }

    // Джунгли. Каменная колонна отсылает к древним воротам на маршруте.
    const blockPath=new Path2D('M-46 0H44L50 5V34L44 39H-45L-50 34V4Z');
    const stoneShade=new Path2D('M-50 4L-45 0H44L39 4L-42 6V34L-50 34Z');
    const stoneEdge=new Path2D('M50 5L44 0L35 6L41 34L44 39L50 34Z');
    const stoneBase=new Path2D('M-50 29L-20 33L38 32L50 28L50 34L44 39H-45L-50 34Z');
    const crack=new Path2D('M-33 0L-26 8L-30 17L-23 23M-30 17L-39 17');
    function block(g,y,w,h,detail){
        g.save();g.translate(0,y);g.scale(w/100,h/39);
        const rock=linear(g,-50,0,50,0,'#1b3145','#335b5f','#396569','#5d897f','#698e79');
        fillPath(g,blockPath,rock);fillPath(g,stoneShade,'#a5e0bb4f');
        fillPath(g,stoneEdge,'#cff59d41');fillPath(g,stoneBase,'#0b202a80');
        stroke(g,blockPath,'#0a1a2c',1.7);
        if(detail){
            for(const x of [-38,-30,29,37]){
                g.fillStyle='#192e37a1';g.fillRect(x,5,4,26);
                g.fillStyle='#b8ffa550';g.fillRect(x+4,5,1.4,26);
            }
            stroke(g,crack,'#152b38',1.25);
        }
        g.restore();
    }
    const flowerLeaf=new Path2D('M0 0Q-10 7 -6 15L-3 13L-5 17Q-1 20 1 25Q9 13 5 8L2 7L5 6Q4 2 0 0');
    const leafLight=new Path2D('M0 0Q4 13 1 25Q-1 14 0 0');
    function plumes(g,x,y,a,k){
        g.save();g.translate(x,y);g.rotate(a);g.scale(k,k);
        for(let i=0;i<5;i++){
            g.save();g.rotate(i*.51-1.02);
            const s=.68+.41*rand(i+37);
            g.scale(s,s);
            fillPath(g,flowerLeaf,linear(g,0,0,0,23,i%2?'#9dd44c':'#64dc9b','#13755a','#063647'));
            stroke(g,flowerLeaf,'#11293b',1.08);fillPath(g,leafLight,'#a9cb7694');
            g.restore();
        }
        g.restore();
    }
    const curls=new Path2D('M-33 0Q-50 35 -7 49C32 61 48 77 19 96Q2 109 -36 120');
    const sigils=[
        new Path2D('M0 -10L10 0L0 10L-10 0ZM0 -2V2'),
        new Path2D('M-9 5V-6H-1V0H-5M9 -5V6H1V0H5'),
        new Path2D('M-8 -7H8V-1L0 8L-8 -1ZM0 -6V1'),
        new Path2D('M-9 6V-6H-4V0H4V-6H9V6M0 0V7'),
        new Path2D('M-8 7L0 -6L8 7L0 3ZM-8 -6H-6M6 -6H8')
    ];
    const shrine=new Path2D('M-18 0L0 -19L18 0L0 19Z');
    const heart=new Path2D('M-11 0L0 -12L11 0L0 12Z');
    const heartGlint=new Path2D('M-10 0L0 -11L-3 1L0 11Z');
    function jungle(g,t,p,q){
        const alpha=g.globalAlpha,h=212+326*p;
        // Каменные швы без резких концов. Рельеф подсвечивается снизу вверх.
        for(let y=74,j=0;y<900;y+=61,j++){
            block(g,y,74,62,true);
            if(y>398)continue;
            g.save();g.translate(0,y+29);
            const lit=.5+.5*cos(j*.93+t*3.1);
            const glyph=sigils[(j+1)%5];
            stroke(g,glyph,'#14303b',6.6);
            stroke(g,glyph,'#a78441',3.3);
            g.globalAlpha*=clamp((lit-.27)*1.5+p*.64);
            glow(g,0,0,19,'#37ffc483');stroke(g,glyph,'#b3ffb3',2.4);
            g.restore();
        }
        for(let j=0;j<2;j++){
            g.save();g.translate(0,84+j*182);g.scale(j?1:-1,1);
            stroke(g,curls,'#0a182b',6);stroke(g,curls,'#13634d',4);stroke(g,curls,'#6ebc6d',1);
            plumes(g,25,87,-.57,.82);plumes(g,-26,39,1.04,.64);g.restore();
        }
        block(g,58,98,22,false);block(g,15,91,46,false);block(g,0,105,17,false);
        g.save();g.translate(0,38);
        const gold=linear(g,-18,0,18,0,'#8e5c25','#ffeaa4','#b68038');
        for(const x of [-29,29]){
            g.save();g.translate(x,0);g.scale(.75,.75);stroke(g,sigils[1],'#192633',6);stroke(g,sigils[1],gold,2.7);g.restore();
        }
        fillPath(g,shrine,gold);stroke(g,shrine,'#0b262c',2);
        fillPath(g,heart,linear(g,0,-11,0,12,'#ccff9f','#00dca3','#00544c'));stroke(g,heart,'#18352e',1.5);
        fillPath(g,heartGlint,'#edffdb9c');
        glow(g,0,0,25,'#4cf8865e');star(g,-2,-4,3.8,'#fdffe5');
        g.restore();
        for(let j=-2;j<=2;j++){
            g.save();g.translate(j*16.5,68);g.scale(.59,.59);
            stroke(g,sigils[0],'#17303a',5.6);stroke(g,sigils[0],'#e6c374',2.3);g.restore();
        }
        plumes(g,34,72,-.27,1.17);plumes(g,-39,14,.34,.82);plumes(g,-31,125,.73,1.04);
        haze(g,0,-h*.32,61,h*.70,'#17f6a24f');
        haze(g,0,-1,61,24,'#89ff9288');
        oval(g,0,1.5,43,2.4,'#7ffac3');
        oval(g,0,1,39,1.12,'#eaffb5');
        for(let j=0;j<8;j++){
            const u=frac(j/8+t*.21+.45*p);
            const x=(j%2?-1:1)*(32+6*sin(8*u+j+t));
            g.save();g.translate(x,-h*u);
            const s=.54+.25*sin(PI*u);g.scale(s,s);
            g.globalAlpha*=smooth(.06,.24,u)*smooth(1,.68,u)*(.73+.24*cos(j+4*t));
            glow(g,0,0,23,'#29f5a19c');
            stroke(g,sigils[j%5],'#0c4e51',4.2);stroke(g,sigils[j%5],j%3?'#bcffc1':'#fff097',2.3);
            g.restore();
        }
        for(let i=0;i<16+25*q;i++){
            const u=frac(rand(i+700)+(.37+.38*rand(i+220))*t+.6*p);
            const x=(rand(i+252)-.5)*68+sin(8*u+i+3*t)*6;
            g.globalAlpha=alpha*smooth(0,.18,u)*smooth(1,.56,u);
            if(i%6===0)star(g,x,-h*u,3.5,'#ffff94');
            else oval(g,x,-h*u,.65+rand(i+811),1+rand(i+102)*1.9,'#94ffe9');
        }
        g.globalAlpha=alpha;
        arrows(g,t,p,'#10564a','#f7ffcf');
    }

    // Пустыня. Светлая песчаная воронка со скользящими по спирали крупинками.
    function desert(g,t,p,q){
        const alpha=g.globalAlpha,h=217+343*p,ph=4.4*t+2.6*p;
        const axis=u=>sin(u*6.4+ph*.64)*(5+u*5);
        const size=u=>18+18*u+11*sin(PI*u)+5*sin(u*8+ph*.42);
        // Пыль у основания постепенно растворяется кверху.
        haze(g,0,-12,56,36,'#ffb03a69');
        // Мягкие слои с разными краями сохраняют воздушность и при разгоне.
        const dust=linear(g,0,0,0,-h,'#ffb13449','#ffca5948','#ffac3a30','#ffe09000');
        const layers=q>.4?9:5;
        g.globalAlpha=alpha/layers;
        g.fillStyle=dust;
        for(let j=0;j<layers;j++){
            const wide=.26+j/(layers-1)*1.12;
            g.beginPath();
            for(let i=0;i<=49;i++){
                const u=i<25?i/24:(49-i)/24;
                const drift=sin(14*u-.57*ph+j)*3.2;
                g.lineTo(axis(u)+(size(u)*wide+drift)*(i<25?1:-1),-u*h);
            }
            g.closePath();g.fill();
        }
        for(let i=0;i<9;i++){
            const u=frac(i/9+t*.28+p*.31);
            const x=axis(u),y=-h*u;
            const radius=size(u)+9;
            g.globalAlpha=alpha*smooth(0,.09,u)*smooth(1,.72,u);
            haze(g,x,y,radius*1.35,12+i%3*3,'#ffaf3d56',-.18);
            g.save();g.translate(x,y);g.rotate(-.16);
            const arc=i*2.85-ph;
            g.beginPath();g.ellipse(0,0,radius,6,0,arc,arc+3.99);
            g.strokeStyle=linear(g,-radius,0,radius,0,'#ffaf4712','#ffeeb386','#ffb54b52');
            g.lineWidth=i%3===0?2.45:1.55;g.stroke();
            g.restore();
        }
        for(let i=0;i<53+floor(83*q);i++){
            const u=frac(rand(i+80)+(.29+.29*rand(i+335))*t+.5*p);
            const a=tau*(-u*.6+rand(i+132))-.5*ph;
            const rx=size(u)*(.3+.94*rand(512+i));
            const x=axis(u)+rx*cos(a),y=-h*u+6*sin(a)-6*cos(a);
            const k=.58+.42*sin(a);
            g.globalAlpha=alpha*smooth(0,.13,u)*smooth(1,.78,u)*(.5+.5*k);
            if(i%14===0){
                glow(g,x,y,9,'#ffab39ad');star(g,x,y,1.9+1.5*k,'#fff6b0');
            }else{
                const r=(.54+rand(i+850)*1.47)*(.6+.4*k);
                oval(g,x,y,1.56*r,.76*r,i%3?'#ffc766':'#fff2c0',-.27);
            }
        }
        g.globalAlpha=alpha;
        for(let i=0;i<7;i++){
            const a=t*3+tau*i/7;
            haze(g,23*cos(a),6*sin(a)-6,19,7.6,i%2?'#ffbf6a92':'#ffe49aa1',-.1);
        }
        arrows(g,t,p,'#82441c','#fff7cc');
    }
    const gates=[city,park,north,forest,jungle,desert];
    function draw(g,t,x,y,power,city,quality=1){
        const q=typeof quality==='number' ? clamp(quality) : quality==='low' ? 0 : quality==='medium' ? .5 : 1;
        g.save();
        try{
            g.translate(x,y);g.lineCap='round';g.lineJoin='round';
            const level=typeof SkyFlight==='undefined'?0:(SkyFlight.current()?.leg||1)-1;
            const p=clamp(power||0);
            if(city&&gates[city])skyLight(g,t,p,q,city,level);
            (gates[city]||gates[0])(g,t,p,q,level);
        }finally{g.restore()}
    }
    return {draw};
})();
