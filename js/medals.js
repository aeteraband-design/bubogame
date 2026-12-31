// Только достижения. Номера нового списка не совпадают со старыми.
const medals = (() => {
    const key='bubo_medals_v2', legacyKey='bubo_medals_v1';
    const targets={2:10,3:3,4:6,5:20,6:100,7:100,8:40,9:5,10:15,11:5,12:50,13:50,14:2,
        15:2000,16:75,17:2,18:24,19:10,20:10,22:6,23:2,24:10,26:10,27:100,28:100,29:100,
        30:10,31:50,32:10,33:3,34:750,35:750,37:24,38:24,39:8,40:99,42:100};
    const dishes=[
        ['pizza','burger','hotdog','icecream','drink','mocktail'],
        ['pop','donut','candy','shake','lemon','volt'],
        ['steak','bun','wine','cocoa','fish','gold'],
        ['apple','berry','nut','cap','comb','mead','juice'],
        ['banana','pine','mango','punch','coco','orchid'],
        ['dates','bread','fig','mint','water','pear','egyptBeer','oasisWine']
    ];
    const eligible=()=>!tutorialSession && !BuboStorage.stopped &&
        !(gameActive && (FLIGHT_GOAL<70 || collected?.quiz?.practice));
    function read(currentAnswer){
        const data=pfLoad(key,null);
        if(data)return data;
        // Архив v1 остаётся на месте. Переносим только подтверждённые факты,
        // в том числе первый случай, когда раньше не требовалось повторений.
        const old=pfLoad(legacyKey,{}), got={}, counts={};
        const mapping={1:[1,1],4:[15,500],6:[32,4],7:[18,24],8:[37,24],10:[28,100],
            13:[29,50],17:[4,6],18:[16,100],27:[11,5],31:[24,10],32:[36,1],
            36:[21,1],39:[13,50],41:[25,1],42:[14,1],47:[30,1],48:[6,100],50:[38,24]};
        for(const [prev,[id,limit]] of Object.entries(mapping)){
            const target=targets[id]||1, value=old.got?.[prev]?limit:old.counts?.[prev]||0;
            if(value)counts[id]=Math.min(target,value);
            if(value>=target&&old.got?.[prev])got[id]=old.got[prev];
        }
        // Сохранившийся журнал позволяет восстановить лучшую серию ответов.
        let streak=0, best=0;
        for(const row of Object.values(route.journal||{}).filter(x=>x.result&&!x.practice&&x.result!==currentAnswer).sort((a,b)=>a.answered-b.answered)){
            streak=row.result.ok?streak+1:0;best=Math.max(streak,best);
        }
        counts[10]=Math.min(15,best);
        counts[34]=Math.min(750,FIGURE_TOPICS.reduce((n,id)=>n+GemBook.count(id),0));
        return {got,counts,food:old.food||{},streak};
    }
    const tasted=s=>dishes.filter((menu,i)=>menu.filter(food=>s.food[i]?.includes(food)).length>=5).length;
    function commit(s,values,silent=false){
        const fresh=[];
        for(const [id,count] of Object.entries(values)){
            const target=targets[id]||1;
            const value=Math.min(target,Math.max(s.counts[id]||0,count||0));
            if(value)s.counts[id]=value;
            if(value>=target&&!s.got[id]){s.got[id]=Date.now();fresh.push(+id)}
        }
        const data=JSON.stringify(s);
        if(BuboStorage.getItem(key)!==data){
            if(gameActive)BuboStorage.flightMedals(data);
            else BuboStorage.setItem(key,data);
        }
        if(!silent && fresh.length)enqueue(...fresh);
        return s;
    }
    function crystal(){
        // В первом снимке коллекции уже есть только что полученный кристалл.
        const known=!!BuboStorage.getItem(key);
        if(known)add(34);
        else if(eligible()){
            const s=read();commit(s,{34:s.counts[34]});
        }
    }
    function add(id,amount=1){
        if(!eligible())return;
        const s=read();
        if(!s.got[id])commit(s,{[id]:(s.counts[id]||0)+amount});
    }
    function skills(){
        const ranks=PF_SK.map(x=>skRank(x.k));
        return {19:Math.max(...ranks),39:ranks.filter(n=>n>=10).length,40:PG.lvl};
    }
    function sync(silent=false){
        if(!eligible()||!pfGet())return;
        const s=read(), topics=PairBook.topics(), subjects=topics.filter(id=>id!=='all');
        const maps=CITIES.map((_,i)=>topics.map(id=>PairBook.get(i,id,false)).filter(Boolean));
        const won=f=>f&&(f.wins>0||f.best>0);
        const cities=maps.map(fs=>fs.filter(won).length);
        const wins=maps.map(fs=>fs.reduce((total,f)=>total+(f.wins||0),0));
        const results=id=>[route.flights[id],...CITIES.map((_,i)=>PairBook.get(i,id,false))];
        const done=subjects.filter(id=>results(id).some(won)).length;
        const stars=subjects.filter(id=>results(id).some(f=>f?.best===3)).length;
        const daily=pfAwards.record();
        return commit(s,{
            1:Number(done>0 || PS.wins>0 || maps.some(fs=>fs.some(f=>won(f)||(!f.quiz?.practice&&FLIGHT_GOAL>=70&&roundAt(Math.max(f.question,f.points?.peak||0))>0)))),
            2:PS.qzOk,3:cities.filter(Boolean).length,4:tasted(s),6:PS.qzOk,15:PS.q,18:done,
            22:wins.filter(n=>n>=5).length,32:Math.max(...cities),35:PS.qzOk,37:stars,
            38:FIGURE_TOPICS.filter(id=>GemBook.full(id)).length,41:Number(!!daily.triple),42:daily.total,
            ...skills()
        },silent);
    }
    function meal(it){
        if(!eligible())return;
        const map=route.current, id=routeFood.get(it.type)?.id||it.type;
        if(!dishes[map]?.includes(id))return;
        if (!it.dailyMeal && !it.preview && !it.tutorialDemo && (it.thrown || (it.collected && items.includes(it)))) {
            it.dailyMeal=true;
            pfAwards.event('food',id);
            if(id==='banana' && it.thrown)pfAwards.event('bananaCatch');
        }
        if(id==='banana' && it.thrown)combo(1);
        const s=read(),foods=s.food[map]??=[], foodId=({burger:28,pear:13,icecream:16,fish:20,gold:20})[id];
        if(foods.includes(id)&&(!foodId||s.got[foodId]))return;
        if(!foods.includes(id))foods.push(id);
        const values={4:tasted(s)};
        if(foodId)values[foodId]=(s.counts[foodId]||0)+1;
        commit(s,values);
    }
    // При смене темы полёт ставится на паузу. Серия принадлежит своему полёту до его завершения.
    function combo(bit){
        if(!eligible())return;
        const r=topicFlight().medalRun??={};
        r.bananaStone=(r.bananaStone||0)|bit;
        if(r.bananaStone===3)add(21);
    }
    function endFlight(){
        if(!tutorialSession && topicFlight()?.medalRun)delete topicFlight().medalRun.bananaStone;
    }
    function health(){
        if(!eligible()||!lives||!route?.flights||hasWonGame)return;
        if(lives===.5)(route.medalAttempt??={}).half=true;
        else if(route.medalAttempt?.half && lives>=maxLives){
            delete route.medalAttempt.half;add(14);
        }
    }
    function damage(lost){
        if(!tutorialSession&&lost){delete route.medalAttempt;endFlight()}
    }
    function question(){
        if(!eligible())return;
        if(collected.question===ROUND_ENDS[1]||PS.q===2000)commit(read(),{
            1:Number(collected.question>=ROUND_ENDS[1]),15:PS.q
        });
    }
    function answer(q,ok){
        if(!eligible())return;
        const s=read(q.answers?.at(-1));
        s.streak=ok?Math.min(15,s.streak+1):0;
        const values={2:PS.qzOk,6:PS.qzOk,10:s.streak,35:PS.qzOk};
        if(q.blitzAsked===5 && q.blitzRight===5 && q.blitz?.size===5 && !q.perfectCounted){
            q.perfectCounted=true;
            values[30]=(s.counts[30]||0)+1;
        }
        commit(s,values);
    }
    function finish(f,result){
        if(!eligible() || f.quiz.medalsCounted)return;
        f.quiz.medalsCounted=true;
        const s=read(), q=f.quiz, values={25:Number(lives===.5)};
        const more=(id,n=1)=>values[id]=(s.counts[id]||0)+n;
        if(result.stars===3 && result.noLoss && q.blitz?.size===5 && q.blitzAsked===5 && q.blitzRight===5)more(17);
        if(f.points.clean>=80)more(26);
        more(27,result.stars);
        if(result.total>=7000)more(31);
        if(q.asked>=5 && q.right===q.asked)more(33);
        commit(s,values);
        sync();
    }
    function bonus(label){
        const n=({cool:5,energy:8,pipes:9,narrow:12})[label];
        if(n)add(n);
    }
    function daily(total,triple){
        if(eligible())commit(read(),{41:Number(triple),42:total});
    }
    let serial=0;
    function art(b) {
        const prefix='medal'+(++serial)+'-';
        return b.svg.replace(/(id="|url\(#)([^")]+)/g,'$1'+prefix+'$2')
            .replace('<svg ','<svg aria-hidden="true" ');
    }
    const glue=s=>s.replace(/(^|\s)(на|по|с|из|и|в|от|во|к|без|за|у|до|\d+) /gi,'$1$2 ');
    // Храним одну панель только у текущего переключателя целей. SVG получают
    // уникальные id при сборке, поэтому сравниваем данные до генерации SVG.
    function career(nav){
        const s=sync(true)||read();
        const key=JSON.stringify([s.got,s.counts]);
        if(nav.careerPanel?.key===key)return nav.careerPanel.body;
        const body=document.createElement('div');
        body.className='goals-body goals-career';
        body.innerHTML=list(null,s);
        nav.careerPanel={key,body};
        return body;
    }
    // У закрытых наград искры неподвижны. Один векторный рисунок на знак
    // избавляет список от сотен SVG-узлов. Открытые сохраняют живую анимацию.
    const mutedArt=new Map();
    function lockedArt(b){
        if(!mutedArt.has(b.number)){
            const svg=b.svg.replaceAll('class="spark"','class="spark" opacity=".5"');
            mutedArt.set(b.number,'<img alt="" width="52" height="52" style="flex:none;display:block;filter:grayscale(1);opacity:.69" src="data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)+'">');
        }
        return mutedArt.get(b.number);
    }
    function list(ids=null,s=ids?read():sync(true)||read()) {
        const cards=medalArt.filter(b=>!ids||ids.includes(b.number)).map(b=>{
            const n=b.number, done=!!s.got[n], target=targets[n];
            const value=done?target:Math.min(target,s.counts[n]||0);
            const meter=target?'<div class="meter"><span style="--pct:'+100*value/target+'%"></span>'+value+' / '+target+'</div>':'';
            return '<div class="med '+(done?'open':'')+'" data-medal="'+n+'" style="--co:'+b.color+'">'+(done||ids?art(b):lockedArt(b))+
                '<div><strong>'+glue(b.name)+'</strong>'+glue(b.goal)+meter+'</div>'+
                (done?'<i class="fa-solid fa-check" aria-label="Открыто"></i>':'')+'</div>';
        });
        if(ids)return cards.join('');
        return '<div class="goals-heading">Открыто<b>'+medalArt.filter(b=>s.got[b.number]).length+' из '+cards.length+'</b></div>'+cards.join('');
    }
    function scroll(win, on) {
        const old=win.querySelector('.med-roll');
        if (old) {
            win.querySelector('.med-up').remove();
            old.replaceWith(...old.children);
            win.classList.remove('medals-view');
        }
        if (!on) return;
        win.classList.add('medals-view');
        const roll=document.createElement('div'), up=document.createElement('button');
        const foot=win.querySelector('.pf-foot');
        roll.className='med-roll';
        const close=win.querySelector('.pf-x');
        while(close.nextElementSibling!==foot)roll.append(close.nextElementSibling);
        close.after(roll);
        roll.prepend(close);
        up.type='button';
        up.className='med-up';
        up.setAttribute('aria-label','Наверх');
        up.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24"><path d="M12 20V4M4.5 11.5L12 4l7.5 7.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        win.append(up);
        function fade(){
            const y=roll.scrollTop, rem=roll.scrollHeight-roll.clientHeight-y, show=y>180;
            const clear=47*Math.min(1,Math.max(0,(y-125)/55));
            syncPinnedTabs(roll);
            roll.style.setProperty('--clear',clear+'px');
            roll.style.setProperty('--bottom',(clear+Math.min(17,Math.max(0,rem)))+'px');
            up.classList.toggle('show',show);
            up.tabIndex=show?0:-1;
        }
        roll.onscroll=fade;
        requestAnimationFrame(fade);
        up.onclick=()=>roll.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    }

    // Собственная очередь не сбрасывается при очистке подсказок в конце полёта.
    const queue=[];
    let cue,timer,observer,active,exitObserver,scheduled=false;
    function fitTitle(title, name) {
        const block=title.parentElement;
        block.style.removeProperty('width');
        title.textContent=glue(name);
        const line=parseFloat(getComputedStyle(title).lineHeight);
        if (title.offsetHeight<=line+1) return;

        // Не оставляем последнее слово в одиночестве, если пара помещается.
        const text=title.textContent;
        if (text.split(' ').length>2) {
            title.textContent=text.replace(/ (\S+)$/,' $1');
            if (title.scrollWidth>title.clientWidth || title.offsetHeight>2*line+1) title.textContent=text;
        }
        // Убираем свободное поле справа, учитывая обе строки и подпись.
        const range=document.createRange();
        range.selectNodeContents(title);
        const titleWidths=Array.from(range.getClientRects(),r=>r.width);
        range.selectNodeContents(block.querySelector('span'));
        const widest=Math.max(range.getBoundingClientRect().width,...titleWidths);
        block.style.width=Math.ceil(widest+1)+'px';
    }
    // При финише меняем опорную точку, сохраняя элемент и очередь.
    function place(){
        if (!cue) return;
        const host=document.getElementById('gameContainer');
        const buttons=document.querySelector('#winModal .win-btns');
        const anchor=buttons?.offsetHeight ? buttons : document.getElementById('bottomHud');
        const rect=host.getBoundingClientRect(),panel=anchor.getBoundingClientRect();
        const scale=rect.height/host.offsetHeight||1;
        cue.style.removeProperty('transform');
        cue.style.removeProperty('padding-block');
        if (rect.height && panel.height) {
            cue.style.bottom=((rect.bottom-panel.top)/scale+12)+'px';
            if(anchor.id==='bottomHud'){
                const size=cue.getBoundingClientRect().height;
                // Панель масштабируется отдельно. У длинной подписи две строки.
                const gap=(size+12*scale)*anchor.offsetHeight/panel.height+9;
                anchor.style.setProperty('--award-space',Math.ceil(gap)+'px');
            }
        } else {
            // В меню тост между логотипом и сроком доступа, вне кнопок выбора темы.
            const access=document.getElementById('accessBtn')?.getBoundingClientRect();
            const logo=document.querySelector('#startScreen .lg-tile')?.getBoundingClientRect();
            if(!access?.height||!logo?.height){cue.style.removeProperty('bottom');return}
            const gap=(access.top-logo.bottom)/scale;
            if(gap<76)cue.style.paddingBlock='5px';
            const k=Math.max(.8,Math.min(1,(gap-12)/cue.offsetHeight));
            cue.style.transformOrigin='center bottom';
            cue.style.transform='translateX(-50%) scale('+k+')';
            cue.style.bottom=((rect.bottom-access.top)/scale+Math.max(5,(gap-cue.offsetHeight*k)/2))+'px';
        }
    }
    // Закрытие проигрыша может сразу открыть лавку. Ждём фактического
    // выхода с последнего экрана, независимо от кнопки или жеста «Назад».
    function waitForExit(modal){
        exitObserver?.disconnect();
        exitObserver=new MutationObserver(()=>{
            if(!modal.classList.contains('hidden'))return;
            exitObserver.disconnect();exitObserver=null;
            show();
        });
        exitObserver.observe(modal,{attributes:true,attributeFilter:['class']});
    }
    function show(){
        if(cue||!queue.length||window.FlightQuiz?.frozen||BuboStorage.stopped)return;
        const blocking=document.querySelector('#gameOverModal:not(.hidden),#shopModal:not(.hidden)');
        if(blocking){waitForExit(blocking);return}
        if(document.querySelector('#winModal:not(.hidden),#rouletteModal:not(.hidden),#cityModal:not(.hidden),#profModal:not(.hidden),dialog[open]'))return;
        // Прерванную плашку дочитывают первой, без повторного сигнала.
        const batch=queue.splice(0,queue[0].shown?1:queue.length), ids=[...new Set(batch.flatMap(x=>x.ids))];
        const coins=batch.reduce((n,x)=>n+x.coins,0), titles=batch.flatMap(x=>x.titles);
        const present=batch.find(x=>x.present)?.present||'';
        const b=ids.length?medalArt.find(x=>x.number===ids[0]):null;
        const money='+'+coins+' '+ruPlural(coins,['монета','монеты','монет']);
        const spare=present==='attempt',extra=batch.some(x=>x.extra);
        const name=b?.name||(spare?'+1 запасная попытка':titles.length>1?'Выполнено заданий · '+titles.length:titles[0]||(extra?'Полная копилка':money));
        let caption=ids.length>1?'Новых достижений · '+ids.length:b?'Достижение открыто!':
            present&&!titles.length?'Подарок за вход':titles.length>1?'Испытания выполнены!':'Испытание выполнено!';
        if(coins&&(titles.length||b||spare))caption=b||present?'За '+(present?'день':'испытания')+' · '+money:caption+'  '+money;
        if(ids.length>1&&coins)caption=ids.length+' '+ruPlural(ids.length,['медаль','медали','медалей'])+(present?' · За день ':' · За задания ')+money;
        if(extra&&!titles.length&&!b&&!present)caption='Ещё одна награда!  '+money;
        if(spare&&b)caption+=' · +1 попытка';
        active={ids,coins,titles,present,extra,shown:true};
        cue=document.createElement('div');
        cue.className='medal-cue';cue.dataset.number=b?.number||'daily';
        cue.setAttribute('role','status');
        cue.style.setProperty('--medal-accent',b?.color||'#66efd3');
        cue.style.setProperty('--medal-title',b?.color||'#ffda73');
        cue.innerHTML=(b?art(b):present?'<i class="daily-burst fa-solid fa-gift"></i>':'<i class="daily-burst">'+dailyRocket()+'</i>')+'<div><span></span><strong></strong></div>';
        cue.querySelector('span').textContent=caption;
        const host=document.getElementById('gameContainer');
        host.append(cue);
        const title=cue.querySelector('strong');
        let width;
        function layout(){
            if(title.isConnected && width!==host.clientWidth){
                width=host.clientWidth;fitTitle(title,name);
            }
            place();
        }
        observer=new ResizeObserver(layout);
        for(const el of [host,cue,...host.querySelectorAll('#bottomHud,#winWindow,.win-btns')])observer.observe(el);
        layout();
        if(!batch[0].shown){
            Haptics.vibrate(18);
            try { if(b)AudioFX.playLevelUp();else AudioFX.playStarCollect() } catch {}
        }
        timer=setTimeout(()=>{observer.disconnect();cue.remove();cue=null;active=null;show()},3000);
    }
    // Одновременные награды собираются после завершения записи, без очереди из пяти плашек.
    // С начала финишного опроса сохраняем награды вместе с ответами. Так даже
    // при перезапуске во время Блица они попадут в итоги ровно один раз.
    function push(event){
        const q=collected?.quiz;
        if(q&&(q.finishing||flightComplete(collected)&&(!hasWonGame||q.unseen))&&!q.practice){
            const r=q.finishPrizes??={ids:[],coins:0};
            r.ids=[...new Set([...r.ids,...event.ids])];
            r.coins+=event.coins;
            if(event.present)r.present=event.present;
            return;
        }
        queue.push(event);
        if(!scheduled){scheduled=true;queueMicrotask(()=>{scheduled=false;show()})}
    }
    function enqueue(...ids){push({ids,coins:0,titles:[]})}
    function notify(titles,coins,present='',extra=0){push({ids:[],coins,titles,present,extra})}
    // Подарок уже зачислен. Не переносим плашку входа из меню в полёт.
    function leaveMenu(){
        const gift=e=>e?.present&&!e.ids.length&&!e.titles.length&&!e.extra;
        if(gift(active)){
            clearTimeout(timer);observer?.disconnect();
            cue.remove();cue=null;active=null;
        }
        for(let i=queue.length-1;i>=0;i--)if(gift(queue[i]))queue.splice(i,1);
        if(queue.length)queueMicrotask(show);
    }
    function defer(modal){
        if(cue){
            clearTimeout(timer);observer?.disconnect();
            queue.unshift(active);
            cue.remove();cue=null;active=null;
        }
        if(modal&&queue.length)waitForExit(modal);
    }
    function receipt(q){
        const r=q.finishPrizes;
        if(!r)return '';
        const badges=r.ids.map(n=>medalArt.find(b=>b.number===n)).filter(Boolean);
        const coins=r.coins?'+'+r.coins+' '+ruPlural(r.coins,['монета','монеты','монет']):'';
        const extra=[r.present==='attempt'?'Запасная попытка':null,coins].filter(Boolean).join(' · ');
        const link=coins&&!r.present?'<button type="button" class="won-awards won-daily" aria-expanded="false" aria-controls="resultsSheet">'+
            dailyRocket()+'<strong>За испытания</strong><b>'+coins+'</b><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>':'';
        if(link&&!badges.length)return link;
        const symbols=badges.length?badges.slice(0,3).map(art).join(''):r.present?'<i class="fa-solid fa-gift"></i>':dailyRocket();
        const label=badges.length===1?'Новое достижение':'Новые достижения · '+badges.length;
        const daily=extra?(r.present?'За вход':'За испытания')+' · '+extra:'';
        const content='<div>'+symbols+'</div><div><strong>'+(badges.length?label:daily)+'</strong>'+
            (badges.length&&extra&&!link?'<span>'+daily+'</span>':'')+'</div>';
        return badges.length?'<button type="button" class="won-awards" aria-expanded="false" aria-controls="resultsSheet">'+content+
            '<i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>'+link:'<div class="won-awards">'+content+'</div>';
    }
    function reset(){
        defer();queue.length=0;
        exitObserver?.disconnect();exitObserver=null;
        BuboStorage.removeItem(key);BuboStorage.removeItem(legacyKey);
    }
    return {defer,leaveMenu,endFlight,add,crystal,combo,meal,health,damage,question,finish,answer,bonus,daily,notify,
        list,career,scroll,place,resume:show,reset,sync,receipt};
})();
