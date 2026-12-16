// Панорама набережной. Неподвижный берег кэшируется, кабинки остаются вертикальными.
const nightPark=(()=>{
const span=1080
const sky=['#050719','#0D0E30','#171A41','#233465','#583E80']
const cabins=[
   {body:'#833F67',frame:'#AC507F',glass:'#FF9FCF',bar:'#A9427D',lit:'#FFE5F3',light:'#FF68B7'},
   {body:'#30577D',frame:'#3879A2',glass:'#87E9FF',bar:'#317DA9',lit:'#DBFAFF',light:'#50DEFF'},
   {body:'#92523E',frame:'#BD774A',glass:'#FFD68D',bar:'#BF7338',lit:'#FFF1C8',light:'#FFB64E'}
]
let cache
function layer(g,live,t,left,right,beat=null,boost=false){
const width=span
 const TAU=2*Math.PI,C=Math.cos,S=Math.sin,P=Math.PI,ink='#120F2A';
 const grad=(a,b,x,y,...colors)=>{const f=g.createLinearGradient(a,b,x,y);colors.forEach((v,i)=>{if(Array.isArray(v))f.addColorStop(...v);else f.addColorStop(i/(colors.length-1),v)});return f}
 const box=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)}
 function paint(o,f,s,w=1){if(f){g.fillStyle=f;g.fill(o)}if(s&&w>0){g.lineWidth=w;g.strokeStyle=s;g.stroke(o)}}
 const path=(d,...a)=>paint(new Path2D(d),...a)
 const line=(d,s,w=1)=>path(d,null,s,w)
 const rect=(x,y,w,h,r,...a)=>{const o=new Path2D();o.roundRect(x,y,w,h,r);paint(o,...a)}
 const oval=(x,y,w,h,f,s,sw,rot=0)=>{const o=new Path2D();o.ellipse(x,y,w,h,rot,0,TAU);paint(o,f,s,sw)}
 const circle=(x,y,r,...a)=>oval(x,y,r,r,...a)
 function at(x,y,fn,s=1,z=s,rot=0){g.save();g.translate(x,y);if(rot)g.rotate(rot);g.scale(s,z);fn();g.restore()}
 function cut(d,fn){g.save();g.clip(new Path2D(d));fn();g.restore()}
 function glow(x,y,w,h,col,a=.52){
   at(x,y,()=>{let f=g.createRadialGradient(0,0,0,0,0,1);f.addColorStop(0,col);f.addColorStop(.33,col+'8D');f.addColorStop(.66,col+'24');f.addColorStop(1,col+'00');g.globalAlpha*=a;box(-1,-1,2,2,f)},w,h)
 }
 g.save();g.lineJoin='round';g.lineCap='round'



 const random=cityRng(742)
  const cyan='#50DEFF', pink='#FF62BB',violet='#AD8BFF'
 function neon(d,col,w=1){
    line(d,col+'15',w+8);line(d,col+'32',w+3);line(d,col,w)
 }

   function bulbs(dots,f='#FFCD88',br=.55){
   for(const [x,y,r] of dots){glow(x,y,r*5,r*5,f,br*.45);circle(x,y,r,f)}
 }

 const ride=x=>447-82*Math.exp(-(((x-63)/44)**2))+27*S((x-91)/25)+Math.max(0,1-x/38)**2*78+Math.max(0,(x-323)/47)**2*75
 if(!live){
  glow(112,475,190,115,'#6651F8',.36)
 glow(300,439,120,145,'#21D1EF',.18)
 for(let row=0;row<2;row++)for(let x=0;x<span;){
   const w=Math.min(span-x,10+random()*26),h=38+random()*(row?80:119),y=521-h
   const color=random()<.6?cyan:violet
   at(x,y,()=>{
    // Дальние фасады светлее от дымки, но тоже закрывают луну.
    const wall=row?grad(0,0,w,h,'#192351','#0A102E'):grad(0,0,w,h,'#1c2856','#202453')
    path('M0 10L'+(w*.55)+' 0H'+w+'V'+h+'H0Z',wall)
    box(w*.61,1,w*.39,h,row?'#111033':'#171e44')
    if(h>66 && w>18){
       box(w*.61,2,1,h-4,color+'44')
       for(let j=17;j<h-10;j+=19)box(w*.72,j,w*.2,2,color+'61')
       line('M1 12L'+(w*.55)+' 2H'+w,'#B6CCFF70',1)
    }
    g.globalAlpha=row?.88:.51
    if(random()<.56){box(w*.7,-15,1,17,'#161D42');circle(w*.7,-15,1.3,pink);glow(w*.7,-15,7,7,pink,.6)}
    if(h>94)neon('M2 32V11L'+(w*.55)+' 2H'+w,color,.85)
    for(let k=17;k<h;k+=5)if(random()<.63)box(4,k,w*.42,1.1,color+'70')
    if(random()<.4)box(w-4,9,1,h*.68,pink+'99')
   })
   x+=w+random()*3
 }

 at(312,0,()=>{
  for(let x=0;x<361;x+=12){
    const y=ride(x)
    line('M'+x+' '+y+'V524L'+(x+12)+' '+(ride(x+12)+7),'#372345',1.55)
 }
 for(let [dy,col,w] of [[5,'#352346',5],[1,'#31203E',2],[0,'#4EDBFF',1.16]]){
   g.beginPath();for(let x=0;x<370;x+=2)g.lineTo(x,ride(x)+dy)
   g.strokeStyle=col;g.lineWidth=w;g.stroke()
 }
 for(let x=0;x<373;x+=13)circle(x,ride(x)+2,1.08,'#FA93DF')

   for(let x=0;x<360;x+=24)neon('M'+x+' '+(ride(x)+8)+'l12 22',violet,.7)

 })
  for(let x of [29,178,265,321,455,604,701,820,994])at(x,521,()=>{
    rect(-32,-26,64,28,2,'#100F2E')
    path('M-39 -25Q-23 -29 -14 -44H14Q24 -30 39 -25Z','#1C1B47')
    neon('M-38 -25Q-20 -29 -14 -44H14Q20 -29 38 -25',violet,1)
    neon('M-37 -24H37',cyan,1.3)
    for(let z=-26;z<30;z+=8)rect(z,-19,4,12,1,z%3?pink:'#FFB673')
 },x===820?1.32:.81)
  box(0,522,span,19,'#18182E')
 for(let x=0;x<span;x+=10){
    let h=8+random()*8
    box(x,524-h,1.4,h,'#302038')
    bulbs([[x,524-h,1.3]],x%40?cyan:pink)
 }
 box(0,533,span,260,grad(0,533,0,719,'#252458','#171834','#080B22'))
 for(let j=0;j<570;j++){
   const x=random()*width,y=random()*123
   box(x,y+534,2+random()*12,.64,'#BD91B422')
 }
 for(const x of [30,104,178,265,321,455,604,701,820,994]){
    const f=x===178||x===455||x===820?pink:cyan
    glow(x,551,23,53,f,.1)
    for(let j=0;j<72;j++){
     const z=random()
     g.globalAlpha=(1-z*.87)*(.14+random()*.62)
     box(x+(random()-.5)*(28*z+15)-5,535+z*104,2+random()*10,.5+random(),f)
    }
 }

 }else{
 if(left<211&&right>0){
  at(104,430,()=>{
   const r=73,angle=t*TAU/26
   for(let j=0;j<12;j++){
     at(0,0,()=>{
       line('M0 0L-14 -70M0 0L14 -70','#4A2D52',1.35)
       line('M0 0V-74','#416AA5',1.32)
       line('M-14 -69L0 -47L14 -69','#513653',1.15)
     },1,1,j*P/6+angle)
   }
   for(const radius of [18,49,66,73]){circle(0,0,radius,null,'#3A264C',3);circle(0,0,radius,null,radius===73?'#814F92':'#533A73',1)}
   for(let j=0;j<72;j++){
     const a=j*TAU/72+angle
     if(j%6)circle(r*C(a),r*S(a),.92,j%3===0?'#81EAFF':'#FA77D0')
     if(j%2===0)circle(49*C(a),49*S(a),.76,'#B06FFF')
   }
   for(let x of [-36,36]){
     line('M0 0L'+x+' 102','#281B39',8)
     line('M-1 0L'+(x-1)+' 105','#815174',1.6)
   }
   // В обычном полёте каждые два такта меняется один акцент, в конце фразы огни отдыхают.
   const mode=beat===null?-1:Math.floor(beat/8)%3
   const phase=beat===null?0:beat%8
   const sweep=phase*2
   const power=boost?Math.min(1,SHZ.left/75):0
   const chase=boost?((beat??SHZ.t/30)*2)%12:0
   const ageOf=j=>(chase-j+12)%12
   for(let j=0;j<6;j++)at(0,0,()=>{
      const d='M-22 -63Q0 -71 22 -63',col=j%2?pink:cyan
      neon(d,col,1.8)
      if(!boost && mode===2){
         const u=phase-j
         if(u>0 && u<2){
            g.save();g.globalAlpha*=S(P*u/2)**2
            line(d,col+'44',8);line(d,col,4);line(d,'#FFF5FF',1.65)
            glow(0,-67,22,10,col,.72)
            g.restore()
         }
      }
   },1,1,j*P/3+angle)
   circle(0,0,12,'#332148','#DA9869',1.4);circle(0,0,8,'#A86168','#EDA269',1.1);circle(0,0,4,'#FFCE77')
   glow(0,0,32,32,'#FFAA65',.39)
   if(boost){
      // В ШАЗАМе золотой импульс идёт по спице к кабинке, затем подхватывается ободом.
      g.save();g.globalAlpha*=power
      glow(0,0,28,28,'#FF912E',.5+.22*C(chase*TAU))
      circle(0,0,5,'#FFF0A3')
      for(let j=0;j<12;j++){
         const u=ageOf(j)
         if(u>1.3)continue
         const a=j*TAU/12+angle,x=C(a),y=S(a)
         const front=10+63*Math.min(1,u),tail=Math.max(10,front-32)
         g.save();g.globalAlpha*=Math.min(1,u*5,(1.3-u)/.3)
         g.beginPath();g.moveTo(x*tail,y*tail);g.lineTo(x*front,y*front)
         g.strokeStyle='#ffae4859';g.lineWidth=5;g.stroke()
         g.strokeStyle='#ffe792';g.lineWidth=1.6;g.stroke()
         glow(x*front,y*front,11,11,'#FFB54E',.9)
         circle(x*front,y*front,2.1,'#FFF6C5')
         g.restore()
      }
      for(let j=0;j<72;j++){
         const u=ageOf(j/6+1)
         if(j%6===0 || u>1.6)continue
         const a=j*TAU/72+angle
         circle(r*C(a),r*S(a),.92+1.25*(1-u/1.6),u<.6?'#FFFAC6':'#FFA357')
      }
      g.restore()
   }else if(mode===0 && phase<7.5){
      for(let j=0;j<36;j++){
         const u=sweep*3-j
         if(u<=0 || u>=9)continue
         const a=j*TAU/36+angle,x=49*C(a),y=49*S(a)
         const k=Math.min(1,2*u)*(1-u/9)
         g.save();g.globalAlpha*=k
         glow(x,y,7,7,cyan,.52)
         circle(x,y,1+1.4*k,u<3?'#ECFEFF':cyan)
         g.restore()
      }
   }
   for(let j=0;j<12;j++)at(C(j*TAU/12+angle)*r,S(j*TAU/12+angle)*r,()=>{
      line('M0 -1V6','#241A37',1.8)
      const car=cabins[j%3]
      rect(-6,4,12,10,3,car.body,'#251933',1.5)
      rect(-4.5,5,9,5,1,car.glass)
      rect(-7,3,14,2,1,car.frame,'#231931',.75)
      line('M0 5V10',car.bar,1)
      glow(0,7,9,9,car.light,.2)
      if(boost || mode===1){
         const age=boost?ageOf(j+1):sweep-j
         const hue=boost?'#FFAA42':car.light
         const core=boost?'#FFF2AC':car.lit
         if(age>=0 && age<3){
            g.save()
            g.globalAlpha*=(boost?power:.85)*Math.min(1,age*5)*(1-age/3)
            glow(0,8,24,24,hue,.82)
            rect(-6,4,12,10,3,hue,core,1)
            rect(-4.5,5,9,5,1,core)
            line('M0 5V10',boost?'#DC892E':car.bar,1)
            g.restore()
         }
      }
   })
 })

 }
 // Электрокатер. След тянется за кормой, огни отражаются в воде.
 const boatX=(t*18+206)%(span+160)-80
 if(boatX>left-90 && boatX<right+90)at(boatX,565+1.6*S(t*1.6),()=>{
    for(let i=0;i<5;i++){
       const u=(t*.65+i*.2)%1
       g.globalAlpha=.42*(1-u)
       box(-19-38*u,2+u*5,12+10*u,.9,cyan)
       box(-24-38*u,1-u*2,9,1,violet)
    }
    g.globalAlpha=1
    glow(0,2,26,6,cyan,.18)
    // Сохраняем векторные контуры корпуса и рубки между кадрами.
    if(!layer.hull)layer.hull=[
       ['M-16 -4L-11 -7H-8L-5 -12H3L12 -5Z','#272343','#9994cf',1],
       ['M-6 -7L-4 -11H-1V-7Z','#63a6da'],
       ['M.5 -11H3L8 -7H.5Z','#9aeaff'],
       ['M-7 -12H4L6 -11H-7Z','#b7acff'],
       ['M-22 -6Q-9 -3 23 -8L16 0Q14 2 9 2H-17Z','#101632','#7877ba',1],
       ['M-21 -5Q-4 -3 21 -7L16 -4L-14 -2Z','#6359a4'],
       ['M-16 0H9Q13 0 18 -4',null,'#65e6fc',1.25],
       ['M-10 -3H-4M-2 -3H2',null,'#201631',1.2]
    ].map(([d,...style])=>[new Path2D(d),...style])
    for(const part of layer.hull)paint(...part)
    box(-4,-15,1,3,'#9b93c4')
    circle(-3.5,-15,1,'#ffb986')
    circle(-18,-5,1.35,pink);circle(18,-6,1,'#dbfaff')
    glow(-18,-5,5,4,pink,.38)
    for(let i=0;i<5;i++){
       const u=(t*1.35+i*.2)%1
       oval(-16-17*u,2+u*S(i*4)*4,3*(1-u),.8*(1-u),'#80dfff91')
    }
    for(let i=0;i<6;i++)box(-11+S(t*2+i)*6,5+i*2,19-i*2,.85,i%2?'#50DEFF55':'#AD8BFF54')
 },.8,.8)
 if(left<700&&right>298)at(312,0,()=>{
   // Равное расстояние между вагонами вдоль кривой.
   if(!layer.track){
     const track=[0]
     let length=0
     for(let x=.25;x<370;x+=.25){
       length+=Math.hypot(.25,ride(x)-ride(x-.25))
       if(length>=track.length)track.push(x)
     }
     layer.track=track
   }
   const track=layer.track,train=[]
   const distance=(t*86+169)%(track.length+95)
   for(let j=0;j<5;j++){
     const d=distance-j*15,k=Math.floor(d)
     if(k>=0&&k+1<track.length)train.push(track[k]+(track[k+1]-track[k])*(d-k))
   }
   if(!train.length)return
   cut('M-15 300H385V531H-15Z',()=>{
    line('M'+train.map(x=>x+' '+ride(x)).join('L'),'#E09ADB',2.3)
   for(let x of train)at(x,ride(x),()=>{
     g.globalAlpha*=Math.min(1,x/18,(370-x)/18)
     for(let q of [-4,4])circle(q,-.6,1.8,'#2E1938',cyan,.7)
     g.translate(0,-6)
     rect(-7,-8,14,12,4,'#29153F','#FF8CBE',1)
     rect(-5,-6,10,5,2,'#83EDFF');neon('M-6 2H6',pink,1.7)
   },.86,.86,Math.atan((ride(x+1)-ride(x-1))/2))

     glow(train[0],ride(train[0])-8,34,14,pink,.24*Math.min(1,train[0]/18,(370-train[0])/18))
   })
 })
 for(const x of [30,104,178,265,321,455,604,701,820,994]){
   if(x<left-22||x>right+22)continue
   for(let j=0;j<15;j++){
     let u=(j/15+t*.12+x*.019)%1
     g.globalAlpha=.28*(1-u)*(.6+.4*S(j*76+t*3))
     box(x-4+S(u*36+t*2+x)*11,534+u*81,5+5*C(j),1,j%2?pink:cyan)
   }
 }
 }
 g.restore()
}
function draw(g,w,h,preview=false){
 const menu=!preview&&!gameActive&&!sceneMenu.classList.contains("hidden")
 const scale=h/736
 const k=preview?1:routeDetail(span,736)
 if(!preview && cache?.k>k)cache={k,c:reducePanorama(cache.c,span*k,460*k)}
 if(!cache||cache.k!==k){
    const c=document.createElement('canvas')
    c.width=span*k;c.height=460*k
    const bg=c.getContext('2d');bg.scale(k,k);bg.translate(0,-300)
    layer(bg,false,0,0,span)
    cache={k,c}
 }
 g.save()
 const unit=scale
 if(menu){g.fillStyle="#090C22";g.fillRect(0,h*.75,w,h*.25);g.translate(0,-h*.212)}
 if(!menu&&!preview)g.translate(0,-h*.024)
 g.scale(unit,scale)
 const offset=preview?-340:menu?104-w/unit*.35+cityOffset*.24/unit:((cityOffset*.17/unit)%span+span)%span
 for(let x=-((offset%span+span)%span);x<w/unit;x+=span){
    g.save();g.translate(x,0)
    g.drawImage(cache.c,0,300,span,460)
    layer(g,true,preview?0:routeClock,-x,w/unit-x,preview?null:AudioFX.flightBeat(),!preview && gameActive && shazamActive())
    g.restore()
 }
 g.restore()
}
return {draw,sky,release(){cache=null}}
})()
