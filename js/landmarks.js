// Ночные панорамы. Ширина кратна 1000, стык по реке или карнизу.
// Одновременно в памяти только одна большая декорация. Для карточки рисуем в её масштабе.
const NIGHT_SCENES = {
    petersburg:{ sky:['#10143C','#354B93','#EB90B2'], buildings:['#362C68','#1B1745','#191533','#100D2A'], rim:'#90D6FF', light:'#FFD682', bank:'#35204F' },
    istanbul:{ sky:['#080D31','#314274','#F57A67'], buildings:['#492849','#281435','#271331','#150D2A'], rim:'#FFBB7A', light:'#FFDD91', bank:'#402048' },
    paris:{ sky:['#19113F','#743D79','#FC986C'], buildings:['#492344','#261534','#25102E','#110D28'], rim:'#EA918C', light:'#FFDC88', bank:'#3B1A3D' },
    venice:{ sky:['#100F3D','#225790','#FD989C'], buildings:['#233C5D','#14233D','#151534','#100C2D'], rim:'#75DDDB', light:'#FFD194', bank:'#182447' },
    tokyo:{ sky:['#08082C','#3B1B80','#F051AE'], buildings:['#371551','#1E0E3D','#18133F','#0A0923'], rim:'#54FCFF', light:'#FF75BF', bank:'#19103D' },
    manhattan:{ sky:['#080E2D','#133767','#9978BC'], buildings:['#1A264C','#151437','#151632','#0B0924'], rim:'#93DDFD', light:'#FFE29F', bank:'#152248' },
    jungle:{sky:['#090D30','#195272','#57DAB3'],rim:'#67FFEC',light:'#F6DA68',bank:'#10515C'},
    forest:{sky:['#090625','#363577','#C296D5'],rim:'#92CFFF',light:'#FFBF60',bank:'#343464'},
    desert:{sky:['#03061D','#101A48','#384583'],rim:'#A9B6E9',light:'#FFB754',bank:'#352746'}
};
const NIGHT_TOP = 116, NIGHT_BOTTOM = 600;
let activeNight = null;
function nightPanorama(id, small=false, span=1000) {
    if (!small && activeNight?.id===id && activeNight.span===span) return activeNight.canvas;
    const sc=NIGHT_SCENES[id], {rim,light,bank}=sc;
    const k=small?1:Math.min(2,4000/span), c=document.createElement('canvas');
    c.width=span*k; c.height=Math.round((NIGHT_BOTTOM-NIGHT_TOP)*k);
    const g=c.getContext('2d');
    g.scale(k,k); g.translate(0,-NIGHT_TOP);
    const rand=cityRng(901+Object.keys(NIGHT_SCENES).indexOf(id)*61);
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
            at(x,y,1,()=>{
                shape('M-110 200Q-37 108 -34 39Q-25 -5 0 0Q35 -5 44 72L103 200Z',grad(0,0,0,180,'#236073','#50BFA8'));
                shape('M0 0Q35 -5 44 72L103 200H40L17 53Z','#326B80');
            });
        }
        for(let x=0;x<span;x+=15)grove(x,328+12*Math.sin(x*.04),38,'#15455B','#206777');
        for(const x of along([324,724]))at(x,0,x===324?.99:1,()=>{
            const y=x===324?284:240;
            shape('M-166 390L-118 314L-107 '+y+'H91L128 351L164 390Z',grad(0,y,0,150,'#164F59','#081B35'));
            for(let i=-105;i<=95;i+=17) {
                box(i,y,12,80+rand()*38,i%2?'#164157':'#10334B');
                grove(i,y-4-rand()*12,19,'#09464A','#11705C');
            }
            for(const [u,w] of [[-31,39],[15,11]]){
                box(u,y,w,390-y,grad(0,y,0,390-y,'#BEFFF5','#42CFCF','#5DD5FA','#DEFDFB'));
                for(let j=0;j<20;j++)box(u+rand()*w,y+rand()*(360-y),.6+rand()*2,22,'#EEFFFF80');
                for(let j=0;j<26;j++)ellipse(u+rand()*w*1.6-10,383-rand()*7,4+rand()*8,rand()*8,'#9AF9F9B8');
                halo(u+w/2,379,70,rim);
            }
            for(let j=0;j<12;j++){
                const u=j%2?34+rand()*77:-45-rand()*70;
                shape('M'+u+' '+y+'q-9 23 0 '+(12+rand()*56),null,'#093D39',2);
            }
        });
        river(386,[301,326,705,719,747]);
        for(const x of along([320,720])) {
            halo(x,386,83,rim);
            for(let j=0;j<100;j++)box(x+(rand()-.5)*95,388+rand()*55,rand()*22,1.3,'#83FFF792');
        }
        function palm(x,y,s,flip){
            at(x,y,s,()=>{
                g.scale(flip,1);
                shape('M-8 0Q-1 -94 36 -138Q5 -81 8 0Z','#06172C','#14454A',1);
                shape('M2 -51Q9 -96 36 -138Q5 -81 8 0Z','#123E47');
                for(const a of [-1.22,-.72,-.18,.4,.91,1.33]){
                    g.save();g.translate(34,-132);g.rotate(a);
                    shape('M0 0Q-22 -63 22 -95Q6 -78 8 -62L3 -68L7 -52L1 -58L6 -34L-1 -46L3 -26Z','#063439','#0E665C',1.8);
                    shape('M0 0Q-22 -63 22 -95L4 -74L7 -84L-3 -63L-3 -71Q-14 -39 0 0','#071E32');
                    g.restore();
                }
            });
        }
        for(const x of along([100,502,920])){
            const y=392+rand()*18;
            ellipse(x,y,114,10,'#07162B');
            palm(x-32,y,.65+rand()*.36,1);palm(x+69,y,.5+rand()*.22,-1);
            for(let j=-90;j<91;j+=12)grove(x+j,y-9-rand()*10,16+rand()*10,'#06182A','#073F40');
            for(let j=0;j<26;j++)lamp(x+(rand()-.5)*200,y-12-rand()*71,.55+rand());
        }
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
            const col=['#4E4785','#2B326A','#161942'][band];
            box(0,base,span,405-base,col);
            for(let x=0;x<span;x+=5+rand()*12){
                const hill=(1+Math.cos(x*Math.PI/250+band*.8))*23;
                pine(x,base,45+hill+rand()*(40+band*22),col,rim+'24');
            }
            box(0,base-90,span,96,grad(0,base-90,0,96,'#BEB4FF00','#BEB4FF5A'));
        }
        river(390,[318,661,697,737,807]);
        box(0,378,span,31,grad(0,378,0,31,'#BCBFFF00','#B9ADFF50','#B9ADFF00'));
        for(const x of along([825])) {
            for(let i=0;i<130;i++){
                const v=rand()*139;
                box(x+(rand()-.5)*(45+v*.45),394+v,rand()*17,1,'#C0D2FF7D');
            }
        }
        for(const x of along([161,645])){
            const y=390;
            ellipse(x,y,176,12,'#100F32');
            for(let j=-150;j<125;j+=16+rand()*16) {
                if (x%1000>400 && j>0) continue;
                pine(x+j,y,76+rand()*135,'#0C112F','#182454');
            }
        }
        for(const x of along([702]))at(x,389,1,()=>{
            // Домик с тёплыми окнами и деревянный причал.
            box(-76,-4,184,6,ink);
            for(let i=0;i<5;i++)box(3+i*21,0,3,7,ink);
            box(28,-79,10,35,ink);
            for(let j=0;j<7;j++)ellipse(33+Math.sin(j*.9)*4,-84-j*6,5+j,5+j,'#EFDFFF24');
            shape('M-54 0V-44L-21 -81L12 -44V0Z',grad(0,-62,0,64,'#3F2551','#A9564D'));
            box(12,-44,44,44,'#3B1F43');
            shape('M-21 -81H27L64 -40H12Z','#1A173D',rim,1);
            shape('M-66 -38L-21 -87L20 -38H11L-21 -75L-55 -38Z',ink,'#918AC9',1.6);
            for(let j=0;j<7;j++)stroke(-54,-j*6,55,-j*6,1,'#17092288');
            for(const u of [-42,-16,20,40]){
                halo(u+6,-21,26,light);
                box(u,-30,11,18,cream);stroke(u+5,-30,u+5,-12,1,bank);stroke(u,-23,u+11,-23,1,bank);
            }
            lamp(-21,-52,5);lamp(94,-9,2);
        });
        for(const x of along([149,443,602,914])){
            for(let j=0;j<25;j++)lamp(x+(rand()-.5)*122,389-rand()*64,.5+rand()*.9,'#FFE373');
        }
        for(const x of along([84,438,893])){
            ellipse(x,510,118,22,'#080B24');
            for(let j=0;j<4;j++)pine(x+rand()*74-42,505,118+rand()*127,'#070B24','#101838');
            for(let j=0;j<74;j++){
                const u=x+rand()*167-83;
                stroke(u,511,u+(rand()-.5)*16,487+rand()*22,2,'#090D28');
                if(j%8===0)lamp(u,466+rand()*25,.85,'#FFC853');
            }
        }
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
        dune(347,13,6,.5,'#39375F','#19183B','#8785BE');
        dune(362,15,7,3,'#423255','#1B1438','#7978AE');
        function pyramid(x,y,s){
            at(x,y,s,()=>{
                shape('M-108 0L0 -92L94 0Z',grad(0,-92,0,92,'#302451','#100E2C'));
                shape('M0 -92L94 0H-27Z',grad(0,-92,28,92,'#B48A72','#6D4854','#402039'));
                for(let j=1;j<23;j++){
                    const f=j/23,h=4*j-92;
                    stroke(-108*f,h,94*f,h,.65,'#27183255');
                    for(let n=0;n<j;n++){
                        const u=(n+.5-j*.53)*8.3;
                        box(u,h+.5,rand()*6+2,1.3,rand()<.5?'#FFDEAA21':'#180C3224');
                    }
                }
                stroke(0,-92,94,0,1.35,rim);
                stroke(0,-92,-27,0,1,'#D3A775');
                shape('M-12 -82L0 -92L10 -82Z','#FFD383');
                shape('M-12 -82L0 -92L-3 -82Z','#905140');
                halo(0,-90,12,light,'43');
            });
        }
        for(const x of along([183,622,802]))pyramid(x,378,x%1000===622?.55:.68);
        for(const x of along([286,710]))pyramid(x,395,x%1000===710?1.06:.93);
        dune(385,14,9,2.1,'#734457','#311D40','#CBA07C');
        const sand=dune(409,11,8,4.6,'#623548','#1B122F','#BC856F');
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
        for(const x of along([99,402,567,594,771,911]))datePalm(x,sand(x)+2,.42+rand()*.45);
        for(const x of along([172,443,692])){
            at(x,sand(x)-1,1,()=>{
                ellipse(0,4,73,6,'#170C1FA6');
                for(const [u,v,s] of [[-38,1,.65],[36,9,.76],[0,2,1]])at(u,v,s,()=>{
                    shape('M-27 4L-23 -7L0 -22L22 -8L28 4Z','#251733');
                    shape('M-8 4L0 -20L8 4Z',grad(0,-16,0,20,'#DF5933','#FFE397'));
                    shape('M-30 -6L0 -24L28 -6L0 -12Z','#843934','#E59151',1);
                    stroke(0,-24,0,-29,1,ink);
                    halo(0,1,16,light,'A0');
                    lamp(-21,-3,1.35);lamp(21,-3,1.35);
                });
                halo(18,9,25,'#FF8430','B0');
                ellipse(18,9,3,2,cream);
            });
        }
        const near=dune(433,18,6,1.4,'#46283F','#150F2B','#9D6058');
        for(let j=0;j<span/2;j++){
            const x=rand()*span;
            box(x,near(x)+rand()*48,rand()*3,.8,'#FFD7A62B');
        }
        dune(474,22,12,3.8,'#2D1C3B','#0C0C25','#60405C');
        dune(513,15,11,.5,'#19122C','#07091E','#352952');
    }
    ({petersburg,istanbul,paris,venice,tokyo,manhattan,jungle,forest,desert})[id]();
    if(!small)activeNight={id,span,canvas:c};
    return c;
}
