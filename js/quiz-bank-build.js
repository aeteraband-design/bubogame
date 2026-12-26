// Одна сборка после всех тем. До успешной проверки не меняем видимую коллекцию.
(() => {
    // Только активная попытка может собрать карточки и освободить исходные темы.
    if(qzSourceExpired())return;
    const ids=new Set(),numbers=new Set(),cards=[];
    for(const [name,count] of Object.entries(QZ_COUNTS)){
        const rows=QZ_BANK[name];
        if(!Array.isArray(rows)||rows.length!==count)return;
        for(const q of rows){
            const options=['A','B','C','D'].map(k=>q.options?.[k]);
            if(!qzValidId(q.id)||ids.has(q.id)||!Number.isSafeInteger(q.number)||q.number<1||numbers.has(q.number)||
                q.theme!==name||!QZ_LEVELS.some(l=>l.id===q.lvl)||!q.question||!q.why||
                new Set(options).size!==4||options.some(o=>typeof o!=='string'||!o.trim())||!options.includes(q.options[q.correct])||
                ![5,10].includes(q.readSeconds)||![10,15,20,25,30].includes(q.timerSeconds))return;
            ids.add(q.id);numbers.add(q.number);cards.push(q);
        }
    }
    cards.sort((a,b)=>a.number-b.number);
    QUIZ_QUESTIONS.push(...cards);
    for(const id of Object.keys(QZ_BANK))delete QZ_BANK[id];
})();
