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
        {halo:'ac',base:'7e',glow:'#ee397c',rim:'#ff8287',air:'#ffb9ad',star:'#fff7e3',spark:'#ffda93',edge:'#7d2757'},
        {halo:'bf',base:'86',glow:'#ff244f',rim:'#ff7049',air:'#ffac91',star:'#fff5d3',spark:'#ffda77',edge:'#842549'}
    ];
    // Сохраняем профиль блика на металле шахты, прогревая его к Блицу.
    const stemStops=[0,.025,.10,.31,.58,.76,.815,.9,.975,1];
    const stems=[
        ['#55377b','#30184c','#25103d','#36175a','#492378','#693e9a','#7756a7','#432367','#301747','#755496'],
        ['#823763','#4e173d','#34102a','#551547','#742063','#a44185','#bd639a','#6a224c','#46183a','#975270'],
        ['#a83a4f','#5b1733','#3d0e23','#681337','#92204c','#c6426a','#db6781','#7d1f42','#53152d','#b44f68'],
        ['#b73745','#67132a','#480c1c','#72132a','#a51a37','#db3b4c','#f2696a','#892038','#5e1427','#ca4a56']
    ].map(row=>row.map((ink,i)=>[stemStops[i],ink]));
    const mapLight=['','#5caaff','#23ecda','#bcfe61','#38edab','#ffb947'];
    function skyLight(g,t,p,q,map,level,tone){
        const final=level===2,h=215+254*p;
        const breath=.5+.5*sin(t*3.1),alpha=g.globalAlpha;
        g.save();
        // На первом подъёме у потока свой цвет карты. К Блицу он постепенно теплеет.
        g.globalAlpha=alpha*(.89+.11*breath);
        for(const side of [-1,1]){
            haze(g,side*40,-h*.397,final?77:62,h*.67,(level?tone.glow:mapLight[map])+(final?'9a':level>1?'85':level?'71':'52'),side*.13);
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
    function city(g,t,p,q,level,lightSource,index){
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
        const stem=grad(-44,0,44,0,stems[index]);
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

    // Парк будущего. Из световой щели над турбиной поднимается двухцветный поток.
    function park(g,t,p,q,level,tone){
        const alpha=g.globalAlpha,h=231+p*244;
        const pulse=.5+.5*sin(t*4);
        const pink='#ff84e9',ice='#80fdff';
        routeGates.drawParkLift(g);
        // Окно заменяет манометр между штатными габаритными огнями поршня.
        g.fillStyle=linear(g,-32,37,32,89,'#a8b8da','#42456d','#272840','#636083');
        g.beginPath();g.roundRect(-32,35.5,64,54,6);g.fill();
        g.strokeStyle='#16142c';g.lineWidth=1.8;g.stroke();
        g.fillStyle=linear(g,0,38,0,88,'#10112f','#201c46','#0b0e2b');
        g.beginPath();g.roundRect(-29.5,37.5,59,50,5.5);g.fill();
        g.strokeStyle='#191431';g.lineWidth=1.35;g.stroke();
        // Гнутые лопасти под тёмным стеклом. Неподвижный блик и
        // меняющийся в повороте цвет отделяют вращение от движения опоры.
        g.save();g.translate(0,62.5);g.scale(.94,.94);
        haze(g,0,0,33,36,'#514cf198');
        const blade=linear(g,0,-24,0,-4,'#c3a9ff','#6576d2','#473f93');
        const rotation=goalMotion.matches ? 0 : t*3.4+.68*p;
        g.save();g.rotate(rotation);
        for(let i=0;i<6;i++){
            const light=.5+.5*sin(rotation+i*tau/6);
            fillPath(g,parkVane,blade);
            g.globalAlpha=alpha*light*.49;fillPath(g,parkVane,ice);g.globalAlpha=alpha;
            stroke(g,parkVaneEdge,ice,1.35);
            g.rotate(tau/6);
        }
        g.restore();
        disk(g,0,0,6.6,'#161138');disk(g,0,0,4.7,'#4d83cb');
        disk(g,0,0,3.2,'#d7ffff');glow(g,0,0,14,'#5eeffd99');
        haze(g,-15,-21,23,13,'#6adbff37');
        haze(g,16,19,21,17,'#ff7ac83f');
        g.restore();

        // Свет из прорези турбины. Дорожки вертикальны, без контура
        // вокруг совы. На взлёте растёт только высота и скорость потока.
        const beam=linear(g,0,-h,0,-3,'#488ffa00','#77aaff30','#51cbff79','#77efffb9','#c9ffffeb');
        const strands=q>.4?9:5;
        g.fillStyle=beam;
        g.globalAlpha=alpha/strands;
        for(let i=0;i<strands;i++){
            const w=9+29*i/(strands-1);
            g.fillRect(-w,-h,2*w,h-3);
        }
        g.globalAlpha=alpha;
        haze(g,-21,-h*.31,33,h*.59,'#27ceff58');
        haze(g,22,-h*.29,34,h*.57,level?tone.rim+'5e':'#db7dff5e');
        haze(g,0,-36,47,85,'#73f9ff5b');
        // У нитей светлый верхний конец и короткий исчезающий след.
        for(let i=0;i<10+8*q;i++){
            const u=frac(rand(i+247)+t*(.68+.26*rand(i+324))+.71*p);
            const x=(rand(i+142)-.5)*67,y=-5-u*h;
            const len=12+rand(417+i)*28;
            const ink=i%4?ice:'#efbcff';
            g.globalAlpha=alpha*smooth(0,.1,u)*(1-u*u)*.85;
            g.fillStyle=linear(g,0,y,0,y+len,ink,ink+'72',ink+'00');
            g.fillRect(x-1,y,1.8,min(-y-3,len));
            g.fillStyle='#edffff';g.fillRect(x-1,y,1.8,2.4);
        }
        for(let i=0;i<18+24*q;i++){
            const u=frac(rand(i+100)+t*(.4+.36*rand(i+190))+.5*p);
            const x=(rand(i+490)-.5)*74,y=-6-h*u;
            const size=.7+rand(381+i)*2.1;
            g.globalAlpha=alpha*sin(u*PI)*(.76+.23*sin(6*t+i));
            g.fillStyle=i%3?ice:'#ffaff9';g.fillRect(x,y,size,size);
        }
        g.globalAlpha=alpha;
        g.fillStyle=linear(g,-44,0,44,0,ice,'#ceffff',pink);
        g.beginPath();g.roundRect(-44,-3,88,6,3);g.fill();
        g.fillStyle='#edffff';g.fillRect(-37,-2,74,2.5);
        haze(g,0,-3,59,15+6*pulse,'#82e9ffbb');
        haze(g,0,-3,39,6,'#efffffda');
        arrows(g,t,p,'#3a266d','#eaffff');
    }
    const parkVane=new Path2D('M-3 -5C-3 -14 2 -20 11 -21Q5 -25 -4 -23Q-11 -22 -11 -17Q-11 -9 -6 -3Z');
    const parkVaneEdge=new Path2D('M-3 -6C-3 -13 2 -20 10 -21');

    // Север. Волна полярного света поднимается вдоль сложенного полотна.
    const iceStar=new Path2D('M-5 0H5M-2.5 -4.33L2.5 4.33M-2.5 4.33L2.5 -4.33M-4 -1.35L-2.65 0L-4 1.35M4 -1.35L2.65 0L4 1.35');
    function north(g,t,p,q,level,tone){
        const alpha=g.globalAlpha,h=222+342*p;
        const quiet=goalMotion.matches;
        const dt=t*1.34+.5*p;
        northCrag(g,t,p,q,quiet);
        haze(g,0,-h*.5,71,h*.64,level?tone.glow+'5b':'#14c8c75b');
        // Занавесы сходятся к жерлу. Тонкие прожилки движутся вверх вместе с воздухом.
        for(let j=2;j>=0;j--){
            const edge=['#64ffcb','#59e5ff','#c4a0ff'][j],a=dt+j*.76;
            const n=20+floor(q*10);
            const body=new Path2D(),rim=new Path2D();
            function point(i,offset){
                const u=i/n,curve=sin(PI*u);
                const x=(17+j*4)*sin(2.4*PI*u-a)*smooth(0,.35,u)+sin(11*u+dt)*3+(-21+j*19)*(.65+.35*u);
                const w=(16+21*curve)*(1+.4*cos(2.4*PI*u-a));
                return [x+offset*w,-h*u];
            }
            const side=j===0?1:-1;
            for(let i=0;i<=n;i++){
                const v=point(i,side*.5);body.lineTo(...v);rim.lineTo(...v);
            }
            for(let i=n;i>=0;i--)body.lineTo(...point(i,-side*.5));
            body.closePath();
            fillPath(g,body,linear(g,0,0,0,-h,edge+'74',edge+'65',edge+'4d',edge+'32',edge+'00'));
            stroke(g,rim,linear(g,0,0,0,-h,edge+'73',edge+'b8',edge+'79',edge+'00'),1.8);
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
        // Густой воздух у выходной щели и расходящиеся струйки над ней.
        haze(g,0,-24,42,87,'#65ffe07a');
        for(let i=0;i<6+6*q;i++){
            const u=frac(rand(620+i)+t*(.86+.44*rand(656+i))+.49*p);
            const x=(rand(734+i)-.5)*53;
            g.globalAlpha=alpha*(1-u)*smooth(0,.16,u)*.77;
            g.beginPath();
            for(let j=0;j<4;j++){
                const f=u+j*.05;
                g.lineTo(x*(1+f*.42)+sin(f*5+t*3+i)*8*f,-f*h*.68);
            }
            g.lineWidth=.85+rand(402+i)*.87;
            g.strokeStyle=i%2?'#bfffee':'#f3fcff';g.stroke();
        }
        for(let i=0;i<15+25*q;i++){
            const u=frac(rand(i*4)+(.35+.39*rand(i+332))*t+p*.42);
            const x=(rand(i*3+12)-.5)*(63+51*u)+sin(t*3+i+u*5)*6;
            const y=-u*h;
            g.globalAlpha=alpha*smooth(0,.1,u)*smooth(1,.74,u)*(.68+.31*sin(3*t+i));
            if(i%11===0){
                g.save();g.translate(x,y);g.rotate(i-.85*t);glow(g,0,0,12,'#66fdffac');
                stroke(g,iceStar,'#f2ffff',1.45);g.restore();
            }else if(i%5===1)star(g,x,y,2.8,'#d7faff');
            else disk(g,x,y,.6+1.18*rand(i+362),'#f1ffff');
        }
        g.globalAlpha=alpha;
        haze(g,0,-5,52,17,'#63ffecc9');
        haze(g,0,-1,36,5,'#eeffffe8');
        arrows(g,t,p,'#125976','#efffff');
    }

    // Ледяные пласты и лопасти остаются в местных координатах опоры.
    const northCut={
        pillar:new Path2D('M-42 9L-47 52L-42 84L-48 114L-43 165L-47 228L-42 268L-45 930H44L42 251L47 182L43 140L48 99L42 69L46 33L40 8L20 0L-26 0Z'),
        left:new Path2D('M-49 14L-22 60L-30 129L-43 167L-35 232L-49 302Z M-31 228L-12 139L-5 121L-20 240L-36 327L-43 657Z'),
        deep:new Path2D('M-47 75L-30 97L-32 157L-47 210L-37 147Z M-31 117L-11 71L-8 125L-17 153L-29 218Z M-6 164L19 128L6 189L-4 201L-18 280Z M7 189L34 168L21 226L4 268Z'),
        right:new Path2D('M42 35L47 75L40 164L22 244L23 186L31 135L27 98Z M30 116L6 89L17 159Z M45 204L39 286L31 417L26 273Z'),
        seam:new Path2D('M-45 166L-14 186L7 181L25 148L18 179L38 181L5 188L-5 210L-2 188L-15 191Z M-45 95L-25 79L-14 90L5 83L-19 107L-24 92L-39 102Z'),
        crest:new Path2D('M-44 4L-35 -1L-14 -4L32 -2L42 5L39 15L17 9L4 15L-15 9L-28 15L-41 19Z'),
        channel:new Path2D('M-32 1L-26 -2L-15 -3L13 -3L27 -2L32 1L25 4L9 5L-19 4Z'),
        frost:new Path2D('M-36 14L-28 4L-20 8L-26 13L-31 22Z M27 5L36 8L34 23L24 13Z M14 13L5 9L-8 12L4 6Z'),
        edge:new Path2D('M-29 3L-19 5L4 6L23 5L31 2'),
        rotor:new Path2D('M-3.5 -4L-5 -13L-3 -21L4 -28L12 -25L15 -20L11 -16L3 -11L2.5 -4Z'),
        dark:new Path2D('M-3.5 -4L-5 -13L-3 -21L4 -28L2 -16L-1 -12L2.5 -4Z'),
        face:new Path2D('M4 -28L12 -25L15 -20L6 -19L2 -16Z'),
        glint:new Path2D('M-3 -21L4 -28L12 -25M4 -28L2 -16'),
        gem:new Path2D('M0 -7L6 -3L6 3L0 7L-6 3L-6 -3Z')
    };
    const northPrism=[
        new Path2D('M0 0L-8 22L-10 46L-4 69L4 53L9 29L6 15Z'),
        new Path2D('M0 0L-8 22L-10 46L-4 69L-2 24Z'),
        new Path2D('M0 0L6 15L9 29L4 53L3 22Z'),
        new Path2D('M0 0L-2 24L3 22Z'),
        new Path2D('M0 0L6 15L9 29')
    ];
    function northCrag(g,t,p,q,quiet){
        const c=northCut;
        fillPath(g,c.pillar,linear(g,-44,0,45,0,'#2c4886','#3c63ae','#4698c1','#3677aa','#6adce0'));
        stroke(g,c.pillar,'#184570',1.45);
        g.save();g.clip(c.pillar);
        fillPath(g,c.left,linear(g,0,32,0,268,'#7cdef3','#315d9c','#152859'));
        fillPath(g,c.deep,'#1c367f88');
        fillPath(g,c.right,linear(g,0,42,0,260,'#c7ffffbe','#76cadbbb','#32629d89'));
        fillPath(g,c.seam,linear(g,-42,0,44,0,'#88ddff0f','#c6fffe5d','#dbfffd17'));
        g.fillStyle=linear(g,0,76,0,295,'#16356a00','#152d5f55','#112752c4');
        g.fillRect(-50,76,100,860);
        g.restore();
        // Лунные грани на правой стороне, холодная тень слева.
        const prism=(x,y,w,h,tilt)=>{
            g.save();g.translate(x,y);g.transform(w/20,0,tilt/69,h/69,0,0);
            fillPath(g,northPrism[0],linear(g,0,0,0,69,'#d7fffc','#5ecfe6','#3166a45e'));
            fillPath(g,northPrism[1],linear(g,0,0,0,69,'#78caea','#3465a9','#253a7968'));
            fillPath(g,northPrism[2],linear(g,0,0,0,50,'#ffffff','#67daf3','#239bc85a'));
            fillPath(g,northPrism[3],'#deffff8c');
            stroke(g,northPrism[4],'#deffffc5',1.04);
            g.restore();
        };
        fillPath(g,c.crest,linear(g,0,-1,0,18,'#ecffff','#74e6eb','#337ba4'));
        prism(-42,-13,19,72,5);
        prism(37,-19,23,76,2);
        prism(-36,82,22,101,4);
        prism(29,63,29,92,-2);
        prism(1,85,38,86,-7);
        prism(42,72,15,66,-2);
        fillPath(g,c.frost,'#c1ffff74');
        fillPath(g,c.channel,linear(g,0,-3,0,6,'#133b69','#1e83a5','#89feff'));
        oval(g,0,.7,28,2.1,'#c7ffff');
        stroke(g,c.edge,'#edffffbd',.94);
        // Вращение в выемке ледяного массива. Блик привязан к свету, а не к лопасти.
        g.save();g.translate(0,49);
        disk(g,0,0,37,linear(g,-23,-33,22,36,'#2a5289','#498ebc','#adf9fa','#3f98c1'));
        disk(g,0,0,34.4,linear(g,-17,-30,20,30,'#1a3964','#1d5986','#68ccea'));
        disk(g,0,0,32,gradient(g.createRadialGradient(0,0,3,0,0,32),['#315d8a','#173960','#0b1c42']));
        const turn=quiet?.38:t*3.86+p*.64;
        const alpha=g.globalAlpha;
        const blue=linear(g,0,-5,0,-28,'#224689','#3183be','#9cdff6');
        const cold=linear(g,0,-5,0,-27,'#3975b7','#6ddbfb','#a5f2fb');
        g.save();g.rotate(turn);
        for(let i=0;i<5;i++){
            const light=cos(turn+i*tau/5-.48);
            fillPath(g,c.rotor,cold);
            stroke(g,c.rotor,'#112d59',1);
            fillPath(g,c.dark,blue);
            fillPath(g,c.face,'#c8ffff');
            g.globalAlpha=alpha*smooth(-.3,.93,light);
            fillPath(g,c.rotor,'#ebffff4a');
            fillPath(g,c.face,'#fff0c4');
            g.globalAlpha=alpha;
            stroke(g,c.glint,'#f3ffffcf',.96);
            g.rotate(tau/5);
        }
        g.restore();
        disk(g,0,0,8,'#143565');
        fillPath(g,c.gem,linear(g,-3,-5,3,5,'#fffada','#93f6ff','#287db7'));
        g.beginPath();g.moveTo(-6,-3);g.lineTo(0,0);g.lineTo(0,7);g.lineTo(-6,3);g.fillStyle='#387fba';g.fill();
        g.beginPath();g.moveTo(-6,-3);g.lineTo(0,-7);g.lineTo(6,-3);g.lineTo(0,0);g.fillStyle='#f0ffff';g.fill();
        g.beginPath();g.arc(0,0,35.6,.24,1.83);
        g.strokeStyle=linear(g,-10,0,36,0,'#9bfcff15','#fff6cfab','#bafcff42');g.lineWidth=1.1;g.stroke();
        haze(g,0,-33,37,14,'#5bfff755');
        g.restore();
        if(q>.1&&!quiet){
            const pulse=.5+.5*cos(t*3.4);
            star(g,35,3,1.1+2.6*pulse,'#ffffe7');
            star(g,-37,83,1.1+2*(1-pulse),'#b2ffff');
        }
    }

    // Источник света сидит на настоящем лесном спиле. Годичные кольца,
    // грибы и мох рисуются вместе со стволом. Кэш общий с деревьями трассы.
    function forestSpring(g,t,p,q){
        const slow=goalMotion.matches,b=.5+.5*sin(t*3.1),flash=p*(2-p);
        const pulse=slow ? .36 : .23+.23*b;
        g.save();
        g.translate(0,4);g.scale(1.25,1.15);
        routeGates.drawForestSpring(g);
        g.rotate(-.085);
        g.scale(1,1.13);
        const alpha=g.globalAlpha;
        // Глубина дупла и тёплый обод спила остаются видны между импульсами.
        oval(g,0,-1,28,8.85,'#693428');
        oval(g,0,-1,26.8,8.23,'#ffe5a0');
        oval(g,0,-.96,26.3,7.53,linear(g,0,-8,0,6,'#241225','#402222','#77502b','#d99747'));
        oval(g,0,.2,24.5,6.27,linear(g,0,-6,0,6,'#192634','#18514c','#36ae67','#bcef68'));
        haze(g,0,1.5,27,6.1,'#eafe76');
        haze(g,0,1,18,3.8,'#ffffce');
        g.globalAlpha=alpha*(.36+.56*pulse+.26*flash);
        haze(g,0,-.5,48,18,'#8afb60');
        haze(g,0,0,34,8,'#f9ff8e');
        g.globalAlpha=alpha;
        // Солнечная трещина у передней кромки, в том же месте, что на коре.
        g.save();g.scale(1,1/1.13);g.rotate(.085);
        g.translate(1,-15);
        const flow=linear(g,-7,26,-8,70,'#fbff94','#ffe775','#dfb65570','#d8954200');
        stroke(g,sap,flow,1.27);
        g.restore();g.restore();
        g.save();
        g.globalAlpha*=.71+.28*flash;
        // Вертикальные блики берут начало внутри дупла.
        const h=65+135*flash;
        const beam=linear(g,0,6,0,-h,'#ecff899f','#b5ff6547','#8add610b','#85ff5000');
        g.beginPath();g.ellipse(0,4,34,7,-.078,0,Math.PI);
        g.bezierCurveTo(-31,-22,-48,-h*.8,-53,-h);g.lineTo(56,-h);g.bezierCurveTo(32,-h*.55,27,-19,34,2);g.fillStyle=beam;g.fill();
        for(let i=0;i<6+4*q;i++){
            const start=rand(i+491),u=frac(t*(.36+.52*rand(i+633))+start+.45*p);
            const sx=21*sin(2*PI*start+t*.79);
            const x=sx*(1+.45*u)+4*sin(t*3+i*8)*u;
            const y=4-u*(42+22*rand(i+101)+96*flash);
            const r=.7+rand(197+i)*.76;
            g.save();g.globalAlpha*=sin(u*PI)*.91;
            glow(g,x,y,5*r,'#fff64fc1');disk(g,x,y,r,'#fffaaf');
            g.restore();
        }
        g.restore();
    }
    const sap=new Path2D('M-6 26L-4 42L-11 53L-8 70');
    // Лес. Ближние жучки крупнее, дальние гаснут перед выходом на свет.
    const leaf=new Path2D('M0 0Q-8 -3 -12 -15Q-8 -14 -6 -15Q4 -12 0 0Z');
    const vein=new Path2D('M-9 -13Q-4 -9 0 0');
    function forest(g,t,p,q,level,tone){
        const alpha=g.globalAlpha,h=211+293*p;
        forestSpring(g,t,p,q);
        const ph=t*2.35+p*2;
        const fly=(u,j)=>{
            const a=tau*(u*1.52+j*.5)-ph;
            const x=(18+27*sin(PI*u))*sin(a)+5*sin(u*6+ph)*smooth(0,.29,u);
            return [x,3-h*u+cos(a)*(3+5*smooth(0,.18,u)),cos(a)];
        };
        haze(g,0,-h*.43,73,h*.64,level?tone.glow+'46':'#51da7646');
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
            const a=i/12*tau+ph*.58,x=28*cos(a),y=5*sin(a)+1-.08*x;
            glow(g,x,y,7,'#c7fd5477');disk(g,x,y,1.08+.39*sin(a),'#fff4ad');
        }
        arrows(g,t,p,'#314829','#fffacd');
    }

    // Джунгли. Каменная колонна отсылает к древним воротам на маршруте.
    const blockPath=new Path2D('M-45 0H45L50 5V34L45 39H-45L-50 34V5Z');
    const stoneShade=new Path2D('M-50 5L-45 0H45L50 5L44 5H-44V34H-50Z');
    const stoneEdge=new Path2D('M50 5H44V34H50Z');
    const stoneBase=new Path2D('M-50 34H50L45 39H-45Z');
    const crack=new Path2D('M-33 0L-26 8L-30 17L-23 23M-30 17L-39 17');
    function block(g,y,w,h,detail){
        g.save();g.translate(0,y);g.scale(w/100,h/39);
        const rock=linear(g,-50,0,50,0,'#1b3145','#335b5f','#396569','#5d897f','#698e79');
        fillPath(g,blockPath,rock);fillPath(g,stoneShade,'#a5e0bb3d');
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
    // В каменной розетке вращаются только вырезанные лопасти.
    // Алмаз и золотая оправа сохраняют положение знака на колонне.
    const jadeVane=new Path2D('M-3 -5Q-4 -14 6 -23L-3 -24L-10 -21L-13 -16L-10 -8L-5 -3Z');
    const jadeRidge=new Path2D('M-10 -20L-3 -23L4 -22L-2 -18L-10 -15Z');
    const jadeFace=new Path2D('M-3 -6L-7 -13L-3 -17L4 -22Q-3 -12 -3 -6Z');
    function jadeWheel(g,t,p){
        g.save();g.translate(0,49);
        const gold=linear(g,-21,-19,20,20,'#a16a38','#fff4b1','#c78d36','#ffe5a7');
        disk(g,0,0,31.9,'#0b202e');
        disk(g,0,0,30.2,gold);
        disk(g,0,0,28.2,linear(g,0,-24,0,28,'#0e1e2b','#17444a','#38967b'));
        disk(g,0,0,26.8,linear(g,0,-25,0,26,'#081622','#062c35','#10363c'));
        const spin=goalMotion.matches ? 0 : t*3.47+.92*p;
        const rock=linear(g,-13,-20,-2,-4,'#accba2','#61a68d','#337267','#1e4c50');
        for(let i=0;i<5;i++){
            const angle=spin+tau*i/5;
            g.save();g.rotate(angle);
            fillPath(g,jadeVane,rock);stroke(g,jadeVane,'#0b292f',1.25);
            fillPath(g,jadeRidge,'#dcf7b7');fillPath(g,jadeFace,'#a7f1be');
            g.globalAlpha*=.28*(.5+.5*cos(angle+.4));
            fillPath(g,jadeVane,'#c7ffb2');
            g.restore();
        }
        glow(g,0,0,27,'#20ffac5a');disk(g,0,0,9,'#133b39');
        g.scale(.56,.56);
        fillPath(g,shrine,gold);stroke(g,shrine,'#0b262c',2);
        fillPath(g,heart,linear(g,0,-11,0,12,'#ccff9f','#00dca3','#00544c'));stroke(g,heart,'#18352e',1.5);
        fillPath(g,heartGlint,'#edffdb9c');star(g,-2,-4,3.8,'#fdffe5');
        g.restore();
    }
    function jungle(g,t,p,q,level,tone){
        const alpha=g.globalAlpha,h=212+326*p;
        // Каменные швы без резких концов. Рельеф подсвечивается снизу вверх.
        for(let y=91,j=0;y<900;y+=61,j++){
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
        block(g,80,98,16,false);block(g,13,91,70,false);block(g,0,105,17,false);
        for(const x of [-36,36]){
            g.save();g.translate(x,29);g.scale(.49,.49);
            stroke(g,sigils[1],'#192633',6);stroke(g,sigils[1],'#e6c374',2.7);g.restore();
        }
        jadeWheel(g,t,p);
        for(let j=-2;j<=2;j++){
            g.save();g.translate(j*15,88);g.scale(.48,.48);
            stroke(g,sigils[0],'#17303a',5.6);stroke(g,sigils[0],'#e6c374',2.3);g.restore();
        }
        plumes(g,44,81,-.56,.91);plumes(g,-34,125,.73,1.04);
        haze(g,0,-h*.32,61,h*.70,level?tone.glow+'4f':'#17f6a24f');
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
    function desert(g,t,p,q,level,tone){
        const alpha=g.globalAlpha,h=217+343*p,ph=4.4*t+2.6*p;
        desertTemple(g,t,p);
        const axis=u=>sin(u*6.4+ph*.64)*9*u;
        const size=u=>18+18*u+11*sin(PI*u)+5*sin(u*8+ph*.42);
        // Вертикальные струи соединяют солнечную турбину с песчаной спиралью.
        haze(g,0,-23,38,86,level?tone.glow+'6b':'#ffb4386b');
        haze(g,0,-4,45,24,'#fff291af');
        for(let i=0;i<7;i++){
            const k=frac(.61*i+t*(.81+.045*i)+p*.33);
            const x=(i-3)*7.4,y=-k*66;
            g.globalAlpha=alpha*(1-k);
            g.fillStyle=linear(g,0,y,0,y-11-18*k,'#ffdd7600','#fff3b3','#fff9bd');
            g.fillRect(x,y-11-18*k,1.35,11+18*k);
        }
        g.globalAlpha=alpha;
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
            haze(g,23*cos(a),4*sin(a)-6,19,7.6,i%2?'#ffbf6a92':'#ffe49aa1',-.1);
        }
        arrows(g,t,p,'#82441c','#fff7cc');
    }
    // Крылатое солнце. Венец и золотые прожилки остаются на камне,
    // вращаются только шесть изогнутых лопастей внутри розетки.
    const desertSun={
        stem:new Path2D('M-34 74H34L47 312V900H-47V312Z'),
        shaft:new Path2D('M-13 91H13L16 312H-16Z'),
        ankh:new Path2D('M0 133C-22 116 22 116 0 133V150M-9 133H9'),
        carving:new Path2D('M-7 101H7M-7 106H7M-8 163H8M-8 168H8'),
        fissure:new Path2D('M-35 5L-38 10L-35 11L-38 16M28 105L22 111L25 115M-29 147L-24 154L-28 160'),
        cap:new Path2D('M-46 6H46V36L40 75L34 89H-34L-40 75L-46 36Z'),
        rim:new Path2D('M-49 1H49L53 5V13L49 17H-49L-53 13V5Z'),
        apron:new Path2D('M-46 14H46L42 20H-42Z'),
        plume:new Path2D('M26 40L30 28L46 21L44 43L36 65L27 68Z'),
        reed:new Path2D('M33 36L42 27Q41 44 34 56Z'),
        blade:new Path2D('M-4 -5C-3 -13 1 -21 8 -25Q15 -23 20 -16L18 -13Q7 -14 3 -5Z'),
        bevel:new Path2D('M-4 -5C-3 -13 1 -21 8 -25L10 -22Q3 -18 0 -7Z'),
        facet:new Path2D('M0 -7Q7 -17 18 -16L20 -16L18 -13Q7 -14 3 -5Z')
    };
    function desertTemple(g,t,p){
        const s=desertSun,ink='#2b1732';
        const rock=linear(g,-44,0,44,0,'#512942','#8b4346','#cc7850','#a9513d','#ea9956');
        const gold=linear(g,-45,0,45,0,'#bb5d28','#ffd478','#b46333','#f09d39','#fff6af');
        const blue=linear(g,-22,0,24,0,'#153047','#307377','#14324f');
        const shape=(path,paint,border=1.65)=>{
            fillPath(g,path,paint);
            if(border)stroke(g,path,ink,border);
        };
        // Длинное основание остаётся за нижним краем на всех размерах.
        shape(s.stem,rock,2.4);
        g.save();g.clip(s.stem);
        for(let y=105;y<350;y+=42){
            g.fillStyle='#55243d9e';g.fillRect(-48,y,96,1.8);
            g.fillStyle='#ffcb7c77';g.fillRect(-48,y+1.8,96,1.1);
        }
        for(const side of [-1,1]){
            g.save();g.scale(side,1);g.rotate(-.05);
            g.fillStyle='#55213980';g.fillRect(22,87,5,280);
            g.fillStyle='#ffcf8299';g.fillRect(26,87,1.6,280);
            g.restore();
        }
        shape(s.shaft,blue);
        stroke(g,s.shaft,'#f1ae5e',1.2);
        stroke(g,s.ankh,ink,5);stroke(g,s.ankh,'#ffd583',2.6);
        stroke(g,s.carving,'#ffb968',1.45);
        g.fillStyle=linear(g,0,92,0,266,'#23122c00','#2612334d','#1b0e2d9e');
        g.fillRect(-48,90,96,810);
        g.restore();
        shape(s.cap,rock,2.25);
        g.fillStyle=gold;g.fillRect(-36,83,72,5);
        g.fillStyle=ink;g.fillRect(-36,88,72,2);
        g.fillStyle='#ffd377';g.fillRect(-36,83,72,1.4);
        for(const side of [-1,1]){
            g.save();g.scale(side,1);
            shape(s.plume,gold);
            shape(s.reed,linear(g,34,32,34,57,'#87f0d7','#27868f','#12364e'),1.3);
            g.restore();
        }
        // Тёмная утопленная полость отделяет силуэт каждой лопасти от венца.
        g.save();g.translate(0,51);
        disk(g,0,1.6,35,ink);
        disk(g,0,0,34,linear(g,-25,19,24,-22,'#ac5327','#ffe697','#bf6228','#ffe094','#fff2ab'));
        disk(g,0,0,30.5,ink);
        disk(g,0,0,29,'#298995');
        disk(g,0,0,27.5,linear(g,0,-28,0,28,'#110e2a','#203855','#15364d'));
        const spin=goalMotion.matches ? 0 : 3.58*t+.73*p;
        // Свет падает сверху справа и скользит по вырезанным в песчанике граням.
        g.save();g.rotate(spin);
        for(let j=0;j<6;j++){
            const a=.81-spin-j*tau/6,dx=29*sin(a),dy=-29*cos(a);
            shape(s.blade,linear(g,-dx,-dy,dx,dy,'#a24a28','#fea233','#ffdc7e','#fff3b0'),1.3);
            fillPath(g,s.bevel,'#fff6b8bf');fillPath(g,s.facet,'#a14926c4');
            g.rotate(tau/6);
        }
        g.restore();
        disk(g,0,0,9.3,ink);disk(g,0,0,7.9,'#ffbf57');
        disk(g,0,0,6.35,linear(g,0,-5,0,7,'#fff4aa','#ffac30','#ee551f'));
        glow(g,0,0,14,'#ff9b2e84');oval(g,1,-2.5,3.8,1.8,'#fff6bd',.24);
        g.restore();
        // Ветер начинается у светящейся щели над каменным карнизом.
        shape(s.apron,gold);
        shape(s.rim,rock,2.1);
        g.fillStyle=gold;g.fillRect(-50,4,100,3);
        g.fillStyle='#ffdf98';g.fillRect(-48,2,96,1.7);
        g.fillStyle='#612c3c99';g.fillRect(-48,13,96,2);
        stroke(g,s.fissure,'#57273b94',1.15);
        for(let j=0;j<52;j++){
            const x=j<27?90*rand(420+j)-45:(j%2?1:-1)*(16+17*rand(420+j));
            const y=j<27?7+6*rand(490+j):92+89*rand(490+j);
            g.fillStyle=j%3?'#3e18396b':'#ffd6879c';g.fillRect(x,y,.76+1.91*rand(400+j),1.2);
        }
        g.fillStyle='#491d34';g.fillRect(-37,-1,74,4);
        g.fillStyle='#fff4ae';g.fillRect(-34,-1,68,2.8);
        haze(g,0,0,49,10,'#ffbb3dcc');
        star(g,43,4,3.3,'#fff3b7');
    }

    const gates=[city,park,north,forest,jungle,desert];
    function draw(g,t,x,y,power,city,quality=1){
        const q=typeof quality==='number' ? clamp(quality) : quality==='low' ? 0 : quality==='medium' ? .5 : 1;
        g.save();
        try{
            g.translate(x,y);g.lineCap='round';g.lineJoin='round';
            // В старых сохранениях 3 — Блиц. Для нового подъёма 4 оставляем
            // высоту и количество частиц между вторым входом и Блицем.
            const leg=typeof SkyFlight==='undefined'?1:SkyFlight.current()?.leg;
            const index=leg===3?3:leg===4?2:leg===2?1:0;
            const level=index===3?2:index===2?1.5:index;
            const tone=skyTones[index];
            const p=clamp(power||0);
            if(city&&gates[city])skyLight(g,t,p,q,city,level,tone);
            (gates[city]||gates[0])(g,t,p,q,level,tone,index);
        }finally{g.restore()}
    }
    return {draw};
})();
