// На чистом профиле после пропуска урока и закрытия целей.
// await page.evaluate(require("./tests/check-secret-balance.cjs"))
// Имитируем завершение процесса сразу после подбора, до отложенной записи и pagehide.
module.exports=async function checkSecretBalance(){
    const check=(v,why)=>{if(!v)throw Error(why)};
    check(!gameActive&&!tutorialSession&&pfGet()?.tutorialSkipped&&!coinsGet(),'Нужен новый профиль');
    await qzLoadBank();
    chooseCity(0,false,'all');
    topicFlight().goalsSeen=true;
    startOrResumeFlight(selectedTopic());
    handleTap({keyboard:true});
    check(gameActive&&!flightHeld&&!waitingFirstTap,'Не начат полёт');
    const before=FlightDice.draw;
    const steps=[];
    try{
        for(const [roll,total] of [[0,5],[.06,0]]){
            items.length=0;
            // У другой трубы может быть свой кубик. Он хранится в таблице раньше списка предметов.
            if(pipes.length)pipes[0].pickup={type:"secret",x:width+90,collected:false};
            const cube={type:'secret',x:owl.x+12,y:owl.y,baseY:owl.y,radius:20,floatOffset:0};
            items.push(cube);
            check(StorageManager.saveLocal(),'Снимок перед кубиком');
            FlightDice.draw=k=>k==='secret'?roll:before(k);
            updateFlightItems(0,0);
            check(cube.collected&&coinsGet()===total&&collected.points.coins===total,'Подбор кубика');
            const saved=JSON.parse(BuboStorage.getItem(StorageManager.LOCAL_KEY)).route.pairs[PairBook.key(route.current,selectedTopic())];
            const savedItems=saved.rest[saved.rest[0].items.r].map(ref=>saved.rest[ref.r]);
            const stored=savedItems.find(x=>x.type==='secret');
            steps.push({wallet:coinsGet(),flight:saved.points.coins,available:!stored?.collected});
            check(saved.points.coins===total&&saved.rest[0].flightCoinBalance===total&&stored?.collected,
                  'Монеты и кубик разошлись при мгновенном восстановлении '+JSON.stringify(steps));
        }
    }finally{FlightDice.draw=before}
    return steps;
}
