// Из чистого меню после пропуска обучения. Вызывать через page.evaluate.
// Подставляются незавершённые попытки, состояние игрока возвращается в конце.
module.exports=function checkDailyScope(){
    const check=(ok,name)=>{if(!ok)throw Error(name)};
    const original=collected;
    const day=todayKey(),r={day,paid:[false,false,false]};
    const id=PairBook.key(route.current,selectedTopic());
    let d,cases=0;
    function set(code){
        const quiz={uid:'сейчас',skyDone:0};
        collected={question:14,quiz};
        const run={uid:quiz.uid,signs:2,answers:2,sky:[0,1,1],tours:{0:{signs:12,picks:1,cash:3},1:{signs:2,picks:2,cash:5}}};
        const counts={flightAnswers:5,flightSigns:9,signPart:5,pickPart:1,tourCash:7,tourPicks:2,bigCoin:3,sky:1,blitz:3};
        const tasks={a:code.startsWith('A')?code:'A01',n:code.startsWith('N')?code:'N1',map:0,kind:1,alt:35,counts,runs:{[id]:run}};
        d={day,tasks,answers:{run:0,best:2},flightQuestions:14,pickups:3,found:8};
        return run;
    }
    function expect(i,want,scope=false){
        const g=DailyProgress.goals(d,r)[i];
        const before=JSON.stringify([d,g,r]),item=DailyProgress.view(g,d);
        check(before===JSON.stringify([d,g,r]),'Показ меняет сохранение или цель');
        check(item.parts.map(p=>p[2]).join()===want.join()&&!!item.scope===scope,
            [d.tasks.a,d.tasks.n,'ожидали',want,'получили',item.parts.map(p=>p[2]),item.scope].join(' '));
        cases++;
    }
    try{
        const run=set('A10');
        expect(0,[2,2]);
        collected.quiz.uid='новый';
        expect(0,[0,0]);
        collected.quiz.uid=run.uid;
        expect(0,[2,2]);
        collected.question=25;
        expect(0,[0,0]);
        collected.quiz.complete=true;
        expect(0,[5,1],true);
        set('A05');d.tasks.counts.signPart=3;d.tasks.counts.pickPart=0;
        expect(0,[2,2]);
        set('A07');expect(0,[5]);
        set('A09');expect(0,[2]);
        set('A11');expect(0,[2]);
        set('A12');expect(0,[3],true);
        set('N10');expect(2,[2]);
        set('N12');expect(2,[2,0]);
        collected.quiz.complete=true;
        expect(2,[5,0],true);
        collected.quiz.complete=false;
        collected.quiz.uid='новый';
        expect(2,[0,0]);
        const now=d.tasks.runs[id];
        now.uid='новый';now.answers=5;
        DailyProgress.track(d.tasks,'win');
        expect(2,[5,1]);
        check(DailyProgress.goals(d,r)[2].done,'При победе с пятью ответами нужен зачёт');
        r.paid[2]=true;
        collected.quiz.uid='следующий';
        expect(2,[5,1]);
        r.paid[2]=false;
        set('N14');expect(2,[0]);
        d.answers.run=1;expect(2,[1]);
        set('N16');expect(2,[3],true);
        collected.quiz.sky={leg:3,phase:'question'};expect(2,[1]);
        collected.quiz.sky.phase='down';expect(2,[3],true);
        set('N17');expect(2,[1],true);
        collected.quiz.sky={leg:1,phase:'fly'};expect(2,[0]);
        collected.quiz.sky.leg=2;expect(2,[1]);
        collected.quiz.practice=true;expect(2,[1],true);
        set('A06');d.tasks.counts.coinTours=1;expect(0,[1]);
        set('A08');d.tasks.counts.signTours=1;expect(0,[1]);
        set('N5');d.tasks.counts.richTours=1;expect(2,[1]);
        return {cases};
    }finally{collected=original}
};
