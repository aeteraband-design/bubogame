// Одноразовый профиль после пропуска урока. Меняет кошелёк и историю.
module.exports=function checkGoldAmounts(){
    const check=(v,msg)=>{if(!v)throw Error(msg)};
    const table={coins100:48000,coins200:22000,coins350:7000,coins700:2500};
    const roll=Math.random, original=pfGet(), history=route.history;
    const counts={};
    try{
        for(let i=0;i<100000;i++){
            Math.random=()=>(i+.5)/100000;
            const key=rwPickPrize(true);
            if(RL_PRIZES[key].coins)counts[key]=(counts[key]||0)+1;
        }
        check(JSON.stringify(counts)===JSON.stringify(table),'Веса '+JSON.stringify(counts));
        route.history=[{gold:true,key:'bar',at:Date.now()}];
        Math.random=()=>.704;
        check(rwPickPrize(true)==='coins200','Исчерпан фонд');
        route.history=history;
        const profile={...original,ownedLooks:rwWardrobe.map(it=>it.id)};
        pfSet(profile);
        Math.random=()=>.9;
        check(rwPickPrize(true)==='coins200','Полная коллекция');
        Math.random=roll;
        rwMode(true);
        check(RL_PATTERN.filter(k=>RL_PRIZES[k].coins).length===4,'Лента');
        for(const [key,n] of Object.entries({coins100:100,coins200:200,coins350:350,coins700:700,coins:300,coins500:500,coins1000:1000,[rwWardrobe[0].id]:200})){
            const was=coinsGet(),length=route.history.length;
            route.draw={key,at:Date.now(),gold:true};
            rw.prize=key;
            rwPresent(route.draw);
            const duplicate=RL_PRIZES[key].look;
            check(rwEl('rwResCard').textContent.replace(/\s/g,"").includes(String(n)),'Карточка '+key);
            claimRoulettePrize();claimRoulettePrize();
            check(!route.draw&&coinsGet()===was+n&&route.history.length===length+1,'Выплата '+key);
            check(route.history[0].key===(duplicate?'coins200':key),'История '+key);
        }
        return counts;
    }finally{Math.random=roll;pfSet(original);route.history=history}
};
