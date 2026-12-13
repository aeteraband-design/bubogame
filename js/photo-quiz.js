// Фотографии загружаются по мере игры. У пробника свой порядок и своё хранилище.
function qzEscape(s) {
    return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function qzPhoto(q, preview=false) {
    const f=q.photo;
    if (!f) return '';
    const img='<img alt="Иллюстрация к вопросу" '+(preview?'loading="lazy" ':'')+'src="'+f.src+'">';
    const backdrop=f.fit==='contain'?'<span class="qp-blur" aria-hidden="true" style="background-image:url('+f.src+')"></span>':'';
    if (preview) return '<div class="qp-shot '+f.fit+'">'+img+'</div>';
    return '<button type="button" class="qp-shot '+f.fit+'" data-zoom="'+f.code+'" aria-label="Увеличить изображение">'+backdrop+img+
        '<i class="fa-solid fa-magnifying-glass-plus"></i></button>';
}
function qzWhy(q) {
    if (!q.why) return '';
    const f=q.photo;
    const link=(url,caption)=>'<a target="_blank" rel="noopener noreferrer" href="'+qzEscape(url)+'">'+qzEscape(caption)+'</a>';
    return '<div class="qp-why">'+qzEscape(q.why)+(f?'<small>'+link(f.url,f.author)+' · '+
        (f.terms?link(f.terms,f.license):qzEscape(f.license))+'</small>':'')+'</div>';
}
function qzPhotoLink(){
    return '<div class="qp-links">'+qzCollectionLink()+
        '<button type="button" class="qc-link qp-link" data-photo="open"><i class="fa-solid fa-camera"></i>Обо всём · Фото</button></div>';
}
function qzPhotoClose(){
    document.getElementById('qpZoom')?.close();
}
function qzPhotoZoom(code){
    const q=QZ_PHOTOS.find(row=>row.photo.code===code);
    if (!q) return;
    const dialog=document.createElement('dialog');
    dialog.id='qpZoom';
    dialog.setAttribute('aria-label','Увеличенная фотография');
    dialog.innerHTML='<img src="'+q.photo.src+'" alt="Иллюстрация к вопросу"><button aria-label="Закрыть фото"><i class="fa-solid fa-xmark"></i></button>';
    dialog.onclick=()=>dialog.close();
    dialog.onclose=()=>dialog.remove();
    qzRoot.append(dialog);
    dialog.showModal();
}
const qzPhotoTest=(()=>{
    const key='bubo_phototest_v1';
    let state, pool, q, order, choice;
    function save(){
        try {BuboStorage.setItem(key,JSON.stringify(state));} catch(e){}
    }
    function open(){
        clearTimeout(qzCountdown);
        QS.phase='photos';
        QS.round=null;
        let old;
        try {old=JSON.parse(BuboStorage.getItem(key));} catch(e){}
        const clean=list=>Array.isArray(list)?[...new Set(list.filter(k=>QZ_PHOTOS.some(p=>p.photo.code===k)))]:[];
        state={marked:clean(old?.marked),seen:clean(old?.seen),theme:old?.theme||'',lvl:old?.lvl||'',cur:old?.cur};
        select();
    }
    function select(){
        pool=QZ_PHOTOS.filter(x=>(!state.theme||state.theme===x.theme)&&(!state.lvl||state.lvl===x.lvl));
        if(!pool.length){state.theme=state.lvl='';return select()}
        next(true);
    }
    function next(resume=false){
        const free=pool.filter(x=>!state.seen.includes(x.photo.code));
        q=resume&&free.find(x=>x.photo.code===state.cur);
        if(!q){
            const items=free.length?free:pool;
            if(!free.length) state.seen=state.seen.filter(code=>!pool.some(x=>x.photo.code===code));
            const other=items.length>1 ? items.filter(x=>x.photo.code!==state.cur) : items;
            q=other[Math.floor(Math.random()*other.length)];
        }
        state.cur=q.photo.code;order=qzShuffleOrd();choice=null;
        save();render();
    }
    function fields(list,current,title,key){
        return '<select aria-label="'+title+'" data-filter="'+key+'"><option value="">'+title+'</option>'+
            list.map(x=>'<option value="'+x.id+'"'+(x.id===current?' selected':'')+'>'+x.name+'</option>').join('')+'</select>';
    }
    function render(){
        const theme=qzTheme(q.theme),level=qzLevel(q.lvl),f=q.photo;
        const done=pool.filter(x=>state.seen.includes(x.photo.code)).length;
        const marked=state.marked.includes(f.code);
        const opts=QZ_LETTERS.map((L,i)=>{
            const a=order[i],status=!choice?'':a===q.correct?' ok':choice===a?' bad':' dim';
            return `<button type="button" class="qz-o${status}" data-photo="answer" data-option="${a}" style="--c:${QZ_BALL_COL[L]}" ${choice?'disabled':''}><b style="background:${QZ_BALL_COL[L]}${qzTxt(L)}">${L}</b><span>${qzEscape(q.options[a])}</span></button>`;
        }).join('');
        qzBody().innerHTML=`<section class="qp" style="--tc:${level.col}">
            <header><button data-photo="exit" aria-label="К вопросам дня"><i class="fa-solid fa-arrow-left"></i></button><div>Обо всём · Фото<small>Без лимита, таймера и наград</small></div></header>
            <div class="qp-filters">${fields(QZ_THEMES.filter(t=>QZ_PHOTOS.some(x=>x.theme===t.id)),state.theme,'Все темы','theme')}${fields(QZ_LEVELS,state.lvl,'Все уровни','lvl')}</div>
            <div class="qp-line"><b style="color:${theme.col}">${theme.name}</b><span>${level.name}</span><b>№${f.number}</b></div>
            <div class="qz-card"><div class="qp-question">${qzEscape(q.question)}</div>${qzPhoto(q)}<div class="qz-opts">${opts}</div></div>
            ${choice?`<div class="qp-feedback" style="color:${choice===q.correct?'#69ebac':'#ffa49c'}">${choice===q.correct?'Верно!':'Ответ — '+qzEscape(q.options[q.correct])}</div>${qzWhy(q)}`:''}
            <button type="button" class="btn-bubo qz-btn" data-photo="next">${choice?(done===pool.length?'ЕЩЁ ОДИН КРУГ':'СЛЕДУЮЩИЙ ВОПРОС'):'ПРОПУСТИТЬ'}</button>
            <div class="qp-actions"><button type="button" data-photo="mark" aria-pressed="${marked}"><i class="fa-solid fa-flag"></i> ${marked?'Снять отметку':'Отметить'}</button><button type="button" data-photo="list">Отметки · ${state.marked.length}</button></div>
            <footer>Пройдено ${done} из ${pool.length}</footer></section>`;
        const img=qzBody().querySelector('img');
        img.onerror=()=>{
            if(!img.isConnected)return;
            img.parentElement.outerHTML='<button data-photo="retry">Не удалось загрузить фото. Повторить</button>';
            qzBody().querySelectorAll('[data-option]').forEach(b=>b.disabled=true);
        };
        document.getElementById('qzWin').scrollTop=0;
    }
    function list(){
        const items=QZ_PHOTOS.filter(x=>state.marked.includes(x.photo.code));
        qzBody().innerHTML=`<section class="qp"><header><button data-photo="retry" aria-label="Назад"><i class="fa-solid fa-arrow-left"></i></button>Отметки · ${items.length}</header>
            ${items.length?'<button data-photo="copy">Скопировать номера</button><div class="qp-numbers">'+items.map(x=>'№'+x.photo.number).join(', ')+'</div>':'Нажми «Отметить» под вопросом, который стоит доработать.'}
            ${items.map(x=>`<button class="qp-review" data-photo="review" data-code="${x.photo.code}">№${x.photo.number} · ${qzTheme(x.theme).name}<br>${qzEscape(x.question)}</button>`).join('')}</section>`;
        document.getElementById('qzWin').scrollTop=0;
    }
    function act(b){
        const a=b.dataset.photo;
        if(a==='open')return open();
        if(QS.phase!=='photos')return;
        if(a==='exit')return qzRenderReady();
        if(a==='retry')return render();
        if(a==='list')return list();
        if(a==='next')return next();
        if(a==='copy'){
            const el=qzBody().querySelector('.qp-numbers');
            const manual=()=>{const r=document.createRange();r.selectNodeContents(el);getSelection().removeAllRanges();getSelection().addRange(r);b.textContent='Номера выделены'};
            if(!navigator.clipboard)return manual();
            navigator.clipboard.writeText(el.textContent).then(()=>b.textContent='Скопировано',manual);
        }
        if(a==='review'){
            q=QZ_PHOTOS.find(x=>x.photo.code===b.dataset.code);
            if(!pool.includes(q)){state.theme=state.lvl='';pool=QZ_PHOTOS}
            choice=null;order=qzShuffleOrd();render();
        }
        if(a==='answer'&&!choice){
            const img=qzBody().querySelector('img');
            if(!img?.naturalWidth)return;
            choice=b.dataset.option;
            if(!state.seen.includes(q.photo.code))state.seen.push(q.photo.code);
            save();render();
            qzBody().querySelector('.qp-feedback').scrollIntoView({block:'nearest'});
        }
        if(a==='mark'){
            const k=q.photo.code;
            state.marked=state.marked.includes(k)?state.marked.filter(x=>x!==k):state.marked.concat(k);
            save();render();
        }
    }
    return {act,filter(el){state[el.dataset.filter]=el.value;select()}};
})();
