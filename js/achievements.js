// Один и тот же силуэт в меню, целях, уведомлении и итогах.
function dailyRocket(){
    return document.querySelector('#openDailyBtn .daily-rocket').outerHTML;
}
// Список закрепляем на местную дату при первом показе или начале полёта.
// Сам просмотр не засчитывает день календаря и не выдаёт наград.
const pfAwards=(()=>{
    const key='bubo_achievements',noticeKey='bubo_award_notice';
    const sections=[['daily',null,'Испытания'],['career','fa-medal','Достижения']];
    const glues=t=>t.replace(/(^|\s)(на|от|с|из|и|в|во|к|без|за|по|до|у|для|не|или|\d+) (?=\S)/gi,'$1$2 ');
    // Сравниваем календарные даты, без зависимости от длины суток при смене часового пояса.
    function previousDay(day){
        return new Date(Date.parse(day+'T00:00:00Z')-86400000).toISOString().slice(0,10);
    }
    function record(){
        const data=pfLoad(key,{});
        if(data.v===2){
            data.reserve=giftReserveCount(data.reserve)??0;
            const day=todayKey();
            if(data.last&&data.last<day&&data.last!==previousDay(day)){
                // Сбрасываем серию и отметки недели, сохраняя запас.
                delete data.thirdPrize;
                delete data.thirdCoins;
                delete data.newCalendarFrom;
                data.days=0;
                delete data.welcomePrize;
            }
            return data;
        }
        const paid=['sky','mind','tour'].map(k=>!!data.daily?.includes(k));
        return {v:2,day:data.day||'',paid,total:0,days:0,last:'',triple:false,reserve:0};
    }
    function prepare(d=pfTodayXp(),r=record()){
        if(d.tasks)return d.tasks;
        // Знакомство со списком до первого знака не расходует стартовые задания.
        const history=PG.taskHistory||[],first=!r.days&&!r.total&&!r.last&&!PS.wins;
        const t=DailyTasks.pick(d.day,first,history,DailyRoutes.available(),DailyRoutes.next);
        // Если в день перехода слот уже оплачен, сохраняем зачёт и деньги.
        // В том числе не начисляем ступени новой «Копилки» за старое задание.
        if(r.day===d.day&&r.paid.some(Boolean)){
            t.legacy=r.paid.slice();
            if(t.legacy[2])t.bank=false;
        }
        d.tasks=t;
        if(!tutorialSession&&!BuboStorage.stopped&&d===PG.daily&&d.day===todayKey()&&r.day<=d.day){
            const {a,n,map,kind}=t;
            PG.taskHistory=[...history.slice(-23),{a,n,map,kind}];
            pfSaveProg();
        }
        return t;
    }
    function goals(d,r){
        prepare(d,r);
        return DailyProgress.goals(d,r);
    }
    const cycle=days=>days?(days-1)%7+1:0;
    // Ноль в недельном расписании означает запасную попытку.
    const reserveCoins=50;
    const schedule=[5,10,0,15,20,25,0];
    const dailyCoins=days=>schedule[cycle(days)-1];
    const giftDay=days=>dailyCoins(days)===0;
    const reserveLimit=()=>PG.lvl>=10?4:PG.lvl>=5?3:2;
    const canReserve=(r=record())=>r.reserve<reserveLimit()&&attempts<99;
    // И календарь, и рулетка выдают подарок внутри своей транзакции.
    function addReserve(r=record()){
        if(!canReserve(r))return false;
        r.reserve++;attempts++;zeroDay=failedTopic='';
        BuboStorage.setItem(key,JSON.stringify(r));
        return true;
    }
    function spendReserve(){
        const r=record();
        if(!r.reserve)return;
        r.reserve--;BuboStorage.setItem(key,JSON.stringify(r));
    }
    function update(kind,value){
        if(tutorialSession||BuboStorage.stopped||FLIGHT_GOAL<70||collected?.quiz?.practice)return;
        const d=pfTodayXp(),r=record();
        const countDay=kind==='login'||kind==='skySign';
        if(r.day>d.day||countDay&&r.last>=d.day)return;
        const t=prepare(d,r);
        if(r.day!==d.day){r.day=d.day;r.paid=[false,false,false];r.extra=0}
        DailyProgress.track(t,kind,value);
        const arrived=goals(d,r).filter(g=>g.done&&!g.paid);
        // Продолжение третьего задания. Повторный расчёт календаря, F5 и
        // посторонние награды не могут ни выдать, ни приблизить доплату.
        let extra=0;
        if(kind==='coin'&&t.bank&&!t.legacy?.[2]){
            const amount=DailyTasks.tiers.reduce((sum,[goal,reward])=>d.found>=goal?reward:sum,0);
            extra=Math.max(0,amount-10-(r.extra||0));
        }
        if(!countDay&&!arrived.length&&!extra)return;
        let coins=0,present='';
        const titles=[];
        BuboStorage.transaction(()=>{
            if(countDay){
                r.last=d.day;
                r.days++;
                if(!r.newCalendarFrom)r.newCalendarFrom=r.days;
                coins=dailyCoins(r.days);
                present='coins';
                if(giftDay(r.days)){
                    if(addReserve(r))present='attempt';
                    else coins+=reserveCoins;
                    r.prizeLimit=present==='coins'&&r.reserve<reserveLimit();
                    if(cycle(r.days)===3){r.thirdPrize=present;r.thirdCoins=coins;}
                }
                // Отдельно от испытаний. Состав запаса может измениться до конца дня.
                r.lastPrize=present;
                r.prizeCoins=coins;
            }
            for(const g of arrived){
                r.paid[g.id]=true;
                coins+=g.coins;r.total++;titles.push(g.title);
            }
            if(extra){r.extra=(r.extra||0)+extra;coins+=extra}
            if(arrived.length&&r.paid.every(Boolean))r.triple=true;
            BuboStorage.setItem(key,JSON.stringify(r));
            if(coins)coinsAdd(coins);
            if(countDay&&!StorageManager.saveLocal())throw Error('Не удалось сохранить подарок дня');
            if(arrived.length)medals.daily(r.total,r.triple);
            pfSaveProg();
            if(pfStatsDirty){pfStore(PS_KEY,PS);pfStatsDirty=false}
        });
        if(present==='attempt')updateAttemptsHUD();
        if(titles.length||present||extra)medals.notify(titles,coins,present,extra);
        badge();
    }
    function event(kind,value){
        if(tutorialSession||BuboStorage.stopped||FLIGHT_GOAL<70||!gameActive||waitingFirstTap||
            flightHeld||hasWonGame||collected?.quiz?.practice)return;
        // Связка «до знака без урона» может начаться перед самым подъёмом.
        if(collected?.quiz?.sky&&kind!=='damage')return;
        const d=pfTodayXp(),r=record();
        if(r.day>d.day||r.day===d.day&&r.paid[1])return;
        const t=prepare(d,r);
        if(t.map!==route.current||!DailyProgress.track(t,kind,value))return;
        // Сразу гасим связку еды. Мир запишется после фактической потери сердца.
        if(kind==='damage'){pfProgDirty=true;StorageManager.save();return}
        // Прогресс на карте и состояние уже взятого предмета пишем вместе.
        saveFlightReward(()=>{update();pfSaveProg()});
    }
    const accents=['#5ddaff','#ca9aff','#ffcb63'];
    function card(g){
        const {id,parts,title,coins,paid,bank}=g;
        const rows=parts.map(([,goal,value,text],index)=>{
            if(paid&&!g.both&&value<goal&&parts.some(([,n,v])=>v>=n))return '';
            const count=Math.min(value,goal);
            const label=(index&&(!paid||g.both)?(g.both?'и ':'или '):'')+glues(paid&&index&&!g.both?text[0].toUpperCase()+text.slice(1):text);
            return '<div class="goal-line'+(count===goal?' met':'')+'"><span>'+label+'</span><b>'+count+'/'+goal+'</b></div>';
        }).join('');
        const fractions=parts.map(([,goal,value])=>Math.min(1,value/goal));
        let pct=paid?1:g.both?(fractions[0]+fractions[1])/2:Math.max(...fractions);
        let description=rows,steps='',prize='+'+coins,hint=(paid?'Начислено':'Награда')+' '+coins+' монет';
        if(bank){
            const {earned,found}=bank,tiers=DailyTasks.tiers;
            const next=tiers.find(([n])=>n>found);
            prize=earned?'Получено +'+earned:'+10';
            hint=earned?'Начислено '+earned+' монет':'Награда 10 монет, с бонусами до 100';
            if(paid){
                const goal=next?.[0]||1000;
                const left=goal-found;
                const bonus=next?'Ещё '+left+' '+ruPlural(left,['монета','монеты','монет'])+' в небе — бонус +'+(next[1]-earned):'';
                pct=Math.min(1,found/goal);
                description='<div class="goal-line met" aria-label="Собрано '+found+' монет в небе"><span>'+(next?bonus:'Все награды получены')+
                    '</span><b>'+(found>=1000?'1 000':found)+'/'+(goal===1000?'1 000':goal)+'</b></div>';
            }
            steps='<div class="goal-tiers">'+tiers.map(([n,sum],i)=>{
                const add=sum-(tiers[i-1]?.[1]||0);
                const cls=earned>=sum?' received':n===next?.[0]?' next':'';
                return '<div class="goal-tier'+cls+'" aria-label="За '+n+' монет '+(earned>=sum?'получено ':'ещё ')+add+'">'+
                    '<span>'+(n===1000?'1 000':n)+'</span><strong>+'+add+'</strong></div>';
            }).join('')+'</div>';
        }
        const icon=paid?'fa-check':g.icon;
        return '<div data-goal="'+id+'" class="goal-card'+(paid?' done':'')+'" style="--ink:'+accents[id]+'">'+
            '<span class="goal-icon"><i class="fa-solid '+icon+'" aria-hidden="true"></i></span>'+
            '<div class="goal-copy"><div class="goal-name"><strong>'+title+'</strong>'+
            '<span class="goal-prize" aria-label="'+hint+'"><i class="fa-solid fa-coins"></i>'+prize+'</span></div>'+
            (g.scope?'<div class="goal-scope">'+g.scope+'</div>':'')+
            '<div>'+description+'</div><div class="goal-progress"><i style="width:'+pct*100+'%"></i></div>'+
            steps+'</div></div>';
    }
    const dayAction=()=> 'Зайди в главное меню';
    function calendar(r,day){
        const today=r.last===day;
        const progress=today?cycle(r.days):r.days%7;
        const credited=today&&Number.isSafeInteger(r.prizeCoins);
        // На старом календаре 7, 14 и 21 давали 25 монет, 28 — попытку или замену.
        const oldWeek=progress===7&&!credited;
        const full=!canReserve(r);
        function step(n){
            const done=progress>=n;
            // До смены календаря третий день приносил 15 монет.
            const legacy=done&&r.days===progress&&n===2&&r.welcomePrize;
            const paid=done&&(n===3?r.thirdPrize:n===7?r.lastPrize:null);
            const attempt=giftDay(n)&&(done?paid==='attempt':!full);
            const former=done&&n>=3&&n<7&&(!r.newCalendarFrom||r.days-progress+n<r.newCalendarFrom);
            const prize=attempt?1:n===7&&oldWeek?25:former?n*5:
                giftDay(n)?(!done?reserveCoins:n===3?(r.thirdCoins??100):r.prizeCoins):dailyCoins(n)+(legacy==='coins'?100:0);
            const description=legacy==='attempt'?', ещё 1 запасная попытка':'';
            const current=n===(today?progress:progress+1);
            const state=(done?' received':'')+(current?' near':'');
            const name=attempt?'запасная попытка':ruPlural(prize,['монета','монеты','монет']);
            return `<div class="gift-stop${state}" ${current?'aria-current="date"':''} aria-label="День ${n}, ${prize} ${name}${description}${done?', получено':n===progress+1?(today?', завтра':', сегодня'):''}">
                <span>${done?'<i class="fa-solid fa-check"></i>':n+'‑й'}</span>
                <i class="fa-solid ${attempt?'fa-rotate-right':'fa-coins'}"></i><strong>+${prize}</strong>
            </div>`;
        }
        let rule='Зайди в главное меню за подарком.';
        if(today){
            const prize=r.prizeCoins?'+'+r.prizeCoins+' монет':'';
            const extra=r.lastPrize==='attempt'?'+1 попытка':'';
            rule=credited?'Сегодня получено '+[prize,extra].filter(Boolean).join(' и '):'Сегодняшний день засчитан';
        }
        let note;
        if(credited&&(progress===7||progress===3&&r.thirdPrize||r.days===2&&r.welcomePrize)&&r.lastPrize==='coins'){
            const reason=r.prizeLimit?'Лимит 99 попыток':'Запас был полон';
            note=reason+'. За попытку — '+(r.days===2?100:r.prizeCoins)+' монет.';
        }else if(progress===7){
            note=oldWeek?'Следующий подарок начнёт новую неделю.':'Неделя пройдена! Попытка начислена.';
        }else{
            const n=progress+1;
            const amount=giftDay(n)?reserveCoins:dailyCoins(n);
            note=(today?'Завтра — ':'Сегодня — ')+(giftDay(n)&&!full?'запасная попытка':amount+' монет');
        }
        return `<div class="goals-heading cal-title"><span><i class="fa-solid fa-gift"></i> Подарки за вход</span><b class="gift-stock">Запас попыток <i class="fa-solid fa-rotate-right" aria-hidden="true"></i>${r.reserve}/${reserveLimit()}</b></div>
        <div class="gift-panel" aria-label="Календарь подарков">
            <p>День ${today?progress:progress+1} из 7 · ${glues(rule)}</p><p class="gift-status">${glues(note)}</p>
            <div class="gift-path">${Array.from({length:7},(_,i)=>step(i+1)).join('')}</div>
            <span class="gift-keep">В запасе 2 места, с 5-го уровня — 3, с 10-го — 4.<br>Пропустишь день — серия начнётся заново.</span>
        </div>`;
    }
    // Только из меню. В ходе ответа журнал обновляется раньше зачёта задания,
    // а на финише приз за победу записывается уже после закрытия полёта.
    function replaceQuestionTask(d,r){
        const t=d?.tasks;
        if(!t||t.signWin||!/^N1[2-8]$/.test(t.n)||t.bank||t.legacy?.[2]||
            !qzBankReady||d.day!==todayKey()||playDay!==d.day||gameActive||document.hidden||
            document.getElementById('startScreen').classList.contains('hidden')||
            collected?.quiz?.practice||!pfGet())return false;
        r??=record();
        if(r.day>d.day)return false;
        const goal=DailyProgress.goals(d,r)[2];
        if(goal.paid||goal.done||!DailyRoutes.canReplace(t))return false;
        // Сохраняем исходный выбор дня. Учитываем только будущие знаки и победу того же UID.
        t.signWin={day:d.day};
        pfSaveProg();
        return true;
    }
    let rollover,calendarDate;
    function dailyCards(){
        const r=record(),d=pfTodayXp(),list=goals(d,r);
        return '<div class="goals-body"><div class="goals-heading">До полуночи<b>'+list.filter(g=>g.paid).length+' из '+list.length+'</b></div>'+
            list.map(g=>card(DailyProgress.view(g,d))).join('')+'</div>';
    }
    function render(pane,section='daily'){
        const r=record(),d=pfTodayXp();
        replaceQuestionTask(d,r);
        const list=goals(d,r);
        const nav=sections.map(([id,icon,name])=>`<button type="button" class="ru-tab" style="--c:#ffd58b" data-goals="${id}" aria-pressed="${section===id}">${icon?'<i class="fa-solid '+icon+'"></i>':dailyRocket()}${name}</button>`);
        if(!pane.querySelector('.goals-nav'))pane.innerHTML='<div class="ru-nav"><div id="goalTabs" role="group" aria-label="Цели" class="goals-nav ru-tabs">'+nav.join('')+'</div></div><div class="goals-body"></div>';
        const body=pane.querySelector('.goals-body');
        const tabs=pane.querySelector('.goals-nav');
        for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.goals===section));
        tabs.onclick=e=>{
            const button=e.target.closest('[data-goals]');
            if(!button||section===button.dataset.goals)return;
            // При смене контейнера прокрутки Chrome пересчитывает всю раскладку
            // для старого фокуса. Ниже фокус сразу получит выбранная вкладка.
            if(tabs.contains(document.activeElement))document.activeElement.blur();
            pfFeedback();
            render(pane,button.dataset.goals);
            pane.closest('#pfWin').scrollTop=0;
            pane.querySelector('[data-goals][aria-pressed=true]').focus({preventScroll:true});
        };
        const daily=section==='daily',total=list.filter(g=>g.paid).length;
        if(!daily){
            const career=medals.career(tabs);
            medals.scroll(pane.closest('#pfWin'),true);
            if(body!==career)body.replaceWith(career);
        }else{
            const html=`<div class="goals-heading">Испытания до полуночи<b>${total} из 3</b></div>
            ${list.map(g=>card(DailyProgress.view(g,d))).join('')}${calendar(r,d.day)}`;
            if(tabs.dailyPanel?.html!==html){
                const today=document.createElement('div');
                today.className='goals-body';
                today.innerHTML=html;
                tabs.dailyPanel={html,body:today};
            }
            if(body!==tabs.dailyPanel.body)body.replaceWith(tabs.dailyPanel.body);
            medals.scroll(pane.closest('#pfWin'),false);
        }
        // Положение закреплённых вкладок зависит от высоты уже заполненной панели.
        syncSectionTabs(pane.querySelector('.goals-nav'));
        midnight();
    }
    function midnight(){
        clearTimeout(rollover);
        calendarDate=todayKey();
        const at=new Date();at.setHours(24,0,0,50);
        rollover=setTimeout(refreshDate,Math.max(100,at.getTime()-Date.now()));
    }
    function refreshDate(){
        if(tutorialSession||BuboStorage.stopped)return;
        checkDailyReset();menuReady();
        const pane=document.getElementById('pfPane');
        if(pane?.querySelector('[data-goals="daily"][aria-pressed=true]')&&!pfRoot.classList.contains('hidden'))render(pane);
        else midnight();
    }
    function badge(){
        const button=document.getElementById('openDailyBtn');
        if(!button||tutorialSession)return;
        const r=record(),day=todayKey(),total=r.day===day?r.paid.filter(Boolean).length:0;
        const ready=giftDay(r.days+1)&&r.last!==day;
        button.classList.toggle('all-done',total===3);
        button.classList.toggle('bonus-day',ready);
        const label='Испытания сегодня · '+total+' из 3'+(ready?' · Есть подарок':'');
        button.setAttribute('aria-label',label);button.title=label;
    }
    function notice(){
        if(tutorialSession||!pfGet()||route.pending||route.draw||!attempts)return null;
        const d=pfTodayXp(),r=record();
        const seen=pfLoad(noticeKey,{});
        const isNew=r.last!==d.day, upcoming=giftDay(r.days+1);
        let tag,text;
        if(isNew){
            tag='today';
            if(seen.day===d.day&&seen[tag])return null;
            const t=!upcoming&&r.days&&FLIGHT_GOAL>=70&&!BuboStorage.stopped?prepare(d,r):null;
            text=upcoming&&canReserve(r)?dayAction()+' и получи запасную попытку!':
                upcoming?dayAction()+' и получи ещё '+reserveCoins+' монет!':
                t?.bank?'Сегодня в «Полной копилке» до 100 монет! Загляни в испытания.':
                t?.map>=0?'Сегодня задание на карте «'+CITIES[t.map].name+'». Загляни в испытания!':
                FlightAttempts.free()===2&&attempts-paidAttempts-Number(r.reserve)===2?'Две попытки на сегодня готовы! Загляни в испытания.':
                'На сегодня есть три испытания. Нажми на ракету!';
        }else if(upcoming){
            tag='gift';
            text=canReserve(r)?'Зайди завтра и получи запасную попытку!':'Зайди завтра и получи '+reserveCoins+' монет!';
        }else{
            const left=goals(d,r).filter(g=>!g.paid);
            if(!left.length){tag='all';text='Три из трёх! Завтра приготовлю новые задания.'}
            else{
                tag='next'+left[0].id;
                const [k,n,v]=left[0].parts[0], rem=n-v;
                if(k==='signs'&&rem>0&&rem<=5)
                    text='Поймай ещё '+rem+' '+ruPlural(rem,['значок','значка','значков'])+' темы и получи '+left[0].coins+' '+ruPlural(left[0].coins,['монету','монеты','монет'])+'!';
                else text='Загляни в испытания! На очереди «'+left[0].title+'».';
            }
        }
        if(seen.day===d.day&&seen[tag])return null;
        return {id:'awards',target:'openDailyBtn',text,shown(){
            if(todayKey()!==d.day)return;
            const prev=pfLoad(noticeKey,{});
            pfStore(noticeKey,{...(prev.day===d.day?prev:{}),day:d.day,[tag]:true});
        }};
    }
    function openDaily(){
        if(tutorialSession||!pfGet())return;
        pfFeedback();openProfile('awards');
    }
    function refreshQuestionTask(){
        if(!replaceQuestionTask(PG.daily))return;
        const pane=document.getElementById('pfPane');
        if(pane?.querySelector('[data-goals="daily"][aria-pressed=true]')&&!pfRoot.classList.contains('hidden'))render(pane);
    }
    function menuReady(){
        if(tutorialSession||BuboStorage.stopped)return;
        const menu=document.getElementById('startScreen');
        if(!document.hidden&&!gameActive&&!container.inert&&menu?.offsetWidth&&
            !document.documentElement.matches('.booting,.needs-tutorial')&&pfGet()&&record().last!==todayKey()){
            update('login');
        }
        badge();
        refreshQuestionTask();
    }
    if(!tutorialSession){
        document.getElementById('openDailyBtn').addEventListener('click',e=>{e.stopPropagation();openDaily()});
        // В том числе при повторной загрузке банка после ошибки.
        addEventListener('quizbankready',refreshQuestionTask);
        addEventListener('DOMContentLoaded',()=>{
            midnight();menuReady();
            // Наблюдатель также видит смену классов эффектов в полёте.
            // Скрытую кнопку обновим при возвращении в меню.
            const check=()=>{if(!document.hidden&&!gameActive)menuReady()};
            const monitor=new MutationObserver(check),attrs={attributes:true,attributeFilter:['class']};
            monitor.observe(document.getElementById('startScreen'),attrs);
            monitor.observe(document.documentElement,attrs);
            // Таймер в свёрнутой вкладке может опоздать до первого нажатия.
            const wake=()=>{
                if(document.hidden)return;
                if(calendarDate!==todayKey())refreshDate();
                menuReady();
            };
            document.addEventListener('visibilitychange',wake);
            window.addEventListener('pageshow',wake);
        });
    }
    return {dailyCards,reserveCoins,key,noticeKey,notice,record,prepare,goals,update,event,badge,render,spendReserve,addReserve,canReserve,reserveLimit,menuReady};
})();
