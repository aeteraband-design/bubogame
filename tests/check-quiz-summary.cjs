// DOM проверяет форму и пересечения. Видимые отступы проверяем на снимке ниже.
function checkQuizSummary(expected) {
    const panel = document.querySelector('#qzWin');
    const rows = [...panel.querySelectorAll('.sumCard .qz-prog')];
    const rect = el => el.getBoundingClientRect();
    const check = (ok, message) => {
        if (!ok) throw Error(innerWidth + 'px, ' + expected.join('+') + ' — ' + message);
    };
    check(rows.length === expected.length && rows.length > 0, 'Число подходов');
    check(panel.scrollWidth <= panel.clientWidth + 1, 'Горизонтальная прокрутка');

    rows.forEach((row, i) => {
        const dots = [...row.querySelectorAll('.qz-dot')].map(rect);
        const box = rect(row);
        const label = rect(row.querySelector('.qz-cnt'));
        check(dots.length === expected[i], 'Число ответов');
        const center = r => (r.top + r.bottom) / 2;
        dots.forEach((dot, j) => {
            check(Math.abs(center(dot) - center(dots[0])) < 0.5, 'Перенос кружков');
            check(dot.width >= 10 && Math.abs(dot.height - dot.width) < 0.5, 'Размер кружков');
            check(!j || dot.left >= dots[j-1].right + 1, 'Слиплись кружки');
        });
        const last = dots[dots.length-1];
        const above = label.bottom <= dots[0].top;
        check(above || last.right + 4 <= label.left, 'Наезд на подпись');
        check(dots[0].left >= box.left - 0.5 && Math.max(label.right, last.right) <= box.right + 0.5, 'Выход за край');
        const top = Math.min(dots[0].top, label.top) - box.top;
        const border = parseFloat(getComputedStyle(row).borderBottomWidth) * box.width / row.offsetWidth;
        const bottom = box.bottom - border - Math.max(last.bottom, label.bottom);
        check(Math.min(top,bottom) >= 0, 'Выход за границы подхода');
        const offset = above ? 0 : Math.abs(dots[0].top - box.top - (box.bottom - border - last.bottom));
        check(offset <= 1, 'Вертикальное смещение ряда');
    });
    const buttons = [...panel.querySelectorAll('.qz-btns button')];
    check(buttons.length > 0 && buttons.every(b => {
        const r = rect(b);
        return r.height > 0 && r.bottom <= Math.min(innerHeight, rect(panel).bottom) + 1 &&
            b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
    }), 'Кнопка скрыта или перекрыта');
}
const checkVisibleSpacing = require('./check-visible-spacing.cjs');
module.exports = async function verifyQuizSummary(page, expected) {
    await page.evaluate(checkQuizSummary, expected);
    // В левой части измеряем от букв заголовка до кружков. Справа цифры выше букв.
    return checkVisibleSpacing(page, [{selector:'.sumCard .qz-prog', portion:0.45, minGap:7}]);
};
