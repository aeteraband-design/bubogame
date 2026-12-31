// Внизу знаки ведут к подъёму. Над облаками кольцо показывает сбор до карточки.
const FlightRing=(()=>{
    const config={rhythm:'ring',fade:1,damage:4,minimum:8,grace:5,progress:7,blitz:5,read:5,entry:'safe',returnMode:'same',background:'frost',brakeMs:420};
    let display=0,painted=-1,last=null,el,trail,rock,paintedLabel;
    // Состояние начисления сохраняется сразу. Счётчик и дуга ждут прилёта
    // значка. Время берём из шага игры, чтобы остановиться вместе с паузой.
    const marks=[],travelSteps=38;
    // Сам значок покачивается. Целимся в центр кольца в координатах контейнера.
    function destination(){
        const ring=document.querySelector('#flightTopic .topic-ring');
        const rect=ring?.getBoundingClientRect();
        if(!rect?.width||!rect.height)return null;
        const host=container.getBoundingClientRect();
        if(!host.width||!host.height)return null;
        return {x:(rect.left+rect.width/2-host.left)*container.offsetWidth/host.width-container.clientLeft,
                y:(rect.top+rect.height/2-host.top)*container.offsetHeight/host.height-container.clientTop};
    }
    function launch(x,y,previousPeak,item){
        if(tutorialSession||goalMotion.matches||window.__quiet019||!gameActive)return;
        const dest=destination();
        if(!dest)return;
        // Оболочка остаётся в мире, в кольцо летит только светящаяся пиктограмма.
        const node=document.createElement('canvas'),g=node.getContext('2d');
        if(!g)return false;
        node.className='route-pickup';
        node.style.filter='drop-shadow(0 1px 2px #10072cd9)';
        node.setAttribute('aria-hidden','true');
        const z=viewScale*WORLD_K, k=z*camZoom*1.05, size=62*k;
        const color=CATEGORIES.question.color;
        node.width=node.height=Math.ceil(size*renderScale);
        node.style.width=node.style.height=size+'px';
        const scale=node.width/62;
        g.setTransform(scale,0,0,scale,node.width/2,node.height/2);
        g.fillStyle=color;
        g.shadowColor=color;g.shadowBlur=6*scale;
        paintTopicGlyph(g,CATEGORIES.question);
        const a=((x-width/2)*camZoom+width/2)*z,b=((y-height/2)*camZoom+height/2)*z;
        const dx=dest.x-a,dy=dest.y-b;
        node.style.left=(a-size/2)+'px';node.style.top=(b-size/2)+'px';
        node.style.opacity='0';
        container.append(node);
        marks.push({node,dx,dy,f:collected,previousPeak,t:0,a,b,size,k,color,
            radius:item?.radius||24,arc:Math.min(32*k,Math.hypot(dx,dy)*.22),x:0,y:0,scale:1});
        return true;
    }
    function pulse(){
        if(goalMotion.matches||window.__quiet019||!gameActive||tutorialSession)return;
        const ring=document.querySelector('#flightTopic.normal-mode .topic-ring');
        if(!ring)return;
        trail?.cancel();
        rock?.cancel();
        const ease='cubic-bezier(.34,1.56,.64,1)';
        rock=ring.querySelector('#flightTopicIcon')?.animate([
            {rotate:'0deg',easing:ease},
            {rotate:'15deg',easing:ease},
            {rotate:'0deg'}
        ],600);
        // Масштабируем всё кольцо вокруг общей оси, сохраняя оптические поправки глифа.
        trail=ring.animate([
            {scale:1,filter:'none'},
            {scale:1.16,filter:'brightness(1.48) drop-shadow(0 0 5px var(--topic))',offset:.25},
            {scale:.98,filter:'brightness(1.1) drop-shadow(0 0 2px var(--topic))',offset:.68},
            {scale:1,filter:'none'}
        ],{duration:440,easing:'ease-in-out'});
    }
    function clear(){
        trail?.cancel();trail=null;rock?.cancel();rock=null;
        if(!marks.length)return;
        for(const m of marks){m.node.remove();m.dust?.remove()}
        marks.length=0;updateCollectionHUD();
    }
    const smooth=t=>t*t*(3-2*t);
    // Каждый участок ободка стягивается в одну искру. Время общее с полётом
    // значка, поэтому пауза останавливает и разлёт. Случайные числа не нужны.
    function openRim(g,m){
        const age=m.t,low=gfxQuality==='low',n=low?4:6;
        const sector=2*Math.PI/n;
        g.save();
        g.scale(m.k,m.k);
        if(age<7){
            g.save();
            g.globalAlpha*=1-smooth(age/7);
            const r=m.radius*(1+.09*smooth(age/7));
            tokenPaint(g,r,m.color);
            g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.fill();
            g.restore();
        }
        g.fillStyle=g.strokeStyle=m.color;
        g.lineCap='round';
        for(let i=0;i<n;i++){
            const t=Math.max(0,age-(i%3)*.65);
            const close=smooth(Math.min(1,t/9)),angle=.46+i*sector+.16*close;
            const r=m.radius+5*close;
            if(close<1){
                const half=sector*(1-close)/2;
                g.save();g.globalAlpha*=1-.56*close;
                g.lineWidth=2-close;
                g.beginPath();g.arc(0,0,r,angle-half,angle+half);g.stroke();
                g.restore();
            }
            if(t<=3)continue;
            const u=Math.min(1,(t-3)/(17+i%3*2));
            if(u>=1)continue;
            const flight=Math.max(0,(t-7)/(13+i%3*2));
            const out=1-(1-flight)*(1-flight),d=r+(17+i*5%14)*out;
            const fade=smooth(Math.max(0,(u-.32)/.68));
            const size=(i%2?4:5.7)*smooth(Math.min(1,(t-3)/5))*(1-.65*fade);
            g.save();
            g.translate(d*Math.cos(angle),d*Math.sin(angle)+7*u*u);
            g.globalAlpha*=1-fade;
            if(!low){
                g.save();g.globalAlpha*=.46;
                g.drawImage(tokenHalo(m.color),-size*2,-size*2,size*4,size*4);
                g.restore();
            }
            g.rotate((i%2?1:-1)*(.18+.64*out));
            g.scale(size,size);
            g.fill(hitStar);
            g.restore();
        }
        g.restore();
    }
    function behindOwl(g,zoom=camZoom){
        for(const m of marks){
            const z=viewScale*WORLD_K,inv=1/(z*zoom);
            g.save();
            g.translate(width/2+(m.a/z-width/2)/zoom,height/2+(m.b/z-height/2)/zoom);
            g.scale(inv,inv);
            if(m.t<26)openRim(g,m);
            if(m.t<7){
                const w=m.size*m.scale;
                g.drawImage(m.node,m.x-w/2,m.y-w/2,w,w);
            }
            g.restore();
        }
    }
    // Короткое встречное движение у кольца, синхронное с последней третью дуги.
    function gather(m,t){
        if(t<.61||t>=1)return;
        if(!m.dust){
            const dust=m.dust=document.createElement('canvas');
            const side=96*m.k;
            dust.className='route-pickup';
            dust.setAttribute('aria-hidden','true');
            dust.width=dust.height=Math.ceil(side*renderScale);
            dust.style.width=dust.style.height=side+'px';
            dust.style.left=(m.a+m.dx-side/2)+'px';
            dust.style.top=(m.b+m.dy-side/2)+'px';
            container.append(dust);
        }
        const g=m.dust.getContext('2d');
        if(!g)return;
        const z=m.dust.width/96;
        g.setTransform(z,0,0,z,48*z,48*z);
        g.clearRect(-48,-48,96,96);
        g.fillStyle=m.color;
        for(let i=0;i<(gfxQuality==='low'?2:3);i++){
            const start=.61+.04*i,u=(t-start)/(1-start);
            if(u<=0)continue;
            const a=[-2.53,-.97,-1.88][i]+.24*u;
            const d=10+(i===2?26:31)*(1-smooth(u));
            const size=(i===2?3.2:4.2)*(1-.4*u);
            g.save();
            g.translate(d*Math.cos(a),d*Math.sin(a));
            g.globalAlpha=.88*Math.sin(Math.PI*u);
            g.rotate(.45*(1-u));g.scale(size,size);
            g.fill(hitStar);
            g.restore();
        }
    }
    function land(dt){
        if(!marks.length)return;
        if(marks[0].f!==collected||goalMotion.matches||window.__quiet019){clear();return}
        const dest=destination();
        for(let i=marks.length-1;i>=0;i--){
            const m=marks[i],t=Math.min(1,(m.t+=dt)/travelSteps);
            if(dest&&(m.dx!==dest.x-m.a||m.dy!==dest.y-m.b)){
                m.dx=dest.x-m.a;
                m.dy=dest.y-m.b;
                if(m.dust){
                    m.dust.style.left=(dest.x-48*m.k)+'px';
                    m.dust.style.top=(dest.y-48*m.k)+'px';
                }
            }
            const u=smooth(Math.max(0,(t-.12)/.88)),bow=6.75*t*(1-t)*(1-t);
            m.x=m.dx*u+m.arc*bow;
            m.y=m.dy*u-m.arc*.45*bow;
            m.scale=1+.06*bow-.31*u;
            if(m.t<7)continue;
            m.node.style.transform='translate('+m.x+'px,'+m.y+'px) scale('+m.scale+')';
            m.node.style.opacity=String(1-smooth(Math.max(0,(t-.85)/.15)));
            gather(m,t);
            if(t<1)continue;
            m.dust?.remove();m.node.remove();marks.splice(i,1);updateCollectionHUD();
            pulse();
        }
    }
    function shown(){
        return Math.max(0,collected.question-(marks[0]?.f===collected?marks.length:0));
    }
    const clamp=n=>Math.min(100,Math.max(0,n));
    function state(f=collected){
        if(!f.quiz?.uid){
            f.quiz={uid:PairBook.key(route.current,selectedTopic())+'/'+(++route.serial),
                charge:0,idle:0,seconds:0,wait:0,next:0,serial:0,asked:0,right:0,blitzRight:0,blitzAsked:0,
                coins:0,xp:0,answers:[],queue:[],totals:{},closed:false,complete:false,...f.quiz};
        }
        return f.quiz;
    }
    // Простой просмотр короткой дистанции не лишает наград. Первый игровой
    // результат на ней помечает этот вылет, в том числе после возврата на 100.
    function practice(s=collected?.quiz){
        if(tutorialSession)return false;
        if(FLIGHT_GOAL<70)(s||state()).practice=true;
        return FLIGHT_GOAL<70||!!s?.practice;
    }
    function add(kind,n,obj=null){
        if(tutorialSession||!gameActive||hasWonGame||!n)return;
        const s=state();
        if(s.closed||s.complete||s.blitz||s.sky)return;
        if(obj){
            const name='paid_'+kind;
            if(obj[name])return;
            obj[name]=s.uid;
        }
        const sign=kind==='sign';
        if(!sign)return;
        s.totals[kind]=(s.totals[kind]||0)+n;
        if(collected.question>=FIND_AT)s.closed=true;
    }
    function pickup(it){
        if(!it||tutorialSession||!gameActive)return;
        const type=it.type;
        if(!['drone','phantom','water','crystal','snowjet','question','hive','web'].includes(type)){
            if(!type.startsWith('relic'))add('pickup',.5,it);
        }
        if(!['drone','phantom','water','crystal','snowjet','hive','web'].includes(type)&&(waterTime>0||crystalTime>0||window.__owlInWater>0))add('risk',2,it);
    }
    function tick(dt){
        if(!gameActive||waitingFirstTap||flightHeld||tutorialSession||deathFreeze||dt<=0)return;
        const s=state();
        land(dt);
        const sec=dt/60;
        if(!s.sky||s.sky.phase==='fly')s.seconds+=sec;
        if(s.queue.length)s.wait+=sec;
    }
    function paint(dt=0,example=null){
        if(tutorialSession&&example===null||window.__quiet019)return;
        const s=collected.quiz, sky=example===null&&s?.skyDone!=null;
        const target=example!==null?clamp(example):s?.queue?.length?100:sky?SkyFlight.progress(s,marks[0]?.f===collected?marks[0].previousPeak:undefined):clamp(s?.charge||0);
        if(last!==collected||goalMotion.matches||!dt){display=target;last=collected}
        else display+=(target-display)*(1-Math.exp(-dt/5));
        if(Math.abs(target-display)<.06)display=target;
        // В облаках виден SkyPanel. Продолжаем интерполяцию, но не перерисовываем скрытое кольцо.
        if(dt&&sky&&s.sky?.phase==='fly'&&!s.sky.finishFlag&&el?.inert)return;
        const n=Math.round(display*10);
        const end=example===null&&(sky?(s.skyDone&4)&&!s.sky:s?.closed||s?.finalOnly||s?.empty)&&!s.queue.length;
        const flags=(sky&&s.sky?64000:0)+n+(s?.empty?16000:0)+(target===100?2000:0)+(end?4000:0)+(s?.idle>config.grace?8000:0);
        const k=sky&&s.sky;
        let status='';
        if(end&&sky)status='Полёт завершён';
        else if(k?.finishFlag)status=k.finishFlag.caught?'Финиш':'Лови флажок';
        else if(k?.phase==='down')status='Спуск из облаков';
        else if(k&&k.opened>=k.limit){
            if(k.limit)status=k.leg===3?'Все вопросы Блица открыты':'Все вопросы подъёма открыты';
            else status=k.leg===3?'В Блице нет доступных вопросов':'В этом подъёме нет вопросов';
        }else if(k?.phase==='gate'||k?.phase==='up')status='Подъём в небо';
        else if(k?.phase==='unlock')status='Вопрос открывается';
        else if(k?.phase==='question')status=s.queue[0]?.deadline?'Вопрос открыт':'Вопрос открывается';
        else if(k&&k.chargedAt!=null)status='Кольцо заполнено';
        const label=status||(end?'Дальше Блиц':sky&&!k?'До подъёма в небо':'До вопроса');
        if(flags===painted&&label===paintedLabel&&dt)return;
        painted=flags;paintedLabel=label;el??=document.getElementById('flightTopic');
        el.style.setProperty('--charge',n/10+'%');
        el.style.setProperty('--energy',n/1000);
        const join=Math.max(0,Math.min(1,(n-991)/9));
        el.style.setProperty('--seal',join*join*(3-2*join));
        el.classList.toggle('ring-full',target===100&&n===1000);
        el.classList.toggle('ring-fading',!!s&&s.idle>config.grace&&target>0&&target<100&&!s.closed);
        el.classList.toggle('ring-final',!!end);
        const ring=el.querySelector('.topic-ring');
        ring.setAttribute('role',status?'img':'progressbar');
        ring.setAttribute('aria-label',label);
        if(status)ring.removeAttribute('aria-valuenow');
        else ring.setAttribute('aria-valuenow',String(end?100:Math.floor(target)));
    }
    goalMotion.addEventListener('change',clear);
    return {config,state,practice,add,pickup,tick,paint,launch,behindOwl,clear,shown,pulse};
})();

// Случайные события игры не зависят от частоты рисования частиц и облаков.
// Каждая пара хранит только последние состояния генераторов.
const FlightDice=(()=>{
    const keys=['layout','gifts','food','wild','storm','secret','freeze','fire','find','meet','card','flight','help','lake','jet','spin','frost','supply','visitors'];
    function init(s,seed){
        if(!s.streams||seed!==undefined){
            s.origin=seed??crypto.getRandomValues(new Uint32Array(1))[0];
            const rng=cityRng(s.origin);
            s.streams=Object.fromEntries(keys.map(k=>[k,(rng()*4294967296)>>>0]));
        }
        // Пара до появления раздельных потоков продолжает прежние последовательности.
        if(s.streams.lake==null||s.streams.jet==null||s.streams.spin==null||s.streams.frost==null||s.streams.supply==null||s.streams.visitors==null){
            const rng=cityRng(s.origin);
            for(const k of keys){const value=rng()*4294967296>>>0;s.streams[k]??=value}
        }
        return s.streams;
    }
    const next=n=>(Math.imul(n,1664525)+1013904223)>>>0;
    function draw(key){
        const src=!tutorialSession&&collected?.quiz?.streams;
        if(!src||!Object.hasOwn(src,key))return Math.random();
        src[key]=next(src[key]);
        return src[key]/4294967296;
    }
    return {init,draw,next};
})();
