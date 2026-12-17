// Встречи Ночного леса. Положение для касания и рисунка вычисляется одинаково.
const forestLife=(()=>{
 const size=.61;
 const {sin,cos,PI}=Math, pick=n=>Math.floor(Math.random()*n);
 let next=9+pick(10),cone=null,coat=0;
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
    ctx.save();ctx.translate(-.25,0);
    routeFood.paint(ctx,routeFood.get('icecream',3));ctx.restore();
 }
 const chase=[];
 function reset(flight){
    chase.length=0;
    cone=null;
    if(flight)next=9+pick(10);
 }
 function visit(p){
    const flight=topicFlight();
    if(flight.hazard?.key!=='forest-1'){
       const kinds=['hive','web','hive','hive','web','hive','hive'];
       flight.hazard={key:'forest-1',plan:flightHazardPlan([2,2,3],i=>kinds[i])};
    }
    const plan=flight.hazard.plan;
    const point=plan.find(a=>!a.done && a.at<=flight.question);
    const phase=Math.random()*6,side=pick(2)?1:-1;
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
    if(--next>0 || point || p.pickup || pipes.some(g=>g.life?.point && g.x>owl.x))return;
    // Оставляем место кисточкам и хвосту даже при приближении камеры.
    const bounds=pipeVerticalBounds(p.gap);
    const above=p.top-bounds.min+19,below=bounds.max-p.top+19;
    const options=[];
    for(const upper of [true,false]){
       for(let style=0;style<4;style++){
          const a=routeGates.bough(upper,style);
          if(upper ? above>=a.y+43 : below>=a.y+5)options.push({upper,style,...a});
       }
    }
    if(!options.length)return;
    next=15+pick(12);
    const launch=options.filter(a=>a.side<0);
    const pool=launch.length && mushroomDue()?launch:options;
    const a=pool[pick(pool.length)];
    p.forestVariant=a.style;
    const angry=pick(3)===0;
    const gift=a.side<0 && !p.pickup && !cone && (angry ? pick(2)===0 : mushroomDue() && pick(5)!==0);
    if(gift && !angry)reserveMushroom();
    return {squirrel:true,side:a.side,upper:a.upper,gift,angry,action:gift,
       phase,coat:coat++%3,anchor:a,move:pick(3),entry:0,exit:0};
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
 function tick(sq,dt){
    for(let j=chase.length-1;j>=0;j--){
       const b=chase[j];b.age+=dt;
       if(b.age>128)chase.splice(j,1);
    }
    if(cone){
       const b=cone,u=(b.age+=dt)/54;
       b.x=b.x0+(b.to-b.x0)*u;
       b.y=b.y0+(b.target-b.y0)*u+4*b.arc*u*(u-1);
       if(Math.hypot(b.x-owl.x,b.y-owl.y)<owl.radius+9){
          cone=null;
          if(!b.angry)catchMeal('icecream',b.x,b.y);
          else if(!shazamBusy() && !invulnerableTime && !shieldTime){
             if(lives<=.5){handleRunFailure('В сову попала шишка');return}
             lives-=.5;invulnerableTime=70;cityMarkDamage();updateLivesHUD();
             spawnFlyingArrivalFX(b.x,b.y,'heart','−½ сердца','#FF6977','fa-heart',null,'Шишка');
             Haptics.hit();StorageManager.save();
          }
       }else if(u>1.55 || b.y>height+16)cone=null;
    }
    for(const p of pipes){
       const l=p.life;
       if(!l || p.lifeCity!==3)continue;
       const c=p.x+p.width/2,top=p.top+sq,bottom=p.top+p.gap-sq;
       if(l.point && !l.point.done && c<=width-36){
          l.point.done=true;StorageManager.save();
       }
       if(l.squirrel){
          // Сначала выбегаем по ветке или спрыгиваем со ствола. Отдача начинается после броска.
          if(c<width-14||l.gift)l.entry=Math.min(1,l.entry+dt/(l.move===1?26:19));
          if(c-owl.x<68 && (!l.gift||l.thrown))l.exit=Math.min(1,l.exit+dt/24);
          if(l.gift && l.wind==null && c-62-owl.x<Math.min(186,width-owl.x-20))l.wind=0;
          if(l.wind!=null){
             l.wind+=dt;
             if(l.wind>=32 && !l.thrown){
                l.thrown=true;
                const hand=arm(32,l.phase),{x,y,tilt}=seat(l,top,bottom);
                const x0=c+l.side*(x+size*(cos(tilt)*hand.x-sin(tilt)*(hand.y+1)));
                const y0=y+size*(sin(tilt)*hand.x+cos(tilt)*(hand.y+1));
                cone={angry:l.angry,age:0,x0,y0,x:x0,y:y0,to:owl.x,target:owl.y,arc:Math.min(49,y0*.28)};
             }
          }
          continue;
       }
       if(!l.hive)continue;
       if(l.swing)l.swing=Math.max(0,l.swing-dt/72);
       if(l.done)continue;
       const h=position(l,top,bottom),x=c+h.x,y=h.y;
       warnHazard('hive',l,x,y);
       if(flightHeld)return;
       const dx=owl.x-x,dy=owl.y-y;
       if(dx>65){l.done=true;continue}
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
          for(let j=0;j<m.swarm;j++)chase.push({x,y,age:0,j});
          continue;
       }
       if(invulnerableTime>0||routeEffects.active())continue;
       l.awake=true;
       routeEffects.start({x,y,swarm:m.swarm});
       spawnFlyingArrivalFX(owl.x,owl.y,'other','Рой пчёл!','#ffd785','fa-bug');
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
    const sun=gradient(-3,6,'#792C1D','#C05A26','#FFB85A');
    const shade=gradient(-3,6,'#54212A','#90361B','#DD7834');
    for(const [x,y,a,k] of scales)at(x,y,a,k,()=>{
       ctx.fillStyle=x>2?shade:sun;ctx.fill(shell);
       ctx.strokeStyle='#461E21';ctx.lineWidth=1.1;ctx.stroke(shell);
       oval(-1.3,1.7,1.32,.57,x>2?'#F69D48':cream,null,-.12);
    });
 }
 // Высота опоры и начало полёта шишки общие для анимации и физики.
 function seat(l,top,bottom){
    const b=l.anchor,tilt=(l.upper?1:-1)*b.angle*.27;
    const t=l.entry??1,back=l.exit||0;
    const run=l.move===0?0:1-t,retreat=l.move===1?0:back;
    const jump=sin(PI*t)*(l.move===2?10:l.move===1?4:0)+sin(PI*retreat)*9;
    const inset=run*15+retreat*14;
    return {x:b.x-(l.upper?5:3.5)-inset,
       y:(l.upper?top-b.y:bottom+b.y)-b.r+(l.upper?-1:3.3)-jump-inset*Math.tan(tilt),
       tilt:tilt+.19*sin(PI*retreat)-.12*sin(PI*t)};

 }
 function arm(t,phase){
    const gnaw=sin(routeClock*13+phase);
    if(t==null)return {x:18,y:-16.5+gnaw*.8,a:-.28};
    const back=Math.min(1,t/22),out=Math.min(1,Math.max(0,(t-22)/10)),rest=Math.min(1,Math.max(0,(t-32)/20));
    return {x:18-5*back+14*out-15*rest,y:-16+5*back-14*out+13*rest,a:-.28+.78*back-.92*out};
 }
 function squirrel(l,c,top,bottom){
    const t=routeClock+l.phase,w=l.wind??null,hand=arm(w,l.phase);
    const toss=w==null?0:Math.min(1,w/20)*Math.max(0,1-Math.max(0,w-32)/22);
    const support=seat(l,top,bottom),coat=l.coat;
    ctx.save();ctx.translate(c+l.side*support.x,support.y);
    ctx.scale(l.side,1);ctx.rotate(support.tilt);
    const bound=Math.sin(PI*(l.entry??1))*(l.move?1:0)+Math.sin(PI*(l.exit||0));
    if(bound<.25)oval(0,.8,5.75,1.25,'#30132288');
    ctx.scale(1-.07*bound,1+.11*bound);
    ctx.scale(size,size);
    // Хвост изгибается над спиной, задние лапы опираются на ветку.
    at(-7,-6,-.16+.14*sin(t*(3+coat))-.06*toss-.27*bound,1,()=>{
       path('M4 3C-15 5 -33 -11 -30 -31L-33 -28Q-33 -44 -20 -49L-24 -50C-8 -55 0 -45 -3 -33Q-7 -40 -12 -36L-10 -38C-21 -31 -7 -23 -11 -13Q-9 -7 4 -6Z',gradient(-51,54,['#FFB03A','#FFCD79','#FF9449'][coat],'#E56319','#9C311E'));
       path('M-29 -32Q-27 -50 -11 -47Q-21 -46 -24 -34L-20 -38Q-25 -25 -18 -14Q-27 -20 -27 -36Z','#FFB03B',null);
       path('M-14 -14Q-22 -35 -13 -40Q-8 -43 -5 -39M-26 -21Q-23 -12 -17 -10',null,'#AF3919',1.25);
       path('M-27 -40Q-23 -46 -18 -46M-28 -27L-27 -23',null,'#FFE38A',1.35);
    });
    path('M-13 -3C-22 -10 -10 -26 0 -30Q13 -29 10 -16Q12 -2 0 -2Z',gradient(-28,26,'#FFAB46','#E86B20','#993627'));
    path('M7 -25C12 -20 13 -9 9 -4Q7 -2 0 -3C5 -15 -3 -18 7 -25Z','#FFF0C7',ink,1.45);
    oval(6,-.6,5.6,2.35,'#E56A27',ink,.11);
    path('M-9 -2C-18 -6 -14 -18 -6 -17Q3 -15 0 -6L6 -3Q9 1 4 1L-9 1Z',gradient(-17,17,'#FF9D37','#CA4820'));
    path('M-12 -10Q-9 -17 -4 -14M-4 -1L4 -1',null,'#FFC25B',1.5);
    const nibble=toss?0:sin(t*13)+2.5*sin(t*3+coat);
    at(5+1.6*toss,-30+.6*nibble-2*toss,.12+.04*nibble-.32*toss,1,()=>{
       // Оба уха и глаз поворачиваются вместе с головой.
       function ear(x,y,a,k){
          at(x,y,a,k,()=>{
             path('M-4 0Q-6 -5 -4 -11Q-4 -15 -7 -19Q-3 -18 -2 -15L-3 -21Q3 -18 4 -10Q6 -4 2 0Z','#A74420',ink,1.35);
             path('M-3 0Q-5 -6 -2 -12Q4 -10 3 -2Q1 1 -3 0Z','#FFAC52',null);
             path('M-2 -1Q-3 -5 -1 -9Q2 -6 1 -2Z','#C95138',null);
          });
       }
       ear(1,-5,.035,.86);
       path('M-11 3C-14 -14 5 -15 11 -6Q12 -3 15 -1C19 2 13 10 4 10Q-7 11 -11 3Z',gradient(-11,21,'#FFC05C','#F7892C','#C74C1C'));
       ear(-7,-4,coat===1?-.36:-.25,coat===2?1.06:.97);
       if(coat===1)path('M-3 -10Q0 -15 5 -14L3 -12L7 -12Q5 -9 0 -9','#FFCE77',ink,.96);
       path('M-5 5Q0 8 6 4Q10 1 15.4 1C15.6 6 9 9.5 3 9Q-2 9 -5 5Z',cream,null);
       const blink=toss?1:Math.max(.07,Math.min(1,(Math.abs(t%3.8-1.3)-.04)*23));
       at(3,-2.25,0,1.07,()=>{
          ctx.scale(1,blink);
          oval(0,0,5,5.25,'#FFE3A0');oval(.3,0,4.2,4.55,['#A45523','#218879','#437DBD'][coat]);
          oval(.85,.05,2.85,3.25,'#170F21');oval(1.7,-1.7,1.5,1.38,'white');oval(-1,1.8,.82,.7,'#FFCE85');
       });
       oval(-3,3,2.65,1.35,'#FD8861');
       if(coat===2)for(const x of [-4,-2,0])oval(x,3+.55*cos(x*2),.59,.58,'#9F3F25');
       oval(14.55,.14,1.95,1.4,ink);
       path('M8 4.1Q10 6.7 13.4 4.1',null,ink,1.1);
       if(l.angry)path('M-2 -9L8 -5',null,ink,2.4);else path('M-2 -8Q0 -10 3 -9',null,'#FFE297',1.2);
    });
    const x=hand.x,y=hand.y+1;
    oval(x-1,y-2,3,2.5,'#CC5020',ink);
    if(!l.thrown){
       const mushroom=l.gift&&!l.angry;
       at(x,y,hand.a+.04,mushroom?1.06:.62,mushroom?cap:pine);
    }
    const armLine='M2 -17Q5 -11 '+(x-4)+' '+(y+1);
    path(armLine,null,ink,6);path(armLine,null,'#FA8A31',3.8);
    oval(x-3,y+1,3.4,2.45,'#FFAE52',ink,-.32);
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
    for(const b of chase){
       const u=b.age/128, t=u*16+b.j*2.4;
       ctx.save();ctx.globalAlpha*=Math.min(1,3*(1-u));
       routeEffects.drawBee(b.x+(owl.x-42-b.x)*Math.min(1,u*5)-182*u**3+sin(t)*14,
          b.y+(owl.y-b.y)*Math.min(.92,u*3)+cos(t)*18,.91-.34*u,1,b.age/60);
       ctx.restore();
    }
    if(!cone)return;
    const start=(cone.angry?.62:1.06)*size, approach=Math.min(1,cone.age/(54*.92))**1.5;
    if(!cone.angry)at(cone.x,cone.y,0,.49,()=>routeEffects.warning(routeFood.get('icecream',3).color,0,'icecream'));
    at(cone.x,cone.y,cone.angry?.38+cone.age*.12:.38*sin(cone.age*.12),start+(.76-start)*approach,cone.angry?pine:cap);
 }
 return {mushroomDue,reserveMushroom,reset,visit,tick,draw,overlay};
})();
