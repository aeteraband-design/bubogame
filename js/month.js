// Новые вращения сверх лимита разыгрываются на финише. Старую очередь сохраняем.
// Статистика месяца не влияет на право вращать, лимиты фонда считаются отдельно.
const GOLD_LEVELS=[1,3,5,8,11,14,17,20,25,30];
const GOLD_FUND={pass:3,bar:1,pass4:1,discTeam:1,passTeam:1};
const GOLD_ITEMS={
    royal:['Золотая корона','Корона','fa-crown','#ffca45','золотой<br>головной убор'],
    diamond:['Алмазное оперение','Алмаз','fa-feather','#68ebff','градиент<br>оперения'],
    bullion:['Золотые очки','Очки','fa-glasses','#ffe78a','золотая оправа'],
    sparks:['Взмах «Искры»','Искры','fa-wand-magic-sparkles','#ff9d59','эффект взмаха<br>крыльев'],
    starsGold:['Взмах «Звёзды»','Звёзды','fa-star','#ffe965','эффект взмаха<br>крыльев']
};
// Веса на 100 000 исходов. Доли тестовых призов сохранены.
const GOLD_WEIGHTS={coins100:48000,pass:300,coins200:22000,bar:120,pass4:50,
    coins350:7000,discTeam:20,coins700:2500,passTeam:10,wardrobe:20000};
function goldFresh(){
    return {month:goldStamp(),topics:[],completed:[],stock:0,waiting:0,spent:0,earned:0,pending:false,offer:false};
}
function goldRestore(raw){
    const g=goldFresh();
    // Не списываем ранее выданные вращения при загрузке сохранения 0.18.32.
    g.stock=Number.isSafeInteger(raw?.stock) && raw.stock>0 ? raw.stock : 0;
    g.offer=raw?.offer===true;
    g.waiting=Number.isSafeInteger(raw?.waiting)&&raw.waiting>0?raw.waiting:0;
    if(raw?.month===g.month){
        g.topics=FLIGHT_TOPICS.filter(id=>Array.isArray(raw.topics)&&raw.topics.includes(id));
        g.completed=CITIES.map(c=>c.id).filter(id=>Array.isArray(raw.completed)&&raw.completed.includes(id));
        g.spent=Math.max(0,raw.spent|0);
        g.earned=Math.max(0,raw.earned|0);
    }
    return g;
}
function goldMonth(){
    const g=route.gold;
    const now=goldStamp();
    if(g.month!==now) Object.assign(g,{month:now,topics:[],completed:[],spent:0,earned:0});
    return g;
}
function goldLimit(){return GOLD_LEVELS.filter(x=>x<=(typeof PG==="undefined"?1:PG.lvl)).length;}
function goldCount(g=route.gold){return g.stock+(g.waiting||0)+Number(!!g.offer)}
function bankFinishGold(){
    const g=route.gold;
    g.waiting=(g.waiting||0)+Number(!!g.offer);
    g.offer=false;
    const take=Math.min(g.waiting,Math.max(0,goldLimit()-g.stock));
    g.stock+=take;g.waiting-=take;
}
// cityFinish вызывает один раз в транзакции победы после начисления опыта.
// При заполненном запасе сохраняем результат нового вращения, не трогая прежние.
function earnFinishGold(city){
    const g=goldMonth();
    bankFinishGold();
    g.earned++;
    if(goldCount()<goldLimit()){
        g.stock++;
        return;
    }
    const key=rwPickPrize(true);
    if(!key)throw Error('Нет приза золотой рулетки');
    route.draw={key,city,gold:true,at:Date.now(),overflow:true};
    g.spent++;
}
function useGold(){
    if(!goldCount())return false;
    bankFinishGold();
    const g=goldMonth();
    if(g.stock)g.stock--;else if(g.waiting)g.waiting--;else return false;
    g.spent++;bankFinishGold();
    return true;
}
function goldEmblem(icon){
    return `<div class="city-compass gd-hero" aria-hidden="true"><i class="fa-solid fa-${icon}"></i>
        <span style="left:3%;top:32%;--s:8px;--d:0s">✦</span>
        <span style="left:98%;top:60%;--s:7px;--d:.9s">✦</span>
        <span style="left:81%;top:10%;--s:6px;--d:1.7s">✦</span></div>`;
}
function goldDialog(html){
    const d=document.createElement('dialog');
    d.className='gold-dialog';
    d.innerHTML='<button class="gd-close" aria-label="Закрыть"><i class="fa-solid fa-xmark"></i></button>'+html;
    d.querySelector('.gd-close').onclick=()=>d.close();
    d.onclose=()=>d.remove();
    document.body.append(d);
    d.showModal();
    return d;
}
// Над темами — фактический остаток, обе подсказки находятся в самой рулетке.
document.getElementById('monthBtn').onclick=e=>{e.stopPropagation();openRoulette({gold:true})};

function goldStamp(d=new Date()){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');}
// Локальная модель фонда для проверки до подключения общего сервера.
function goldRemaining(key){
    const stamp=goldStamp();
    const used=route.history.filter(win=>win.gold&&win.key===key&&goldStamp(new Date(win.at))===stamp).length;
    return Math.max(0,GOLD_FUND[key]-used);
}
