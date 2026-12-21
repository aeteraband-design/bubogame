// Окно отдельного вопроса. Фон берём с уже нарисованного кадра один раз.
const FlightCard=(()=>{
    const conf=FlightRing.config,letters='ABCD',palette=['#ff8709','#15ced7','#547eff','#ff59a7'];
    const txt=qzText,choice=t=>qzText(t,true);
    const icon=(name)=>'<i class="fa-solid fa-'+name+'" aria-hidden="true"></i>';
    const el=document.createElement('section'),panel=document.createElement('div'),image=document.createElement('canvas');
    el.id='fqLayer';el.hidden=true;el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');
    el.setAttribute('aria-label','Вопрос в полёте');panel.className='fq-panel';panel.tabIndex=-1;
    image.className='fq-back';el.append(image,panel);container.appendChild(el);
    const at=s=>panel.querySelector(s);
    let touch=null,unlock=0,mode='';
    function open(){
        el.hidden=false;el.classList.remove('returning');
        el.dataset.scene=conf.background;el.dataset.layout=conf.layout||'keys';
        const theme=qzTheme(selectedTopic());
        el.style.setProperty('--ink',theme.col);
        if(conf.background==='frost'){
            const k=Math.min(1,270/canvas.width),w=Math.ceil(canvas.width*k),h=Math.ceil(canvas.height*k);
            image.width=w;image.height=h;
            const g=image.getContext('2d',{alpha:false});
            g.drawImage(canvas,0,0,w,h);g.filter='blur(3px)';g.drawImage(canvas,-3,-3,w+6,h+6);
        }
        panel.focus({preventScroll:true});
    }
    function page(kind,html){
        mode=kind;touch=null;unlock=kind==='ask'?0:performance.now()+240;
        panel.dataset.view=kind;panel.innerHTML=html;panel.focus({preventScroll:true});
    }
    function close(){
        el.hidden=true;panel.replaceChildren();image.width=image.height=1;
        mode='';touch=null;
    }
    const button=(act,label)=>'<button class="btn-bubo fq-action" data-fq="'+act+'">'+label+'</button>';
    function message(title,body,act,label){
        el.classList.remove('returning');
        page('message','<div class="fq-cap">'+title+'</div><p>'+txt(body)+'</p>'+(act?button(act,label):''));
    }
    function question(s,ev,q){
        const t=qzTheme(selectedTopic()),result=ev.result,answer=!!result,lv=qzLevel(q.lvl);
        const heading=ev.blitz?'Блиц · '+ev.blitz+' из '+s.blitz.size:'Тур '+ev.tour+' из '+ROUND_GOAL;
        const budget=ev.blitz?Math.max(0,s.blitz.size-s.blitz.target-(s.blitzAsked-s.blitzRight)):0;
        let blurb='';
        if(ev.blitz){
            const need=s.blitz.target-s.blitzRight;
            let info;
            if(need<=0)info='Условие Блица выполнено';
            else if(need>s.blitz.size-s.blitzAsked)info=ev.sample?'Урок засчитан и с ошибкой':s.practice?'Продолжай тренировку':'Играй дальше за монеты';
            else if(!budget)info=need===1?'Нужен ещё 1 верный ответ':'Дальше без ошибок · '+need+' из '+need;
            else info='Нужно '+s.blitz.target+' из '+s.blitz.size+' · можно ошибиться';
            blurb='<div class="fq-target">'+icon('star')+' '+txt(info)+'</div>';
        }
        const key=(i,small=false)=>{
            const letter=ev.order[i],text=q.options[letter];
            const state=answer?(letter===q.correct?' hit':letter===result.chosen?' miss':' quiet'):'';
            const badge=state===' hit'?icon('check'):state===' miss'?icon('xmark'):letters[i];
            return `<button class="${small?'fq-key':'fq-option'}${state}" data-pick="${i}" style="--key:${palette[i]}" aria-label="${letters[i]}. ${qzEscape(text)}" disabled><b>${badge}</b>${small?'':'<span>'+choice(text)+'</span>'}</button>`;
        };
        const four=small=>[0,1,2,3].map(i=>key(i,small)).join('');
        const next=ev.sample&&ev.blitz?'Завершить урок':ev.blitz?(ev.blitz>=s.blitz.size?'Итоги':'Дальше'):s.finishing?'К Блицу':'Продолжить полёт';
        const win=answer&&result.ok;
        const resultTitle=win?'Верно!':result?.timeout?'Время вышло':'Неверно';
        const feedback=!answer?'':`<div class="fq-feedback ${win?'correct':'wrong'}" role="status">
            <div class="fq-result">${icon(win?'circle-check':result.timeout?'clock':'circle-xmark')} ${resultTitle}
            ${win&&!ev.sample&&!s.practice?'<span>+'+result.coins+' '+icon('coins')+' &nbsp; +'+result.xp+' опыта</span>':''}</div>
            ${result?.bonus?'<small>В том числе +'+result.bonus+' за Блиц без ошибок</small>':''}
            <p>${txt(q.why||'Верный ответ — '+q.options[q.correct])}</p>
            ${q.photo?'<small>'+txt(q.photo.author+' · '+q.photo.license)+'</small>':''}</div>`;
        const headingIcon=ev.sample?'graduation-cap':t.icon.startsWith('fa-')?t.icon.substring(3):t.icon;
        page(answer?'answer':'ask',`
            <header><span class="fq-icon">${icon(headingIcon)}</span>
                <div class="fq-title"><strong>${ev.sample?'Учебный полёт':txt(t.name)}</strong><small>${heading} · ${txt(lv.name)}</small></div>
                ${answer?'<div class="fq-outcome '+(win?'correct':'wrong')+'">'+icon(win?'check':result.timeout?'clock':'xmark')+'</div>':'<div class="fq-timer"><b></b></div>'}
            </header>
            ${blurb}
            <div class="fq-scroll">
                <div class="fq-body">
                    ${q.photo?'<button data-fq="zoom" class="fq-photo" aria-label="Увеличить фотографию"><img src="'+qzEscape(q.photo.src)+'" alt="Фото к вопросу">'+icon('magnifying-glass-plus')+'</button>':''}
                    <h2>${txt(q.question)}</h2>
                    ${answer?'':s.practice?'<div class="fq-value">Тренировка без наград</div>':'<div class="fq-value">'+icon('coins')+(ev.sample?' В игре за ответ':' За верный ответ')+' <b>+'+ev.prize+'</b></div>'}
                    <div class="fq-options">${four(false)}</div>
                </div>
                ${feedback}
            </div>
            ${answer?button('next',next):'<footer><div class="fq-hint"></div><div class="fq-keys">'+four(true)+'</div></footer>'}
        `);
        fitOptions();
        if(q.photo){
            const zoom=document.createElement('button');zoom.className='fq-zoom';zoom.hidden=true;
            zoom.dataset.fq='dismiss';zoom.setAttribute('aria-label','Закрыть фото');
            zoom.append(at('.fq-photo img').cloneNode(),Object.assign(document.createElement('span'),{innerHTML:icon('xmark')}));
            panel.appendChild(zoom);
        }
        if(answer&&at('.fq-scroll').scrollHeight>at('.fq-scroll').clientHeight)at('.fq-scroll').scrollTop=at('.fq-scroll').scrollHeight;
    }
    function fitOptions(){
        const grid=at('.fq-options');
        if(!grid||el.hidden)return;
        panel.classList.remove('trim','short','narrow');
        const scroll=at('.fq-scroll');
        const overflow=()=>scroll.scrollHeight-scroll.clientHeight>1;
        grid.classList.remove('wide');
        for(const label of grid.querySelectorAll('span')){
            if(el.dataset.layout==='rows'||label.scrollWidth>label.clientWidth+1 || label.offsetHeight>parseFloat(getComputedStyle(label).lineHeight)*2.1){
                grid.classList.add('wide');break;
            }
        }
        if(overflow())panel.classList.add('trim');
        if(overflow())panel.classList.add('short');
        if(overflow()&&at('.fq-photo'))panel.classList.add('narrow');
    }
    new ResizeObserver(fitOptions).observe(el);
    function timer(ev,now){
        if(mode!=='ask')return;
        const reading=now<ev.ready,t=reading?ev.ready:ev.deadline;
        const left=Math.max(0,t-now),ratio=left/Math.max(1,reading?ev.ready-ev.open:ev.deadline-ev.ready);
        const ring=at('.fq-timer');
        const phase=reading?'read':'pick';
        if(panel.dataset.phase!==phase||!at('.fq-hint').textContent){
            panel.dataset.phase=phase;
            panel.querySelectorAll('[data-pick]').forEach(b=>b.disabled=reading);
            at('.fq-hint').textContent=reading?'Прочитай вопрос':'Выбери ответ';
        }
        ring.style.setProperty('--time',ratio*100+'%');
        ring.classList.toggle('urgent',!reading&&left<=3000);
        const value=String(Math.ceil(left/1000));
        if(ring.firstChild.textContent!==value)ring.firstChild.textContent=value;
    }
    function count(value){
        el.classList.add('returning');
        if(mode!=='count')page('count','<div class="fq-count"></div>');
        at('.fq-count').textContent=value;
    }
    function unzoom(){
        const z=at('.fq-zoom');if(!z||z.hidden)return false;
        z.hidden=true;return true;
    }
    const target=e=>e.target.closest('button');
    el.addEventListener('pointerdown',e=>{
        e.stopPropagation();
        const b=target(e);touch=b&&!b.disabled&&performance.now()>=unlock?b:null;
    });
    el.addEventListener('pointercancel',()=>touch=null);
    el.addEventListener('click',e=>{
        e.stopPropagation();
        const b=target(e);
        if(!b||b.disabled||(e.detail&&touch!==b)||performance.now()<unlock)return;
        touch=null;
        if(b.dataset.fq==='zoom'){at('.fq-zoom').hidden=false;return}
        if(b.dataset.fq==='dismiss'){unzoom();return}
        if(b.dataset.pick!=null)FlightQuiz.pick(+b.dataset.pick);
        else FlightQuiz.act(b.dataset.fq);
    });
    el.addEventListener('keydown',e=>{
        e.stopPropagation();
        if(e.key==='Escape')unzoom();
        if(e.key==='Tab'){
            const opts=Array.from(panel.querySelectorAll('button:not(:disabled)')).filter(b=>b.offsetWidth);
            if(!opts.length)return e.preventDefault();
            if(e.shiftKey&&[panel,opts[0]].includes(document.activeElement)){opts.at(-1).focus();e.preventDefault()}
            else if(!e.shiftKey&&document.activeElement===opts.at(-1)){opts[0].focus();e.preventDefault()}
        }
    });
    return {el,open,close,message,question,timer,count,unzoom};
})();
