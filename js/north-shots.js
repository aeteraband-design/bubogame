// Бросок из озера. Координаты льдины экранные, а цель и столкновения — в мире игры.
// Общее время дуги для рыбки, льда и снежка, как в версии 0.18.60.
const NORTH_THROW_FRAMES=62;
const NorthShots = (() => {
    const frames=NORTH_THROW_FRAMES;
    let shot=null, splash=null;
    const clamp=t=>Math.max(0,Math.min(1,t));
    function reset(){ shot=splash=null; }

    function launch({kind,x,y,angle=0,scale=1,speed=0,onResult}){
        if(shot || route.current!==2 || !gameActive || waitingFirstTap || flightHeld ||
            tutorialSession || deathFreeze>0 || shazamBusy() || routeEffects.locked())return false;
        if((kind==='fish'||kind==='gold')&&!needsHealing())return false;
        const attack=kind==='snow'||kind==='ice'||kind==='bottle';
        const x0=width/2+(x-width/2)/camZoom, y0=height/2+(y-height/2)/camZoom;
        // Прицел закрепляется при выпуске. Промах по значку не превращается в удар по сове.
        const aim=NorthFrost.choose(kind,speed,x0);
        const x1=aim?.x??owl.x,y1=aim?.y??owl.y;
        const dx=x1-x0,dy=y1-y0;
        const arc=Math.min(74,height*.11,Math.max(0,Math.min(y0,y1)-25));
        const gravity=(Math.sqrt(Math.max(0,dy)+arc)+Math.sqrt(Math.max(0,-dy)+arc))**2;
        shot={kind,attack,x0,y0,dx,dy,gravity,x:x0,y:y0,scale:scale/camZoom,angle,
            age:0,onResult,resolved:false,target:aim?.target,frames};
        return true;
    }

    function collect(kind){
        const gold=kind==='gold', color=gold?'#FFD446':'#66DFEA';
        medals.meal({type:kind});
        if(gold)AudioFX.playStarCollect();
        else AudioFX.playCollect(true);
        if(lives!==.5)spawnCollectionStarBurst(owl.x,owl.y,color);
        const gain=Math.min(gold?2:.5,Math.max(0,maxLives-lives));
        const extra=gold?null:registerFood(1);
        const pair=extra?[]:null;
        if(gain){
            lives+=gain;pickupHistory.dry=0;FlightSupply.credit();
            updateLivesHUD();
            StorageManager.save();
            spawnFlyingArrivalFX(owl.x,owl.y,'heart',lifeChangeText(gain),color,'fa-heart',pair,gold?'Золотая рыбка':'Рыбка');
        }else spawnFlyingArrivalFX(owl.x,owl.y,'other','Здоровье полное',color,'fa-heart',pair,gold?'Золотая рыбка':'Рыбка');
        if(extra)spawnFlyingArrivalFX(owl.x,owl.y,extra.target,extra.text,extra.color,extra.icon,pair);
    }

    // Учитываем кромку льда только на переднем плане. Диски повторяют
    // донышко, корпус, горлышко и пробку во вращающейся бутылке.
    const glassAreas=[[9,6.3],[2,6.6],[-5,3.7],[-11.7,3.6]];
    function bottleOnIce(b,dt,speed){
        const span=b.frames??frames;
        if(!pipes.length||b.age<.29*span)return false;
        const squeeze=currentDifficultySqueeze+currentCompressionFactor*compressionMaxForLevel();
        // В этом такте трубы уже сдвинулись. Проверяем путь относительно них
        // с шагом не более одного кадра, включая просадки частоты.
        const steps=Math.ceil(dt);
        for(let i=1;i<=steps;i++){
            const back=dt*(1-i/steps),u=(b.age-back)/span;
            if(u<.29)continue;
            const size=b.scale+(1-b.scale)*clamp(u/.92)**1.5;
            const angle=b.angle+u*(b.dx<0?-4.8:4.8);
            const sx=Math.sin(angle)*size,sy=Math.cos(angle)*size;
            const x=b.x0+b.dx*u-speed*back,y=b.y0+b.dy*u+b.gravity*u*(u-1);
            for(const p of pipes)for(const [offset,r] of glassAreas){
                const cx=x-sx*offset,cy=y+sy*offset;
                const hit=routeGates.iceContact(p,cx,cy,r*size,squeeze);
                if(!hit)continue;
                const d=r*size-hit.depth,px=cx-hit.nx*d,py=cy-hit.ny*d;
                for(let j=0;j<8;j++){
                    const a=Math.atan2(hit.ny,hit.nx)+(j-3.5)*.4;
                    const dx=Math.cos(a),dy=Math.sin(a),v=1.15+j%3*.38;
                    particles.push({kind:'glass',x:px+dx*4,y:py+dy*4,vx:dx*v-speed*.72,vy:dy*v-.8,
                        grav:.11,angle:a,vAngle:j%2?.2:-.23,alpha:1,decay:1/22,color:j%2?'#73E2AD':'#DAFFF2'});
                }
                AudioFX.playFrost('crack');
                return true;
            }
        }
        return false;
    }

    function tick(dt,speed=0,transit=false){
        if(route.current!==2){reset();return;}
        if(!dt || flightHeld || (!transit && routeEffects.locked()) || deathFreeze>0)return;
        if(splash && (splash.age+=dt)>24)splash=null;
        const b=shot;
        if(!b)return;
        if(!transit&&shazamBusy()){
            shot=null;
            if(!b.resolved)b.onResult?.(false);
            return;
        }
        b.age+=dt;
        const u=b.age/(b.frames??frames);
        b.x=b.x0+b.dx*u;
        b.y=b.y0+b.dy*u+b.gravity*u*(u-1);
        if(!transit&&b.kind==='bottle'&&bottleOnIce(b,dt,speed)){
            shot=null;
            if(!b.resolved)b.onResult?.(false);
            return;
        }
        // До выхода на передний план касание совы на экране не считается попаданием.
        if(b.target){
            if(!transit&&!b.resolved&&u>=.88&&u<=1.17&&NorthFrost.impact(b,speed,dt)){
                shot=null;
                b.onResult?.(true,b.target);
                return;
            }
        }else if(!transit && !b.resolved && u>=.88 && u<=1.17){
            const dx=b.x-owl.x, dy=b.y-owl.y;
            const shield=b.attack && shieldTime>0;
            const radius=shield?Math.max(owl.radius,owlShieldRadius()*owlBodyScale()):owl.radius;
            if(Math.hypot(dx,dy)<=radius+(b.attack?8:11)){
                shot=null;
                const blocked=shield || (b.attack && invulnerableTime>0);
                b.onResult?.(!blocked);
                if(shield)shieldBump(Math.atan2(dy,dx),.65);
                else if(!b.attack)collect(b.kind);
                else if(!blocked && b.kind==='bottle'){
                    handleHit('В сову попала бутылка','bottle');
                    for(let i=0;i<8;i++){
                        const angle=i*2.4,dx=Math.cos(angle),dy=Math.sin(angle),speed=1.5+i*.09;
                        particles.push({kind:'glass',x:b.x+dx*11,y:b.y+dy*11,vx:dx*speed,vy:dy*speed-1,
                            grav:.11,angle,vAngle:i%2?.2:-.23,alpha:1,decay:1/22,color:i%2?'#73E2AD':'#DAFFF2'});
                    }
                }else if(!blocked)routeEffects.northHit(b.kind);
                return;
            }
        }
        const gone=b.x< -24 || b.x>width+24 || b.y>height+24;
        if(!b.resolved && (u>1.17 || gone)){
            b.resolved=true;
            b.onResult?.(false);
        }
        const water=Math.min(height*.83,hudBoundsCache?.bottom??height)-northLift();
        if(u>1 && b.y>=water && b.y0+b.dy<water && !gone){
            splash={x:b.x,y:water,age:0};
            if(b.x>0&&b.x<width)AudioFX.playLake('splash');
            if(!b.resolved)b.onResult?.(false);
            shot=null;
        }else if(gone || u>2.5)shot=null;
    }

    // Один рисунок предмета в ласте и в полёте.
    const fish=new Path2D('M-17 1Q-9 -14 10 0Q-7 15 -17 1Z');
    const fins=new Path2D('M8 0L17 -7L16 0L17 7ZM-7 -4L-1 -9L4 -4Z');
    const ice=new Path2D('M-11 -5L-4 -12L7 -10L12 -3L9 8L0 12L-10 7Z');
    const bottle=new Path2D('M-2.6 -13H2.6V-7Q2.6 -5 5 -3Q6.6 -1.6 6.6 1V12Q6.6 15 4 15H-4Q-6.6 15 -6.6 12V1Q-6.6 -1.6 -5 -3Q-2.6 -5 -2.6 -7Z');
    const cap=new Path2D('M-3.5 -14Q-3.5 -15.2 -2 -15.2H2Q3.5 -15.2 3.5 -14V-12H-3.5Z');
    const label=new Path2D('M-6 2Q0 3 6 2V10Q0 11 -6 10Z');
    function draw(g,kind,x,y,angle=0,scale=1){
        if(scale<=0)return;
        g.save();
        g.translate(x,y);g.rotate(angle);g.scale(scale,scale);
        g.lineJoin=g.lineCap='round';
        function oval(x,y,w,h,color){
            g.beginPath();g.ellipse(x,y,w,h,0,0,2*Math.PI);g.fillStyle=color;g.fill();
        }
        function paint(path,fill,edge){
            g.fillStyle=fill;g.fill(path);
            g.strokeStyle=edge;g.lineWidth=1.35;g.stroke(path);
        }
        function detail(d,fill,edge,width=1){
            const shape=new Path2D(d);
            if(fill){g.fillStyle=fill;g.fill(shape)}
            if(edge){g.strokeStyle=edge;g.lineWidth=width;g.stroke(shape)}
        }
        if(kind==='fish'||kind==='gold'){
            const gold=kind==='gold', edge=gold?'#93421D':'#153D78';
            const body=g.createLinearGradient(0,-7,0,7);
            body.addColorStop(0,gold?'#EE7513':'#127CCC');
            body.addColorStop(.52,gold?'#FFD334':'#62E8FA');
            body.addColorStop(1,gold?'#FFFFBD':'#F7FFFF');
            paint(fins,gold?'#FF9027':'#369EF4',edge);
            detail('M10 0L15 -4L13 0L15 4Z M-4 -5L-1 -8L1 -5Z',gold?'#FFCA48':'#79EEFF');
            paint(fish,body,edge);
            detail('M-14 3Q-7 5 5 2Q-5 9 -14 3Z','#FFFACE');
            detail(gold?'M-3 -3q1 2 2 0M-3 0q1 2 2 0':'M-3 -3q1 2 2 0m1 0q1 2 2 0M-2 0q1 2 2 0m1 0q1 2 2 0',null,'#FFF9D1',.64);
            detail('M-5 1Q-2 1 -1 5Q-6 5 -5 1Z',gold?'#FF9339':'#3897DE',edge,.8);
            detail('M-16 1Q-14 2 -13 1',null,edge,.8);
            detail('M-10 -4Q-7 -5 -5 -4',null,'#FFFAE6',1.25);
            g.beginPath();g.moveTo(-5,-4);g.quadraticCurveTo(-1,0,-5,4);
            g.strokeStyle='#FFF9D1';g.stroke();
            oval(-10,-.6,2.2,2.2,'#192247');
            oval(-10.6,-1.3,.8,.8,'white');
            if(gold){
                detail('M2 -5L2.8 -2.2L5.5 -1.5L2.8 -.8L2 2L1.2 -.8L-1.5 -1.5L1.2 -2.2Z','#FFFFEB','#EE881B',.45);
            }
        }else if(kind==='bottle'){
            const glass=g.createLinearGradient(-7,0,7,0);
            glass.addColorStop(0,'#1B765E');glass.addColorStop(.33,'#64DB94');
            glass.addColorStop(.68,'#27A574');glass.addColorStop(1,'#0A504A');
            paint(bottle,glass,'#112342');
            paint(cap,'#F16A42','#34213E');
            g.fillStyle='#F9AC45';g.fillRect(-2.2,-11.5,4.4,2);
            g.fillStyle='#FFDF93';g.fill(label);
            oval(0,6.3,2.7,2.8,'#C55032');
            oval(-.6,5.8,1,1,'#FFE9AF');
            g.beginPath();g.moveTo(-1.3,-8);g.quadraticCurveTo(-1.3,-5,-3.3,-3);
            g.lineTo(-4.3,-.4);g.moveTo(-4.3,3);g.lineTo(-4.3,8.5);
            g.strokeStyle='#E2FFF2';g.lineWidth=1.2;g.stroke();
            detail('M-5 2Q1 3 5 2M-5 10Q1 11 5 10',null,'#AD5D24',.86);
            detail('M-4 12Q0 14 4 12M-2 -14H1',null,'#ACFFE2',1);
            detail('M3 -3Q5 -1 5 1V9',null,'#09456099',1.2);
            detail('M0 4L.8 5.6L2 6L.7 6.7L0 8L-.6 6.7L-2 6L-.7 5.6Z','#FFF0BC');
            oval(-.6,-1.7,.9,.9,'#94FFDE');oval(1,.4,.48,.48,'#B9FFF2');
        }else if(kind==='snow'){
            const snow=g.createRadialGradient(-4,-5,1,0,0,12);
            snow.addColorStop(0,'#FFF');snow.addColorStop(.68,'#EEF8FF');snow.addColorStop(1,'#A7C9F0');
            oval(0,0,11.5,11.5,snow);
            g.strokeStyle='#6787B6';g.lineWidth=1.2;g.stroke();
            oval(-5,3,1.3,1.1,'#BDD7F4');oval(4,-3,1,1,'#C6DAF5');
            oval(3,6,1.8,1.3,'#ABC8ED');
            detail('M-10 2Q-6 9 0 8Q8 8 11 -2Q10 10 1 11Q-8 11 -10 2Z','#82ABDA');
            detail('M-9 -3Q-7 -10 0 -9M-6 4L-4 5M3 7L5 6',null,'#FFFFFF',1.55);
            detail('M-2 -1L0 -3L2 -2M6 2L8 0M-8 0L-7 -1',null,'#C5E2FB',1.15);
            oval(1,-6,.8,.85,'#D6E4FF');oval(7,-4,.75,.7,'#FFF');
        }else{
            paint(ice,'#2464AA','#202949');
            detail('M3 -4L7 -10L12 -3L5 5Z','#6DBEFF');
            detail('M5 5L12 -3L9 8L0 12Z','#3193DB');
            detail('M-10 7L5 5L0 12Z','#B3F9FF');
            g.fillStyle='#A3F9FF';
            g.beginPath();g.moveTo(-11,-5);g.lineTo(-4,-12);g.lineTo(7,-10);g.lineTo(3,-4);g.closePath();g.fill();
            g.fillStyle='#52E5FF';
            g.beginPath();g.moveTo(-11,-5);g.lineTo(3,-4);g.lineTo(5,5);g.lineTo(-10,7);g.closePath();g.fill();
            g.beginPath();g.moveTo(-8,0);g.lineTo(-6,-3);g.lineTo(-1,-3);
            g.strokeStyle='white';g.lineWidth=2;g.stroke();
            detail('M-10 -5L3 -4L7 -10M3 -4L5 5L-9 7M5 5L10 -2',null,'#D6FCFF',.95);
            detail('M-8 6L1 -3L-2 5Z M6 2L7 -6L9 -4Z','#F1FFFF94');
            oval(.7,1.4,1.1,1,'#C5FFFF');oval(-3,2,.8,.8,'#F1FFFF');
            g.strokeStyle='#21395E';g.lineWidth=1.35;g.stroke(ice);
        }
        g.restore();
    }

    function projectile(g,far){
        const b=shot;
        if(!b)return;
        const u=b.age/(b.frames??frames);
        // Смена слоя без скачка при ускорении и замедлении камеры.
        const front=clamp((u-.17)/.12);
        if(far?front===1:front===0)return;
        const z=far?camZoom:1;
        const x=width/2+(b.x-width/2)*z, y=height/2+(b.y-height/2)*z;
        const size=b.scale+(1-b.scale)*clamp(u/.92)**1.5;
        g.save();
        g.globalAlpha*=far?1-front:front;
        if(!far&&b.target&&!b.resolved&&!goalMotion.matches){
            const r=(b.target.radius+6)*(1+.12*(1-u));
            g.save();
            g.translate(b.target.x-b.x+x,b.target.y-b.y+y);
            g.rotate(-.16+u*.44);g.globalAlpha*=Math.min(.92,Math.max(0,(1-u)*5));
            g.lineWidth=2;g.strokeStyle='#BDFBFF';g.lineCap='round';
            g.beginPath();
            for(let i=0;i<4;i++){const a=i*Math.PI/2;g.moveTo(r*Math.cos(a-.25),r*Math.sin(a-.25));g.arc(0,0,r,a-.25,a+.25)}
            g.stroke();g.restore();
        }
        draw(g,b.kind,x,y,b.angle+u*(b.dx<0?-1:1)*(b.attack?4.8:2*Math.PI),size*z);
        g.restore();
    }
    function overlay(g){
        visitorArt.lakeCue(g);
        projectile(g,false);
        if(!splash)return;
        const t=splash.age/24;
        g.save();g.translate(splash.x,splash.y);g.globalAlpha*=1-t;
        g.beginPath();g.ellipse(0,0,5+30*t,1+5*t,0,0,2*Math.PI);
        g.strokeStyle='#BDFBFF';g.lineWidth=1.6;g.stroke();
        g.fillStyle='#C5FBFF';
        for(let i=0;i<9;i++){
            g.beginPath();g.ellipse(Math.sin(i*7)*28*t,-(12+2*i)*4*t*(1-t),1.6,2.4,0,0,2*Math.PI);g.fill();
        }
        g.restore();
    }
    function background(g){projectile(g,true);}
    return {buboSnapshot(){return {shot,splash}},
    buboRestore(data){({shot,splash}=data);},
    get incoming(){return !!(shot?.attack&&!shot.target&&!shot.resolved)},
    launch,tick,reset,draw,background,overlay};
})();
