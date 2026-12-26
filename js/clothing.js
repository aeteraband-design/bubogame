// Static fabric layers are rasterized once. Motion stays on the owl joints.
const OutfitArt=(()=>{
const finish=(g,path,kind,variant)=>{

g.save();g.clip(path);g.lineCap='round'
const mark=(s,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.stroke(new Path2D(s))}
const band=(x,y,u,v,colors)=>{let l=g.createLinearGradient(x,y,u,v);colors.forEach((c,j)=>l.addColorStop(j/(colors.length-1),c));g.fillStyle=l;g.fillRect(-28,-28,56,56)}
const weave=(angle,step,w,c,dash=[])=>{
g.save();g.rotate(angle);g.setLineDash(dash);g.lineWidth=w;g.strokeStyle=c;g.beginPath()
for(let k=-38;k<38;k+=step){g.moveTo(-38,k);g.lineTo(38,k)}
g.stroke();g.restore()}
const grain=(count,size,top,bottom)=>{
let n=329;const r=()=>((n=n*16807%2147483647)/2147483647)
for(let j=0;j<count;j++){g.fillStyle=j%2?'#ffffff22':'#19062b25';g.fillRect(-17+r()*32,top+r()*(bottom-top),size*(.6+r()),size)}}
switch(kind){
case 'glass':
band(-5,-6,5,6,['#ffffff23','#ffffff00','#fff0','#ffffff0a','#a7ffff44'])
mark('M-6.2 1.4Q-4.9 5.7 -.35 6.05','#ffffff58',.19)
mark('M.45 -6.12Q3.1 -6.27 4.65 -5.35','#ffffff87',.25)
break
case 'knit':
weave(-.45,.64,.19,'#ffffff23',[.34,.26]);weave(1.09,.92,.16,'#7c164925')
break
case 'hat':
if(variant===3){weave(-.34,.58,.21,'#8a35042e',[.69,.2]);weave(1.23,.9,.16,'#ffffff48')}
else if(variant===1){weave(1.29,.48,.12,'#ffffff29');band(-12,-16,1,-20,['#16216b11','#ffffff1c','#fff0','#0002'])}
else grain(2100,.14,-23,-6)
break
case 'ribbon': weave(1.3,.46,.12,'#ffffff23');band(-11,-15,2,-17,['#16033328','#fff2','#fff0','#22083726']);break
case 'pants':
if(variant===1){weave(.13,.51,.14,'#1959ab26');weave(1.43,.57,.13,'#ffffff23')}
if(variant===3){weave(-.15,.59,.19,'#fff4',[.08,.54]);band(-6,13,11,11,['#fff0','#fff2','#68053222'])}
if(variant===4){weave(.06,1.22,.13,'#04423840');weave(1.63,1.22,.13,'#04423840');grain(860,.14,8,18)}
if(variant===5){weave(.51,.43,.12,'#ffffff23');weave(-.51,.45,.1,'#24133f44')}
break
case 'tie':
weave(-.54,.35,.095,'#ffffff36')
band(-1.5,2,1.5,2,['#15042244','#ffffff32','#fff0','#16073335']);break
case 'bow':
weave(.47,.37,.11,'#ffffff3d')
band(-5,0,4,0,['#fff2','#fff0','#240e3b40','#fff0','#ffffff23']);break
case 'shoe':
if(variant===2) {weave(.1,.42,.13,'#fff4');weave(1.6,.41,.13,'#16092f33')}
else if(variant===3)weave(.25,.36,.13,'#b3ecff5c',[.1,.25])
else grain(320,.105,-1,3)
band(0,-.6,0,2.4,['#1e103c18','#fff2','#21033733']);break
case 'leather':if(variant===3)break;grain(520,.13,4,10);break
}
g.restore()}
const decorate=(g,k,variant)=>{
g.save();g.lineJoin=g.lineCap='round'
const ink='#1e0a3b',iv='#fff4cd',au='#ffbf34',red='#ed3547',navy='#253164',p=(s,f,b=ink,w=.78)=>{let a=new Path2D(s);if(f){g.fillStyle=f;g.fill(a);finish(g,a,k==='shoe'?'shoe':s.startsWith('M-12.5')?'ribbon':'hat',variant)}if(b){g.strokeStyle=b;g.lineWidth=w;g.stroke(a)}}
if(k==='shoe'){
let i=variant
if(i===1){
p('M-3.1 1.48Q1 1.95 5.3 1.22Q5.3 3.2 3.5 3.2H-2Q-3.3 3.2 -3.1 1.65Z','#f3ac4b',ink,.65)
p('M-2.65 -1L-1.75 1.65H-.47L-1.18 -1ZM.72 -1L1.3 1.66L2.67 1.53L2.25 -1Z','#14cec5',ink,.45)
}else if(i===2){
p('M-3 -2H1.5L2.5 -.2Q6 -1 6 1.7H-3Z',red)
p('M3.3 -.35Q6 -.65 6 1.7H3.9Z',iv,ink,.45)
p('M0 -.5L-.7 .7M1.45 -.5L.8 .7',null,iv,.46)
p('M-3.2 1.18H6.1Q6.2 2.7 4.9 2.7H-2.5Q-3.4 2.55 -3.2 1.18Z',iv,ink,.58)
}else if(i===3){
p('M-3.1 -2H.55L2 -.75C4.9 -1 6.65 -.5 6.45 1.65L5 2.4H-3.15Z','#1279d9')
p('M-3 -.85L-1.6 .1L-2 1.66H-3Z','#34dafa',null)
p('M-.7 -.46L-1.3 .91M.85 -.42L.24 .92M2.4 -.36L1.81 .98',null,'#bfff44',.58)
p('M3.3 .1Q4.55 -.28 5.14 .55',null,'#80eaff',.48)
p('M-3.4 1.25Q3 1.99 6.45 1.04Q6.6 3.4 1.7 2.92L.4 2.56L-1 2.95H-3Z',iv,ink,.56)
}else if(i===4){
p('M-3.1 -3H1.85L2.4 -.8Q6.2 -1.2 6.2 1.95H-3.1Z','#ca6328')
p('M-1.2 -.65H1M-1.2 .52H1',null,'#ffde81',.43)
p('M3.44 .04Q4.5 -.2 5 .45',null,'#ffbc68',.45)
p('M-3.35 1.35H6.3L6 2.6H-3.25Z','#4a2035',ink,.64)
p('M-2.4 2.7h1M.35 2.7h1M3.2 2.7h1',null,ink,.68)
}else{
p('M-3.05 1.5H-.25V3.1H-2.85Z','#864431',ink,.55)
p('M-3.12 -2H.7L1.94 -.5C5.7 -1.78 7.1 1.4 5.36 2.28Q3.4 3.24 .7 2.27L-.86 1.96H-3.1Z','#712e44',ink,.72)
p('M-2.95 1.61H-.55Q3.6 3.03 5.58 1.68',null,'#f8af59',.41)
p('M-.94 -.46L.88 -.61L1.18 .77L-.77 .88Z',au,ink,.36)
p('M2.77 .03Q4 -.34 4.65 .3',null,'#ffc4a5',.51)
}
}else{
const i=variant,shade=(a,b)=>{let l=g.createLinearGradient(-7,-22,-3,-9);l.addColorStop(0,a);l.addColorStop(1,b);return l}
if(i<4){
const f=[0,shade('#475999','#18204f'),shade('#d47639','#78263a'),shade('#fff491','#ffac30')][i]
p(['','M-11 -9L-16 -19Q-10 -23.8 -1 -24L1.7 -13Z','M-11 -9C-17 -21 -3 -26 0 -18L2 -13Z','M-11 -9L-14 -16Q-8 -21 0 -21L2 -13Z'][i],f)
p(['','M-12 -18.3L-10.7 -15','M-10.8 -15Q-10.6 -17 -9 -18','M-10.9 -16.3L-10.5 -15.4'][i],null,[0,'#93aaff','#ffbd6e',iv][i],1.05)
p('M-12.5 -12.5Q-7 -17.5 1 -17L2 -13.1Q-5 -13 -11 -9Z',[0,red,navy,'#009c99'][i],ink,.64)
p('M-14 -8.8Q-6 -16.5 5.5 -14.5Q8.5 -13.8 8 -11.7Q7.8 -10.6 6 -10.8Q-3 -12.6 -12.6 -6.3C-14.4 -5.2 -15.7 -7.2 -14 -8.8Z',f)
p('M-12.4 -8.5Q-9 -11 -6 -11.8',null,[0,'#8596d8','#ffac62','#fff9c5'][i],.6)
}else if(i===4){
p('M-11 -6.6L-12.4 -16.5Q-8 -20.6 -1.8 -20.2L4 -11.7Q-3.6 -12.5 -11 -6.6Z',shade('#ff694a','#ce1041'))
p('M-6.7 -18.9Q-14.9 -20 -15 -12.6',null,ink,.85)
p('M-16 -13.7H-14L-13.2 -9.7Q-15 -9 -17 -10Z',au)
p('M-10 -15.7L-9.6 -12.1',null,'#ffb27a',1)
}
}
g.restore()}
const pattern=(g,path,i,c)=>{
g.save();g.clip(path);g.fillStyle=g.strokeStyle=c;g.lineWidth=.48
if(i===3){g.stroke(new Path2D('M-2 1L0 2.5L2 1M-2 3.5L0 5L2 3.5'))}else if(i===2||i===5){for(let y=-3;y<8;y+=1.67)for(let x=-5+(y+3)%2;x<5;x+=1.8){g.beginPath();g.arc(x,y,.33,0,7);g.fill()}}
else for(let j=-14;j<25;j+=i===4?2:2.6){g.stroke(new Path2D('M-16 '+(j-9)+'l32 18'));if(i===4)g.stroke(new Path2D('M-16 '+(j+9)+'l32 -18'))}
g.restore()}


const clothes=(g,v,over,variant)=>{
g.save();g.lineJoin='round';g.lineCap='round';
const d='#1e0a3b',cream='#fff4cc',gold='#ffbe36';
let n=variant-1,t=variant,base=[v===4?'#d72153':'#fa324f','#174593','#e83576','#15bc99','#6d219e','#ffad18'][n],accent=['#ffba39','#7ffaff','#fff7cb','#fff697','#ee96ff','#701644'][n]
if(v===3&&n){base=['','#29213d','#ffbf27','#29dafa','#97ef39'][n];accent=['','#ffc94d','#95213e','#125bba','#ff4b78'][n]}
const draw=(p,f,b=d,w=.72)=>{let a=new Path2D(p);if(f){g.fillStyle=f;g.fill(a);if(n>0&&!(v===3&&(n===3||n===1||n===4))&&f===base&&p.length>45&&v>=3)pattern(g,a,n,accent);if(v>=3&&(f===base||f===accent))finish(g,a,v===4?'tie':'bow',variant)}if(b){g.strokeStyle=b;g.lineWidth=w;g.stroke(a)}}
if(v===1){const [body,belt,light,x,y,angle]=['M-15 5Q-2 9 13.15 6C14.15 13.6 9.35 17.95 3 17.65C-5 17.8 -14.2 14.6 -15 5Z','M-15 4Q-1 8.5 13.1 5.1L13.2 7.75Q-1 11.4 -14.8 6.7Z','M-13 5.4Q-1 9.1 12 6.15',6.6,7.6,-.13]
g.save();g.clip(new Path2D(body));g.fillStyle=['','#39b9ff','#2766b6','#f84446','#2ab887','#70308f'][t];g.fillRect(-18,1,36,19)
if(t===1)draw('M-12 3Q-15 13 -7 19H-3Q-11 13 -8.3 3ZM-4 3Q-6 13 -2 19H1.5Q-2 12 0 3ZM4 3Q6.3 11 3 19H6.5Q10.6 11 8 3Z','#fffbea',null)
if(t===2){
const wash=g.createLinearGradient(-13,10,12,8)
;['#092e6380','#2556a000','#16388233','#89c6ff7a','#13438b55'].forEach((c,j)=>wash.addColorStop(j/4,c))
g.fillStyle=wash;g.fillRect(-16,4,32,15)
for(let k=-22;k<23;k+=.59)draw('M'+k+' 7l-6 12',null,'#b2dcff33',.17)
}
if(t===2){draw('M-8.8 9.46Q-5.8 10 -2.25 9.97L-2.52 13.45L-4.9 14.72L-7.94 13.04Z','#20539c','#102e6c',.49)
draw('M-8 10.37Q-5.4 10.85 -2.93 10.75M-7.42 11.6Q-5.5 11.8 -5.08 12.86Q-4.53 11.94 -3.38 11.87',null,'#ffbe61',.31)}
if(t===2){
const seam='M-.55 8Q-1.4 13 .72 18'
draw('M6.4 8.6Q5.67 14.15 -.25 13.85',null,'#103971',.76)
draw('M5.74 9.2Q4.93 13.37 .33 13.25',null,'#ffcb78',.3)
draw('M4.51 10.28h-.05M.7 12.5h-.05',null,'#ffbc5d',.54)
draw(seam,null,'#103971',1.14)
g.save();g.setLineDash([.68,.7]);g.lineDashOffset=-.2;draw(seam,null,'#ffcb78',.3);g.restore()}if(t===3)draw('M-12 7Q-10 14 -5 17M-9.6 7Q-8 14 -2.5 17.5',null,cream,.92)
if(t===4){
draw('M-9.8 9.7L-3.1 10.1V14.9L-8.4 14.3Z','#127865',d,.45)
draw('M-9.8 9.7L-3.1 10.1V11.4L-6.2 12L-9.4 11.1Z','#58d6a1',d,.38)}
if(t===5)pattern(g,new Path2D(body),4,'#ef95b5')
if(t!==2)finish(g,new Path2D(body),'pants',variant);let a=g.createLinearGradient(0,8,0,18);a.addColorStop(0,'#16075322');a.addColorStop(.38,'#22005900');a.addColorStop(1,'#240a7a88');g.fillStyle=a;g.fillRect(-18,3,36,17);g.restore();draw(body,null,d,.94)
draw(belt,['','#a53426','#6a3728','#fff5dc','#163f45','#311544'][t],d,.8);if(t!==2)finish(g,new Path2D(belt),'leather',variant);draw(light,null,t===1?'#f47b3a':t===3?'#ed3547':'#ffffff66',.51)
if(t===2)draw('M-1.4 5.96L.28 6.03L.2 9.56L-1.54 9.44Z','#4186ce','#102e6c',.43);if(t===3)draw('M4 11.5L5.7 8.3L7.8 11.1',null,cream,.65)
else { g.save();g.translate(x,y);g.rotate(angle);draw('M-2.37 -1.67H2.37V1.67H-2.37Z',gold,d,.5);draw('M-1.28 -.72H1.28V.72H-1.28Z','#823429',null);g.restore() }
g.restore();return}
if(v>=3){
g.translate(8.53,2.95);g.rotate(-.19)
if(!over&&v===3)draw("M-1.6 -1.99Q.6 -2.91 3.17 -3.53L3.68 .15L-1.6 .8Z",d,null)
if(!over){draw('M-6.2 -3L-.57 -1L-.1 .78L-2.37 2.19Q-2.53 2.3 -2.72 2.14Q-4.53 .99 -6.08 -.53Z','#c4d2fa',d,.5)
draw('M-5.67 -2L-.72 -1L-.56 .53L-2.51 1.65Z','#fff8ef',null)}
}
if(v===3&&over){g.translate(-.03,.72);g.scale(.86,.7)
draw(over?'M0 -1Q-5.67 -3.49 -5.67 -1.11L-5.67 1.21Q-5.67 3.65 0 .91Q4.61 3.66 4.42 1.28L4.19 -.34Q4.08 -2.55 3.08 -2.36L0 -1Z':'M0 -1.79Q-5.65 -4.18 -5.65 -1.41L-5.65 1.26Q-5.65 3.69 0 .91Q4.62 3.71 4.49 1.33L4.19 -.9Q3.89 -3.95 2.71 -3.58Z',base,d,.68)
if(!n)draw('M-3.85 -.81L-2 .15M3.25 -.64L2 .15',null,'#ffb172',.54);else if(n===4)draw('M-4.1 -1.6L-4.1 1.8M3 -1.8L3.2 1.7',null,'#248a47',.72);else if(n===1||n===3)draw('M-4 -1.05L-2 0L-4 1.15M3.25 -.94L2 0L3.43 1.23',null,n===1?'#9c91c5':'#e0ffff',.44)
draw('M-1 -1H1Q2 0 1 1.42H-1Q-2 0 -1 -1Z',accent,d,.56)}
if(v===4&&!over){
draw('M.5 -1.8L2.98 -1.82Q3.38 .67 3.14 1.16Q2.62 1.77 1.86 1.86L.64 .94Z','#cfdbff',d,.48)
draw('M1 -.61L2.67 -.6L2.88 .75L1.86 1.45L.8 .83Z','#fff8ef',null)
g.save();g.translate(.07,1.42);g.rotate(.195);g.scale(1.09,1.025)
draw('M-.62 -.5Q-.81 2.2 -1.74 5.12L-.1 6.94L1.57 5.27Q.78 2.32 .62 -.5Z',base,d,.65)
if(!n)draw('M-.76 2.93L.65 2.12M-1.11 5.3L.96 4.08',null,'#ffaf43',.56);g.restore()
draw('M-2.05 -.98Q0 -1.4 2.05 -1.35L1 1.78L-.96 1.94Z',n?base:'#fa4546',d,.65)}
g.restore()}
const clipTemple=(g,lens)=>{g.save();let mask=new Path2D(lens);mask.rect(-40,-40,80,80);g.clip(mask,'evenodd')}
const newFrames=(g,index,rim,standalone)=>{
g.save();g.translate(5.2,-4);g.lineCap=g.lineJoin='round'
const ink=standalone?'#15062f':owlLook.plumage.ink
const [defaultColor,top,mid,low,shape]=[
['#6affbd','#064642ec','#009f86ae','#ccff6ad9','M-8.8 -4.7Q-8.9 -6.9 -6.2 -7L5.5 -7Q8 -7 8.2 -4.5L7.8 3.6Q7.5 7 4 7H-4Q-7.5 7 -8 3.6Z'],
['#ff89be','#841056dd','#fc2767a6','#ffa5aee9','M0 -6.75C-3.8 -10.65 -9.15 -7.5 -8.55 -2.35C-8.1 2.45 -3.95 6 -.72 8Q0 8.45 .72 8C3.95 6 8.1 2.45 8.55 -2.35C9.15 -7.5 3.8 -10.65 0 -6.75Z'],
['#ffcd56','#2f136bee','#7828dda9','#ffa9ebdf','M-.78 -9.7Q0 -10.87 .78 -9.7L4.04 -5.57L9.55 -4.45Q10.9 -4.15 10 -3L6.56 2.08L7.18 7.24Q7.34 8.73 5.94 8.35L0 6.84L-5.94 8.35Q-7.34 8.73 -7.18 7.24L-6.56 2.08L-10 -3Q-10.9 -4.15 -9.55 -4.45L-4.04 -5.57Z']
][index]
rim ||= defaultColor
const lens=new Path2D();lens.addPath(new Path2D(shape),new DOMMatrix().scale(1));const arm=new Path2D('M-7 -2.7 Q-12 -3.4 -17.5 -1.6')
function line(p,c,w){g.strokeStyle=c;g.lineWidth=w;g.stroke(p)}
if(standalone||owlLook.hat.id!=='dj'){clipTemple(g,lens);line(arm,ink,2.4);line(arm,rim,.92);g.restore()}
const fill=g.createLinearGradient(0,-7,0,7);[top,mid,low].forEach((v,i)=>fill.addColorStop(i*.5,v))
g.fillStyle=fill;g.fill(lens);line(lens,ink,2.4);line(lens,rim,1.05)
finish(g,lens,'glass');g.clip(lens);line(new Path2D('M-7 2L0 -7'),'#ffffff85',1.25);line(new Path2D('M-5 4L2 -5'),'#ffffff99',.5)
g.restore()}
const cache=new Map();
const bounds={hat:[-26,-32,48,32],neck:[-4,-6,26,24],pants:[-18,2,34,18],shoes:[-10,-9,21,18]};
function paint(g,slot,item,front){
    if(item.id==='cap')drawOwlHat(g,'cap');
    else if(slot==='hat'||slot==='shoes')decorate(g,slot==='hat'?'hat':'shoe',item.styleNo);
    else clothes(g,slot==='pants'?1:item.bow?3:4,front,item.styleNo);
}
function draw(g,slot,item,front=false){
    if(!item?.styleNo&&item?.id!=='cap')return;
    const key=item.id==='cap'?'cap:'+owlLook.plumage.ink:front?item.id+':front':item.id;
    const [x,y,w,h]=bounds[slot];
    let c=cache.get(key);
    if(!c||c.isContextLost?.()){
        const tile=document.createElement('canvas');tile.width=w*8;tile.height=h*8;
        c=tile.getContext('2d');
        if(!c||c.isContextLost?.()){
            // Пока отдельный холст недоступен, рисуем ту же вещь прямо на сове.
            g.save();paint(g,slot,item,front);g.restore();
            return;
        }
        // Слой одежды может потерять рисунок независимо от основного холста.
        const invalidate=()=>{if(cache.get(key)===c)cache.delete(key)};
        tile.addEventListener('contextlost',invalidate);
        tile.addEventListener('contextrestored',invalidate);
        c.scale(8,8);c.translate(-x,-y);
        paint(c,slot,item,front);
        cache.set(key,c);
    }
    g.drawImage(c.canvas,x,y,w,h);
}
return {draw,frames:newFrames,clipTemple,finish,release:()=>cache.clear()};
})();
