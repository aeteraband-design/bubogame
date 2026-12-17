// Постоянные достижения. Отдельно от выплат и ежедневных испытаний.
const medals = (() => {
    const key = 'bubo_medals_v1';
    const targets = {3:100,4:500,5:6,6:4,7:24,8:24,9:50,10:100,13:50,17:6,18:100,
        20:25,23:20,27:5,30:10,31:10,33:10,35:20,39:50,48:100,50:24};
    const dishes = [
        ['pizza','burger','hotdog','icecream','drink','mocktail'],
        ['pop','donut','candy','shake','lemon','volt'],
        ['steak','bun','wine','cocoa','fish','gold'],
        ['apple','berry','nut','cap','comb','mead','juice'],
        ['banana','pine','mango','punch','coco','orchid'],
        ['dates','bread','fig','mint','water','pear','egyptBeer','oasisWine']
    ];
    function read() {
        const s = pfLoad(key,null);
        return {got:s?.got || {}, counts:s?.counts || {}, food:s?.food || {}};
    }
    function commit(s, ids, silent=false) {
        const fresh = ids.filter(n => !s.got[n]);
        for (const n of fresh) s.got[n] = Date.now();
        try { BuboStorage.setItem(key,JSON.stringify(s)); } catch { return; }
        if (!silent) for (const n of fresh) enqueue(n);
    }
    function add(n, count) {
        if (tutorialSession) return;
        const s=read();
        if (s.got[n]) return;
        const next = count ?? (s.counts[n] || 0)+1;
        s.counts[n] = Math.min(next,targets[n] || 1);
        commit(s,next >= (targets[n] || 1) ? [n] : []);
    }
    // Для старых профилей учитываем только сохранившиеся факты.
    function sync(silent=false) {
        if (tutorialSession || !pfGet()) return;
        const s=read(), before=JSON.stringify(s.counts);
        const flights=FLIGHT_TOPICS.map(id=>route.flights[id]);
        const won=f=>f.wins>0 || f.best>0;
        const done=flights.filter(won).length;
        const cities=CITIES.map(c=>c.topics.filter(id=>won(route.flights[id])).length);
        const unlocked=cities.reduce((v,n,i)=>n?Math.min(i+2,CITIES.length):v,1);
        const values={
            1:Number(done>0 || flights.some(f=>roundAt(Math.max(f.question,f.points?.peak||0))>0)),
            2:Number(done>0 || PS.wins>0), 3:PS.q, 4:PS.q, 5:unlocked, 6:Math.max(...cities),
            7:done,8:flights.filter(f=>f.best===3).length,48:PS.qzOk,
            50:flights.filter(f=>relicCount(f)===CRYSTAL_GOAL).length
        };
        const ids=[];
        for (const [id,value] of Object.entries(values)) {
            const n=+id, target=targets[n]||1;
            s.counts[n]=Math.min(target,Math.max(s.counts[n]||0,value||0));
            if (s.counts[n]===target && !s.got[n]) ids.push(n);
        }
        if (ids.length || before!==JSON.stringify(s.counts)) commit(s,ids,silent);
        return s;
    }

    // Попытка общая для карт. Смена темы завершает вылет, пауза сохраняет его.
    const topic = () => topicFlight().medalRun ??= {};
    const run = () => route.medalAttempt ??= {};
    const flight = () => topic().flight ??= {};
    function endFlight() {
        if (!tutorialSession && topicFlight()?.medalRun) delete topicFlight().medalRun.flight;
    }
    function group(n,bit,all,perFlight=false) {
        if (tutorialSession) return;
        const r=perFlight?flight():topic();
        r[n]=(r[n]||0)|bit;
        if (r[n]===all) add(n);
    }
    function meal(it) {
        if (tutorialSession) return;
        const map=route.current, id=routeFood.get(it.type)?.id || it.type;
        if (id==='burger' && !map) add(10);
        if (!map && ['pizza','burger','hotdog'].includes(id))
            group(11,{pizza:1,burger:2,hotdog:4}[id],7,true);
        if (id==='icecream') add(18);
        if (id==='pear') add(39);
        if (id==='banana' && it.thrown) { add(35);group(36,1,3,true); }
        if (!dishes[map].includes(id)) return;
        const s=read(), list=s.food[map]??=[];
        if (list.includes(id)) return;
        list.push(id);
        const total=dishes.filter((menu,i)=>menu.every(food=>s.food[i]?.includes(food))).length;
        s.counts[17]=total;
        commit(s,total===6?[51,17]:total?[51]:[]);
    }
    function effect(id) {
        if (id===1) add(23);
        if (id===4) add(30);
        if (id===5) {add(37); if (drunkTime>0) add(40);}
    }
    function drink() {
        if (tutorialSession) return;
        add(12);
        if (overeatTime>0) add(15);
        if (routeEffects.active()===5) add(40);
    }
    function eat() {
        if (tutorialSession) return;
        flight().gaps=0;
        add(9);
        if (drunkTime>0) add(15);
    }
    function gate(p) {
        if (tutorialSession || overeatTime<=0) return;
        const r=flight();
        r.gaps=p.touched?0:(r.gaps||0)+1;
        if (r.gaps===5) add(16,5);
    }
    function health() {
        if (tutorialSession || !lives || !route?.flights || hasWonGame) return;
        const r=run();
        if (lives===.5) r.half=true;
        else {
            r.chain=0;
            if (r.half && lives>=maxLives) {r.half=false;add(42);}
        }
    }
    function damage(lost) {
        if (tutorialSession) return;
        if (lost) {
            delete route.medalAttempt;
            endFlight();
        } else {
            const f=flight();
            f.gaps=0;
            if (drunkTime>0) f.drunkDamage=true;
        }
    }
    function question(secret) {
        if (tutorialSession) return;
        const r=run();
        r.chain=lives===.5?(r.chain||0)+1:0;
        if (r.chain===10) add(43,10);
        if (secret && collected.question===FLIGHT_GOAL) add(46);
        if (collected.question===ROUND_ENDS[1]) add(1);
        if (PS.q>=100) add(3,PS.q);
        if (PS.q>=500) add(4,PS.q);
    }
    function finish(f) {
        if (lives===.5) add(41);
        if (f.run===3 && !f.points.damaged) add(44);
        sync();
    }
    function answer(d,ok,remaining) {
        if (tutorialSession || !ok) return;
        if (remaining>0 && remaining<=1000) add(49);
        if (qzBatchDone(d) && d.res.slice(d.start).every(Boolean)) add(47);
        if (PS.qzOk>=100) add(48,PS.qzOk);
    }
    let serial=0;
    function art(b) {
        const prefix='medal'+(++serial)+'-';
        return b.svg.replace(/(id="|url\(#)([^")]+)/g,'$1'+prefix+'$2')
            .replace('<svg ','<svg aria-hidden="true" ');
    }
    const glue=s=>s.replace(/(^|\s)(на|по|с|из|и|в|от|во|к|без|за|у|до|\d+) /gi,'$1$2 ');
    function list() {
        const s=sync(true)||read();
        const cards=medalArt.map(b=>{
            const n=b.number, done=!!s.got[n], target=targets[n];
            const value=done?target:Math.min(target,s.counts[n]||0);
            const meter=target?'<div class="meter"><span style="--pct:'+100*value/target+'%"></span>'+value+' / '+target+'</div>':'';
            return '<div class="med '+(done?'open':'')+'" data-medal="'+n+'" style="--co:'+b.color+'">'+art(b)+
                '<div><strong>'+glue(b.name)+'</strong>'+glue(b.goal)+meter+'</div>'+
                (done?'<i class="fa-solid fa-check" aria-label="Открыто"></i>':'')+'</div>';
        });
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
        while(win.firstElementChild!==foot) roll.append(win.firstElementChild);
        win.prepend(roll);
        up.type='button';
        up.className='med-up';
        up.setAttribute('aria-label','Наверх');
        up.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24"><path d="M12 20V4M4.5 11.5L12 4l7.5 7.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        win.append(up);
        function fade(){
            const y=roll.scrollTop, rem=roll.scrollHeight-roll.clientHeight-y, show=y>180;
            const clear=47*Math.min(1,Math.max(0,(y-125)/55));
            roll.style.setProperty('--top',Math.min(32,y)+'px');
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
    // Для еды и льда берём цвет самого предмета, для остальных — светлую грань значка.
    const titleTints={15:'#ffdb79',27:'#81d5ff',30:'#c49aff',35:'#ffe06e'};
    const queue=[];
    let cue, timer, observer;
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
        const rect=host.getBoundingClientRect();
        const panel=anchor.getBoundingClientRect();
        if (rect.height && panel.height) {
            cue.style.bottom=((rect.bottom-panel.top)*host.offsetHeight/rect.height+12)+'px';
        } else cue.style.removeProperty('bottom');
    }
    function show(){
        // Следующее уведомление не должно закрывать варианты нового вопроса.
        if (cue || !queue.length || qzLocksBack()) return;
        const b=medalArt[queue.shift()-1];
        cue=document.createElement('div');
        cue.className='medal-cue';
        cue.setAttribute('role','status');
        cue.style.setProperty('--medal-accent',b.color);
        cue.style.setProperty('--medal-title',titleTints[b.number] || b.color);
        cue.innerHTML=art(b)+'<div><span>Достижение открыто!</span><strong></strong></div>';
        const host=document.getElementById('gameContainer');
        host.append(cue);
        const title=cue.querySelector('strong');
        let width;
        function layout(){
            if (title.isConnected && width!==host.clientWidth) {
                width=host.clientWidth;
                fitTitle(title,b.name);
            }
            place();
        }
        observer=new ResizeObserver(layout);
        for (const el of [host,...host.querySelectorAll('#bottomHud,#winWindow,.win-btns')]) observer.observe(el);
        layout();
        try { AudioFX.playLevelUp(); } catch {}
        timer=setTimeout(()=>{observer?.disconnect();cue.remove();cue=null;show()},3000);
    }
    function enqueue(n) {
        queue.push(n);
        if (!cue) show();
    }
    function reset(){
        clearTimeout(timer);observer?.disconnect();
        cue?.remove();cue=null;queue.length=0;
        BuboStorage.removeItem(key);
    }
    return {endFlight,
        beginDrink(){flight().drunkDamage=false;},
        endDrink(){add(13);if (!flight().drunkDamage) add(14);},
        miss(){if (!tutorialSession) run().chain=0;},add,group,meal,effect,drink,eat,gate,health,damage,question,finish,answer,
        list,scroll,place,resume:show,reset,sync};
})();
