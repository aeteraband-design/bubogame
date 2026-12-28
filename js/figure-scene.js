// Фон за фигуркой и передний план. Координаты помостов рассчитаны на окно шириной 356.
function drawFigureScene(scene,id,card=null) {
    const d=card||scene.closest('dialog');
    // У двух общих тем нет домашней карты. На финише показываем текущую.
    const home=cityForTopic(id),map=home<0?route.current:home;
    const forest=map===3;
    // Номера палитр помостов не учитывают лесной причал.
    const world=map>3 ? map-1 : map;
    const lake=document.createElement('canvas');
    lake.className='lake';
    lake.width=card?2350:1120;
    lake.height=796;
    const g=lake.getContext('2d'),pic=cityPicture(map,'album');
    const [x,y,w,h]=[[157,36,694,504],[215,151,591,389],[163,0,685,540],[230,142,560,398],[183,128,643,412],[186,126,644,414]][map];
    if(card){
        // Продолжение панорамы под надписью, исходный масштаб под совой.
        const end=(pic.width-x)*1120/w;
        g.drawImage(pic,x,y,pic.width-x,h,0,0,end,796);
        g.save();g.translate(2*end,0);g.scale(-1,1);
        g.drawImage(pic,x,y,pic.width-x,h,0,0,end,796);
        g.restore();
    }else g.drawImage(pic,x,y,w,h,0,0,1120,796);
    if(forest){
        g.scale(2,2);
        let rng=cityRng(7)
        for(let i=0;i<165;i++){
         let h=rng()*130,x=460+(rng()-.5)*(28+h*.52)
         g.fillStyle='rgba(255,182,108,'+(rng()*.52*(1-h/187))+')';g.fillRect(x,251+h,2+rng()*14,1.4)
        }

    }else{
        lake.style.maskImage='linear-gradient(transparent 1%,black 42%,black 87%,transparent)';
        scene.classList.toggle('city-stage',map===0);

    }
    const colors=[MOON_COL.y,null,{...MOON_COL.ice},MOON_COL.forest,MOON_COL.jungle,MOON_COL.dunes];
    const moon=document.createElement('canvas');
    const source=map===1 ? parkPlanetSprite() : moonBuild(1,114,2,colors[map]);
    const size=map===1 ? Math.ceil(128*Math.min(3,window.devicePixelRatio || 1)) : source.width;
    moon.width=moon.height=size;
    const sky=moon.getContext('2d');
    sky.imageSmoothingQuality='high';
    sky.drawImage(source,0,0,size,size);
    moon.className='map-moon';
    scene.prepend(lake);
    scene.append(moon);
    const floor=document.createElement('canvas');
    if(forest){
        drawFigurePier(floor,!!card);
        if(!card){
            const foot=document.createElement('div');
            foot.className='footwood';
            foot.append(floor);
            d.append(foot);
        }
    }else drawFigurePlatform(floor,world,d,!!card);
    const front=document.createElement('canvas');
    front.width=floor.width;
    front.height=forest?270:330;
    front.getContext('2d').drawImage(floor,0,0);
    front.className='extension';
    scene.append(front);
}

function drawFigurePier(ext,wide=false) {
    const w=356,h=240
    ext.width=2*(wide?520:w);ext.height=h*2
    let c=ext.getContext('2d',{willReadFrequently:true});c.scale(2,2);c.translate(0,20)
    const r=cityRng(111)
    c.fillStyle='#201a45';
    for(let i=0;i<320;i++){c.fillStyle=i%4?'#66549260':'#ecc09240';c.globalAlpha=.14;c.fillRect(r()*w,r()*h,2+r()*10,.75);c.globalAlpha=1}
    let a=105
    c.translate(w/2,0)
    const depth=62, seams=Array.from({length:9},(_,i)=>depth*i/(9.4-i))
    function stroke(d,color,width){c.strokeStyle=color;c.lineWidth=width;c.stroke(new Path2D(d))}
    function oval(x,y,w,h,t){c.fillStyle=t;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill()}
    function ramp(x,y,u,v,colors){const l=c.createLinearGradient(x,y,u,v);colors.forEach((v,i)=>l.addColorStop(i/(colors.length-1),v));return l}
    for(let j=0;j<seams.length-1;j++){
     const y=seams[j],step=seams[j+1]-y,x=(a-3)*(1+y/depth),b=(a-3)*(1+(y+step)/depth)
     const board=new Path2D('M'+(-x)+' '+y+'H'+x+'L'+b+' '+(y+step)+'H'+(-b)+'Z')
     c.save();c.clip(board)
     c.fillStyle=ramp(0,y,0,y+step,['#88719f','#5b4979','#493a68','#473762','#312649'])
     c.fillRect(-180,y,wide?520:360,step)
     for(let i=0;i<32;i++){
     const u=(r()-.5)*2*b,v=y+r()*step
     stroke('M'+u+' '+v+'q'+(r()*20)+' '+(r()*2-1)+' '+(r()*52+6)+' 0',i%3?'#1a11353b':'#edc0ff35',.35+r()*.48)
     }
     for(const s of [-1,1]){
     const u=s*(x+b)*.45,v=y+step*.5
     oval(u,v+.6,2.1,1.1,'#9886ab');oval(u,v,2,1.2,'#231834');oval(u+.4,v-.3,1,.42,'#b3a4ca')
     }
     if(j===2||j===3){for(let i=1;i<=3;i++){c.beginPath();c.ellipse(j===2?-86:100,y+step*.48,i*3.5,i*.72,.02,0,Math.PI*2);c.strokeStyle='#28173966';c.lineWidth=.65;c.stroke()}}
     const rim=ramp(-b,y,b,y,['#b1a3cf','#63527d','#735982','#9080aa','#c99da5'])
     for(let sign of [-1,1]){let u=sign*(x+b)*.44;stroke('M'+u+' '+(y+step*.67)+'q6 -1 13 0t21 0','#e6bb9250',.5)}
     c.fillStyle=rim;c.fillRect(-180,y+.3,360,.93)
     c.restore();c.lineWidth=1.15;c.strokeStyle='#120c29';c.stroke(board)
    }

    const pixels=c.getImageData(0,0,ext.width,ext.height),data=pixels.data
    for(let k=0;k<data.length;k+=4){
     if(!data[k+3])continue
     const x=(k/4%ext.width)/2-178,y=Math.floor(k/4/ext.width)/2-20
     const flux=1/(1+(x/85)**2+((y-13)/18)**2)**1.55
     const brightness=wide ? .35+.7*flux : .025+.052/(1+((y-158)/66)**6)+.98*flux+.17/(1+((y-13)/45)**4)
     data[k]=12+data[k]*brightness
     data[k+1]=10+data[k+1]*brightness
     data[k+2]=29+data[k+2]*(brightness+.006)
    }

     for(let k=0;k<data.length;k+=4){
     const x=(k/4%ext.width)/2-178,y=Math.floor(k/4/ext.width)/2-20
     if(y<0||y>48||Math.abs(x)>100*(1+y/depth))continue
     const edge=seams.some(z=>Math.abs(y-z-.85)<.65)
     const glint=(Math.exp(-(((x-89+y*.54)/31)**2))+.42*Math.exp(-(((x+94-y*.4)/21)**2)))*Math.exp(-(((y-10)/18)**2))
     const gain=glint*(edge?.72:.32)*(.91+.09*Math.sin(x*.31+y*.12))
     for(let a=0;a<3;a++)data[k+a]+=([255,191,100][a]-data[k+a])*gain
     }
     c.putImageData(pixels,0,0)
    for(const side of [-1,1]){const x=side*(a-3-12)*(1+11/depth)
     c.save();c.translate(x,0)
     const grad=colors=>ramp(-10,0,10,0,colors)
     oval(side*3,12.4,14,2.7,'#0c082957');oval(side*.6,12,11,2.2,'#120b29d9')
     const trunk='M-10 -9L-9.6 11C-9.6 13.9 9.6 13.9 9.6 11L10 -9Z'
     c.lineJoin='round';stroke(trunk,'#110e2a',2)
     c.fillStyle=grad(['#282035','#574363','#493657','#2f2341','#281b37','#715272'])
     c.fill(new Path2D(trunk))
     c.save();c.clip(new Path2D(trunk))
     for(let i=0;i<18;i++){let u=r()*19-9.5;stroke('M'+u+' -9q'+(r()-.5)*1.6+' 11 0 23',i%3?'#150d2f66':'#f6c6b545',.3+r()*.63)}
     c.fillStyle=ramp(0,6,0,15,['#150d2e00','#150d2e80']);c.fillRect(-10,6,20,10);c.restore()
     c.save();c.translate(0,-9);c.scale(1,.57);c.translate(0,9);oval(0,-9,10.8,3.85,'#21152f');oval(0,-9.3,10.2,3.3,grad(['#a58aaa','#826589','#866684','#bd9e9c','#ffdaab']))
     oval(6,-10,3.8,.72,'#ffde9da8');oval(0,-9,8.85,2.62,'#594263');oval(.3,-9.1,6.4,1.97,'#95718b');oval(.4,-9,5.75,1.57,'#614864');oval(.9,-9,2.95,.85,'#916c82')
     stroke('M-8 -10q5 -2 14 -.6','#ffc59799',.7)
    stroke('M4 -7.7l4 1.6M-7 -10l-3 -1','#291835',.85)
     c.restore();for(let y of [-1.6,1.8]){
     const arc='M-10 '+y+'q9.6 3.1 20 -.32'
     c.lineCap='round';stroke(arc,'#21152e',4.4)
     stroke(arc,grad(['#805446','#ceb082','#b18a67','#916647','#ffce8b']),3)
     stroke('M-10 '+(y-.8)+'q9.6 3.1 20 -.32','#ffe6ab99',.76)
     for(let k=-9;k<=9;k+=2.3){let v=y+1.4-k*k*.015;stroke('M'+(k-.52)+' '+(v+1.18)+'l1.18 -2.35','#4b2c34ad',.67);stroke('M'+(k+.3)+' '+(v+.36)+'l.59 -1.2','#fff4cfa1',.5)}
     }
     c.restore()
    }
}

// 0 — крыша, 1 — неоновая площадка, 2 — лёд, 3 — джунгли, 4 — песчаник.
function drawFigurePlatform(ext,world,d,wide=false) {
    const w=356,h=240
    ext.width=2*(wide?520:w);ext.height=h*2
    let c=ext.getContext('2d',{willReadFrequently:true});c.scale(2,2);c.translate(0,50)
    const r=cityRng(111)

    const [base,face,tint,edge,lit]=[
    ['#100f2a','#413659','#836ba7','#ff729a','#ffbadc'],
    ['#0d1030','#222552','#7440be','#37f9ff','#eb83ff'],
    ['#0e1c37','#4989b5','#8edaf4','#98fff9','#ddfaff'],
    ['#091828','#394f54','#748c79','#62e6ae','#ffe394'],
    ['#24142b','#8b5147','#df9a61','#ffbf57','#ffe7a0']][world]
    function path(d,fill,line,width=1){const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p)}if(line){c.lineWidth=width;c.strokeStyle=line;c.stroke(p)}}
    function oval(x,y,a,b,color){c.beginPath();c.ellipse(x,y,a,b,0,0,7);c.fillStyle=color;c.fill()}
    function ramp(x,y,u,v,...cols){let gr=c.createLinearGradient(x,y,u,v);cols.forEach((v,i)=>gr.addColorStop(i/(cols.length-1),v));return gr}
    c.translate(178,0)
    c.fillStyle=ramp(0,0,0,43,base+'00',base+'48',base+'ad',base);if(!wide&&world!==2&&world!==1)c.fillRect(-180,0,wide?520:360,240)
    const depth=62,dx=(a,y)=>a*(1+y/depth)
    function quad(a,b,y,h,fill,line,stroke){path('M'+dx(a,y)+' '+y+'H'+dx(b,y)+'L'+dx(b,h)+' '+h+'H'+dx(a,h)+'Z',fill,line,stroke)}
    const width0=[119,112,118,107,108][world]

    const hue=d.style.getPropertyValue('--tone')
    c.save()
    const surface=new Path2D(world===1?'M-116 27C-96 35 -144 45 -192 64V260H'+(wide?'321L192 64':'192V64')+'C144 45 96 35 116 27Z':world===2?'M-185 43L-165 36L-154 32L-142 21L-117 16L-125 12L-119 8L-118 0H118L119 8L125 12L117 16L142 21L154 32L165 36L185 43'+(wide?'L201 50L210 62L235 70L252 85':'')+'V260H-185Z':'M-'+width0+' 0H'+width0+'L600 260H-600Z')
    c.clip(surface)
    c.fillStyle=ramp(0,0,0,85,face,base);c.fillRect(-180,0,wide?520:360,250)
    if(world===2){
     for(let j=0;j<90;j++){const x=r()*400-200,y=r()*65;path('M'+x+' '+y+'l'+(r()*45-20)+' '+(r()*13-5)+'l'+(r()*34-17)+' '+(r()*12-5)+'Z',j%3?'#98faff22':'#daf7ff44')}
     for(let a of [-92,-64,70,95])path('M'+a+' 0l'+a*.16+' 10l'+(-a*.09)+' 2l'+a*.23+' 7l'+(-a*.12)+' 6l'+a*.45+' 16',null,'#acfaff91',.8)

    }else if(world===1){
     c.fillStyle=ramp(0,0,0,66,'#2d2850','#191633','#100d23');c.fillRect(-180,0,wide?520:360,114)
    }else if(world===0){
     c.fillStyle=ramp(0,0,0,75,'#454164','#292347','#191635');c.fillRect(-180,0,wide?520:360,190)
     for(let row=0;row<4;row++){
     const y=[0,17,42,81,140][row],h=[17,42,81,140][row]
     for(let x=-192;x<180;x+=77){
     quad(x,x+77,y,h,'#35305137','#130f29aa',.7)
     quad(x+.6,x+76.4,y+.6,y+1.2,'#dcdfff2a')
     for(let j of [x+3,x+74])oval(dx(j,y+3),y+3,.92,.55,'#17132f')
     }}
    }else{
     const rise=15.8
     for(let j=0;j<7;j++){
     let y=j*rise*6.6/(7-j),h=(j+1)*rise*6.6/(6.01-j)
     const size=world===0?58:world===3?39:51
     for(let x=-220+(j%2)*size/2;x<210;x+=size){
     quad(x,x+size,y,h,ramp(0,y,0,h,tint,face,face,base),base+'96',.75)
     quad(x+1,x+size-1,y+.75,y+1.45,tint+'8c')
     if(world===0){
     for(let v of [x+3,x+size-3]){oval(dx(v,y+3),y+3,1.3,.68,'#130e24');oval(dx(v,y+3),y+2.7,.74,.28,'#fff5fb')}
     quad(x+3,x+size-3,y+1.6,y+2.2,'#efe3ff30')
    }
    if(world===3)for(let l=0;l<6;l++)oval(dx(x+r()*size,y+3),y+3+r()*5,r()*4,.8,'#36482480')
     }
     }
    }

    function neon(d,col,k){c.save();c.shadowColor=col;c.shadowBlur=9;path(d,null,col,k);c.restore()}
    function flare(x,y,rx,ry,col){c.save();c.translate(x,y);c.scale(rx,ry);let a=c.createRadialGradient(0,0,0,0,0,1);a.addColorStop(0,col);a.addColorStop(1,col.slice(0,7)+'00');oval(0,0,1,1,a);c.restore()}
    if(world===2){
     for(let i=0;i<36;i++){let x=r()*292-146,y=2+r()*36
     path('M'+x+' '+y+'l'+(r()*16+4)+' '+(r()*4-2)+'l'+(r()*22-14)+' '+r()*3+'Z',i%2?'#8aedff38':'#223a753e')}
     for(const side of [-1,1]){c.save();c.scale(side,1)

     path('M118 0L119 8L125 12L117 16L142 21L154 32L165 36L185 43'+(wide?'L201 50L210 62L235 70L252 85':''),null,'#e1fcff',3.3)

     path('M82 6L79 12L84 13L74 17M98 8L107 14L99 19L108 24',null,'#d7faff73',.65)
     flare(99,6,36,13,'#cfffff94');c.restore()}
    }
    for(let j=0;j<620;j++)oval(r()*360-180,r()*70,r()*1.1,.22,r()>.5?'#ffffff20':'#11072132')
    for(let sign of [-1,1]){
     c.save();c.scale(sign,1)
     if(world===0){
     quad(104,119,0,52,ramp(110,0,135,13,'#21203c','#444061','#231f40'))
     quad(104,105,0,52,'#aaa5cd77')
     quad(116,119,0,52,'#171530')
     for(let y of [2,12,24,39]){
     quad(107,114,y,y+6,'#110e2a')
     for(let a=1;a<6;a+=1.4)quad(107,114,y+a,y+a+.55,'#6a658a')
     }
     flare(99,7,37,15,hue+'73')
     }else if(world===3){
     quad(96,107,0,60,'#142d31');quad(96,97,0,60,'#779e7196')
     for(let y=0;y<40;y+=5)quad(98,106,y,y+4.4,ramp(104,y,104,y+4,'#53735b','#223b3b'))
     flare(86,7,33,12,'#8effb856')
     }else if(world===4){
     const e=width0+1
     quad(e-13,e,0,114,ramp(e-20,0,e+18,24,base,face,tint,base))
     for(let a of [e-12,e-11,e-3,e-2])quad(a,a+.9,0,114,a===e-11?lit:edge)
     for(let j=0;j<18;j++){
     const y=2+j*6,pt=(x,v)=>dx(e-x,y+v)+' '+(y+v)
     path('M'+pt(7,0)+'L'+pt(4,2.4)+'L'+pt(7,4.8)+'L'+pt(10,2.4)+'Z',j%2?'#185168':'#1c7188',lit,.8)
     }
     flare(83,9,24,10,world===3?'#80ffb76a':'#ffe19a77')
     }
     c.restore()
    }
    c.restore()

    if(world===1){
     c.save()


     const y=17
     const rail=ramp(-120,0,120,0,'#ff7bfc','#bf77ff','#9495ff','#52dafa','#6dfaff')
     const metal=ramp(-130,0,130,0,'#544373','#1e1837','#524b82','#1e2147','#4b7193')
     oval(0,y+3,130,19,metal)
     oval(0,y,130,19,ramp(0,0,0,38,'#3b3962','#272449','#302855','#14162f'))
     c.lineCap='round'
     function loop(rx,ry,cy,ink,w,blur=0){
     c.save();c.beginPath();c.ellipse(0,cy,rx,ry,0,0,2*Math.PI);c.strokeStyle=ink;c.lineWidth=w
     if(blur){c.shadowColor='#8686ff';c.shadowBlur=blur}
     c.stroke();c.restore()
     }
     loop(129,18.9,y,'#bfc9ffc4',.85)
     for(let [a,b,w] of [[120,17,1.8],[103,14,1.25],[83,11,.9]]){
     loop(a,b,y,'#0e1028',w+2)
     loop(a,b,y,rail,w,6)
     }
     for(let side of [-1,1]){
     c.save();c.scale(side,1)
     c.translate(0,-2);const ink=side>0?'#62f9ff':'#fa7eff'
     path('M102 32C119 29 130 25 130 19C130 23 125 27 119 29C108 35 148 45 188 60'+(wide?'L244 94':'')+'L190 69C140 47 91 39 102 32',ramp(110,25,114,52,'#635588','#282647','#161735'))
     neon('M130 19C130 25 116 29 112 31C103 36 151 49 186 63'+(wide?'L244 88':''),ink,1.65)
     path('M104 32C84 38 146 52 183 71',null,ink+'af',.85)
     for(let j=0;j<3;j++)oval(100-j*4.5,25.9+j*1.1,1.15,.51,ink)
     flare(86,18,44,14,ink+'5c');c.restore()
     }

    c.restore()
    }
    if(world===2)for(const sign of [-1,1]){c.save();c.scale(sign,1)
     for(let j=0;j<20;j++){let x=r()*164,y=16+r()*70;path('M'+x+' '+y+'l-10 3 12 4 22 -2Z','#adffff15')}
     path('M76 10L64 22L83 28L91 38L85 42L125 64L103 74L142 97M91 38L117 40L125 46M85 42L63 47L54 57',null,'#9bdeff7a',.8)
     flare(125,22,32,14,'#41c3ff40')
     c.restore()
    }

    const rgbShadow=[[29,17,45],[20,19,51],[14,32,60],[11,35,39],[46,24,33]][world]
     const tc=hue.slice(1)
     const night=rgbShadow.map((v,i)=>Math.round(v*.84+parseInt(tc.slice(i*2,i*2+2),16)*.035))
     d.style.setProperty('--ground','rgb('+night.join(' ')+')');
    // Коэффициент затемнения одинаков для всей строки. Блики нужны
    // только у ледяных кромок, растений и огней пустыни.
    const light = [null,null,[52,92,111],[34,112,78],[107,66,21]][world];
    const im=c.getImageData(0,100,ext.width,380), v=im.data;
    for(let row=0; row<im.height; row++){
        const y=row/2;
        const gain=world===1 ? .96/(1+Math.pow(Math.max(0,y-21)/23,3))
            : .91/(1+Math.pow(Math.max(0,y-9)/20,2.7))+.02;
        const fade=Math.max(wide ? .31 : 0,Math.min(1,(107-y)/34)*gain);
        const falloff=light && y<55 ? Math.exp(-(((y-9)/15)**2)) : 0;
        for(let x=-178,k=row*im.width*4; x<ext.width/2-178; x+=.5,k+=4){
            if(!v[k+3])continue;
            const glint=falloff && (Math.exp(-(((x-89+y*.44)/27)**2))+
                .28*Math.exp(-(((x+94-y*.4)/21)**2)))*falloff;
            for(let a=0;a<3;a++)v[k+a]=night[a]+fade*(v[k+a]-night[a]*.55)+(glint && glint*light[a]);
        }
    }
    c.putImageData(im,0,100);
    for(const side of [-1,1]){
     c.save();c.translate(side*(world===0?110:103),6);c.scale(side,1)
     if(world===0){

     c.translate(-6,0)
     flare(0,0,16,3,'#080521ef')
     path('M-10 0L-8 -4H8L10 0Z',ramp(0,-4,0,0,'#67658c','#191832'),'#120f29',.7)
     path('M-6 -4L-6 -12H6V-4Z','#292447','#777599',1)
     c.translate(-1,-11);c.rotate(-.43)
     path('M-6 2V-8H6V2Q0 6 -6 2Z',ramp(-6,0,6,0,'#13122a','#615b81','#393754','#1b1831'),'#13132a')
     for(let j of [-3,-1,1])path('M-5 '+j+'q5 3 10 0',null,'#adacd484',.6)
     oval(0,0,1.35,1.35,'#b3b0d1');oval(0,0,.8,.8,'#191532')
     oval(0,-8,7.3,4.9,'#17132f');oval(0,-8,6,3.8,hue);oval(0,-8,4,2.6,'#ffffffcd')
     oval(-2,-9,1.5,.75,'#ffffffaa');flare(0,-8,21,19,hue+'95')
     }else if(world===1){

     }else if(world===2){

     c.translate(-23,-4)

     flare(17,5,21,4,'#18547c84')
     path('M1 4L12 2L22 4L34 2L36 5L28 7L13 6Z','#d4fcff9a')
     c.scale(1.52,1.52);for(let j=0;j<3;j++){c.translate(6,1);c.rotate(j===1?.13:-.11);let h=[14,27,18][j];path('M-6 0L-3 -'+(h-5)+'L2 -'+h+'L6 0Z',ramp(-4,0,5,0,tint,face,edge),lit,.6);path('M-6 0L2 -'+h+'L0 0Z','#ebffff88');path('M0 0L2 -'+h+'L5 0Z','#177bd297');path('M-3 -'+(h-5)+'L2 -'+h+'L1 -'+(h-8)+'Z','#f1fdff')}
     }else if(world===3){

     c.translate(-2,0);flare(0,0,23,4,'#071c22d0')
     for(let [a,h,w] of [[-1.42,19,5],[1.55,27,6],[-.35,27,6],[.6,32,6],[1.07,30,7],[-.93,24,5],[.13,22,6],[-1.28,15,4],[1.37,21,5]]){
     c.save();c.rotate(a+(r()-.5)*.12);c.scale(w/6,h/30)
     path('M0 0C-8 -7 -8 -22 3 -30C3 -22 13 -12 0 0',ramp(0,0,0,-30,'#102632','#247662','#87cd84'),'#0c3436',.72)
     path('M0 0Q-1 -16 3 -29Q-7 -14 0 0','#a4eda749')
     path('M0 -1Q0 -17 3 -28M1 -10L5 -16M1 -15L-3 -21',null,'#bcf3967a',.58);c.restore()}
     for(let [x,y,z] of [[13,-13,.5],[3,-7,.88]]){
     c.save();c.translate(x,y);c.scale(z,z);for(let i=0;i<5;i++){c.rotate(1.2566);path('M0 0C-8 -6 -2 -12 1 -8C6 -9 6 -3 0 0',ramp(0,-9,0,0,'#ff987f','#e24358','#93213e'),'#82213e',.42)}
     oval(0,0,2.8,2.6,'#ffba43');oval(-.6,-.5,1.4,1.4,'#fff6b8');c.restore()}
     }else{

     c.translate(-11,1)
     oval(0,1,16,2.4,'#291020b0')
     const brass=ramp(-10,0,10,0,'#552244','#ffa843','#ffe392','#b65b23','#68252a','#f7a94b')
     for(let [w,y,h] of [[12,-2,3],[10,-5,3],[8,-9,4],[7,-16,7],[9,-19,3],[12,-22,3]]){
     path('M-'+w+' '+y+'h'+(2*w)+'v'+h+'h-'+2*w+'Z',brass,'#391528',.7)
     oval(0,y,w,1.35,brass,'#ffdf67');path('M-'+(w-1)+' '+y+'q'+(w-1)+' 2 '+(w-1)*2+' 0',null,'#ffdd87',.6)}
     for(let x of [-4,0,4])path('M'+x+' -16l1.9 3.5 -1.9 3.5 -1.9 -3.5Z','#146575','#ffc650',.4)
     path('M-11 -21Q0 -17 11 -21M-8 -6Q0 -4 8 -6',null,'#ffe07d',.8);oval(0,-22,10,1.8,'#ffb229');flare(0,-21,23,22,'#ff8b1ccd')
     path('M-7 -22Q-10 -26 -6 -32Q-6 -29 -4 -28C-6 -34 3 -36 -1 -43Q7 -36 4 -29Q7 -31 7 -33Q11 -25 6 -22Z',ramp(0,-42,0,-22,'#ff6c14','#ff9319','#ffde3d'))
     path('M-4 -22Q-6 -26 1 -34Q0 -28 3 -29L4 -22Z','#fffcaf')
     for(let [x,y] of [[5,-39],[-5,-36],[-3,-46]])oval(x,y,.7,1,'#ffba4d')
     flare(0,-27,25,26,'#ffb13777');flare(-6,4,22,5,'#ff9b3885')
     }
     c.restore()
    }
}
