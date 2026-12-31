// Панорамы для карты и полёта. Рисуем один раз, в игре прокручиваем готовый слой.
const cityPictures = new Map();
const NORTH_SKY=['#060F34','#102F53','#194366'];
const PORT_SKY = ['#141040','#622F75','#F47F6E'];
// Тени нужны только при ясном небе. В непогоду фон уже тонирует stormGrade.
const NIGHT_SHADE = {harbour:.17, north:.21, forest:.08, jungle:.32, desert:.13};
function shadeRouteBackground(g,index,w,h,cover) {
    const shade=NIGHT_SHADE[CITIES[index]?.id];
    if (!shade || cover>=1) return;
    g.save();
    g.globalAlpha=shade*(1-cover);
    g.fillStyle='#0a0626';
    g.fillRect(0,0,w,h);
    g.restore();
}
const PIER_TOP=192, NORTH_TOP=180;
// Общие центры светящихся окон и высота трубы для каждого силуэта.
const NORTH_HOMES=[[45,.78,1],[115,1,0],[157,.7,2],[303,.96,2],[440,.75,0],[508,1.12,1],[559,.7,0],[646,.9,2],[822,1.08,0],[931,.76,1]];
// Единая высота снежного берега для домов, света в окнах и дыма.
const northBase=(x,k)=>391-k*(5+3*(.5+.5*Math.cos(x*.042)));
const NORTH_CABINS=[
    {windows:[[-13,-8],[-4,-8],[9,-8]],stack:36},
    {windows:[[-9,-8],[9,-8],[0,-23]],stack:42,vent:12},
    {windows:[[-16,-9],[-9,-9],[2,-9],[16,-9],[10,-22]],stack:36}
];
const PORT_TOWERS=[295,708];
// Число физических пикселей на единицу рисунка. Ограничиваем ширину текстуры на телефоне.
function routeDetail(span,extent) {
    const dpi=height*viewScale*WORLD_K*renderScale/extent;
    const cap=gfxQuality==='high'?4:gfxQuality==='medium'?2:1.5;
    return Math.min(cap,4000/span,Math.max(1,Math.ceil(dpi*2)/2));
}
let routeClock=0;
let portGradient, portHeight, portColors;
// Центр сюжета, верх и высота кадра, затем координаты и радиус луны.
const cityFrames = [
    [506, 30,410,590,158,45],
    [416,190,245,448,263,29],
    [530, 87,350,610,184,37],
    [694,151,284,716,227,30],
    [679,130,298,539,217,30],
    [667,186,258,599,263,31]
];
// Кадр шапки шире видимой области — оставляем место под боковую обрезку.
function cityFrame(index,home) {
    const [focus,top,height]=cityFrames[index];
    const sky=home?[0,20,0,20,72,0][index]:0;
    const h=height+sky,w=h*(home?1.8:2.2);
    const x=focus-w*(home ? .43 : .64)+(home&&index===0?102:0);
    return {x:Math.max(0,Math.min(1000-w,x)),y:top-sky+(!home&&index===2?21:0),w,h};
}
// Reuse the finished panorama when quality drops mid-flight.
function reducePanorama(source,w,h){
    const c=document.createElement('canvas');
    c.width=w;c.height=h;
    c.getContext('2d').drawImage(source,0,0,w,h);
    return c;
}
function cityPicture(index, preview=false, mountains=false) {
    const key = index + ':' + preview + ':' + mountains;
    const k=mountains?routeDetail(1000,540):1;
    const cached=cityPictures.get(key);
    if(cached?.width===1000*k) return cached;
    if(index===2 && mountains && cached?.width>1000*k){
        const layer=reducePanorama(cached,1000*k,(540-NORTH_TOP)*k);
        layer.trees=reducePanorama(cached.trees,1000*k,80*k);
        cityPictures.set(key,layer);
        return layer;
    }
    const c = document.createElement('canvas');
    let g = c.getContext('2d',index===2?{willReadFrequently:true}:undefined);
    c.width=1000*k;c.height=(540-(mountains?NORTH_TOP:0))*k;
    if(mountains){g.scale(k,k);g.translate(0,-NORTH_TOP)}
    const random = cityRng(658 + index * 121), north = index===2, port = index===1;
    function gradient(y,h,...colors) {
        const a=g.createLinearGradient(0,y,0,y+h);
        colors.forEach((v,i)=>a.addColorStop(i/(colors.length-1),v));
        return a;
    }
    function poly(points,color) {
        g.beginPath(); for(const [x,y] of points)g.lineTo(x,y);
        g.closePath();g.fillStyle=color;g.fill();
    }
    function dot(x,y,r,col) { g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill(); }
    function glow(x,y,r,col) {
        const a=g.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,col);a.addColorStop(1,col.slice(0,7)+'00');dot(x,y,r,a);
    }
    function rect(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h);}
    const scene=CITIES[index].scene;
    const sky = scene ? NIGHT_SCENES[scene].sky : north ? NORTH_SKY : port ? (CITIES[index].park?nightPark.sky:PORT_SKY) : ['#170D47','#692AB0','#E87AAE'];
    if (!mountains) rect(0,0,1000,540,gradient(0,444,...sky));
    if(north && !mountains) {
        for(let x=0;x<1000;x+=2) {
            const t=x*Math.PI/500;
            const y=135+36*Math.cos(t*3)+23*Math.sin(t*5);
            g.globalAlpha=.54+.28*random()+.15*Math.sin(t*11);
            rect(x,y-142,2,172,gradient(y-142,172,'#1affde00','#27EFC744','#77FFDDAA','#27DCE000'));
            rect(x,y-120,2,95,gradient(y-120,95,'#686EFF00','#7775FF52','#C395FF00'));
        }
        g.globalAlpha=1;
    }
    if(preview && preview!=='album') {
        for(let i=0;i<130;i++)dot(random()*1000,random()*330,.8+random()*1.7,'#F7EDFFB0');
        let [,,,mx,my,r]=cityFrames[index];
        if(preview===true && index===0)mx=710;
        if(preview===true && north)my+=31;
        if(preview==='home'){
            const {x,y,h}=cityFrame(index,true);
            // Одинаковый видимый диаметр при разном масштабе панорам.
            r=h*30/370;
            mx=x+(index===0?.35:.43)*h;my=y+.212*h;
        }
        if(CITIES[index].park) {
            const size=r*228/40;
            g.drawImage(parkPlanetSprite(),mx-size/2,my-size/2,size,size);
        } else {
            glow(mx,my,r*2.6,'#FFF5C488');dot(mx,my,r,north?'#D6FFFF':'#FFEBBD');
            dot(mx-r*.37,my-r*.31,r*.17,'#CCADAF3A');dot(mx+r*.27,my+r*.31,r*.25,'#CCADAF3A');
        }
    }
    if(north && (mountains || preview)) {
        rect(0,415,1000,125,'#0F193E');
        // Снег обрывается вдоль ребра вершины.
        for(let layer=0;layer<2;layer++){
            const peaks=Array.from({length:8},()=>191+random()*69+layer*70);
            for(let n=-1;n<=9;n++) {
                const i=(n+8)%8,variant=(i+layer*2)%4;
                const x=n*125+55+[0,19,-6,-22,14,-14,8,-9][i]+layer*44;
                const peak=peaks[i],foot=426,d=foot-peak;
                const left=x-[145,121,164,108][variant],right=x+[150,129,114,169][variant];
                // Острый пик, двойная вершина, широкое плечо и узкий гребень.
                const profiles=[
                    [[-44,.31],[-30,.24],[-15,.1],[0,0],[19,.16],[24,.18],[46,.34]],
                    [[-55,.32],[-28,.09],[-17,.15],[0,0],[13,.13],[28,.2],[41,.32]],
                    [[-69,.29],[-52,.14],[-22,.08],[0,0],[18,.05],[29,.21],[48,.35]],
                    [[-40,.38],[-22,.24],[-18,.18],[0,0],[24,.22],[43,.14],[63,.32]]
                ];
                const points=arr=>arr.map(([u,v])=>[x+u,peak+v*d]);
                const edge=points(profiles[variant]),s=[1,.52,1.4,.75][variant];
                // Нижняя кромка снега повторяет свой гребень и идёт обратно к левому краю.
                const snow=[
                    [[-3,.29],[-7,.19],[-14,.25],[-20,.18],[-29,.31],[-34,.28]],
                    [[-3,.25],[-9,.16],[-16,.28],[-22,.21],[-29,.24],[-32,.17]],
                    [[-2,.26],[-7,.14],[-16,.21],[-18,.13],[-31,.2],[-38,.16],[-49,.24]],
                    [[-2,.31],[-7,.19],[-16,.34],[-21,.3],[-25,.36],[-29,.32]]
                ];
                const shade=[
                    [[31,.28],[22,.24],[18,.29]],
                    [[28,.28],[20,.22],[16,.24]],
                    [[32,.28],[24,.23],[22,.29]],
                    [[46,.26],[40,.32],[35,.24],[25,.29],[18,.23],[14,.25]]
                ];
                const spine=points([[11*s,.14],[7*s,.21],[24*s,.4],[21*s,.46],[63*s,1]]);
                poly([[left,foot],...edge,[right,foot]],gradient(peak,d,layer?'#152F53':'#224563','#0F193E'));
                poly([...edge.slice(3),[right,foot],...spine.slice().reverse()],gradient(peak,d,layer?'#102348':'#193857',layer?'#0C1236':'#172849'));
                poly([...edge.slice(0,4),...spine.slice(0,2),...points(snow[variant])],gradient(peak,d*.4,layer?'#547997':'#6e9eb3',layer?'#31577e':'#437292'));
                poly([...edge.slice(3),...points(shade[variant]),spine[0]],'#375E81');
            }
        }
        // Два плана елового леса, тёплые окна у озера. Рисуем только при сборке снимка.
        // Keep only the treeline for occluding rockets above the cabins.
        const panorama=g;
        if(mountains){
            const trees=c.trees=document.createElement('canvas');
            trees.width=1000*k;trees.height=80*k;
            g=trees.getContext('2d',{willReadFrequently:true});
            g.scale(k,k);g.translate(0,-320);
        }
        const forest=cityRng(7212);
        for(let band=0;band<2;band++) {
            const ground=374+band*14;
            const floor=x=>ground+3*Math.sin(x*Math.PI/50)+1.6*Math.cos(x*Math.PI/20);
            const edge=Array.from({length:501},(_,i)=>[2*i,floor(2*i)]);
            poly([...edge,[1000,400],[0,400]],band?'#0C1934':'#193658');
            for(let x=0;x<1000;x+=5+forest()*6) {
                const h=12+forest()*24+10*Math.sin(x*.025);
                const tree=u=>drawNightSpruce(g,u,floor(x)+1,h,band?'#0C1934':'#193658',band?'#193658':'#375E81');
                tree(x);
                const young=u=>drawNightSpruce(g,u,floor(x+3)+1,10+h*.35,band?'#0C1934':'#193658',band?'#193658':'#375E81');
                young(x+3);
                if(x>990)young(x-997);
                if(x<5)young(x+1003);
                if(x<h*.3)tree(x+1000);
                if(x+h*.3>1000)tree(x-1000);
            }
        }
        if(mountains){
            g=panorama;
            g.drawImage(c.trees,0,320,1000,80);
        }
        rect(0,390,1000,150,gradient(393,147,'#0D2B47','#0B1935','#0A1531'));
        for(let j=0;j<(preview?680:240);j++)rect(forest()*990,394+forest()*135,1+forest()*8,.6,'#75F8DD1A');
        // Общая кромка под лесом и домами. Все волны замыкаются на ширине панорамы.
        const shore=[], snow=[], lip=[], crest=[], shade=[];
        const phase=Math.PI/500;
        const waterline=x=>394+1.6*Math.sin(x*phase*7)+.9*Math.cos(x*phase*19)+.35*Math.sin(x*phase*43);
        for(let x=0;x<=1000;x++){
            const y=waterline(x);
            let top=Math.min(y-2,388+2.2*Math.cos(x*phase*11)+1.3*Math.sin(x*phase*23)+.55*Math.cos(x*phase*37));
            for(const [u,k] of NORTH_HOMES){
                const dx=Math.abs(x-u)/k;
                if(dx<45)top=Math.min(top,northBase(u,k)-2*k+Math.max(0,dx-16)**2*.022);
            }
            shore.push([x,y]);
            snow.push([x,top]);
            const drift=.48+.11*Math.sin(x*phase*31)+.06*Math.cos(x*phase*53);
            lip.push([x,top+(y-top)*drift]);
            crest.push([x,top+(y-top)*drift*(.46+.28*Math.sin(x*phase*17))]);
            shade.push([x,y+.8+.65*Math.sin(x*phase*13)]);
        }
        snow.reverse();
        poly([...shade,...snow],'#081830B0');
        poly([...shore,...snow],gradient(386,10,'#81A3CB','#45658C','#2C4A70'));
        poly([...lip,...snow],gradient(383,10,'#EAF8FF','#92BADD','#486E91'));
        poly([...crest,...snow],gradient(384,7,'#F2FCFF','#B0D5ED','#7096B6'));
        for(const [x,k] of [[232,.83],[378,-1],[598,-.57],[738,.95],[975,-.72]]){
            shoreRocks(g,x,waterline(x)+1,k,true);
        }
        for(const [x,k,kind] of NORTH_HOMES){
            g.save();g.translate(x,northBase(x,k));g.scale(k,k);
            g.save();g.scale(1,.13);dot(1,10,25,'#142A4B91');g.restore();
            rect(-18,-1,35,2,'#30324D');
            const {windows,stack}=NORTH_CABINS[kind];
            if(kind!==1){
            rect(6,-stack,4,17,'#303952');rect(6,-stack,1.2,17,'#526686');
            rect(5,-stack,6,1.5,'#A7D8EC');
            }
            if(kind===1){
                poly([[-21,0],[0,-42],[21,0]],'#653345');
                poly([[0,-42],[8,-42],[27,0],[19,0]],'#38648B');
                poly([[-23,0],[0,-46],[23,0],[18,0],[0,-37],[-18,0]],'#C4EFFB');
                // The foot of the chimney follows the side plane of the steep roof.
                poly([[9,-stack],[15,-stack],[15,-21],[9,-32]],'#23324C');
                poly([[9,-stack],[12,-stack],[12,-26.5],[9,-32]],'#586683');
                poly([[9,-32],[15,-21],[17,-22],[11,-33]],'#8DBBD2');
                rect(8,-stack,8,2.4,'#1D2841');rect(8,-stack,8,1,'#C6EDFF');
                rect(-3,-13,6,13,'#261B34');dot(1,-6,.8,'#FFB473');
            }else if(kind===2){
                // Длинная боковая стена и крыльцо на торце.
                poly([[-22,-16],[-13,-30],[10,-30],[10,-16]],'#426285');
                rect(-21,-17,19,17,gradient(-17,17,'#372138','#73404A','#442A3B'));
                poly([[-2,0],[-2,-16],[10,-31],[22,-16],[22,0]],'#88463F');
                for(let j=1;j<5;j++)rect(-21,-j*3.4,43,.75,'#36172E88');
                poly([[-26,-16],[-14,-31],[10,-31],[-2,-16]],gradient(-31,15,'#EBFBFF','#79A5C8'));
                poly([[-26,-16],[-14,-32],[11,-32],[26,-16],[21,-16],[10,-28],[-1,-15],[-5,-15],[6,-29],[-14,-29]],'#DDF6FF');
                rect(-24,-16,23,1.8,'#27314F');
                rect(-3,-16,2,16,'#412637');rect(20,-16,2,16,'#412637');
                rect(6,-14,7,14,'#291C36');rect(8,-12,3,4,'#FFC669');
                rect(5,-1,10,2,'#937382');rect(4,1,12,1,'#D6F4FC');
                rect(-19,-5,13,1,'#BADCEE');
            }else{
                rect(-18,-16,35,16,'#412A44');rect(3,-16,14,16,'#201E39');
                poly([[-21,-15],[-9,-29],[8,-15]],'#38233C');
                poly([[-9,-29],[9,-29],[21,-15],[5,-15]],'#6799B6');
                poly([[-22,-16],[-10,-31],[10,-31],[22,-15],[17,-16],[7,-28],[-9,-28],[-18,-15]],'#C0F4FA');
            }
            for(const [u,v] of windows){
                glow(u,v,9,'#FFB76476');rect(u-2,v-3,4,6,'#FFD794');
                rect(u-2,v-1,4,.65,'#995557');rect(u-.25,v-3,.55,6,'#995557');
            }
            if(preview)for(let j=0;j<32;j++){const v=forest()*43;rect((forest()-.5)*(10+v*.45)-3,4+v,1+forest()*8,.8,'#FFCA7566')}
            g.restore();
        }
    }
    if(preview && scene) g.drawImage(nightPanorama(scene,true,1000,preview==='album'),0,NIGHT_TOP,1000,NIGHT_BOTTOM-NIGHT_TOP);
    if(preview && CITIES[index].park) nightPark.draw(g,1000,540,true);
    else if(preview && port) g.drawImage(harbourSprite(true),0,PIER_TOP,1000,540-PIER_TOP);
    if(preview && !index) {
        // Правый край маршрута проходит по фасаду. Смещаем оба слоя домов вместе.
        g.save();
        if(preview===true)g.translate(144,0);
        for(const far of [true,false]){
            const layer=cityBuildingLayer(index,far,c.width,540,1,true);
            const y=c.height-layer.H;
            g.drawImage(layer.canvas,0,y);
            for(const w of layer.windows) if(w.on) {
                g.globalAlpha=Math.min(1,w.a*1.6);
                rect(w.x,y+w.y,w.w,w.h,w.rgb);
            }
            g.globalAlpha=1;
            for(const b of layer.beacons)dot(b.x,y+b.y,2.4,'#FF6961');
        }
        g.restore();
    }
    if(preview) shadeRouteBackground(g,index,c.width,c.height,0);
    cityPictures.set(key,c);
    return c;
}
// Round the shared edge once in device pixels. Rotated edges need a continuous fill.
const routePatterns = new WeakMap();
function tileRouteLayer(c,off,w,top=0,h=height-top) {
    const scale=w/c.width;
    if (off+width <= w) {
        ctx.drawImage(c,off/scale,0,width/scale,c.height,0,top,width,h);
        return;
    }
    const {a,e,c:skew}=ctx.getTransform();
    if(Math.abs(skew)>1e-6 || a<=0){
        let pattern=routePatterns.get(c);
        if(!pattern){
            pattern=ctx.createPattern(c,'repeat-x');
            routePatterns.set(c,pattern);
        }
        ctx.save();ctx.translate(-off,top);ctx.scale(scale,h/c.height);
        ctx.fillStyle=pattern;ctx.fillRect(off/scale,0,width/scale,c.height);
        ctx.restore();
        return;
    }
    const snap=x=>(Math.round(x*a+e)-e)/a;
    // На шве не передаём две панорамы целиком. Границы берём по холсту
    // с запасом на фильтрацию, привязку общего стыка к пикселю сохраняем.
    const minX=(-e-2)/a, maxX=(ctx.canvas.width-e+2)/a;
    let left=snap(-off);
    for(let n=1;n<=Math.ceil((width+off)/w);n++){
        const right=snap(n*w-off);
        const k=(right-left)/c.width;
        const x0=Math.max(0,Math.floor((minX-left)/k));
        const x1=Math.min(c.width,Math.ceil((maxX-left)/k));
        if (x1>x0) {
            ctx.drawImage(c,x0,0,x1-x0,c.height,left+x0*k,top,(x1-x0)*k,h);
        }
        left=right;
    }
}
// Низкий месяц иногда скрывается за вершинами. Небо остаётся на месте.
function northSceneUnit(bottom){
    return Math.min(height/540,Math.max(height/700,(bottom-26)/394));
}
// Линия лесного берега (390 + 60) в координатах панорамы высотой 660.
const ROUTE_SHORE=450/660;
function northLift(){return height*(394/540-ROUTE_SHORE)}
// У неба меняется только вертикальный градиент. Сохраняем
// столбец во всю физическую высоту холста, включая слой качания в лесу.
let clearSkyBand;
function paintRouteSky(sky, tint) {
    if(ctx.globalAlpha===1){
        const m=ctx.getTransform(), h=ctx.canvas.height;
        if(!m.b&&!m.c&&!m.f&&m.d>0&&Math.abs(m.d*height-h)<1){
            if(!clearSkyBand){
                clearSkyBand=document.createElement('canvas');
                clearSkyBand.addEventListener('contextrestored',()=>{clearSkyBand=null});
            }
            const band=clearSkyBand;
            const g=band.getContext('2d',{alpha:false});
            if(g&&!g.isContextLost?.()){
                const opacity=tint ? .8*(1-.82*stormCover):0;
                if(band.sky!==sky||band.tint!==tint||band.height!==h||band.scale!==m.d||band.opacity!==opacity){
                    if(band.width!==8)band.width=8;
                    if(band.height!==h)band.height=h;
                    g.setTransform(1,0,0,m.d,0,0);
                    g.fillStyle=sky;g.fillRect(0,0,8,height+1);
                    if(tint){g.globalAlpha=opacity;g.fillStyle=tint;g.fillRect(0,0,8,height+1)}
                    band.opacity=opacity;
                    g.globalAlpha=1;
                    band.sky=sky;band.tint=tint;band.scale=m.d;
                }
                // По высоте один к одному, по ширине все столбцы одинаковы.
                const smooth=ctx.imageSmoothingEnabled;
                ctx.imageSmoothingEnabled=false;
                ctx.drawImage(band,0,0,width,h/m.d);
                ctx.imageSmoothingEnabled=smooth;
                return;
            }
        }
    }
    ctx.fillStyle=sky;ctx.fillRect(0,0,width,height);
    if(tint){
        ctx.globalAlpha=.8*(1-.82*stormCover);
        ctx.fillStyle=tint;ctx.fillRect(0,0,width,height);
    }
}
function drawRouteSky(mountains=false) {
    const i=route.current;
    if (!i || tutorialSession) {if(!mountains)paintRouteSky(stormSkyGrad(),null);return}
    const scene=CITIES[i].scene;
    // Свет над тучами и его слабый отблеск на облаках используют те же
    // ленты одного кадра. По мере сгущения туч меняется только доля света.
    const veil=i===2?stormSmooth(.08,.95,stormCover):0;
    if(!mountains){
        const colors=scene ? NIGHT_SCENES[scene].sky : i===2 ? NORTH_SKY : CITIES[i].park ? nightPark.sky : PORT_SKY;
        if (portHeight!==height || portColors!==colors) {
            portHeight=height;
            portColors=colors;
            portGradient=ctx.createLinearGradient(0,0,0,height*(scene?385:444)/540);
            colors.forEach((v,n)=>portGradient.addColorStop(n/(colors.length-1),v));
        }
        ctx.save();
        paintRouteSky(stormSkyGrad(),portGradient);
        if(i===2 && veil<1){
            ctx.globalAlpha=.4*(1-veil);
            routeMotion.aurora();
        }
        ctx.restore();
        return;
    }
    if(veil>0){
        ctx.save();
        ctx.globalAlpha=.16*veil;
        routeMotion.aurora();
        ctx.restore();
    }
    // Оставляем воду между берегом и нижней панелью даже при открытой панели браузера.
    const bottom=drawScene.__wasMenu?height:(hudBoundsCache?.bottom??height);
    const unit=northSceneUnit(bottom), w=unit*1000;
    const off=((cityOffset*.045+.58*w)%w+w)%w;
    const lift=northLift();
    if(unit*540-lift<height){
        ctx.fillStyle='#0A1531';
        ctx.fillRect(0,unit*540-lift-1,width,height-unit*540+lift+1);
    }
    const panorama=cityPicture(i,false,true);
    tileRouteLayer(panorama,off,w,unit*NORTH_TOP-lift,unit*(540-NORTH_TOP));
    if(fireworks.length){
        // Only redraw the treetops while a trail is crossing them.
        const treetops=unit*320-lift;
        const behind=fireworks.some(f=>f.stage==='rocket' && f.delay<=0 && (!f.started || f.y+14>=treetops));
        const edge=unit*340-lift;
        ctx.save();
        ctx.beginPath();ctx.rect(0,0,width,edge);ctx.clip();
        updateDrawFireworks(edge);
        if(behind)tileRouteLayer(panorama.trees,off,w,treetops,unit*80);
        ctx.restore();
    }
    routeMotion.shore('north',off,unit,1000);
    visitorArt.lake();
    if (gameActive && i===2) NorthShots.background(ctx);
}

function harbourSprite(preview=false){
    const k=preview?1:routeDetail(1000,540);
    if (!preview && cityPictures.get('pier')?.width===1000*k) return cityPictures.get('pier');
    const c=document.createElement('canvas'), g=c.getContext('2d');
    c.width=1000*k; c.height=(540-PIER_TOP)*k;g.scale(k,k);g.translate(0,-PIER_TOP);
    const ink='#170D2E';
    function line(x,y,ex,ey,w,col){
        g.lineCap='round';g.lineWidth=w;g.strokeStyle=col;g.beginPath();g.moveTo(x,y);g.lineTo(ex,ey);g.stroke();
    }
    function box(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h);}
    function glow(x,y,r,col){
        const grad=g.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,col);grad.addColorStop(1,col.slice(0,7)+'00');
        box(x-r,y-r,2*r,2*r,grad);
    }
    // Дальний берег с огнями на причале остаётся за мостом.
    const coast=cityRng(218);
    for(let n=0;n<2;n++){
        g.beginPath();g.moveTo(0,390);
        for(let x=0;x<=1000;x+=4)g.lineTo(x,337+20*n+14*Math.sin(x*Math.PI/125+n)+8*Math.cos(x*Math.PI/50)+coast()*4);
        g.lineTo(1000,390);g.closePath();g.fillStyle=n?'#281738':'#412349';g.fill();
    }
    for(let x=3;x<994;x+=coast()*16+4){
        const y=373-coast()*8;
        box(x,y,2,1.5,'#FFD788');glow(x+1,y,5,'#FFB15B7A');
    }
    // Мост с освещёнными тросами и отражениями огней в воде.
    for(let x=82;x<=832;x+=250){
        for(let i=0;i<250;i+=2){
            const y=282+59*Math.sin(i/250*Math.PI);
            const start=(x+i)%1000, endY=282+59*Math.sin((i+2)/250*Math.PI);
            line(start,y,start+2,endY,1.35,'#DD9A83');
            if(i%10===0){line((x+i)%1000,y,(x+i)%1000,358,1,'#C58B994D');box((x+i)%1000-1,y-1,2.5,2.5,'#FFE0A6');}
        }
        for(const a of [-7,6]){
            box(x+a,278,5,121,ink);box(x+a+4,279,1,118,'#864A67');
            box(x+a+1,275,2,3,'#FFD074');glow(x+a+2,277,9,'#FF905988');
        }
        for(let y=286;y<350;y+=17)line(x-4,y,x+7,y,3,ink);
    }
    box(0,356,1000,9,ink);box(0,357,1000,1.3,'#F49464');
    for(let x=9;x<1000;x+=18){box(x,354,2,2,'#FFE2B1');glow(x+1,355,5,'#FFA45166');}
    const water=g.createLinearGradient(0,386,0,540);
    water.addColorStop(0,'#452246');water.addColorStop(.5,'#281338');water.addColorStop(1,ink);
    box(0,386,1000,154,water);
    const rand=cityRng(735);
    for(let j=0;j<(preview?800:270);j++){
        const x=rand()*991,y=386+rand()*123;
        box(x,y,2+rand()*7,1,preview && Math.abs(x-711)<23?'#FFBF6966':'#E886D728');
    }
    if(preview)for(const x of [82,295,332,582,708,832])for(let n=0;n<58;n++){
        const d=coast()*84;
        box(x+(coast()-.5)*(11+d*.56)-4,390+d,3+coast()*8,.5+coast(),d<35?'#FFBF6977':'#FFAF7044');
    }
    for(const x of PORT_TOWERS) {
        g.save();g.translate(x,0);
        const stripe=g.createLinearGradient(-18,0,18,0);
        stripe.addColorStop(0,'#2B163C');stripe.addColorStop(.5,'#5F3054');stripe.addColorStop(1,'#BD6971');
        g.save();g.beginPath();g.moveTo(-20,388);g.lineTo(-10,264);g.lineTo(10,264);g.lineTo(20,388);g.clip();
        box(-22,264,44,124,stripe);
        for(let y=284;y<380;y+=40)box(-22,y,44,17,'#110B2AAA');
        for(let y=276;y<370;y+=40)box(3,y,3,6,'#FFD297');
        g.restore();
        box(-26,379,52,10,ink);box(-16,261,32,7,ink);box(-14,240,28,21,ink);
        if(preview){
            const beam=g.createLinearGradient(-165,0,0,0);
            beam.addColorStop(0,'#FFE9A800');beam.addColorStop(1,'#FFD58862');
            g.fillStyle=beam;g.beginPath();g.moveTo(0,250);g.lineTo(-165,210);g.lineTo(-165,263);g.fill();
        }
        box(-10,243,20,15,'#FFD28B');box(-6,244,10,14,'#FFF5B8');
        line(-6,242,-6,259,1.3,ink);line(7,242,7,259,1.3,ink);
        g.beginPath();g.moveTo(-18,241);g.lineTo(0,227);g.lineTo(18,241);g.fillStyle=ink;g.fill();
        line(0,227,0,220,1.6,ink);glow(0,250,51,'#FFAF5599');glow(0,250,24,'#FFF59A88');
        g.restore();
    }
    if(!preview)cityPictures.set('pier',c);
    return c;
}
function drawRouteLandmark(i) {
    const scene=CITIES[i].scene;
    if (scene) {
        // На широком экране оставляем одну главную достопримечательность в поле зрения.
        const extent=NIGHT_BOTTOM+60, unit=height/extent;
        const span=scene==='desert'?2000:1000*Math.min(4,Math.ceil((width/unit+190)/1000));
        const w=span*unit;
        const anchor=scene==='istanbul' && width<height ? .69 : scene==='petersburg' ? .50 : .55;
        const off=((cityOffset*.15+720*unit-anchor*width)%w+w)%w;
        ctx.save();ctx.globalAlpha=1;
        const layer=nightPanorama(scene,false,span);
        if(scene==='jungle')ctx.translate(0,4*unit);
        if(scene==='forest'||scene==='jungle')routeMotion.lagoon(scene,off,unit);
        if(scene==='desert'){
            ctx.translate(0,-15*unit);   // середина Нила между дальним и ближним берегами
            const step=w/2, half=layer.height/2;
            // Округляем общую границу один раз для обеих половин.
            const px=ctx.getTransform().a;
            for(let j=Math.floor(off/step);j*step-off<width;j++){
                const left=Math.round((j*step-off)*px)/px;
                const right=Math.round(((j+1)*step-off)*px)/px;
                ctx.drawImage(layer,0,(j%2)*half,layer.width,half,left,(DESERT_TOP+60)*unit,right-left,DESERT_DEPTH*unit);
            }
        }else tileRouteLayer(layer,off,w,height*(NIGHT_TOP+60)/extent);
        routeMotion.shore(scene,off,unit,span);
        ctx.restore();
        return;
    }
    if(i!==1) return;
    if(CITIES[i].park){nightPark.draw(ctx,width,height);return;}
    const w=height*1000/540;
    const off=((cityOffset*.15+.708*w-.76*width)%w+w)%w;
    ctx.save();ctx.globalAlpha=1-stormCover*.35;
    tileRouteLayer(harbourSprite(),off,w,height*PIER_TOP/540);
    routeMotion.shore('harbour',off,height/540,1000);
    ctx.restore();
}
