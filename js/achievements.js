// Ротация общая для всех. Личный календарь движется только в дни с новым знаком.
const pfAwards=(()=>{
    const key='bubo_achievements',noticeKey='bubo_award_notice';
    const sections=[['daily','fa-calendar-check','Испытания'],['career','fa-medal','Достижения']];
    const definitions={
        signs:'Поймай 5 знаков вопроса',
        pickups:'Подбери 3 монетных значка',
        steps:'Пройди 2 ступени в любых темах',
        found:'Собери 10 монет в полёте'
    };
    // Два условия средней карточки альтернативны. В последней задаём связь явно.
    const week=[
        [['На взлёт!', 'signs',5],['Ум или хватка','best',3,'pickups',10],['Без царапин','clean',10]],
        [['Золотой след','pickups',3],['Держи темп','road',3,'steps',5],['Сотня на финише','wins',1,'found',100,'and']],
        [['По ступенькам','steps',2],['Смекалка в цене','right',4,'found',40],['Дальний рейс','most',40,'clean',5,'and']],
        [['Мелочь, а приятно','found',10],['Точно в цель','best',3,'clean',5],['На одном дыхании','most',20]],
        [['Разомни крылья','signs',5],['Голова или кошелёк','right',3,'pickups',10],['Два крыла','clean',10,'five',2]],
        [['Монета к монете','pickups',3],['Быстрее мысли','fast',2,'signs',20],['Победа с блеском','wins',1,'clean',5,'and']],
        [['Выше и выше','steps',2],['Находчивость','road',3,'pickups',10],['Высший пилотаж','best',5,'clean',15]]
    ];
    const glues=t=>t.replace(/(^|\s)(на|от|с|из|и|в|во|к|без|за|по|до|у|для|не|\d+) (?=\S)/gi,'$1$2 ');
    const words={
        signs:n=>n+' знаков вопроса',pickups:n=>n+(n===3?' монетных значка':' монетных значков'),
        steps:n=>n+(n===2?' ступени':' ступеней'),found:n=>n+' монет в полёте',
        best:n=>n+' верных '+(n===3?'ответа':'ответов')+' подряд',road:n=>n+' верных ответа в пути',
        right:n=>n+' верных ответа',fast:n=>n+' верных ответа в Блице',
        clean:n=>n+' знаков до первого урона',most:n=>n+' знаков в одной теме',
        wins:()=>'Победа',five:()=>'по 5 знаков в двух темах'
    };
    function record(){
        const data=pfLoad(key,{});
        if(data.v===2)return data;
        // Не платим повторно за уже полученные в день перехода три места в календаре.
        const paid=['sky','mind','tour'].map(k=>!!data.daily?.includes(k));
        return {v:2,day:data.day||'',paid,total:0,days:0,last:'',triple:false,reserve:false};
    }
    function metrics(d){
        const by=Object.values(d.byTopic||{}), q=d.answers||{};
        return {signs:d.flightQuestions||0,pickups:d.pickups||0,steps:d.steps||0,found:d.found||0,
            best:q.best||0,right:q.right||0,road:q.road||0,fast:q.fast||0,
            most:Math.max(0,...by),five:by.filter(n=>n>=5).length,clean:d.bestClean||0,wins:d.wins||0};
    }
    const rotation=day=>((Math.floor(Date.parse(day)/86400000)+3)%7+7)%7;
    function goals(d,r){
        const m=metrics(d);
        return week[rotation(d.day)].map(([title,k,n,k2,n2,op],id)=>{
            const a=m[k]>=n,b=k2&&m[k2]>=n2,both=op==='and';
            const done=!!(k2?(both?a&&b:a||b):a);
            const paid=r.day===d.day&&r.paid[id];
            return {id,title,coins:id===2?10:5,paid,done,
                parts:[[k,n,m[k]],...(k2?[[k2,n2,m[k2]]]:[])],both};
        });
    }
    const within=days=>days?(days-1)%28+1:0;
    const bonus=days=>days===2||within(days)===28?'attempt':days>0&&days%7===0?'coins':null;
    const canReserve=r=>!r.reserve&&attempts<99;
    function spendReserve(){
        const r=record();
        if(!r.reserve)return;
        r.reserve=false;BuboStorage.setItem(key,JSON.stringify(r));
    }
    function update(){
        if(tutorialSession||BuboStorage.stopped||FLIGHT_GOAL<70||collected?.quiz?.practice)return;
        const d=pfTodayXp(),r=record();
        if(r.day>d.day)return;
        if(r.day!==d.day){r.day=d.day;r.paid=[false,false,false]}
        const countDay=d.flightQuestions>0&&r.last!==d.day;
        const arrived=goals(d,r).filter(g=>g.done&&!g.paid);
        if(!countDay&&!arrived.length)return;
        let coins=0,present='';
        const titles=[];
        BuboStorage.transaction(()=>{
            if(countDay){
                r.last=d.day;
                const gift=bonus(++r.days);
                if(gift){
                    if(gift==='attempt'&&canReserve(r)){
                        r.reserve=true;attempts++;zeroDay=failedTopic='';
                        present='attempt';
                    }else{
                        coins+=25;present='coins';
                    }
                    if(gift==='attempt')r.lastPrize=present;
                }
            }
            for(const g of arrived){
                r.paid[g.id]=true;
                coins+=g.coins;r.total++;titles.push(g.title);
            }
            if(arrived.length&&r.paid.every(Boolean))r.triple=true;
            BuboStorage.setItem(key,JSON.stringify(r));
            if(coins)coinsAdd(coins);
            if(arrived.length)medals.daily(r.total,r.triple);
            pfSaveProg();
            if(pfStatsDirty){pfStore(PS_KEY,PS);pfStatsDirty=false}
        });
        if(present==='attempt')updateAttemptsHUD();
        if(titles.length||present)medals.notify(titles,coins,present);
        badge();
    }
    const accents=['#5ddaff','#ca9aff','#ffcb63'];
    const icons={signs:'fa-feather',pickups:'fa-coins',steps:'fa-stairs',found:'fa-coins',best:'fa-bolt',
        road:'fa-comment-dots',right:'fa-brain',fast:'fa-bolt',clean:'fa-shield-halved',most:'fa-route',
        wins:'fa-trophy',five:'fa-layer-group'};
    function card(g){
        const {id,parts,title,coins,paid}=g;
        const rows=parts.map(([kind,goal,value],index)=>{
            const count=Math.min(value,goal);
            const label=parts.length===1 && definitions[kind]?definitions[kind]:words[kind](goal);
            const text=(index?(g.both?'и ':'или '):'')+glues(label);
            return '<div class="goal-line'+(count===goal?' met':'')+'"><span>'+text+'</span><b>'+count+'/'+goal+'</b></div>';
        }).join('');
        const fractions=parts.map(([,goal,value])=>Math.min(1,value/goal));
        const pct=paid?1:g.both?(fractions[0]+fractions[1])/2:Math.max(...fractions);
        return `<div data-goal="${id}" class="goal-card${paid?' done':''}" style="--ink:${accents[id]}">
            <span class="goal-icon"><i class="fa-solid ${paid?'fa-check':icons[parts[0][0]]}" aria-hidden="true"></i></span>
            <div class="goal-copy">
                <div class="goal-name"><strong>${title}</strong><span class="goal-prize" aria-label="${paid?'Начислено':'Награда'} ${coins} монет"><i class="fa-solid fa-coins"></i>+${coins}</span></div>
                <div>${rows}</div>
                <div class="goal-progress"><i style="width:${pct*100}%"></i></div>
            </div></div>`;
    }
    function calendar(r,day){
        const today=r.last===day, days=within(r.days), next=r.days+1;
        const progress=days===28&&!today?0:days;
        const coinsInstead=progress===28?r.lastPrize==='coins':!canReserve(r);
        const step=(title,num,glyph)=>`<div class="gift-stop${progress>=num?' received':''}${progress<num&&progress+7>=num?' near':''}">
            <span>${num}-й день</span><strong><i class="fa-solid ${glyph}"></i>${title}</strong>
            <div class="gift-steps" aria-hidden="true">${Array.from({length:7},(_,i)=>'<i class="'+(progress>=num-6+i?'filled':'')+'"></i>').join('')}</div>
        </div>`;
        const rule='Поймай знак вопроса в обычном полёте, чтобы засчитать день. Дни можно пропускать.';
        let help='';
        if(progress===28){
            help=coinsInstead?'Круг завершён! Вместо запасной попытки ты получил 25 монет.':'Круг завершён! Ты получил запасную попытку.';
        }else if(today&&r.days===2&&r.lastPrize){
            help=r.lastPrize==='coins'?'За второй день начислено 25 монет вместо запасной попытки.':'За второй день ты получил запасную попытку.';
        }else if(r.days<2||coinsInstead||bonus(next)==='attempt'){
            const when=r.days<2?'Во второй день':'В 28-й день';
            const limit=r.reserve?'с запасной попыткой':'при 99 попытках';
            help=coinsInstead?when+' '+limit+' — 25 монет.':when+' получишь запасную попытку.';
        }else if(today)help='Сегодняшний день засчитан.';
        return `<div class="goals-heading cal-title"><span><i class="fa-solid fa-gift"></i> Подарки за полёты</span><b>${progress} из 28</b></div>
        <div class="gift-panel" aria-label="Календарь подарков">
            <div class="gift-path">${[7,14,21].map(n=>step('+25',n,'fa-coins')).join('')}${step(coinsInstead?'+25':'+1',28,coinsInstead?'fa-coins':'fa-rotate-right')}</div>
            <p>${glues(rule)}</p>${help?`<p class="gift-status">${glues(help)}</p>`:''}
        </div>`;
    }
    let rollover;
    function render(pane,section='daily'){
        const r=record(),d=pfTodayXp(),list=goals(d,r);
        const nav=sections.map(([id,icon,name])=>`<button type="button" class="ru-tab" style="--c:#ffd58b" data-goals="${id}" aria-pressed="${section===id}"><i class="fa-solid ${icon}"></i>${name}</button>`);
        pane.innerHTML='<div class="ru-nav"><div id="goalTabs" role="group" aria-label="Цели" class="goals-nav ru-tabs">'+nav.join('')+'</div></div><div class="goals-body"></div>';
        syncSectionTabs(pane.querySelector('.goals-nav'));
        const body=pane.querySelector('.goals-body');
        pane.querySelector('.goals-nav').onclick=e=>{
            const button=e.target.closest('[data-goals]');
            if(!button||section===button.dataset.goals)return;
            pfFeedback();
            render(pane,button.dataset.goals);
            pane.closest('#pfWin').scrollTop=0;
            pane.querySelector('[data-goals][aria-pressed=true]').focus({preventScroll:true});
        };
        const daily=section==='daily',total=list.filter(g=>g.paid).length;
        if(!daily)body.classList.add('goals-career');
        body.innerHTML=daily?`<div class="goals-heading">Сегодня<b>${total} из 3</b></div>
            ${list.map(card).join('')}${calendar(r,d.day)}
            <div class="gift-foot">Монеты начисляются сразу. Новые задания в полночь.</div>`:medals.list();
        medals.scroll(pane.closest('#pfWin'),!daily);
        midnight();
    }
    function midnight(){
        clearTimeout(rollover);
        const at=new Date();at.setHours(24,0,0,50);
        rollover=setTimeout(()=>{
            if(!tutorialSession&&!BuboStorage.stopped){
                checkDailyReset();badge();
                const pane=document.getElementById('pfPane');
                if(pane?.querySelector('[data-goals="daily"][aria-pressed=true]')&&!pfRoot.classList.contains('hidden'))render(pane);
                midnight();
            }
        },Math.max(100,at.getTime()-Date.now()));
    }
    function badge(){
        const button=document.getElementById('openDailyBtn');
        if(!button||tutorialSession)return;
        const r=record(),day=todayKey(),total=r.day===day?r.paid.filter(Boolean).length:0;
        const ready=!!bonus(r.days+1)&&r.last!==day;
        button.classList.toggle('all-done',total===3);
        button.classList.toggle('bonus-day',ready);
        const label='Испытания сегодня · '+total+' из 3'+(ready?' · Есть подарок':'');
        button.setAttribute('aria-label',label);button.title=label;
    }
    function notice(){
        if(tutorialSession||!pfGet()||route.pending||route.draw||!attempts)return null;
        const d=pfTodayXp(),r=record(), list=goals(d,r);
        const seen=pfLoad(noticeKey,{});
        const isNew=r.last!==d.day, upcoming=bonus(r.days+1);
        let tag,text;
        if(isNew){
            tag='today';
            text=upcoming==='attempt'&&canReserve(r)?'Поймай первый знак и получи запасную попытку!':
                upcoming?'Сегодня за первый знак — ещё 25 монет!':
                attempts-paidAttempts-Number(r.reserve)===2?'Две попытки на сегодня готовы! Загляни в испытания.':
                'На сегодня есть три испытания. Нажми на ракету!';
        }else if(upcoming){
            tag='gift';
            text=upcoming==='attempt'&&canReserve(r)?'В следующий день полётов за первый знак подарю запасную попытку!':'Ещё один игровой день — и 25 монет твои!';
        }else{
            const left=list.filter(g=>!g.paid);
            if(!left.length){tag='all';text='Три из трёх! Завтра приготовлю новые задания.'}
            else{
                tag='next'+left[0].id;
                const [k,n,v]=left[0].parts[0], rem=n-v;
                if((k==='signs'||k==='most')&&rem>0&&rem<=5&&!left[0].both)
                    text='Ещё '+rem+' '+ruPlural(rem,['знак','знака','знаков'])+(k==='most'?' в одной теме':'')+' до награды!';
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
    // Анонс редкого приза показываем один раз в меню. Вопрос, урок и итоги не прерываем.
    function invite(){
        const menu=document.getElementById('startScreen'),r=record(),day=todayKey();
        if(tutorialSession||BuboStorage.stopped||!attempts||!canReserve(r)||r.last===day||bonus(r.days+1)!=='attempt'||
            r.invited===day||!pfGet()||document.hidden||gameActive||route.pending||route.draw||
            !menu.offsetWidth||menu.classList.contains('menu-under-pop')||
            document.documentElement.matches('.booting,.needs-tutorial')||
            document.querySelector('dialog[open],#profModal:not(.hidden),#shopModal:not(.hidden),#rouletteModal:not(.hidden),#settingsModal:not(.hidden),#winModal:not(.hidden),#cityModal:not(.hidden),#rulesModal:not(.hidden),#gameOverModal:not(.hidden)'))return;
        const modal=document.createElement('dialog');
        modal.className='gift-invite';modal.setAttribute('aria-labelledby','giftTitle');
        modal.innerHTML=`<button class="gift-close" aria-label="Закрыть"><i class="fa-solid fa-xmark"></i></button>
            <div class="gift-emblem"><i class="fa-solid fa-rotate-right"></i><b>+1</b></div>
            <h2 id="giftTitle">Запасная попытка!</h2>
            <p>Поймай сегодня знак вопроса в обычном полёте. Запасная попытка не сгорит в полночь.</p>
            <button type="button" class="btn-bubo gift-open" autofocus><i class="fa-solid fa-calendar-check"></i> К испытаниям</button>`;
        document.body.append(modal);
        modal.querySelector('.gift-close').onclick=()=>modal.close();
        modal.querySelector('.gift-open').onclick=()=>{modal.close();openDaily()};
        modal.onclose=()=>{modal.remove();medals.resume()};
        modal.showModal();
        r.invited=day;pfStore(key,r);
    }
    function openDaily(){
        if(tutorialSession||!pfGet())return;
        pfFeedback();openProfile('awards');
    }
    let timer;
    function menuReady(){
        badge();
        if(!tutorialSession && !BuboStorage.stopped){
            clearTimeout(timer);
            timer=setTimeout(invite,600);
        }
    }
    if(!tutorialSession){
        document.getElementById('openDailyBtn').addEventListener('click',e=>{e.stopPropagation();openDaily()});
        addEventListener('DOMContentLoaded',()=>{
            midnight();menuReady();
            const check=()=>{if(!document.hidden)menuReady()};
            const monitor=new MutationObserver(check),attrs={attributes:true,attributeFilter:['class']};
            monitor.observe(document.getElementById('startScreen'),attrs);
            monitor.observe(document.documentElement,attrs);
            document.addEventListener('visibilitychange',check);
        });
    }
    return {key,noticeKey,notice,record,goals,update,badge,render,spendReserve,menuReady};
})();
