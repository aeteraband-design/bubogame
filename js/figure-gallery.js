function figureHead(title, icon) {
    return '<div class="qz-top"><div class="qz-emb2"><div class="qz-glow"></div><div class="qz-ring"></div><div class="qz-core"><i class="fa-solid fa-' + icon + '"></i></div>'
        + [[-50, -18, 8, 0], [52, 10, 7, .9], [36, -40, 6, 1.7]].map(([x, y, s, d]) => `<i class="qz-tw" style="left:calc(${50 + x * 100 / 106}% - ${s / 2}px);top:calc(${50 + y * 100 / 106}% - ${s / 2}px);--s:${s}px;--d:${d}s">✦</i>`).join('') + '</div>'
        + '<div class="qz-title2"><b>' + title + '</b>'
        + '</div></div>';
}
// Витрина использует тот же прогресс, что и «Цель полёта».
const figureGallery=(()=>{
    // Одинаковая сцена на любой карте. Порядок тем совпадает с меню.
    let section,detail,scroll=0,observer,visible,kept;
    const warmed=new Map();
    const counter=document.createElement('div');
    counter.className='totalToys';
    const count=id=>GemBook.count(id);
    const owned=id=>previewAllFigures() || count(id)>=CRYSTAL_GOAL;
    function progress(ids){
        const n=ids.filter(owned).length;
        const done=n===ids.length?'<i class="fa-solid fa-circle-check" aria-hidden="true"></i>':'';
        return done+n+' из '+ids.length;
    }
    const topics=()=>PairBook.topics().filter(hasTopicFigure);
    const thumbnail=id=>goalFigureUrl(id,!owned(id)&&!GemBook.ratio(id));
    // Видны примерно три ряда по две совы. После перехода из профиля
    // список прокручивается к выбранной теме, в том числе в конце альбома.
    function preload(){
        const ids=topics(), row=Math.floor(ids.indexOf(selectedTopic())/2);
        const first=Math.max(0,Math.min(ids.length-6,(row-1)*2));
        warmed.clear();
        for(const id of ids.slice(first,first+6)){
            const image=new Image();
            image.alt='';
            image.src=thumbnail(id);
            warmed.set(id,image);
        }
    }
    async function paint(tile){
        const id=tile.dataset.id,src=thumbnail(id);
        let image=tile.querySelector('img');
        if(!image.hasAttribute('src')||(image.complete&&!image.naturalWidth)){
            const warm=warmed.get(id);
            warmed.delete(id);
            if(warm?.getAttribute('src')===src&&(!warm.complete||warm.naturalWidth)){
                image.replaceWith(warm);
                image=warm;
            }else{
                // WebKit сохраняет ошибку при присваивании того же src.
                if(image.hasAttribute('src')){
                    const retry=new Image();
                    retry.alt='';
                    image.replaceWith(retry);
                    image=retry;
                }
                image.src=src;
            }
        }
        // Крупную версию запрашиваем только при открытии самой фигурки.
        // Миниатюра остаётся на месте до готовности оригинала и при его ошибке.
        if(tile.classList.contains('single')&&!tile.classList.contains('locked')){
            if(image.getAttribute('src')===showcaseArt[id])return;
            const full=new Image();
            full.alt='';
            if(shareFigureMask&&showcasePreview[id])full.crossOrigin='anonymous';
            full.src=showcaseArt[id];
            if(await decodeFigure(full)&&tile.isConnected)image.replaceWith(full);
            return;
        }
        if(!tile.classList.contains('locked')||tile.querySelector('[data-drawn]'))return;
        if(await decodeFigure(image)&&tile.isConnected)CrystalFigure.show(tile,id,image);
    }
    function watch(book,rows){
        visible?.disconnect();
        if(!window.IntersectionObserver){rows.forEach(paint);return}
        visible=new IntersectionObserver((entries,watcher)=>{
            for(const e of entries)if(e.isIntersecting&&e.target.isConnected){
                watcher.unobserve(e.target);
                paint(e.target);
            }
        },{root:book,rootMargin:'48px 0px'});
        rows.forEach(el=>visible.observe(el));
    }
    // При возврате сети повторяем только неудачные запросы на видимом экране.
    function recover(){
        if(detail)paint(section.querySelector('.single'));
        else{
            const book=section.querySelector('.book');
            watch(book,book.querySelectorAll('.tile'));
        }
    }
    function tile(id,index){
        const stars=[[8,29,11],[21,12,7],[90,44,10],[9,73,7]].map(([x,y,size],j)=>{
            const delay=(index*.83+j*1.29)%3.6;
            return `<span aria-hidden="true" class="glimmer" style="left:${x}%;top:${index===3&&y<50?y-5:y}%;font-size:${size}px;animation-delay:-${delay}s">✦</span>`;
        }).join('');
        const theme=qzTheme(id),tone=flightColor(theme),locked=!owned(id);
        const key=tone,glow=tone,left=tone,sky=tone;
        return `<button type="button" data-id="${id}" class="tile${detail?' single':''}${locked?' locked':''}" data-owl="${index}"
            aria-label="${detail?'К списку фигурок':theme.name+(locked?', собрано '+GemBook.percent(id)+'%':', открыта')}"
            style="--sky:${sky};--key:${key};--glow:${glow};--left:${left};--t:${tone}">
            <span class="toy"><img alt="">
            ${locked?`<canvas class="gem-art" data-figure="${id}" aria-hidden="true"></canvas>`:''}${stars}</span>
            <b>${theme.name}</b>${detail?'':`<small><i class="fa-solid ${locked?'fa-gem':'fa-circle-check'}"></i>${locked?GemBook.percent(id)+'%':'Открыта'}</small>`}</button>`;
    }
    function list(restore=false){
        detail=null;
        if(restore&&kept){
            section.replaceChildren(...kept);
            kept=null;
        }else{
            const chapters='<div class="folio">'+topics().map((id,j)=>tile(id,j)).join('')+'</div>';
            section.innerHTML=figureHead('МОЯ КОЛЛЕКЦИЯ<br>ФИГУРОК','gem')+
                `<div class="book">${chapters}</div>`;
        }
        section.after(counter);
        counter.innerHTML=`${progress(topics())}`;
        section.parentElement.scrollTop=0;
        const book=section.querySelector('.book'), rows=Array.from(book.querySelectorAll('.tile'));
        const fade=()=>{
            const aligned=rows.some(el=>Math.abs(el.offsetTop-book.scrollTop)<2);
            book.style.setProperty('--upper',aligned||book.scrollTop<3?'0px':'6px');
            book.style.setProperty('--lower',book.scrollHeight-book.scrollTop-book.clientHeight<2?'0px':innerHeight<600?'6px':'16px');
        };
        book.scrollTop=restore?scroll:0;
        if(!restore&&hasTopicFigure(selectedTopic())){
            const current=rows.find(el=>el.dataset.id===selectedTopic());
            if(current)book.scrollTop=Math.max(0,current.offsetTop-book.clientHeight*.35);
        }
        watch(book,rows);
        book.onscroll=fade;
        observer?.disconnect();
        observer=new ResizeObserver(fade);
        observer.observe(book);
        fade();
    }
    function show(index){
        scroll=section.querySelector('.book').scrollTop;
        kept=Array.from(section.childNodes);
        counter.remove();
        observer.disconnect();
        visible?.disconnect();
        const id=topics()[index];
        detail=id;
        const n=count(id),left=CRYSTAL_GOAL-n;
        const caption=!owned(id)?
            `<div class="caption"><b><i class="fa-solid fa-gem"></i>${n} из ${CRYSTAL_GOAL} · ${GemBook.percent(id)}%</b>
            ${GemBook.meter(id)}
            <span>Собери ещё ${left}&nbsp;${ruPlural(left,['кристалл','кристалла','кристаллов'])} в теме «${qzTheme(id).name.replaceAll(' ',' ')}» на любой карте.</span></div>
            <button type="button" class="btn-bubo go"><i class="fa-solid fa-play"></i>В ПОЛЁТ!</button>`:
            `<div class="sum"><i class="fa-solid fa-circle-check"></i>Фигурка открыта</div>`;
        section.innerHTML=`<header>Мои фигурки</header>
            <div class="folio">${tile(id,index)}</div>${caption}`;
        paint(section.querySelector('.single'));
        section.parentElement.scrollTop=0;
    }
    function launch(){
        if(gameActive)return;
        if(route.pending||route.draw){closeProfile();openRoulette({});return;}
        const id=detail,city=route.current;
        closeProfile();
        route.slider=topicSlider.pages().findIndex(a=>a.includes(id));
        chooseCity(city,false,id);
        syncCityMenu();StorageManager.saveLocal();
        if(attempts>0||FlightAttempts.held(collected))showFlightGoals('menu');
        else AttemptDialog.paused();
    }
    function open(){
        if(section)return;
        pfFeedback();
        const win=document.getElementById('pfWin');
        section=document.createElement('section');
        section.className='closet gallery';
        win.classList.add('in-closet');
        win.append(section);
        scroll=0;
        list();
        window.addEventListener('online',recover);
        section.onclick=e=>{
            const button=e.target.closest('button');
            if(!button||button.disabled)return;
            pfFeedback();
            if(button.classList.contains('go'))launch();
            else if(detail)list(true);
            else show(Number(button.dataset.owl));
        };
    }
    function close(){
        if(!section)return;
        window.removeEventListener('online',recover);
        counter.remove();
        observer.disconnect();
        section.parentElement.classList.remove('in-closet');
        visible?.disconnect();
        warmed.clear();kept=null;
        section.remove();section=null;detail=null;
        prepareGoalFigures();
    }
    function back(){
        if(!section)return false;
        pfFeedback();
        if(detail)list(true);else close();
        return true;
    }
    return {preload,open,close,back};
})();
