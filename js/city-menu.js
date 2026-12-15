const cityButton = document.getElementById('cityButton');
const cityModal = document.createElement('div');
cityModal.id = 'cityModal';
cityModal.className = 'hidden';
cityModal.innerHTML = `<section id="cityWindow" role="dialog" aria-modal="true" aria-labelledby="cityTitle">
    <button id="closeCitiesBtn" aria-label="Закрыть"><i class="fa-solid fa-xmark"></i></button>
    <div class="city-compass" aria-hidden="true">
        <i class="fa-solid fa-map-location-dot"></i>
        <span style="left:2%;top:33%;--s:8px;--d:0s">✦</span>
        <span style="left:100%;top:60%;--s:7px;--d:.9s">✦</span>
        <span style="left:83%;top:10%;--s:6px;--d:1.7s">✦</span>
    </div>
    <h2 id="cityTitle">НОЧНОЙ МАРШРУТ</h2><p id="cityHint"></p>
    <div id="cityList" aria-label="Карты" role="group"></div>
    <div class="city-actions">
        <button id="cityTopicsBtn" type="button"><i class="fa-solid fa-house" aria-hidden="true"></i>В меню</button>
        <button id="cityContinue" type="button" class="btn-bubo"></button>
    </div>
</section>`;
document.getElementById('gameContainer').appendChild(cityModal);
// Оба кадра рисуются из актуальной сцены без растяжения.
const cityThumbnails = [];
function cityPreview(el,i) {
    if (!cityThumbnails[i]) {
        const image=cityPicture(i,true);
        const [focus,y,h]=cityFrames[i];
        const frame=(ratio,anchor)=>{
            const thumb=document.createElement('canvas'), w=h*ratio;
            thumb.height=252; thumb.width=Math.round(thumb.height*ratio);
            const x=Math.max(0,Math.min(image.width-w,focus-w*anchor));
            const g=thumb.getContext('2d');
            if (i) g.filter='brightness(1.24)';
            g.imageSmoothingQuality='high';
            g.drawImage(image,x,y,w,h,0,0,thumb.width,thumb.height);
            return thumb.toDataURL();
        };
        cityThumbnails[i]={home:frame(1.8,.43),route:frame(2.2,.64)};
        cityPictures.delete(i+':true:false');
    }
    el.querySelector('img').src=el===cityButton?cityThumbnails[i].home:cityThumbnails[i].route;
}
const topicChoices=document.getElementById('topicChoices');
topicChoices.addEventListener('click',e=>{
    e.stopPropagation();
    const btn=e.target.closest('[data-topic]');
    if (!btn) return;
    if (btn.dataset.topic===selectedTopic()) { showFlightGoals(); return; }
    if (route.pending) return;
    chooseCity(route.current,false,btn.dataset.topic);
    if (!e.detail) topicChoices.querySelector('[aria-pressed=true]').focus({preventScroll:true});
});
function renderTopicChoices(c) {
    const month=goldMonth();
    document.querySelector('#monthBtn b').textContent=goldMaps(month)+'/'+CITIES.length;
    const key=[route.current,selectedTopic(),route.pending,...c.topics.map(id=>route.flights[id].question+'-'+route.flights[id].rounds+'-'+route.flights[id].best)].join('|');
    if (topicChoices.dataset.state===key) return;
    topicChoices.dataset.state=key;
    topicChoices.innerHTML=c.topics.map(id=>{
        const t=qzTheme(id), f=route.flights[id];
        return `<button type="button" data-topic="${id}" style="--topic:${flightColor(t)};--flight-progress:${100*flightShare(f)}%;--ring-share:${flightShare(f)}" class="topic-panel" aria-pressed="${selectedTopic()===id}" ${route.pending && selectedTopic()!==id?'disabled':''}>
            ${selectedTopic()===id?'<i class="fa-solid fa-circle-info menu-goals" aria-label="Цели и коллекция"></i>':''}
            <span class="topic-ring" aria-hidden="true"><i class="fa-solid ${t.icon}"></i></span>
            ${cityStars(f.best,id)}
            <b class="topic-name${t.name.length>=10?' long':''}">${t.name}</b>
            <span class="flight-count"><i class="fa-solid fa-layer-group" aria-label="Значки темы"></i>
                <span class="topic-value"><strong>${f.rounds}</strong>/<span>${ROUND_GOAL}</span></span>
            </span>
            <span class="flight-count"><i class="fa-solid fa-circle-question" aria-label="Вопросы"></i>
                <span class="topic-value"><strong>${f.question}</strong>/<span>${FLIGHT_GOAL}</span></span>
            </span>
            </button>`;
    }).join('');
}
function syncCityMenu() {
    if (tutorialSession) return;
    const c=CITIES[route.current], count=getTotalCollectedThemes();
    renderTopicChoices(c);
    const status=route.pending ? (route.prize?'К призу':'Рулетка') : '';
    const key=[route.current,status].join('|');
    if(cityButton.dataset.route!==key) {
        cityButton.dataset.route=key;
        cityButton.style.setProperty('--city',c.color);
        cityButton.innerHTML=`<img alt="" width="300" height="162">
            <span class="city-caption"><small>КАРТА ${route.current+1} ИЗ ${CITIES.length}</small><b>${c.name}</b></span>
            ${status ? `<span class="city-score">${status}</span>` : ''}<i class="fa-solid fa-chevron-right" aria-hidden="true"></i>`;
        cityPreview(cityButton,route.current);
    }
    const label=document.getElementById('startBtnLabel'), sub=document.getElementById('startBtnSub');
    if(!hasWonGame && count===TOTAL_THEMES) {
        label.textContent='ЗАВЕРШИТЬ ТЕМУ';
        sub.textContent='7 ЗНАЧКОВ ТЕМЫ · 70 ВОПРОСОВ';
        document.getElementById('startBtn').classList.remove('no-attempts');
    } else if(route.pending) {
        label.textContent=route.prize?'ЗАБРАТЬ ПРИЗ':'ВРАЩАТЬ РУЛЕТКУ';
        sub.textContent=route.gold.pending?'ЗОЛОТОЕ ВРАЩЕНИЕ':'ТЕМА ПРОЙДЕНА';
        document.getElementById('startBtn').classList.remove('no-attempts');
    } else if (hasWonGame && attempts>0) label.textContent='ПРОЙТИ ЕЩЁ РАЗ';
    else if (!count && !isFlightPaused && attempts>0) label.textContent='НАЧАТЬ ПОЛЁТ';
}
function cityStars(n,id) {
    return `<span class="city-stars" role="img" aria-label="${n} из 3 звёзд">${[0,1,2].map(i=>resultStar(id+i,i<n,true)).join('')}</span>`;
}
function closeCities(restoreFocus = false){
    stopCityScroll();
    cityModal.classList.add('hidden');
    document.getElementById('startScreen').inert=false;
    if (restoreFocus) cityButton.focus({preventScroll:true});
}
let cityChoice=0;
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
    cityChoice = afterPrize ? route.unlocked : route.current;
    renderCities();
    document.getElementById('startScreen').inert=true;
    cityModal.classList.remove('hidden');
    const card=cityList.children[cityChoice];
    cityList.scrollTop=card.offsetTop-(cityList.clientHeight-card.offsetHeight)/2;
    cityFades();
    document.getElementById('closeCitiesBtn').focus({preventScroll:true});
}
function cityUnlockHint(i) {
    if (route.pending) return '<b>Заверши получение награды.</b>После этого можно продолжить маршрут.';
    return '<b>Пройди одну тему на карте «'+CITIES[i-1].name+'».</b>Следующая карта откроется сразу после финиша.';
}
function renderCities() {
    cityList.innerHTML=CITIES.map((c,i)=>{
        const locked=i>route.unlocked;
        const n=c.topics.filter(id=>route.flights[id].wins>0).length;
        const status=locked ? (route.pending && i===route.unlocked+1 ? 'Заверши получение награды' : 'Пройди «'+CITIES[i-1].name+'»') :
            'Пройдено '+n+' из '+c.topics.length+' тем';
        const topics=c.topics.map(id=>{const t=qzTheme(id);return `<span><i style="color:${flightColor(t)}" class="fa-solid ${t.icon}"></i>${t.name}</span>`}).join('');
        const stars=FlightScore.city(c).stars;
        const badge=stars && !locked ? '<span class="city-star-count"><i class="fa-solid fa-star"></i>'+stars+' / 12</span>' : '';
        return `<button class="city-card" data-city="${i}" ${locked?'aria-expanded="false" aria-label="Как открыть карту '+c.name+'?"':'aria-pressed="'+(cityChoice===i)+'"'} style="--city:${c.color}" ${!locked&&route.pending?'disabled':''}>
            <span class="city-scene"><img alt="" width="560" height="302"><span class="city-caption">
            <small>КАРТА ${i+1}</small><b>${c.name}</b><em>${badge}${status}</em></span>
            ${locked?'<span class="city-lock" aria-hidden="true"><i class="fa-solid fa-lock"></i></span>':''}</span>
            <span class="city-info"><span class="city-topics">${topics}</span>${locked?'<span class="city-instruction" role="status">'+cityUnlockHint(i)+'</span>':''}</span></button>`;
    }).join('');
    // Сначала видимые карты, не больше одной новой миниатюры за кадр.
    const cards=[...cityList.children].sort((a,b)=>Math.abs(a.dataset.city-cityChoice)-Math.abs(b.dataset.city-cityChoice));
    const paintNext=()=>{
        while (cards.length) {
            const el=cards.shift(), i=Number(el.dataset.city);
            if (!el.isConnected) return;
            const cached=!!cityThumbnails[i];
            cityPreview(el,i);
            if (!cached && cards.length) { requestAnimationFrame(paintNext); break; }
        }
    };
    paintNext();
    syncCityChoice();
}
function syncCityChoice(){
    const hint=document.getElementById('cityHint');
    hint.textContent=route.pending ? 'Заверши получение награды, чтобы продолжить.' :
        isFlightPaused && cityChoice!==route.current ? 'При смене карты полёт начнётся заново. Значки,\u00a0вопросы и артефакты\u00a0сохранятся.' :
        route.unlocked===CITIES.length-1 ? '' :
        'Пройди одну тему, чтобы открыть\nследующую карту.';
    for(const card of cityModal.querySelectorAll('[data-city][aria-pressed]')){
        card.setAttribute('aria-pressed',String(Number(card.dataset.city)===cityChoice));
    }
    const action=document.getElementById('cityContinue');
    document.getElementById('cityTopicsBtn').hidden=route.pending;
    action.innerHTML=route.pending ? '<i class="fa-solid fa-dice"></i>'+(route.prize?'Забрать приз':'Вращать рулетку') :
        '<span class="city-play-label font-black"><svg class="city-play-icon" aria-hidden="true" viewBox="0 0 19 21"><path fill="currentColor" d="M.6 2.45C.6.54 2.46-.49 4.12.45L17.58 8.44C19.2 9.38 19.2 11.62 17.58 12.56L4.12 20.55C2.46 21.49.6 20.46.6 18.55Z"/></svg>Играть</span>';
}
cityButton.addEventListener('click',e=>{ e.stopPropagation();openCities(); });
for(const event of ['pointerdown','touchstart'])cityModal.addEventListener(event,e=>e.stopPropagation());
cityModal.addEventListener('click',e=>{
    e.stopPropagation();
    // Только клавиатуре и вспомогательным устройствам нужно вернуть фокус на карту.
    const restoreFocus = e.detail === 0;
    if(e.target===cityModal || e.target.closest('#closeCitiesBtn')) { closeCities(restoreFocus); return; }
    const card=e.target.closest('[data-city]');
    if(card && card.hasAttribute('aria-expanded')) {
        const show=card.getAttribute('aria-expanded')!=='true';
        for(const other of cityModal.querySelectorAll('[aria-expanded]')) {
            const expanded=show&&other===card;
            other.setAttribute('aria-expanded',String(expanded));
            other.querySelector('.city-lock i').className='fa-solid '+(expanded?'fa-xmark':'fa-lock');
        }
        return;
    }
    if(card && !card.disabled) {
        cityChoice=Number(card.dataset.city);syncCityChoice();
        const margin=Math.min(58,cityList.clientHeight*.14);
        const top=card.offsetTop-cityList.scrollTop;
        if(top<margin || top+card.offsetHeight>cityList.clientHeight-margin){
            stopCityScroll();
            cityList.scrollTo({top:card.offsetTop-(cityList.clientHeight-card.offsetHeight)/2,
                behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
        }
        return; }
    if(e.target.closest('#cityTopicsBtn') && !route.pending) {
        chooseCity(cityChoice);
        syncCityMenu();
        if(restoreFocus)cityButton.focus({preventScroll:true});
        return;
    }
    if(e.target.closest('#cityContinue')) {
        if(route.pending) {closeCities();openRoulette({});}
        else if(cityChoice<=route.unlocked && !gameActive){
            chooseCity(cityChoice);
            if(route.current===cityChoice)startOrResumeFlight();
        }
    }
});
syncCityMenu();

// Объёмная надпись для заставок, собственные векторные буквы с кириллицей.
const CITY_LETTERS = {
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
    const widths={Т:32,М:40,Ж:49,Щ:48,Ц:35,К:33,Ю:46,"-":17,Ы:39,Г:27,Д:38,Л:34,У:33,А:35,Е:28};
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
    return `<small>КАРТА ${i+1} ИЗ ${CITIES.length}</small>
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
