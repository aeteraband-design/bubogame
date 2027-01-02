// На чистом локальном профиле после пропуска обучения. Вызывать через page.evaluate.
// Меняет прогресс и баланс тестового игрока. Проверяет интерфейс, а не физику навыков.
module.exports = function checkSkillDetails() {
    const check = (v, msg) => { if (!v) throw Error(msg); };
    openProfile('skills');
    const root = document.getElementById('pfWin');
    const one = selector => root.querySelector(selector);
    const tap = act => one('[data-pf="'+act+'"]').click();
    const text = el => el.textContent.trim().replace(/\s+/g,' ');
    const price = (el,cost) => {
        const [points,coins] = el.querySelectorAll('.sk-price span');
        return +text(points) === cost.pts && +text(coins) === cost.coins;
    };
    const state = () => JSON.stringify([PG,coinsGet()]);
    const set = (s,r,level,pts,coins) => {
        PG.sk = {[s.k]:r};
        PG.lvl = level;
        PG.pts = pts;
        BuboStorage.setItem(COINS_KEY,String(coins));
        pfShowTab('skills');
    };
    const amounts={minor:[10,20,45,65,85,130,155,195,240,295],major:[40,50,80,120,150,230,280,315,390,450]};
    for(const skill of PF_SK)amounts[skill.tier].forEach((amount,i)=>
        check(pfSkCost(skill,i).coins===amount,'Цена '+skill.k+' '+(i+1)));
    let cases = 0;
    for (const s of PF_SK) {
        for (let r=0; r<=PF_SK_MAX; r++) {
            const id = s.k+' '+r;
            const cost = r<PF_SK_MAX ? pfSkCost(s,r) : null;
            set(s,r,cost?.level||89,cost?.pts||0,cost?.coins||0);
            const before = state();
            tap('info:'+s.k);
            const rows = [...root.querySelectorAll('.sk-row')];
            check(text(one('.sk-summary h3'))===s.name && rows.length===PF_SK_MAX,id+' — заголовок и строки');
            check(text(one('.sk-now b'))===pfSkillValue(s,r).replace(/\s+/g,' '),id+' — сейчас');
            check(one('.sk-summary .sk-ring svg').childElementCount===PF_SK_MAX,id+' — шкала');
            check(rows.every((row,i)=>{
                const learned = i<r;
                return row.classList.contains('learned')===learned && row.classList.contains('next')===(i===r)
                    && text(row.querySelector('strong'))===pfSkillValue(s,i+1).replace(/\s+/g,' ')
                    && (learned ? !row.querySelector('.sk-price span') : price(row,pfSkCost(s,i)));
            }),id+' — состояние и цена ступеней');
            if (cost) {
                check(text(one('.sk-after b'))===pfSkillValue(s,r+1).replace(/\s+/g,' ') &&
                    price(one('.sk-terms'),cost) && one('.sk-terms .fa-check'),id+' — следующая ступень');
            } else {
                check(one('.sk-complete') && !one('.sk-terms,.sk-after,.sk-row.next'),id+' — максимум');
            }
            tap('skills-back');
            check(before===state() && document.activeElement===one('[data-pf="info:'+s.k+'"]'),id+' — возврат');
            cases++;
        }
    }
    const s = PF_SK.find(x=>x.k==='food'), k=s.k, cost=pfSkCost(s,0);
    set(s,0,cost.level-1,0,0);
    tap('info:'+k);
    check(one('.sk-terms .fa-lock') && price(one('.sk-terms'),cost),'Уровень совы');
    set(s,0,cost.level,0,0);
    tap('info:'+k);
    check(one('.sk-terms .fa-circle-info') && price(one('.sk-terms'),cost),'Нехватка средств');
    set(s,0,cost.level,cost.pts,cost.coins);
    const before = state();
    tap('sk:'+k);
    tap('info:'+k);
    tap('skills-back');
    tap('sk:'+k);
    check(before===state() && !one('.sk-toast'),'Открытие справки отменяет подтверждение');
    tap('sk:'+k);
    check(skRank(k)===1 && !PG.pts && !coinsGet() && text(one('.pf-foot .sk-message b'))===s.name,
        'Подтверждение изучения и единственное списание');
    tap('info:'+k);
    check(!one('.sk-toast') && one('.sk-row.learned'),'Подтверждение не закрывает справку');
    return {cases};
};
