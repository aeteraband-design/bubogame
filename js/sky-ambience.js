// Атмосфера над облаками в координатах highSide. Таймер полёта и игровой генератор не затрагиваются.
window.SkyAmbience=(()=>{
    const {sin,cos,PI}=Math, tau=2*PI;
    const clamp=n=>Math.min(1,Math.max(0,n));
    const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
    const palette=[
        // Небо, даль, закат, отражение на облаках, свет.
        ['#30219920','#5325b53c','#ff779c24','#32165633','#ffb8e3'],
        ['#2747b52d','#1b85ed48','#cbacff26','#16288647','#92eaff'],
        ['#005a7632','#0084af55','#50f0eb4f','#0e377361','#a1fff4'],
        ['#032b445a','#053f5b52','#773eb927','#092b4645','#92ffda'],
        ['#00474967','#00857883','#ffbf6533','#04344a69','#ffee91'],
        ['#80246033','#c1446641','#ffad5c67','#8b24514c','#ffe396']
    ];
    const texture=(w,h,draw)=>{
        const cv=document.createElement('canvas');
        cv.width=w;cv.height=h;
        draw(cv.getContext('2d',{willReadFrequently:true}));
        return cv;
    };
    function shine(g,x,y,w,h,tint,alpha,angle=0) {
        g.save();
        g.translate(x,y);
        if(angle)g.rotate(angle);
        g.scale(w,h);
        const grad=g.createRadialGradient(0,0,0,0,0,1);
        grad.addColorStop(0,tint);
        grad.addColorStop(.4,tint+'80');
        grad.addColorStop(1,tint+'00');
        g.fillStyle=grad;
        g.globalAlpha*=alpha;
        g.fillRect(-1,-1,2,2);
        g.restore();
    }
    function atmosphere(city,second,blitz,third) {
        const [top,sky,dawn,base,glow]=palette[city];
        return texture(195,422,g=>{
            g.scale(.5,.5);
            // В Блице цвет карты виден в полутенях. У горизонта светит
            // золотая дымка, сам коридор полёта остаётся тёмным.
            if(blitz)g.globalAlpha=.31;
            else if(third)g.globalAlpha=.65;
            const grad=g.createLinearGradient(0,0,0,844);
            grad.addColorStop(0,top);
            grad.addColorStop(.41,sky);
            grad.addColorStop(.62,dawn);
            grad.addColorStop(.76,base);
            grad.addColorStop(1,base);
            g.fillStyle=grad;g.fillRect(0,0,390,844);
            if(city===1){
                shine(g,36,255,318,90,'#278bff',.29,-.5);
                shine(g,314,494,225,172,'#f66dd9',.23);
            } else if(city===2){
                shine(g,8,66,286,340,'#0c6678',.29);
                shine(g,317,490,247,221,'#4fc3ff',.36);
            } else if(city===3){
                shine(g,0,376,237,369,'#008547',.58,.14);
                shine(g,391,447,190,270,'#00bc79',.37,.1);
                shine(g,261,236,190,168,'#7633d9',.23);
            } else if(city===4){
                shine(g,116,353,324,315,'#00814c',.41);
                shine(g,372,401,190,234,'#91d875',.40);
                shine(g,283,521,211,91,'#ffec99',.25);
            } else if(city===5){
                shine(g,10,416,230,258,'#ff724e',.38,-.16);
                shine(g,322,484,209,187,'#ffcd72',.32,.2);
            }
            if(blitz||third){
                g.globalAlpha=blitz?1:.5;
                shine(g,181,530,201,72,'#ffb950',.31);
                shine(g,89,468,159,23,'#ffd978',.095,1.04);
                shine(g,132,463,131,12,'#ffc460',.11,1.25);
                shine(g,266,442,205,40,'#ffae43',.12,-1.06);
            }
            if(second)shine(g,0,153,322,149,glow,.19,.52);
            // Бережём чистый свет луны и её ореол по всей траектории.
            g.globalCompositeOperation='destination-out';
            shine(g,245,126,207,129,'#000000',1);
        });
    }
    function aurora(span) {
        return texture(span+168,295,g=>{
            for(let i=0;i<span+168;i++){
                const x=i-67;
                const y=198+37*sin(.013*x-1.42)+24*sin(.029*x-2.7)+9*cos(.044*x);
                const h=Math.min(y-2,94+49*cos(.024*x-.31)+39*(.5+.5*sin(.145*x))**2);
                const a=(.77+.11*sin(.257*x)+.06*cos(1.37*x)-.045*cos(1.81*x))*(.86+.14*cos(.087*x));
                const c=g.createLinearGradient(0,y-h,0,y+23);
                const k=h/(h+23);
                c.addColorStop(0,'#5279ff00');
                c.addColorStop(.45*k,'#45dfff36');
                c.addColorStop(.78*k,'#27ffca9a');
                c.addColorStop(.94*k,'#59ffd9ce');
                c.addColorStop(k,'#bbffdab8');
                c.addColorStop(k+.38*(1-k),'#62fdf137');
                c.addColorStop(1,'#70ceff00');
                g.globalAlpha=a;g.fillStyle=c;
                g.fillRect(i,0,1,295);
            }
        });
    }
    // Два огонька на разной глубине. Свет остаётся только за ними.
    function drawOrbit(g,t,travel,second,halo,span){
        g.save();
        for(let i=0;i<2;i++){
            const l=i?73:44,q=i?.44:.68;
            const x=((t*(i?23:34)+78+284*i)%432)-21;
            const y=143+l+q*x-.00087*x*x+3*sin(.27*t);
            g.save();
            g.globalAlpha*=smooth(x/54)*smooth((390-x)/51)*(i?.61:.82);
            g.translate(x*span/390-travel*.16,y);
            g.rotate(Math.atan((q-.00174*x)*390/span));
            const width=i?30:48;
            const tint=i?'#efbfff':'#8deaff';
            const tail=g.createLinearGradient(-width,0,0,0);
            tail.addColorStop(0,tint+'00');
            tail.addColorStop(.58,tint+'42');
            tail.addColorStop(1,'#fffcdded');
            g.fillStyle=tail;
            g.beginPath();g.moveTo(-width,-1.5);
            g.quadraticCurveTo(-width*.45,-1,0,-1.3);
            g.lineTo(0,1.3);g.quadraticCurveTo(-width*.5,.1,-width,-1.5);g.fill();
            g.drawImage(halo,-16,-7,29,14);
            g.fillStyle=second?'#ffe3ff':'#eaffff';
            g.beginPath();g.ellipse(0,0,2.7,1.32,0,0,tau);g.fill();g.restore();
        }
        g.restore();
    }
    // Лунный свет в тумане джунглей. Общий мягкий конус с рассеянным
    // краем гаснет над облаками, нижняя половина экрана остаётся свободной.
    function moonlight(second){
        return texture(176,216,g=>{
            g.translate(88,0);
            for(let j=0;j<216;j++){
                const w=17+j*.32;
                const c=g.createLinearGradient(-w,0,w,0);
                const tone=second?'#ffe1ac':'#f3ffd1';
                c.addColorStop(0,tone+'00');c.addColorStop(.22,tone+'59');
                c.addColorStop(.39,tone+'c8');c.addColorStop(.51,tone+'ff');
                c.addColorStop(.66,tone+'8f');c.addColorStop(1,tone+'00');
                g.globalAlpha=.135*smooth(j/42)*smooth((216-j)/175);
                g.fillStyle=c;g.fillRect(-w-1,j,w*2+2,1);
            }
        });
    }
    function dust(g,t,travel,city,halo,full,span){
        const forest=city===3, count=Math.ceil((full?15:8)*span/390),period=span+81;
        for(let i=0;i<count;i++){
            const p=t*(forest?.88:.52)+i*4.79;
            const x=((i*103+574-(forest?8.7:14)*travel+25*sin(p))%period+period)%period-40;
            const y=forest?450+104*sin(i*9.13)+27*sin(p*.73):485-36*sin(.011*x)+11*sin(i*5.7)+12*cos(p);
            if(x< -14||x>span+14)continue;
            const glow=(.5+.5*sin(2.66*p))**2;
            const k=(forest?12:6)*(.62+glow*.52);
            g.save();
            g.globalAlpha*=.2+.54*glow;
            g.drawImage(halo,x-k,y-k,k*2,k*2);
            g.fillStyle=forest?'#eeffb0':'#fff0ab';
            g.beginPath();g.arc(x,y,(forest?1.37:.87)*(.6+.4*glow),0,tau);g.fill();
            g.restore();
        }
    }
    // Один комплект для текущего пролёта. После смены карты он освобождается.
    let scene;
    function draw(g,t,rise,travel,city,leg,quality=1,span=390){
        const third=leg===4,second=leg===2||third,blitz=leg===3;
        if((!city&&!blitz)||!palette[city]||rise<=.35)return;
        const w=Math.ceil(span);
        if(scene?.city!==city||scene.leg!==leg||scene.w!==w){
            scene={city,leg,w,
                sky:atmosphere(city,second,blitz,third),
                light:city===4?moonlight(second||blitz):null,
                bands:city===2?aurora(w):null,
                halo:texture(36,36,c=>shine(c,18,18,18,18,blitz&&city!==3?'#ffda79':palette[city][4],1))
            };
        }
        const full=quality!==0&&quality!=='low';
        const lift=(1-clamp(rise))*32;
        g.save();
        g.globalAlpha*=smooth((rise-.35)/.31);
        const moon=skyMoon.x(span,travel),moonY=skyMoon.y(span)-lift;
        const mask=new Path2D();
        mask.rect(-1,-1,span+2,846);
        mask.moveTo(moon,moonY-32);
        mask.arc(moon,moonY,32,-PI/2,PI/2);
        mask.closePath();
        if(!tutorialSession&&city!==1)g.clip(mask,'evenodd');
        g.drawImage(scene.sky,0,0,span,844);
        g.translate(0,-lift);
        if(city===1)drawOrbit(g,t,travel,second,scene.halo,span);
        if(city===2){
            const x=-62+29*sin(t*.21)-travel*.19;
            g.save();g.globalAlpha*=(blitz?.39:third?.475:second?.56:.71)+.09*sin(.61*t);
            g.drawImage(scene.bands,x,12*sin(.35*t));
            if(full){
                g.globalAlpha*=.42;
                g.drawImage(scene.bands,x-38,42+11*sin(.28*t),w+195,271);
            }
            g.restore();
        }
        if(scene.light){
            g.save();g.translate(moon+11,skyMoon.y(span));
            g.rotate(.47+.028*sin(.19*t));
            g.drawImage(scene.light,-176,0,352,432);
            g.restore();
        }
        if(blitz||city===3||city===5)dust(g,t,travel,city,scene.halo,full,span);
        g.restore();
    }
    return {draw,release(){scene=null}};
})();
