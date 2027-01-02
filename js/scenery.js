// ===== Ночной город на горизонте: еле заметный, тёплые окна, бесконечная бесшовная лента в два слоя =====
let cityOffset = 0;
let citySprites = null, citySpritesKey = '', repaintCity = false;
function invalidateCityLayers(){
    if(!citySprites?.length)return;
    repaintCity=true;
    canvas.__resized=true;
}
function cityRng(seed) { let s = seed >>> 0; const rng=() => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; Object.defineProperty(rng,"state",{get(){return s},set(v){s=v>>>0}});return rng; }
// Строит слой города: силуэты домов рисуются один раз в картинку, а окна живут отдельно (загораются и гаснут)
function cityShade(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    const f = (c) => Math.max(0, Math.min(255, Math.round(c * k)));
    return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
function buildCityLayer(tileW, H, opt, S, seed) {
    const c = document.createElement('canvas');
    c.width = Math.ceil(tileW * S); c.height = Math.ceil(H * S);
    const g = c.getContext('2d');
    // После потери контекста браузер восстанавливает пустой холст. Пересобираем обе панорамы.
    const invalidate = () => { if (citySprites?.some(layer => layer.canvas === c)) invalidateCityLayers(); };
    c.addEventListener("contextlost", invalidate);
    c.addEventListener("contextrestored", invalidate);
    g.scale(S, S);
    const r = cityRng(seed);
    // Раскладка домов по ленте: ни один дом не пересекает стык ленты и не накладывается на соседа,
    // между домами всегда просвет (иначе «живые» окна просвечивали бы сквозь чужой дом)
    const bodies = [];
    let sumW = 0;
    const maxHf = Math.min(opt.maxH, (H - 26) / H);   // высота домов с запасом под шпиль сверху (без «срезания» до одной высоты)
    while (true) {
        const w = opt.minW + r() * (opt.maxW - opt.minW);
        const h = H * (opt.minH + Math.pow(r(), 1.3) * (maxHf - opt.minH));   // запас сверху (26) — шпиль и надстройки не обрезаются краем слоя
        if (sumW + w + (bodies.length + 2) * opt.gapMin > tileW) break;
        bodies.push({ x: 0, w, h, style: r(), seed: Math.floor(r() * 1e9) });
        sumW += w;
    }
    {   // Высоты домов по ленте: все разные и равномерно разбросаны от низких к высоким, а соседние (в том числе на стыке ленты)
        // всегда сильно отличаются — дом сзади не «теряется». Порядок задаёт перестановка с шагом ≈ 0,38 числа домов.
        const n = bodies.length, lo = H * opt.minH, hi = H * maxHf;
        const gcd = (x, y) => y ? gcd(y, x % y) : x;
        let m = Math.max(2, Math.round(n * 0.38));
        while (n > 2 && gcd(m, n) !== 1) m++;
        for (let i = 0; i < n; i++) {
            const t = n > 1 ? ((i * m) % n) / (n - 1) : 0.5;
            const jit = (r() - 0.5) * 0.4 / Math.max(1, n - 1);
            bodies[i].h = lo + (hi - lo) * Math.max(0, Math.min(1, t + jit));
        }
    }
    {
        const n = bodies.length;
        const free = tileW - sumW - n * opt.gapMin;          // свободное место сверх минимальных просветов
        const rnd = bodies.map(() => 0.4 + r());
        const rs = rnd.reduce((a, v) => a + v, 0);
        let x = 0;
        bodies.forEach((b, i) => { b.x = x; x += b.w + opt.gapMin + free * rnd[i] / rs; });
    }

    const windows = [];
    const beacons = [];
    let nextAntenna=opt.far?0:1;
    const tallThr = bodies.map(b=>b.h).sort((a,b)=>b-a)[Math.min(4,bodies.length-1)];
    const drawBody = (b, ox, collect, prev) => {
        const bx = b.x + ox, by = H - b.h;
        const grd = g.createLinearGradient(0, by, 0, H);
        // каждый дом чуть своего оттенка, чтобы соседние не сливались
        const k = 0.93 + (b.seed % 1000) / 1000 * 0.14;
        grd.addColorStop(0, cityShade(opt.top, k)); grd.addColorStop(1, cityShade(opt.bottom, k));
        g.fillStyle = grd;
        g.fillRect(bx, by, b.w, b.h);
        // Одна проекция для крыши, стен и надстройки. Торцы остаются глухими.
        const side = b.depth = Math.min(opt.far ? 6.5 : 10, b.w * (opt.far ? .071 : .087));
        const face = b.w - side;
        const slab = (x, y, w, h, depth) => {
            const rise = depth * .25;
            const wall=g.createLinearGradient(0,y,0,y+h);
            wall.addColorStop(0,cityShade(opt.far?'#211235':'#291942',k));
            wall.addColorStop(1,cityShade(opt.far?'#1B102C':'#211232',k));
            g.fillStyle=wall;
            g.beginPath(); g.moveTo(x+w,y); g.lineTo(x+w+depth,y-rise);
            g.lineTo(x+w+depth,y+h-rise); g.lineTo(x+w,y+h); g.fill();
            g.fillStyle = opt.far ? '#211333' : '#2B1942';
            g.beginPath(); g.moveTo(x,y); g.lineTo(x+depth,y-rise);
            g.lineTo(x+w+depth,y-rise); g.lineTo(x+w,y); g.fill();
            // Светлый край карниза и узкая тень на фасаде под ним.
            const lip=h<16?1:1.55;
            g.fillStyle='rgba(6,1,18,.20)';g.fillRect(x,y+lip,w,1.8);
            g.fillStyle=opt.far?'rgba(208,190,255,.085)':'rgba(217,200,255,.12)';
            g.fillRect(x,y,w,lip);
            g.beginPath();g.moveTo(x+w,y);g.lineTo(x+w+depth,y-rise);
            g.lineTo(x+w+depth,y-rise+lip);g.lineTo(x+w,y+lip);g.fill();
        };
        g.fillStyle='rgba(6,1,18,.2)';g.fillRect(bx,by,2,b.h);
        slab(bx, by, face, b.h + side*.25, side);
        const rng = cityRng((b.seed ^ 0x5bd1e995) >>> 0);
        const beacon = opt.far && b.h >= tallThr;
        b.flatRoof = !opt.far && rng() < .5;
        if (!b.flatRoof && (beacon || !opt.far || rng() < .58)) {
            const depth = side*.59, w = face*(.37 + rng()*.22);
            const x = bx + (face-w)*(.18 + rng()*.64) + side*.18;
            const bottom = by-side*.18*.25, h = (opt.far ? 6 : 9) + rng()*3;
            const y = bottom-h;
            g.fillStyle = cityShade(opt.top,k); g.fillRect(x,y,w,h);
            slab(x,y,w,h,depth);
            if (collect) b.ledge={x:x-bx+depth/2,w,h:by-y+depth*.125};
            if (beacon || rng()<.67) {
                if(collect)b.ledge=null;
                const cx=x+w*(.27+.46*rng())+depth*.5, base=y-depth*.125;
                const top=Math.max(3,base-8-rng()*6);
                const kind=beacon?4:(b.antenna??=nextAntenna++%4);
                const lit=opt.far?'#2d1f41':'#42305b',dark=opt.far?'#140927':'#190e30';
                const steel=g.createLinearGradient(-1,0,1,0);
                steel.addColorStop(0,dark);steel.addColorStop(.58,dark);steel.addColorStop(.6,lit);steel.addColorStop(1,lit);
                g.save();g.translate(cx,base);
                const yTip=top-base;
                function wire(x1,y1,x2,y2,tone=dark,width=1){
                    g.strokeStyle=tone;g.lineWidth=width;
                    g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();
                }
                const foot=2.6;
                if(kind!==4){
                g.fillStyle=dark;g.fillRect(-foot,-1.7,foot*2,1.9);
                wire(-foot,-1.7,foot,-1.7,lit,.65);
                }
                g.fillStyle=steel;g.fillRect(-.8,kind===1?-5:yTip,1.6,kind===1?5:-yTip);
                if(kind===4){
                    if(collect)beacons.push({x:cx,y:top,ph:(b.seed%628)/100});
                }else if(kind===1){
                    g.translate(0,-7);g.rotate(b.seed%2?.54:-.54);
                    g.beginPath();g.moveTo(-7,-2);g.bezierCurveTo(-5,5,5,5,7,-2);
                    const shell=g.createLinearGradient(-6,-1,6,2);
                    shell.addColorStop(0,dark);shell.addColorStop(.7,opt.far?'#211333':'#2B1942');shell.addColorStop(1,lit);
                    g.fillStyle=shell;g.fill();
                    g.beginPath();g.ellipse(0,-2,7,1.7,0,0,Math.PI*2);g.fillStyle=dark;g.fill();
                    g.strokeStyle=lit;g.lineWidth=1;g.stroke();
                    wire(-3,-1,0,-7);wire(3,-1,0,-7);
                    g.fillStyle=lit;g.fillRect(-1.25,-8,2.5,2);
                }else if(kind===2){
                    g.translate(0,yTip+2);g.rotate(-.27);
                    wire(-7,0,7,0,dark,1.8);wire(-7,-.6,7,-.6,lit,.65);
                    for(let j=0;j<4;j++)wire(-5+j*3,-3+j*.35,-4+j*3,3-j*.35);
                }else if(kind===3){
                    wire(-.6,yTip,0,-1.7,dark,.8);
                    wire(0,yTip+2,3,yTip+2,lit,.9);
                    wire(3,yTip,3,yTip+5,lit,1.4);
                }else{
                    wire(-6,yTip+1,6,yTip+1,dark,1.8);wire(-6,yTip+.4,6,yTip+.4,lit,.65);
                    wire(-3,yTip+4,3,yTip+4);
                }
                g.restore();
            }
        }
        // цоколь внизу
        const pg = g.createLinearGradient(0, H - 14, 0, H);
        pg.addColorStop(0, 'rgba(6, 1, 18, 0)'); pg.addColorStop(1, 'rgba(6, 1, 18, 0.28)');
        g.fillStyle = pg; g.fillRect(bx, H - 14, b.w, 14);
        // окна ровной сеткой по центру фасада
        const margin = Math.max(6, b.w * 0.08);
        const cols = Math.max(1, Math.floor((face - 2 * margin - opt.winW) / opt.stepX) + 1);
        const gridW = (cols - 1) * opt.stepX + opt.winW;
        const startX = bx + (face - gridW) / 2;
        const wr = cityRng(b.seed);
        for (let wy = by + margin + 2; wy < H - 6; wy += opt.stepY) {
            for (let ci = 0; ci < cols; ci++) {
                const wx = startX + ci * opt.stepX;
                const v = wr();
                if (v < opt.lit) {
                    // «живое» окно: свет загорается и гаснет; бывает яркий и тусклый
                    if (collect) windows.push({
                        x: wx, y: wy, w: opt.winW, h: opt.winH,
                        rgb: `rgb(255,${175 + Math.floor(wr() * 45)},${95 + Math.floor(wr() * 50)})`,
                        maxA: opt.litA * (wr() < 0.35 ? 0.4 + 0.15 * wr() : 0.75 + 0.25 * wr()),
                        on: wr() < 0.68, a: 0
                    });
                } else if (v < opt.lit + 0.22) {
                    g.fillStyle = 'rgba(168, 120, 255, 0.07)';
                    g.fillRect(wx, wy, opt.winW, opt.winH);
                }
            }
        }
    };
    for (let bi = 0; bi < bodies.length; bi++) {
        const b = bodies[bi], prev = bodies[bi - 1];
        drawBody(b, 0, true, prev);
        if (b.x + b.w > tileW) drawBody(b, -tileW, false, bodies[bi - 1]);
    }
    // окна домов, переехавших через край, переносим в начало ленты
    const wrapped = windows.filter(w => w.x + w.w > tileW).map(w => ({ ...w, x: w.x - tileW, twin: w }));
    for (const w of windows) w.a = w.on ? w.maxA : 0;
    // Одна свободная крыша на ленту. Выбор не меняет генерацию окон и самих домов.
    const catRoof=opt.far?[]:bodies.filter(b=>b.h>=H*.52 && b.w>=90 && (b.flatRoof || b.ledge?.w>=26)).sort((a,b)=>b.h-a.h);
    return { canvas: c, windows, wrapped, beacons, bodies, catRoof };
}

// ===== Фейерверки над городом: изредка, пара залпов разного цвета =====
let fireworks = [], fwTimer = 600 + Math.random() * 600;
function fwMix(hex, t) {   // смешивает цвет с белым (t = 0..1)
    const n = parseInt(hex.slice(1), 16), r = n >> 16, g2 = (n >> 8) & 255, b = n & 255;
    const m = (c) => Math.round(c + (255 - c) * t);
    return `rgb(${m(r)},${m(g2)},${m(b)})`;
}
function launchFireworkShow(levelColor, count) {
    // count — сколько фейерверков: по номеру тура, от 1 до 7
    const base = levelColor || '#FFD166';
    const palette=[base,'#39CFFF','#FF67C4','#FFCB43','#A58AFF','#36E7BE','#FF8056'];
    const n = Math.max(1, count || 3);
    const rhythm=[0,18,31.5,54,67.5,85.5,108];
    for (let i = 0; i < n; i++) {
        const color=palette[i%palette.length];
        const slot = (i + 0.5) / n;   // равномерно по ширине экрана, чтобы залпы не слипались
        const delay=rhythm[i]??i*18;
        const x=width*(.1+.8*slot)+(Math.random()-.5)*24;
        const h=Math.random();
        // Высота вспышки разная, длительность подъёма внутри серии одинаковая.
        const oldY=.40+h*.12, target=gameActive ? .277+h*.061 : oldY;
        fireworks.push({
            stage:'rocket',delay, flight:gameActive, salvo:i, count:n,
            x:gameActive ? Math.max(width*.21,Math.min(width*.79,x)) : x, y:height*.98, px:0, py:0,
            targetY:height*target,
            color:fwMix(color,0), light:fwMix(color,.12), flash: 0,
            sparks: []
        });
    }
}
// Готовые звёздочки (4 луча + светлая сердцевина), по 3 поворота на цвет: одна drawImage вместо двух сложных контуров на каждую искру
const fwSpriteCache = {};
function fwSprite(col) {
    if (fwSpriteCache[col]) return fwSpriteCache[col];
    const arr = [];
    for (let v = 0; v < 3; v++) {
        const c = document.createElement('canvas'); c.width = c.height = 32;
        const g = c.getContext('2d'); g.translate(16, 16); g.rotate(v * Math.PI / 6);
        const star = (ss) => { g.beginPath(); g.moveTo(0, -ss); g.quadraticCurveTo(0, 0, ss, 0); g.quadraticCurveTo(0, 0, 0, ss); g.quadraticCurveTo(0, 0, -ss, 0); g.quadraticCurveTo(0, 0, 0, -ss); g.fill(); };
        g.fillStyle = col; star(15);
        g.fillStyle = 'rgba(255,255,255,0.2)'; star(5.5);   // лёгкая светлая точка в центре
        arr.push(c);
    }
    return (fwSpriteCache[col] = arr);
}
// Мягкая вспышка взрыва: картинка с плавным градиентом, рисуется один раз на цвет — гладко и без нагрузки
const fwFlashCache = {};
function fwFlashSprite(col) {
    if (fwFlashCache[col]) return fwFlashCache[col];
    const S = 96, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d');
    g.fillStyle = col; g.fillRect(0, 0, S, S);
    g.globalCompositeOperation = 'destination-in';                       // плавная маска: яркий центр, мягкое затухание к краю
    const m = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(0.28, 'rgba(0,0,0,0.6)'); m.addColorStop(0.62, 'rgba(0,0,0,0.18)'); m.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = m; g.fillRect(0, 0, S, S);
    g.globalCompositeOperation = 'source-over';                          // светлая сердцевина
    const w = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S * 0.22);
    w.addColorStop(0, 'rgba(255,255,255,0.95)'); w.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = w; g.fillRect(0, 0, S, S);
    return (fwFlashCache[col] = c);
}
function updateDrawFireworks(originY) {
    if (!fireworks.length) return;
    ctx.save();
    for (let i = fireworks.length - 1; i >= 0; i--) {
        const f = fireworks[i];
        if(!f.flight)f.x -= 0.25 * dtMult;
        if (f.delay > 0) { f.delay -= dtMult; continue; }
        if (f.stage === 'rocket') {
            if(!f.started){
                if(originY!=null)f.y=originY;
                const travel=f.flight?(f.y-height*.31)/6.7:height*.52/5.2;
                f.vy=(f.targetY-f.y)/Math.max(1,travel);
                if(f.salvo<7&&AudioFX.ctx&&!AudioFX.isMusicMuted&&!AudioFX.isSfxMuted)AudioFX._saluteNote(f.salvo);
                f.started=true;
            }
            if(f.flight && gameActive && !f.aligned && dtMult>0 && f.vy<0){
                const left=(f.targetY-f.y)/f.vy;
                if(left<=14 && left>0){
                    f.aligned=true;
                    f.vy=(f.targetY-f.y)/AudioFX.saluteTravel(left,dtMult);
                }
            }
            const oy = f.y;
            f.y += f.vy * dtMult;
            // светящийся хвост ракеты
            ctx.strokeStyle = 'rgba(255, 236, 200, 0.7)'; ctx.lineWidth = 1.4; ctx.globalAlpha = 1;
            ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x, oy + 14); ctx.stroke();
            if (f.y <= f.targetY) {
                f.stage = 'burst'; f.flash = 1;
                if(f.flight && gameActive) AudioFX.playFirework(f.salvo,f.count,f.x/width);
                f.glit = [];
                // три круга искр с разной скоростью + случайные искры — получается полный шар, а не кольцо
                const rings = gfxQuality==="low" || fireworks.length>3 ? [[14,2.9,f.color],[9,1.9,f.light],[6,1,f.color]] : [[22, 2.9, f.color], [14, 1.9, f.light], [8, 1.0, f.color], [10, -1, f.light]];
                rings.forEach(([cnt, spd, col]) => {
                    for (let k = 0; k < cnt; k++) {
                        const a = (k / cnt) * Math.PI * 2 + Math.random() * 0.25;
                        const sp = spd > 0 ? spd * (0.8 + Math.random() * 0.4) : 0.35 + Math.random() * 2.5;
                        f.sparks.push({ x: f.x, y: f.y, px: f.x, py: f.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, col, tw: Math.random() * 6, vi: Math.floor(Math.random() * 3),
                                        r0: Math.random() * Math.PI, rs: (Math.random() < 0.5 ? -1 : 1) * (0.03 + Math.random() * 0.09), dec: 0.0085 + Math.random() * 0.006 });
                    }
                });
            }
        }
        // Первый кадр вспышки рисуем в том же проходе, что и запуск звука.
        if (f.stage === 'burst') {
            let alive = false;
            // вспышка в момент взрыва
            if (f.flash > 0) {
                const fr2 = 34 + 46 * (1 - f.flash);                         // вспышка расплывается и тает
                ctx.globalCompositeOperation = 'lighter';
                ctx.globalAlpha = Math.min(1, f.flash * 0.9);
                ctx.drawImage(fwFlashSprite(f.light), f.x - fr2, f.targetY - fr2, fr2 * 2, fr2 * 2);
                ctx.globalCompositeOperation = 'source-over';
                f.flash -= 0.08 * dtMult;
            }
            ctx.lineCap = 'round';
            ctx.globalCompositeOperation = 'lighter';   // искры складываются в яркое свечение

            const dr = Math.pow(0.974, dtMult);
            for (const s of f.sparks) {
                if (s.life <= 0) continue;
                alive = true;
                s.vx *= dr; s.vy = s.vy * dr + 0.004 * dtMult;   // искры летят в стороны, почти не падая
                s.x += s.vx * dtMult - 0.25 * dtMult; s.y += s.vy * dtMult;
                s.life -= s.dec * dtMult;
                const L = Math.max(0, s.life);
                // искорки разлетаются от каждой искры в разные стороны
                if (L > 0.2 && Math.random() < 0.1 * dtMult && f.glit.length < 36) {
                    const a = Math.random() * Math.PI * 2, sp = 0.3 + Math.random() * 1.1;
                    f.glit.push({ x: s.x, y: s.y, vx: Math.cos(a) * sp + s.vx * 0.2, vy: Math.sin(a) * sp + s.vy * 0.2, life: 1, col: s.col, r0: Math.random() * 3 });
                }
                // переливание: цвет искры плавно перетекает к белому и обратно; к концу — мерцание
                const sh = 0.5 + 0.5 * Math.sin(frame * 0.18 + s.tw);
                const twinkle = L < 0.4 ? (0.35 + 0.65 * Math.abs(Math.sin(frame * 0.5 + s.tw))) : (0.8 + 0.2 * sh);
                const ss = 1.7 + 2.4 * L;
                const sp3 = fwSprite(s.col);
                ctx.globalAlpha = Math.min(1, L * 1.25) * twinkle;
                ctx.drawImage(sp3[s.vi | 0], s.x - ss, s.y - ss, ss * 2, ss * 2);
            }
            // мелкие искорки-«блёстки»
            for (let gi = f.glit.length - 1; gi >= 0; gi--) {
                const g = f.glit[gi];
                g.life -= 0.035 * dtMult;
                if (g.life <= 0) { f.glit.splice(gi, 1); continue; }
                alive = true;
                g.vx *= Math.pow(0.95, dtMult); g.vy *= Math.pow(0.95, dtMult);
                g.x += g.vx * dtMult - 0.25 * dtMult; g.y += g.vy * dtMult;
                const gs = 1.1 + 1.1 * g.life;
                ctx.globalAlpha = g.life * (0.5 + 0.5 * Math.abs(Math.sin(frame * 0.7 + g.r0)));
                ctx.drawImage(fwSprite(g.col)[(g.r0 * 3 | 0) % 3], g.x - gs, g.y - gs, gs * 2, gs * 2);
            }
            ctx.globalCompositeOperation = 'source-over';
            if (!alive) fireworks.splice(i, 1);
        }
    }
    ctx.restore();
}

// ===== Подсветка домов залпами: в момент взрыва дома рядом слегка окрашиваются в цвет залпа и поблёскивают, пока горят искры =====
let fwTmpCv = null, fwTmpCtx = null;
function fwLightsNow() {
    const out = [];
    for (const f of fireworks) {
        if (f.stage !== 'burst' || f.delay > 0) continue;
        let sum = 0; for (const sp of f.sparks) if (sp.life > 0) sum += sp.life;
        const avg = f.sparks.length ? sum / f.sparks.length : 0;
        const tw = 0.82 + 0.18 * Math.sin(frame * 0.35 + f.x * 0.05);          // лёгкое мерцание
        const I = Math.max(0, f.flash) * 0.8 + avg * 0.35 * tw;                  // вспышка в момент взрыва + слабое свечение, пока горят искры
        if (I < 0.03) continue;
        const m = /rgb\((\d+),\s*(\d+),\s*(\d+)\)/.exec(f.light || f.color || '');
        if (!m) continue;
        out.push({ x: f.x, y: f.targetY, r: +m[1], g: +m[2], b: +m[3], I: Math.min(1.1, I) });
    }
    return out;
}
function fwGlowLayer(L, off, y0, lights, far) {
    const cv = ctx.canvas; if (!cv) return;
    if (!fwTmpCv) { fwTmpCv = document.createElement('canvas'); fwTmpCtx = fwTmpCv.getContext('2d'); }
    // подсветка мягкая, поэтому считаем её втрое меньшим разрешением — в 9 раз меньше пикселей, при такой прозрачности на глаз разницы нет
    const fw = Math.ceil(cv.width / 3), fh = Math.ceil(cv.height / 3);
    if (fwTmpCv.width !== fw || fwTmpCv.height !== fh) { fwTmpCv.width = fw; fwTmpCv.height = fh; }
    const T = ctx.getTransform(), t = fwTmpCtx;
    t.setTransform(1, 0, 0, 1, 0, 0); t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, fw, fh);
    t.setTransform(T.a / 3, T.b / 3, T.c / 3, T.d / 3, T.e / 3, T.f / 3);
    t.globalCompositeOperation = 'lighter';
    const R = 220, amp = far ? 0.10 : 0.15;                                      // подсветка еле заметная; дальний ряд чуть слабее
    for (const lt of lights) {
        const g = t.createRadialGradient(lt.x, lt.y, 0, lt.x, lt.y, R);
        const a = Math.min(0.17, lt.I * amp);
        g.addColorStop(0, `rgba(${lt.r},${lt.g},${lt.b},${a})`); g.addColorStop(0.45, `rgba(${lt.r},${lt.g},${lt.b},${a * 0.45})`); g.addColorStop(1, `rgba(${lt.r},${lt.g},${lt.b},0)`);
        t.fillStyle = g; t.fillRect(lt.x - R, lt.y - R, R * 2, R * 2);
    }
    t.globalCompositeOperation = 'destination-in';                                // свет остаётся только на самих домах
    const k = L.canvas.width / L.tileW;
    for (let x = -off; x < width; x += L.tileW) {
        const d0 = Math.max(0, x), d1 = Math.min(width, x + L.tileW);
        if (d1 <= d0) continue;
        t.drawImage(L.canvas, (d0 - x) * k, 0, (d1 - d0) * k, L.canvas.height, d0, y0, d1 - d0, L.H);
    }
    // на экран переносим только прямоугольник вокруг залпов, а не весь кадр
    let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
    for (const lt of lights) { bx0 = Math.min(bx0, lt.x - R); by0 = Math.min(by0, lt.y - R); bx1 = Math.max(bx1, lt.x + R); by1 = Math.max(by1, lt.y + R); }
    const px0 = Math.max(0, Math.floor((T.a * bx0 + T.e) / 3) * 3), py0 = Math.max(0, Math.floor((T.d * by0 + T.f) / 3) * 3);
    const px1 = Math.min(cv.width, Math.ceil((T.a * bx1 + T.e) / 3) * 3), py1 = Math.min(cv.height, Math.ceil((T.d * by1 + T.f) / 3) * 3);
    if (px1 > px0 && py1 > py0) {
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1;
        ctx.drawImage(fwTmpCv, px0 / 3, py0 / 3, (px1 - px0) / 3, (py1 - py0) / 3, px0, py0, px1 - px0, py1 - py0); ctx.restore();
    }
}

// мягкий ореол окна: радиальное пятно цвета окна, готовое один раз на цвет
const winGlowCache = {};
function winGlowSprite(rgb) {
    if (winGlowCache[rgb]) return winGlowCache[rgb];
    const S = 24, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d'), gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    gr.addColorStop(0, rgb); gr.addColorStop(0.45, rgb); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = 1; g.fillStyle = gr; g.fillRect(0, 0, S, S);
    g.globalCompositeOperation = 'destination-in';
    const m = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    m.addColorStop(0, 'rgba(0,0,0,0.9)'); m.addColorStop(0.5, 'rgba(0,0,0,0.35)'); m.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = m; g.fillRect(0, 0, S, S);
    return (winGlowCache[rgb] = c);
}
// Объёмные многоэтажки и подсветка окон первого города.
function cityBuildingLayer(i,far,tileW,h,S,preview=false) {
    const [ft,fb,nt,nb]=['#140627','#12051e','#190833','#150627'];
    const opts=far
        ? {far:true,minW:62,maxW:124,minH:i ? .52 : .68,maxH:1,top:ft,bottom:fb,gapMin:6,stepX:10,stepY:12,winW:3,winH:4,lit:.15,litA:i ? .55 : .42}
        : {minW:82,maxW:156,minH:.32,maxH:1,top:nt,bottom:nb,gapMin:8,stepX:12,stepY:15,winW:4,winH:5,lit:.18,litA:.72};
    // В городе без береговой линии ориентир — силуэт крыш. У миниатюр свой масштаб.
    const H=h*(!preview && !i ? (far ? .56 : .40) : (far ? .68 : .44));
    return {speed:far ? .10 : .22,tileW,H,...buildCityLayer(tileW,H,opts,S,(far?7:42)+i*153)};
}
// Видимость относится к текущему проходу крыши, а не к её холсту.
// Пересборка панорамы во время дождя не прерывает начатую прогулку.
const roofVisits=new WeakMap();
// Кошка на ближней крыше. Координаты лап относительно карниза, время в секундах.
function drawRoofCat(g,x,y,t,progress,mode,b){
 const k=.38, s=Math.sin,c=Math.cos;
 const ease=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
 const ledge=b.ledge, right=b.w-b.depth-10;
 const side=ledge?(ledge.x>right-ledge.x-ledge.w?-1:1):(mode%2?1:-1);
 const peer=!ledge && mode%3!==0;
 const edge=side<0?(peer?7:10):right+(peer?3:0);
 const center=ledge?ledge.x+ledge.w/2:b.w/2;
 const middle=ledge && mode%3!==0?center+side*Math.max(0,ledge.w/2-16):center;
 const land=ledge?(side<0?ledge.x-10:ledge.x+ledge.w+10):edge;
 const jump=ledge && mode%3!==0;
 const down=mode%3===2;
 // Отсчёт от отрыва задних лап. Длина прыжка не зависит от ширины экрана.
 const travel=(progress-.36)*(width+b.w);
 const phase=travel/(down?18:16);
 const u=jump?Math.max(0,Math.min(1,phase)):mode%3===0?0:ease((progress-.32)/.35);
 const blend=jump?(down?u:1-u):!ledge && mode%3!==0?u:0;
 const approach=jump&&!down?(edge-land)*(1-ease((travel+48)/39)):0;
 const dx=middle+((jump?land:edge)-middle)*blend+approach;
 const rise=ledge?ledge.h-b.depth*.125:0;
 const dy=-rise*(1-blend)-4*u*(1-u)*(jump?(down?9:13):0);
 // На опорной половине шага лапа смещается относительно корпуса со скоростью крыши.
 const distance=jump?-Math.abs(approach):Math.abs(dx-middle);
 const cycle=distance/(2*13.2*k);
 const gait=jump?ease(Math.abs(approach)/4):peer?ease(u/.12)*ease((1-u)/.12):0;
 const sit=jump?(down?1-ease((phase+.95)/.45):0)+ease((phase-1.6)/.65)
     :1-ease((u-.01)/.13)+(peer?ease((progress-.81)/.10):ease((u-.86)/.13));
 const lean=peer?ease((progress-.64)/.08)*(1-ease((progress-.79)/.08)):0;
 const crouch=jump?ease((phase+.49)/.32)-ease((phase+.17)/.2)
     +ease((phase-.94)/.19)-ease((phase-1.13)/.37):0;
 const air=jump?ease(phase/.17)*ease((1-phase)/.2):0;
 const reach=air*(1-ease(u/.62)), extend=air*ease((u-.45)/.42);
 const stride=cycle*Math.PI*2,breath=s(t*3)*.6;
 const ink='#07051a',lit='#726186',violet='#493966';
 function p(d,f,b,w=1){const a=new Path2D(d);if(f){g.fillStyle=f;g.fill(a)}if(b){g.strokeStyle=b;g.lineWidth=w;g.stroke(a)}}
 function e(x,y,a,b,f){g.beginPath();g.ellipse(x,y,a,b,0,0,Math.PI*2);g.fillStyle=f;g.fill()}
 g.save();g.translate(x+dx,y+dy);g.scale(k*(jump&&!down?side:-side),k);g.lineCap='round';g.lineJoin='round';
 // Тень остаётся на поверхности, лапы в воздухе не перебирают.
 const onTop=ledge && dx>=ledge.x && dx<=ledge.x+ledge.w;
 g.save();g.globalAlpha*=1-air;
 e(1,((onTop?-rise:0)-dy)/k,23-sit*6,1.8,'#080319a8');g.restore();
 const bob=.82*s(stride*2)*gait;
 const hip=10-sit*3,hy=-19+sit*10+bob+7*crouch+4*reach-5*extend;
 const shoulder=-11+sit*6-6*air-3*lean,sy=-20-6*sit+bob+breath+7*crouch-7*reach+4*extend+4*lean;
 const wave=s(t*2.35),wave2=c(t*2.35-.8);
 const tx=hip+18+sit*6+wave*4,ty=hy-17+sit*15+wave2*3+12*reach-7*extend;
 const endX=tx+8+wave2*5+sit*4,endY=ty-8+sit*7+6*wave;
 const tail='M'+hip+' '+hy+' C'+(hip+19)+' '+(hy+sit*14-4)+' '+(tx-8)+' '+(ty+10)+' '+tx+' '+ty+' S'+(endX+6)+' '+(endY+6)+' '+endX+' '+endY;
 g.save();g.translate(0,-.8);p(tail,null,lit,5.45);g.restore();p(tail,null,ink,6.6);p(tail,null,'#211934',3.3);
 function leg(back,far){
  const u=(16+cycle+(back ? .22:0)+(far ? .5:0))%1;
  const step=u<.5?u*2:1-ease((u-.5)*2),lift=u<.5?0:gait*s((u-.5)*2*Math.PI)**2;
  const a=back?hip:shoulder,b=back?hy:sy;
  const planted=a+(step-.5)*13.2*gait+(far?-2:2)+sit*(back?-7:0)+(back?0:3*lean);
  const fx=planted*(1-air)+(back?hip-4:shoulder-11)*air+(back?22*reach:-8*reach);
  const fy=-2-(back?8*air+6*extend:5*air+12*reach)-4.1*lift;
  const fill=far?'#090619':'#151027';
  if(back && sit>.01){
   g.save();g.globalAlpha*=1-sit;
  }
  const d=back?'M'+a+' '+b+' q'+(-9+15*reach)+' 5 '+(-4+13*reach)+' 9 L'+(fx+3)+' '+(fy-4)+' L'+fx+' '+fy:'M'+a+' '+b+' Q'+(a+2+3*lift)+' '+((b+fy)*.5)+' '+(fx+lift)+' '+(fy-2)+' L'+fx+' '+fy;
  p(d,null,ink,5.3);p(d,null,fill,3.85);
  g.save();g.translate(fx,fy);g.rotate(-.27*lift+.18*air);
  e(-1,0,3.65,2.18,ink);e(-1,-.28,3.06,1.6,fill);
  if(!far)p('M-3.8 0 Q-3 -1.65 -1.4 -1.45 M-2.1 .25l.32 -.8',null,'#796391',.65);
  g.restore();
  if(back && sit>.01)g.restore();

 }
 leg(false,true);leg(true,true);
 const d='M'+(shoulder-6)+' '+sy+' Q'+shoulder+' '+(sy-10)+' '+(shoulder+7)+' '+(sy-7)+' C'+(hip+2)+' '+(sy-4)+' '+(hip+12)+' '+(hy-12)+' '+(hip+10)+' '+(hy+2)+' Q'+(hip+9)+' '+(hy+10)+' '+(hip-4)+' '+(hy+8)+' Q'+shoulder+' '+(sy+12)+' '+(shoulder-6)+' '+sy+'Z';
 const grad=g.createLinearGradient(0,sy-7,0,hy+7);grad.addColorStop(0,'#37294e');grad.addColorStop(.4,'#161129');grad.addColorStop(1,ink);
 p(d,grad,ink,1.6);
 p('M'+(shoulder+6)+' '+(sy-6.5)+' C'+(hip+2)+' '+(sy-4)+' '+(hip+10)+' '+(hy-12)+' '+(hip+10)+' '+hy,null,lit,.72);
 p('M'+(shoulder-3)+' '+(sy+5)+' q2 3 5 2 l-1.6 2 4.5 -1.5',null,'#594870',.84);
 leg(true,false);
 e(hip-1,hy+.2,8.5,7.4,'#19132e');
 if(sit){g.save();g.globalAlpha*=sit;p('M-3 -1 Q-2 -5 5 -4 Q12 -3 13 -7 Q14 0 7 0 H-3Z','#261b3b',ink,1);p('M-2 -1.6 Q-1 -3 1 -3',null,lit,.7);g.restore()}
 p('M'+(hip-8)+' '+(hy+4)+' q-2 -10 8 -10',null,violet,1.1);
 leg(false,false);
 if(sit){g.save();g.globalAlpha*=sit;p('M-9 -16l4 4 1 -2 2 3 2 -5 -5 1Z','#46365a');g.restore()}
 // Если дождь застал кота уже на крыше, капли держатся на спине и бедре.
 rainBead(g,hip+.4,hy-4.4,1.53,t+.53,-1.2,6.6);
 rainBead(g,(shoulder+hip)*.5,(sy+hy)*.5-3.1,1.31,t+1.23,.4,4.1);
 // Голова остаётся почти вертикальной. У края наклоняем шею, на сову переводим взгляд.
 const facing=jump&&!down?side:-side;
 const focus=sit*(1-lean);
 const gazeX=focus*Math.tanh((owl.x-x-dx)*facing/90);
 const gazeY=focus*Math.tanh((owl.y-y-dy)/130);
 g.translate(shoulder-3+sit*3-5*lean,sy-7-sit*2+5*lean+2*gazeY);
 g.rotate(.025*s(t*4)-.19*lean-.06*gazeY);
 const twitch=2.6*Math.pow(Math.max(0,s(t*5)),18);
 p('M-11 0 Q-13 -6 -12 -15 L-5 -10 Q0 -11 5 -9 L'+(13+twitch)+' -14 L12 -2 Q14 3 12 5 L14 5 Q10 10 2 11 L1 13 L-2 11 Q-10 10 -13 5 L-11 5 Q-13 3 -11 0Z',gradHead(),ink,1.5);
 function gradHead(){let a=g.createLinearGradient(-5,9,7,-10);a.addColorStop(0,ink);a.addColorStop(.65,'#19132b');a.addColorStop(1,'#433459');return a}
 p('M-12 -14 L-5 -9.5 Q0 -11 5 -9 L'+(13+twitch)+' -14 L12 -3 Q14 2 12 4',null,lit,.78);
 p('M-10 -11 L-6 -7 L-10 -5Z M7 -6 L11 -10 L10 -4Z','#79445f');
 g.translate(-2.8*(1-focus)+2.4*gazeX,2.4*lean+1.6*gazeY);
 const blinkTime=t%8;
 const blink=1-Math.max(0,1-Math.abs(blinkTime-2.37)*10,1-Math.abs(blinkTime-5.7)*9,1-Math.abs(blinkTime-7.15)*11);
 for(let side of [-1,1]){
  g.save();g.translate(side*5.25,.1);g.rotate(-side*.16);g.scale(side<0 ? .85+focus*.15:1,.08+.92*blink);
  const glow=g.createRadialGradient(0,0,1,0,0,7);glow.addColorStop(0,'#ff162a63');glow.addColorStop(1,'#ff003300');e(0,0,7,7,glow);
  p('M-4 -1Q-.3 -4 4 -1 Q2 5 -2 2 Q-4 1 -4 -1Z','#cb3544','#7f1029',.65);
  p('M-3.4 -.8 Q-.4 -3.2 3.2 -.8 Q0 1 -3.4 -.8','#f37359');
  g.translate(1.65*gazeX-.5*lean,gazeY+.95*lean);
  e(-.6,-.1,.84,2.05,ink);e(.6,-1,.72,.72,'#ff9893');g.restore();
 }
 p('M-1.7 3Q0 2.4 1.7 3L0 4.5Z','#b77595');
 p('M0 4.5q-1 2 -2.7 1M0 4.5q1 2 2.7 1M-6 4l-7 -.7M-6 5l-7 1.6M6 4l8 -1M6 5l8 1.6',null,'#89739f',.55);
 g.restore()
}

function patrolReflection(layer,off,t){
    if(!(t>=0&&t<encounters.streetDuration)||!gameActive||tutorialSession||route.current!==0||goalMotion.matches)return;
    const u=t/encounters.streetDuration,x=(width+180)*encounters.streetPosition(t)-90;
    // Источник у улицы, за ближним рядом. На стекле отражение уже, чем на стене.
    const y=height*.835, rise=height*.18, span=Math.min(138,rise*1.14);
    const kind=encounters.streetKind;
    const middle=Math.max(0,Math.min(3,t-3));
    const turns=kind===2?1.12*t+1.24*middle:kind===1?1.58*t-.54*middle:1.25*t+.82*middle;
    const phase=2*Math.PI*turns;
    const pulse=.5+.5*Math.sin(phase),pass=Math.sin(Math.PI*u)**2;
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    for(const side of [-1,1]){
        const cx=x+side*22, rgb=side<0?'255,30,51':'35,100,255';
        const power=.74*pass*(.08+.92*(side<0?pulse:1-pulse));
        ctx.save();
        ctx.translate(cx,y);
        ctx.scale(span,rise);
        const light=ctx.createRadialGradient(0,0,0,0,0,1);
        light.addColorStop(0,'rgba('+rgb+',.61)');
        light.addColorStop(.32,'rgba('+rgb+',.32)');
        light.addColorStop(.69,'rgba('+rgb+',.085)');
        light.addColorStop(1,'rgba('+rgb+',0)');
        ctx.fillStyle=light;
        for(let start=-off;start<width;start+=layer.tileW){
            for(const b of layer.bodies){
                const left=start+b.x;
                if(left+b.w<cx-span||left>cx+span)continue;
                // Та же проекция, что у slab. Торец светлеет, когда машина выходит из-за угла.
                const front=(left-cx)/span,end=front+b.w/span,corner=end-b.depth/span;
                const top=(height-b.h-y)/rise,back=top-b.depth*.25/rise;
                const intensity=power*(.64+.32*((b.seed>>>0)%17)/16);
                ctx.globalAlpha=intensity;
                ctx.fillRect(front,top,corner-front,1-top);
                const facing=.5-.5*Math.tanh(corner*3);
                ctx.globalAlpha=intensity*(.21+.52*facing);
                ctx.beginPath();
                ctx.moveTo(corner,top);ctx.lineTo(end,back);
                ctx.lineTo(end,1);ctx.lineTo(corner,1);ctx.fill();
                ctx.globalAlpha=intensity*(.13+.14*facing);
                ctx.fillRect(corner-.65/span,top,1.3/span,1-top);
                ctx.fillRect(front,top,(corner-front),1.5/rise);
            }
        }
        ctx.restore();
        ctx.fillStyle=side<0?'#ff5362':'#659fff';
        for(const w of layer.windows){
            const wy=height-layer.H+w.y,dy=(wy-y)/rise;
            if(dy < -.82||dy>.2||w.a>.1)continue;
            for(let sx=w.x-off;sx<width;sx+=layer.tileW){
                const dx=(sx-cx)/span;
                const glint=1-3.8*dx*dx-1.6*dy*dy;
                if(glint<=0)continue;
                ctx.globalAlpha=power*.48*glint*glint;
                ctx.fillRect(sx,wy+w.h-1,w.w,1);
            }
        }
    }
    ctx.restore();
}
// У ближней панорамы непрозрачные фасады. Таблица строится один раз
// на ленту. Зазор оставляет видимыми карнизы, швы и край фильтрации.
function cityOccluders(layer){
    if(!layer.columns){
        const columns=new Array(layer.tileW);
        for(const b of layer.bodies)columns.fill(b,Math.ceil(b.x),Math.floor(b.x+b.w));
        layer.columns=columns;
    }
    return layer.columns;
}
// Дымка однородна по горизонтали. Сохраняем каждую физическую строку
// с исходной прозрачностью, не смешивая её заранее с движущимся городом.
let mistBands=new WeakMap();
function fillMist(gradient,top,span) {
    ctx.fillStyle=gradient;
    const m=clipSpriteMargins && ctx.getTransform(), h=ctx.canvas.height;
    if(!m || m.b || m.c || m.e || m.f || m.d<=0 ||
       Math.abs(m.a*width-ctx.canvas.width)>.001 || Math.abs(m.d*height-h)>.001 ||
       ctx.globalCompositeOperation!=='source-over' || ctx.shadowBlur || (ctx.filter && ctx.filter!=='none')){
        ctx.fillRect(0,top,width,span);
        return;
    }
    let band=mistBands.get(gradient);
    if(!band){
        band=document.createElement('canvas');
        band.width=8;
        band.addEventListener('contextrestored',()=>{band.scale=null});
        mistBands.set(gradient,band);
    }
    const g=band.getContext('2d');
    if(!g || g.isContextLost?.()){
        ctx.fillRect(0,top,width,span);
        return;
    }
    if(band.height!==h || band.scale!==m.d || band.opacity!==ctx.globalAlpha || band.top!==top || band.span!==span){
        if(band.height!==h)band.height=h;
        g.resetTransform();
        g.clearRect(0,0,8,h);
        g.setTransform(1,0,0,m.d,0,0);
        g.globalAlpha=ctx.globalAlpha;
        g.fillStyle=gradient;
        g.fillRect(0,top,8,span);
        band.scale=m.d;
        band.opacity=ctx.globalAlpha;
        band.top=top;
        band.span=span;
    }
    const y=Math.floor(top*m.d);
    ctx.save();
    ctx.resetTransform();
    ctx.globalAlpha=1;
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(band,0,y,8,h-y,0,y,ctx.canvas.width,h-y);
    ctx.restore();
}
function drawCity() {
    const S = Math.max(1, viewScale * renderScale);
    const i = tutorialSession ? 0 : route.current;
    if(drawCity.sceneIndex!==i){
        drawCity.sceneIndex=i;
        if(activeNight && activeNight.id!==CITIES[i].scene) activeNight=null;
        if(i!==1){cityPictures.delete('pier');nightPark.release()}
        if(!i)routeGates.release();
        if(i!==2) cityPictures.delete('2:false:true');
    }
    if(i) {
        // У панорам уже есть своя застройка и вода. Не строим поверх них
        // старый город и не тратим кадр на подсветку невидимых окон.
        if (citySprites?.length) { citySprites=[]; citySpritesKey=''; repaintCity=false; }
        if (i===2) drawRouteSky(true);
        else {updateDrawFireworks();drawRouteLandmark(i);}
        shadeRouteBackground(ctx,i,width,height,stormCover);
        return;
    }
    const key = `${Math.round(height)}|${S.toFixed(2)}|${gfxQuality}|${i}`;
    if (repaintCity || !citySprites || citySpritesKey !== key) {
        const previous = repaintCity && citySpritesKey === key ? citySprites : null;
        repaintCity=false;
        citySpritesKey = key;
        const tileW = 1400;
        // дома крупнее и реже; цвета к низу теплеют — в тон свечения города у горизонта
        citySprites = [];
        if (gfxQuality !== 'low') citySprites.push(cityBuildingLayer(i,true,tileW,height,S));
        citySprites.push(cityBuildingLayer(i,false,tileW,height,S));
        // Фасады статичны, а свет в каждом окне к моменту паузы уже мог измениться.
        if (previous) citySprites.forEach((layer, n) => {
            const old=previous[n];
            if (!old || old.windows.length!==layer.windows.length) return;
            layer.windows=old.windows;
            layer.wrapped=old.wrapped;
        });
    }
    // Как в исходном городе, свет равномерный по ширине. К финишу
    // фиолетовая дымка за крышами и на фасадах немного теплеет.
    const progress=tutorialSession||window.__booting?0:Math.min(1,getTotalCollectedThemes()/TOTAL_THEMES);
    const heat=Math.round(progress*progress*(3-2*progress)*80)/80;
    let mist=drawCity.mist;
    if(!mist||mist.h!==height||mist.heat!==heat){
        const gradient=(start,alpha,red,green,blue)=>{
            const shade=ctx.createLinearGradient(0,height*start,0,height);
            const c=[red+(234-red)*heat,green+(86-green)*heat,blue+(110-blue)*heat].map(Math.round).join(',');
            shade.addColorStop(0,'rgba('+c+',0)');
            shade.addColorStop(.52,'rgba('+c+','+alpha*.37+')');
            shade.addColorStop(1,'rgba('+c+','+alpha+')');
            return shade;
        };
        mist=drawCity.mist={h:height,heat,
            sky:gradient(.43,.139+.021*heat,187,94,225),
            far:gradient(.44,.082,171,87,227),
            near:gradient(.64,.046,186,95,210)};
    }
    fillMist(mist.sky,height*.43,height*.57);
    encounters.sky();
    const fwL = fireworks.length ? fwLightsNow() : [];
    citySprites.forEach((L, li) => {
        const off = ((cityOffset * L.speed) % L.tileW + L.tileW) % L.tileW;
        const y0 = height - L.H;
        {
            // рисуем только видимый кусок ленты — заметно быстрее
            const k = L.canvas.width / L.tileW;
            ctx.globalAlpha = 1;   // все дома непрозрачные — звёзды сквозь них не видны
            const moonLit = moonPhase > 0 ? Math.max(0, Math.min(1, (moonPhase - 0.06) / 0.94)) : 0;
            for (let x = -off; x < width; x += L.tileW) {
                const d0 = Math.max(0, x), d1 = Math.min(width, x + L.tileW);
                if (d1 <= d0) continue;
                ctx.drawImage(L.canvas, (d0 - x) * k, 0, (d1 - d0) * k, L.canvas.height, d0, y0, d1 - d0, L.H);
            }
            // луна освещает город: у луны дома светлее, чем дальше — тем темнее (плавно, полосами по ширине);
            // с ростом луны свет сильнее и шире, в дождь — слабее
            {
                const mp = window.__moonPos, mxL = mp ? mp[0] + mp[2] / 2 : width * 0.66;
                const rainK = (typeof stormCover === 'number' && typeof stormSmooth === 'function') ? stormSmooth(0.2, 1, stormCover) : 0;
                // Лунный свет и зарница складываются в одном проходе lighter.
                const flashK = L.bodies ? STORM.cityF || 0 : 0;
                const lightning = rainK * (.55 + .45 * Math.min(1,STORM.wet || 0)) >= .01 && flashK > .01
                    ? .07 * flashK * (li === 0 && citySprites.length > 1 ? .7 : 1) : 0;
                const Rl = 240 + 320 * moonLit, base = 0.3 * moonLit, near = 0.07 + 0.1 * moonLit, dk = 1 - 0.35 * rainK;
                if ((base + near) * dk > 0.01 && gfxQuality !== 'low') {
                    ctx.globalCompositeOperation = 'lighter';
                    const N = gfxQuality === 'high' ? 24 : Math.max(12, Math.min(24, Math.ceil(width / 40))), sw = width / N;
                    for (let i = 0; i < N; i++) {
                        const sx0 = Math.round(i * sw), sx1 = Math.round((i + 1) * sw), cxs = (sx0 + sx1) / 2, dd = (cxs - mxL) / Rl, spot = Math.exp(-dd * dd);
                        const a = lightning + dk * (base * (0.5 + 0.5 * spot) + near * spot);
                        if (a < 0.004) continue;
                        ctx.globalAlpha = Math.min(1, a);
                        for (let x = -off; x < width; x += L.tileW) {
                            const d0 = Math.max(sx0, x), d1 = Math.min(sx1, x + L.tileW);
                            if (d1 <= d0) continue;
                            ctx.drawImage(L.canvas, (d0 - x) * k, 0, (d1 - d0) * k, L.canvas.height, d0, y0, d1 - d0, L.H);
                        }
                    }
                    ctx.globalAlpha = 1;
                } else if (moonLit > 0.04 || lightning) {   // слабая графика — как раньше, ровно
                    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = lightning + (moonLit > .04 ? .3 * moonLit : 0);
                    for (let x = -off; x < width; x += L.tileW) {
                        const d0 = Math.max(0, x), d1 = Math.min(width, x + L.tileW);
                        if (d1 > d0) ctx.drawImage(L.canvas, (d0 - x) * k, 0, (d1 - d0) * k, L.canvas.height, d0, y0, d1 - d0, L.H);
                    }
                }
            }
            ctx.globalCompositeOperation = 'source-over';
            // ШАЗАМ: город чуть смазан скоростью — два полупрозрачных «следа» позади домов
            const sb = (typeof SHZ !== 'undefined') ? SHZ.blur : 0;
            if (sb > 0.03) {
                for (const [gx, ga] of [[6 + 6 * li, 0.22], [14 + 10 * li, 0.1]]) {
                    ctx.globalAlpha = ga * sb;
                    for (let x = -off; x < width; x += L.tileW) {
                        const d0 = Math.max(0, x), d1 = Math.min(width, x + L.tileW);
                        if (d1 <= d0) continue;
                        ctx.drawImage(L.canvas, (d0 - x) * k, 0, (d1 - d0) * k, L.canvas.height, d0 + gx * sb, y0, d1 - d0, L.H);
                    }
                }
            }
            ctx.globalAlpha = 1;
            // Облака рассеивают свет. Молния освещает те же плоскости, без второй линии карниза.
            const mp=window.__moonPos, mx=mp ? mp[0]+mp[2]/2 : width*.66;
            const layerLight = li===0 && citySprites.length>1 ? .75 : 1;
            const cloud=stormSmooth(.1,.85,stormCover);
            const flash=Math.max(STORM.cityF || 0, STORM.flash || 0);
            const cold=Math.min(1,cloud+flash);
            const tint=[217-23*cold,198+13*cold,255].join(",");
            for (let x=-off;x<width;x+=L.tileW) {
                for (const bd of L.bodies) {
                    const left=x+bd.x, right=left+bd.w, edge=right-bd.depth;
                    // Учитываем полпикселя фильтрации края закешированного слоя.
                    const rim=right+.55/k;
                    if (right<0 || left>width) continue;
                    const top=height-bd.h, rise=bd.depth*.25;
                    const distance=(mx-edge)/(150+260*moonLit);
                    const moon=Math.exp(-distance*distance)*Math.min(1,Math.max(0,(mx-edge+6)/70));
                    const direct=(moon*(.05+.021*moonLit)+.014*moonLit)*(1-.83*cloud);
                    const diffuse=cloud*(.036+.018*moon);
                    const bolt=flash*(.10+.28*Math.exp(-Math.abs(edge-STORM.flashX)/250));
                    const light=(direct+diffuse+bolt)*layerLight;
                    if(light<.003)continue;
                    const shade=ctx.createLinearGradient(0,top,0,top+Math.min(180,bd.h));
                    shade.addColorStop(0,'rgba('+tint+','+light+')');
                    shade.addColorStop(1,'rgba('+tint+','+(direct*.44+diffuse*.72+bolt*.78)*layerLight+')');
                    ctx.fillStyle=shade;
                    ctx.beginPath();ctx.moveTo(edge,top);ctx.lineTo(rim,top-rise);
                    ctx.lineTo(rim,height);ctx.lineTo(edge,height);ctx.fill();
                    ctx.fillRect(left,top,edge-left,1.55);
                    if (bolt>.005) {
                        ctx.fillStyle='rgba(205,225,255,'+bolt*layerLight+')';
                        ctx.beginPath();ctx.moveTo(left,top);ctx.lineTo(left+bd.depth,top-rise);
                        ctx.lineTo(right,top-rise);ctx.lineTo(edge,top);ctx.fill();
                    }
                }
            }
            if (window.__stormRims && stormCover > 0.02) stormCityLayerLight(L, li, off, y0);   // в дождь: засветы от луны на крышах и стенах (до ближнего слоя — не ложатся поверх него)
        }
        // Стёкла, огни и кошка остаются чёткими поверх дымки.
        const far=li<citySprites.length-1;
        const top=height*(far?.44:.64);
        fillMist(far?mist.far:mist.near,top,height-top);
        if(far)patrolReflection(L,off,encounters.streetTime);
        // жизнь в окнах: свет то загорается, то гаснет, плавно
        for (let t = 0; t < 2; t++) {
            const wn = L.windows[Math.floor(Math.random() * L.windows.length)];
            if (wn && Math.random() < 0.06 * dtMult) wn.on = !wn.on;
        }
        // окна мягко светятся (ореол из готовой картинки, режим «свет»); в дождь — чуть сильнее, город будто подсвечен
        const wRain = (typeof stormCover === 'number' && typeof stormSmooth === 'function') ? stormSmooth(0.2, 1, stormCover) : 0;
        const wGlow = (li > 0 ? 0.95 : 0.65) * (1 + 1.2 * wRain), wCore = 1.15 + 0.5 * wRain, wPad = li > 0 ? 6 : 4;
        const near=far?citySprites[li+1]:null;
        const cover=near&&cityOccluders(near);
        const shift=near?((cityOffset*near.speed)%near.tileW+near.tileW)%near.tileW:0;
        const glowL = L.glowBuffer ||= [];
        let used = 0;
        for (let wl = 0; wl < 2; wl++) { const arr = wl ? L.wrapped : L.windows; if (!arr) continue;   // без склейки массивов каждый кадр (меньше мусора в памяти)
        for (let wi = 0; wi < arr.length; wi++) { const wn = arr[wi];
            const src = wn.twin || wn;
            if (!wn.twin) {
                const target = src.on ? src.maxA : 0;
                src.a += (target - src.a) * Math.min(1, 0.05 * dtMult);
            }
            if (src.a < 0.02) continue;
            for (let x = -off; x < width; x += L.tileW) {
                const sx = x + wn.x;
                if (sx < -5 || sx > width + 5) continue;
                // Яркость обновляем и за стеной. Пропускаем только отрисовку
                // окна, если весь ореол с запасом перекрыт соседним слоем.
                if(cover&&sx>wPad+3&&sx+wn.w+wPad+3<width&&wn.y+wn.h+wPad+3<L.H){
                    const lx=(sx+shift)%near.tileW, face=cover[Math.floor(lx)];
                    if(face&&lx-wPad-3>face.x&&lx+wn.w+wPad+3<face.x+face.w&&L.H-wn.y+wPad+3<face.h)continue;
                }
                ctx.fillStyle = src.rgb;
                if (li > 0) {   // мягкий ореол только у ближних окон
                    ctx.globalAlpha = src.a * 0.18;
                    ctx.fillRect(sx - 1.2, y0 + wn.y - 1.2, wn.w + 2.4, wn.h + 2.4);
                }
                ctx.globalAlpha = Math.min(1, src.a * wCore);
                ctx.fillRect(sx, y0 + wn.y, wn.w, wn.h);
                if (gfxQuality !== 'low') {
                    glowL[used++] = sx; glowL[used++] = y0 + wn.y;
                    glowL[used++] = wn.w; glowL[used++] = wn.h; glowL[used++] = src.a;
                }
            }
        } }
        if (used) {   // ореолы — одним проходом поверх
            ctx.globalCompositeOperation = 'lighter';
            const glow = winGlowSprite('rgb(255,196,118)');
            for (let i = 0; i < used; i += 5) {
                ctx.globalAlpha = Math.min(1, glowL[i + 4] * wGlow);
                ctx.drawImage(glow, glowL[i] - wPad, glowL[i + 1] - wPad, glowL[i + 2] + wPad * 2, glowL[i + 3] + wPad * 2);
            }
            ctx.globalCompositeOperation = 'source-over';
        }
        ctx.globalAlpha = 1;
        if (fwL.length) fwGlowLayer(L, off, y0, fwL, li === 0 && citySprites.length > 1);   // залпы подсвечивают дома
        // красные лампы на шпилях мигают, каждая в своём ритме
        if (L.beacons && L.beacons.length) {
            ctx.fillStyle = '#FF4B4B';
            for (const bc of L.beacons) {
                const pulse = 0.12 + 0.88 * Math.pow(Math.max(0, Math.sin(frame * 0.04 + bc.ph)), 5);
                for (let x = -off; x < width; x += L.tileW) {
                    const sx = x + bc.x;
                    if (sx < -6 || sx > width + 6) continue;
                    ctx.globalAlpha = pulse * 0.22;
                    ctx.beginPath(); ctx.arc(sx, y0 + bc.y, li === 0 ? 3.6 : 4.6, 0, Math.PI * 2); ctx.fill();
                    ctx.globalAlpha = pulse * 0.95;
                    ctx.beginPath(); ctx.arc(sx, y0 + bc.y, li === 0 ? 1.1 : 1.5, 0, Math.PI * 2); ctx.fill();
                }
            }
        }
        ctx.globalAlpha = 1;
        if (L.catRoof.length && gameActive && !tutorialSession) {
            for(const b of L.catRoof)for(let x=b.x-off;x<width;x+=L.tileW){
                if(x+b.w<0)continue;
                const lap=Math.round((cityOffset*L.speed+x-b.x)/L.tileW);
                if(lap%2 || b!==L.catRoof[Math.abs(lap/2)%L.catRoof.length])continue;
                // Погода решает, выйдет ли кошка, только при появлении крыши.
                let weather=roofVisits.get(collected);
                const uid=collected.quiz?.uid;
                if (weather?.lap!==lap || weather.seed!==b.seed || weather.uid!==uid) {
                    weather={uid,lap,seed:b.seed,visible:stormRainK(Math.max(0,stormIntensity))===0};
                    roofVisits.set(collected,weather);
                }
                if (!weather.visible) continue;
                // На плоской крыше чередуем подход к краю и наблюдение за совой.
                const visit=Math.floor(Math.abs(lap/2)/L.catRoof.length);
                const mode=b.ledge?Math.abs(lap/2+1)%6:(visit%2?3:5);
                if(!weather.called && x+b.w*.5<width*.72 && x+b.w*.5>width*.22 && !flightHeld && !waitingFirstTap){
                    weather.called=true;
                    if(cityRng((b.seed|0)^Math.imul(lap+1,17431)^(collected.quiz?.origin||0))()<.38)AudioFX.playLake('cat');
                }
                drawRoofCat(ctx,x,height-b.h-b.depth*.125,frame/60,(width-x)/(width+b.w),mode,b);
            }
        }
        if (li === citySprites.length - 2) updateDrawFireworks();   // фейерверки — за ближним городом
    });
    if (citySprites.length === 1) updateDrawFireworks();
}

let moonSprite = null;
let moonPhase = -1, moonRendered = -1;   // фаза луны: доля освещённой части (0.06 — тонкий серп … 1 — полнолуние)
// Фаза луны растёт вместе с прогрессом сложности: от тонкого серпа в начале до полной луны к концу
// Один случайный момент ночи на всю загрузку, включая поворот экрана.
const loadingMoonPhase = .06 + .94 * Math.random();
function moonPhaseTarget() {
    if (tutorialSession) return tutorialSession.lunarPhase??.06;
    if (window.__booting) return loadingMoonPhase;
    const lastLevelStart = (DIFF_LEVELS.length - 1) / DIFF_LEVELS.length;
    const progress = Math.min(1, getTotalCollectedThemes() / TOTAL_THEMES / lastLevelStart);
    const target = .06 + .94 * progress;
    // Общая кривая с появлением логотипа. Высота и фаза меняются вместе.
    const transition = window.__logoDrop;
    return transition ? loadingMoonPhase + (target - loadingMoonPhase) * transition.kp : target;
}
function drawMoon(skyDrop=0) {
    const moonRadius = 40;
    const moonX = width > height * 1.15 ? width - 96 : Math.min(width - (route.current===1?80:64), Math.max(416, width * 2 / 3));   // на ПК — у самого края, как на телефоне, не наезжает на логотип
    // В полёте луна поднимается с ростом сложности.
    const target = moonPhaseTarget();
    const menu = drawMoon.menu ||= document.getElementById('startScreen');
    const inMenu = !!menu && !menu.classList.contains('hidden');
    if (moonPhase < 0 || inMenu || window.__booting || window.__logoDrop || (tutorialSession && !tutorialSession.lunarReady) ||
        drawMoon.__menu !== inMenu || target < moonPhase - .05) moonPhase = target;
    else moonPhase += (target - moonPhase) * Math.min(1, .02 * dtMult);
    if(tutorialSession)tutorialSession.lunarReady=true;
    drawMoon.__menu = inMenu;
    const rr = Math.max(0, Math.min(1, (moonPhase - 0.06) / 0.94)), re = rr * rr * (3 - 2 * rr);
    const park=route.current===1&&!tutorialSession;
    const rise=height*(park?.311:.455);
    const moonY = tutorialSession ? Math.round(Math.min(130,height*.3)) : Math.round(rise + (130 - rise) * re);
    const half = Math.ceil(moonRadius * 2.8) + 2;
    const S = Math.max(1, viewScale * renderScale);
    if(drawMoon.map!==route.current){moonRendered=-1;drawMoon.map=route.current}
    // луна перерисовывается, когда фаза заметно сдвинулась (шаг 0,007 — раньше 0,003: после каждой темы луна перерисовывалась 4–5 раз подряд,
    // и каждая перерисовка с большим мягким свечением давала подёргивание). Холст луны используется повторно, новый не создаётся
    if ((route.current!==1||tutorialSession) && (!moonSprite || Math.abs(moonPhase - moonRendered) > 0.007 || (Math.abs(target - moonPhase) < 0.0005 && Math.abs(moonPhase - moonRendered) > 0.0005))) {
        moonRendered = moonPhase;
        moonSprite = moonBuild(moonPhase, half, S, [null,null,MOON_COL.ice,MOON_COL.forest,MOON_COL.jungle,MOON_COL.dunes][route.current]||MOON_COL.y, moonSprite);
        moonSpriteW = null;   // белая луна перерисуется, когда понадобится
    }
    // в дождь луна плавно белеет (бело-серая, с кратерами), после дождя снова желтеет
    const wk = !citySand() && (typeof stormCover === 'number' && typeof stormSmooth === 'function') ? stormSmooth(0.1, 0.85, stormCover) : 0;
    if ((route.current!==1||tutorialSession) && wk > 0.01 && (!moonSpriteW || moonSpriteW.__f !== moonRendered)) { moonSpriteW = moonBuild(moonRendered, half, S, MOON_COL.w, moonSpriteW); moonSpriteW.__f = moonRendered; }
    window.__moonWhite = wk;
    const parkHome=park&&inMenu;
    const x=parkHome?width*.744:moonX-(park?6:0);
    const y=parkHome?height*(width/height>.516?.141:.155):moonY;
    const size=half*2*(parkHome?Math.max(.49,Math.min(.82,height/Math.max(1,width)*.86-1.03)):1);
    if(park&&skyDrop>0){
        // До смешения слоёв доводим Сатурн до той же точки в небе.
        // Вычитаем смещение города, чтобы планета не падала вместе с домами.
        const k=SkyFlight.current(),scale=height/844,span=Math.max(390,width/scale);
        const dest=skyMoon.planet(span,k.distance/182+(k.coast||0));
        const u=Math.min(1,skyDrop/(height*.96*.415)),blend=u*u*(3-2*u);
        const px=x+((width-span*scale)/2+dest.x*scale-x)*blend;
        const py=y+(dest.y*scale-y)*blend-skyDrop;
        const side=size+(dest.size*scale-size)*blend;
        ctx.drawImage(parkPlanetSprite(),px-side/2,py-side/2,side,side);
        window.__moonPos=[px-side/2,py-side/2,side];
        return;
    }
    moonDrawAt(x - size/2, y - size/2, size, citySand()?1-.55*stormCover:1);
    window.__moonPos = [x - size/2, y - size/2, size];
}
// луна на холсте: жёлтая, сверху — белая с силой «дождя»
function parkPlanetSprite() {
    if (parkPlanetSprite.image) return parkPlanetSprite.image;
    parkPlanetSprite.image=makeSprite(228,228,3,g=>{
        g.translate(114,114);
        g.rotate(-.388);
        const tau=Math.PI*2;
        function gradient(f,colors){
            colors.forEach(([stop,color])=>f.addColorStop(stop,color));
            return f;
        }
        function halo(x,y,r,c,a){
            g.save();
            g.globalAlpha*=a;
            g.fillStyle=gradient(g.createRadialGradient(x,y,0,x,y,r),[[0,c],[.32,c+'8c'],[.7,c+'24'],[1,c+'00']]);
            g.fillRect(x-r,y-r,2*r,2*r);
            g.restore();
        }
        const ice=gradient(g.createLinearGradient(-71,12,70,-10),
            [[0,'#6d87ec'],[.12,'#b3b4f9'],[.31,'#69569d'],[.43,'#7864a0'],[.75,'#e1acbd'],[.87,'#ffdea6'],[1,'#ae91ec']]);
        // Кольцо рисуем целиком. Планета закрывает дальний полукруг, без стыков на обоих краях.
        function ring(){
            g.save();
            g.beginPath();
            g.rect(-77,-40,154,80);
            g.moveTo(-40,0);g.arc(0,0,40,Math.PI,tau);g.closePath();
            g.clip('evenodd');
            g.fillStyle=ice;
            for(const [inner,outer,v] of [[47,51,.24],[51,53,.42],[53,57.5,.9],[57.5,59,.54],
                [59,62,.93],[64,65.1,.69],[65.1,68,.44],[69,69.8,.72]]){
                g.beginPath();
                g.ellipse(0,0,outer,outer*.33,0,0,tau);g.closePath();
                g.moveTo(inner,0);
                g.ellipse(0,0,inner,inner*.33,0,0,tau);g.closePath();
                g.globalAlpha=v;g.fill('evenodd');
            }
            g.globalAlpha=.55;
            g.strokeStyle='#ffeed3';g.lineWidth=.55;
            g.beginPath();g.ellipse(0,0,61.8,20.4,0,0,tau);g.closePath();g.stroke();
            // Плавно уводим дальний край в тень, не деля свет на две половины.
            g.globalAlpha=1;
            g.fillStyle=gradient(g.createLinearGradient(0,-24,0,5),
                [[0,'#1b174762'],[.43,'#19133857'],[.8,'#25163717'],[1,'#29134000']]);
            g.beginPath();
            g.ellipse(0,0,69.8,69.8*.33,0,0,tau);g.closePath();
            g.moveTo(47,0);
            g.ellipse(0,0,47,47*.33,0,0,tau);g.closePath();g.fill('evenodd');
            g.restore();
        }
        halo(2,1,111,'#5e58dd',.54);
        halo(18,-21,68,'#739fef',.41);
        halo(-18,20,63,'#ab54d8',.34);
        g.save();
        g.beginPath();g.arc(0,0,39.6,0,tau);g.clip();
        g.fillStyle=gradient(g.createRadialGradient(25,-29,1,15,-9,58),[
            [0,'#d7efff'],[.16,'#92c4e7'],[.47,'#6466bf'],[.76,'#392c6f'],[1,'#19163e']]);
        g.fillRect(-41,-41,82,82);
        // Дуги широт сужаются к полюсам, тень колец лежит на самом шаре.
        for(const [lat,weight,tint] of [[-36,2,'#acddff5c'],[-33,.85,'#7767c878'],[-31,1.7,'#efd2ec44'],
              [-26,4.4,'#a896d67f'],[-21,.8,'#e1f3ff70'],[-17,5,'#ffb8b343'],[-13,1.5,'#ffc98061'],
              [-9,2.4,'#6350a080'],[-6,1,'#a7c7f250'],[-3,3.8,'#7851a35c'],[1,2.5,'#fdb5cf55'],
              [5,.87,'#d7c4f96c'],[9,4,'#bd74ab4d'],[19,1,'#c984c460'],[23,3,'#ea99bb42'],[29,1.15,'#edc3cb57']]){
            const w=Math.sqrt(1600-lat*lat);
            g.beginPath();g.ellipse(0,lat,w,w*.265,0,0,Math.PI);
            g.lineWidth=weight;g.strokeStyle=tint;g.stroke();
        }
        g.fillStyle=gradient(g.createRadialGradient(28,-24,8,19,-20,61),
           [[0,'#2d184000'],[.47,'#18112d0c'],[.76,'#100d3d60'],[1,'#1b103e84']]);
        g.fillRect(-41,-41,82,82);
        g.beginPath();g.ellipse(-3,4,59,20,0,0,Math.PI);
        g.lineWidth=4.5;g.strokeStyle='#141238af';g.stroke();
        g.fillStyle=gradient(g.createRadialGradient(0,0,30,0,0,40),
            [[0,'#d266de00'],[.62,'#ce70c70b'],[.92,'#ffb2b13a'],[1,'#b8e4ff80']]);
        g.fillRect(-41,-41,82,82);
        g.restore();
        g.beginPath();g.arc(0,0,39.5,0,tau);
        g.strokeStyle=gradient(g.createLinearGradient(-34,29,25,-35),
            [[0,'#ff98d88a'],[.46,'#9b8cff44'],[.77,'#adc7ff94'],[1,'#dff6ff']]);
        g.lineWidth=1.1;g.stroke();
        ring();
        halo(22,-30,18,'#8bd6ff',.52);
        halo(-54,10,12,'#8daeff',.42);
        halo(56,10,14,'#ffabc3',.37);
    });
    return parkPlanetSprite.image;
}

// Тонкие кольца готовим один раз в масштабе окна. Два размера — меню и полёт.
// Покачивание камеры не меняет эти размеры и не запускает повторную фильтрацию.
const parkPlanets=[];
function planetForScreen(s,k){
    const src=parkPlanetSprite(),size=Math.round(s*k);
    if(size>=src.width*.93||size<=0)return src;
    const i=s<226?0:1, cached=parkPlanets[i];
    if(cached?.width===size)return cached;
    // Браузер берёт слишком мало образцов при сильном уменьшении. Ограничиваем каждый шаг.
    let prev=src;
    while(true){
        const edge=Math.max(size,Math.ceil(prev.width/2));
        const c=document.createElement('canvas');
        c.width=c.height=edge;
        const g=c.getContext('2d');
        g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
        g.drawImage(prev,0,0,edge,edge);
        if(edge===size)return parkPlanets[i]=c;
        prev=c;
    }
}
function moonDrawAt(x, y, s, a) {
    const wk = window.__moonWhite || 0;
    if(route.current===1&&!tutorialSession){
        const k=viewScale*renderScale*WORLD_K,planet=planetForScreen(s,k);
        // Пиксель в пиксель при спокойной камере. Изображение остаётся на общей матрице камеры.
        const side=Math.abs(planet.width-s*k)<1?planet.width/k:s;
        ctx.save();ctx.globalAlpha=a;ctx.drawImage(planet,Math.round(x*k)/k,Math.round(y*k)/k,side,side);ctx.restore();return;
    }
    if (wk < 0.995 || !moonSpriteW) { ctx.globalAlpha = a; ctx.drawImage(moonSprite, x, y, s, s); }
    if (wk > 0.01 && moonSpriteW) { ctx.globalAlpha = a * Math.min(1, wk); ctx.drawImage(moonSpriteW, x, y, s, s); }
    ctx.globalAlpha = 1;
}
const MOON_COL = {
    jungle:{aura:'163,252,226',aura2:'52,195,160',glow:'#A1FFE3',mid:'#D5F6DE',edge:'#80C6BD',crat:'rgba(54,128,127,.23)'},
    dunes:{aura:'255,205,127',aura2:'245,122,84',glow:'#FFCC7D',mid:'#FFE0A0',edge:'#E99F65',crat:'rgba(162,81,48,.23)'},
    ice:{aura:'205,241,255',aura2:'100,162,255',glow:'#FAFFFF',mid:'#C6EAFE',edge:'#91BCD8',crat:'rgba(86,144,182,.24)'},
    forest:{aura:'241,224,184',aura2:'183,159,223',glow:'#FFE7B0',mid:'#EEDDB1',edge:'#C39E7D',crat:'rgba(157,122,102,.27)'},
    y: { aura: '255, 245, 220', aura2: '180, 100, 255', glow: '#FFE8A3', mid: '#F3E5AB', edge: '#D4B86A', crat: 'rgba(180, 155, 90, 0.32)' },
    w: { aura: '236, 240, 255', aura2: '150, 140, 230', glow: '#F4F6FF', mid: '#E7EAF2', edge: '#AEB4C4', crat: 'rgba(120, 128, 148, 0.34)' }
};
let moonSpriteW = null;
function moonBuild(f, half, S, MC, reuse) {
        const moonRadius = 40;
        return makeSprite(half * 2, half * 2, S, (c) => {
            const mx = half, my = half, r = moonRadius;
            // ореол слабее, пока луна тонкая
            const aura = c.createRadialGradient(mx, my, r * 0.5, mx, my, r * 2.8);
            aura.addColorStop(0, `rgba(${MC.aura}, ${0.4 * (0.25 + 0.75 * f)})`);
            aura.addColorStop(0.5, `rgba(${MC.aura2}, ${0.12 * (0.4 + 0.6 * f)})`);
            aura.addColorStop(1, 'rgba(20, 4, 40, 0)');
            c.fillStyle = aura;
            c.beginPath(); c.arc(mx, my, r * 2.8, 0, Math.PI * 2); c.fill();
            // тёмная сторона луны едва видна
            if (f < 0.995) {
                c.fillStyle = MC===MOON_COL.ice ? 'rgba(83,144,190,.05)' : 'rgba(70, 50, 120, 0.12)';
                c.beginPath(); c.arc(mx, my, r, 0, Math.PI * 2); c.fill();
            }
            // освещённая часть: правая половина диска плюс/минус эллипс терминатора (свет справа, как луна в игре)
            const k = 1 - 2 * f;                      // 1 — новолуние, 0 — половина, -1 — полнолуние
            const litPath = () => {
                c.beginPath();
                c.arc(mx, my, r, -Math.PI / 2, Math.PI / 2, false);                      // правая дуга сверху вниз
                c.ellipse(mx, my, Math.max(0.01, Math.abs(k) * r), r, 0, Math.PI / 2, -Math.PI / 2, k > 0); // терминатор обратно вверх (серп — через правую сторону, «пузатая» луна — через левую)
                c.closePath();
            };
            // мягкое свечение по форме освещённой части
            c.save();
            litPath();
            c.shadowColor = MC.glow;
            c.shadowBlur = gfxQuality === 'low' ? 0 : 22 * S * (0.35 + 0.65 * f);
            // Мягкая кромка северной Луны пропускает полосы сияния.
            if(MC===MOON_COL.ice)c.globalAlpha=.68;
            c.fillStyle = MC.mid;
            c.fill();
            c.restore();
            // сама поверхность луны — в точности как полная луна, но только на освещённой части
            c.save();
            litPath(); c.clip();
            if(MC===MOON_COL.ice)c.globalAlpha=.76;
            const moonGrad = c.createRadialGradient(mx - 10, my - 10, 5, mx, my, r);
            moonGrad.addColorStop(0, '#FFFFFF');
            moonGrad.addColorStop(0.7, MC.mid);
            moonGrad.addColorStop(1, MC.edge);
            c.fillStyle = moonGrad;
            c.beginPath(); c.arc(mx, my, r, 0, Math.PI * 2); c.fill();
            c.fillStyle = MC.crat;
            c.beginPath(); c.arc(mx - 12, my - 8, 7, 0, Math.PI * 2); c.fill();
            c.beginPath(); c.arc(mx + 10, my + 12, 9, 0, Math.PI * 2); c.fill();
            c.beginPath(); c.arc(mx + 14, my - 10, 5, 0, Math.PI * 2); c.fill();
            c.beginPath(); c.arc(mx - 8, my + 14, 4, 0, Math.PI * 2); c.fill();
            c.restore();
            if(MC===MOON_COL.ice){
                const veil=c.createRadialGradient(mx,my,0,mx,my,r+8);
                veil.addColorStop(0,'#0000');veil.addColorStop(.72,'#0000');
                veil.addColorStop(.84,'#0006');veil.addColorStop(1,'#0000');
                c.save();c.globalCompositeOperation='destination-out';
                c.fillStyle=veil;c.fillRect(mx-r-8,my-r-8,2*r+16,2*r+16);c.restore();
            }
        }, reuse);
}

// Верх и низ освещённого облака, затем блик, полутень и два оттенка низа грозовой тучи.
const CITY_CLOUDS = [
    ['#A855F773','#581C872E','#A59ACC','#6A598E'],
    ['#FFCA8080','#B75C6733','#D9AC9C','#805A74'],
    ['#70F7C963','#16667D38','#91D6CF','#416F83','#243A57','#13233F'],
    ['#98C3FF76','#4C54AC39','#9CB2DB','#536797'],
    ['#FFB48178','#98428136','#DBA497','#935D80'],
    ['#FFAFC078','#99476738','#D4A9BC','#8B6081'],
    ['#7FE8EA6B','#4E68AC35','#92C6D9','#496A92'],
    ['#FF75DB69','#883CE634','#BD94D4','#7C4F99'],
    ['#8ECFFD70','#24589E36','#94B8D7','#44608D']
];
const PARK_CLOUDS=['#ACAAFF7A','#674DD441','#A5A9F2','#655AA8','#312C60','#1F1A40'];
const DESERT_CLOUDS=['#CF927D38','#93536920','#A57074','#593449'];
const FOREST_CLOUDS=['#AFBFFF76','#473EAC39','#9B9BDB','#505497','#302D58','#201D40'];
const JUNGLE_CLOUDS=['#76FDE66B','#1E738A35','#82C9CF','#466B84','#203D52','#142842'];
function cityCloudPalette(){
    const city=CITIES[tutorialSession?0:route.current];
    if(city.park)return PARK_CLOUDS;
    const id=city.id;
    if (id==='desert') return DESERT_CLOUDS;
    if (id==='forest') return FOREST_CLOUDS;
    return id==='jungle'?JUNGLE_CLOUDS:CITY_CLOUDS[LEGACY_CITIES.findIndex(c=>c.id===id)] || CITY_CLOUDS[0];
}
let cloudSprite = null, cloudPalette = null;
// Серебристый свет проходит по тем же краям облака. У каждого из двух планов
// та же форма и скорость, пока не подойдёт сплошной грозовой слой.
function smallCloud(x,y,k,alpha,cover) {
    if(alpha<.001)return;
    const w=CLOUD_W*k,h=CLOUD_H*k;
    const grey=citySnow()||citySand()?0:stormSmooth(.025,.52,cover);
    if(grey<1){
        ctx.globalAlpha=alpha*(1-grey);
        ctx.drawImage(cloudSprite,x,y,w,h);
    }
    if(!grey)return;
    if(!cloudSprite.overcast){
        const scale=cloudSprite.width/CLOUD_W;
        cloudSprite.overcast=makeSprite(CLOUD_W,CLOUD_H,scale,c=>{
            c.drawImage(cloudSprite,0,0,CLOUD_W,CLOUD_H);
            const g=c.createLinearGradient(0,CLOUD_OY-36,0,CLOUD_OY+33);
            g.addColorStop(0,'#B3BBD8');g.addColorStop(.57,'#747E9A');g.addColorStop(1,'#464862');
            c.globalCompositeOperation='source-atop';c.fillStyle=g;
            c.fillRect(0,0,CLOUD_W,CLOUD_H);
        });
    }
    ctx.globalAlpha=alpha*grey;
    ctx.drawImage(cloudSprite.overcast,x,y,w,h);
}
const CLOUD_OX = 42, CLOUD_OY = 58, CLOUD_W = 140, CLOUD_H = 106;
// ===== Редкие облачка у горизонта, за домами (в обычную погоду; в грозу там свои тучи) =====
let backClouds = null;
function drawBackClouds() {
    if (!cloudSprite) return;   // заготовку облака создаёт drawClouds
    if (!backClouds) {
        backClouds = [];
        for (let i = 0; i < 3; i++) backClouds.push({ x: Math.random() * width * 2.2, y: 0, ry: Math.random(), scale: 0.55 + Math.random() * 0.35, speed: 0.07 + Math.random() * 0.08 });
    }
    const sk = stormSmooth(0, 0.85, stormCover);
    const a = 0.8 * (1 - sk);
    for (const cl of backClouds) {
        if (!gameActive) cl.x -= 0.25 * dtMult * 0.5;
        cl.x -= cl.speed * dtMult;
        if (cl.x < -150) { cl.x = width + 80 + Math.random() * width * 1.6; cl.ry = Math.random(); cl.scale = 0.55 + Math.random() * 0.35; }   // появляются редко
        if (a < 0.01) continue;
        const k = cl.scale, y = height * (0.42 + cl.ry * 0.12);
        smallCloud(cl.x-CLOUD_OX*k,y-CLOUD_OY*k,k,a,stormCover);
    }
    ctx.globalAlpha = 1;
}
function drawClouds() {
    const palette=cityCloudPalette();
    if (!cloudSprite || cloudPalette!==palette) {
        cloudPalette=palette;
        cloudSprite = makeSprite(CLOUD_W, CLOUD_H, Math.max(1, viewScale * renderScale), (c) => {
            c.translate(CLOUD_OX, CLOUD_OY);
            const cloudGrad = c.createLinearGradient(0, -30, 0, 30);
            cloudGrad.addColorStop(0, palette[0]);
            cloudGrad.addColorStop(1, palette[1]);
            c.fillStyle = cloudGrad;
            c.shadowColor = palette[0].slice(0,7)+'4D';
            c.shadowBlur = gfxQuality === 'low' ? 0 : 10 * Math.max(1, viewScale * renderScale);
            c.beginPath();
            c.arc(0, 0, 26, 0, Math.PI * 2);
            c.arc(26, -10, 32, 0, Math.PI * 2);
            c.arc(58, -4, 24, 0, Math.PI * 2);
            c.arc(38, 10, 22, 0, Math.PI * 2);
            c.fill();
        });
    }
    const sk = stormSmooth(0, 0.85, stormCover);
    clouds.forEach(cl => {
        cl.x -= cl.speed * dtMult * (gameActive ? 1 : (window.__bgSpeed || 1));
        if (cl.x < -140) cl.x = width + 80;
        const k = cl.scale;
        // Обычные облака уходят за грозовой слой и плавно возвращаются при прояснении.
        if (sk < .999) smallCloud(cl.x-CLOUD_OX*k,cl.y-CLOUD_OY*k,k,(1-sk)*(tutorialSession?1:[1,.48,.62,.56,.54,.56][route.current]),stormCover);
    });
    ctx.globalAlpha = 1;
}

// ===== Ускорение: из-за спины совы вылетают маленькие звёздочки =====
let speedStars = [];
let speedStarAcc = 0;
// Иконки в игровом мире: символ шрифта, либо плоская фигура (path:имя)
const BUBO_ICON_PATHS = { beer: "M3.2 7.4C2.4 6.3 3 4.7 4.5 4.6C4.7 2.8 6.6 1.9 8 2.9C9 1.5 11.2 1.5 12.1 2.9C13.2 1.8 15.3 2.3 15.5 3.9C17 3.9 17.9 5.4 17.2 6.6C17.9 7 18 7.6 17.7 8H3.4Z M4.2 8H16.8L15.6 21H5.4Z M17.2 9.6H18.6A2.7 2.7 0 0 1 18.6 15H17.2V13.4H18.6A1.1 1.1 0 0 0 18.6 11.2H17.2Z", squeeze: "M3.5 2h17A1.5 1.5 0 0 1 22 3.5V8.5H2V3.5A1.5 1.5 0 0 1 3.5 2z M8 8.5h8L12 12z M8 15.5h8L12 12z M2 15.5h20v5a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 2 20.5z" };
function drawGlyph(c, code, x, y) {
    if (typeof code === 'string' && code.indexOf('path:') === 0) {
        const p = new Path2D(BUBO_ICON_PATHS[code.slice(5)] || '');
        c.save(); c.translate(x, y); const k = 22 / 24; c.scale(k, k); c.translate(-12, -12); c.fill(p); c.restore();
    } else c.fillText(code, x, y);
}
// Контур тела: плотные точки вдоль кривой + гладкий сплайн Катмулла—Рома — без изломов и «неровностей» на спине и животе
function owlSmoothClosed(c, shape, seated=0) {
    const pts = seated ? shape.p.map(([x,y])=>[x,y-seated*Math.max(0,y-14.4)**2*.2]) : shape.p, n = pts.length, closed = !!shape.closed;
    c.moveTo(pts[0][0], pts[0][1]);
    const last = closed ? n : n - 1;
    for (let i = 0; i < last; i++) {
        const g = (k) => closed ? pts[(k + n) % n] : pts[Math.max(0, Math.min(n - 1, k))];
        const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
        c.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
    }
}
const OWL_BODY_PTS = { closed: true, p: [[10.00, -3.00], [9.29, -4.32], [8.52, -5.61], [7.71, -6.87], [6.86, -8.10], [5.96, -9.30], [5.01, -10.47], [4.04, -11.61], [3.12, -12.79], [2.18, -13.96], [1.05, -14.94], [-0.22, -14.66], [-1.41, -13.75], [-2.77, -13.16], [-4.14, -12.54], [-5.47, -11.84], [-6.74, -11.05], [-7.96, -10.18], [-9.14, -9.25], [-10.24, -8.23], [-11.16, -7.05], [-11.98, -5.80], [-12.69, -4.47], [-13.29, -3.10], [-13.78, -1.68], [-14.17, -0.23], [-14.46, 1.24], [-14.60, 2.73], [-14.60, 4.23], [-14.45, 5.72], [-14.11, 7.18], [-13.67, 8.61], [-13.00, 9.95], [-12.10, 11.15], [-11.03, 12.20], [-9.83, 13.11], [-8.56, 13.90], [-7.26, 14.65], [-5.93, 15.34], [-4.55, 15.92], [-3.11, 16.35], [-1.63, 16.61], [-0.14, 16.68], [1.36, 16.55], [2.82, 16.22], [4.23, 15.72], [5.58, 15.06], [6.85, 14.27], [8.05, 13.37], [9.17, 12.38], [10.16, 11.25], [10.97, 9.98], [11.56, 8.61], [11.94, 7.16], [12.10, 5.67], [12.07, 4.17], [11.88, 2.68], [11.55, 1.22], [11.12, -0.22], [10.60, -1.62]] };
const OWL_BREAST_PTS = { closed: false, p: [[8.50, -2.00], [9.35, -1.02], [10.15, 0.02], [10.87, 1.10], [11.50, 2.24], [12.01, 3.43], [12.40, 4.68], [12.62, 5.96], [12.67, 7.26], [12.54, 8.55], [12.23, 9.82], [11.77, 11.03], [11.18, 12.19], [10.52, 13.31], [9.74, 14.35], [8.81, 15.26], [7.73, 15.99], [6.54, 16.52], [5.28, 16.85], [3.99, 17.00], [2.69, 17.00], [1.40, 16.87], [0.11, 16.64], [-1.15, 16.32], [-2.35, 15.82], [-3.42, 15.08], [-4.26, 14.10], [-4.82, 12.93], [-5.09, 11.66], [-5.13, 10.36], [-5.01, 9.06], [-4.77, 7.78], [-4.45, 6.52], [-4.04, 5.29], [-3.51, 4.09], [-2.88, 2.96], [-2.13, 1.89], [-1.28, 0.91], [-0.32, 0.02], [0.72, -0.75], [1.83, -1.43], [3.00, -2.00]] };
let speedRamp = 0;   // плавная «громкость» звёздочек: 0 → 1 при ускорении и 1 → 0 после, без резких скачков
function updateSpeedStars() {
    const target = ((speedBoostTime > 0 || (typeof shazamActive === 'function' && shazamActive())) && gameActive && owl.visible) ? 1 : 0;
    speedRamp += (target - speedRamp) * Math.min(1, (target > speedRamp ? 0.03 : 0.07) * dtMult);   // вверх плавно, вниз быстрее
    if (speedRamp < 0.002) speedRamp = 0;
    if (speedRamp > 0 && owl.visible) {
        speedStarAcc += dtMult * speedRamp;   // чем меньше speedRamp, тем реже вылетают
        while (speedStarAcc >= 2.5) {
            speedStarAcc -= 2.5;
            const r = owl.radius;
            const k = owl.radius / owl.baseRadius; // при переедании сова больше — и звёздочки тоже
            // рождаются ЗА совой (рисуются под ней) внутри её силуэта и выплывают из-под неё, а не из пустоты у затылка
            const off = Math.random() * 2 - 1;
            const mid = 1 - Math.abs(off);
            speedStars.push({
                x: owl.x + (Math.random() * 0.5 - 0.15) * r, y: owl.y + off * r * 0.55,
                vx: -(2.0 + Math.random() * 1.8) * k, vy: off * 0.2 * k,
                size: (1.2 + 2.8 * mid + Math.random() * 0.7) * k, rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.2,
                life: 1, decay: 0.022 + Math.random() * 0.015,
                color: (typeof shazamActive === 'function' && shazamActive()) ? (Math.random() < 0.5 ? '#FFB347' : '#FF7A00') : (Math.random() < 0.6 ? '#FDE68A' : '#FBBF24')
            });
        }
    } else {
        speedStarAcc = 0;
    }
    advanceSpeedStars(speedStars, dtMult);
}
function advanceSpeedStars(list, dt) {
    for (let i = list.length - 1; i >= 0; i--) {
        const s = list[i];
        s.x += s.vx * dt; s.y += s.vy * dt; s.rot += s.vr * dt;
        s.life -= s.decay * dt;
        if (s.life <= 0) list.splice(i, 1);
    }
}
function drawSpeedStars(list = speedStars) {
    if (!list.length) return;
    ctx.save();
    const alpha=ctx.globalAlpha;
    for (const s of list) {
        const sz = s.size * (0.6 + 0.4 * s.life);
        ctx.globalAlpha = alpha*Math.max(0, s.life) * 0.1;
        ctx.fillStyle = s.color;
        ctx.beginPath(); ctx.arc(s.x, s.y, sz * 1.2, 0, Math.PI * 2); ctx.fill();   // мягкое свечение
        ctx.globalAlpha = alpha*Math.max(0, s.life) * 0.85;   // ненавязчиво
        ctx.save();
        ctx.translate(s.x, s.y); ctx.rotate(s.rot);
        ctx.beginPath();                                                          // четырёхлучевая звёздочка
        ctx.moveTo(0, -sz);
        ctx.quadraticCurveTo(0, 0, sz, 0);
        ctx.quadraticCurveTo(0, 0, 0, sz);
        ctx.quadraticCurveTo(0, 0, -sz, 0);
        ctx.quadraticCurveTo(0, 0, 0, -sz);
        ctx.fill();
        ctx.restore();
    }
    ctx.restore();
}

// ===== Замёрзшая сова: синеет целиком и поблёскивает, как покрытая льдом =====
let frozenCanvas = null, frozenCtx = null;
function drawFrozenOwl(shineFrameOffset = 0) {
    const S = viewScale * renderScale, box = 150, px = Math.ceil(box * S);
    if (!frozenCanvas || frozenCanvas.width !== px) {
        frozenCanvas = document.createElement('canvas');
        frozenCanvas.width = frozenCanvas.height = px;
        frozenCtx = frozenCanvas.getContext('2d');
    }
    const fc = frozenCtx, mainCtx = ctx, fz = currentFreezeFactor;
    fc.setTransform(1, 0, 0, 1, 0, 0);
    fc.globalCompositeOperation = 'source-over';
    fc.clearRect(0, 0, px, px);
    fc.setTransform(S, 0, 0, S, (box / 2 - owl.x) * S, (box / 2 - owl.y) * S);
    ctx = fc;
    try { owl.draw(); } finally { ctx = mainCtx; }
    fc.setTransform(1, 0, 0, 1, 0, 0);
    fc.globalCompositeOperation = 'source-atop';
    fc.fillStyle = `rgba(96, 175, 255, ${0.5 * fz})`;          // сова синеет
    fc.fillRect(0, 0, px, px);
    const t = ((frame + shineFrameOffset) % 110) / 110, bx = (-0.45 + t * 1.9) * px; // ледяной блик пробегает по сове
    const g = fc.createLinearGradient(bx, 0, bx + px * 0.35, px * 0.35);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, `rgba(255,255,255,${0.6 * fz})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    fc.fillStyle = g;
    fc.fillRect(0, 0, px, px);
    fc.globalCompositeOperation = 'source-over';
    ctx.drawImage(frozenCanvas, owl.x - box / 2, owl.y - box / 2, box, box);
}

// ===== Ледяные осколки: при замерзании разлетаются кристаллы, при оттаивании лёд отваливается =====
let iceShards = [];
function spawnIceBurst(kind) {
    const n = kind === 'thaw' ? 18 : 14;
    for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = kind === 'thaw' ? 0.8 + Math.random() * 1.8 : 1.5 + Math.random() * 2.2;
        iceShards.push({
            x: owl.x + Math.cos(a) * owl.radius * 0.6, y: owl.y + Math.sin(a) * owl.radius * 0.6,
            vx: Math.cos(a) * sp - (kind === 'thaw' ? 0.6 : 0), vy: kind === 'thaw' ? -1.2 - Math.random() * 1.6 : Math.sin(a) * sp,
            g: kind === 'thaw' ? 0.22 : 0.02,
            size: 2.2 + Math.random() * 3, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3,
            life: 1, decay: kind === 'thaw' ? 0.016 : 0.025,
            color: Math.random() < 0.5 ? '#E0F2FE' : (Math.random() < 0.5 ? '#7DD3FC' : '#FFFFFF')
        });
    }
}
function updateIceShards() {
    for (let i = iceShards.length - 1; i >= 0; i--) {
        const s = iceShards[i];
        s.vy += s.g * dtMult;
        s.x += s.vx * dtMult; s.y += s.vy * dtMult; s.rot += s.vr * dtMult;
        s.life -= s.decay * dtMult;
        if (s.life <= 0) iceShards.splice(i, 1);
    }
}
function drawIceShards() {
    if (!iceShards.length) return;
    ctx.save();
    for (const s of iceShards) {
        ctx.globalAlpha = Math.max(0, s.life);
        ctx.fillStyle = s.color;
        ctx.save();
        ctx.translate(s.x, s.y); ctx.rotate(s.rot);
        ctx.beginPath();
        ctx.moveTo(0, -s.size); ctx.lineTo(s.size * 0.55, s.size * 0.6); ctx.lineTo(-s.size * 0.5, s.size * 0.4);
        ctx.closePath(); ctx.fill();
        ctx.restore();
    }
    ctx.restore();
}

function drawRoundedRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fill();
}

// Один градиент на корпус и его швы. Цветовая схема входит в ключи заготовок:
// при переходе между картами трубы той же ширины меняют и корпус, и ободок.
const PIPE_STOPS = [0,.18,.5,.72,.8,.9,1];
function pipePalette(id,stem,cap){
    const stops=stem.map((hex,i)=>{
        const rgb=parseInt(hex.slice(1),16);
        return [PIPE_STOPS[i],rgb>>16,(rgb>>8)&255,rgb&255];
    });
    return {id,stem,stops,cap,gradients:new Map()};
}
const CITY_PIPE_CAP = ['#8c2400','#bc3a00','#f36500','#ff8e24','#d64d00','#8c2400'];
const PIPE_PALETTES = {
    tutorial:pipePalette('tutorial',
        ['#120224','#260647','#4a0d8a','#7a22d6','#9534ed','#5a1399','#1c0333'],
        CITY_PIPE_CAP),
    city:pipePalette('city',
        // Та же глубина теней и светлота блика, что в пустыне, с фиолетовой основой.
        ['#1a0d2b','#301555','#572295','#8745d1','#bf8dff','#642aa6','#30124e'],
        ['#742908','#b84a10','#ff8027','#ffc174','#d65c18','#742908']),
    harbour:pipePalette('harbour',
        ['#210921','#471141','#85285b','#bf4871','#df668c','#93315f','#320a32'],
        ['#853716','#c16022','#ff9d42','#ffdc87','#e48132','#853716']),
    north:pipePalette('north',
        ['#061333','#0c2e69','#135d9c','#2288c8','#5bb6ef','#1b649f','#081f49'],
        ['#16787f','#21b0b0','#63efe4','#c0ffff','#36c6c6','#16787f']),
    forest:pipePalette('forest',
        ['#0c1026','#191d45','#333977','#545ca0','#7987ce','#3c4389','#161b42'],
        ['#534685','#8167b2','#b89beb','#e5d5ff','#9b7acc','#534685']),
    jungle:pipePalette('jungle',
        ['#031d24','#053e40','#087367','#10a884','#39d6a5','#0b7965','#033136'],
        ['#4a681c','#749c25','#afcf3d','#ecff94','#8db72b','#4a681c']),
    desert:pipePalette('desert',
        ['#26101f','#421B35','#76343D','#A9513C','#D37E49','#873B36','#411731'],
        ['#773E19','#A66428','#E7A449','#FFD390','#C27631','#773E19']),
    tokyo:pipePalette('tokyo',
        ['#15082f','#370c58','#761994','#b72bc0','#ed59e1','#8e1c98','#2e0848'],
        ['#075384','#048ab4','#12d7ec','#96faff','#0eb2d8','#075384'])
};
function pipeColors(){
    return tutorialSession ? PIPE_PALETTES.city : PIPE_PALETTES[CITIES[route.current].id] || PIPE_PALETTES.city;
}
function drawPipeCap(capX, capY, capW, capH, r, rimY, pw, red) {
    // Во время загрузки края оранжевые. При появлении меню все трубы плавно меняют цвет вместе.
    const orange = !red && pipeColors().cap !== CITY_PIPE_CAP && (window.__booting ? 1 : window.__logoDrop ? 1 - window.__logoDrop.kp : 0);
    if (orange < 1) drawPipeCapSprite(capX, capY, capW, capH, r, rimY, pw, red, pipeColors());
    if (orange > 0) {
        const alpha = ctx.globalAlpha;
        ctx.globalAlpha = alpha * orange;
        drawPipeCapSprite(capX, capY, capW, capH, r, rimY, pw, false, PIPE_PALETTES.tutorial);
        ctx.globalAlpha = alpha;
    }
}
// Один слой на кромку. Две наложенные шляпки удваивали яркость
// полупрозрачных пикселей на границе во время смены освещения.
function drawPipeCapSprite(capX, capY, capW, capH, r, rimY, pw, red, palette) {
    const cold=window.__moonWhite||0;
    const warm=pipeCapImage(capX,capW,capH,r,rimY,pw,red,palette,false);
    let spr=warm;
    if(cold>0){
        const rain=pipeCapImage(capX,capW,capH,r,rimY,pw,red,palette,true);
        if(cold>=1)spr=rain;
        else {
            if(!warm.mix){
                const c=document.createElement('canvas');
                c.width=warm.c.width;c.height=warm.c.height;
                warm.mix={...warm,c};
                c.addEventListener('contextrestored',()=>{warm.mix.weight=null});
            }
            const m=warm.mix,g=m.c.getContext('2d');
            if(g&&!g.isContextLost?.()){
                if(m.weight!==cold){
                    g.clearRect(0,0,m.c.width,m.c.height);
                    g.globalAlpha=1-cold;
                    g.drawImage(warm.c,0,0);
                    g.globalCompositeOperation='lighter';
                    g.globalAlpha=cold;
                    g.drawImage(rain.c,0,0);
                    g.globalCompositeOperation='source-over';
                    m.weight=cold;
                }
                spr=m;
            }
        }
    }
    ctx.drawImage(spr.c, capX + capW / 2 + spr.x, capY + capH / 2 + spr.y, spr.w, spr.h);
}
const CITY_CAP = {h:19, over:5, radius:6, stroke:.8};
function tracePipeCap(g,capX,capW,capH,r) {
    g.beginPath();
    g.moveTo(capX + r, 0);
    g.lineTo(capX + capW - r, 0);
    g.quadraticCurveTo(capX + capW, 0, capX + capW, r);
    g.lineTo(capX + capW, capH - r);
    g.quadraticCurveTo(capX + capW, capH, capX + capW - r, capH);
    g.lineTo(capX + r, capH);
    g.quadraticCurveTo(capX, capH, capX, capH - r);
    g.lineTo(capX, r);
    g.quadraticCurveTo(capX, 0, capX + r, 0);
    g.closePath();
}
function pipeCapImage(capX, capW, capH, r, rimY, pw, red, palette, cold) {
    const devR = tokDevScale(ctx), hw = capW / 2 + 1, hh = capH / 2 + 1;
    return tokSprite(`cap9|${cold}|${palette.id}|${red ? red : ''}|${pw}|${capW}|${capH}|${r}|${rimY}|${devR}`, devR, hw, hh, (g) => {
        g.translate(-(capX + capW / 2), -capH / 2);
        const path = () => tracePipeCap(g,capX,capW,capH,r);
        const cg = g.createLinearGradient(capX, 0, capX + capW, 0);
        const C = red === 'w' ? ['#5a2a00', '#8a4500', '#e07a10', '#ffb347', '#c46a0a', '#5a2a00'] : red ? ['#5e0010', '#8e0a1c', '#dc1f32', '#ff5262', '#b3122a', '#5e0010'] : palette.cap;
        [0, 0.25, 0.58, 0.78, 0.92, 1].forEach((p, i) => cg.addColorStop(p, C[i]));
        const rg = g.createLinearGradient(capX, 0, capX + capW, 0);
        rg.addColorStop(0.0, 'rgba(255, 255, 255, 0.10)');
        rg.addColorStop(0.35, 'rgba(255, 255, 255, 0.22)');
        rg.addColorStop(0.76, 'rgba(255, 255, 255, 0.50)');
        rg.addColorStop(0.90, 'rgba(255, 255, 255, 0.24)');
        rg.addColorStop(1.0, 'rgba(255, 255, 255, 0.10)');
        g.fillStyle = cg; path(); g.fill();
        g.strokeStyle = red === 'w' ? 'rgba(255, 210, 150, 0.35)' : red ? 'rgba(255, 140, 150, 0.3)' : cold ? '#c6cddd45' : palette.cap === CITY_PIPE_CAP ? 'rgba(255, 185, 110, 0.28)' : palette.cap[3]+'70'; g.lineWidth = CITY_CAP.stroke; g.stroke();
        g.save(); path(); g.clip();
        // лёгкий объём: верх чуть светлее, низ чуть в тени, торцы скруглены, мягкий блик со стороны луны
        // освещение как у самой трубы, только по горизонтали: слева лёгкий фиолетовый засвет и тень, справа блик от луны и засвет у края
        const eg = g.createLinearGradient(capX, 0, capX + capW, 0);
        const shine = cold ? MOON_COL.w.mid : MOON_COL.y.glow;
        eg.addColorStop(0, shine+'10'); eg.addColorStop(.03, shine+'05');
        eg.addColorStop(.07,'rgba(60,10,0,.14)'); eg.addColorStop(.2,'transparent');
        eg.addColorStop(.62,'transparent'); eg.addColorStop(.74,shine+(cold?'26':'38')); eg.addColorStop(.83,'transparent');
        eg.addColorStop(.92,'transparent'); eg.addColorStop(.95,'rgba(60,10,0,.12)');
        eg.addColorStop(.975,shine+'14'); eg.addColorStop(1,shine+'29');
        g.fillStyle = eg; g.fillRect(capX - 1, -1, capW + 2, capH + 2);
        g.strokeStyle = rg; g.lineWidth = 1.8;
        g.beginPath(); g.moveTo(capX - 2, rimY); g.lineTo(capX + capW + 2, rimY); g.stroke();
        g.restore();
    });
}
// поперечный шов трубы — выпуклый обод, окрашенный в тот же градиент, что и труба (повторяет её изгиб: слева в тени, справа блик от луны),
// посередине щель, сверху и снизу от неё — по ряду болтов. Рисуется один раз в заготовку.
const PIPE_SEAM_STEP = 70;   // шаг между швами (на 20% чаще, чем было)
function pipeStemCol(f, k, a) {   // цвет трубы в точке f (0..1 по ширине), k>1 — светлее, k<1 — темнее
    const S = pipeColors().stops; let i = 0; while (i < S.length - 2 && f > S[i + 1][0]) i++;
    const A = S[i], B = S[i + 1], t = Math.max(0, Math.min(1, (f - A[0]) / (B[0] - A[0])));
    const c = (j) => { const v = (A[j] + (B[j] - A[j]) * t) * k; return Math.round(Math.min(255, k > 1 ? v + (k - 1) * 40 : v)); };
    return `rgba(${c(1)}, ${c(2)}, ${c(3)}, ${a === undefined ? 1 : a})`;
}
function pipeSeamSprite(pw) {
    const devR = tokDevScale(ctx);
    const spr = tokSprite(`seam6|${pipeColors().id}|${pw}|${devR}`, devR, pw / 2 + 0.5, 7, (g) => {
        g.translate(-pw / 2, 0);
        const lin = (k, a) => { const gr = g.createLinearGradient(0, 0, pw, 0); for (let f = 0; f <= 1.0001; f += 0.05) gr.addColorStop(Math.min(1, f), pipeStemCol(f, k, a)); return gr; };
        const lit = (f) => Math.max(0, 1 - Math.abs(f - 0.77) / 0.22);   // где на трубе блик от луны
        // просто линия стыка: тёмная бороздка и под ней тонкий отсвет, оба по изгибу трубы
        const hl = g.createLinearGradient(0, 0, pw, 0);
        for (let f = 0; f <= 1.0001; f += 0.05) hl.addColorStop(Math.min(1, f), `rgba(225, 195, 255, ${0.04 + 0.28 * lit(f)})`);
        g.fillStyle = lin(0.55, 0.85); g.fillRect(0, -0.6, pw, 1.1);
        g.fillStyle = hl; g.fillRect(0, 0.5, pw, 0.7);
        // винты — ряд сверху и ряд снизу от линии, небольшие и неяркие, в цвет трубы
        const n = Math.max(3, Math.round(pw / 13));
        for (const by of [-3.6, 3.6]) {
            for (let k = 0; k < n; k++) {
                const f = (k + 0.5) / n, bx = pw * f, L = lit(f);
                g.fillStyle = 'rgba(10, 0, 25, 0.38)'; g.beginPath(); g.arc(bx + 0.3, by + 0.38, 1.12, 0, Math.PI * 2); g.fill();
                g.fillStyle = pipeStemCol(f, 1.26, 0.95); g.beginPath(); g.arc(bx, by, 1.02, 0, Math.PI * 2); g.fill();
                g.fillStyle = `rgba(240, 220, 255, ${0.13 + 0.5 * L})`; g.beginPath(); g.arc(bx + 0.28, by - 0.32, 0.38, 0, Math.PI * 2); g.fill();
            }
        }
    });
    return spr;
}
// Верхний край каждой шляпки находится в системе координат трубы.
// Сугроб растёт внутрь шляпки и не сужает видимый проём.
const snowCaps=[];
function drawPipeSnow(pipe, x, top, bottom, w, hot) {
    const layer=Math.min(1,STORM.wet*1.35)*(1-Math.min(1,hot*1.3));
    if(layer<.02)return;
    const variant=Math.abs(Math.floor(pipe.top/13))%3;
    ctx.save();
    ctx.globalAlpha=Math.min(1,layer*3);
    for(let n=0;n<2;n++){
        const key=(variant+n)%3;
        let sprite=snowCaps[key];
        if(!sprite) {
            sprite=snowCaps[key]=makeSprite(100,14,3,g=>{
                const random=cityRng(753+key);
                const body=new Path2D();
                body.moveTo(0,7);body.quadraticCurveTo(2,1.5,7,1.5);
                for(let j=7;j<90;j+=14)body.quadraticCurveTo(j+7,random()*2.5,j+14,1+random()*1.5);
                body.quadraticCurveTo(98,1,100,6);
                // Разная ширина и глубина снежных наплывов.
                for(let j=100;j>0;){
                    const d=Math.min(j,6+random()*19);
                    body.bezierCurveTo(j-d*.32,4+random()*5,j-d*.55,6+random()*9,j-d,5+random()*2.5);
                    j-=d;
                }
                body.closePath();
                const grad=g.createLinearGradient(0,1,0,12);
                grad.addColorStop(0,'#FFFFFF');grad.addColorStop(.4,'#D6FFFF');
                grad.addColorStop(.8,'#92CBEF');grad.addColorStop(1,'#667AB6');
                g.fillStyle=grad;g.fill(body);
            });
        }
        const h=(n?14:10)*(.28+.72*layer);
        ctx.drawImage(sprite,x,n?bottom:top,w,h);
    }
    ctx.restore();
}
function pipeDrawInset(){
    const introGap=waitingFirstTap && !tutorialSession && !gameActive ? 14 : 0;
    return currentDifficultySqueeze + currentCompressionFactor * compressionMaxForLevel() - introGap;
}
function drawPipe(pipe) {
    ctx.save();
    ctx.translate(pipe.x+pipePickups.shake(pipe), 0);   // рисуем в системе координат трубы: градиенты одинаковы для всех труб и создаются один раз

    const inset=pipeDrawInset();
    const effectiveTop=pipe.top+inset;
    const effectiveBottom=pipe.bottom+inset;

    if(!tutorialSession && route.current){
        routeEffects.mirage(pipe,effectiveTop,height-effectiveBottom);
        routeGates.draw(pipe,effectiveTop,height-effectiveBottom,!gameActive);
        encounters.drawGate(pipe,effectiveTop,height-effectiveBottom);
        ctx.restore();
        return;
    }
    const capH = CITY_CAP.h;
    const overhang = CITY_CAP.over;
    const capX = -overhang;
    const capW = pipe.width + overhang * 2;
    const capRadius = CITY_CAP.radius;

    const palette=pipeColors();
    let pgc=palette.gradients.get(pipe.width);
    if (!pgc) {
        const sg=ctx.createLinearGradient(0,0,pipe.width,0);
        palette.stem.forEach((color,i)=>sg.addColorStop(PIPE_STOPS[i],color));
        const ts = ctx.createLinearGradient(0, 0, 0, -5);   // тень над верхней шляпкой (рисуется с переносом по Y)
        ts.addColorStop(0, 'rgba(10, 1, 20, 0.35)');
        ts.addColorStop(1, 'transparent');
        const bs = ctx.createLinearGradient(0, 0, 0, 5);    // тень под нижней шляпкой
        bs.addColorStop(0, 'rgba(10, 1, 20, 0.35)');
        bs.addColorStop(1, 'transparent');
        // Слева рассеянный свет слабее. При смене погоды меняется только его цвет.
        function reflection(color) {
            const g=ctx.createLinearGradient(0,0,pipe.width,0);
            g.addColorStop(0,color+'0C'); g.addColorStop(.028,color+'05');
            g.addColorStop(.06,'rgba(8,0,20,.1)'); g.addColorStop(.15,'transparent');
            g.addColorStop(.64,'transparent'); g.addColorStop(.75,color+'33'); g.addColorStop(.83,'transparent');
            g.addColorStop(.925,'transparent'); g.addColorStop(.94,'rgba(8,0,20,.12)');
            g.addColorStop(.965,color+'12'); g.addColorStop(1,color+'26');
            return g;
        }
        pgc={stem:sg,top:ts,bot:bs,sun:reflection(MOON_COL.y.glow),rain:reflection(MOON_COL.w.mid)};
        palette.gradients.set(pipe.width,pgc);
    }
    const moonWhite=window.__moonWhite || 0;
    const alpha=ctx.globalAlpha;
    // Шов может оказаться за верхней или нижней границей даже на видимой трубе.
    const stemView=ctx.getTransform();
    const axisAligned=!stemView.b&&!stemView.c&&stemView.d>0;
    const seamMin=axisAligned?(-2-stemView.f)/stemView.d:-Infinity;
    const seamMax=axisAligned?(ctx.canvas.height+2-stemView.f)/stemView.d:Infinity;
    let seam;
    function paintStem(y,h,firstSeam,step) {
        ctx.fillStyle=pgc.stem;
        ctx.fillRect(0,y,pipe.width,h);
        function light(grad, color, weight) {
            if (weight<=0) return;
            ctx.globalAlpha=alpha*weight;
            ctx.fillStyle=grad;
            ctx.fillRect(0,y,pipe.width,h);
            ctx.fillStyle=color+'0B'; ctx.fillRect(0,y,.8,h);
            ctx.fillStyle=color+'24'; ctx.fillRect(pipe.width-.8,y,.8,h);
        }
        light(pgc.sun, MOON_COL.y.glow, 1-moonWhite);
        light(pgc.rain, MOON_COL.w.mid, moonWhite * .72);
        ctx.globalAlpha=alpha;
        for (let sy=firstSeam; sy>y-6 && sy<y+h+6; sy+=step) {
            seam ||= pipeSeamSprite(pipe.width);
            if(sy+seam.y>seamMax || sy+seam.y+seam.h<seamMin)continue;
            ctx.drawImage(seam.c, pipe.width / 2 + seam.x, sy + seam.y, seam.w, seam.h);
        }
    }
    const topStemH = Math.max(0, effectiveTop - capH + 2);
    const pOv = camZoom < .999 ? Math.ceil(height * (1 - camZoom) * .6) + 4 : 0;
    paintStem(-pOv,topStemH+pOv,topStemH-PIPE_SEAM_STEP,-PIPE_SEAM_STEP);

    const topCapY = effectiveTop - capH;
    ctx.save(); ctx.translate(0, topCapY);
    ctx.fillStyle = pgc.top;
    ctx.fillRect(0, Math.max(0, topCapY - 5) - topCapY, pipe.width, 5);
    ctx.restore();

    drawPipeCap(capX, topCapY, capW, capH, capRadius, capH - 2.5, pipe.width);   // шляпка — из заготовки (без дорогой обрезки каждый кадр)
    const redK = typeof crystalRedK === 'number' ? crystalRedK : 0;   // «Опасные трубы»: шляпки плавно краснеют
    if (redK > 0.01) { ctx.globalAlpha = redK; drawPipeCap(capX, topCapY, capW, capH, capRadius, capH - 2.5, pipe.width, true); ctx.globalAlpha = 1; }

    const bottomY = height - effectiveBottom;
    const bottomStemY = bottomY + capH - 2;
    const bottomStemH = Math.max(0, effectiveBottom - capH + 2);

    paintStem(bottomStemY,bottomStemH+pOv,bottomStemY+PIPE_SEAM_STEP,PIPE_SEAM_STEP);

    ctx.save(); ctx.translate(0, bottomY + capH);
    ctx.fillStyle = pgc.bot;
    ctx.fillRect(0, 0, pipe.width, 5);
    ctx.restore();

    drawPipeCap(capX, bottomY, capW, capH, capRadius, 2.5, pipe.width);
    if (redK > 0.01) {
        ctx.globalAlpha = redK; drawPipeCap(capX, bottomY, capW, capH, capRadius, 2.5, pipe.width, true);
        // мягкое свечение из устьев: овальное пятно без границ, слегка дышит
        const br = 0.75 + 0.25 * Math.sin(frame * 0.07 + pipe.x * 0.01);
        ctx.globalCompositeOperation = 'lighter';
        for (const [my, dir] of [[effectiveTop, 1], [bottomY, -1]]) {
            // ширина пятна — ровно по шляпке (по краям свет гаснет до нуля, без обрезов), вытянуто в проём
            ctx.save(); ctx.translate(pipe.width / 2, my); ctx.scale(1, 1.25);
            const R = capW / 2, rg = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
            rg.addColorStop(0, `rgba(255, 110, 70, ${0.42 * redK * br})`); rg.addColorStop(0.45, `rgba(255, 60, 50, ${0.16 * redK * br})`); rg.addColorStop(1, 'rgba(255, 40, 40, 0)');
            ctx.globalAlpha = 1; ctx.fillStyle = rg;
            ctx.beginPath(); ctx.arc(0, 0, R, dir > 0 ? 0 : Math.PI, dir > 0 ? Math.PI : Math.PI * 2); ctx.fill();
            ctx.restore();
        }
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
    }

    // капельки дождя на верхней грани обеих шляпок (у верхней трубы шляпка перевёрнута — капли всё равно сверху)
    if ((!citySnow() && STORM.wet > 0.03) || pipe._wet > 0.03 || (typeof waterPipeWet === 'function' && waterPipeWet() > 0.03) || (pipe._w && (pipe._w.beads.length || pipe._w.sp.length || pipe._w.drip))) pipeWater(pipe, effectiveTop, topCapY, bottomY, capX, capW);

    ctx.restore();
}
// Вода на трубах: капли оседают на верхней кромке обеих шляпок и подрастают, с верхней трубы срываются капли и падают вниз,
// при ударе о нижнюю шляпку и от дождя на кромках — мелкие брызги. Всё считается в системе координат трубы (после translate(pipe.x, 0)).
function pipeWater(pipe, dripY, topCapY, bottomY, capX, capW, stumpRim = null) {
    const W = pipe._w || (pipe._w = { beads: [], drip: null, sp: [] });
    // мокрость: от дождя — всё; от «Водонапора» — только нижняя шляпка (верхняя, откуда льётся, сухая) и капель снизу после струи
    if (pipe._wet > 0) pipe._wet = Math.max(0, pipe._wet - 0.0012 * dtMult);
    const gw = typeof waterPipeWet === 'function' ? waterPipeWet() : 0;   // после «Водонапора» мокрые все трубы, как после дождя
    const rainWet = citySnow() || citySand() ? 0 : STORM.wet;
    const wet = Math.max(rainWet, gw, pipe._wFlow ? 0 : (pipe._wet || 0)), wetE = [rainWet, Math.max(rainWet, gw, pipe._wet || 0)]   /* верх шляпки верхней трубы мокнет только от дождя */, rk = citySnow() || citySand() ? 0 : stormRainK(Math.max(0, stormIntensity)), dt = dtMult;
    const edges = [topCapY, bottomY];
    const splash = (x, y, n, power) => {
        for (let i = 0; i < n; i++) W.sp.push({ x: x + (Math.random() - 0.5) * 4, y, vx: (Math.random() - 0.5) * 2.4 * power, vy: -(1.2 + Math.random() * 2.2) * power, l: 0, life: 16 + Math.random() * 14, r: 0.6 + Math.random() * 0.6 });
        if (W.sp.length > 40) W.sp.splice(0, W.sp.length - 40);
    };
    // новые капли на кромках: чем мокрее, тем чаще; от дождя — с маленьким всплеском
    for (let c = 0; c < 2; c++) {
        let cnt = 0; for (const b of W.beads) if (b.c === c) cnt++;
        const we = wetE[c];
        if (cnt < 3 + Math.round(we * 4) && Math.random() < 0.05 * we * dt) {
            const x = capX + 5 + Math.random() * (capW - 10);
            W.beads.push({ c, x, rm: 1.0 + Math.random() * 1.2, age: 0, life: 260 + Math.random() * 360 });
            if (rk > 0.05) splash(x, stumpRim ? stumpRim(x,c) : edges[c], 2 + (Math.random() * 2 | 0), 0.8);
        }
    }
    // капля набухает под нижней кромкой шляпки верхней трубы и срывается
    if (!W.drip && wet > 0.1 && Math.random() < 0.012 * wet * dt) W.drip = { x: capX + 7 + Math.random() * (capW - 14), y: dripY, v: 0, g: 0, fall: false, r: 1.0 + Math.random() * 0.8 };
    ctx.fillStyle = 'rgb(172, 208, 245)';
    // лежащие капли-бусинки: появляются, чуть набухают и со временем высыхают
    for (let i = W.beads.length - 1; i >= 0; i--) {
        const b = W.beads[i]; b.age += dt;
        if (b.age > b.life || wetE[b.c] < 0.02) { W.beads.splice(i, 1); continue; }
        // В сохранённом полёте могли остаться капли широкой прямой кромки.
        if (stumpRim) b.x = Math.max(capX + 5, Math.min(capX + capW - 5, b.x));
        const gr = Math.min(1, b.age / 35), fd = Math.min(1, (b.life - b.age) / 60), r = b.rm * (0.4 + 0.6 * gr) * (0.6 + 0.4 * fd), y = stumpRim ? stumpRim(b.x,b.c) : edges[b.c];
        // Дождевые капли плавно набирают и теряют яркость вместе с влажностью.
        const rain = rainWet > 0 && !gw && !pipe._wet;
        const visibility = rain ? gr * stormSmooth(.02,.32,rainWet) * stormSmooth(0,12,b.life-b.age) : 1;
        ctx.globalAlpha = 0.72 * Math.min(1, fd + 0.2) * visibility;
        ctx.beginPath(); ctx.ellipse(b.x, y, r, r * 1.15, 0, Math.PI, 0); ctx.ellipse(b.x, y, r, r * 0.4, 0, 0, Math.PI); ctx.fill();
        ctx.globalAlpha = (rain ? .36 : .9) * fd * visibility; ctx.fillStyle = rain ? '#A8C6E8' : '#F2FAFF';
        ctx.fillRect(b.x - r * 0.45, y - r * 0.85, Math.max(0.6, r * 0.45), Math.max(0.6, r * 0.45));
        ctx.fillStyle = 'rgb(172, 208, 245)';
    }
    // стекающая капля
    const d = W.drip;
    if (d) {
        if (!d.fall) {
            if (stumpRim) {
                d.x = Math.max(capX + 7, Math.min(capX + capW - 7, d.x));
                d.y = stumpRim(d.x,0);
            }
            d.g += dt / 55;
            const k = Math.min(1, d.g), r = d.r * (0.5 + 0.5 * k);
            ctx.globalAlpha = 0.8;
            ctx.beginPath(); ctx.ellipse(d.x, d.y + r * (0.6 + 0.9 * k), r, r * (1 + 0.7 * k), 0, 0, Math.PI * 2); ctx.fill();   // капля вытягивается вниз
            if (d.g >= 1) { d.fall = true; d.v = 0.6; d.y += r * 1.6; }
        } else {
            d.v = Math.min(10, d.v + 0.26 * dt); d.y += d.v * dt;
            ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.moveTo(d.x - d.r * 0.55, d.y); ctx.lineTo(d.x, d.y - d.r * (1.4 + d.v * 0.55)); ctx.lineTo(d.x + d.r * 0.55, d.y); ctx.fill();   // хвостик
            ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
            const hitY = stumpRim ? stumpRim(d.x,1) : bottomY;
            // Капля рисуется относительно трубы, сова движется в координатах мира.
            const hitX = pipe.x + pipePickups.shake(pipe) + d.x;
            if (d.y >= hitY || d.y > height) {
                if (d.y >= hitY) { splash(d.x, hitY, 5, 1); W.beads.push({ c: 1, x: d.x, rm: 0.9 + Math.random() * 0.6, age: 0, life: 200 + Math.random() * 200 }); }
                W.drip = null;
            }
            // капля попала в сову: маленький всплеск, на сове остаётся капелька и стекает по ней (в щите — просто разбивается о щит)
            else if (typeof gameActive !== 'undefined' && gameActive && owl.visible !== false && Math.hypot(hitX - owl.x, d.y - owl.y) < owl.radius * 1.05) {
                if (!(typeof shieldTime !== 'undefined' && shieldTime > 0) && typeof waterDripOwl === 'function') waterDripOwl(hitX, d.y);
                splash(d.x, d.y, 3, 0.8);
                W.drip = null;
            }
        }
    }
    // брызги: мелкие капли разлетаются и падают
    for (let i = W.sp.length - 1; i >= 0; i--) {
        const p = W.sp[i]; p.l += dt;
        if (p.l >= p.life) { W.sp.splice(i, 1); continue; }
        p.vy += 0.2 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        ctx.globalAlpha = 0.8 * (1 - p.l / p.life);
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
}

function drawSparkleStar(cx, cy, spikes, outerRadius, innerRadius, color, alpha) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    let rot = (Math.PI / 2) * 3;
    let step = Math.PI / spikes;

    ctx.beginPath();
    ctx.moveTo(cx, cy - outerRadius);
    for (let i = 0; i < spikes; i++) {
        let x = cx + Math.cos(rot) * outerRadius;
        let y = cy + Math.sin(rot) * outerRadius;
        ctx.lineTo(x, y);
        rot += step;

        x = cx + Math.cos(rot) * innerRadius;
        y = cy + Math.sin(rot) * innerRadius;
        ctx.lineTo(x, y);
        rot += step;
    }
    ctx.lineTo(cx, cy - outerRadius);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

// ===== v0.13.63: декоративные трубы в главном меню — логотип всегда пролетает в проёме =====
let menuPipes = [];
const MENU_PIPE = { w: 86, step: 262, speed: 1.2, lc: 0, lh: 0, t: 0, cy: null, t0: 0 };
function menuLogoBox() {   // центр и высота логотипа в мировых координатах (через долю от высоты холста — не зависит от зума)
    const lg = document.querySelector('#startScreen > .menu-logo-wrap > div'), cv = document.getElementById('gameCanvas');
    if (!lg || !cv) return;
    const a = lg.getBoundingClientRect(), c = cv.getBoundingClientRect();
    if (!c.height || !a.height) return;
    MENU_PIPE.lc = ((a.top + a.height / 2) - c.top) / c.height * height;
    MENU_PIPE.lh = a.height / c.height * height;
    // Ограничиваем проём с двух сторон одинаково. На коротком экране
    // шляпки труб и кромки льдин должны оставаться над кнопкой тарифов.
    // При выезде панелей их временный translate не должен менять размер проёма.
    if (window.__logoDrop && MENU_PIPE.viewport === height && MENU_PIPE.maxGap != null) return;
    const top = document.getElementById('profPlate')?.getBoundingClientRect();
    const bottom = document.getElementById('accessBtn')?.getBoundingClientRect();
    const center = a.top + a.height / 2;
    const room = top?.height && bottom?.height ? Math.min(center-top.bottom, bottom.top-center) : Infinity;
    MENU_PIPE.maxGap = Math.max(MENU_PIPE.lh + 48, 2 * room * height / c.height - 60);
}
function menuPipeGap() {
    const wide = width > height * 1.15;
    const gap = Math.max(wide ? 190 : 210, MENU_PIPE.lh + (wide ? 105 : 150));
    if (tutorialSession) return gap;
    return Math.min(gap - (wide ? 24 : 48), MENU_PIPE.maxGap ?? Infinity);
}
function menuPipeMake(x) {
    const p = { x, width: MENU_PIPE.w, passed: true };
    menuPipeFit(p); return p;
}
function menuPipeFit(p, off) {   // проём ровно по центру логотипа (на загрузке — по центру совы): сверху и снизу одинаковый зазор
    const g = menuPipeGap(), c = MENU_PIPE.cy;
    p.gap = g; p.top = c - g / 2 - (off || 0); p.bottom = height - (c + g / 2) - (off || 0);   // bottom — высота нижней трубы от низа экрана
}
function menuOwlCenter() {   // центр совы экрана загрузки в мировых координатах
    const o = document.getElementById('blOwlCv'), cv = document.getElementById('gameCanvas');
    if (!o || !cv) return height / 2;
    const a = o.getBoundingClientRect(), c = cv.getBoundingClientRect();
    return c.height && a.height ? ((a.top + a.height / 2) - c.top) / c.height * height : height / 2;
}
function menuPipesBootStart() {   // тап на загрузке: пока сова заряжает ШАЗАМ, трубы быстро выезжают сверху и снизу, сова — в проёме
    menuLogoBox();
    MENU_PIPE.cy = menuOwlCenter(); MENU_PIPE.t0 = performance.now();
    menuPipes = [];
    const x0 = width / 2 - MENU_PIPE.w / 2;
    let x = x0; while (x > -MENU_PIPE.w) x -= MENU_PIPE.step;
    for (x += MENU_PIPE.step; x < width + MENU_PIPE.step; x += MENU_PIPE.step) menuPipes.push(menuPipeMake(x));
}
function drawMenuPipes() {
    const glide = performance.now() < (window.__logoGlideUntil || 0);   // логотип плавно переезжает — проём труб едет точно вместе с ним
    if (++MENU_PIPE.t % 15 === 1 || !MENU_PIPE.lh || glide || MENU_PIPE.viewport !== height) {
        menuLogoBox();
        MENU_PIPE.viewport = height;
    }
    if (!MENU_PIPE.lh) return;
    // До полного вылета совы обе трубы держат её высоту.
    const transition = window.__logoDrop;
    if (window.__booting) {
        MENU_PIPE.cy = menuOwlCenter();
    } else if (transition) {
        if (transition.from == null) transition.from = MENU_PIPE.cy ?? MENU_PIPE.lc;
        const t = Math.min(1, (performance.now() - transition.t0) / transition.liftMs);
        // Длинное торможение без резкой остановки у логотипа.
        const remaining = (1 - t) ** 3 * (1 + 3 * t);
        MENU_PIPE.cy = MENU_PIPE.lc + (transition.from - MENU_PIPE.lc) * remaining;
    } else MENU_PIPE.cy = MENU_PIPE.lc;
    const ia = MENU_PIPE.t0 ? Math.min(1, (performance.now() - MENU_PIPE.t0) / 380) : 1;
    const off = (1 - ia) ** 3 * height * 0.6;
    const v = MENU_PIPE.speed * dtMult * (window.__bgSpeed || 1);
    if (!window.__booting && typeof menuFxTick === 'function') menuFxTick(MENU_PIPE.speed * (window.__bgSpeed || 1));
    menuPipes.forEach((p) => { p.x -= v; });
    menuPipes = menuPipes.filter((p) => p.x + p.width > -20);
    if (!menuPipes.length) { for (let x = width * 0.12; x < width + MENU_PIPE.step; x += MENU_PIPE.step) menuPipes.push(menuPipeMake(x)); }
    while (menuPipes[menuPipes.length - 1].x < width + 20) menuPipes.push(menuPipeMake(menuPipes[menuPipes.length - 1].x + MENU_PIPE.step));
    const sq = currentDifficultySqueeze, cf = currentCompressionFactor;
    currentDifficultySqueeze = 0; currentCompressionFactor = 0;
    try { menuPipes.forEach((p) => { menuPipeFit(p, off); drawPipe(p); }); }
    finally { currentDifficultySqueeze = sq; currentCompressionFactor = cf; }
}
