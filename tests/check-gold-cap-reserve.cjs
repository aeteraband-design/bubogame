// Новый локальный профиль после пропуска урока. Меняет тестовое сохранение.
// В Playwright вызвать await require('./tests/check-gold-cap-reserve.cjs')(page).
const assert=require('node:assert/strict');
module.exports=async function checkGoldCapReserve(page,inspect=async()=>{}){
    const out=[];
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.evaluate(()=>{
        if(tutorialSession||gameActive||!pfGet()?.tutorialSkipped||route.draw||goldCount()||PS.wins)
            throw Error('Требуется новый локальный профиль');
        rouletteSpins=7;
        openRoulette({gold:false});
    });
    for(const [level,reserve,max,added] of [[4,1,2,true],[4,2,2,false],[5,2,3,true],[9,3,3,false],[10,3,4,true],[10,4,4,false]]){
        const before=await page.evaluate(({level,reserve})=>{
            PG.lvl=level;
            const r=pfAwards.record();r.reserve=reserve;pfStore(pfAwards.key,r);
            attempts=2+reserve;
            const pick=rwPickPrize;
            try{
                rwPickPrize=()=> 'a1';
                spinRoulette();spinRoulette();
            }finally{rwPickPrize=pick}
            return {limit:pfAwards.reserveLimit(),attempts,spins:rouletteSpins,history:route.history.length};
        },{level,reserve});
        assert.equal(before.limit,max);
        await page.waitForSelector('#rwClaimBtn:visible:enabled');
        const text=await page.locator('#rwResCard .pr-note').innerText();
        assert.equal(text.includes('Запас полон'),!added);
        if(level===10)await inspect(added?'reserve':'today','#rwResCard');
        const after=await page.evaluate(()=>{
            document.getElementById('rwClaimBtn').click();claimRoulettePrize();
            return {reserve:savedGiftAttempt(),attempts,spins:rouletteSpins,history:route.history.length};
        });
        assert.deepEqual(after,{reserve:reserve+Number(added),attempts:before.attempts+1,
            spins:6-out.length,history:before.history+1});
        out.push({level,reserve,max,before,text,after});
    }
    const blocked=await page.evaluate(()=>{
        attempts=99;
        const eligible=rwAvailablePrize('a1'),can=pfAwards.canReserve();
        rwGrant('a1',RL_PRIZES.a1);
        return {eligible,can,attempts,reserve:savedGiftAttempt()};
    });
    assert.deepEqual(blocked,{eligible:false,can:false,attempts:99,reserve:4});
    return out;
};
