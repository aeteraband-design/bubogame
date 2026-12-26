// Ночные панорамы. Ширина кратна 1000, стык по реке или карнизу.
// Одновременно в памяти только одна большая декорация. Для карточки рисуем в её масштабе.
const NIGHT_SCENES = {
    petersburg:{ sky:['#10143C','#354B93','#EB90B2'], buildings:['#362C68','#1B1745','#191533','#100D2A'], rim:'#90D6FF', light:'#FFD682', bank:'#35204F' },
    istanbul:{ sky:['#080D31','#314274','#F57A67'], buildings:['#492849','#281435','#271331','#150D2A'], rim:'#FFBB7A', light:'#FFDD91', bank:'#402048' },
    paris:{ sky:['#19113F','#743D79','#FC986C'], buildings:['#492344','#261534','#25102E','#110D28'], rim:'#EA918C', light:'#FFDC88', bank:'#3B1A3D' },
    venice:{ sky:['#100F3D','#225790','#FD989C'], buildings:['#233C5D','#14233D','#151534','#100C2D'], rim:'#75DDDB', light:'#FFD194', bank:'#182447' },
    tokyo:{ sky:['#08082C','#3B1B80','#F051AE'], buildings:['#371551','#1E0E3D','#18133F','#0A0923'], rim:'#54FCFF', light:'#FF75BF', bank:'#19103D' },
    manhattan:{ sky:['#080E2D','#133767','#9978BC'], buildings:['#1A264C','#151437','#151632','#0B0924'], rim:'#93DDFD', light:'#FFE29F', bank:'#152248' },
    jungle:{sky:['#090D30','#122C4E','#1E656A'],rim:'#67FFEC',light:'#F6DA68',bank:'#10515C'},
    forest:{sky:['#090625','#1E1C48','#56497D'],rim:'#92CFFF',light:'#FFBF60',bank:'#343464'},
    desert:{sky:['#03061D','#101537','#252955'],rim:'#A9B6E9',light:'#FFB754',bank:'#352746'}
};
const NIGHT_TOP = 116, NIGHT_BOTTOM = 600;
const CABIN_LAMP=93.5;
// Координаты на берегу общие для панорамы, света, дыма и отражений.
const FOREST_HOMES=[
    {x:702,k:1,windows:[-42,-16,20,40],attic:[-21,-53],chimney:[22,-90],roof:[[-17,-82],[17.7,-82],[26.3,-82],[65,-40]],lamp:CABIN_LAMP},
    {x:247,k:.84,windows:[-24,12],attic:[0,-49],chimney:[13,-102],roof:[[0,-90],[21,-90],[61,-4]]},
    {x:548,k:.59,windows:[-39,-19,21],chimney:[-31,-65],roof:[[-58,-48],[19,-63],[58,-38]]}
];
const NILE_TOWERS=[[-60,61],[41,66],[64,48]];
const DESERT_TOP=242, DESERT_DEPTH=388;
const FALLS=[324,724];
function streamsAt(x){
    return x%1000===FALLS[0]?[[-34,63]]:[[-33,18],[-7,37]];
}
const fallLip=x=>x%1000===FALLS[0] ? 284 : 240;
// Дуга листа и рассечённая тень под ней. У всех листьев общее основание.
const jungleLeaf = {
    back:new Path2D('M0 0C18 -43 73 -48 102 2Q90 -9 79 -11L73 -21L75 -10L64 -12L55 -25L59 -12L49 -13L43 -22L45 -12L33 -10L27 -17L29 -9Q15 -7 0 0Z'),
    face:new Path2D('M0 0C17 -40 73 -49 102 2Q89 -16 74 -19L68 -26L70 -19L57 -22L52 -27L53 -22Q21 -23 0 0Z'),
    vein:new Path2D('M1 -1C26 -31 71 -36 98 -2')
};
const jungleFans=[
    [-1,-.82,.71], [1,-.66,.78], [-1,-.27,.91], [1,-.12,.88],
    [-1,.24,.89],[1,.38,.84],[-1,.76,.61],[1,.94,.56]
];
function palmCrown(g,x,y,s,flip,t=0,phase=0){
    g.save();g.translate(x,y);g.scale(s*flip,s);
    const wind=.043*Math.sin(t*1.65+phase)+.019*Math.sin(t*3.2+phase);
    for(const [dir,angle,length] of jungleFans){
        const scale=length*(.92+.09*Math.sin(phase+angle*5));
        g.save();g.scale(dir,1);
        g.rotate(angle+dir*wind+.03*Math.sin(t*2.35+angle*3+phase));
        g.scale(scale,scale*(.95+.13*Math.cos(phase+angle)));
        g.fillStyle=angle<0?'#082D39':'#061E32';g.fill(jungleLeaf.back);
        g.fillStyle=angle<0?'#10574F':'#0A4243';g.fill(jungleLeaf.face);
        g.lineWidth=1.1;g.strokeStyle=angle<0?'#318875':'#176357';g.stroke(jungleLeaf.vein);
        g.restore();
    }
    g.fillStyle='#092231';
    for(const a of [-4,3]){g.beginPath();g.ellipse(a,4,4.2,5,.3,0,Math.PI*2);g.fill()}
    g.restore();
}
// Силуэт и его блик движутся вместе. Основание ствола остаётся в песке.
const datePalmMotion=matchMedia('(prefers-reduced-motion: reduce)');
function drawDatePalm(g,x,p,time=0){
    const t=datePalmMotion.matches?0:time,wind=.055*Math.sin(t*1.65+p.x)-.11*sandStrength();
    g.save();g.translate(x,p.y);g.scale(p.s*p.flip,p.s);g.transform(1,0,-wind,1,0,0);
    const cache=drawDatePalm.paths||(drawDatePalm.paths=new Map());
    const path=(d,c)=>{
        if(!cache.has(d))cache.set(d,new Path2D(d));
        g.fillStyle=c;g.fill(cache.get(d));
    };
    path('M-6 0Q-10 -39 13 -81L18 -80Q0 -38 6 0Z','#1C122A');
    path('M-6 0Q-10 -39 13 -81Q-6 -38 -3 0Z','#97524E');
    for(let i=0;i<10;i++){
        const u=(i/10)**2*16-4,v=-i*7;
        path('M'+u+' '+v+'l3 2l4 -2l-4 4Z','#61354C');
    }
    g.translate(15,-79);
    for(let j=0;j<10;j++){
        g.save();g.scale(j%2?-1:1,1);
        g.rotate(-.97+Math.floor(j/2)*.49+(j%2)*.12+.09*Math.sin(j*3.1+p.x)+wind+.065*Math.sin(t*2.7+j));
        const l=40+8*Math.sin(j*2.9+p.x);
        g.scale(l/46,j<2?.68:j<4?.87:1);
        path('M0 1Q21 -29 48 -2Q35 -8 32 -5L30 -8L24 -5L21 -8L12 -4L10 -6L0 3Z',j<4?'#36213B':'#17112B');
        path('M0 0Q21 -29 48 -2Q22 -25 0 0','#87495599');
        for(let n=1;n<10;n++){
            const u=4.5*n,v=-.9*u*(1-u/48);
            path('M'+u+' '+v+'q7 -2 11 10l-9 -6l1 3Z',j<4?'#2B1B36':'#17112B');
        }
        g.restore();
    }
    path('M-3 -1Q-9 4 -5 10Q-2 6 -3 -1M1 0Q-1 8 4 9Q6 2 1 0','#703442');
    g.restore();
}
let activeNight = null;
// Силуэты елей рисуются только при сборке панорам. Отдельный генератор
// сохраняет положение домов, огней и отражений при изменении рисунка хвои.
function drawNightSpruce(g,x,y,h,base,light) {
    const rnd=cityRng(Math.floor(h*10781) ^ Math.round(y*613));
    const narrow=h<50, tiers=narrow ? 6 : 8+Math.floor(rnd()*3);
    const radius=(narrow ? 21 : 16)*(.88+.24*rnd());
    const lean=(rnd()-.5)*4, step=(narrow ? 76 : 74+rnd()*3)/tiers;
    const under=new Path2D(), trunk=new Path2D(), left=new Path2D(), right=new Path2D(), shade=new Path2D();
    // Ствол и узкая сердцевина под перекрывающимися лапами.
    trunk.moveTo(lean,0);
    trunk.lineTo(3.2,72); trunk.lineTo(1.05,100);
    trunk.lineTo(-1.05,100); trunk.lineTo(-3.2,72); trunk.closePath();
    for(let i=0;i<tiers;i++){
        const f=i/(tiers-1), top=i*step;
        const center=lean*(1-top/100);
        for(const side of [-1,1]){
            const needles=side===-1?left:right;
            const a=side*radius*(.29+.79*f)*(.78+.36*rnd());
            const tip=top+step*(1.55+.33*rnd())+6*f+(side===1&&i ? rnd()*3 : 0);
            const start=top+(i?rnd()*2:0);
            const point=(path,u,v)=>path.lineTo(center+a*u,v);
            needles.moveTo(center,start);
            needles.quadraticCurveTo(center+a*.26,tip-step*.42,center+a,tip);
            point(needles,.74,tip+.28);
            point(needles,.83,tip+step*.25);
            point(needles,.49,tip+step*.09);
            point(needles,.59,tip+step*.37);
            point(needles,.21,tip+step*.12);
            point(needles,.02,tip+step*.32);
            needles.lineTo(center-side*1.6,start+step*1.6);
            needles.closePath();
            under.moveTo(center,tip-step*.42);
            point(under,.74,tip+.28);point(under,.83,tip+step*.25);
            point(under,.49,tip+step*.09);point(under,.59,tip+step*.37);
            point(under,.21,tip+step*.12);point(under,.02,tip+step*.32);
            under.closePath();
            if(side===-1){
                shade.moveTo(center,start);
                shade.quadraticCurveTo(center+a*.26,tip-step*.42,center+a,tip);
                point(shade,.66,tip-.25);point(shade,.4,tip-step*.25);
                point(shade,.5,tip+.4);point(shade,.15,tip-step*.54);
                shade.closePath();
            }
        }
    }
    g.save();g.translate(x,y-h);g.scale(h/100,h/100);
    g.fillStyle=base;g.fill(trunk);g.fill(left);g.fill(right);
    g.fillStyle='#03091D38';g.fill(under);
    g.fillStyle=light;g.globalAlpha*=narrow ? .38 : .92;g.fill(shade);
    g.restore();
}

// Плоская подошва у воды, теневая грань и свет на верхней плоскости.
function shoreRocks(g,x,y,k,snow){
    g.save();g.translate(x,y);g.scale(k,Math.abs(k));
    const fill=(d,c)=>{g.fillStyle=c;g.fill(new Path2D(d))};
    fill('M-16 0Q-10 4 15 1L12 0Z','#060C22AA');
    function rock(dx,size){
        g.save();g.translate(dx,0);g.scale(size,size);
        fill('M-10 0Q-10 -3 -6 -6L-1 -8Q4 -8 6 -5L10 -1Q10 1 -10 0',snow?'#2B4465':'#1B1938');
        fill('M-10 0L-6 -5L2 -6L-2 -1Z',snow?'#527393':'#393359');
        fill('M-9 -3Q-7 -8 -2 -8Q4 -9 7 -4L2 -5Q-1 -4 -4 -5Z',snow?'#AFD1E6':'#5A527C');
        g.restore();
    }
    rock(9,.59);rock(-3,1);rock(-13,.4);
    g.fillStyle=snow?'#78B0CC91':'#9992C969';
    g.fillRect(-15,.45,21,.65);g.fillRect(7,1,8,.55);
    g.restore();
}

function nightPanorama(id, small=false, span=1000, figure=false) {
    // Два участка пустыни один над другим в одной текстуре. Пустое небо не храним.
    const packed=id==='desert' && !small && span===2000;
    const k=small ? 1 : routeDetail(packed?1000:span,660);
    if (!small && activeNight?.id===id && activeNight.span===span && activeNight.k===k) return activeNight.canvas;
    const w=(packed?1000:span)*k, h=Math.round((packed?2*DESERT_DEPTH:NIGHT_BOTTOM-NIGHT_TOP)*k);
    if(!small && activeNight?.id===id && activeNight.span===span && activeNight.k>k){
        activeNight.canvas=reducePanorama(activeNight.canvas,w,h);
        activeNight.k=k;
        return activeNight.canvas;
    }
    const sc=NIGHT_SCENES[id], {rim,light,bank}=sc;
    const c=document.createElement('canvas'), lights=[], palms=[], riverLights=[];
    c.width=w; c.height=h;
    // Для густого леса собираем статичный слой в памяти, чтобы при смене размера не пропадали части рисунка.
    const g=c.getContext('2d',id==='forest'?{willReadFrequently:true}:undefined);
    g.scale(k,k); if(!packed)g.translate(0,-NIGHT_TOP);
    let rand=cityRng(901+Object.keys(NIGHT_SCENES).indexOf(id)*61);
    const ink='#110E2B', dark='#1A1231', gold='#FFB952', cream='#FFF1BF';
    const box=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
    function stroke(x,y,xx,yy,w,col) {
        g.beginPath();g.moveTo(x,y);g.lineTo(xx,yy);g.lineWidth=w;g.strokeStyle=col;g.stroke();
    }
    function shape(d,fill,outline,sw=1) {
        const p=new Path2D(d);
        if(fill){g.fillStyle=fill;g.fill(p)}
        if(outline){g.strokeStyle=outline;g.lineWidth=sw;g.stroke(p)}
    }
    function ellipse(x,y,w,h,col) {
        g.fillStyle=col;g.beginPath();g.ellipse(x,y,w,h,0,0,2*Math.PI);g.fill();
    }
    function halo(x,y,r,col,a='80'){
        const grad=g.createRadialGradient(x,y,0,x,y,r);
        grad.addColorStop(0,col+a);grad.addColorStop(1,col+'00');box(x-r,y-r,2*r,2*r,grad);
    }
    function grad(x,y,w,h,...cols){
        const f=g.createLinearGradient(x,y,x+w,y+h);
        cols.forEach((v,i)=>f.addColorStop(i/(cols.length-1),v));return f;
    }
    function at(x,y,s,fn){g.save();g.translate(x,y);g.scale(s,s);fn();g.restore()}
    function lamp(x,y,r=1.5,col=light){
        halo(x,y,r*6,col);ellipse(x,y,r,r,col);ellipse(x,y,r*.54,r*.54,cream);
    }
    function wall(x,y,w,h,col=bank,side=ink){
        box(x,y,w,h,grad(x,y,w,0,col,dark));
        box(x+w*.76,y,w*.24,h,side);box(x,y,w,1.3,rim+'AA');box(x,y,1,h,rim+'55');
    }
    function panes(x,y,w,h,dx,dy,col=light,ratio=.4){
        for(let v=y;v<=y+h-dy*.48;v+=dy)for(let u=x;u<x+w-dx*.48;u+=dx){
            const lit=rand()<ratio;
            box(u,v,dx*.46,dy*.54,lit?(rand()<.25?cream:col):'#08082788');
            if(lit && rand()<.36)halo(u+dx*.2,v+dy*.3,dx*1.1,col,'58');
        }
    }
    function arches(x,y,n,pitch,h,col=light){
        for(let j=0;j<n;j++)at(x+j*pitch,y,1,()=>{
            g.scale(pitch/10,h/18);
            shape('M1 18V5Q1 0 5 0Q9 0 9 5V18Z',rand()<.7?col:ink);
            box(4.5,0,1,18,bank);box(0,7,10,1,bank);
        });
    }
    function cap(x,y,w,h,col){
        at(x,y,1,()=>{g.scale(w/20,h/25);
            shape('M-10 0Q-10 -16 0 -25Q10 -16 10 0Z',grad(-10,0,20,0,col,bank,dark));
            shape('M-7 0Q-7 -16 0 -25Q4 -14 5 0',null,col+'92',.8);
            box(-11,-1,22,2,light);
        });
    }
    function spire(x,y,s){
        at(x,y,s,()=>{
            wall(-11,-48,22,48);arches(-8,-43,3,5.5,13);
            box(-14,-49,28,3,light);shape('M-11 -49L0 -103L11 -49Z',ink);
            shape('M-11 -49L0 -103L-3 -49Z',rim);stroke(0,-101,0,-118,1,gold);lamp(0,-119,2);
            ellipse(0,-19,7,7,light);stroke(0,-19,0,-24,1,ink);stroke(0,-19,4,-17,1,ink);
        });
    }
    // Повторяются только мелкие детали. Башни и разводной мост рисуются один раз.
    function* along(xs) {
        for(let base=0;base<span;base+=1000)for(const x of xs)yield base+x;
    }
    // Рисуем вышедшую за край часть той же формы на противоположном краю.
    // У повторного вызова те же ветки, случайная высота и изгибы листьев.
    function wrap(x,pad,draw) {
        const base=rand, seed=Math.floor(base()*4294967296);
        rand=cityRng(seed);
        draw(x);
        if (x<pad || x>span-pad) {
            rand=cityRng(seed);
            draw(x<pad ? x+span : x-span);
        }
        rand=base;
    }
    function firefly(x,y,r,col) {
        if(small) lamp(x,y,r,col);
        else if(x>=0 && x<span) lights.push({x,y,r});
    }
    function palace(x,y,s){
        at(x,y,s,()=>{
            wall(-72,-55,144,55,bank);box(-74,-57,148,3,gold);
            for(const h of [-44,-20])arches(-68,h,17,8,15);
            wall(-26,-52,52,52,rim);arches(-21,-37,5,9,30,cream);
            shape('M-34 -51L0 -79L34 -51Z',ink,gold,2);
            ellipse(0,-62,4,4,light);
            for(const u of [-63,63]){box(u,-69,2,12,ink);lamp(u,-70,2)}
        });
    }
    function river(y,lights) {
        if(!small && (id==='forest' || id==='jungle')){
            // Вода движется под силуэтами островов, деревьев и пристани.
            g.clearRect(0,y,span,NIGHT_BOTTOM-y);
            return;
        }
        box(0,y,span,NIGHT_BOTTOM-y,grad(0,y,0,NIGHT_BOTTOM-y,bank,'#211943','#0C1028'));
        for(const x of along(lights)){
            for(let j=0;j<65;j++){
                const v=rand()*109, r=2+rand()*12;
                box(x-r/2+(rand()-.5)*(10+v*.45),y+v,r,.4+rand()*1.5,(j%4?light:rim)+(v>55?'42':'95'));
            }
        }
        for(let j=0;j<span*.87;j++)box(rand()*(span-10),y+rand()*(NIGHT_BOTTOM-y),2+rand()*8,.6+rand(),j%4?rim+'3C':light+'57');
    }
    function quay(y){
        box(0,y-6,span,8,ink);box(0,y-6,span,1.5,light);
        for(let x=10;x<span;x+=20)lamp(x,y-7,1);
    }
    function petersburg(){
        for(let x=0;x<span;x+=40){
            wall(x,304+rand()*6,40,44);panes(x+3,312,34,32,6,9,light,.52);
            box(x,304,40,2,rim);
        }
        for(const x of along([146,466]))palace(x,333,x%1000===146 ? .86 : 1.04);
        at(828,320,.82,()=>{
            wall(-65,-33,130,38);arches(-60,-29,15,8,22);
            wall(-34,-63,68,33);arches(-29,-60,10,6,21);cap(0,-64,34,38,gold);
            box(-4,-112,8,11,ink);cap(0,-111,5,8,light);stroke(0,-118,0,-129,1,gold);lamp(0,-130);
            for(const v of [-50,50])cap(v,-35,11,15,light);
        });
        spire(594,312,1.38);
        for(const x of along([281,930]))spire(x,312,x%1000===281 ? .76 : .94);
        river(351,[35,134,230,340,474,575,641,719,790,841,936]);quay(348);
        for(const x of along([164,385]))at(x,351,.86,()=>{
            for(const u of [-66,0,66])at(u,0,1,()=>{
                shape('M-33 -22H33V9H28Q0 -32 -28 9H-33Z',ink,rim,1);
                box(-33,-23,66,2,light);box(-32,-35,1,12,ink);lamp(-32,-36,1.7);
            });
        });
        at(720,323,1,()=>{
            for(const side of [-1,1]){
                g.save();g.scale(side,1);g.translate(63,0);
                box(-9,0,20,33,ink);box(-11,12,24,3,rim);box(-11,26,25,6,bank);box(-10,26,23,1,light);
                box(0,-4,120,9,dark);box(0,-4,120,2,light);
                for(let p=10;p<120;p+=24){box(p,-19,1,16,ink);lamp(p,-20)}
                g.rotate(1.05);
                shape('M0 -5H-95V1L-10 12H0Z',ink);
                for(let a=0;a<8;a++){
                    const u=-a*11;stroke(u,8-a,u-10,-4,1.5,rim);stroke(u-10,-4,u-11,7-a,1,rim);
                    lamp(u-4,-6,1.2);
                }
                box(-95,-5,96,2,light);g.restore();
            }
        });
        for(const x of along([220,576,770]))at(x,365,.74,()=>{
            shape('M-27 -4H29L22 2H-20Z',ink);box(-15,-11,28,7,bank);box(-12,-10,23,3,light);lamp(14,-10);
        });
    }
    function istanbul(){
        for(let x=25;x<span;x+=50) {
            const h=21+rand()*24;wall(x-25,345-h,50,h);cap(x,345-h,24,rand()*13+12,rim);arches(x-20,356-h,6,7,11);
        }
        for(const x of along([108,396]))at(x,342,x%1000===108 ? .67 : .9,()=>{
            wall(-70,-50,140,50);arches(-64,-38,18,7,30);
            for(const u of [-52,52])cap(u,-49,19,24,gold);
            cap(0,-51,38,53,light);stroke(0,-102,0,-115,1,rim);lamp(0,-116);
        });
        at(722,342,.92,()=>{
            for(const u of [-100,-65,65,100]){
                const h=Math.abs(u)>70?124:155;
                box(u-3,-h,6,h,grad(u-3,0,6,0,rim,bank,ink));
                for(const y of [-h+14,-h+39]){box(u-6,y,12,4,ink);box(u-6,y,12,1.3,light)}
                at(u,-h,1,()=>{shape('M-5 0L0 -35L5 0Z',ink);lamp(0,-35,1.6)});
            }
            wall(-65,-52,130,52);wall(-43,-91,86,44);
            cap(0,-92,43,43,rim);arches(-37,-87,12,6,14);
            stroke(0,-134,0,-149,2,gold);lamp(0,-150,2);
            for(const u of [-48,48])cap(u,-49,25,30,rim);
            cap(0,-49,30,31,rim);
            arches(-60,-38,15,8,23);
        });
        for(const x of along([242,547,908]))spire(x,343,x%1000===547 ? .72 : .96);
        river(349,[55,180,248,367,501,547,660,722,822,910]);quay(348);
        for(const x of along([160,471,811]))at(x,374,x%1000===471 ? .6 : .87,()=>{
            shape('M-50 -7H55L39 2H-37Z',ink);box(-40,-20,74,13,light);panes(-38,-18,72,9,6,12,ink,1);
            box(-44,-22,82,3,ink);box(-25,-29,39,7,bank);box(3,-40,7,11,gold);
            stroke(28,-22,28,-42,1,ink);lamp(28,-42);box(-36,4,61,1,cream);
        });
    }
    function paris(){
        for(let x=0;x<span;x+=50){
            const y=295+Math.round(rand()*32);
            at(x,y,1,()=>{
                wall(0,0,50,100);panes(4,6,43,80,8,12,light,.57);
                shape('M-2 0L6 -19H44L52 0Z',grad(0,-19,0,19,ink,bank));box(6,-19,38,1.3,rim);
                box(10,-27,4,14,dark);box(18,-23,4,14,dark);
                for(const u of [9,23,37]){box(u,-11,5,8,light);box(u-1,-12,7,2,dark)}
                for(let h=15;h<75;h+=24){box(0,h,50,3,ink);box(0,h,50,1,rim)}
            });
        }
        for(const x of along([132,530]))palace(x,342,x%1000===132 ? .81 : 1.01);
        for(const x of along([304,902]))at(x,319,x%1000===304 ? .65 : .9,()=>{
            wall(-52,-30,104,34);arches(-45,-26,13,7,21);cap(0,-60,24,36,light);
            wall(-23,-63,46,37);arches(-19,-56,6,6,15);
            for(const u of [-35,35])cap(u,-30,15,25,rim);
            stroke(0,-95,0,-107,2,gold);lamp(0,-108);
        });
        at(394,351,.93,()=>{
            shape('M-42 0V-101H42V0H21V-43A21 21 0 0 0 -21 -43V0Z',grad(-42,0,84,0,'#773E51','#E49A63',bank),gold,1.6);
            box(-47,-86,94,5,ink);box(-47,-87,94,2,light);box(-44,-104,88,4,gold);
            for(const u of [-38,26]){box(u,-62,12,52,ink);box(u+3,-58,4,40,light)}
            for(let u=-38;u<=38;u+=9)lamp(u,-95,1.7);
        });
        at(720,357,1,()=>{
            halo(0,-95,119,'#FF952E','49');
            for(const dir of [-1,1]){
                g.save();g.scale(dir,1);
                const beam=grad(0,-192,141,0,cream+'77',cream+'00');
                shape('M0 -196L142 -225L142 -199Z',beam);
                shape('M2 -188Q5 -81 63 0H43Q7 -80 1 -188Z',grad(0,-160,25,0,gold,'#BD5428','#FFAA41'));
                shape('M2 -188Q5 -81 63 0',null,cream,2);
                for(let j=0;j<15;j++){
                    const t=j/15,v=(j+1)/15;
                    const xx=2+6*t+55*t*t, y=-188+214*t-26*t*t, nx=2+6*v+55*v*v,ny=-188+214*v-26*v*v;
                    stroke(xx,y,nx-19*v,ny,1.35,light);stroke(xx-19*t,y,nx,ny,1,ink);
                    lamp(xx,y,1.25,gold);
                }
                g.restore();
            }
            shape('M-45 0Q0 -77 45 0',null,gold,5);
            shape('M-43 0Q0 -72 43 0',null,cream,1.4);
            for(const [w,y] of [[43,-41],[23,-90],[8,-190]]){
                box(-w,y,w*2,7,'#B85B29');box(-w-2,y-2,w*2+4,3,light);
                for(let a=-w;a<=w;a+=4)lamp(a,y+3,1.25,cream);
            }
            stroke(0,-188,0,-211,3,gold);lamp(0,-212,3,cream);
        });
        river(360,[112,260,404,551,721,902]);quay(357);
        for(let x=20;x<span;x+=40){box(x,331,2,28,ink);lamp(x+1,331,2.4)}
    }
    function venice(){
        const paint=['#AE565B','#A46B74','#4F4574','#C07654'];
        for(let x=0;x<span;x+=50){
            const y=267+Math.floor(rand()*45);
            wall(x,y,50,346-y,paint[Math.floor(rand()*4)]);
            for(let u=y+8;u<326;u+=21){arches(x+4,u,6,7,14);box(x,u+14,50,2,ink)}
            at(x,y,1,()=>{shape('M-2 0L22 -14L52 0Z',ink);box(-1,0,52,2,light);box(9,-18,4,14,dark)});
        }
        for(const x of along([138,447]))at(x,340,x%1000===138 ? .84 : .64,()=>{
            wall(-64,-70,128,70,'#E89E69');arches(-59,-60,14,8,26);arches(-61,-26,13,9,24,light);
            cap(0,-71,39,50,rim);stroke(0,-120,0,-135,2,gold);lamp(0,-136);
            for(const u of [-49,49])cap(u,-70,13,20,light);
        });
        at(720,341,.915,()=>{
            wall(11,-139,25,139,'#C36356');wall(7,-166,33,27,'#F9B47C');
            arches(10,-161,4,7,17,cream);box(6,-140,35,3,gold);
            shape('M4 -167L23 -203L43 -167Z',ink);shape('M4 -167L23 -203V-167Z',rim);
            stroke(23,-201,23,-214,1.7,gold);lamp(23,-214);
            box(10,-136,27,3,light);ellipse(21,-119,7,7,cream);
            stroke(21,-119,21,-124,1.2,ink);stroke(21,-119,25,-118,1.2,ink);
            for(let u=14;u<30;u+=5){box(u,-102,1.3,97,'#FFB46B77');panes(u+1,-94,4,88,5,18,light,.2)}
            wall(-101,-60,107,60,'#D58578');cap(-48,-81,35,36,rim);
            wall(-76,-82,56,30,bank);arches(-70,-78,9,5,13);
            cap(-83,-58,22,23,rim);cap(-14,-58,21,24,rim);
            arches(-94,-48,11,8,20);arches(-100,-21,14,7.5,20,light);
            box(-101,-26,106,3,gold);lamp(-48,-119);
        });
        river(344,[60,133,236,300,408,542,655,744,824,915]);quay(342);
        for(const x of along([211,516,801]))at(x,373,x%1000===516 ? .77 : .96,()=>{
            for(const side of [-1,1]) {
                const end=side*66;
                box(end-7,-39,14,46,ink);box(end-7,-39,2,43,rim);
                box(end-9,-42,18,4,bank);box(end-9,-42,18,1,light);
                box(end-1,-57,2,16,ink);lamp(end,-58,2);
                for(let j=0;j<20;j++)box(end-11+rand()*12,j*2+8,rand()*17,.8,rim+'77');
            }
            shape('M-72 -18Q0 -87 72 -18V4H51C42 -46 -42 -46 -51 4H-72Z',grad(0,-54,0,54,'#BD7C72',bank,ink),rim,2);
            shape('M-73 -14Q0 -78 73 -14',null,light,2);
            for(let u=-66;u<72;u+=12)lamp(u,-44+u*u/173,1.25);
        });
        for(const x of along([138,425,695,915]))at(x,382,.85,()=>{
            shape('M-43 -17Q-36 -1 39 -10L47 -19Q43 1 11 1H-19Q-41 0 -43 -17Z',ink);
            ellipse(13,-26,3.8,4.2,ink);box(9,-22,8,15,ink);
            stroke(9,-21,28,3,1.25,light);stroke(11,-19,18,-15,2,ink);lamp(-24,-9);
            shape('M-28 3H25M-22 6H14',null,rim+'77',1);
        });
    }
    function tokyo(){
        for(let x=0;x<span;x+=40){
            const y=232+Math.floor(rand()*78);
            wall(x,y,40,372-y,'#383274');panes(x+3,y+5,35,358-y,6,9,rand()<.5?rim:light);
            const neon=rand()<.5?light:rim;
            box(x,y,40,1.8,neon);box(x+30,y,1,357-y,neon+'84');
            const z=x+2+Math.floor(rand()*14);
            box(z,y+14,15,54,neon);box(z+1,y+15,13,52,bank);
            for(let u=y+19;u<y+59;u+=12){
                halo(z+7,u+4,15,neon,'68');
                box(z+4,u,7,1.6,neon);box(z+3,u+4,8,1.3,neon);
                stroke(z+8,u-2,z+5,u+8,1.6,neon);
            }
        }
        for(const x of along([135,420,835]))at(x,336,x%1000===420 ? .86 : .66,()=>{
            wall(-42,-155,84,155,bank);panes(-38,-149,57,132,7,9,light,.53);
            for(const u of [-40,19,32])box(u,-155,2,155,rim);
            box(-45,-158,90,4,light);box(-21,-167,38,9,ink);lamp(3,-168,2);
        });
        at(716,328,1,()=>{
            halo(0,-95,109,'#FF368C','43');
            for(const dir of [-1,1]){
                g.save();g.scale(dir,1);
                shape('M2 -151Q10 -42 56 0H35Q6 -50 2 -151Z','#EE3368',light,1.6);
                shape('M3 -142Q14 -44 51 0',null,cream,2.4);
                for(let j=0;j<12;j++){const v=j/12;lamp(3+50*v*v,-139+139*v,1.7)}
                g.restore();
            }
            stroke(0,-116,0,-184,3.8,light);
            for(let u=-176;u< -121;u+=10)box(-2,u,4,4,cream);
            lamp(0,-186,2.4,light);
            for(const [w,y] of [[11,-131],[24,-66]]) {
                box(-w,y,2*w,10,light);box(-w,y+2,2*w,6,bank);box(-w+.5,y+3,w*1.6,2,cream);
                halo(0,y+6,w*1.8,light);
            }
        });
        for(const x of along([268,554,935]))at(x,316,x%1000===268 ? .66 : .9,()=>{
            for(let j=0;j<4;j++)at(0,-j*24,1-j*.12,()=>{
                wall(-32,-26,64,28);arches(-25,-22,8,6,12);
                shape('M-54 -34Q-28 -29 0 -49Q28 -29 54 -34Q34 -19 0 -23Q-32 -19 -54 -34Z',ink);
                shape('M-52 -33Q0 -17 52 -33',null,light,2.2);lamp(-50,-32);lamp(50,-32);
            });
            box(-1,-130,2,39,light);lamp(0,-131);
        });
        box(0,350,span,250,grad(0,350,0,115,bank,'#522364','#140B30'));
        for(let x=0;x<span;x+=50) {
            const y=380+rand()*37;
            wall(x,y,50,600-y,bank);panes(x+3,y+4,42,90,7,10,rim);
            box(x,y,50,2,light);
        }
        for(let x=25;x<span;x+=83){
            wall(x,350,12,250,bank);
            at(x,359,1,()=>{shape('M-17 0H29L11 19H0Z',ink);box(-16,0,38,1.1,rim)});
        }
        box(0,346,span,13,ink);box(0,347,span,2,rim);
        for(let x=2;x<span;x+=125){
            box(x,326,121,19,'#9EB4E6');box(x,340,121,3,light);box(x+3,329,114,10,bank);
            for(let u=x+6;u<x+116;u+=11)box(u,330,8,7,rand()<.5?'#FFF1E3':rim);
            for(const u of [x+22,x+88]) {
                box(u,326,10,18,'#555986');box(u+1,329,8,7,bank);box(u+4,327,1,16,'#BABBE9');
                box(u-7,345,24,2,ink);
            }
        }
    }
    function manhattan(){
        for(let x=0;x<span;x+=40){
            const y=240+rand()*84;
            wall(x,y,40,122,'#1A3E6A');panes(x+3,y+5,34,350-y,6,7,rand()<.5?rim:light,.49);
            box(x+6,y-9,15,9,ink);stroke(x+7,y-24,x+7,y,1,bank);lamp(x+7,y-25,1,'#FF7474');
        }
        for(const x of along([114,297,398,573,935]))at(x,348,.56+rand()*.53,()=>{
            wall(-28,-119,56,120,'#335E95');wall(-19,-135,38,17,bank);
            for(let u=-24;u<19;u+=7){box(u,-111,1,107,rim);panes(u+2,-109,6,104,5,8,light)}
            box(-30,-121,60,3,light);box(-21,-136,42,2,light);
            stroke(-7,-135,-7,-155,1,light);lamp(-7,-156,1.7,'#FF7972');
        });
        at(721,348,1,()=>{
            for(const d of [-1,1]){
                g.save();g.scale(d,1);
                shape('M12 0L45 0L134 -211L91 -218Z',grad(0,-202,0,180,'#B4F4FF00','#B4F4FF55'));
                g.restore();
            }
            wall(-35,-115,70,115,'#374D7C');
            for(let j=0;j<4;j++){
                const w=27-j*5,y=-141-j*13;
                wall(-w,y,2*w,32,'#374D7C');box(-w,y,w*2,2,light);
            }
            for(let u=-27;u<32;u+=7){
                box(u,-109,1.5,106,u%2?light:rim);
                panes(u+2,-108,4,103,5,6,light,.34);
            }
            for(let j=0;j<4;j++) {
                const w=27-j*5,y=-141-j*13;
                box(-w,y,2*w,1.3,light);
                panes(-w+3,y+4,2*w-4,9,5,6,light,.8);
            }
            box(-5,-194,10,12,grad(-5,0,10,0,light,cream,rim));box(-7,-185,14,3,light);stroke(0,-194,0,-215,3,rim);lamp(0,-215,2.4,'#FF5458');
            wall(50,-103,48,103,'#155883');panes(54,-99,40,101,6,7,rim);
            shape('M50 -103L98 -103L84 -149L65 -149Z',ink,rim,1);
            for(let v=0;v<4;v++){const w=23-3*v;at(74,-101-11*v,1,()=>{g.scale(w/20,1);shape('M-20 0L0 -29L20 0',null,light,2)})}
            stroke(74,-161,74,-187,1.6,light);lamp(74,-187);
        });
        river(349,[74,185,334,412,488,615,721,795,938]);quay(348);
        for(const x of along([193,574,854]))at(x,363,.86,()=>{
            shape('M-24 0H24L19 4H-18Z',dark);box(-15,-5,28,4,light);lamp(-10,-5);
        });
    }
    function jungle(){
        // Влажные горы вдали, скалы и два каскада над лагуной.
        function grove(x,y,r,base,top){
            ellipse(x,y,r,r*.73,base);
            for(let j=0;j<7;j++){
                const a=j*.52;
                ellipse(x+.8*r*Math.cos(a),y-.5*r*Math.sin(a),r*.4,r*.36,top);
            }
        }
        // Склоны расходятся над водопадами. Профиль замыкается через 1000 единиц.
        const slopes=[
            [[0,214],[56,188],[135,233],[190,204],[220,162],[244,154],[270,173],[284,209],[340,225],[402,192],[480,214],[542,163],[572,177],[625,211],[681,189],[749,222],[824,179],[853,150],[881,163],[918,195],[960,206],[1000,214]],
            [[0,244],[103,202],[168,234],[229,218],[321,267],[418,192],[449,186],[487,233],[558,216],[636,249],[706,268],[785,233],[836,208],[897,226],[953,195],[1000,244]],
            [[0,263],[84,248],[134,211],[183,220],[252,286],[351,312],[425,262],[514,236],[578,198],[618,223],[646,254],[739,293],[822,264],[886,218],[946,252],[1000,263]]
        ];
        slopes.forEach((points,i)=>{
            const rng=cityRng(421+i),edge=[];
            for(let j=1;j<points.length;j++){
                const [a,h]=points[j-1],[b,k]=points[j];
                for(let x=a;x<b;x++){
                    const f=(x-a)/(b-a);
                    edge.push(h+(k-h)*f*f*(3-2*f)+
                        2*sinusoid(x,27)+1.2*sinusoid(x,63)+rng()*(1+i));
                }
            }
            function sinusoid(x,n){return Math.sin(x*Math.PI*2*n/1000)}
            let path='M0 386';
            for(let x=0;x<=span;x++)path+='L'+x+' '+edge[x%1000].toFixed(1);
            shape(path+'V386Z',grad(0,160+i*28,0,110,...[
                ['#182C49','#30546B'],['#153449','#30616E'],['#103342','#175063']
            ][i]));
        });
        // Тонкие стволы и зонтичные кроны на ближнем склоне.
        for(const x of along([83,167,206,425,458,547,595,623,814,902,925])){
            const rng=cityRng(193+x%1000);
            at(x,238+rng()*38,.55+rng()*.52,()=>{
                shape('M-6 147Q1 55 -5 26L-25 8L-5 21L-9 0L-1 20L19 5L0 27L5 147Z','#0C2C3D');
                for(const [u,v] of [[-20,6],[12,3],[-5,-6]]){
                    at(u,v,.7+rng()*.4,()=>{
                        shape('M-21 1Q-20 -6 -14 -5Q-11 -12 -3 -9Q6 -14 10 -7Q19 -7 20 1Q14 5 7 3Q1 8 -6 4Q-16 7 -21 1','#0D303D');
                        shape('M-18 -3Q-14 -7 -12 -5Q-10 -11 -4 -9Q4 -14 10 -7L2 -8L-7 -5L-9 -6Z','#19474E');
                    });
                }
            });
        }
        box(0,328,span,60,grad(0,328,0,60,'#15455B','#0E2E44'));
        for(let x=0;x<span;x+=15) {
            const y=328+12*Math.sin(x*Math.PI/125);
            wrap(x,50,u=>grove(u,y,38,'#15455B','#206777'));
        }
        for(const x of along(FALLS))at(x,0,1,()=>{
            const y=fallLip(x);
            shape('M-166 390L-118 314L-107 '+y+'H91L128 351L164 390Z',grad(0,y,0,150,'#164F59','#081B35'));
            for(let u=-105;u<=95;u+=17) {
                const h=65+rand()*55;
                shape('M'+u+' '+y+'l14 3 2 '+h+' -8 12 -5 -18Z',grad(0,y,0,h,u%2?'#1B545B':'#153F52','#10244000'));
            }
            const channels=streamsAt(x);
            for(const [u,w] of channels)at(u,y,1,()=>{
                const h=386-y;
                g.scale(w,h);
                shape('M0 .04Q.01 -.017 .15 -.018Q.43 -.032 .61 -.021T.96 -.012Q1 -.005 1 .04C.94 .36 .94 .64 1.13 1H-.12Q.04 .56 0 .04Z',
                    grad(0,0,0,1,'#78C7C6','#267E95','#245A80','#6BB8BF'));
                shape('M0 .04Q.01 -.017 .15 -.018Q.43 -.032 .61 -.021T.96 -.012Q1 -.005 1 .04Q.8 .006 .54 .013T0 .04Z','#CFFFF49A');
                shape('M.07 .01Q.04 .38 -.07 1H.17L.13 .05ZM.9 .05L.83 1H1.05Z',grad(0,0,0,1,'#EDFFFB9B','#E7FFF629','#BAFFF797'));
                for(let j=0;j<12;j++)box(.04+rand()*.9,.02,.012+rand()*.035,.94,grad(0,0,0,1,'#E7FFF749','#7FF7FC10','#8DE6F250'));
                if(small)for(let j=0;j<14;j++)box(rand()*.94,.08+rand()*.7,.04,.16,'#EEFFFF80');
            });
            // Разделяем уступы и растительность, оставляя тень между полками.
            const seed=cityRng(x%1000+433);
            function foliage(x,y,s){
                at(x,y,s,()=>{
                    for(const angle of [-1.23,.9,-.51,.44,-.92,.1]){
                        g.save();g.rotate(angle);g.scale(.84,.72+seed()*.5);
                        shape('M0 0C-6 -15 -10 -27 4 -36Q11 -34 9 -26L5 -22L9 -24Q8 -12 0 0Z',grad(0,-36,0,36,angle<0?'#208474':'#186957','#092F38'));
                        shape('M0 0Q-1 -22 4 -36Q1 -22 0 0','#47957D');
                        g.restore();
                    }
                });
            }
            function fern(u,v,k,flip){
                at(u,v,k,()=>{
                    g.scale(flip,1);
                    for(const a of [-.72,-.21,.26,.81,1.22]){
                        g.save();g.rotate(a);
                        shape('M0 0Q-5 -19 6 -29Q-1 -14 0 0Z','#20816B');
                        for(let i=0;i<5;i++){
                            const z=-4-4*i;
                            at(.13*i*i-1,z,1-i*.1,()=>{
                                shape('M0 0Q-6 -1 -7 -6Q-2 -6 0 0Z','#146054');
                                shape('M0 0Q2 -6 8 -6Q6 -1 0 0Z','#1C705E');
                            });
                        }
                        g.restore();
                    }
                });
            }
            for(const dir of [-1,1])at(0,y,1,()=>{
                g.scale(dir,1);
                const edge=dir<0?37:34;
                const end=386-y;
                const step=dir<0?23:34;
                at(edge,0,1,()=>{
                    shape('M0 2L9 -6L49 -7L68 0L82 57L109 '+end+'H12L10 81L4 66L7 29Z',
                        grad(0,0,0,end,'#184554','#103149','#091E37'));
                    shape('M0 2L8 4L11 37L9 48L15 69L13 98L5 63L7 29Z','#216071');
                    shape('M12 9L34 7L26 27L22 48L17 43L19 17Z','#0B263B');
                    shape('M38 5L60 2L68 38L54 59L51 44L36 51L43 24Z','#123049');
                    for(const [u,v,w] of [[6,step+21,28],[33,step,37],[17,step+57,48],[55,step+40,26]]){
                        if(v>end-12)continue;
                        at(u,v,w/34,()=>{
                            shape('M-2 0L4 -4L30 -6L35 0L26 6L23 22L17 12L4 18Z','#0B243C');
                            shape('M-2 0L4 -4L30 -6L35 0L16 2Z','#20525C');
                            shape('M-2 0L16 2L9 10L7 20L3 10Z','#194356');
                            if(seed()>.25){
                                for(let j=0;j<5;j++)ellipse(j*5+4,-3-seed()*3,6,3+seed()*2,'#0B4645');
                                fern(14,-4,.56,dir);
                            }
                        });
                    }
                    shape('M-3 0L2 -6L24 -8L40 -6L64 -9L76 -5L68 5L53 8L22 5L8 9Z','#082A37');
                    shape('M-3 -1Q3 -10 14 -9L26 -12L45 -8L66 -13L76 -6L45 -1L22 -3L6 3Z','#136050');
                    for(let j=0;j<10;j++){
                        const u=3+j*7;
                        ellipse(u,-7-seed()*5,6+seed()*3,3+seed()*4,j%3?'#105146':'#146252');
                    }
                    fern(12,-7,.6+seed()*.24,1);fern(53,-9,.82+seed()*.2,-1);
                    for(const u of [13,40,58]){
                        const length=15+seed()*39;
                        at(u,-4,1,()=>{
                            shape('M0 0q-6 '+length*.54+' 0 '+length,null,'#072B36',1.25);
                            for(let a=5;a<length-3;a+=5){
                                g.save();g.translate(-12*a/length*(1-a/length),a);g.scale(a%2?1:-1,1);
                                shape('M0 0Q8 -1 5 7Q0 5 0 0Z',a%2?'#116052':'#0B483F');g.restore();
                            }
                        });
                    }
                    // Ступени у подножия уходят в воду по обе стороны струи.
                    at(0,end,1,()=>{
                        shape('M5 0L13 -12L25 -15L34 -31L49 -35L62 -60L88 -62L109 -26L123 1Z',grad(0,-62,0,62,'#123D4A','#061930'));
                        shape('M13 -12L25 -15L34 -31L49 -35L80 -31L42 -26L34 -13L53 -11Z','#1A4553');
                        shape('M53 0L67 -22L93 -27L109 -16L118 0Z','#08192E');
                        shape('M60 -11L67 -22L93 -27L80 -21L73 -14Z','#193648');
                        shape('M6 0L13 -10L31 -9L41 0Z','#0C2639');
                        foliage(53,-32,dir<0?.69:.46);foliage(84,-57,dir<0?.68:.88);
                        fern(67,-28,.54,-1);
                    });
                    foliage(dir>0?40:32,-8,dir>0?.92:.72);
                    foliage(58,step-4,.42);
                    if(dir<0)leaves(33,-7,.57,true);
                });
            });
            for(let i=1;i<channels.length;i++)at(channels[i][0]-4,y,1,()=>{
                shape('M-8 0L-4 -5L2 -7L8 -3L5 3L1 7L-4 4Z','#10364B');
                shape('M-8 0L-4 -5L2 -7L8 -3L3 -4L0 -2Z','#379084');
                ellipse(-1,-5,4,1.7,'#1B6C5B');
            });
            for(let j=0;j<8;j++)ellipse(-34+rand()*61,385-rand()*3,7+rand()*9,3+rand()*3,'#9AF9F99A');
        });
        river(386,[]);
        if(small)for(const x of along([320,720]))halo(x,386,64,rim);
        function palm(x,y,s,flip){
            at(x,y,s,()=>{
                g.scale(flip,1);
                shape('M-10 0Q-3 -86 32 -135L37 -132Q11 -84 8 0Z',grad(0,-132,0,132,'#104449','#102638','#070F27'));
                shape('M36 -132Q10 -78 8 0L3 0Q5 -72 36 -132Z','#245258');
                for(let j=1;j<10;j++){
                    const u=j/10,w=8-5*u;
                    at(34*u*u+1*u,-132*u,1,()=>shape('M-'+w+' -2 Q0 2 '+w+' -3 L'+(w-.4)+' 0 Q0 4 -'+w+' -2Z','#07172D99'));
                }
                if(small)palmCrown(g,34,-132,1,1);
                else if(x>=0&&x<span)palms.push({x:x+34*s*flip,y:y-132*s,s,flip});
            });
        }
        // Низкие прибрежные листья с центральной прожилкой и редкими соцветиями.
        function leaves(x,y,k,blossom){
            at(x,y,k,()=>{
                for(let j=-3;j<=3;j++){
                    g.save();g.rotate(j*.4);
                    const h=.68+.3*Math.cos(j*2.4+x);
                    g.scale(h,h);
                    shape('M0 0Q-14 -23 2 -38Q14 -16 0 0Z',j%2?'#0B4748':'#0A343C');
                    shape('M0 0Q-9 -26 2 -38Q-2 -19 0 0Z',j%2?'#157066':'#14534E');
                    g.restore();
                }
                if(blossom){
                    stroke(0,0,6,-29,1.4,'#308779');
                    shape('M4 -16Q-3 -19 -4 -26L5 -22L3 -33L8 -26L15 -30Q13 -21 4 -16Z','#B2576C');
                    shape('M4 -23L3 -33L8 -26L14 -30L8 -22Z','#F3A362');
                }
            });
        }
        for(const a of along([100,502,920]))wrap(a,202,x=>{
            const y=392+rand()*18;
            ellipse(x,y,109,9,'#06172B');
            const local=cityRng(a%1000+408);
            palm(x-40,y,.74+rand()*.21,1);palm(x+64,y,.47+rand()*.16,-1);
            for(let j=-90;j<91;j+=12){
                const h=10+rand()*10;
                grove(x+j,y-5-rand()*7,h,'#06182A','#0A343A');
                leaves(x+j,y-3,.35+local()*.64,j===-54||j===42);
            }
            for(let i=0;i<13;i++){
                const u=x-99+16*i+local()*6,v=y-1+local()*5;
                at(u,v,.53+local()*.66,()=>{
                    shape('M-15 0L-8 -9L3 -12L10 -9L16 0Z','#081B31');
                    shape('M-15 0L-8 -9L3 -12L10 -9L-4 -7Z','#193747');
                });
            }
            for(let j=0;j<26;j++)firefly(x+(rand()-.5)*200,y-12-rand()*71,.55+rand(),light);
        });
    }
    function forest(){
        // Несколько рядов сосен по краям туманной долины.
        const pine=(x,y,h,col,lit)=>drawNightSpruce(g,x,y,h,col,lit);
        for(let band=0;band<3;band++) {
            const base=334+band*24;
            const col=['#28234D','#181D41','#0F1230'][band];
            box(0,base,span,405-base,col);
            for(let x=0;x<span;x+=5+rand()*12){
                const hill=(1+Math.cos(x*Math.PI/250+band*.8))*23;
                wrap(x,42,u=>pine(u,base,45+hill+rand()*(40+band*22),col,rim+'17'));
            }
            // Неровный подлесок прячет прямую линию берега между стволами.
            const young=cityRng(879+band);
            for(let u=0;u<span;u+=6+young()*7){
                const h=14+young()*24;
                pine(u,base+2,h,col,rim+'17');
                if(u<h*.3)pine(u+span,base+2,h,col,rim+'17');
                if(u+h*.3>span)pine(u-span,base+2,h,col,rim+'17');
            }
            box(0,base-90,span,96,grad(0,base-90,0,96,'#BEB4FF00','#9989DB32'));
        }
        river(390,[667,692,727,748]);
        box(0,378,span,31,grad(0,378,0,31,'#BCBFFF00','#A999DC22','#B9ADFF00'));
        if(small)for(const x of along([815])) {
            for(let i=0;i<130;i++){
                const v=rand()*139;
                box(x+(rand()-.5)*(45+v*.45),394+v,rand()*17,1,'#C0D2FF7D');
            }
        }
        for(const u of along([161,645]))wrap(u,200,x=>{
            const y=390;

            for(let j=-150;j<125;j+=16+rand()*16) {
                if (u%1000>400 && j>0) continue;
                pine(x+j,y,76+rand()*135,'#080C22','#111837');
            }
        });
        // У настилов берег отступает. Мысы продолжают сушу между домами.
        const edge=[],ridge=[],shelf=[],shadow=[];
        const capes=[[35,65,8],[133,58,5],[386,78,10],[491,33,4],[620,26,3],[881,66,8],[947,38,5]];
        const coast=x=>{
            let depth=0;
            for(const [center,rise,h] of capes){
                const d=Math.abs(x%1000-center);
                const f=Math.min(d,1000-d)/rise;
                if(f<1)depth+=h*(1-f*f)**2;
            }
            return 390.8+depth+.45*Math.sin(x*Math.PI/25);
        };
        for(let x=0;x<=span;x++){
            const t=x*Math.PI/500,y=coast(x);
            const top=385+1.6*Math.cos(9*t)+1.1*Math.sin(24*t);
            edge.push([x,y]);shadow.push([x,y+.85]);
            ridge.push([x,top]);shelf.push([x,top+1.4+.8*Math.sin(13*t)]);
        }
        ridge.reverse();
        for(const [line,color] of [[shadow,'#08091D99'],[edge,grad(0,384,0,14,'#2C274C','#191535','#0D0E25')],[shelf,'#3A335E']]){
            g.beginPath();
            for(const [x,y] of line)g.lineTo(x,y);
            for(const [x,y] of ridge)g.lineTo(x,y);
            g.closePath();g.fillStyle=color;g.fill();
        }
        for(const x of along([37,376,621,909])){
            shoreRocks(g,x,coast(x)+1,x%1000===621?.54:x%2?1:-.87,false);
        }
        // Затемняем дальний берег до отрисовки освещённого дома и окон.
        box(0,200,span,400,grad(0,200,0,400,'#03062300','#04061C65','#03061D33'));
        for(const home of FOREST_HOMES)for(const x of along([home.x]))at(x,389,home.k,()=>{
            const {windows,attic,chimney:[cx,cy],lamp:porch}=home;
            halo(0,-24,102,'#FF9340','28');
            if(!porch){
                // Высокий шалаш и низкая сторожка с асимметричной крышей.
                ellipse(4,2,69,4,'#080B2480');
                box(-62,-5,130,6,ink);box(-62,-5,130,1.3,'#846078');
                for(const u of [-55,-32,36,58])box(u,0,4,7,ink);
                // У шалаша узкая труба за коньком, у сторожки короткая каменная.
                at(cx,cy,1,()=>{
                    if(attic){
                        box(-3.5,0,7,16,grad(-3.5,0,7,0,'#302138','#503647','#201932'));
                        box(-5,0,10,2.4,'#19152D');box(-4.5,0,9,.8,'#756179');
                        box(-3.8,4,7.6,1,'#261B34');
                    }else{
                        shape('M-4.5 0H4L5 17H-5Z','#34253D');
                        box(.5,0,3.8,14,'#211932');
                        box(-6,0,12,3,'#211932');box(-5,0,10,1,'#6B5872');
                    }
                });
                if(small)for(let j=0;j<5;j++)halo(cx+Math.sin(j)*4,cy-5-j*6,7+j,'#EFDFFF','36');
                const wood=grad(0,-62,0,60,'#241833','#824139','#48243C');
                if(attic){
                    shape('M0 -90H21L61 -4H39Z',grad(0,-90,0,86,'#39304D','#17132F'));
                    shape('M-40 -5L0 -87L40 -5Z',wood);
                    for(let j=0;j<11;j++){
                        const w=36-j*2.7;
                        stroke(-w,-9-6*j,w,-9-6*j,1.3,'#180F2D99');
                        stroke(4+3.3*j,-82+7*j,24+3.3*j,-82+7*j,1,ink);
                    }
                    shape('M-46 -4L0 -94L46 -4H37L0 -78L-37 -4Z',ink);
                    stroke(-37,-5,0,-78,1,'#C67A67');
                    box(-6,-29,12,24,'#2C1B33');lamp(2,-16,1.1);
                }else{
                    shape('M-50 -5V-42L19 -58L50 -38V-5Z',wood);
                    for(let j=0;j<6;j++)stroke(-50,-9-5*j,50,-9-5*j,1.2,'#170922A8');
                    shape('M-58 -48L19 -63L58 -38L51 -35L18 -52L-58 -38Z',ink);
                    box(0,-32,13,27,'#301B34');lamp(8,-18,1.4);
                }
            }else{
                // Бревенчатый дом, затенённый свес и настил над водой.
                ellipse(14,3,87,3.8,'#080B2480');
                for(const u of [-69,-36,-8])box(u,1,3,6,ink);
                for(let i=0;i<5;i++)box(9+i*21,-3,3,9+rand()*2,ink);
                box(-76,-4,184,6,'#110F29');box(-74,-4,181,1,'#655271');
                for(let i=0;i<17;i++)stroke(-73+10*i,-4,-70+10*i,-2,.75,ink);
                if(small)for(let j=0;j<6;j++)halo(cx+Math.sin(j*.9)*4,cy-4-j*6,7+j,'#EFDFFF','36');
                shape('M-54 -4V-44L-21 -81L12 -44V-4Z',grad(0,-62,0,64,'#291D3E','#75383E','#3E2541'));
                box(12,-44,44,40,grad(12,0,44,0,'#52253F','#331F46'));
                for(let j=0;j<7;j++){
                    stroke(-54,-5-j*6,56,-5-j*6,1.3,'#170922A8');
                    stroke(-53,-4-j*6,11,-4-j*6,.65,'#D9856475');
                }
                box(12,-44,44,11,grad(0,-44,0,11,'#1A0D33D0','#1A0D3300'));
                for(const z of [-55,10,54])box(z,-42,3,38,'#321A33');
                shape('M-21 -82H27L65 -40H13Z',grad(0,-82,0,42,'#252240','#191835','#100D25'));
                for(let j=1;j<6;j++){
                    const v=-82+j*7;
                    stroke(-21+6*j,v,27+j*6.3,v,.85,'#100E2C99');
                    for(let l=0;l<3;l++)stroke(-17+6*j+l*15,v,-11+6*j+l*15,v+7,.6,'#14123080');
                }
                // Мягкая тень по скату, отражение тёплого окна и холодный кант оголовка.
                at(cx,cy,1,()=>{
                    shape('M-5 11H4L8 16H-2L-9 12Z',grad(-2,11,0,6,'#0D0A2199','#100D251C'));
                    shape('M-4 1H4V14H-.5L-4 10.2Z',grad(0,1,0,13,'#261C35','#452F43','#33253C'));
                    box(-.5,2,4.5,12,grad(0,2,0,12,'#201A34','#2C253E','#211A34'));
                    for(const y of [5,8,11])stroke(y===11?-2.8:-4,y,4,y,.58,'#160E2377');
                    stroke(-3.7,5,-3.7,10,.65,'#A06F6166');
                    shape('M-5 10L-1 14H4.4L5.5 15.4H-1.6L-5.8 10.7Z','#18142F');
                    stroke(-1,14,4.2,14,.62,'#69536B8C');
                    box(-5.4,0,10.8,2.5,'#19152E');
                    box(-5.4,0,10.8,.85,grad(-5.4,0,11,0,'#6F5261','#8B7580','#615B75'));
                });
                shape('M-65 -38L-21 -86L21 -38H12L-21 -75L-55 -38Z','#15112C');
                box(19,-41,46,3,'#100D27');
                stroke(-54,-38,-21,-75,1,'#CA876C77');
            }
            for(const u of windows){
                halo(u+5,-22,23,'#FF9D44','89');
                box(u-1,-31,13,20,'#31162F');
                box(u,-30,11,18,grad(u,-30,0,18,'#FFBA68',cream,'#FFDA84'));
                stroke(u+5,-30,u+5,-12,1.2,bank);stroke(u,-23,u+11,-23,1.1,bank);
                box(u-2,-12,15,1.5,'#8C5151');box(u-1,-11,13,1.7,'#311530');
            }
            if(attic){
                const [a,b]=attic;
                ellipse(a,b,7,7,'#412540');lamp(a,b,5);
                stroke(a,b-5,a,b+5,1.1,bank);stroke(a-5,b,a+5,b,1.1,bank);
            }
            if(porch){
                box(92,-13,3,12,ink);box(90,-15,7,7,'#412C47');
                lamp(porch,-12,2.4);shape('M89 -15L93 -19L98 -15Z',ink);
            }
            if(small)for(let j=1;j<home.roof.length;j++)if(!porch||j!==2)stroke(...home.roof[j-1],...home.roof[j],1.1,MOON_COL.y.glow);
        });
        for(const x of along([149,443,602,914])){
            for(let j=0;j<25;j++)firefly(x+(rand()-.5)*122,389-rand()*64,.5+rand()*.9,'#FFE373');
        }
        for(const a of along(figure?[84,893]:[84,438,893]))wrap(a,125,x=>{
            ellipse(x,510,118,22,'#080B24');
            for(let j=0;j<4;j++)pine(x+rand()*74-42,505,118+rand()*127,'#070B24','#101838');
            for(let j=0;j<74;j++){
                const u=x+rand()*167-83;
                stroke(u,511,u+(rand()-.5)*16,487+rand()*22,2,'#090D28');
                if(j%8===0)firefly(u,466+rand()*25,.85,'#FFC853');
            }
        });
        box(0,498,span,104,grad(0,498,0,104,'#0A0B2600','#080B22'));
    }

    function desert(){
        const {sin,cos,abs,PI}=Math;
        const line=(d,c,w=1)=>shape(d,null,c,w);
        const dusk='#1B1330',rose='#BA715A',amber='#FFB65C';
        function oval(x,y,w,h,col){
            g.save();g.translate(x,y);g.scale(w,h);halo(0,0,1,col,'B5');g.restore();
        }
        // Скальные уступы на горизонте. Два плана растворяются в вечернем мареве.
        box(0,270,span,112,grad(0,270,0,112,'#71367800','#A4587526','#F69A623B'));
        for(let i=0;i<2;i++){
            let d='M0 370';
            for(let x=0;x<=span;x+=10){
                const y=332+12*i+9*sin(x*PI/125+i*3)+6*cos(x*PI/100+i);
                d+='L'+x+' '+y;
            }
            shape(d+'V380H0Z',i?'#302243':'#352A4C');
        }
        // Сохраняем координаты источников, а не яркость всех пикселей берега.
        function glint(x,width,intensity){
            if(!small && x>=0 && x<span)riverLights.push({x,width,intensity});
        }
        function pyramid(x,y,s){
            glint(x,14*s,.31*s);
            at(x,y,s,()=>{
                const faces=['M0 -94L-94 -5L-18 0Z','M0 -94L-18 0L93 -6Z'];
                for(let j=0;j<2;j++){
                    const p=faces[j];
                    shape(p,j?grad(-10,-94,32,93,'#D89466','#815054','#4A2C44'):grad(0,-95,0,91,'#54345A','#211839','#1D1633'));
                    g.save();g.clip(new Path2D(p));
                    for(let n=0;n<27;n++){
                        const v=-92+n*3.55,dv=j?-.055:.065;
                        stroke(-96,v-96*dv,96,v+96*dv,.53,'#170D273B');
                        for(let u=-96+rand()*9;u<96;u+=6+rand()*7){
                            box(u,v+u*dv+.5,2+rand()*5,rand()+.48,rand()<.52?'#FFD09E28':'#230D282D');
                        }
                    }
                    g.restore();
                }
                g.save();g.clip(new Path2D(faces[1]));oval(7,-2,76,30,'#8E4238');g.restore();
                // Ребро заканчивается под золотой верхушкой, без острого стыка над ней.
                line('M-18 0L-2.106 -83M11.625 -83L93 -6','#F4A964AD',1.05);
                shape('M-11.62 -83L0 -94L11.625 -83L-2.106 -83Z','#FFDA85');
                shape('M-11.62 -83L0 -94L-2.106 -83Z','#AA6150');
                halo(1,-91,11,'#FFB354','52');
            });
        }
        let edge='M0 364';
        for(let x=0;x<=span;x+=4)edge+='L'+x+' '+(343+4*sin(x*PI/100)+2*cos(x*PI/50));
        shape(edge+'V365H0Z',grad(0,338,0,27,'#784253','#291731'),'#A4696277',.65);
        for(let j=0;j<span;j+=2+rand()*6)box(j,352+rand()*8,rand()*8+1,.6,'#FFB76D29');
        for(const [x,y,s] of [[134,353,.79],[262,356,.49],[540,353,.39],[656,355,.78],[811,352,.44],[1324,354,.78],[1471,357,.60],[1780,351,.47]]){
            if(x>span)continue;
            oval(x-10,y,106*s,4,'#1B122C');pyramid(x,y,s);
        }
        // Дома из глины, купола и обелиски в полосе дальнего берега.
        for(const x of [45,341,491,861,1078,1239,1547,1889]){
            for(let i=0;i<11;i++){
                const u=x+i*8-40,v=344+rand()*14;
                if(i%4===0)ellipse(u+5,v,5,5,'#2A1D34');
                box(u,v,11,364-v,'#251A35');box(u+8,v,3,364-v,'#553249');
                box(u,v-1,12,1,'#975453');
                if(rand()>.26){box(u+4,v+3,2,3,'#FEAC5E');halo(u+5,v+4,7,'#FF8D36','74')}
            }
            at(x+12,360,.74,()=>{
                shape('M-4 0L-2 -37L0 -42L2 -37L4 0Z','#1D132C');
                line('M0 -42L2 -37L4 0','#B87953',1);
                shape('M-2 -37L0 -42L2 -37Z','#F9BD67');
            });
        }
        // Террасы старого города. Ряды плоских крыш с тёплыми окнами.
        function quarter(cx,scale){
            for(const u of [-79,-35,31,85])glint(cx+u*scale,8*scale,.35*scale);
            if(cx===1008)glint(cx-7,12,.43);
            at(cx,362,scale,()=>{
                const r=cityRng(307+cx);
                halo(6,-35,71,'#D57550','48');
                function block(x,y,w,h,top,face,side){
                    box(x,y,w,h,face);box(x+w*.72,y,w*.28,h,side);
                    box(x-.5,y-.5,w+1,1.1,top);
                    for(let u=x+2;u<x+w-2;u+=4){
                        for(let v=y+3;v<y+h-2;v+=5){
                            const light=r()>.81;
                            box(u,v,1.35,2.4,light?'#F4AF62':'#1F18346B');
                            if(light)halo(u+.5,v+1,4,'#FFA043','45');
                        }
                    }
                }
                for(let z=0;z<3;z++){
                    const base=-25+z*13;
                    for(let x=-131;x<127;){
                        const w=12+r()*12,h=6+r()*7+(1-z*.35)*18*(1-abs(x)/133);
                        const y=base-h+abs(x)*.22;
                        if(y<-4 && !(z>0 && x<18 && x+w>-30)){
                            if(r()<.18)ellipse(x+w*.48,y,w*.38,w*.32,'#463354');
                            block(x,y,w,1-y,['#976166','#AB6C5F','#97504E'][z],['#4B3757','#463050','#291E39'][z],['#765069','#754352','#603749'][z]);
                        }
                        x+=w-.7;
                    }
                    if(z===0 && cx===1008){
                        box(-30,-48,48,42,grad(-30,0,48,0,'#2F253E','#604052','#392A44'));
                        for(let q=-27;q<16;q+=6){
                            shape('M'+q+' -34v-6q2 -6 4 0v6Z','#211935');
                            box(q+1,-41,1.8,5,'#DA9359');
                        }
                        box(-30,-32,48,1,'#C77A53');
                        shape('M-16 -10V-22Q-7 -37 3 -22V-10Z','#25142B','#AE694C',1);
                        shape('M-12 -11V-21Q-7 -32 -1 -21V-11Z',grad(0,-26,0,15,'#753841','#FAB254'));
                        for(const u of [-26,-20,6,12]){
                            box(u,-30,1.3,17,'#8E544B');
                            box(u-1,-31,3.3,1.4,'#C78158');
                        }
                        stroke(-7,-25,-7,-11,1,'#794137');
                        halo(-7,-15,14,'#FFA335','55');
                        box(-31,-47,50,1,'#C77A53');
                        box(-24,-54,36,8,'#89504B');
                        shape('M-25 -53C-25 -65 -13 -69 -6 -76C1 -69 13 -65 13 -53Z',grad(-25,-55,39,0,'#784057','#C7794A','#EAB46A','#A05646'),dusk,.8);
                        line('M-6 -76Q3 -66 3 -54M-6 -76Q-15 -66 -15 -54','#FFD98D88',.88);
                        stroke(-6,-76,-6,-81,1,'#FFC479');lamp(-6,-80,.91,amber);
                        for(let k=-23;k<=9;k+=4)box(k,-51,2,4,'#2C1C3B');
                        for(const [u,h] of NILE_TOWERS){
                            block(u,-h,6,h-15,'#C07762','#382340','#986050');
                            box(u-2,-h,10,2,'#C4785C');
                            shape('M'+u+' '+(-h)+'l3 -10l3 10Z','#56334B','#A46B6166',.6);
                            lamp(u+4,-h+4,1,amber);
                        }
                    }
                }
                if(cx!==1008){
                    for(const k of [-32,6,35]){
                        const v=k===6?-38:-26;
                        box(k,v,15,-v,'#422B40');box(k+11,v,4,-v,'#9D5A49');
                        shape('M'+k+' '+v+'q7 -21 15 0Z','#996056');
                        box(k-1,v,17,1.3,'#DA855B');
                        for(let i=0;i<3;i++)lamp(k+3+i*4,v+4,1,amber);
                    }
                }
                for(const u of [-83,-78,-39,-36,23,26,57,99]){
                    ellipse(u,-18,2.4,8+r()*7,'#1A1931');
                }
                box(-104,-11,211,12,grad(0,-11,0,13,'#573048','#23182F'));
                for(let x=-103;x<101;x+=8){
                    shape('M'+x+' 0v-5q3 -7 6 0v5Z','#1C142C','#9F5D4666',.72);
                    if(r()<.34)lamp(x+3,-3,.72,amber);
                }
                for(let x=-103;x<106;x+=5)box(x,-13,3,3,'#6B3C4B');
                for(const u of [-85,-41,25,79]){
                    block(u,-17,13,18,'#CA7B5D','#583045','#87494A');
                    for(let j=0;j<3;j++)box(u+j*5,-20,3,3,'#683845');
                    shape('M'+(u+3)+' 0v-6q3 -7 6 0v6Z','#211630');
                    lamp(u+6,-4,1.3,amber);
                }
            });
        }
        // Дальняя застройка связывает одиночные дома и центр на холме.
        const skyline=cityRng(70);
        for(const [left,right] of [[292,528],[829,1278],[1530,1934]]){
            for(let u=left;u<right;){
                const w=6+skyline()*14,v=354-13*skyline()-7*cos(u*.023);
                box(u,v,w,362-v,'#39243C');box(u+w*.7,v,w*.3,362-v,'#6B3D49');
                box(u,v,w,.85,'#A66453');
                for(let z=2;z<w-1;z+=4)if(skyline()>.41){
                    box(u+z,v+3,1.3,2,'#E89650');halo(u+z,v+4,4,'#ED923A','52');
                }
                u+=w-.6;
            }
        }
        quarter(1008,.98);quarter(401,.64);quarter(1839,.78);
        for(const [left,right] of [[280,536],[826,1286],[1525,1944]]){
            for(let x=left;x<right;x+=7){
                box(x,359,7,5,'#422338');
                box(x,359,6,.58,'#D38756');
                if(x%4===0)lamp(x,358,.9,amber);
            }
        }
        box(0,361,span,4,grad(0,361,0,4,'#2E193000','#291936','#764053'));
        // Ночной камень на дальней террасе между пирамидами.
        const lion=document.createElement('canvas');
        lion.width=340;lion.height=190;
        const stone=lion.getContext('2d');
        drawSandLion(stone);
        stone.globalCompositeOperation='source-atop';
        const lionShade=stone.createLinearGradient(94,159,230,25);
        lionShade.addColorStop(0,'#1B123577');
        lionShade.addColorStop(.55,'#23163743');
        lionShade.addColorStop(1,'#39213922');
        stone.fillStyle=lionShade;stone.fillRect(0,0,340,190);
        function monument(x,scale){
            oval(x-2,359,176*scale,3,'#140D24');
            g.drawImage(lion,x-163*scale,359-169*scale,340*scale,190*scale);
        }
        monument(737,.195);
        monument(1408,.17);
        box(0,364,span,64,grad(0,364,0,58,'#915367','#384667','#1E3454','#181931'));
        box(0,364,span,1,'#FFB67766');
        for(let i=0;i<1140;i++){
            const x=rand()*span,y=365+rand()*46;
            box(x,y,rand()*17+.5,.4+rand()*.5,i%3?'#BCBEE320':'#100C324F');
        }
        if(small)desertArt.sail(g,0,span,span,0);
        // Низкий берег, пропечённый песок и длинные ветровые складки.
        const bays=[{x:655,w:81},{x:1155,w:68}];
        const shore=x=>{
            const y=398+4*sin(x*PI/125)+2*cos(x*PI/50);
            for(const b of bays){
                const u=(x-b.x)/b.w;
                if(abs(u)<1)return y+14*(1-u*u)**2;
            }
            return y;
        };
        // Отражения в мелкой воде вдоль пальмовых рощ не перекрывают фелуки.
        for(const {x,w} of bays){
            if(x>=span)continue;
            oval(x,406,w*1.12,26,'#247779');
            const r=cityRng(655+x);
            for(let j=0;j<57;j++){
                const u=x+w*(r()*1.9-.95),v=shore(u)-1-r()*19;
                box(u,v,1+r()*12,.46+r()*.62,j%3?'#7DB7C44D':'#FFCD8157');
            }
        }
        function ridge(y,fill,edge){
            let path='M0 '+y(0);for(let x=2;x<=span;x+=2)path+='L'+x+' '+y(x);
            shape(path+'V630H0Z',fill);if(edge)line(path,edge,.6);
        }
        ridge(shore,grad(0,393,0,90,'#A65E52','#673646','#39203A','#1D152E'),'#D2846199');
        for(let i=0;i<910;i++){
            const x=rand()*span;
            box(x,shore(x)+rand()*41,.4+rand()*2,.45+rand()*.45,i%2?'#FFBF753D':'#3D1D364D');
        }
        function palm(x,y,s,flip){
            oval(x-10,y,23*s,3*s,'#221026');
            const p={x,y,s,flip};
            if(small)drawDatePalm(g,x,p);else palms.push(p);
        }
        for(const [x,s,f] of [[74,.58,-1],[340,.91,1],[369,.54,-1],[574,.76,1],[555,.48,1],[854,.57,-1],[902,.51,1],[1090,.88,-1],[1220,.71,1],[1523,.82,-1],[1613,.6,1],[1890,.97,-1]]){
            if(x<span)palm(x,shore(x)+11,s,f);
        }
        const stones=cityRng(764);
        for(let x=28;x<span;x+=34+stones()*83){
            const y=shore(x)+5+stones()*20;
            oval(x-2,y,13,2,'#432135');
            for(let j=0;j<4;j++){
                const v=x+stones()*16-8,k=stones()*3+1;
                ellipse(v,y-k*.4,k*1.35,k*.72,'#3A1D34');
                ellipse(v+.3,y-k,k*.66,.39,'#CE7E54');
            }
            if(stones()<.55)for(let j=-4;j<=4;j++)stroke(x,y,x+j*1.3,y-3-stones()*4,1.3,'#272036');
        }
        // Несколько маленьких кустов низко у земли, вне тропы.
        for(const x of [148,305,522,592,676,807,1113,1278,1411,1510,1721,1941]){
            at(x,shore(x)+16,.5+stones()*.55,()=>{
                oval(-3,1,14,2,'#271631');
                for(let j=-4;j<=4;j++){
                    const h=3+stones()*6;
                    shape('M0 0Q'+j+' '+(-h)+' '+(j*2.7)+' '+(-h+abs(j))+'L2 0Z',j%2?'#322039':'#4A293D');
                }
                line('M-6 0Q-10 -2 -11 -4M1 -2L5 -7','#C57C5290',.7);
            });
        }
        // Невысокие группы камышей и веерных листьев обрамляют изгиб берега.
        for(const {x,w} of bays){
            if(x>=span)continue;
            for(const [u,k] of [[-.95,.72],[-.76,.94],[-.57,.54],[.63,.65],[.82,.9],[.97,.64]]){
                const px=x+w*u;
                at(px,shore(px)+3,k,()=>{
                    oval(0,0,18,3,'#21152E');
                    for(let j=-3;j<=3;j++){
                        g.save();g.rotate(j*.38);g.scale(1,.82+.21*cos(j*2.7+px));
                        shape('M0 0Q-5 -9 0 -18Q4 -8 0 0Z',j%2?'#15353F':'#17263A');
                        line('M-1 -5Q-3 -10 0 -17',j%2?'#619C81':'#368079',.85);
                        g.restore();
                    }
                    line('M0 -3Q2 -11 4 -14M-3 -3Q-7 -11 -12 -11','#48846E',1.2);
                    line('M3 -12L5 -16M-12 -11L-15 -12','#D9905C',1.8);
                });
            }
        }
        palm(599,shore(599)+6,.4,-1);
        if(span>1155){
            palm(1113,shore(1113)+6,.45,1);
            palm(1205,shore(1205)+4,.34,-1);
        }
        function tent(x,y,s,light){
            at(x,y,s,()=>{
                const centre=s>1, shade=light<.22;
                const peak=centre?-33:shade?-29:-27;
                const seam=shade?'#C18565':'#FFD087';
                const roof=shade?['#422442','#865056','#583046']:['#843049','#DA7845','#99373C'];
                const side=shade?['#22172E','#49223C']:['#401933','#7D3441'];
                oval(-3,1,44,5,'#201024');
                for(const k of [-1,1]){
                    stroke(k*29,-13,k*38,2,.8,dusk);
                    stroke(k*38,0,k*38,3,1.3,'#21152A');
                }
                // Шатёр в три четверти. Тёмная боковина уходит за передний угол.
                shape('M-28 -13L13 -12L30 -14L32 -2L14 2L-32 0Z',grad(-32,0,45,0,...roof),dusk,1.25);
                shape('M12 -12L30 -14L32 -2L14 2Z',grad(11,0,20,0,...side),dusk,1.05);
                shape('M-29 -12L12 -11L31 -13L31 -10L13 -7L-29 -9Z','#2E143A96');
                line('M-28 -2L13 0L29 -3M11 -11L13 0',seam,.8);
                shape('M-19 0Q-12 -7 -8 -19L4 1Z',shade?'#20132E':grad(-6,-16,0,18,'#8E3B33','#F7973F','#FFF1A4'),dusk,1);
                shape('M-21 0Q-16 -6 -8 -19Q-10 -11 -14 -6L-14 0ZM-8 -19Q1 -9 6 1H1L0 -5Z',shade?'#803853':'#C6513C',dusk,.75);
                line('M-14 -1L-14 -6L-9 -16M1 0L0 -5L-6 -15',seam,.8);
                const tip='M-5 '+peak;
                shape(tip+'Q4 -20 36 -14L12 -10L-35 -12Q-15 -19 -5 '+peak+'Z',grad(-33,0,49,0,...roof),dusk,1.15);
                shape(tip+'Q5 -20 35 -14L12 -10Q-3 -21 -5 '+peak,grad(3,-24,18,14,...side));
                shape(tip+'Q-13 -21 -32 -12L-21 -12Q-9 -22 -5 '+peak,shade?'#B26859':'#F5AD61');
                shape(tip+'Q-6 -19 0 -11L9 -11Q-2 -20 -5 '+peak,shade?'#BB6955':'#F2A75B');
                line('M-33 -12L12 -10L34 -14',seam,1.2);
                for(let u=-27;u<10;u+=6){
                    const v=-12+(u+33)*.045;
                    shape('M'+u+' '+v+'l2 2.3l2 -2.1Z',seam);
                }
                line(tip+'Q-9 -21 -21 -12M-5 '+peak+'Q-2 -20 11 -10',seam,.64);
                line('M-28 -10L-30 -2L-18 -1M27 -12L29 -4L14 -1','#40192BA6',.82);
                for(const u of [16,21,26]){
                    const v=-4.5-(u-15)*.17;
                    shape('M'+u+' '+v+'l1.5 -2.2l1.5 1.6l-1.5 2.2Z',shade?'#90605F':'#CF7648');
                }
                if(centre){
                    stroke(-5,peak,-5,peak-10,1.2,dusk);
                    shape('M-5 -43Q2 -46 11 -41L6 -40L9 -37L-5 -38Z','#DF633D',dusk,.7);
                    line('M-4 -43Q3 -44 9 -41','#FFC36C',.86);
                }else lamp(-5,peak-1,1.15,amber);
                for(const u of [-25,12]){
                    stroke(u,-11,u,-7,.9,dusk);
                    lamp(u,-6.8,.85+light*.64,amber);
                }
                // Источник света внутри входа, отражённое пятно вытянуто по песку.
                g.globalAlpha*=light;
                halo(-7,-4,21,'#FF8430','98');
                oval(-10,2.1,25,5.4,'#FFA039');
                line('M-17 0L2 1','#FFE797',1.45);
            });
        }
        for(const [x,left,right,main] of [[451,.48,.12,1],[985,.14,.67,.81],[1660,.6,.16,.75]]){
            if(x>=span)continue;
            tent(x-57,407,.68,left);tent(x+48,409,.8,right);tent(x,416,1.05,main);
            oval(x-27,424,49,12,'#974331');
            oval(x-27,421,31,5,'#FA8037');
            at(x-27,421,1,()=>{
                line('M-6 1L4 -1M-4 -1L6 1',dusk,2.6);
                if(small) shape('M-5 0Q-5 -6 -2 -8L-2 -4Q2 -9 0 -15Q5 -10 4 -4L6 -6L4 0Z',grad(0,-13,0,13,'#FF6221','#FFF284'));
            });
            lights.push({x:x-27,y:417,r:1});
        }
        for(let j=0;j<3;j++){
            const y=x=>desertArt.dune(x,j);
            const c=['#9B4F46','#563049','#2F1B38'][j];
            ridge(y,grad(0,438+j*36,0,78,c,j===0?'#47223A':'#21152F','#100E26'),null);
            for(let u=0;u<span;u+=2){
                const v=y(u),k=Math.max(0,y(u+1)-v);
                const gleam=grad(u,v,0,27,'rgba(249,152,82,'+k*.44+')','#F1875400');
                box(u,v,2,27,gleam);
                if(rand()>.51)box(u,v+2+rand()*22,rand()*1.7,.58,'#FAB67744');
            }
        }
        // Группы камней вне тропы. Свой генератор сохраняет рисунок дюн.
        const gravel=cityRng(399);
        for(let x=22;x<span-17;x+=49+gravel()*64){
            const y=447+gravel()*39;
            at(x,y,.58+gravel()*.55,()=>{
                oval(-3,1,16,2.4,'#1B102A');
                const count=2+Math.floor(gravel()*5);
                for(let j=0;j<count;j++){
                    const u=gravel()*22-11,v=gravel()*5-2;
                    at(u,v,.23+gravel()*.66,()=>{
                        shape('M-6 0L-3 -4L2 -5L6 -1L4 1L-4 1Z','#251831');
                        shape('M-3 -4L2 -5L6 -1L1 -2Z','#77424A');
                        line('M0 -4.5L2 -5L4 -3','#CD806090',.75);
                    });
                }
            });
        }
        desertArt.cacti(g,span);
    }
    if(packed){
        const seed=901+Object.keys(NIGHT_SCENES).indexOf(id)*61;
        for(let part=0;part<2;part++){
            rand=cityRng(seed);
            g.save();
            g.beginPath();g.rect(0,part*DESERT_DEPTH,1000,DESERT_DEPTH);g.clip();
            g.translate(-part*1000,part*DESERT_DEPTH-DESERT_TOP);
            desert();
            g.restore();
            if(part===0){lights.length=0;palms.length=0;riverLights.length=0}
        }
    }else ({petersburg,istanbul,paris,venice,tokyo,manhattan,jungle,forest,desert})[id]();
    if(!small)activeNight={id,span,k,canvas:c,lights,palms,riverLights};
    return c;
}

function drawSandLion(g){
 const path=(d,f,s,w=1)=>{const a=new Path2D(d);if(f){g.fillStyle=f;g.fill(a)}if(s){g.lineWidth=w;g.strokeStyle=s;g.stroke(a)}}
 const line=(d,s,w=1)=>path(d,null,s,w)
 const grad=(x,y,u,v,...cs)=>{const f=g.createLinearGradient(x,y,u,v);cs.forEach((s,j)=>f.addColorStop(j/(cs.length-1),s));return f}
 const cut=(d,fn)=>{g.save();g.clip(new Path2D(d));fn();g.restore()}
 const dark='#301e3a',cool='#4c2e49',shadow='#603a50',warm='#bf7b60',light='#daa274',lit='#e1b599'
  const rng=cityRng(99744)
 g.save();g.lineJoin=g.lineCap='round'
 // Дальняя лапа за грудью
 path('M17 158L18 146Q20 141 31 141L119 140L145 154Z',grad(0,141,0,157,'#b8735b','#673a53'),dark,1.8)
 line('M24 144L114 142','#e3b184',1.8)
 const torso='M89 164L95 140L107 126L109 115L119 101L125 95L136 76L178 72L193 88L211 91L271 94Q298 94 310 113L317 143L315 164L293 169L119 169Z'
 path(torso,grad(0,83,0,170,'#dba075','#b67257','#8b4b55','#5a324b'),dark,2)
 cut(torso,()=>{
   path('M124 92L136 72L162 71L187 93L244 100L227 111L177 111L150 99Z','#904f53')
   path('M103 112Q149 105 170 110L184 119L266 121L245 153H103Z','#904f514D')
   path('M180 94L273 95L294 100L251 103L204 102Z','#d7926c')
   path('M213 161Q216 143 242 122Q266 100 292 106L313 123L319 164Z',grad(235,143,306,117,'#66374c','#a35e55','#ce865e'))
   path('M227 146Q250 118 278 119L298 122Q260 122 250 137Z','#b8715a')
   path('M247 155L292 150L306 141L302 155Z','#7b4150')
   path('M107 121L123 105L147 101L183 106L165 112L131 115L120 128Z','#c18060')
   for(let j=0;j<10;j++){
      let x=101+rng()*22,y=98+j*6.8,w=38+rng()*122
      line('M'+x+' '+y+'l'+w*.29+' -1.5l'+w*.71+' 2','#4d253f58',1.8)
      line('M'+x+' '+(y-1.6)+'l'+w*.29+' -1.5l'+w*.55+' 2','#e7af8370',1.18)
   }
   for(let j=0;j<155;j++){g.fillStyle=j%3?'#672e4445':'#e7b18455';g.fillRect(100+220*rng(),94+70*rng(),1+rng()*6,.38+rng())}
   line('M186 90L279 95Q303 97 310 115L316 140','#e7c69a',3)
 })
 path('M218 165Q220 152 233 151L256 150L263 157L287 160L311 156Q305 169 274 169Z',grad(0,150,0,169,'#c77f5d','#7b3f51'),shadow,1.3)
 line('M221 160Q225 151 244 152L255 151','#d58d69',1.7)
 // Ближняя лапа идёт вдоль основания
 path('M10 169L10 159Q11 150 20 149L95 147Q121 146 136 138Q154 113 174 124Q190 131 190 152L184 169Z',grad(0,120,0,170,'#c0755800','#ab6854','#94504a','#6a3748'))
 line('M185 165Q189 144 178 135','#462139CB',3.4)
 line('M184 169H10L10 159Q11 150 20 149L95 147Q115 147 130 141',dark,2.1)
 path('M13 156L19 150L96 148L127 144L143 137L132 150L83 153L49 153Z','#d59067')
 line('M20 150L102 148L122 145','#e7bc8d',2.8)
 for(let x of [18,25,33]){line('M'+x+' 168q-2 -10 3 -13','#683445',1.8);line('M'+(x+2)+' 167q-1 -8 2 -11','#dd9573',1)}
 line('M42 158H69L83 157L114 157M62 164H99M129 154L158 151L175 153','#67344899',1.1)
 g.save();g.translate(71,11);g.scale(0.91,0.89)
 // Платок очерчивает профиль. Затылок в лунном свете, лицо в тёплой полутени.
 const headdress='M52 39L55 26L66 13L84 6L108 8L125 13L139 26L147 43L147 55L136 73L150 104L117 112L99 81L83 79L66 82L60 68Z'
 path(headdress,grad(52,43,145,30,'#673b57','#95525a','#b36e57','#d49872'),dark,2.7)
 cut(headdress,()=>{
  path('M70 1L94 11Q109 20 113 43L112 66L138 117L110 122L77 74Z',grad(110,25,121,99,'#5d3450','#8a5654','#3f2743'))
  path('M97 5L122 16L139 37L129 55L124 74L138 110L120 113L103 59Z','#945652')
  path('M95 37Q120 28 148 34L149 54L139 73L152 104L119 116L107 82Z','#452640')
  for(let j=0;j<9;j++){
    let y=37+j*9.1
    const l=100+Math.max(2,j-3)*3
    path('M'+l+' '+y+'l59 -10v5l-59 10Z',grad(l,y,148,y,'#7f4853','#c57d5a','#dfa672'))
  }
  path('M108 5L123 14L140 33L146 44L141 58L135 75L152 101L158 98L147 69L159 32Z','#e1b185')
  line('M114 116L103 77L99 58','#e7a86fA6',3)
 })
 line('M78 8L96 6L118 10L130 17L139 26L146 43M137 76L149 101','#e7c39b',3.3)
 // Ухо и головная лента.
 path('M98 50C106 37 118 43 112 56L107 66L101 67L98 59Z','#b7755c','#6c3a50',1.6)
 path('M101 56Q104 44 110 47L107 52L105 61H101Z','#6b3e54')
 const face='M56 34L82 26L101 38L101 56L94 71L83 82L78 85H63L56 82Q53 80 55 75L53 72L54 69L53 66L56 60L45 58L46 55L54 45Z'
 path(face,grad(48,52,101,68,'#96544e','#a86852','#bc7a5d','#d9a374'),'#341d37',2.55)
 cut(face,()=>{
  path('M54 31L78 28L91 35L81 42L71 40L55 44Z','#d89367')
  path('M65 46L86 37L99 36L92 49L79 56L70 60L62 57Z','#d99064')
  path('M86 29L97 37L102 52L90 67L71 76L75 70L80 60L89 54L91 40Z','#7d4750')
  path('M80 82L99 58L88 79L80 86L59 86L57 80L64 81Z','#78424d')
  path('M59 60L66 58L73 68L67 65Z','#854545')
  path('M55 43L61 43L59 53L64 56L56 59L45 56Z','#a76850')
  path('M55 44L51 53L49 55L56 56L58 46Z','#d39268')
  path('M48 57L58 56L63 54L61 59L56 60Z','#693a4a')
  path('M61 46Q71 40 85 43L74 50L65 50Z','#75404b')
  path('M63 46Q70 43 79 45Q69 51 63 46Z','#b47556')
  line('M61 45Q68 41 79 44L86 43','#2d172e',3.65)
  path('M65 44H70L69 48L66 48Z','#4e2d42');line('M63 46Q70 51 78 46','#543047',1.25)
  line('M60 40Q69 35 83 39','#462339',3.45)
  line('M62 38Q69 34 80 37','#e7a572',1.27)
  path('M55 67L59 65L62 66L69 67L60 70L55 69Z','#783a45')
  path('M55 70L65 69L62 72L55 72Z','#ba6b52')
  line('M53 68L58 67.7L64 68L69 69','#582c41',1.52)
  line('M58 74L64 74','#763d43',1.66)
  line('M58 78L68 78L73 76','#cf8a5f',1.43)
 })
 path('M52 35L55 29L85 22L110 32L105 39L84 29Z','#a85c47','#5e3349',1.56)
 line('M55 30L85 24L105 32','#e7bb88',2.2)
 path('M59 33L62 24L59 14Q63 7 70 12L73 18L69 30L65 35Z',grad(59,19,73,23,'#9d5d4b','#e1ac74','#874843'),'#573049',1.42)
 path('M60 17L64 12L68 17L64 22Z','#834d48')
 path('M61 84L78 84L75 98L64 97Z','#6a3a52')
 for(let j=0;j<3;j++)line('M64 '+(87+3*j)+'h11','#a85a4f',1.01)
 cut(headdress,()=>{for(let j=0;j<490;j++){g.fillStyle=j%2?'#39193d24':'#e7b4841F';g.fillRect(51+95*rng(),8+104*rng(),.5+rng()*1.7,.35+rng()*.78)}})
 g.restore();g.restore()
}
