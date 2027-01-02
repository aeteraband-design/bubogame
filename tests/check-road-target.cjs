// Чистый профиль с обычной дистанцией. Вызов из главного меню через page.evaluate.
// Временные маршруты проверяем в памяти, не записывая в хранилище.
module.exports=async function checkRoadTarget(){
    if(gameActive||tutorialSession||FLIGHT_GOAL!==100)throw Error('Нужно главное меню на обычной дистанции');
    await qzLoadBank();
    const bank=FlightQuestions,saved={route,collected,quizSeen,qzBankReady};
    const ids=QUIZ_QUESTIONS.filter(q=>q.theme==='geo').map(q=>q.id);
    const totals={routes:0,stars:0};
    const eq=(actual,value,label)=>{if(actual!==value)throw Error(label+' '+actual+' вместо '+value)};
    function stock(n){
        const open=new Set(ids.slice(0,n)),seen=QUIZ_QUESTIONS.filter(q=>!open.has(q.id)).map(q=>q.id);
        quizSeen=()=>seen;
    }
    function init(count,path){
        stock(count);
        const s={uid:'city/geo/1',skyDone:0,asked:0,right:0,blitzAsked:0,blitzRight:0,queue:[],answers:[]};
        collected={quiz:s,question:100,run:2,skyStops:path,points:FlightScore.restore({first:100,clean:100,peak:100},100)};
        bank.refresh(s);
        return s;
    }
    try{
        route={...route,current:0,selected:route.selected.map(()=>'geo'),journal:{}};
        for(const path of [[19,47,79],[32,67]]){
            for(const n of [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,25]){
                const total=n<2?0:Math.min(path.length*3,Math.max(1,n-5));
                for(let asked=0;asked<=total;asked++){
                    const s=init(n,path);
                    eq(s.roadAvailable,total,'Старт '+path+' '+n);
                    s.asked=asked;s.skyDone=SkyFlight.roadMask();s.closed=true;
                    stock(n-asked);bank.refresh(s);
                    eq(bank.roadSize(s,bank.stock(s)),total,'Пропуск '+n+' '+asked);
                    bank.startBlitz(s,true);
                    s.blitzRight=s.blitzAsked=s.blitz.size;
                    s.complete=true;
                    const restored=JSON.parse(JSON.stringify(collected));
                    eq(bank.roadSize(restored.quiz),total,'Снимок');
                    for(let right=0;right<=asked;right++){
                        restored.quiz.right=right;
                        const stars=10*right>=7*total?3:2;
                        eq(FlightScore.result(restored).stars,stars,'Итог '+right+'/'+asked+'/'+total);
                        totals.stars++;
                    }
                    totals.routes++;
                }
            }
        }
        let s=init(14,[19,47,79]);
        s.asked=2;s.right=2;s.skyDone=1;
        stock(12);bank.refresh(s);eq(s.roadAvailable,9,'Пропуск в первом подъёме');
        stock(9);bank.refresh(s);eq(s.roadAvailable,6,'Банк уменьшился');
        stock(12);bank.refresh(s);eq(s.roadAvailable,8,'Добавились доступные вопросы');
        delete s.roadAvailable;bank.refresh(s);eq(s.roadAvailable,8,'Миграция на полпути');
        s.skyDone=11;bank.startBlitz(s,true);
        const fixed=bank.roadSize(s);
        stock(1);bank.refresh(s);eq(bank.roadSize(s),fixed,'Путь зафиксирован в Блице');
        delete s.roadAvailable;eq(bank.roadSize(s),2,'Старый Блиц');
        s.complete=true;eq(bank.marks(collected).normal,true,'Старый результат');
        s=init(14,[19,47,79]);s.asked=6;s.right=6;s.skyDone=11;
        qzBankReady=false;bank.startBlitz(s,true);eq(bank.roadSize(s),9,'Загрузка банка');
        qzBankReady=true;bank.syncBlitz(s);eq(bank.marks(collected).normal,false,'Шесть из девяти');
        s.asked=s.right=7;eq(bank.marks(collected).normal,true,'Семь из девяти');
        return totals;
    }finally{
        ({route,collected,quizSeen,qzBankReady}=saved);
    }
};
