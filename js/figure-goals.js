// В витрине и на открытой крупной карточке — оригинал. Для списка и приза — миниатюра.
const showcaseArt=Object.fromEntries(FIGURE_TOPICS.map(id=>[id,
    'assets/figures/studio/'+id+'.webp?v='+(id==='all'?'b48ef84f':'0.21.3')]));
const showcasePreview={
    all:'assets/figures/preview/all.webp?v=add8a59f',
    internet:'assets/figures/preview/internet.webp?v=0.21.3'
};
// Для картинки и маски нужен одинаковый режим запроса. Для местных файлов оставляем обычную загрузку.
const shareFigureMask=location.protocol==='http:'||location.protocol==='https:';
function goalFigureUrl(id,empty=false) {
    return 'assets/figures/thumb/'+id+(empty?'-mask':'')+'.webp?v=1';
}
// Для каждой лампы используем только обращённый к ней край силуэта.
function caseLightRig(projection=false){
    return ['',' right'].map(side=>{
        const lamp=`<div class="case-lamp${side}">${projection?'':'<i></i>'}</div>`;
        return projection?`<div class="case-face${side}"><div class="case-projection">${lamp}</div></div>`:lamp;
    }).join('');
}
function reflectedLight(src){
    // Переменная используется в CSS из другой папки. Привязываем адрес к странице.
    const mask=new URL(src,document.baseURI).href;
    return `<div class="case-lit" aria-hidden="true" style="--silhouette:url('${mask}')">${caseLightRig(true)}</div>`;
}

function showcaseRoom(){
    return `<div class="case-room" aria-hidden="true">
        <div class="case-wall"><div class="geo-grid"></div></div>
        ${caseLightRig()}
        <div class="case-floor"></div>
        <svg xmlns="http://www.w3.org/2000/svg" class="case-lines" viewBox="0 0 300 320" preserveAspectRatio="none">
            <path class="seams" d="M49 149L-6 200M83 149L-38 320M117 149L57 320M150 149V320M183 149L243 320M217 149L338 320M251 149L306 200M17 156H283M0 165H300M0 177H300M0 189H300M0 208H300M0 232H300M0 280H300"/>
            <path class="walls" d="M30 0V149M270 0V149"/>
            <path class="skirt" d="M0 165L30 149H270L300 165"/>
        </svg>
    </div>`;
}

// Полная сцена живёт в одном экземпляре, отдельно от миниатюр профиля.
function prepareGoalFigures() {
    if(tutorialSession||window.__booting)return;
    const id=selectedTopic();
    if(hasTopicFigure(id))prepareStage(id);
    else preparedStage=null;
}
let preparedStage;
function lightShowcase(display,ratio){
    const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
    const light=smooth(ratio/.58), frost=1-smooth((ratio-.49)/.51);
    const set=(key,value)=>display.style.setProperty(key,value);
    set('--geo-bright',.065+.935*light);
    set('--geo-blur',(1.8+2.6*light)*frost+'px');
    set('--geo-dark',.8-.8*light);
    set('--geo-mist',1-.3*smooth(ratio));
    set('--flute',.12+.53*frost);
}

function showcaseTouch(stage){
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const move=e=>{
        if(reduced.matches)return;
        const r=stage.getBoundingClientRect();
        const x=Math.max(-1,Math.min(1,2*(e.clientX-r.left)/r.width-1));
        stage.classList.add('exploring');
        stage.style.setProperty('--drift',(-x*4)+'px');
    };
    const reset=()=>{
        stage.classList.remove('exploring');
        stage.style.removeProperty('--drift');
    };
    stage.onpointerdown=move;
    stage.onpointermove=move;
    stage.onpointerleave=stage.onpointercancel=stage.onpointerup=reset;
}

// Считаем отражение один раз на декодированной картинке этой сцены.
async function renderPlinthReflection(stage, source) {
    const image = stage.querySelector('img.figure')
    if(!image || (image.currentSrc || image.src)!==source)return
    const w = image.naturalWidth, h = image.naturalHeight
    const depth = Math.round(h*.044), band = Math.round(h*.17)
    const work = document.createElement('canvas')
    work.width=w; work.height=band
    const src=work.getContext('2d',{willReadFrequently:true})
    src.drawImage(image,0,h-band,w,band,0,0,w,band)
    const pixels=src.getImageData(0,0,w,band).data
    const floor=document.createElement('canvas')
    floor.setAttribute('aria-hidden','true')
    floor.className='plinth-reflection'
    floor.width=w;floor.height=band+depth
    floor.style.top=100*(1-band/h)+'%'
    floor.style.height=100*floor.height/h+'%'
    const ctx=floor.getContext('2d')
    ctx.scale(1,-1)
    let left=w,right=0,base=0
    for(let x=0;x<w;x++){
        let edge=band
        while(edge>0 && pixels[4*((edge-1)*w+x)+3]<128) edge--
        if(edge<band-h*.078) continue
        base=Math.max(base,edge);left=Math.min(left,x);right=Math.max(right,x)
        // На каждой вертикали своя точка касания с эллипсом подиума.
        ctx.drawImage(work,x,edge-depth,1,depth,x,-edge-depth,1,depth)
    }
    if(right<=left)return
    ctx.resetTransform()
    // Отражение затухает от линии касания. Верхний ободок в него не входит.
    const strip=ctx.getImageData(0,0,w,floor.height)
    for(let x=left;x<=right;x++){
        let edge=band
        while(edge>0 && pixels[4*((edge-1)*w+x)+3]<128) edge--
        for(let y=0;y<depth;y++){
            strip.data[((edge+y)*w+x)*4+3]*=.46*(1-y/depth)**1.45
        }
    }
    ctx.putImageData(strip,0,0)
    const deck=stage.querySelector('.deckLight')
    const center=(left+right+1)/2
    const bottom=1-(band-base)/h
    deck.style.setProperty('--contact',bottom*100+'%')
    deck.style.setProperty('--span',100*(right+1-left)/w+'%')
    deck.style.setProperty('--center',100*center/w+'%')
    stage.style.setProperty('--art-bottom','calc(100 - var(--floor-contact) - '+(1-bottom)+' * var(--art-size))')
    deck.querySelector('.plinth-reflection')?.remove()
    deck.append(floor)
}

function figureSymbol(topic){
    return '<i class="fa-solid '+topic.icon+' symbol" aria-hidden="true"></i>';
}
function prepareStage(id){
    const ratio=previewAllFigures()?1:GemBook.ratio(id);
    if(preparedStage?.id===id){
        if(preparedStage.ratio===ratio)return preparedStage;
        // Подбор кристалла меняет свет и стекло, рисунок и отражение остаются прежними.
        const {node}=preparedStage;
        preparedStage.ratio=ratio;
        node.classList.toggle('open',ratio>=1);
        node.setAttribute('aria-label',ratio>=1?'Коллекционная фигурка открыта':'Коллекционная фигурка закрыта');
        return preparedStage;
    }
    const host=document.createElement('div');
    host.innerHTML=figureStage(qzTheme(id),ratio>=1,true);
    const node=host.firstElementChild,img=node.querySelector('img');
    const stage=preparedStage={id,ratio,node,ready:false};
    showcaseTouch(node);
    node.insertAdjacentHTML('beforeend','<div class="geo-dim" aria-hidden="true"></div><div class="geo-mist" aria-hidden="true"></div>');
    node.setAttribute('aria-busy','true');
    stage.pending=(async()=>{
        if(await decodeFigure(img)){
            paintFigure(stage,img);
            return;
        }
        // При следующем открытии повторим запрос оригинала. Здесь оставим малую копию.
        await stage.preview;
        // Прогрев может завершиться ошибкой ещё до открытия витрины.
        if(preparedStage===stage)preparedStage=null;
        if(stage.ready)return;
        node.classList.add('figure-unavailable');
        node.textContent='Фигурка не загрузилась';
        node.setAttribute('aria-label',node.textContent);
        node.removeAttribute('aria-busy');
        stage.ready=true;
    })();
    return stage;
}
async function decodeFigure(img){
    try{await img.decode()}catch{
        if(!img.complete)await new Promise(resolve=>{img.onload=img.onerror=resolve});
    }
    return img.naturalWidth>0;
}
function paintFigure(stage,img){
    const {node}=stage, current=node.querySelector('img.figure');
    if(current!==img){
        if(!current)return;
        current.replaceWith(img);
        node.querySelector('.case-lit').style.setProperty('--silhouette','url("'+img.src+'")');
    }
    // Меняем рисунок, подсветку и отражение в одном кадре, сохраняя движение стекла.
    renderPlinthReflection(node,img.currentSrc||img.src).catch(()=>{});
    node.removeAttribute('aria-busy');
    stage.ready=true;
}
function whenFigureVisible(stage){
    // Прогрев меню не запрашивает копию. Она нужна только при открытии до готовности оригинала.
    if(!stage.ready&&!stage.preview){
        stage.preview=(async()=>{
            // Для тем без специальной копии используем локальную миниатюру профиля.
            const sources=[showcasePreview[stage.id],goalFigureUrl(stage.id)].filter(Boolean);
            for(const src of sources){
                if(stage.ready)return;
                const small=new Image();
                small.alt='';
                small.className='figure';
                small.fetchPriority='high';
                if(shareFigureMask)small.crossOrigin='anonymous';
                small.src=src;
                if(await decodeFigure(small)){
                    if(!stage.ready)paintFigure(stage,small);
                    return;
                }
            }
        })();
        // Ошибка малой копии не должна прерывать загрузку оригинала.
        stage.visible=Promise.race([stage.preview,stage.pending]).then(()=>stage.ready?undefined:stage.pending);
    }
    return stage.visible||stage.pending;
}
function figureStage(topic,unlocked,showcase=false){
    const studio=showcase&&showcaseArt[topic.id];
    const cors=studio&&showcasePreview[topic.id]&&shareFigureMask?' crossorigin="anonymous"':'';
    const full=unlocked||studio;
    const sparkles=showcase?[]:[
        topic.id==='russian' ? [19,21,15] : [22,29,17],
        [19,45,7],[30,65,8],[69,17,8],topic.id==='hp' ? [77,38,11] : [81,37,11],[73,58,8]
    ];
    return `<div class="figstage${unlocked?' open':''}${studio?' in-studio':''}" role="img" aria-label="Коллекционная фигурка ${unlocked?'открыта':'закрыта'}">
                ${showcase?showcaseRoom():''}
                <div class="deckLight" aria-hidden="true"><div class="base-orbit"></div></div>
                <img alt=""${cors} class="${full?'figure':'shade'}" src="${studio||goalFigureUrl(topic.id,!unlocked)}">
                ${studio?reflectedLight(studio):''}
                ${full?'':'<canvas class="gem-art" aria-hidden="true"></canvas>'}
                ${sparkles.map(([x,y,r],j)=>`<em aria-hidden="true" style="left:${x}%;top:${y}%;font-size:${r}px;animation-delay:-${j*.83}s">✦</em>`).join('')}
            </div>`;
}

function wardrobeGoal(id,compact=false){
    if(!hasTopicGear(id))return '';
    const {count,due,left,owned}=StarBook.progress(id);
    const icon='<i class="fa-solid fa-shirt" role="img" aria-label="значок одежды"></i>';
    const detail=owned?'Вещь уже в гардеробе совы.':due?
        (left?'Значок '+icon+' вернётся в '+left+'-м проёме.<br>Подбери его, чтобы открыть вещь в гардеробе.':
         'Найди в полёте значок '+icon+' и подбери его.<br>Редкая вещь появится в гардеробе совы.'):
        'Собери 100 звёзд этой темы на любых картах.<br>Подбери '+icon+' в полёте — вещь попадёт в гардероб.';
    const score=owned?'<i class="fa-solid fa-circle-check" aria-label="Получено"></i>':'<i class="fa-solid fa-star" aria-label="Звёзды"></i><b>'+count+'<small>/'+StarBook.goal+'</small></b>';
    return '<div class="goal-shirt'+(owned?' earned':'')+'"><i class="fa-solid fa-shirt" aria-hidden="true"></i>'+
        '<strong>'+(compact?(owned?'Вещь в гардеробе':due?'Подбери вещь в полёте':'Редкая вещь за звёзды'):'Редкая вещь темы')+'</strong><div class="shirt-count">'+score+'</div><span>'+detail+'</span></div>';
}
// Перед стартом показываем результаты темы на выбранной карте.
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
function topicSummary(topic,f,inFlight,launch){
    const number=n=>n==null?'—':pfFmt(n);
    const block=(icon,text,n,kind='',label='')=>'<div'+(label?' role="img" aria-label="'+label+'"':'')+'><span><i aria-hidden="true" class="fa-solid '+icon+'"></i>'+text+'</span><b'+kind+'>'+n+'</b></div>';
    const desc=topic.id==='all'?'Здесь смешаны вопросы из '+(QZ_THEMES.length-1)+' '+ruPlural(QZ_THEMES.length-1,['темы','тем','тем'])+' — от кино до космоса.':topicDescriptions[topic.id];
    const intro=!inFlight&&desc?'<p>'+formatOwlSpeech(desc).replace(/(\d+)\s+(тем[а-я]*)\s+—/g,'$1 $2 —')+'</p>':'';
    const stats=inFlight?
        block('fa-chart-simple','Очки',number(FlightScore.result(f).total))+
        block('fa-circle-check','Всего верно','—',' class="answer-count is-empty"')+
        block('fa-coins','Монеты',number(f.points.coins)):
        (launch?'':block('fa-book-open','Вопросов','…',' data-bank-size'))+
        block('fa-trophy','Побед',number(f.wins))+
        block('fa-star',launch?'Лучший полёт':'Рекорд',number(f.bestScore||null));
    return '<div class="topic-summary">'+intro+'<div role="group" aria-label="'+
        (inFlight?'Текущее прохождение':launch?'Победы и лучший полёт в этой теме на карте':'Вопросы в базе, победы и рекорд на этой карте')+'">'+stats+'</div></div>';
}
// Общая сцена для старта, подсказки в полёте и возврата к итогам.
let pendingGoal;
function flightNextStop(f){
    const s=f.quiz, done=s?.skyDone||0;
    if(s?.finishing || done&4) return 'Завершай полёт';
    if(s?.sky || s?.blitz){
        if(s.sky?.leg===3 || s.blitz) return 'Финальный Блиц';
        return s.sky.phase==='down'?'Возвращайся на карту':'Лови знаки и заполняй кольцо';
    }
    const leg=SkyFlight.legs(f).find(id=>!(done&(1<<(id-1))))??3;
    const target=SkyFlight.goal(leg,f), left=target-f.question;
    if(left<=0 || leg!==3 && f.points?.peak>=target)return leg===3?'Впереди Блиц':'Впереди подъём в небо';
    return (leg===3?'До Блица':'До подъёма в небо')+' <b>'+left+' '+ruPlural(left,['значок','значка','значков'])+'</b>';
}
function renderFigureGoals(source='info',prepared=null) {
    const d=goalsDialog;
    if (tutorialSession || d.open) return;
    if (gameActive && !flightHeld) holdFlight(true);

    const first=source==='start', menu=source==='menu'||source==='topic', launch=first||menu;
    const live=source==='info';
    d.dataset.view=live?'live':source;
    const collection=source==='collection', f=menu?SkyFlight.preview(topicFlight()):topicFlight(), topic=qzTheme(selectedTopic());
    const mixed=topic.id==='all', figure=hasTopicFigure(topic.id);
    const crystals=figure?GemBook.count(topic.id):0, unlocked=crystals>=CRYSTAL_GOAL || previewAllFigures();
    // Итоги и повторная попытка используют ту же витрину сразу, с собственными кнопками.
    const compact=!live&&figure, peek=live&&figure;
    const stage=compact?(prepared||prepareStage(topic.id)):null;
    pendingGoal?.();
    if(menu&&stage&&!stage.ready&&!prepared){
        // На слабой связи даём запустить полёт, даже если картинка ещё загружается.
        const cancel=()=>{
            clearTimeout(timer);
            document.removeEventListener('pointerdown',cancel,true);
            document.removeEventListener('keydown',cancel,true);
            if(pendingGoal===cancel)pendingGoal=null;
        };
        const reveal=()=>{
            if(pendingGoal!==cancel)return;
            cancel();
            if(gameActive||selectedTopic()!==stage.id||document.querySelector('dialog[open]'))return;
            renderFigureGoals(source,stage);
        };
        const timer=setTimeout(reveal,450);
        pendingGoal=cancel;
        document.addEventListener('pointerdown',cancel,true);
        document.addEventListener('keydown',cancel,true);
        whenFigureVisible(stage).then(reveal);
        return;
    }
    d.classList.toggle('showcase',figure);
    const rounds=completedRounds(f);
    d.classList.toggle('preflight',launch||collection);
    const stars=n=>'<i class="fa-solid fa-star" aria-hidden="true"></i>'.repeat(n);
    d.dataset.topic=topic.id;
    d.toggleAttribute('data-symbol',!figure);
    d.style.setProperty('--tone',flightColor(topic));
    d.style.removeProperty('--ground');
    d.classList.add('album','briefing','figure-goals');
    d.classList.remove('forest-figure');
    d.innerHTML=`
        ${collectionSky()}
        <button type="button" class="win-x" aria-label="Закрыть"><i class="fa-solid fa-xmark"></i></button>
        <div class="flight-goals-scroll" tabindex="0" role="region" aria-labelledby="goalsTitle">
            <div class="goals-kicker">${collection?'КОЛЛЕКЦИЯ ТЕМЫ':FLIGHT_GOAL<70||f.quiz?.practice&&!f.quiz.complete?'ТРЕНИРОВКА БЕЗ НАГРАД':CITIES[route.current].name.toUpperCase()}</div>
            <h2 id="goalsTitle" class="collection-title">${topicLettering(topic.name,'album')}</h2>
            ${peek?`<button class="live-toy" type="button" aria-controls="liveRoom" aria-expanded="false">
                <i class="fa-solid fa-gem" aria-hidden="true"></i><span>Показать фигурку</span><b>${crystals}<small>/${CRYSTAL_GOAL}</small></b><i class="fa-solid fa-chevron-down" aria-hidden="true"></i>
            </button><div id="liveRoom" hidden><div class="stage-slot"></div></div>`:''}
            <div class="goal-road">
                ${launch?'<p class="route-tip">Лови значки темы, отвечай в небе</p>':''}
                <div class="goal-counter"><span><i class="fa-solid fa-flag-checkered"></i>Тур ${Math.min(rounds+1,ROUND_GOAL)} из ${ROUND_GOAL}</span>
                <span><i class="fa-solid fa-layer-group" aria-hidden="true"></i>${launch?'<span class="sr-only">Значки</span>':'Значки'}<b>${f.question}<small>/${FLIGHT_GOAL}</small></b></span></div>
                <div class="goal-road-bar" aria-hidden="true"><i style="width:${100*flightShare(f)}%"></i>${ROUND_ENDS.slice(1,-1).map(n=>'<b style="left:'+100*n/FLIGHT_GOAL+'%"></b>').join('')}</div>
                <div class="sky-stops${SkyFlight.legs(f).length===3?' compact':''}">${[...SkyFlight.legs(f),3].map(leg=>{
                    const n=SkyFlight.goal(leg,f);
                    return '<span aria-label="'+(leg===3?'Блиц':'Подъём в небо')+' после '+n+' '+ruPlural(n,['значка','значков','значков'])+'" style="left:'+100*n/FLIGHT_GOAL+'%"><i aria-hidden="true" class="fa-solid '+(leg===3?'fa-bolt':'fa-cloud')+'"></i>'+(SkyFlight.legs(f).length===3?'':leg===3?'Блиц ':'Небо ')+n+'</span>';
                }).join('')}</div>
            </div>
            ${live?'<div class="next-stop">'+flightNextStop(f)+'</div>':stage?'<div class="stage-slot"></div>':'<div class="figstage">'+figureSymbol(topic)+'</div>'}
            ${!figure?'':
            `<div class="gem-progress${unlocked?' unsealed':''}">
                <div class="goal-counter">
                  <span><i class="fa-solid ${unlocked?'fa-circle-check':'fa-lock'}"></i>${unlocked?'Фигурка открыта':'Кристаллы для фигурки'}</span>
                  <span><i class="fa-solid fa-gem"></i><b>${crystals}<small>/${CRYSTAL_GOAL}</small></b></span>
                </div>
                ${GemBook.meter(topic.id)}
            </div>`}
            ${first&&figure?'':topicSummary(topic,f,live,launch||collection)}
            ${!live||hasTopicGear(topic.id)&&StarBook.progress(topic.id).due?wardrobeGoal(topic.id,compact):''}
            <div class="sky-panel star-guide">
               <div><b role="img" aria-label="Одна звезда">${stars(1)}</b><span>Заверши <strong>полёт</strong></span></div>
               <div><b role="img" aria-label="Две звезды">${stars(2)}</b><span>Набери <strong>${pfFmt(FlightScore.thresholds[1])} очков</strong></span></div>
               <div><b role="img" aria-label="Три звезды">${stars(3)}</b><span><strong>${pfFmt(FlightScore.thresholds[2])} очков</strong><span class="goal-answer-tail"> и верные ответы</span></span></div>
               <div class="goal-accuracy"><span><i class="fa-solid fa-circle-check"></i>В пути <b>70%</b></span><span><i class="fa-solid fa-bolt"></i>Блиц <b>${FlightQuestions.plan().length-1} из ${FlightQuestions.plan().length}</b></span></div>
            </div>

        </div>
        <button class="btn-bubo${!collection?' flight-launch':''}" type="button">${!collection
            ? '<div class="flex items-center justify-center"><i class="fa-solid fa-play" aria-hidden="true"></i><span class="font-black">'+(live?'К ПОЛЁТУ':'В ПОЛЁТ!')+'</span></div>'
            : 'К ИТОГАМ'}</button>
        ${collection||menu&&figure?'':'<button type="button" class="btn-secondary goal-home"><i class="fa-solid fa-house" aria-hidden="true"></i>В ГЛАВНОЕ МЕНЮ</button>'}`;
    function mountDisplay(stage){
        const visible=whenFigureVisible(stage);
        const display=document.createElement('section');
        display.className='figure-display';
        display.setAttribute('aria-label','Коллекционная фигурка');
        const slot=d.querySelector('.stage-slot, .figure-display');
        display.append(stage.node,d.querySelector('.gem-progress'));
        slot.replaceWith(display);
        lightShowcase(display,stage.ratio);
        display.insertAdjacentHTML('beforeend','<div aria-hidden="true" class="geo-panels"><div class="geo-glass"></div><div class="geo-glass right"></div></div>');
        if(stage.ratio>=1){
            const reveal=()=>{
                if(stage.node.parentElement===display&&stage.node.querySelector('img.figure'))display.classList.add('revealed');
            };
            if(stage.ready)reveal();
            else visible.then(reveal);
        }
        const shirt=d.querySelector('.goal-shirt');
        if(compact&&shirt)display.after(shirt);
    }
    if(stage)mountDisplay(stage);
    if(peek){
        const toggle=d.querySelector('.live-toy'), room=d.querySelector('#liveRoom');
        const progress=d.querySelector('.gem-progress');
        if(!unlocked){
            progress.querySelector('.goal-counter').innerHTML=`
                <span><i class="fa-solid fa-gem" aria-hidden="true"></i>Собрано <b>${crystals}</b></span>
                <span>Осталось <b>${CRYSTAL_GOAL-crystals}</b></span>`;
        }
        room.append(progress);
        const label=toggle.querySelector('span'), count=toggle.querySelector('b');
        const [total,left]=progress.querySelectorAll('b');
        const bar=progress.querySelector('.gem-track>i');
        let tick, motions=[];
        function paintCount(value){
            total.firstChild.nodeValue=value;
            if(left)left.firstChild.nodeValue=CRYSTAL_GOAL-value;
            bar.style.transform='scaleX('+(crystals?value/crystals:1)+')';
        }
        function clear(){
            cancelAnimationFrame(tick);
            for(const animation of motions)animation.cancel();
            motions=[];
            toggle.querySelectorAll('.toy-fade').forEach(node=>node.remove());
            count.firstChild.nodeValue=crystals;
            paintCount(crystals);
        }
        toggle.onclick=()=>{
            const open=toggle.getAttribute('aria-expanded')!=='true';
            const from=room.offsetHeight;
            const opacity=room.hidden?0:Number(getComputedStyle(room).opacity);
            const buttonWidth=toggle.offsetWidth;
            const oldLabel=label.cloneNode(true);
            clear();
            toggle.setAttribute('aria-expanded',String(open));
            label.textContent=open?'Скрыть фигурку':'Показать фигурку';
            if(open){
                if(room.querySelector('.stage-slot, .figure-unavailable'))mountDisplay(prepareStage(topic.id));
                room.hidden=false;
            }
            const finish=()=>{
                room.hidden=!open;
                clear();
                if(!open)body.scrollTop=0;
                syncFade();
            };
            const to=open?room.offsetHeight:0;
            if(from===to||matchMedia('(prefers-reduced-motion: reduce)').matches){
                finish();
                return;
            }
            const duration=open?680:540;
            function animate(node,frames,options={}){
                const motion=node.animate(frames,{duration,easing:'cubic-bezier(.42,0,.24,1)',fill:'both',...options});
                motions.push(motion);
                return motion;
            }
            const targetWidth=toggle.offsetWidth;
            oldLabel.className='toy-fade';
            oldLabel.setAttribute('aria-hidden','true');
            toggle.append(oldLabel);
            animate(oldLabel,[{opacity:1},{opacity:0}],{duration:190});
            animate(label,[{opacity:0},{opacity:1}],{delay:135,duration:165});
            animate(toggle,[{width:buttonWidth+'px'},{width:targetWidth+'px'}],
                {delay:open?100:0,duration:open?475:365});
            const digits=open?count.cloneNode(true):count;
            if(open){
                digits.className='toy-fade';
                digits.setAttribute('aria-hidden','true');
                toggle.append(digits);
            }
            // Оба счётчика остаются на своих местах. Меняется только представление.
            animate(digits,open?[{opacity:1},{offset:.73,opacity:.9},{opacity:0}]:[{opacity:0},{opacity:1}],
                {delay:open?0:310,duration:open?205:185});
            const slide=animate(room,[
                {height:from+'px',opacity,transform:'translateY('+(-10*(1-opacity))+'px)'},
                {height:to+'px',opacity:open?1:0,transform:open?'translateY(0)':'translateY(-10px)'}
            ]);
            const ease=t=>1-Math.pow(1-Math.min(1,Math.max(0,t)),2);
            const updateCount=()=>{
                const t=slide.currentTime||0;
                const top=open?1-ease(t/112):ease((t-310)/220);
                const bottom=open?ease((t-415)/260):1-ease(t/165);
                digits.firstChild.nodeValue=Math.round(crystals*top);
                paintCount(Math.round(crystals*bottom));
                if(t<duration)tick=requestAnimationFrame(updateCount);
            };
            updateCount();
            slide.onfinish=()=>{if(slide.playState==='finished')finish()};
        };
        d.addEventListener('close',clear,{once:true});
    }
    const guide=d.querySelector('.goal-accuracy');
    let roadTarget='—';
    const preflightAccuracy=(need,target,size)=>{
        guide.innerHTML=(need?(live?'<em>Нужно</em><span>В пути <b>'+roadTarget+'</b></span>':'<span>В небе <b>от 70%</b></span>'):'')+
            '<span>'+(need?'Блиц':'Только Блиц')+' <b>'+target+' из '+size+'</b></span>';
    };
    preflightAccuracy(true,FlightQuestions.plan().length-1,FlightQuestions.plan().length);
    const syncStock=()=>{
        if(!guide.isConnected)return;
        const counter=d.querySelector('[data-bank-size]');
        if(counter&&qzBankReady){
            const n=mixed?QUIZ_QUESTIONS.length:QUIZ_QUESTIONS.reduce((sum,item)=>sum+Number(item.theme===topic.id),0);
            counter.textContent=pfFmt(n);
        }
        const s=f.quiz?.complete&&launch?null:f.quiz;
        const info=FlightQuestions.stock(s,topic.id,f);
        if(!info)return;
        const {count,size,target}=info;
        if(live){
            const road=SkyFlight.roadSize(s,info,f);
            const total=road+size, correct=(s?.right||0)+(s?.blitzRight||0);
            const score=d.querySelector('.answer-count');
            score.classList.toggle('is-empty',!(s?.asked||s?.blitzAsked));
            score.innerHTML=total?correct+'<small>/'+total+'</small>':'—';
            score.parentElement.setAttribute('role','img');
            score.parentElement.setAttribute('aria-label',total?'Всего верно '+correct+' из '+total:'Вопросов нет');
            roadTarget=road?FlightQuestions.needed(road)+' из '+road:'—';
            preflightAccuracy(road>0,target,size);
        }
        if(launch){
            const tip=d.querySelector('.route-tip');
            if(s?.sky?.finishFlag&&!s.sky.finishFlag.caught)tip.textContent='Поймай финишный флажок';
            else if(s?.blitz?.aerial&&(s.sky?.phase==='down'||s.skyDone&4))tip.textContent='Завершай полёт';
            else if(s?.blitz?.aerial)tip.textContent=size>(s.blitzAsked||0)?'Продолжай Блиц над облаками':'Долетай до конца минуты';
            else if(!count&&!size)tip.textContent='Собирай значки темы, чтобы пройти маршрут';
            else if(info.finalOnly)tip.textContent='Лови значки темы. На финише Блиц';
        }
        if(!size&&s?.queue?.some(e=>e.id&&!e.blitz)){
            guide.innerHTML='<span class="goal-notice">'+(live&&roadTarget!=='—'?'В пути нужно '+roadTarget:'В небе нужно 70% верных ответов')+'</span>';
        }else if(!size){
            if(!s?.asked)d.querySelector('.goal-answer-tail').textContent='';
            // Новая карточка в общем банке не меняет уже начавшийся пустой Блиц.
            const message=count?'В этом полёте вопросов больше нет':FlightQuestions.emptyTitle(topic.id);
            guide.innerHTML='<span class="goal-notice"><i class="fa-solid fa-book-open"></i>'+message+(s?.asked?'<br>В пути нужно '+(live?roadTarget:'70% верных ответов'):'')+'</span>';
        }else if(count<=FlightQuestions.plan().length+1||s?.blitz){
            const need=live?roadTarget!=='—':s?.asked||!info.finalOnly;
            if(size===1&&!need){
                d.querySelector('.goal-answer-tail').textContent=' и верный ответ';
                // Чужая бронь может ещё вернуть второй вопрос. Показываем только окончательную ошибку.
                if(s?.blitzAsked===1&&!s.blitzRight&&!s.practice&&
                   (s.blitz?.initialSize===1||SkyFlight.collectionEnded(s))){
                    guide.innerHTML='<span class="goal-notice">Блиц не пройден · 0 из 1</span>';
                    return;
                }
            }
            if(!live||need)return preflightAccuracy(need,target,size);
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
    if(menu&&FlightAttempts.ongoing(f)){
        const launchBtn=d.querySelector('.flight-launch');
        launchBtn.querySelector('span').textContent='ПРОДОЛЖИТЬ';
        const bar=document.createElement('div');
        bar.className='flight-resume-actions';
        launchBtn.replaceWith(bar);
        bar.append(launchBtn);
        const again=document.createElement('button');
        again.type='button';again.className='btn-secondary flight-again';
        again.innerHTML='<i class="fa-solid fa-rotate-left" aria-hidden="true"></i><span class="font-black">ЗАНОВО</span>';
        again.onclick=()=>{confirmed=true;d.close();AttemptDialog.again()};
        bar.prepend(again);
    }
    d.querySelector('.win-x').onclick=()=>d.close();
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
        body.classList.toggle('more',body.scrollHeight-body.scrollTop-body.clientHeight>(live?2:1));
        body.classList.toggle('scrolled',body.scrollTop>1);
    };
    // Сначала фокус на диалоге. Tab переводит его в прокручиваемую часть.
    d.autofocus=compact||live;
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
