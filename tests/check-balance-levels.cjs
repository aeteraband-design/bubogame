// await page.evaluate(require('./tests/check-balance-levels.cjs')) в меню, вне обучения.
module.exports = function checkBalanceLevels() {
    function check(ok, label) { if (!ok) throw Error(label); }
    check(!gameActive && !tutorialSession && !BuboStorage.stopped, 'Нужен профиль в меню');
    let xp=0, oldXp=0, earned=0, migrations=0;
    for (let L=1; L<=99; L++) {
        const gain=L===1 || L>=90 ? 0 : L<=10 || L===50 ? 5 : L<50 ? 7 : 3;
        earned+=gain;
        check(pfPtsFor(L)===gain && Training.points(L)===earned, 'Очки '+L);
        check(pfLvInfo(xp).L===L && (!xp || pfLvInfo(xp-1).L===L-1), 'Порог '+L);
        if (L===50) check(xp===48580 && earned===323, 'Середина');
        const base=Math.min(900, L<=5 ? 100+60*(L-1) : 340+20*(L-5));
        const markup=L<=6 ? 0 : L>=11 ? 50 : (L-6)*10;
        check(pfNeed(L)===Math.round(base*(100+markup)/500)*5, 'Цена '+L);
        for (const extra of [0,base-1]) {
            const sk=L>=35 ? {focus:10,stam:5,coins:3} : {};
            const spent=L>=35 ? 55+15+6 : 0;
            const prev={v:6,lvl:L,xp:oldXp+extra,pts:Math.min(440,5*(L-1))-spent,sk,coinCarry:97};
            const {profile:p,back}=pfUpgradeProgress(prev);
            check(p.v===7 && p.lvl===L && p.xp===xp+extra && pfLvInfo(p.xp).L===L, 'Перенос '+L);
            check(!back && p.coinCarry===97 && p.pts===earned-spent && JSON.stringify(p.sk)===JSON.stringify(sk), 'Навыки '+L);
            check(Training.grant(p,L+1)===pfPtsFor(L+1), 'Выдача '+L);
            const again=pfUpgradeProgress(p);
            check(again.profile===p && !again.back, 'Повторный перенос '+L);
            migrations++;
        }
        xp+=pfNeed(L);
        oldXp+=base;
    }
    check(earned===440 && earned===Training.cap, 'Все ступени');
    const custom=pfUpgradeProgress({v:6,xp:10,lvl:12,sk:{cold:1},pts:61}).profile;
    check(pfLvInfo(custom.xp).L===12 && custom.pts===61, 'Сохранение прежней компенсации');
    const early=pfUpgradeProgress({v:3,lvl:11,xp:0,sk:{cold:2},pts:10});
    check(early.back===10 && early.profile.sk.cold===4 && early.profile.pts===42 &&
        !pfUpgradeProgress(early.profile).back, 'Разовый возврат за старые ступени');
    const old=PG;
    try {
        for (const rank of [0,1,5,10]) {
            PG={...old,sk:{focus:rank,stam:10}};
            check(skFocusMul(25.01,null)===1 && skFocusMul(25,{leg:1})===1, 'Границы');
            check(Math.abs(skStamMul()*skFocusMul(25,null)-.8*(1-.02*rank))<1e-8, 'Сочетание '+rank);
        }
    } finally { PG=old; }
    return {levels:99,migrations,earned};
};
