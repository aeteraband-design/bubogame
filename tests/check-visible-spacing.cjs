// Проверка видимых полей на реальном снимке. Для контрастных элементов на спокойном фоне.
// Области задаются селекторами внутренних блоков без рамки или с границей по краю.
module.exports = async function checkVisibleSpacing(page, regions) {
    await page.evaluate(async () => { await document.fonts.ready; });
    const png = await page.screenshot({ scale: 'device' });
    const results = await page.evaluate(async ({data, regions}) => {
        const bitmap = await createImageBitmap(await (await fetch('data:image/png;base64,' + data)).blob());
        const surface = document.createElement('canvas');
        surface.width = bitmap.width;
        surface.height = bitmap.height;
        const ctx = surface.getContext('2d');
        ctx.drawImage(bitmap, 0, 0);
        bitmap.close();
        const scale = surface.width / innerWidth;
        const values = [];
        for (const {selector, axis='y', threshold=90, tolerance=1, minGap=0, inset=0, portion=1} of regions) {
            const elements = [...document.querySelectorAll(selector)];
            if (!elements.length) throw Error('Нет области ' + selector);
            for (const [index, el] of elements.entries()) {
                const r = el.getBoundingClientRect(), style = getComputedStyle(el);
                const zoom = r.width / el.offsetWidth;
                const border = side => parseFloat(style['border'+side+'Width'])*zoom;
                const x = Math.round((r.left + border('Left') + inset)*scale);
                const y = Math.round((r.top + border('Top') + inset)*scale);
                const w = Math.round(((r.right - border('Right') - inset)*scale - x)*portion);
                const h = Math.round((r.bottom - border('Bottom') - inset)*scale) - y;
                if (w<=0 || h<=0 || x<0 || y<0 || x+w>surface.width || y+h>surface.height)
                    throw Error('Область не видна целиком ' + selector);
                const pixels = ctx.getImageData(x,y,w,h).data;
                // Опорный цвет берём в середине верхнего поля. Отсекаем слабые тени.
                const ref = Math.floor(w/2)*4;
                const counts = Array(axis==='y' ? h : w).fill(0);
                for (let i=0; i<w*h; i++) {
                    const k=i*4;
                    if (Math.max(Math.abs(pixels[k]-pixels[ref]), Math.abs(pixels[k+1]-pixels[ref+1]),
                        Math.abs(pixels[k+2]-pixels[ref+2])) >= threshold)
                        counts[axis==='y' ? Math.floor(i/w) : i%w]++;
                }
                const edge = n => n >= Math.ceil(scale);
                const first = counts.findIndex(edge), last = counts.reverse().findIndex(edge);
                if (first<0) throw Error('Не найдены видимые края ' + selector);
                const before = first/scale, after = last/scale;
                values.push({selector,index,axis,before,after,ok: Math.abs(before-after)<=tolerance &&
                    Math.min(before,after)>=minGap});
            }
        }
        return values;
    }, {data:png.toString('base64'), regions});
    if (results.some(r=>!r.ok)) throw Error('Неравные или тесные поля ' + JSON.stringify(results));
    return results;
};
