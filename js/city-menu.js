const cityButton = document.getElementById('cityButton');
const cityModal = document.createElement('div');
cityModal.id = 'cityModal';
cityModal.className = 'hidden';
cityModal.innerHTML = `<section id="cityWindow" role="dialog" aria-modal="true" aria-labelledby="cityTitle">
    <button id="closeCitiesBtn" aria-label="Закрыть"><i class="fa-solid fa-xmark"></i></button>
    <div class="city-compass"><i class="fa-solid fa-map-location-dot"></i></div>
    <h2 id="cityTitle">НОЧНЫЕ ГОРОДА</h2><p id="cityHint"></p>
    <div id="cityList"></div>
    <button id="cityContinue" class="btn-bubo"></button>
</section>`;
document.getElementById('gameContainer').appendChild(cityModal);
// Один небольшой статичный снимок на город, включая повторные открытия и смену масштаба.
const cityThumbnails = [];
function cityPreview(el,i) {
    if (!cityThumbnails[i]) {
        const thumb=document.createElement('canvas');
        thumb.width=560; thumb.height=302;
        thumb.getContext('2d').drawImage(cityPicture(i,true),0,0,thumb.width,thumb.height);
        cityThumbnails[i]=thumb.toDataURL();
        cityPictures.delete(i+':true:false');
    }
    el.querySelector('img').src=cityThumbnails[i];
}
function syncCityMenu() {
    if (tutorialSession) return;
    const c=CITIES[route.current], count=getTotalCollectedThemes();
    const status=route.pending ? (route.prize?'К призу':'Рулетка') : hasWonGame ? 'Пройден' : 'Карта';
    const key=[route.current,status].join('|');
    if(cityButton.dataset.route!==key) {
        cityButton.dataset.route=key;
        cityButton.style.setProperty('--city',c.color);
        cityButton.innerHTML=`<img alt="" width="300" height="162">
            <span class="city-caption"><small>ГОРОД ${route.current+1} ИЗ ${CITIES.length}</small><b>${c.name}</b></span>
            <span class="city-score">${status}</span><i class="fa-solid fa-chevron-right"></i>`;
        cityPreview(cityButton,route.current);
    }
    const label=document.getElementById('startBtnLabel'), sub=document.getElementById('startBtnSub');
    if(!hasWonGame && count===TOTAL_THEMES) {
        label.textContent='ЗАВЕРШИТЬ ГОРОД';
        sub.textContent='ВСЕ ЗНАЧКИ СОБРАНЫ';
        document.getElementById('startBtn').classList.remove('no-attempts');
    } else if(route.pending) {
        label.textContent=route.prize?'ЗАБРАТЬ ПРИЗ':'ВРАЩАТЬ РУЛЕТКУ';
        sub.textContent='ГОРОД ПРОЙДЕН';
        document.getElementById('startBtn').classList.remove('no-attempts');
    } else if (hasWonGame && attempts>0) label.textContent='ПРОЙТИ ЕЩЁ РАЗ';
    else if (!count && !isFlightPaused && attempts>0) label.textContent='НАЧАТЬ ПОЛЁТ';
}
function cityVictoryText() {
    const c=CITIES[route.current];
    return `<b>${c.name}</b> пройден!<br>В «Вопросах дня» доступны все шесть тем города. Попытка сохранена. Крути рулетку и забирай приз!`;
}
function closeCities(){
    cityModal.classList.add('hidden');
    document.getElementById('startScreen').inert=false;
    cityButton.focus({preventScroll:true});
}
let cityChoice=0;
function openCities(afterPrize=false) {
    if (tutorialSession || gameActive) return;
    cityChoice = afterPrize ? route.unlocked : route.current;
    renderCities();
    document.getElementById('startScreen').inert=true;
    cityModal.classList.remove('hidden');
    document.getElementById('cityWindow').scrollTop=0;
    document.getElementById('closeCitiesBtn').focus({preventScroll:true});
}
function renderCities() {
    const list=document.getElementById('cityList');
    const hint=document.getElementById('cityHint');
    hint.textContent=route.pending ? 'Забери приз за пройденный город, чтобы продолжить.' :
        isFlightPaused && cityChoice!==route.current ? 'При смене города полёт начнётся заново. Собранные значки сохранятся.' :
        route.cleared===CITIES.length ? 'Все города пройдены! Открыты все 18 тем. Выбирай любой город для нового полёта.' :
        'Пройди город, чтобы открыть его темы в «Вопросах дня». После рулетки выбирай, куда лететь дальше.';
    list.innerHTML=CITIES.map((c,i)=>{
        const locked=i>route.unlocked, done=i<route.cleared;
        const n=i===route.current?getTotalCollectedThemes():Object.values(route.runs[i]).reduce((a,b)=>a+b,0);
        const status=locked?'После города '+i:done&&n===TOTAL_THEMES?'Пройден':n+' / '+TOTAL_THEMES;
        const topics=c.topics.map(id=>{const t=qzTheme(id);return `<span><i style="color:${t.col}" class="fa-solid ${t.icon}"></i>${t.name}</span>`}).join('');
        const mark=locked?'lock':done?'circle-check':i===route.current?'location-dot':'circle';
        return `<button class="city-card" data-city="${i}" aria-pressed="${cityChoice===i}" style="--city:${c.color}" ${locked||route.pending?'disabled':''}>
            <span class="city-scene"><img alt="" width="560" height="302"><span class="city-caption">
            <small>ГОРОД ${i+1}</small><b>${c.name}</b><em><i class="fa-solid fa-${mark}"></i>${status}</em></span></span>
            <span class="city-topics">${topics}</span></button>`;
    }).join('');
    list.querySelectorAll('.city-card').forEach((el,i)=>cityPreview(el,i));
    const action=document.getElementById('cityContinue');
    action.innerHTML=route.pending ? '<i class="fa-solid fa-dice"></i>'+(route.prize?'Забрать приз':'Вращать рулетку') :
        cityChoice===route.current ? '<i class="fa-solid fa-house"></i>В меню' :
        '<i class="fa-solid fa-location-dot"></i>Выбрать город';
}
cityButton.addEventListener('click',e=>{ e.stopPropagation();openCities(); });
for(const event of ['pointerdown','touchstart'])cityModal.addEventListener(event,e=>e.stopPropagation());
cityModal.addEventListener('click',e=>{
    e.stopPropagation();
    if(e.target===cityModal || e.target.closest('#closeCitiesBtn')) { closeCities(); return; }
    const card=e.target.closest('[data-city]');
    if(card && !card.disabled) { cityChoice=Number(card.dataset.city);renderCities();return; }
    if(e.target.closest('#cityContinue')) {
        if(route.pending) {closeCities();openRoulette({});}
        else chooseCity(cityChoice);
    }
});
syncCityMenu();

// Объёмная надпись для заставок, собственные векторные буквы с кириллицей.
const CITY_LETTERS = {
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
    const widths={Ы:39,Г:27,Д:38,Л:34,У:33,А:35,Е:28};
    const lines=words.map((word,row)=>{
        let x=0;
        const paths=[...word].map(ch=>{
            const part=`<path d="${CITY_LETTERS[ch]}" transform="translate(${x} 0)"/>`;
            x+=(widths[ch]||31)+3;
            return part;
        }).join('');
        const scale=Math.min(row?1.13:1,242/x);
        return `<g transform="translate(${150-x*scale/2} ${row?62:58-43*scale}) scale(${scale}) skewX(-5)">${paths}</g>`;
    }).join('');
    const shade=['#7333D6','#C34414','#1555A4'][i];
    return `<small>ГОРОД ${i+1} ИЗ ${CITIES.length}</small>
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
            <g fill="${city.color}"><use href="#cityStar" x="14" y="55"/><use href="#cityStar" x="286" y="59"/></g>
        </svg>`;
}
