// Внешность хранится вместе с профилем. В полёте используем готовую палитру без чтения хранилища.
const LOOKS = {
    plumage: [
        { id:'classic', name:'Классика', ink:'#1D0542', spot:'#481387', colors:['#9248FB','#6A20D4','#30066B','#9A46FF'] },
        { id:'lagoon', name:'Лагуна', ink:'#03243E', spot:'#065973', price:450, level:3, colors:['#71FFED','#03A9BB','#09336A','#2BFFF3'] },
        { id:'berry', name:'Малина', ink:'#390E32', spot:'#8D1C53', price:850, level:6, colors:['#FF94CA','#E42A82','#670D56','#FF92D6'] },
        { id:'dawn', name:'Заря', ink:'#47142C', spot:'#983930', goal:'wins', count:1, reward:'Победи в городе', colors:['#FFF48C','#FF8A1C','#AE2250','#FFE672'] }
    ],
    hat: [
        { id:'bare', name:'Без всего' },
        { id:'cap', name:'Зефир', price:350, level:2 },
        { id:'dj', name:'Диджей', price:1200, level:7 },
        { id:'crown', name:'Корона', annual:true }
    ],
    trail: [
        { id:'dust', name:'Искры', colors:['#A855F7','#C084FC','#E9D5FF','#782CE9'] },
        { id:'mint', name:'Мята', price:250, level:2, colors:['#36FFCE','#1DE6FF','#E4FDFF','#17B7BC'] },
        { id:'rose', name:'Сакура', goal:'qzOk', count:50, reward:'Верные ответы в «Вопросах дня»', colors:['#F95AB9','#FF94C5','#FFF4FB','#E554FF'] },
        { id:'comet', name:'Комета', price:1500, level:10, colors:['#FFFFB2','#FFC442','#FFF7DC','#FF8B25'] }
    ]
};
function savedLook(p) {
    const look = {};
    for (const [slot, items] of Object.entries(LOOKS))
        look[slot] = items.find(it => it.id === p?.look?.[slot] && ownsLook(p,it)) || items[0];
    return look;
}
let owlLook = savedLook(null);
const featherGradients = new Map();
function owlFeathers() {
    const {id,colors:[light,mid,dark,shine]} = owlLook.plumage;
    if (!featherGradients.has(id)) {
        const gradients = {};
        if (id !== 'classic') {
            const stops = [[0,light],[.5,mid],[1,dark]];
            gradients.body = mkGrad('r',[-3,-10,2,-3,-10,28],stops);
            gradients.tail = mkGrad('l',[-8,7,-17,13],stops);
            gradients.wing = mkGrad('l',[6,-4,-22,4],[[0,mid],[1,dark]]);
            gradients.innerWing = mkGrad('l',[3,-2,-10,2],[[0,shine],[.6,mid],[1,dark]]);
        }
        featherGradients.set(id,gradients);
    }
    return featherGradients.get(id);
}

// Рисуем в координатах головы, чтобы украшения повторяли наклон совы.
function drawOwlHat(g, id) {
    if (id === 'bare') return;
    g.save();
    g.lineJoin = g.lineCap = 'round';
    const ink = owlLook.plumage.ink;
    function path(d,fill,stroke=ink,width=.85) {
        const p = new Path2D(d);
        if (fill) {g.fillStyle=fill;g.fill(p);}
        if (stroke) {g.strokeStyle=stroke;g.lineWidth=width;g.stroke(p);}
    }
    function dot(x,y,r,fill,stroke=ink) {
        g.beginPath(); g.arc(x,y,r,0,Math.PI*2); g.fillStyle=fill;g.fill();
        if (stroke) {g.strokeStyle=stroke;g.lineWidth=.65;g.stroke();}
    }
    function shade(top,bottom,y=-21,h=12) {
        const grad=g.createLinearGradient(0,y,0,y+h);
        grad.addColorStop(0,top);grad.addColorStop(1,bottom);return grad;
    }
    if (id === 'dj') {
        g.translate(-1,0);
        const band = 'M-6 -5 V-12.15';
        path(band,null,ink,3.55);
        path(band,null,'#20C8FF',2.05);
        path('M-6.5 -9 V-12',null,'#B9FFFF',.58);
        dot(-6,-3.7,5.1,'#291059');
        dot(-6,-3.7,4.1,shade('#22FFFF','#5E58FF',-8,8),null);
        dot(-6,-3.7,3,'#211055',null);
        path('M-7.5 -4.4v1.5 M-6 -5.4v3.4 M-4.5 -4.6v1.9',null,'#56FFFF',.82);
    } else if (id === 'cap') {
        g.rotate(-.16);
        g.translate(0,-10); g.scale(.87,.86); g.translate(0,10);
        path('M-9 -10 Q-10 -22 -1 -21 Q6 -20 7 -11Z',shade('#FF96D8','#C01A70'));
        for(let i=-6;i<=4;i+=2.5) path('M'+i+' -12 q0 -4 '+(-i*.5)+' -6',null,'#FFB8DB',.65);
        dot(-2,-22,2.95,'#FFF1EF');
        dot(-2.6,-22.7,1.4,'#FFFFFF',null);
        path('M-10 -12 Q-2 -15 7 -13 Q9 -13 8 -9.8 Q0 -11 -10 -8 Q-12 -9 -10 -12',shade('#FFF9F3','#FC96C3',-14,6));
        path('M-5 -13l3 -.5 .5 3.6 -3 .4Z','#FF4983',ink,.45);
    } else if (id === 'crown') {
        g.rotate(-.18);
        g.translate(0,-11); g.scale(.85,.85); g.translate(0,11);
        path('M-8 -19 L-3.5 -16 L0 -22 L3.6 -16 L8 -19 L6 -11 Q0 -13 -6 -10Z',shade('#FFF37A','#FF8C00'));
        path('M-6 -13 Q0 -15 6 -13 L6 -10 Q1 -12 -6 -10Z',shade('#FFFFC8','#FFAA0F',-14,4));
        for(const [x,y] of [[-8,-19],[0,-22],[8,-19]]) dot(x,y,1.2,'#FFEF70');
        path('M0 -17L2 -14L0 -11.8L-2 -14Z','#FE408A',ink,.55);
        dot(-.35,-14.6,.6,'#FFF',null);
    }
    g.restore();
}

const LOOK_TABS = {plumage:'Оперение',hat:'Аксессуары',trail:'След'};
let fitting, fitSlot, fitConfirm, fitFrame;
function resetFitting() {
    cancelAnimationFrame(fitFrame);
    fitSlot = 'plumage';
    fitConfirm = '';
    fitting = {...owlLook};
}
function ownsLook(p,it) { return !(it.price || it.goal || it.annual) || !!p?.ownedLooks?.includes(it.id); }
function lookLock(it) {
    if (it.annual) return 'Корона за годовую подписку · Пока только примерка';
    if (it.goal && PS[it.goal] < it.count) return it.reward + ' · ' + PS[it.goal] + ' из ' + it.count;
    if (it.level > PG.lvl) return it.name + ' откроется на ' + it.level + '-м уровне совы';
    return '';
}
function fitTotal(p) {
    const buy = Object.values(fitting).filter(it => !ownsLook(p,it));
    const total = buy.reduce((sum,it) => sum + (it.price || 0), 0);
    const current = fitting[fitSlot];
    const lock = (buy.includes(current) && lookLock(current)) || buy.map(lookLock).find(Boolean);
    const saved = savedLook(p);
    const dirty = Object.keys(fitting).some(slot => fitting[slot] !== saved[slot]);
    return {buy,total,lock,dirty};
}
function fitAction(value) {
    const p = pfGet();
    let message = '';
    if (value === 'undo') fitting = {...owlLook};
    else if (value in LOOK_TABS) fitSlot = value;
    else if (value === 'save') {
        const {buy,total,lock,dirty} = fitTotal(p);
        const balance = coinsGet();
        if (!p || !dirty || lock || balance < total) return;
        const key = buy.map(it => it.id).join(',');
        if (total && fitConfirm !== key) {
            fitConfirm = key;
            shopRender();
            return;
        }
        p.ownedLooks = [...(p.ownedLooks || []), ...buy.map(it => it.id)];
        p.look = Object.fromEntries(Object.entries(fitting).map(([k,it]) => [k,it.id]));
        try {
            if (total) BuboStorage.setItem(COINS_KEY,String(balance - total));
            BuboStorage.setItem(PF_KEY, JSON.stringify(p));
            message = 'Облик сохранён';
        } catch (e) {
            if (total) coinsSet(balance);
            message = 'Не удалось сохранить облик';
        }
        pfPlateSync();
        shopSyncBtn();
        fitting = {...owlLook};
    } else {
        const item = LOOKS[fitSlot].find(it => it.id === value);
        if (!item) return;
        fitting[fitSlot] = item;
    }
    fitConfirm = '';
    shopRender();
    if (message) document.getElementById('fitNote').textContent = message;
}

function renderFitting(g) {
    const p = pfGet(), {buy,total,lock,dirty} = fitTotal(p);
    const coin = '<i class="fa-solid fa-coins"></i>';
    const missing = total - coinsGet();
    const action = lock ? '<i class="fa-solid fa-lock"></i> Закрыто'
        : !dirty ? '<i class="fa-solid fa-check"></i> Надето'
        : missing > 0 ? 'Не хватает ' + coin + ' ' + missing
        : total ? (fitConfirm ? 'Подтвердить' : 'Купить и надеть') + ' ' + coin + ' ' + pfFmt(total)
        : buy.length ? 'Получить и надеть' : 'Надеть';
    const note = lock || (fitConfirm ? 'Покупка навсегда · ' + buy.map(it=>it.name).join(' + ')
        : buy.some(it=>it.goal) ? 'Награда за достижение · ' + buy.filter(it=>it.goal).map(it=>it.name).join(' + ')
        : 'Примеряй любые вещи. Они не влияют на полёт.');
    const tabs = Object.entries(LOOK_TABS).map(([k,name]) =>
        `<button data-fit="${k}" aria-pressed="${fitSlot===k}">${name}</button>`).join('');
    const cards = LOOKS[fitSlot].map(it => {
        const owned = ownsLook(p,it);
        const status = owned ? (it === owlLook[fitSlot] ? 'Надето' : 'Моё')
            : it.annual ? 'За год' : it.goal ? 'Награда' : coin + ' ' + pfFmt(it.price);
        return `<button class="fit-item" data-fit="${it.id}" aria-pressed="${it===fitting[fitSlot]}">
            ${!owned && lookLock(it) ? '<i class="fa-solid fa-lock"></i>' : ''}<canvas width="112" height="112"></canvas>
            <b>${it.name}</b><span>${status}</span></button>`;
    }).join('');
    g.innerHTML = `<div class="fit-stage" style="--glow:${fitting.plumage.colors[0]}55"><canvas width="640" height="312" aria-label="Примерка"></canvas>
        <span>${Object.keys(fitting).filter(k=>k==='plumage'||fitting[k]!==LOOKS[k][0]).map(k=>fitting[k].name).join(' · ')}</span></div>
        <div class="fit-tabs">${tabs}</div><div class="fit-list">${cards}</div>
        <div id="fitNote" role="status">${note}</div>
        <div class="fit-acts"><button data-fit="undo" aria-label="Снять примеренные вещи" ${dirty?'':'disabled'}><i class="fa-solid fa-rotate-left"></i></button>
        <button data-fit="save" ${!p || lock || !dirty || missing>0 ? 'disabled':''}>${action}</button></div>`;
    g.querySelectorAll('.fit-item canvas').forEach((c,i) => {
        const it = LOOKS[fitSlot][i], ctx = c.getContext('2d');
        if (fitSlot === 'trail') drawTrailSample(ctx,it,104,53,95,0);
        else paintFitting(ctx,{...fitting,[fitSlot]:it},56,61,131,0);
    });
    const stage = g.querySelector('.fit-stage canvas'), ctx = stage.getContext('2d');
    cancelAnimationFrame(fitFrame);
    let last = -Infinity;
    function frame(t) {
        if (!stage.isConnected || shRoot.classList.contains('hidden')) return;
        if (t-last > 45) {
            last=t;
            ctx.clearRect(0,0,640,312);
            const y = 137 + Math.sin(t*.003)*5;
            drawTrailSample(ctx,fitting.trail,236,y+15,210,t);
            paintFitting(ctx,fitting,320,y,330,t);
        }
        fitFrame = requestAnimationFrame(frame);
    }
    fitFrame = requestAnimationFrame(frame);
}
function paintFitting(g,look,x,y,size,t) {
    const previous = owlLook;
    try {
        owlLook = look;
        window.__owlPortrait(g,1,x,y,size,'normal',.5+.45*Math.sin(t*.005),false,t,0,0);
    } finally { owlLook = previous; }
}
function drawTrailSample(g,it,x,y,length,t) {
    g.save();
    for(let i=0;i<17;i++) {
        const d=(i/17+t/1600)%1;
        g.fillStyle=it.colors[i%4];
        g.globalAlpha=1-.78*d;
        g.beginPath();
        g.arc(x-d*length,y+Math.sin(i*12.23)*length*.16*(1.15-d/2), (1-d*.65)*(i%3?5:9),0,Math.PI*2);
        g.fill();
    }
    g.restore();
}
