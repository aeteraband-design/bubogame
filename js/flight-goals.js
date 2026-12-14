// Дополнительная коллекция живёт в сохранении темы, независимо от попыток.
const flightRelics = [
    ['Палочка','wand-magic-sparkles','\ue2ca','#ffd678'],
    ['Метла','broom','\uf51a','#ff9965'],
    ['Котёл','bowl-food','\ue4c6','#83e7b6'],
    ['Книга','book-open','\uf518','#b89aff'],
    ['Зелье','flask','\uf0c3','#f785d1'],
    ['Ключ','key','\uf084','#ffce58'],
    ['Письмо','envelope','\uf0e0','#8cdeff']
];
function relicCount(f) { return flightRelics.filter((_,i)=>f.relics & (1<<i)).length; }
function configureFlightIcons(topic) {
    const node=document.getElementById('flightTopicIcon');
    node.className='fa-solid '+topic.icon;
    const glyph=getComputedStyle(node,'::before').content.replace(/["']/g,'');
    CATEGORIES.round={name:'Тур',iconCode:glyph,faClass:topic.icon,color:flightColor(topic)};
    flightRelics.forEach(([name,icon,iconCode,color],i)=>{
        CATEGORIES['relic'+i]={name,faClass:'fa-'+icon,iconCode,color};
    });
}
function flightGoalToken() {
    // Интервал измеряется в секундах движения, чтобы скорость карты не меняла длительность темы.
    const queued = type=>items.some(it=>it.type===type && !it.collected && it.x>owl.x);
    if (collected.rounds<ROUND_GOAL && !queued('round') &&
        (collected.turnClock>=76 || collected.question===FLIGHT_GOAL && collected.turnClock>=7)) return 'round';
    if (selectedTopic()==='hp' && collected.relics!==127 && relicClock>=52 && Math.random()<(runHelp.seeker ? .09 : .045)) {
        const pool=flightRelics.map((_,i)=>i).filter(i=>!(collected.relics & (1<<i)) && !queued('relic'+i));
        if (pool.length) return 'relic'+pool[Math.floor(Math.random()*pool.length)];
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
        if (full) { runHelp.seeker=false; grantWizardHat(); }
        it.pendingFX={target:'relic',text:'',color:cat.color,icon:'fa-gem'};
        showFlightBanner(full?'Волшебная шляпа в гардеробе':cat.name+' · '+relicCount(collected)+'/7',full?'fa-hat-wizard':cat.faClass,cat.color);
    }
    updateCollectionHUD();
    StorageManager.save();
}
function grantWizardHat() {
    const p=pfGet();
    if (p && receiveClothes(p,['wizard'])) { pfStore(PF_KEY,p); pfPlateSync(); }
}
function syncFlightGoals() {
    if (tutorialSession) return;
    const hp=selectedTopic()==='hp';
    document.getElementById('roundValue').textContent=collected.rounds;
    document.getElementById('relicBadge').hidden=!hp;
    document.getElementById('relicValue').textContent=relicCount(collected);
}
function wizardLettering() {
    return `<svg viewBox="0 0 200 68" role="img" aria-label="Волшебная шляпа">
        <defs>
            <linearGradient id="wizardGold" x2="0%" y2="100%">
                <stop stop-color="#fffdec"/><stop offset=".42" stop-color="#fff1b1"/>
                <stop offset=".72" stop-color="#ffbf48"/><stop offset="1" stop-color="#ffe599"/>
            </linearGradient>
            <g id="wizardWords" text-anchor="middle" font-family="Onest,sans-serif" font-weight="900" transform="translate(102.5 0) skewX(-9)">
                <text textLength="184" lengthAdjust="spacingAndGlyphs" y="25" font-size="31">ВОЛШЕБНАЯ</text>
                <text x="5" textLength="130" lengthAdjust="spacingAndGlyphs" y="61" font-size="37">ШЛЯПА</text>
            </g>
        </defs>
        <g stroke-linejoin="round">
            <use href="#wizardWords" stroke="#1b072c" stroke-width="6" y="2"/>
            <use href="#wizardWords" fill="#6835ac" stroke="#6835ac" stroke-width="1.5" y="2.4"/>
            <use href="#wizardWords" fill="url(#wizardGold)" stroke="url(#wizardGold)" stroke-width=".45"/>
        </g>
    </svg>`;
}

// Пунктир и значки используют общие координаты. Верхняя дуга чуть положе у палочки.
function relicOrbit(mask) {
    const points=flightRelics.map((_,i)=>{
        const angle=i*2*Math.PI/flightRelics.length;
        return [50+41*Math.sin(angle),i===0 ? 11 : 48-38*Math.cos(angle)];
    });
    const [top,right,,,,,left]=points;
    return `<svg class="relic-track" viewBox="0 0 100 100" aria-hidden="true">
        <path d="M${top} C65 11 74 15 ${right} A41 38 0 1 1 ${left} C26 15 35 11 ${top}Z"/>
    </svg>`+flightRelics.map(([name],i)=>{
        const [x,y]=points[i];
        return `<div style="--x:${x}%;--y:${y}%" class="piece ${mask&(1<<i)?'found':''}"><canvas width="192" height="192"></canvas><span>${name}</span></div>`;
    }).join('');
}
const goalMotion=matchMedia('(prefers-reduced-motion: reduce)');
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
        hat.resetTransform();
        hat.clearRect(0,0,320,256);
        hat.translate(160,128);
        hat.scale(8.2,8.2);
        hat.translate(1.5,17);
        drawOwlHat(hat,'wizard',true,null,t);
        last=now;
    }
    paint(performance.now());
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
    const n=qzBankReady ? qzCollectionData().topics.get(id)?.next : QUIZ_REWARD;
    if (n===0) return 'Все вопросы по&nbsp;этой теме открыты';
    if (!n) return 'После финиша откроются вопросы по&nbsp;этой теме';
    const word=ruPlural(n,['вопрос','вопроса','вопросов']);
    return `После финиша ${n===1?'откроется':'откроются'} ${n}&nbsp;${word} по&nbsp;этой теме`;
}
function showFlightGoals(first=false) {
    if (tutorialSession || goalsDialog.open) return;
    if (gameActive && !flightHeld) holdFlight(true);
    const f=topicFlight(), topic=qzTheme(selectedTopic()), hp=topic.id==='hp';
    const amount=relicCount(f);
    if (hp && amount===7) grantWizardHat();
    goalsDialog.dataset.topic=topic.id;
    goalsDialog.style.setProperty('--tone',flightColor(topic));
    goalsDialog.innerHTML=`
        <div class="flight-goals-scroll">
        <button type="button" class="goals-close" aria-label="Закрыть"><i class="fa-solid fa-xmark"></i></button>
        ${windowEmblem('fa-bullseye')}<div class="goals-kicker">ЦЕЛЬ ПОЛЁТА</div>
        <h2 id="goalsTitle">${topic.name}</h2>
        <div class="goals-pair">
            <div><i class="fa-solid ${topic.icon}"></i><b>${f.rounds}<span>/7</span></b>Туры</div>
            <div><i class="fa-solid fa-circle-question"></i><b>${f.question}<span>/70</span></b>Вопросы</div>
        </div>
        <div class="goals-prize"><i class="fa-solid fa-comments"></i> <span>${flightPrizeText(topic.id)}</span></div>
        ${hp?`<section><h3>Коллекция <b><i class="fa-solid fa-gem" aria-hidden="true"></i>${amount}/7</b></h3>
        <div class="relic-grid">${relicOrbit(f.relics)}
        <div class="hat-reward"><canvas width="320" height="256"></canvas>${wizardLettering()}</div></div></section>`:''}
        </div><button class="btn-bubo" type="button">ПОНЯТНО</button>`;
    goalsDialog.querySelectorAll('button').forEach(button=>button.onclick=()=>goalsDialog.close());
    goalsDialog.showModal();
    const body=goalsDialog.querySelector('.flight-goals-scroll');
    const syncFade=()=>body.classList.toggle('more',body.scrollHeight-body.scrollTop-body.clientHeight>1);
    body.onscroll=syncFade;
    const resize=new ResizeObserver(syncFade);
    resize.observe(body);
    syncFade();
    goalsDialog.addEventListener('close',()=>resize.disconnect(),{once:true});
    if (!qzBankReady) qzLoadBank().then(()=>{
        if (body.isConnected && goalsDialog.open) {
            body.querySelector('.goals-prize span').innerHTML=flightPrizeText(topic.id);
            syncFade();
        }
    }).catch(()=>{});
    if (hp) animateCollection(body);
    if (first) { f.goalsSeen=true; StorageManager.save(); }
}
goalsDialog.addEventListener('pointerdown',e=>e.stopPropagation());
goalsDialog.addEventListener('keydown',e=>e.stopPropagation());
document.getElementById('goalInfo').onclick=()=>showFlightGoals();

// Значки коллекции в координатах 48×48. Рисуем один раз, в полёте двигается только свет.
const relicArt=new Map();
function relicImage(index) {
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
        path('M6 9L33 6 42 12V39L14 43 6 37Z','#6830a8');
        path('M7 10L32 7 39 11 15 15Z','#fff2c6');
        path('M14 15L41 11V39L14 43Z',grad('#a676ff','#5421a0'));
        line('M18 18L38 15V35L18 39Z',gold);
        path('M7 17L14 21V25L7 21ZM7 29L14 33V37L7 33Z',gold,null);
        path('M32 20Q23 30 35 30A8 8 0 1 1 32 20Z',light,null);
        star(33,24,3,shine);path('M21 11L26 10 26 20 23 18 21 21Z','#ff6375',null);
    }else if(index===4){
        path('M17 5H31L29 14H19Z','#dc9050');
        path('M17 11H31V19Q47 27 37 39Q33 45 15 42Q-3 31 17 19Z',grad('#cefcff','#8173ff'));
        path('M11 27Q17 23 25 27Q32 29 36 25Q44 41 24 41Q6 41 11 27Z',grad('#ff96f1','#c51c81'),null);
        path('M15 10H33V15H15Z',gold);
        line('M19 18V21Q10 26 14 34',shine,2.8);star(29,33,5);star(37,18,3);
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
function drawRelicToken(g,i,r,time) {
    g.save();
    const col=flightRelics[i][3];
    g.scale(r/26,r/26);
    g.shadowBlur=0;
    const size=i===5 ? 36 : 40;
    g.drawImage(relicImage(i),-size/2,-size/2,size,size);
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
