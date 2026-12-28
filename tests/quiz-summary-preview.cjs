// Только для изолированного профиля Playwright. Используется реальное окно игры.
module.exports = async function preview(p, level, nextLevel) {
    if (!await p.evaluate(() => window.__buboPreviewProfile === true))
        throw Error('Для проверки нужен чистый тестовый профиль');
    // В действующей игре итоги вопросов находятся в итогах полёта.
    // Подготавливаем экран без начислений. Числами запускали старую викторину.
    if (level && typeof level === 'object') {
        await p.evaluate(({road,blitz,available})=>{
            const f=topicFlight(), s=FlightRing.state(f);
            f.question=FLIGHT_GOAL;
            f.points=FlightScore.restore({peak:f.question,first:f.question,clean:f.question},f.question);
            Object.assign(s,{closed:true,complete:true,noRoad:!road[1],empty:!available,
                right:road[0],asked:road[1],blitzRight:blitz[0],blitzAsked:blitz[1],
                blitz:{aerial:true,size:available,target:Math.max(1,available-1)}});
            openVictoryModal();
        },level);
        await p.waitForSelector('#winWindow .win-stats');
        return;
    }
    await p.evaluate(([lvl,next])=>{
        openQuiz();
        PG.lvl=lvl;quizResetDay();let d=quizDay();const first=d.limit;
        const answers=(n,pattern)=>Array.from({length:n},(_,i)=>+pattern[i%10]);
        d.res=answers(first,'1010100001');d.ids=d.res.map((_,i)=>i+1);d.earned=d.res.filter(Boolean).length*3;d.nextAt=Date.now()-1;quizSaveDay(d);
        PG.lvl=next;d=quizDay();d.res.push(...answers(d.limit,'1101011010'));d.ids=d.res.map((_,i)=>i+1);
        const correct=d.res.filter(Boolean).length;d.earned=correct*3;quizSaveDay(d);
        coinsSet(50+d.earned);qzRenderReady(true)
    },[level,nextLevel]);
};
