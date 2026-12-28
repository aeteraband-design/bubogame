// Из главного меню одноразового профиля, после пропуска урока и закрытия целей.
// await page.evaluate(require('./tests/check-answer-total.cjs'))
module.exports=async function checkAnswerTotal(){
    if(gameActive||tutorialSession||goalsDialog.open||FLIGHT_GOAL!==100)throw Error('Нужно меню при длине 100');
    await qzLoadBank();
    const saved={route,collected,quizSeen};
    const ids=QUIZ_QUESTIONS.filter(q=>q.theme==='geo').map(q=>q.id);
    const rows=[];
    function check(ok,why){if(!ok)throw Error(why)}
    function sample(free,done=0,asked=0,right=asked){
        route={...saved.route,current:0,selected:saved.route.selected.map(()=>'geo'),pairs:{},journal:{}};
        collected=topicFlight();
        collected.skyStops=[28,71];
        collected.question=collected.points.peak=done===3?72:done?29:1;
        const open=new Set(ids.slice(0,free));
        const seen=QUIZ_QUESTIONS.filter(q=>!open.has(q.id)).map(q=>q.id);
        quizSeen=()=>seen;
        const s=collected.quiz={uid:'city/geo/1',skyDone:done,asked,right,queue:[],answers:[],blitzAsked:0,blitzRight:0};
        for(let i=0;i<asked;i++)s.answers.push({id:ids.at(-1-i),key:s.uid+'/q'+i,ok:i<right});
        return s;
    }
    function blitz(s,size,asked,right){
        collected.question=collected.points.peak=100;
        s.closed=true;s.noRoad=!s.asked;
        s.blitz={aerial:true,initialSize:size,size,target:Math.max(1,size-1),levels:FlightQuestions.plan().slice(0,size)};
        s.blitzAsked=asked;s.blitzRight=right;
        s.sky={leg:3,phase:'fly',elapsed:8,limit:size,opened:asked,collected:0};
        for(let i=0;i<asked;i++)s.answers.push({id:ids.at(-1-s.asked-i),key:s.uid+'/b'+i,blitz:i+1,ok:i<right});
    }
    function expect(name,road,final,correct){
        const s=collected.quiz,bank=FlightQuestions.stock(s);
        const snapshot=JSON.stringify([s,route.journal]);
        check(SkyFlight.roadSize(s,bank)===road&&bank.size===final,name+' — размер пути или Блица');
        showFlightGoals('info');
        const el=goalsDialog.querySelector('.answer-count'),total=road+final;
        const label=el.parentElement.getAttribute('aria-label');
        const text=el.textContent,guide=goalsDialog.querySelector('.goal-accuracy').textContent.replace(/\s+/g,' ');
        check(text===(total?correct+'/'+total:'—'),name+' — Всего верно '+text);
        check(label===(total?'Всего верно '+correct+' из '+total:'Вопросов нет'),name+' — '+label);
        check(el.classList.contains('is-empty')===!(s.asked||s.blitzAsked),name+' — состояние до ответа');
        if(road)check(guide.includes(Math.ceil(road*.7)+' из '+road),name+' — цель пути '+guide);
        if(final)check(guide.includes(Math.max(1,final-1)+' из '+final),name+' — цель Блица '+guide);
        check(JSON.stringify([s,route.journal])===snapshot,name+' — изменились ответы');
        rows.push({name,text,road,final,guide});
        goalsDialog.close();
    }
    try{
        check(ids.length>=24&&FlightQuestions.plan().length===5,'Нужен обычный банк с Блицем из пяти вопросов');
        for(const [free,road,final] of [[0,0,0],[1,0,1],[2,1,1],[3,1,2],[5,1,4],[6,1,5],[7,2,5],[10,5,5],[11,6,5],[12,6,5]]){
            sample(free);expect('На старте '+free,road,final,0);
        }
        for(const n of [1,2,3]){
            sample(12,1,n,n-1);expect('Первый подъём, ответов '+n,n+3,5,n-1);
        }
        for(const [marks,road] of [[0,4],[30,4],[102,4],[103,5],[196,6]]){
            const pending=sample(12,1,3,2);
            pending.sky={leg:2,phase:'unlock',elapsed:60,limit:3,opened:0,collected:marks};
            expect('В конце минуты, собрано '+marks,road,5,2);
        }
        sample(2,1,1);expect('В остатке две карточки',1,2,1);
        sample(0,1,2,1);expect('Банк закончился после первого подъёма',2,0,1);
        sample(12,3,4,3);expect('Второй подъём завершён раньше',4,5,3);
        sample(12,3,6,5);expect('В пути сыграны все шесть',6,5,5);
        let s=sample(3,3,6,5);blitz(s,5,2,1);expect('Два ответа из пяти в Блице',6,5,6);
        s=sample(0,3,6,5);blitz(s,5,5,4);expect('Полные 6 + 5',6,5,9);
        s=sample(1,3,2,1);blitz(s,3,2,2);expect('Короткий Блиц',2,3,3);
        s=sample(0,3,3,2);blitz(s,5,2,1);expect('Другой полёт исчерпал остаток Блица',3,2,3);
        s=sample(1,3);blitz(s,1,0,0);expect('Только Блиц',0,1,0);
        return rows;
    }finally{
        if(goalsDialog.open)goalsDialog.close();
        ({route,collected,quizSeen}=saved);
    }
};
