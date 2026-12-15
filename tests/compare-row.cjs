// Compare the visible geometry of a repeated row on two screens at the same viewport.
async function measure(page, selector) {
    return page.locator(selector).evaluateAll(items => {
        if (items.length < 2) throw Error('Нет ряда для сравнения');
        const boxes = items.map(el => el.getBoundingClientRect());
        return boxes.map((r,i) => [r.width, r.height, i ? r.left-boxes[i-1].right : 0]);
    });
}
function compare(reference, actual, tolerance = 0.5) {
    if (reference.length !== actual.length) throw Error('Разное число элементов');
    const errors = [];
    reference.forEach((row,i) => row.forEach((v,j) => {
        if (Math.abs(v-actual[i][j]) > tolerance)
            errors.push([i+1, ['ширина','высота','зазор'][j], v, actual[i][j]]);
    }));
    if (errors.length) throw Error(JSON.stringify(errors));
}
module.exports = {measure, compare};
