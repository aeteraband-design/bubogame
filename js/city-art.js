// Панорамы для карты и полёта. Рисуем один раз, в игре прокручиваем готовый слой.
const cityPictures = new Map();
const PORT_SKY = ['#141040','#622F75','#F47F6E'];
// Тени нужны только при ясном небе. В непогоду фон уже тонирует stormGrade.
const NIGHT_SHADE = {harbour:.12, north:.11, forest:.08, jungle:.115};
function shadeRouteBackground(g,index,w,h,cover) {
    const shade=NIGHT_SHADE[CITIES[index]?.id];
    if (!shade || cover>=1) return;
    g.save();
    g.globalAlpha=shade*(1-cover);
    g.fillStyle='#0a0626';
    g.fillRect(0,0,w,h);
    g.restore();
}
const PIER_TOP = 192; // самый верхний луч маяка вместе с ореолом начинается с y=199
let portGradient, portHeight, portColors;
function cityPicture(index, preview=false, mountains=false) {
    const key = index + ':' + preview + ':' + mountains;
    if (cityPictures.has(key)) return cityPictures.get(key);
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = 1000; c.height = 540;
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
    const sky = scene ? NIGHT_SCENES[scene].sky : north ? ['#060F34','#125475','#3FC0BC'] : port ? PORT_SKY : ['#170D47','#692AB0','#E87AAE'];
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
    if(preview) {
        for(let i=0;i<130;i++)dot(random()*1000,random()*330,.8+random()*1.7,'#F7EDFFB0');
        const mx=north?735:815;
        glow(mx,167,122,'#FFF5C488');dot(mx,167,48,north?'#D6FFFF':'#FFEBBD');
        dot(mx-18,152,8,'#CCADAF3A');dot(mx+13,182,12,'#CCADAF3A');
    }
    if(north && (mountains || preview)) {
        rect(0,415,1000,125,'#0F193E');
        // Снег обрывается вдоль ребра вершины.
        for(let layer=0;layer<2;layer++){
            const peaks=Array.from({length:8},()=>191+random()*69+layer*70);
            for(let n=-1;n<=9;n++) {
                const x=n*125+55, peak=peaks[(n+8)%8], foot=426, d=foot-peak;
                const left=x-145, right=x+155;
                const ridge=[[x,peak],[x+10,peak+d*.16],[x+4,peak+d*.24],[x+32,peak+d*.45],[x+26,peak+d*.52],[x+65,foot]];
                poly([[left,foot],[x,peak],[right,foot]],gradient(peak,d,layer?'#21496C':'#36638A','#0F193E'));
                poly([...ridge,[right,foot]],gradient(peak,d,layer?'#132951':'#1A375F','#0C1236'));
                poly([[x-40.6,peak+d*.28],[x,peak],[x+10,peak+d*.16],[x+4,peak+d*.24],[x+18,peak+d*.345],
                    [x-2,peak+d*.195],[x-8,peak+d*.25],[x-9,peak+d*.12]],layer?'#69A1BB':'#91D4DD');
                poly([[x,peak],[x+34.1,peak+d*.22],[x+15,peak+d*.14],[x+17,peak+d*.22],[x+10,peak+d*.16]],'#5387A8');
            }
        }
        // Два плана елового леса, тёплые окна у озера. Рисуем только при сборке снимка.
        const forest=cityRng(7212);
        for(let band=0;band<2;band++) {
            const ground=374+band*14;
            rect(0,ground,1000,30,band?'#0C1934':'#193658');
            for(let x=0;x<1000;x+=5+forest()*6) {
                const h=12+forest()*24+10*Math.sin(x*.025), w=h*.25;
                for(let j=0;j<3;j++){
                    const y=ground-h+j*h*.23,d=w*(.6+j*.2);
                    poly([[x-d,y+h*.57],[x,y],[x+d,y+h*.57]],band?'#0C1934':'#193658');
                }
            }
        }
        rect(0,393,1000,147,gradient(393,147,'#164968','#0D2243','#0A1531'));
        rect(0,392,1000,1.3,'#9ADCDD');
        for(let j=0;j<680;j++)rect(forest()*990,394+forest()*135,1+forest()*11,.8,'#75F8DD25');
        for(const [x,k] of [[45,.78],[115,1],[157,.7],[303,.86],[440,.75],[508,1.12],[559,.7],[646,.9],[822,1.08],[931,.7]]){
            g.save();g.translate(x,391);g.scale(k,k);
            rect(-18,-16,35,16,'#412A44');rect(3,-16,14,16,'#201E39');rect(-10,-29,4,11,'#17243C');
            poly([[-21,-15],[-9,-29],[8,-15]],'#38233C');
            poly([[-9,-29],[9,-29],[21,-15],[5,-15]],'#6799B6');
            poly([[-22,-16],[-10,-31],[10,-31],[22,-15],[17,-16],[7,-28],[-9,-28],[-18,-15]],'#C0F4FA');
            for(const u of [-15,-6,7]){glow(u+2,-8,9,'#FFB76476');rect(u,-11,4,6,'#FFD794')}
            for(let j=0;j<32;j++){const v=forest()*43;rect((forest()-.5)*(10+v*.45)-3,4+v,1+forest()*8,.8,'#FFCA7566')}
            g.restore();
        }
    }
    if(preview && scene) g.drawImage(nightPanorama(scene,true),0,NIGHT_TOP,1000,NIGHT_BOTTOM-NIGHT_TOP);
    if(preview && port) g.drawImage(harbourSprite(),0,PIER_TOP,1000,540-PIER_TOP);
    if(preview && !index) {
        // Только первая карта использует исходные два слоя многоэтажек.
        for(const far of [true,false]){
            const layer=cityBuildingLayer(index,far,c.width,540,1);
            const y=c.height-layer.H;
            g.drawImage(layer.canvas,0,y);
            for(const w of layer.windows) if(w.on) {
                g.globalAlpha=Math.min(1,w.a*1.6);
                rect(w.x,y+w.y,w.w,w.h,w.rgb);
            }
            g.globalAlpha=1;
            for(const b of layer.beacons)dot(b.x,y+b.y,2.4,'#FF6961');
        }
    }
    if(preview) shadeRouteBackground(g,index,c.width,c.height,0);
    cityPictures.set(key,c);
    return c;
}
// Рисуем непрерывный узор. Полупрозрачные края соседних копий не накладываются.
const routePatterns = new WeakMap();
function tileRouteLayer(c,off,w,top=0) {
    // Без стыка достаточно одного видимого фрагмента. На стыке оставляем непрерывный узор.
    const scale=w/c.width;
    if (off+width <= w) {
        ctx.drawImage(c,off/scale,0,width/scale,c.height,0,top,width,height-top);
        return;
    }
    let pattern=routePatterns.get(c);
    if (!pattern) {
        pattern=ctx.createPattern(c,'repeat-x');
        routePatterns.set(c,pattern);
    }
    ctx.translate(-off,top);
    ctx.scale(scale,(height-top)/c.height);
    ctx.fillStyle=pattern;
    ctx.fillRect(off/scale,0,width/scale,c.height);
}
function drawRouteSky(mountains=false) {
    const i=route.current;
    if (!i || tutorialSession) return;
    const scene=CITIES[i].scene;
    if (i===1 || scene) {
        const colors=scene ? NIGHT_SCENES[scene].sky : PORT_SKY;
        if (portHeight!==height || portColors!==colors) {
            portHeight=height;
            portColors=colors;
            portGradient=ctx.createLinearGradient(0,0,0,height*(scene?385:444)/540);
            colors.forEach((v,n)=>portGradient.addColorStop(n/(colors.length-1),v));
        }
        ctx.save();
        ctx.globalAlpha=.8*(1-.82*stormCover);
        ctx.fillStyle=portGradient;
        ctx.fillRect(0,0,width,height);
        ctx.restore();
        return;
    }
    const c=cityPicture(i,false,mountains), w=height*1000/540;
    const off=((cityOffset*.045+.58*w)%w+w)%w;
    ctx.save();
    ctx.globalAlpha=mountains?1:.8*(1-.82*stormCover);
    tileRouteLayer(c,off,w);
    ctx.restore();
}

function harbourSprite(){
    if (cityPictures.has('pier')) return cityPictures.get('pier');
    const c=document.createElement('canvas'), g=c.getContext('2d');
    c.width=2000; c.height=(540-PIER_TOP)*2;g.scale(2,2);g.translate(0,-PIER_TOP);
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
    for(let j=0;j<800;j++){
        const x=rand()*991,y=386+rand()*123;
        box(x,y,2+rand()*7,1,Math.abs(x-711)<23?'#FFBF6966':'#E886D728');
    }
    for(const x of [82,295,332,582,708,832])for(let n=0;n<58;n++){
        const d=coast()*84;
        box(x+(coast()-.5)*(11+d*.56)-4,390+d,3+coast()*8,.5+coast(),d<35?'#FFBF6977':'#FFAF7044');
    }
    for(const x of [295,708]) {
        g.save();g.translate(x,0);
        const stripe=g.createLinearGradient(-18,0,18,0);
        stripe.addColorStop(0,'#2B163C');stripe.addColorStop(.5,'#5F3054');stripe.addColorStop(1,'#BD6971');
        g.save();g.beginPath();g.moveTo(-20,388);g.lineTo(-10,264);g.lineTo(10,264);g.lineTo(20,388);g.clip();
        box(-22,264,44,124,stripe);
        for(let y=284;y<380;y+=40)box(-22,y,44,17,'#110B2AAA');
        for(let y=276;y<370;y+=40)box(3,y,3,6,'#FFD297');
        g.restore();
        box(-26,379,52,10,ink);box(-16,261,32,7,ink);box(-14,240,28,21,ink);
        const beam=g.createLinearGradient(-165,0,0,0);
        beam.addColorStop(0,'#FFE9A800');beam.addColorStop(1,'#FFD58862');
        g.fillStyle=beam;g.beginPath();g.moveTo(0,250);g.lineTo(-165,210);g.lineTo(-165,263);g.fill();
        box(-10,243,20,15,'#FFD28B');box(-6,244,10,14,'#FFF5B8');
        line(-6,242,-6,259,1.3,ink);line(7,242,7,259,1.3,ink);
        g.beginPath();g.moveTo(-18,241);g.lineTo(0,227);g.lineTo(18,241);g.fillStyle=ink;g.fill();
        line(0,227,0,220,1.6,ink);glow(0,250,51,'#FFAF5599');glow(0,250,24,'#FFF59A88');
        g.restore();
    }
    cityPictures.set('pier',c);
    return c;
}
function drawRouteLandmark(i) {
    const scene=CITIES[i].scene;
    if (scene) {
        // На широком экране оставляем одну главную достопримечательность в поле зрения.
        const extent=NIGHT_BOTTOM+60, unit=height/extent;
        const span=1000*Math.min(4,Math.ceil((width/unit+190)/1000));
        const w=span*unit;
        const anchor=scene==='istanbul' && width<height ? .69 : scene==='petersburg' ? .50 : .55;
        const off=((cityOffset*.15+720*unit-anchor*width)%w+w)%w;
        ctx.save();ctx.globalAlpha=1-stormCover*.28;
        tileRouteLayer(nightPanorama(scene,false,span),off,w,height*(NIGHT_TOP+60)/extent);
        ctx.restore();
        return;
    }
    if(i!==1) return;
    const w=height*1000/540;
    const off=((cityOffset*.15+.708*w-.76*width)%w+w)%w;
    ctx.save();ctx.globalAlpha=1-stormCover*.35;
    tileRouteLayer(harbourSprite(),off,w,height*PIER_TOP/540);
    ctx.restore();
}
