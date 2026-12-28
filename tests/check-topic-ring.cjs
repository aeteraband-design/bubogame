// page.evaluate на одноразовой локальной странице во время обычного полёта.
// Проверяет оформление. Набор знаков, очередь вопросов и полёт не меняет.
module.exports = function checkTopicRing() {
    const panel = document.querySelector('#flightTopic');
    const ring = panel.querySelector('.topic-ring');
    const icon = panel.querySelector('#flightTopicIcon');
    const arc = ring.querySelector('.charge-arc circle');
    const track = panel.querySelector('.diff-bar');
    if (!gameActive || tutorialSession || !ring.getBoundingClientRect().width) throw Error('Нужен полёт с видимой панелью');
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', {willReadFrequently:true});
    const rgba = color => {
        if (!CSS.supports('color', color)) throw Error('Формат цвета '+color);
        ctx.clearRect(0,0,1,1);
        ctx.fillStyle = color;
        ctx.fillRect(0,0,1,1);
        return ctx.getImageData(0,0,1,1).data;
    };
    const close = (a,b) => [0,1,2].every(k=>Math.abs(a[k]-b[k])<=4);
    const shadow = s => rgba(s.replace(/\s+-?[\d.]+px.*$/, ''));
    // Проверяем конечные цвета, не промежуточный кадр перехода.
    const style = document.createElement('style');
    style.textContent = '#bottomHud #flightTopic * {transition:none!important}';
    const current = route.current, selected = route.selected.slice();
    const topics = PairBook.topics();
    let states = 0;
    try {
        document.head.append(style);
        for (let i=0; i<CITIES.length; i++) {
            route.current = i;
            let neutral;
            for (const id of topics) {
                route.selected[i] = id;
                applyCityTopics();
                const topic = qzTheme(id), tone = rgba(flightColor(topic));
                for (const n of [0,50,100,0]) {
                    FlightRing.paint(0,n);
                    const cs = getComputedStyle(icon);
                    const outline = getComputedStyle(track,'::before').backgroundImage;
                    const check = (v,reason) => {if(!v) throw Error([id,i,n,reason].join(' · '))};
                    check(icon.classList.contains(topic.icon),'Значок');
                    check(ring.getAttribute('aria-valuenow')===String(n),'Процент');
                    check(outline!=='none','Обводка шкалы');
                    for (const c of [shadow(cs.textShadow),shadow(getComputedStyle(ring).boxShadow)]) {
                        check(n ? c[3]>0 && close(c,tone) : !c[3], 'Свечение темы');
                    }
                    if (!n) {
                        neutral ??= outline;
                        check(neutral===outline,'Шкала на нуле зависит только от карты');
                    } else {
                        check(neutral!==outline,'Подсветка шкалы');
                        check(close(rgba(getComputedStyle(arc).stroke),n===100?rgba(cs.color):tone),'Цвет дуги');
                    }
                    states++;
                }
            }
        }
        return {maps:CITIES.length,topics:topics.length,states};
    } finally {
        route.current = current;
        selected.forEach((value,i)=>route.selected[i]=value);
        applyCityTopics();
        FlightRing.paint();
        style.remove();
    }
};
