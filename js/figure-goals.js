function goalFigureUrl(id,unlocked) {
    return `assets/figures/${id}${unlocked?'':'-mask'}.webp?v=0.18.49`;
}
// Держим только картинки текущей карты. При смене темы не ждём сеть в диалоге.
const goalImages=new Map();
function prepareGoalFigures() {
    if (tutorialSession) return;
    const selected=selectedTopic(), preview=previewAllFigures();
    const urls=new Set();
    for (const id of new Set([selected,...CITIES[route.current].topics])) {
        const unlocked=preview || relicCount(route.flights[id])>=CRYSTAL_GOAL;
        if (unlocked && id!==selected) continue;
        const url=goalFigureUrl(id,unlocked);
        urls.add(url);
        if (goalImages.has(url)) continue;
        const img=new Image();
        goalImages.set(url,img);
        if (id!==selected) img.fetchPriority='low';
        img.onerror=()=>{ if (goalImages.get(url)===img) goalImages.delete(url); };
        img.src=url;
        img.decode?.().catch(()=>{});
    }
    for (const url of goalImages.keys()) if (!urls.has(url)) goalImages.delete(url);
}
function figureStage(topic,unlocked){
    const sparkles=[
        topic.id==='russian' ? [19,21,15] : [22,29,17],
        [19,45,7],[30,65,8],[69,17,8],topic.id==='hp' ? [77,38,11] : [81,37,11],[73,58,8]
    ];
    return `<div class="figstage${unlocked?' open':''}" role="img" aria-label="Коллекционная фигурка ${unlocked?'открыта':'закрыта'}">
                <div class="deckLight"></div>
                <img alt="" class="${unlocked?'figure':'shade'}" src="${goalFigureUrl(topic.id,unlocked)}">
                ${unlocked?'':'<i class="fa-solid fa-lock" aria-hidden="true"></i>'}
                ${sparkles.map(([x,y,r],j)=>`<em aria-hidden="true" style="left:${x}%;top:${y}%;font-size:${r}px;animation-delay:-${j*.83}s">✦</em>`).join('')}
            </div>`;
}

// Одна и та же сцена для старта, подсказки в полёте и возврата к итогам.
function renderFigureGoals(source='info') {
    const d=goalsDialog;
    if (tutorialSession || d.open) return;
    if (gameActive && !flightHeld) holdFlight(true);

    const first=source==='start', menu=source==='menu', launch=first || menu;
    const collection=source==='collection', f=topicFlight(), topic=qzTheme(selectedTopic());
    const crystals=relicCount(f), unlocked=crystals>=CRYSTAL_GOAL || previewAllFigures();
    const rounds=completedRounds(f), level=DIFF_LEVELS[Math.min(rounds,DIFF_LEVELS.length-1)];
    const stats=[
        ['flag-checkered','Туры',rounds,ROUND_GOAL,'color-mix(in srgb,'+level.ink+' 88%,var(--tone))'],
        ['circle-question','Вопросы',f.question,FLIGHT_GOAL,'var(--tone)'],
        ['gem','Кристаллы',crystals,CRYSTAL_GOAL,'#66ddff']
    ];
    d.dataset.topic=topic.id;
    d.style.setProperty('--tone',flightColor(topic));
    d.style.removeProperty('--ground');
    d.classList.add('album','briefing','figure-goals');
    d.classList.toggle('forest-figure',CITIES[route.current].scene==='forest');
    d.innerHTML=`
        ${collectionSky()}
        <div class="flight-goals-scroll" tabindex="0" role="region" aria-labelledby="goalsTitle">
            <div class="goals-kicker">${collection?'КОЛЛЕКЦИЯ ТЕМЫ':'ЦЕЛЬ ПОЛЁТА'}</div>
            <button type="button" class="win-x" aria-label="Закрыть"><i class="fa-solid fa-xmark"></i></button>
            <h2 id="goalsTitle" class="collection-title">${topicLettering(topic.name,'album')}</h2>
            <div class="sky-panel">
                <div class="figstats">${stats.map(([icon,name,value,total,ink])=>
                    `<div style="--ink:${ink}"><i class="fa-solid fa-${icon}" aria-hidden="true"></i>${name}<b>${value}<span>/${total}</span></b></div>`
                ).join('')}</div>
                <div class="goals-prize"><i class="fa-solid fa-circle-info" aria-hidden="true"></i><div>После финиша откроются <b>${QUIZ_REWARD}&nbsp;вопросов</b> темы</div></div>
            </div>
            ${figureStage(topic,unlocked)}
            <div class="figcopy">Собери ${CRYSTAL_GOAL}&nbsp;кристаллов за&nbsp;один<br>или&nbsp;несколько полётов, чтобы&nbsp;открыть<br><strong>коллекционную&nbsp;фигурку!</strong></div>
        </div>
        <button class="btn-bubo${launch?' flight-launch':''}" type="button">${launch
            ? '<div class="flex items-center justify-center"><i class="fa-solid fa-play" aria-hidden="true"></i><span class="font-black">ПОНЯТНО, В ПОЛЁТ!</span></div>'
            : collection?'К ИТОГАМ':'ПОНЯТНО'}</button>`;
    d.querySelector('.win-x').onclick=()=>d.close();
    d.querySelector('.btn-bubo').onclick=()=>{
        d.close();
        if (menu) startOrResumeFlight(topic.id);
    };

    drawFigureScene(d.querySelector('.figstage'),topic.id);
    const body=d.querySelector('.flight-goals-scroll');
    const syncFade=()=>{
        body.classList.toggle('more',body.scrollHeight-body.scrollTop-body.clientHeight>1);
        body.classList.toggle('scrolled',body.scrollTop>1);
    };
    d.showModal();
    body.onscroll=syncFade;
    const resize=new ResizeObserver(syncFade);
    resize.observe(body);
    resize.observe(body.querySelector('.sky-panel'));
    syncFade();
    d.addEventListener('close',()=>resize.disconnect(),{once:true});
    if (first) { f.goalsSeen=true; StorageManager.save(); }
}
