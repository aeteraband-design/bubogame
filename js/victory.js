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

function showCityResult() {
    const win=document.getElementById('winWindow'), result=document.getElementById('cityResult');
    const i=route.current, c=CITIES[i], f=topicFlight(), topic=qzTheme(selectedTopic()).name;
    const data=FlightScore.result(f), {total,stars}=data;
    const {coins,xp}=f.points;
    const delay=t=>Math.round(160+960*t/total);
    win.classList.remove('returned','show-details');
    win.scrollTop=0;
    win.querySelector('#resultsSheet')?.remove();
    win.querySelector('.win-gains')?.remove();
    result.style.setProperty('--city',c.color);
    result.innerHTML=`
        <div class="vic-kicker">КАРТА ${i+1} ИЗ ${CITIES.length} · ${c.name.toUpperCase()}</div>
        <div class="win-title">${topic}</div>
        <div class="flight-stars" role="img" aria-label="${stars} из 3 звёзд">
            ${FlightScore.thresholds.map((t,j)=>`
                <div class="flight-star" style="--delay:${delay(t)}ms" aria-hidden="true">
                    <div class="star-wrap">
                        <i class="fa-solid fa-star"></i>
                        ${j<stars?'<i class="fa-solid fa-star shine"></i><span class="glint">✦</span><span class="glint last">✦</span>':''}
                    </div>
                </div>`).join('')}
        </div>
        <button id="flightScore" aria-expanded="false" aria-controls="resultsSheet" title="Как начислены очки" aria-label="${pfFmt(total)} очков. Посмотреть расчёт">
            <b>${pfFmt(total)}</b><span>очков</span><i class="fa-solid fa-circle-info"></i>
        </button>`;
    result.insertAdjacentHTML('afterend',`
        <div class="win-gains">
            <div class="earn" style="--ink:#ffd25d;--shine:#ffb42655">
                <div class="amount"><i class="fa-solid fa-coins"></i><span>+${coins}</span></div><div class="kind">Монеты</div>
            </div>
            <div class="divider"></div>
            <div class="earn" style="--ink:#c79aff;--shine:#aa65ff66">
                <div class="amount"><i class="fa-solid fa-graduation-cap"></i><span>+${xp}</span></div><div class="kind">Опыт</div>
            </div>
        </div>`);
    const notice=win.querySelector('.win-text');
    if (f.newOutfit) {
        const set=MAP_LOOKS.find(entry=>entry.city===c);
        notice.innerHTML=`<div class="won-look"><canvas width="240" height="220" aria-hidden="true"></canvas>
            <div><span>Новый образ</span><b>${set.name}</b><span>Уже в гардеробе</span></div>
            <strong aria-label="12 звёзд из 12"><i class="fa-solid fa-star" aria-hidden="true"></i> 12/12</strong></div>`;
        paintFitting(notice.querySelector('canvas').getContext('2d'),
            {hat:set.hat,plumage:set.plumage,glasses:LOOKS.glasses[0]},120,110,343,10);
    } else notice.innerHTML='Тема '+(f.wins>1?'доступна':'открыта')+' в <b>«Вопросах дня»</b>';
    notice.insertAdjacentHTML('beforeend',`<div>7/7 туров · 70/70 вопросов${selectedTopic()==='hp'?' · Коллекция '+relicCount(f)+'/7':''}</div><div>До 20 новых вопросов за финиш</div>`);
    const button=document.getElementById('flightScore');
    const [cash,experience]=win.querySelectorAll('.amount span');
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
    function animate(now) {
        if (!button.isConnected || rwEl('winModal').classList.contains('hidden')) return;
        const t=now-start;
        const k=Math.max(0,Math.min(1,(t-160)/960));
        const gain=1-Math.pow(1-Math.max(0,Math.min(1,(t-1490)/475)),3);
        value.textContent=pfFmt(Math.round(total*k/5)*5);
        cash.textContent='+'+Math.round(coins*gain);
        experience.textContent='+'+Math.round(xp*gain);
        if (gain<1) requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);
}

function buildFlightDetails({base,earned,extra,bonus,total,stars,noLoss},c,topic,f) {
    const {thresholds,max,baseMax,bonusMax}=FlightScore;
    const city=FlightScore.city(c), fmt=pfFmt;
    const percent=total*100/max;
    const hint=stars===3?'Все три звезды твои!':stars===1?
        `До второй звезды ещё <strong>${fmt(thresholds[1]-total)}</strong> очков`:'Для третьей звезды';
    const condition=(met,label)=>`<span><i class="fa-solid fa-circle-${met?'check':'xmark'}"
        role="img" aria-label="${met?'Выполнено':'Не выполнено'}"></i>${label}</span>`;
    const basics=[
     ['circle-question','Знаки вопроса','За каждый из 70 собранных знаков. Прогресс сохраняется между попытками.'],
     ['bullseye','Меткость','Возьми знак при первом появлении. За пропущенный знак бонус меткости уже не получить.'],
     ['feather','Чистый полёт','Доберись до следующего знака без столкновений и потери здоровья. Касание трубы со щитом тоже считается столкновением.']
    ];
    const bonuses=[
     ['fire','Опасные трубы','Пройди трубы с огнём, водой или снегом без столкновений и потери здоровья.'],
     ['snowflake','Хладнокровие','Продержись до конца эффекта особого угощения, заморозки или опьянения без столкновений и урона.'],
     ['arrows-up-down','Реакция','Пройди суженный проём без касаний.'],
     ['heart','Выносливость','Не дай запасу сил упасть до нуля за весь этап.'],
     ['bolt','После ШАЗАМа','Чисто пройди первую пару труб после окончания ШАЗАМа.'],
     ['layer-group','Серия','Возьми все десять знаков этапа с первого раза.'],
     ['flag-checkered','Идеальный финиш','Собери последние десять знаков без пропусков, столкновений и урона.']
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
            <div class="track" style="--pct:${percent}%"><div class="fill"></div>
                ${thresholds.map((t,i)=>`<div class="mark ${i<stars?'on':''}" style="left:${100*t/max}%">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 15.4 8.5 22.5 9.6 17.4 14.7 18.5 22 12 18.5 5.5 22 6.6 14.7 1.5 9.6 8.6 8.5Z"/></svg><span>${fmt(t)}</span></div>`).join('')}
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
            <div class="limit">Каждый бонус — раз за этап из 10 знаков. В зачёт идут первые 12 бонусов за тему.</div>
            ${bonuses.map((v,i)=>row(v,extra[i])).join('')}
            <details class="map-overview">
                <summary><i class="fa-solid fa-map"></i>${c.name} <b>${fmt(city.total)} <span>/ ${fmt(c.topics.length*max)}</span></b><i class="fa-solid fa-chevron-down"></i></summary>
                <p>Звёзды карты — ${city.stars} из 12. В общий счёт идут рекорды четырёх тем. Лучший результат в теме «${topic}» — ${fmt(f.bestScore)} очков.</p>
            </details>
        </div>
        <div class="sheet-footer"><button id="backScore"><i class="fa-solid fa-arrow-left"></i>К результату</button></div>`;
    sheet.querySelector('#exitSheet').onclick=sheet.querySelector('#backScore').onclick=closeFlightDetails;
    const scroll=sheet.querySelector('.sheet-scroll');
    for (const d of sheet.querySelectorAll('details')) d.addEventListener('toggle',()=>{
        if (!d.open) return;
        for (const other of sheet.querySelectorAll('details[open]')) if (other!==d) other.open=false;
        const bottom=d.offsetTop+d.offsetHeight-scroll.scrollTop-scroll.clientHeight;
        if (bottom>0) scroll.scrollTop+=bottom+5;
        if (d.offsetTop<scroll.scrollTop) scroll.scrollTop=d.offsetTop;
    });
    return sheet;
}
