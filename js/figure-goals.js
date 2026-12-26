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
        if(!hasTopicFigure(id))continue;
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
                <div class="deckLight" aria-hidden="true"><div class="base-orbit"></div></div>
                <img alt="" class="${unlocked?'figure':'shade'}" src="${goalFigureUrl(topic.id,unlocked)}">
                ${unlocked?'':'<canvas class="gem-art" aria-hidden="true"></canvas>'}
                ${sparkles.map(([x,y,r],j)=>`<em aria-hidden="true" style="left:${x}%;top:${y}%;font-size:${r}px;animation-delay:-${j*.83}s">✦</em>`).join('')}
            </div>`;
}

function wardrobeGoal(id){
    if(!hasTopicFigure(id))return '';
    const {count,due,left,owned}=StarBook.progress(id);
    const icon='<i class="fa-solid fa-shirt" role="img" aria-label="значок одежды"></i>';
    const detail=owned?'Вещь уже в гардеробе совы.':due?
        (left?'Значок '+icon+' вернётся в '+left+'-м проёме.<br>Подбери его, чтобы открыть вещь в гардеробе.':
         'Найди в полёте значок '+icon+' и подбери его.<br>Редкая вещь появится в гардеробе совы.'):
        'Собери 100 звёзд этой темы на любых картах.<br>Подбери '+icon+' в полёте — вещь попадёт в гардероб.';
    const score=owned?'<i class="fa-solid fa-circle-check" aria-label="Получено"></i>':'<i class="fa-solid fa-star" aria-label="Звёзды"></i><b>'+count+'<small>/'+StarBook.goal+'</small></b>';
    return '<div class="goal-shirt'+(owned?' earned':'')+'"><i class="fa-solid fa-shirt" aria-hidden="true"></i>'+
        '<strong>Редкая вещь темы</strong><div class="shirt-count">'+score+'</div><span>'+detail+'</span></div>';
}
// Меню показывает всю базу, включая уже сыгранные вопросы, и рекорды на выбранной карте.
// В воздухе тот же блок отведён текущему прохождению.
const topicDescriptions={
    logic:'Закономерности, хитрые условия и задачи на смекалку.',
    transport:'Автомобили, поезда, корабли и всё, что умеет летать.',
    math:'Числа, вычисления и задачи, для которых хватит головы.',
    russian:'Слова, выражения и тонкости русского языка.',
    myth:'Боги, герои и чудовища из мифов разных народов.',
    geometry:'Фигуры, углы и расстояния на плоскости и в пространстве.',
    music:'Песни, исполнители и музыкальные инструменты.',
    kino:'Фильмы, актёры и сцены, которые мы помним наизусть.',
    series:'Сериалы, их герои и неожиданные повороты сюжета.',
    cartoons:'Мультфильмы, их герои и миры, в которых они живут.',
    games:'Видеоигры, знакомые герои и правила игровых миров.',
    memes:'Шутки, картинки и фразы, которые подхватил интернет.',
    internet:'Поисковики, соцсети и истории популярных сайтов.',
    hp:'Тайны школы волшебства, заклинания и магические существа.',
    lit:'Книги, писатели и герои с любимых страниц.',
    history:'Люди, события и открытия, которые меняли мир.',
    geo:'Страны и столицы, горы, моря и необычные места.',
    chem:'Элементы, вещества и реакции вокруг нас.',
    phys:'Свет, звук, движение и законы, по которым всё работает.',
    space:'Планеты, звёзды и путешествия за пределы Земли.',
    nature:'Растения, животные и удивительные явления природы.',
    sport:'Игры, правила, рекорды и спортивные победы.',
    food:'Блюда разных стран, продукты и кулинарные секреты.',
    art:'Художники, картины, скульптуры и архитектура.',
    humor:'Комедии, шутки и люди, которые умеют рассмешить.'
};
function topicSummary(topic,f,inFlight){
    const number=n=>n==null?'—':pfFmt(n);
    const block=(icon,text,n,kind='')=>'<div><span><i aria-hidden="true" class="fa-solid '+icon+'"></i>'+text+'</span><b'+kind+'>'+n+'</b></div>';
    const desc=topic.id==='all'?'Здесь смешаны вопросы из '+(QZ_THEMES.length-1)+' '+ruPlural(QZ_THEMES.length-1,['темы','тем','тем'])+' — от кино до космоса.':topicDescriptions[topic.id];
    const intro=!inFlight&&desc?'<p>'+formatOwlSpeech(desc).replace(/(\d+)\s+(тем[а-я]*)\s+—/g,'$1 $2 —')+'</p>':'';
    const stats=inFlight?
        block('fa-star','Очки',number(FlightScore.result(f).total))+
        block('fa-circle-check','Верно',f.quiz?.asked?f.quiz.right+'<small>/'+f.quiz.asked+'</small>':'—')+
        block('fa-coins','Монеты',number(f.points.coins)):
        block('fa-book-open','Вопросов','…',' data-bank-size')+
        block('fa-trophy','Побед',number(f.wins))+
        block('fa-star','Рекорд',number(f.bestScore||null));
    return '<div class="topic-summary">'+intro+'<div role="group" aria-label="'+
        (inFlight?'Текущее прохождение':'Вопросы в базе, победы и рекорд на этой карте')+'">'+stats+'</div></div>';
}
// Общая сцена для старта, подсказки в полёте и возврата к итогам.
function renderFigureGoals(source='info') {
    const d=goalsDialog;
    if (tutorialSession || d.open) return;
    if (gameActive && !flightHeld) holdFlight(true);

    const first=source==='start', menu=source==='menu'||source==='topic', launch=first||menu;
    const live=source==='info';
    d.dataset.view=live?'live':source;
    const collection=source==='collection', f=topicFlight(), topic=qzTheme(selectedTopic());
    const mixed=topic.id==='all', figure=hasTopicFigure(topic.id);
    const crystals=figure?GemBook.count(topic.id):0, unlocked=crystals>=CRYSTAL_GOAL || previewAllFigures();
    const rounds=completedRounds(f), level=DIFF_LEVELS[Math.min(rounds,DIFF_LEVELS.length-1)];
    const stars=n=>'<i class="fa-solid fa-star" aria-hidden="true"></i>'.repeat(n);
    d.dataset.topic=topic.id;
    d.toggleAttribute('data-symbol',!figure);
    d.style.setProperty('--tone',flightColor(topic));
    d.style.removeProperty('--ground');
    d.classList.add('album','briefing','figure-goals');
    d.classList.remove('forest-figure');
    d.innerHTML=`
        ${collectionSky()}
        <div class="flight-goals-scroll" tabindex="0" role="region" aria-labelledby="goalsTitle">
            <div class="goals-kicker">${collection?'КОЛЛЕКЦИЯ ТЕМЫ':FLIGHT_GOAL<70||f.quiz?.practice&&!f.quiz.complete?'ТРЕНИРОВКА БЕЗ НАГРАД':CITIES[route.current].name.toUpperCase()}</div>
            <button type="button" class="win-x" aria-label="Закрыть"><i class="fa-solid fa-xmark"></i></button>
            <h2 id="goalsTitle" class="collection-title">${topicLettering(topic.name,'album')}</h2>
            <div class="goal-road">
                <div class="goal-counter"><span><i class="fa-solid fa-flag-checkered"></i>Тур ${Math.min(rounds+1,ROUND_GOAL)} из ${ROUND_GOAL}</span>
                <span><i class="fa-solid fa-circle-question"></i>Знаки <b>${f.question}<small>/${FLIGHT_GOAL}</small></b></span></div>
                <div class="goal-road-bar" aria-hidden="true"><i style="width:${100*flightShare(f)}%"></i>${ROUND_ENDS.slice(1,-1).map(n=>'<b style="left:'+100*n/FLIGHT_GOAL+'%"></b>').join('')}</div>
            </div>
            ${figure?figureStage(topic,unlocked):'<div class="figstage"><i class="fa-solid '+topic.icon+' symbol" aria-hidden="true"></i></div>'}
            ${!figure?'':
            `<div class="gem-progress${unlocked?' unsealed':''}">
                <div class="goal-counter">
                  <span><i class="fa-solid ${unlocked?'fa-circle-check':'fa-lock'}"></i>${unlocked?'Фигурка открыта':'Фигурка · '+GemBook.percent()+'%'}</span>
                  <span><i class="fa-solid fa-gem"></i><b>${crystals}<small>/${CRYSTAL_GOAL}</small></b></span>
                </div>
                ${GemBook.meter(topic.id)}
            </div>`}
            ${!figure||live||source==='topic'?topicSummary(topic,f,live):''}
            ${wardrobeGoal(topic.id)}
            <div class="sky-panel star-guide">
               <div><b>${stars(1)}</b><span>Собери <strong>${FLIGHT_GOAL} знаков</strong></span></div>
               <div><b>${stars(2)}</b><span>Набери <strong>${pfFmt(FlightScore.thresholds[1])} очков</strong></span></div>
               <div><b>${stars(3)}</b><span><strong>${pfFmt(FlightScore.thresholds[2])} очков</strong><span class="goal-answer-tail"> и верные ответы</span></span></div>
               <div class="goal-accuracy"><span><i class="fa-solid fa-circle-check"></i>В пути <b>70%</b></span><span><i class="fa-solid fa-bolt"></i>Блиц <b>${FlightQuestions.plan().length-1} из ${FlightQuestions.plan().length}</b></span></div>
            </div>

        </div>
        <button class="btn-bubo${!collection?' flight-launch':''}" type="button">${!collection
            ? '<div class="flex items-center justify-center"><i class="fa-solid fa-play" aria-hidden="true"></i><span class="font-black">В ПОЛЁТ!</span></div>'
            : 'К ИТОГАМ'}</button>
        ${collection?'':'<button type="button" class="btn-secondary goal-home"><i class="fa-solid fa-house" aria-hidden="true"></i>В ГЛАВНОЕ МЕНЮ</button>'}`;
    const guide=d.querySelector('.goal-accuracy');
    const syncStock=()=>{
        if(!guide.isConnected)return;
        const counter=d.querySelector('[data-bank-size]');
        if(counter&&qzBankReady){
            const n=mixed?QUIZ_QUESTIONS.length:QUIZ_QUESTIONS.reduce((sum,item)=>sum+Number(item.theme===topic.id),0);
            counter.textContent=pfFmt(n);
        }
        const s=f.quiz?.complete&&launch?null:f.quiz;
        const info=FlightQuestions.stock(s,topic.id);
        if(!info)return;
        const {count,size,target}=info;
        if(!count&&!size){
            if(!s?.asked)d.querySelector('.goal-answer-tail').textContent='';
            guide.innerHTML='<span class="goal-notice"><i class="fa-solid fa-book-open"></i>'+FlightQuestions.emptyTitle(topic.id)+(s?.asked?'<br>В пути нужно 70% верных ответов':'')+'</span>';
        }else if(count<=FlightQuestions.plan().length+1||s?.blitz){
            const need=s?.asked||!info.finalOnly;
            if(size===1&&!need)d.querySelector('.goal-answer-tail').textContent=' и верный ответ';
            guide.innerHTML=(need?'<span><i class="fa-solid fa-circle-check"></i>В пути <b>70%</b></span>':'')+
              '<span><i class="fa-solid fa-bolt"></i>'+(need?'Блиц':'Только Блиц')+' <b>'+target+' из '+size+'</b></span>';
        }
    };
    if(qzBankReady)syncStock();
    else qzLoadBank().then(syncStock).catch(()=>{
        const counter=d.querySelector('[data-bank-size]');
        if(counter&&guide.isConnected)counter.textContent='—';
        if(guide.isConnected)guide.innerHTML='<span class="goal-notice">Не удалось загрузить вопросы. Повторим в полёте.</span>';
    });
    let confirmed=false;
    d.querySelector('.win-x').onclick=()=>d.close();
    if(figure&&!unlocked)CrystalFigure.show(d,topic.id);
    d.querySelector('.btn-bubo').onclick=()=>{
        confirmed=true;d.close();
        if (menu) startOrResumeFlight(topic.id);
    };

    // Сохраняем полёт тем же путём, что и при выходе через домик.
    const home=d.querySelector('.goal-home');
    if(home)home.onclick=()=>{
        confirmed=true;d.close();
        if(first||live)returnToHome();
    };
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
    d.addEventListener('close',()=>{
        resize.disconnect();
        if(first&&!confirmed&&!d.open)returnToHome();
        if(!d.open)medals.resume();
    },{once:true});
    if (first) { f.goalsSeen=true; StorageManager.save(); }
}
