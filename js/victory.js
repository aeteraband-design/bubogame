// Результат завершённой темы. Окно только читает начисления и рекорды.
function closeFlightDetails() {
    const sheet=document.getElementById('resultsSheet');
    if (!sheet || sheet.hidden) return false;
    sheet.hidden=true;
    const win=document.getElementById('winWindow');
    win.classList.remove('show-details');
    win.classList.add('returned');
    const button=document.getElementById('flightScore');
    button.setAttribute('aria-expanded','false');
    button.focus({preventScroll:true});
    return true;
}

function renderWinQuiz(node,id,first) {
    const label=first?'Тема открыта в&nbsp;«Вопросах дня»':'Вопросы дня';
    function render(){
        if(!node.isConnected)return;
        const t=qzCollectionData().topics.get(id);
        if(!t){node.textContent='Вопросов по этой теме пока нет';return}
        const n=t.added;
        const words=ruPlural(n,['новый вопрос','новых вопроса','новых вопросов']);
        node.innerHTML=`<i class="fa-solid fa-book-open"></i><div><span>${label}</span>
            <strong>${n?'+'+n+'&nbsp;'+words:'Все вопросы открыты'}</strong></div>`;
    }
    function load(){
        node.textContent='Загружаем вопросы…';
        qzLoadBank().then(render).catch(()=>{
            node.innerHTML='<button type="button">Загрузить вопросы ещё раз</button>';
            node.querySelector('button').onclick=load;
        });
    }
    if(qzBankReady)render();else load();
}

function resultStar(index,earned,compact=false) {
    const k=(compact?'scoreStar':'vicStar')+index;
    const d='M45 8 Q50 -1 55 8 L67 31 92 35 Q102 37 95 45 L77 63 81 88 Q82 98 73 94 L50 82 27 94 Q18 98 19 88 L23 63 5 45 Q-2 37 8 35 L33 31 Z';
    const socket=`<svg viewBox="-4 -4 108 112" class="star-socket">
      <defs><linearGradient id="${k}Well" x2=".22" y2="1">
        <stop stop-color="#0c021c"/><stop offset="1" stop-color="color-mix(in srgb,var(--tone) 24%,#120725)"/>
      </linearGradient></defs>
      <path d="${d}" transform="translate(0 3)" fill="var(--tone)" opacity=".55"/>
      <path d="${d}" fill="#0b0318" stroke="#0b0318" stroke-width="2"/>
      <path d="${d}" fill="url(#${k}Well)" transform="translate(4 7) scale(.92)"/>
    </svg>`;
    if(!earned)return socket;
    return (compact?'':socket)+`<svg class="shine" viewBox="-4 -4 108 112">
      <defs>
        <linearGradient id="${k}Sun" x1=".2" y1="0" x2=".64" y2="1">
          <stop stop-color="#ffffca"/><stop offset=".32" stop-color="#ffe477"/>
          <stop offset=".68" stop-color="#ffbf27"/><stop offset="1" stop-color="#ff8320"/>
        </linearGradient>
        <clipPath id="${k}Mask"><path d="${d}"/></clipPath>
        <linearGradient id="${k}Flash"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      </defs>
      <path d="${d}" transform="translate(0 5)" fill="#b54a17" stroke="#8c330f" stroke-width="3"/>
      <path d="${d}" fill="url(#${k}Sun)" stroke="#ffda50" stroke-width="2.5"/>
      <g clip-path="url(#${k}Mask)">
        <path d="M50 4 38 36 2 38 33 31Z M50 4 62 36 98 38 67 31Z" fill="#ffffdc" opacity=".8"/>
        <path d="M1 38 29 62 19 96 23 63Z M98 38 71 61 81 94 77 63Z M19 96 50 74 81 96 50 83Z" fill="#e6760b" opacity=".85"/>
        <path d="M1 38 38 36 50 4 62 36 99 38 Q57 38 23 65Z" fill="#fffada" opacity=".28"/>
        <path d="M12 40 36 36 45 18" fill="none" stroke="#fffee6" stroke-width="4" stroke-linecap="round"/>
        <path d="M23 88 28 66 M76 88 73 71" fill="none" stroke="#ffdf58" stroke-width="3" stroke-linecap="round"/>
        <path class="star-sweep" d="M-25 0 H10 L-25 100 H-60Z" fill="url(#${k}Flash)"/>
      </g>
    </svg>`+(compact?'':'<span class="glint">✦</span><span class="glint last">✦</span>');
}

function showCityResult() {
    const win=document.getElementById('winWindow'), result=document.getElementById('cityResult');
    const i=route.current, c=CITIES[i], f=topicFlight(), id=selectedTopic(), meta=qzTheme(id), topic=meta.name;
    const data=FlightScore.result(f), {total,stars}=data;
    const {coins,xp}=f.points;
    const duration=1500;
    // Начинаем замах заранее, чтобы звезда встала на место в момент достижения порога.
    const impact=t=>Math.round(duration*(1-Math.sqrt(Math.max(0,1-t/Math.max(1,total)))));
    const delay=t=>Math.max(0,impact(t)-265);
    win.classList.remove('returned','show-details');
    const scroll=win.querySelector('.win-scroll');
    scroll.scrollTop=0;
    win.querySelector('#resultsSheet')?.remove();
    win.style.setProperty('--tone',flightColor(meta));
    const stat=(icon,n,label,ink)=>`<div class="earn" style="--ink:${ink}">
        <i class="fa-solid ${icon}"></i><div><div class="kind">${label}</div><span class="amount">${n}</span></div></div>`;
    result.innerHTML=`
        <div class="vic-kicker">${c.name} · Карта ${i+1} из ${CITIES.length}</div>
        <h2 class="finish-title">${topicLettering(topic,'finish')}</h2>
        <div class="flight-stars" role="img" aria-label="${stars} из 3 звёзд">
            ${FlightScore.thresholds.map((t,j)=>`
                <div class="flight-star" style="--delay:${delay(t)}ms" aria-hidden="true">
                    <div class="star-wrap${j<stars?' earned':''}">
                        ${resultStar(j,j<stars)}
                    </div>
                </div>`).join('')}
        </div>
        <button id="flightScore" aria-expanded="false" aria-controls="resultsSheet" title="Как начислены очки" aria-label="${pfFmt(total)} очков. Посмотреть расчёт">
            <b>${pfFmt(total)}</b><span>очков</span><i class="fa-solid fa-circle-info"></i>
        </button>
        <div class="win-gains">
          ${stat('fa-flag-checkered',completedRounds(f)+'<small>/'+ROUND_GOAL+'</small>','Туры','var(--pale)')}
          ${stat('fa-circle-question',f.question+'<small>/'+FLIGHT_GOAL+'</small>','Вопросы','var(--pale)')}
          ${stat('fa-coins','+'+coins,'Монеты','#ffda72')}
          ${stat('fa-graduation-cap','+'+xp,'Опыт','#8ee7ff')}
        </div>`;
    const notice=win.querySelector('.win-text');
    notice.innerHTML='<div class="win-quiz" role="status"></div>';
    renderWinQuiz(notice.firstElementChild,id,f.wins===1&&!route.previousTopics.includes(id));
    const crystals=relicCount(f);
    if(crystals>=CRYSTAL_GOAL){
        const card=document.createElement('button');
        card.type='button';
        card.className='prize'+(c.scene==='forest'?' forest-figure':'');
        card.dataset.topic=id;
        card.style.setProperty('--tone',flightColor(meta));
        card.setAttribute('aria-label','Фигурка открыта! Посмотреть коллекцию темы');
        card.innerHTML=`<div class="art">${figureStage(meta,true)}</div><strong>ФИГУРКА<br><b>ОТКРЫТА!</b></strong><i class="fa-solid fa-chevron-right"></i>`;
        notice.append(card);
        drawFigureScene(card.querySelector('.figstage'),id,card);
    }else notice.insertAdjacentHTML('beforeend',`<button type="button" class="win-collection" aria-label="Открыть фигурку темы, собрано ${crystals} из ${CRYSTAL_GOAL} кристаллов">
        <span><i class="fa-solid fa-gem"></i> Кристаллы <b>${crystals}<small>/${CRYSTAL_GOAL}</small></b><i class="fa-solid fa-chevron-right"></i></span>
        <span class="win-pieces">${Array.from({length:CRYSTAL_GOAL},(_,j)=>`<img src="assets/flight-crystal.svg" alt="" class="${j<crystals?'found':''}">`).join('')}</span>
    </button>`);
    notice.querySelector('.win-collection,.prize').onclick=()=>{if(performance.now()>=rwEl('winModal').__lockUntil)showFlightGoals('collection')};
    if (f.newOutfit) {
        const set=MAP_LOOKS.find(entry=>entry.city===c);
        notice.insertAdjacentHTML("beforeend",`<div class="won-look"><canvas width="240" height="220" aria-hidden="true"></canvas>
            <div><span>Новый образ</span><b>${set.name}</b><span>Уже в гардеробе</span></div>
            <strong aria-label="12 звёзд из 12"><i class="fa-solid fa-star" aria-hidden="true"></i> 12/12</strong></div>`);
        paintFitting(notice.querySelector('.won-look canvas').getContext('2d'),
            {hat:set.hat,plumage:set.plumage,glasses:LOOKS.glasses[0]},120,110,343,10);
    }
    const sync=()=>scroll.classList.toggle('more',scroll.scrollHeight-scroll.clientHeight-scroll.scrollTop>1);
    scroll.onscroll=sync;
    scroll.resizeObserver?.disconnect();
    scroll.resizeObserver=new ResizeObserver(sync);
    for(const node of [scroll,result,notice])scroll.resizeObserver.observe(node);
    const button=document.getElementById('flightScore');
    const [rounds,questions,cash,experience]=result.querySelectorAll('.amount');
    const value=button.querySelector('b');
    button.onclick=()=>{
        if (performance.now()<rwEl('winModal').__lockUntil) return;
        let sheet=document.getElementById('resultsSheet');
        if (!sheet) {
            sheet=buildFlightDetails(data,c,topic,f);
            win.append(sheet);
        }
        document.getElementById('pfLvUp')?.remove();
        sheet.hidden=false;
        win.classList.add('show-details');
        win.scrollTop=sheet.querySelector('.sheet-scroll').scrollTop=0;
        button.setAttribute('aria-expanded','true');
        sheet.querySelector('#exitSheet').focus({preventScroll:true});
    };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const start=performance.now();
    let sounded=0;
    const set=(node,text)=>{if(node.data!==text) node.data=text};
    function animate(now) {
        if (!button.isConnected || rwEl('winModal').classList.contains('hidden')) return;
        const t=Math.max(0,now-start);
        const k=1-Math.max(0,1-t/duration)**2;
        const score=Math.round(total*k);
        value.textContent=pfFmt(score);
        set(rounds.firstChild,String(Math.round(completedRounds(f)*k)));
        set(questions.firstChild,String(Math.round(f.question*k)));
        set(cash.firstChild,'+'+Math.round(coins*k));
        set(experience.firstChild,'+'+Math.round(xp*k));
        while(sounded<stars && score>=FlightScore.thresholds[sounded]){
            if(!document.hidden && !win.classList.contains('show-details') && t-impact(FlightScore.thresholds[sounded])<180)
                AudioFX.playFinishStar(sounded);
            sounded++;
        }
        if (k<1) requestAnimationFrame(animate);
    }
    animate(start);
}

function buildFlightDetails({base,earned,extra,bonus,total,stars,noLoss},c,topic,f) {
    const {thresholds,max,baseMax,bonusMax}=FlightScore;
    const city=FlightScore.city(c), fmt=pfFmt;
    const percent=total*100/max;
    // Шкала звёзд заканчивается на последнем пороге. Процент выше считается от максимума очков.
    const lastThreshold=thresholds[thresholds.length-1];
    const hint=stars===3?'Все три звезды твои!':stars===1?
        `До второй звезды ещё <strong>${fmt(thresholds[1]-total)}</strong> очков`:'Для третьей звезды';
    const condition=(met,label)=>`<span><i class="fa-solid fa-circle-${met?'check':'xmark'}"
        role="img" aria-label="${met?'Выполнено':'Не выполнено'}"></i>${label}</span>`;
    const basics=[
     ['circle-question','Знаки вопроса','За каждый из '+FLIGHT_GOAL+' собранных знаков. Прогресс сохраняется между попытками.'],
     ['bullseye','Меткость','Возьми знак при первом появлении. За пропущенный знак бонус меткости уже не получить.'],
     ['feather','Чистый полёт','Доберись до следующего знака без столкновений и потери здоровья. Касание трубы со щитом тоже считается столкновением.']
    ];
    const bonuses=[
     ['fire','Опасные трубы','Пройди трубы с огнём, водой или снегом без столкновений и потери здоровья.'],
     ['snowflake','Хладнокровие','Продержись до конца эффекта особого угощения, заморозки или опьянения без столкновений и урона.'],
     ['arrows-up-down','Реакция','Пройди суженный проём без касаний.'],
     ['heart','Выносливость','Не дай запасу сил упасть до нуля за весь тур.'],
     ['bolt','После ШАЗАМа','Чисто пройди первую пару труб после окончания ШАЗАМа.'],
     ['layer-group','Серия','Возьми все знаки тура с первого раза.'],
     ['flag-checkered','Идеальный финиш','Собери все знаки последнего тура без пропусков, столкновений и урона.']
    ];
    const row=([ico,label,help],[n,price])=>`
        <details class="stat-item${n?'':' empty'}">
            <summary><i aria-hidden="true" class="fa-solid fa-${ico}"></i><span>${label}</span>
                <small>${n} × ${price}</small><b>${fmt(n*price)}</b><i class="fa-solid fa-chevron-down" aria-hidden="true"></i>
            </summary>
            <p>${help}</p>
        </details>`;
    const group=(title,val,cap)=>`<header><h3>${title}</h3><div>${fmt(val)} <span>/ ${fmt(cap)}</span></div></header>`;
    const sheet=document.createElement('section');
    sheet.id='resultsSheet';
    sheet.setAttribute('aria-label','Разбор очков');
    sheet.innerHTML=`
        <div class="sheet-head">
            <div class="sheet-top"><h2>${topic} <span>·</span> ${c.name}</h2>
                <button type="button" class="win-x" aria-label="Закрыть разбор" id="exitSheet"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <div class="sheet-score"><b>${fmt(total)}</b><span>из ${fmt(max)} очков</span>
                <strong>${String(Math.floor(percent*10)/10).replace('.',',')}%</strong>
            </div>
            <div class="track" style="--pct:${100*Math.min(total,lastThreshold)/lastThreshold}%"><div class="fill"></div>
                ${thresholds.map((t,i)=>`<div class="mark ${i<stars?'on':''}" style="left:${100*t/lastThreshold}%">
                    <div class="marker-art" aria-hidden="true">${resultStar(i,i<stars,true)}</div><span>${fmt(t)}</span></div>`).join('')}
            </div>
            <div class="hint">${hint}</div>
            ${stars===1?'<div class="hint third-goal">Для третьей звезды</div>':''}
            <div class="star-conditions">
                ${condition(total>=thresholds[2],stars===2 && total<thresholds[2] ? 'Ещё '+fmt(thresholds[2]-total)+' очков' : fmt(thresholds[2])+' очков')}
                ${condition(noLoss,'Без потери попытки')}
            </div>
        </div>
        <div class="sheet-scroll">
            ${group('За полёт',earned,baseMax)}
            ${f.points.previous?'<div class="limit">За знаки до обновления учтены только базовые очки. Монеты и опыт показаны с момента обновления.</div>':''}
            ${basics.map((v,i)=>row(v,base[i])).join('')}
            ${group('Бонусы за мастерство',bonus,bonusMax)}
            <div class="limit">Каждый бонус — раз за тур. В зачёт идут первые 12 бонусов за тему.</div>
            ${bonuses.map((v,i)=>row(v,extra[i])).join('')}
            <details class="map-overview">
                <summary><i class="fa-solid fa-map"></i>${c.name} <b>${fmt(city.total)} <span>/ ${fmt(c.topics.length*max)}</span></b><i class="fa-solid fa-chevron-down"></i></summary>
                <p>Звёзды карты — ${city.stars} из 12. За 12 звёзд откроется новый образ совы. В общий счёт идут рекорды четырёх тем. Лучший результат в теме «${topic}» — ${fmt(f.bestScore)} очков.</p>
            </details>
        </div>
        <div class="sheet-footer"><button id="backScore" class="btn-secondary"><i class="fa-solid fa-arrow-left"></i>К результату</button></div>`;
    sheet.querySelector('#exitSheet').onclick=sheet.querySelector('#backScore').onclick=closeFlightDetails;
    const scroll=sheet.querySelector('.sheet-scroll');
    const updateFade=()=>{
        scroll.style.setProperty('--fade-top',scroll.scrollTop>1?'14px':'0px');
        scroll.style.setProperty('--fade-bottom',scroll.scrollHeight-scroll.clientHeight-scroll.scrollTop>1?'18px':'0px');
    };
    scroll.addEventListener('scroll',updateFade,{passive:true});
    const observer=new ResizeObserver(updateFade);
    observer.observe(scroll);
    for (const d of sheet.querySelectorAll('details')) observer.observe(d);
    for (const d of sheet.querySelectorAll('details')) d.addEventListener('toggle',()=>{
        if (!d.open) return;
        for (const other of sheet.querySelectorAll('details[open]')) if (other!==d) other.open=false;
        const bottom=d.offsetTop+d.offsetHeight-scroll.scrollTop-scroll.clientHeight+18;
        if (bottom>0) scroll.scrollTop+=bottom+5;
        if (d.offsetTop<scroll.scrollTop) scroll.scrollTop=d.offsetTop;
    });
    return sheet;
}
