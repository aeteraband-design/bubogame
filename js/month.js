// Золотые вращения хранятся вместе с маршрутом. Награда за текущий финиш
// учитывается отдельно от запаса, пока игрок не воспользуется им или не отложит.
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
const GOLD_WEIGHTS={coins:48000,pass:300,coins500:22000,bar:120,pass4:50,
    coins700:7000,discTeam:20,coins1000:2500,passTeam:10,wardrobe:20000};
function goldMaps(g=goldMonth()){
    return CITIES.filter(c=>g.completed?.includes(c.id) || c.topics.every(id=>g.topics.includes(id))).length;
}
function goldFresh(){
    return {month:goldStamp(),topics:[],completed:[],stock:0,spent:0,pending:false,offer:false};
}
function goldRestore(raw){
    const g=goldFresh();
    // Не списываем ранее выданные вращения при загрузке сохранения 0.18.32.
    g.stock=Number.isSafeInteger(raw?.stock) && raw.stock>0 ? raw.stock : 0;
    g.offer=raw?.offer===true;
    if(raw?.month===g.month){
        g.topics=FLIGHT_TOPICS.filter(id=>Array.isArray(raw.topics)&&raw.topics.includes(id));
        g.completed=CITIES.map(c=>c.id).filter(id=>Array.isArray(raw.completed)&&raw.completed.includes(id));
        g.spent=Math.max(0,raw.spent|0);
    }
    return g;
}
function goldMonth(){
    const g=route.gold;
    const now=goldStamp();
    if(g.month!==now) Object.assign(g,{month:now,topics:[],completed:[],spent:0});
    return g;
}
function goldLimit(){return GOLD_LEVELS.filter(x=>x<=(typeof PG==="undefined"?1:PG.lvl)).length;}
function goldCount(){return route.gold.stock;}
// Предложение за последний финиш не занимает место в запасе.
function bankFinishGold(){
    const g=route.gold;
    if(g.offer && g.stock<goldLimit()){
        g.stock++;
        g.offer=false;
    }
}
function goldChoice(proceed){
    if(!route.gold.offer)return false;
    const d=goldDialog(`${goldEmblem('dice')}
        <h2>Запас полон</h2><small>Золотые вращения · ${goldCount()} из ${goldLimit()}</small>
        <p>Новое золотое вращение можно использовать сейчас. Если продолжишь без награды, оно сгорит. Весь запас останется у тебя.</p>
        <div class="gd-up"><i class="fa-solid fa-graduation-cap"></i> ${goldHint()}</div>
        <button class="gd-main"><i class="fa-solid fa-dice"></i> Крутить сейчас</button>
        <button class="gd-alt">Продолжить без награды</button>`);
    d.querySelector('.gd-main').onclick=()=>{
        d.close();
        closeVictoryModal();
        openRoulette({gold:true});
    };
    d.querySelector('.gd-alt').onclick=()=>{
        route.gold.offer=false;
        StorageManager.saveLocal();
        StorageManager.save();
        d.close();
        updateMenuVisibility();
        proceed();
    };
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
function goldHint(){
    const cap=goldLimit();
    return GOLD_LEVELS[cap]?'С '+GOLD_LEVELS[cap]+'-го уровня можно хранить '+(cap+1)+' '+ruPlural(cap+1,['вращение','вращения','вращений'])+'.':'Достигнут максимальный запас.';
}
function goldCalendar(){
    const g=goldMonth(),date=new Date();
    let page=route.current;
    const d=goldDialog(`${goldEmblem('dice')}<h2>Золотые вращения</h2>
        <div class="gd-summary"><b>${date.toLocaleString('ru',{month:'long'})}</b><span>${goldMaps(g)} из ${CITIES.length} карт</span></div>
        <div class="gd-bar"><div style="width:${100*goldMaps(g)/CITIES.length}%"></div></div>
        <p>Пройди 4 темы одной карты за месяц. За первые три получишь обычные вращения, за четвёртую — золотое. За повторы — обычные.</p>
        <div class="gd-map"><img alt="">
            <button aria-label="Предыдущая карта"><i class="fa-solid fa-chevron-left"></i></button>
            <div aria-live="polite"></div>
            <button aria-label="Следующая карта"><i class="fa-solid fa-chevron-right"></i></button>
        </div>
        <div class="gd-list"></div>
        <div class="gd-stock"><span><i class="fa-solid fa-dice"></i> В запасе</span><strong>${g.stock} из ${goldLimit()}</strong></div>
        <div class="gd-note">${goldHint()}</div>
        <div class="gd-footer"><button class="gd-main"><i class="fa-solid fa-dice"></i> К рулетке</button></div>`);
    d.classList.add('gd-calendar');
    if(route.pending){
        d.querySelector('p').textContent='Заверши получение награды в рулетке, чтобы выбрать следующую тему.';
    }
    const map=d.querySelector('.gd-map'),list=d.querySelector('.gd-list');
    const show=()=>{
        const c=CITIES[page];
        cityPreview(map,page);
        map.querySelector('div').innerHTML=`<small>Карта ${page+1} из ${CITIES.length}</small><b>${c.name}</b>`;
        list.innerHTML=c.topics.map(id=>{
            const t=qzTheme(id),done=g.topics.includes(id),locked=page>route.unlocked||route.pending;
            const status=done?'Пройдено':locked?'Закрыто':'Выбрать';
            return `<button data-info="${id}" style="--ink:${t.col}" ${locked||done?'disabled':''}>
                <span class="topic-ring"><i class="fa-solid ${t.icon}"></i></span>
                <b>${t.name}</b><em class="${done?'got':locked?'locked':''}">${status}
                <i class="fa-solid fa-${done?'circle-check':locked?'lock':'chevron-right'}"></i></em></button>`;
        }).join('');
    };
    map.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
        page=(page+(i?1:-1)+CITIES.length)%CITIES.length;show();
    });
    list.onclick=e=>{
        const b=e.target.closest('button');
        if(!b||b.disabled)return;
        if(isFlightPaused && selectedTopic()!==b.dataset.info){
            const confirm=goldDialog('<h2>Сменить тему?</h2><p>Полёт на паузе завершится. Собранные&nbsp;знаки сохранятся.</p><button class="gd-main">Сменить тему</button>');
            confirm.querySelector('.gd-main').onclick=()=>{confirm.close();d.close();chooseCity(page,false,b.dataset.info);};
        }else {d.close();chooseCity(page,false,b.dataset.info);}
    };
    show();
    d.querySelector('.gd-main').onclick=()=>{d.close();openRoulette({gold:true});};
}
document.getElementById('monthBtn').onclick=e=>{e.stopPropagation();goldCalendar();};

function goldStamp(d=new Date()){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');}
// Локальная модель фонда для проверки до подключения общего сервера.
function goldRemaining(key){
    const stamp=goldStamp();
    const used=route.history.filter(win=>win.gold&&win.key===key&&goldStamp(new Date(win.at))===stamp).length;
    return Math.max(0,GOLD_FUND[key]-used);
}
