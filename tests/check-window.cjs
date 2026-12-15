// Проверка видимой области окна через page.evaluate. Группы задаются для каждого экрана.
function checkWindow({root, groups = [], controls = [], centered = [], gapPairs = []}) {
    const panel = document.querySelector(root);
    const rect = el => el.getBoundingClientRect();
    function check(ok, issue) {
        if (!ok) throw Error(root + ' ' + innerWidth + '×' + innerHeight + ' — ' + issue);
    }
    function select(selector) {
        const elements = [...panel.querySelectorAll(selector)].filter(el => el.getClientRects().length);
        check(elements.length, 'Нет видимых элементов ' + selector);
        return elements;
    }
    check(panel && panel.checkVisibility(), 'Окно скрыто');
    const box = rect(panel);
    check(box.left >= -1 && box.top >= -1 && box.right <= innerWidth+1 && box.bottom <= innerHeight+1, 'Границы окна');
    check(panel.scrollWidth <= panel.clientWidth + 1, 'Горизонтальное переполнение');
    for (const selector of groups) {
        const items = select(selector);
        items.forEach((el, i) => {
            const r = rect(el);
            check(r.left >= box.left-1 && r.right <= box.right+1 && el.scrollWidth <= el.clientWidth+1, 'Ширина ' + selector);
            for (const other of items.slice(i+1)) {
                const b = rect(other);
                check(Math.min(r.right,b.right)-Math.max(r.left,b.left) <= 1 ||
                    Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top) <= 1, 'Перекрытие ' + selector);
            }
        });
    }
    for (const selector of controls) for (const el of select(selector)) {
        const r = rect(el);
        check(r.top >= box.top-1 && r.bottom <= box.bottom+1 && r.left >= box.left-1 && r.right <= box.right+1 &&
            el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)), 'Перекрыта кнопка ' + selector);
    }
    for (const selector of centered) for (const el of select(selector)) {
        const r = rect(el);
        check(Math.abs((r.left-box.left)-(box.right-r.right)) <= 2, 'Центровка ' + selector);
    }
    for (const [a,b,c,d] of gapPairs) {
        const [u,v,w,x] = [a,b,c,d].map(s => rect(select(s)[0]));
        check(Math.abs((v.top-u.bottom)-(x.top-w.bottom)) <= 1, 'Разные интервалы ' + [a,b,c,d].join(' '));
    }
}
module.exports = checkWindow;
