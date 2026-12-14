// Рисунок привязан к фактическим кромкам проёма. Статика хранится отдельно от персонажей.
const routeGates=(()=>{
function paint(g,idx,c,y1,y2,variant,live,time,approach){
 const varV=variant, friends=variant!==2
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
 onSides((up,L)=>{
  const outline='#0D284C', frosty='#E6FFFC'
  const frost=across('#233D80','#455EAF','#58BCD7','#408CC1','#49C6DF','#B6FFF5')
  const blade=(x,y,w,l,skew,light)=>{
    const lft=x-w/2,rt=x+w/2,base=x+skew
    const verts=[lft,y+l,lft+w*.08,y+l*.55,x-w*.18,y+l*.29,x,y,rt-w*.16,y+l*.32,rt,y+l*.76,rt,y+l]
    const edge='M'+lft+' '+(y+l)+'L'+(lft+w*.08)+' '+(y+l*.55)+'L'+(x-w*.18)+' '+(y+l*.29)+'L'+x+' '+y+'L'+(rt-w*.16)+' '+(y+l*.32)+'L'+rt+' '+(y+l*.76)
    verts.splice(verts.length-2,2,x+w*.24,y+l*.84,x+w*.12,y+l*.73,base,y+l*1.14,lft+w*.3,y+l*.85,lft,y+l)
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
          path('M-1 -1L1 -1L1 1L.32 .96L.26 .72L.2 .84L.07 .66L-.01 1.12L-.09 .76L-.24 1.07L-.38 1.12L-1 1Z',grad(-.23,1,.22,.85,'#8CE3F5','#D9FEFF','#FFFFFF'))
          path('M0 0L-.09 .76L-.24 1.07L-.38 1.12Z','#90D1EB')
       },w,h)
       g.restore()
    }
    line('M'+x+' '+y+'l'+w*.34+' '+l*.32+' '+w*.16+' '+l*.43,light?'#EBFFF9':'#8ADBFF',light?1.5:1)
  }
  if(varV===1){
    const slab='M-42 430L-47 192L-39 155L-46 135L-42 58L-25 43L-11 60L9 37L24 48L42 34L46 111L39 143L47 207L40 430Z'
    path(slab,across('#192F68','#326699','#448AB0','#2F588E','#75CDE1'),outline,1.3)
    cut(slab,()=>{
     for(let j=0;j<18;j++){
       let x=-45+j*5.2
       poly([x,35,x+8,43,x+4,127+R()*145,x-1,190],j%2?'#A1F9FF33':'#101D5F52')
     }
     line('M-46 171L-21 161L-10 135L11 126L18 105L42 92M-10 135L-31 137L-39 131M11 126L22 136L33 134','#AAF6FF90',1.25)
    })
    let ys=up?[34,16,30,1,19,31,9,24,15]:[15,31,7,23,31,14,1,19,35]
    ys.forEach((y,j)=>blade(-39+j*9.8,y,13+j%3*2,76+R()*74,j%2?-4:3,j%3!==1))
    for(let j=0;j<6;j++)blade(-35+j*14,40+R()*24,17,50+R()*53,1,j%2)
    star(19,31,3,'#BCFFFF')
    glow(20,66,41,98,'#62EDE9',.23)
    return
  }
  if(varV===2){
    at(0,0,()=>{
      const wall='M-42 430L-45 245L-41 174L-47 137L-42 94L-46 56L-35 22L-7 14L-4 22L7 6L34 1L45 37L40 68L46 88L41 158L47 183L40 430Z'
      path(wall,across('#25437C','#4064A4','#3882B1','#67BED2'),outline,1.7)
      cut(wall,()=>{
       for(let j=0;j<9;j++)at(-48,j*36+25,()=>{
         path('M0 5L29 -4L42 1L95 -18V20L41 38L19 30L0 41Z',down(39,'#97ECF4','#408CB8','#285795'), '#234D89',1)
         path('M0 5L29 -4L42 1L20 30L0 41Z','#223C7D85')
         path('M42 1L95 -18L72 7L52 9L40 30Z','#96FFFF40')
         line('M1 6L29 -3L42 2L83 -12','#D4FFFFAA',1.2)
       },1,1,S(j*3.2)*.12)
       path('M-48 54L-22 26L-8 43L-14 102L-35 157L-28 68Z','#25347688')
       path('M32 0L45 37L35 53L42 85L19 138L26 62L13 43Z','#B3FFFF6B')
       path('M-6 15L-3 50L14 62L2 89L22 127L6 87L19 61L2 48Z','#184176')
       line('M-7 16L-4 51L14 62L2 89L22 127M3 88L-18 83L-26 91L-42 94M15 61L32 52L42 55','#C3FFFF',1.35)
       box(-50,0,100,430,down(300,'#120F5000','#120F5099'))
      })
      path('M-35 22L-7 14L-4 22L7 6L34 1L22 19L5 27L-5 35L-17 30L-30 37L-43 46Z',up?'#7AD3E3':'#E3FFFF')
      path('M34 1L45 37L33 25L22 19Z',up?'#AAEEF9':'#FFFFFF')
      line('M-35 22L-7 14M7 6L34 1L44 36','#E6FFFF',1.65)
      if(up){blade(-27,4,19,64,-4,true);blade(-13,15,12,35,0,false)}
      else {path('M-35 22L-28 19L-29 41L-32 31ZM9 21L17 19L12 40Z','#D1FAFF')}
      star(32,5,3.8,'#BCFFFF')
    },up?-1:1,1)
    return
  }
  const ridge='M-39 420L-46 244L-40 217L-47 191L-43 156L-48 103L-37 69L-40 49L-28 33L-10 48L1 19L13 38L29 37L44 65L41 95L48 132L42 173L45 227L39 330L44 420Z'
  if(up) {
     blade(-33,23,21,115,-5,false);blade(31,35,23,130,0,true)
     blade(6,1,37,158,-6,true)
     blade(-13,39,19,96,0,false)
     blade(22,16,13,70,-3,true)
  }
  const rock=up?'M-42 430L-47 197L-41 169L-46 141L-45 82L-31 60L-24 67L-12 47L-2 75L10 51L19 74L28 55L40 61L46 90L38 122L48 155L42 207L40 430Z':ridge
  path(rock,frost,up?'#3977A4':outline,up?1.15:2.1)
  cut(rock,()=>{
   path('M-54 24L-16 51L-28 146L-12 225L-27 352L-47 405Z',down(300,'#90F4FA','#3370B3','#192960'))
   path('M-51 17L-26 65L-44 172L-16 232L-40 306Z','#273A8288')
   path('M-27 0L-3 31L-8 115L-22 135L-18 194L-14 228L2 304L-26 274L-38 217L-32 160Z',down(300,'#264EAB','#3666B2','#1D326F'))
   path('M-27 49L-6 68L-22 135Z','#92F2FF4D')
   path('M-6 18L6 115L-8 131L-21 221L23 168L20 89Z','#8DFCFF68')
   path('M4 35L15 120L2 155L29 189L34 97L21 48Z','#4576BD99')
   path('M-10 435L21 239L-19 186L32 151L51 167L49 346L22 435Z',down(346,'#6DDDE4','#25599A','#28225D'))
   path('M32 30L23 116L39 96L31 164L44 222L28 277L48 252L54 109Z','#ABFFFF8D')
   path('M-39 161L-11 138L-6 143L12 122L-4 148L-15 148Z','#CCFFFF77')
   line('M-46 151L-19 145L-4 148L8 138L24 140M-4 148L-7 165L-1 178M41 183L23 193L14 211L0 205','#ACFFF89C',1.2)
   line('M40 77L38 111M35 119L34 123M-24 170L-19 212M-15 211L-9 225M-7 72L-12 94','#E4FFFF99',1.2)
   for(let j=0;j<28;j++){const x=-40+R()*80,y=22+R()*202;circle(x,y,.4+R()*.9,'#D6FFFF82')}
   box(-50,0,100,430,down(300,'#382D9300','#2010500D','#150D4BA8'))
  })
  if(up){
   path('M-46 102L-33 86L-28 77L-26 93L-6 79L12 88L29 65L42 75L38 61L24 54L18 73L10 51L-2 74L-12 47L-25 66L-32 60L-45 82Z',across('#6AACF1','#84F3EE','#C0F9FF'))
   blade(-12,46,16,45,3,true);blade(22,40,18,37,-3,true)
   line('M-45 82L-32 60L-24 67M-3 73L8 54M27 56L39 61L45 86','#DBFFFD',1.9)
   glow(34,80,50,106,'#5BF8EB',.31);star(28,57,4.2,'#9FFFFC');star(7,4,2.35,'#E1FFFF')
  }else{
   blade(-28,17,32,68,-4,false);blade(26,22,32,91,-4,true)
   blade(0,1,43,90,-8,true)
   path('M-44 66L-42 54L-33 47L-27 53L-18 51L-13 57L0 47L6 55L-1 54L-9 65L-13 63L-21 75L-22 60L-31 70L-34 61Z',grad(0,43,0,72,'#9ADCFD','#70C9EC','#5A95D79C'))
   line('M42 115L47 132','#CAFFF2',1.6)
   star(30,33,4,'#80FEEF');star(-32,62,3.8,'#A7FCFF')
   glow(20,46,65,57,'#73FFF8',.22)
  }
  for(let n=0;n<11;n++){const x=(n%2?1:-1)*(43+R()*17),y=8+R()*138
    if(n%4===0)star(x,y,1.6+R()*.8,'#B9FFFF',.68);else circle(x,y,.38+R()*.95,'#D2F9FFAA')}
 })

 g.globalCompositeOperation='source-atop'
 box(0,0,172,680,grad(0,0,0,680,[0,'#090E395A'],[.21,'#070C3C55'],[.33,'#070F3326'],[.56,'#09144336'],[.67,'#090B4058'],[1,'#02082D75']))
 g=parent;g.save();g.resetTransform();g.drawImage(iceSheet,0,0);g.restore()
}


function pine(){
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
 function moss(x,y,k){
   at(x,y,()=>{
     const d='M-14 3Q-18 -4 -11 -5Q-9 -10 -4 -7Q3 -15 7 -6Q16 -8 17 -1Q20 5 12 6Q10 13 7 11Q3 10 5 4Q0 1 -2 6Q-5 14 -9 6Z'
     path(d,down(10,'#256863','#134043','#091D30'),ink,1.3)
     line('M-14 -2Q-13 -6 -10 -5Q-9 -9 -4 -7M-2 -8Q3 -13 7 -6Q13 -8 16 -3','#70D49C',1.5)
     flecks(-12,-5,24,7,17,'#092936','#9FE99B93',.77)
   },k)
 }
 function shroom(x,y,k){
    at(x,y,()=>{
      glow(2,1,26,18,'#FF9142',.34)
      path('M-4 7Q-2 2 -6 -3L1 -3L3 6Z','#FFE0A1','#341B2C',1.1)
      path('M-12 0C-8 -15 9 -13 12 0Q4 7 -12 0Z',down(-10,'#CC4130','#FF8339','#FFE57C'),'#3A182D',1.5)
      oval(0,0,11.3,2.7,'#FFE396')
      for(let j=-1;j<2;j++)circle(6*j,-5+Math.abs(j)*1.8,1.35,'#FFE5B9')
      line('M2 -9Q8 -9 11 -3','#FFE499',1.1)
    },k,Math.abs(k),k>0?-.22:.22)
 }
 // Спил и сучок меняют наклон независимо от стороны ствола.
 function stump(upper,style,flip){
   const tilt=(upper?[.21,-.055,-.175,.105]:[-.085,.18,-.21,.025])[style]
   const rings=(upper?[2,5,3,4]:[4,2,5,3])[style]
   const depth=(upper?[.83,1.22,1,.91]:[1.13,.91,.86,1.22])[style]
   const core=(upper?[-8,2,6,-4]:[3,-7,-2,7])[style]
   const dy=(upper?[41,0,9,24]:[0,21,39,12])[style]
   at(c,upper?y1:y2,()=>{
     const branch=upper?['L35 34L40 52L35 59','L31 54L50 22L57 29L44 65','L34 44L49 37L52 48L38 58','L36 48L46 23L53 29L42 61'][style]:style===3?'L30 47L51 39L52 51L39 61':'L31 52L46 32L52 45L40 72'
     const notch=upper?['L-39 72L-59 35L-51 30L-35 45','L-38 66L-32 48','L-37 84L-48 65L-44 61L-33 68','L-36 53L-43 40L-36 35'][style]:style===1?'L-37 84L-53 72L-51 63L-34 70':'L-42 63L-49 48L-45 42L-35 47'
     const side=branch.replace(/L(\d+) (\d+)/g,(_,x,y)=>'L'+x+' '+(+y+dy))
     wood('M-58 386L-50 214L-38 129L-43 110'+notch+'L-36 '+(16-35*tilt)+'L34 '+(16+35*tilt)+side+'L36 '+(89+dy)+'L41 136L53 208L46 410Z')
     knot([11,-15,6,-6][style],92+dy,.94)
     knot(style%2?24:-23,153+dy,.84)
     at(0,dy,()=>{
       if(upper){
         const [x,y,a,b,r]=[[-55,-8,6,9,.68],[53,25,5,8,-.72],[51,42,5,7,-.26],[49,26,5,7,-.68]][style]
         // Кора плавно переходит в сучок от его основания до спила.
         path([
           'M-29 36Q-33 10 -55 -8L-52 -10Q-33 2 -29 36Z',
           'M24 90Q22 53 51 24L55 27Q31 54 24 90Z',
           'M26 67Q30 49 50 39L52 44Q37 47 26 67Z',
           'M29 79Q27 56 48 24L52 27Q34 57 29 79Z'
         ][style],'#914E47')
         line(['M-38 9L-52 -5','M35 52L50 31','M37 50L48 44','M39 49L47 32'][style],'#EDAD7866',1.2)
         oval(x,y,a,b,'#E19F64',ink,2,r)
         oval(x,y,a*.53,b*.5,'#814239',null,0,r)
         return
       }
       if(style!==3){
         path('M24 123Q11 72 44 38L51 44Q31 76 24 123','#8A4848')
         line('M25 92Q28 68 44 52M47 54L39 72L37 93L41 127','#F9BC7A9C',1.25)
       }
       const x=style===3?51:48,y=style===3?45:39,r=style===3?-.15:-.55
       oval(x,y,5.6,style===3?7:9,'#DC9D61',ink,2,r)
       oval(x,y,2.6,4.7,'#954F47',null,0,r)
     })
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
       moss(x,y,k)
       if(mushrooms)at(x,y,()=>{
         shroom(x<0?-5:6,-7,x<0?-.79:.79)
         if(mushrooms===2)shroom(x<0?7:-6,-10,x<0?.51:-.51)
       },k,upper?-k:k)
     }
     if(upper){
       if(style===0){
         cluster(-33,49,.78,0);cluster(33,81,1.05,1)
       }else if(style===1){
         moss(-29,21,.89);moss(-11,27,.56);cluster(33,94,.96,2)
       }else if(style===2){
         cluster(27,18,.69,0);cluster(-34,66,.89,1)
       }else{
         moss(6,27,.61);moss(21,27,.96);moss(33,34,.55);cluster(-32,108,1.12,0)
       }
     }else if(style===0){
       moss(-30,22,.84);moss(-17,27,.66)
       cluster(-33,71,1,2);cluster(34,126,.97,1)
     }else if(style===1){
       moss(26,25,.58)
       cluster(30,46,.86,1);cluster(-32,126,1.08,0)
     }else if(style===2){
       moss(23,18,.82);moss(32,24,.64);moss(10,23,.47)
       cluster(-34,47,.88,2);cluster(32,101,.94,0)
     }else{
       moss(-34,22,.48);moss(-29,29,.7);moss(-33,39,.51)
       cluster(29,51,1.02,0);cluster(-32,88,1.02,1);cluster(34,151,.9,2)
     }
     glow(28,25,34,32,'#FFBF56',.12)
   },flip,upper?-1:1)
 }
 stump(true,variant,variant===2?-1:1)
 stump(false,variant,variant===1||variant===3?-1:1)
 return
 }
 function bird(x,y,k,rot,blue,fly){
   at(x,y,()=>{
      const navy='#150F25',plum=blue?'#224462':'#50273A'
      const back=blue?'#3A94CF':'#A85548',light=blue?'#98EAFC':'#FCB376',belly=blue?'#FCD469':'#FF763B'
      function wing(){
        path('M-5 -3Q-14 -10 -20 -28Q-19 -31 -10 -22Q-16 -32 -11 -30Q-6 -28 -3 -22Q-5 -30 0 -25Q6 -21 6 -12Q6 -2 -5 -3Z',grad(-9,-25,0,-5,plum,back,light),navy,1.7)
        line('M-10 -22Q-7 -17 -6 -14M-3 -22Q-2 -17 0 -12',plum,1.26)
        line('M-17 -24L-13 -17M-9 -26L-6 -20M-1 -23L1 -17',light,.95);line('M-11 -15Q-7 -7 2 -11','#FFECBD',2.4)
      }
      if(fly)at(-1,-12,wing,.61,.68,.44+.38*S(time*29+(blue?1:0)))
      if(!fly){
        oval(0,1.5,12,2,'#73342A80')
        for(let t of [-4,3])at(t,0,()=>{
          line('M0 -6L1 0L-1 1M1 0L5 1',navy,2.4);line('M0 -5L1 0L4 1','#FFB755',1)
        })
      }else at(-9,-7,()=>{path('M0 -4L-15 0L-17 5L-12 4L-14 8L1 1Z',back,navy,1.7);line('M-12 4L-5 1',light,1.2)})
      if(!fly)path('M-5 -12L-20 -17L-17 -12L-20 -12L-10 -7L-5 -6Z',plum,navy,1.42)
      if(!fly)line('M-18 -14L-12 -11',light,1.15)
      path('M-12 -10Q-9 -21 3 -22Q12 -24 13 -15Q14 -4 3 -3Q-7 -1 -12 -10Z',grad(0,-20,1,-2,back,belly,belly,'#FFF1C8'),navy,1.8)
      path('M-7 -6Q2 -6 6 -10Q9 -12 12 -12Q11 -4 3 -4Q-4 -3 -7 -6Z','#FFF1D1')
      path('M-4 -16Q-5 -27 6 -26Q15 -25 14 -14Q11 -16 8 -14L6 -11L2 -15L-3 -13Z',navy,navy,1.4)
      path('M-2 -17Q2 -22 8 -20L13 -18Q13 -14 7 -12Q1 -11 -2 -17Z','#FFF6DD')
      path('M-3 -21Q1 -28 10 -24L13 -21Q7 -24 4 -22Z',back)
      line('M0 -23Q3 -25 8 -24',light,1.2)
      path('M13 -20L20 -17L13 -14.6Z','#FFB737',navy,1.5)
      circle(7.7,-18,3.55,navy);circle(7.9,-17.4,2.2,'#553545');circle(8,-18,1.97,'#090819');circle(8.8,-19.2,1.18,'#FFFFFF')
      line('M14 -18.5L17 -17.5','#FFF0AB',.8)
      if(fly)at(blue?-3:-5,-11,wing,.9,.95,-.2+.65*S(time*29+(blue?1:0)))
      else at(blue?1.8:0,blue?-1:0,()=>{
       path('M0 -11Q-2 -18 -10 -14L-14 -9L-17 -7Q-5 -4 0 -11Z',grad(0,-15,0,-5,back,plum),navy,1.45)
       line('M-10 -12Q-8 -9 -5 -9','#FFEDCF',1.8);line('M-13 -9L-10 -8M-10 -7.5L-8 -7.4',light,1)
       line('M-10 -14Q-5 -16 -3 -13',light,1.2)
      })
   },k,Math.abs(k),rot)
 }
 at(c,y2,()=>{
   if(idx===1){
      const sy=87+14*S(time*1.7),sx=1+3*S(time*2.7)
      line('M9 17Q4 50 '+sx+' '+sy,'#DEF6FF9A',.8)
      at(sx,sy,()=>{
        const legs='#0D0A20'
        oval(1,3,14,12,'#1B092B61')
        for(let side of [-1,1])at(0,0,()=>{
          for(let d of ['M4 -5L8 -13L13 -16','M5 -3L13 -8L16 -6','M6 0L14 0L17 5','M5 3L11 7L11 13']){
            g.save();g.rotate(.15*S(time*8+side+d.length*2));line(d,'#F2A57C6B',3.3);line(d,legs,2.3);g.restore()
          }
        },side,1)
        oval(0,-5,7.4,8.5,grad(0,-13,0,3,'#76539C','#352153','#1B1531'),legs,1.6)
        path('M-3 -8L0 -11L3 -8L0 -5Z','#F0976B')
        oval(0,3,8.1,6.7,grad(0,-3,0,9,'#533971','#1D1632'),legs,1.5)
        for(let v of [-3,3]){circle(v,2,2.78,'#FFF1D6');circle(v-.53,1.8,1.83,legs);circle(v-.92,1,.68,'#FFF')}
        line('M-1.6 6Q0 7.7 1.6 6','#FFA58A',.9)
      },.97,.97,.18+.12*S(time*2))
      return
   }
   for(const blue of [false,true]){
     const u=Math.min(1,Math.max(0,(approach-(blue?.09:0))*1.65))
     if(u>=1)continue
     const side=blue?1:-1
     g.save()
     g.globalAlpha*=Math.min(1,(1-u)*3)
     const x=side*((blue?16:18)+u*(blue?121:90)),y=11-u*(blue?142:97)+u*u*22
     if(!u)bird(x,11+side*[-1.4,-3,0,-.4][variant],blue?-.79:.89,(blue?.02:-.08)+.04*S(time*3+side),blue,false)
     else bird(x,y,side*(blue?.8:.86),-side*(.35-.16*u),blue,true)
     g.restore()
   }
 })
 for(let j=0;j<18;j++){
    const x=(j%3?-1:1)*(37+R()*31),y=j%2?y2+R()*143:y1-6-R()*97
    const a=(R()*.9+.48)*(.77+.23*S(time*3+j));glow(c+x,y,a*10,a*10,'#FDD358',.46);circle(c+x,y,a,'#FFF5B4')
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
    path(d,grad(0,0,w,0,'#1B3145','#335B5F','#396569','#5D897F','#8AA780'),tone,2.1)
    cut(d,()=>{
       poly([0,5,6,0,w-3,0,w-7,4,8,7,5,h-3,0,h],'#0E223945')
       poly([w-13,5,w-2,0,w,h,w-10,h,w-15,h-12],'#BCEB9D64')
       poly([1,h-8,w-12,h-5,w,h-8,w,h,0,h],'#0B202A80')
       line('M'+(w-3)+' 4L'+(w-3)+' '+(h-5),edge,1.2)
       if(tier===1){
        for(let l=0;l<4;l++){
          line('M'+(12+l*15)+' 7v'+(h-17),'#1D373D7F',4)
          line('M'+(14+l*15)+' 8v'+(h-17),'#95BF9570',1.2)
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
    for(let y=-350;y<-85;y+=54)block(-34,y,68,55,1)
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
    vine('M-24 -183Q-47 -96 -25 -51C-13 -21 36 -55 36 -122',5)
    vine('M-37 -258Q-61 -188 -4 -152Q60 -102 24 -14',5.5)
    vine('M-37 -125Q-47 -104 -38 -57T-40 -22',4.6)
    vine('M10 -87Q12 -14 -9 -6',3.3)
    vine('M30 -135Q1 -86 -34 -80',4)
    for(const [x,y,a] of [[-39,-67,.9],[-36,-49,-.5],[-40,-24,.66],[-39,-34,-.81],[6,-46,-.71],[2,-25,.89],[0,-19,-.45],[-7,-9,.8],[30,-34,-.67],[26,-20,.12],[34,-64,.74],[-24,-56,-.52]])leaf(x,y,.44+R()*.22,a)
    plumes(-35,-114,7,1.2,.23,2.8)
    plumes(29,-101,6,1.16,-.16,2.13)
    plumes(-15,-83,5,.8,.41,2.53)
    orchid(-36,-110,.83,-.2);orchid(-26,-99,.57,.45)
    glow(34,-87,38,48,'#B3F568',.13)
 })
 at(c,y2,()=>{
   for(let y=83;y<410;y+=62)block(-36,y,72,62,1)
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
     line('M-36 71V57M-42 51V12M-44 4H34','#BAFFC8AD',1.55)
     return
   }
   path('M-31 13H31L34 34L22 53L8 62H-8L-26 52L-36 35Z',across('#17414C','#3B7472','#6F9780'),tone,2.2)
   for(let side of [-1,1])at(0,0,()=>{
      path('M2 32L5 14L32 10L32 28L27 43L20 49H9L3 42Z','#122E37','#AE9C5C',2)
      path('M3 32L9 16L30 15L14 20Z','#EDBA54')
      circle(16,33,9,'#061D27','#52796A',1.3)
      glow(16,33,15,15,'#58FFE3',.48)
      circle(16,33,5.4,'#47DCCA');circle(16,33,3,'#123340');circle(17.6,31.7,1.4,'#EBFFF3')
      line('M9 49L16 54L26 47','#A2B57F',1.6)
   },side,1)
   path('M-7 34L0 29L7 34L0 47Z','#FFC465','#362B26',1.65)
   path('M0 30L6 34L0 46Z','#A85928')
   line('M-33 3L36 3','#D9E5A5',1.75)
   vine('M-41 11C-66 89 -4 131 42 86Q51 72 40 56',5)
   vine('M29 70Q55 95 39 139T47 225',5)
   vine('M-26 99Q-53 169 -27 213T-42 317',5)
   for(let j=0;j<8;j++){
    const x=j*10-38,y=108-(x*x*.015)
    leaf(x,y,.54+R()*.4,(j%2?1:-1)*.84)
   }
   for(let j=0;j<6;j++)leaf(39+R()*3,112+j*15,.57+R()*.32,(j%2?.9:-.81))
   plumes(-40,62,6,1.18,1.1,2.3);plumes(32,84,6,1,-1.7,2.5)
   plumes(-30,168,6,1.09,2.6,2.1)
   orchid(-37,66,.89,.34);orchid(-47,77,.61,.8);orchid(38,88,.78,-.1)
   glow(-41,86,60,98,'#56FDEB',.21)
   glow(38,30,51,86,'#EFD787',.13)
   line('M-46 57L-46 67M-35 88V100M-35 130V147','#74EDE7CD',1.7)
 })
 return
 }
 if(friends)at(c,y1,()=>{
   const reach=varV===1
   const swing=S(time*2.65),x=(reach?-67:-51)+swing*(reach?17:9)
   const y=(reach?-25:-27)-5*swing*swing
   // Обе кисти привязаны к концам лиан в одной системе координат.
   const hold=y-36
   vine('M-29 -123Q-34 -99 '+(x+20)+' '+hold+'v10',4.1)
   if(!reach)vine('M-36 -119Q-73 -108 '+(x-20)+' '+hold+'v9',4)
   leaf(-32,-112,.61,-1.12)
   at(x,y,()=>{
     const edge='#1A1021',fur='#A05335',skin='#FFBF78'
     function limb(d,w=5){line(d,edge,w+3);line(d,fur,w);g.save();g.translate(-.5,-1);line(d,'#E999554D',w*.42);g.restore()}
     function hand(x,y,r=0){at(x,y,()=>{
       oval(0,0,4.2,4.6,skin,edge,1.3)
       for(let j=-1;j<2;j++)line('M-2 '+(j*2)+'q3 1 5 0','#9D5039',.85)
       oval(-2,1.3,1.6,2.2,'#FFDA9D')
     },1,1,r)}
     limb(reach?'M6 4C29 20 47 -7 33 -10C21 -13 21 3 30 0':'M5 6C21 19 39 -2 28 -9C17 -16 11 -1 22 -1',3.65)
     limb('M4 0Q24 -7 20 -36',5.3);hand(20,-36)
     const dy=14+6*C(time*2.65)
     limb(reach?'M-6 0Q-16 7 -29 '+dy:'M-6 -1Q-24 -9 -20 -36',5.4)
     if(!reach)hand(-20,-36)
     else at(-30,dy,()=>{
       for(let [a,b] of [[-7,1],[-5,5],[-2,7],[3,5],[-5,-4]]){let d='M0 0L'+a+' '+b;line(d,edge,4);line(d,skin,2)}
       circle(0,0,4,skin)
     })
     limb(reach?'M-3 5Q-4 14 8 15':'M-4 4Q-4 14 -14 14');limb(reach?'M6 4L17 6L20 2':'M5 4Q13 13 16 6')
     for(let [a,b] of reach?[[9,15],[20,2]]:[[-14,14],[16,6]])at(a,b,()=>{oval(0,0,4.6,2.9,skin,edge,1.35);line('M-2 -2v1.4M0 -2v1.1','#AD573D',.82)},1,1,-.4)
     oval(0,0,10.4,11.3,grad(0,-6,0,10,'#683039',fur),edge,1.8)
     oval(-2,2,6.1,7.3,grad(0,-3,0,8,'#C07243','#FFCB83'))
     at(reach?-5:-2,-15,()=>{
       for(let v of [-13,13]){circle(v,0,6.2,fur,edge,1.6);circle(v,0,4,'#F9B374');oval(v,.6,2.2,2.6,'#C66646')}
       path('M-14 0Q-15 -11 -5 -13L-8 -17Q-4 -17 0 -14L-1 -18Q4 -17 6 -13Q15 -11 14 1Q13 13 0 13Q-13 13 -14 0Z',grad(0,-15,0,12,'#E38D4C','#984631','#602839'),edge,1.85)
       path('M-11 0C-13 -8 -6 -11 -1 -6C4 -11 11 -8 10 -1Q10 1 8 3Q10 11 -2 11Q-14 10 -11 3Z',grad(0,-8,0,11,'#FFCB83','#FFE4AC','#F9AC69'))
       for(let v of [-6.4,3.8]){
         if(time%3.8<.11){line('M'+(v-2)+' 0q2 2 4 0',edge,1);continue}
         oval(v,0,3.15,3.8,'#FFF9E6')
         oval(v-.75,.65,2.45,3.01,edge);circle(v-1.42,-.45,.91,'#FFF')
         line('M'+(v-2.4)+' -4.3q1.6 -1.7 3.8 -1.1','#783121',1.12)
       }
       line('M-10 -9Q-8 -12 -5 -12M-4 -14L-2 -13M5 -12Q10 -10 11 -7','#FFC079',.95)
       for(let v of [-9,6.6])oval(v,3.6,1.8,.91,'#F38E68A8')
       oval(-1.9,3.2,1.65,1,edge)
       path('M-6 5Q-2 7 3 4Q1 10 -4 8Z',edge)
       oval(-1.55,7.47,1.9,.8,'#FB8271')
     },1,1,(reach?-.37:-.13)+swing*.08)
   })
 })
 for(let j=0;j<13;j++){
  const x=c+(j%2===0?-1:1)*(41+R()*25),y=(j%3===0?y1-R()*99:y2+R()*148),a=.5+R()*.7
  if(friends&&x<c&&y<=y1)continue;glow(x,y,8,8,'#CCFC67',.47);circle(x,y,a,'#E1FF94')
 }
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
    etched('M-15 -8Q-4 -16 16 -8M-5 2L-10 10M5 2Q10 10 5 10Q2 10 4 7','#F1B352',1.45)
    circle(0,-3,5,'#153146');circle(1,-4,2,'#44CBBD')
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
   for(let j=0;j<24;j++)circle((j%2?1:-1)*(36+R()*20),R()*123+9,.34+R()*.69,'#FFC67077')
 })
}


function park(){

 function rivet(x,y,r=1.6){
    circle(x,y,r,'#BB8EC3',ink,1.4);circle(x+.2,y-.5,r*.5,'#F5DFFF')
 } function tower(){
    const metal=across('#181832','#424466','#737995','#40405C','#545675','#ABB9C7','#443753')
    const graphite=across('#1E162F','#423850','#271F3B','#4E4157','#2B233C')
    const red=across('#472257','#823F85','#BE598F','#60316F','#E777AC')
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
          path('M0 0H7L-1 13H-8Z',grad(0,0,0,h,'#D6F3FF','#64BBF9'))
        })
      })
      line('M'+(x+2)+' '+(y+1)+'h'+(w-4),'#D3FAFF91',.8)
    }
    onSides((top,L)=>{
       if(idx===9){
         // Две зеркальные гидростойки. Шланги уходят за кожух.
         rect(-23,87,46,338,3,graphite,ink,2.4)
         for(let j=112;j<L+20;j+=27){
             rect(-21,j,42,18,3,'#20162C',ink,1.8)
             for(let a=1;a<4;a++)line('M-15 '+(j+a*4.4)+'h30','#433663',2.45)
         }
         for(let s of [-1,1])at(0,0,()=>{
            for(let d of [0,4]){
               const p='M24 96C'+(55-d)+' 123 26 151 43 179Q43 205 31 230'
               line(p,ink,5.4)
               line(p,d?'#693C75':'#536088',2.34)
            }
            rect(12,101,16,130,2,grad(12,0,28,0,'#262343','#878CB4','#FAF3EE','#676388','#433652'),ink,2.2)
            line('M24 112V190','#FEEBCE',.7)
            rect(8,177,25,244,3,grad(8,0,33,0,'#30204B','#87488E','#56316C','#30234B'),ink,2.35)
            rect(8,165,25,17,2,graphite,ink,1.86)
            for(let y of [162,173,192,248,255,318]){
              rect(6,y,29,6,1.24,grad(6,0,35,0,'#292047','#665486','#BCACE2','#684B84','#282145'),ink,1.41)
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
               rect(-8,100,16,290,2,grad(-8,0,8,0,'#282640','#8E8FB1','#FFEDCF','#6E6793','#332640'))
               for(let j=114;j<L+16;j+=14){
                 const f=grad(-15,0,15,0,'#392854','#71509F','#ABA6F4','#C7EDFF','#8275C0','#452F6C')
                 path('M-15 '+j+'q-2 -2 0 -7L12 '+(j+4)+'q5 3 2 8Z',f,ink,1.55)
                 line('M-11 '+(j-5)+'l18 7','#E5EFFF7D',1.25)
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
          box(x-4,89,6,340,grad(x-4,0,x+2,0,'#2E2B45','#697B94','#B2BCD4','#47435F'))
          box(x+3,90,1.5,340,'#E6E0ECD5')
       }
       for(let y=121;y<L+10;y+=86){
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
           for(let j=0;j<3;j++){
             const y=top?55-j*6:45+j*6
             const d='M-6 '+y+'l6 '+(top?3:-3)+'l6 '+(top?-3:3)
             line(d,['#544085','#81D2FF','#DDEFFF'][2-j],2.08)
           }
           glow(0,top?55:45,14,13,'#89D4FF',.21)
       }else if(idx===10){
          circle(0,50,12,'#4F366B',ink,1.5);circle(0,50,9.3,'#201529','#9674B0',1.43)
          for(let j=0;j<8;j++){
            const angle=P*(.87+.185*j)*(top?-1:1)
            line('M'+(7*C(angle))+' '+(50+7*S(angle))+'L'+(5.5*C(angle))+' '+(50+5.5*S(angle)),j>4?'#FF5198':'#A4D4FF',1.31)
          }
          line(top?'M0 50l4 5':'M0 50l4 -5','#FD70A9',1.94);circle(0,50,2,'#C2DEFF')
       }else for(let j=0;j<3;j++)line('M-8 '+(44+j*6)+'h16','#19132B',3.1)
       line('M-38 65H33L40 58','#F7BAFEA0',1.5)
       for(let x of [-39,39])marker(x,46)
       rect(-47,12,94,23,3,red,ink,2.65)
       chevron(-37,17,74,13)
       for(let x of [-42,42]){rivet(x,20);rivet(x,27)}
       rect(-49,2,98,12,3,metal,ink,2.4)
       for(let x of [-35,0,35]){
         rect(x-12,1,24,10,2.5,graphite,ink,2)
         box(x-9,3,18,1.5,'#8C8296')
       }
       line('M43 2L47 4V12L44 16V31','#D6ECFFDB',1.46)
       glow(38,13,36,34,'#BC83FF',.19)
    })
    function rimBolt(x,y,r){
      circle(x,y,r,metal,ink,1.72)
      circle(x,y,r*.54,'#292034')
      line('M'+(x-1.5)+' '+(y+1.5)+'l3 -3','#CADEED',1.28)
    }
 }tower()}


 if(idx>=8)park();else if(idx===2)ice();else if(idx===3||idx===1)pine();else if(idx===4||idx===7)temple();else sandGate()
 g.restore()
}

const cache=new Map()
const kinds=[[],[8,9,10],[2,2,2],[3,3,1,3],[4,4,7],[5,6,6]]
let cacheKey='',serial=0,forestSerial=0,jungleSerial=0
function draw(pipe,top,bottom,menu){
 const city=route.current
 if(pipe.x>width+120 || pipe.x+pipe.width < -120)return
 if(city===3 && pipe.forestVariant==null)pipe.forestVariant=menu?forestSerial++%4:(pipe.artVariant??forestSerial++%4)
 if(city===4 && menu && pipe.jungleVariant==null)pipe.jungleVariant=[0,2,1,2][jungleSerial++%4]
 if(city!==3 && pipe.artVariant==null)pipe.artVariant=serial++%kinds[city].length
 const variant=(city===3?pipe.forestVariant:city===4&&menu?pipe.jungleVariant:pipe.artVariant)%kinds[city].length,idx=kinds[city][variant]
 const scale=Math.min(gfxQuality==='high'?3:2,Math.max(1,Math.ceil(viewScale*WORLD_K*renderScale)))
 const key=city*10+scale
 if(cacheKey!==key){cache.clear();cacheKey=key}
 let sprite=cache.get(variant)
 if(!sprite){
   sprite=document.createElement('canvas')
   sprite.width=172*scale;sprite.height=680*scale
   const g=sprite.getContext('2d')
   g.scale(scale,scale)
   paint(g,idx,86,330,350,variant,false,0,0)
   cache.set(variant,sprite)
 }
 const c=pipe.width/2
 // Продлеваем стволы до края на вытянутых экранах, не растягивая кромки.
 for(const upper of [true,false]){
   const edge=upper?top:bottom,len=upper?edge:height-edge
   if(len<-8)continue
   const full=len+30, h=full>300?158:full
   ctx.drawImage(sprite,0,(upper?330-h:350)*scale,sprite.width,h*scale,c-86,upper?edge-h:edge,172,h)
   if(full>300){
     const extra=full-h
     ctx.drawImage(sprite,0,(upper?30:350+h)*scale,sprite.width,(300-h)*scale,c-86,upper?edge-full:edge+h,172,extra)
   }
 }
 if(city===3||city===4){
    const dx=pipe.x+c-(menu?width*.28:owl.x)
    const phase=routeClock+variant*1.41
    if(city===3&&variant!==2&&dx<170&&pipe.takeOff==null)pipe.takeOff=routeClock
    const elapsed=pipe.takeOff==null?0:Math.max(0,routeClock-pipe.takeOff)
    paint(ctx,idx,c,top,bottom,variant,true,phase,menu&&variant%2===1?1:elapsed)
 }
 const heat=typeof crystalRedK==='number'?crystalRedK:0
 if(heat>.01){
    ctx.save()
    ctx.globalAlpha*=heat
    for(const dir of [1,-1]){
      const y=dir===1?top:bottom
      const f=ctx.createLinearGradient(0,y-dir*32,0,y+dir*14)
      f.addColorStop(0,'#ff432000');f.addColorStop(.64,'#ff4023bb');f.addColorStop(1,'#ff511000')
      ctx.fillStyle=f;ctx.fillRect(-3,y-dir*32,pipe.width+6,dir*46)
    }
    ctx.restore()
 }
 if(city===2&&snowJetTime>0)drawJetIce(pipe,-5,top-19,bottom,pipe.width+10,19,heat)
 if(city!==2&&((city!==5&&STORM.wet>.03)||pipe._wet>.03||(typeof waterPipeWet==='function'&&waterPipeWet()>.03)||pipe._w))pipeWater(pipe,top,top-19,bottom,-5,pipe.width+10)
}
return {draw,release(){cache.clear()}}
})()
