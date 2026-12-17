// Витрина использует тот же прогресс, что и «Цель полёта».
const figureGallery=(()=>{
    // Свет сверху справа, на помосте и слева, как на соответствующей карте.
    const lighting={
        city:['#ffdeb1'],harbour:['#9fefff','#70efff','#e374ff'],
        north:['#bbeaff','#9feaff','#9feaff','#69efcf'],forest:['#ffebbf','#ffb360','#dc9252'],
        jungle:['#caffdf','#93ffbd','#6cead2'],desert:['#ffe6af','#ffae47']
    };
    let section, map, detail, scroll, observer;
    const counter=document.createElement('div');
    counter.className='totalToys';
    const count=id=>relicCount(route.flights[id]);
    const owned=id=>previewAllFigures() || count(id)>=CRYSTAL_GOAL;
    function progress(ids){
        const n=ids.filter(owned).length;
        const done=n===ids.length?'<i class="fa-solid fa-circle-check" aria-hidden="true"></i>':'';
        return done+n+' из '+ids.length;
    }
    const topics=city=>city.id==='forest'?['hp','art','lit','russian']:city.topics;

    function tile(id,index,cityIndex=map){
        const stars=[[8,29,11],[21,12,7],[90,44,10],[9,73,7]].map(([x,y,size],j)=>{
            const delay=((cityIndex*4+index)*.83+j*1.29)%3.6;
            return `<span aria-hidden="true" class="glimmer" style="left:${x}%;top:${index===3&&y<50?y-5:y}%;font-size:${size}px;animation-delay:-${delay}s">✦</span>`;
        }).join('');
        const theme=qzTheme(id),tone=flightColor(theme),locked=!owned(id);
        const [key,glow=tone,left=glow,sky='transparent']=lighting[CITIES[cityIndex].id];
        return `<button type="button" data-city="${cityIndex}" class="tile${detail?' single':''}${locked?' locked':''}" data-owl="${index}"
            aria-label="${detail?'К списку фигурок':theme.name+(locked?', закрыта':', открыта')}"
            style="--sky:${sky};--key:${key};--glow:${glow};--left:${left};--t:${tone}">
            <span class="toy"><img alt="" src="assets/figures/${id}${locked?'-mask':''}.webp?v=0.18.49">
            ${locked?'<i class="fa-solid fa-lock"></i>':''}${stars}</span><b>${theme.name}</b></button>`;
    }
    function list(restore=false){
        detail=null;
        const chapters=CITIES.map((city,i)=>`<article>
            <div class="band" style="--c:${city.color}"><canvas aria-hidden="true" width="664" height="133"></canvas>
                <div><em>КАРТА ${i+1}</em><strong>${city.name}</strong></div><small>${progress(city.topics)}</small>
            </div>
            <div class="folio">${topics(city).map((id,j)=>tile(id,j,i)).join('')}</div>
        </article>`).join('');
        section.innerHTML=qzHead(null,'МОЯ КОЛЛЕКЦИЯ<br>ФИГУРОК','gem')+
            `<div class="book">${chapters}</div>`;
        section.after(counter);
        counter.innerHTML=`${progress(FLIGHT_TOPICS)}`;
        section.parentElement.scrollTop=0;
        section.querySelectorAll('.band canvas').forEach((el,i)=>{
            const pic=cityPicture(i,'album'), h=pic.width*el.height/el.width;
            el.getContext('2d').drawImage(pic,0,(pic.height-h)*.67,pic.width,h,0,0,el.width,el.height);
        });
        const book=section.querySelector('.book'), rows=Array.from(book.children);
        const fade=()=>{
            const aligned=rows.some(el=>Math.abs(el.offsetTop-book.scrollTop)<2);
            book.style.setProperty('--upper',aligned||book.scrollTop<3?'0px':'6px');
            book.style.setProperty('--lower',book.scrollHeight-book.scrollTop-book.clientHeight<2?'0px':innerHeight<600?'6px':'16px');
        };
        book.scrollTop=restore?scroll:rows[map].offsetTop;
        book.onscroll=fade;
        observer?.disconnect();
        observer=new ResizeObserver(fade);
        observer.observe(book);
        fade();
    }
    function show(index){
        scroll=section.querySelector('.book').scrollTop;
        counter.remove();
        observer.disconnect();
        const city=CITIES[map],id=topics(city)[index];
        detail=id;
        const n=count(id),left=CRYSTAL_GOAL-n;
        const caption=!owned(id)?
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
            if(button.classList.contains('go'))launch();
            else if(detail)list(true);
            else {map=Number(button.dataset.city);show(Number(button.dataset.owl));}
        };
    }
    function close(){
        if(!section)return;
        counter.remove();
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
