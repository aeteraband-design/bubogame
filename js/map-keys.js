// Счётчик карты не тратит очки полёта. Каждые 4 000 дают право на один выбор.
// Старое поле unlocked сохраняет прежде открытый участок и тестовую команду «все карты».
const MapKeys=(()=>{
    const price=4000;
    const valid=n=>Number.isSafeInteger(n)&&n>=0?n:0;
    const fresh=()=>({version:1,total:0,opened:[],lesson:false});
    const open=i=>Number.isInteger(i)&&i>=0&&i<CITIES.length&&
        (i<=route.unlocked||route.keys.opened.includes(CITIES[i].id));
    const count=()=>CITIES.reduce((n,_,i)=>n+Number(open(i)),0);
    function summary(){
        const k=route.keys,locked=CITIES.length-count();
        const minted=Math.floor(k.total/price)+Number(k.lesson);
        const keys=Math.min(locked,Math.max(0,minted-k.opened.length));
        const progress=k.total%price;
        return {total:k.total,keys,locked,spent:k.opened.length,progress,price,
            remaining:keys===locked?0:price-progress,lesson:k.lesson};
    }
    function load(prev){
        const src=prev?.keys;
        const k=route.keys=fresh();
        if(src?.version!==1)return;
        k.total=valid(src.total);
        k.lesson=src.lesson===true;
        if(Array.isArray(src.opened))k.opened=[...new Set(src.opened.filter(id=>route.ids.indexOf(id)>0))];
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
        const k=route.keys,previous=Math.floor(k.total/price);
        k.total+=delta;f.keyBest=score;
        if(Math.floor(k.total/price)===previous)return delta;
        const earned=summary();
        const before=Math.max(0,previous+Number(k.lesson)-earned.spent);
        if(earned.keys>before){
            const s=FlightRing.state(f);
            s.keyCount=(s.keyCount||0)+earned.keys-before;
            s.dirty=true;
            if(gameActive)showFlightCue({title:'Новый ключ!',detail:'Можно открыть любую карту',
                icon:'fa-key',color:'#ffdc80',duration:2800});
        }
        return delta;
    }
    // Вызывается родительским окном при первом полном прохождении урока.
    function learn(){
        if(tutorialSession||route.keys.lesson||BuboStorage.stopped)return false;
        const before=summary().keys;
        route.keys.lesson=true;
        return summary().keys>before;
    }
    // Только по явной команде в окне карт. Проверка повторяется в момент списания.
    function unlock(i){
        if(tutorialSession||gameActive||route.pending||route.draw||BuboStorage.stopped||
           !Number.isInteger(i)||i<=0||i>=CITIES.length||open(i)||summary().keys<1)return false;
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
    return {price,fresh,open,count,load,migrate,summary,credit,learn,unlock};
})();
