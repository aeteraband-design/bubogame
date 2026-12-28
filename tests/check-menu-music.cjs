// page.evaluate(require('./tests/check-menu-music.cjs')) после входа в одноразовом профиле.
// Выбор временный. Планировщик, проигрывание и сохранение настоящей сессии не вызываются.
module.exports = function checkMenuMusic() {
    const saved = route, check = (v, msg) => { if (!v) throw Error(msg); };
    const topics = QZ_THEMES.map(t => t.id);
    let combinations = 0;
    try {
        route = {...saved, selected: [...saved.selected]};
        for (let map = 0; map < CITIES.length; map++) {
            route.current = map;
            const player = Object.create(AudioFX), mixes = new Set();
            for (const id of topics) {
                route.selected[map] = id;
                player.step = 0;
                player.menuPulse();
                check(player.menuMap === map && player.menuTopic === id, 'Выбор ' + id);
                check(player.menuMix.every(x => Number.isFinite(x) && x > 0), 'Баланс партий ' + id);
                check(player._modeStep('menu').d === 15 / player.menuTarget(), 'Темп ' + id);
                mixes.add(JSON.stringify(player.menuMix));
                combinations++;
            }
            check(mixes.size === topics.length, 'У двух тем одинаковый микс на карте ' + map);

            // Четыре выбора подряд. На следующей четверти вступает только последний.
            route.selected[map] = 'all';
            player.step = 0;
            player.menuPulse();
            const from = player.menuMix;
            const selected = ['geo', 'sport', 'lit', 'space'];
            for (let step = 1; step <= 11; step++) {
                if (step <= selected.length) route.selected[map] = selected[step - 1];
                player.step = step;
                const prev = player.menuMix;
                player.menuPulse();
                check(player.step === step, 'Сброс сетки');
                if (step < 8) check(player.menuMix === from && player.menuTopic === 'all', 'Лишняя смена');
                else {
                    check(player.menuTopic === 'space', 'Нужен последний выбор');
                    const part = player.menuMix.findIndex((v,i) => v !== from[i]);
                    check(part >= 0 && Math.abs(player.menuMix[part] - MENU_MIX.space[part]) <
                        Math.abs(prev[part] - MENU_MIX.space[part]), 'Смена тембра');
                }
            }
            check(player.menuMix === MENU_MIX.space, 'Переход не завершён');
        }
        return {maps: CITIES.length, topics: topics.length, combinations};
    } finally { route = saved; }
};
