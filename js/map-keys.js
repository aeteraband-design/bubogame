// Счётчик карты не тратит очки полёта. Каждые 20 000 дают право на один выбор.
// Старое поле unlocked сохраняет прежде открытый участок и тестовую команду «все карты».
const MapKeys=(()=>{
    const price=20000;
    const valid=n=>Number.isSafeInteger(n)&&n>=0?n:0;
    const fresh=()=>({version:1,total:0,opened:[],starter:false,bonus:0,base:0});
    const open=i=>Number.isInteger(i)&&i>=0&&i<CITIES.length&&
        ((!route.keys.starter||route.unlocked>0||tutorialSession)&&i<=route.unlocked||route.keys.opened.includes(CITIES[i].id));
    const count=()=>CITIES.reduce((n,_,i)=>n+Number(open(i)),0);
    function summary(){
        const k=route.keys,locked=CITIES.length-count();
        const minted=Math.floor((k.total-k.base)/price)+k.bonus;
        const keys=Math.min(locked,Math.max(0,minted-k.opened.length));
        const progress=(k.total-k.base)%price;
        return {total:k.total,keys,locked,spent:k.opened.length,progress,price,
            remaining:keys===locked?0:price-progress,first:locked===CITIES.length};
    }
    function load(prev){
        const src=prev?.keys;
        const k=route.keys=fresh();
        if(!prev)return;
        // Старые профили сохраняют карты и ключи, в том числе выданный за урок.
        k.starter=src?.starter===true;
        k.bonus=0;
        if(src?.version!==1)return;
        k.total=valid(src.total);
        if(typeof src.starter==='boolean'){
            k.bonus=valid(src.bonus);
            k.base=Math.min(k.total,valid(src.base));
        }else{
            k.bonus=Math.floor(k.total/4000)+Number(src.lesson===true);
            k.base=k.total-k.total%4000;
        }
        if(Array.isArray(src.opened))k.opened=[...new Set(src.opened.filter(id=>route.ids.indexOf(id)>=(k.starter?0:1)))];
        // Старый стартовый ключ без выбранной карты заменяем первой картой.
        // Если игрок уже выбрал другую, его маршрут и баланс остаются прежними.
        if(k.starter&&!k.opened.length&&!route.unlocked){
            k.starter=false;
            k.bonus=Math.max(0,k.bonus-1);
        }
    }
    function migrate(prev){
        // Исторических сумм по всем вылетам нет. Сохраняем открытые карты и
        // начинаем новый счёт от уже пройденной позиции каждой старой пары.
        for(const f of Object.values(route.pairs)){
            const score=FlightScore.result(f).total;
            f.keyBest=prev?.keys?.version===1?Math.max(valid(f.keyBest),score):score;
        }
    }
    function credit(f=collected){
        if(tutorialSession||route.pending||hasWonGame||FLIGHT_GOAL<70||f.quiz?.practice||BuboStorage.stopped)return 0;
        const score=FlightScore.result(f).total,delta=score-valid(f.keyBest);
        if(delta<=0)return 0;
        const k=route.keys,previous=Math.floor((k.total-k.base)/price);
        k.total+=delta;f.keyBest=score;
        if(Math.floor((k.total-k.base)/price)===previous)return delta;
        const earned=summary();
        const before=Math.max(0,previous+k.bonus-earned.spent);
        if(earned.keys>before){
            const s=FlightRing.state(f);
            s.keyCount=(s.keyCount||0)+earned.keys-before;
            s.dirty=true;
            s.keyCuePending=true;
            if(gameActive)showFlightCue({title:'Новый ключ!',detail:'Можно открыть любую карту',
                onShow:()=>{delete s.keyCuePending;progressFeedback(true,false)},
                icon:'fa-key',color:'#ffdc80',duration:2800});
        }
        return delta;
    }
    // Только по явной команде в окне карт. Проверка повторяется в момент списания.
    function unlock(i){
        if(tutorialSession||gameActive||route.pending||route.draw||BuboStorage.stopped||
           !Number.isInteger(i)||i<0||i>=CITIES.length||open(i)||summary().keys<1)return false;
        const k=route.keys;
        k.opened.push(CITIES[i].id);
        try{
            BuboStorage.transaction(()=>{
                medals.sync();
                if(!StorageManager.saveLocal())throw Error('Не удалось сохранить карту');
            });
        }catch(e){
            k.opened.pop();
            if(!BuboStorage.stopped)throw e;
            return false;
        }
        return true;
    }
    return {price,fresh,open,count,load,migrate,summary,credit,unlock};
})();
