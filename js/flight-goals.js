// Дополнительная коллекция живёт в сохранении темы, независимо от попыток.
const CRYSTAL_GOAL=10, CRYSTAL_MASK=(1<<CRYSTAL_GOAL)-1;
function relicCount(f) {
    let count=0;
    for(let bits=f?.relics & CRYSTAL_MASK;bits;bits&=bits-1) count++;
    return count;
}
// Только для просмотра. Подборы, финиш, лавка и награды читают настоящие биты.
const FIGURE_PREVIEW_KEY = 'bubo_adm_figures';
function previewAllFigures() {
    try { return BuboStorage.getItem(FIGURE_PREVIEW_KEY) === '1'; }
    catch { return false; }
}
function configureFlightIcons() {
    for(let i=0;i<CRYSTAL_GOAL;i++)
        CATEGORIES['relic'+i]={name:'Кристалл',faClass:'fa-gem',iconCode:'\uf3a5',color:'#66DDFF'};
}
// Счётчик финишей темы служит идентификатором прохождения. Пауза,
// смена дня, штраф и повторная загрузка не дают второго броска.
// Статистика хранится только в локальном профиле, вне сетевого маршрута.
function wardrobeFindStats() {
    const data=pfGet()?.wardrobeFinds;
    return Object.fromEntries(FLIGHT_TOPICS.map(key=>{
        const {normal=0,strong=0,shown=0,picked=0}=data?.[key] || {};
        const active=items.some(it=>it.findTopic===key && !it.collected && it.x+it.radius>=owl.x-owl.radius)
            && (gameActive || isFlightPaused || waitingFirstTap && lives>0);
        return [key,{normal,strong,shown,picked,missed:Math.max(0,shown-picked-Number(active))}];
    }));
}
function rollWardrobeFind() {
    const key=selectedTopic(),p=pfGet();
    if (!p || tutorialSession || collected.question!==FIND_AT || ownsLook(p,collectionGear.theme(key))) return;
    p.wardrobeFinds ??= {};
    const record=p.wardrobeFinds[key] ??= {normal:0,strong:0,shown:0,picked:0};
    if (record.run>=collected.wins) return;
    const {total,noLoss}=FlightScore.result(collected);
    const strong=noLoss && total>=FlightScore.thresholds[2];
    record[strong?'strong':'normal']++;
    record.run=collected.wins;
    record.pending=Math.random() < (strong ? .25 : .10);
    pfStore(PF_KEY,p);
    StorageManager.saveLocal();
}
function wardrobeFindReady() {
    if (tutorialSession || collected.question<FIND_AT || collected.question>=FLIGHT_GOAL) return false;
    const p=pfGet(),key=selectedTopic(),record=p?.wardrobeFinds?.[key];
    return record?.pending && record.run===collected.wins && !ownsLook(p,collectionGear.theme(key));
}
function markWardrobeFind(it) {
    const p=pfGet(),key=selectedTopic(),record=p?.wardrobeFinds?.[key];
    if (!record?.pending || record.run!==collected.wins) return;
    record.pending=false;
    it.findTopic=key;
    it.findRun=record.run;
    record.shown++;
    pfStore(PF_KEY,p);
}
function pickWardrobeFind(it) {
    const p=pfGet(),key=it.findTopic,record=p?.wardrobeFinds?.[key];
    if (tutorialSession || !record || record.pending || key!==selectedTopic() ||
        record.run!==it.findRun || it.findRun!==collected.wins) return;
    const prize=collectionGear.theme(key);
    if (ownsLook(p,prize) || !receiveClothes(p,[prize.id])) return;
    record.picked++;
    pfStore(PF_KEY,p);
    pfPlateSync();
    AudioFX.playStarCollect();
    Haptics.powerup();
    showFlightCue({title:'Новинка в гардеробе!',detail:prize.name,color:'#73FFE6',duration:3200,
        paint(canvas) {
            canvas.classList.add('rw-gear');
            paintRewardIcon(canvas,prize);
            canvas.classList.remove('rw-gear');
        }});
}
function flightGoalToken() {
    if (wardrobeFindReady() && !(cityPipesActive() && (waterTime>0 || snowJetTime>0))) return 'wardrobeFind';
    // Интервал измеряется в секундах движения, чтобы скорость карты не меняла длительность темы.
    const queued = type=>items.some(it=>it.type===type && !it.collected && it.x>owl.x);
    if (collected.relics!==CRYSTAL_MASK && relicClock>=52) {
        // Для каждого прохождения своя частота. Каждая встреча разыгрывается отдельно.
        collected.relicLuck ??= Math.random();
        const chance=(.011+.017*collected.relicLuck)*(runHelp.seeker ? 2 : 1);
        if (Math.random()<chance) {
            for(let i=0;i<CRYSTAL_GOAL;i++)
                if(!(collected.relics & (1<<i)) && !queued('relic'+i)) return 'relic'+i;
        }
    }
    if (lastSpawnedItemType!=='question' && collected.question<FLIGHT_GOAL && !queued('question') && questionClock>=6.9) return 'question';
    return null;
}
let questionClock=0, relicClock=0;
function collectFlightExtra(it) {
    const bit=1<<Number(it.type.slice(5));
    if (!(bit & CRYSTAL_MASK) || (collected.relics & bit)) return;
    AudioFX.playThemeCollect();
    collected.relics|=bit;
    const full=collected.relics===CRYSTAL_MASK;
    if (full) { runHelp.seeker=false;medals.sync();prepareGoalFigures(); }
    showRelicCue(it.type,relicCount(collected));
    updateCollectionHUD();
    StorageManager.save();
    spawnFlyingArrivalFX(it.x,it.y,'relic');
}
function showRelicCue(type,count) {
    const full=count===CRYSTAL_GOAL;
    showFlightCue({
        title:full?'Фигурка открыта!':'Найден кристалл!',
        detail:count+' из '+CRYSTAL_GOAL,
        color:full?'#FFD36A':'#80E7FF', duration:full?3200:2400,
        paint(canvas) {
            const g=canvas.getContext('2d');
            g.clearRect(0,0,112,112);
            paintToken(g,{x:56,y:56,radius:40,scale:1,type,floatOffset:0,preview:true});
        }
    });
}
function syncFlightGoals() {
    if (tutorialSession) return;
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
            <use href="#${key}Words" stroke="var(--letter-edge)" stroke-width="8" y="2"/>
            <use href="#${key}Words" fill="var(--relief)" stroke="var(--relief)" stroke-width="3" y="3"/>
            <use href="#${key}Words" fill="url(#${key}Face)" stroke="url(#${key}Face)" stroke-width="1.85"/>
        </g>
        <path transform="translate(0 4)" d="M16 58 Q${mid*.82} 44 ${w+1} 52 Q${mid} 51 24 61 Z" fill="url(#${key}Line)"/>
    </svg>`;
}

const goalMotion=matchMedia('(prefers-reduced-motion: reduce)');
const goalsDialog=document.getElementById('goalsDialog');
function windowEmblem(icon) {
    return `<div class="city-compass" aria-hidden="true">
            <i class="fa-solid ${icon}"></i>
            <span style="left:2%;top:33%;--s:8px;--d:0s">✦</span>
            <span style="left:100%;top:60%;--s:7px;--d:.9s">✦</span>
            <span style="left:83%;top:10%;--s:6px;--d:1.7s">✦</span>
        </div>`;
}
// Звёзды закреплены на окне независимо от прокрутки.
function collectionSky() {
    const random=cityRng(819+route.current);
    const stars=Array.from({length:104},()=>{
        const x=14+random()*332,y=12+random()*335;
        return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(.35+random()*.55).toFixed(2)}" opacity="${((.24+.52*random())*Math.min(1,(347-y)/95)).toFixed(2)}"/>`;
    }).join('');
    const sky=`<svg class="album-stars" viewBox="0 0 360 612" preserveAspectRatio="none" aria-hidden="true" fill="var(--tone)">${stars}</svg>`;
    return sky;
}

function showFlightGoals(source='info') {
    renderFigureGoals(source);
}
goalsDialog.addEventListener('pointerdown',e=>e.stopPropagation());
goalsDialog.addEventListener('keydown',e=>e.stopPropagation());
document.getElementById('goalInfo').onclick=()=>showFlightGoals();
