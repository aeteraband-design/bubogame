// После загрузки игры выполнить await page.evaluate(require('./tests/check-unique-gear.cjs')).
// Тест использует отдельный объект игрока. Реальный профиль и его награды не затрагиваются.
module.exports = async function checkUniqueGear() {
    const themes=FIGURE_TOPICS.map(key=>collectionGear.theme(key));
    const gold=collectionGear.goldKeys.map(key=>collectionGear.gold(key));
    const all=[...themes,...gold];
    const check=(ok,message)=>{if(!ok)throw Error(message)};
    check(themes.length===26 && gold.length===6 && new Set(all.map(it=>it.id)).size===32,'Повтор награды');
    check(gold.filter(it=>it.slot==='plumage').length===5 && gold.some(it=>it.id==='treasure-north'),'Состав золотой рулетки');
    check(themes.every(it=>it.slot==='hat'||it.slot==='glasses'),'Слот тематического приза');
    check(themes.every((it,i)=>it.collection===FIGURE_TOPICS[i]),'Приз другой темы');
    check(Object.values(GOLD_WEIGHTS).reduce((a,b)=>a+b,0)===100000,'Сумма весов золотой рулетки');
    check(Object.keys(NORMAL_WEIGHTS).every(k=>!RL_PRIZES[k].coins&&!RL_PRIZES[k].look),'Монеты или вещь в обычной рулетке');
    const old=['treasure-math','treasure-chem','treasure-desert'].map(id=>Object.values(WARDROBE).flat().find(it=>it.id===id));
    check(old.every(it=>it&&!all.includes(it)),'Сохранность прежних вещей');
    const shop=new Set(Object.values(LOOKS).flat().map(it=>it.id));
    for(const it of [...all,...old]){
        check(!shop.has(it.id),'Предмет в продаже '+it.id);
        const profile={look:{[it.slot]:it.id}};
        check(!ownsLook(profile,it),'Открыт без награды '+it.id);
        check(receiveClothes(profile,[it.id])&&!receiveClothes(profile,[it.id]),'Повторная выдача '+it.id);
        const restored=savedLook(JSON.parse(JSON.stringify(profile)));
        check(restored[it.slot].id===it.id,'Не восстановлен '+it.id);
        for(const img of [it.sprite,it.profile,it.compactProfile])if(img)await img.decode();
        const canvas=document.createElement('canvas');
        canvas.width=240;canvas.height=168;
        paintRewardIcon(canvas,it);
        check(canvas.getContext('2d').getImageData(0,0,240,168).data.some((v,i)=>i%4===3&&v>128),'Пустая иконка '+it.id);
    }
    return {themes:themes.length,gold:gold.length,legacy:old.length};
};
