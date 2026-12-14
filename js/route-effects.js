// Особые продукты используют общий счётчик. Обычная еда, напитки и снежная струя независимы.
const routeEffects=(()=>{
 const names=['Замерзание','Гиперактивность','Ледяной плен','Пчелиный переполох','Галлюцинации','Мираж'];
 const rng=cityRng(Date.now()^731);
 const {sin,cos,PI}=Math;
 let id=0,left=0,total=0,taps=0,stings=0,kick=0,burst=0,pulse=0,illusion=0,clean=true;
 const age=()=>(total-left)/60;
 const master=()=>skRank('cold')===5;
 const active=()=>gameActive && !tutorialSession && !quizActive() && id===route.current?id:0;
 const locked=()=>active()===2;
 function reset(){
    idle=refill=0;
    left=id=total=taps=stings=kick=burst=pulse=0;
 }
 function sound(sequence){
    const c=AudioFX.ctx;
    if(!c||c.state!=='running'||!AudioFX.sfxGain||AudioFX.isSfxMuted)return;
    sequence.forEach((f,j)=>{
       const osc=c.createOscillator(),gain=c.createGain(),now=c.currentTime+j*.067;
       osc.type=id===3?'triangle':'sine';
       osc.frequency.setValueAtTime(f,now);
       osc.frequency.exponentialRampToValueAtTime(f*(id===5?.72:1.13),now+.12);
       gain.gain.setValueAtTime(.0001,now);
       gain.gain.exponentialRampToValueAtTime(.065,now+.012);
       gain.gain.exponentialRampToValueAtTime(.0001,now+.18);
       osc.connect(gain);gain.connect(AudioFX.sfxGain);osc.start(now);osc.stop(now+.19);
    });
 }
 function start(){
    reset();id=route.current;clean=true;
    total=left=ADMIN_CFG.freezeSec*60*skDur('cold');
    illusion=Math.floor(rng()*3);
    if(id===2){
       taps=master()?3:5;
       owl.vy=0;AudioFX.playFreeze();Haptics.hit();
    }else routeScore.cue(AudioFX,id);
    Haptics.powerup();updateBuffHUD();
 }
 function finish(){
    if(id!==2)routeScore.cue(AudioFX,id,true);
    if(clean)FlightScore.event('cool');
    reset();updateBuffHUD();
 }
 // Время ожидания идёт отдельно от остановленного игрового мира.
 let idle=0,refill=0;
 function refreeze(dt){
    if(!locked()||taps>=(master()?3:5))return;
    const prev=idle;idle+=dt;
    refill+=Math.max(0,idle-Math.max(prev,27))/30;
    if(refill>=1-1e-8){
       taps++;refill=Math.max(0,refill-1);
       if(taps===(master()?3:5))refill=0;
       updateBuffHUD();
    }
 }
 function chip(){
    if(!locked())return false;
    Haptics.flap();taps--;idle=refill=0;
    if(!taps){
       spawnIceBurst('thaw');AudioFX.playFreezeEnd();
       owl.vy=-1.65;owl.wing=1;finish();
    }else{
       sound([800+145*taps,1500+155*taps]);
       updateBuffHUD();
    }
    return true;
 }
 function buff(){
    if(!id)return null;
    const a=routeFood.get('icecream',id);
    return {key:'special',left,text:id===2?'Расколи лёд · '+taps:names[id]+': '+Math.ceil(left/60)+'с',color:a.color,svgIcon:routeFood.svg(a.faClass,15)};
 }
 function flap(){
    const k=active();
    if(k===1){
       // Новый тап заменяет незавершённый дополнительный взмах.
       kick=rng()<(master()?.24:.4)?15:0;
    }
    if(k===4)owl.vy*=1+(master()?.22:.35)*sin(age()*3.05);
 }
 function tick(dt){
    if(!id||!active()||locked())return;
    const before=age();
    left=Math.max(0,left-dt);pulse=Math.max(0,pulse-dt);burst=Math.max(0,burst-dt);
    if(id===4 && left>54 && Math.floor(age()/2.25)>Math.floor(before/2.25))routeScore.accent(AudioFX,id);
    if(kick>0 && (kick-=dt)<=0){
       let ceiling=0;
       const squeeze=currentDifficultySqueeze+currentCompressionFactor*compressionMaxForLevel();
       for(const p of pipes)if(p.x<owl.x+100 && p.x+p.width>owl.x-owl.radius)ceiling=Math.max(ceiling,p.top+squeeze);
       const free=owl.y-owl.radius-ceiling-12;
       const safe=Math.sqrt(2*owl.gravity*Math.max(0,free));
       // Не увеличиваем подъём выше безопасной баллистической дуги.
       const vy=Math.min(owl.vy,0);
       if(safe>-.99*vy+.25){
          owl.vy=Math.max(-safe,vy+owl.jump*.4);owl.wing=1;burst=10;sound([940]);
       }
    }
    if(id===3 && stings<4 && (total-left)/total>=(.17+.22*stings)){
       const direction=[1,-1,-1,1][stings++];
       pulse=17;owl.vy+=direction*1.52;
       routeScore.accent(AudioFX,id);Haptics.flap();
    }
    if(!left){
       if(id===3&&!master()&&shieldTime<=0){
          lives=Math.max(.5,lives-.5);cityMarkDamage();
          updateLivesHUD();triggerTopHUDPop('heart');StorageManager.save();
       }
       finish();
    }
 }
 function danger(type){
    if(tutorialSession || shazamBusy())return false;
    if(type==='icecream')return iceCreamCount+1>=FREEZE_TRIGGER+skTrig('cold');
    if(type==='drink'||type==='mocktail')return drinkCount+1>=DRUNK_TRIGGER+skTrig('drunk');
    const portion=CATEGORIES[type]?.portion;
    return !!portion && foodPortions+portion>=OVEREAT_TRIGGER+skTrig('food');
 }
 function warning(color,phase,type){
    if(!danger(type))return;
    const t=frame*.048+phase;
    ctx.save();ctx.shadowBlur=0;ctx.lineWidth=1.6;ctx.strokeStyle=color;ctx.lineCap='round';
    ctx.globalAlpha*=.55+.25*sin(t*2);
    for(let i=0;i<3;i++){
       const a=t+i*PI*2/3;
       ctx.beginPath();ctx.arc(0,0,30+sin(t*2),a,a+.9);ctx.stroke();
    }
    ctx.restore();
 }
 function drawBee(x,y,k,flip){
    ctx.save();ctx.translate(x,y);ctx.scale(k*flip,k);
    function oval(x,y,w,h,c,r=0){
       ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,w,h,r,0,2*PI);ctx.fill();
    }
    const f=sin(age()*43+x)*.44;
    oval(-3,-5,2.4,4,'#B3EEFF',-.76+f);oval(1,-5,2.3,4,'#EEFAFF',.51-f);
    oval(0,0,7,5.2,'#241228');oval(0,0,6,4.2,'#FFB527');oval(-3,0,1.3,4,'#391837');
    oval(1,0,1.1,4.2,'#391837');oval(4,-1,1,1.2,'#241228');ctx.restore();
 }
 const facets=['M-27 -17L-8 -32L19 -27L30 -8L24 21L6 31L-23 23L-31 6Z',
 'M-27 -17L-8 -32L-12 -20L-31 6ZM-23 23L6 31L24 21L-10 21Z',
 'M-8 -32L19 -27L30 -8L10 -19L-12 -20ZM30 -8L24 21L14 12Z',
 'M-27 -17L-12 -20L-22 -8L-26 7L-31 6Z'];
 const cracks=['M-22 23L-12 11L-12 5L-3 -1M-12 11L-3 15','M-8 -32L-1 -22L-4 -14L-3 -1M-4 -14L-16 -15','M24 21L18 8L6 5L-3 -1M18 8L26 4','M18 -26L11 -17L18 -12L-3 -1M-31 6L-19 0L-3 -1'].map(d=>new Path2D(d));
 const ice=facets.map(d=>new Path2D(d));
 function block(){
    ctx.lineJoin='round';
    for(let j=0;j<ice.length;j++){
       ctx.fillStyle=['#7FCFFF58','#AAECFFAB','#E4FBFF99','#FFFFFFCC'][j];ctx.fill(ice[j]);
    }
    ctx.strokeStyle='#B9F4FF';ctx.lineWidth=1.7;ctx.stroke(ice[0]);
    const n=master()?(3-taps)*2:5-taps;
    for(let j=0;j<n;j++){
       ctx.globalAlpha=(j>=n-(master()?2:1))?1-refill:1;
       ctx.lineWidth=2.6;ctx.strokeStyle='#204578';ctx.stroke(cracks[j]);
       ctx.lineWidth=1.1;ctx.strokeStyle='#F0FFFF';ctx.stroke(cracks[j]);
    }
    ctx.globalAlpha=1;
    const count=master()?3:5;
    for(let j=0;j<count;j++){
       ctx.beginPath();ctx.arc(8*(j-(count-1)/2),40,2.65,0,2*PI);
       ctx.fillStyle=j<taps?'#F0FFFF':'#173966';ctx.fill();ctx.strokeStyle='#9EDFFF';ctx.lineWidth=.9;ctx.stroke();
       if(j===taps&&refill>0){
          const x=8*(j-(count-1)/2);
          ctx.beginPath();ctx.moveTo(x,40);ctx.arc(x,40,2.65,-PI/2,-PI/2+refill*2*PI);
          ctx.fillStyle='#F0FFFF';ctx.fill();
       }
    }
 }
 // Игровой мир уже отрисован. Один снимок кадра, без чтения пикселей с GPU.
 let scene,ghost;
 function waves(){
    if(active()!==4)return;
    const t=age(),power=Math.min(1,t*1.7,left/42)*(master()?.72:1);
    if(!power)return;
    const W=canvas.width,H=canvas.height,low=gfxQuality==='low';
    const scale=Math.min(1,(low?760:1440)/Math.max(W,H));
    const w=Math.round(W*scale),h=Math.round(H*scale);
    if(!scene){scene=document.createElement('canvas');ghost=document.createElement('canvas')}
    if(scene.width!==w||scene.height!==h){scene.width=ghost.width=w;scene.height=ghost.height=h}
    const g=scene.getContext('2d'),d=ghost.getContext('2d');
    g.drawImage(canvas,0,0,w,h);
    const hue=(t*67+illusion*78)%360;
    const wave=sin(t*3.05);
    ctx.save();ctx.resetTransform();
    const row=Math.max(2,Math.ceil(H/(low?100:260)));
    // Смещение по горизонтали не меняет высоту реального проёма.
    const px=W/width,amp=px*power*(9+3*wave),pad=amp*1.48;
    for(let y=0;y<H;y+=row){
       const v=y/H,hh=Math.min(row,H-y);
       const dx=amp*(sin(v*15+t*3.05)+.37*sin(v*26-t*2.7));
       ctx.drawImage(scene,0,y*h/H,w,hh*h/H,dx-pad,y,W+2*pad,hh);
    }
    const a=ctx.createLinearGradient(0,0,W*.35,H);
    for(let j=0;j<=6;j++)a.addColorStop(j/6,'hsl('+((hue+80*j)%360)+',100%,55%)');
    ctx.globalCompositeOperation='color';ctx.globalAlpha=.64*power;ctx.fillStyle=a;ctx.fillRect(0,0,W,H);
    ctx.globalCompositeOperation='screen';
    for(let k of [-1,1]){
       d.globalCompositeOperation='copy';d.drawImage(scene,0,0);
       d.globalCompositeOperation='multiply';
       d.fillStyle='hsl('+((hue+(k===1?184:0))%360)+',100%,55%)';d.fillRect(0,0,w,h);
       ctx.globalAlpha=.56*power;
       const dx=k*px*power*(9+5*sin(t*3.7)),dy=px*power*(k*5*cos(t*3.05)+2);
       ctx.drawImage(ghost,dx-pad,dy-9*px,W+2*pad,H+18*px);
    }
    ctx.restore();
 }
 function spiral(x,y){
    if(active()!==4)return;
    ctx.save();ctx.translate(x,y);ctx.rotate(age()*5.6);
    ctx.fillStyle='#FFF6D6';ctx.beginPath();ctx.arc(0,0,6.65,0,2*PI);ctx.fill();
    ctx.strokeStyle='#250638';ctx.lineWidth=1.48;ctx.lineCap='round';ctx.beginPath();
    for(let i=0;i<82;i++)ctx.lineTo(.074*i*cos(.16*i),.074*i*sin(.16*i));
    ctx.stroke();ctx.restore();
 }
 function swarm(){
    const t=age(),u=(total-left)/total;
    const spread=1+Math.max(0,1-t*2,left<40?1-left/40:0)*2;
    ctx.globalAlpha*=Math.min(1,t*3,left/24);
    for(let i=0;i<6;i++){
       const a=t*(2.8+.15*i)+i*PI/3+.21*sin(i+t*2);
       const attack=i<4?Math.max(0,1-Math.abs(u-(.17+i*.22))*23):0;
       const r=(35+8*sin(i+6*t))*spread;
       const x=cos(a)*r*(1-attack),y=sin(a)*r*(1-attack)-[1,-1,-1,1,0,0][i]*attack*15;
       drawBee(x,y,.76+.12*sin(a),x>0?-1:1);
    }
    if(pulse>0){
       ctx.strokeStyle='#FFE474';ctx.lineWidth=1.6;
       for(let j=0;j<7;j++){
          const a=j*PI*2/7,r=34-pulse*.65;
          ctx.beginPath();ctx.moveTo(cos(a)*r,sin(a)*r);ctx.lineTo(cos(a)*(r+6),sin(a)*(r+6));ctx.stroke();
       }
    }
 }
 function sparks(){
    const t=age();
    ctx.strokeStyle=kick>0?'#DCFFFF':'#48EAFF';
    ctx.shadowColor='#12CFFF';ctx.shadowBlur=6;ctx.lineWidth=kick>0?2:1.15;
    for(let j=0;j<3;j++){
       ctx.beginPath();
       for(let m=0;m<8;m++){
          const a=t*3+j*2.09+m*.15,r=25+3*sin(j+m*4+t*26);
          ctx.lineTo(cos(a)*r,sin(a)*r);
       }
       ctx.stroke();
    }
    if(kick>0||burst>0){
       ctx.fillStyle='#DFFFFF';ctx.fill(new Path2D('M-16 -23L-26 -13L-20 -13L-25 -5L-11 -17L-18 -17Z'));
    }
 }
 // Силуэт с текущей позой и экипировкой рисуется только один раз.
 let echo;
 function copies(){
    if(!echo){echo=document.createElement('canvas');echo.width=echo.height=192}
    const g=echo.getContext('2d'),main=ctx,t=age();
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,192,192);
    g.save();g.translate(96,96);g.scale(2,2);g.translate(-owl.x,-owl.y);
    ctx=g;try{owl.draw()}finally{ctx=main;g.restore()}
    ctx.save();
    // Отдельный буфер сохраняет нетонированную сову для последнего прохода.
    const tint=copies.tint||(copies.tint=document.createElement('canvas'));
    if(tint.width!==192)tint.width=tint.height=192;
    const layer=tint.getContext('2d');
    for(let j=3;j>=1;j--){
       layer.globalCompositeOperation='copy';layer.drawImage(echo,0,0);
       layer.globalCompositeOperation='source-atop';layer.fillStyle=['','#2CFFDDB3','#FF50EDB3','#9C70FFB3'][j];layer.fillRect(0,0,192,192);
       ctx.globalAlpha=(.57-.1*j)*Math.min(1,left/28,t*3);
       ctx.drawImage(tint,owl.x-48-15*j,owl.y-48+sin(t*5-j)*j*4,96,96);
    }
    ctx.restore();ctx.drawImage(echo,owl.x-48,owl.y-48,96,96);
 }
 function overlay(){
    const k=active();if(!k||k>3||!owl.visible)return;
    ctx.save();ctx.translate(owl.x,owl.y);
    if(k===1)sparks();else if(k===2)block();else swarm();
    ctx.restore();
 }
 function bend(){
    const k=active();
    if(k!==4&&k!==5)return;
    const t=age(),p=Math.min(1,t*2,left/30);
    ctx.translate(width/2,height*.65);
    const s=k===4?.037:.011;
    ctx.transform(1+s*p*(1+sin(t*3)),0,s*p*sin(t*4),1+s*p*(1+cos(t*3)),0,0);
    ctx.translate(-width/2,-height*.65);
 }
 function vision(){
    const k=active();if(k!==4&&k!==5)return;
    const t=age(),p=Math.min(1,t*1.6,left/42);
    ctx.save();ctx.globalAlpha=p;ctx.globalCompositeOperation='screen';
    if(k===5){
       for(let j=0;j<6;j++){
          const y=height*(.45+j*.055)+sin(t*2+j)*6;
          const g=ctx.createLinearGradient(0,y-18,0,y+18);
          g.addColorStop(0,'#FFC46900');g.addColorStop(.5,'#FFB45220');g.addColorStop(1,'#FFC46900');
          ctx.fillStyle=g;ctx.fillRect(0,y-18,width,36);
       }
    }else{
       const g=ctx.createLinearGradient(0,0,width*.5,height);
       for(let j=0;j<=4;j++)g.addColorStop(j/4,'hsla('+((t*68+j*84)%360)+',95%,55%,.13)');
       ctx.fillStyle=g;ctx.fillRect(0,0,width,height);
       const cycle=Math.floor(t/3.5),v=(t%3.5)/3.5;
       ctx.translate(width*(1.17-1.34*v),height*(.35+.15*sin(t*1.7)));
       ctx.globalAlpha=p*.72*sin(PI*v);
       ctx.rotate(.21*sin(t*6));
       const a=routeFood.art[['fish','pop','candy'][(illusion+cycle)%3]];
       ctx.scale(-1.6,1.6);
       if(a.paths)routeFood.paint(ctx,a);
       else {ctx.font='900 26px "Font Awesome 6 Free"';ctx.textAlign='center';ctx.fillStyle=a.color;ctx.fillText(a.iconCode,0,0)}
    }
    ctx.restore();
 }
 // Копии колонн не добавляются в массив столкновений. Ближний проход всегда чист.
 function mirage(pipe,top,bottom){
    if(active()!==5)return;
    const d=pipe.x-owl.x-(master()?124:84);
    if(d<=0||pipe.x>width+65)return;
    const t=age(),p=Math.min(1,d/80,t*2,left/40);
    ctx.save();ctx.globalAlpha*=.43*p;ctx.translate(-29+4*sin(4*t),42+9*sin(2*t));
    routeGates.draw(pipe,top,bottom,false,true);
    if(pipe.artVariant%2===0){
       ctx.save();ctx.translate(pipe.width*.5,(top+bottom)*.5+17);
       ctx.strokeStyle='#79D3FD';ctx.fillStyle='#132944';ctx.lineWidth=1.8;
       ctx.beginPath();ctx.arc(0,0,24,0,2*PI);ctx.fill();ctx.stroke();
       ctx.font='900 22px "Font Awesome 6 Free"';ctx.fillStyle='#8BDFFF';ctx.textAlign='center';ctx.textBaseline='middle';
       ctx.fillText(routeFood.get('mocktail').iconCode,0,0);ctx.restore();
    }
    ctx.restore();
    if(d<80){
       ctx.save();ctx.fillStyle='#FFCD73';ctx.globalAlpha*=.8*sin(PI*d/80);
       for(let j=0;j<34;j++)ctx.fillRect(-28+cos(j*32+t)*54,((j%2)?top:bottom)+32+sin(t*2+j)*52,2,1.25);
       ctx.restore();
    }
 }
 return {names,waves,refreeze,reset,start,tick,flap,chip,buff,locked,active,danger,warning,overlay,spiral,copies,bend,vision,mirage,
    hit(){clean=false},get status(){return id+'|'+Math.ceil(left/60)+'|'+taps},
    get startled(){return id===1||pulse>0},
    get recoil(){return id===3?sin(pulse*.66)*pulse*.24:0}};
})();