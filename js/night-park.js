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
const lights=[]
const pavilions=[37,178,245,321,455,604,701,820,994]
const reflections=[...pavilions,104].sort((a,b)=>a-b)
function pavilionScale(x){return x===820?1.32:x===701||x===321?1.16:x===245?.76:.81}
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

 const hill=x=>447-82*Math.exp(-(((x-63)/44)**2))+27*S((x-91)/25)+Math.max(0,1-x/38)**2*103+Math.max(0,(x-323)/47)**2*93
 const ride=x=>{
    // Последний гребень — дуга радиуса 20, касательная к подъёму и спуску.
    if(x>=309.30548&&x<=340.583)return 479.620402-Math.sqrt(400-(x-322.089648)**2)
    const station=Math.min(1,Math.max(0,1-x/47,(x-320)/50))
    return hill(x)+(517-hill(x))*station*station*(3-2*station)
 }
 if(!live){
  lights.length=0
  glow(112,475,190,115,'#6651F8',.36)
 glow(300,439,120,145,'#21D1EF',.18)
 // Сохраняем раскладку и последовательность случайных чисел для остального берега.
 const towers=[]
 for(let row=0;row<2;row++)for(let x=0;x<span;){
   const w=Math.min(span-x,10+random()*26),h=38+random()*(row?80:119),y=521-h
   const color=random()<.6?cyan:violet,antenna=random()<.56
   const lit=[]
   for(let k=17;k<h;k+=5)if(random()<.63)lit.push(k)
   towers.push({row,x,y,w,h,color,antenna,lit,strip:random()<.4})
   x+=w+random()*3
 }
 for(const {row,x,y,w,h,color,antenna,lit,strip} of towers){
   if(w<3)continue
   const side=w*.55,front=w-side,slope=.65,rise=side*slope
   const mid=x+side+front/2
   // У близких по высоте крыш оставляем вывеску переднего здания.
   const clear=row||!towers.some(b=>b.row&&mid>b.x-5&&mid<b.x+b.w+5&&y>=b.y-17)
   const rng=cityRng(Math.floor(x*700+37))
   at(x,y,()=>{
     const wall=row?grad(0,0,w,h,'#192351','#0A102E'):grad(0,0,w,h,'#1c2856','#202453')
     const shape='M0 '+rise+'L'+side+' 0H'+w+'V'+h+'H0Z'
     path(shape,wall)
     // Верхняя грань ловит свет вывески, низ — свет фонарей на набережной.
     const glass=row?'#111033':'#171e44'
     box(side,0,front,h,grad(0,0,0,h,[0,color+(row?'60':'36')],[.04,glass],[.72,glass],[1,row?'#273460':'#202453']))
     if(row){
       const spill=clear&&h>73&&w>16?color:violet
       g.save()
       g.beginPath();g.rect(side,0,front,h);g.clip()
       glow(side+front/2,0,front,17,spill,.37)
       glow(side+front*.32,h-5,front*1.25,32,x%40<20?cyan:pink,.28)
       g.restore()
     }
     // Обе сетки этажей начинаются на общем ребре. Боковая параллельна крыше.
     function windows(width,slanted){
       const cols=Math.max(1,Math.floor((width-1)/3.7))
       const step=width/(cols+1),pane=Math.min(2.1,step*.63)
       g.save()
       if(slanted)g.transform(1,-slope,0,1,0,rise)
       else g.translate(side,0)
       if(slanted)box(1,4,width-2,h,grad(0,4,0,h,'#5395f83b','#2e437829','#0e193a'))
       // Полоса и окна каждого этажа используют одну ось и один шаг.
       const inset=step-pane/2
       const bandWidth=width-2*inset
       for(let j=6;j<h-2;j+=5){
         const accent=slanted&&lit.includes(j+1)
         const trim=slanted&&row&&h>68&&j===26
         box(inset,j-.5,bandWidth,.75,trim?color+'76':accent?color+'40':'#091334')
         for(let u=1;u<=cols;u++){
           const c=rng()
           box(inset+step*(u-1),j+1.25,pane,2.25,c>.89?'#ffbb8b99':c>.67?color+'77':'#11204b')
         }
       }
       if(slanted&&row&&lit.includes(17)&&x>35&&x<span-35&&(x<208||x>735))
         lights.push([x+inset,y+15.5+(side-inset)*slope,bandWidth,color,slope])
       g.restore()
     }
     cut(shape,()=>{windows(side,true);windows(front,false)})
     box(side-.4,2,.8,h-3,color+'44')
     const roof='M1 '+(1+(side-1)*slope)+'L'+side+' 1H'+w
     if(h>66&&w>18)line(roof,'#B6CCFF70',1)
     if(clear&&h>73&&w>16){
       rect(side+1,-4,front-2,5,1,'#14193e','#5275ae',.6)
       box(side+2,-3,front-4,1,color+'90')
     }
     g.globalAlpha=row?.88:.51
     if(clear&&antenna){
       const end=h>73&&w>16?-4:0
       box(mid-x-.5,-15,1,15+end,'#474467')
       circle(mid-x,-15,1.3,pink);glow(mid-x,-15,7,7,pink,.6)
     }
     if(h>94)neon('M1 32V'+(1+(side-1)*slope)+'L'+side+' 1H'+w,color,.85)
     if(strip)box(w-1.35,9,.85,h*.68,pink+'99')
   })
 }

 at(312,0,()=>{
  for(let x=0;x<361;x+=12){
    const y=ride(x)
    line('M'+x+' '+y+'V524L'+(x+12)+' '+(ride(x+12)+7),'#372345',1.55)
    // Узкий рефлекс на кромке, обращённой к ближайшему фасаду.
    const building=towers.find(b=>b.row&&b.x+b.w>=312+x)
    if(!building)continue
    const edge=building.x+building.w/2<312+x?x-.76:x+.32
    const top=Math.max(y+5,building.y-6)
    if(top<510){
      const tint=building.color
      box(edge,top,.44,524-top,grad(0,top,0,524,
        [0,tint+'00'],[.17,tint+'69'],[.52,tint+'18'],[.87,pink+'5c'],[1,pink+'00']))
    }
 }
 for(let [dy,col,w] of [[5,'#352346',5],[1,'#31203E',2],[0,'#5395B9',1.08]]){
   g.beginPath();for(let x=0;x<370;x+=2)g.lineTo(x,ride(x)+dy)
   g.strokeStyle=col;g.lineWidth=w;g.stroke()
 }
 for(let x=0;x<373;x+=13)circle(x,ride(x)+2,1.08,'#BC76B4')

 })
 // Низкие декоративные кроны между станциями и за фонарями.
 function tree(x,h,kind){
   const rnd=cityRng(x*71)
   const leaf=kind?'#50447e':'#254d70',rim=kind?'#cd88dc':'#68c4d5'
   const scale=(h>30?h*.9:h*.97)/32
   const spread=.92+.22*rnd(),lean=rnd()*4-2
   at(x,522,()=>{
     path('M-1.6 0Q-1 -8 -2 -17L1 -24Q0 -11 1.5 0Z','#17132d')
     const lobes=[[-6,-15-rnd()*4,5+rnd()*2],[6,-16-rnd()*5,5+rnd()*2],[lean,-24,6.7+rnd()*1.8],[-1,-18,6]]
     for(const [a,b,size] of lobes){
       const fill=grad(0,b-size,0,b+size,leaf,kind?'#342955':'#1c3551','#10162f')
       circle(a,b,size*.89,fill)
       for(let j=0;j<14;j++){
         const angle=j*TAU/14,rad=size*(.55+.28*rnd())
         const u=a+C(angle)*rad,v=b+S(angle)*rad*.95,r=size*(.23+rnd()*.23)
         circle(u,v,r,fill)
         if(j>6){
           for(let k=0;k<3;k++)oval(u+rnd()*r-r/2,v-r*.68+rnd(),.48+rnd()*.6,.38,rim+(k?'4c':'77'),null,0,angle-.5)
         }
       }
     }
     line('M0 0Q-1 -10 1 -21M0 -12Q-5 -14 -7 -19M0 -9Q6 -12 7 -16','#141932',1.25)
     line('M.5 -1L0 -10L5 -14M0 -13L-5 -16',kind?'#705485':'#40537a',.6)
     for(let q=0;q<35;q++){
        const a=rnd()*TAU,r=Math.sqrt(rnd())
        const u=C(a)*10*r,v=S(a)*8*r-21
        oval(u,v,.4+rnd()*.65,.35,rnd()>.72?rim+'77':leaf+'be',null,0,a)
     }
     glow(-4,-12,9,7,cyan,.16)
     glow(5,-11,8,7,pink,.13)
   },(rnd()>.5?1:-1)*scale*spread,scale)
 }
 const hedge=cityRng(440)
 for(let x=2;x<span-3;x+=2.6){
    if(pavilions.some(cx=>Math.abs(x-cx)<31*pavilionScale(cx)))continue
    const h=5+hedge()*3+1.6*S(x*.31)
    oval(x,522-h*.36,4.2,h*.75,grad(0,522-h,0,522,'#24435d','#10162f','#121329'))
    oval(x,522-h,1.1,.5,'#58bdcb66',null,0,-.4)
 }
 for(const [x,h,k] of [[12,23,0],[69,26,0],[82,19,1],[128,23,0],[144,28,1],[213,25,0],[275,20,1],[284,32,0],[367,31,0],[380,19,1],[408,26,0],[420,33,1],[489,23,0],[503,34,0],[519,22,1],[543,27,0],[562,34,1],[573,20,0],[635,26,0],[651,34,1],[661,21,0],[746,24,1],[760,35,0],[772,21,0],[871,26,0],[887,36,0],[902,22,1],[919,27,0],[937,19,0],[948,31,1],[963,22,0],[1028,29,0],[1043,36,1],[1057,23,0],[1070,19,0]])tree(x,h,k)
 for(const x of pavilions)at(x,521,()=>{
    rect(-32,-26,64,28,2,grad(0,-25,0,1,'#293654','#151233','#12132F','#302044'))
    const roof='M-38 -25Q-21 -29 -14 -44H14Q21 -29 38 -25Z'
    path(roof,grad(0,-44,0,-25,'#363263','#191940','#222455'))
    for(let n=-12;n<=12;n+=4){
       line('M'+n+' -43Q'+(n*1.35)+' -33 '+(n*2.35)+' -26','#57548a',.7)
    }
    neon('M-38 -25Q-21 -29 -14 -44H14Q21 -29 38 -25',violet,1)
    neon('M-37 -24H37',cyan,1.3)
    rect(-15,-45,30,2,1,'#8e7ae2')
    box(-31,-22,62,1,'#5478a1')
    glow(0,-20,38,7,cyan,.17)
    for(let z=-24;z<=24;z+=8){
       const warm=(z+8)%24===0
       const light=warm?'#FFB673':pink
       glow(z,-12,8,13,light,.28)
       rect(z-2,-19,4,12,1,grad(0,-19,0,-7,warm?'#ffda93':'#ff9bce',light,warm?'#cd7053':'#b24186'))
       box(z-2,-14,4,.65,'#31164299')
    }
    glow(0,0,32,8,'#ffb068',.16)
 },pavilionScale(x))
    box(0,522,span,19,'#18182E')
    box(0,524,span,1,'#70528c')
    for(let a=1;a<span;a+=24){
     rect(a,526,22,6,1,'#10132e','#35355e',.7)
     box(a+3,527,16,.8,'#558bb399')
     if(a%48===1){glow(a,524,19,6,'#fe955e',.44);box(a-2,523,4,1.6,'#ffd7af')}
    }
 for(let x=0;x<span;x+=10){
    const nearby=pavilions.find(center=>Math.abs(center-x)<32*pavilionScale(center))
    const h=Math.min(8+random()*8,nearby?1+7*pavilionScale(nearby):16)
    box(x-.55,524-h,1.1,h,'#302038')
    const lamp=x%40?cyan:pink
    glow(x,524-h,7,13,lamp,nearby?.15:.21)
    bulbs([[x,524-h,nearby?1:1.3]],lamp)
 }
 box(0,533,span,260,grad(0,533,0,719,'#252458','#171834','#080B22'))
 for(let j=0;j<570;j++){
   const x=random()*width,y=random()*123
   box(x,y+534,2+random()*12,.64,'#BD91B422')
 }
 for(const x of reflections){
    const f=x===178||x===455||x===820?pink:cyan
    glow(x,551,23,53,f,.1)
    for(let j=0;j<72;j++){
     const z=random()
     g.globalAlpha=(1-z*.87)*(.06+random()*.25)
     box(x+(random()-.5)*(28*z+15)-5,535+z*104,2+random()*10,.5+random(),f)
    }
 }

 }else if(live===true){
 for(const [x,y,w,col,slope] of lights){
    const pulse=Math.max(0,S(t*.9+x))**12
    if(pulse>.02 && x<right && x+w>left){
       if(pavilions.some(cx=>y>=521-46*pavilionScale(cx)&&Math.abs(x+w/2-cx)<39*pavilionScale(cx)+w/2))continue
       g.save();g.globalAlpha=pulse*.48;g.transform(1,-slope,0,1,x,y);box(0,0,w,.75,col);g.restore()
    }
 }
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
   // В воде бегут отблески именно тех кабинок, которые сейчас над ними.
   g.save()
   for(let j=0;j<12;j++){
     const a=j*TAU/12+angle,x=C(a)*r,y=103+(100-S(a)*r)*.58
     g.globalAlpha=.26
     for(let q=0;q<7;q++)box(x-5+S(q*7+t*3+a)*4,y+2*q,8+4*C(q),1,cabins[j%3].glass)
   }
   g.restore()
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
   // Вагоны проходят за контурами станций, включая скаты и карниз.
   cut('M-15 300H385V469H372Q362 486 343 492H351V531H47V492H55Q35 486 25 469H-15Z',()=>{
    line('M'+train.map(x=>x+' '+ride(x)).join('L'),'#996FAD',2)
   for(let x of train)at(x,ride(x),()=>{

     for(let q of [-4,4])circle(q,-.6,1.8,'#2E1938','#5499BD',.7)
     g.translate(0,-6)
     rect(-7,-8,14,12,4,'#26193F','#BD699B',1)
     glow(0,-3,14,10,cyan,.39)
     rect(-5,-6,10,5,2,'#79CDE0')
     line('M-3 -5H3','#B3F5FF',.75)
     glow(0,2,13,7,pink,.39)
     neon('M-6 2H6','#C25A9A',1.4)
   },.86,.86,Math.atan((ride(x+1)-ride(x-1))/2))

     glow(train[0],ride(train[0])-8,34,14,pink,.16)
   })
   // Отражение окна и нижней подсветки дробится на ряби. Под крышей станции оно гаснет.
   for(const x of train){
     const y=ride(x),visible=Math.max(0,Math.min(1,(499-y)/22))
     if(!visible)continue
     const angle=Math.atan((ride(x+1)-ride(x-1))/2)
     const cx=x+8*S(angle),cy=533+(533-y+8*C(angle))*.58
     for(let j=-5;j<=6;j++){
       const phase=(cy+j*2)*.76+t*3
       const width=8+4*C(phase*.63+x*.1)
       g.globalAlpha=visible*(1-Math.abs(j)/7)*(.36+.09*S(phase))
       box(cx-width/2+4*S(phase*.74+x*.08),cy+j*2,width,1.25,j<0?pink:cyan)
     }
   }
 })
 for(const x of reflections){
   if(x<left-22||x>right+22)continue
   for(let j=0;j<15;j++){
     let u=(j/15+t*.12+x*.019)%1
     g.globalAlpha=.28*(1-u)*(.6+.4*S(j*76+t*3))
     box(x-4+S(u*36+t*2+x)*11,534+u*81,5+5*C(j),1,j%2?pink:cyan)
   }
 }
 }else{
 // Независимое движение на воде, непрерывно через шов любой пары тайлов.
 for(const [kind,start,speed,y,size] of [[0,126,45,565,.8],[1,618,-34,586,1.04],[2,908,84,615,.91]]){
   const dir=Math.sign(speed),boatX=((t*speed+start)%span+span)%span
   const wave=t*(kind===2?3.2:kind?1.32:1.75)+start
   if(boatX>left-90 && boatX<right+90)at(boatX,y+1.15*S(wave)+.36*S(wave*2.2),()=>{
    const stern=kind===1?25:kind===2?12:19
    const light=.62+.28*C(wave*2)
    for(let i=0;i<9;i++){
       const u=(t*(kind===2?1.8:1.12)+i/9)%1
       oval(-stern-u*24,1+u*(i%2?5:-2),2.6*(1-u),.64*(1-u),'#b2f6ff99')
    }
    for(let i=0;i<5;i++){
       const u=(t*.65+i*.2)%1
       g.globalAlpha=.42*(1-u)
       box(-stern-38*u,2+u*5,12+10*u,.9,cyan)
       box(-stern-5-38*u,1-u*2,9,1,violet)
    }
    g.globalAlpha=1
    glow(0,2,26,6,cyan,.18)
    if(kind!==2)g.rotate(.024*C(wave)+.01*S(wave*1.5))
    if(kind===2){
       // Гидроцикл. Посадка на согнутых коленях, рукоять, визор и жилет.
       const air=Math.max(0,S(t*4.4))**2
       for(let j=0;j<6;j++)box(-9+S(t*4+j)*5,4+j*1.6,18-j*2,.8,j%2?'#689ef458':'#e26ce15f')
       for(let j=0;j<12;j++){
         const q=(j*.083+t*2)%1
         circle(-8-q*24,2-(4+j%5+air*4)*S(q*P),.85-q*.7,j%2?'#b4f1ffb0':'#74cbff98')
       }
       at(0,-air*4,()=>{
         path('M-15 -4L-1 -5L4 -11L13 -9L18 -8Q11 3 2 2H-10Z','#111331','#87deff',.85)
         path('M-15 -4L4 -5L16 -8L13 -4L-12 -2Z','#db467d')
         line('M-9 0H4L12 -3',cyan,1)
         path('M4 -10L6 -14L13 -9L9 -8Z','#395685',cyan,.8)
         line('M7 -10L5 -14H2','#11132e',2)
         rect(-12,-7,14,3,1.4,'#352455','#9c75bb',.65)
         line('M-6 -9L1 -8L-2 -4H1','#151330',3.3)
         line('M-6 -10L1 -8L-2 -4','#6966ac',1)
         path('M-9 -10L-6 -18L-1 -19L-2 -9Z','#ff834c',ink,1)
         line('M-8 -13L-3 -12','#ffe990',1.7)
         line('M-7 -16L-6 -10','#d04d48',1)
         path('M-8 -10L-1 -9L2 -7L0 -4L-3 -5L-2 -7H-8Z','#314583',ink,.65)
         line('M-7 -8L-1 -8','#7783cb',.7)
         line('M-8 -9V-7H-5','#1d1b3d',1.7)
         path('M-7 -20L-2 -18L-6 -17Z','#FF5688')
         line('M-4 -17L-2 -14L4 -14',ink,2.7)
         line('M-4 -17L-2 -14L3 -14','#897dc5',1.3)
         line('M-5 -19L-5 -16',ink,3)
         // Голова робота компенсирует наклон корпуса на гребне волны.
         at(-3,-21-.85*air,()=>{
           line('M-3 -3L-4.5 -6',ink,1.1)
           circle(-4.5,-6,1,pink,ink,.5)
           rect(-5,-4.8,10.2,9,3.2,'#ced2ff',ink,1.1)
           path('M-4 -1V1Q-3 4 2 3L1 4H-3Z','#796aaa')
           rect(-2.8,-3,8.2,5.7,2.1,'#0c1537','#777bbb',.65)
           for(const x of [-.4,3.1])rect(x-.58,-1.7,1.25,2.85,.58,'#77faff')
           circle(-4,0,1.65,'#64588a',ink,.65);circle(-4,0,.8,pink)
           line('M-2.6 -3.8H2.7','#fffaff',.8)
           line('M-1 3.2H2','#795381',.65)
         },1,1,.14*air)
         circle(15,-8,1,'#e1faff')
         circle(-4,-16,1.4,'#ffa05c',ink,.55)
         line('M-13 -1H1L9 -3','#57518d',.75)
         line('M7 -12L10 -10','#d8f6ff',.7)
         circle(3,-14,1.15,'#352545')
         line('M-11 -3L-6 -3M7 -5L12 -6','#ffd1dc',.6)
         glow(15,-8,4,3,cyan,.5)
       },1,1,-.05-air*.16)
       return
    }
    if(kind===1){
       // Двухпалубный катер. Отдельные стёкла, стойки, ходовые огни и леера.
       path('M-24 -6V-10H-15L-11 -17H4L13 -10L19 -7Z','#242141','#a6a4dd',.9)
       path('M-13 -10L-10 -15H3L10 -10Z',grad(0,-15,0,-10,'#b3f6ff','#4372ad'))
       line('M-7 -15V-10M-2 -15V-10M3 -15L6 -10','#292854',1.25)
       line('M-5 -14L-3 -12M0 -14L2 -12M5 -14L8 -11','#dbfbff',.65)
       rect(-16,-18,22,2,1,'#dfd9ff','#514f8b',.65)
       line('M-13 -17V-10M-10 -18L-6 -23V-18M-6 -23V-25M-11 -21H-3','#a6a3d8',.8)
       rect(-3,-20,4,2,1,'#e5e3ff')
       circle(-6,-25,1.1,pink);glow(-6,-25,5,5,pink,light)
       line('M-26 -7V-11H-15M-21 -10V-7M11 -9L27 -13V-10M16 -10V-8M22 -11.5V-9','#bfc8ee',.75)
       rect(-24,-9.6,8,2,1,'#74669a')
       path('M-29 -8Q-4 -6 30 -11Q25 -2 17 1H-22Z',grad(0,-10,0,1,'#5b539c','#131632','#151133'),'#a6a8e3',.9)
       path('M-27 -7Q-5 -5 28 -10L24 -7Q-6 -3 -25 -5Z','#a379da')
       line('M-21 0H15Q20 0 25 -5',cyan,1.15)
       line('M-23 -2H-13M7 -3L17 -4',violet,.7)
       for(let j=-10;j<=10;j+=5)rect(j,-4.6-.06*j,2.9,1.6,.65,'#ffe0ab',ink,.5)
       circle(-25,-7,1.2,pink);glow(-25,-7,5,4,pink,.45)
       circle(26,-10,1.15,'#edffff');glow(26,-10,6,5,cyan,.52)
       for(let j=0;j<6;j++)oval(19+j*1.8,1-j*.52+S(wave+j)*.5,2,.56,'#bcfaff9a')
       for(let j=0;j<7;j++)box(-16+S(t*2+j)*6,4+j*2,30-j*3,1,j%2?'#6da4ff5b':'#da67de55')
       return
    }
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
    line('M-16 -7H-9M-14 -7V-5M-10 -7V-5','#ccc9ff',.7)
    line('M-3 -10L-2 -9M2 -10L4 -9','#eefcff',.75)
    for(let i=0;i<3;i++)circle(-9+i*4,-1.7,.65,'#ffe9ba')
    box(-4,-15,1,3,'#9b93c4')
    circle(-3.5,-15,1,'#ffb986');glow(-3.5,-15,4,4,pink,light*.55)
    line('M9 -7L19 -10V-8M13 -8V-6M-6 -14H-1','#b6c8f4',.65)
    line('M-20 -5L-16 -1H-12M6 -3L14 -4','#958ade',.75)
    for(let j=0;j<4;j++)oval(13+j*2,.68-j*.48+S(wave+j)*.5,1.65,.53,'#a8efff88')
    circle(-18,-5,1.35,pink);circle(18,-6,1,'#dbfaff')
    glow(-18,-5,5,4,pink,.38)
    for(let i=0;i<5;i++){
       const u=(t*1.35+i*.2)%1
       oval(-16-17*u,2+u*S(i*4)*4,3*(1-u),.8*(1-u),'#80dfff91')
    }
    for(let i=0;i<6;i++)box(-11+S(t*2+i)*6,5+i*2,19-i*2,.85,i%2?'#50DEFF55':'#AD8BFF54')
 },size*dir,size)
 }
 }
 g.restore()
}
function draw(g,w,h,preview=false){
 const menu=!preview&&!window.__booting&&!gameActive&&!sceneMenu.classList.contains("hidden")
 const scale=h/736
 const k=preview?1:routeDetail(span,736)
 if(!preview && cache?.k>k)cache={k,c:reducePanorama(cache.c,span*k,460*k)}
 if(!cache||cache.k!==k){
    const c=document.createElement('canvas')
    c.width=span*k;c.height=460*k
    const bg=c.getContext('2d');bg.scale(k,k);bg.translate(0,-300)
    layer(bg,false,0,0,span)
    // Отражаем реальные фасады, растягивая и смещая отдельные полосы воды.
    bg.save()
    for(let y=0;y<91;y+=2){
       bg.globalAlpha=.25*(1-y/91)
       bg.drawImage(c,0,(221-y*1.24)*k,c.width,2*k,Math.sin(y*11)*4,534+y,span,2)
    }
    bg.restore()
    cache={k,c}
 }
 g.save()
 const unit=scale
 if(menu){g.fillStyle="#090C22";g.fillRect(0,h*.75,w,h*.25);g.translate(0,-h*.212)}
 if(!menu&&!preview)g.translate(0,h*ROUTE_SHORE-533*unit)
 g.scale(unit,scale)
 const offset=preview?-340:menu?104-w/unit*.35+cityOffset*.24/unit:((cityOffset*.17/unit)%span+span)%span
 const first=-((offset%span+span)%span)
 g.fillStyle='#080B22';g.fillRect(0,533,w/unit,238)
 for(let x=first;x<w/unit;x+=span){
    g.save();g.translate(x,0)
    g.drawImage(cache.c,0,300,span+.65,460)
    layer(g,true,preview?0:routeClock,-x,w/unit-x,preview?null:AudioFX.flightBeat(),!preview && gameActive && shazamActive())
    g.restore()
 }
 for(let x=first-span;x<w/unit+90;x+=span){
    if(x+span< -90)continue
    g.save();g.translate(x,0)
    layer(g,'traffic',preview?0:routeClock,-x,w/unit-x)
    g.restore()
 }
 g.restore()
}
return {draw,sky,release(){cache=null}}
})()
