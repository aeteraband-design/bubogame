// После пропуска урока закрыть цели в новом одноразовом локальном профиле.
// await page.evaluate(require('./tests/check-shield-timer.cjs'))
// Меняет сохранение и запас. За один такт проверяем настоящий запуск щита из запаса.
module.exports = function checkShieldTimer() {
    function check(ok, label) { if (!ok) throw Error(label); }
    check(!gameActive && !tutorialSession && !BuboStorage.stopped && pfGet()?.tutorialSkipped &&
        !PG.xp && !invCount('shield') && ADMIN_CFG.shieldSec === 10, 'Нужен новый профиль с обычными настройками');
    check(buffKeyForLabel('Щит 10с') === 'shield' && buffKeyForLabel('Замедление 10с') === 'slow' &&
        !buffKeyForLabel('Защита 10,5 с'), 'Чужая подпись не должна запускать таймер щита');
    startOrResumeFlight(selectedTopic());
    handleTap({});
    check(gameActive && !waitingFirstTap, 'Не удалось начать полёт');
    const rows = [];
    invSetCount('shield', 3);
    for (const [rank, label] of ['Щит 10 с', 'Щит 10,5 с', 'Щит 11 с'].entries()) {
        clearBuffBar();
        shieldTime = 0;
        PG.sk.shield = rank;
        const seconds = 10 + rank / 2;
        check(skShieldText() === label && buffKeyForLabel(label) === 'shield', 'Не распознано «' + label + '»');
        invRender();
        document.querySelector('#invBar button[data-k="shield"]').click();
        check(shieldTime === seconds * 60 && invCount('shield') === 2 - rank, 'Расход и длительность «' + label + '»');
        const tag = fxLayer.querySelector('.fly-label-tag[data-key="shield"]');
        const timer = document.querySelector('#buffBar [data-key="shield"] .bt-t');
        check(tag?.__toTimer && Number(timer?.dataset.v) === Math.ceil(seconds), 'Передача в таймер «' + label + '»');
        rows.push({label, seconds, frames: shieldTime});
    }
    return rows;
};
