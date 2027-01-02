// Чистый профиль, меню после пропуска урока и закрытия подсказки.
// await page.evaluate(require('./tests/check-question-visuals.cjs'))
// Повторить с page.emulateMedia({reducedMotion:'reduce'}). Подставляем
// состояние неба и время, сами карточки, кнопки и знак рисует игра.
module.exports = function checkQuestionVisuals() {
    const card=FlightCard, root=card.el, at=selector=>root.querySelector(selector);
    const check=(v,why)=>{ if(!v) throw Error(why) };
    check(!gameActive && !tutorialSession && root.hidden && !document.hidden &&
        !BuboStorage.stopped && pfGet()?.tutorialSkipped && !FlightAttempts.occupied().length && !PG.xp,
        'Нужно открытое меню нового профиля');
    const before={route,collected,color:CATEGORIES.question.color,sound:SkyArt.sound,focus:document.activeElement};
    const q={lvl:'s',question:'Сколько сторон у квадрата?',options:{A:'Две',B:'Четыре',C:'Шесть',D:'Восемь'},correct:'B'};
    const rows=[], reduced=goalMotion.matches;
    function run(id,leg,sample=false) {
        const name=(sample?'Урок ':'')+id+' / '+(leg===3?'Блиц':'небо '+leg);
        const test=(v,why)=>check(v,name+' — '+why);
        const blitz=leg===3, color=flightColor(qzTheme(id));
        // В учебном кадре тема по умолчанию, но цвет наследуется у родителя.
        route.current=sample?0:Math.max(0,cityForTopic(id));
        route.selected[route.current]=sample?'all':id;
        CATEGORIES.question.color=color;
        const ev={sample,tour:1,blitz:blitz?5:0,sky:sample?undefined:leg,order:'ABCD',phase:'ask',prize:5};
        const s=collected.quiz={queue:[ev],blitz:{size:5,target:4},blitzRight:3,blitzAsked:4};
        if(!sample)s.sky={leg,color,phase:'question',elapsed:45,opened:leg===1?0:1,limit:leg===4?2:3};
        s.answers=[{ok:true},{ok:true},{ok:false}];
        if(blitz)s.answers.push({ok:true});
        if(sample)s.lessonAnswers=s.answers.slice();
        function progress(right) {
            if(sample&&!blitz)return;
            const steps=at('.fq-steps'), n=blitz?ev.blitz:s.sky.opened+1, total=blitz?s.blitz.size:s.sky.limit;
            test(steps.getAttribute('aria-label').startsWith((blitz?'Блиц ':'Вопрос ')+n+' из '+total+'.'),'номер вопроса');
            if(blitz&&!sample)test(steps.parentElement===at('.fq-title small')&&steps.firstChild.textContent==='Блиц','Блиц рядом со знаками');
            test(steps.querySelectorAll('.current').length===1,'один выделенный вопрос');
            test(steps.querySelectorAll('.fa-question').length===total-n+Number(!right),'знаки у текущего и будущих вопросов');
            if(!right){
                const current=steps.querySelector('.now');
                test(getComputedStyle(current).boxShadow.includes('inset'),'кольцо как в небе');
                const level=at('.fq-level').getBoundingClientRect();
                test(Math.abs(level.top+level.height/2-current.getBoundingClientRect().top-current.getBoundingClientRect().height/2)<2,'кружки и сложность в одной строке');
                test(level.right<=at('.fq-timer').getBoundingClientRect().left,'сложность не перекрывает таймер');
            }
            test(steps.children.length===total&&steps.children[n-1].classList.contains('current'),'текущий кружок');
            test(steps.children[n-1].classList.contains(right?'right':'now'),'результат');
            if(!blitz)test(steps.querySelectorAll('.right').length===right&&!at('.fq-target'),'счёт подъёма');
        }
        card.open(sample&&blitz);
        card.question(s,ev,q);
        test(root.dataset.blitz===String(blitz),'неверный режим');
        test(root.style.getPropertyValue('--mark-ink')===color,'цвет вспышки');
        if(blitz)test(root.style.getPropertyValue('--clock-ink')==='#ff785f','изменён таймер Блица');

        // Сравниваем пиксели перелёта с таким же оттиском на чистом холсте.
        progress(0);
        function flight(ms,stage) {
            const mark=at('.fq-comet canvas');
            if(reduced) {
                test(ms===0 && !at('.fq-comet') && !at('.fq-rim'),stage+' при сокращении движения');
                return;
            }
            const stamp=SkyArt.token(color), {width,height}=stamp;
            test(ms>0 && mark?.width===width && mark.height===height,stage+' без знака');
            const ref=document.createElement('canvas');
            ref.width=width; ref.height=height;
            ref.getContext('2d').drawImage(stamp,0,0);
            const pixels=c=>c.getContext('2d').getImageData(0,0,width,height).data;
            const actual=pixels(mark), expected=pixels(ref);
            test(actual.some(v=>v) && actual.every((v,i)=>v===expected[i]),stage+' не совпадает с '+color);
        }
        const intro=card.unfold();
        flight(intro,'Прилёт');
        ev.open=10000+intro; ev.ready=ev.open+5000; ev.deadline=ev.ready+10000;
        const panel=at('.fq-panel'), ring=at('.fq-timer'), buttons=[...root.querySelectorAll('[data-pick]')];
        test(buttons.length===8 && buttons.every(b=>b.disabled),'доступен ответ до чтения');
        function tick(now,percent,seconds=null,urgent=false) {
            const reading=seconds===null, part=now-ev.open+' мс';
            card.timer(ev,now);
            const eye=ring.querySelector('.fa-eye'), digit=ring.querySelector('b');
            const hint=reading?'Можно ответить через '+Math.min(5,Math.ceil((ev.ready-now)/1000))+' с':'Выбери ответ';
            test(panel.dataset.phase===(reading?'read':'pick') && at('.fq-hint').textContent===hint &&
                ring.getAttribute('aria-label')===hint,'фаза или подпись в '+part);
            test(reading?eye?.getClientRects().length && getComputedStyle(eye).visibility==='visible':!eye,
                'видимость глаза в '+part);
            test(digit?.getClientRects().length && digit.textContent===(reading?'':String(seconds)),'секунды в '+part);
            test(Math.abs(parseFloat(ring.style.getPropertyValue('--time'))-percent)<.001,'шкала в '+part);
            test(ring.classList.contains('urgent')===urgent,'предупреждение в '+part);
            test(buttons.every(b=>b.disabled===reading),'блокировка ответов в '+part);
        }
        if(intro) {
            tick(ev.open-intro,0);
            tick(ev.open-1,0);
            for(const a of root.getAnimations({subtree:true}))a.finish();
        }
        tick(ev.open,0);
        tick(ev.open+2500,50);
        tick(ev.ready-1,99.98);
        tick(ev.ready,100,10);
        for(const b of root.querySelectorAll('.fq-option')) {
            const r=b.getBoundingClientRect();
            const letter=b.querySelector('b').getBoundingClientRect();
            const pad=letter.left-r.left;
            test(Math.abs(letter.top-r.top-pad)<=1&&Math.abs(r.bottom-letter.bottom-pad)<=1,
                'поля однострочного ответа '+b.dataset.pick);
            for(const y of [r.top-1,r.y+r.height/2,r.bottom+1]){
                test(b.contains(document.elementFromPoint(r.x+r.width/2,y)),'перекрыт ответ '+b.dataset.pick);
            }
        }
        tick(ev.deadline-3001,30.01,4);
        tick(ev.deadline-3000,30,3,true);
        tick(ev.deadline-1,.01,1,true);
        if(reduced)test(!ring.getAnimations({subtree:true}).length,'анимация секунд при сокращении движения');
        ev.result={chosen:q.correct,ok:true,coins:5,xp:4};
        s.answers.push(ev.result);
        card.question(s,ev,q);
        progress(1);
        test(!at('.fq-timer') && !at('[data-pick]:enabled') && at('[data-fq=next]:enabled'),'разбор');
        flight(card.fold(),'Отлёт');
        card.close();
        test(!at('.fq-comet') && !at('.fq-rim'),'остался след');
        rows.push({name,color,reduced});
    }
    try {
        route={...route,selected:route.selected.slice()};
        collected={...collected};
        gameActive=true;
        SkyArt.sound=()=>{};
        run('all',1);
        run('geometry',2);
        run('geometry',4);
        run('geometry',3);
        run('space',1,true);
        run('space',3,true);
        return rows;
    } finally {
        card.close();
        gameActive=false;
        route=before.route;
        collected=before.collected;
        CATEGORIES.question.color=before.color;
        SkyArt.sound=before.sound;
        before.focus?.focus({preventScroll:true});
    }
};
