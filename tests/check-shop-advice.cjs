// Одноразовый профиль после пропуска урока.
module.exports=function checkShopAdvice(){
    const check=(v,m)=>{if(!v)throw Error(m)};
    const item=k=>SHOP_ITEMS.find(it=>it.key===k);
    check(attemptPrice()===300&&item('speed').price===50&&item('slow').price===75,'Цены');
    coinsSet(160);lives=2;maxLives=5;
    check(!secondWindHint(),'Без паузы');
    isFlightPaused=true;
    for(const n of [0,.5,1,1.5,2,2.5,3,5]){
        lives=n;
        check(!!secondWindHint()===(n>0&&n<=2),'Сердца '+n);
    }
    lives=1;
    const hint=secondWindHint();
    check(hint.target==='openShopBtn'&&hint.text.includes('160'),'Подсказка лавки');
    coinsSet(159);check(!secondWindHint(),'Не хватает');
    coinsSet(160);route.draw={key:'hearts'};check(!secondWindHint(),'Ожидание рулетки');route.draw=null;
    const stock=shopStock();stock.sold.breath=1;pfStore(SHOP_STOCK_KEY,stock);
    check(!secondWindHint(),'Раскуплено');
    coinsSet(0);runHelp.breath='ready';
    check(secondWindHint().text.includes('бесплатно'),'Приз из запаса');
    item('breath').buy();lives=1;
    check(!secondWindHint(),'Уже использовано');
    return hint;
}
