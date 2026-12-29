// Внизу знаки ведут к подъёму. Над облаками кольцо показывает сбор до карточки.
const FlightRing=(()=>{
    const config={rhythm:'ring',fade:1,damage:4,minimum:8,grace:5,progress:7,blitz:5,read:5,entry:'safe',returnMode:'same',background:'frost',brakeMs:420};
    let display=0,painted=-1,last=null,el,trail,rock,paintedLabel;
    // Состояние начисления сохраняется сразу. Счётчик и дуга ждут прилёта
    // значка. Время берём из шага игры, чтобы остановиться вместе с паузой.
    const marks=[];
    function launch(x,y,previousPeak){
        if(tutorialSession||goalMotion.matches||window.__quiet019||!gameActive)return;
        const icon=document.getElementById('flightTopicIcon');
        const rect=icon.getBoundingClientRect(),host=container.getBoundingClientRect();
        if(!rect.width)return;
        const node=document.createElement('i');
        node.className='route-pickup '+icon.className;
        node.setAttribute('aria-hidden','true');
        node.style.color=CATEGORIES.question.color;
        const z=viewScale*WORLD_K;
        const a=((x-width/2)*camZoom+width/2)*z,b=((y-height/2)*camZoom+height/2)*z;
        const dx=rect.left+rect.width/2-host.left-a,dy=rect.top+rect.height/2-host.top-b;
        node.style.left=a+'px';node.style.top=b+'px';
        container.append(node);
        marks.push({node,dx,dy,f:collected,previousPeak,t:0});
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
        for(const m of marks)m.node.remove();
        marks.length=0;updateCollectionHUD();
    }
    function land(dt){
        if(!marks.length)return;
        if(marks[0].f!==collected||goalMotion.matches||window.__quiet019){clear();return}
        for(let i=marks.length-1;i>=0;i--){
            const m=marks[i],t=Math.min(1,clamp((m.t+=dt)/29));
            // Сначала небольшой отскок вперёд и вверх, затем дуга в центр кольца.
            const v=Math.max(0,(t-.2)/.8),u=v*v*(3-2*v);
            const arc=Math.sin(Math.PI*t),kick=6.75*t*(1-t)*(1-t);
            const x=m.dx*u+32*kick+15*arc, y=m.dy*u-18*kick;
            m.node.style.transform='translate('+x+'px,'+y+'px) rotate('+(-17*arc)+'deg) scale('+(1+.13*arc-.18*t)+')';
            m.node.style.opacity=String(Math.min(1,t*9));
            if(t<1)continue;
            m.node.remove();marks.splice(i,1);updateCollectionHUD();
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
        const n=Math.round(display*10);
        const end=example===null&&(sky?s.skyDone===7&&!s.sky:s?.closed||s?.finalOnly||s?.empty)&&!s.queue.length;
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
    return {config,state,practice,add,pickup,tick,paint,launch,clear,shown,pulse};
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
