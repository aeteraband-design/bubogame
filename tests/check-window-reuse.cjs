// Одноразовый локальный профиль после пропуска урока. await page.evaluate(require('./tests/check-window-reuse.cjs')).
module.exports = async function checkWindowReuse() {
    const check = (v, why) => { if (!v) throw Error(why); };
    const one = selector => document.querySelector(selector);
    const click = selector => one(selector).click();
    const images = root => Promise.all([...root.querySelectorAll('img')].map(img => img.decode()));
    openCities();
    const cards = [...document.querySelectorAll('.city-card')];
    check(cards.length === CITIES.length, 'Не все карты загружены');
    await images(one('#cityWindow'));
    closeCities();
    openCities();
    check(cards.every(card => card.isConnected), 'Пересозданы карты без изменений');
    closeCities();

    openProfile('awards');
    const career = '[data-goals="career"]', daily = '[data-goals="daily"]';
    click(career);
    const list = one('.goals-career');
    await images(list);
    check(list.querySelectorAll('.med').length === medalArt.length, 'Потеряны достижения');
    click(daily);
    click(career);
    check(one('.goals-career') === list, 'Пересоздан список с тем же прогрессом');
    check(document.activeElement === one(career), 'Потерян фокус на достижениях');
    click(daily);
    check(document.activeElement === one(daily), 'Потерян фокус на испытаниях');
    medals.add(7, 10000);
    click(career);
    check(one('.goals-career [data-medal="7"].open svg'), 'Новая награда не получила анимированный знак');
    closeProfile();

    coinsSet(5000);
    PG.pts = 30;
    PG.lvl = 15;
    openProfile('skills');
    const other = document.querySelectorAll('#pfPane .sk-t')[1];
    const button = '#pfPane button.sk-b';
    click(button);
    check(other.isConnected && one('#pfPane .sk-b.sure'), 'Сетка сброшена при подтверждении');
    click('#pfPane .sk-b.sure');
    check(other.isConnected && one('#pfPane .sk-t.up') && one('.sk-toast'), 'Нарушена анимация покупки');
    check(+one('.pf-ptschip').textContent === PG.pts && +one('.sk-badge b').textContent === PG.pts, 'Не совпадает остаток очков');
    closeProfile();

    click('#openRulesBtn');
    await new Promise(resolve => requestAnimationFrame(resolve));
    rulesSelectTab('flight');
    const row = one('#ruPane p');
    rulesSelectTab('flight');
    check(row && row.isConnected, 'Пересозданы правила при повторном нажатии');
    click('#closeRulesBtn');
    return {maps: cards.length, medals: medalArt.length};
};
