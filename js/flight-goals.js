// Дополнительная коллекция живёт в сохранении темы, независимо от попыток.
const wizardRelics = [
    ['Палочка','wand-magic-sparkles','\ue2ca','#ffd678'],
    ['Метла','broom','\uf51a','#ff9965'],
    ['Котёл','bowl-food','\ue4c6','#83e7b6'],
    ['Шарф','gem','\uf3a5','#b89aff'],
    ['Свеча','gem','\uf3a5','#f785d1'],
    ['Ключ','key','\uf084','#ffce58'],
    ['Письмо','envelope','\uf0e0','#8cdeff']
];
let flightRelics=wizardRelics;
function relicCount(f) { return flightRelics.filter((_,i)=>f.relics & (1<<i)).length; }
function configureFlightIcons(topic) {
    const node=document.getElementById('flightTopicIcon');
    node.className='fa-solid '+topic.icon;
    const glyph=getComputedStyle(node,'::before').content.replace(/["']/g,'');
    CATEGORIES.round={name:'Тур',iconCode:glyph,faClass:topic.icon,color:flightColor(topic)};
    flightRelics=topic.id==='hp'?wizardRelics:collectionGear.sets[topic.id].map(([name,color],i)=>{
        collectionGear.sprite(topic.id,i);
        return [name,'gem','\uf3a5',color];
    });
    flightRelics.forEach(([name,icon,iconCode,color],i)=>{
        CATEGORIES['relic'+i]={name,faClass:'fa-'+icon,iconCode,color};
    });
}
function flightGoalToken() {
    // Интервал измеряется в секундах движения, чтобы скорость карты не меняла длительность темы.
    const queued = type=>items.some(it=>it.type===type && !it.collected && it.x>owl.x);
    if (collected.rounds<ROUND_GOAL && !queued('round') &&
        (collected.turnClock>=76 || collected.question===FLIGHT_GOAL && collected.turnClock>=7)) return 'round';
    if (collected.relics!==127 && relicClock>=52) {
        // Для каждого прохождения своя частота. Каждая встреча разыгрывается отдельно.
        collected.relicLuck ??= Math.random();
        const chance=(.011+.017*collected.relicLuck)*(runHelp.seeker ? 2 : 1);
        if (Math.random()<chance) {
            const pool=flightRelics.map((_,i)=>i).filter(i=>!(collected.relics & (1<<i)) && !queued('relic'+i));
            if (pool.length) return 'relic'+pool[Math.floor(Math.random()*pool.length)];
        }
    }
    if (lastSpawnedItemType!=='question' && collected.question<FLIGHT_GOAL && !queued('question') && questionClock>=9) return 'question';
    return null;
}
let questionClock=0, relicClock=0;
function collectFlightExtra(it) {
    const cat=CATEGORIES[it.type];
    AudioFX.playThemeCollect();
    if (it.type==='round') {
        collected.rounds=Math.min(ROUND_GOAL,collected.rounds+1);
        crystalOnTheme();
        it.pendingFX={target:'round',text:'Тур '+collected.rounds+'/7',color:cat.color,icon:cat.faClass};
    } else {
        const bit=1<<Number(it.type.slice(5));
        collected.relics|=bit;
        const full=collected.relics===127;
        if (full) { runHelp.seeker=false; collectionGear.award(selectedTopic()); }
        it.pendingFX={target:'relic',text:'',color:cat.color,icon:'fa-gem'};
        showFlightBanner(full?collectionGear.get(selectedTopic()).name+' · В гардеробе':cat.name+' · '+relicCount(collected)+'/7',full?'fa-gem':cat.faClass,cat.color);
    }
    updateCollectionHUD();
    StorageManager.save();
}
function syncFlightGoals() {
    if (tutorialSession) return;
    document.getElementById('roundValue').textContent=collected.rounds;
    document.getElementById('relicBadge').hidden=false;
    document.getElementById('relicValue').textContent=relicCount(collected);
}
// Одна надпись для итогов и коллекции. У каждого окна свои SVG-ссылки.
function topicLettering(name,key) {
    const title=name.toUpperCase();
    const ctx=document.createElement('canvas').getContext('2d');
    ctx.font='900 41px Onest,sans-serif';
    const w=Math.min(298,Math.round(ctx.measureText(title).width*.96)), mid=w/2+9;
    return `<svg class="topic-lettering" role="img" aria-label="${name}" viewBox="0 0 ${w+18} 66" width="${w+18}">
        <defs>
            <linearGradient id="${key}Face" x2="0%" y2="100%">
                <stop stop-color="#fff"/><stop offset=".46" stop-color="color-mix(in srgb,var(--tone) 12%,white)"/>
                <stop offset=".52" stop-color="color-mix(in srgb,var(--tone) 32%,white)"/><stop offset="1" style="stop-color:color-mix(in srgb,var(--tone) 85%,white)"/>
            </linearGradient>
            <linearGradient id="${key}Line">
                <stop stop-color="var(--tone)"/><stop offset=".45" stop-color="color-mix(in srgb,var(--tone) 48%,white)"/><stop offset="1" stop-color="var(--tone)"/>
            </linearGradient>
            <text id="${key}Words" transform="translate(${mid} 39) skewX(-7)" x="-2" text-anchor="middle" font-family="Onest,sans-serif" font-weight="900" font-size="41" letter-spacing="1" textLength="${w}" lengthAdjust="spacingAndGlyphs">${title}</text>
        </defs>
        <g stroke-linejoin="round">
            <use href="#${key}Words" stroke="#18092f" stroke-width="8" y="2"/>
            <use href="#${key}Words" fill="var(--relief)" stroke="var(--relief)" stroke-width="3" y="3"/>
            <use href="#${key}Words" fill="url(#${key}Face)" stroke="url(#${key}Face)" stroke-width="1.85"/>
        </g>
        <path transform="translate(0 4)" d="M16 58 Q${mid*.82} 44 ${w+1} 52 Q${mid} 51 24 61 Z" fill="url(#${key}Line)"/>
    </svg>`;
}

function rewardLettering() {
    const name=collectionGear.get(selectedTopic()).name;
    const words=name.toUpperCase().replace(/(^| )(С|В|И|ИЗ|НА|ДЛЯ|ОТ|ПО|ЗА|СО|К) /gu,'$1$2\u00a0').split(' ');
    const split=words.length===1 ? 0 : words.slice(1).reduce((a,_,i)=>{
        const diff=n=>Math.abs(words.slice(0,n).join(' ').length-words.slice(n).join(' ').length);
        return diff(i+1)<diff(a)?i+1:a;
    },1);
    const top=words.slice(0,split).join(' '),bottom=words.slice(split).join(' ');
    const ctx=document.createElement('canvas').getContext('2d');
    const line=(text,y,cap)=>{
        if(selectedTopic()==='transport')cap*=.91;
        ctx.font='900 '+cap+'px Onest,sans-serif';
        const width=selectedTopic()==='music'?184:text.length>=12?210:200;
        const size=Math.min(cap,width*cap/Math.max(1,ctx.measureText(text).width));
        return text?`<text x="${y>35?5:0}" y="${y}" font-size="${size}">${text}</text>`:'';
    };
    return `<svg viewBox="0 0 200 68" role="img" aria-label="${name}">
        <defs>
            <linearGradient id="rewardTone" x2="0%" y2="100%">
                <stop stop-color="white"/><stop offset=".45" stop-color="color-mix(in srgb,var(--tone) 18%,white)"/>
                <stop stop-color="var(--tone)" offset=".8"/><stop offset="1" stop-color="var(--accent)"/>
            </linearGradient>
            <g id="wizardWords" text-anchor="middle" font-family="Onest,sans-serif" font-weight="900" transform="translate(102.5 0) skewX(-9)">
                ${line(top,25,31)}${line(bottom,top?61:32,37)}
            </g>
        </defs>
        <g stroke-linejoin="round">
            <use href="#wizardWords" stroke="#1b072c" stroke-width="6" y="2"/>
            <use href="#wizardWords" fill="color-mix(in srgb,var(--tone) 45%,#120923)" stroke="color-mix(in srgb,var(--tone) 45%,#120923)" stroke-width="1.5" y="2.4"/>
            <use href="#wizardWords" fill="url(#rewardTone)" stroke="url(#rewardTone)" stroke-width=".45"/>
        </g>
    </svg>`;
}

// Пунктир и значки используют общие координаты. Верхняя дуга чуть положе у палочки.
function relicOrbit(mask) {
    const points=flightRelics.map((_,i)=>{
        const angle=i*2*Math.PI/flightRelics.length;
        return [50+38.5*Math.sin(angle),i===0 ? 11 : 48-38*Math.cos(angle)];
    });
    const diamonds=Array.from({length:12},(_,i)=>
        `<path transform="rotate(${i*30})" d="M-2.2-41 0-44.5 2.2-41 0-38Z M0-44.5V-46"/>`
    ).join('');
    return `<svg class="relic-track" viewBox="0 0 100 100" aria-hidden="true">
        <g transform="translate(50 48) scale(.939024 .926829)">
            <g class="relic-ring">
                <circle r="41"/>
                <circle r="39" pathLength="144" stroke-dasharray=".16 .84" stroke-width="1.25"/>
                ${diamonds}
            </g>
        </g>
    </svg>`+flightRelics.map(([name],i)=>{
        const [x,y]=points[i];
        return `<div style="--x:${x}%;--y:${y}%" class="piece ${mask&(1<<i)?'found':''}"><canvas width="192" height="192"></canvas><span>${name}</span></div>`;
    }).join('');
}
const goalMotion=matchMedia('(prefers-reduced-motion: reduce)');
// Несобранные медальоны рисуются один раз. Дождёмся их SVG даже при мгновенной смене карты.
function whenRelicsReady(node,paint){
    const topic=selectedTopic();
    const sprites=flightRelics.map((_,i)=>relicImage(i));
    const reward=collectionGear.get(topic).sprite;
    if(reward)sprites.push(reward);
    const loading=sprites.filter(im=>im instanceof Image && !im.naturalWidth);
    if(!loading.length)return paint();
    Promise.allSettled(loading.map(im=>im.decode())).then(()=>{
        if(node.isConnected && selectedTopic()===topic)paint();
    });
}
function animateCollection(body) {
    const pieces=[...body.querySelectorAll('.piece canvas')].map(el=>el.getContext('2d'));
    const hat=body.querySelector('.hat-reward canvas').getContext('2d');
    let last=-Infinity;
    function paint(now) {
        if (!body.isConnected || !goalsDialog.open) return;
        if (!goalMotion.matches) requestAnimationFrame(paint);
        if (now-last<50 && !goalMotion.matches) return;
        const t=goalMotion.matches ? 0 : now/1000;
        pieces.forEach((g,i)=>{
            const found=g.canvas.parentElement.classList.contains('found');
            if (!found && last!==-Infinity) return;
            g.setTransform(2.5,0,0,2.5,0,0);
            g.clearRect(0,0,77,77);
            paintToken(g,{x:38.4,y:38.4,radius:26,scale:1,type:'relic'+i,floatOffset:0,preview:true,phase:found?t+i*.65:.18});
        });
        paintRewardIcon(hat.canvas,collectionGear.get(selectedTopic()),t);
        last=now;
    }
    whenRelicsReady(body,()=>paint(performance.now()));
}
const goalsDialog=document.getElementById('goalsDialog');
function windowEmblem(icon) {
    return `<div class="city-compass" aria-hidden="true">
            <i class="fa-solid ${icon}"></i>
            <span style="left:2%;top:33%;--s:8px;--d:0s">✦</span>
            <span style="left:100%;top:60%;--s:7px;--d:.9s">✦</span>
            <span style="left:83%;top:10%;--s:6px;--d:1.7s">✦</span>
        </div>`;
}
function flightPrizeText(id) {
    const f=route.flights[id];
    if(f.wins && flightComplete(f)){
        if(!qzBankReady)return 'Тема открыта в&nbsp;«Вопросах дня»';
        const n=qzCollectionData().topics.get(id)?.added;
        return n ? 'За финиш добавлено '+n+'&nbsp;'+ruPlural(n,['вопрос','вопроса','вопросов']) : 'Все вопросы по&nbsp;этой теме открыты';
    }
    const n=qzBankReady ? qzCollectionData().topics.get(id)?.next : QUIZ_REWARD;
    if (n===0) return 'Все вопросы по&nbsp;этой теме открыты';
    if (!n) return 'После финиша откроются вопросы по&nbsp;этой теме';
    const word=ruPlural(n,['вопрос','вопроса','вопросов']);
    return `<small>После финиша ${n===1?'откроется':'откроются'}</small><strong>${n}&nbsp;${word} по&nbsp;этой теме</strong>`;
}
// Приводим яркость пустых медальонов к оттенку темы, сохраняя светотень и прозрачность.
function relicTint(id,topic) {
    const rows=flightColor(topic).slice(1).match(/../g).map(hex=>{
        const scale=.43+.42*parseInt(hex,16)/255;
        return [scale*.213,scale*.715,scale*.072,0,0].join(' ');
    });
    return `<svg width="0" height="0" style="position:absolute" aria-hidden="true">
        <defs><filter id="${id}" color-interpolation-filters="sRGB">
            <feColorMatrix type="matrix" values="${rows.join(' ')} 0 0 0 1 0"/>
        </filter></defs>
    </svg>`;
}
function flightCollection(f) {
    return `<section><h3>Коллекция <b><i class="fa-solid fa-gem" aria-hidden="true"></i>${relicCount(f)}/7</b></h3>
        <div class="relic-grid">${relicOrbit(f.relics)}
        <div class="hat-reward"><canvas width="320" height="256"></canvas>${rewardLettering()}</div></div></section>`;
}
// Силуэты для витрины рисуются один раз на карту. Луна и звёзды вынесены
// из миниатюры, чтобы не обрезать их градиентом у названий артефактов.
const albumViews=new Map();
function albumView(index) {
    if(albumViews.has(index))return albumViews.get(index);
    const image=cityPicture(index,'album');
    const [focus,top,h]=cityFrames[index],w=h*2.2;
    const left=Math.max(0,Math.min(image.width-w,focus-w*.64));
    const c=document.createElement('canvas'),g=c.getContext('2d');
    c.width=704;c.height=640;
    g.imageSmoothingQuality='high';
    if(index)g.filter='brightness(1.24)';
    g.drawImage(image,left,top,w,h,0,320,704,320);
    g.filter='none';
    cityPictures.delete(index+':album:false');

    // Верхнюю часть кадра растушёвываем в длинное небо. Нижняя затухает до текста.
    const fade=g.createLinearGradient(0,320,0,640);
    for(const [y,a] of [[0,0],[.12,.12],[.28,.65],[.42,1],[.55,1],[.68,.22],[.79,0]])
        fade.addColorStop(y,'rgba(255,255,255,'+a+')');
    g.globalCompositeOperation='destination-in';
    g.fillStyle=fade;g.fillRect(0,0,c.width,c.height);
    g.globalCompositeOperation='destination-over';
    const sky=g.createLinearGradient(0,0,0,510);
    for(const [y,a] of [[0,0],[.3,.018],[.55,.064],[.76,.14],[.9,.18],[1,0]])
        sky.addColorStop(y,'rgba(255,255,255,'+a+')');
    g.fillStyle=sky;g.fillRect(0,0,c.width,c.height);

    g.globalCompositeOperation='source-over';
    const random=cityRng(658+index*121);
    for(let i=0;i<148;i++){
        const x=random()*704,y=random()*456;
        const alpha=Math.min(1,y/140,(456-y)/60)*(.18+.65*random());
        g.fillStyle='rgba(255,255,255,'+alpha+')';
        g.beginPath();g.arc(x,y,.58+random()*1.25,0,Math.PI*2);g.fill();
    }
    const url=c.toDataURL();
    albumViews.set(index,url);
    return url;
}

// Рамка закреплена на окне, пейзаж прокручивается вместе с подсказкой.
function collectionFrame() {
    const random=cityRng(819+route.current);
    const stars=Array.from({length:104},()=>{
        const x=14+random()*332,y=12+random()*335;
        return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(.35+random()*.55).toFixed(2)}" opacity="${((.24+.52*random())*Math.min(1,(347-y)/95)).toFixed(2)}"/>`;
    }).join('');
    const corners=[1,-1].flatMap(x=>[1,-1].map(y=>`
        <g transform="translate(${x<0?360:0} ${y<0?612:0}) scale(${x} ${y})">
            <path fill="none" stroke="url(#rimGold)" d="M7 108V37Q7 7 37 7H109${y>0?'M12 46V41Q12 30 20 24Q30 12 41 12H46':''}"/>
            <path fill="url(#rimGold)" d="M7 126L5.5 98 7 88 8.5 98ZM126 7L98 5.5 88 7 98 8.5Z"/>
            <g transform="translate(${y>0?'18 18':'14 13'}) rotate(-45) scale(${y>0?1:.91})">
                <path d="M0 -10L6 0 0 10 -6 0Z" fill="var(--tone)" stroke="url(#rimGold)" stroke-width="1.5"/>
                <path fill="#fff" opacity=".8" d="M0 -9L-5 0 0 -2Z"/><path fill="#190c49" opacity=".52" d="M0 -2L5 0 0 8Z"/>
                <path class="rim-spark" fill="#ffffec" style="animation-delay:${x+y*2-3}s" d="M-3 -10L-2 -5 2 -4 -2 -3 -3 2 -4 -3 -8 -4 -4 -5Z"/>
            </g>
        </g>`)).join('');
    return `<svg class="album-stars" viewBox="0 0 360 612" preserveAspectRatio="none" aria-hidden="true" fill="var(--tone)">${stars}</svg>
    <svg class="collection-frame" viewBox="0 0 360 612" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="rimGold" x2="1" y2=".27">
            <stop stop-color="#fff3c6"/><stop offset=".19" stop-color="#c88e46"/><stop offset=".42" stop-color="#ffebae"/>
            <stop offset=".8" stop-color="#92634d"/><stop offset="1" stop-color="#ffe4a4"/>
        </linearGradient></defs>
        <rect x="7" y="7" rx="18" width="346" height="598" stroke="url(#rimGold)" opacity=".53" fill="none" stroke-width=".8"/>
        ${corners}
        <g id="rimJewel"><path d="M119 7Q158 6 169 10L180 18 191 10Q202 6 241 7" stroke="url(#rimGold)" fill="none"/>
        <path d="M171 8L180 3 189 8 180 15Z" fill="var(--tone)" stroke="url(#rimGold)"/>
        <path d="M172 8L180 4 178 8Z" fill="white"/><path d="M178 8L188 8 180 14Z" fill="#28193b" opacity=".54"/></g>
        <use href="#rimJewel" transform="translate(0 612) scale(1 -1)"/>
    </svg>`;
}

function showFlightGoals(first=false,collectionOnly=false) {
    if (tutorialSession || goalsDialog.open) return;
    if (gameActive && !flightHeld) holdFlight(true);
    const f=topicFlight(), topic=qzTheme(selectedTopic());
    const amount=relicCount(f);
    if (amount===7) collectionGear.award(topic.id);
    goalsDialog.dataset.topic=topic.id;
    goalsDialog.style.setProperty('--tone',flightColor(topic));
    goalsDialog.classList.add('album');
    goalsDialog.classList.toggle('briefing',!collectionOnly);
    goalsDialog.innerHTML=`
        ${collectionFrame()}
        ${relicTint("goalTint",topic)}
        <div class="flight-goals-scroll">
        ${collectionOnly?'':'<div class="goals-kicker">ЦЕЛЬ ПОЛЁТА</div>'}
        <h2 id="goalsTitle" class="collection-title">${topicLettering(topic.name,'album')}</h2>
        ${collectionOnly?'':`
        <div class="goals-pair">
            <div><i class="fa-solid ${topic.icon}"></i><b>${f.rounds}<span>/7</span></b>Туры</div>
            <div><i class="fa-solid fa-circle-question"></i><b>${f.question}<span>/70</span></b>Вопросы</div>
        </div>
        `}
        ${flightCollection(f)}
        <div class="relic-note">${collectionOnly
            ? (amount===7?'Награда уже в&nbsp;гардеробе':'Сыграй ещё раз, чтобы найти '+(amount===6?'последний артефакт':'остальные артефакты'))
            : ''}</div>
        </div>
        ${collectionOnly?'':`<div class="goals-prize"><span>${flightPrizeText(topic.id)}</span></div>`}
        <button class="btn-bubo" type="button">${collectionOnly?'К ИТОГАМ':'ПОНЯТНО'}</button>`;
    goalsDialog.querySelector('.btn-bubo').onclick=()=>goalsDialog.close();
    const note=goalsDialog.querySelector('.relic-note');
    note.dataset.scene=CITIES[route.current].park?'park':CITIES[route.current].scene||'';
    note.style.setProperty('--view',`url("${albumView(route.current)}")`);
    goalsDialog.showModal();
    const body=goalsDialog.querySelector('.flight-goals-scroll');
    const syncFade=()=>{
        body.classList.toggle('more',body.scrollHeight-body.scrollTop-body.clientHeight>1);
        body.classList.toggle('scrolled',body.scrollTop>1);
    };
    body.onscroll=syncFade;
    const resize=new ResizeObserver(syncFade);
    resize.observe(body);
    syncFade();
    goalsDialog.addEventListener('close',()=>resize.disconnect(),{once:true});
    if (!collectionOnly && !qzBankReady) qzLoadBank().then(()=>{
        if (body.isConnected && goalsDialog.open) {
            goalsDialog.querySelector('.goals-prize span').innerHTML=flightPrizeText(topic.id);
            syncFade();
        }
    }).catch(()=>{});
    animateCollection(body);
    if (first) { f.goalsSeen=true; StorageManager.save(); }
}
goalsDialog.addEventListener('pointerdown',e=>e.stopPropagation());
goalsDialog.addEventListener('keydown',e=>e.stopPropagation());
document.getElementById('goalInfo').onclick=()=>showFlightGoals();

// Значки коллекции в координатах 48×48. Рисуем один раз, в полёте двигается только свет.
const relicArt=new Map();
function relicImage(index) {
    if(selectedTopic()!=='hp')return collectionGear.sprite(selectedTopic(),index);
    if (relicArt.has(index)) return relicArt.get(index);
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=192;
    const g=canvas.getContext('2d');
    g.scale(4,4);
    g.lineJoin=g.lineCap='round';
    const ink='#25113d', gold='#ffc147', light='#fff5ad', shine='#fffef1';
    function path(d,fill,edge=ink,w=1.6){
        const p=new Path2D(d);
        if(fill){g.fillStyle=fill;g.fill(p)}
        if(edge){g.lineWidth=w;g.strokeStyle=edge;g.stroke(p)}
    }
    const line=(d,col=shine,w=1.6)=>path(d,null,col,w);
    const star=(x,y,r,c=light)=>{g.save();g.translate(x,y);g.scale(r,r);path('M0 -1 L.3 -.25 1 0 .28 .28 0 1 -.28 .28 -1 0 -.3 -.25Z',c,null);g.restore()};
    function grad(a,b){const v=g.createLinearGradient(10,10,35,38);v.addColorStop(0,a);v.addColorStop(1,b);return v}
    if(index===0){
        // Резная рукоять, тонкое светлое остриё и вспышка на кончике.
        g.save();g.translate(23,25);g.rotate(-.8);
        path('M-10 -2.9 Q-2 -2 17 -1 L17 1 Q2 1.4 -10 3Z','#ffc783','#512147',1.2);
        line('M-7 -1.2L17 -.4','#fff9da',1.35);
        path('M-23 -3 Q-18 -5 -12 -3 L-7 -4 Q-4 0 -7 4 L-12 3 Q-18 5 -23 3Z',grad('#bd67ff','#44329b'));
        path('M-25 0Q-24 -6 -21 -4 Q-18 0 -21 4 Q-24 6 -25 0Z',gold);
        line('M-17 -2.8 Q-14 -1 -14 2.8 M-13 -2.5 Q-11 -.5 -10 2.6','#efd7ff',1.7);
        line('M-8 -3.4V3.4M-5 -2.3V2.3',gold,2.4);
        g.restore();
        g.save();g.shadowColor='#ffad25';g.shadowBlur=22;
        star(35,12.5,12,'#ffc347');star(35,12.5,8,shine);g.restore();
        star(22,9,4,'#ffe990');star(37,26,4,'#f8cbff');star(13,20,2.5,shine);
    }else if(index===1){
        path('M16 28L35 6 Q40 3 41 9L21 31Z','#bb6439');
        line('M20 25L38 7','#ffcf80',2);
        path('M23 23Q12 19 5 31L10 30 4 38 12 37 9 42Q28 39 26 26Z',grad('#fff881','#e57716'));
        line('M9 29Q15 24 20 25M9 35L19 28M15 39L22 31','#ffed90');
        path('M16 23L21 19 29 27 24 32Z','#ae69fa');
        line('M17 23L24 30M21 20L28 27',gold,2);
        star(12,13,4);star(34,34,3);
    }else if(index===2){
        line('M12 18C-2 17 2 31 10 29M36 18C46 16 48 30 37 29','#ffd063',3);
        path('M11 18Q2 30 12 37L10 41 16 42 19 38H29L32 42 38 41 36 37Q46 28 37 18Z',grad('#8982dd','#362576'));
        path('M7 15Q24 9 41 15V20Q24 24 7 20Z',gold);
        path('M9 16Q24 10 39 16Q30 19 27 17V25Q24 30 22 24V18Z','#5effbc',null);
        line('M12 24Q10 30 15 33','#c6bdff',2.4);star(26,31,5);
        for(const [x,y,r] of [[15,10,3],[24,5,3],[31,10,2]]){g.beginPath();g.arc(x,y,r,0,7);g.fillStyle='#73ffd1';g.fill();line('M'+x+' '+(y-1)+'h.5')}
    }else if(index===3){
        path('M10 15L21 12L27 38L16 41Z',grad('#ac8aff','#5320a8'));
        line('M15 24L22 22M17 33L24 31M18 41L19 44M22 40L23 43M26 39L27 42',gold,2.4);
        path('M24 13H36V42H24Z',grad('#ce8bff','#6828c2'));
        line('M25 29H35M25 37H35M26 43V45M30 43V45M34 43V45',gold,2.3);
        path('M6 9Q22 2 40 9V20Q25 28 6 20Z',grad('#e6adff','#6823a9'));
        line('M14 9V21M23 7V22M32 8V21',gold,3);star(38,11,5,shine);
    }else if(index===4){
        path('M17 16Q12 11 24 2Q24 7 30 10Q35 18 24 21Z',grad('#fff278','#f55322'));
        star(23,14,4,shine);
        path('M15 19H33V39H15Z',grad('#fff9ec','#fa61ba'));
        path('M15 19Q24 16 33 19V26Q31 30 28 25V23Q24 21 24 29Q21 34 19 29V24H15Z',shine,ink,1.2);
        path('M7 36H41L36 42H12Z',gold);star(39,14,4);
    }else if(index===5){
        // Крылья с переливом от белого к голубому.
        g.save();g.translate(24,22);g.rotate(.39);
        for(const dir of [-1,1]){
            g.save();g.scale(dir,1);
            const wing=g.createLinearGradient(4,-14,9,5);
            wing.addColorStop(0,'#fbffff');wing.addColorStop(.55,'#73deff');wing.addColorStop(1,'#5867ff');
            path('M2 -1 C6 -14 15 -18 22 -17 C23 -10 18 -5 12 -3 Q18 -4 20 -1 Q14 6 3 3Z',wing,'#4562c2',1);
            line('M3 1 Q11 -8 19 -14 M6 1 L16 -1 M11 -7 L12 -11','#ebffff',1.14);
            g.restore();
        }
        const steel=g.createLinearGradient(-4,0,4,0);
        steel.addColorStop(0,'#86aad6');steel.addColorStop(.48,'#ffffff');steel.addColorStop(1,'#9badd9');
        path('M-2 -6 H2 V12 H9 V16 H6 V19 H9 V22 H-2Z',steel,ink,1.3);
        line('M-3.5 4H3.5 M-3 7H3','#ffe093',2.2);
        path('M-6 -15 Q0 -23 6 -15 Q14 -12 7 -5 Q0 3 -7 -5 Q-14 -12 -6 -15Z',steel);
        path('M-4 -13 Q0 -17 4 -13 Q9 -10 4 -7 Q0 -3 -4 -7 Q-9 -10 -4 -13Z','#29204d',null);
        star(0,-10,4,'#75eeff');
        g.restore();
    }else{
        path('M4 13L40 9 44 35 8 39Z','#ffdc99');
        path('M8 39L23 22 44 35Z','#ffefa9','#b9704a',1);
        path('M4 13L25 28 40 9Z','#fff5d5','#b9704a',1.3);
        line('M7 14L39 10',shine);
        path('M24 18Q33 17 32 26Q30 34 22 31Q13 25 24 18Z','#cc2356','#8c2547');
        star(25,25,5,light);star(15,9,4);
    }
    relicArt.set(index,canvas);
    return canvas;
}
// Радиус видимого контура не больше 20.3 при радиусе ободка 26.
// Проверяем один раз для каждого SVG. Пустые углы картинки не влияют на масштаб.
const relicSizes=new WeakMap();
function relicSize(sprite) {
    if(relicSizes.has(sprite))return relicSizes.get(sprite);
    const c=document.createElement('canvas');
    c.width=c.height=128;
    const g=c.getContext('2d',{willReadFrequently:true});
    g.drawImage(sprite,0,0,128,128);
    const data=g.getImageData(0,0,128,128).data;
    let radius2=0;
    for(let n=0;n<128*128;n++){
        if(data[n*4+3]<36)continue;
        const x=n%128-63.5,y=(n>>7)-63.5;
        radius2=Math.max(radius2,x*x+y*y);
    }
    const size=Math.min(40,20.3*128/Math.sqrt(radius2));
    relicSizes.set(sprite,size);
    return size;
}

function drawRelicToken(g,i,r,time) {
    g.save();
    const col=flightRelics[i][3];
    g.scale(r/26,r/26);
    g.shadowBlur=0;
    const sprite=relicImage(i);
    if(sprite.width){
        const size=selectedTopic()==='hp'?(i===5?36:40):relicSize(sprite);
        g.drawImage(sprite,-size/2,-size/2,size,size);
    }
    g.rotate(time*.95);
    g.strokeStyle='#ffce62';g.lineWidth=1.6;
    g.beginPath();g.arc(0,0,26,0,Math.PI*2);g.stroke();
    for(let n=0;n<2;n++){
        g.rotate(Math.PI);
        g.beginPath();g.arc(0,0,29,-1.15,.85);
        g.strokeStyle=col;g.lineWidth=1.1;g.stroke();
        g.save();g.translate(28,0);
        const s=1+.14*Math.sin(time*4);
        g.scale(s,s);g.shadowColor='#ffd061';g.shadowBlur=8;
        g.fillStyle='#fff7c0';g.beginPath();g.moveTo(-5,0);g.lineTo(0,-3);g.lineTo(5,0);g.lineTo(0,3);g.fill();g.restore();
    }
    g.restore();
}
