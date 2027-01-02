// BUBO Quiz Owl Flight — рулетка призов, меню и кнопки, настройки, запуск игры (грузится последним)

// ===================== РУЛЕТКА ПРИЗОВ: окно в стиле остальных меню =====================
const RL_SPIN_T = 15, RL_FAST_T = .86;
// В обычной рулетке веса перераспределяются между доступными бонусами. Старые монеты нужны для истории и незабранных призов.
function rwCoins(n,w) {
    return {icon:'fa-coins',col:'#FFC53D',w,card:String(n),cardSub:'монет',coins:n,
        title:n+' МОНЕТ',sub:'Монеты',desc:'Можно потратить в лавке на помощь в полёте или новый облик.'};
}
function rwStock(key,name,icon,col,w) {
    return {icon,col,w,inv:key,card:name,cardSub:'1 заряд в запас',title:name.toUpperCase(),sub:'В запас',
        desc:'Один заряд в запас. Включи его кнопкой сбоку во время полёта.'};
}
const RL_PRIZES = {
    stamina: { icon: 'fa-feather-pointed', col: '#67E8F9', w: 9500, card: `+${MAX_STAMINA_STEP}% к силам`, cardSub: 'до конца<br>попытки',
               title: `+${MAX_STAMINA_STEP}% К ЗАПАСУ СИЛ`, sub: 'Бонус', desc: `Запас сил вырастет на ${MAX_STAMINA_STEP}% до конца попытки.` },
    hearts:  { icon: 'fa-heart', col: '#F43F5E', w: 4000, card: '6 жизней', cardSub: 'до конца попытки',
               title: '6 ЖИЗНЕЙ', sub: 'Шесть полных сердец', desc: 'Сразу получаешь 6 сердец. Запас переходит между картами до потери попытки.' },
    life:    { icon: 'fa-heart-circle-plus', col: '#EC4899', w: 4400, card: '+1', cardSub: 'жизнь',
               title: '+1 ЖИЗНЬ', sub: 'Бонус', desc: 'Дополнительное сердце для полёта.' },
    coins100:rwCoins(100,0),
    coins150:rwCoins(150,0),
    coins200:rwCoins(200,0), coins350:rwCoins(350,0),
    coins:rwCoins(300,0),
    coins500:rwCoins(500,0), coins700:rwCoins(700,0),
    coins1000:rwCoins(1000,0),
    coins2000:rwCoins(2000,0),
    wings:{icon:'fa-feather',col:'#69DEFF',w:4000,card:'Лёгкие',cardSub:'крылья',title:'ЛЁГКИЕ КРЫЛЬЯ',sub:'Помощь',
        desc:'Сова тратит на 20% меньше сил до потери попытки.'},
    seeker:{icon:'fa-compass',col:'#FFC652',w:4000,card:'Искатель',cardSub:'сокровищ',title:'ИСКАТЕЛЬ СОКРОВИЩ',sub:'Помощь',
        desc:'Шанс встретить кристалл удвоится до потери попытки или открытия фигурки. Если фигурка уже открыта, Искатель сохранится.'},
    breath:{icon:'fa-heart-pulse',col:'#FF89AC',w:4000,card:'Второе',cardSub:'дыхание',title:'ВТОРОЕ ДЫХАНИЕ',sub:'Помощь',
        desc:'На паузе зайди через домик в лавку. Все сердца бесплатно.'},
    shield:rwStock('shield','Щит','fa-shield-halved','#459FFF',12000),
    speed:rwStock('speed','Ускорение','fa-bolt','#FACC15',5000),
    slow:rwStock('slow','Замедление','fa-hourglass-half','#38BDF8',6000),
    shazam:rwStock('shazam','ШАЗАМ','fa-bolt-lightning','#FF7A00',7000),
    a1:      { icon: 'fa-rotate-right', col: '#FE7600', w: 10000, card: '+1', cardSub: 'попытка', attempts: 1,
               title: '+1 ПОПЫТКА', sub: 'Бонус', desc: 'Запасная попытка. Если запас полон, действует до полуночи.' },
    bar:     { icon: 'fa-martini-glass-citrus', col: '#E056FD', w: 70, card: '1000 ₽', cardSub: 'сертификат<br>в бар',
               title: 'СЕРТИФИКАТ В БАР', sub: 'Редкий приз · 1000 ₽', desc: 'Сертификат в бар на 1000 ₽. Пока только карточка в истории.' },
    pass:    { icon: 'fa-ticket', col: '#FFC53D', w: 22, card: 'Проходка', cardSub: 'на квиз<br>для 1 человека',
               title: 'ПРОХОДКА НА 1 ЧЕЛОВЕКА', sub: 'Очень редкий приз', desc: 'Проходка на одного. Пока только карточка в истории.' },
    pass4:   { icon: 'fa-ticket', col: '#38BDF8', w: 5, card: 'Проходка', cardSub: 'на квиз<br>для 4 человек',
               title: 'ПРОХОДКА НА 4 ЧЕЛОВЕКА', sub: 'Сверхредкий приз · 4 человека в команде', desc: 'Проходка на четверых. Пока только карточка в истории.' },
    passTeam:{ icon: 'fa-ticket', col: '#A3E635', w: 1, card: 'Проходка', cardSub: 'на квиз для<br>всей команды',
               title: 'ПРОХОДКА НА ВСЮ КОМАНДУ', sub: 'Легендарный приз', desc: 'Проходка на всю команду. Пока только карточка в истории.' },
    discTeam:{ icon: 'fa-ticket', col: '#A78BFA', w: 2, card: 'Скидка 50%', cardSub: 'на квиз для<br>всей команды',
               title: 'СКИДКА 50% НА ВСЮ КОМАНДУ', sub: 'Почти легендарный приз', desc: 'Скидка 50% для команды. Пока только карточка в истории.' }
};
for(const [id,[title,card,icon,col,cardSub]] of Object.entries(GOLD_ITEMS)){
    RL_PRIZES[id]={title,card,icon,col,cardSub,sub:'Эксклюзив',desc:'Предмет останется в гардеробе. Его можно надеть на вкладке «Сова».',look:true,w:0};
}
const rwWardrobe = collectionGear.goldKeys.map(key=>collectionGear.gold(key));
for(const item of rwWardrobe){
    const crown=item.slot==='hat', space=item.collection==='space';
    const card=crown?'Ледяная':space?'Млечный Путь':item.collection==='harbour'?'Кибер':item.name.split(' ')[0];
    RL_PRIZES[item.id]={item,look:true,w:0,title:item.name,card,cardSub:crown?'корона':'оперение',
        icon:crown?'fa-crown':'fa-feather',col:crown?'#83EBFF':item.colors[0],sub:'В гардероб',
        desc:'Вещь останется в гардеробе. Надень её на вкладке «Сова».'};
}
function rwGearIcon(key){
    return '<canvas aria-hidden="true" class="rw-gear" data-gear="'+key+'" width="320" height="320"></canvas>';
}
function rwPaintGear(root){
    root.querySelectorAll('canvas[data-gear]').forEach(canvas=>{
        const item=RL_PRIZES[canvas.dataset.gear].item;
        paintRewardIcon(canvas,item);
    });
}
const NORMAL_WEIGHTS=Object.fromEntries(Object.entries(RL_PRIZES).filter(([id,p])=>p.w&&!p.coins&&!Object.hasOwn(GOLD_FUND,id)).map(([id,p])=>[id,p.w]));

let RL_PATTERN=Object.keys(NORMAL_WEIGHTS);
// Сам финиш не блокирует просмотр другой рулетки.
function rwModeLocked(){return !!(rw.spinning || rw.prize || route.draw || route.prize);}
function availableSpins(){
    return rouletteSpins+goldCount();
}
function rwBalance(){return rw.gold ? goldCount() : rouletteSpins;}
function rwNeedsCrystals(){return FIGURE_TOPICS.some(id=>!GemBook.full(id));}
// Разводим похожие карточки по кольцу. Выигрыш независимо выбирает rwPickPrize.
function rwGroup(key){
    const p=RL_PRIZES[key];
    if(p.coins)return 'coins';
    if(p.look)return 'wardrobe';
    if(p.icon.startsWith('fa-heart'))return 'heart';
    if(p.icon.startsWith('fa-feather'))return 'feather';
    if(p.icon.startsWith('fa-bolt'))return 'bolt';
    return p.icon;
}
function rwShuffle(keys){
    const groups=new Map();
    for(const key of keys){
        const id=rwGroup(key);
        if(!groups.has(id))groups.set(id,[]);
        groups.get(id).push(key);
    }
    // Заполняем через одну с самой большой группы. Если её больше половины,
    // разделителей не хватит и останется минимально возможное число пар.
    const n=keys.length, order=Array(n);
    let slot=0;
    for(const group of [...groups.values()].sort((a,b)=>b.length-a.length)){
        for(const key of group){
            if(slot>=n)slot=1;
            order[slot]=key;
            slot+=2;
        }
    }
    const pairs=()=>order.reduce((sum,key,i)=>sum+Number(rwGroup(key)===rwGroup(order[(i+1)%n])),0);
    const limit=pairs();
    for(let i=0;i<n*8;i++){
        const a=Math.floor(Math.random()*n), b=Math.floor(Math.random()*n);
        [order[a],order[b]]=[order[b],order[a]];
        if(pairs()>limit)[order[a],order[b]]=[order[b],order[a]];
    }
    return order;
}
function rwMode(gold){
    rwUnflip();
    rw.gold=gold;rw.tickAt=null;
    rw.vel=0;rw.drag=null;
    const profile=pfGet();
    rw.month=goldStamp();
    const catalog=Object.keys(gold?GOLD_WEIGHTS:NORMAL_WEIGHTS).flatMap(k=>k==='wardrobe'?rwWardrobe.map(it=>it.id):[k]).filter(key=>
        (key!=='seeker'||rwNeedsCrystals()) && !profile?.ownedLooks?.includes(key) && (!rwPhysical(key)||goldRemaining(key)>0));
    const eligible=gold?catalog:catalog.filter(rwAvailablePrize);
    rw.single=eligible.length===1;
    rw.full=eligible.length===0;
    RL_PATTERN=rw.full?catalog:eligible;
    const hint=rwEl('rwWindow').querySelector('.rw-hint');
    rw.hint??=hint.innerHTML;
    hint.innerHTML=rw.single?'Доступен один приз<br><span class="rw-sep"> · </span>Нажми на карточку, чтобы узнать подробнее':
        rw.full?'Все запасы полны<br><span class="rw-sep"> · </span>Вращения сохранятся, пока не освободится место':rw.hint;
    rw.moved=false;
    // Перестраиваем ленту при входе и изменении доступного состава.
    const mode=Number(gold), order=rw.orders[mode];
    if(order.length!==RL_PATTERN.length || RL_PATTERN.some(k=>!order.includes(k)))
        rw.orders[mode]=rwShuffle(RL_PATTERN);
    RL_PATTERN=rw.orders[mode].slice();
    rw.pool.forEach(card=>{card._idx=null;card.classList.remove('rw-win','rw-focus');});
    rwEl('rwWindow').classList.toggle('is-gold',gold);
    rwEl('rwWindow').classList.toggle('rw-desert',CITIES[route.current]?.id==='desert');
    rwBuildWheel();
    rwUpdateUI();
}
const RW_GAP = 14;     // промежуток между карточками
const rw = { orders:[[],[]], spinning: false, prize: null, pos: 0, pitch: 130, cw: 120, pool: [], N: 0, vw: 300, drag: null, vel: 0, resumeAt: 0, idleRAF: 0, lastT: 0 };
const rwEl = (id) => document.getElementById(id);

function rwUpdateUI() {
    const n = rwBalance(), all=rouletteSpins+goldCount();
    const badge = rwEl('rwMenuBadge'), btn = rwEl('openRouletteBtn');
    const quick=rwEl('monthBtn');
    if(quick){
        quick.querySelector('b').textContent=String(goldCount());
        quick.setAttribute('aria-label','Золотая рулетка. В запасе '+vicSpinsWord(goldCount()));
    }
    if (badge) { badge.innerText = String(all); badge.classList.toggle('hidden', all <= 0); }
    if (btn) {
        const claim=!!route.draw||rwWaiting()>=0;
        btn.classList.toggle('has-spins',claim||all>0);
        if(badge&&claim){
            badge.classList.remove('hidden');
            badge.innerHTML='<i class="fa-solid fa-gift" aria-hidden="true"></i>';
        }
        btn.setAttribute('aria-label',claim?'Забрать приз':'Рулетка. В запасе '+vicSpinsWord(all));
        btn.classList.toggle('has-gold', goldCount()>0);
    }
    for(const mode of document.querySelectorAll('#wheelModes [data-wheel]')){
        const gold=mode.dataset.wheel==='gold';
        mode.setAttribute('aria-pressed',String(gold===!!rw.gold));
        mode.classList.toggle('has-turns',gold ? goldCount()>0 : rouletteSpins>0);
        const turns=gold?goldCount():rouletteSpins;
        mode.setAttribute('aria-label',(gold?'Золотая. За финиш с тремя звёздами':'Обычная. За финиш с одной или двумя звёздами')+'. В запасе '+vicSpinsWord(turns));
        mode.disabled=rwModeLocked();
    }
    const sp = rwEl('rwSpins'); if (sp) sp.innerText = String(n);
    const pill = rwEl('rwSpinsPill'); if (pill) pill.classList.toggle('has', n > 0);
    const spin = rwEl('rwSpinBtn'), lbl = rwEl('rwSpinLabel'), sub = rwEl('rwSpinSub');
    // При загрузке инвентарь появится позже кнопок. Доступность призов нужна только при открытой ленте.
    if (spin && lbl && !rw.spinning && !rwEl('rouletteModal').classList.contains('hidden')) {
        if(!rw.gold && n>0 && !Object.keys(NORMAL_WEIGHTS).some(rwAvailablePrize)){
            spin.disabled=true;spin.classList.add('no-spins');
            lbl.innerText='ЗАПАС ПОЛОН';
            if(sub)sub.innerText='ВРАЩЕНИЕ СОХРАНИТСЯ';
            return;
        }
        spin.disabled = n <= 0; spin.classList.toggle('no-spins', n <= 0);
        lbl.innerText = n>0 ? (rw.single?'ПОЛУЧИТЬ ПРИЗ':'КРУТИТЬ РУЛЕТКУ') : 'НЕТ ВРАЩЕНИЙ'; if (sub) sub.innerText = n > 0 ? 'ОСТАЛОСЬ ВРАЩЕНИЙ: ' + n : 'НЕТ ВРАЩЕНИЙ'; }
}
function rwAvailablePrize(key) {
    const p=RL_PRIZES[key];
    if(key==='life')return (lives<=0?startLives:lives)<maxLives;
    if(key==='hearts')return canGrantSixHearts();
    if(key==='a1')return attempts<99;
    if(key==='stamina')return maxStamina<200;
    if(key==='seeker')return !runHelp.seeker && rwNeedsCrystals();
    if(['wings','breath'].includes(key))return !runHelp[key];
    return !p.inv || invCount(p.inv)<INV_MAX;
}
// Ранее выбранный бонус ждёт места. Повторный вход в рулетку не расходует вращение.
function rwAwardState(key){
    const p=RL_PRIZES[key];
    if(p.look&&pfGet()?.ownedLooks?.includes(key))return 'coins100';
    if(key==='seeker'&&!rwNeedsCrystals())return 'turn';
    if(!p.inv&&Object.hasOwn(NORMAL_WEIGHTS,key)&&!rwAvailablePrize(key))return 'wait';
    return 'give';
}
function rwWaiting(){
    return route.history.findIndex(w=>w.waiting&&Object.hasOwn(RL_PRIZES,w.key)&&rwAwardState(w.key)!=='wait');
}
function rwPickPrize(gold=rw.gold) {
    const entries=Object.entries(gold?GOLD_WEIGHTS:NORMAL_WEIGHTS).filter(([k])=>gold||rwAvailablePrize(k));
    let r=Math.random()*entries.reduce((sum,[,w])=>sum+w,0);
    for(const [key,weight] of entries){
        r-=weight;
        if(r>=0)continue;
        if(key==='wardrobe'){
            const profile=pfGet();
            const missing=rwWardrobe.filter(it=>!ownsLook(profile,it));
            return missing.length?missing[Math.floor(Math.random()*missing.length)].id:'coins100';
        }
        return gold && rwPhysical(key) && !goldRemaining(key)?'coins200':key;
    }
    return null;
}
const rwDetails = {
    wings:'Расход сил ниже на 20% до потери попытки.',
    seeker:'Кристаллы встречаются вдвое чаще.',
    breath:'На паузе зайди через домик в лавку. Все сердца бесплатно.',
    coins200:'200 монет на покупки в лавке и развитие навыков.',
    coins350:'350 монет на покупки в лавке и развитие навыков.',
    coins700:'700 монет на покупки в лавке и развитие навыков.',
    coins500:'500 монет на покупки в лавке и развитие навыков.',
    coins1000:'1 000 монет на покупки в лавке и развитие навыков.',
    coins2000:'2 000 монет на покупки в лавке и развитие навыков.',
    royal:'Корона останется в гардеробе. Надень её через «Сова» → «Гардероб».',
    diamond:'Выбери алмазное оперение на вкладке «Сова». Оно останется в гардеробе.',
    bullion:'В гардеробе можно надеть очки в золотой оправе.',

    bar:'Сертификат в бар на 1000 ₽.',
    pass:'Вход на квиз для одного игрока.',
    pass4:'Вход на квиз для четырёх игроков.',
    passTeam:'Вход на квиз для всей команды.',
    discTeam:'Скидка 50% на квиз для всей команды.',
    shield:'При ударе о трубу щит защитит сердца.',
    speed:'Лети на 30% быстрее. Между трубами станет больше места.',
    slow:'Замедли полёт на 30%, чтобы точнее пройти узкий просвет.',
    shazam:'Пролетай сквозь трубы и притягивай значки на двойной скорости.',
    life:'Верни одно сердце.',
    hearts:'6 полных сердец до потери попытки.',
    stamina:`Полный запас сил и ещё ${MAX_STAMINA_STEP}% до конца попытки.`,
    a1:'В запас. Если он полон, до полуночи.',
    coins100:'Хватит на ускорение или замедление.',
    coins150:'Хватит на щит. Останется 30 монет.',
    coins:'Хватит на ШАЗАМ. Останется 60 монет.'
};
function rwCardInner(k) {
    const p = RL_PRIZES[k];
    const info = (rwDetails[k] || p.desc) + (rwPhysical(k) ? ' Тестовый приз. Осталось — '+goldRemaining(k)+'.' : '');
    return `<div class="rw-flip">
        <div class="rw-front" data-prize="${k}"><div class="rw-top">${p.item?rwGearIcon(k):`<i class="fa-solid ${p.icon} rw-ico"></i>`}<span class="rw-glints" aria-hidden="true"></span></div><div class="rw-bot"><div class="rw-name">${p.card}</div><div class="rw-sub">${p.cardSub}</div></div></div>
        <div class="rw-back-face">
            <div class="rw-back-txt">${info}</div>
        </div></div>`;
}
const rwCardColor=k=>k==='treasure-space'?'#49C1FF':RL_PRIZES[k].col;
function rwCardStyle(k) { const c = rwCardColor(k); return `--c:${c};--ct1:${c}D0;--ct2:${c}80;--ct3:${c}4D;--ct4:${c}26;--tt:${c}33;--tb:${c}52;--tt2:${c}4D;--tb2:${c}70;`; }
function rwLayout() {
    const reel = rwEl('rwReel'), win = rwEl('rwWindow'); if (!reel || !win) return;
    const zoom = Math.min(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--menu-zoom')) || 1, 1.1);
    const viewport = container.clientHeight || window.innerHeight;
    const total = Math.min(viewport - 24, viewport * .88) / zoom;
    win.classList.toggle('rw-short', total < 605);
    const gapPx = total < 640 ? 14 : 18;
    win.style.setProperty('--rw-gap', gapPx + 'px');
    win.style.height = 'auto'; reel.style.height = '0px';
    const others = win.offsetHeight;
    const oldW = rw.vw, W = reel.clientWidth || 280; rw.vw = W;
    const pad = RW_GAP * 1.2;
    // На телефоне лента шириной 344px вмещает две карточки 117×169 и края соседних.
    // Высота экрана может ограничить размер, но свободное место не растягивает ленту.
    const minHeight = 169;
    const target = minHeight * Math.min(W / 344, 1.3);
    const ch = Math.max(minHeight, Math.min(target, total - others - pad * 2));
    const cw = ch / 1.3;
    const reelH = ch + pad * 2;
    reel.style.height = reelH.toFixed(1) + 'px';
    const cwd = cw * 0.9;
    reel.style.setProperty('--cw', cw.toFixed(1) + 'px'); reel.style.setProperty('--cwd', cwd.toFixed(1) + 'px'); reel.style.setProperty('--ch', ch.toFixed(1) + 'px');
    rw.ch = ch;
    const old = rw.pitch;
    rw.cw = cwd; rw.pitch = cwd + RW_GAP;
    if (old > 0) rw.pos = (rw.pos + oldW/2) * rw.pitch / old - W/2;
    win.style.height = 'auto';
    win.style.justifyContent = 'flex-start';
    win.classList.toggle('can-scroll',win.scrollHeight>win.clientHeight+1);
    const headPad = parseFloat(getComputedStyle(win.querySelector('.rwp-head') || win).paddingTop) || 0;
    win.style.setProperty('--rw-btn-gap', (parseFloat(getComputedStyle(win).paddingTop) + headPad).toFixed(1) + 'px');
    if(rw.single)rw.pos=rw.pitch*1.5-W/2;
    rw.lastAimAt=0;rw.aimSpeed=0;
    rwEnsurePool(); rwRender(rw.pos);
    // тёплое свечение за колесом-эмблемой — всегда ровно вокруг неё, куда бы ни сместилось содержимое
    try {
        const em = win.querySelector('.rwp-emblem'), b1 = win.querySelector('.rwp-blob.b1');
        if (em && b1) {
            const wr = win.getBoundingClientRect(), er = em.getBoundingClientRect(), k = win.offsetHeight / (wr.height || 1);
            b1.style.top = ((er.top - wr.top + er.height / 2) * k - b1.offsetHeight / 2).toFixed(1) + 'px';
        }
    } catch (e) {}
    // фоновые искорки не должны перекрывать ничего в окне (текст, эмблему, ленту, счётчик, кнопки, крестик)
    try {
        const blocks = [...win.querySelectorAll('.rwp-emblem, .rwp-title, .rwp-sub, #wheelModes, #rwReel, .rw-hint, #rwSpinsPill, #rwSpinBtn, #rwLaterBtn, #closeRouletteBtn')].map(e => e.getBoundingClientRect());
        // Проверяем полный размер искры, независимо от фазы мерцания и прошлого скрытия.
        const layer=win.querySelector('.rwp-deco'),box=layer.getBoundingClientRect();
        const scale=box.width/(layer.offsetWidth||1);
        for(const sp of layer.querySelectorAll('.rwp-spark')){
            const x=box.left+sp.offsetLeft*scale,y=box.top+sp.offsetTop*scale;
            const margin=4+sp.offsetWidth*scale*.72;
            const hit=blocks.some(b=>x<b.right+margin&&x>b.left-margin&&y<b.bottom+margin&&y>b.top-margin);
            sp.style.visibility=hit?'hidden':'';
        }
    } catch (e) {}
}
{
    const relayout = () => { const m = rwEl('rouletteModal'); if (m && !m.classList.contains('hidden')) rwLayout(); };
    window.addEventListener('resize', relayout);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', relayout);
    try {
        const reel=rwEl('rwReel');
        new ResizeObserver(relayout).observe(document.getElementById('gameContainer') || document.body);
        // В WebKit ширина может уточниться позже. Не меняем размер внутри уведомления.
        new ResizeObserver(()=>{
            if(reel.clientWidth&&reel.clientWidth!==rw.vw)requestAnimationFrame(relayout);
        }).observe(reel);
    } catch (e) {}
}
// Всего несколько реальных карточек — они переиспользуются по кругу, поэтому лента лёгкая и не тормозит
function rwEnsurePool() {
    const track = rwEl('rwTrack'); if (!track) return;
    const N = Math.ceil(rw.vw / rw.pitch) + 3;
    if (rw.N === N && rw.pool.length === N) return;
    track.innerHTML = ''; rw.pool = []; rw.N = N;
    for (let s2 = 0; s2 < N; s2++) { const el = document.createElement('div'); el.className = 'rw-card'; el._idx = null; el._key = null; track.appendChild(el); rw.pool.push(el); }
}
// Изредка по карточкам плавно пробегает волна: они чуть приподнимаются, а по каждой скользит едва заметный блик, как по кнопке
function rwRender(pos,audible=false) {
    const n = RL_PATTERN.length, N = rw.N, pitch = rw.pitch, pool = rw.pool;
    if (!N) return;
    let front = null, sig = 1, env = 1;
    if (rw.wave && !rw.spinning) {
        const t = (performance.now() - rw.wave.t0) / rw.wave.dur;
        // волна шире (соседние карточки подпрыгивают почти вместе) и проходит за край; в начале и в конце плавно затухает — без рывка
        if (t < 1) { sig = rw.vw * 0.3; front = -2 * sig + t * (rw.vw + 4 * sig); const sm = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x); env = sm(t / 0.15) * sm((1 - t) / 0.15); }
    }
    const base = Math.floor(pos / pitch), bm = ((base % N) + N) % N;
    for (let s2 = 0; s2 < N; s2++) {
        const idx = base + ((s2 - bm + N) % N), el = pool[s2];
        if (el._idx !== idx) {
            el.hidden=rw.single&&idx!==1;
            const key = RL_PATTERN[((idx % n) + n) % n];
            if (el._key !== key) { el._key = key; el.innerHTML = rwCardInner(key); if(RL_PRIZES[key].item)rwPaintGear(el); el.className = 'rw-card'; el.style.cssText = rwCardStyle(key); el._sh = undefined; }
            else el.classList.remove('rw-focus', 'rw-win');
            el.classList.toggle('rw-flipped', idx === rw.readIndex);
            el._idx = idx;
        }
        let wv = 0, ph = 0;
        if (front !== null) { const d = (idx * pitch - pos + pitch / 2 - front) / sig; wv = Math.exp(-d * d) * env; ph = Math.max(-1, Math.min(1, -d / 1.8)); }
        el.style.transform = `translate3d(${(idx * pitch - pos + RW_GAP / 2).toFixed(2)}px,${(-wv * (rw.ch || 100) * (.006+.024*Math.min(1,Math.max(0,Math.abs((idx+.5)-(pos+rw.vw/2)/pitch)-.42)*2))).toFixed(2)}px,0)`;
        const sh = wv > 0.03 ? wv : 0;
        if (sh > 0 || el._sh !== 0) {
            el._sh = sh;
            el.style.setProperty('--sh', sh.toFixed(2)); el.style.setProperty('--shp', (50 - ph * 40).toFixed(1) + '%');
        }
    }
    rwUpdateFocus(pos,audible);
    rwSyncWheel(pos);
}
// Колесо в шапке крутится вместе с лентой: под верхним указателем всегда сектор той же карточки, что под стрелкой ленты
function rwSyncWheel(pos) {
    const rot = rw.rotorEl || (rw.rotorEl = document.querySelector('#rwWindow .rwp-rotor'));
    if (!rot) return;
    const u = (pos + rw.vw / 2 - RW_GAP / 2) / rw.pitch + 0.5 - (rw.cw / rw.pitch) / 2;
    const deg = -(u / RL_PATTERN.length) * 360;
    rot.style.transform = `rotate(${(deg % 360).toFixed(2)}deg)`;
}
function rwUpdateFocus(pos,audible) {
    const el=rwCenterSlot(pos);
    if(!el)return;
    const now=performance.now(),dt=Math.max(1,now-(rw.lastAimAt||now));
    const u=(pos+rw.vw/2)/rw.pitch;
    const prev=rw.marker;
    rw.marker=u;
    // Одна засечка на проход центра. Небольшой люфт защищает от дрожания пальца
    // при смене направления. Перестройка окна и фоновый ход ленты беззвучны.
    if(rw.tickAt!=null&&Math.abs(prev-rw.tickAt)>.09)rw.tickAt=null;
    // Кадр может закончиться уже за краем карточки. Берём последний пройденный
    // центр, а не центр ближайшей сейчас карточки. Разворот учитываем симметрично.
    const forward=u>prev;
    const center=(forward?Math.floor(u-.5+1e-8):Math.ceil(u-.5-1e-8))+.5;
    const crossed=forward?prev<center-1e-8:prev>center+1e-8;
    if(audible&&crossed&&rw.tickAt!==center&&!rw.single&&!document.hidden){
        rw.tickAt=center;
        // Не воспроизводим очередь пропущенных щелчков при рывке или задержке кадра.
        if(now-(rw.tickTime??-Infinity)>=32){
            rw.tickTime=now;
            AudioFX.playRouletteTick();
        }
    }
    if(dt>=5||!rw.lastAimAt){
        const rate=rw.lastAimAt?Math.abs(pos-rw.lastAimPos)*1000/dt:0;
        rw.lastAimAt=now;rw.lastAimPos=pos;
        rw.aimSpeed+=(rate-rw.aimSpeed)*(1-Math.exp(-dt/85));
    }
    // На большой скорости свет мягко делится между соседями, суммарная яркость
    // не пульсирует. При торможении максимум точно совпадает с центром карточки.
    const fast=Math.min(1,Math.max(0,(rw.aimSpeed/rw.pitch-1)/4));
    for(const card of rw.pool){
        const delta=u-card._idx-.5, distance=Math.abs(delta);
        if(distance>=1){
            if(card._lit){card.style.removeProperty('--aim');card._lit=false}
            continue;
        }
        const x=Math.min(1,distance*rw.pitch/(rw.cw*.5));
        const slow=1-x*x*(3-2*x);
        const blend=1-distance*distance*(3-2*distance);
        const light=((1-fast)*slow+fast*.42*blend).toFixed(3);
        const spot=Math.max(0,Math.min(100,50+100*delta*rw.pitch/rw.cw)).toFixed(1)+'%';
        if(card.style.getPropertyValue('--aim')!==light)card.style.setProperty('--aim',light);
        if(card.style.getPropertyValue('--spot')!==spot)card.style.setProperty('--spot',spot);
        card._lit=true;
    }
    if(el!==rw.focusEl||!el.classList.contains('rw-focus')){
        rw.focusEl?.classList.remove('rw-focus');
        el.classList.add('rw-focus');
        rw.focusEl=el;rw.lastInteract=now;
        if(el._key)rwEl('rwReel').style.setProperty('--reel-light',rwCardColor(el._key));
    }
}
function rwCenterSlot(pos) {
    const idx = Math.floor((pos + rw.vw / 2) / rw.pitch), N = rw.N;
    return rw.pool[((idx % N) + N) % N] || null;
}
// Лента сама очень медленно ползёт влево; её можно прокрутить пальцем или курсором
function rwUnflip() {
    rw.readIndex=null;
    clearTimeout(rw.flipTimer);
    rw.pool.forEach(card => card.classList.remove('rw-flipped'));
}
function rwReadTimeout(){
    clearTimeout(rw.flipTimer);
    rw.vel=0; rw.wave=null;
    rw.resumeAt=performance.now()+7700;
    rw.nextWave=rw.resumeAt+800;
    rw.flipTimer=setTimeout(rwUnflip,7000);
}
function rwIdleLoop(ts) {
    rw.idleRAF = 0;
    const m = rwEl('rouletteModal');
    if (!m || m.classList.contains('hidden') || rw.spinning || rwEl('rwWindow').inert) return;
    // На экранах 90–120 Гц медленной прокрутке не нужен каждый кадр.
    if(rw.single||goalMotion.matches&&!rw.drag&&!rw.vel){rw.wave=null;return}
    if (!rw.drag && Math.abs(rw.vel)<=8 && rw.lastT && ts-rw.lastT<29) {
        rw.idleRAF=requestAnimationFrame(rwIdleLoop);
        return;
    }
    const dt = rw.lastT ? Math.min(50, ts - rw.lastT) : 16; rw.lastT = ts;
    if (rw.wave && performance.now() - rw.wave.t0 > rw.wave.dur) rw.wave = null;
    if (!rw.wave && !rw.drag && ts > (rw.nextWave || 0)) { rw.wave = { t0: performance.now(), dur: 2600 }; rw.nextWave = ts + 6000 + Math.random() * 5000; }   // волна раз в 6–11 секунд
    if (!rw.drag) {
        if (Math.abs(rw.vel) > 8) { rw.pos += rw.vel * dt / 1000; rw.vel *= Math.pow(0.05, dt / 1000); }
        else { rw.vel = 0; if (ts > rw.resumeAt) rw.pos += 16 * dt / 1000; }
        rwRender(rw.pos,rw.vel!==0);
    }
    rw.idleRAF = requestAnimationFrame(rwIdleLoop);
}
goalMotion.addEventListener('change',()=>{
    if(!rwEl('rouletteModal').classList.contains('hidden')&&!rw.spinning&&!rw.prize){
        rw.wave=null;rwRender(rw.pos);rwStartIdle();
    }
});
function rwStartIdle() { if (!rw.idleRAF) { rw.lastT = 0; rw.idleRAF = requestAnimationFrame(rwIdleLoop); } }

function openRoulette(opts) {
    const m=rwEl('rouletteModal');
    if(!m||rw.spinning||rw.prize||BuboStorage.stopped)return;
    if(!route.draw&&!route.pending){
        const index=rwWaiting();
        if(index>=0){
            const [reserved]=route.history.splice(index,1);
            route.draw={...reserved};
            delete route.draw.waiting;
            if(!StorageManager.saveLocal()){
                route.draw=null;route.history.splice(index,0,reserved);return;
            }
        }
    }
    if(route.draw&&!Object.hasOwn(RL_PRIZES,route.draw.key)){
        BuboStorage.freeze('В этой версии нет сохранённого приза. Запись оставлена без изменений.');
        return;
    }
    medals.defer();
    AudioFX.resume();
    const vic = rwEl('rwVictory');
    if (vic) vic.classList.toggle('hidden', !(opts && opts.victory));
    rwUnflip();
    rw.spinning = false; rw.prize = null; rw.drag = null; rw.vel = 0;
    const res = rwEl('rwResult'); if (res) res.classList.add('hidden');
    const reel = rwEl('rwReel'); if (reel) reel.classList.remove('rw-done');
    m.classList.remove('hidden');
    if (AudioFX.mode !== 'victory') AudioFX.setMode('victory', { fade: true });   // в рулетке — её музыка (и когда зашли из меню)
    rwEl('rwWindow').scrollTop=0;
    rw.orders=[[],[]];
    rw.finishCity=opts?.finishCity ?? null;
    rwMode(route.draw ? !!route.draw.gold : route.pending ? route.gold.pending : opts?.gold ?? false);
    rw.wave = null; rw.nextWave = performance.now() + 2500;
    if (!rw.pos) rw.pos = Math.random() * RL_PATTERN.length * rw.pitch;
    rwEl('rwWindow').inert=false;
    rwEl('rwArchive').classList.add('hidden');
    const saved = route.draw?.key || (route.pending && route.prize);
    if(route.draw?.overflow&&opts?.fromVictory&&RL_PATTERN.includes(saved)){
        rwAnimatePrize(saved);
    }else if (saved && Object.hasOwn(RL_PRIZES,saved)) {
        rw.prize = saved;
        requestAnimationFrame(() => { rwLayout(); rwShowResult(rw.prize); });
    } else requestAnimationFrame(() => { rwLayout(); rwStartIdle(); });
}
function closeRoulette() {
    if (rw.spinning || rw.prize) return;
    if (rwEl('rwWindow').inert) { rwHideHistory(); return; }   // приз нужно забрать
    const m = rwEl('rouletteModal'); if (m) m.classList.add('hidden');
    medals.resume();
    if (AudioFX.mode === 'victory' || AudioFX._pendMode === 'victory') AudioFX.setMode('menu', { fade: true });
}
function spinRoulette() {
    if (BuboStorage.stopped || rw.spinning || rw.prize || route.draw || rwEl('rwWindow').inert || rwBalance() <= 0) return;
    const viewport = rwEl('rwReel'); if (!viewport) return;
    AudioFX.resume();
    if(!gameActive)checkDailyReset();
    if(rw.gold?rw.month!==goldStamp():Object.keys(NORMAL_WEIGHTS).some(k=>rwAvailablePrize(k)!==RL_PATTERN.includes(k))){
        rwMode(rw.gold);rwLayout();
        // При смене дня сначала показываем обновлённый набор, затем подтверждаем выбор.
        return;
    }
    const prizeKey = rwPickPrize();
    if(!prizeKey){rwUpdateUI();return;}
    // Списание и конкретный приз записываются вместе до первого кадра вращения.
    const old={gold:{...route.gold},regular:rouletteSpins};
    try{
        BuboStorage.transaction(()=>{
            if(rw.gold){
                if(!useGold())throw Error('Нет золотого вращения');
            }else rouletteSpins--;
            const city=rw.gold===finishIsGold ? rw.finishCity : null;
            route.draw={key:prizeKey,at:Date.now(),city,gold:rw.gold};
            if(!StorageManager.saveLocal())throw Error('Вращение не сохранено');
        });
    }catch(error){
        route.gold=old.gold;rouletteSpins=old.regular;route.draw=null;
        if(!BuboStorage.stopped)throw error;
        return;
    }
    rwAnimatePrize(prizeKey);
}
// Приз уже определён и записан. Повторный запуск анимации ничего не списывает.
function rwAnimatePrize(prizeKey){
    const viewport=rwEl('rwReel');
    rwUnflip();
    rw.spinning = true; rw.drag = null; rw.vel = 0;
    rw.tickAt=null;rw.tickTime=null;
    { const w = rwEl('rwWindow'); if (w) w.classList.add('rw-is-spinning'); }
    const spin = rwEl('rwSpinBtn'), lbl = rwEl('rwSpinLabel'), sub2 = rwEl('rwSpinSub');
    if (spin) spin.disabled = true;
    if (lbl) lbl.innerText = 'КРУТИТСЯ...';
    if (sub2) sub2.innerText = 'УДАЧИ!';
    rwUpdateUI();
    rwLayout();
    const idxs = RL_PATTERN.map((k, i) => k === prizeKey ? i : -1).filter(i => i >= 0);
    const target = idxs[Math.floor(Math.random() * idxs.length)];
    const pitch = rw.pitch, patW = RL_PATTERN.length * pitch, vw = rw.vw;
    const cTarget = (target+.5)*pitch;
    const pos0 = ((rw.pos % patW) + patW) % patW;
    rw.pos = pos0; rwRender(pos0);
    const d0 = (((cTarget - vw / 2 - pos0) % patW) + patW) % patW;
    const T = RL_SPIN_T, t1 = RL_FAST_T, vTarget = 1700;
    const rot = Math.max(d0 < 1500 ? 1 : 0, Math.round((vTarget * (t1 + (T - t1) / 3) - d0) / patW));
    const D = d0 + rot * patW;
    const v0 = D / (t1 + (T - t1) / 3);
    const startT = performance.now();
    const frame = (now) => {
        const quiet=goalMotion.matches||document.hidden||rw.single;
        const t = quiet?T:Math.max(0,(now-startT)/1000);
        let dist;
        if (t <= t1) dist = v0 * t;
        else { const u = Math.min(1, (t - t1) / (T - t1)); dist = v0 * t1 + v0 * (T - t1) / 3 * (1 - Math.pow(1 - u, 3)); }
        // Расстояние считаем в исходных карточках, а центр — в текущих размерах ленты.
        const center = t>=T ? Math.round((pos0+D+vw/2)/pitch-.5)+.5 : (pos0+dist+vw/2)/pitch;
        const pos = (rw.single?1.5:center) * rw.pitch - rw.vw / 2;
        rw.pos = pos;
        rwRender(pos,!quiet);
        if (t < T) { requestAnimationFrame(frame); return; }
        const best = rwCenterSlot(pos);
        if (best) best.classList.add('rw-win');
        viewport.classList.add('rw-done');
        rw.spinning = false; rw.prize = prizeKey;
        { const w = rwEl('rwWindow'); if (w) w.classList.remove('rw-is-spinning'); }
        AudioFX.playRouletteWin();
        PrizeReveal.highlight(best,prizeKey);
        setTimeout(()=>rwShowResult(prizeKey,rwCenterSlot(rw.pos)),matchMedia('(prefers-reduced-motion: reduce)').matches?80:302);
    };
    requestAnimationFrame(frame);
}
// Результат выбирается один раз до начала анимации. История не выдаёт приз повторно.
const rwPhysical = key => ['pass','pass4','passTeam','bar','discTeam'].includes(key);
const rwTitles = { ...Object.fromEntries(rwWardrobe.map(it=>[it.id,it.name])),
    ...Object.fromEntries(Object.entries(GOLD_ITEMS).map(([id,[title]])=>[id,title])),
    pass:'Проходка на квиз для 1 человека', pass4:'Проходка на квиз для 4 человек', passTeam:'Проходка на всю команду',
    bar:'Сертификат в бар', discTeam:'Скидка для команды', life:'+1 жизнь', hearts:'6 жизней',
    shield:'Щит', speed:'Ускорение', slow:'Замедление', shazam:'ШАЗАМ',
    wings:'Лёгкие крылья',seeker:'Искатель сокровищ',breath:'Второе дыхание',
    coins700:'700 монет',coins500:'500 монет',coins1000:'1 000 монет',coins2000:'2 000 монет',
    coins200:'200 монет', coins350:'350 монет', coins100:'100 монет', coins150:'150 монет', coins:'300 монет', a1:'+1 попытка', stamina:`+${MAX_STAMINA_STEP}% к запасу сил`
};
// История хранит только код приза. Ранее прибавка была другой.
function rwHistoryTitle(key){
    return key==='stamina'?'Прибавка к запасу сил':rwTitles[key];
}
function rwDate(at) {
    return new Date(at).toLocaleString('ru-RU',{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'});
}
function rwArtwork(key) {
    const p = RL_PRIZES[key];
    return `<div class="pr-art" aria-hidden="true">${p.item?rwGearIcon(key):`<i class="fa-solid ${p.icon}"></i>`}<span>✦</span><span>✦</span><span>✦</span><span>✦</span></div>`;
}
function rwPresent(record, archived=false) {
    const {key,at,city} = record, p = RL_PRIZES[key], special = rwPhysical(key);
    const res = rwEl('rwResult'), card = rwEl('rwResCard');
    rwEl('rwWindow').inert = true;
    rwEl('rwArchive').classList.add('hidden');
    card.style.setProperty('--tone',p.col);
    card.dataset.wheel=record.gold?'gold':'normal';
    const description = {
        life:'Одно дополнительное сердце для полёта.',
        stamina:`Запас сил вырастет на ${MAX_STAMINA_STEP}% и сразу заполнится. Бонус останется на всех картах до конца попытки.`,
        a1:key==='a1'&&pfAwards.canReserve()?'Добавится в запас и сохранится после полуночи.':'Запас полон. Дополнительная попытка действует до полуночи.',
        hearts:'Получишь 6 полных сердец. Остаток и лимит в 6 сердец сохранятся на всех картах до конца попытки.'
    };
    const extra = key==='bar' ? '1000 ₽' : key==='discTeam' ? '−50%' : p.sub.split(' · ')[0];
    const sourceCity=CITIES.find(c=>c.id===city)||CITY_CATALOG[city];
    const held=p.inv&&invCount(p.inv)>=INV_MAX;
    const mode=archived?(record.waiting?'wait':'history'):rwAwardState(key);
    const notes = special ? 'Карточка хранится на этом устройстве. Выдача приза пока недоступна.' :
        mode==='wait'?'Сейчас нет места. Когда оно освободится, зайди в рулетку и забери приз без нового вращения.':
        mode==='coins100'?'Такая вещь уже есть. Получишь за неё 100 монет.':
        mode==='turn'?'Все фигурки собраны. Вместо искателя получишь ещё одно вращение.':
        archived ? 'Бонус начислен в момент получения.' :
        held?'Все три заряда на месте. Выигранный заряд добавится, когда потратишь один.':description[key] || p.desc;
    card.innerHTML = `<div class="pr-kicker">${archived?'Из истории выигрышей':'Твой выигрыш'}</div>
        ${rwArtwork(key)}
        <h2 id="prTitle">${archived?rwHistoryTitle(key):rwTitles[key]}</h2>
        ${special ? '<div class="pr-rarity">'+extra+'</div>' : ''}
        <div class="pr-note">${notes}</div>
        <div class="pr-meta"><span><i class="fa-solid ${sourceCity?'fa-'+sourceCity.icon:'fa-dice'}" aria-hidden="true"></i>${sourceCity?.name||(record.gold?'Золотая рулетка':'Рулетка')}</span><b aria-hidden="true"></b><time></time></div>
        <button type="button" class="btn-bubo pr-action" id="${archived?'rwToList':'rwClaimBtn'}"><i class="fa-solid ${archived?'fa-arrow-left':special?'fa-bookmark':'fa-gift'}"></i>${archived?'К истории':special?'Сохранить в истории':mode==='wait'?'Отложить приз':'Забрать приз'}</button>`;
    rwPaintGear(card);
    res.classList.remove('hidden');
    card.scrollTop = 0;
    const line=card.querySelector('.pr-meta'), time=line.querySelector('time'), date=new Date(at);
    const long=date.toLocaleDateString('ru-RU',{year:'numeric',month:'long',day:'numeric'}).replace(/\s*г\.$/,'');
    const hm=date.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});
    time.dateTime=date.toISOString();time.title=rwDate(at);
    const fit=()=>{
        line.classList.remove('short');
        time.textContent=long+', '+hm;
        if(line.scrollWidth>line.clientWidth+1||line.querySelector('span').offsetWidth+time.offsetWidth+26>line.clientWidth){
            line.classList.add('short');
            time.textContent=date.toLocaleDateString('ru-RU')+'  '+hm;
        }
    };
    fit();document.fonts.ready.then(()=>{if(line.isConnected)fit()});
    card._fitMeta?.disconnect();
    card._fitMeta=new ResizeObserver(()=>{if(line.isConnected)fit()});
    card._fitMeta.observe(line);
    const action = card.querySelector('button');
    action.addEventListener('click',archived ? rwShowHistory : claimRoulettePrize,{once:true});
    action.focus({preventScroll:true});
}
function rwShowResult(key,source=null) {
    if (!key || rw.prize!==key) return;
    if (!route.draw) route.draw={key,at:Date.now(),city:route.pendingId};
    const start=PrizeReveal.origin(key,source);
    rwPresent(route.draw);
    PrizeReveal.open(start,key);
    if(source&&!document.hidden)Haptics.powerup();
}
function rwShowHistory() {
    if (rw.spinning || rw.prize) return;
    PrizeReveal.clear();
    rwEl('rwResult').classList.add('hidden');
    rwEl('rwWindow').inert = true;
    rw.drag=null;rw.vel=0;
    const box=rwEl('rwArchive'), list=rwEl('rwList');
    // После просмотра отдельной записи сохраняем тот же список, фокус и прокрутку.
    if(rw.historyFocus?.isConnected){
        box.classList.remove('hidden');
        rw.historyFocus.focus({preventScroll:true});
        rw.historyFocus=null;
        return;
    }
    const title=rwEl('rwLogTitle');
    if (!title.previousElementSibling.matches('.gd-hero')) title.insertAdjacentHTML('beforebegin',goldEmblem('trophy'));
    list.innerHTML=route.history.map(({key,at,waiting},index)=>{
        if(!Object.hasOwn(RL_PRIZES,key))return '';
        const prize=RL_PRIZES[key];
        return `<button data-win="${index}" style="--tone:${prize.col}">${prize.item?rwGearIcon(key):`<i class="fa-solid ${prize.icon}"></i>`}<span><b>${rwHistoryTitle(key)}</b><small>${waiting?'Ждёт места · ':''}${rwDate(at)}</small></span><i class="fa-solid fa-chevron-right"></i></button>`;
    }).join('') || '<p>Здесь появятся твои призы после первого вращения.</p>';
    rwPaintGear(list);
    box.classList.remove('hidden');
    list.scrollTop=0;
    list.focus({preventScroll:true});
}
function rwHideHistory() {
    if (rw.prize || rw.spinning) return;
    rwEl('rwArchive').classList.add('hidden');
    rwEl('rwResult').classList.add('hidden');
    rwEl('rwWindow').inert=false;
    rw.historyFocus=null;
    rwEl('rwHistoryBtn').focus({preventScroll:true});
    rwStartIdle();
}
function rwGrant(key,p){
    if(p.look){
        const profile=pfGet();
        if(!profile)throw Error('Нет профиля для награды');
        receiveClothes(profile,[key]);
        pfStore(PF_KEY,profile);
    }
    if(p.attempts&&attempts<99&&!pfAwards.addReserve()){
        attempts++;zeroDay=failedTopic='';
    }
    if(p.inv)invAdd(p.inv);
    if(key==='wings'||key==='seeker')runHelp[key]=true;
    if(key==='breath')runHelp.breath='ready';
    if(p.extraSpin)rouletteSpins+=p.extraSpin;
    if(p.coins)coinsAdd(p.coins);
    if(key==='hearts'||key==='life')grantHeartBonus(key);
    if(key==='stamina'){maxStamina+=MAX_STAMINA_STEP;stamina=maxStamina;}
}
function claimRoulettePrize() {
    if(rwEl('rwClaimBtn')?.disabled)return;
    const key = rw.prize;
    if (!key) return;
    const p = RL_PRIZES[key];
    if (!route.draw || route.draw.key!==key || BuboStorage.stopped) return;
    if(p.look&&!pfGet())return;
    if(!gameActive)checkDailyReset();
    const completedCity=route.draw.city!=null, paidGold=!!route.draw.gold;
    const before={attempts,zeroDay,failedTopic,rouletteSpins,lives,maxLives,sixHeartRun,stamina,maxStamina,help:{...runHelp}};
    const previous={...route,history:route.history.slice(),gold:{...route.gold}};
    const outfit=collected.newOutfit, unseen=collected.quiz?.unseen;
    const mode=rwAwardState(key);
    try{
        BuboStorage.transaction(()=>{
            if(mode==='give')rwGrant(key,p);
            if(mode==='coins100')coinsAdd(RL_PRIZES[mode].coins);
            if(mode==='turn')rouletteSpins++;
            const record=mode==='coins100'?{...route.draw,key:mode}:route.draw;
            if(mode!=='wait')BuboStorage.setItem('bubo_last_prize',record.key+':'+Date.now());
            route.history.unshift(mode==='wait'?{...record,waiting:true}:record);
            if(route.draw.overflow&&unseen)delete collected.quiz.unseen;
            route.draw=null;
            if(completedCity&&route.pending)cityClaimed();
            if(!StorageManager.saveLocal())throw Error('Награда не сохранена');
        });
    }catch(error){
        ({attempts,zeroDay,failedTopic,rouletteSpins,lives,maxLives,sixHeartRun,stamina,maxStamina,help:runHelp}=before);
        Object.assign(route,previous);
        collected.newOutfit=outfit;
        if(unseen)collected.quiz.unseen=true;
        invRender();shopSyncBtn();updateHUDAll();
        BuboStorage.freeze('Не удалось записать приз. Загрузи сохранение и забери его ещё раз.');
        return;
    }
    PrizeReveal.clear();
    if(p.look)pfPlateSync();
    updateAttemptsHUD();updateLivesHUD();updateStaminaHUD();
    if(mode!=='wait'&&!rwPhysical(key))AudioFX.playCredit(paidGold);
    rwEl('rwResult').classList.add('hidden');
    rwEl('rwWindow').inert = false;
    const reel = rwEl('rwReel'); if (reel) reel.classList.remove('rw-done');
    rw.pool.forEach(el => el.classList.remove('rw-win', 'rw-focus'));
    rw.prize = null; rw.resumeAt = performance.now() + 800;
    rwMode(rw.gold);rwLayout();
    updateMenuVisibility();
    if (completedCity) { closeRoulette(); openCities(true); }
    else rwStartIdle();
}
function initRouletteUI() {
    try { rwBuildWheel(); } catch (e) {}
    const on = (id, fn) => { const el = rwEl(id); if (el) el.addEventListener('click', (e) => { e.stopPropagation(); fn(); }); };
    on('openRouletteBtn', () => openRoulette({gold:!rouletteSpins&&goldCount()>0}));
    on('closeRouletteBtn', closeRoulette);
    on('rwLaterBtn', closeRoulette);
    rwEl('wheelModes').onclick=e=>{
        const b=e.target.closest('button');
        if(!b||rwModeLocked())return;
        const gold=b.dataset.wheel==='gold';
        if(rw.gold!==gold)rw.orders[Number(gold)]=[];
        rwMode(gold);
        rwLayout();
    };
    on('rwSpinBtn', spinRoulette);
    const logList=rwEl('rwList');
    logList.tabIndex=0;
    logList.setAttribute('role','region');
    logList.setAttribute('aria-labelledby','rwLogTitle');
    rwEl('rouletteModal').addEventListener('keydown',e=>{
        if(e.key!=='Escape'||e.repeat||rw.spinning||rw.prize||!rwEl('rwWindow').inert)return;
        e.preventDefault();
        e.stopPropagation();
        if(rw.historyFocus)rwShowHistory();else rwHideHistory();
    });
    const fadeHistory=()=>{
        logList.style.setProperty('--fade-top',logList.scrollTop>1?'18px':'0px');
        logList.style.setProperty('--fade-bottom',logList.scrollHeight-logList.clientHeight-logList.scrollTop>1?'22px':'0px');
    };
    logList.addEventListener('scroll',fadeHistory,{passive:true});
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(fadeHistory).observe(logList);
    on('rwHistoryBtn',rwShowHistory);
    on('rwHistoryClose',rwHideHistory);
    on('rwLogBack',rwHideHistory);
    rwEl('rwList').addEventListener('click',e=>{
        const entry=e.target.closest('[data-win]');
        if(entry && !rw.prize){
            rw.historyFocus=entry;
            rwPresent(route.history[Number(entry.dataset.win)],true);
        }
    });
    const vp = rwEl('rwReel');
    if (vp) {
        const zoom = () => Math.min(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--menu-zoom')) || 1, 1.1);
        vp.addEventListener('pointerdown', (e) => {
            if (rw.spinning || rw.prize) return;
            if (e.isPrimary===false || e.button!==0) return;
            if(rw.readIndex!=null)clearTimeout(rw.flipTimer);
            rw.moved = false;
            if(rw.single)return;
            try { vp.setPointerCapture(e.pointerId); } catch (err) {}
            rw.drag = { x: e.clientX, pos: rw.pos, lastX: e.clientX, lastT: performance.now(), z: zoom() }; rw.vel = 0;
            vp.classList.add('rw-grab'); rwStartIdle();
        });
        vp.addEventListener('pointermove', (e) => {
            const d = rw.drag; if (!d) return;
            const now = performance.now();
            if (!rw.moved && Math.abs(e.clientX-d.x)<6) return;
            rw.moved=true;
            rw.pos = d.pos - (e.clientX - d.x) / d.z;
            const dtm = Math.max(1, now - d.lastT);
            rw.vel = rw.vel * 0.6 + ((d.lastX - e.clientX) / d.z / dtm * 1000) * 0.4;
            d.lastX = e.clientX; d.lastT = now;
            rwRender(rw.pos,true);
        });
        const endDrag = () => {
            if (!rw.drag) return;
            rw.drag = null; vp.classList.remove('rw-grab');
            rw.vel = Math.max(-1800, Math.min(1800, rw.vel));
            if(rw.readIndex!=null)rwReadTimeout();
            else rw.resumeAt = performance.now() + 1800;
        };
        vp.addEventListener('pointerup', endDrag); vp.addEventListener('pointercancel', endDrag); vp.addEventListener('lostpointercapture', endDrag);
        vp.addEventListener('click', (e) => {
            rw.lastInteract = performance.now();
            if (rw.moved || rw.spinning || rw.prize) return;
            // После захвата указателя браузер может отправить click самой ленте.
            const card = document.elementFromPoint(e.clientX,e.clientY)?.closest('.rw-card');
            if (!card || !vp.contains(card)) return;
            const on = !card.classList.contains('rw-flipped');
            rwUnflip();
            if (!on) return;
            rw.readIndex=card._idx;
            card.classList.add('rw-flipped');
            rwReadTimeout();
        });
        vp.addEventListener('pointerdown', () => { rw.lastInteract = performance.now(); });
    }
    rwUpdateUI();
}


// Колесо в шапке: сектора берутся из тех же карточек и цветов, что и лента
function rwBuildWheel() {
    const rot = document.querySelector('#rwWindow .rwp-rotor'); if (!rot) return;
    const n = rw.single?8:RL_PATTERN.length, P = (r, a) => [(50 + r * Math.sin(a)).toFixed(2), (50 - r * Math.cos(a)).toFixed(2)];
    const dark = (h, k) => { const v = parseInt(h.slice(1), 16); return 'rgb(' + [v >> 16, (v >> 8) & 255, v & 255].map(c => Math.round(c * k)).join(',') + ')'; };
    let s = '';
    for (let i = 0; i < n; i++) {
        const col = rwCardColor(RL_PATTERN[i%RL_PATTERN.length]), a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2;
        const ring = (ro, ri, fill) => { const o0 = P(ro, a0), o1 = P(ro, a1), i1 = P(ri, a1), i0 = P(ri, a0); return `<path d="M${o0} A${ro} ${ro} 0 0 1 ${o1} L${i1} A${ri} ${ri} 0 0 0 ${i0} Z" fill="${fill}" stroke="#1d0936" stroke-width="0.35"/>`; };
        s += ring(40, 31, dark(col, 0.95)) + ring(31, 21, dark(col, 0.55));
    }
    rot.innerHTML = s;
}
// Победа (100%): попытка не тратится, даём вращение рулетки и показываем окно «Победа» (рулетка — по кнопке)
function triggerVictory() {
    gameActive = false; waitingFirstTap = false;
    const session=collected.quiz;
    const key=!!session?.keyCuePending, level=!!session?.levelReward;
    if(key)delete session.keyCuePending;
    StorageManager.save();
    returnToHome();
    AudioFX.setMode('victory');
    if(key||level)progressFeedback(key,level);
    else { Haptics.powerup(); AudioFX.playLevelUp(); }
    openVictoryModal();
}
function vicSpinsWord(n) { return n + ' ' + ruPlural(n, ['вращение', 'вращения', 'вращений']); }
function vicUpdate() {
    const n = finishIsGold ? goldCount() : rouletteSpins, btn = rwEl('vicSpinBtn');
    const full=!!route.draw?.overflow;
    rwEl('vicHomeBtn').hidden=full;
    let hint=rwEl('vicGoldFull');
    if(full&&!hint){
        hint=document.createElement('div');
        hint.id='vicGoldFull';
        hint.textContent='Запас полон. Новое вращение разыграем сразу.';
        btn.before(hint);
    }
    if(hint)hint.hidden=!full;
    rwEl('vicHomeBtn').querySelector('span').textContent=collected.quiz?.award?.practice?'В МЕНЮ · ТРЕНИРОВКА':'В МЕНЮ · ВРАЩЕНИЕ СОХРАНИТСЯ';
    rwEl('vicSpinLabel').innerText = finishIsGold?'ЗОЛОТАЯ РУЛЕТКА':'ОБЫЧНАЯ РУЛЕТКА';
    if (btn) { btn.hidden=!!collected.quiz?.award?.practice;btn.disabled = (!full&&n<=0) || btn.hidden; btn.classList.toggle('opacity-50', btn.disabled); }
}
function vicConfetti(on,layer=rwEl('vicConfetti'),gilded=false) {
    if (!layer) return;
    layer.innerHTML = '';
    if (!on || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cols = gilded?['#ffcc42','#ffe993','#e9ae2f','#ffdf63','#fff0a5','#f8c13a']:['#FE7600', '#FFD35A', '#A855F7', '#38BDF8', '#F43F5E', '#4ADE80', '#FFFFFF'];
    const N = (typeof gfxQuality !== 'undefined' && gfxQuality === 'low') ? 24 : 46;
    for (let i = 0; i < N; i++) {
        const c = document.createElement('i');
        c.className = 'wc';
        const w = 7 + Math.random() * 7, h = Math.random() < 0.5 ? w : w * 0.45;
        c.style.cssText = `left:${(Math.random() * 100).toFixed(1)}%;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;background:${cols[i % cols.length]};border-radius:${Math.random() < 0.3 ? '50%' : '2px'};` +
            `--d:${(3.4 + Math.random() * 3).toFixed(2)}s;--delay:${(-Math.random() * 6).toFixed(2)}s;--dx:${((Math.random() - 0.5) * 140).toFixed(0)}px;--r:${(360 + Math.random() * 720).toFixed(0)}deg;`;
        layer.appendChild(c);
    }
}
function openVictoryModal() {
    clearBonusBanners();
    medals.defer();
    document.getElementById('pfLvUp')?.remove();
    const m = rwEl('winModal'); if (!m) return;
    m.classList.remove('hidden');
    vicUpdate(); vicConfetti(true);
    showCityResult();
    medals.place();
    rwEl('vicNewGameBtn').hidden = true;
    // кнопки срабатывают не сразу: игрок ещё тапает по экрану после полёта и мог случайно нажать «Вращать рулетку»
    m.__lockUntil = performance.now() + 1000;   // кнопки выглядят как обычно, но первую 1 с не нажимаются
    if(!goalMotion.matches){
        m.animate([{opacity:0},{opacity:1}],{duration:250,easing:'ease-out'});
        if(blitzFrame)rwEl('winWindow').animate([
            {translate:'0 84vh',easing:'cubic-bezier(.16,.76,.27,1)'},
            {translate:'0 -5px',offset:.78,easing:'ease-out'},
            {translate:'0 0'}
        ],{duration:460});
    }
}
function closeVictoryModal() {
    if(!route.draw?.overflow&&collected.quiz?.unseen){delete collected.quiz.unseen;StorageManager.saveLocal()}
    const m = rwEl('winModal'); if (m) m.classList.add('hidden');
    vicConfetti(false);
    medals.place();queueMicrotask(medals.resume);
}
// Системный «Назад» доступен и в первую секунду, пока смена режима ещё в очереди.
function spinFromVictory(){
    if(rw.spinning||rw.prize||rwEl('winModal').classList.contains('hidden'))return;
    if(!route.draw&&(finishIsGold?goldCount():rouletteSpins)<=0)return;
    closeVictoryModal();
    openRoulette({gold:finishIsGold,finishCity:CITIES[route.current].id,fromVictory:true});
}
function leaveVictoryForMenu() {
    if(route.draw?.overflow)return spinFromVictory();
    closeVictoryModal();
    if ((AudioFX._pendMode || AudioFX.mode) === 'victory') AudioFX.setMode('menu');
    updateMenuVisibility();
}
(function initVictoryUI() {
    const on = (id, fn) => { const el = rwEl(id); if (el) el.addEventListener('click', (e) => { e.stopPropagation(); const m = rwEl('winModal'); if (m && m.__lockUntil && performance.now() < m.__lockUntil) return; fn(); }); };
    on('vicSpinBtn', spinFromVictory);
    on('vicNewGameBtn', () => {
        if(route.draw?.overflow)return spinFromVictory();
        closeVictoryModal();openCities();
    });
    on('vicHomeBtn', leaveVictoryForMenu);
})();

// Браузеры разрешают звук только после действия пользователя (касание, клик, клавиша).
