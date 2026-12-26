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
    function open(){
        el.hidden=false;el.classList.remove('returning');el.classList.add('waiting');
        el.dataset.scene=conf.background;el.dataset.layout=conf.layout||'keys';
        const theme=qzTheme(selectedTopic());
        el.style.setProperty('--ink',theme.col);
        const sky=SkyFlight.current();
        el.dataset.blitz=sky?.leg===3?'true':'false';
        el.style.setProperty('--clock-ink',sky?.leg===3?'#ff785f':sky?.color||CITIES[route.current].color);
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
        const masked=/(^|[^\p{L}\p{N}_])(ИКС|ИГРЕК|ЗЕТ|АЛЬФА|БЕТА|ГАММА|ЭТО|BUBO|ПРОПУСК)(?![\p{L}\p{N}_])/gu;
        const line=txt(q.question);
        if(!masked.test(q.question)||q.question===q.question.toUpperCase())return line;
        if(!ev.sample&&!ev.result&&!ev.deadline&&BuboStorage.getItem('bubo_replacement_seen')!=='1')ev.hint=true;
        return line.replace(masked,'$1<em class="fq-word">$2</em>');
    }
    // Слова в плитках берём из банка. SVG-исходник и лупа здесь не нужны.
    function questionVisual(q,wording,help=''){
        const title=help+'<h2>'+wording+'</h2>';
        if(q.anagramRows?.length)return title+qzAnagram(q.anagramRows);
        if(!q.photo)return title;
        const {src,fit}=q.photo;
        const tall=(q.photo.tall||q.photo.number===4073||q.number===4073)?' fq-tall':'';
        return '<button data-fq="zoom" class="fq-photo'+tall+'" data-fit="'+qzEscape(fit)+
            '" aria-label="Увеличить изображение"><img src="'+qzEscape(src)+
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
        const paid=ok&&!ev.sample&&!s.practice;
        const title=ok?'Верно!':timeout?'Время вышло':'Неверно';
        const mark=ok?'circle-check':timeout?'clock':'circle-xmark';
        const award=(type,value,symbol,label)=>value>0?
            `<div class="fq-win-amount ${type}" role="img" aria-label="${label} +${value}"><b>+${value}</b>${icon(symbol)}</div>`:'';
        const pay=paid?award('gold',coins,'coins','Монеты')+award('xp',xp,'graduation-cap','Опыт'):'';
        return `<div class="fq-feedback ${ok?'correct':timeout?'late':'wrong'}" role="status">
            <div class="fq-result">${icon(mark)} ${title}${pay?'<div class="fq-pay">'+pay+'</div>':''}</div>
            ${paid&&bonus?'<small>В том числе +'+bonus+' за Блиц без ошибок</small>':''}
            <p>${txt(q.why||'Верный ответ — '+q.options[q.correct])}</p></div>`;
    }
    function outcomeMotion(){
        const info=at('.fq-feedback'),mark=at('.fq-outcome');
        if(!info||!mark||info.classList.contains('fq-reveal')||goalMotion.matches||el.hidden||document.hidden)return;
        mark.classList.add('fq-reveal');info.classList.add('fq-reveal');
        if(!at('.fq-pay'))return;

        // Один короткий залп перед окном. Слой пропускает касания.
        const frame=el.getBoundingClientRect(),card=panel.getBoundingClientRect();
        const w=frame.width,h=frame.height;
        if(!w||!h)return;
        const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
        if(!g)return;
        const low=gfxQuality==='low',d=low?1:Math.min(devicePixelRatio||1,2,1600/Math.max(w,h));
        canvas.width=Math.ceil(w*d);canvas.height=Math.ceil(h*d);
        canvas.style.cssText='display:block;width:100%;height:100%';
        g.scale(d,d);
        canvas.setAttribute('aria-hidden','true');
        canvas.className='fq-confetti';
        panel.after(canvas);
        const colors=['#ffd35a','#a855f7','#38bdf8','#ff8241','#f43f5e','#ffe691','#4ade80','#fff5dc'];
        const edge=Math.max(5,(w-card.width)/2),top=Math.max(7,(h-card.height)/2);
        let seed=performance.now()|0;
        const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
        // Две струи расходятся от нижних углов. Короткие дуги видны даже в узких полях телефона.
        const pieces=Array.from({length:low?30:62},(_,i)=>{
            const side=i%2,high=i%5<3;
            const x=edge*(.22+.56*random())+w*.035,y=h*(.76+.15*random());
            const peak=high?(random()*1.23-.14)*top:h*(.09+.37*random());
            const spread=high?(w/2-x)*(.12+1.04*random()):w*(.02+.18*random());
            return {side,x,y,peak,spread,delay:.1+random()*.16,rise:.42+random()*.32,fall:1.04+random()*.52,
                flutter:high?7+random()*16:Math.min(16,edge*.39),phase:random()*6.28,turn:random()*8-4,
                spin:7+random()*10,size:4.2+random()*6.7,color:colors[(i+Math.floor(i/8)*3)%colors.length]};
        });
        let start;
        function draw(now){
            if(!canvas.isConnected)return;
            if(document.hidden||el.hidden||goalMotion.matches){canvas.remove();return}
            start??=now;
            const elapsed=(now-start)/745;
            g.clearRect(0,0,w,h);
            let alive=false;
            for(const p of pieces){
                const t=elapsed-p.delay;
                if(t>=p.rise+p.fall)continue;
                alive=true;
                if(t<0)continue;
                const up=Math.min(1,t/p.rise),down=Math.max(0,(t-p.rise)/p.fall);
                const y=p.peak+(p.y-p.peak)*(1-up)**2+(h+14-p.peak)*down**1.65;
                const phase=p.phase+t*p.spin;
                const x=p.x+p.spread*(1-(1-up)**2+.13*down)+p.flutter*Math.sin(phase*.54)*up;
                g.save();
                g.translate(p.side?w-x:x,y);
                g.rotate(p.phase+t*p.turn+.34*Math.sin(phase));
                g.globalAlpha=Math.min(1,t*18,(1-down)*6);
                const size=p.size*.83,wide=size*(.1+.51*Math.abs(Math.cos(phase)));
                g.fillStyle=p.color;g.fillRect(-wide/2,-size/2,wide,size);
                g.fillStyle='#ffffff60';g.fillRect(-wide/2,-size/2,wide,size*.21);
                g.restore();
            }
            if(alive)requestAnimationFrame(draw);else canvas.remove();
        }
        requestAnimationFrame(draw);
    }
    function question(s,ev,q){
        const t=qzTheme(selectedTopic()),result=ev.result,answer=!!result,lv=qzLevel(ev.actual||q.lvl);
        // На границе HUD уже считает следующий тур. У карточки — пройденный
        // рубеж, по которому мы попали в облака, в том числе у сохранённого входа.
        const heading=ev.blitz?'Блиц · '+ev.blitz+' из '+s.blitz.size:
            ev.sky===1||ev.sky===2?'После '+(ev.sky===1?3:6)+'-го тура':'Тур '+ev.tour+' из '+ROUND_GOAL;
        const budget=ev.blitz?Math.max(0,s.blitz.size-s.blitz.target-(s.blitzAsked-s.blitzRight)):0;
        let blurb='';
        if(ev.blitz){
            const need=s.blitz.target-s.blitzRight;
            const missed=need>s.blitz.size-s.blitzAsked;
            let info;
            if(need<=0)info='Условие Блица выполнено';
            else if(missed)info=ev.sample?'Урок засчитан и с ошибкой':s.practice?'Продолжай тренировку':'Третья звезда недоступна.';
            else if(!budget)info=need===1?'Нужен ещё 1 верный ответ':'Дальше без ошибок · '+need+' из '+need;
            else info='Нужно '+s.blitz.target+' из '+s.blitz.size+' · можно ошибиться';
            blurb='<div class="fq-target">'+icon('star')+'<span>'+txt(info)+'</span></div>';
            if(missed&&!ev.sample&&!s.practice){
                blurb='<div class="fq-missed">'+blurb+'<p>'+txt('Получай монеты и опыт за верные ответы.')+'</p></div>';
            }
        }
        const key=(i,small=false)=>{
            const letter=ev.order[i],text=q.options[letter];
            const state=answer?(letter===q.correct?' hit':!result.ok&&letter===result.chosen?' miss':' quiet'):'';
            const badge=state===' hit'?icon('check'):state===' miss'?icon('xmark'):QZ_LABELS[i];
            return `<button class="${small?'fq-key':'fq-option'}${state}" data-pick="${i}" style="--key:${palette[i]}" aria-label="${QZ_LABELS[i]}. ${qzEscape(text)}" disabled><b>${badge}</b>${small?'':'<span>'+choice(text)+'</span>'}</button>`;
        };
        const four=small=>[0,1,2,3].map(i=>key(i,small)).join('');
        const next=ev.sample&&ev.blitz?'Завершить урок':ev.sky?'Продолжить полёт':ev.blitz?(ev.blitz>=s.blitz.size?'Итоги':'Дальше'):s.finishing?'К Блицу':'Продолжить полёт';
        const win=answer&&result.ok;
        const feedback=answer?outcomeHTML(s,ev,q):'';
        const wording=prompt(q,ev);
        const help=ev.hint&&!answer?'<div class="fq-replacement"><b>Вместо слова — подстановка</b><span>ИКС, ИГРЕК, ЗЕТ — мужской род</span><span>АЛЬФА, БЕТА, ГАММА — женский</span><span>ЭТО, BUBO, ПРОПУСК — любой</span></div>':'';
        const headingIcon=ev.sample?'graduation-cap':t.icon.startsWith('fa-')?t.icon.substring(3):t.icon;
        page(answer?'answer':'ask',`
            <header><span class="fq-icon">${icon(headingIcon)}</span>
                <div class="fq-title"><strong>${ev.sample?'Учебный полёт':txt(t.name)}</strong><small>${heading} · <span class="fq-level" style="--level:${lv.col}">${txt(lv.name)}</span></small></div>
                ${answer?'<div class="fq-outcome '+(win?'correct':result.timeout?'late':'wrong')+'">'+icon(win?'check':result.timeout?'clock':'xmark')+'</div>':'<div class="fq-timer"><b></b></div>'}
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
        fitOptions();
        attachPhoto(q);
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
        fitPhotoSize();
    }
    new ResizeObserver(fitOptions).observe(el);
    // Как у приза рулетки, свет остаётся на пройденном пути. Частицы имеют
    // свои часы, а не едут на углах окна. Весь шлейф под непрозрачной карточкой.
    // Кромка окна и огоньки в её следе движутся по одной дуге.
    function releaseY(t,travel){
        const f=Math.max(0,(t-.14)/.86);
        return 8*Math.sin(Math.min(t/.34,1)*Math.PI)**2-travel*f*f*(2.2-1.2*f);
    }
    function stream(leaving,ms,travel){
        const layer=document.createElement('span');
        layer.className='fq-stream';layer.setAttribute('aria-hidden','true');
        const w=el.clientWidth,h=el.clientHeight,pw=panel.offsetWidth,ph=panel.offsetHeight;
        const top=(h-ph)/2,bottom=h-top,left=(w-pw)/2;
        const box=el.getBoundingClientRect(),rim=document.querySelector('#flightTopic .topic-ring').getBoundingClientRect();
        const rx=(rim.left+rim.width/2-box.left)*w/box.width,ry=(rim.top+rim.height/2-box.top)*h/box.height;
        const ink=el.style.getPropertyValue('--clock-ink'),stamp=SkyArt.token(ink);
        const low=gfxQuality==='low';
        function drop(x,y,size,dx,dy,at,life,spin,spark=false){
            const bit=document.createElement(spark?'i':'b');
            bit.style.cssText='left:'+x+'px;top:'+y+'px;font-size:'+size+'px';
            if(!spark){
                const gem=document.createElement('canvas');
                gem.width=gem.height=Math.ceil(size*5);
                gem.getContext('2d').drawImage(stamp,0,0,gem.width,gem.height);
                bit.appendChild(gem);
            }
            layer.appendChild(bit);
            const pose=(f,r,scale,stretch)=>'translate3d('+(dx*f+spin*.48*Math.sin(f*Math.PI))+'px,'+dy*f+
                'px,0) rotate('+r+'deg) scale('+scale+','+scale*stretch+')';
            const finish=leaving ? .54 : .38;
            bit.animate([
                {transform:pose(0,-spin,.32,1.56),opacity:0},
                {transform:pose(.14,-spin*.36,.96,1.12),opacity:1,offset:.17},
                {transform:pose(.67,spin*.46,1,1),opacity:.98,offset:.71},
                {transform:pose(1,spin,finish,.97),opacity:0}
            ],{duration:ms*life,delay:ms*at,fill:'both',easing:leaving?'ease-in-out':'cubic-bezier(.2,.3,.38,1)'});
        }
        // Передний край подхватывает россыпь от заполненного кольца.
        if(!leaving){
            const lead=[[.08,24,106],[.30,17,142],[.51,28,119],[.77,20,155],[.93,24,97]];
            for(const [i,[part,size,rise]] of lead.entries()){
                const x=left+part*pw,y=Math.max(15,top-rise);
                const x0=rx+(x-rx)*.19;
                drop(x0,ry,size,x-x0,y-ry,i*.012,.57,i%2?17:-14);
                if(!low)drop(x0,ry+8,9,x-x0+13,y-ry+39,i*.012+.025,.51,16,true);
            }
        }
        // Несколько волн разного размера догоняют нижнюю кромку. При отрыве
        // верхние успевают погаснуть, пока нижние только начинают подниматься.
        const n=low?7:leaving?21:15;
        for(let i=0;i<n;i++){
            const phase=i/n,u=.06+.88*((.49+i*.381966)%1);
            const x=left+pw*u,dx=Math.sin(9*i+3)*17+(w*.5-x)*.12;
            const size=[28,17,22,12,16,24,13][i%7],spin=i%2?18:-16;
            if(leaving){
                const t=.14+.77*phase;
                const y=bottom+4+releaseY(t,travel);
                // Капля сначала отстаёт от ускоряющейся кромки, затем догоняет её.
                drop(x,y+5,size,dx,-(69+134*phase),.86*t,.54-.33*phase,spin);
                if(!low)drop(x+15,y+9,6+(i%3)*2,dx*.83,-(47+105*phase),.86*t+.024,.42-.24*phase,-spin,true);
            }else{
                const gap=h-bottom;
                const y=h+size*.7;
                drop(x,y,size,dx,-gap-size*1.52,.23+.34*phase,.43-.09*phase,spin);
                if(!low&&i%2===0)drop(x+18,y-12,9,dx,-gap-14,.32+.33*phase,.31,spin,true);
            }
        }
        panel.before(layer);
        return layer;
    }
    function stopMotion(){
        el.querySelector('.fq-confetti')?.remove();
        if(!motion)return;
        for(const a of motion.animations)a.cancel();
        motion.rim.remove();motion.layer.remove();motion=null;
    }
    // Та же кривая и мягкая посадка, что у приза рулетки. Высота карточки
    // определяет путь, шрифт и фото остаются в натуральном размере.
    function slide(leaving){
        stopMotion();
        if(goalMotion.matches||!panel.animate||document.hidden)return 0;
        const ms=leaving?788:752,travel=Math.ceil((el.clientHeight+panel.offsetHeight)*.5)+50;
        const edges=[],k=SkyFlight.current();
        const side=(k?.opened||0)%2?-1:1;
        const w=panel.offsetWidth,h=panel.offsetHeight;
        function key(t,x,y,angle,scale){
            // Даже у высокой фотографии сохраняем запас до бокового края.
            const extent=w+h*Math.abs(Math.sin(angle*Math.PI/180));
            const z=Math.min(scale,(w+16-2*Math.abs(x))/extent);
            edges.push({offset:t,transform:'translate3d('+x+'px,'+y+'px,0) rotate('+angle+'deg) scale('+z+')'});
        }
        if(leaving){
            // Короткое приседание и разгон вверх, как у приза рулетки.
            for(let i=0;i<=42;i++){
                const t=i/42,f=Math.max(0,(t-.14)/.86);
                const wind=Math.sin(f*Math.PI*.5)**2;
                const crouch=Math.sin(Math.min(1,t/.34)*Math.PI)**2;
                const turn=side*(.42*crouch-2.84*wind);
                key(t*.86,-side*5*wind,releaseY(t,travel),turn,1-.085*wind-.009*crouch);
            }
            edges.push({transform:edges[edges.length-1].transform,offset:1});
        }else{
            // Дуга меняет сторону у следующего вопроса. Время чтения
            // начинается только после полной остановки на исходной сетке.
            for(let i=0;i<=36;i++){
                const f=i/36,r=1-f;
                key(f*.72,-side*7*r*r,(travel+7)*r*r*(1+.58*f)-7,
                    side*(2.78*r-.28*f),1.005-.105*r**1.4);
            }
            key(.81,0,-4,-side*.12,1.003);
            key(.93,0,-.4,0,1.0003);
            key(1,0,0,0,1);
        }
        const layer=stream(leaving,ms,travel);
        if(!leaving)SkyArt.sound('card');
        const ride=panel.animate(edges,{duration:ms,fill:'both'});
        // Свет движется строго по ободку, не высветляя ни фото, ни ответы.
        const rim=document.createElement('span');
        rim.className='fq-rim';rim.setAttribute('aria-hidden','true');
        const beam=rim.appendChild(document.createElement('i'));
        panel.append(rim);
        const dir=leaving?-side:side;
        const shine=beam.animate([
            {transform:'translateX('+(-71*dir)+'%)',opacity:0},
            {opacity:1,offset:.21},
            {opacity:.93,offset:.73},
            {transform:'translateX('+(71*dir)+'%)',opacity:0}
        ],{delay:ms*(leaving ? .015 : .19),duration:ms*(leaving ? .57 : .77),fill:'both',easing:'ease-in-out'});
        const c=el.style.getPropertyValue('--clock-ink');
        const shadeAt=a=>'0 12px 40px #09021177,0 0 23px '+c+a+',0 0 5px '+c+a;
        const glow=panel.animate([
            {boxShadow:shadeAt('00')},
            {boxShadow:shadeAt('8f'),offset:leaving ? .51 : .43},
            {boxShadow:shadeAt('00')}
        ],{duration:ms*(leaving ? .8 : 1),fill:'both',easing:'ease-in-out'});
        // Проявляем только задник. Сквозь текст движущегося вопроса
        // не должны проступать цифры нижней панели и всплывающие бонусы.
        const shade=getComputedStyle(el).backgroundColor,blur=getComputedStyle(image).opacity;
        const tint={duration:leaving?200:245,delay:leaving?ms-200:0,
            direction:leaving?'reverse':'normal',easing:'ease-out',fill:'both'};
        motion={layer,rim,animations:[ride,shine,glow,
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
        if(panel.dataset.phase!==phase||!at('.fq-hint').textContent){
            panel.dataset.phase=phase;
            panel.querySelectorAll('[data-pick]').forEach(b=>b.disabled=reading);
            at('.fq-hint').textContent=reading?'Прочитай вопрос':'Выбери ответ';
        }
        ring.style.setProperty('--time',Math.min(1,ratio)*100+'%');
        ring.classList.toggle('urgent',!reading&&left<=3000);
        const value=String(Math.ceil(Math.min(left,t-ev.open)/1000));
        if(ring.firstChild.textContent!==value){
            ring.firstChild.textContent=value;
            if(!goalMotion.matches)ring.firstChild.animate([{transform:'scale(.89)',opacity:.75},{transform:'none',opacity:1}],{duration:170,easing:'ease-out'});
        }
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
    return {el,open,close,message,question,timer,count,unzoom,unfold,fold,outcomeMotion};
})();
