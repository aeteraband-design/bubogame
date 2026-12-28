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
    // Нынешний итог различает «не заработал ни одной карточки» и «тема исчерпана».
    if (!Array.isArray(expected)) {
        return page.evaluate(async ({road,blitz,available})=>{
            await document.fonts.ready;
            const grid=document.querySelector('#winWindow .win-stats');
            const cells=[...grid.querySelectorAll('.earn')];
            const fail=msg=>{throw Error(innerWidth+'px — '+msg)};
            if(cells.length!==4 || !grid.clientWidth || grid.scrollWidth>grid.clientWidth+1)
                fail('Сетка итогов');
            const data=[[road,0],[blitz,available]];
            return data.map(([[right,asked],size],i)=>{
                const cell=cells[i+2],amount=cell.querySelector('.amount');
                const text=amount.textContent.replace(/\s+/g,' ').trim();
                const target=asked?right+'/'+asked:size?'Не открыты':'Нет заданий';
                if(text!==target)fail('Ожидалось «'+target+'», показано «'+text+'»');
                if(asked && amount.querySelector('small')?.textContent!=='/'+asked)
                    fail('Оформление знаменателя');
                const box=cell.getBoundingClientRect(),icon=cell.querySelector('i').getBoundingClientRect();
                const block=cell.querySelector('div').getBoundingClientRect();
                if(!box.height || icon.right>block.left || block.right>box.right+1 ||
                    block.top<box.top-1 || block.bottom>box.bottom+1 ||
                    amount.getBoundingClientRect().right>box.right+1)
                    fail('Границы показателя '+text);
                return text;
            });
        },expected);
    }
    await page.evaluate(checkQuizSummary, expected);
    // В левой части измеряем от букв заголовка до кружков. Справа цифры выше букв.
    return checkVisibleSpacing(page, [{selector:'.sumCard .qz-prog', portion:0.45, minGap:7}]);
};
