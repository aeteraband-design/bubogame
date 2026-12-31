// На одноразовом локальном профиле после пропуска урока и закрытия целей.
// Вызывать через await page.evaluate(require('./tests/check-showcase.cjs')).
// Подставляет прогресс и открывает карты на этом тестовом профиле.
module.exports = async function checkShowcase() {
    const check = (v, msg) => { if (!v) throw Error(msg); };
    const close = () => goalsDialog.close();
    const next = () => new Promise(resolve => requestAnimationFrame(resolve));
    await qzLoadBank();
    const topics = PairBook.topics().filter(hasTopicFigure);
    check(topics.length === 26 && new Set(topics).size === 26, 'Состав коллекции');
    const before = [coinsGet(), PG.xp, PG.pts, attempts].join();
    route.unlocked = CITIES.length - 1;
    let states = 0;
    for (const id of topics) {
        const owner = cityForTopic(id);
        const stages = ['all', 'internet', 'geo'].includes(id) ? [0, 40, 100] : [100];
        for (const n of stages) {
            const m = GemBook.data(id);
            m.units = n * GemBook.unit / 100;
            m.opened = n === 100;
            chooseCity(owner < 0 ? 0 : owner, false, id);
            showFlightGoals('menu');
            const stage = prepareStage(id);
            await stage.pending;
            await next();
            const d = goalsDialog, one = s => d.querySelector(s);
            const label = id + ' ' + n + '%';
            check(d.open && d.dataset.topic === id && d.classList.contains('showcase'), label + ' — окно');
            const room = one('.figstage.in-studio'), image = one('img.figure');
            check(!shareFigureMask||image.crossOrigin==='anonymous',label+' — запросы картинки и маски должны совпадать');
            check(room === stage.node && room.classList.contains('open') === m.opened, label + ' — стекло');
            check(one('.figure-display').classList.contains('revealed') === m.opened, label + ' — видимость');
            check(+one('.gem-track').getAttribute('aria-valuenow') === n, label + ' — шкала');
            check(one('.goal-shirt') && collectionGear.theme(id), label + ' — редкая вещь');
            check(image.naturalWidth && image.naturalWidth === image.naturalHeight &&
                new URL(image.src).pathname.endsWith('/studio/' + id + '.webp'), label + ' — картинка');
            const light = one('.case-lit'), deck = one('.deckLight');
            check(light.style.getPropertyValue('--silhouette').includes(image.src) &&
                room.querySelectorAll('.case-room > .case-lamp').length === 2, label + ' — свет');
            const b = image.getBoundingClientRect();
            for (const node of [light, deck]) {
                const r = node.getBoundingClientRect();
                check(['left', 'top', 'width', 'height'].every(k => Math.abs(r[k] - b[k]) < .1),
                    label + ' — смещение подсветки или подиума');
            }
            const reflected = one('.deckLight .plinth-reflection');
            check(reflected && reflected.width === image.naturalWidth, label + ' — отражение');
            const {width, height} = reflected;
            check(reflected.getContext('2d').getImageData(0, 0, width, height).data
                .some((value, i) => i % 4 === 3 && value > 32), label + ' — пустой холст');
            close();
            showFlightGoals('menu');
            check(d.open && one('.plinth-reflection') === reflected &&
                d.querySelectorAll('.plinth-reflection').length === 1, label + ' — повторное открытие');
            close();
            states++;
        }
    }
    // Если браузер долго не может декодировать рисунок, доступ к запуску остаётся.
    const ready = prepareStage(selectedTopic());
    const decode = HTMLImageElement.prototype.decode;
    let release;
    const wait = new Promise(resolve => { release = resolve; });
    try {
        HTMLImageElement.prototype.decode = function() {
            const decoded = decode.call(this);
            return this.src.includes('/figures/') ? Promise.all([decoded, wait]) : decoded;
        };
        preparedStage = null;
        const late = prepareStage(ready.id);
        showFlightGoals('menu');
        document.dispatchEvent(new Event('pointerdown'));
        await new Promise(resolve => setTimeout(resolve,560));
        check(!goalsDialog.open,'Отменённое окно открылось само');
        showFlightGoals('menu');
        await new Promise(resolve => setTimeout(resolve,560));
        const button = goalsDialog.querySelector('.flight-launch');
        check(goalsDialog.open && button && !button.disabled &&
            goalsDialog.querySelector('.figstage[aria-busy=true] .case-room') &&
            !goalsDialog.querySelector('.symbol,.revealed') &&
            getComputedStyle(late.node.querySelector('img.figure')).visibility === 'hidden',
            'Пока грузится фигурка, нужны комната и доступная кнопка без подмены значком');
        const rect = button.getBoundingClientRect();
        release();
        await late.pending;
        await next();
        check(goalsDialog.querySelector('.revealed .figstage') === late.node &&
            !goalsDialog.querySelector('[aria-busy],.symbol') &&
            goalsDialog.querySelector('.flight-launch') === button &&
            Math.abs(button.getBoundingClientRect().top-rect.top) < 1,'Загрузка сдвинула запуск');
    } finally {
        release();
        HTMLImageElement.prototype.decode = decode;
        preparedStage=ready;
        close();
    }
    // Проверяем и специальные копии, и резервную миниатюру до декодирования оригинала.
    for(const id of ['all','internet','geo']){
        const m=GemBook.data(id), n=id==='all'?40:100;
        m.units=n*GemBook.unit/100;
        m.opened=n===100;
        let done;
        const hold=new Promise(resolve=>{done=resolve});
        try{
            HTMLImageElement.prototype.decode=function(){
                const decoded=decode.call(this);
                return this.src.includes('/studio/'+id+'.webp')?Promise.all([decoded,hold]):decoded;
            };
            preparedStage=null;
            chooseCity(0,false,id);
            const stage=prepareStage(id);
            check(!stage.preview,id+' — лишний запрос при запуске');
            showFlightGoals('menu');
            await stage.preview;
            await next();
            const one=s=>goalsDialog.querySelector(s), glass=one('.geo-panels');
            const checkImage=folder=>{
                const img=one('img.figure');
                check(goalsDialog.open&&glass&&one('.geo-panels')===glass&&
                    !!one('.revealed')===m.opened&&!one('.symbol,[aria-busy]')&&
                    img?.naturalWidth&&img.src.includes('/'+folder+'/'+id+'.webp')&&
                    one('.case-lit').style.getPropertyValue('--silhouette').includes(img.src)&&
                    one('.plinth-reflection').width===img.naturalWidth,id+' — '+folder);
                return img.getBoundingClientRect();
            };
            const rect=checkImage(showcasePreview[id]?'preview':'thumb');
            done();
            await stage.pending;
            const full=checkImage('studio');
            check(Math.abs(rect.top-full.top)<.5&&rect.width===full.width,id+' — сдвиг фигурки');
        }finally{
            done();
            HTMLImageElement.prototype.decode=decode;
            close();
        }
    }
    check([coinsGet(), PG.xp, PG.pts, attempts].join() === before, 'Просмотр меняет ресурсы');
    return {topics: topics.length, states, reopened: states};
};
