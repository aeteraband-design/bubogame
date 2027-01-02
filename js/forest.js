// Встречи Ночного леса. Положение для касания и рисунка вычисляется одинаково.
const forestLife=(()=>{
 const size=.61;
 const {sin,cos,PI}=Math, pick=n=>Math.floor(FlightDice.draw('wild')*n);
 let idleIn=4+pick(3),next=9+pick(10),cone=null,coat=0;
 // Один бюджет для дороги и белок. Пропущенные грибы не копятся.
 function mushroomDue(){
    const f=topicFlight();
    return f.question >= (f.nextMushroom||5) && f.question<99 && routeEffects.active()!==3;
 }
 function reserveMushroom(){
    const f=topicFlight();
    f.nextMushroom=f.question+5+pick(2);
 }
 function cap(){
    // Цельная ножка в три четверти, с тенью от шляпки и лёгкой бахромой.
    const stem=ctx.createLinearGradient(-5,7,5,8);
    stem.addColorStop(0,'#AE573D');stem.addColorStop(.32,'#FFE2A3');
    stem.addColorStop(.58,'#FFF5D4');stem.addColorStop(1,'#CC794B');
    path('M-3 -3Q-.3 4 -4 9C-8 15 1 16 4 13Q6 11 4 7Q2 3 3 -3Z',stem,ink,1.25);
    path('M-4 12Q-1 14 4 11Q2 15 -4 12','#E2A463',null);
    path('M-1 7Q-2 9 -2.6 10',null,'#FFFFEA',.82);
    path('M-2 2Q-2 4 -4.7 5.2Q-4 7 -2 6Q0 8 1 6Q4 7 4.8 5Q2 4 2 1',gradient(1,6,'#AE573D','#FBC182','#FFF7D0'),'#7B3B30',.85);
    // Вид сбоку. Передний край перекрывает ножку, низ шляпки скрыт.
    path('M-13 -2C-11 -7 -7 -15 1 -15C7 -15 11 -8 13 -3Q14 -.5 11 .2C6 1.5 -5 2.2 -11 1Q-14 .5 -13 -2Z',gradient(-15,17,'#FF9350','#F83132','#A50C2B'),ink,1.4);
    path('M-11 -4Q-7 -12 0 -13',null,'#FFB765',1.35);
    for(const [x,y,r] of [[-8,-4.7,1.65],[-4,-9,1.15],[-1,-5.7,1.88],[2,-11.7,1.36],[6,-7.2,1.68],[10,-4.3,.86]]){
       oval(x,y+.58,r,r*.79,'#AD2933');oval(x,y,r,r*.8,'#FFFADE');
    }
 }
 const chase=[];
 function reset(flight){
    // ШАЗАМ сбрасывает опасности каждый кадр. Безопасная погоня живёт до ухода за край.
    if(flight)chase.length=0;
    cone=null;
    if(flight){idleIn=4+pick(3);next=9+pick(10);}
 }
 function visit(p,quiet=0,decorPick=pick){
    const flight=topicFlight();
    if(flight.hazard?.key!=='forest-1'){
       const kinds=['hive','web','hive','hive','web','hive','hive'];
       flight.hazard={key:'forest-1',plan:flightHazardPlan([2,2,3],i=>kinds[i])};
    }
    const plan=flight.hazard.plan;
    const point=plan.find(a=>!a.done && a.at<=flight.question);
    const phase=FlightDice.draw('wild')*6,side=pick(2)?1:-1;
    if(point && !p.pickup && !pipes.some(g=>g.life?.point===point)){
       if(point.kind==='web')return {point,spider:3,action:true,upper:!!pick(2),side,flank:pick(5)<2,phase};
       // Номер встречи фиксирован в плане темы, независимо от попаданий и прошлых побед.
       const i=plan.filter(a=>a.kind==='hive').indexOf(point);
       const variant=i>=3 ? (i===3 && plan.length===7 ? 2 : 3) : (i===1 || i===2) && flight.wins%2 ? 3-i : i;
       const style=p.forestVariant=[2,1,0,3][variant];
       const anchor=routeGates.bough(true,style);
       return {point,hive:true,action:true,variant,side:anchor.side,anchor,bees:mounts[variant].guards,
          depth:mounts[variant].depth+pick(26),phase};
    }
    // Мирная встреча не занимает слот броска. Оставляем место до следующей белки.
    --next;
    --idleIn;
    // Зрители не занимают свободную ветку, на которой уже пора сыграть встречу.
    const idle=idleIn<=0 && !quiet && (next>=5 || next<=-5 && !!p.pickup);
    if((!idle && (next>0 || p.pickup)) || point || pipes.some(g=>g.life?.point && g.x>owl.x))return;
    // Оставляем место кисточкам и хвосту даже при приближении камеры.
    const bounds=pipeVerticalBounds(p.gap);
    const above=p.top-bounds.min+19,below=bounds.max-p.top+19;
    const options=[];
    for(const upper of [true,false]){
       for(let style=0;style<4;style++){
          // Мирная белка садится только на уже выбранный пень. Его силуэт участвует в столкновениях.
          if(idle && style!==(p.forestVariant??p.artVariant??0)%4)continue;
          const a=routeGates.bough(upper,style);
          if(upper ? above>=a.y+43 : below>=a.y+5)options.push({upper,style,...a});
       }
    }
    if(!options.length)return;
    const select=idle?decorPick:pick;
    if(idle)idleIn=32+select(15);
    else next=15+pick(12);
    const launch=options.filter(a=>a.side<0);
    const pool=!idle && launch.length && mushroomDue()?launch:options;
    const a=pool[select(pool.length)];
    p.forestVariant=a.style;
    const angry=!idle && pick(3)===0;
    const gift=!idle && a.side<0 && !p.pickup && !cone && (angry ? pick(2)===0 : mushroomDue() && pick(5)!==0);
    if(gift && !angry)reserveMushroom();
    let move=gift?5:select(4);
    // Для второй ветки и дуги прыжка нужно место над панелью.
    if(move===0 && (a.upper?above<a.y+121:below<a.y+52))move=1;
    return {squirrel:true,side:a.side,upper:a.upper,gift,angry:gift&&angry,action:gift,
       phase,coat:coat++%3,anchor:a,move,age:0};
 }
 // Четыре яруса или больше, подвес на штатном сучке пня.
 const mounts=[
    {depth:26,guards:1,swarm:4,k:.78,widths:[11,17,19,14],hole:-3},
    {depth:71,guards:2,swarm:6,k:.91,widths:[10,15,19,21,19,13],hole:4},
    {depth:59,guards:2,swarm:6,k:.9,widths:[12,19,22,19,11],hole:0},
    {depth:92,guards:3,swarm:8,k:1.1,widths:[9,13,16,18,19,16],hole:-5}
 ];
 function position(l,top,bottom){
    const m=mounts[l.variant],size=m.k;
    const maxDepth=bottom-top-78-34*size;
    const depth=Math.min(l.depth,maxDepth);
    const {x:bx,y:by,angle,r}=l.anchor;
    const pivot=-by-7*sin(angle)+r*cos(angle)+2;
    const knotX=(bx-7*cos(angle)-r*sin(angle))*l.side;
    const swing=l.swing||0;
    const a=sin(routeClock*2+l.phase)*.038+swing*.46*sin((1-swing)*14);
    const length=depth-pivot;
    return {x:knotX+sin(a)*length,y:top+pivot+cos(a)*length,a,length,knotX,pivot};
 }
 function guards(l,fn){
    const m=mounts[l.variant];
    for(let i=0;i<l.bees;i++){
       const t=routeClock*2.7+l.phase+i*2*PI/l.bees;
       fn((m.k*21+11)*cos(t),(m.k*4*m.widths.length+9)*sin(t)+3*sin(4*t),-sin(t)>0?1:-1);
    }
 }
 function buzz(){
    const a=AudioFX;
    if(a.ctx?.state!=='running'||a.isSfxMuted)return;
    const t=a.ctx.currentTime;
    for(const f of [171,179,187])a._toneSweep(t,.48,f,f*1.26,380,1400,.017,'sawtooth',.7);
 }
 // Шишка отрывается на разгоне, до полного разгибания лап.
 function releaseAt(l){return l.angry?29:32}
 function tick(sq,dt,transit=false){
    for(let j=chase.length-1;j>=0;j--){
       const b=chase[j];b.age+=dt;
       if(b.age>=(b.duration||138))chase.splice(j,1);
       else routeEffects.followBee(b,dt);
    }
    if(cone){
       const b=cone,u=(b.age+=dt)/54;
       // В начале броска шишка опережает движущуюся ветку и кисти.
       // До сближения с совой возвращается на обычную траекторию.
       const lead=b.angry && b.age<32?.12*(1-Math.exp(-b.age/4))*(1-ease(b.age/32)):0;
       b.x=b.x0+(b.to-b.x0)*(u+lead);
       b.y=b.y0+(b.target-b.y0)*u+4*b.arc*u*(u-1);
       if(!transit&&Math.hypot(b.x-owl.x,b.y-owl.y)<owl.radius+9){
          cone=null;
          if(!b.angry)catchMeal('icecream',b.x,b.y);
          else if(!shazamBusy() && invulnerableTime<=0 && shieldTime<=0){
             spawnFlyingArrivalFX(b.x,b.y,'heart',HALF_HEART_LOSS,'#FF6977','fa-heart');
             if(lives<=.5){handleRunFailure('В сову попала шишка');return}
             lives-=.5;invulnerableTime=70;cityMarkDamage();updateLivesHUD();
             Haptics.hit();StorageManager.save();
          }
        }else if(u>1.55 || b.y>height+16){
          if(!transit&&b.angry&&!shazamBusy()&&invulnerableTime<=0&&shieldTime<=0)FlightRing.add('dodge',1.5,b);
          cone=null;
       }
    }
    for(const p of pipes){
       const l=p.life;
       if(!l || p.lifeCity!==3)continue;
       const c=p.x+p.width/2,top=p.top+sq,bottom=p.top+p.gap-sq;
       if(!transit && l.point && !l.point.done && c<=width-36){
          l.point.done=true;StorageManager.save();
       }
       if(l.squirrel){
          if(c+l.side*45<width-10 || l.wind!=null)l.age=(l.age||0)+dt;
          if(!transit && l.gift && l.wind==null && c-62-owl.x<Math.min(186,width-owl.x-20))l.wind=0;
          if(l.wind!=null){
             l.wind+=dt;
             if(!transit && l.wind>=releaseAt(l) && !l.thrown){
                l.thrown=true;
                const when=releaseAt(l),hand=arm(l,when),{x,y,tilt}=pose(l,top,bottom,when);
                const x0=c+l.side*(x+size*(cos(tilt)*hand.x-sin(tilt)*(hand.y+1)));
                const y0=y+size*(sin(tilt)*hand.x+cos(tilt)*(hand.y+1));
                cone={angry:l.angry,side:l.side,angle:l.side*(tilt+hand.a+.04),age:0,x0,y0,x:x0,y:y0,to:owl.x,target:owl.y,arc:Math.min(49,y0*.28)};
             }
          }
          continue;
       }
       if(!l.hive)continue;
       if(l.swing)l.swing=Math.max(0,l.swing-dt/72);
       if(transit||l.done)continue;
       const h=position(l,top,bottom),x=c+h.x,y=h.y;
       warnHazard('hive',l,x,y);
       if(flightHeld)return;
       const dx=owl.x-x,dy=owl.y-y;
       if(dx>65){
          l.done=true;
          if(!shazamBusy() && invulnerableTime<=0)pfAwards.event('hiveClean');
          continue;
       }
       if(dx< -120)continue;
       const dist=Math.hypot(dx,dy);
       if(!l.buzz && dist<112){l.buzz=true;buzz()}
       const m=mounts[l.variant],rx=Math.max(...m.widths)*m.k,ry=(6+3.85*(m.widths.length-1))*m.k;
       let hit=Math.hypot(dx/(rx+owl.radius),dy/(ry+owl.radius))<1;
       guards(l,(a,b)=>{if(Math.hypot(dx-a,dy-b)<owl.radius+4)hit=true});
       if(!hit)continue;
       l.done=true;l.swing=1;
       if(shazamBusy()){
          l.awake=true;
          for(let j=0;j<m.swarm;j++)chase.push(routeEffects.pursuer(x,y,j));
          continue;
       }
       if(invulnerableTime>0||routeEffects.active())continue;
       l.awake=true;
       routeEffects.start({x,y,swarm:m.swarm});
       spawnFlyingArrivalFX(owl.x,owl.y,'other',routeEffects.names[3]+'!','#ffd785','fa-bug');
    }
 }
 const ink='#301729',cream='#FFE4AC',rust='#B74222';
 function path(d,fill,stroke=ink,w=1.5){
    const p=new Path2D(d);
    if(fill){ctx.fillStyle=fill;ctx.fill(p)}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke(p)}
 }
 function oval(x,y,w,h,fill,stroke=null,a=0){
    ctx.beginPath();ctx.ellipse(x,y,w,h,a,0,PI*2);ctx.fillStyle=fill;ctx.fill();
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.35;ctx.stroke()}
 }
 function gradient(y,h,...colors){
    const g=ctx.createLinearGradient(0,y,0,y+h);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
 }
 function at(x,y,a,k,fn){
    ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(k,k);fn();ctx.restore();
 }
 function hive(l,c,top,bottom){
    const {x,y,a,length,knotX,pivot}=position(l,top,bottom),m=mounts[l.variant];
    const b=l.anchor;
    ctx.save();ctx.translate(c+b.x*l.side,top-b.y);ctx.scale(l.side,1);ctx.rotate(b.angle);
    for(const u of [-8.6,-5.4]){
       const loop='M'+(u-.9)+' '+(-b.r)+'Q'+(u+2.6)+' 0 '+u+' '+b.r;
       path(loop,null,'#3A1D29',4.2);path(loop,null,'#C77B36',2.45);
       path('M'+u+' '+(1-b.r)+'l.7 4',null,'#FFDB86',1.2);
    }
    ctx.restore();
    at(c+x,y,-a,m.k,()=>{
       const stem='M0 '+(-length/m.k)+' Q-2 -26 0 -12';
       path(stem,null,ink,3.8/m.k);path(stem,null,'#C38846',1.85/m.k);
       const cap=-6-(m.widths.length-1)*3.85;
       oval(0,cap,3,2,'#E29A48',ink);
       for(let j=0;j<m.widths.length;j++){
          const w=m.widths[j],v=(j-(m.widths.length-1)/2)*7.7;
          at(0,v,0,1,()=>{
             const d='M-'+w+' 0Q-'+w+' -7 0 -7Q'+w+' -7 '+w+' 0Q'+w+' 6 0 6Q-'+w+' 6 -'+w+' 0Z';
             path(d,gradient(-7,13,'#FFE576','#FFB029','#CE5F17'),'#572420',1.45);
             oval(-w*.54,-2.3,w*.21,1,'#FFF5B2',null,-.22);
          });
       }
       oval(m.hole,5,6.6,7.3,'#FFD55E');oval(m.hole,4,5.6,6.4,'#512122');oval(m.hole,5,4.6,4.8,ink);
    });
    oval(c+knotX,top+pivot-1,2.7,2.3,'#CF8139',ink);
    oval(c+knotX-.55,top+pivot-1.6,1.35,.61,'#FFDB86');
    if(!l.awake)guards(l,(dx,dy,f)=>routeEffects.drawBee(c+x+dx,y+dy,.82,f,routeClock));
 }
 function pine(){
    const scales=pine.scales??=[
       [1,10.5,.1,.76],[-2.2,7.3,.29,.88],[3.6,6.8,-.25,.84],
       [-5.3,2.4,.46,.88],[6.1,2,-.44,.86],[.3,3.8,.05,1.08],
       [-6.6,-2.8,.53,.88],[6.3,-3.3,-.56,.84],[-2.8,-1.7,.18,1.04],[3,-2,-.19,1],
       [-5.1,-7.3,.38,.84],[4.3,-7.8,-.45,.84],[-.6,-6.8,.08,1.03],[-.8,-10,.12,.71]
    ];
    const shell=pine.shell??=new Path2D('M-3.5 .4Q-2.8 -3.4 0 -4.1Q2.6 -3.6 3.5 .2C4.4 3.8 1.7 2.8 .2 3.7C-1.6 3 -4.3 4 -3.5 .4Z');
    ctx.lineJoin='round';
    path('M-2 -10Q-1.5 -12 -3 -14Q-2 -15.7 -.3 -15Q1 -13 .8 -10Z','#BB7C3A',ink,1.2);
    path('M-1 -12C-8.5 -12 -11 -4 -8 3C-6 8 -2 14 1 14C4.3 14 9.6 4 9 -3C8.7 -8 5 -12 -1 -12Z','#502122');
    path('M-3 -13Q-8 -17 -11 -14Q-9 -10 -3 -13','#729648',ink,1.05);
    path('M-2 -12L-7 -14',null,'#F9DB70',.8);
    const sun=gradient(-3,6,'#792C1D','#C05A26','#FFB85A');
    const shade=gradient(-3,6,'#54212A','#90361B','#DD7834');
    for(const [x,y,a,k] of scales)at(x,y,a,k,()=>{
       ctx.fillStyle=x>2?shade:sun;ctx.fill(shell);
       ctx.strokeStyle='#461E21';ctx.lineWidth=1.1;ctx.stroke(shell);
       path('M-2.6 .1Q0 3 2.6 .1',null,x>2?'#FF9B44':'#FFD283',.8);
       oval(-1.3,1.7,1.32,.57,x>2?'#F69D48':cream,null,-.12);
    });
 }
 // Белка въезжает в кадр вместе с веткой и остаётся на ней после броска.
 const ease=u=>u<=0?0:u>=1?1:u*u*(3-2*u);
 function nibbling(l){
    const t=routeClock+l.phase;
    if(datePalmMotion.matches)return .12;
    return .22+.78*ease((.48+cos(t*3.2))/1.08);
 }
 function pose(l,top,bottom,w=l.wind||0){
    const b=l.anchor,age=l.age||0;
    const base=b.x-(l.upper?5:3.5);
    const floor=(l.upper?top-b.y:bottom+b.y)-b.r+(l.upper?-1:3.3);
    const tilt=(l.upper?1:-1)*b.angle*.27;
    const jump=!l.gift && l.move===0;
    const bounce=l.gift?l.angry:l.move===3;
    const start=jump?38:l.gift?5:29, length=jump?33:l.gift?13:19;
    const elapsed=(l.gift?w:age)-start;
    const u=jump||bounce?Math.min(1,Math.max(0,elapsed/length)):0;
    const air=4*u*(1-u), flight=jump?air:0;
    const tuck=bounce?air*air:0, land=air*ease((u-.48)/.32);
    const landed=elapsed-length;
    const dip=jump||bounce?sin(PI*ease(1+elapsed/(l.gift?5:11)))+
       .78*sin(PI*ease(landed/(l.gift?6:11))):0;
    const spring=jump && landed>0?sin(landed*.43)*Math.exp(-landed*.14):0;
    const branchY=floor+(l.upper?-53:43),bend=spring*3.2;
    const x=base+(jump?(86-base)*u:0);
    const y=floor+(jump?(branchY+bend-floor)*u:0)-air*(jump?32:l.gift?9:13);
    const load=ease((w-(l.angry?15:0))/(l.angry?8:20))*(1-ease((w-23)/9));
    const release=ease((w-23)/(l.angry?8:9))*(1-ease((w-releaseAt(l))/19));
    const sniff=l.move===1?sin(PI*ease((age-20)/52)):0;
    const lean=tilt+(jump?(-.12-tilt)*u:0)+.16*sniff+.22*dip+
       flight*(l.upper?.27+.74*u:.85)+.16*air*(2*u-1)+
       (l.angry?-.28*load+.28*release:.05*load-.09*release);
    return {x,y,tilt:lean,perch:jump?tilt+(-.12-tilt)*u:tilt,branchY,bend,air,flight,dip,load,release,sniff,tuck,land,
       chew:l.move===2?nibbling(l)*sin((routeClock+l.phase)*19):0,
       tail:-1.22*flight-.23*air-.22*dip+.18*air*(2*u-1)+.31*spring+.25*load-.32*release};
 }
 function arm(l,w){
    if(!l.gift){
       const bite=l.move===2?nibbling(l):0,gnaw=bite*sin((routeClock+l.phase)*19)+2.5*(1-bite);
       return l.move===2?{x:19+gnaw,y:-20+gnaw*1.3,a:-.36+.24*sin(routeClock*5)}:{x:12,y:-14,a:0};
    }
    const lift=ease(w/16),wind=ease((w-(l.angry?15:12))/(l.angry?9:12));
    const snap=ease((w-24)/(l.angry?7:8));
    const recovery=Math.min(1,Math.max(0,(w-31)/16));
    const rest=l.angry?1-(1-recovery)**2:ease((w-32)/19);
    if(l.angry)return {x:18-5*wind+17*snap-20*rest,y:-17+4*wind-2*snap+3*rest,a:-.4-.8*wind+1.5*snap};
    return {x:23+5*lift-4*wind+5*snap-19*rest,y:-14-2*lift+6*wind-17*snap+15*rest,a:-.1+.22*lift-.15*wind+.25*snap};
 }
 function twig(y,bend){
    // Корень и волокна врастают в ствол. Прогиб плавно нарастает к месту посадки.
    at(0,y,0,1,()=>{
       const h=bend*.42;
       const top='M36 -4C37 10 43 4 57 '+(2+h)+'Q73 '+(2+h)+' 96 '+(bend-3);
       const edge='M96 '+(bend+2)+'Q80 '+(8+h)+' 64 '+(10+h)+'C47 13 43 18 39 33';
       const body=top+'L96 '+(bend+2)+edge.slice(edge.indexOf('Q'))+'Q33 41 22 42Q22 12 36 -4Z';
       function bark(a,b){
          const g=ctx.createLinearGradient(25,0,49,0);
          g.addColorStop(0,a+'00');g.addColorStop(.35,a+'4d');
          g.addColorStop(.62,a);g.addColorStop(1,b);return g;
       }
       ctx.save();ctx.clip(new Path2D(body));
       path(body,bark('#532D40','#613548'),null);
       path('M23 41C31 10 37 4 61 '+(3+h)+'Q80 '+(1+h)+' 98 '+(bend-4)+'L98 '+bend+'Q73 '+(7+h)+' 57 '+(7+h)+'C42 11 34 22 30 43Z',bark('#774347','#AC6D50'),null);
       path('M32 36C39 11 44 10 64 '+(7+h)+'Q78 '+(6+h)+' 96 '+bend+'Q83 '+(6+h)+' 64 '+(9+h)+'C42 13 42 21 34 39Z',bark('#643748','#925049'),null);
       for(const [x,dy] of [[25,1],[29,3.8],[34,6.6]]){
          const d='M'+x+' 39C'+(x+3)+' 13 '+(x+9)+' '+(dy+4)+' 58 '+(2+dy+h)+'Q78 '+(1+dy+h)+' 97 '+(bend-3+dy*.69);
          path(d,null,bark('#422236','#492339'),.85);
          ctx.save();ctx.translate(0,-.8);path(d,null,bark('#BC7651','#E39861'),.52);ctx.restore();
       }
       path('M33 18l3 -4 1 -4 4 -2M49 8l4 -2 5 .4M74 '+(4+h)+'l3 -1 3 .3',null,'#422139',.85);
       path('M40 11l3 -2M52 5l3 -.8M60 '+(4+h)+'l4 -.6M83 '+(1+bend*.8)+'l3 -.9',null,'#FFCE88',.78);
       ctx.restore();
       const rim=ctx.createLinearGradient(36,0,43,0);
       rim.addColorStop(0,'#21172C00');rim.addColorStop(1,'#21172C');
       path(top,null,rim,1.8);
       path(edge,null,bark('#392137','#21172C'),1.8);
       at(96,bend-.5,-.29,.88,()=>{
          oval(0,0,1.9,3.3,'#FFA862',ink);
          oval(0,0,1,2.1,'#975044');oval(.1,-1,.76,.53,'#FFDD90');
       });
       at(69,7+h,0,1,()=>{
          path('M0 0Q5 7 11 7',null,ink,3.4);path('M0 0Q5 7 11 7',null,'#A76243',1.45);
          path('M9 7Q15 1 22 7Q14 13 9 7',gradient(3,8,'#346056','#6FB26C'));
          path('M10 7L18 7',null,'#A2D673',.7);
       });
       at(92,bend,0,1,()=>{
          path('M0 1Q3 -10 14 -9Q10 1 0 1',gradient(-9,10,'#7CB459','#305545'));
          path('M2 0Q12 -3 18 6Q8 10 2 0',gradient(-2,10,'#305A55','#62A26D'));
          path('M1 0L10 -6M3 1L14 5',null,'#B6D66E',.8);
       });
    });
 }
 // Дальняя лапа проходит за грудкой, ближняя обхватывает предмет снаружи.
 function foreleg(l,s,hand,far){
    const holding=(l.gift&&!l.thrown)||l.move===2;
    const {flight,tuck,land,sniff}=s;
    // Дальнее плечо скрыто корпусом. Кисти выходят по разные стороны предмета.
    const sx=far?4:1, sy=far?-18:-19;
    let x,y;
    if(holding||l.thrown){
       const open=l.thrown?sin(PI*ease((l.wind-releaseAt(l))/19)):0;
       x=hand.x+(far?3:-3);
       y=hand.y+(far?5-4*open:2+3*open);
    }else{
       x=(far?17:11)+(far?8:7)*flight+4*land+sniff*3-1.6*tuck;
       y=(far?-12:-10)-(far?10:4)*flight-3*tuck+4*land;
    }
    const dx=x-sx,dy=y-sy,len=Math.hypot(dx,dy);
    const bend=(1-ease((len-9)/15))*(far?1.8:3.35)+.55+(far?1.35:2.55)*flight;
    // Локоть сгибается под грудью, запястье распрямляется перед посадкой.
    at(sx,sy,Math.atan2(dy,dx),1,()=>{
       const h=len*.5, curl=holding?-1:1.55-.38*flight;
       const outline=`M-2 -1 C-1 -5 ${h-2} ${bend-2.6} ${h} ${bend-2.6}
          C${h+2} ${bend-2.6} ${len-3} -2.6 ${len} -2.35
          C${len+3} -2 ${len+4} ${curl+2} ${len+.8} ${curl+2.35}
          Q${len} ${curl+2.2} ${len-1.6} 2
          C${len-4} 2 ${h+3} ${bend+2.6} ${h} ${bend+2.6}
          Q-2 ${bend+2.5} -2 -1Z`;
       path(outline,far?'#BF5223':gradient(-2,9,'#FFB852','#EE7C28','#C34D22'),ink,1.32);
       path(`M${len-1.8} -.8Q${len+.8} -1.5 ${len+1} ${curl+.55}`,null,far?'#E58034':'#FFCC75',1.25);
       path(`M${len+.1} ${curl+.6}l-.25 1.42m1.52-1.6l.1 1.32`,null,'#934123',.68);
    });
 }
 function squirrel(l,c,top,bottom){
    const t=routeClock+l.phase,w=l.wind??0,hand=arm(l,w);
    const support=pose(l,top,bottom),coat=l.coat;
    const {flight,air,dip,load,release,chew,sniff,tuck}=support;
    const toss=load+release;
    ctx.save();ctx.translate(c,0);ctx.scale(l.side,1);
    if(l.move===0)twig(support.branchY,support.bend);
    ctx.translate(support.x,support.y);ctx.rotate(support.tilt);
    if(air<.15)oval(0,.8,5.75,1.25,'rgba(48,19,34,'+(.5*(1-air/.15))+')');
    ctx.scale(size,size);
    // Взмах от основания, кончик хвоста отстаёт при отталкивании и посадке.
    at(-7,-6,-.16+.14*sin(t*(3+coat))-.06*toss+support.tail,1,()=>{
       ctx.transform(1,0,.065*sin(t*5+coat)-.22*flight,1,0,0);
       path('M4 3C-15 5 -33 -11 -30 -31L-33 -28Q-33 -44 -20 -49L-24 -50C-8 -55 0 -45 -3 -33Q-7 -40 -12 -36L-10 -38C-21 -31 -7 -23 -11 -13Q-9 -7 4 -6Z',gradient(-51,54,['#FFB03A','#FFCD79','#FF9449'][coat],'#E56319','#9C311E'));
       path('M-29 -32Q-27 -50 -11 -47Q-21 -46 -24 -34L-20 -38Q-25 -25 -18 -14Q-27 -20 -27 -36Z','#FFB03B',null);
       path('M-14 -14Q-22 -35 -13 -40Q-8 -43 -5 -39M-26 -21Q-23 -12 -17 -10',null,'#AF3919',1.25);
       path('M-27 -40Q-23 -46 -18 -46M-28 -27L-27 -23',null,'#FFE38A',1.35);
       rainBead(ctx,-22,-42,1.86,t+.22,-3.5,12);
       rainBead(ctx,-17,-26,1.21,t+1.16,1.3,8.4);
    });
    foreleg(l,support,hand,true);
    // Общая дуга живота и грудки, светлый мех лежит внутри силуэта.
    const belly='M-12 -4C-22 -10 -10 -26 0 -30C10 -29 12 -22 10 -14C8 -5 1 -2 -5 -3Q-9 -3 -12 -4Z';
    path(belly,gradient(-28,26,'#FFAB46','#E86B20','#993627'),null);
    path('M7 -25C10 -24 11 -18 10 -14C8 -5 1 -2 -5 -3C1 -7 2 -12 3 -16Q4 -22 7 -25Z','#FFF0C7',null);
    path(belly,null,ink,1.55);
    rainBead(ctx,5.9,-16.3,1.65,t+.46,-2.6,8);
    // Бедро, пятка и пальцы образуют один контур. При замахе стопа
    // сохраняет угол опоры независимо от поворота корпуса.
    at(0,0,(support.perch-support.tilt)*(1-air),1,()=>{
       const heel=-6-3*flight, ankle=.65+2*air+3*(air-tuck)*(1-flight);
       const toe=6-5*flight-2*air, toeY=ankle+2*air-4*flight;
       const thigh='M-10 -3C-18 -9 -12 -19 -5 -17Q3 -15 0 -7'+
          'Q-1 -5 -3 -4Q-1 '+(toeY-4.9)+' '+toe+' '+(toeY-4.9)+
          'C'+(toe+3.3)+' '+(toeY-4.9)+' '+(toe+4)+' '+toeY+' '+toe+' '+toeY+
          'Q'+(heel+3)+' '+(ankle+.55)+' '+heel+' '+ankle+
          'Q'+(heel-3)+' '+ankle+' -10 -3Z';
       path(thigh,gradient(-17,21,'#FFB044','#E96521','#BE4023'));
       path('M-12 -10Q-9 -17 -4 -14',null,'#FFC25B',1.45);
       rainBead(ctx,-7,-13.6,1.56,t+1.42,-.8,6.6);
       path('M'+(heel+2)+' '+(ankle-1.9)+'Q0 '+(toeY-1.7)+' '+toe+' '+(toeY-2.1),null,'#FFBD62',1.75);
    });
    const nibble=chew*1.6+.5*sin(t*4+coat);
    const alert=!l.gift&&!datePalmMotion.matches?Math.exp(-(((c+l.side*support.x-owl.x-18)/54)**2)):0;
    const twitch=alert*Math.pow(Math.max(0,sin(t*9)),4);
    const look=Math.atan2(owl.y-support.y,Math.abs(owl.x-c-l.side*support.x)+30);
    const head=.07+.26*look+.27*sniff-.22*alert-.14*dip-.48*flight+(l.angry?.26:-.18)*load-.15*release;
    at(5+1.6*toss+3*sniff,-30+.6*nibble+3*sniff-2*toss,head+.04*nibble,1,()=>{
       // Оба уха и глаз поворачиваются вместе с головой.
       function ear(x,y,a,k){
          at(x,y,a-(l.angry?.52*load:0)+.10*sin(t*7+x)-.26*flight-(x<0?.39:.18)*twitch,k,()=>{
             path('M-4 0Q-6 -5 -4 -11Q-4 -15 -7 -19Q-3 -18 -2 -15L-3 -21Q3 -18 4 -10Q6 -4 2 0Z','#A74420',ink,1.35);
             path('M-3 0Q-5 -6 -2 -12Q4 -10 3 -2Q1 1 -3 0Z','#FFAC52',null);
             path('M-2 -1Q-3 -5 -1 -9Q2 -6 1 -2Z','#C95138',null);
             rainBead(ctx,-2,-13,1.47,t+(x<0?.95:0),-.9,5.4);
          });
       }
       ear(1,-5,.035,.86);
       path('M-11 3C-14 -14 5 -15 11 -6Q12 -3 15 -1C19 2 13 10 4 10Q-7 11 -11 3Z',gradient(-11,21,'#FFC05C','#F7892C','#C74C1C'));
       ear(-7,-4,coat===1?-.36:-.25,coat===2?1.06:.97);
       if(coat===1)path('M-3 -10Q0 -15 5 -14L3 -12L7 -12Q5 -9 0 -9','#FFCE77',ink,.96);
       path('M-5 5Q0 8 6 4Q10 1 15.4 1C15.6 6 9 9.5 3 9Q-2 9 -5 5Z',cream,null);
       const blink=toss?1:Math.max(.07,Math.min(1,(Math.abs(t%3.8-1.3)-.04)*23));
       at(3,-2.25,0,1.07,()=>{
          ctx.scale(1,blink*(1-.24*load*l.angry));
          oval(0,0,5,5.25,'#FFE3A0');oval(.3,0,4.2,4.55,['#A45523','#218879','#437DBD'][coat]);
          oval(.85+.55*sniff,.05+.85*look,2.85,3.25,'#170F21');oval(1.7,-1.7,1.5,1.38,'white');oval(-1,1.8,.82,.7,'#FFCE85');
       });
       oval(-3,3,2.65,1.35,'#FD8861');
       rainBead(ctx,-5,-6.8,1.33,t+1.74,-2.6,6.1);
       if(coat===2)for(const x of [-4,-2,0])oval(x,3+.55*cos(x*2),.59,.58,'#9F3F25');
       oval(14.55,.14,1.95,1.4,ink);
       path(l.angry?'M7 6Q10 3 13 5':'M6 3.6Q9 8.5 13.4 3.6',null,ink,1.15);
       if(l.angry)path('M-2 -9L8 -5',null,ink,2.4);else path('M-2 -8Q0 -10 3 -9',null,'#FFE297',1.2);
    });
    if((l.gift&&!l.thrown)||l.move===2){
       const mushroom=l.gift&&!l.angry;
       at(hand.x,hand.y+1,hand.a+.04,mushroom?.86:.78,mushroom?cap:pine);
       if(l.move===2&&!datePalmMotion.matches)for(let i=0;i<3;i++){
          const u=(t*1.35+i/3)%1;
          ctx.save();ctx.globalAlpha*=(1-u)*nibbling(l);
          oval(22+u*(8+i*3),-20+24*u*u,.92,1.5,'#FFD186',null,u*9);ctx.restore();
       }
    }
    foreleg(l,support,hand,false);
    ctx.restore();
 }
 function draw(l,c,top,bottom){
    if(!l.hive&&!l.squirrel)return;
    ctx.save();ctx.lineJoin=ctx.lineCap='round';
    if(l.hive)hive(l,c,top,bottom);
    else squirrel(l,c,top,bottom);
    ctx.restore();
 }
 function overlay(){
    for(const b of chase)routeEffects.chaseBee(b);
    if(!cone)return;
    const start=(cone.angry?.78:.86)*size, approach=Math.min(1,cone.age/(54*.92))**1.5;
    if(!cone.angry)at(cone.x,cone.y,0,.49,()=>routeEffects.warning(routeFood.get('icecream',3).color,0,'icecream'));
    at(cone.x,cone.y,cone.angle*(1-ease(cone.age/18))+(cone.angry?cone.age*.12:.38*sin(cone.age*.12)),start+(.76-start)*approach,()=>{
       if(cone.side<0)ctx.scale(-1,1);
       if(cone.angry)pine();else cap();
    });
 }
 return {buboSnapshot(){return {idleIn,next,cone,coat,chase}},
    buboRestore(data){({idleIn,next,cone,coat}=data);chase.splice(0,chase.length,...data.chase);},
    get incoming(){
       return !!cone?.angry||pipes.some(p=>{
          const l=p.life;
          return p.lifeCity===3&&l?.squirrel&&l.angry&&l.gift&&!l.thrown&&l.wind!=null;
       });
    },
    mushroomDue,reserveMushroom,reset,visit,tick,draw,overlay};
})();
