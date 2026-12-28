// Окна появляются только по действию игрока. Просмотр темы и карты бесплатный.
const AttemptDialog=(()=>{
    function open(icon,heading,body,redraw){
        const d=goldDialog(goldEmblem(icon)+'<h2 id="attemptTitle">'+heading+'</h2>'+body);
        d.classList.add('attempt-dialog');
        d.setAttribute('aria-labelledby','attemptTitle');
        d.setAttribute('aria-describedby','attemptNote');
        d.redrawAttempts=redraw;
        // Кнопка могла быть нажата до первого тика новых суток. Никогда
        // не выполняем новое действие по старой подписи.
        d.addEventListener('click',event=>{
            if(event.target.closest('.gd-close')||!d.open||playDay===todayKey())return;
            event.stopImmediatePropagation();
            checkDailyReset();
        },true);
        return d;
    }
    function resume(row){
        if(!PairBook.open(row.i)||route.pending||route.draw||gameActive)return;
        if(row.i!==route.current||row.id!==selectedTopic())chooseCity(row.i,false,row.id);
        if(row.f===collected)startOrResumeFlight(row.id);
    }
    function label(row){
        const theme=qzTheme(row.id);
        return '<span class="ad-symbol" aria-hidden="true"><i class="fa-solid '+theme.icon+'"></i></span>'+
            '<span class="ad-route"><b>'+theme.name+'</b><span>'+CITIES[row.i].name+'</span></span>'+
            '<strong class="ad-count"><i class="fa-solid fa-circle-question" aria-hidden="true"></i>'+
            row.f.question+'<small>/'+FLIGHT_GOAL+'</small></strong>';
    }
    function paused(){
        if(gameActive||route.pending||route.draw||document.querySelector('.attempt-dialog[open]'))return;
        const rows=FlightAttempts.occupied();
        if(!rows.length){openAttemptNext();return}
        const free=FlightAttempts.free();
        const pastDay=rows.some(row=>!FlightAttempts.current(row.f.attempt));
        const d=open('pause','Полёты на паузе',
            '<p id="attemptNote">'+(free?'Свободных попыток — '+free+'. ':'Свободных попыток нет. ')+
            (rows.length===1?'Начатый полёт можно продолжить с той же попыткой.':'Выбери полёт и продолжай играть с той же попыткой.')+'</p>'+
            '<div class="ad-list">'+rows.map(row=>'<button type="button" class="ad-card" style="--ad-tone:'+flightColor(qzTheme(row.id))+'">'+
                label(row)+'<i aria-hidden="true" class="fa-solid fa-play"></i></button>').join('')+'</div>'+
            '<p class="ad-save">'+(pastDay?'Полёты с прошлых дней можно завершить без расхода сегодняшних попыток.':'После победы попытка снова будет свободна.')+'</p>'+
            (!free?'<button type="button" class="gd-alt ad-shop"><i class="fa-solid fa-store" aria-hidden="true"></i><span class="font-black">В лавку</span></button>':''),paused);
        d.querySelectorAll('.ad-list button').forEach((b,index)=>b.onclick=()=>{
            if(!d.open)return;
            d.close();resume(rows[index]);
        });
        const shop=d.querySelector('.ad-shop');
        if(shop)shop.onclick=()=>{d.close();openShop()};
    }
    function restart(row){
        if(gameActive||route.pending||route.draw||document.querySelector('.attempt-dialog[open]'))return;
        const bound=FlightAttempts.held(row.f), target=collected, dest=route.current;
        const same=row.f===target, free=FlightAttempts.free();
        const canStart=free>0;
        const dual=!same&&FlightAttempts.ongoing(target);
        const loss=dual?(bound?'Ты потеряешь попытку и знаки обеих карт.':'Знаки этой темы на обеих картах обнулятся.'):
            bound?(row.f.question?'Ты потеряешь попытку и собранные знаки.':'Если начать заново, эта попытка сгорит.'):'Собранные знаки в этом полёте обнулятся.';
        const action=same?(canStart?'Новый полёт займёт свободную попытку.':'Для нового полёта нужна свободная попытка.'):
            'Для полёта на карте «'+CITIES[dest].name.replaceAll(' ',' ')+'» понадобится одна свободная попытка.';
        const note=canStart?loss+' '+action:action;
        const d=open('triangle-exclamation','Начать заново?',
            '<div class="ad-card" style="--ad-tone:'+flightColor(qzTheme(row.id))+'">'+label(row)+'</div>'+
            '<p id="attemptNote">'+note+'</p>'+
            '<p class="ad-save">'+(canStart?'Рекорды, монеты и награды останутся у тебя.':bound?'Можно продолжить полёт с той же попыткой.':'Знаки сохранятся до возвращения.')+'</p>'+
            '<button type="button" class="btn-bubo gd-main ad-stay"><i class="fa-solid fa-play" aria-hidden="true"></i><span class="font-black">'+(bound||canStart?'Продолжить полёт':'Полёты на паузе')+'</span></button>'+
            '<button type="button" class="gd-alt ad-next"><i class="fa-solid '+(canStart?'fa-rotate-left':'fa-store')+'" aria-hidden="true"></i>'+
                '<span class="font-black">'+(canStart?'Начать заново':'В лавку за попыткой')+'</span></button>',()=>restart(row));
        d.querySelector('.ad-stay').onclick=()=>{
            if(!d.open)return;
            d.close();
            if(bound||FlightAttempts.free())resume(row);
            else paused();
        };
        d.querySelector('.ad-next').onclick=()=>{
            if(!d.open||target!==collected||dest!==route.current||row.id!==selectedTopic())return;
            d.close();
            if(!canStart){openShop();return}
            startOrResumeFlight(row.id,row.f);
        };
    }
    function enter(confirmed){
        if(gameActive||BuboStorage.stopped)return false;
        if(!confirmed&&FlightAttempts.held(collected))return true;
        const other=FlightAttempts.other();
        if(confirmed&&confirmed!==collected&&confirmed!==other?.f)return false;
        if(confirmed&&FlightAttempts.held(other?.f)&&confirmed!==other.f)return false;
        if(!confirmed&&other&&(FlightAttempts.held(other.f)||!FlightAttempts.ongoing(collected))){
            restart(other);return false;
        }
        if(!FlightAttempts.free()){
            if(collected.quiz?.finishing||collected.quiz?.paused||collected.quiz?.returning)return true;
            if(!document.getElementById('gameOverModal').classList.contains('hidden'))returnToHome();
            paused();return false;
        }
        return FlightAttempts.start(confirmed);
    }
    function again(){
        const prior=FlightAttempts.other();
        restart(FlightAttempts.held(prior?.f)?prior:{i:route.current,id:selectedTopic(),f:collected});
    }
    function refresh(){
        const d=document.querySelector('.attempt-dialog[open]');
        if(!d)return;
        d.close();
        d.redrawAttempts();
    }
    return {enter,again,paused,refresh};
})();
