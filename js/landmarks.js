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
    {x:702,k:1,windows:[-42,-16,20,40],attic:[-21,-53],chimney:[32,-85],roof:[[-17,-82],[27,-82],[65,-40]],lamp:CABIN_LAMP},
    {x:247,k:.84,windows:[-24,12],attic:[0,-49],chimney:[19,-70],roof:[[0,-90],[21,-90],[61,-4]]},
    {x:548,k:.59,windows:[-39,-19,21],chimney:[-31,-65],roof:[[-58,-48],[19,-63],[58,-38]]}
];
const DESERT_PYRAMIDS=[[108,385,.67],[220,398,1.08],[555,382,.72],[716,392,1.07],[1320,395,1.14],[1545,382,.54],[1749,389,.81],[1637,400,1.15]];
const FALLS=[324,724];
function streamsAt(x){
    return x%1000===FALLS[0]?[[-34,63]]:[[-33,18],[-7,37]];
}
const fallLip=x=>x%1000===FALLS[0] ? 284 : 240;
const frond=new Path2D('M0 0Q-22 -63 22 -95Q6 -78 8 -62L3 -68L7 -52L1 -58L6 -34L-1 -46L3 -26Z')
const frondShadow=new Path2D('M0 0Q-22 -63 22 -95L4 -74L7 -84L-3 -63L-3 -71Q-14 -39 0 0')
function palmCrown(g,x,y,s,flip,t=0,phase=0){
    g.save();g.translate(x,y);g.scale(s*flip,s);
    const wind=.061*Math.sin(t*1.65+phase)+.022*Math.sin(t*3.2+phase);
    for(const a of [-1.22,-.72,-.18,.4,.91,1.33]){
        g.save();g.rotate(a+flip*wind+.032*Math.sin(t*2.35+a*3+phase));
        g.fillStyle='#063439';g.fill(frond);
        g.strokeStyle='#0E665C';g.lineWidth=1.8;g.stroke(frond);
        g.fillStyle='#071E32';g.fill(frondShadow);
        g.restore();
    }
    g.restore();
}
let activeNight = null;
function nightPanorama(id, small=false, span=1000) {
    // Два участка пустыни один над другим в одной текстуре. Пустое небо не храним.
    const packed=id==='desert' && !small && span===2000;
    const k=small ? 1 : routeDetail(packed?1000:span,660);
    if (!small && activeNight?.id===id && activeNight.span===span && activeNight.k===k) return activeNight.canvas;
    const sc=NIGHT_SCENES[id], {rim,light,bank}=sc;
    const c=document.createElement('canvas'), lights=[], palms=[];
    c.width=(packed?1000:span)*k; c.height=Math.round((packed?720:NIGHT_BOTTOM-NIGHT_TOP)*k);
    const g=c.getContext('2d');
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
        for(const x of along([28,131,230,341,425,516,593,714,829,948])){
            const y=188+rand()*83;
            wrap(x,112,u=>at(u,y,1,()=>{
                shape('M-110 200Q-37 108 -34 39Q-25 -5 0 0Q35 -5 44 72L103 200Z',grad(0,0,0,180,'#13334C','#236064'));
                shape('M0 0Q35 -5 44 72L103 200H40L17 53Z','#1B3D55');
            }));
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
            for(let j=0;j<12;j++){
                const u=j%2?34+rand()*61:-45-rand()*60;
                shape('M'+u+' '+y+'q-9 23 0 '+(12+rand()*56),null,'#093D39',2);
            }
            for(const u of [-110,-94,-80,-66,-54,-44,39,52,68,84,94]) {
                const r=12+rand()*10;
                grove(u,y-1-rand()*14,r,'#09464A','#11705C');
                grove(u+4,y+1,9+rand()*6,'#092F3A','#0A5248');
            }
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
                shape('M-8 0Q-1 -94 36 -138Q5 -81 8 0Z','#06172C','#14454A',1);
                shape('M2 -51Q9 -96 36 -138Q5 -81 8 0Z','#123E47');
                ellipse(34,-132,5,5,'#063439');
                if(small)palmCrown(g,34,-132,1,1);
                else if(x>=0&&x<span)palms.push({x:x+34*s*flip,y:y-132*s,s,flip});
            });
        }
        for(const a of along([100,502,920]))wrap(a,185,x=>{
            const y=392+rand()*18;
            ellipse(x,y,114,10,'#07162B');
            palm(x-32,y,.65+rand()*.36,1);palm(x+69,y,.5+rand()*.22,-1);
            for(let j=-90;j<91;j+=12)grove(x+j,y-9-rand()*10,16+rand()*10,'#06182A','#073F40');
            for(let j=0;j<26;j++)firefly(x+(rand()-.5)*200,y-12-rand()*71,.55+rand(),light);
        });
    }
    function forest(){
        // Несколько рядов сосен по краям туманной долины.
        function pine(x,y,h,col,lit){
            const w=h*.17;
            box(x-w*.084,y-h*.74,w*.168,h*.74,col);
            for(let j=5;j>=0;j--){
                const a=w*(.38+j*.13), top=y-h+j*h*.123;
                at(x,top,1,()=>{
                    g.scale(a,h*.285);
                    shape('M0 0L.61 .65L.48 .6L1 1L.3 .91L0 1L-.98 1L-.47 .61L-.6 .66Z',col);
                    shape('M0 0L-.98 1L-.42 .82L-.54 .98L-.15 .82Z',lit);
                });
            }
        }
        for(let band=0;band<3;band++) {
            const base=334+band*24;
            const col=['#28234D','#181D41','#0F1230'][band];
            box(0,base,span,405-base,col);
            for(let x=0;x<span;x+=5+rand()*12){
                const hill=(1+Math.cos(x*Math.PI/250+band*.8))*23;
                wrap(x,42,u=>pine(u,base,45+hill+rand()*(40+band*22),col,rim+'17'));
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
            ellipse(x,y,176,12,'#100F32');
            for(let j=-150;j<125;j+=16+rand()*16) {
                if (u%1000>400 && j>0) continue;
                pine(x+j,y,76+rand()*135,'#080C22','#111837');
            }
        });
        // Затемняем дальний берег до отрисовки освещённого дома и окон.
        box(0,200,span,400,grad(0,200,0,400,'#03062300','#04061C65','#03061D33'));
        for(const home of FOREST_HOMES)for(const x of along([home.x]))at(x,389,home.k,()=>{
            const {windows,attic,chimney:[cx,cy],lamp:porch}=home;
            halo(0,-24,102,'#FF9340','28');
            if(!porch){
                // Высокий шалаш и низкая сторожка с асимметричной крышей.
                ellipse(4,2,69,5,'#080B24');
                box(-62,-5,130,6,ink);box(-62,-5,130,1.3,'#846078');
                for(const u of [-55,-32,36,58])box(u,0,4,7,ink);
                box(cx-5,cy,10,26,'#492C43');box(cx+1,cy,4,26,ink);
                box(cx-7,cy-2,14,4,ink);box(cx-6,cy-2,12,1,'#A28B96');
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
                ellipse(14,3,85,5,'#080B24');
                for(let i=0;i<5;i++)box(9+i*21,-3,3,9+rand()*2,ink);
                box(-76,-4,184,6,'#110F29');box(-74,-4,181,1,'#655271');
                for(let i=0;i<17;i++)stroke(-73+10*i,-4,-70+10*i,-2,.75,ink);
                box(27,-84,11,34,'#38243E');box(33,-84,5,32,'#221B37');
                box(25,-85,15,4,'#19152D');box(26,-85,14,.9,'#746282');
                for(let j=0;j<4;j++)stroke(27,-80+j*4,38,-80+j*4,.65,ink);
                if(small)for(let j=0;j<6;j++)halo(33+Math.sin(j*.9)*4,-89-j*6,7+j,'#EFDFFF','36');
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
            if(small)for(let j=1;j<home.roof.length;j++)stroke(...home.roof[j-1],...home.roof[j],1.1,MOON_COL.y.glow);
        });
        for(const x of along([149,443,602,914])){
            for(let j=0;j<25;j++)firefly(x+(rand()-.5)*122,389-rand()*64,.5+rand()*.9,'#FFE373');
        }
        for(const a of along([84,438,893]))wrap(a,125,x=>{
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
        // В центре полёта оставляем небо. Мелкие детали — только вдоль песчаных гребней.
        const wave=(x,n,phase=0)=>Math.sin(x*Math.PI*n/500+phase);
        function dune(y,a,b,phase,sun,shadow,edge){
            const ridge=x=>y+a*wave(x,3,phase)+b*wave(x,5,phase*.6);
            const p=new Path2D();
            for(let x=0;x<=span;x+=4) p.lineTo(x,ridge(x));
            g.lineWidth=1.3; g.strokeStyle=edge; g.stroke(p);
            p.lineTo(span,600);p.lineTo(0,600);p.closePath();
            g.fillStyle=grad(0,y-a-b,0,2*(a+b)+54,sun,shadow); g.fill(p);
            return ridge;
        }
        dune(359,13,6,.5,'#39375F','#19183B','#8785BE');
        dune(362,15,7,3,'#423255','#1B1438','#7978AE');
        function pyramid(x,y,s){
            at(x,y,s,()=>{
                shape('M-108 0L0 -92L94 0Z',grad(0,-92,0,92,'#302451','#100E2C'));
                shape('M0 -92L94 0H-27Z',grad(0,-92,28,92,'#936D61','#50344B','#291933'));
                for(let j=1;j<23;j++){
                    const f=j/23,h=4*j-92;
                    stroke(-108*f,h,94*f,h,.65,'#27183255');
                    for(let n=0;n<j;n++){
                        const u=(n+.5-j*.53)*8.3;
                        box(u,h+.5,rand()*6+2,1.3,rand()<.5?'#FFDEAA21':'#180C3224');
                    }
                }
                stroke(0,-92,94,0,1.1,small?'#E7BF81':'#A57455');
                stroke(0,-92,-27,0,1,'#D3A775');
                shape('M-12 -82L0 -92L10 -82Z','#FFD383');
                shape('M-12 -82L0 -92L-3 -82Z','#905140');
                halo(0,-90,12,light,'43');
            });
        }
        for(const [x,y,s] of DESERT_PYRAMIDS){
            if(x<span)pyramid(x,y,s)
        }
        dune(385,14,9,2.1,'#4E344E','#241936','#977059');
        // Скульптура из песчаника на среднем плане.
        // Песчаный гребень заходит на подножие, тень лежит на самом склоне.
        at(605,324,.365,()=>drawSandLion(g))
        // Лапы на 385,5. Засыпаем ступени и сводим бархан с соседними склонами.
        const sand=dune(409,11,8,4.6,'#49283E','#16102A','#956654');
        const crest='M489 428C535 412 565 379 612 385Q637 388 658 386Q681 382 701 383Q739 381 806 431'
        shape(crest+'V466H489Z',grad(0,383,0,73,'#99574B','#653447','#47273D','#3A203900'))
        shape(crest,null,grad(489,0,317,0,'#C17C5900','#C17C59','#D99666','#BF7755','#C17C5900'),1.25)
        shape('M553 400Q585 380 617 387Q632 391 649 389Q592 389 553 400','#E2A36A65')
        shape('M633 389Q658 386 670 391Q688 396 727 388Q696 398 678 396Z','#47233D7A')
        shape('M526 427Q568 394 636 399Q591 401 557 418Z','#E4945F37')
        shape('M549 421Q620 384 687 406Q721 422 758 414',null,'#E5976066',.9)
        for(let j=0;j<68;j++){
            const x=572+rand()*152
            box(x,392+rand()*16,.5+rand()*1.8,.65,'#FFD78752')
        }
        function datePalm(x,y,s){
            at(x,y,s,()=>{
                shape('M-4 0Q-2 -37 12 -66Q2 -34 3 0Z','#120E27');
                for(const a of [-1.6,-1.05,-.56,.04,.62,1.12,1.76]){
                    g.save();g.translate(11,-64);g.rotate(a);
                    shape('M0 0Q-15 -28 13 -33L6 -28L8 -29L0 -21L-2 -21L-3 -14L-5 -15Z','#100C22');
                    g.restore();
                }
            });
        }
        for(const x of [315,331,780,810,1077,1450,1902])datePalm(x,sand(x)+2,.42+rand()*.45);
        for(const x of [451,985]){
            if(x>=span)continue
            const quiet=x<600
            at(x,sand(x)-7,1,()=>{
                ellipse(0,4,82,6,'#170C1FA6');
                for(const [u,v,s,on] of [[-42,4,.65,quiet],[40,4,.83,!quiet],[0,2,1.02,!quiet]])at(u,v,s,()=>{
                    shape('M-25 4L-22 -8L0 -22L20 -8L25 4Z','#281832');
                    shape('M-24 4L-20 -7L-8 -13L-12 4Z','#563049');
                    shape('M8 -14L21 -6L24 4H13Z','#723944')
                    if(on){
                      shape('M-9 4L0 -19L9 4Z',grad(0,-16,0,20,'#9F3F25','#FFE497'));
                      halo(0,1,21,light,'97')
                    }else{
                      shape('M-9 4L0 -19L9 4Z','#120E25')
                      shape('M-9 4L0 -19L1 4Z','#442139')
                    }
                    shape('M-29 -6Q-10 -12 0 -25Q13 -12 29 -6L19 -5L0 -12L-17 -5Z',grad(-25,0,52,0,'#682942','#AE4752','#E88749'),'#41162C',1.22)
                    shape('M-17 -5Q-4 -16 0 -25L-6 -9ZM0 -25L8 -10L18 -7Z','#F0B567AE')
                    stroke(-27,-6,0,-24,.72,'#FFBC6A')
                    stroke(0,-24,0,-31,1,ink)
                    if(s>.75)shape('M0 -31Q8 -35 14 -29L8 -29L11 -26L0 -27Z','#B75249')
                    for(const k of [-1,1]){
                      stroke(k*24,-7,k*33,4,.82,ink)
                      if(on)lamp(k*21,-4,1.12)
                    }
                })
                const x0=-26
                for(let z=0;z<2;z++)stroke(x0-5+z*9,8,x0+4-z*9,11,2,ink)
                halo(x0,6,quiet?12:24,'#FF8430',quiet?'67':'A4')
                shape('M-30 8Q-29 3 -26 -3Q-24 3 -22 8Z',grad(0,-3,0,12,'#DF4536','#FFED96'))
                if(!small)lights.push({x:x+x0,y:sand(x)-1,r:1})
            });
        }
        const near=dune(450,18,6,1.4,'#46283F','#150F2B','#9D6058');
        for(let j=0;j<span/2;j++){
            const x=rand()*span;
            box(x,near(x)+rand()*48,rand()*3,.8,'#FFD7A62B');
        }
        dune(474,22,12,3.8,'#2D1C3B','#0C0C25','#60405C');
        dune(513,15,11,.5,'#19122C','#07091E','#352952');
    }
    if(packed){
        const seed=901+Object.keys(NIGHT_SCENES).indexOf(id)*61;
        for(let part=0;part<2;part++){
            rand=cityRng(seed);
            g.save();
            g.beginPath();g.rect(0,part*360,1000,360);g.clip();
            g.translate(-part*1000,part*360-240);
            desert();
            g.restore();
            if(part===0)lights.length=0;
        }
    }else ({petersburg,istanbul,paris,venice,tokyo,manhattan,jungle,forest,desert})[id]();
    if(!small)activeNight={id,span,k,canvas:c,lights,palms};
    return c;
}

function drawSandLion(g){
 const path=(d,f,s,w=1)=>{const a=new Path2D(d);if(f){g.fillStyle=f;g.fill(a)}if(s){g.lineWidth=w;g.strokeStyle=s;g.stroke(a)}}
 const line=(d,s,w=1)=>path(d,null,s,w)
 const grad=(x,y,u,v,...cs)=>{const f=g.createLinearGradient(x,y,u,v);cs.forEach((s,j)=>f.addColorStop(j/(cs.length-1),s));return f}
 const cut=(d,fn)=>{g.save();g.clip(new Path2D(d));fn();g.restore()}
 const dark='#342038',cool='#533249',shadow='#694050',warm='#D38B62',light='#F1B878',lit='#F9CEA0'
 const wall=grad(71,113,72,177,'#C77B59','#89505A','#542D46')
 const rng=cityRng(99744)
 g.save();g.lineJoin=g.lineCap='round'
 // Дальняя лапа за грудью
 path('M17 158L18 146Q20 141 31 141L119 140L145 154Z',grad(0,141,0,157,'#CB825C','#714053'),dark,1.8)
 line('M24 144L114 142','#FBC989',1.8)
 const torso='M89 164L95 140L107 126L109 115L119 101L125 95L136 76L178 72L193 88L211 91L271 94Q298 94 310 113L317 143L315 164L293 169L119 169Z'
 path(torso,grad(0,83,0,170,'#F2B679','#C98158','#995456','#63374B'),dark,2)
 cut(torso,()=>{
   path('M124 92L136 72L162 71L187 93L244 100L227 111L177 111L150 99Z','#9F5854')
   path('M103 112Q149 105 170 110L184 119L266 121L245 153H103Z','#9F58514D')
   path('M180 94L273 95L294 100L251 103L204 102Z','#EEA66F')
   path('M213 161Q216 143 242 122Q266 100 292 106L313 123L319 164Z',grad(235,143,306,117,'#703D4C','#B46A56','#E49860'))
   path('M227 146Q250 118 278 119L298 122Q260 122 250 137Z','#CB805B')
   path('M247 155L292 150L306 141L302 155Z','#884850')
   path('M107 121L123 105L147 101L183 106L165 112L131 115L120 128Z','#D59162')
   for(let j=0;j<10;j++){
      let x=101+rng()*22,y=98+j*6.8,w=38+rng()*122
      line('M'+x+' '+y+'l'+w*.29+' -1.5l'+w*.71+' 2','#54283D58',1.8)
      line('M'+x+' '+(y-1.6)+'l'+w*.29+' -1.5l'+w*.55+' 2','#FFC78870',1.18)
   }
   for(let j=0;j<155;j++){g.fillStyle=j%3?'#71324345':'#FFC98955';g.fillRect(100+220*rng(),94+70*rng(),1+rng()*6,.38+rng())}
   line('M186 90L279 95Q303 97 310 115L316 140','#FFE1A1',3)
 })
 path('M218 165Q220 152 233 151L256 150L263 157L287 160L311 156Q305 169 274 169Z',grad(0,150,0,169,'#DC905F','#874651'),shadow,1.3)
 line('M221 160Q225 151 244 152L255 151','#ECA06C',1.7)
 // Ближняя лапа идёт вдоль основания
 path('M10 169L10 159Q11 150 20 149L95 147Q121 146 136 138Q154 113 174 124Q190 131 190 152L184 169Z',grad(0,120,0,170,'#D4845900','#BD7555','#A35A4A','#753D47'))
 line('M185 165Q189 144 178 135','#7037499F',1.8)
 line('M184 169H10L10 159Q11 150 20 149L95 147Q115 147 130 141',dark,2.1)
 path('M13 156L19 150L96 148L127 144L143 137L132 150L83 153L49 153Z','#ECA369')
 line('M20 150L102 148L122 145','#FFD693',1.65)
 for(let x of [18,25,33]){line('M'+x+' 168q-2 -10 3 -13','#723944',1.8);line('M'+(x+2)+' 167q-1 -8 2 -11','#F4A977',1)}
 line('M42 158H69L83 157L114 157M62 164H99M129 154L158 151L175 153','#71394799',1.1)
 g.save();g.translate(71,11);g.scale(0.91,0.89)
 // Платок очерчивает профиль. Затылок в лунном свете, лицо в тёплой полутени.
 const headdress='M52 39L55 26L66 13L84 6L108 8L125 13L139 26L147 43L147 55L136 73L150 104L117 112L99 81L83 79L66 82L60 68Z'
 path(headdress,grad(52,43,145,30,'#714158','#915260','#C67C58','#EAAC76'),dark,2.7)
 cut(headdress,()=>{
  path('M70 1L94 11Q109 20 113 43L112 66L138 117L110 122L77 74Z',grad(110,25,121,99,'#663A50','#986055','#452A42'))
  path('M97 5L122 16L139 37L129 55L124 74L138 110L120 113L103 59Z','#A36052')
  path('M95 37Q120 28 148 34L149 54L139 73L152 104L119 116L107 82Z','#714256')
  for(let j=0;j<9;j++){
    let y=37+j*9.1
    const l=100+Math.max(2,j-3)*3
    path('M'+l+' '+y+'l59 -10v5l-59 10Z',grad(l,y,148,y,'#8C5053','#DA8D5B','#F7BD76'))
  }
  path('M108 5L123 14L140 33L146 44L141 58L135 75L152 101L158 98L147 69L159 32Z','#F9C98B')
  line('M114 116L103 77L99 58','#FFBF72A6',3)
 })
 line('M78 8L96 6L118 10L130 17L139 26L146 43M137 76L149 101','#FFDEA3',2)
 // Ухо и головная лента.
 path('M98 50C106 37 118 43 112 56L107 66L101 67L98 59Z','#CA845D','#774050',1.6)
 path('M101 56Q104 44 110 47L107 52L105 61H101Z','#764555')
 const face='M56 34L82 26L101 38L101 56L94 71L83 82L78 85H63L56 82Q53 80 55 75L53 72L54 69L53 66L56 60L45 58L46 55L54 45Z'
 path(face,grad(48,52,101,68,'#A55E4E','#B97552','#D08A5F','#F0B978'),'#56314A',1.66)
 cut(face,()=>{
  path('M54 31L78 28L91 35L81 42L71 40L55 44Z','#EFA769')
  path('M65 46L86 37L99 36L92 49L79 56L70 60L62 57Z','#D88F5F')
  path('M86 29L97 37L102 52L90 67L71 76L75 70L80 60L89 54L91 40Z','#8A4F50')
  path('M80 82L99 58L88 79L80 86L59 86L57 80L64 81Z','#844A4D')
  path('M59 60L66 58L73 68L67 65Z','#934D44')
  path('M55 43L61 43L59 53L64 56L56 59L45 56Z','#B87550')
  path('M55 44L51 53L49 55L56 56L58 46Z','#E9A56B')
  path('M48 57L58 56L63 54L61 59L56 60Z','#74404A')
  path('M61 46Q71 40 85 43L74 50L65 50Z','#81474B')
  path('M63 46Q70 43 79 45Q69 51 63 46Z','#C78457')
  line('M61 45Q68 41 79 44L86 43','#46273A',2.55)
  path('M65 44H70L69 48L66 48Z','#563141');line('M63 46Q70 51 78 46','#5C3546',1.25)
  line('M60 40Q69 35 83 39','#693842',2.95)
  line('M62 38Q69 34 80 37','#FFBB76',1.27)
  path('M55 67L59 65L62 66L69 67L60 70L55 69Z','#844044')
  path('M55 70L65 69L62 72L55 72Z','#CD7952')
  line('M53 68L58 67.7L64 68L69 69','#613040',1.52)
  line('M58 74L64 74','#824442',1.66)
  line('M58 78L68 78L73 76','#E59C61',1.43)
 })
 path('M52 35L55 29L85 22L110 32L105 39L84 29Z','#B96846','#673848',1.56)
 line('M55 30L85 24L105 32','#FFD58E',2.2)
 path('M59 33L62 24L59 14Q63 7 70 12L73 18L69 30L65 35Z',grad(59,19,73,23,'#AD694B','#F9C378','#955042'),'#603548',1.42)
 path('M60 17L64 12L68 17L64 22Z','#905647')
 path('M61 84L78 84L75 98L64 97Z','#754052')
 for(let j=0;j<3;j++)line('M64 '+(87+3*j)+'h11','#B9654F',1.01)
 cut(headdress,()=>{for(let j=0;j<490;j++){g.fillStyle=j%2?'#3E1A3B24':'#FFCD891F';g.fillRect(51+95*rng(),8+104*rng(),.5+rng()*1.7,.35+rng()*.78)}})
 g.restore();g.restore()
}
