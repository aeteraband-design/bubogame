// Вызвать для 'all' и 'internet' на двух разных чистых локальных гостевых профилях.
// После пропуска урока и закрытия целей меняет сохранение, включая счётчики медалей.
// await page.evaluate(require('./tests/check-extra-figures.cjs'), {id:'internet'})
// Для настоящего F5 передать {id,phase:'prepare'}, перезагрузить и вызвать с {id,phase:'verify'}.
module.exports = async function checkExtraFigures({id='all',phase='run'}={}) {
    function check(ok, label) { if (!ok) throw Error(id+' — '+label); }
    const extra=['all','internet'];
    const other=extra.find(key=>key!==id);
    const stock=()=>shopStock().sold.seeker||0;
    const shop=SHOP_ITEMS.find(it=>it.key==='seeker');
    const awards=()=>pfLoad('bubo_medals_v2',{got:{},counts:{}});
    function expect(n, count, got=false) {
        const s=awards();
        check((s.counts[n]||0)===count && !!s.got[n]===got,
            '№'+n+' ожидалось '+[count,got]+', получено '+[s.counts[n],!!s.got[n]]);
    }
    function select(key) {
        chooseCity(0,false,key);
        check(selectedTopic()===key && collected===PairBook.get(0,key,false),'Выбор темы '+key);
    }
    function seed(key, count) {
        Object.assign(GemBook.data(key),{units:GemBook.unit*count/100,opened:count===100});
    }
    const gate=()=>({x:owl.x+160,top:100,width:70,gap:200});
    function gearState(owned, left=0) {
        const m=GemBook.data(id), p=wardrobeFindStats()[id], item=collectionGear.theme(id);
        check(m.stars===100 && !!m.granted===owned && !!m.due!==owned && p.count===100 &&
            p.owned===owned && !!p.due!==owned && p.left===left && p.picked===Number(owned) &&
            ownsLook(pfGet(),item)===owned && !StarBook.check(true),'Право на вещь и её получение');
        check(wardrobeGoal(id) && wardrobeGoal(id,true) && StarBook.hint(id) &&
            !StarBook.progress(other).owned && !StarBook.progress(other).due &&
            !GemBook.data(other).stars,'Награды раздельны по темам');
    }
    function missGear() {
        const p=gate();
        check(StarBook.spawn(p) && p.pickup?.type==='wardrobeFind' && p.pickup.findTopic===id &&
            !StarBook.spawn(gate()),'Один значок нужной темы');
        StarBook.pass(p);
        StarBook.pass(p);
        check(p.pickup.missed && !StarBook.collect(p.pickup),'Пропуск, повтор события и поздний подбор');
        gearState(false,10);
    }
    function collectGear() {
        const key=collectionGear.theme(id).id, count=GemBook.count(), seeker=runHelp.seeker;
        for (let n=1;n<10;n++) {
            const p=gate();
            check(!StarBook.spawn(p),'Слишком ранний возврат в проёме '+n);
            StarBook.pass(p);
            check(StarBook.progress(id).left===10-n,'Отсчёт проёмов');
        }
        const p=gate();
        check(StarBook.spawn(p),'В десятом проёме значок вернулся');
        const it=p.pickup;
        check(!StarBook.collect({...it,findTopic:other}) && !StarBook.collect({...it,findNumber:1}),
            'Нет выдачи по соседней теме и пропущенному значку');
        it.collected=true;
        check(StarBook.collect(it) && it.paidFind && !StarBook.collect(it) && !StarBook.spawn(gate()),
            'Подбор ровно один раз');
        const stats=wardrobeFindStats()[id];
        check(stats.shown===2 && stats.missed===1 && FlightRing.state().prize===key &&
            pfGet().ownedLooks.filter(v=>v===key).length===1 && newClothes(pfGet()).includes(key) &&
            runHelp.seeker===seeker && GemBook.count()===count && !coinsGet(),'Вещь без кристаллов, монет и расхода Искателя');
        gearState(true);
    }
    // Один и тот же бросок между обычной и удвоенной вероятностью.
    function token(seconds=32) {
        const s=FlightRing.state();
        FlightDice.init(s,42).find=682;
        collected.relicLuck=.5;
        questionClock=0;
        relicClock=seconds;
        return flightGoalToken();
    }
    function collect() {
        const pipe={x:owl.x+160,top:100,width:70,gap:200};
        spawnPipeItem(pipe,'relic0');
        const it=pipe.pickup;
        check(it?.gemId && items.includes(it),'Кристалл с номером полёта');
        it.collected=true;
        collectFlightExtra(it);
        check(it.paidGem,'Подбор записан');
        return it.gemId;
    }

    check(['127.0.0.1','localhost','[::1]'].includes(location.hostname) && !BuboStorage.activeVkId &&
        !gameActive && !tutorialSession && !BuboStorage.stopped && pfGet()?.tutorialSkipped &&
        !PG.xp && !PS.q && !PS.att && !coinsGet() && !route.pending && !route.draw &&
        extra.includes(id) && ['run','prepare','verify'].includes(phase) &&
        FLIGHT_GOAL===100 && CRYSTAL_GOAL===100 && !previewAllFigures(),
        'Нужен одноразовый местный профиль после пропуска урока и обычные дистанции');
    await qzLoadBank();
    const figures=PairBook.topics().filter(hasTopicFigure);
    const base=figures.filter(key=>!extra.includes(key));
    check(figures.length===26 && new Set(figures).size===26 && FIGURE_TOPICS.length===26 &&
        base.length===24 && FLIGHT_TOPICS.length===24 && base.every(key=>FLIGHT_TOPICS.includes(key)) &&
        figures.every(key=>hasTopicGear(key) && collectionGear.theme(key)?.collection===key) &&
        new Set(figures.map(key=>collectionGear.theme(key).id)).size===26,'26 фигурок, 26 вещей, 24 темы карт');
    check(Object.keys(wardrobeFindStats()).length===26 && figures.every(key=>key in wardrobeFindStats()),
        'Счётчики вещей всех 26 тем');
    for (const key of extra) {
        const item=collectionGear.theme(key);
        check(item.id==='treasure-'+key && item.slot===(key==='all'?'hat':'glasses') &&
            item.exclusive && WARDROBE[item.slot].includes(item) && !Object.values(LOOKS).flat().some(it=>it.id===item.id) &&
            !collectionGear.goldKeys.some(k=>collectionGear.gold(k).id===item.id),
            'Уникальная вещь вне магазина и золотой рулетки для '+key);
    }

    if (phase!=='verify') {
        check(!stock() && !runHelp.seeker && !Object.keys(awards().got).length &&
            figures.every(key=>!GemBook.count(key) && !GemBook.data(key).stars),'Нужен чистый профиль');
        select(id);
        check(GemBook.eligible() && !GemBook.full() && !shop.can() && shopPrice(shop,shopStock())===150 &&
            shopLeft('seeker',shopStock())===1,'Искатель стоит 150, доступна одна покупка');
        coinsAdd(149);
        openShop();
        try {
            check(!document.querySelector('#shGrid button[data-sh="seeker"]') && !stock() && !runHelp.seeker,
                '149 монет недостаточно');
        } finally { closeShop(); }
        coinsAdd(1);
        // До полной коллекции не хватает только новой фигурки. Выбрана соседняя полная тема.
        for (const key of figures) seed(key,key===id?98:100);
        select(other);
        rwMode(false);
        check(!GemBook.eligible() && !!shop.can() && rwNeedsCrystals() && rwAvailablePrize('seeker') &&
            RL_PATTERN.includes('seeker') &&
            rwAwardState('seeker')==='give','Лавка зависит от выбранной темы, рулетка от всей коллекции');
        openShop();
        try {
            check(coinsGet()===150 && shopLeft('seeker',shopStock())===1 &&
                !document.querySelector('#shGrid button[data-sh="seeker"]'),
                'При 100/100 нельзя купить Искатель даже с деньгами и товаром в наличии');
        } finally { closeShop(); }
        for (const key of figures) seed(key,0);
        select(id);

        const m=GemBook.data(id);
        m.stars=99;
        const before=StarBook.progress(id);
        check(before.count===99 && before.needed===1 && !before.owned && !before.due && !StarBook.check(true) &&
            !StarBook.spawn(gate()),'При 99 звёздах до финиша нет выдачи без лётных очков');
        const finish={question:100,quiz:{uid:'test/'+id,complete:true}};
        check(StarBook.finish(finish,1) && !StarBook.finish(finish,1),'Сотая звезда без повторной выдачи');
        gearState(false);
        check(!token(),'Обычного шанса недостаточно');
        openShop();
        try {
            const tap=()=>{
                const button=document.querySelector('#shGrid button[data-sh="seeker"]');
                check(button && !button.disabled,'Кнопка покупки');
                button.click();
            };
            tap();
            check(!runHelp.seeker && coinsGet()===150 && !stock(),'До подтверждения списания нет');
            tap();
            if (navigator.locks) await navigator.locks.request(SHOP_STOCK_KEY,()=>{});
            check(runHelp.seeker && !coinsGet() && stock()===1 && !shopLeft('seeker',shopStock()),
                'Оплачен один Искатель');
        } finally { closeShop(); }
        check(FlightAttempts.start() && runHelp.seeker && !rwAvailablePrize('seeker'),
            'Искатель в полёте, второй в рулетке недоступен');
        const s=FlightRing.state();
        s.practice=true;
        check(!GemBook.eligible() && !token() && !GemBook.earn({type:'relic0'}) && runHelp.seeker &&
            !StarBook.spawn(gate()),'В тренировке нет кристаллов или вещей');
        delete s.practice;
        check(!token(31) && token()==='relic0','На 32-й секунде при том же броске появился кристалл');

        // Начальный снимок №34 должен включить новую тему, даже без старого счётчика.
        for (const key of base.slice(0,6)) seed(key,100);
        seed(base[6],50);
        seed(id,98);
        medals.reset();
        medals.sync(true);
        expect(34,748);
        expect(38,6);
        const first=collect();
        collectFlightExtra({type:'relic0',gemId:first,x:owl.x,y:owl.y});
        check(GemBook.count()===99 && !GemBook.count(other) && runHelp.seeker,'99/100 без дубля и смешения тем');
        expect(34,749);
        missGear();
        check(StorageManager.saveLocal(),'Сохранение на 99');
        check(document.getElementById('relicValue').textContent==='99' && !document.getElementById('relicBadge').hidden,
            'Счётчик кристаллов на экране');
        if (phase==='prepare') return id+' — готово к F5';
        check(StorageManager.loadLocal(),'Загрузка на 99');
    }

    check(selectedTopic()===id && GemBook.count(id)===99 && !GemBook.count(other) &&
        FlightAttempts.held(collected) && runHelp.seeker && stock()===1,'После загрузки 99, покупка и попытка');
    gearState(false,10);
    const s=FlightRing.state();
    check(s.gemsPaid?.length===1,'Сохранился журнал кристаллов');
    collectFlightExtra({type:'relic0',gemId:s.gemsPaid[0],x:owl.x,y:owl.y});
    expect(34,749);
    for (const key of base.slice(0,22)) seed(key,100);
    seed(other,100);
    medals.sync(true);
    expect(38,23);
    // Оба порядка получения наград, в том числе с активным Искателем.
    if (id==='all') collectGear();
    const last=collect();
    check(GemBook.count()===100 && GemBook.full() && !GemBook.eligible() && !runHelp.seeker &&
        !!shop.can() && !token() && GemBook.data().lastGift===last,'Открытие на 100, Искатель израсходован');
    collectFlightExtra({type:'relic0',x:owl.x,y:owl.y});
    check(s.gemsPaid.length===2 && GemBook.count()===100 && !coinsGet(),'Лишней награды нет');
    if (id==='internet') collectGear();
    gearState(true);
    expect(34,750,true);
    expect(38,24,true);
    const awarded=awards().got[38];
    check(rwAvailablePrize('seeker'),'После 24 фигурок осталось ещё две');
    for (const key of base.slice(22)) seed(key,100);
    rwMode(false);
    check(!rwNeedsCrystals() && !rwAvailablePrize('seeker') && !RL_PATTERN.includes('seeker') &&
        rwAwardState('seeker')==='turn',
        'После 26 фигурок Искатель исключён, отложенный приз возвращает вращение');

    // Для предметных побед и трёх звёзд «Обо всём» по-прежнему исключено.
    function win(key) { Object.assign(PairBook.get(0,key),{wins:1,best:3}); }
    for (const key of base.slice(0,23)) win(key);
    win('all');
    medals.sync(true);
    expect(18,23);
    expect(37,23);
    win('internet');
    medals.sync(true);
    expect(18,24,true);
    expect(37,24,true);
    expect(38,24,true);
    check(awards().got[38]===awarded && StorageManager.saveLocal() && StorageManager.loadLocal(),
        'Дата медали сохранилась');
    check(figures.every(key=>GemBook.full(key)) && !runHelp.seeker && !rwNeedsCrystals() &&
        !coinsGet() && stock()===1 && !BuboStorage.stopped,'Все 26 сохранены');
    gearState(true);
    check(!StarBook.spawn(gate()) && pfGet().ownedLooks.filter(v=>v==='treasure-'+id).length===1,
        'Вещь сохранилась и повторно не выпадает');
    return id+' — покупка, кристаллы, 26 фигурок, 26 вещей и медали №18, 34, 37, 38 OK';
};
