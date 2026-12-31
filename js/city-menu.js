const cityButton = document.getElementById('cityButton');
const cityModal = document.createElement('div');
cityModal.id = 'cityModal';
cityModal.className = 'hidden';
cityModal.innerHTML = `<section id="cityWindow" role="dialog" aria-modal="true" aria-labelledby="cityTitle">
    <div id="cityList" aria-label="Карты" role="group">
    <button id="closeCitiesBtn" aria-label="Закрыть"><i class="fa-solid fa-xmark"></i></button>
    <header><div class="route-emblem"><div class="city-compass" aria-hidden="true">
        <i class="fa-solid fa-map-location-dot"></i>
        <span style="left:2%;top:33%;--s:8px;--d:0s">✦</span>
        <span style="left:100%;top:60%;--s:7px;--d:.9s">✦</span>
        <span style="left:83%;top:10%;--s:6px;--d:1.7s">✦</span>
    </div>
    </div><h2 id="cityTitle">МАРШРУТ</h2><div id="cityHint" aria-live="polite"></div>
    </header><div class="route-cards"></div></div>
    <div class="city-actions">
        <button id="cityContinue" type="button" class="btn-bubo"></button>
    </div>
</section>`;
document.getElementById('gameContainer').appendChild(cityModal);
// Оба кадра рисуются из актуальной сцены без растяжения.
const cityThumbnails = [];
function cityPreviewPosition(i){return 'center '+[62,55,36,49,61,51][i]+'%'}
function cityPreview(el,i) {
    const home=el===cityButton, kind=home?'home':'route';
    const cache=cityThumbnails[i]??={};
    if (!cache[kind]) {
        const mode=home?'home':true;
        const image=cityPicture(i,mode);
        const {x,y,w,h}=cityFrame(i,home);
        const thumb=document.createElement('canvas');
        thumb.height=252;thumb.width=Math.round(thumb.height*w/h);
        const g=thumb.getContext('2d');
        if (i) g.filter='brightness(1.24)';
        g.imageSmoothingQuality='high';
        g.drawImage(image,x,y,w,h,0,0,thumb.width,thumb.height);
        cache[kind]=thumb.toDataURL();
        cityPictures.delete(i+':'+mode+':false');
    }
    const img=el.querySelector('img');
    if(!home)img.style.objectPosition=cityPreviewPosition(i);
    else if(i===0)img.style.objectPosition='left';
    img.src=cache[kind];
}
const topicChoices=document.getElementById('topicChoices');
topicChoices.addEventListener('click',e=>{
    e.stopPropagation();
    const btn=e.target.closest('[data-topic]');
    if (!btn || (e.detail && topicSlider.blockClick())) return;
    activateTopic(btn,!e.detail);
});
function activateTopic(btn,keyboard=false){
    if (btn.dataset.topic===selectedTopic()) { showFlightGoals('topic'); return; }
    if (route.pending) return;
    chooseCity(route.current,false,btn.dataset.topic);
    if (keyboard) topicChoices.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
}
const topicSlider=(()=>{
    const dots=document.getElementById('topicDots'), area=topicChoices, reduce=matchMedia('(prefers-reduced-motion: reduce)');
    const viewport=document.getElementById('topicViewport'),track=document.getElementById('topicTrack');
    const menu=document.getElementById('startScreen');
    let press,skip=false,hint,dir=1,anim,jump,entry;
    const pages=()=>{
        const [all,...rest]=PairBook.topics(), result=[[all]];
        for(let i=0;i<rest.length;i+=4) result.push(rest.slice(i,i+4));
        return result;
    };
    function page(){
        const list=pages();
        if(!list[route.slider])route.slider=0;
        return list[route.slider];
    }
    function paint(ids){
        stopEntry();
        dots.style.setProperty('--map-ink',CITIES[route.current].color);
        area.classList.toggle('single',ids.length===1);
        const list=pages();
        dots.classList.toggle('first',route.slider===0);
        dots.classList.toggle('last',route.slider===list.length-1);
        if(dots.children.length!==list.length){
            dots.innerHTML=list.map((_,i)=>'<button type="button" aria-label="Страница '+(i+1)+' из '+list.length+'" data-page="'+i+'"></button>').join('');
        }
        [...dots.children].forEach((el,i)=>el.setAttribute('aria-current',String(i===route.slider)));
        idle();
        showNeighbors(list);
    }
    // Соседние темы уже видны в покое. Сдвигается одна непрерывная дорожка.
    function showNeighbors(list,from=route.slider,through=1){
        track.querySelectorAll('.topic-peek').forEach(el=>el.remove());
        for(let side=-1;side<=through;side++){
            if(!side)continue;
            const index=Math.sign(from-route.slider)===side?from:route.slider+side;
            const ids=list[through>1?index%list.length:index];
            if(!ids)continue;
            const peek=document.createElement('div');
            peek.index=index;
            peek.className='topic-peek'+(side<0?' previous':'')+(ids.length===1?' single':'');
            if(side>1)peek.style.left=side*100+'%';
            if(side>1||index>=list.length)peek.classList.add('entry-page');
            peek.inert=true;peek.setAttribute('aria-hidden','true');
            peek.innerHTML=topicMarkup(ids,'peek-'+side+'-');
            track.append(peek);
        }
    }
    function stopEntry(){
        if(!entry)return;
        entry.cancel();
        entry=null;
        track.querySelectorAll('.entry-page').forEach(el=>el.remove());
    }
    function stopPeek(){
        anim?.cancel();anim=null;
        track.style.transform='';
        if(jump){jump=false;showNeighbors(pages())}
    }
    function animate(frames,settings){
        const running=anim=track.animate(frames,settings);
        running.onfinish=()=>{if(anim===running)stopPeek()};
    }
    const translate=ratio=>'translateX('+ratio*100+'%)';
    function settle(from){
        track.style.transform='';
        if(reduce.matches||Math.abs(from)<.002){stopPeek();return}
        animate([{transform:translate(from)},{transform:'translateX(0%)'}],
            {duration:125+190*Math.abs(from),easing:'cubic-bezier(.2,.72,.24,1)'});
    }
    function go(i,drag=0){
        const list=pages(),old=route.slider;
        if(!list[i]||i===old||route.pending){settle(drag);return}
        route.slider=i;
        renderTopicChoices();syncChosenName();
        // Новая страница становится основной сразу. Старую доводим до края
        // с тем же смещением, которое было под пальцем в момент отпускания.
        if(!reduce.matches){
            // При переходе через несколько точек до доводки видна исходная страница.
            if(Math.abs(i-old)>1){jump=true;showNeighbors(list,old)}
            settle(Math.sign(i-old)+drag);
        }
    }
    function available(){
        return !document.hidden&&!gameActive&&!tutorialSession&&!reduce.matches&&!press&&!route.pending&&
            !document.querySelector('dialog[open]')&&!menu.matches('.hidden,.menu-under-pop,[inert]')&&
            !document.documentElement.classList.contains('needs-tutorial');
    }
    function suggest(){
        if(entry||!available())return;
        const list=pages();
        if(route.slider===0)dir=1;
        if(route.slider===list.length-1)dir=-1;
        if(!list[route.slider+dir])return;
        const shift='translateX('+(-dir*39)+'px)';
        animate([{transform:'none'},{transform:shift,offset:.42},{transform:shift,offset:.56},{transform:'none'}],
            {duration:1250,easing:'ease-in-out'});
        dir*=-1;
    }
    function idle(){
        press=null;stopPeek();scheduleHint();
    }
    function scheduleHint(){
        clearTimeout(hint);
        if(document.hidden||tutorialSession||reduce.matches||menu.matches('.hidden,.menu-under-pop,[inert]'))return;
        // Отсчёт от открытия меню или окончания жеста. На средней странице
        // suggest чередует стороны, на краю показывает доступную соседку.
        hint=setTimeout(function remind(){
            if(available())suggest();
            hint=setTimeout(remind,4000);
        },2000);
    }
    reduce.addEventListener('change',()=>{stopEntry();idle()});
    addEventListener('blur',idle);
    const observer=new MutationObserver(idle);
    observer.observe(menu,{attributes:true,attributeFilter:['inert','class']});
    // Первый выезд считаем от видимого меню, в том числе после обучения.
    // Один выезд за загрузку. Отдельная координата translate сохраняет
    // раскладку, подсветку и нажатие кнопок. Логотипом управляет boot.js.
    let entered=false;
    function enterMenu(){
        if(entered)return;
        entered=true;
        if(reduce.matches)return;
        // Выезжающие кнопки не должны создавать временную полосу прокрутки.
        const fits=menu.scrollHeight<=menu.clientHeight;
        if(fits)menu.classList.add('menu-arriving');
        let last, end=0;
        function arrive(el,frames,delay,duration,easing='linear'){
            if(!el||!el.getClientRects().length)return;
            const motion=el.animate(frames,{id:'menu-arrive',duration,delay,fill:'backwards',easing});
            if(delay+duration>end){last=motion;end=delay+duration}
        }
        for(const el of menu.querySelectorAll('#profPlate,#menuCoins,#openShopBtn,#openDailyBtn,#openRouletteBtn,#openAdminBtn'))
            arrive(el,[{translate:'0 -58px',opacity:0},{translate:'0 0',opacity:1}],0,570,'cubic-bezier(.25,.55,.25,1)');

        // Карта и темы поднимаются одним блоком и чуть оседают на место.
        arrive(menu.querySelector('#cityButton')?.parentElement,[
            {translate:'0 calc(100% + 100px)',easing:'cubic-bezier(.2,.65,.25,1)'},
            {translate:'0 -9px',offset:.68,easing:'cubic-bezier(.32,0,.24,1)'},
            {translate:'0 0'}
        ],40,540);
        for(const [id,delay] of [['openRulesBtn',320],['startBtn',390],['openSettingsBtn',460],
            ['resetProgressBtn',390],['menuTutorialBtn',320],['skipLesson',390]])
            arrive(document.getElementById(id),[
                {translate:'0 148px',easing:'cubic-bezier(.18,.68,.26,1)'},
                {translate:'0 -4px',offset:.74,easing:'ease-in-out'},
                {translate:'0 0'}
            ],delay,390);
        arrive(document.getElementById('accessBtn'),
            [{translate:'0 15px',opacity:0},{translate:'0 0',opacity:1}],555,240,'cubic-bezier(.2,.7,.25,1)');
        if(fits){
            const clear=()=>menu.classList.remove('menu-arriving');
            if(last)last.onfinish=last.oncancel=clear;
            else clear();
        }
    }
    function reveal(){
        if(document.hidden||document.documentElement.matches('.booting')||
            !menu.classList.contains('has-prof')||menu.matches('.hidden,.menu-under-pop,[inert]')||
            document.querySelector('dialog[open]'))return;
        enterMenu();
        if(document.documentElement.classList.contains('needs-tutorial')||!area.childElementCount)return;
        firstMenu.disconnect();
        document.removeEventListener('visibilitychange',reveal);
        document.removeEventListener('close',reveal,true);
        scheduleHint();
        const list=pages(),distance=Math.min(2,list.length-1);
        if(reduce.matches||!distance)return;
        // Прокручиваем только копии. Выбранная тема и страница остаются на месте.
        showNeighbors(list,route.slider,distance);
        entry=track.animate([{transform:translate(-distance)},{transform:translate(0)}],
            {id:'topic-entry',delay:645,duration:760,fill:'backwards',easing:'cubic-bezier(.36,.03,.19,1)'});
        entry.onfinish=()=>{stopEntry();scheduleHint()};
    }
    const firstMenu=new MutationObserver(reveal);
    firstMenu.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
    firstMenu.observe(menu,{attributes:true,attributeFilter:['inert','class']});
    firstMenu.observe(area,{childList:true});
    document.addEventListener('visibilitychange',reveal);
    document.addEventListener('close',reveal,true);
    document.addEventListener('keydown',()=>{stopEntry();idle()},true);
    dots.addEventListener('keydown',e=>{
        if(!e.target.matches('[data-page]'))return;
        const n=dots.childElementCount;
        const i={ArrowLeft:route.slider-1,ArrowRight:route.slider+1,Home:0,End:n-1}[e.key];
        if(!Number.isInteger(i))return;
        e.preventDefault();e.stopPropagation();
        go(Math.max(0,Math.min(n-1,i)));dots.children[route.slider].focus({preventScroll:true});
    });


    dots.addEventListener('click',e=>{
        e.stopPropagation();
        const b=e.target.closest('[data-page]');
        if(b)go(+b.dataset.page);
    });
    viewport.addEventListener('pointerdown',e=>{
        stopEntry();
        if(!e.isPrimary||e.button!==0||route.pending)return;
        clearTimeout(hint);
        skip=false;
        const box=track.getBoundingClientRect();
        // При повторном свайпе подхватить ещё движущуюся страницу без скачка.
        let start=0;
        if(anim){
            const frame=viewport.getBoundingClientRect(),width=area.getBoundingClientRect().width;
            start=(box.left-frame.left-(frame.width-width)/2)/box.width;
            anim.cancel();anim=null;
            track.style.transform=translate(start);
        }
        press={id:e.pointerId,button:e.target.closest('[data-topic]'),x:e.clientX,y:e.clientY,width:box.width,start,shift:start,list:pages()};
    });
    function drag(e){
        if(!press||press.id!==e.pointerId)return;
        const dx=e.clientX-press.x,dy=e.clientY-press.y;
        if(!press.moving){
            if(Math.abs(dx)<(e.pointerType==='touch'?12:6)||Math.abs(dx)<=Math.abs(dy)*1.25)return;
            press.moving=true;
            if(viewport.hasPointerCapture(e.pointerId)===false&&e.type==='pointermove')viewport.setPointerCapture(e.pointerId);
        }
        if(reduce.matches)return;
        const pos=Math.max(-1,Math.min(1,press.start+dx/press.width));
        const index=route.slider-Math.sign(pos),ids=pos?press.list[index]:null;
        // Лёгкое сопротивление на краях без перехода с последней страницы на первую.
        press.shift=ids?pos:pos*.16;
        track.style.transform=translate(press.shift);
    }
    function release(e){
        if(!press||press.id!==e.pointerId)return;
        if(e.type==='pointerup')drag(e);
        const {x,y,moving,shift,button}=press;
        press=null;
        const dx=e.clientX-x,dy=e.clientY-y;
        // После свайпа браузер может не прислать click для следующего касания.
        // Выбираем карточку при отпускании и игнорируем только click этого жеста.
        const touch=e.pointerType==='touch';
        skip=!!moving||touch;
        if(touch&&e.type==='pointerup'&&!moving&&button?.isConnected&&!button.disabled&&
            Math.abs(dx)<12&&Math.abs(dy)<12){
            settle(shift);
            scheduleHint();
            activateTopic(button);
            return;
        }
        // Если перехватили доводку и старая страница ещё в кадре, сначала закончим этот переход.
        if(e.type==='pointerup'&&moving&&shift*dx>=0&&Math.abs(dx)>24&&Math.abs(dx)>Math.abs(dy)*1.25){
            go(route.slider-Math.sign(dx),shift);
        }else settle(shift);
        scheduleHint();
    }
    document.addEventListener('pointermove',drag,true);
    document.addEventListener('pointerup',release,true);
    document.addEventListener('pointercancel',release,true);
    document.addEventListener('visibilitychange',idle);
    document.addEventListener('pointerdown',e=>{if(!menu.classList.contains('hidden')&&!viewport.contains(e.target)){stopEntry();idle()}},true);
    document.addEventListener('scroll',idle,true);
    return {page,paint,go,pages,blockClick:()=>skip};
})();

function renderTopicChoices(c) {
    const quick=document.getElementById('monthBtn');
    quick.querySelector('b').textContent=String(goldCount());
    quick.setAttribute('aria-label','Золотая рулетка. В запасе '+vicSpinsWord(goldCount()));
    const ids=topicSlider.page();
    const key=[FLIGHT_GOAL,route.current,selectedTopic(),route.pending,route.slider,PairBook.topics().length,...ids.map(id=>{
        const f=PairBook.get(route.current,id,false);
        return id+':'+(f?.question||0)+'-'+(f?.best||0)+'-'+topicStatus(f);
    })].join('|');
    if (topicChoices.dataset.state===key) return;
    topicChoices.dataset.state=key;
    topicSlider.paint(ids);
    topicChoices.innerHTML=topicMarkup(ids);
}
function topicStatus(f){
    if(FlightAttempts.held(f))return 'held';
    return FlightAttempts.ongoing(f)?'resume':'';
}
function topicMarkup(ids,preview=''){
    return ids.map(id=>{
        const t=qzTheme(id), f=PairBook.get(route.current,id,false)||{question:0,best:0};
        const status=topicStatus(f),stars=cityStars(f.best,preview+id);
        return `<button type="button" ${preview?'tabindex="-1"':'data-topic="'+id+'"'} style="--topic:${flightColor(t)};--flight-progress:${100*flightShare(f)}%;--ring-share:${flightShare(f)}" class="topic-panel" aria-pressed="${selectedTopic()===id}" ${route.pending && selectedTopic()!==id?'disabled':''}>
            <i class="fa-solid fa-circle-info menu-goals" ${selectedTopic()===id?'aria-label="О теме и статистика"':'aria-hidden="true"'}></i>
            <span class="topic-ring" aria-hidden="true"><i class="fa-solid ${t.icon}"></i></span>
            ${status?'':stars}
            <b class="topic-name${t.name.length>=10?' long':''}">${t.name}</b>
            <span class="flight-count${status?' has-progress':''}">${status==='held'?'<i class="fa-solid fa-circle-pause" aria-label="Полёт на паузе"></i>':status?'<i class="fa-solid fa-rotate-right" aria-label="Для продолжения нужна новая попытка"></i>':'<i class="fa-solid fa-layer-group" aria-label="Значки темы"></i>'}
                <span class="topic-value"><strong>${f.question}</strong>/<span>${FLIGHT_GOAL}</span></span>
                ${status?stars:''}
            </span>
            </button>`;
    }).join('');
}
function syncChosenName(){
    const sub=document.getElementById('startBtnSub');
    if(!sub||route.pending||route.draw)return;
    const free=FlightAttempts.free();
    if(FlightAttempts.held(collected))sub.textContent='БЕЗ НОВОЙ ПОПЫТКИ';
    else if(!free&&FlightAttempts.occupied().length)sub.textContent='ВСЕ ПОПЫТКИ ЗАНЯТЫ';
    else if(!free||(!hasWonGame&&getTotalCollectedThemes()===TOTAL_THEMES))return;
    else if(FlightAttempts.ongoing(collected))sub.textContent='ЗАЙМЁТ 1 ПОПЫТКУ';
    else if(topicSlider.page().includes(selectedTopic()))sub.textContent='ПОПЫТОК: '+free;
    else sub.textContent='Тема · '+qzTheme(selectedTopic()).name;
}
function syncCityMenu() {
    if (tutorialSession) return;
    const c=CITIES[route.current], count=getTotalCollectedThemes();
    renderTopicChoices(c);
    const status=route.pending ? (route.prize?'К призу':'Рулетка') : '';
    const {keys,first}=MapKeys.summary();
    const key=[FLIGHT_GOAL,route.current,status,keys,first].join('|');
    if(cityButton.dataset.route!==key) {
        cityButton.dataset.route=key;
        cityButton.style.setProperty('--city',c.color);
        cityButton.innerHTML=`<img alt="" width="300" height="162">
            <span class="city-caption"><small>${first?"НОЧНОЙ МАРШРУТ":"КАРТА "+(PairBook.maps().indexOf(route.current)+1)+" ИЗ "+PairBook.maps().length}</small><b>${first?"Выбери карту":c.name}</b></span>
            ${status ? `<span class="city-score">${status}</span>` : keys?'<span class="keys-ready" aria-label="Ключей для новых карт '+keys+'"><i class="fa-solid fa-key"></i>'+keys+'</span>':''}<i class="fa-solid fa-chevron-right" aria-hidden="true"></i>`;
        cityPreview(cityButton,route.current);
    }
    const label=document.getElementById('startBtnLabel'), sub=document.getElementById('startBtnSub');
    const held=FlightAttempts.held(collected),free=FlightAttempts.free();
    const paused=FlightAttempts.occupied().length;
    const counter=document.getElementById('menuAttempts');
    counter.disabled=!paused;
    counter.querySelector('span').textContent='Попытки:';
    document.getElementById('menuAttemptsVal').textContent=free;
    counter.setAttribute('aria-label','Попыток для новых полётов '+free+(paused?'. Открыть полёты на паузе, '+paused:''));
    if(!hasWonGame && count===TOTAL_THEMES && (held||free||collected.quiz?.finishing||collected.quiz?.paused)) {
        label.textContent=collected.quiz?.sky?'ПРОДОЛЖИТЬ БЛИЦ':'ЗАВЕРШИТЬ ТЕМУ';
        sub.textContent=`7 ТУРОВ · ${FLIGHT_GOAL} ЗНАЧКОВ`;
        document.getElementById('startBtn').classList.remove('no-attempts');
    } else if(route.pending) {
        label.textContent=route.prize?'ЗАБРАТЬ ПРИЗ':'ВРАЩАТЬ РУЛЕТКУ';
        sub.textContent=route.gold.pending?'ЗОЛОТОЕ ВРАЩЕНИЕ':'ТЕМА ПРОЙДЕНА';
        document.getElementById('startBtn').classList.remove('no-attempts');
    } else if(held||(!free&&paused)){
        document.getElementById('startBtn').classList.remove('no-attempts');
        label.textContent=held?'ПРОДОЛЖИТЬ ПОЛЁТ':'ПОЛЁТЫ НА ПАУЗЕ';
    } else if (hasWonGame && attempts>0) label.textContent='ПРОЙТИ ЕЩЁ РАЗ';
    else if(!count&&!collected.rest&&!isFlightPaused&&attempts>0)label.textContent='НАЧАТЬ ПОЛЁТ';
    syncChosenName();
    if(first){
        label.textContent='ВЫБРАТЬ КАРТУ';
        sub.textContent='1 КЛЮЧ НА СТАРТЕ';
    }
}
function cityStars(n,id) {
    return `<span class="city-stars" role="img" aria-label="${n} из 3 звёзд">${[0,1,2].map(i=>resultStar(id+i,i<n,true)).join('')}</span>`;
}
function closeCities(restoreFocus = false){
    if(cityUnlockTimer&&!PairBook.open(route.current))return;
    stopCityScroll();
    clearTimeout(cityUnlockTimer);cityUnlockTimer=0;
    cityModal.classList.add('hidden');
    medals.resume();
    document.getElementById('startScreen').inert=false;
    if (restoreFocus) cityButton.focus({preventScroll:true});
}
let cityChoice=0,cityUnlockTimer=0;
const cityList=document.getElementById('cityList');
let cityScrollFrame=0, cityScrollTarget=0;
// Маска зависит от оставшегося расстояния. Крайние карты видны целиком на упорах.
function cityFades(){
    const remaining=cityList.scrollHeight-cityList.clientHeight-cityList.scrollTop;
    const edge=Math.min(58,cityList.clientHeight*.14);
    const depth=n=>Math.min(edge,Math.max(0,n-1)).toFixed(1)+'px';
    cityList.style.setProperty('--fade-top',depth(cityList.scrollTop));
    cityList.style.setProperty('--fade-bottom',depth(remaining));
}
cityList.addEventListener('scroll',cityFades,{passive:true});
new ResizeObserver(cityFades).observe(cityList);
function stopCityScroll(){
    cancelAnimationFrame(cityScrollFrame);
    cityScrollFrame=0;
}
cityList.addEventListener('pointerdown',stopCityScroll,{passive:true});
cityList.addEventListener('keydown',stopCityScroll);
// Свайп и трекпад сохраняют нативную инерцию. Крупные шаги колеса смягчаем.
cityList.addEventListener('wheel',e=>{
    if (e.ctrlKey || !e.cancelable || !e.deltaY || (!e.deltaMode && Math.abs(e.deltaY)<48) ||
        matchMedia('(prefers-reduced-motion: reduce)').matches) {
        stopCityScroll();
        return;
    }
    const limit=cityList.scrollHeight-cityList.clientHeight;
    if (limit<=0) return;
    e.preventDefault();
    const step=e.deltaY*(e.deltaMode===1?22:e.deltaMode===2?cityList.clientHeight:1);
    const from=cityList.scrollTop;
    const base=cityScrollFrame && step*(cityScrollTarget-from)>0 ? cityScrollTarget : from;
    cityScrollTarget=Math.max(0,Math.min(limit,base+step));
    stopCityScroll();
    const start=performance.now();
    function glide(now){
        const t=Math.max(0,Math.min(1,(now-start)/230));
        cityList.scrollTop=from+(cityScrollTarget-from)*(1-(1-t)**3);
        cityScrollFrame=t<1 ? requestAnimationFrame(glide) : 0;
    }
    cityScrollFrame=requestAnimationFrame(glide);
},{passive:false});
function openCities(afterPrize=false) {
    if (tutorialSession || gameActive) return;
    if(cityUnlockTimer)return;
    medals.defer();
    cityChoice=MapKeys.summary().first?-1:route.current;
    renderCities();
    document.getElementById('startScreen').inert=true;
    cityModal.classList.remove('hidden');
    cityList.scrollTop=0;
    const card=cityList.querySelector('[data-city="'+cityChoice+'"]')?.parentElement||cityList.querySelector('.city-stop');
    if(cityChoice>0)cityList.scrollTop=card.offsetTop-(cityList.clientHeight-card.offsetHeight)/2;
    cityFades();
    document.getElementById('closeCitiesBtn').focus({preventScroll:true});
}
function cityUnlockHint() {
    if (route.pending) return '<b>Заверши получение награды.</b>После этого можно продолжить маршрут.';
    const state=MapKeys.summary();
    if(state.keys)return '<b>Открыть эту карту?</b>Будут доступны все темы.';
    const points=pfFmt(state.remaining).replace(/ /g,' ')+' '+ruPlural(state.remaining,['очко','очка','очков']);
    return '<b>Ключей нет</b>Набери ещё '+points+' на любой карте.';
}
// При переходе на новую карту можно начать ту же тему с отдельной попыткой.
function cityFlightTopic(i){
    const preferred=selectedTopic(i);
    const active=id=>FlightAttempts.ongoing(PairBook.get(i,id,false));
    if(active(preferred))return preferred;
    if(active(selectedTopic()))return selectedTopic();
    return PairBook.topics().find(active)||selectedTopic();
}
// Проекция цельной дужки. Правая ножка уходит внутрь корпуса при любой высоте.
function cityShackle(turn,lift){
    const x=34.5-9*Math.cos(Math.PI*turn), y=26-lift, mid=(x+34.5)/2;
    return 'M'+x+' '+(30-lift)+' V'+y+' Q'+x+' '+(y-4.5)+' '+mid+' '+(y-4.5)+' T34.5 '+y+' V31';
}
function turnCityLock(card,reduce){
    const path=card.querySelector('.unlock-seal path');
    if(reduce){path.setAttribute('d',cityShackle(1,1));return;}
    const motion=document.createElementNS('http://www.w3.org/2000/svg','animate');
    motion.setAttribute('attributeName','d');
    motion.setAttribute('begin','indefinite');
    motion.setAttribute('fill','freeze');
    motion.setAttribute('dur','1.04s');
    motion.setAttribute('keyTimes','0;.09;.25;.33;.41;.49;.57;.72;1');
    motion.setAttribute('values',[[0,0],[0,0],[0,4],[.25,4],[.5,4],[.75,4],[1,4],[1,1],[1,1]]
        .map(([turn,lift])=>cityShackle(turn,lift)).join(';'));
    path.append(motion);
    motion.beginElement();
}
// Сравниваем исходную разметку без временных состояний выбора и анимации замка.
const cityCardMarkup = new WeakMap();
function renderCities() {
    const grid=cityList.querySelector('.route-cards');
    const order=PairBook.maps();
    const html=order.map((i,index)=>{
        const c=CITIES[i];
        const locked=!PairBook.open(i);
        const ids=PairBook.topics(), wins=ids.map(id=>PairBook.get(i,id,false)).filter(f=>f?.wins);
        const topic=qzTheme(cityFlightTopic(i));
        const pair=PairBook.get(i,topic.id,false);
        const ongoing=!locked&&FlightAttempts.ongoing(pair);
        const status=locked?'':wins.length?'Пройдено '+wins.length+' из '+ids.length+' тем':'';
        const meter=ongoing?'<span class="city-meter"><i class="fa-solid fa-layer-group"></i>'+pair.question+'/'+FLIGHT_GOAL+'</span>':'';
        const topics=ongoing?'<span style="--ink:'+flightColor(topic)+'"><i class="fa-solid '+topic.icon+'"></i>'+topic.name+'</span>'+meter:
            '<span class="city-any"><i class="fa-solid fa-layer-group" aria-hidden="true"></i>Любая тема</span>';
        const stars=wins.reduce((n,f)=>n+f.best,0);
        const badge=stars && !locked ? '<span class="city-star-count" aria-label="Звёзд на карте"><i class="fa-solid fa-star"></i>'+stars+'</span>' : '';
        return `<div class="city-stop" style="--city:${c.color}">
            <button class="city-card" data-city="${i}" ${locked?'aria-expanded="false" aria-label="Как открыть карту '+c.name+'?"':'aria-pressed="false"'} ${route.pending||route.draw?'disabled':''}>
            <span class="city-scene"><img alt="" width="560" height="302"><span class="city-caption">
            <small>КАРТА ${index+1}<i class="fa-solid fa-check" aria-hidden="true"></i></small><b>${c.name}</b><em>${badge}${status}</em></span>
            </span>
            <span class="city-info"><span class="city-topics">${topics}</span>${locked?'<span class="city-instruction" role="status">'+cityUnlockHint()+'</span>':''}</span>
            <span class="unlock-seal" aria-hidden="true"><svg viewBox="0 0 60 60"><path d="${locked?cityShackle(0,0):cityShackle(1,1)}"/></svg><b></b></span></button>
        </div>`;
    });
    while(grid.children.length>html.length) grid.lastElementChild.remove();
    html.forEach((text,index)=>{
        const old=grid.children[index];
        if(old && cityCardMarkup.get(old)===text && !old.querySelector('.unlocking'))return;
        if(old)old.outerHTML=text;
        else grid.insertAdjacentHTML('beforeend',text);
        const row=grid.children[index],card=row.querySelector('.city-card'),i=order[index];
        cityCardMarkup.set(row,text);
        // PNG сняты с cityPreview в исходном размере. Без файла работает прежний генератор.
        const img=card.querySelector('img');
        img.style.objectPosition=cityPreviewPosition(i);
        img.onerror=()=>{
            img.onerror=null;
            requestAnimationFrame(()=>{if(card.isConnected)cityPreview(card,i)});
        };
        // Движки по-разному применяют яркость и сглаживание на холсте.
        const variant=clipSpriteMargins?'webkit/':'';
        img.src='assets/route-previews/'+variant+i+'.png';
    });
    syncCityChoice();
}
function renderCityHint(s){
    const hint=document.getElementById('cityHint');
    const state=[!!(route.pending||route.draw),s.first,s.keys,s.locked,s.progress,s.price].join('|');
    if(hint.dataset.state===state)return;
    hint.dataset.state=state;
    if(route.pending||route.draw){
        hint.textContent='Сначала забери свой приз в рулетке.';
        return;
    }
    const full=s.keys===s.locked;
    const caption=s.first?'Выбери первую карту за стартовый ключ':!s.locked?'На каждой карте доступны все темы':full?'Выбери карту для открытия':
        'За '+pfFmt(s.price).replace(/ /g,' ')+' очков полёта — ключ от любой карты';
    hint.innerHTML=`<div class="city-counts">
        <span>Открыто <b>${CITIES.length-s.locked} из ${CITIES.length}</b></span>
        <span class="stock"><i class="fa-solid fa-key" aria-hidden="true"></i>Ключи <b>${s.keys}</b></span>
    </div>`+(full?'':`<div class="key-bar">
        <div class="key-line" role="progressbar" aria-label="К следующему ключу" aria-valuenow="${s.progress}" aria-valuemax="${s.price}"><b style="width:${100*s.progress/s.price}%"></b></div>
        <strong>${pfFmt(s.progress)} <small>/ ${pfFmt(s.price)}</small></strong>
    </div>`)+`<div class="key-caption">${caption}</div>`;
}
function syncCityChoice(){
    const s=MapKeys.summary(),locked=!PairBook.open(cityChoice);
    const pending=route.pending||route.draw;
    renderCityHint(s);
    for(const card of cityModal.querySelectorAll('.city-card')){
        const i=Number(card.dataset.city),active=i===cityChoice,available=PairBook.open(i);
        card.setAttribute(available?'aria-pressed':'aria-expanded',String(active));
    }
    const action=document.getElementById('cityContinue');
    action.disabled=cityChoice<0;
    const [icon,text]=pending?['dice',route.draw||route.prize?'Забрать приз':'Вращать рулетку']:
        cityChoice<0?['map','Выбери карту']:!locked?['circle-check','Выбрать карту']:s.keys?['lock-open','Открыть за 1 ключ']:['house','В меню'];
    if(!action.firstElementChild?.classList.contains('fa-'+icon) || action.lastElementChild.textContent!==text)
        action.innerHTML='<i class="fa-solid fa-'+icon+'" aria-hidden="true"></i><span>'+text+'</span>';
    action.setAttribute('aria-label',text+(cityChoice<0||pending||locked&&!s.keys?'':' · '+CITIES[cityChoice].name));
}
function unlockChosenCity(restoreFocus){
    const i=cityChoice,first=MapKeys.summary().first;
    if(cityUnlockTimer||!MapKeys.unlock(i))return;
    const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const card=cityList.querySelector('[data-city="'+i+'"]'),action=document.getElementById('cityContinue');
    action.disabled=true;
    action.setAttribute('aria-label','Открыта карта «'+CITIES[i].name+'»');
    action.innerHTML='<i class="fa-solid fa-lock-open"></i><span>Карта открыта!</span>';
    card.classList.add('unlocking');
    turnCityLock(card,reduce);
    card.querySelector('.city-instruction').innerHTML=card.querySelector('.city-topics').innerHTML;
    renderCityHint(MapKeys.summary());
    card.querySelector('.unlock-seal').insertAdjacentHTML('beforeend',
        Array.from({length:10},(_,i)=>'<em style="--spin:'+36*i+'deg"></em>').join(''));
    syncCityMenu();
    AudioFX.playUnlock(reduce);Haptics.powerup();
    cityUnlockTimer=setTimeout(()=>{
        cityUnlockTimer=0;
        if(cityModal.classList.contains('hidden'))return;
        if(first){
            chooseCity(i,restoreFocus);
            syncCityMenu();
            showFlightGoals('menu');
            return;
        }
        const top=cityList.scrollTop;
        renderCities();
        cityList.scrollTop=top;cityFades();
        if(restoreFocus)action.focus({preventScroll:true});
    },reduce?440:1040);
}
cityButton.addEventListener('click',e=>{ e.stopPropagation();openCities(); });
for(const event of ['pointerdown','touchstart'])cityModal.addEventListener(event,e=>e.stopPropagation());
cityModal.addEventListener('click',e=>{
    e.stopPropagation();
    // Только клавиатуре и вспомогательным устройствам нужно вернуть фокус на карту.
    const restoreFocus = e.detail === 0;
    if(cityUnlockTimer&&!PairBook.open(route.current))return;
    if(e.target===cityModal || e.target.closest('#closeCitiesBtn')) { closeCities(restoreFocus); return; }
    if(cityUnlockTimer)return;
    const card=e.target.closest('.city-stop')?.querySelector('[data-city]');
    if(card && !card.disabled) {
        cityChoice=Number(card.dataset.city);syncCityChoice();
        const margin=Math.min(58,cityList.clientHeight*.14);
        const top=card.parentElement.offsetTop-cityList.scrollTop;
        if(top<margin || top+card.offsetHeight>cityList.clientHeight-margin){
            stopCityScroll();
            cityList.scrollTo({top:card.parentElement.offsetTop-(cityList.clientHeight-card.offsetHeight)/2,
                behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
        }
        return; }
    if(e.target.closest('#cityContinue')) {
        if(route.pending||route.draw) {closeCities();openRoulette({});}
        else if(!PairBook.open(cityChoice)){
            if(!MapKeys.summary().keys)closeCities(restoreFocus);
            else unlockChosenCity(restoreFocus);
        }
        else if(!gameActive){
            chooseCity(cityChoice,restoreFocus,cityFlightTopic(cityChoice));
            syncCityMenu();
        }
    }
});
syncCityMenu();

// Объёмная надпись для заставок, собственные векторные буквы с кириллицей.
const CITY_LETTERS = {
    Ш:'M0 0H9V29H12V0H21V29H24V0H33V38H0Z',
    П:'M0 0H31V38H21V9H10V38H0Z',
    Т:'M0 0H32V9H21V38H11V9H0Z',
    Б:'M0 0H28V8H10V13H16Q31 13 31 25Q31 38 16 38H0ZM10 21V30H15Q21 30 21 25Q21 21 15 21Z',
    М:'M0 0H12L20 20L28 0H40V38H30V17L24 33H16L10 17V38H0Z',
    Ж:'M0 0H11L19 14V0H29V14L37 0H48L37 18L49 38H37L29 23V38H19V23L11 38H-1L11 18Z',
    Щ:'M0 0H10V29H17V0H27V29H34V0H44V29H48V44H39V38H0Z',
    Ц:'M0 0H10V29H21V0H31V29H35V44H26V38H0Z',
    К:'M0 0H10V15L20 0H32L19 18L33 38H20L10 23V38H0Z',
    Ю:'M0 0H10V14H14Q15 -1 30 -1Q46 -1 46 19Q46 39 30 39Q15 39 14 23H10V38H0ZM24 19Q24 30 30 30Q36 30 36 19Q36 8 30 8Q24 8 24 19Z',
    '-':'M0 15H17V23H0Z',
    Н:'M0 0H10V14H21V0H31V38H21V23H10V38H0Z',
    О:'M16 -1Q32 -1 32 19Q32 39 16 39Q0 39 0 19Q0 -1 16 -1ZM16 8Q10 8 10 19Q10 30 16 30Q22 30 22 19Q22 8 16 8Z',
    Ч:'M0 0H10V12Q10 18 20 15V0H30V38H20V24Q0 29 0 13Z',
    Ы:'M0 0H10V12Q27 11 27 25Q27 38 12 38H0ZM10 20V30H12Q17 30 17 25Q17 20 12 20ZM29 0H39V38H29Z',
    И:'M0 0H10V20L21 0H31V38H21V18L10 38H0Z',
    Й:'M0 0H10V20L21 0H31V38H21V18L10 38H0ZM5 -10H12Q15 -4 19 -10H26Q25 -2 15 -2Q6 -2 5 -10Z',
    Г:'M0 0H27L26 9H10V38H0Z',
    Р:'M0 0H14Q30 0 30 14Q30 28 10 28V38H0ZM10 8V19H13Q20 19 20 13Q20 8 13 8Z',
    Д:'M0 29H3Q7 24 7 0H34V29H38V44H29V38H9V44H0ZM14 29H24V9H16Q16 22 14 29Z',
    Л:'M0 29Q7 29 7 0H34V38H24V9H16Q16 39 0 39Z',
    У:'M0 0H11L17 16L22 0H33L21 30Q17 41 3 38L4 29Q11 31 12 26Z',
    А:'M0 38L11 0H24L35 38H24L23 31H12L10 38ZM14 23H21L17 9Z',
    Я:'M31 0V38H21V26H18L11 38H0L9 24Q1 21 1 13Q1 0 17 0ZM21 8H17Q11 8 11 13Q11 18 17 18H21Z',
    В:'M0 0H16Q29 0 29 10Q29 15 24 18Q31 20 31 27Q31 38 16 38H0ZM10 8V15H15Q19 15 19 11Q19 8 15 8ZM10 22V30H15Q21 30 21 26Q21 22 15 22Z',
    Ь:'M0 0H10V12H15Q30 12 30 25Q30 38 15 38H0ZM10 20V30H14Q20 30 20 25Q20 20 14 20Z',
    С:'M31 12L22 15Q21 8 16 8Q10 8 10 19Q10 30 16 30Q21 30 22 23L31 26Q29 39 16 39Q0 39 0 19Q0 -1 16 -1Q29 -1 31 12Z',
    Е:'M0 0H28V8H10V15H25V23H10V30H28V38H0Z'
};
function cityLettering(i) {
    const city=CITIES[i], words=city.name.toUpperCase().split(' ');
    const widths={Ш:33,Т:32,М:40,Ж:49,Щ:48,Ц:35,К:33,Ю:46,"-":17,Ы:39,Г:27,Д:38,Л:34,У:33,А:35,Е:28};
    const lines=words.map((word,row)=>{
        let x=0;
        const paths=[...word].map(ch=>{
            const part=`<path d="${CITY_LETTERS[ch]}" transform="translate(${x} 0)"/>`;
            x+=(widths[ch]||31)+3;
            return part;
        }).join('');
        const scale=Math.min(row?1.13:1,242/x);
        const rowGap=words[1].includes('Й') ? 6 : 0;
        return `<g transform="translate(${150-x*scale/2} ${row ? 62+rowGap : 58-43*scale-rowGap}) scale(${scale}) skewX(-5)">${paths}</g>`;
    }).join('');
    const shade=city.shade || ['#7333D6','#C34414','#1555A4'][i];
    return `<small>КАРТА ${PairBook.maps().indexOf(i)+1} ИЗ ${PairBook.maps().length}</small>
        <svg viewBox="0 0 300 123" role="img" aria-label="${city.name}">
            <defs>
                <linearGradient id="cityFace" x2="0%" y2="100%"><stop stop-color="#fff"/><stop offset=".44" stop-color="#fff"/><stop offset="1" stop-color="${city.color}"/></linearGradient>
                <g id="cityWords" fill-rule="evenodd">${lines}</g>
                <path id="cityStar" d="M0 -10Q1 -1 8 0Q1 1 0 10Q-1 1 -8 0Q-1 -1 0 -10"/>
            </defs>
            <g stroke-linejoin="round" transform="rotate(-3 150 56)">
                <use href="#cityWords" y="5" stroke="#12072D" stroke-width="9"/>
                <use href="#cityWords" stroke="#12072D" stroke-width="8"/>
                <use href="#cityWords" y="4" fill="${shade}" stroke="${shade}" stroke-width="3"/>
                <use href="#cityWords" fill="url(#cityFace)" stroke="url(#cityFace)" stroke-width="1.2"/>
            </g>
            <g fill="${city.color}"><g transform="translate(14 55)"><use class="city-twinkle" href="#cityStar"/></g>
                <g transform="translate(286 59)"><use class="city-twinkle" href="#cityStar"/></g></g>
        </svg>`;
}
