const assert = require('node:assert/strict');
const checkWindow = require('./check-window.cjs');

// Playwright, одноразовый местный профиль после пропуска обучения.
// Готовим прогресс вручную. Полёт, счёт, выдача фигурок и медалей не запускаются.
module.exports = async function checkFigureGallery(page) {
    const ids = await page.evaluate(async () => {
        if (!['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) ||
            BuboStorage.activeVkId || !pfGet()?.tutorialSkipped || gameActive || goalsDialog.open)
            throw Error('Нужен новый локальный профиль в меню');
        await qzLoadBank();
        return PairBook.topics().filter(hasTopicFigure);
    });
    assert.equal(new Set(ids).size,26);
    const book = '.gallery .book', tile = id => book + ' .tile[data-id="' + id + '"]';
    const snapshot = () => page.evaluate(() => JSON.stringify([route.mastery, selectedTopic(),
        coinsGet(), attempts, PG.xp, PG.pts, rouletteSpins]));
    const checkList = () => page.evaluate(checkWindow, {
        root:'#pfWin', controls:['.pf-x'], centered:['.gallery .qz-top', '.gallery .book'],
        groups:['.gallery .qz-top,.gallery .book', '.totalToys,.pf-x']
    });
    const close = async () => {
        await page.tap('#pfWin .pf-x');
        await page.waitForSelector('.gallery', {state:'detached'});
        await page.tap('#pfWin .pf-x');
    };
    let tiles=0, cards=0;
    for (const [progress, current] of [[0,'internet'], [40,ids[12]], [100,'all']]) {
        await page.evaluate(({progress,current,ids}) => {
            chooseCity(0,false,current);
            for (const id of ids) Object.assign(GemBook.data(id), {
                units:progress*GemBook.unit/100, opened:progress===100
            });
            openProfile('owl');
        }, {progress,current,ids});
        const before = await snapshot();
        await page.tap('#toys');
        await page.waitForSelector(book);
        await page.waitForFunction(id => {
            const t=document.querySelector('.gallery .book .tile[data-id="'+id+'"]');
            if (!t) return false;
            const r=t.getBoundingClientRect(), b=t.closest('.book').getBoundingClientRect();
            return r.bottom>b.top && r.top<b.bottom && !!t.querySelector('img')?.naturalWidth;
        }, current);
        await checkList();
        const first=await page.locator(book+' img[src]').count();
        assert(first>0 && first<ids.length, 'Список запросил всю коллекцию при открытии');
        assert.equal(await page.locator('.totalToys').innerText(), (progress===100?'26':'0')+' из 26');
        for (let i=0;i<ids.length;i+=2) {
            const row=ids.slice(i,i+2);
            await page.locator(tile(row[0])).evaluate(el => {
                el.closest('.book').scrollTop=el.offsetTop;
            });
            await page.waitForFunction(row => row.every(id => {
                const t=document.querySelector('.gallery .book .tile[data-id="'+id+'"]');
                return t.querySelector('img')?.naturalWidth &&
                    (!t.matches('.locked') || t.querySelector('canvas[data-drawn]'));
            }),row);
            const states=await page.evaluate(row=>row.map(id=>{
                const t=document.querySelector('.gallery .book .tile[data-id="'+id+'"]');
                const im=t.querySelector('img'), cv=t.querySelector('canvas.gem-art');
                return {src:new URL(im.src).pathname, label:t.querySelector('small').innerText,
                    hidden:getComputedStyle(im).visibility==='hidden', locked:t.matches('.locked'),
                    crystal:!!cv?.getContext('2d').getImageData(128,128,1,1).data[3],
                    shine:!!t.querySelector('.gem-sheen')};
            }),row);
            states.forEach((s,j)=>{
                const id=row[j];
                assert.equal(s.src.split('/figures/').at(-1),'thumb/'+id+(progress?'':'-mask')+'.webp');
                assert.equal(s.label,progress===100?'Открыта':progress+'%');
                assert.equal(s.hidden,progress<100);
                assert.equal(s.locked,progress<100);
                assert.equal(s.crystal,progress<100);
                assert.equal(s.shine,progress>0 && progress<100);
                tiles++;
            });
        }
        for(const id of ['internet','history','all']){
            await page.locator(tile(id)).evaluate(el=>{el.closest('.book').scrollTop=el.offsetTop});
            const pos=await page.locator(tile(id)).evaluate(el=>{
                const b=el.closest('.book'), r=el.getBoundingClientRect();
                return {top:b.scrollTop, offset:r.top-b.getBoundingClientRect().top,
                    x:r.left+r.width/2, y:r.top+r.height/2};
            });
            await page.touchscreen.tap(pos.x,pos.y);
            const single='.gallery .single[data-id="'+id+'"]';
            if(progress===100){
                await page.waitForSelector(single+' img[src*="/studio/'+id+'.webp"]');
                assert.equal(await page.locator('.gallery .go').count(),0);
            } else {
                await page.waitForSelector(single+' canvas[data-drawn]');
                assert.equal(await page.locator('.gallery .caption .gem-track').getAttribute('aria-valuenow'),String(progress));
            }
            await page.evaluate(checkWindow,{root:'#pfWin',controls:['.pf-x','.single',...(progress===100?[]:['.gallery .go'])],
                groups:['.gallery header,.gallery .folio,.gallery .caption,.gallery .sum,.gallery .go'],
                centered:['.gallery .single','.gallery header']});
            await page.tap(id==='history'?'#pfWin .pf-x':single);
            await page.waitForSelector(book);
            const restored=await page.locator(tile(id)).evaluate(el=>{
                const b=el.closest('.book');
                return {top:b.scrollTop, offset:el.getBoundingClientRect().top-b.getBoundingClientRect().top};
            });
            assert(Math.abs(restored.offset-pos.offset)<=1,'Потеря прокрутки '+id+' '+JSON.stringify({pos,restored}));
            cards++;
        }
        await close();
        assert.equal(await snapshot(),before,'Просмотр изменил прогресс');
    }
    return {tiles,cards};
};
