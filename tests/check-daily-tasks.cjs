// Из чистого меню после пропуска урока. await page.evaluate(require('./tests/check-daily-tasks.cjs')).
// Подставляем события на границе счётчиков. Реальные подборы и деньги проверяют
// check-daily-events, check-daily-payout и check-calendar.
module.exports=function checkDailyTasks(){
    const checks=[];
    function check(ok,label){if(!ok)throw Error(label);checks.push(label)}
    check(!tutorialSession&&!gameActive&&FLIGHT_GOAL===100&&route.current===0,'Нужно меню новой игры');
    const oldCity=route.current,original=collected;
    const day='2026-12-27',r={day,paid:[false,false,false]};
    const task=(a='A01',n='N1',map=0,kind=1)=>({a,n,map,kind,alt:35});
    let d;
    const fresh=(...args)=>{
        d={day,tasks:task(...args),answers:{right:0,run:0,best:0,road:0}};
        route.current=d.tasks.map;
        collected={question:0,quiz:{uid:'первый'}};
    };
    const goals=()=>pfAwards.goals(d,r);
    const done=i=>goals()[i].done;
    const track=(kind,x)=>DailyProgress.track(d.tasks,kind,x);
    const sign=(n=1)=>{for(let k=0;k<n;k++){
        d.flightQuestions=(d.flightQuestions||0)+1;
        track('sign',++collected.question);
    }};
    const money=(n=1,price=2)=>{for(let k=0;k<n;k++){
        d.pickups=(d.pickups||0)+1;d.found=(d.found||0)+price;
        track('coin',price);
    }};
    const correct=(leg,first=false,ok=true)=>{
        const a=d.answers;
        if(ok){a.right++;if(leg!==3)a.road++;a.best=Math.max(a.best,++a.run)}
        else a.run=0;
        track('answer',{leg,first,ok});
    };
    const win=()=>{d.wins=1;track('win')};
    const repeat=()=>{collected={question:0,quiz:{uid:'повтор'}}};
    const tests={
        A01:[()=>sign(11),()=>sign()],A02:[()=>money(2),()=>money()],A03:[()=>money(4),()=>money()],
        A04:[()=>sign(11),()=>sign()],A05:[()=>sign(3),()=>money()],
        A06:[()=>{money(2);sign(12)},()=>money()],A07:[()=>money(3),()=>money()],
        A08:[()=>sign(14),()=>sign()],A09:[()=>money(2),()=>money()],
        A10:[()=>{money();sign(5)},()=>money()],A11:[()=>{sign(9);repeat();sign(9)},()=>sign()],
        A12:[()=>money(5,3),()=>money(1,4)],
        N1:[()=>money(17),()=>money(1,1)],N2:[()=>money(14),()=>money()],
        N3:[()=>money(49),()=>money()],N4:[()=>money(99),()=>money()],
        N5:[()=>{money(6);sign(12);money(2)},()=>money()],
        N6:[()=>sign(32),()=>sign()],N7:[()=>sign(74),()=>sign()],N8:[()=>{sign(70);repeat();sign(29)},()=>sign()],
        N9:[()=>sign(52),()=>sign()],N10:[()=>{sign(89);repeat();sign(89)},()=>sign()],
        N11:[()=>sign(99),win],N12:[()=>{correct(1);correct(1);correct(2);correct(3);correct(3)},win],
        N13:[()=>correct(3),()=>correct(1)],
        N14:[()=>{correct(1);correct(1,false,false);correct(2);correct(3)},()=>correct(3)],
        N15:[()=>{correct(3);correct(3);correct(1)},()=>correct(2)],
        N16:[()=>{correct(3);correct(3);repeat();correct(3);correct(3);correct(3)},()=>correct(3)],
        N17:[()=>{correct(1);correct(2)},()=>correct(2)],
        N18:[()=>{correct(1,true);correct(1,false);correct(2,true,false);repeat()},()=>correct(1,true)]
    };
    try{
        const ids=[...Object.keys(DailyTasks.short),...Object.keys(DailyTasks.long)];
        check(ids.length===30&&ids.length===Object.keys(tests).length,'30 общих заданий');
        for(const id of ids){
            const i=id.startsWith('A')?0:2;
            if(i===0)fresh(id);else fresh('A01',id);
            tests[id][0]();check(!done(i),id+' за один шаг');
            tests[id][1]();check(done(i),id+' выполнено');
        }
        for(const [leg,end,idx] of [[1,25,1],[2,68,4],[3,100,6]]){
            for(const [code,need,picks] of [['A05',3,1],['A10',5,2]]){
                fresh(code);
                collected.skyStops=[25,68];
                collected.question=end-need;
                sign(need);
                collected.quiz.sky={leg,phase:'fly'};
                money(picks-1);
                const view=DailyProgress.view(goals()[0],d);
                check(!done(0)&&view.parts[0][2]===need&&view.parts[1][2]===picks-1,
                    code+' перед последней монетой на '+end);
                d=JSON.parse(JSON.stringify(d));
                money();
                const run=Object.values(d.tasks.runs)[0];
                check(done(0)&&run.tours[idx].picks===picks&&!run.tours[idx+1],
                    code+' в одном туре с небом на '+end);
            }
        }
        fresh('A10');
        collected.question=20;collected.skyStops=[26,67];sign(5);
        collected.question=26;collected.quiz.sky={leg:1,phase:'fly'};money(2);
        check(!done(0),'Подбор на 26 не соединяется со значками второго тура');
        delete collected.quiz.sky;sign(5);
        check(done(0),'Недостающие значки можно поймать после спуска в том же туре');
        fresh('A05');sign(12);money();check(!done(0),'Не склеиваем два тура');
        fresh('A10');money(2);sign(4);repeat();sign();check(!done(0),'Не склеиваем два старта');
        fresh('A01','N12');correct(1);correct(1);correct(2);correct(3);repeat();correct(3);win();
        check(!done(2),'Победа и пять ответов нужны в одном полёте');
        let variants=0;
        for(const [city,options] of DailyTasks.maps.entries())for(const [kind,[action,n,,,item]] of options.entries()){
            const name=city+' / '+action;variants++;
            fresh('A01','N1',city,kind);
            route.current=(city+1)%6;track(action,item);sign(35);
            check(!done(1),name+' другая карта');
            route.current=city;
            if(action==='basket'){
                const menu=DailyTasks.menus[city];
                for(const v of menu.slice(1)){track('food',v);track('food',v)}
                check(!done(1),name+' повтор блюда');
                track('food',menu[0]);
            }else if(action==='link'){
                track('food',item);track('damage');sign();
                track('food',item);repeat();sign();
                for(let i=1;i<n;i++){track('food',item);track('food',item);sign()}
                check(!done(1),name+' один зачёт на знак, урон и перезапуск');
                track('food',item);sign();
            }else{
                track('food','другое');
                for(let i=1;i<n;i++)track(action,item);
                check(!done(1),name+' до условия');
                track(action,item);
            }
            check(done(1),name+' основное условие');
            fresh('A01','N1',city,kind);
            d.tasks.alt=options[kind][3];
            sign(d.tasks.alt-1);check(!done(1),name+' до запасного порога');
            sign();check(done(1),name+' запасной способ');
        }
        check(variants===20,'18 условий карт, рой и камень');
        fresh('A01','N1',3,2);
        track('food','juice');const left=collected;
        route.current=0;repeat();sign();route.current=3;collected=left;
        d=JSON.parse(JSON.stringify(d));sign();
        check(d.tasks.counts.action===1,'Связка хранится в своей паре');
        for(let i=0;i<24;i++){
            const date=new Date(Date.UTC(2026,11,28+i)).toISOString().slice(0,10);
            check(DailyTasks.bankDay(date)===(i===0),'Период копилки '+i);
        }
        check(DailyTasks.bankDay('2027-01-21'),'Копилка через 24 дня');
        return {checks:checks.length,common:ids.length,variants};
    }finally{route.current=oldCity;collected=original}
}
