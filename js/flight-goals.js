// Дополнительная коллекция живёт в сохранении темы, независимо от попыток.
// 2100 делится на 7, 10, 30, 50, 100. Смена опытной цели не округляет старую долю.
let CRYSTAL_GOAL=100;
const GemBook=(()=>{
    const unit=2100, cfg={rest:32,chance:.342,range:.024};
    function data(id=selectedTopic()){
        route.mastery??={};
        return route.mastery[id]??={units:0,version:2,three:0,stars:0,shown:0,missed:0,left:0,opened:false};
    }
    function restore(prev){
        route.mastery={};
        // В старых профилях звёзды «Обо всём» и «Интернета» уже накапливались.
        for(const id of PairBook.topics()){
            const f=route.flights[id];
            if(f)f.owner=id;
            const old=prev?.mastery?.[id];
            const m=data(id);
            StarBook.load(m,old,id);
            if(!hasTopicFigure(id))continue;
            if(old?.version===2){
                for(const k of ['units','three'])m[k]=Math.max(0,old[k]|0);
                m.units=Math.min(unit,m.units);
                m.opened=m.units===unit||!!old.opened;
                if(m.opened)m.units=unit;
                if(old.reserved)m.reserved=true;
                if(old.granted)m.granted=true;
                if(old.lastGift)m.lastGift=old.lastGift;
            }else if(f){
                const legacy=prev?.flights?.[id];
                const size=legacy&&legacy.crystalVersion!==1?7:10;
                const bits=(legacy?.relics??f.relics)&((1<<size)-1);
                m.units=(unit/size)*bits.toString(2).split('1').length-unit/size;
                m.opened=m.units>=unit;
            }
        }
        for(const [key,f] of Object.entries(route.pairs))f.owner=key.split('/')[1];
    }
    const ratio=(id=selectedTopic())=>data(id).units/unit;
    const percent=(id=selectedTopic())=>Math.floor(data(id).units*100/unit);
    const count=(id=selectedTopic())=>Math.floor(data(id).units*CRYSTAL_GOAL/unit);
    const full=(id=selectedTopic())=>hasTopicFigure(id)&&data(id).units>=unit;
    // В тренировке и после открытия фигурки кристаллы не выпадают.
    const eligible=(f=collected)=>FLIGHT_GOAL>=70&&!f.quiz?.practice&&hasTopicFigure(selectedTopic())&&!full();
    function assign(it){
        const s=FlightRing.state();
        s.gemSerial=(s.gemSerial||0)+1;
        it.gemId=s.uid+'/g'+s.gemSerial;
    }
    function earn(it){
        const id=selectedTopic(),s=FlightRing.state();
        if(FlightRing.practice(s)||!hasTopicFigure(id)||full()||it.paidGem||!it.type.startsWith('relic'))return false;
        if(!it.gemId)assign(it);
        s.gemsPaid??=[];
        if(!it.gemId.startsWith(s.uid+'/g')||s.gemsPaid.includes(it.gemId))return false;
        s.gemsPaid.push(it.gemId);it.paidGem=true;
        const m=data();m.units=Math.min(unit,m.units+unit/CRYSTAL_GOAL);
        if(full()){m.opened=true;m.lastGift=it.gemId}
        return true;
    }
    function meter(id=selectedTopic()){
        return '<span class="gem-track" role="progressbar" aria-label="Фигурка" aria-valuenow="'+percent(id)+'" aria-valuemin="0" aria-valuemax="100"><i style="width:'+percent(id)+'%"></i></span>';
    }
    return {unit,cfg,data,restore,ratio,count,percent,full,eligible,assign,earn,meter};
})();
function relicCount(f){
    const id=f?.owner||Object.keys(route.flights).find(id=>route.flights[id]===f)||selectedTopic();
    return GemBook.count(id);
}


// Только для просмотра. Подборы, финиш, лавка и награды читают настоящие биты.
const FIGURE_PREVIEW_KEY = 'bubo_adm_figures';
function previewAllFigures() {
    try { return BuboStorage.getItem(FIGURE_PREVIEW_KEY) === '1'; }
    catch { return false; }
}
function configureFlightIcons() {
    for(let i=0;i<10;i++)
        CATEGORIES['relic'+i]={name:'Кристалл',faClass:'fa-gem',iconCode:'\uf3a5',color:'#66DDFF'};
}
// Счётчик звёзд общий для темы, право подобрать вещь не зависит от карты.
// Отличаем зачёт на финише от раннего появления за лётные очки.
const StarBook=(()=>{
    const goal=100,gap=10,mapGoal=5;
    const value=(n,cap=1e8)=>Number.isSafeInteger(n)?Math.min(cap,Math.max(0,n)):0;
    function load(m,old,id){
        // Старые рекорды известны, неизвестные звёзды прошлых финишей не восстанавливаем из рекорда.
        m.stars=value(old?.stars);
        m.three=value(old?.three);
        if(!hasTopicGear(id))return;
        m.shown=value(old?.shown);
        m.missed=value(old?.missed);
        m.granted=!!old?.granted;
        m.due=!m.granted&&(!!old?.due||m.stars>=goal);
        m.left=m.due?value(old?.left,gap):0;
        if(old?.origin)m.origin=old.origin;
        if(old?.gift)m.gift=old.gift;
    }
    function tier(f=collected){
        if(!f?.points)return 0;
        const score=FlightScore.result(f).total;
        return FlightScore.thresholds.filter(n=>score>=n).length;
    }
    function entitled(id=selectedTopic()){
        return hasTopicGear(id)&&(!!GemBook.data(id).granted||ownsLook(pfGet(),collectionGear.theme(id)));
    }
    function progress(id=selectedTopic()){
        const m=GemBook.data(id);
        const owned=entitled(id),due=hasTopicGear(id)&&m.due&&!owned;
        const count=owned||due?goal:Math.min(goal,value(m.stars));
        return {count,owned,due,left:due?m.left:0,needed:goal-count};
    }
    function check(completed=false){
        if(tutorialSession||hasWonGame||route.pending||FLIGHT_GOAL<70||collected.quiz?.practice)return false;
        const id=selectedTopic();
        if(!hasTopicGear(id))return false;
        const m=GemBook.data(id);
        if(m.granted||m.due||value(m.stars)<goal-3)return false;
        const upcoming=completed?0:tier();
        if(value(m.stars)+upcoming<goal)return false;
        if(entitled(id)){m.granted=true;return false}
        const s=FlightRing.state();
        m.due=true;m.left=0;m.origin={uid:s.uid,at:collected.question,stars:value(m.stars),upcoming};
        s.dirty=true;
        if(gameActive&&!completed)sync();
        return true;
    }
    function finish(f,stars){
        const id=selectedTopic(),s=FlightRing.state(f);
        if(s.award||!s.complete||stars<1||stars>3||!flightComplete(f))return false;
        const m=GemBook.data(id),c=route.records[route.current];
        m.stars=value(m.stars)+stars;
        c.stars=value(c.stars)+stars;
        if(stars===3){
            m.three=value(m.three)+1;c.three=value(c.three)+1;
            if(c.three>=mapGoal)c.earnedLook=true;
        }
        check(true);
        s.award={uid:s.uid,stars,theme:m.stars,map:c.stars,three:value(c.three)};
        return true;
    }
    function available(){
        if(tutorialSession||hasWonGame||route.pending||collected.question>=FLIGHT_GOAL||FLIGHT_GOAL<70||collected.quiz?.practice)return;
        const m=route.mastery?.[selectedTopic()];
        return m?.due&&!m.granted&&hasTopicGear(selectedTopic())?m:null;
    }
    // Новый проём создаётся до проверки выхода из старого. Считаем и тот,
    // который уже сдвинулся за сову, но ещё не был зачтён в этом кадре.
    const ahead=p=>!p.judged&&!p.findPassed&&(p.entered||p.x+p.width>=owl.x-owl.radius);
    const before=p=>pipes.filter(q=>q!==p&&q.x<p.x&&ahead(q));
    // Красный щит переносит майку из items в частицы. До подбора или
    // вылета за край это всё ещё та же находка, в том числе после паузы.
    function airborne(find){
        return particles.some(({rebound})=>rebound?.findTopic&&(find?rebound===find:rebound.findTopic===selectedTopic()));
    }
    function make(p,m,fresh=false,exit=false){
        if(!m||p.wardrobe||p.judged||m.left>0&&before(p).length+1!==m.left)return false;
        if(items.some(it=>it.findTopic===selectedTopic()&&!it.collected&&!it.missed)||airborne())return false;
        const previous=before(p).at(-1);
        // Плавный переход к центру. В этом проёме не должно быть струи, снаряда или встречи.
        if(fresh&&previous&&!p.pickup){
            const y=previous.top+(previous.gap-p.gap)/2,range=p.gap*.3;
            p.top=Math.round(Math.max(y-range,Math.min(y+range,p.top)));
            const vb=pipeVerticalBounds(p.gap);
            p.top=Math.max(vb.min,Math.min(vb.max,p.top));
            p.bottom=height-p.gap-p.top;
        }
        // Уже показанные значки не исчезают. В восстановленном десятом
        // проёме прежняя цель остаётся на месте, майка идёт перед ней.
        const old=p.pickup;
        if(!fresh&&old&&!old.collected&&!m.left)return false;
        if(!exit)pipePickups.detach(p);
        p.wardrobe=true;
        spawnPipeItem(p,'wardrobeFind');
        const find=p.pickup;
        if(exit){
            // Если до смены карты сова уже вошла в проём или в нём началась
            // встреча, оставляем награду на выходе. Саму встречу не меняем.
            p.exitFind=find;p.pickup=old;
            const next=pipes.find(q=>q.x>p.x);
            const end=p.x+p.width;
            const space=(next?.x??p.x+FLIGHT_PIPE_STEP)-end;
            find.x=end+Math.max(42,Math.min(space-34,Math.max(space*.45,owl.x+91-end)));
            find.baseY=find.y=p.top+p.gap/2;
            find.afterGate=true;
        }else if(old&&!old.collected){
            p.findCompanion=old;
            find.x-=76;
        }
        const s=FlightRing.state();
        m.shown=value(m.shown)+1;
        Object.assign(find,{findTopic:selectedTopic(),findRun:s.uid,findNumber:m.shown,findMisses:value(m.missed)});
        s.dirty=true;
        // Если майку подхватывает обезьянка, держит её в пределах прежнего проёма.
        // В проёме с наградой нет броска камня или второй встречи.
        const solo=fresh&&route.current===4&&!exit&&!old;
        routeGates.populate(p,!solo);
        if(solo&&!JungleHands.plan(p))p.life={};
        return true;
    }
    function spawn(p){
        const m=available();
        return !!m&&make(p,m,true);
    }
    function miss(it,m){
        if(!it||it.collected||it.missed||it.findTopic!==selectedTopic()||it.findNumber!==m.shown||
           it.findRun!==collected.quiz?.uid||it.findMisses!==value(m.missed))return false;
        it.missed=true;
        m.missed=value(m.missed)+1;m.left=gap;
        FlightRing.state().dirty=true;
        return true;
    }
    function depart(it){
        if(!it.exitReady||it.collected||it.missed||it.x+it.radius>=owl.x-owl.radius)return;
        const m=available();
        if(m)miss(it,m);
    }
    function pass(p){
        const m=available();
        if(!m||p.findPassed)return;
        p.findPassed=true;
        const find=p.exitFind||p.pickup;
        if(find?.findTopic&&airborne(find)){
            // discardBounce вызовет depart, только когда значок покинет экран.
            m.left=0;find.afterGate=true;find.exitReady=true;
        }else if(p.exitFind){
            // Сову ещё можно направить на значок за задней кромкой.
            m.left=0;p.exitFind.exitReady=true;
            depart(p.exitFind);
        }else if(!miss(p.pickup,m)){
            if(!m.left)return;
            m.left--;
        }
        FlightRing.state().dirty=true;
    }
    function sync(){
        if(tutorialSession)return false;
        const m=available(),id=selectedTopic();
        let changed=false;
        // На другой карте могли подобрать вещь или сдвинуть общий отсчёт.
        const current=it=>m&&id===it.findTopic&&it.findNumber===m.shown&&
            it.findRun===collected.quiz?.uid&&it.findMisses===value(m.missed);
        for(let i=particles.length-1;i>=0;i--){
            const it=particles[i].rebound;
            if(it?.findTopic&&!current(it)){
                particles.splice(i,1);
                changed=true;
            }
        }
        for(const it of items.slice()){
            if(!it.findTopic||it.collected||it.missed)continue;
            const p=pipes.find(q=>q.pickup===it||q.exitFind===it);
            if(current(it)&&(!m.left||p&&before(p).length+1===m.left))continue;
            items.splice(items.indexOf(it),1);changed=true;
            if(!p)continue;
            if(p.exitFind===it)delete p.exitFind;
            else if(p.findCompanion)p.pickup=p.findCompanion;
            else delete p.pickup;
            delete p.findCompanion;delete p.wardrobe;
        }
        if(!m)return changed;
        const active=pipes.filter(ahead);
        const safe=p=>!p.life?.action&&!p.life?.snake&&!p.visitor&&!p.dock&&!p.wardrobe;
        const target=m.left?active[m.left-1]:active.find(p=>p.x>owl.x+owl.radius+128&&!p.pickup&&safe(p));
        if(!target||target.wardrobe)return changed;
        const old=target.pickup;
        const exit=!safe(target)||target.x<=owl.x+owl.radius+(old?124:72)||
            !!old&&(PIPE_HAZARDS.includes(old.type)||old.isMoving||old.charm||old.type==='drone');
        if(!make(target,m,false,exit))return changed;
        if(!exit){
            waterStreams=waterStreams.filter(w=>w.pipe!==target);
            crystals=crystals.filter(c=>c.pipe!==target);
        }
        return true;
    }
    function blocking(){
        return items.some(it=>it.findTopic&&!it.collected&&!it.missed&&it.x>=owl.x-it.radius-owl.radius&&it.x<owl.x+210)||
            (particles.length>0&&airborne());
    }
    function collect(it){
        const id=selectedTopic(),m=available(),s=FlightRing.state();
        if(!m||it.findNumber!==m.shown||it.findTopic!==id||it.findRun!==s.uid||it.findMisses!==value(m.missed)||
            it.missed||it.paidFind||BuboStorage.stopped)return false;
        const p=pfGet(),prize=collectionGear.theme(id);
        if(!p||!prize||ownsLook(p,prize))return false;
        try{BuboStorage.transaction(()=>{
            if(!receiveClothes(p,[prize.id]))throw Error('Повторная выдача');
            it.paidFind=true;
            m.due=false;m.granted=true;m.left=0;m.gift=s.uid+'/shirt/'+it.findNumber;
            s.prize=prize.id;
            FlightRing.pickup(it);
            pfStore(PF_KEY,p);
            if(!StorageManager.saveLocal())throw Error('Не удалось сохранить награду');
        })}catch(error){
            if(BuboStorage.stopped)return false;
            throw error;
        }
        pfPlateSync();
        AudioFX.playStarCollect();
        Haptics.powerup();
        showFlightCue({title:'Новинка в гардеробе!',detail:prize.name,color:'#73FFE6',duration:3200,
            paint(canvas) {
                canvas.classList.add('rw-gear');
                paintRewardIcon(canvas,prize);
                canvas.classList.remove('rw-gear');
            }});
        return true;
    }
    function hint(id=selectedTopic()){
        if(!hasTopicGear(id))return GemBook.full(id)?'Фигурка уже открыта. Найди её в коллекции совы!':
            'Собери '+CRYSTAL_GOAL+' кристаллов в этой теме на любых картах, чтобы открыть фигурку!';
        const {owned,due,count,left}=progress(id),name='«'+qzTheme(id).name+'»';
        if(owned)return name+' · Редкая вещь уже в гардеробе!';
        if(due)return name+' · '+(left?'До майки '+left+' '+ruPlural(left,['проём','проёма','проёмов'])+'.':'Поймай майку в полёте!');
        return name+' · '+count+'/100 звёзд. Летай на любой карте, чтобы найти майку.';
    }
    return {goal,gap,mapGoal,tier,load,progress,check,finish,spawn,pass,depart,sync,collect,blocking,hint};
})();
function wardrobeFindStats(){
    return Object.fromEntries(FIGURE_TOPICS.map(id=>{
        const m=GemBook.data(id);
        return [id,{shown:m.shown||0,picked:Number(!!m.granted),missed:m.missed||0,...StarBook.progress(id)}];
    }));
}

function flightGoalToken() {
    // Интервал измеряется в секундах движения, чтобы скорость карты не меняла длительность темы.
    const queued = type=>items.some(it=>it.type===type && !it.collected && it.x>owl.x);
    if (lastSpawnedItemType!=='question' && collected.question<FLIGHT_GOAL && !queued('question') && questionClock>=6.9) return 'question';
    const cfg=GemBook.cfg;
    if(GemBook.eligible()&&relicClock>=cfg.rest&&!queued('relic0')){
        collected.relicLuck??=FlightDice.draw('find');
        const chance=(cfg.chance+cfg.range*collected.relicLuck)*(runHelp.seeker?2:1);
        if(FlightDice.draw('find')<chance)return 'relic0';
    }
    return null;
}
let questionClock=0, relicClock=0;
function collectFlightExtra(it) {
    if(tutorialSession||BuboStorage.stopped||it.paidGem)return;
    const m=GemBook.data(),s=FlightRing.state();
    const before={gem:{...m},quiz:structuredClone(s),seeker:runHelp.seeker};
    try{
        const saved=BuboStorage.transaction(()=>{
            if(!GemBook.earn(it))return false;
            medals.crystal();
            if(GemBook.full()){runHelp.seeker=false;medals.sync()}
            FlightRing.add('pickup',3,it);
            if(!StorageManager.saveLocal())throw Error('Не удалось записать кристалл');
            return true;
        });
        if(!saved)return;
    }catch(error){
        for(const [target,copy] of [[m,before.gem],[s,before.quiz]]){
            for(const k of Object.keys(target))if(!Object.hasOwn(copy,k))delete target[k];
            Object.assign(target,copy);
        }
        runHelp.seeker=before.seeker;
        delete it.paidGem;
        if(!BuboStorage.stopped)throw error;
        return;
    }
    if(GemBook.full())prepareGoalFigures();
    Haptics.vibrate(20,true);
    AudioFX.playCrystalChime();
    showRelicCue(it.type,relicCount(collected));
    syncFlightGoals();updateCollectionHUD();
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
    const badge=document.getElementById('relicBadge');
    badge.hidden=!hasTopicFigure(selectedTopic());
    if(badge.hidden)return;
    document.getElementById('relicValue').textContent=GemBook.percent();
    badge.querySelector('.goal-max').textContent='%';
    badge.title=GemBook.count()+' из '+CRYSTAL_GOAL+' кристаллов';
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
    if(!gameActive&&!tutorialSession&&MapKeys.summary().first){openCities();return}
    renderFigureGoals(source);
}
goalsDialog.addEventListener('pointerdown',e=>e.stopPropagation());
goalsDialog.addEventListener('keydown',e=>e.stopPropagation());
document.getElementById('goalInfo').onclick=()=>showFlightGoals();
