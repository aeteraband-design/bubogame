// Только для изолированного профиля Playwright. Используется реальное окно игры.
module.exports = async function preview(p, level, nextLevel) {
    if (!await p.evaluate(() => window.__buboPreviewProfile === true))
        throw Error('Для проверки нужен чистый тестовый профиль');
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
