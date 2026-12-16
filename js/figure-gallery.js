// Витрина использует тот же прогресс, что и «Цель полёта».
const figureGallery=(()=>{
    // Свет сверху справа, на помосте и слева, как на соответствующей карте.
    const lighting={
        city:['#ffdeb1'],harbour:['#9fefff','#70efff','#e374ff'],
        north:['#bbeaff','#9feaff','#9feaff','#69efcf'],forest:['#ffebbf','#ffb360','#dc9252'],
        jungle:['#caffdf','#93ffbd','#6cead2'],desert:['#ffe6af','#ffae47']
    };
    let section, map, detail, scroll, observer;
    const count=id=>relicCount(route.flights[id]);
    const owned=id=>count(id)>=CRYSTAL_GOAL;
    const progress=ids=>ids.filter(owned).length+' из '+ids.length;
    const topics=city=>city.id==='forest'?['hp','art','lit','russian']:city.topics;

    function tile(id,index){
        const theme=qzTheme(id),tone=flightColor(theme),locked=!owned(id);
        const [key,glow=tone,left=glow,sky='transparent']=lighting[CITIES[map].id];
        return `<button type="button" class="tile${detail?' single':''}${locked?' locked':''}" data-owl="${index}"
            aria-label="${detail?'К списку фигурок':theme.name+(locked?', закрыта':', открыта')}"
            style="--sky:${sky};--key:${key};--glow:${glow};--left:${left};--t:${tone}">
            <span class="toy"><img alt="" src="assets/figures/${id}${locked?'-mask':''}.webp?v=0.18.49">
            ${locked?'<i class="fa-solid fa-lock"></i>':''}</span><b>${theme.name}</b></button>`;
    }
    function list(restore=false){
        detail=null;
        const chapters=CITIES.map((city,i)=>`<button type="button" data-map="${i}" aria-expanded="${i===map}"
            class="chapter${i===map?' active':''}" style="--mc:${city.color}">
            <i class="fa-solid fa-${city.icon}"></i>${city.name}<span>${progress(city.topics)}</span></button>
            ${i===map?'<div class="folio">'+topics(city).map(tile).join('')+'</div>':''}`).join('');
        section.innerHTML=`<header>Мои фигурки <span>${progress(FLIGHT_TOPICS)}</span></header><div class="book">${chapters}</div>`;
        section.parentElement.scrollTop=0;
        const book=section.querySelector('.book'),active=book.querySelector('.active');
        const fade=()=>{
            const top=book.scrollTop>3?5:0,bottom=book.scrollHeight-book.clientHeight-book.scrollTop>2?25:0;
            book.style.maskImage=top||bottom?`linear-gradient(transparent,black ${top}px,black calc(100% - ${bottom}px),transparent)`:'none';
        };
        book.scrollTop=restore?scroll:Math.max(0,active.offsetTop-book.firstElementChild.offsetTop-1);
        book.onscroll=fade;
        observer?.disconnect();
        observer=new ResizeObserver(fade);
        observer.observe(book);
        fade();
    }
    function show(index){
        scroll=section.querySelector('.book').scrollTop;
        observer.disconnect();
        const city=CITIES[map],id=topics(city)[index];
        detail=id;
        const n=count(id),left=CRYSTAL_GOAL-n;
        const caption=left>0?
            `<div class="caption"><b><i class="fa-solid fa-gem"></i>${n} из ${CRYSTAL_GOAL} кристаллов</b>
            <span>Собери ещё ${left}&nbsp;${ruPlural(left,['кристалл','кристалла','кристаллов'])} за&nbsp;один<br>или несколько полётов в&nbsp;этой теме.</span></div>
            <button type="button" class="btn-bubo go" ${map>route.unlocked?'disabled':''}>${map>route.unlocked?
                '<i class="fa-solid fa-lock"></i>КАРТА ЗАКРЫТА':'<i class="fa-solid fa-play"></i>В ПОЛЁТ!'}</button>`:
            `<div class="sum"><i class="fa-solid fa-gem"></i>Собрано кристаллов <b>${n} из ${CRYSTAL_GOAL}</b></div>`;
        section.innerHTML=`<header>Мои фигурки</header><div class="region">${city.name}</div>
            <div class="folio">${tile(id,index)}</div>${caption}`;
        section.parentElement.scrollTop=0;
    }
    function launch(){
        if(map>route.unlocked||gameActive)return;
        if(route.pending||route.draw){closeProfile();openRoulette({});return;}
        const id=detail,city=map;
        const fly=()=>{
            closeProfile();
            chooseCity(city,false,id);
            if(selectedTopic()===id)startOrResumeFlight();
        };
        if(!isFlightPaused||selectedTopic()===id){fly();return;}
        const confirm=goldDialog('<h2>Сменить тему?</h2><p>Полёт на паузе завершится. Собранные&nbsp;знаки сохранятся.</p><button class="gd-main">Сменить тему</button>');
        confirm.querySelector('.gd-main').onclick=()=>{confirm.close();fly();};
    }
    function open(){
        if(section)return;
        pfFeedback();
        const win=document.getElementById('pfWin');
        section=document.createElement('section');
        section.className='closet gallery';
        win.classList.add('in-closet');
        win.append(section);
        map=route.current;
        list();
        section.onclick=e=>{
            const button=e.target.closest('button');
            if(!button||button.disabled)return;
            pfFeedback();
            if(button.dataset.map!==undefined){
                map=Number(button.dataset.map);
                list();
            }else if(button.classList.contains('go'))launch();
            else if(detail)list(true);
            else show(Number(button.dataset.owl));
        };
    }
    function close(){
        if(!section)return;
        observer.disconnect();
        section.parentElement.classList.remove('in-closet');
        section.remove();section=null;detail=null;
    }
    function back(){
        if(!section)return false;
        pfFeedback();
        if(detail)list(true);else close();
        return true;
    }
    return {open,close,back};
})();
