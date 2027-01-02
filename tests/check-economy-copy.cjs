// Одноразовый профиль после пропуска урока. Проверяем тексты, которые видит игрок.
module.exports=async function checkEconomyCopy(){
    const clean=t=>t.replace(/\s+/gu,' ').replaceAll('‑','-');
    const check=(ok,msg)=>{if(!ok)throw Error(msg)};
    const hints=window.LOGO_HINTS.map(h=>{
        const item=h.resolve?h.resolve():h;
        const text=typeof item.text==='function'?item.text():item.text;
        check(text&&!/undefined|NaN/.test(text),h.id);
        return [h.id,clean(text)];
    });
    const text=Object.fromEntries(hints);
    check(text.dailySign.includes(pfAwards.reserveCoins+' монет'),'Календарь совы');
    check(text.qatt.includes('обычной рулетке'),'Вид рулетки');
    document.getElementById('openRulesBtn').click();
    await new Promise(r=>requestAnimationFrame(r));
    check(!document.getElementById('rulesModal').classList.contains('hidden'),'Открытие правил');
    const pane=document.getElementById('ruPane'),tabs={};
    for(const id of ['main','flight','quiz','rewards','profile']){
        rulesSelectTab(id);
        pane.querySelectorAll('details').forEach(el=>el.open=true);
        const t=tabs[id]=clean(pane.textContent);
        check(t.length>200&&!/undefined|NaN/.test(t),id);
        check(pane.scrollWidth<=pane.clientWidth+1,'Ширина '+id);
    }
    const p=tabs.profile;
    for(const phrase of ['от 1 до 5 монет','160 монет','Попытка стоит 300 монет','60 монет','Ускорение стоит 50 монет','замедление — 75 монет','за 160 монет','получишь 50 монет'])check(p.includes(phrase),phrase);
    check(tabs.rewards.includes('100, 200, 350 или 700 монет')&&tabs.rewards.includes('вместо вещи получишь 100 монет'),'Золотая рулетка');
    return {hints:hints.length,tabs:Object.keys(tabs),width:pane.clientWidth};
};
