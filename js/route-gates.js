// Рисунок привязан к фактическим кромкам проёма. Статика хранится отдельно от персонажей.
const routeGates=(()=>{
// Прозрачные поля вокруг обоих торцов для света и кончиков листьев.
// Держим спилы в одной текстуре, но не даём ореолам заходить друг на друга.
// Координаты спила сучка общие для рисунка, опоры белки и подвеса улья.
const boughs=[
 [[54,34,6.1],[53,26,5.9],[54,50,5.6],[52,49,6.35]],
 [[51,39,6.3],[53,60,6.1],[50,78,6.3],[54,58,5.8]]
]
function bough(upper,style){
 const [x,y,r]=boughs[upper?0:1][style]
 const side=upper?(style===0||style===2?-1:1):(style%2?-1:1)
 return {x,y,side,r,angle:Math.atan2([24,27,19,17][style],x-30)}
}
const bleed=34, upperEnd=330, lowerEnd=upperEnd+bleed*2+4, sheetHeight=lowerEnd+upperEnd
// Вершины ледяных выступов.
function bladePoints(x,y,w,l,skew){
    const lft=x-w/2,rt=x+w/2,base=x+skew
    const verts=[lft,y+l,lft+w*.08,y+l*.55,x-w*.18,y+l*.29,x,y,rt-w*.16,y+l*.32,rt,y+l*.76,rt,y+l]
    verts.splice(verts.length-2,2,x+w*.24,y+l*.84,x+w*.12,y+l*.73,base,y+l*1.14,lft+w*.3,y+l*.85,lft,y+l)
    return verts
}
function iceShapes(varV,visit){
 const d=varV===1?1:varV===2?-1:0
 for(const up of [true,false]){
  const ridge='M-39 420L-46 244L-40 217L-47 191L-43 156L-48 103L-37 69L-40 49L-28 33L-10 48L1 19L13 38L29 37L44 65L41 95L48 132L42 173L45 227L39 330L44 420Z'
  const rock=up?'M-42 430L-47 197L-41 169L-46 141L-45 82L-31 60L-24 67L-12 47L-2 75L10 51L19 74L28 55L40 61L46 90L38 122L48 155L42 207L40 430Z':ridge
  const blades=up?[
    [-33+d,23+7*d,21,115,-5,false],[31,35-7*d,23,130,0,true],[6-5*d,1,37-2*d,158,-6,true],
    [-13-3*d,39-5*d,19,96,0,false],[22-2*d,16+6*d,13,70,-3,true],[-12,46,16,45,3,true],[22,40,18,37,-3,true]
  ]:[[-28+d,17-6*d,32,68,-4,false],[26-d,22+7*d,32,91,-4,true],[4*d,1,43+d,90,-8,true]]
  visit(up,rock,blades)
 }
}
// Контакт круглого значка с кончиками льдин. Таблица из рисунка не зависит от масштаба экрана и качества.
const teeth=[0,1,2].map(variant=>{
 const sides=[];
 iceShapes(variant,(up,rock,blades)=>{sides[up?0:1]=blades.map(([x,y])=>[x,y])});
 return sides
})
function iceLimits(p,x,r,squeeze){
 const center=x-p.x-p.width/2
 const ends=teeth[(p.artVariant??0)%teeth.length]
 function reach(points){
   let depth=-r
   for(const [tip,h] of points){
     const d=center-tip
     if(Math.abs(d)<r)depth=Math.max(depth,Math.sqrt(r*r-d*d)-h)
   }
   return depth
 }
 return {top:p.top+squeeze+reach(ends[0]),bottom:height-p.bottom-squeeze-reach(ends[1])}
}
// Снимок непрозрачных пикселей неподвижной части препятствия, один раз на вариант.
// Живые персонажи, частицы, отблески и полупрозрачные ореолы урон не наносят.
const profiles=new WeakMap(),cityProfiles=new Map()
let fireflyHalo=null
const stride=172,half=stride/2
function profile(city,pipe){
 const sprite=city?texture(city,variantFor(city,pipe,false)):null
 const cached=city?profiles.get(sprite):cityProfiles.get(pipe.width)
 if(cached)return cached
 const c=document.createElement('canvas')
 c.width=stride;c.height=sheetHeight
 const g=c.getContext('2d',{willReadFrequently:true})
 if(sprite){
   g.imageSmoothingQuality='high'
   g.drawImage(sprite,0,0,stride,sheetHeight)
 }else{
   const w=pipe.width
   for(const top of [true,false]){
     g.save()
     g.translate(half,top?upperEnd:lowerEnd)
     if(top)g.scale(1,-1)
     g.fillRect(-w/2,CITY_CAP.h-2,w,upperEnd)
     tracePipeCap(g,-w/2-CITY_CAP.over,w+2*CITY_CAP.over,CITY_CAP.h,CITY_CAP.radius)
     g.fill()
     g.restore()
   }
 }
 const rgba=g.getImageData(0,0,stride,sheetHeight).data,mask=new Uint8Array(stride*sheetHeight)
 for(let i=0;i<mask.length;i++)mask[i]=rgba[4*i+3]>=204?1:0
 if(city)profiles.set(sprite,mask)
 else cityProfiles.set(pipe.width,mask)
 return mask
}
// Ближайшая непрозрачная точка льдины. Берём ту же маску и растяжение,
// что у совы. Нормаль к диску работает и у острия, и сбоку от скалы.
function iceContact(p,x,y,r,squeeze){
 return discContact(p,x,y,r,squeeze,2)
}
function discContact(p,x,y,r,squeeze,city=route.current){
 const cx=p.x+p.width/2,dx=x-cx,top=p.top+squeeze,bottom=height-p.bottom-squeeze
 if(Math.abs(dx)>half+r||y>top+bleed+r&&y<bottom-bleed-r)return null
 const upper=y<(top+bottom)/2,sign=upper?-1:1,edge=upper?top:bottom
 const d=(y-edge)*sign,length=(upper?top:height-bottom)+30,mask=profile(city,p)
 let best=r*r,bx=0,by=0
 const x0=Math.max(-half,Math.floor(dx-r)),x1=Math.min(half,Math.ceil(dx+r))
 for(let i=Math.max(-bleed,Math.floor(d-r));i<d+r;i++){
    const v=d-Math.max(i,Math.min(i+1,d)),v2=v*v
    if(v2>=best)continue
    const row=city===1?Math.floor(parkSource(p.artVariant%3,i,Math.max(0,squeeze))):Math.min(299,Math.floor(i<158||length<=300?i:158+(i-158)*142/(length-158)))
    const offset=(upper?upperEnd-1-row:lowerEnd+row)*stride+half
    for(let j=x0;j<x1;j++){
       if(!mask[offset+j])continue
       const u=dx-Math.max(j,Math.min(j+1,dx)),dist=u*u+v2
       if(dist<best){best=dist;bx=u;by=v*sign}
    }
 }
 if(best>=r*r)return null
 const dist=Math.sqrt(best)
 return dist>1e-5?{nx:bx/dist,ny:by/dist,depth:r-dist}:{nx:0,ny:-sign,depth:r}
}
function contact(p,squeeze,shield){
 const cx=p.x+p.width/2, dx=owl.x-cx
 const top=p.top+squeeze,bottom=height-p.bottom-squeeze
 if(Math.abs(dx)>half+47 || (owl.y>top+bleed+47 && owl.y<bottom-bleed-47))return null
 const upper=owl.y<(top+bottom)/2, sign=upper?-1:1,edge=upper?top:bottom
 const city=tutorialSession?0:route.current,mask=profile(city,p)
 // Повторяем растяжение основания, сохраняя исходные координаты торца.
 const length=(upper?top:height-bottom)+30
 function row(depth){
    const y=city===1?Math.floor(parkSource(p.artVariant%3,depth,Math.max(0,squeeze))):
         Math.min(299,Math.floor(depth<158||length<=300?depth:158+(depth-158)*142/(length-158)))
    return (upper?upperEnd-1-y:lowerEnd+y)*stride+half
 }
 const scale=owlBodyScale(), x0=dx+OWL_CX*scale, y0=owl.y+OWL_CY*scale
 if(shield){
    const r=Math.max(owl.radius,owlShieldRadius()*scale), depth=(y0-edge)*sign
    let shift=0,back=0
    // Балансируем отскок по ближайшей грани, сохраняя пустые карманы между зубцами.
    for(let y=Math.max(-bleed,Math.floor(depth-r));y<depth+r;y++){
       const gap=Math.max(0,Math.abs(y+.5-depth)-.5)
       const reach=Math.sqrt(Math.max(0,r*r-gap*gap)), offset=row(y)
       for(let x=Math.max(-half,Math.floor(x0-reach));x<Math.min(half,x0+reach);x++){
          if(!mask[offset+x])continue
          const h=Math.max(0,Math.abs(x+.5-x0)-.5)
          shift=Math.max(shift,depth-y+Math.sqrt(Math.max(0,r*r-h*h)))
          back=Math.max(back,x0+reach-x)
       }
    }
    return shift>0?{upper,shift,back}:null
 }
 const a=owl.rotation+(owl.lean||0)+owlSandLean(), puff=easeFactor(currentOvereatFactor)
 const co=Math.cos(a)*scale,si=Math.sin(a)*scale
 function touches(x,y){
    x=x+(x+3)*.08*puff-OWL_CX
    y=y+(y-3)*.04*puff-OWL_CY
    const ix=Math.floor(x0+x*co-y*si)
    if(ix< -half||ix>=half)return false
    const depth=(y0+x*si+y*co-edge)*sign
    return depth>=-bleed && mask[row(depth)+ix]
 }
 // Перья и костюмы не увеличивают область урона.
 for(const pt of OWL_BODY_PTS.p)if(touches(pt[0],pt[1]))return {upper}
 for(let i=0;i<=12;i++){
    const angle=(i-10)*Math.PI/16
    if(touches(5.2+7.25*Math.cos(angle),-4+7.25*Math.sin(angle)))return {upper}
 }
 const boost=owl.boostK||0
 if(touches(16.6,-.7)||touches(14,-2)||touches(14,.6)||touches(1.4-3*boost,19.1-2.6*boost))return {upper}
 return null
}
// Только постоянные контуры птиц и веток. Клюв и веки меняются каждый кадр.
const birdOutlines=new Map()
function birdOutline(d){
 let shape=birdOutlines.get(d)
 if(!shape){shape=new Path2D(d);birdOutlines.set(d,shape)}
 return shape
}
function paint(g,idx,c,y1,y2,variant,live,time,life){
 const varV=variant, friends=life?.monkey
 const TAU=2*Math.PI,C=Math.cos,S=Math.sin,P=Math.PI,R=cityRng(1647+idx*937+(idx===1||idx===3?variant*73:0)),ink='#120F2A';
 const grad=(a,b,x,y,...colors)=>{const f=g.createLinearGradient(a,b,x,y);colors.forEach((v,i)=>{if(Array.isArray(v))f.addColorStop(...v);else f.addColorStop(i/(colors.length-1),v)});return f}
 const across=(...colors)=>grad(-45,0,45,0,...colors),down=(l,...colors)=>grad(0,0,0,l,...colors)
 const box=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)}
 function paint(o,f,s,w=1){if(f){g.fillStyle=f;g.fill(o)}if(s&&w>0){g.lineWidth=w;g.strokeStyle=s;g.stroke(o)}}
 const path=(d,...a)=>paint(new Path2D(d),...a)
 const line=(d,s,w=1)=>path(d,null,s,w)
 function poly(p,...a){const o=new Path2D();for(let i=0;i<p.length;i+=2)o.lineTo(p[i],p[i+1]);o.closePath();paint(o,...a)}
 const rect=(x,y,w,h,r,...a)=>{const o=new Path2D();o.roundRect(x,y,w,h,r);paint(o,...a)}
 const oval=(x,y,w,h,f,s,sw,rot=0)=>{const o=new Path2D();o.ellipse(x,y,w,h,rot,0,TAU);paint(o,f,s,sw)}
 const circle=(x,y,r,...a)=>oval(x,y,r,r,...a)
 function at(x,y,fn,s=1,z=s,rot=0){g.save();g.translate(x,y);if(rot)g.rotate(rot);g.scale(s,z);fn();g.restore()}
 function cut(d,fn){g.save();g.clip(new Path2D(d));fn();g.restore()}
 function glow(x,y,w,h,col,a=.52){
   at(x,y,()=>{let f=g.createRadialGradient(0,0,0,0,0,1);f.addColorStop(0,col);f.addColorStop(.33,col+'8D');f.addColorStop(.66,col+'24');f.addColorStop(1,col+'00');g.globalAlpha*=a;box(-1,-1,2,2,f)},w,h)
 }
 function star(x,y,r,col,a=.75){
   at(x,y,()=>{g.globalAlpha*=a;glow(0,0,3.8,3.8,col,.5);path('M0 -1.5Q.08 -.08 1 0Q.08 .08 0 1.5Q-.08 .08 -1 0Q-.08 -.08 0 -1.5','#FFFCED')},r)
 }
 function onSides(fn){at(c,y1,()=>fn(true,y1),1,-1);at(c,y2,()=>fn(false,live?height-y2:330))}
 function flecks(x,y,w,h,num,dark,light,k=1){for(let j=0;j<num;j++){const v=R(),a=x+R()*w,b=y+R()*h;oval(a,b,(.36+v*v*1.9)*k,(.16+v*.55)*k,R()<.5?dark:light,undefined,0,R()-.5)}}
 g.save();g.lineJoin='round';g.lineCap='round'



function ice(){
 const parent=g, iceSheet=document.createElement('canvas')
 iceSheet.width=parent.canvas.width;iceSheet.height=parent.canvas.height
 g=iceSheet.getContext('2d');g.setTransform(parent.getTransform());g.lineJoin=g.lineCap='round'
 iceShapes(varV,(up,rock,blades)=>at(c,up?y1:y2,()=>{
  const outline='#0D284C', frosty='#E6FFFC'
  const frost=across('#233D80','#455EAF','#58BCD7','#408CC1','#49C6DF','#B6FFF5')
  const blade=(x,y,w,l,skew,light)=>{
    const lft=x-w/2,rt=x+w/2,base=x+skew
    const verts=bladePoints(x,y,w,l,skew)
    const edge='M'+lft+' '+(y+l)+'L'+(lft+w*.08)+' '+(y+l*.55)+'L'+(x-w*.18)+' '+(y+l*.29)+'L'+x+' '+y+'L'+(rt-w*.16)+' '+(y+l*.32)+'L'+rt+' '+(y+l*.76)
    line(edge,'#377DA7',1.15)
    poly(verts,grad(x,y,x,y+l,light?'#D8FFFA':'#99E5EE',light?'#49CDE0':'#3A99CC','#23438380'))
    poly([x,y,x-w*.18,y+l*.29,lft+w*.08,y+l*.55,lft,y+l,base,y+l*.7],grad(x,y,x,y+l,'#4294C8','#365DAB','#2B427D66'))
    poly([x,y,rt-w*.16,y+l*.32,rt,y+l*.76,rt-w*.23,y+l*.48],grad(x,y,x,y+l,'#F9FFFF','#61DAF1','#239DC5'))
    poly([x,y,x+.05*w,y+l*.17,base,y+l*.74,x-w*.16,y+l*.37],'#C9FFFF68')
    if(!up){
       const cap=new Path2D()
       for(let j=0;j<verts.length;j+=2)cap.lineTo(verts[j],verts[j+1])
       cap.closePath()
       g.save()
       g.clip(cap)
       const h=l*.215
       at(x,y,()=>{
          path('M-1 -1L1 -1L1 1L.32 .96L.26 .72L.2 .84L.07 .66L-.01 1.12L-.09 .76L-.24 1.07L-.38 1.12L-1 1Z',grad(0,0,0,1.1,'#EFFDFD','#B4F1F8','#8CE3F500'))
          path('M0 0L-.09 .76L-.24 1.07L-.38 1.12Z','#90D1EB75')
       },w,h)
       g.restore()
    }
    line('M'+x+' '+y+'l'+w*.34+' '+l*.32+' '+w*.16+' '+l*.43,light?'#EBFFF9':'#8ADBFF',light?1.5:1)
  }
  if(up)for(let i=0;i<5;i++)blade(...blades[i])
  path(rock,frost,up?'#3977A4':outline,up?1.15:2.1)
  cut(rock,()=>{
   path('M-54 24L-16 51L-28 146L-12 225L-27 352L-47 405Z',down(300,'#90F4FA','#3370B3','#192960'))
   path('M-51 17L-26 65L-44 172L-16 232L-40 306Z','#273A8288')
   path('M-27 0L-3 31L-8 115L-22 135L-18 194L-14 228L2 304L-26 274L-38 217L-32 160Z',down(300,'#264EAB','#3666B2','#1D326F'))
   path('M-27 49L-6 68L-22 135Z','#92F2FF4D')
   path('M-6 18L6 115L-8 131L-21 221L23 168L20 89Z','#8DFCFF68')
   path('M4 35L15 120L2 155L29 189L34 97L21 48Z','#4576BD99')
   // Продольные грани продолжают светлые прожилки до основания обеих колонн.
   path('M-48 110L-31 171L-37 223L-21 284L-31 385L-25 430H-49Z',down(380,'#367CB000','#498CCF','#1D377A'))
   path('M-32 160L-22 135L-26 201L-14 228L-29 325L-35 254L-30 215Z',grad(0,135,0,320,'#97FEFF00','#68CCE383','#1E558C33'))
   path('M-22 135L-8 115L-14 181L-8 214L-16 258L-14 228L-26 201Z',grad(0,120,0,265,'#27448100','#3368A3','#295BA660'))
   path('M-8 115L5 98L-2 176L8 216L-11 302L-8 223L-14 181Z',grad(0,112,0,310,'#9EFEFF00','#61C2DF','#3879BB88'))
   path('M5 98L21 130L12 184L15 245L-1 320L8 216L-2 176Z',grad(0,105,0,325,'#306EB500','#3575B2','#214577'))
   path('M21 130L36 91L29 168L36 209L19 274L26 213L12 184Z',grad(0,95,0,280,'#99F4FF00','#7BD8EE','#407BAE'))
   path('M12 184L26 213L19 274L27 322L12 430L3 341L15 245Z',down(375,'#6DDDE4','#338FCC','#214D96'))
   path('M32 30L23 116L39 96L31 164L44 222L28 277L48 252L54 109Z','#ABFFFF8D')
   path('M-17 300L-8 222L-12 315L-26 395ZM-2 336L15 245L3 341L7 431L-8 409ZM26 323L37 229L42 311L30 429Z','#76CEEC70')
   line('M-10 164L-14 181L-11 197M-6 244L-9 268M31 156L29 168L33 188M15 245L10 268','#AFF5FF63',.85)
   path('M-39 161L-11 138L-6 143L12 122L-4 148L-15 148Z','#CCFFFF77')
   line('M-46 151L-19 145L-4 148L8 138L24 140','#ACFFF85C',1)
   line('M40 77L38 111M35 119L34 123M-24 170L-19 212M-15 211L-9 225M-7 72L-12 94','#E4FFFF99',1.2)
   for(let j=0;j<28;j++){const x=-40+R()*80,y=22+R()*202;circle(x,y,.4+R()*.9,'#D6FFFF82')}
   box(-50,0,100,430,down(300,'#382D9300','#2010500D','#150D4BA8'))
  })
  if(up){
   // Join the hanging blades to the same facets as the shaft, retaining its outside edge.
   cut(rock,()=>{
     path('M-45 82L-31 60L-24 67L-12 47L-2 75L10 51L19 74L28 55L40 61L46 90L31 79L20 98L11 83L-5 112L-12 79L-20 95L-30 77L-45 103Z',grad(0,51,0,108,'#84E6F3','#448ECD','#476FBB00'))
     path('M-45 82L-31 60L-30 77L-45 104ZM-24 67L-12 47L-19 86ZM-2 75L10 51L5 92ZM19 74L28 55L29 90Z','#255397BB')
     path('M-31 60L-24 67L-20 95L-30 77ZM10 51L19 74L11 83L5 92ZM28 55L40 61L45 88L31 79Z',grad(0,55,0,95,'#BAFFFE','#70D5F1','#51AECE2D'))
     line('M-45 82L-31 60L-24 67M-2 75L10 51L19 74M28 55L40 61L45 86','#C1FFFD',1.25)
   })
   blade(...blades[5]);blade(...blades[6])
   glow(34,80,50,106,'#5BF8EB',.31)
  }else{
   for(const args of blades)blade(...args)
   path('M-44 66L-42 54L-33 47L-27 53L-18 51L-13 57L0 47L6 55L-1 54L-9 65L-13 63L-21 75L-22 60L-31 70L-34 61Z',grad(0,43,0,72,'#9ADCFD','#70C9EC','#5A95D79C'))
   line('M42 115L47 132','#CAFFF2',1.6)

   glow(20,46,65,57,'#73FFF8',.22)
  }

 },1,up?-1:1))

 g.globalCompositeOperation='source-atop'
 box(0,0,172,sheetHeight,grad(0,0,0,sheetHeight,[0,'#090E395A'],[.21,'#070C3C55'],[.33,'#070F3326'],[.56,'#09144336'],[.67,'#090B4058'],[1,'#02082D75']))
 g=parent;g.save();g.resetTransform();g.drawImage(iceSheet,0,0);g.restore()
}


function pine(){
 function tiltOf(upper,style){return (upper?[.21,-.055,-.175,.105]:[-.085,.18,-.21,.025])[style]}
 function cutAngle(upper,style){
   const flip=upper?style===2:style===1||style===3
   return Math.tan(tiltOf(upper,style))*(upper?-1:1)*(flip?-1:1)
 }

 if(!live){
 const bark=across('#24182D','#562F40','#643546','#45223B','#723F4B','#A96955','#50354A')
 function wood(d){
   path(d,bark,ink,2.4)
   cut(d,()=>{
     for(let j=0;j<14;j++){
       const x=-50+j*8,y=R()*66-38,w=3+R()*3
       at(x,y,()=>{
         path('M0 -88C8 -21 -7 33 0 82Q9 112 4 131Q-3 171 2 213L8 328L-3 294Q-15 173 1 124Q4 105 -4 88Q-9 58 0 -88','#25132A66')
         line('M1 -30Q-3 31 1 70M4 82Q10 111 6 129M2 194Q4 211 5 242','#F6986766',1.25)
         for(let l=0;l<5;l++){const z=R()*300;path('M0 '+z+'l'+(-2-R()*3)+' 16l2 8Z','#180E2982')}
       },.82,.72+R()*.7)
     }
     box(-64,0,124,350,down(300,'#36123200','#120E2B1F','#160D2E8C'))
     flecks(-43,5,86,220,136,'#2C102F71','#FFBF7861',.84)
   })
 }
 function knot(x,y,k){
   at(x,y,()=>{
     path('M-3 -28Q-1 -14 5 -10C16 9 -3 13 3 35Q-5 18 -8 12C-18 -9 -6 -6 -3 -28','#3D2131','#B5694E61',1.2)
     oval(-2,1,6.1,10,'#7A443F','#AF705A',1)
     oval(-1,1,4,7.8,'#24172D');line('M-3 5Q-4 0 -1 -4','#B676655E',1.4)
   },k)
 }
 // Левый и правый края сохраняют внешний силуэт ствола. У спила
 // мох идёт по кромке и сходит на нет в складке коры. Выемка — у сучка.
 const mossForms={
   knot:['M-14 3Q-18 -4 -11 -5Q-9 -10 -4 -7Q3 -15 7 -6Q16 -8 17 -1Q20 5 12 6Q10 13 7 11Q3 10 5 4Q0 1 -2 6Q-5 14 -9 6Z',
         'M-14 -2Q-13 -6 -10 -5Q-9 -9 -4 -7M-2 -8Q3 -13 7 -6Q13 -8 16 -3'],
   right:['M-18 2Q-19 -3 -13 -3Q-10 -8 -4 -7Q3 -15 7 -6Q16 -8 17 -1Q20 5 12 6Q10 13 7 11Q5 8 1 9Q-3 12 -5 7Q-8 9 -12 5Q-18 6 -18 2Z',
          'M-17 0Q-16 -3 -13 -3Q-10 -7 -6 -6M-2 -8Q3 -13 7 -6Q13 -8 16 -3'],
   left:['M-14 3Q-18 -4 -11 -5Q-9 -10 -4 -7Q0 -13 6 -7Q12 -7 13 -4Q20 -5 19 1Q19 5 14 4Q11 8 6 6Q4 10 -2 6Q-5 14 -9 6Z',
         'M-14 -2Q-13 -6 -10 -5Q-9 -9 -4 -7M-2 -8Q1 -10 6 -7M11 -5L13 -4Q17 -5 18 -2'],
   low:['M-17 1Q-17 -4 -11 -3Q-7 -10 -2 -6Q4 -9 8 -4Q14 -6 15 -2Q20 3 12 4Q9 7 4 4Q1 6 -1 4Q-7 7 -11 4Q-16 5 -17 1Z',
        'M-16 0Q-14 -4 -11 -3Q-7 -9 -2 -6M1 -6Q5 -8 8 -4Q12 -5 14 -3'],
   lip:['M-14 3Q-18 -4 -11 -5Q-9 -10 -4 -7Q0 -10 5 -5Q10 -5 12 -1Q16 -2 19 2Q24 1 28 5Q31 9 24 9Q22 12 17 10Q14 12 12 11C10 10 10 14 7 14Q4 14 2 10Q-6 13 -9 6Z',
        'M-14 -2Q-13 -6 -10 -5Q-9 -9 -4 -7M-2 -7Q1 -8 5 -5Q10 -5 12 -1M15 0Q17 0 19 2Q24 2 26 5']
 }
 function moss(x,y,k,form='knot'){
   at(x,y,()=>{
     const [d,rim]=mossForms[form]
     path(d,down(10,'#256863','#134043','#091D30'),ink,1.3)
     line(rim,'#70D49C',1.5)
     flecks(-12,-5,24,7,17,'#092936','#9FE99B93',.77)
     if(form==='lip')flecks(10,2,15,6,17,'#092936','#9FE99B93',.65)
   },k)
 }
 function shroom(x,y,k){
    at(x,y,()=>{
      glow(0,-2,19,14,'#FF703C',.21)
      path('M-3 -3Q-2 2 -4 6C-6 10 5 10 4 6Q2 1 3 -3Z',grad(-4,0,4,0,'#CC7F4C',[.55,'#FFF1C6'],'#E6A662'),'#341B2C',1.25)
      path('M-3 1L-4 3Q-2 5 0 4Q3 5 4 3L3 1','#FFDA93','#793629',.8)
      path('M-11 -1C-10 -5 -6 -12 0 -12C6 -12 10 -6 11 -2Q12 1 9 1Q0 3 -9 2Q-12 2 -11 -1Z',grad(0,-12,0,2,'#FF9350','#F83132','#A50C2B'),'#341B2C',1.4)
      line('M-9 -3Q-6 -10 0 -10.5','#FFBA6C',1.15)
      for(const [a,b,r] of [[-6,-3,1.4],[-3,-7,1.1],[0,-4,1.7],[3,-8,1.15],[6,-4,1.32]])oval(a,b,r,.8*r,'#FFF6D6')
    },k,Math.abs(k),k>0?-.22:.22)
 }
 // Спил и сучок меняют наклон независимо от стороны ствола.
 function stump(upper,style,flip){
   const tilt=tiltOf(upper,style)
   const rings=(upper?[2,5,3,4]:[4,2,5,3])[style]
   const depth=(upper?[.83,1.22,1,.91]:[1.13,.91,.86,1.22])[style]
   const core=(upper?[-8,2,6,-4]:[3,-7,-2,7])[style]
   const dy=(upper?[41,0,9,24]:[0,21,39,12])[style]
   at(c,upper?y1:y2,()=>{
     // Контур коры и овал спила строятся по одной оси и общему диаметру.
     const [bx,by,r]=boughs[upper?0:1][style]
     const sign=upper && style===0?-1:1, rise=[24,27,19,17][style]
     const rot=Math.atan2(-rise,bx-30),nx=-S(rot)*r,ny=C(rot)*r
     // Плавная развилка и один контур для древесины, волокон и тени.
     const root=by+rise, joint=by-ny+(bx-nx-36)*rise/(bx-30)
     const outline='M-50 400L-46 216C-44 172 -37 146 -39 116Q-39 97 -37 75L-36 '+(16-35*tilt*sign)+
       'L34 '+(16+35*tilt*sign)+'Q36 '+(joint-8)+' 36 '+(joint-2)+
       'Q36 '+joint+' 38 '+(joint-2*rise/(bx-30))+'L'+(bx-nx)+' '+(by-ny)+'L'+(bx+nx)+' '+(by+ny)+
       'Q40 '+(by+ny+12)+' 39 '+root+'C37 '+(root+17)+' 39 '+(root+36)+' 41 '+(root+60)+'Q48 245 48 410Z'
     at(0,0,()=>wood(outline),sign,1)
     knot([11,-15,6,-6][style],92+dy,.94)
     knot(style%2?24:-23,153+dy,.84)
     at(0,0,()=>{
       // Волокна сворачивают вслед за сучком. Корень растворяется в коре,
       // а на торце все полосы заканчиваются в одной плоскости спила.
       const bit=style%2?-1:1, len=root+34
       const end=u=>(bx+nx*u)+' '+(by+ny*u)
       const start=u=>(27+u*7)+' '+(len-5*u)
       const ctrl=(u,back=false)=>{
         const a=(26+u*9)+' '+(root-9+u*4), b=(bx+nx*u-12*C(rot))+' '+(by+ny*u-12*S(rot))
         return back?b+' '+a:a+' '+b
       }
       const contour=u=>'M'+start(u)+'C'+ctrl(u)+' '+end(u)
       const band=(l,h,col)=>{
         path(contour(l)+'L'+end(h)+'C'+ctrl(h,true)+' '+start(h)+'Z',col)
       }
       const tone=(a,b)=>grad(26,len,bx,by,a+'00',[.42,a],[1,b])
       cut(outline,()=>{
         band(-1,1,tone('#593043','#5A3241'))
         band(-.84,.49,tone('#804649','#8C5146'))
         band(-.7,-.19,tone('#91514B','#B37052'))
         band(-.12,.12,tone('#78423F','#9F5D49'))
         band(.55,.88,tone('#49243B','#382337'))
         for(const u of [-.74,-.32+bit*.07,.3,.73]){
            line(contour(u),tone('#3E1F35','#462539'),.8)
            line(contour(u-.09),grad(25,len,bx,by,'#CE785500',[.54,'#DE8F626B'],'#FFB678A1'),.58)
         }
         path('M22 '+(root+23)+'Q20 '+(root-3)+' 34 '+(by+rise*.46)+'Q27 '+(root+1)+' 26 '+(root+9)+'L25 '+(root+5)+'Z','#32182D97')
         line('M24 '+(root+15)+'Q25 '+root+' 32 '+(by+rise*.61),'#ED996875',.83)
         line('M32 '+(root+3)+'l2 -7 2 -1 1 -4','#391A2FBA',.93)
         at(bx,by,()=>{
           line('M-16 -2L-12 -2.2M-7 -2L-5 -2M-13 1L-11 .8','#FFD99298',.76)
           line('M-10 2L-8 .8L-5 1M-19 -.2L-16 .3','#30182BB3',.85)
         },1,1,rot)
       })
       line(outline,ink,2.1)
       at(bx,by,()=>{
         oval(0,0,r*.61,r,grad(-2,-r,1,r,'#FFE297','#E89B57','#AA5842'),ink,1.66)
         oval(0,.1,r*.4,r*.71,'#D88A4D','#8C473A',.67)
         oval(-.25,.25,r*.205,r*.41,'#8C483B')
         line('M-2.7 -1.6Q-2.3 -5 .3 -5','#FFE8AD',.85)
         if(style%2)line('M1.3 5.5L.55 3.2L1.3 2.4','#632F31',.72)
       },1,1,rot)
     },sign,1)
     at(-1,15,()=>{
       oval(0,0,37,12,across('#763636','#AB5740','#F8B361'),ink,2.2)
       oval(0,-1,32,10,across('#C77544','#EA9856','#FFDA89'),'#502737',1.25)
       for(let j=0;j<rings;j++){
         const u=(j+.55)/rings
         oval(core*(1-u),-1,27*u,9*u,null,'#96472DB8',1.02,.024*S(j+style))
       }
       if(upper)line(['M32 -3L19 -2L13 3M19 -2L23 2','M-22 8L-11 0M-13 2L-18 2','M6 -10L1 -4L7 -2M-28 3L-22 2','M19 8L8 4L13 2L4 -1'][style],'#5E302C',1.65)
       else path(['M-25 8L-6 2L-13 6L-15 9Z M25 -9L14 -3L19 -8Z','M-18 -9L-4 -1L-14 -4Z M23 9L5 2L15 7Z','M-34 -3L-9 -1L-25 0Z M9 11L4 2L16 10Z','M33 -3L7 1L18 -3Z M-18 10L-5 3L-12 9Z'][style],'#522B31')
       line('M-24 -8.3Q-4 -13.6 20 -9.1','#FFD494',1.2)
     },1,depth,tilt)
     const crack=upper?['M20 31L17 39L22 53','M-17 30L-9 53L-16 79M-9 53L-4 60','M10 26L12 36L8 40L14 56','M-24 28L-17 41L-20 62'][style]:['M-6 26L-4 42L-11 53L-8 70','M13 25L9 39L18 60L16 74M17 60L23 67','M-16 27L-20 53L-14 66M-20 53L-26 57','M4 28L-1 48L5 57L1 69'][style]
     line(crack,'#2F192C',2);at(1,0,()=>line(crack,'#DB88696E',.8))
     function cluster(x,y,k,mushrooms){
       moss(x,y,k,x>0?'right':'left')
       if(mushrooms)at(x,y,()=>{
         shroom(x<0?-5:6,-7,x<0?-.79:.79)
         if(mushrooms===2)shroom(x<0?7:-6,-10,x<0?.51:-.51)
       },k,upper?-k:k)
     }
     if(upper){
       if(style===0){
         cluster(-31,49,.78,0);cluster(33,81,1.05,1)
       }else if(style===1){
         moss(-29,21,.89,'lip');cluster(33,94,.96,2)
       }else if(style===2){
         moss(27,18,.69,'right');cluster(-34,66,.89,1)
       }else{
         moss(6,27,.61,'low');moss(21,27,.96,'right');moss(33,34,.55,'right');cluster(-32,108,1.12,0)
       }
     }else if(style===0){
       moss(-30,22,.84,'left');moss(-17,27,.66,'low')
       moss(35,joint-1,.61);cluster(-29,71,1,2);cluster(34,126,.97,1)
     }else if(style===1){
       moss(26,25,.58,'right')
       cluster(30,46,.86,1);cluster(-32,126,1.08,0)
     }else if(style===2){
       moss(23,18,.82,'right');moss(32,24,.64,'right');moss(10,23,.47,'low')
       cluster(-34,47,.88,2);cluster(32,101,.94,0)
     }else{
       moss(-34,22,.48,'left');moss(-29,29,.7,'left');moss(-33,39,.51,'left')
       cluster(29,51,1.02,0);cluster(-32,88,1.02,1);cluster(34,151,.9,2)
     }
     glow(28,25,34,32,'#FFBF56',.12)
   },flip,upper?-1:1)
 }
 stump(true,variant,variant===2?-1:1)
 stump(false,variant,variant===1||variant===3?-1:1)
 return
 }
 const movingPath=path,movingLine=line
 function bird(x,y,k,rot,b,fly){
   const path=(d,...a)=>paint(birdOutline(d),...a)
   const line=(d,s,w=1)=>path(d,null,s,w)
   at(x,y,()=>{
      const navy='#150F25',blue=b.tint===1
      const [plum,back,light,belly]=plumage[b.tint]
      const stroke=fly?S(time*(22+8*(1-b.size)+b.tint)+b.phase)*(.68+.32*C(time*6+b.phase)):0
      function wing(){
        path('M-5 -3Q-14 -10 -20 -28Q-19 -31 -10 -22Q-16 -32 -11 -30Q-6 -28 -3 -22Q-5 -30 0 -25Q6 -21 6 -12Q6 -2 -5 -3Z',grad(-9,-25,0,-5,plum,back,light),navy,1.7)
        line('M-10 -22Q-7 -17 -6 -14M-3 -22Q-2 -17 0 -12',plum,1.26)
        line('M-17 -24L-13 -17M-9 -26L-6 -20M-1 -23L1 -17',light,.95);line('M-11 -15Q-7 -7 2 -11','#FFECBD',2.4)
        rainBead(g,-6,-17,1.43,time+b.phase+1.17,2,6)
      }
      if(fly)at(-1,-12,wing,.61,.68,.44+.38*stroke)
      if(!fly){
        oval(0,1.5,12,2,'#73342A80')
        for(let t of [-4,3])at(t,0,()=>{
          line('M0 -6L1 0L-1 1M1 0L5 1',navy,2.4);line('M0 -5L1 0L4 1','#FFB755',1)
        })
      }else at(-9,-7,()=>{path('M0 -4L-15 0L-17 5L-12 4L-14 8L1 1Z',back,navy,1.7);line('M-12 4L-5 1',light,1.2)})
      const flick=fly||datePalmMotion.matches?0:Math.pow(Math.max(0,C(time*3.4+b.phase)),8)
      if(!fly)at(-6,-9,()=>{
        path('M1 -3L-14 -8L-11 -3L-14 -3L-4 2L1 3Z',plum,navy,1.42)
        line('M-12 -5L-6 -2',light,1.15)
      },1,1,.29*flick)
      path('M-12 -10Q-9 -21 3 -22Q12 -24 13 -15Q14 -4 3 -3Q-7 -1 -12 -10Z',grad(0,-20,1,-2,back,belly,belly,'#FFF1C8'),navy,1.8)
      path('M-7 -6Q2 -6 6 -10Q9 -12 12 -12Q11 -4 3 -4Q-4 -3 -7 -6Z','#FFF1D1')
      const gape=!fly&&b.openUntil>frame?Math.sin((b.openUntil-frame)*Math.PI/6):0
      const singing=gape>0
      const watching=!fly && b.behavior===0
      const toOwl=watching?(owl.x-life.cx-b.side*(b.perch?56:16))*Math.sign(k):0
      const nod=singing?-.21:watching?.21*Math.tanh((owl.y-y)/54):0
      if(watching){
        // Поворот идёт через анфас. Дальний глаз виден, пока клюв обращён к зрителю.
        const yaw=Math.max(-1,Math.min(1,(toOwl+14)/29)),p=Math.sin(yaw*P/2),z=Math.abs(p),side=p<0?-1:1
        const base=8.1*z, tip=16*z, jaw=2.9*gape
        const shut=(time+b.phase)%3.23<.095
        g.save();g.translate(1+3.1*p,-19.25-2.2*Math.max(0,-p));g.scale(side,1);g.rotate(nod*z)
        oval(0,0,9.2,7.7,navy)
        oval(0,.35,8.35,6.6,back)
        oval(0,2.4,8.72,5.25,'#FFF5D9',navy,.75)
        path('M-8 -.8Q-4 -6 0 -3Q4 -6 8 -.8L8 -3Q0 -9 -8 -3Z',plum)
        line('M-6 -3.2Q0 -7.5 6 -3.2',light,1.2)
        const eye=(x,alpha)=>{
          if(alpha<=0)return
          g.save();g.translate(x*(1-alpha),0);g.scale(alpha,1)
          if(shut)movingLine('M'+(x-2)+' 0q2 3 4 0',navy,1.6)
          else{
            circle(x,.25,3,navy);circle(x,.9,2.08,'#553545')
            circle(x+.36*z,.32,1.91,'#090819');circle(x+.9*z,-.66,1.02,'#fff')
          }
          g.restore()
        }
        rainBead(g,-1.7,-6,1.52,time+b.phase,-2.1,1.18)
        eye(-4.05+7.25*z,1);eye(4.05+5.7*z,Math.max(0,1-1.45*z*z))
        const x=base-3*(1-z),v=base+3*(1-z),y=2.5-z
        movingPath('M'+x+' '+y+'Q'+(base+2*z)+' '+(y+4+jaw)+' '+(tip+1.9*(1-z))+' '+(y+1+jaw)+'L'+v+' '+y+'Z','#F5952E',navy,1)
        movingPath('M'+x+' '+y+'Q'+base+' '+(y-2.1)+' '+(v+2.6*z)+' '+(y-z)+'L'+tip+' '+(3.9-2.6*z)+'L'+x+' '+(y+.5)+'Z','#FFCD60',navy,1)
        g.restore()
      }else{
        g.save();g.translate(1,-14);g.rotate(nod);g.translate(-1,14)
      path('M-4 -16Q-5 -27 6 -26Q15 -25 14 -14Q11 -16 8 -14L6 -11L2 -15L-3 -13Z',navy,navy,1.4)
      path('M-2 -17Q2 -22 8 -20L13 -18Q13 -14 7 -12Q1 -11 -2 -17Z','#FFF6DD')
      path('M-3 -21Q1 -28 10 -24L13 -21Q7 -24 4 -22Z',back)
      line('M0 -23Q3 -25 8 -24',light,1.2)
      // Верхняя половина неподвижна, подвижная нижняя соединена с уголком рта.
      const jaw=-16.6+3.1*gape
      movingPath('M12 -19Q17 -20 20 -17L18 '+jaw+'Q14 '+(jaw+1.6)+' 12 -15Z','#A74436',navy,1.33)
      movingPath('M12 -17.5L19 '+jaw+'Q15 '+(jaw+1.7)+' 12 -15Z','#F5952E',navy,.75)
      path('M12 -19.3Q16 -21 20 -17.5L12 -16.9Z','#FFCD60',navy,1.08)
      if(!fly && (time+b.phase)%3.23<.095)line('M5 -17Q8 -14 11 -18',navy,1.7);else {circle(7.7,-18,3.55,navy);circle(7.9,-17.4,2.2,'#553545');circle(8,-18,1.97,'#090819');circle(8.8,-19.2,1.18,'#FFFFFF')}
      line('M14 -18.5L16.3 -18.3','#FFF0AB',.63)
      rainBead(g,4,-24.3,1.55,time+b.phase,-4.7,2.4)
        g.restore()
      }
      rainBead(g,8.5,-10.1,1.35,time+b.phase+.58,-2.1,3.8)
      if(fly)at(blue?-3:-5,-11,wing,.9,.95,-.2+.65*stroke)
      else at(blue?2:1,blue?-1:0,()=>{
       path('M0 -10Q0 -17 -8 -15Q-12 -14 -16 -8Q-4 -4 0 -10Z',grad(0,-15,0,-5,back,plum),navy,1.45)
       line('M-10 -12Q-8 -9 -5 -9','#FFEDCF',1.8);line('M-13 -9L-10 -8M-10 -7.5L-8 -7.4',light,1)
       line('M-9 -13.6Q-5 -15 -3 -13',light,1.2)
       rainBead(g,-7,-13.1,1.48,time+b.phase+1.17,-4,3.8)
      },1,1,.1*flick+.075*gape)
   },k,Math.abs(k),rot)
 }
 // Птица после взлёта живёт в координатах мира независимо от удаления пня.
 if(life.air){
   for(let j=flying.length-1;j>=0;j--){
     const b=flying[j],{x,y,rot}=birdPath(b)
     bird(x,y,b.dir*b.size,rot,b,true)
   }
   return
 }
 // Те же огоньки у ствола, за птицами. У каждого своя короткая дуга.
 const drift=datePalmMotion.matches?0:1
 // У всех огоньков один профиль света. В кадре меняются только размер и положение.
 fireflyHalo??=makeSprite(20,20,4,brush=>{
    const f=brush.createRadialGradient(10,10,0,10,10,10)
    f.addColorStop(0,'#FDD358');f.addColorStop(.33,'#FDD3588D')
    f.addColorStop(.66,'#FDD35824');f.addColorStop(1,'#FDD35800')
    brush.globalAlpha=.46;brush.fillStyle=f;brush.fillRect(0,0,20,20)
 })
 for(let j=0;j<18;j++){
    const phase=j*2.39+time*(.8+.11*(j%5))
    const x=(j%3?-1:1)*(37+R()*31)+3.6*S(phase)*drift
    const y=(j%2?y2+R()*143:y1-6-R()*97)+3*C(phase*1.38)*drift
    const a=(R()*.9+.48)*(.77+.23*S(time*3+j)),r=a*10
    g.drawImage(fireflyHalo,c+x-r,y-r,2*r,2*r)
    circle(c+x,y,a,'#FFF5B4')
 }
 if(life.birds)for(const b of life.birds){
   const side=b.side,x=side*(b.perch?56:16)
   const y=birdY(b,y1,y2,variant)
   if(b.gone)continue
   {
      const look=b.perch?side:-side
      bird(c+x,y,look*b.size,look*(.045*S(time*3+b.phase)-.15*Math.pow(Math.max(0,C(time*4+b.phase)),8)),b,false)
   }
 }
 if(life.spider){
   const {spider,upper,side,phase}=life,t=time+phase
   const base=upper?y1-82:y2+70
   let sx=side*(10+7*S(t*1.6)),sy=base+24*S(t*1.8),tilt=-.32*C(t*1.8)
   if(spider===1){
     const y=base-25
     const drift=datePalmMotion.matches?0:1
     const unroll=Math.pow(Math.max(0,S(t*1.46)),3)
     sx=side*57+drift*(4.8+3*unroll)*S(t*2.7);sy=y+40+drift*(15*S(t*1.7)+10*unroll)
     line('M'+(c+side*57)+' '+(y+3)+'L'+(c+sx)+' '+sy,'#DEF6FF9A',.8)
     tilt=-.14*drift*S(t*2.7)
   }else if(spider===2){
     const ox=side*5
     at(c+ox,base,()=>{
       const silk='#DEF6FF90'
       for(let j=0;j<9;j++)at(0,0,()=>{
          line('M0 0L29 0',silk,.72)
          for(let r=8;r<=24;r+=8)line('M'+r+' 0Q'+.78*r+' '+.29*r+' '+C(TAU/9)*r+' '+S(TAU/9)*r,silk,.68)
          if(j%3===0)circle(24,0,.9,'#C6FBFF')
       },1,1,j*TAU/9)
     },1,1.22,.13*side)
     const climb=datePalmMotion.matches?0:1
     sx=ox+climb*(4*S(t)+6*S(t*.85));sy=base+climb*(7*C(t*1.4)+4*C(t*2.2));tilt=.3*climb*S(t*1.3)
   }
   const holding=routeFauna.holding(life),shock=life.shock||0
   const delight=holding&&life.catchAge>7
   const happy=delight || (!life.action&&!shock&&S(t*2.7)>.76)
   if(life.action){
     sx=side*((life.flank?39:23)+3*S(t*2.6)+shock*4)
     sy=(upper?y1:y2)+(upper?-1:1)*((life.flank?47:22)+9*shock+S(t*4)*2+1.6*holding*S(frame*1.6))
     tilt=(upper?.14:-.1)*C(t*3)-shock*.3-side*(life.flank?.26:.03)
     routeFauna.silk(g,life,c+sx,sy,c,y1,y2,cutAngle(true,variant),cutAngle(false,variant))
   }
   const dx=owl.x-life.cx-sx,dy=owl.y-sy,dist=Math.max(24,Math.hypot(dx,dy))
   at(c+sx,sy,()=>{
        const legs='#100D25'
        oval(1,3,14,12,'#1B092B61')
        for(let side of [-1,1])at(0,0,()=>{
          let pair=0
          for(let d of ['M4 -5Q7 -14 13 -15','M5 -3Q14 -11 16 -6','M6 0Q15 -2 17 5']){
            const beat=datePalmMotion.matches?.04:holding?.29:spider===3?.2:.13
            g.save();g.rotate((shock?-.25:0)+beat*S(t*(holding?13:8)+side+(pair++)*2.1));line(d,'#F2A57C6B',3.3);line(d,legs,2.3);g.restore()
          }
          // Передняя пара выходит из-под туловища. Голова перекрывает начало лапок.
          const ax=shock?17.1:11.2,ay=shock?1.5:12.4
          const arm=holding?'M5 2C11 2 12.4 5 9.6 8.5':
             shock?'M5 3Q13 11 '+ax+' '+ay:'M5 2Q13 4 '+ax+' '+ay
          line(arm,'#9D789B',3.3);line(arm,legs,2.52)
          if(!holding)circle(ax,ay,1.77,'#604576',legs,.85)
        },side,1)
        oval(0,-5,7.4,8.5,grad(0,-13,0,3,'#76539C','#352153','#1B1531'),legs,1.6)
        path('M-3 -8L0 -11L3 -8L0 -5Z','#F0976B')
        oval(0,3,8.9,7.7,grad(0,-3,0,10,'#69508A','#231935'),legs,1.5)
        for(let v of [-1,1]){
          if((delight&&S(life.catchAge*.15)>.12) || (!holding&&!shock&&(t%3.4)<.115)){
             at(3.55*v,1.5,()=>line(holding?'M-2.3 1Q0 -3 2.3 1':'M-2 0Q0 2 2 0','#FFFADE',1.45))
          }else{
             circle(3.55*v,1.25,3.01+shock*.5,'#FFF5E3')
             const px=3.55*v+1.23*dx/dist,py=1.25+1.23*dy/dist
             circle(px,py,1.99-shock*.56,legs);circle(px-.53,py-.6,.68,'#FFF')
          }
          oval(6.6*v,4.7,1.34,.83,holding?'#FF7F85':'#C17388')
        }
        if(shock){
           oval(.2,6.6,1.56,1.9,legs,'#FFB890',.79)
        }else if(happy){
           path('M-3 5Q0 6 3 5Q0 11 -3 5Z',legs);oval(0,7.1,1.52,.72,'#FF8D89')
        }else line('M-1.6 6Q0 7.7 1.6 6','#FFA58A',.9)
        // Кончики лапок движутся навстречу друг другу перед щёчками.
        if(holding)for(const v of [-1,1])at(0,0,()=>{
          const rub=S(life.catchAge*.39)*v
          const x=1.83+.24*rub,y=9.95+1.04*rub
          const hand='M9.6 8.5Q7.3 12.1 '+x+' '+y
          line(hand,'#917092',3.24);line(hand,legs,2.52)
          circle(x,y,1.93,'#705086',legs,.85)
          circle(x-.47*v,y-.54,.56,'#AA86BF')
        },v,1)
   },life.action?1.22:.94,life.action?1.22:.94,tilt)
 }
}


function temple(){
 const tone='#0A182B', edge='#9CE6C1'
 function leaf(x,y,k,a,col='#3CC483',d=1){
    at(x,y,()=>{
      const f=grad(0,0,0,21,col,'#13755A','#063647')
      path('M0 0Q-10 7 -6 15L-3 13L-5 17Q-1 20 1 25Q9 13 5 8L2 7L5 6Q4 2 0 0',f,tone,1)
      path('M0 0Q4 13 1 25Q-1 14 0 0','#9ABC5C94')
      line('M-1 0Q-8 7 -6 14',col,1)
    },k*d,k,a)
 }
 function orchid(x,y,k,rot){
   at(x,y,()=>{
     for(let j=0;j<5;j++)at(0,0,()=>{
       path('M0 1Q-6 -4 -2 -10L0 -9L2 -11Q8 -6 0 1Z',grad(0,0,0,-10,'#FC8A3B','#E3315F','#FF92BF'),'#3A152B',.9)
     },1,1,j*TAU/5)
     circle(0,0,3,'#FFB139','#A63528',1);circle(.52,-1,1.5,'#FFF1A9')
   },k,k,rot)
 }
 function vine(d,w){
    line(d,tone,w+2.6);line(d,'#13483E',w)
    at(1,0,()=>line(d,'#42975E',w*.32))
 }
 function block(x,y,w,h,tier=0){
   at(x,y,()=>{
    const d='M0 4L4 0H'+(w-6)+'L'+w+' 5V'+(h-5)+'L'+(w-6)+' '+h+'H5L0 '+(h-4)+'Z'
    path(d,grad(0,0,w,0,'#1B3145','#335B5F','#396569','#5D897F','#698e79'),tone,1.8)
    cut(d,()=>{
       poly([0,5,6,0,w-3,0,w-7,4,8,7,5,h-3,0,h],'#0E223945')
       poly([w-13,5,w-2,0,w,h,w-10,h,w-15,h-12],'#BCEB9D29')
       poly([1,h-8,w-12,h-5,w,h-8,w,h,0,h],'#0B202A80')
       line('M'+(w-3)+' 4L'+(w-3)+' '+(h-5),grad(0,3,0,h-4,'#BAFFC800','#BAFFC846','#BAFFC800'),1.1)
       if(tier===1){
        for(let l=0;l<4;l++){
          line('M'+(12+l*15)+' 7v'+(h-17),'#1D373D7F',4)
          line('M'+(14+l*15)+' 8v'+(h-17),'#95BF9540',1.2)
        }
        line('M16 0L21 8L17 16L26 27L23 34M17 16L10 17','#152B38',1.3)
       }
       if(tier===2)for(let l=0;l<5;l++)at(15+l*16,h/2,()=>{
         path('M0 -6L7 0L0 6L-7 0Z','#193642','#829E77',1)
         path('M0 -3L3 0L0 3L-3 0Z','#C39C57')
       })
       flecks(0,0,w,h,Math.ceil(h*.8),'#10203380','#D7F7AA70',.94)
    })
   })
 }
 function plumes(x,y,n,k,ang,spread){
    for(let j=0;j<n;j++){
      const a=ang-spread*.5+spread*j/(n-1)
      leaf(x,y,k*(.61+R()*.59),a,['#8DC347','#51D786','#188967','#92D26A'][j%4])
    }
 }
 if(!live){
 at(c,y1,()=>{
    g.fillStyle='#213B40';g.fillRect(-32,-350,64,204)
    for(let y=-350;y<-148;y+=54)block(-34,y,68,56,1)
    block(-41,-148,82,19,0)
    block(-47,-130,94,23,2)
    block(-42,-107,84,17,0)
    block(-36,-91,72,16)
    if(idx===7){
      block(-41,-77,82,17,0);block(-46,-60,92,24,2);block(-48,-35,96,20);block(-45,-16,90,15)
      plumes(29,-35,7,.94,.18,2.38)
      plumes(-35,-67,6,1.12,.28,2.36)
      plumes(-26,-23,6,.83,.33,1.57)
      orchid(-37,-28,.71,-.1);orchid(-28,-25,.51,.51)
      return
    }
    block(-36,-76,72,56,1);block(-45,-20,90,19,2)
    // Непрерывная плеть обвивает ствол и уходит за правую грань.
    vine('M-9 -338C37 -285 45 -246 -4 -215S-48 -165 -11 -143C35 -117 49 -82 24 -14',5.1)
    vine('M-42 -23C-53 -73 -20 -86 -37 -124Q-43 -143 -25 -145C7 -147 46 -141 40 -116Q34 -97 35 -83C38 -42 -11 -22 -23 -51Q-35 -82 -10 -105Q15 -129 33 -138',4.1)
    vine('M-42 -97C-26 -97 -14 -111 -18 -130S-47 -166 -33 -198Q-12 -241 -20 -277T-9 -340',3.3)
    vine('M-27 -116C-16 -84 17 -71 3 -32Q-1 -15 -10 -6',3.2)
    for(const [x,y,a] of [[-32,-193,.55],[33,-138,-.7],[39,-119,.7],[-42,-97,-.5],[-10,-6,.3],[24,-14,-.6],[-42,-23,.4],[22,-233,.6]]){
       leaf(x,y-3,.65,a);leaf(x,y-2,.49,a-1.6)
    }
    for(const [x,y,a] of [[-39,-67,.9],[-36,-49,-.5],[-40,-24,.66],[6,-46,-.71],[2,-25,.89],[0,-19,-.45],[-7,-9,.8],[26,-20,.12],[34,-64,.74],[-24,-56,-.52]])leaf(x,y,.44+R()*.22,a)
    plumes(-35,-114,7,1.2,.23,2.8)
    plumes(29,-101,6,1.16,-.16,2.13)
    plumes(-15,-83,5,.8,.41,2.53)
    orchid(-36,-110,.83,-.2);orchid(-26,-99,.57,.45)
 })
 at(c,y2,()=>{
   g.fillStyle='#213B40';g.fillRect(-34,84,68,326)
   for(let y=83;y<410;y+=62)block(-36,y,72,64,1)
   block(-41,72,82,15)
   block(-47,51,94,24,2)
   block(-43,8,86,46)
   block(-46,2,92,15)
   if(idx===7){
     rect(-34,15,68,35,3,'#254750',tone,1.63)
     for(let v=-1;v<=1;v+=2)at(0,0,()=>{
       const d='M28 42H16V23H29V32H23'
       line(d,'#0F2639',7);line(d,'#A7A572',4);line('M16 23H29','#D8D493',1.32)
     },v,1)
     path('M-14 32L0 16L14 32L0 51Z','#CFAC5A',tone,1.7)
     path('M-9 32L0 21L9 32L0 45Z',grad(0,20,0,45,'#A7EAB0','#2DB7A5','#105461'),tone,1.34)
     plumes(33,63,7,1.16,-.6,2.64)
     plumes(-30,107,6,.95,1.2,2.43)
     plumes(31,165,5,1.38,1.94,1.82)
     orchid(33,61,.81,.41);orchid(40,70,.49,.01)
     path('M-43 5L-40 2.7H40L45 6L20 5.2L-15 6Z',across('#7FA69822','#CFE6AE9C','#F2F9BE62'))
     return
   }
   path('M-31 13H31L34 34L22 53L8 62H-8L-26 52L-36 35Z',across('#17414C','#3B7472','#6F9780'),tone,2.2)
   for(let side of [-1,1])at(0,0,()=>{
      path('M2 32L5 14L32 10L32 28L27 43L20 49H9L3 42Z','#122E37','#AE9C5C',2)
      path('M3 32L9 16L30 15L14 20Z','#EDBA54')
      circle(16,33,9,'#061D27','#52796A',1.3)
      glow(16,33,15,15,'#58FFE3',.48)
      circle(16,33,5.4,'#47DCCA');
      line('M9 49L16 54L26 47','#A2B57F',1.6)
   },side,1)
   path('M-7 34L0 29L7 34L0 47Z','#FFC465','#362B26',1.65)
   path('M0 30L6 34L0 46Z','#A85928')
   path('M-43 5L-40 2.7H40L45 6L20 5.2L-15 6Z',across('#7FA69822','#CFE6AE9C','#F2F9BE62'))
   vine('M-41 11C-66 89 -4 131 42 86Q51 72 40 56',5)
   vine('M29 70Q55 95 39 139T32 222Q29 233 20 231',5)
   leaf(21,230,.58,.55)
   vine('M-26 99Q-53 169 -27 213T-23 316',5)
   for(let j=0;j<8;j++){
    const x=j*10-38,y=108-(x*x*.015)
    leaf(x,y,.54+R()*.4,(j%2?1:-1)*.84)
   }
   for(let j=1;j<6;j++)leaf(39+R()*3,112+j*15,.57+R()*.32,(j%2?.9:-.81))
   plumes(-40,62,6,1.18,1.1,2.3);plumes(32,84,6,1,-1.7,2.5)
   plumes(-30,168,6,1.09,2.6,2.1)
   orchid(-37,66,.89,.34);orchid(-47,77,.61,.8);orchid(38,88,.78,-.1)
   line('M-46 57L-46 67M-35 88V100M-35 130V147','#74EDE7CD',1.7)
 })
 return
 }
 // Свечение выходит за пределы кешированной колонны.
 const breeze=.14*S(time*1.9)+.055*S(time*4.1)
 if(idx!==7){
   glow(c+34,y1-87,38,48,'#B3F568',.13)
   glow(c-41,y2+86,60,98,'#56FDEB',.21+.035*S(time*2))
   glow(c+38,y2+30,51,86,'#EFD787',.13)
   const dx=(life.menu?width*.36:owl.x)-life.cx,dy=(life.menu?height*.4:owl.y)-y2-33
   const gaze=2.24/Math.hypot(dx,dy,58)
   for(const side of [-1,1]){
     const x=c+side*16+dx*gaze,y=y2+33+dy*gaze
     circle(x,y,2.7,'#123340');circle(x+1.1,y-1.1,1.08,'#EBFFF3')
   }
   leaf(c-39,y1-34,.65,-.81+breeze)
   leaf(c+30,y1-34,.62,-.67-breeze)
   leaf(c+40,y2+112,.75,-.91+breeze)
 }else{
   leaf(c-33,y1-65,.91,1.04+breeze)
   leaf(c+35,y2+66,.75,-.8+breeze)
 }
 if(friends)at(c,y1,()=>{
   const reach=life.reach||life.action, grumpy=life.grumpy&&life.action
   const reduced=datePalmMotion.matches
   // Свободная рука приветствует сову. При замахе и выпуске все точки берём из физики.
   const scene=reduced&&!life.action?0:time
   const {swing,x,y,hx:handX,hy:handY,angle,size,ox,oy}=routeFauna.monkeyPose(life,scene)
   const wave=!life.action&&reach&&!reduced ? Math.max(0,S(scene*3+life.phase))**2:0
   const flap=S(scene*16+life.phase)
   const hx=handX+wave*(3+3*flap),hy=handY-wave*(24+2*flap)
   const wind=life.wind||0, win=(life.success||0)>.12, missed=(life.miss||0)>.1
   const glance=Math.max(-1,Math.min(1,((owl.x-life.cx)*life.side-x)/64))
   // Обе кисти привязаны к концам лиан в одной системе координат.
   const grab=life.grab,u=grab?.reach||0,hold=y-36
   // Обе ветви выходят из одной петли на карнизе. За кистью плеть свисает свободно.
   function hangingVine(side){
     const px=x+side*20,root=grab?47:side<0?-54:-31
     const tail=side*(7+2*C(scene*3+life.phase))-swing*4
     vine('M'+(grab?19:-16)+' -126Q'+(root-4)+' -142 '+root+' -113Q'+(px-2*side)+' -87 '+px+' '+hold,4)
     vine('M'+px+' '+hold+'q0 11 '+tail+' 19q'+(side*4)+' 6 0 11',2.45)
     leaf(px+tail,hold+19,.41,side*.95)
     leaf(px+tail,hold+29,.38,-side*.54)
     leaf(root,-114,.65,-.95);leaf(root,-114,.48,.72)
   }
   hangingVine(1)
   if(!reach)hangingVine(-1)
   const anchor=grab?19:-16;leaf(anchor,-127,.7,1.3);leaf(anchor,-127,.56,-1.2)
   at(x,y,()=>{
     const edge='#1A1021',fur=grumpy?'#723A40':'#A05335',skin='#FFBF78'
     function limb(d,w=5){line(d,edge,w+3);line(d,fur,w);g.save();g.translate(-.5,-1);line(d,'#E999554D',w*.42);g.restore()}
     // Кисть огибает предмет. Большой палец и ладонь имеют один общий силуэт.
     function grip(mirror=1,scale=1){
       at(0,0,()=>{
         const palm=grad(-1,-4,1,5,'#FFE3A5','#FFBE74','#DD743F')
         path('M-4.7 -.5C-5 -2 -3.4 -3.2 -.1 -3.1Q1.1 -3.1 1.5 -2.35C3 -4.5 5.55 -3.5 4.95 -.7Q4.55 2.45 2 3.75C-.2 4.85 -3.6 3.8 -3.9 2Q-5.2 1.15 -4.7 -.5Z',palm,edge,1.3)
         line('M-3.91 -.55Q-2.85 -1.22 -.8 -1.08M-3.32 1.65Q-2.55 .98 -.93 1.15','#AD5834',.71)
         path('M1.65 -2.28C.4 -2.04 -.42 -.58 .42 .41Q1.3 1.49 2.88 .31Q3.8 -.39 4.21 -1.9Q3.84 -4.25 1.65 -2.28Z','#FFDB95')
         line('M1.55 -2.43C-.02 -2.04 -.59 -.42 .35 .59Q1.39 1.62 2.82 .36','#91442E',.8)
       },mirror*scale,scale,-.11*mirror)
     }
     // Камень лежит на ладони. Пальцы видны только по бокам и под нижним ребром.
     function cupStone(){
       const palm=grad(-2,-3,1,6,'#FFE9B5','#FFBE76','#DB713F')
       path('M4.6 -2.1Q7 .2 4.7 2.8C2.8 6 -2.1 6.3 -5 4Q-8.3 2.1 -8 -2.3Q-7.5 -4.5 -5.7 -3.2L-3.1 -1.6Q.5 -2.2 4.6 -2.1Z',palm,edge,1.35)
       routeFauna.object(g,ox,oy,true,angle,size)
       path('M-3.6 4.35Q-7.7 3.8 -8.13 -1.15Q-8.23 -3.04 -6.9 -2.9Q-5.8 -2.85 -5.37 -.63Q-4.25 -.92 -3.73 .81L-2.9 1.91Q-1.6 2.05 -.67 3.3',palm,edge,1.06)
       line('M-5.45 -.68L-4.82 1.4M-2.96 1.92L-2.2 2.97','#AE4D2B',.72)
       path('M4.7 2.95Q6.46 1.37 5.85 -2.46Q5.5 -4.12 4.3 -3.35C3.28 -2.64 3.97 -.73 2.21 .34Q.02 1.55 1.15 2.82',palm,edge,1.14)
       line('M4.67 -2.1L4.49 -.97M-7.3 -1.66L-7 -.47','#FFF0C0',.83)
     }
     function hand(x,y){at(x,y,()=>grip(x<0?1:-1,.92))}
     const curl=reduced?0:.18*S(scene*4+life.phase-.74)-.14*wind
     at(5,5,()=>limb(reach?'M1 -1C24 15 42 -12 28 -15C16 -18 16 -2 25 -5':'M0 1C16 14 34 -7 23 -14C12 -21 6 -6 17 -6',3.65),1,1,curl)
     limb('M4 0Q24 -7 20 -36',5.3);hand(20,-36)
     const wetPhase=scene+life.phase
     rainBead(g,20.2,-26,1.12,wetPhase+.87,-1,8.4)
     if(grab){
       // Плечо за боковым контуром туловища. Два звена одной длины,
       // локоть наружу при спуске, почти прямой на выпуске.
       const sx=-9,sy=-1.3,dx=hx-sx,dy=hy-sy
       const dist=Math.hypot(dx,dy),bend=Math.sqrt(Math.max(0,16.3**2-dist*dist*.25))/dist
       const ex=sx+dx*.5-dy*bend,ey=sy+dy*.5+dx*bend
       const a=ex+(sx-ex)*.26,b=ey+(sy-ey)*.26
       const m=ex+(hx-ex)*.26,n=ey+(hy-ey)*.26
       limb('M'+sx+' '+sy+'L'+a+' '+b+'Q'+ex+' '+ey+' '+m+' '+n+'L'+hx+' '+hy,5.55)
       at(hx,hy,()=>{
         if(grab.gripped)grip()
         else{
           const palm=grad(-1,-4,1,6,'#FFE9AD','#FFBB71','#D37949')
           path('M3 -2C2 -3 2 -6 .1 -5.7Q-1.6 -5.25 -.92 -2.6L-5 -4.6Q-7.9 -5.8 -7.3 -3.25L-5 -1.2Q-9 -2.3 -8.2 .18Q-7.8 1.15 -5.15 1.6Q-8.4 2.6 -6.9 4.14Q-6.1 5 -3 3.7Q-4 6.5 -1.4 5.9Q4 4.33 3 -2Z',palm,edge,1.3)
           line('M-5 -1.2L-3.1 -.48M-5.15 1.6L-3.11 1.2M-3 3.7L-1.8 2.55','#B55B36',.68)
         }
       },.93,.93,-.62*u)
     }
     else limb(reach?'M-6 0Q-16 7 '+hx+' '+hy:'M-6 -1Q-24 -9 -20 -36',5.4)
     if(!grab){
     if(!reach)hand(-20,-36)
     else if(life.action&&(!life.done||life.keptBanana)){
       at(hx,hy,()=>{
         glow(0,-3,19,19,grumpy?'#FF684D':'#CAFF6B',.58+(reduced?0:.21*S(time*9)))
         if(grumpy)cupStone()
         else{routeFauna.object(g,ox,oy,false,angle,size);grip()}
       })
     }else at(hx,hy,()=>{
       path('M3.3 -2C2 -3 2 -6 .1 -5.7Q-1.6 -5.25 -.92 -2.6L-5 -4.6Q-7.9 -5.8 -7.3 -3.25L-5 -1.2Q-9 -2.3 -8.2 .18Q-7.8 1.15 -5.15 1.6Q-8.4 2.6 -6.9 4.14Q-6.1 5 -3 3.7Q-4 6.5 -1.4 5.9Q4 4.33 3.3 -2Z',skin,edge,1.3)
       line('M-.92 -2.6Q.45 -1.35 .12 .45M-5 -1.2L-3.1 -.48M-5.15 1.6L-3.11 1.2M-3 3.7L-1.8 2.55','#B55B36',.68)
     },.89,.89,(life.follow||0)*.62+wave*(.62+flap*.39))
     }
     const kick=2*swing+3*(life.follow||0)+(reduced?0:1.55*C(scene*5.3+life.phase))
     limb('M-5 5Q-13 9 -9 '+(15+kick))
     limb('M5 5Q14 8 9 '+(14-kick))
     for(let [a,b] of [[-10,15+kick],[8,14-kick]])at(a,b,()=>{oval(0,0,4.6,2.9,skin,edge,1.35);line('M-2 -2v1.4M0 -2v1.1','#AD573D',.82)},1,1,-.17)
     rainBead(g,-10,14.4+kick,1.14,wetPhase+1.29,.35,1.3)
     oval(0,0,10.4,11.3,grad(0,-6,0,10,'#683039',fur),edge,1.8)
     oval(-2,2,6.1,7.3,grad(0,-3,0,8,'#C07243','#FFCB83'))
     rainBead(g,-.7,.1,1.52,wetPhase-.22,-1.7,7.1)
     at(reach?-5:-2,-15,()=>{
       for(let v of [-13,13]){circle(v,0,6.2,fur,edge,1.6);circle(v,0,4,'#F9B374');oval(v,.6,2.2,2.6,'#C66646')}
       path('M-14 0Q-15 -11 -5 -13L-8 -17Q-4 -17 0 -14L-1 -18Q4 -17 6 -13Q15 -11 14 1Q13 13 0 13Q-13 13 -14 0Z',grad(0,-15,0,12,'#E38D4C','#984631','#602839'),edge,1.85)
       path('M-11 0C-13 -8 -6 -11 -1 -6C4 -11 11 -8 10 -1Q10 1 8 3Q10 11 -2 11Q-14 10 -11 3Z',grad(0,-8,0,11,'#FFCB83','#FFE4AC','#F9AC69'))
       for(let v of [-6.4,3.8]){
         if(win || (!wind && !reduced && (scene+life.phase)%3.8<.11)){line('M'+(v-2.6)+' 0q2.6 '+(win?-4:3)+' 5.2 0',edge,1.5);continue}
         oval(v,0,3.15,3.8,'#FFF9E6')
         const gaze=(glance*(1-u)-u)*.92
         oval(v+gaze,.66+.53*u,missed?1.57:2.26,missed?2.12:2.84,edge);circle(v+gaze-.7,-.41+.53*u,.91,'#FFF')
         if(grumpy&&!missed)line(v<0?'M-10 -6L-3 -3':'M1 -3L7 -6',edge,2+wind*.65)
         else line('M'+(v-2.4)+' -4.3q1.6 -1.7 3.8 -1.1','#783121',1.12)
       }
       line('M-10 -9Q-8 -12 -5 -12M-4 -14L-2 -13M5 -12Q10 -10 11 -7','#FFC079',.95)
       for(let v of [-9,6.6])oval(v,3.6,1.8,.91,'#F38E68A8')
       oval(-1.9,3.2,1.65,1,edge)
       if(missed || life.follow>.56)oval(-1.6,7,2.1,2.4,edge)
       else if(grumpy&&!win)line('M-6 8Q-2 4 3 7',edge,1.6)
       else path('M-6 5Q-2 7 3 4Q1 10 -4 8Z',edge)
       if((!grumpy||win)&&!missed&&!(life.follow>.56))oval(-1.55,7.47,1.9,.8,'#FB8271')
       // Капля с пряди уходит к уху, не задевая брови и глаза.
       rainBead(g,-4,-12.1,1.42,wetPhase,-5,3.6)
       rainBead(g,14.6,-3.7,1.16,wetPhase+.55,1.3,4.2)
     },1,1,(reach?-.28:-.13)-.15*u+swing*.08+wind*.18-(life.follow||0)*.24+(win&&!reduced?.1*S(time*19):0)+.16*wave)
   })
 },life.side,1)
 for(let j=0;j<13;j++){
  const phase=j*2.37+time*(.8+.11*(j%5))
  const x=c+(j%2===0?-1:1)*(41+R()*25)+6*C(phase)
  const y=(j%3===0?y1-R()*99:y2+R()*148)+9*S(phase*1.23)
  const a=(.5+R()*.7)*(.68+.32*S(phase*2.6))
  if(friends&&(x-c)*life.side<0&&y<=y1)continue
  glow(x,y,10*a,10*a,'#CCFC67',.47);circle(x,y,a,'#E1FF94')
 }
}


// Змея остаётся на колонне. Разворот головы следует за совой, в полёте нет зоны удара.
function serpent() {
 const {snake,upper,side,phase,scale,cx}=life
 const t=time+phase, edge=upper?y1:y2, d=upper?-1:1, k=snake===2
 const dx=(owl.x-cx)*side, near=Math.max(0,1-Math.abs(owl.x-cx)/156)
 const shy=snake===3?near*near:0
 const hx=43+4*S(phase)+5*S(t*1.77)+near*(snake===1?6:3)-shy*18
 const hy=d*(37+4*S(t*2.35)+shy*23-(life.lit?16:0))
 const hide='#29152C', shade=k?'#482043':snake===3?'#293050':'#11343C'
 const skin=k?'#CC6241':snake===3?'#5387B4':'#249978',sun=k?'#FFBE52':snake===3?'#83DCEE':'#91E093'
 const gold='#FFD778'
 const blink=(t%3.1)<.124
 const face=Math.max(-1,Math.min(1,(dx-hx)/80))
 const tilt=Math.max(-.23,Math.min(.23,(owl.y-edge-hy)*.0014))+S(3*t)*.07
 at(c,edge,()=>{
    // Дальний край витка скрыт за стволом. Ширина ствола разная сверху и снизу.
    const r=upper?38:33, base=(upper?90:78)+3*S(phase)
    at(0,0,()=>{
       const neck=hy*d
       const body=new Path2D()
       body.moveTo(-r+9,base-3)
       body.bezierCurveTo(-r-11,base-3,-r-11,base+8,-r+1,base+10)
       body.bezierCurveTo(-14,base+13,r-4,base+7,r+5,base-4)
       // При испуге голова опускается к витку. Укорачиваем изгиб вместе с шеей.
       const bend=Math.min(1,Math.max(.18,(base-neck-5)/27))
       body.bezierCurveTo(r+14,base-15,hx+8*bend,neck+13*bend,hx,neck)
       g.beginPath()
       // Вырез закрывает только дальнюю половину петли у левой кромки.
       g.moveTo(-88,-8);g.lineTo(-r,-8);g.lineTo(-r,base+3)
       g.lineTo(-r+17,base+3);g.lineTo(-r+17,-8)
       g.lineTo(86,-8);g.lineTo(86,160);g.lineTo(-88,160);g.closePath();g.clip()
       g.save()
       g.translate(0,3*d);g.strokeStyle='#1C0E2175';g.lineWidth=11;g.stroke(body)
       g.restore()
       const draw=(color,width)=>{g.strokeStyle=color;g.lineWidth=width;g.stroke(body)}
       draw(hide,11.4);draw(shade,9)
       g.translate(0,-d*1.1);draw(skin,6.6)
       g.lineCap='butt';g.setLineDash([3.2,9]);draw(gold,6.6);g.setLineDash([])
       g.translate(0,-d*2);draw('#FFEFAD7A',1.45)
    },1,d)
    at(hx,hy,()=>{
       const hood=snake===1?1+near*.27+(life.lit?.4:0):.72+near*.13
       at(0,4,()=>{
          path('M-7 -8Q-23 -2 -12 10Q-6 15 -2 20L5 20Q8 14 13 10Q22 -2 8 -8Z',grad(-15,0,15,0,shade,skin,sun,skin,shade),hide,1.8)
          for(const s of [-1,1])at(0,0,()=>{
             line('M13 -1Q14 5 7 11',gold,1.4);oval(10,4,2.4,3.8,shade,gold,.9,.42)
          },s,1)
          path('M-6 3Q-7 11 -2 19L4 19Q7 9 6 3Z',grad(0,3,0,19,'#B86D3A','#FFDF8B','#D4964D'),shade,1)
          line('M-4 10Q0 11 5 10M-3 14Q0 15 4 14','#9E5E3E',1)
       },hood,upper?.54:.95)
       const flick=Math.max(0,S(t*4.4))*Math.max(0,C(t*1.27))
       path('M-13 2C-17 -12 -3 -17 7 -12Q15 -9 14 1Q15 9 4 10Q-9 10 -13 2Z',grad(-3,-13,1,7,sun,skin,shade),hide,1.85)
       path('M-10 3Q0 0 11 2Q15 3 11 7Q5 11 -3 8Q-8 7 -10 3Z','#FFE5A0',hide,1.13)
       path('M-2 -10L1 -13L4 -10L1 -7Z',gold,shade,.7)
       for(let v of [-5.7,7.6]){
          if(life.lit){glow(v,-2.4,12,12,'#FFB531',.94);oval(v,-2.4,4,4.4,'#FFF688',hide,1);oval(v,-2.4,1,3,'#FF5432');continue}
          if(blink){line('M'+(v-3)+' -2q3 3 6 0',hide,1.6);continue}
          oval(v,-2.4,3.94,4.42,'#FFE591',hide,1.32)
          oval(v+face*1.18,-2.4+tilt*4,1.79,3.34,'#1A1021')
          circle(v+face*1.18-.6,-3.9+tilt*4,.88,'#FFF')
       }
       circle(.3,3.5,.69,hide);circle(4,3.45,.69,hide)
       line('M-3 6Q3 8 9 5',hide,1.05)
       if(flick>.025)at(5,6.45,()=>{
          const fy=8+2*S(t*29)
          const tongue='M0 0Q3 8 12 '+fy+'l4 -3M12 '+fy+'l4 2'
          line(tongue,hide,2.4);line(tongue,'#FF7284',1.35)
       },flick,flick)
       line('M-5 5Q0 8 7 6',hide,1)
    },scale*.81,scale*.81,tilt)
 },side,1)
}
function sandGate(){
 const low='#301736',rim='#FFE5A1',shadow='#391A3C'
 const gold=across('#894433','#CA6729','#EE9E39','#FFD37A','#A65125','#FFC95D','#FFF9BA')
 const blue=across('#14243E','#28556A','#1B3951','#3E8D97')
 const rock=across('#43243F','#6D3544','#93494A','#BC6F51','#D88F58','#8D4942')
 function trim(x,y,w,h){
    rect(x,y,w,h,1.3,gold,low,1.66)
    line('M'+(x+2)+' '+(y+1.6)+'h'+(w-5),'#FFF1A4B3',1)
 }
 function etched(d,col,w=1.6){
    at(0,.8,()=>line(d,'#FDD17D70',w+1))
    line(d,low,w+1.25);line(d,col,w)
 }
 function sun(x,y,r){
   circle(x,y,r+2,'#241831','#FEBC4B',1.45)
   circle(x,y,r,grad(x-r,y-r,x+r,y+r,'#FFFDA7','#FFAD33','#B54C27'),low,1.12)
   glow(x,y,r*2.7,r*2.7,'#FFA335',.38)
 }

 function limestone(x,y,w,h,top=true){
   const d='M'+(x+3)+' '+y+'h'+(w-7)+'l4 4v'+(h-8)+'l-5 4h-'+(w-12)+'l-7 -5v-'+(h-9)+'Z'
   path(d,across('#693040','#A35643','#BF6546','#944143','#CE7647','#F29F57'),ink,2.1)
   cut(d,()=>{
     poly([x,y,x+w,y,x+w-6,y+4,x+4,y+4],top?'#FFD288':'#8B503F')
     box(x,y+h-4,w,4,top?'#4D2138AA':'#642B38B3')
     flecks(x,y,w,h,w*.66,'#42173870','#FFCD7E80')
     line('M'+(x+w-1)+' '+(y+3)+'v'+(h-7),'#FACA87',1.45)
     line('M'+(x+18)+' '+y+'l-3 5l3 2l-6 6','#582734AF',1.35)
   })
 }
 function wingedDisk(){
    for(let s of [-1,1])at(0,0,()=>{
       const d='M6 -2Q25 -2 39 -14L38 -2L29 8L10 12Z'
       path(d,blue,low,2)
       for(let j=0;j<6;j++)at(9+j*4.5,2-j*j*.34,()=>{
          path('M-3 -1H2L4 6L2 11L-2 8Z',grad(0,0,0,11,'#DE8C3B','#4ECECA','#25618A'),low,1.08)
       })
       path('M6 -6Q24 -7 40 -16L39 -10Q23 0 7 0Z',gold,low,1.4)
       line('M10 -4Q25 -6 38 -13','#FFE292',1)
    },s,1)
    sun(0,-2,9)
    path('M0 4Q-7 0 -6 -3Q-6 -9 0 -10Q6 -9 6 -3Q7 0 0 4Z','#235062',low,1.1)
    path('M-4 -5H4M0 -4V2',null,'#51DFD8',1.37)
 }
 function lotus(){
    limestone(-36,53,72,13)
    trim(-37,52,74,6)
    path('M-33 53Q-35 33 -46 18H46Q34 33 33 53Z',blue,ink,2)
    for(let s of [-1,1])at(0,0,()=>{
       for(let j=2;j>=0;j--)at(j*10,50,()=>{
          path('M0 2Q-8 -11 1 -31Q19 -21 9 -5L6 2Z',grad(0,0,5,-30,'#AA4D2B','#EE8B39','#FFE688'),low,1.2)
          path('M3 0L2 -24Q11 -15 5 -4Z',grad(0,0,0,-23,'#0C3A6C','#2EA8A0','#99E3C9'))
       },1,1,.17+j*.165)
    },s,1)
    path('M0 52Q-17 39 0 17Q17 39 0 52Z',gold,low,1.7)
    path('M0 48Q-10 38 0 23Q10 38 0 48Z',grad(0,20,0,45,'#A9FDF1','#36BBB4','#175775'),low,1.1)
    line('M0 25V41','#ABF6C8',1.1)
    trim(-44,15,88,7)
    limestone(-48,1,96,16)
    star(41,3,3.8,'#FFE9A8')
 }

 function reed(){
    limestone(-36,54,72,12)
    trim(-37,52,74,6)
    path('M-34 51Q-29 31 -44 19L-42 12H42L44 19Q28 28 34 51Z',rock,ink,1.9)
    for(let i=-3;i<=3;i++)at(i*8.95,49,()=>{
       path('M-3 0L-5 -19L-7 -26L0 -33L7 -26L5 -19L3 0Z',grad(0,-32,0,-1,'#58D9C3','#1C657E','#142D51'),low,1.15)
       path('M0 -27L3 -22L0 -4L-3 -22Z',gold)
    },1,1,i*.079)
    trim(-41,15,82,6)
    limestone(-46,1,92,16)
    star(41,4,3.3,'#FFEDBA')
 }
 function eye(){
    for(let s of [-1,1])at(0,0,()=>{
       for(let j=0;j<3;j++){
          const x=j*5+20,y=-7
          path('M'+x+' '+y+'l5 8l-5 8l-3 -8Z',gold,low,1.3)
       }
    },s,1)
    path('M-16 -2Q-4 -14 14 -2Q-1 8 -16 -2Z',gold,low,1.5)
    etched('M-15 -8Q-4 -16 16 -8','#F1B352',1.45)

 }
 at(c,y1,()=>{
    path('M-37 -362H37V-42H-37Z',rock,ink,2.4)
    for(let y=-260;y<-90;y+=36){line('M-36 '+y+'h72',shadow,1.7);line('M-34 '+(y+1.7)+'h69','#FFC28387',.9)}
    path('M-25 -248H14V-44H-25Z',blue,low,1.8)
    for(let x of [-21,10])box(x,-251,1.75,209,'#EEC267A9')
    for(let y=-246;y<-62;y+=30)at(-5,y,()=>{
      etched('M-10 -4Q0 -13 10 -4Q0 5 -10 -4M0 0L-5 8M4 -1Q12 11 8 11L4 10','#E9AE61',1)
      circle(0,-5,2.75,'#EBBB6D')
    })

   trim(-39,-78,78,6)
   limestone(-42,-72,84,14,false)
   path('M-39 -59H39L45 -23L40 -16H-40L-45 -23Z',rock,ink,2.3)
   path('M-36 -55H36L39 -24H-38Z',blue,low,1.5)
   at(0,-37,idx===6?eye:wingedDisk)
   trim(-46,-22,92,7)
   limestone(-48,-16,96,15,false)

   line('M41 -68L40 -60L44 -26M46 -11L46 -7','#FFD99C',1.45)
   star(42,-20,3.2,'#FFEDBA')
 })
 at(c,y2,()=>{
   const base='M-32 60L7 60L30 60L47 332H-48Z'
   path(base,rock,ink,2.2)
   cut(base,()=>{
      path('M7 56L30 47L49 345H12Z',grad(8,0,41,0,'#713845','#AB5643','#E88449'))
      flecks(-48,47,95,238,363,'#3C103577','#F4A16577')
      for(let j=0;j<8;j++){
       const y=70+j*38
       line('M-47 '+y+'l55 5l37 -5',shadow+'91',1.3)
       line('M-47 '+(y+1.35)+'l55 5l37 -5','#F5A96778',.9)
      }
      line('M28 34L42 327','#F7A853B0',2.4)
      line('M-28 64L-40 322M5 69L6 334','#ECA461AA',1.5)
      path('M-23 71L1 74V244H-28Z','#451D39C2','#EAAA608C',1.26)
      at(-11,99,()=>{
        etched('M-9 -5Q-1 -13 9 -5Q0 3 -9 -5M0 -1L-5 6M4 -2Q13 10 5 9','#FFCA6F',1.36)
        circle(0,-5,2.65,'#FFCE6D')
        etched('M-8 17H8M0 24V45M-8 33H8M0 33C-16 21 15 21 0 33M-8 52H8','#EDAE62')
        etched('M-9 68L0 58L9 68ZM-9 74H9M0 79V93M-8 80L-5 86H5L8 80M-4 93H4','#D0804D')
        glow(0,8,25,48,'#FFA736',.19)
      })
      for(let j=0;j<7;j++)at(19+j*.7,86+j*22,()=>{
         path('M-4 3L0 -6L5 4L0 2Z','#653043','#FFB967',.86)
         line('M-4 7L5 6','#FDBC77',1.1)
      })
      box(-55,64,110,310,grad(0,70,0,210,'#21133500','#250F385C','#140D2CB0'))
   })

   if(varV!==1)lotus();else reed()
   glow(34,24,49,46,'#FFB64E',.18)

 })
}


function park(){

 function rivet(x,y,r=1.6){
    circle(x,y,r,'#BB8EC3',ink,1.4);circle(x+.2,y-.5,r*.5,'#F5DFFF')
 } function tower(){
    const metal=across('#17182F','#343456','#55597F','#393B5F','#555F84','#879CC5','#424C75')
    const graphite=across('#1E162F','#423850','#271F3B','#4E4157','#2B233C')
    const red=across('#30234A','#53416C','#775784','#574471','#967CA7')
    function marker(x,y){
      rect(x-4.8,y-7,9.6,13,3,graphite,ink,1.9)
      rect(x-3.1,y-5.3,6.2,9.7,2.4,'#FF548F',ink,1.2)
      glow(x,y,16,19,'#FE4597',.52)
      rect(x-1.6,y-4,2.4,6.6,1.1,'#FFD2EA')
    }
    function chevron(x,y,w,h){
      rect(x,y,w,h,2,'#241D32',ink,1.8)
      cut('M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z',()=>{
        for(let i=-1;i<w/15+1;i++)at(x+i*15,y,()=>{
          path('M0 0H7L-1 13H-8Z',grad(0,0,0,h,'#BCD4EC','#6599CC'))
        })
      })
      line('M'+(x+2)+' '+(y+1)+'h'+(w-4),'#D3FAFF91',.8)
    }
    onSides((top,L)=>{
       if(idx===9){
         // Две зеркальные гидростойки. Шланги уходят за кожух.
         rect(-23,87,46,338,3,graphite,ink,2.4)
         rect(-7.3,103,14.6,57,3,graphite,ink,1.75)
         rect(-4,108,8,50,1,metal,ink,1.34)
         for(let j=166;j<L+20;j+=27){
             rect(-21,j,42,18,3,'#20162C',ink,1.8)
             for(let a=1;a<4;a++)line('M-15 '+(j+a*4.4)+'h30','#433663',2.45)
         }
         for(let s of [-1,1])at(0,0,()=>{
            for(let d of [0,4]){
               const p='M24 96C'+(55-d)+' 123 26 151 43 179Q43 205 31 230'
               line(p,ink,5.4)
               line(p,d?'#693C75':'#536088',2.34)
            }
            rect(12,101,16,130,2,grad(12,0,28,0,'#202342','#595C87','#909EC4','#585985','#39324E'),ink,2.2)
            line('M24 112V190','#c3d6fc',.7)
            rect(8,177,25,244,3,grad(8,0,33,0,'#30204B','#693d78','#4e3166','#30234B'),ink,2.35)
            rect(8,165,25,17,2,graphite,ink,1.86)
            for(let y of [162,173,192,248,255,318]){
              rect(6,y,29,6,1.24,grad(6,0,35,0,'#292047','#665486','#9c9ad0','#684B84','#282145'),ink,1.41)
            }
            rect(26,224,7,9,1.4,metal,ink,1.45)
            rect(13,204,14,34,2,graphite,ink,1.5)
            rivet(20,212,2.14);rivet(20,230,2.14)
         },s,1)
       }else if(idx===10){
          rect(-31,102,62,325,6,graphite,ink,2.1)
          rect(-8,104,16,294,2,metal,ink,2.1)
          for(let x of [-23,23]){
             at(x,0,()=>{
               rect(-12,96,24,280,2,'#19152C',ink,2.23)
               rect(-8,100,16,290,2,grad(-8,0,8,0,'#282640','#7476a1','#a2add7','#6E6793','#332640'))
               for(let j=114;j<L+16;j+=14){
                 const f=grad(-15,0,15,0,'#29223F','#40365C','#726E9D','#849BC0','#514F7A','#342C4E')
                 path('M-15 '+j+'q-2 -2 0 -7L12 '+(j+4)+'q5 3 2 8Z',f,ink,1.55)
                 line('M-11 '+(j-5)+'l18 7','#ccdeff61',1.25)
               }
             })
          }
          for(let y of [108,207,298]){
            rect(-39,y-4,78,13,3,metal,ink,2.2)
            rect(-18,y-3,36,11,1.6,red,ink,1.32)
            for(let x of [-31,-12,12,31])rivet(x,y+3,1.85)
          }
       }else{
       // Стальные направляющие с центральной зубчатой рейкой.
       rect(-27,96,54,340,2,graphite,ink,2.4)
       rect(-7,100,14,330,1,'#171124',ink,1.5)
       for(let v=100;v<L+20;v+=11)rect(-6.5,v,13,5,1.2,metal,'#110D27',1.8)
       for(let x of [-23,23]){
          rect(x-7,84,14,340,2,metal,ink,2.25)
          box(x-4,89,6,340,grad(x-4,0,x+2,0,'#25263F','#515A7D','#8192B5','#3D415F'))
          box(x+3,90,1.5,340,'#adc4e98c')
       }
       for(let y=145;y<L+10;y+=88){
          rect(-12,y-2,24,9,1.8,graphite,ink,1.6)
          rect(-7,y,14,2,1,metal)
          for(let x of [-24,24]){
             rect(x-10,y,20,19,3,red,ink,2.2);rivet(x-5,y+5);rivet(x+5,y+14)
             box(x-8,y+8,17,3,'#41224E')
          }
       }
       }
       for(let side of [-1,1])at(0,0,()=>{
          path('M14 98V42H30L39 64V105L31 115H17Z',graphite,ink,2.4)
          path('M22 84L32 75L32 102L22 111Z','#1C1C33',ink,1.76)
          for(let j=0;j<3;j++)line('M24 '+(91+j*6)+'l6 -6','#B1AEC0',1.55)
          rimBolt(30,67,6)
       },side,1)
       rect(-28,88,56,17,3,metal,ink,2.45)
       rect(-18,91,36,10,1.5,'#120F22',ink,1)
       for(let x of [-10,0,10]){rect(x-3,93,6,6,1.5,top?'#ED70A6':'#92D4FF');glow(x,96,10,10,'#9BDFFF',.34)}
       path('M-42 23H42L43 62L34 71H-34L-43 62Z',red,ink,2.6)
       path('M-38 27H36L28 56L14 64H-26Z',graphite,ink,1.3)
       rect(-30,37,60,27,4,metal,ink,2.2)
       for(let x of [-20,20])rimBolt(x,50,6.3)
       if(idx===9){
           rect(-12,38,24,24,3,'#170F2D',ink,1.6)
           // Стрелки рисуются в текущем положении штока.
       }else if(idx===10){
          circle(0,50,12,'#4F366B',ink,1.5);circle(0,50,9.3,'#201529','#9674B0',1.43)
          for(let j=0;j<8;j++){
            const angle=P*(.87+.185*j)*(top?-1:1)
            line('M'+(7*C(angle))+' '+(50+7*S(angle))+'L'+(5.5*C(angle))+' '+(50+5.5*S(angle)),j>4?'#FF5198':'#A4D4FF',1.31)
          }
          // Стрелка манометра следует за фактическим сжатием.
       }else for(let j=0;j<3;j++)line('M-8 '+(44+j*6)+'h16','#19132B',3.1)
       line('M-38 65H33L40 58','#DFD6FF92',1.5)
       for(let x of [-39,39])marker(x,46)
       rect(-47,12,94,23,3,red,ink,2.65)
       chevron(-37,17,74,13)
       for(let x of [-42,42]){rivet(x,20);rivet(x,27)}
       rect(-49,2,98,12,3,metal,ink,2.4)
       for(let x of [-35,0,35]){
         rect(x-12,1,24,10,2.5,graphite,ink,2)
         box(x-9,3,18,1.5,'#8C8296')
       }
       // Холодный отблеск на правой грани. Вывеска и сигнальные огни
       // остаются ярче корпуса. Блик заканчивается внутри скоса.
       rect(-46,14,92,19,2,grad(-46,0,46,0,'#10193743','#131a3c00','#AACFFF3C'))
       line('M42 3L47 5V11L44 16V31','#CDE3FFB0',1.25)
       line('M39 62L41 58V53','#BEDAFF80',1.4)
       glow(38,13,36,34,'#95B8FF',.17)
    })
    function rimBolt(x,y,r){
      circle(x,y,r,metal,ink,1.72)
      circle(x,y,r*.54,'#292034')
      line('M'+(x-1.5)+' '+(y+1.5)+'l3 -3','#CADEED',1.28)
    }
 }tower()}


 if(live && life?.snake)serpent();else if(idx>=8)park();else if(idx===2)ice();else if(idx===3||idx===1)pine();else if(idx===4||idx===7)temple();else sandGate()
 g.restore()
}

// Сияние и искры поверх готовых льдин. Один спрайт на все препятствия.
let iceSpark
function shimmerIce(c,top,bottom,variant,phase){
 if(!iceSpark){
   iceSpark=document.createElement('canvas')
   iceSpark.width=iceSpark.height=96
   const g=iceSpark.getContext('2d')
   const halo=g.createRadialGradient(48,48,0,48,48,48)
   halo.addColorStop(0,'#AEFFFFCE');halo.addColorStop(.38,'#9DFBFF53');halo.addColorStop(1,'#73ECFF00')
   g.fillStyle=halo;g.fillRect(0,0,96,96)
   g.fillStyle='#F0FFFF'
   g.fill(new Path2D('M48 22Q50 46 64 48Q50 50 48 74Q46 50 32 48Q46 46 48 22Z'))
 }
 const d=variant===1?1:variant===2?-1:0
 const low=gfxQuality==='low', alpha=ctx.globalAlpha*(1-.38*stormCover)
 ctx.save()
 for(const dir of [-1,1]){
    const up=dir<0,y=up?top:bottom
    const t=routeClock+phase+(up?0:2.4)
    const x=up?6-5*d:4*d
    ctx.save();ctx.translate(c,y);ctx.scale(1,dir)
    // Блик скользит вдоль освещённого ребра, не пересекая проём.
    const u=(t*.31)%1, a=Math.sin(u*Math.PI)**2
    const w=up?37-2*d:43+d, l=up?158:90+d
    ctx.globalAlpha=alpha*.36*a
    ctx.fillStyle='#CAFFFF';ctx.beginPath()
    ctx.moveTo(x,1);ctx.lineTo(x+.34*w,1+.32*l);ctx.lineTo(x+.45*w,1+.63*l)
    ctx.lineTo(x+.16*w,1+.39*l);ctx.fill()
    const size=12+13*a
    ctx.globalAlpha=alpha*.92*a
    ctx.drawImage(iceSpark,x+w*.34*u-size/2,1+l*.32*u-size/2,size,size)
    for(let j=0;j<(low?6:11);j++){
       const p=t*(.54+.07*(j%5))+j*2.39
       const sx=(j%2?1:-1)*(47+11*Math.cos(p)),sy=18+(j*47%122)+12*Math.sin(p)
       const fade=.5+.5*Math.sin(2.1*p+j)
       ctx.globalAlpha=alpha*(.16+.75*fade)
       if(j%4===0){
          const r=6+14*fade
          ctx.drawImage(iceSpark,sx-r/2,sy-r/2,r,r)
       }else ctx.fillRect(sx,sy,1+fade,1+fade)
    }
    ctx.restore()
 }
 ctx.restore()
}
const cache=new Map()
const kinds=[[],[8,9,10],[2,2,2],[3,3,1,3],[4,4,7],[5,6,6]]
// Отдельный генератор декора не меняет розыгрыш предметов.
const dice=cityRng(Date.now()), pick=n=>Math.floor(dice()*n)
const flying=[]
// Интервалы в проёмах. Отдельная пауза между любыми двумя лесными встречами.
let birdsIn, spiderIn, monkeyIn, snakeIn, quiet
let parkLast=0,parkDirection=1;
function resetWildlife(){
 parkLast=0;parkDirection=1
 flying.length=0
 quiet=0;birdsIn=7+pick(10);spiderIn=12+pick(13);monkeyIn=9+pick(12);snakeIn=9+pick(12)
}
resetWildlife()
function visitor(city,p){
 if(city===5){
   if(--snakeIn>0)return {}
   snakeIn=17+pick(14)
   return {snake:1+pick(3),upper:dice()<.3,side:dice()<.5?1:-1,phase:dice()*6,scale:.88+dice()*.17}
 }
 if(city===4){
   if(--monkeyIn>0)return {}
   monkeyIn=16+pick(13)
   const grumpy=dice()<.42
   // Банан теперь лечит. Не даём его рядом с едой на пути.
   const action=grumpy?dice()<.72:needsHealing()&&dice()<.56&&!CATEGORIES[p.pickup?.type]?.portion&&!pickupHistory.recent.slice(0,2).some(type=>CATEGORIES[type]?.portion)
   return {monkey:true,action,reach:action||dice()<.5,grumpy,side:action?1:dice()<.5?-1:1,phase:dice()*6}
 }
 const guest=forestLife.visit(p,quiet,pick)
 if(guest){quiet=4;return guest}
 birdsIn--;spiderIn--
 if(quiet>0){quiet--;return {}}
 const side=dice()<.5?1:-1
 if(spiderIn<=0){
   quiet=6+pick(4);spiderIn=19+pick(14)
   return {spider:1+pick(3),upper:dice()<.5,side,phase:dice()*6}
 }
 if(birdsIn<=0){
   quiet=6+pick(4);birdsIn=15+pick(12)
   const pair=dice()<.21,first=pick(5)
   const birds=[]
   for(let j=0;j<(pair?2:1);j++){
     const tint=j?(first+1+pick(4))%5:first
     // Наблюдает, провожает или вспархивает заранее.
     const r=dice(),behavior=r<.36?0:r<.57?1:2
     let perch=behavior===0?1+pick(2):pick(3)
     if(j && perch===birds[0].perch)perch=(perch+1)%3
     if(perch===2 && p.top<164)perch=1
     if(perch===1 && p.bottom<190)perch=p.top>=164?2:0
     birds.push({side:j?-side:side,tint,size:.54+dice()*.22,perch,depth:48+pick(32),
       behavior,near:80+pick(56)-j*22,phase:dice()*6,speed:123+pick(106),
       lift:52+pick(85),dir:dice()<.57?1:-1,arc:pick(3),chirp:!j&&dice()<(behavior===2?.22:.74)})
   }
   return {birds}
 }
 return {}
}
function populate(p,decor=false){
 const city=route.current
 if(city<3||tutorialSession||p.lifeCity===city)return
 p.lifeCity=city
 p.life=decor?{}:visitor(city,p)
}
const birdY=(b,top,bottom,v)=>b.perch===2?top-b.depth+1.6:b.perch?bottom+b.depth+1.6:bottom+11+b.side*[-1.4,-3,0,-.4][v]
function takeOff(p,b,squeeze){
 b.gone=true
 const y=birdY(b,p.top+squeeze,p.top+p.gap-squeeze,p.forestVariant||0)
 flying.push({...b,start:frame,x:p.x+p.width/2+b.side*(b.perch?56:16),y})
}
const plumage=[
 ['#50273A','#A85548','#FCB376','#FF763B'],
 ['#224462','#3A94CF','#98EAFC','#FCD469'],
 ['#174C53','#22A583','#ABF6BC','#FEE694'],
 ['#492656','#9958AD','#F2A5D7','#FC916E'],
 ['#704333','#DB8C39','#FFE299','#FFCA55']
]
function birdPath(b){
     const age=Math.max(0,(frame-b.start)/60),t=age-.1*(1-Math.exp(-10*age))
     const x=b.x+b.dir*b.speed*t*(1-.38*Math.exp(-4*t))
     const dive=b.perch===2 && b.arc===1
     const rise=(dive?-1:1)*(b.lift*(1-Math.exp(-2.6*t))+t*24)
     const y=b.y-rise+(b.arc===2?18:7)*(Math.sin(t*(b.arc===2?4:6)+b.phase)-Math.sin(b.phase))
     return {x,y,rot:b.dir*((dive?.37:-.39)*(1-Math.exp(-16*age))*Math.exp(-3*t)+.09*Math.cos(t*6+b.phase))}
}
// Для птиц, покинувших ветку, и встреч в небе. После контакта убираем объект.
function birdContact(x,y,large,palette,onDamage){
 if(!gameActive || tutorialSession || flightHeld || deathFreeze>0 || waitingFirstTap)return false
 const protectedByShield=shieldTime>0
 if(Math.hypot(x-owl.x,y-owl.y)>owl.radius*(protectedByShield?1.32:.79)+(large?12:9))return false
 if(!palette){
   // От встречного дрона в небе остаются искры вместо перьев.
   for(let j=0;j<17;j++){
     const a=j*2.39996,s=2.2+(j%4)*.85
     particles.push({x,y,vx:Math.cos(a)*s+.7,vy:Math.sin(a)*s-1.6,kind:'glass',
       color:['#FFE195','#FFB62E','#FFF7C6'][j%3],grav:.15,alpha:1,decay:.037,angle:a,vAngle:j%2?.13:-.09})
   }
   particles.push({x,y,vx:0,vy:0,isRing:true,radius:12,grow:2,color:'#ffca46',alpha:1,decay:.064})
 }else for(let j=0;j<(large?17:11);j++){
   const a=j*2.39996,s=2.2+(j%4)*.85
   const tone=[palette[0],palette[j%3?1:3],palette[2],'#FFF']
   particles.push({x,y,vx:Math.cos(a)*s+.7,vy:Math.sin(a)*s-1.6,tone,alpha:1,
     size:(large?7:5)+(j%4),decay:.020+(j%4)*.003,isFeather:true,angle:a,vAngle:j%2?.13:-.09})
 }
 if(protectedByShield){
   shieldTouch(Math.atan2(y-owl.y,x-owl.x),.76)
   AudioFX.playShieldBump();Haptics.vibrate(16)
 }
 if(protectedByShield || shazamBusy() || invulnerableTime>0 || window.FlightQuiz?.guarded)return true
 const loss=large?1:.5
 onDamage?.(loss)
 AudioFX.playHit();Haptics.hit()
 showFlightLoss(Math.min(lives,loss))
 if(lives<=loss){handleRunFailure(palette?'Столкновение с птицей':'Столкновение с дроном');return true}
 lives-=loss;invulnerableTime=70;cityMarkDamage()
 updateLivesHUD();StorageManager.save()
 return true
}
function advanceBirds(transit=false){
 for(let j=flying.length-1;j>=0;j--){
   const b=flying[j],{x,y}=birdPath(b)
   if(!transit && birdContact(x,y-12*b.size,false,plumage[b.tint])){
     flying.splice(j,1)
     if(!gameActive)return
     continue
   }
   if(x < -52 || x>width+52 || y < -52 || y>height+52)flying.splice(j,1)
 }
}
function drawBirds(){
 if(flying.length)paint(ctx,3,0,0,0,0,true,routeClock,{air:true})
}
let cacheKey='',serial=0,forestSerial=0,jungleSerial=0
// Ветви с птицами проходят за стволом, мхом и грибами.
function perches(p,c,top,bottom,v){
 const l=p.life
 if(!l?.birds && l?.spider!==1)return
 function twig(side,y){
   ctx.save();ctx.translate(c,y);ctx.scale(side,1);ctx.lineJoin='round';ctx.lineCap='round'
   const draw=(s,col,stroke,w=1)=>{
      const part=birdOutline(s)
      if(col){ctx.fillStyle=col;ctx.fill(part)}
      if(stroke){ctx.lineWidth=w;ctx.strokeStyle=stroke;ctx.stroke(part)}
   }
   draw('M18 10Q41 2 51 0L70 -2Q73 -1 70 2Q48 6 22 24Z','#643A36','#180F24',1.7)
   draw('M25 14Q46 1 69 0',null,'#B37B55',1.45)
   draw('M41 10Q53 5 63 2M47 6L53 5',null,'#3D2031',.88)
   draw('M57 .6L63 -.5M68 -.25L70 -.4',null,'#E6A562',.76)
   ctx.restore()
 }
 if(l.spider===1)twig(l.side,(l.upper?top-82:bottom+70)-25)
 if(l.birds)for(const b of l.birds)if(b.perch)twig(b.side,birdY(b,top,bottom,v)-1.6)
}
function variantFor(city,pipe,menu){
 if(city===3 && pipe.forestVariant==null)pipe.forestVariant=menu?forestSerial++%4:(pipe.artVariant??forestSerial++%4)
 if(city===4 && menu && pipe.jungleVariant==null)pipe.jungleVariant=[0,2,1,2][jungleSerial++%4]
 if(city!==3 && pipe.artVariant==null)pipe.artVariant=serial++%kinds[city].length
 return (city===3?pipe.forestVariant:city===4&&menu?pipe.jungleVariant:pipe.artVariant)%kinds[city].length
}
function texture(city,variant){
 const scale=Math.min(gfxQuality==='high'?3:2,Math.max(1,Math.ceil(viewScale*WORLD_K*renderScale)))
 const key=city*10+scale
 if(cacheKey!==key){cache.clear();cacheKey=key}
 let sprite=cache.get(variant)
 if(!sprite){
   sprite=document.createElement('canvas')
   sprite.width=172*scale;sprite.height=sheetHeight*scale
   const g=sprite.getContext('2d')
   g.scale(scale,scale)
   paint(g,kinds[city][variant],86,upperEnd,lowerEnd,variant,false,0,0)
   cache.set(variant,sprite)
 }
 return sprite
}
// Отсчёт от движущегося торца. Втулки остаются у стены при сжатии и при смене тура.
// Соединения перекрыты на доли пикселя — иначе две сглаженные границы дают просвет.
function parkStem(idx,travel,full,strip){
   const extend=(a,b,y,h=b-a)=>strip(a-.5,b+.5,y-.5,h+1)
   if(idx===9){
     // Шток выходит из гильзы. Растягивается только прямой участок с гибким шлангом.
     strip(-bleed,117.5,-bleed)
     if(full<=117)return
     extend(117,158,117,41+travel)
     if(full<=158+travel)return
     extend(158,292,158+travel)
     for(let pos=292+travel;pos<full;pos+=54)extend(238,292,pos)
   }else if(idx===10){
     // Спираль движется вместе с головкой за неподвижными подшипниками.
     strip(-bleed,195.5,-bleed)
     if(full<=195)return
     for(let pos=195;pos<full;pos+=70)extend(125,195,pos)
     for(let pos=201+travel;pos<full;pos+=98)extend(201,217,pos)
   }else{
     // Сохраняем одиннадцатипиксельный шаг рейки и ширину направляющей.
     strip(-bleed,132.5,-bleed)
     if(full<=132)return
     for(let pos=132;pos<139+travel&&pos<full;pos+=11)extend(121,132,pos)
     for(let pos=139+travel;pos<full;pos+=176)extend(139,315,pos)
   }
}
function parkSource(variant,d,travel){
   if(d<117)return d
   const z=d-travel
   if(variant===1){
      if(z<158)return 117+(d-117)*41/(41+travel)
      return z<292?z:238+(z-292)%54
   }
   if(variant===2){
      if(z>=201&&(z-201)%98<16)return 201+(z-201)%98
      return d<195?d:125+(d-195)%70
   }
   if(z>=139)return 139+(z-139)%176
   return d<132?d:121+(d-132)%11
}

// Замер общего хода, а не таймера бонуса. Учитывает и сужение проёма при смене тура.
// Все видимые поршни одного мира меняют направление в одном кадре.
function hydraulics(c,top,bottom,idx,pressure,stroke,menu){
 if(!menu){
   const delta=stroke-parkLast
   if(Math.abs(delta)>1e-6)parkDirection=delta>0?1:-1
   parkLast=stroke
 }
 const inward=menu||stroke<1e-6||parkDirection>0
 for(const dir of [-1,1]){
    ctx.save()
    ctx.translate(c,dir<0?top:bottom)
    ctx.scale(1,dir)
    ctx.lineJoin=ctx.lineCap='round'
    if(idx===9){
       // В экранных координатах нижняя головка идёт вниз при разжатии, верхняя при сжатии.
       const sign=inward?-1:1, alpha=ctx.globalAlpha
       for(let j=0;j<3;j++){
          const y=50+sign*((j-1)*6-1.5)
          ctx.strokeStyle=pressure>0?'#75faff':'#a4d4ff'
          ctx.globalAlpha=alpha*(pressure>0?.38+.62*Math.max(0,Math.cos(routeClock*12-j*2)):.8)
          ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-6,y);ctx.lineTo(0,y+3*sign);ctx.lineTo(6,y);ctx.stroke()
       }
    }else if(idx===10){
       const a=Math.PI*(.87+1.295*pressure)
       ctx.scale(1,dir);ctx.translate(0,50*dir)
       ctx.strokeStyle=pressure>.72?'#ff648b':'#bdf4ff';ctx.lineWidth=1.6
       ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(a)*6,Math.sin(a)*6);ctx.stroke()
       ctx.fillStyle='#d8f6ff';ctx.beginPath();ctx.arc(0,0,1.6,0,Math.PI*2);ctx.fill()
    }
    ctx.restore()
 }
}
function draw(pipe,top,bottom,menu,mirage=false){
 const city=mirage?5:route.current
 if(pipe.x>width+120 || pipe.x+pipe.width < -120)return
 const variant=variantFor(city,pipe,menu),idx=kinds[city][variant]
 const c=pipe.width/2
 // Отсекаем только неподвижную текстуру. Птицы, миражи и анимация продолжаются.
 let showStem=true
 if(pipe.x>width-100 || pipe.x<100){
    const m=ctx.getTransform()
    if(!m.b&&!m.c&&m.a>0)showStem=m.e+(c+86)*m.a>=-2 && m.e+(c-86)*m.a<=ctx.canvas.width+2
 }
 const sprite=showStem?texture(city,variant):null,scale=showStem?sprite.width/172:0
 const stroke=city===1&&!menu?Math.max(0,currentDifficultySqueeze+currentCompressionFactor*compressionMaxForLevel()):0
 if(city===3)perches(pipe,c,top,bottom,variant)
 // Продлеваем стволы до края на вытянутых экранах, не растягивая кромки.
 if(showStem)for(const upper of [true,false]){
   const edge=upper?top:bottom,len=upper?edge:height-edge
   if(len<=-bleed)continue
   const full=Math.max(0,len+30), h=full>300?158:full
   // Отсчёт от торца. Текстура стержней сохраняет масштаб при любой длине.
   const strip=(start,end,y,length=end-start)=>{
     const src=upper?upperEnd-end:lowerEnd+start
     ctx.drawImage(sprite,0,src*scale,sprite.width,(end-start)*scale,c-86,upper?edge-y-length:edge+y,172,length)
   }
   if(city===1){
     parkStem(idx,stroke,full,strip)
   }else{
     strip(-bleed,h,-bleed)
   if(full>300){
     const extra=full-h
     ctx.drawImage(sprite,0,(upper?upperEnd-300:lowerEnd+h)*scale,sprite.width,(300-h)*scale,c-86,upper?edge-full:edge+h-(city===4?.65:0),172,extra+(city===4?.65:0))
   }
   }
 }
 if(city===1)hydraulics(c,top,bottom,idx,menu?0:currentCompressionFactor,stroke,menu)
 if(city===2){
    if(pipe.icePhase==null)pipe.icePhase=(pipe.x*.013+variant*1.83+routeClock*.7+12)%12
    shimmerIce(c,top,bottom,variant,pipe.icePhase)
 }
 if(city===3||city===4){
    const decor=menu && menuPipes.includes(pipe)
    populate(pipe,decor)
    const life=pipe.life
    life.cx=pipe.x+c
    life.menu=decor
    if(city===3 && !decor)forestLife.draw(life,c,top,bottom)
    paint(ctx,idx,c,top,bottom,variant,true,routeClock+variant*1.41,life)
 }
 if(city===5 && idx===6){
    ctx.save();ctx.translate(c,top-37)
    ctx.clip(new Path2D('M-15 -2Q-4 -13 13 -2Q-1 7 -15 -2Z'))
    const dx=menu||mirage?0:5.7*Math.tanh((owl.x-pipe.x-c)/85),dy=menu||mirage?0:1.75*Math.tanh((owl.y-top+40)/84)
    ctx.translate(dx-1,dy-2.6)
    for(const [x,y,r,col] of [[0,0,4.85,'#153146'],[0,0,3.65,'#44CBBD'],[0,0,2.25,'#10122A'],[-1.2,-1.45,.9,'#fffae0']]){
        ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill()
    }
    ctx.restore()
 }
 if(city===5 && !mirage && pipe.life?.snake && pipe.lifeCity===5){
    pipe.life.cx=pipe.x+c
    paint(ctx,idx,c,top,bottom,variant,true,routeClock,pipe.life)
 }
 if(city===5 && stormCover<.98){
    // Песчинки движутся по эллипсам, за колонной исчезают.
    ctx.save()
    ctx.fillStyle='#FFCF80'
    const alpha=ctx.globalAlpha*(1-stormCover)
    const count=gfxQuality==='low'?9:17
    for(const dir of [-1,1]){
       const y=dir===1?bottom:top
       for(let j=0;j<count;j++){
           const a=routeClock*(.58+.12*(j%5))+j*2.4+variant*1.6+dir
           const x=Math.cos(a)*(52+j%9)
           if(Math.abs(x)<41)continue
           const v=Math.sin(a)
           ctx.globalAlpha=alpha*Math.min(1,(Math.abs(x)-41)/12)*(.47+.25*v)
           const size=1.1+.36*(j%3)
           ctx.fillRect(c+x,y+dir*(15+(j*47)%112+v*12),size,size)
       }
    }
    ctx.restore()
 }
 if(city!==2&&((city!==5&&STORM.wet>.03)||pipe._wet>.03||(typeof waterPipeWet==='function'&&waterPipeWet()>.03)||pipe._w)){
   if(city===3){
     // Капля касается ближайшего пикселя спила, включая наклон, мох и сколы.
     const mask=profile(city,pipe)
     pipeWater(pipe,top,top-19,bottom,c-35,70,(x,lower)=>{
       const side=lower?1:-1, edge=lower?bottom:top
       const at=(lower?lowerEnd:upperEnd-1)*stride+half+Math.floor(x-c)
       for(let d=-bleed;d<32;d++)if(mask[at+d*side*stride])return edge+d*side
       return edge+15*side
     })
   }else pipeWater(pipe,top,top-19,bottom,-5,pipe.width+10)
 }
}
// Только рисунок, без маски столкновения и без обитателей препятствия.
function drawForestSpring(g){
 const tree=texture(3,0),k=tree.width/stride
 // Нулевая точка совпадает с серединой спила. На вытянутых экранах
 // продолжаем только прямую часть дерева под плашкой.
 g.drawImage(tree,0,(lowerEnd-5)*k,tree.width,320*k,1-half,-20,stride,320)
 g.drawImage(tree,0,(lowerEnd+314)*k,tree.width,14*k,1-half,299,stride,Math.max(14,height-299))
}
// Гидравлический поршень с трассы. Оставляем верх, огни и штоки
// в масштабе препятствия. Под окном удлиняем две гладкие полосы кожуха.
function drawParkLift(g){
 const piston=texture(1,1),k=piston.width/stride
 const strip=(a,b,y,h=b-a)=>g.drawImage(piston,0,(lowerEnd+a)*k,piston.width,(b-a)*k,-half,y,stride,h)
 strip(-bleed,36.5,-bleed)
 strip(35.5,37,35.5,13.5)
 strip(36,59,48)
 strip(58,61,70,15)
 strip(60,292,84)
 for(let y=316;y<height;y+=54)strip(237.5,292.5,y-.5)
}
return {drawForestSpring,drawParkLift,seed(n){dice.state=n},
 assignVariant(p){
    if(!route.current||tutorialSession)return;
    const s=FlightRing.state();
    const next=s.gates||0;
    p.artVariant=next%kinds[route.current].length;
    s.gates=next+1;
 },
 buboSnapshot(){return {birdsIn,spiderIn,monkeyIn,snakeIn,quiet,flying,seed:dice.state,parkLast,parkDirection}},
 buboRestore(data){
    if(!data)return;
    dice.state=data.seed;
    ({birdsIn,spiderIn,monkeyIn,snakeIn,quiet,parkLast=0,parkDirection=1}=data);
    flying.splice(0,flying.length,...data.flying)
 },
 bough,birdY,draw,contact,iceLimits,iceContact,discContact,birdContact,advanceBirds,drawBirds,populate,takeOff,resetWildlife,release(){cache.clear();birdOutlines.clear();iceSpark=null}}
})()
