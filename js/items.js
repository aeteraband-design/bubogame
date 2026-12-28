// ===== Лёгкая «живость» иконок: изредка иконка слегка покачивается (вместе со своими эффектами), плавно и аккуратно =====
// Возвращает прогресс короткого движения 0..1 или -1, если сейчас пауза (движение бывает не в каждом цикле)
function tiEvent(t, ph, period, dur, chance) {
    const x = t / period + ph * 3.7, idx = Math.floor(x), f = (x - idx) * period;
    if (f > dur) return -1;
    const h = Math.sin((idx + 1) * 12.9898 + ph * 78.233) * 43758.5453, r = h - Math.floor(h);
    return r > chance ? -1 : f / dur;
}
function tiInOut(u) { return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }
// sway — качнётся из стороны в сторону (по умолчанию у всех); tiltlift — чуть приподнимется и наклонится; lift — мягко «вздохнёт»; turn — плавно повернётся и остановится
const GENTLE_MODE = { heart: 'lift', apple: 'tiltlift', burger: 'tiltlift', hotdog: 'tiltlift', pizza: 'tiltlift' };
function tiApplyGentle(c, item) {
    const mode = GENTLE_MODE[item.type] || 'sway';
    const ph = item.floatOffset || 0;
    const period = (mode === 'turn' ? 7 : 4.8) + ((ph * 10) % 2), dur = mode === 'turn' ? 1.3 : 1.7, chance = mode === 'turn' ? 0.6 : 0.7;
    const u = tiEvent(frame / 60, ph, period, dur, chance);
    if (u < 0) return;
    const s = Math.sin(Math.PI * u);                 // плавное нарастание и затухание
    const wv = Math.sin(u * Math.PI * 4);                  // два полных качка: вправо — влево — вправо — влево, поровну в обе стороны
    if (mode === 'sway') { c.translate(wv * 1.1 * s, 0); c.rotate(wv * 0.17 * s); }
    else if (mode === 'tiltlift') { c.translate(wv * 0.8 * s, -2.4 * s); c.rotate(wv * 0.13 * s); }
    else if (mode === 'lift') {
        // Два мягких удара. Рисунок дышит вокруг центра жетона, обод остаётся на месте.
        const beat = Math.sin(Math.PI * Math.min(1, u * 2)) ** 4;
        const echo = Math.sin(Math.PI * Math.max(0, u * 2 - 1)) ** 4;
        const k = 1 + .084 * beat + .051 * echo;
        c.scale(k, k);
    }
    else if (mode === 'turn') c.rotate(tiInOut(u) * Math.PI * 2);
}

// Мягкий ореол вокруг жетона — заготовленная картинка (не зависит от теней, поэтому виден и на «низкой» графике)
const __tokenHalo = {};
function tokenHalo(col) {
    if (__tokenHalo[col]) return __tokenHalo[col];
    const S = 64, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
    g.fillStyle = col; g.fillRect(0, 0, S, S);
    g.globalCompositeOperation = 'destination-in';
    const m = g.createRadialGradient(S / 2, S / 2, S * 0.22, S / 2, S / 2, S / 2);
    m.addColorStop(0, 'rgba(0,0,0,0.55)'); m.addColorStop(0.45, 'rgba(0,0,0,0.22)'); m.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = m; g.fillRect(0, 0, S, S);
    return (__tokenHalo[col] = c);
}
// Общий жетон до подбора. Время в секундах, размер в координатах полёта.
const findShirtPath = new Path2D('M-5 -13 Q0 -8 5 -13 L10 -11 Q11 -11 12 -10 L17 -5 Q18 -4 17 -3 L13 1 Q12 2 11 1 L9.5 0 L10 12 Q10 13.5 8 13.5 H-8 Q-10 13.5 -10 12 L-9.5 0 L-11 1 Q-12 2 -13 1 L-17 -3 Q-18 -4 -17 -5 L-12 -10 Q-11 -11 -10 -11Z');
const findGlint = new Path2D('M0 -1Q.1 -.1 1 0Q.1 .1 0 1Q-.1 .1 -1 0Q-.1 -.1 0 -1');
const findSeams = [
    ['M-5.8 -12.4C-4 -6.5 4 -6.5 5.8 -12.4','#8d317a',1.8],
    ['M-6.5 -12Q0 -3 6.5 -12','#fff6cd',1.1],
    ['M-15.8 -5.8l5.5 5.2M15.8 -5.8l-5.5 5.2M-9 10.9H9','#643a9ca8',1.4],
    ['M-16 -5l4.6 4.5M16 -5l-4.6 4.5M-9 11.8H9','#fff6cf',1],
    ['M-9.1 .4l1.5 -3M9.1 .4l-1.5 -3','#733b955e',1.2]
].map(([d,color,width])=>[new Path2D(d),color,width]);
const flightCrystal=new Image();
flightCrystal.src='assets/flight-crystal.svg';
const crystalGlint=new Path2D('M0 -1Q.1 -.1 1 0Q.1 .1 0 1Q-.1 .1 -1 0Q-.1 -.1 0 -1');
function drawDrinkBubbles(ctx,ph,centerX,topY){
    const n=gfxQuality==='low'?3:6;
    ctx.save();ctx.shadowBlur=0;
    for (let i = 0; i < n; i++) {
        const u = (frame * 0.019 + i / n + ph * 0.37) % 1;
        const bx = centerX - 3 + ((i * 2.5 + ph * 2) % 6) + Math.sin(u * 7 + i * 1.7) * 0.9;
        const by = topY - u * 24;                       // пузырьки выходят прямо с верхней кромки (у пива — с пены)
        const br = (0.7 + (i % 3) * 0.36) * (0.85 + 0.3 * u);
        const al = Math.min(1, u / 0.1) * Math.pow(1 - u, 1.15) * 0.8;
        ctx.globalAlpha = al;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)'; ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.beginPath(); ctx.arc(bx - br * 0.35, by - br * 0.35, br * 0.22, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
}
// Координаты граней из flight-crystal.svg. Меняется только свет внутри оправы.
const crystalOutline=new Path2D('M3 20 16 4H48L61 20 32 54Z');
const crystalFacets=[
    ['M3 20 16 4 19 20Z','#a397ff'],
    ['M3 20H19L32 54Z','#d4afff'],
    ['M19 20H32V54Z','#ffffff'],
    ['M32 20H45L32 54Z','#bca0ff'],
    ['M45 20H61L32 54Z','#82eaff'],
    ['M45 20 48 4 61 20Z','#fff'],
    ['M19 20 32 4 45 20Z','#debaff']
].map(([d,color])=>[new Path2D(d),color]);

function drawFlightCrystal(g,t=0,preview=false,hit=null,wave=null) {
    const phase=t*Math.PI*.8, pulse=.5+.5*Math.sin(phase);
    const u=18*Math.cos(phase),v=18*Math.sin(phase);
    const ring=g.createLinearGradient(-u,-v,u,v);
    ['#fff','#85faff','#3282ff','#756aff','#e9ffff'].forEach((col,i)=>ring.addColorStop(i/4,col));
    if(hit&&wave!==null)pressedRim(g,28,'#73E4FF',hit,wave,gfxQuality==='low'?0:13,{line:ring,width:1.65});
    else{
        g.beginPath();g.arc(0,0,28,0,2*Math.PI);
        g.shadowColor='#2286ff';g.shadowBlur=8+10*pulse;
        if(preview){g.fillStyle='#102858b8';g.fill()}
        g.strokeStyle=ring;g.lineWidth=1.65;g.stroke();g.shadowBlur=0;
        g.beginPath();g.arc(0,0,25.8,phase+3.55,phase+4.7);g.strokeStyle='#e3ffffa6';g.lineWidth=.85;g.stroke();
    }
    g.save();
    g.translate(0,1.9*Math.sin(phase));
    g.shadowColor='#12adff';g.shadowBlur=9+10*pulse;
    if(flightCrystal.naturalWidth) g.drawImage(flightCrystal,-16,-13.7,32,29);
    else { g.fillStyle="#66DDFF";g.fill(new Path2D("M-18 -6L-10 -15H10L18 -6L0 16Z")); }
    if(t){
        g.shadowBlur=0;
        g.translate(-16,-13.7);g.scale(.5,.5);
        const alpha=g.globalAlpha;
        crystalFacets.forEach(([facet,color],i)=>{
            g.globalAlpha=alpha*.78*(.5+.5*Math.sin(phase-i*.74))**2;
            g.fillStyle=color;g.fill(facet);
        });
        const sweep=(t%2.5)/.6;
        if(sweep<1){
            g.clip(crystalOutline);
            const x=sweep*114-16, shine=g.createLinearGradient(x-12,0,x+12,12);
            shine.addColorStop(0,'#ffffff00');shine.addColorStop(.5,'#fffffff2');shine.addColorStop(1,'#ffffff00');
            g.globalAlpha=alpha;g.fillStyle=shine;g.fillRect(0,0,64,58);
        }
    }
    g.restore();g.shadowBlur=0;
    let delay=0;
    for(const [x,y,r] of [[20,-20,5.5],[-24,14,4],[25,12,3.5]]){
        const light=t ? (.5+.5*Math.cos(phase-delay))**2 : .8;
        delay+=Math.PI*2/3;
        const size=r*(.25+light);
        g.save();g.translate(x,y);g.globalAlpha*=Math.min(1,light*2);g.scale(size,size);
        g.fillStyle='#fff';g.fill(crystalGlint);g.restore();
    }
}

function drawWardrobeFind(g,x,y,t=0,hit=null,wave=null) {
    g.save();
    g.translate(x,y);
    const rim=g.createLinearGradient(-18,-18,18,18);
    ['#ffeb8c','#ff88ed','#b080ff','#74eeff','#ffefaa'].forEach((col,i)=>rim.addColorStop(i/4,col));
    if(hit&&wave!==null)pressedRim(g,25,'#F193F3',hit,wave,gfxQuality==='low'?0:15,
        {fill:'#271339',line:rim,width:2.7,inner:'#ffefff55'});
    else{
        if(gfxQuality!=='low'){g.shadowColor='#dd62ff';g.shadowBlur=15;}
        g.beginPath();g.arc(0,0,25,0,Math.PI*2);
        g.fillStyle='#271339';g.fill();
        g.strokeStyle=rim;g.lineWidth=2.7;g.stroke();g.shadowBlur=0;
        g.beginPath();g.arc(0,0,21.8,0,Math.PI*2);
        g.strokeStyle='#ffefff55';g.lineWidth=.8;g.stroke();
    }
    g.lineJoin='round';g.lineCap='round';
    const dye=g.createLinearGradient(-12,-13,11,14);
    ['#ffdd9c','#ff92e2','#be94ff','#88caff','#79fffa'].forEach((col,i)=>dye.addColorStop(i/4,col));
    g.strokeStyle='#14092c';g.lineWidth=3.6;g.stroke(findShirtPath);
    g.fillStyle=dye;g.fill(findShirtPath);
    g.lineWidth=1.1;g.strokeStyle='#fff4f8';g.stroke(findShirtPath);
    for(const [path,color,width] of findSeams){
        g.strokeStyle=color;g.lineWidth=width;g.stroke(path);
    }
    g.save();g.clip(findShirtPath);g.translate(40*Math.sin(t),0);g.rotate(.43);
    g.fillStyle='#ffffff66';g.fillRect(-3,-25,6,50);g.restore();
    g.fillStyle='#31104d';g.font='900 17px Onest';
    g.textAlign='center';g.textBaseline='middle';g.fillText('?',0,1.8);
    for(const [dx,dy,r] of [[17,-17,5.6],[-23,9,4],[25,-7,2.4]]){
        const scale=r*(1+.16*Math.cos(t*3+dx));
        g.save();g.translate(dx,dy);g.scale(scale,scale);
        g.fillStyle='#fffad4';g.fill(findGlint);g.restore();
    }
    g.restore();
}

// Цвет и направление зависят только от движения. Новых бросков FlightDice нет.
const secretReduceMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const secretColors=['#FF855E','#FF9659','#FFAB59','#FFC559','#FFDA59','#FFEF59','#E8FA59','#CAF963','#A7F966','#86F96D','#6CFA7D','#60FA97','#53FAB1','#4DFCC8'];
function secretPhase(item){
    return secretReduceMotion?.matches ? 0 : Math.round(Math.min(1,(item.cubeLight||0)/22)*(secretColors.length-1));
}
// Заготовки с поворотами кратны четверти оборота. Лимит не зависит от числа полётов.
const secretFrames=new Map();
function drawSecretCube(c,item,scale,low){
    const ph=item.floatOffset||0, variant=Math.floor(ph*3/Math.PI)%6;
    const steps=48, tick=secretReduceMotion?.matches?0:Math.floor((item.cubeTime??frame)*steps/78)%steps;
    const phase=secretPhase(item), key=variant*steps+tick;
    let faces=secretFrames.get(key);
    if(!faces){
        const t=tick/steps, dir=variant%2?-1:1;
        const turn=x=>dir*Math.PI/4*(1-Math.cos(Math.PI*Math.min(1,Math.max(0,x))));
        const angle=dir*t*Math.PI/2;
        faces=[];
        function block(a,y0,y1,top){
            const u=Math.cos(a+Math.PI/4)*6.32,v=Math.sin(a+Math.PI/4)*6.32;
            const P=(x,y,z)=>[x*u-z*v,(x*v+z*u)*.55+y*5.28];
            function side(p,q,r,rows,light){
                const m=new DOMMatrix([(q[0]-p[0])/3,(q[1]-p[1])/3,(r[0]-p[0])/rows,(r[1]-p[1])/rows,...p]);
                const tiles=new Path2D(), out=new Path2D();
                if(light){
                    for(let i=0;i<3;i++)for(let j=0;j<rows;j++)tiles.roundRect(i+.08,j+.08,.84,.84,.14);
                }else tiles.rect(0,0,3,rows);
                out.addPath(tiles,m);
                faces.push({path:out,light:Math.round(light)});
            }
            side(P(-1.5,y0,-1.5),P(1.5,y0,-1.5),P(-1.5,y0,1.5),3,top?82:0);
            const corners=[[-1.5,-1.5],[1.5,-1.5],[1.5,1.5],[-1.5,1.5]];
            for(let i=0;i<4;i++){
                const [x,z]=corners[i],[X,Z]=corners[(i+1)%4];
                const p=P(x,y0,z),q=P(X,y0,Z);
                if(q[0]<p[0]-.05)side(p,q,P(x,y1,z),y1-y0,61+(p[1]-q[1])*1.15);
            }
        }
        if(variant<2)block(angle,-1.5,1.5,true);
        else {
            const base=variant<4?0:angle;
            block(base-turn((t-.46)/.37),.5,1.5,false);
            block(base,-.5,.5,false);
            block(base+turn(t/.37),-1.5,-.5,true);
        }
        secretFrames.set(key,faces);
    }
    const sprite=tokSprite('cube|'+key+'|'+phase+'|'+scale+'|'+low,scale,22,22,g=>{
        g.rotate(-.16);
        if(!low){
            const halo=g.createRadialGradient(0,0,4,0,0,22);
            halo.addColorStop(0,secretColors[phase]+'94');
            halo.addColorStop(.64,secretColors[phase]+'44');
            halo.addColorStop(1,secretColors[phase]+'00');
            g.fillStyle=halo;g.fillRect(-22,-22,44,44);
        }
        for(const {path,light} of faces){
            g.fillStyle=light?'hsl('+(12+phase*11.3)+',100%,'+light+'%)':'#211535';
            g.fill(path);
        }
    });
    c.save();c.shadowBlur=0;
    c.drawImage(sprite.c,sprite.x,sprite.y+.45,sprite.w,sprite.h);
    c.restore();
}

// ===== Заготовленные картинки (спрайты) для жетонов =====
// Тень (shadowBlur) — самая тяжёлая операция на телефоне. Неподвижные части жетона (тёмный круг с кольцом и светом, иконка со свечением)
// рисуются один раз в отдельный маленький холст в разрешении экрана и дальше просто копируются — вид тот же, а нагрузки в разы меньше.
const __tokSpr = new Map();
// Разрешение заготовки: пикселей экрана на единицу мира. Берём базовый масштаб игры (без плавного приближения камеры при ускорении/замедлении),
// иначе во время наезда камеры заготовки пересоздавались бы на каждом шаге. Если холст рисуется совсем в другом масштабе (предпросмотр в админке) — берём его.
function tokDevScale(c, div, mul) {
    const base = viewScale * renderScale * WORLD_K * (mul || 1);
    let s = base;
    if (c.getTransform) { const m = c.getTransform(), t = Math.hypot(m.a, m.b) / (div || 1); if (t > base * 1.3 || t < base / 1.3) s = t; }
    return Math.max(0.5, Math.round(s * __tokHoldK * 10) / 10);
}
function tokSprite(key, R, hw, hh, paint) {
    let s = __tokSpr.get(key);
    if (s) return s;
    if (__tokSpr.size >= 400) __tokSpr.delete(__tokSpr.keys().next().value);
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(hw * 2 * R)); c.height = Math.max(1, Math.ceil(hh * 2 * R));
    const g = c.getContext('2d');
    g.setTransform(R, 0, 0, R, c.width / 2, c.height / 2);
    paint(g);
    s = { c, x: -c.width / 2 / R, y: -c.height / 2 / R, w: c.width / R, h: c.height / R };
    __tokSpr.set(key, s);
    return s;
}
const __faReady = { ok: false };
function tokFontsReady() {
    if (__faReady.ok) return true;
    try { if (document.fonts && document.fonts.check('900 23px "Font Awesome 6 Free"')) __faReady.ok = true; } catch (e) {}
    return __faReady.ok;
}

// Оптический центр каждой иконки (в основном по её габаритам, с небольшой поправкой на «центр тяжести»): иконку сдвигаем на эту величину назад, чтобы она визуально стояла ровно в центре круга
const SHZ_TOKEN = { name: 'ШАЗАМ', color: '#FF7A00', iconCode: '\ue0b7', faClass: 'fa-bolt-lightning' };
const TUTORIAL_FINISH_TOKEN = { color: CATEGORIES.question.color, iconCode: '\uf11e' };
const TOKEN_OPTICAL = { crystal: [0, 0.3], water: [0, 0.6], music: [0.49, 0.03], logic: [-0.02, 0.16], kino: [-0.01, 0.07], series: [-0.07, 0.46], cartoons: [-0.08, 0.35], fun: [0.13, 0.92], secret: [-0.06, 0.38], shield: [-0.39, -0.2], stamina: [0.46, -0.31], drink: [-0.19, -0.36], mocktail: [0.25, -0.02], icecream: [-0.06, -0.47], heart: [-0.06, -0.15], apple: [0, 1.15], pizza: [-1.25, 1.22], burger: [-0.06, 0.22], hotdog: [-0.07, 0.07], speedup: [-0.06, 0.07], slowmo: [-0.06, 0.19], question: [-0.02, 0.14] };

// У жетона, таймера, подсказок и правил одна система координат 16 × 15.
// У знака ∞ свой контур, поэтому его положение не зависит от шрифта телефона.
const featherLoop = 'M11.22 12C10.55 11.08 10.2 10.37 9.35 10.37C7.45 10.37 7.45 13.63 9.35 13.63C10.75 13.63 11.68 10.37 13.08 10.37C14.98 10.37 14.98 13.63 13.08 13.63C12.23 13.63 11.88 12.92 11.22 12Z';
const featherLoopPath = new Path2D(featherLoop);
function infiniteFeatherIcon(w = 15) {
    return `<svg class="magic-feather" aria-hidden="true" width="${w}" height="${w*15/16}" viewBox="0 0 16 15" style="flex:none;display:block">
        <text x="0" y="10.9" style="font:900 11px 'Font Awesome 6 Free';fill:${CATEGORIES.infinite.color}">${CATEGORIES.stamina.iconCode}</text>
        <path d="${featherLoop}" fill="none" stroke="#fff" stroke-width="1.1"/></svg>`;
}
function drawInfiniteFeather(g, color, glow) {
    g.scale(1.62, 1.62);
    g.translate(-7.25, -7.25);
    if (glow) { g.shadowBlur = 7; g.shadowColor = color; }
    g.fillStyle = color;
    g.font = '900 11px "Font Awesome 6 Free"';
    g.textBaseline = 'alphabetic';
    g.textAlign = 'left';
    g.fillText(CATEGORIES.stamina.iconCode, 0, 10.9);
    g.shadowBlur = 0;
    g.strokeStyle = '#fff';
    g.lineWidth = 1.1;
    g.stroke(featherLoopPath);
}

// Оптические поправки к центру видимого контура, в координатах жетона.
// У широких рисунков и узкого анха выравниваем также зрительный размер.
const TOPIC_GLYPHS = {
    'fa-puzzle-piece':[.42,-.42], 'fa-car':[0,-.12], 'fa-ankh':[0,.44,1.14],
    'fa-shapes':[-.15,-.8], 'fa-music':[-.54,0], 'fa-clapperboard':[0,-.39,.96],
    'fa-paw':[0,-.28], 'fa-gamepad':[0,0,.92], 'fa-face-laugh-squint':[0,.17],
    'fa-hat-wizard':[-.18,-.8,1.04], 'fa-book-open':[0,0,.9], 'fa-landmark':[0,-.34],
    'fa-earth-europe':[.36,0], 'fa-flask':[0,-.7], 'fa-rocket':[-.35,.35],
    'fa-hippo':[.18,.12,.92], 'fa-burger':[0,-.14,1.08], 'fa-palette':[.23,.2]
};
function paintTopicGlyph(g,cat) {
    // Границы считаем при подготовке спрайта. Базовая линия шрифта в WebKit
    // и Chrome различается даже при одинаковом размере рисунка.
    const [dx=0,dy=0,k=1]=TOPIC_GLYPHS[cat.faClass]||[];
    g.save();
    // На крупной сетке округление метрик до пикселя не сдвигает узкие рисунки.
    g.font='900 64px "Font Awesome 6 Free"';
    g.textAlign='left';
    g.textBaseline='alphabetic';
    const m=g.measureText(cat.iconCode), scale=k*23/64;
    g.translate(dx,dy);
    g.scale(scale,scale);
    g.fillText(cat.iconCode,(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,
        (m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);
    g.restore();
}

const TOKEN_THEMATIC = new Set(['music', 'logic', 'kino', 'series', 'secret', 'question']);
function drawToken(item) {
    if(item.frost)return NorthFrost.draw(ctx,item,paintToken);
    const fall=item.pipeFall,hit=!item.collected&&item.dent;
    // Внешний обод и свечение достигают трубы раньше физического радиуса.
    const pipe=fall?.p||(!item.collected&&item.fireHit&&pipes.find(p=>pipePickups.fitsMouth(item,p)));
    if(!pipe&&!hit)return paintToken(ctx,item);
    ctx.save();
    if(pipe){
        // Та же кромка, что в drawPipe, с учётом сжатия и толщины обводки.
        const inset=pipeDrawInset()+CITY_CAP.stroke/2;
        const top=pipe.top+inset,bottom=height-pipe.bottom-inset;
        ctx.beginPath();ctx.rect(item.x-96,top,192,bottom-top);ctx.clip();
    }
    if(hit)drawPressedToken(ctx,item,hit);
    else paintToken(ctx,item);
    if(fall?.kind==='fire'&&fall.edge!=null){
        const {dir,edge}=fall;
        const t=9*(1+dir*(item.y-edge)/item.radius);
        tokenStars(ctx,item,{kind:'fall',t,px:item.x,py:edge-dir*6,angle:-dir*Math.PI/2});
    }
    ctx.restore();
}
// 64 точки, как у щита. Сначала сжатие в месте удара, затем короткое
// распрямление и затухающая волна. Сама пиктограмма остаётся вертикальной.
const tokenContour=new Float32Array(128);
const hitStar=new Path2D('M0 -1C.13 -.23 .18 -.16 .86 0C.18 .13 .13 .23 0 1C-.13 .23 -.18 .13 -.86 0C-.18 -.16 -.13 -.23 0 -1Z');
function tokenAccent(it){
    if(it.type.startsWith('relic'))return '#73E4FF';
    if(it.type==='wardrobeFind')return '#F193F3';
    if(it.type==='secret')return secretColors[secretPhase(it)];
    if(it.type==='speedup'&&(it.__forceShz||it.__shzLatch))return SHZ_TOKEN.color;
    return routeFood.get(it.type)?.color||CATEGORIES.question.color;
}
// Звёзды выходят из точки удара, а не из уже отлетевшего диска.
// Все фазы зависят от времени события, перерисовка и пауза ничего не перезапускают.
function tokenStars(g,it,h){
    const t=h.t;
    if(t>=18||goalMotion.matches||!Number.isFinite(h.px+h.py))return;
    const c=tokenAccent(it),wall=h.kind==='rim',n=gfxQuality==='low'?3:5;
    g.save();g.translate(h.px,h.py);
    g.shadowColor=c;g.shadowBlur=n===3?0:6;
    for(let i=0;i<n;i++){
        const side=i%2===0?1:-1,k=[1.36,1.5,.11,.73,.77][i];
        const f=t-[0,1.25,2.1,0,2.8][i],u=f/[17,14,13.4,16.9,11.9][i];
        if(u<=0||u>=1)continue;
        const a=h.angle+side*(wall?Math.PI-(.54+k*.73):k);
        const d=([45,41,31,44,47][i]+2*Math.sin(h.angle+i))*(1-(1-u)**2);
        const s=[6.22,5.55,3.9,4.64,3.14][i]*Math.min(1,u*7)*Math.sin(Math.PI*(.18+.82*u))**.61;
        g.save();
        g.translate(Math.cos(a)*d,Math.sin(a)*d+6*u*u);g.rotate(side*(.21+.89*u+i*.42));
        g.scale(s,s);
        g.globalAlpha*=Math.min(1,(1-u)*2.65);
        g.fillStyle=c;g.fill(hitStar);
        g.shadowBlur=0;g.scale(.49,.57);g.fillStyle='rgba(255,255,255,.82)';g.fill(hitStar);
        g.restore();
    }
    g.restore();
}
function drawPressedToken(g,it,hit){
    const t=hit.t,wall=hit.kind==='rim',power=hit.power||1;
    const wave=goalMotion.matches?0:power*(wall?
        Math.sin(.89+t*.42)*Math.exp(-t*.175):
        Math.sin(.19+t*.4)*Math.exp(-t*.142))*Math.min(1,(19-t)/5);
    g.save();g.translate(it.x,it.y);g.rotate(hit.angle);
    if(wall)g.translate(Math.max(0,wave)*6.45,0);
    g.scale(1-.065*wave,1+.092*wave);
    g.rotate(-hit.angle);g.translate(-it.x,-it.y);
    paintToken(g,it,wave);
    g.restore();
    tokenStars(g,it,hit);
}
function tokenPaint(g,rad,col){
    const rgb = parseInt(col.slice(1), 16);
    const tone = (k, red, green, blue) => {
        const r = Math.round((rgb >> 16) * k) + red;
        const g = Math.round(((rgb >> 8) & 255) * k) + green;
        const b = Math.round((rgb & 255) * k) + blue;
        return `rgb(${Math.round(r*.9)},${Math.round(g*.9)},${Math.round(b*.9)})`;
    };
    const bgGrad = g.createRadialGradient(-rad * .28, -rad * .39, 0, 0, 0, rad);
    bgGrad.addColorStop(0, tone(.24, 6, 3, 18));
    bgGrad.addColorStop(.64, tone(.13, 6, 2, 14));
    bgGrad.addColorStop(1, tone(.065, 6, 2, 12));
    g.fillStyle = bgGrad;
}
// Свет и блик берут цвет самой иконки. Положение обоих считываем с
// деформированного края, чтобы они оставались на нём на всём пути.
function pressedRim(g,r,col,hit,wave,blur,special=null){
    const P=tokenContour,t=hit.t,wall=hit.kind==='rim';
    const flash=(hit.power||1)*Math.pow(Math.max(0,1-t/18),1.75);
    const dent=wave*(wall?.59:.99);
    const wob=goalMotion.matches?0:.61*flash*Math.min(1,t/3);
    shapeShieldRing(P,64,r,hit.angle,dent,wob,t/60,0,0,0);
    const i=Math.round(hit.angle*32/Math.PI+64)%64;
    const x=P[2*i],y=P[2*i+1],rad=r*(.48+.38*flash);
    g.save();
    traceShieldRing(g,P,64);
    if(!special)tokenPaint(g,r,col);
    else if(special.fill)g.fillStyle=special.fill;
    if(blur){g.shadowColor=col;g.shadowBlur=blur}
    if(!special||special.fill)g.fill();
    g.lineWidth=(special?.width||2)+.55*flash;
    g.strokeStyle=special?.line||col;g.stroke();g.shadowBlur=0;
    if(special?.inner){
        g.save();g.scale(.876,.876);
        traceShieldRing(g,P,64);g.strokeStyle=special.inner;g.lineWidth=.85;g.stroke();g.restore();
    }
    if(flash>.003){
        const flare=g.createRadialGradient(x,y,0,x,y,rad);
        flare.addColorStop(0,col);flare.addColorStop(.31,col+'9c');flare.addColorStop(1,col+'00');
        g.globalAlpha*=flash;
        g.fillStyle=flare;g.beginPath();g.arc(x,y,rad,0,Math.PI*2);g.fill();
        // Локальный отсвет сходит на нет без резких концов.
        g.lineCap='round';g.lineJoin='round';
        g.beginPath();
        for(let k=-8;k<=8;k++){
            const j=((i+k+64)%64)*2;
            if(k===-8)g.moveTo(P[j],P[j+1]);else g.lineTo(P[j],P[j+1]);
        }
        const light=g.createRadialGradient(x,y,0,x,y,.76*r);
        light.addColorStop(0,col);light.addColorStop(.42,col+'de');light.addColorStop(1,col+'00');
        g.strokeStyle=light;g.shadowColor=col;g.shadowBlur=blur?9:0;g.lineWidth=2+2.7*flash;g.stroke();
        g.shadowBlur=0;g.globalCompositeOperation='screen';g.strokeStyle=light;g.lineWidth=1.35;g.stroke();
        const glint=g.createRadialGradient(x,y,0,x,y,rad*.55);
        glint.addColorStop(0,'#ffffffbc');glint.addColorStop(.24,col+'9c');glint.addColorStop(1,col+'00');
        g.fillStyle=glint;g.beginPath();g.arc(x,y,rad*.55,0,Math.PI*2);g.fill();
    }
    g.restore();
}
function paintToken(ctx,item,wave=null) {
    if (item.collected && item.type==='icecream' && (routeEffects.locked() || item.triggeredSleep)) return;
    ctx.save();
    ctx.translate(item.x, item.y);

    const currentScale = (item.scale !== undefined) ? item.scale : 1.0;
    if (currentScale <= 0.01) {
        ctx.restore();
        return;
    }
    if (item.tutorialQuestionMark) {
        const age=item.bubbleFrame==null?0:(frame-item.bubbleFrame)/60;
        SkyArt.questionMark(ctx, CATEGORIES.question.color, frame/60, currentScale*item.radius/22, age);
        ctx.restore();
        return;
    }
    if (item.type.startsWith('relic')) {
        const scale=currentScale*item.radius/28*(item.preview ? 1 : 1.05);
        ctx.scale(scale,scale);
        drawFlightCrystal(ctx, item.preview || goalMotion.matches ? 0 : frame/48 + (item.floatOffset||0),item.preview,item.dent,wave);
        ctx.restore();
        return;
    }
    if (item.type === 'wardrobeFind') {
        ctx.scale(currentScale,currentScale);
        drawWardrobeFind(ctx,0,0,frame/60,item.dent,wave);
        ctx.restore();
        return;
    }
    ctx.scale(currentScale * 1.05, currentScale * 1.05);   // кружки с иконками на 5% крупнее (вместе с содержимым)

    // ускорение, которое включит ШАЗАМ, выглядит как значок ШАЗАМа (оранжевая молния, как в правилах)
    // взятый значок доигрывает анимацию тем же видом, что был до подбора (иначе на миг мелькала обычная иконка ускорения)
    const shzCharged = item.type === 'speedup' && (item.__forceShz || (item.collected ? !!item.__shzLatch : (item.__shzLatch = typeof shazamNextCharged === 'function' && shazamNextCharged())));
    const cat = shzCharged ? SHZ_TOKEN :
        (tutorialSession && item.type === 'tutorialFinish') ? TUTORIAL_FINISH_TOKEN : (routeFood.get(item.type) || CATEGORIES.question);
    const col = item.type==='secret' ? secretColors[secretPhase(item)] : item.type==='drone' ? DRONE_COLORS[item.droneKind] || cat.color : cat.color;
    const isThematic = TOKEN_THEMATIC.has(item.type);

    {
        const R = item.radius * (isThematic ? 1.5 : 1.43);   // свечение выходит за кольцо вдвое меньше
        // Наследуем затухание слоя при открытии вопроса и уходе под облака.
        const alpha=ctx.globalAlpha;
        ctx.globalAlpha = alpha*(isThematic ? 0.42 : 0.35);
        ctx.drawImage(tokenHalo(col), -R, -R, R * 2, R * 2);
        ctx.globalAlpha = alpha;
    }
    const sBlur = isThematic ? 19 : 11, lowQ = gfxQuality === 'low';
    const devR = tokDevScale(ctx, currentScale, 1.05);   // разрешение заготовки — как у жетона обычного размера
    if(wave!==null&&item.dent)pressedRim(ctx,item.radius,col,item.dent,wave,lowQ?0:sBlur);
    else {
        // тёмный круг с цветным кольцом и светом вокруг — из заготовки
        const rad = item.radius, pad = rad + (lowQ ? 2 : (sBlur * 2 + 4) / devR), bk = (lowQ ? -devR : devR) + col;
        const spr = (item.__bk === bk && item.__bs) ? item.__bs : (item.__bk = bk, item.__bs = tokSprite(`b|${col}|${rad}|${sBlur}|${devR}|${lowQ ? 1 : 0}`, devR, pad, pad, (g) => {
            if (!lowQ) { g.shadowColor = col; g.shadowBlur = sBlur; }
            tokenPaint(g,rad,col);
            g.beginPath(); g.arc(0, 0, rad, 0, Math.PI * 2); g.fill();
            g.lineWidth = 2.0;
            g.strokeStyle = col;
            g.beginPath(); g.arc(0, 0, rad, 0, Math.PI * 2); g.stroke();
        }));
        ctx.shadowBlur = 0;
        ctx.drawImage(spr.c, spr.x, spr.y, spr.w, spr.h);
    }
    ctx.shadowColor = col;
    ctx.shadowBlur = sBlur;   // искорки вокруг тематических жетонов светятся, как раньше

    if (isThematic) {
        const sparkles = [
            { dx: -item.radius * 0.85, dy: -item.radius * 0.8, size: 6.0, phase: 0 },
            { dx: item.radius * 0.95, dy: -item.radius * 0.55, size: 7.5, phase: 2.1 },
            { dx: -item.radius * 0.75, dy: item.radius * 0.85, size: 6.5, phase: 4.2 },
            { dx: item.radius * 0.8, dy: item.radius * 0.75, size: 5.5, phase: 1.3 }
        ];

        sparkles.forEach(s => {
            const shimmer = (Math.sin(frame * 0.08 + item.floatOffset + s.phase) + 1) / 2;
            const currentOuter = s.size * (0.55 + shimmer * 0.55);
            const currentInner = currentOuter * 0.28;
            const alpha = (0.35 + shimmer * 0.65)*(wave===null?1:1-.74*Math.max(0,1-item.dent.t/14));
            drawSparkleStar(s.dx, s.dy, 4, currentOuter, currentInner, '#FFFFFF', alpha);
            drawSparkleStar(s.dx, s.dy, 4, currentOuter * 0.6, currentInner * 0.3, col, alpha * 0.8);
        });
    }

    ctx.save();
    if (!item.collected) routeEffects.warning(col,item.floatOffset||0,item.type);
    if (!item.preview) tiApplyGentle(ctx, item);   // иконка и её эффекты слегка покачиваются вместе
    if (cat.id && (item.type==='drink'||item.type==='mocktail'||cat.id==='volt')) routeFood.drinkMotion(cat,frame+(item.floatOffset||0)*60);
    if(item.type==='egyptBeer')drawDrinkBubbles(ctx,item.floatOffset||0,-2.4,-11);
    if (cat.paths) {
        const spr = tokSprite('food|'+cat.id+'|'+devR+'|'+lowQ,devR,23,23,g=>{
            if (!lowQ) { g.shadowBlur=8; g.shadowColor=col; }
            routeFood.paint(g,cat);
        });
        ctx.shadowBlur=0;
        ctx.drawImage(spr.c,spr.x,spr.y,spr.w,spr.h);
    } else if (item.type === 'compress') {
        ctx.save();
        ctx.strokeStyle = col;
        ctx.fillStyle = col;
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.shadowColor = col;
        ctx.shadowBlur = 9;

        ctx.beginPath();
        ctx.moveTo(0, -14.5);
        ctx.lineTo(0, -3.2);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(-5.5, -8.2);
        ctx.lineTo(0, -2.5);
        ctx.lineTo(5.5, -8.2);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, 14.5);
        ctx.lineTo(0, 3.2);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(-5.5, 8.2);
        ctx.lineTo(0, 2.5);
        ctx.lineTo(5.5, 8.2);
        ctx.stroke();

        ctx.restore();
    } else if (item.type === 'infinite') {
        ctx.shadowBlur = 0;
        if (tokFontsReady()) {
            const spr = tokSprite(`inf|${devR}|${lowQ}`, devR, 26, 26,
                g => drawInfiniteFeather(g, col, !lowQ));
            ctx.drawImage(spr.c, spr.x, spr.y, spr.w, spr.h);
        } else drawInfiniteFeather(ctx, col, false);
    } else {
        const topic = item.type==='question' && !tutorialSession && !item.sky;
        const code = item.type==='question' && !topic ? '\uf128' : cat.iconCode;
        if (!topic) {
            const oc = cat.id ? [0,-.7] : TOKEN_OPTICAL[item.type];
            ctx.translate(-(oc?.[0] || 0), -(oc?.[1] || 0) - (isThematic ? .8 : .55));
        }
        ctx.shadowBlur = 10;   // сама иконка подсвечена чуть сильнее
        ctx.shadowColor = col;
        ctx.fillStyle = col;
        ctx.font = '900 23px "Font Awesome 6 Free"';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (item.type === 'secret') drawSecretCube(ctx,item,devR,lowQ);
        else if (tokFontsReady()) {
            // иконка со свечением — из заготовки (шрифт уже загружен)
            const pad = 16 + (lowQ ? 1 : 24 / devR), gk = (lowQ ? -devR : devR) + code + col;
            const spr = (item.__gk === gk && item.__gs) ? item.__gs : (item.__gk = gk, item.__gs = tokSprite(`g|${item.type}|${code}|${col}|${devR}|${lowQ ? 1 : 0}`, devR, pad, pad, (g) => {
                if (!lowQ && item.type!=='drone') { g.shadowBlur = 10; g.shadowColor = col; }
                g.fillStyle = col;
                g.font = '900 23px "Font Awesome 6 Free"';
                g.textAlign = 'center';
                g.textBaseline = 'middle';
                if (topic) paintTopicGlyph(g,cat);
                else drawGlyph(g, code, 0, 0.5);
            }));
            ctx.shadowBlur = 0;
            ctx.drawImage(spr.c, spr.x, spr.y, spr.w, spr.h);
            ctx.shadowBlur = 10;
        }
        else drawGlyph(ctx, code, 0, 0.5);
        if (item.type === 'crystal') {
            // огонёк переливается искрами, как огненные шары: на пламени мерцает блик, вверх вылетают звёздочки-искры
            const ph = item.floatOffset || 0, n = gfxQuality === 'low' ? 4 : 8;
            ctx.shadowBlur = 0;
            const tw = (Math.sin(frame * 0.12 + ph * 3) + 1) / 2;
            ctx.globalAlpha = 0.06 + 0.3 * tw * tw; ctx.fillStyle = '#FFE7A8';
            drawGlyph(ctx, cat.iconCode, 0, 0.5);
            const cols = ['#FFD27A', '#FF4A3D', '#FFFFFF', '#FF8A3D'];
            for (let i = 0; i < n; i++) {
                const u = (frame * 0.022 + i / n + ph * 0.31) % 1;
                const sx = Math.sin(i * 2.39 + ph) * 7 + Math.sin(u * 6 + i) * 2.2, sy = 6 - u * 26;
                const al = Math.min(1, u / 0.12) * Math.pow(1 - u, 1.2);
                const o = (1.6 + (i % 3) * 0.7) * (1 - u * 0.5);
                drawSparkleStar(sx, sy, 4, o, o * 0.3, cols[i % 4], al);
            }
            ctx.globalAlpha = 1; ctx.fillStyle = col; ctx.shadowBlur = 10;
        }
        if (item.type === 'coin') {
            // монетки блестят: по ним пробегает белый блик, вокруг вспыхивают золотые звёздочки
            const ph = item.floatOffset || 0, n = gfxQuality === 'low' ? 3 : 5;
            ctx.shadowBlur = 0;
            const tw = Math.pow((Math.sin(frame * 0.09 + ph * 3) + 1) / 2, 3);
            ctx.globalAlpha = 0.08 + 0.45 * tw; ctx.fillStyle = '#FFF6C8';
            drawGlyph(ctx, cat.iconCode, 0, 0.5);
            const cols = ['#FFF3B0', '#FFD66B', '#FFFFFF'];
            for (let i = 0; i < n; i++) {
                const u = (frame * 0.016 + i / n + ph * 0.27) % 1, a = i * 2.4 + ph;
                const al = Math.sin(u * Math.PI);
                const sx = Math.cos(a) * (11 + (i % 2) * 5), sy = Math.sin(a) * (10 + (i % 3) * 3);
                const o = 1.4 + 2.2 * al;
                drawSparkleStar(sx, sy, 4, o, o * 0.28, cols[i % 3], al * 0.95);
            }
            ctx.globalAlpha = 1; ctx.fillStyle = col; ctx.shadowBlur = 10;
        }
        if (item.type === 'water') {
            // капля переливается: пробегает блик, вокруг поднимаются пузырьки
            const ph = item.floatOffset || 0, n = gfxQuality === 'low' ? 4 : 7;
            ctx.shadowBlur = 0;
            const tw = (Math.sin(frame * 0.1 + ph * 3) + 1) / 2;
            ctx.globalAlpha = 0.05 + 0.3 * tw * tw; ctx.fillStyle = '#E0F6FF';
            drawGlyph(ctx, cat.iconCode, 0, 0.5);
            for (let i = 0; i < n; i++) {
                const u = (frame * 0.018 + i / n + ph * 0.31) % 1;
                const bx = Math.sin(i * 2.39 + ph) * 8 + Math.sin(u * 6 + i) * 1.6, by = 8 - u * 26;
                const br = (0.7 + (i % 3) * 0.35) * (0.8 + 0.4 * u), al = Math.min(1, u / 0.12) * Math.pow(1 - u, 1.2) * 0.9;
                ctx.globalAlpha = al;
                ctx.fillStyle = 'rgba(190, 230, 255, 0.25)'; ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = 'rgba(220, 245, 255, 0.9)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.stroke();
                ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(bx - br * 0.35, by - br * 0.35, br * 0.25, 0, Math.PI * 2); ctx.fill();
            }
            ctx.globalAlpha = 1; ctx.fillStyle = col; ctx.shadowBlur = 10;
        }
        if ((item.type === 'drink' || item.type === 'mocktail') && !cat.id) {
            const ph = item.floatOffset || 0;
            ctx.shadowBlur = 0;
            // аккуратный блеск только на самой иконке бокала
            const tw = (Math.sin(frame * 0.09 + ph * 3) + 1) / 2;
            ctx.globalAlpha = 0.04 + 0.26 * Math.pow(tw, 3);
            ctx.fillStyle = '#FFFFFF';
            drawGlyph(ctx, cat.iconCode, 0, 0.5);
            const sp = Math.pow(Math.max(0, Math.sin(frame * 0.07 + ph * 5)), 6);       // редкая крошечная искорка на кромке бокала
            if (sp > 0.03) {
                const sx = item.type === 'drink' ? -6.5 : 4.5, sy = item.type === 'drink' ? -8 : -9.5, ss = 1.2 + 2.2 * sp;
                ctx.globalAlpha = sp;
                ctx.beginPath();
                ctx.moveTo(sx, sy - ss); ctx.quadraticCurveTo(sx, sy, sx + ss, sy);
                ctx.quadraticCurveTo(sx, sy, sx, sy + ss); ctx.quadraticCurveTo(sx, sy, sx - ss, sy);
                ctx.quadraticCurveTo(sx, sy, sx, sy - ss); ctx.fill();
            }
            // пузырьки поднимаются из центра бокала: у мартини чаша левее центра иконки (долька лимона), у пивной кружки пена левее ручки
            const centerX = item.type === 'drink' ? -3 : -0.9, topY = item.type === 'drink' ? -9.5 : -11;
            drawDrinkBubbles(ctx,ph,centerX,topY);
        }
        if (item.type === 'icecream') {
            // мороженое заметно блестит льдом: яркие белые вспышки по иконке и мерцающие кристаллики
            const ph = item.floatOffset || 0;
            const tw = (Math.sin(frame * 0.1 + ph) + 1) / 2;
            ctx.globalAlpha = 0.12 + 0.78 * Math.pow(tw, 3);
            ctx.fillStyle = '#FFFFFF';
            ctx.shadowColor = '#E0F7FF';
            ctx.shadowBlur = 4 + 10 * tw;
            drawGlyph(ctx, cat.iconCode, 0, 0.5);
            ctx.shadowBlur = 0;
            [[7, -9, 0], [-7, -4, 2.1], [4, 8, 4.2]].forEach(([sx, sy, off]) => {
                const a = Math.pow(Math.max(0, Math.sin(frame * 0.12 + ph + off)), 2);
                if (a < 0.02) return;
                const ss = 2.2 + 2.2 * a;
                ctx.globalAlpha = a;
                ctx.fillStyle = '#FFFFFF';
                ctx.beginPath();
                ctx.moveTo(sx, sy - ss); ctx.quadraticCurveTo(sx, sy, sx + ss, sy);
                ctx.quadraticCurveTo(sx, sy, sx, sy + ss); ctx.quadraticCurveTo(sx, sy, sx - ss, sy);
                ctx.quadraticCurveTo(sx, sy, sx, sy - ss); ctx.fill();
                ctx.globalAlpha = a * 0.35;
                ctx.beginPath(); ctx.arc(sx, sy, ss * 1.1, 0, Math.PI * 2); ctx.fill();
            });
            ctx.globalAlpha = 1;
        }
    }
    if (shzCharged && !item.__forceShz) shazamDrawItemCharge(item);   // это ускорение включит ШАЗАМ — молния искрит
    ctx.restore();   // конец группы покачивания
    ctx.restore();
}

// Заготовки всех жетонов и шляпки трубы готовим заранее (при старте полёта), чтобы первый подбор/появление нового значка не создавал их посреди игры
function prewarmTokenSprites() {
    try {
        if (!tokFontsReady()) return;
        const c = document.createElement('canvas'); c.width = c.height = 4;
        const g = c.getContext('2d'), main = ctx, fr = frame, S = viewScale * renderScale * WORLD_K;
        ctx = g;
        try {
            for (const t of Object.keys(CATEGORIES)) { g.setTransform(S, 0, 0, S, 0, 0); drawToken({ x: 0, y: 0, radius: 26, type: t, floatOffset: 0, scale: 1 }); }
            g.setTransform(S, 0, 0, S, 0, 0); drawToken({ x: 0, y: 0, radius: 26, type: 'speedup', floatOffset: 0, scale: 1, __forceShz: true });
            g.setTransform(S, 0, 0, S, 0, 0); drawPipe({ x: 0, width: 86, top: 200, gap: 220, bottom: 200 });
        } finally { ctx = main; frame = fr; }
    } catch (e) {}
}
