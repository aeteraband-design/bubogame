// Окно отдельного вопроса. Фон берём с уже нарисованного кадра один раз.
const FlightCard=(()=>{
    const conf=FlightRing.config,palette=['#ff8709','#15ced7','#547eff','#ff59a7'];
    const txt=qzText,choice=t=>qzText(t,true);
    const icon=(name)=>'<i class="fa-solid fa-'+name+'" aria-hidden="true"></i>';
    const el=document.createElement('section'),panel=document.createElement('div'),image=document.createElement('canvas');
    el.id='fqLayer';el.hidden=true;el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');
    el.setAttribute('aria-label','Вопрос в полёте');panel.className='fq-panel';panel.tabIndex=-1;
    image.className='fq-back';el.append(image,panel);container.appendChild(el);
    const at=s=>panel.querySelector(s);
    let touch=null,unlock=0,mode='',motion=null;
    function open(lessonBlitz=false){
        el.hidden=false;el.classList.remove('returning');el.classList.add('waiting');
        el.dataset.scene=conf.background;el.dataset.layout=conf.layout||'keys';
        const theme=qzTheme(selectedTopic());
        el.style.setProperty('--ink',theme.col);
        const sky=SkyFlight.current();
        const blitz=lessonBlitz||sky?.leg===3;
        el.dataset.blitz=blitz?'true':'false';
        const mapColor=CITIES[route.current].color;
        // Знак сохраняет цвет полёта, в том числе в учебном Блице.
        el.style.setProperty('--mark-ink',sky?.color||CATEGORIES.question.color);
        el.style.setProperty('--clock-ink',blitz?'#ff785f':sky?.color||mapColor);
        // В отсчёте возвращаем цвет карты, с закатным светом второго неба и Блица.
        el.style.setProperty('--return-ink',blitz?'var(--clock-ink)':sky?.leg===2||sky?.leg===4?
            'color-mix(in srgb,'+mapColor+' 56%,#ffb3af)':mapColor);
        if(conf.background==='frost'){
            const k=Math.min(1,270/canvas.width),w=Math.ceil(canvas.width*k),h=Math.ceil(canvas.height*k);
            image.width=w;image.height=h;
            const g=image.getContext('2d',{alpha:false});
            g.drawImage(canvas,0,0,w,h);g.filter='blur(3px)';g.drawImage(canvas,-3,-3,w+6,h+6);
        }
        panel.focus({preventScroll:true});
    }
    function page(kind,html){
        stopMotion();
        el.classList.remove('waiting');
        const pulse=document.getElementById('skyFlare');
        if(pulse)pulse.hidden=true;
        mode=kind;touch=null;unlock=kind==='ask'?0:performance.now()+240;
        panel.dataset.view=kind;panel.innerHTML=html;panel.focus({preventScroll:true});
    }
    function close(){
        stopMotion();el.hidden=true;panel.replaceChildren();image.width=image.height=1;
        mode='';touch=null;
    }
    const button=(act,label)=>'<button class="btn-bubo fq-action" data-fq="'+act+'">'+label+'</button>';
    function message(title,body,act,label){
        el.classList.remove('returning');
        page('message','<div class="fq-cap">'+title+'</div><p>'+txt(body)+'</p>'+(act?button(act,label):''));
    }
    // Слова в обычном регистре и ребусы без подстановки остаются простым текстом.
    function prompt(q,ev){
        const line=qzPrompt(q.question);
        if(!line.includes('class="fq-word"'))return line;
        if(!ev.sample&&!ev.result&&!ev.deadline&&BuboStorage.getItem('bubo_replacement_seen')!=='1')ev.hint=true;
        return line;
    }
    // Слова в плитках берём из банка. SVG-исходник и лупа здесь не нужны.
    function questionVisual(q,wording,help=''){
        const title=help+'<h2>'+wording+'</h2>';
        if(q.anagramRows?.length)return title+qzAnagram(q.anagramRows);
        if(!q.photo)return title;
        const {src,fit}=q.photo;
        const tall=(q.photo.tall||q.photo.number===4073||q.number===4073)?' fq-tall':'';
        return '<button data-fq="zoom" class="fq-photo'+tall+'" data-fit="'+qzEscape(fit)+
            '" aria-label="Увеличить изображение" aria-expanded="false"><img src="'+qzEscape(src)+
            '" alt="Иллюстрация к вопросу">'+icon('magnifying-glass-plus')+'</button>'+title;
    }
    function attachPhoto(q){
        const button=at('.fq-photo');
        if(!button)return;
        const img=button.querySelector('img');
        const zoom=document.createElement('button');
        zoom.hidden=true;zoom.className='fq-zoom';zoom.dataset.fq='dismiss';
        zoom.dataset.fit=button.dataset.fit;
        if(q.photo.fit==='blur')zoom.style.setProperty('--photo','url("'+new URL(q.photo.src,document.baseURI).href+'")');
        zoom.setAttribute('aria-label','Закрыть увеличенное изображение');
        const large=img.cloneNode();
        if(q.photo.zoomSrc)large.src=q.photo.zoomSrc;
        zoom.append(large,Object.assign(document.createElement('span'),{innerHTML:icon('xmark')}));
        panel.append(zoom);
        if(button.dataset.fit!=='blur')return;
        if(!img.complete)img.addEventListener('load',()=>{if(button.isConnected)fitPhotoSize()},{once:true});
    }
    // Увеличиваем только подложку. Масштабируем уже декодированный снимок один раз.
    function fitPhotoSize(){
        const button=at('.fq-photo[data-fit="blur"]');
        if(!button)return;
        const img=button.querySelector('img');
        if(!img.naturalWidth||!img.naturalHeight)return;
        const k=img.naturalWidth/img.naturalHeight,w=button.clientWidth,h=button.clientHeight;
        let wash=button.querySelector('.fq-wash');
        if(!w||!h||Math.abs(w-h*k)<Math.max(1,k)){
            if(wash)wash.hidden=true;
            return;
        }
        if(wash){wash.hidden=false;return}
        const tile=document.createElement('canvas');
        tile.width=Math.max(2,Math.round(64*Math.min(k,1)));
        tile.height=Math.max(2,Math.round(64*Math.min(1/k,1)));
        const ctx=tile.getContext('2d');
        if(!ctx)return;
        ctx.drawImage(img,0,0,tile.width,tile.height);
        wash=document.createElement('span');wash.className='fq-wash';wash.setAttribute('aria-hidden','true');
        wash.append(tile);button.prepend(wash);
    }
    // Визуальный итог читает уже начисленные значения. Повторный показ статичен.
    function outcomeHTML(s,ev,q){
        const {ok,timeout,coins,xp,bonus}=ev.result;
        const paid=ok&&!s.practice;
        const title=ok?'Верно!':timeout?'Время вышло':'Неверно';
        const mark=ok?'circle-check':timeout?'clock':'circle-xmark';
        const solution=ok?'':`<span class="fq-solution" hidden>${timeout?'Ответ':'Верный ответ'} — ${QZ_LABELS[ev.order.indexOf(q.correct)]}</span>`;
        const award=(type,value,symbol,label)=>value>0?
            `<div class="fq-win-amount ${type}" role="img" aria-label="${label} +${value}"><b>+${value}</b>${icon(symbol)}</div>`:'';
        const pay=paid?award('gold',coins,'coins','Монеты')+award('xp',xp,'graduation-cap','Опыт'):'';
        return `<div class="fq-feedback ${ok?'correct':timeout?'late':'wrong'}" role="status">
            <div class="fq-result">${icon(mark)} ${title}${solution}${pay?'<div class="fq-pay">'+pay+'</div>':''}</div>
            ${paid&&bonus?'<small>В том числе +'+bonus+' за Блиц без ошибок</small>':''}
            <p>${txt(q.why||'Верный ответ — '+q.options[q.correct])}</p></div>`;
    }
    function outcomeMotion(){
        const info=at('.fq-feedback'),mark=at('.fq-outcome');
        if(!info||!mark||info.classList.contains('fq-reveal')||goalMotion.matches||el.hidden||document.hidden)return;
        mark.classList.add('fq-reveal');info.classList.add('fq-reveal');
        if(!at('.fq-pay'))return;

        // Те же частицы, что в финале урока. Своё поле поверх карточки
        // позволяет проиграть только один проход и убрать его при выходе.
        const layer=document.createElement('div');
        layer.className='fq-confetti';
        layer.setAttribute('aria-hidden','true');
        vicConfetti(true,layer);
        let left=layer.childElementCount;
        if(!left)return;
        layer.addEventListener('animationend',()=>{if(--left===0)layer.remove()});
        layer.addEventListener('animationcancel',()=>layer.remove(),{once:true});
        panel.after(layer);
    }
    function clearConfetti(){
        el.querySelector('.fq-confetti')?.remove();
    }
    document.addEventListener('visibilitychange',()=>{if(document.hidden)clearConfetti()});
    const stepPaths={
        right:'M4.6 9.1 7.6 12 13.4 6',
        wrong:'M6 6 12 12M6 12 12 6',
        late:'M9 4.5V9L12.5 11'
    };
    // До закрытия разбора текущий результат уже в журнале, но счётчик подъёма ещё не сдвинут.
    function questionSteps(s,ev,sky){
        const number=ev.blitz||sky.opened+1;
        const total=ev.blitz?s.blitz.size:sky.limit;
        const title=ev.blitz?'Блиц':'Вопрос';
        const records=ev.sample?s.lessonAnswers:s.answers;
        const offset=(records?.length||0)-(number-1)-Number(!!ev.result&&!ev.sample);
        const names=[];
        let steps='';
        for(let i=0;i<total;i++){
            const current=i===number-1;
            const a=current?ev.result:i<number-1?records?.[offset+i]:null;
            const state=a?a.ok?'right':a.timeout?'late':'wrong':current?'now':'next';
            names.push(a?a.ok?'верно':a.timeout?'время вышло':'ошибка':current?'текущий':'впереди');
            const mark=a?'<svg viewBox="0 0 18 18" aria-hidden="true"><path d="'+stepPaths[state]+'"/></svg>':icon('question');
            steps+='<b class="'+state+(current?' current':'')+'">'+mark+'</b>';
        }
        const label=title+' '+number+' из '+total+'. '+names.join(', ');
        return '<span class="fq-steps" role="img" aria-label="'+label+'">'+title+steps+'</span>';
    }
    function question(s,ev,q){
        const t=qzTheme(selectedTopic()),result=ev.result,answer=!!result,lv=qzLevel(ev.actual||q.lvl);
        const sky=ev.sky&&ev.sky!==3&&s.sky?.leg===ev.sky?s.sky:null;
        const goal=ev.blitz&&!ev.sample;
        const heading=ev.blitz||sky?questionSteps(s,ev,sky):'Тур '+ev.tour+' из '+ROUND_GOAL;
        let blurb='';
        if(goal){
            const need=s.blitz.target-s.blitzRight;
            const left=SkyFlight.blitzLeft(s);
            const missed=need>left;
            const info=need<=0?'Блиц зачтён':missed?s.practice?'Продолжай тренировку':'3-я звезда недоступна':
                need===left?need===1?'Нужен верный ответ':'Ещё '+need+' без ошибок':'Нужно '+s.blitz.target+' из '+s.blitz.size;
            blurb='<div class="fq-progress"><div class="fq-target'+(missed?' missed':'')+'">'+
                (missed?'':icon(need<=0?'check':'star'))+'<span>'+txt(info)+'</span></div></div>';
        }
        const key=(i,small=false)=>{
            const letter=ev.order[i],text=q.options[letter];
            const state=answer?(letter===q.correct?' hit':!result.ok&&!result.timeout&&letter===result.chosen?' miss':' quiet'):'';
            const note=state===' hit'?' — верный ответ':state===' miss'?' — твой ответ, неверно':'';
            const badge=state===' hit'?icon('check'):state===' miss'?icon('xmark'):QZ_LABELS[i];
            return `<button class="${small?'fq-key':'fq-option'}${state}" data-pick="${i}" style="--key:${palette[i]}" aria-label="${QZ_LABELS[i]}. ${qzEscape(text)}${note}" disabled><b>${badge}</b>${small?'':'<span>'+choice(text)+'</span>'}</button>`;
        };
        const four=small=>[0,1,2,3].map(i=>key(i,small)).join('');
        const next=ev.sample&&ev.blitz?(ev.blitz===s.blitz.size?'К флажку':'Продолжить полёт'):
            ev.sky===3&&SkyFlight.collectionEnded(s)?(SkyFlight.blitzLeft(s)>0?'Дальше':'К финишу'):
            ev.sky?'Продолжить полёт':ev.blitz?(ev.blitz>=s.blitz.size?'Итоги':'Дальше'):
            s.finishing?'К Блицу':'Продолжить полёт';
        const win=answer&&result.ok;
        const feedback=answer?outcomeHTML(s,ev,q):'';
        const wording=prompt(q,ev);
        const help=ev.hint&&!answer?'<div class="fq-replacement"><b>Вместо слова — подстановка</b><span>ИКС, ИГРЕК, ЗЕТ — мужской род</span><span>АЛЬФА, БЕТА, ГАММА — женский</span><span>ЭТО, BUBO, ПРОПУСК — любой</span></div>':'';
        const headingIcon=ev.sample?'graduation-cap':t.icon.startsWith('fa-')?t.icon.substring(3):t.icon;
        page(answer?'answer':'ask',`
            <header><span class="fq-icon">${icon(headingIcon)}</span>
                <div class="fq-title"><strong>${ev.sample?'Учебный полёт':txt(t.name)}</strong><small>${heading}<span class="fq-dot" aria-hidden="true">·</span><span class="fq-level" style="--level:${lv.col}">${txt(lv.name)}</span></small></div>
                ${answer?'<div class="fq-outcome '+(win?'correct':result.timeout?'late':'wrong')+'">'+icon(win?'check':result.timeout?'clock':'xmark')+'</div>':'<div class="fq-timer" role="timer"><b></b></div>'}
            </header>
            ${blurb}
            <div class="fq-scroll">
                <div class="fq-body">
                    ${questionVisual(q,wording,help)}
                    ${answer?'':s.practice?'<div class="fq-value">Тренировка без наград</div>':'<div class="fq-value">'+icon('coins')+(ev.sample?' В игре за ответ':' За верный ответ')+' <b>+'+ev.prize+'</b></div>'}
                    <div class="fq-options">${four(false)}</div>
                </div>
                ${feedback}
            </div>
            ${answer?button('next',next):'<footer><div class="fq-hint"></div><div class="fq-keys">'+four(true)+'</div></footer>'}
        `);
        // Новое касание проверяется по самой кнопке. После учебного ответа ждать не нужно.
        if(ev.sample&&answer)unlock=0;
        fitOptions();
        attachPhoto(q);
        if(answer&&at('.fq-scroll').scrollHeight>at('.fq-scroll').clientHeight)at('.fq-scroll').scrollTop=at('.fq-scroll').scrollHeight;
    }
    function fitOptions(){
        const grid=at('.fq-options');
        if(!grid||el.hidden)return;
        const scroll=at('.fq-scroll'),solution=at('.fq-solution');
        const atEnd=solution&&scroll.scrollHeight-scroll.clientHeight-scroll.scrollTop<=1;
        panel.classList.remove('trim','short','narrow');
        const overflow=()=>scroll.scrollHeight-scroll.clientHeight>1;
        grid.classList.remove('wide');
        for(const label of grid.querySelectorAll('span')){
            if(el.dataset.layout==='rows'||label.scrollWidth>label.clientWidth+1 || label.offsetHeight>parseFloat(getComputedStyle(label).lineHeight)*2.1){
                grid.classList.add('wide');break;
            }
        }
        if(overflow())panel.classList.add('trim');
        if(overflow())panel.classList.add('short');
        fitPhotoSize();
        // Разбор прижат к низу. Если вместе с ним верный вариант уже не виден,
        // напомним его букву в порядке игрока. Ручная прокрутка остаётся свободной.
        if(solution){
            const [mark,text]=at('.fq-option.hit').children;
            const top=Math.min(mark.getBoundingClientRect().top,text.getBoundingClientRect().top);
            const bottom=at('.fq-feedback').getBoundingClientRect().bottom;
            const fits=bottom-top<=scroll.getBoundingClientRect().height+.5;
            const reveal=solution.hidden&&!fits;
            solution.hidden=fits;
            if(atEnd||reveal)scroll.scrollTop=scroll.scrollHeight;
        }
    }
    new ResizeObserver(fitOptions).observe(el);
    // Знак из неба. След и окно проходят одну точку
    // в момент передачи света. Во время чтения эффект полностью снят.
    function questionFlight(leaving,ms,height,focus,centers){
        const layer=document.createElement('span');
        layer.className='fq-comet';layer.setAttribute('aria-hidden','true');
        const flash=layer.appendChild(document.createElement('i'));
        const mark=layer.appendChild(document.createElement('canvas'));
        mark.width=mark.height=192;
        mark.getContext('2d').drawImage(SkyArt.token(el.style.getPropertyValue('--mark-ink')),0,0);
        const width=el.clientWidth;
        const diameter=Math.min(width-14,420);
        flash.style.width=diameter+'px';
        flash.style.height=Math.min(diameter*1.35,height*.55)+'px';
        el.appendChild(layer);
        const pulse=[],glyph=[];
        // В небе видимый край большого знака подхватывает звон счётчика
        // в первом же кадре. Выход и учебный показ остаются прежними.
        const pickup=!leaving&&!!SkyFlight.current();
        const rect=el.getBoundingClientRect();
        const origin=pickup&&rect.height?(SkyPanel.center().y-rect.top)*height/rect.height-height*.5:height*.5+42;
        const clamp=f=>Math.max(0,Math.min(1,f));
        for(const {t,y} of centers){
            const f=leaving?Math.max(0,(t-.6)/.4):Math.max(0,1-t/.22);
            const shift=leaving?-(height*.5+focus+85)*f**1.45:(origin-focus)*f**1.45;
            const peak=(t-(leaving ? .435 : .347))/.119;
            const energy=Math.exp(-peak*peak);
            const scale=.32+.68*energy;
            const opacity=leaving?clamp(Math.min((t-.36)/.12,(1-t)*6)):clamp(Math.min(pickup?1:t*13,(.435-t)/.125));
            const z=.5+.4*Math.exp(-(((t-(leaving ? .55 : .245))/.135)**2));
            pulse.push({transform:'translate3d(0,'+y+'px,0) scale('+scale+')',opacity:energy});
            glyph.push({transform:'translate3d(0,'+(y+shift)+'px,0) scale('+z+')',opacity});
        }
        flash.animate(pulse,{duration:ms,fill:'both'});
        mark.animate(glyph,{duration:ms,fill:'both'});
        return layer;
    }
    function stopMotion(){
        clearConfetti();
        if(!motion)return;
        for(const a of motion.animations)a.cancel();
        motion.rim.remove();motion.layer.remove();motion=null;
    }
    function slide(leaving){
        stopMotion();
        if(goalMotion.matches||!panel.animate||document.hidden)return 0;
        const ms=leaving?788:894,height=el.clientHeight;
        // Свет движется в координатах слоя, а карточка на ПК имеет собственный zoom.
        const panelZoom=parseFloat(getComputedStyle(panel).zoom)||1;
        const focus=height*(leaving?-.22:.235);
        const edges=[],centers=[];
        const smooth=f=>f*f*(3-2*f);
        const clamp=f=>Math.max(0,Math.min(1,f));
        // Карточка раскрывается из света по направлению полёта.
        // Отдельная кривая выхода сохраняет читаемость до начала разгона.
        for(let i=0;i<=60;i++){
            const t=i/60;
            const f=leaving?clamp((t-.09)/.51):clamp((t-.19)/.66);
            const k=leaving?f*f:((1-f)**3)*(1+1.55*f);
            const settle=leaving?0:Math.sin(Math.PI*clamp((t-.34)/.66))**2;
            const y=focus*k-9*settle;
            centers.push({t,y});
            const scale=1-.74*k;
            const tilt=(leaving?1:-1)*k*27;
            const opacity=leaving?1-smooth(clamp((t-.395)/.135)):smooth(clamp((t-.27)/.155));
            edges.push({transform:'translate3d(0,'+(y/panelZoom)+'px,0) perspective(1350px) rotateX('+tilt+
                'deg) scale('+scale+')',opacity});
        }
        const layer=questionFlight(leaving,ms,height,focus,centers);
        if(!leaving)SkyArt.sound('card');
        const ride=panel.animate(edges,{duration:ms,fill:'both'});
        // Свет движется строго по ободку, не высветляя ни фото, ни ответы.
        const rim=document.createElement('span');
        rim.className='fq-rim';rim.setAttribute('aria-hidden','true');
        const beam=rim.appendChild(document.createElement('i'));
        panel.append(rim);
        const reveal=Array.from(panel.children).filter(node=>node!==rim).map(node=>
            node.animate([{opacity:0},{opacity:1}],{
                delay:ms*(leaving ? .32 : .347),duration:ms*.13,
                direction:leaving?'reverse':'normal',fill:'both',easing:'ease-in-out'
            }));
        const shine=beam.animate([
            {transform:'translateX(-70%)',opacity:0},
            {opacity:1,offset:.36},
            {transform:'translateX(70%)',opacity:0}
        ],{delay:ms*(leaving ? .01:.33),duration:ms*(leaving ? .45:.61),fill:'both',easing:'ease-in-out'});
        // Проявляем только задник. Сквозь текст движущегося вопроса
        // не должны проступать цифры нижней панели и всплывающие бонусы.
        const shade=getComputedStyle(el).backgroundColor,blur=getComputedStyle(image).opacity;
        const tint={duration:leaving?200:245,delay:leaving?ms-200:0,
            direction:leaving?'reverse':'normal',easing:'ease-out',fill:'both'};
        motion={layer,rim,animations:[ride,shine,...reveal,
            el.animate([{backgroundColor:'transparent'},{backgroundColor:shade}],tint),
            image.animate([{opacity:0},{opacity:blur}],tint)]};
        if(!leaving)ride.onfinish=()=>{if(motion?.layer===layer)stopMotion()};
        return ms;
    }
    function unfold(){return slide(false)}
    function fold(){return slide(true)}
    function timer(ev,now){
        if(mode!=='ask')return;
        const reading=now<ev.ready,t=reading?ev.ready:ev.deadline;
        const left=Math.max(0,t-now),ratio=left/Math.max(1,reading?ev.ready-ev.open:ev.deadline-ev.ready);
        const ring=at('.fq-timer');
        const phase=reading?'read':'pick';
        const seconds=reading?Math.ceil(Math.min(left,ev.ready-ev.open)/1000):0;
        const change=panel.dataset.phase!==phase||ring.dataset.wait===undefined;
        if(change||ring.dataset.wait!==String(seconds)){
            ring.dataset.wait=String(seconds);
            panel.dataset.phase=phase;
            if(change)panel.querySelectorAll('[data-pick]').forEach(b=>b.disabled=reading);
            const hint=reading?'Можно ответить через '+seconds+' с':'Выбери ответ';
            at('.fq-hint').textContent=hint;
            ring.setAttribute('aria-label',hint);
            if(reading&&!ring.firstChild.firstElementChild)ring.firstChild.innerHTML=icon('eye');
        }
        // Пока карточка летит, чтение ещё не началось. Кольцо вокруг
        // глаза заполняется, затем вокруг секунд убывает с полного круга.
        ring.style.setProperty('--time',(reading?Math.max(0,1-ratio):Math.min(1,ratio))*100+'%');
        ring.classList.toggle('urgent',!reading&&left<=3000);
        if(reading)return;
        const value=String(Math.ceil(Math.min(left,t-ev.open)/1000));
        if(ring.firstChild.textContent!==value){
            ring.firstChild.textContent=value;
            if(!goalMotion.matches)ring.firstChild.animate([{transform:'scale(.89)',opacity:.75},{transform:'none',opacity:1}],{duration:170,easing:'ease-out'});
        }
    }
    function continuePrompt(){
        el.classList.add('returning');
        el.style.setProperty('--city',CITIES[route.current].color);
        page('resume','<button type="button" class="glass-panel flight-prompt" data-fq="fly">'+
            icon('hand-pointer')+'<span class="prompt-text">'+continueFlightText+'</span></button>');
        placeFlightPrompt();
    }
    function count(value){
        if(mode!=='count'){
            el.classList.add('returning');
            page('count','<div class="fq-count"><svg viewBox="0 0 100 100" aria-hidden="true">'+
                '<circle cx="50" cy="50" r="46"/><circle cx="50" cy="50" r="46" pathLength="100"/></svg>'+
                '<b></b><i aria-hidden="true"></i><i aria-hidden="true"></i></div>');
        }
        // Вызов идёт каждый кадр. Импульс запускается только при смене цифры.
        const digit=at('.fq-count b');
        if(digit.textContent===String(value))return;
        digit.textContent=value;
        if(goalMotion.matches||!digit.animate||value==='•')return;
        digit.animate([
            {transform:'scale(.64)',opacity:.46,easing:'cubic-bezier(.15,.75,.32,1)'},
            {transform:'scale(1.09)',opacity:1,offset:.29,easing:'ease-in-out'},
            {transform:'none',opacity:1,offset:.59,easing:'ease-in'},
            {transform:'scale(.86)',opacity:.62}
        ],{duration:500});
    }
    function setZoom(open){
        const zoom=at('.fq-zoom');
        if(!zoom||zoom.hidden!==open)return false;
        // Пока смотрят фото, Tab и скринридер не должны выбирать ответ под ним.
        zoom.hidden=!open;
        for(const node of panel.children)if(node!==zoom)node.inert=open;
        const photo=at('.fq-photo');
        photo.setAttribute('aria-expanded',String(open));
        (open?zoom:photo).focus({preventScroll:true});
        return true;
    }
    function unzoom(){return setZoom(false)}
    const target=e=>mode==='resume'?at('[data-fq=fly]'):e.target.closest('button');
    el.addEventListener('pointerdown',e=>{
        e.stopPropagation();
        if(e.isPrimary===false){touch=null;return}
        const b=target(e);touch=b&&!b.disabled&&performance.now()>=unlock?b:null;
    });
    // На телефоне синтетический click иногда теряется. Засчитываем завершённый
    // тап на том же ответе, не принимаем прокрутку и переход на другую кнопку.
    el.addEventListener('pointerup',e=>{
        if(e.pointerType!=='touch'||!e.isPrimary||!touch||touch.dataset.pick==null)return;
        const b=touch;
        touch=null;
        if(!b.isConnected||b.disabled||mode!=='ask'||at('.fq-zoom:not([hidden])'))return;
        if(document.elementFromPoint(e.clientX,e.clientY)?.closest('button')!==b)return;
        FlightQuiz.pick(+b.dataset.pick);
    });
    el.addEventListener('pointercancel',()=>touch=null);
    el.addEventListener('click',e=>{
        e.stopPropagation();
        const b=target(e);
        if(!b||b.disabled||(e.detail&&touch!==b)||performance.now()<unlock)return;
        touch=null;
        if(b.dataset.fq==='dismiss'){unzoom();return}
        if(at('.fq-zoom:not([hidden])'))return;
        if(b.dataset.fq==='zoom'){setZoom(true);return}
        if(b.dataset.pick!=null)FlightQuiz.pick(+b.dataset.pick);
        else FlightQuiz.act(b.dataset.fq);
    });
    el.addEventListener('keydown',e=>{
        e.stopPropagation();
        if(e.key==='Escape'&&unzoom()){e.preventDefault();return}
        if(e.key==='Tab'){
            const zoom=at('.fq-zoom:not([hidden])');
            if(zoom){e.preventDefault();zoom.focus({preventScroll:true});return}
            const opts=Array.from(panel.querySelectorAll('button:not(:disabled)')).filter(b=>b.offsetWidth);
            if(!opts.length)return e.preventDefault();
            if(e.shiftKey&&[panel,opts[0]].includes(document.activeElement)){opts.at(-1).focus();e.preventDefault()}
            else if(!e.shiftKey&&document.activeElement===opts.at(-1)){opts[0].focus();e.preventDefault()}
        }
    });
    return {el,open,close,message,question,timer,continuePrompt,count,unzoom,unfold,fold,outcomeMotion};
})();
