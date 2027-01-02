// await require('./check-shop-header.cjs')(page) после пропуска урока на чистом профиле.
// Нужен Playwright с hasTouch. Тест меняет баланс и покупает одну попытку.
const assert = require('node:assert/strict');

module.exports = async function checkShopHeader(page) {
    const tap = async selector => {
        await page.tap(selector);
        await page.waitForTimeout(350);
    };
    const balance = () => page.evaluate(() => [coinsGet(), attempts, +document.querySelector('#shCoinsN').textContent]);
    await page.evaluate(() => coinsSet(1000));
    await tap('#openShopBtn');
    await page.evaluate(() => document.fonts.ready);
    const initial = await balance();
    assert.deepEqual(initial, [1000, initial[1], 1000]);

    // Сравниваем с первым входом, не сбрасывая scrollTop перед проверкой.
    const header = () => page.evaluate(() => {
        const scroll = document.querySelector('#shScroll');
        const nav = scroll.querySelector(':scope > .ru-nav');
        const zoom = scroll.getBoundingClientRect().width / scroll.offsetWidth;
        const edge = scroll.getBoundingClientRect().top + zoom *
            (scroll.clientTop + parseFloat(getComputedStyle(scroll).paddingTop) + parseFloat(getComputedStyle(nav).top));
        if (scroll.scrollTop > 0 && nav.getBoundingClientRect().top <= edge + 1 &&
            (getComputedStyle(nav, '::before').content === 'none'||+getComputedStyle(nav,'::before').opacity<.95))
            throw Error('Нет фона под закреплёнными вкладками лавки');
        const rect = selector => {
            const node = document.querySelector(selector);
            const {x,y,width,height} = node.getBoundingClientRect();
            if (!width || !height || (!scroll.scrollTop && !node.contains(document.elementFromPoint(x+width/2,y+height/2))))
                throw Error('Перекрыта шапка ' + selector);
            const win = document.querySelector('#shWin').getBoundingClientRect();
            return [x-win.x,y-win.y,width,height];
        };
        return {
            windowTop: document.querySelector('#shWin').getBoundingClientRect().y, controls: [rect('#shCoins'),rect('#shWin .sh-x')],
            top: scroll.scrollTop, max: scroll.scrollHeight-scroll.clientHeight,
            zoom,
            group: +document.querySelector('#shTabs [aria-pressed=true]').dataset.group
        };
    });
    const first = await header();
    const home = async group => {
        const state = await header();
        assert.equal(state.group, group);
        assert.equal(state.top, 0, 'Лавка открыта не в начале');
        assert.deepEqual(state.controls, first.controls);
    };
    const down = async () => {
        const {max,windowTop} = await header();
        assert.ok(max > 1, 'Нужен мобильный экран с прокруткой');
        for (const y of [Math.min(96,Math.floor(max/2)),max]) {
            await page.locator('#shScroll').evaluate((el,top) => el.scrollTo({top,behavior:'instant'}),y);
            await page.waitForTimeout(150);
            const state = await header();
            assert.equal(state.windowTop,windowTop);
            assert.ok(Math.abs(state.top-y) <= 1, JSON.stringify(state));
            // Обе кнопки уходят ровно на величину прокрутки вместе с заголовком.
            state.controls.forEach(([x,top,w,h],i)=>{
                const [x0,top0,w0,h0]=first.controls[i];
                assert.deepEqual([x,w,h],[x0,w0,h0]);
                assert.ok(Math.abs(top-top0+state.top*state.zoom)<1.5,JSON.stringify(state));
            });
        }
    };
    await home(0);
    for (const close of ['.sh-back','.sh-x']) {
        await down();
        if(close==='.sh-x'){
            await page.locator('#shScroll').evaluate(el=>el.scrollTop=0);
            await home(0);
        }
        await tap('#shWin '+close);
        assert.ok(!await page.isVisible('#shWin'));
        await tap('#openShopBtn');
        await home(0);
    }
    // Возврат от длинного списка к разделу без переполнения. Кнопки остаются
    // в скролле, а градиент должен принадлежать только неподвижной рамке.
    for (const group of [1,2,0,1,2,1,0]) {
        if ((await header()).max > 1) await down();
        await tap('#shTabs [data-group="'+group+'"]');
        await home(group);
        await page.evaluate(() => {
            const scroll=document.getElementById('shScroll');
            if(getComputedStyle(scroll).maskImage!=='none')throw Error('Маска на прокручиваемом списке');
            const fades=getComputedStyle(scroll.parentElement).maskImage!=='none';
            const tall=scroll.scrollHeight>scroll.clientHeight && !scroll.closest('.fitting');
            if(fades!==tall)throw Error('Маска не соответствует длине списка '+JSON.stringify({fades,tall,h:scroll.scrollHeight,viewport:scroll.clientHeight,style:scroll.parentElement.style.cssText,group:scroll.querySelector('[aria-pressed=true]')?.dataset.group}));
            for(const sel of ['#shCoins .sh-cg','#shWin .sh-x i']){
                const el=scroll.querySelector(sel);
                if(!el?.offsetWidth || !el.offsetHeight || getComputedStyle(el,'::before').content==='none')
                    throw Error('Нет глифа '+sel);
            }
        });
    }

    // Запускаем наблюдение до подтверждения. Сравнение с обычной кнопкой
    // до первого тапа, поскольку в режиме «КУПИТЬ?» у цены другое положение.
    const buy = '#shGrid [data-it=a1] button.sh-buy';
    const probe = await page.evaluateHandle(() => {
        const tile = () => document.querySelector('#shGrid [data-it=a1]');
        const geometry = () => {
            const root = tile();
            if (root.querySelector('.sh-price').textContent !== '300') throw Error('Цена попытки');
            return ['', '.sh-ic', '.sh-buy', '.sh-price', '.sh-buy .sh-cg'].map(selector => {
                const node = selector ? root.querySelector(selector) : root;
                const {x,y,width,height} = node.getBoundingClientRect();
                if (!width || !height) throw Error('Нет элемента '+selector);
                return {selector:selector || 'карточка', x,y,width,height};
            });
        };
        const before = geometry();
        return () => new Promise((resolve,reject) => {
            const deadline = performance.now()+5000;
            let start, frames=0, shown=false, removed, drift=0, worst;
            function sample() {
                try {
                    const now = performance.now();
                    const receipt = tile().querySelector('.sh-toast[role=status]');
                    if (receipt) start ??= now;
                    if (start !== undefined) {
                        frames++;
                        const elapsed = now-start;
                        if (receipt) {
                            const label = receipt.querySelector('strong');
                            const tick = receipt.querySelector('i.fa-check');
                            if (label.textContent.trim()==='Куплено!' && getComputedStyle(label).clipPath==='inset(50%)' &&
                                Math.abs(parseFloat(getComputedStyle(receipt).width)-42)<.1 &&
                                Math.abs(parseFloat(getComputedStyle(receipt).height)-42)<.1 && tick.offsetWidth>0 &&
                                +getComputedStyle(receipt).opacity>.9 && +getComputedStyle(tick).opacity>.9 &&
                                +getComputedStyle(tile().querySelector('.sh-ic > i')).opacity<.1) shown=true;
                        } else {
                            const arrow = tile().querySelector('.sh-ic > i');
                            if (+getComputedStyle(arrow).opacity===1 && arrow.offsetWidth>0) removed ??= elapsed;
                        }
                        geometry().forEach((box,i) => {
                            for (const key of ['x','y','width','height']) {
                                const delta = Math.abs(box[key]-before[i][key]);
                                if (delta>drift) { drift=delta; worst=[box.selector,key,elapsed]; }
                            }
                        });
                        if (elapsed>=2000) return resolve({frames,shown,removed,drift,worst,visible:!!receipt});
                    }
                    if (now>deadline) throw Error('Нет подтверждения покупки');
                    requestAnimationFrame(sample);
                } catch (error) { reject(error); }
            }
            requestAnimationFrame(sample);
        });
    });
    await tap(buy);
    assert.deepEqual(await balance(),initial);
    const recording = probe.evaluate(start => start());
    await page.tap(buy+'.sure');
    const result = await recording;
    await probe.dispose();
    assert.ok(result.shown && !result.visible && result.removed>=1700 && result.removed<=2000 && result.frames>10,JSON.stringify(result));
    assert.ok(result.drift<=0.1,JSON.stringify(result));
    const final = await balance();
    assert.deepEqual(final,[650,initial[1]+1,650]);
    await tap('#shWin .sh-x');
    await tap('#openShopBtn');
    assert.deepEqual(await balance(),final);
    return {width:page.viewportSize().width,range:first.max,initial,final,...result};
};
