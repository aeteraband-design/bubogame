// Порядок и ячейки версии 0.14 для переноса сохранений и истории рулетки.
// Здесь же остаются сцены Петербурга, Стамбула, Парижа, Венеции, Токио и Нью-Йорка.
const LEGACY_CITIES = [
    { id:'city', name:'Ночной город', color:'#C799FF', icon:'city', rate:1, topics:['music','memes','kino','series'] },
    { id:'harbour', name:'Лунная гавань', color:'#FFBD7A', icon:'anchor', rate:.9, topics:['history','geo','sport','food'] },
    { id:'north', name:'Северное сияние', color:'#6AFBE5', icon:'mountain', rate:.8, topics:['space','nature','chem','phys'] },
    { id:'petersburg', name:'Ночной Петербург', scene:'petersburg', color:'#A8CCFF', shade:'#385CC6', icon:'bridge', rate:.8, topics:['lit','history','phys','series'] },
    { id:'istanbul', name:'Ночной Стамбул', scene:'istanbul', color:'#FFBE8B', shade:'#BC4630', icon:'mosque', rate:.8, topics:['humor','geo','food','nature'] },
    { id:'paris', name:'Ночной Париж', scene:'paris', color:'#FFDA88', shade:'#B45D21', icon:'champagne-glasses', rate:.8, topics:['art','music','kino','lit'] },
    { id:'venice', name:'Ночная Венеция', scene:'venice', color:'#91F7EA', shade:'#1B7194', icon:'masks-theater', rate:.8, topics:['hp','art','chem','humor'] },
    { id:'tokyo', name:'Ночной Токио', scene:'tokyo', color:'#FFA7EF', shade:'#B62A94', icon:'train', rate:.8, topics:['cartoons','hp','space','games'] },
    { id:'manhattan', name:'Ночной Нью-Йорк', scene:'manhattan', color:'#94DDFF', shade:'#2857B2', icon:'building', rate:.8, topics:['sport','games','memes','cartoons'] }
];
const CITY_CATALOG = Object.fromEntries(LEGACY_CITIES.map(c=>[c.id,c]));
CITY_CATALOG.forest = {id:'forest', name:'Ночной лес', scene:'forest', color:'#B4DCFF', shade:'#464098', icon:'tree', rate:.8};
CITY_CATALOG.jungle = {id:'jungle', name:'Ночные джунгли', scene:'jungle', color:'#74FFCE', shade:'#087D76', icon:'leaf', rate:.8};
CITY_CATALOG.desert = {id:'desert', name:'Ночная пустыня', scene:'desert', color:'#FFCB82', shade:'#A74827', icon:'mountain-sun', rate:.8};
const CITIES = [
    {...CITY_CATALOG.city, name:'Над крышами', topics:['kino','series','music','humor']},
    {...CITY_CATALOG.harbour, park:true, name:'Парк будущего', color:'#D5BAFF', shade:'#6042B5', topics:['cartoons','games','memes','sport']},
    {...CITY_CATALOG.north, topics:['space','phys','chem','math']},
    {...CITY_CATALOG.forest, topics:['lit','russian','art','hp']},
    {...CITY_CATALOG.jungle, topics:['nature','geo','transport','food']},
    {...CITY_CATALOG.desert, topics:['history','myth','geometry','logic']}
];
// У карт по четыре исходных темы. Фигурки и вещи есть также у двух общих тем.
const FLIGHT_TOPICS = CITIES.flatMap(c=>c.topics);
const FIGURE_TOPICS = [...FLIGHT_TOPICS,'all','internet'];
function hasTopicFigure(id) { return FIGURE_TOPICS.includes(id); }
function hasTopicGear(id) { return FIGURE_TOPICS.includes(id); }
// Состав карт до переноса трёх тем. Права на комплекты и вращения сохраняем по карте.
const PRE_FIGURE_TOPICS = {
    city:['kino','series','music','transport'],
    harbour:['cartoons','games','memes','humor'],
    jungle:['nature','geo','sport','food']
};
const COINS_PER_ROUND = 8;
function freshRoute() {
    return {
        layout:3, figureLayout:1, flightGoal:FLIGHT_GOAL, ids:CITIES.map(c=>c.id), current:0, unlocked:0, previousTopics:[],
        pairVersion:1,attemptVersion:1,pairs:{},journal:{},slider:0,serial:0,keys:MapKeys.fresh(),
        selected:CITIES.map(()=>'all'), records:CITIES.map(()=>({best:0,stars:0,three:0})),
        flights:Object.fromEntries(FLIGHT_TOPICS.map(id=>[id,{question:0,fireworksTour:0,goalsSeen:false,crystalVersion:1,relics:0,run:3,best:0,bestScore:0,points:FlightScore.restore(),wins:0,hazard:null,coins:Array(ROUND_GOAL).fill(0)}])),
        gold:goldFresh(),pending:false, pendingId:null, prize:null, history:[], draw:null, legacy:{}
    };
}
let route = freshRoute();
let finishIsGold=false;
function cityForTopic(id) { return CITIES.findIndex(c=>c.topics.includes(id)); }
function selectedTopic(i=route.current) { return route.selected[i]; }
function topicFlight(i=route.current) { return PairBook.get(i,selectedTopic(i)); }
function saveRoute() { return {...route,journal:AnswerLog.pack(route.journal)}; }

// При смене цели не выдаём финиш за округление и не списываем попытки.
// Сохраняем исходную дробь для обратного переключения без потери знаков.
function changeFlightGoal(goal) {
    if (goal === FLIGHT_GOAL) return true;
    if (tutorialSession || !Number.isInteger(goal) || goal < 10 || goal > 100 || goal % 10) return false;
    if(gameActive || window.FlightQuiz?.frozen || BuboStorage.stopped)return false;
    const old=FLIGHT_GOAL, prev=route;
    const next=structuredClone(prev);
    const scale=(n,from,to)=>n===from?to:Math.min(to-1,Math.round(n*to/from));
    const distance=(v,i)=>i===5?80*v:v;
    function resize(f){
        const p=f.points,values=[f.question,p.peak,p.first,p.clean,p.previous,f.bestScore];
        const ref=f.goalOrigin;
        const origin=ref && Array.isArray(ref.values) && ref.values.length===values.length &&
            ref.goal>=10 && ref.goal<=100 && ref.goal%10===0 &&
            ref.values.every((v,i)=>Number.isInteger(v)&&v>=0&&v<=distance(ref.goal,i)&&
                scale(v,distance(ref.goal,i),distance(old,i))===values[i]) ? ref : {goal:old,values};
        f.goalOrigin=origin;
        const before=f.question*25+p.first*17+p.clean*26+old*p.count;
        const rollback=Math.max(0,(f.keyBest||0)-before);
        [f.question,p.peak,p.first,p.clean,p.previous,f.bestScore]=origin.values.map((n,i)=>
            scale(n,distance(origin.goal,i),distance(goal,i)));
        // Уже оплаченная часть не зависит от того, на какой дистанции открыли меню.
        if(f.keyBest!=null){
            const after=f.question*25+p.first*17+p.clean*26+goal*p.count;
            f.keyBest=after+rollback;
        }
        // В журнале сохраняются прежняя позиция показа и выплата. Очередь
        // не удаляем даже при округлении на границе заключительного участка.
        if(f.quiz){
            origin.closed??=!!f.quiz.closed;
            f.quiz.closed=origin.closed||f.question>=Math.round(goal*.9);
        }
        const resizePlan=h=>{
            for(const mark of h?.plan||[]){
                const src=mark.distance;
                if(!src||Math.max(1,scale(src.at,src.goal,old))!==mark.at)mark.distance={at:mark.at,goal:old};
                mark.at=Math.max(1,scale(mark.distance.at,mark.distance.goal,goal));
            }
        };
        resizePlan(f.hazard);
        if(f.rest)FlightWorld.resizePlan(f,resizePlan);
    }
    for(const f of Object.values(next.flights))resize(f);
    for(const f of Object.values(next.pairs))resize(f);
    function apply(n,state){
        setFlightDistance(n);
        route=state;
        route.flightGoal=n;
        collected=topicFlight();
    }
    apply(goal,next);
    if(!StorageManager.saveLocal()){
        apply(old,prev);
        return false;
    }
    crystalPending=false;
    lastKnownDiffIdx=getDifficultyIndex();
    buildDiffBars();
    applyCityTopics();
    snapProgressVisuals();
    updateHUDAll();
    return true;
}

const OLD_TOPICS = [
    ['music','memes','kino','series','cartoons','games'],
    ['history','geo','lit','art','sport','food'],
    ['space','nature','chem','phys','hp','humor']
];

function migrateOldRoute(prev, data) {
    const four = prev?.layout===2;
    const groups = four ? LEGACY_CITIES.map(c=>c.topics) : OLD_TOPICS;
    const slots = ['music','logic','kino','series','cartoons','fun'];
    const cleared = prev ? Math.min(groups.length,Math.max(0,prev.cleared|0)) : data.hasWonGame ? 1 : 0;
    const opened = Math.max(prev?.unlocked|0,cleared-(prev?.pending?1:0));
    const known = new Set([...(Array.isArray(prev?.previousTopics)?prev.previousTopics:[]), ...groups.slice(0,cleared).flat()]);
    route.previousTopics = FLIGHT_TOPICS.filter(id=>known.has(id));
    // Открытый раньше Стамбул даёт доступ к пятой карте, но не её звёзды.
    const dest = n => n<4 ? Math.max(0,n) : n<7 ? 4 : 5;
    route.unlocked=dest(opened);
    route.current=Math.min(route.unlocked,dest(prev?.current|0));
    groups.forEach((topics,i)=>{
        const id=LEGACY_CITIES[i].id, index=route.ids.indexOf(id);
        const counts=prev ? prev.runs?.[i] : i===0 ? data.collected : null;
        const record=prev?.records?.[i];
        if (prev || data.collected || data.hasWonGame) {
            route.legacy[id]={counts:counts||{},record:record||null,topics,cleared:i<cleared,unlocked:i<=opened,hazard:prev?.hazards?.[i]||null};
        }
        if (index>=0 && i<cleared) route.records[index].best=Math.max(1,Math.min(3,record?.best|0));
        // За оплаченный старый финиш не выдаём ещё одно вращение.
        const paid=i<cleared && (topics.every((_,j)=>counts?.[slots[j]]>=(four?20:10)) ||
            i===(prev?.current|0) && (prev?.pending || data.hasWonGame));
        if (paid) return;
        topics.forEach((topic,j)=>{
            const f=route.flights[topic];
            const count=Math.max(0,Math.min(FLIGHT_GOAL-1,counts?.[slots[j]]|0));
            if (count>f.question) {
                f.question=count;
                f.points=FlightScore.restore(null,count);
                f.run=[1,2].includes(record?.run)?record.run:3;
            }
        });
    });
    CITIES.forEach((c,i)=>{
        route.selected[i]=c.topics.reduce((a,b)=>route.flights[b].question>route.flights[a].question?b:a);
    });
}
function loadRoute(data) {
    if (tutorialSession) return;
    route=freshRoute();
    const prev=data.route;
    const modern=prev?.layout===3 && Array.isArray(prev.ids);
    if (modern) {
        // В первом локальном варианте 6 × 3 эти же три темы были в Токио.
        const ids=prev.ids.map(id=>id==='tokyo'?'desert':id);
        const pos=i=>Math.max(0,route.ids.indexOf(ids[i]));
        route.unlocked=pos(prev.unlocked);
        route.current=Math.min(route.unlocked,pos(prev.current));
        route.previousTopics=FLIGHT_TOPICS.filter(id=>prev.previousTopics?.includes(id));
        route.legacy=prev.legacy||{};
        CITIES.forEach((c,i)=>{
            const old=ids.indexOf(c.id);
            for(const k of ['stars','three'])route.records[i][k]=Math.max(0,prev.records?.[old]?.[k]|0);
            if(prev.records?.[old]?.earnedLook || (prev.pairVersion!==1 && c.topics.every(id=>prev.flights?.[id]?.best===3)) || (!prev.figureLayout && PRE_FIGURE_TOPICS[c.id]?.every(id=>prev.flights?.[id]?.best===3)))
                route.records[i].earnedLook=true;
            route.records[i].best=Math.min(3,Math.max(0,prev.records?.[old]?.best|0));
            if (c.topics.includes(prev.selected?.[old])) route.selected[i]=prev.selected[old];
        });
        // Следуем за выбранной темой только на уже доступную карту.
        const active=prev.selected?.[prev.current], destination=cityForTopic(active);
        if(destination>=0 && destination<=route.unlocked){
            route.current=destination;
            route.selected[destination]=active;
        }
        const attempt=prev.medalAttempt ?? prev.flights?.[active]?.medalRun?.attempt;
        if(attempt && typeof attempt==='object') route.medalAttempt={
            half:!!attempt.half,chain:Math.max(0,Math.min(10,attempt.chain|0))
        };
        for (const id of FLIGHT_TOPICS) {
            const f=prev.flights?.[id], next=route.flights[id];
            if (!f) continue;
            next.wins=Math.max(0,f.wins|0);
            if(f.campSeen===next.wins)next.campSeen=next.wins;
            if(f.sky && Number.isInteger(f.sky.wins) && typeof f.sky.zeppelin==='boolean'){
                next.sky={wins:f.sky.wins,seen:f.sky.seen & ((1<<DIFF_LEVELS.length)-1),zeppelin:f.sky.zeppelin};
            }
            // До перехода к турам прогресс складывался из вопросов и значков темы.
            const current = prev.flightGoal === FLIGHT_GOAL;
            const converted = current || prev.questionsPerRound === 11;
            const legacy = !converted && f.rounds == null;
            const questions = Math.max(0,Math.min(converted ? FLIGHT_GOAL : 70,
                legacy ? Math.floor((f.question|0)*70/24) : f.question|0));
            const badges = converted ? 0 : legacy ? Math.floor(questions/10) : Math.max(0,Math.min(7,f.rounds|0));
            next.question = current ? questions : migrate77(questions + badges);
            if (converted) {
                next.coins=next.coins.map((_,i)=>Math.min(COINS_PER_ROUND,Math.max(0,(f.coins?.[i]|0)*(current?1:2))));
            } else {
                // Уже выданные монеты текущего отрезка не выдаём повторно при обновлении.
                const shown = [0,1,2].reduce((n,i)=>n+Math.min(4,Math.max(0,f.coins?.[i]|0)),
                    f.pathCoins==null ? Math.floor(questions/4) : Math.min(17,Math.max(0,f.pathCoins|0)));
                next.coins=next.coins.map((_,i)=>Math.min(COINS_PER_ROUND,Math.max(0,shown*2-i*COINS_PER_ROUND)));
            }
            next.mushroomCount=Math.max(0,Math.min(4,f.mushroomCount|0));
            next.nextMushroom=Math.min(105,Math.max(5,f.nextMushroom|0));
            next.goalsSeen=!!f.goalsSeen;
            next.fireworksTour=Math.min(ROUND_GOAL,Math.max(0,f.fireworksTour??(next.question?roundAt(next.question)+1:0)))|0;
            if(Number.isFinite(f.relicLuck) && f.relicLuck>=0 && f.relicLuck<1) next.relicLuck=f.relicLuck;
            // Старая полная коллекция открывает фигурку. Новые семь из десяти остаются семью.
            const bits=Math.max(0,f.relics|0);
            next.relics=f.crystalVersion===1 ? bits&1023 : (bits&127)===127 ? 1023 : bits&127;
            next.oldWins=legacy ? next.wins : Math.min(next.wins,Math.max(0,f.oldWins|0));
            if (f.medalRun && typeof f.medalRun==='object' && !Array.isArray(f.medalRun)) {
                // Старые локальные серии других тем могли пережить поражение.
                const {attempt,flight,...progress}=f.medalRun;
                // В старой версии бит 4 обозначал снежный напор.
                if (19 in progress) progress[19]&=3;
                next.medalRun=progress;
                if(id===active && flight) progress.flight={...flight};
            }
            next.run=[1,2,3].includes(f.run)?f.run:3;
            const points=f.points && {...f.points};
            if(!current && points){
                for(const key of ['first','clean','previous']) points[key]=migrate77(points[key]);
            }
            next.points=FlightScore.restore(points,next.question);
            const ref=f.goalOrigin;
            if (current && ref && Number.isInteger(ref.goal) && ref.goal>=10 && ref.goal<=100 && ref.goal%10===0 &&
                Array.isArray(ref.values) && ref.values.length===6 &&
                ref.values.every((v,i)=>Number.isInteger(v)&&v>=0&&v<=ref.goal*(i===5?80:1))) next.goalOrigin=ref;
            next.bestScore=next.wins ? Math.min(FlightScore.max,Math.max(0,f.bestScore|0)) : 0;
            next.best=Math.max(FlightScore.stars(next.bestScore,false),Math.min(3,f.best|0));
            next.newOutfit=!!(prev.pending && f.newOutfit);
            const h=f.hazard;
            if (Array.isArray(h?.plan) && h.plan.length<=2*ROUND_GOAL && h.plan.every(p=>
                Number.isInteger(p?.at) && p.at>0 && p.at<FLIGHT_GOAL && (h.key==='forest-1' ? ['hive','web'] : h.key==='north-1' ? ['snow','ice'] : ['water','crystal','snowjet']).includes(p.kind))) next.hazard=current?h:{...h,plan:h.plan.map(p=>({...p,at:migrate77(p.at)}))};
        }
    } else migrateOldRoute(prev,data);
    route.gold=goldRestore(prev?.gold);
    if(modern && !prev.figureLayout){
        for(const [map,topics] of Object.entries(PRE_FIGURE_TOPICS)){
            if(topics.every(id=>route.gold.topics.includes(id)) && !route.gold.completed.includes(map))
                route.gold.completed.push(map);
        }
    }
    route.pending=!!prev?.pending;
    route.gold.pending=route.pending && !!prev?.gold?.pending;
    if (route.pending) {
        route.pendingId=modern ? prev.pendingId : LEGACY_CITIES[prev.current]?.id;
        if (!Object.hasOwn(CITY_CATALOG,route.pendingId)) route.pendingId=CITIES[route.current].id;
        route.prize=typeof prev.prize==='string'?prev.prize:null;
    }
    const parseWin = win => {
        if (typeof win?.key!=='string' || !Number.isFinite(win.at) || !Number.isFinite(new Date(win.at).getTime())) return null;
        const city=Number.isInteger(win.city)?LEGACY_CITIES[win.city]?.id:(win.city??null);
        return city===null || Object.hasOwn(CITY_CATALOG,city) ? {key:win.key,at:win.at,city,gold:!!win.gold,...(win.waiting===true?{waiting:true}:{})} : null;
    };
    route.history=Array.isArray(prev?.history)?prev.history.map(parseWin).filter(Boolean):[];
    route.draw=parseWin(prev?.draw);
    if(route.draw?.gold&&prev.draw.overflow===true)route.draw.overflow=true;
    MapKeys.load(prev);PairBook.load(prev);MapKeys.migrate(prev);GemBook.restore(prev);
    collected=topicFlight();
    FlightAttempts.restore(prev);
    hasWonGame=flightComplete(collected) && (collected.quiz?.uid ? !!collected.quiz.complete : collected.wins>0);
    finishIsGold=!!collected.quiz?.award?.gold;
    if(route.pending && route.prize && !route.draw){
        route.draw={key:route.prize,city:route.pendingId,gold:route.gold.pending,at:data.updatedAt||Date.now()};
    }
    // До 0.18.32 обычное вращение уже входило в баланс, золотое ждало подтверждения.
    // Если крутили другую рулетку, её незабранный приз сохраняется отдельно.
    if (route.pending && !route.prize && route.draw?.city == null) {
        if (route.gold.pending) route.gold.offer=true;
        else rouletteSpins=Math.max(1,rouletteSpins);
        cityClaimed();
    }
    if (typeof PG !== 'undefined') bankFinishGold();
    if (typeof QZ_THEMES !== 'undefined') applyCityTopics();
}
// Палитра маршрута не меняет оформление отдельных викторин.
const FLIGHT_COLORS = {
    series:'#FF555C', humor:'#FFAD56', space:'#43B9FF', phys:'#B58AFF', chem:'#36E3BF', math:'#FF8BC6',
    lit:'#FF8A49', russian:'#3BE1CF', art:'#FF82C5', hp:'#B693FF',
    nature:'#60E47E', geo:'#42CAFF', sport:'#FF7479', food:'#FFBE51',
    history:'#FFDB59', myth:'#CB8AFF', geometry:'#46D9ED', logic:'#FF8297'
};
function flightColor(topic){return FLIGHT_COLORS[topic.id] || topic.col}
function applyCityTopics() {
    if (tutorialSession) return;
    document.documentElement.dataset.flightMap=String(route.current);
    const topic=qzTheme(selectedTopic());
    // Цвет темы объединяет знак на пути, свечение, эффект подбора и счётчик.
    CATEGORIES.question.color=flightColor(topic);
    for(const card of document.querySelectorAll('.diff-card'))card.style.setProperty('--tour-ink',flightColor(topic));
    configureFlightIcons(topic);
    prepareGoalFigures();
    const panel=document.getElementById('flightTopic');
    panel.style.setProperty('--topic',flightColor(topic));
    panel.style.setProperty('--stage',CITIES[route.current].color);
    document.getElementById('flightTopicName').textContent=topic.name;
    const icon=document.getElementById('flightTopicIcon');
    icon.className='fa-solid '+topic.icon;
    // Холст и интерфейс используют один символ из локального шрифта темы.
    const glyph=getComputedStyle(icon,'::before').content.slice(1,-1);
    Object.assign(CATEGORIES.question,{name:'Значок темы',faClass:topic.icon,
        iconCode:glyph.length===1?glyph:'\uf128'});
    document.getElementById('flightGoal').textContent=FLIGHT_GOAL;
    renderRulesGoal();
}
function cityMarkDamage(lostAttempt=false) {
    if (tutorialSession || route.pending || hasWonGame) return;
    const f=topicFlight();
    FlightRing.add("damage",-FlightRing.config.damage);
    FlightScore.hit();
    pfAwards.event('damage');
    medals.damage(lostAttempt);
    f.run=Math.min(f.run,lostAttempt?1:2);
}
function cityFinish() {
    if (route.pending || route.draw || hasWonGame || tutorialSession || !flightComplete(collected)) return;
    const f=topicFlight(), city=route.records[route.current];
    const s=f.quiz;
    if(!s?.complete || s.award || BuboStorage.stopped)return;
    const result=FlightScore.result(f), {total,stars}=result;
    if(FLIGHT_GOAL<70||s.practice){
        s.award={uid:s.uid,practice:true};
        FlightAttempts.release(f);
        hasWonGame=true;finishIsGold=false;
        StorageManager.saveLocal();return;
    }
    f.bestScore=Math.max(f.bestScore,total);
    const set=MAP_LOOKS.find(entry=>entry.city===CITIES[route.current]);
    const completed=hasMapLook(set);
    if(!StarBook.finish(f,stars))return;
    FlightAttempts.release(f);
    f.best=Math.max(f.best,stars);
    f.newOutfit=!!(!completed && hasMapLook(set) && grantMapLook(set));
    f.wins++;
    city.best=Math.max(city.best,stars);
    MapKeys.credit(f);
    if(!PS.wins)s.firstVictory=true;
    medals.finish(f,result);
    // Результат одного прохождения даёт строго один вид вращения, включая повторы.
    finishIsGold=stars===3;
    s.award.gold=finishIsGold;
    if(!finishIsGold)rouletteSpins++;
    hasWonGame = true;
    stamina = maxStamina;
    lives = Math.max(startLives, lives);
    pfOnFlightWin();
    if(finishIsGold)earnFinishGold(CITIES[route.current].id);
    else bankFinishGold();
    pfStore(PS_KEY, PS);
    pfSaveProg();
    StorageManager.saveLocal();
}
function chooseCity(i, restoreFocus=false, topic=selectedTopic()) {
    if (route.pending || route.draw || gameActive || !PairBook.open(i) || !PairBook.topics().includes(topic)) return;
    if (i!==route.current || topic!==selectedTopic()) {
        FlightAttempts.swap(collected,PairBook.get(i,topic));
        crystalPending=false;
        crystalReset();waterReset();
        if (i!==route.current) { cityOffset=0; }
        if(topic!==selectedTopic())route.slider=PairBook.pageFor(topic);
        route.current=i;
        route.selected.fill(topic);
        collected=topicFlight();
        hasWonGame=flightComplete(collected) && (collected.quiz?.uid ? !!collected.quiz.complete : collected.wins>0);
        isFlightPaused = false;
        pausedSnapshot = null;
        if (typeof STORM !== 'undefined') STORM.pausedWx = null;
        if (typeof MFX !== 'undefined') MFX.stash = null;
        pipes = []; items = []; particles = [];
        pipesSinceTheme = 0;
        applyCityTopics();
        snapProgressVisuals();
        updateHUDAll();
        StorageManager.save();
    }
    closeCities(restoreFocus);
}
function cityClaimed() {
    if (!route.pending) return false;
    route.pending = false;
    route.gold.pending=false;
    topicFlight().newOutfit=false;
    route.prize = null;
    // Приз, зарезервированный до появления ключей, сохраняет старое право перехода.
    unlockLegacyCity(route.pendingId);
    route.pendingId=null;
    return true;
}
function unlockLegacyCity(id) {
    const completed=route.ids.indexOf(id);
    // Сохраняем переход со старой четвёртой карты и из Венеции в Токио.
    const next=completed>=0 ? completed+1 : ({petersburg:4,venice:5}[id]||0);
    route.unlocked=Math.min(CITIES.length-1,Math.max(route.unlocked,next));
}
