// Два счётчика: знаки ведут к финишу, кольцо — к ближайшему вопросу.
const FlightRing=(()=>{
    const config={rhythm:'ring',fade:1,damage:4,minimum:8,grace:5,progress:7,blitz:5,read:5,entry:'safe',returnMode:'same',background:'frost',brakeMs:420};
    let display=0,painted=-1,last=null,el,trail;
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
    function enqueue(s){
        const level=getDifficultyIndex(),lvl=['s','s','l','l','m','m','x'][level];
        const event={key:s.uid+'/q'+(++s.serial),tour:level+1,lvl,at:collected.question,time:s.seconds};
        s.queue.push(event);
        if(s.queue.length===1)s.wait=0;
        s.dirty=true;
    }
    function add(kind,n,obj=null){
        if(tutorialSession||!gameActive||hasWonGame||!n)return;
        const s=state();
        if(s.closed||s.complete||s.blitz||s.empty||s.finalOnly)return;
        if(obj){
            const name='paid_'+kind;
            if(obj[name])return;
            obj[name]=s.uid;
        }
        const sign=kind==='sign';
        if(collected.question>FIND_AT)return;
        if(kind==='damage'&&n<0)n*=skChargeLoss();
        s.totals[kind]=(s.totals[kind]||0)+n;
        if(n>0)s.idle=0;
        if(config.rhythm==='ring'){
            s.charge=Math.max(0,s.charge+n);
            while(s.charge>=100){s.charge-=100;enqueue(s)}
        }else if(sign&&(config.rhythm==='ten'?collected.question%10===0:ROUND_ENDS.includes(collected.question))){
            enqueue(s);
        }
        if(sign&&collected.question>=FIND_AT)s.closed=true;
        const target=document.querySelector('#flightTopic .topic-ring');
        if(target&&!goalMotion.matches&&!window.__quiet019){
            const k=n<0?.91:n>=6?1.19:n>=1?1.095:1.04;
            trail?.cancel();
            trail=target.animate([{scale:1},{scale:k,offset:.34},{scale:1}],{duration:sign?460:260,easing:'ease-out'});
        }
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
        const sec=dt/60;
        s.seconds+=sec;
        if(s.queue.length)s.wait+=sec;
        if(s.closed||s.empty||s.finalOnly||config.rhythm!=='ring')return;
        if(!items.some(it=>!it.collected&&!it.pipeFall&&!it.fadeAway&&!pipePickups.reserved(it)&&it.x>owl.x+owl.radius&&it.x<width&&it.y>0&&it.y<height&&
           !['water','crystal','snowjet','drone','phantom','hive','web'].includes(it.type)))return;
        s.idle+=sec;
        const decay=Math.min(sec,Math.max(0,s.idle-config.grace))*config.fade*skChargeLoss();
        if(s.charge>0&&decay){
            s.totals.fade=(s.totals.fade||0)+Math.min(s.charge,decay);
            s.charge=Math.max(0,s.charge-decay);
        }
    }
    function paint(dt=0,example=null){
        if(tutorialSession&&example===null||window.__quiet019)return;
        const s=collected.quiz, target=example!==null?clamp(example):s?.queue?.length?100:clamp(s?.charge||0);
        if(last!==collected||goalMotion.matches||!dt){display=target;last=collected}
        else display+=(target-display)*(1-Math.exp(-dt/5));
        if(Math.abs(target-display)<.06)display=target;
        const n=Math.round(display*10);
        const end=(s?.closed||s?.finalOnly||s?.empty)&&!s.queue.length;
        const flags=n+(s?.empty?16000:0)+(target===100?2000:0)+(end?4000:0)+(s?.idle>config.grace?8000:0);
        if(flags===painted&&dt)return;
        painted=flags;el??=document.getElementById('flightTopic');
        el.style.setProperty('--charge',n/10+'%');
        el.style.setProperty('--energy',n/1000);
        const join=Math.max(0,Math.min(1,(n-991)/9));
        el.style.setProperty('--seal',join*join*(3-2*join));
        el.classList.toggle('ring-full',target===100&&n===1000);
        el.classList.toggle('ring-fading',!!s&&s.idle>config.grace&&target>0&&target<100&&!s.closed);
        el.classList.toggle('ring-final',!!end);
        const ring=el.querySelector('.topic-ring'),final=!!end;
        ring.setAttribute('role','progressbar');
        ring.setAttribute('aria-label',s?.empty?'Все вопросы сыграны':final?'Дальше Блиц':'До вопроса');
        ring.setAttribute('aria-valuenow',String(final?100:Math.floor(target)));
    }
    return {config,state,practice,add,pickup,tick,paint};
})();

// Случайные события игры не зависят от частоты рисования частиц и облаков.
// Каждая пара хранит только последние состояния генераторов.
const FlightDice=(()=>{
    const keys=['layout','gifts','food','wild','storm','secret','freeze','fire','find','meet','card','flight','help','lake','jet','spin','frost','supply'];
    function init(s,seed){
        if(!s.streams||seed!==undefined){
            s.origin=seed??crypto.getRandomValues(new Uint32Array(1))[0];
            const rng=cityRng(s.origin);
            s.streams=Object.fromEntries(keys.map(k=>[k,(rng()*4294967296)>>>0]));
        }
        // Пара до появления раздельных потоков продолжает прежние последовательности.
        if(s.streams.lake==null||s.streams.jet==null||s.streams.spin==null||s.streams.frost==null||s.streams.supply==null){
            const rng=cityRng(s.origin);
            for(const k of keys){const value=rng()*4294967296>>>0;s.streams[k]??=value}
        }
        return s.streams;
    }
    function draw(key){
        const src=!tutorialSession&&collected?.quiz?.streams;
        if(!src||!Object.hasOwn(src,key))return Math.random();
        src[key]=(Math.imul(src[key],1664525)+1013904223)>>>0;
        return src[key]/4294967296;
    }
    return {init,draw};
})();
