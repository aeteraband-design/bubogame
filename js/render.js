// Волны читают изображение сцены каждый кадр. Не используем их источник
// для обычного полёта и вращения камеры после окончания галлюцинаций.
const forestLayers={vision:null,tilt:null};
function draw(preview) {
    const main=ctx;
    const sky=!preview&&SkyFlight.current();
    if(!preview&&ctx.canvas===canvas)clearOwlView();
    const forest=!preview&&gameActive&&route.current===3&&ctx.canvas===canvas;
    const tipsy=forest&&currentDrunkFactor>.001;
    const vision=forest&&routeEffects.pickupVision()>0;
    const scale=viewScale*renderScale*WORLD_K;
    if(!tipsy&&!vision){
        ctx.setTransform(scale,0,0,scale,0,0);
        drawView(preview,main,sky);
        return;
    }
    const cap=tipsy?(gfxQuality==='high'?1200:gfxQuality==='medium'?1050:850):gfxQuality==='high'?1536:gfxQuality==='medium'?1360:960;
    const ratio=Math.min(1,cap/Math.max(canvas.width,canvas.height));
    const w=Math.round(canvas.width*ratio),h=Math.round(canvas.height*ratio);
    const key=vision?'vision':'tilt';
    const fresh=!forestLayers[key];
    const waveSurface=forestLayers[key]??=document.createElement('canvas');
    if(waveSurface.width!==w||waveSurface.height!==h){waveSurface.width=w;waveSurface.height=h}
    const layer=waveSurface.getContext('2d',vision?{willReadFrequently:true}:{alpha:false});
    if(!layer||layer.isContextLost?.()){
        forestLayers[key]=null;
        ctx.setTransform(scale,0,0,scale,0,0);
        drawView(preview,main,sky);
        return;
    }
    if(fresh)applyShadowQuality(layer);
    try{
        ctx=layer;
        ctx.setTransform(scale*w/canvas.width,0,0,scale*h/canvas.height,0,0);
        drawView(preview,main,sky);
    }finally{ctx=main}
}
function finishScene(output){
    if(routeEffects.waves(ctx.canvas,width,output)||output===ctx)return;
    output.save();
    output.resetTransform();
    output.drawImage(ctx.canvas,0,0,output.canvas.width,output.canvas.height);
    output.restore();
}
function drawView(preview,output,sky) {
    function scene(target=output){
        if(!sky){drawScene(preview,target);return}
        ctx.save();
        try{
            SkyFlight.draw(ctx,sky);
            if(sky.phase!=='gate' && routeEffects.visible()){
                routeEffects.vision();
                routeEffects.overlay();
            }
            finishScene(target);
        }finally{ctx.restore()}
    }
    const ssEl = draw.__ss || (draw.__ss = document.getElementById('startScreen'));
    const df = (ssEl && !ssEl.classList.contains('hidden')) ? 0 : (preview?.cameraDrunk ?? tutorialCameraDrunk ?? currentDrunkFactor);   // в меню — без «пьяного» качания экрана: меню сразу ровное
    if (df > 0.001) {
        // В лесу используем отдельный слой и на небольшом экране. Поворачиваем
        // его целиком, не заставляя каждую деталь озера рисоваться под углом.
        // Для галлюцинаций сохраняем прежний порядок наложения волн.
        const composite=output!==ctx&&!routeEffects.visible();
        if(composite)scene(ctx);
        const camera=composite?output:ctx;
        camera.save();
        try{
            const scale=viewScale*renderScale*WORLD_K;
            if(composite)camera.setTransform(scale,0,0,scale,0,0);
            const angle=Math.sin(frame*.035)*.04*df;
            const z=1+(.07+.025*Math.sin(frame*.05+1))*df;
            // Слой леса, градиент карты и фон неба непрозрачны. Пропускаем заливку,
            // когда после поворота все углы остаются внутри кадра.
            // Запас в 4 пикселя с каждой стороны учитывает фильтрацию и округление.
            const w=output.canvas.width,h=output.canvas.height;
            const covered=(composite && ctx.canvas===forestLayers.tilt ||
                clipSpriteMargins && output===ctx && gameActive && !preview) &&
                camera.globalAlpha===1 && camera.globalCompositeOperation==='source-over' &&
                Math.abs(width*scale-w)<1 && Math.abs(height*scale-h)<1 &&
                (z-1)*Math.min(w,h)>Math.abs(angle)*Math.max(w,h)+8;
            if(!covered){
                camera.fillStyle='#090117';
                camera.fillRect(0,0,width,height);
            }
            camera.translate(width/2,height/2);
            camera.rotate(angle);
            camera.scale(z,z);
            camera.translate(-width/2,-height/2);
            if(composite)camera.drawImage(ctx.canvas,0,0,output.canvas.width/scale,output.canvas.height/scale);
            else scene();
        }finally{camera.restore()}
    } else {
        scene();
    }
}

let camZoom = 1;
// Маленькие заготовленные картинки для шлейфа: снежинка (холодная палитра) и пузырёк коктейля
let __flapSnow = null, __flapBubble = null;
function flapSnowSprite() {
    if (__flapSnow) return __flapSnow;
    const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d');
    g.translate(16, 16); g.strokeStyle = '#E0F2FE'; g.lineCap = 'round'; g.lineWidth = 2.2;
    g.shadowColor = '#7DD3FC'; g.shadowBlur = 5;
    for (let k = 0; k < 6; k++) {
        g.save(); g.rotate(k * Math.PI / 3);
        g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -12); g.moveTo(0, -7); g.lineTo(-3.5, -10); g.moveTo(0, -7); g.lineTo(3.5, -10); g.stroke();
        g.restore();
    }
    g.fillStyle = '#BAE6FD'; g.beginPath(); g.arc(0, 0, 2.2, 0, Math.PI * 2); g.fill();
    return (__flapSnow = c);
}
function flapBubbleSprite() {
    if (__flapBubble) return __flapBubble;
    const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d');
    const grd = g.createRadialGradient(13, 12, 1, 16, 16, 14);
    grd.addColorStop(0, 'rgba(255,255,255,0.55)'); grd.addColorStop(0.55, 'rgba(45,212,191,0.18)'); grd.addColorStop(1, 'rgba(45,212,191,0.05)');
    g.fillStyle = grd; g.beginPath(); g.arc(16, 16, 13, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(153,246,228,0.9)'; g.lineWidth = 2; g.beginPath(); g.arc(16, 16, 13, 0, Math.PI * 2); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.ellipse(11, 10, 3.2, 2, -0.6, 0, Math.PI * 2); g.fill();
    return (__flapBubble = c);
}
// Отрисовка списка частиц (снежинки, пузырьки, кружочки, перья и т. д.) — общая для игры и для тестовой вкладки
function drawParticleList(list) {
    const alpha=ctx.globalAlpha;
    list.forEach(pt => {
        if ((pt.kind === 'wdrop' || pt.kind === 'wbub') && typeof waterDrawPart === 'function') { waterDrawPart(pt); return; }   // брызги «Водонапора»
        if(pt.kind==='ricochet'){
            ctx.save();ctx.translate(pt.x,pt.y);
            ctx.rotate(pt.angle||0);
            if(pt.token.type==='skySign'){
                const sky=SkyFlight.current();
                if(sky)SkyArt.mark(ctx,sky,pt.rebound.index,0,0);
            }else paintToken(ctx,{...pt.token,x:0,y:0,scale:1});
            ctx.restore();
            return;
        }
        if (pt.kind === 'snow' || pt.kind === 'bubble') {
            const spr = pt.kind === 'snow' ? flapSnowSprite() : flapBubbleSprite(), s = pt.size * 2;
            ctx.globalAlpha = alpha*Math.max(0, Math.min(1, pt.alpha));
            if (pt.kind === 'snow') {
                ctx.save(); ctx.translate(pt.x, pt.y); ctx.rotate(pt.angle); ctx.drawImage(spr, -s / 2, -s / 2, s, s); ctx.restore();
            } else ctx.drawImage(spr, pt.x - s / 2, pt.y - s / 2, s, s);
            ctx.globalAlpha = alpha;
            return;
        }
        if (pt.kind==='glass') {
            ctx.save();ctx.translate(pt.x,pt.y);ctx.rotate(pt.angle);
            ctx.globalAlpha=alpha*pt.alpha;ctx.fillStyle=pt.color;
            ctx.beginPath();ctx.moveTo(-1,-3);ctx.lineTo(1,-2);ctx.lineTo(.4,4);ctx.fill();
            ctx.restore();
        } else if (pt.isRing) {
            ctx.save();
            ctx.globalAlpha = alpha*Math.max(0, pt.alpha);
            ctx.strokeStyle = pt.color;
            ctx.lineWidth = 1.6;
            ctx.shadowColor = pt.color;
            ctx.shadowBlur = 8;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        } else if (pt.isFeather) {
            ctx.save();
            ctx.globalAlpha = alpha*Math.max(0, pt.alpha);
            ctx.translate(pt.x, pt.y);
            ctx.rotate(pt.angle || 0);
            ctx.scale(pt.size / 17, pt.size / 17);
            lastHeartArt.drawFeather(ctx, pt.tone);
            ctx.restore();
        } else if (pt.isStar) {
            drawSparkleStar(pt.x, pt.y, 4, pt.size, pt.size * 0.28, pt.color, alpha*pt.alpha);
        } else if (pt.isWisp) {
            ctx.save();
            ctx.globalAlpha = alpha*Math.max(0, pt.alpha);
            ctx.fillStyle = pt.color;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        } else {
            ctx.save();
            ctx.globalAlpha = alpha*Math.max(0, pt.alpha);
            ctx.fillStyle = pt.color;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    });
}

function drawScene(preview,output=ctx,backgroundOnly=false,skyDrop=0,gate=null) {
    // Непрозрачный градиент неба сам заполняет холст целиком.
    // Поворот экрана на паузе или на вопросе восстанавливает кадр без новой молнии.
    if (!preview && (!backgroundOnly || SkyFlight.current()) &&
        !(gameActive && (flightHeld || FlightWorld.waiting || FlightQuiz.frozen))) stormUpdate();
    drawRouteSky();
    if (!window.__starGlow) {
        const c = document.createElement('canvas'); c.width = c.height = 32;
        const g = c.getContext('2d');
        const rg = g.createRadialGradient(16, 16, 0, 16, 16, 16);
        rg.addColorStop(0, 'rgba(255,255,255,0.75)'); rg.addColorStop(0.35, 'rgba(255,255,255,0.28)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = rg; g.fillRect(0, 0, 32, 32);
        window.__starGlow = c;
    }
    ctx.fillStyle = '#FFFFFF';
    const starK = stormStarK();   // в грозу звёзды почти скрыты тучами
    for (const st of stars) {
        st.alpha += (Math.random() - 0.5) * 0.05 * dtMult;
        st.alpha = Math.max(0.2, Math.min(0.95, st.alpha));
        ctx.globalAlpha = st.alpha * starK;
        if (starK < 0.05) continue;
        if (st.size > 1.2 / WORLD_K && gfxQuality !== 'low') ctx.drawImage(window.__starGlow, st.x - 6 / WORLD_K, st.y - 6 / WORLD_K, 12 / WORLD_K, 12 / WORLD_K);   // свечение крупных звёзд — как на загрузке
        ctx.beginPath(); ctx.arc(st.x, st.y, st.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    const dsEl = drawScene.__el || (drawScene.__el = { s: document.getElementById('startScreen'), g: document.getElementById('gameOverModal') });
    const isStartMenuOpen = !dsEl.s.classList.contains('hidden');
    const isGameOverOpen = !dsEl.g.classList.contains('hidden');
    if (isStartMenuOpen && !drawScene.__wasMenu && !window.__booting && !window.__logoDrop) {   // вернулись из игры в меню — сразу готовый вид, как после загрузки: без доводки камеры, скорости фона и труб
        camZoom = 1; window.__bgSpeed = 1;
        if (typeof MENU_PIPE !== 'undefined') { MENU_PIPE.cy = null; MENU_PIPE.t = 0; MENU_PIPE.t0 = 0; }
    }
    drawScene.__wasMenu = isStartMenuOpen;
    if(skyDrop&&!tutorialSession)ctx.translate(0,skyDrop);
    drawMoon(skyDrop);
    if(skyDrop&&tutorialSession)ctx.translate(0,skyDrop);
    stormDrawBack();      // гроза: тучи, зарницы и разряды — позади домов
    const bgK = window.__bgSpeed || 1;
    if (!gameActive) cityOffset += 0.5 * dtMult * bgK;   // в меню и на паузе город медленно плывёт
    ctx.save();routeEffects.bend();
    drawCity();
    ctx.restore();if(!backgroundOnly)routeEffects.vision();
    stormDrawCityLight(); // мокрые крыши и подсветка фасадов вспышкой
    // На обычной графике тонируем только пейзаж. Не рисуем сову, щит,
    // воду и огонь повторно в отдельных холстах поверх затемнения.
    const detailedStorm=!citySnow() && gfxQuality==='high' && stormGradeK()>=.02;
    if(!detailedStorm) stormGrade();
    if(!tutorialSession && (route.current===2 || route.current===3))routeMotion.windows(CITIES[route.current].id);
    shazamDrawStreaks();

    if (gameActive || waitingFirstTap || isStartMenuOpen || isGameOverOpen) {
        drawClouds();
    }
    if(backgroundOnly)return;
    if(gate)gate.paint();

    const lens=gate?.lens??camZoom;
    ctx.save();
    if (Math.abs(lens - 1) > 0.0005) { ctx.translate(width / 2, height / 2); ctx.scale(lens, lens); ctx.translate(-width / 2, -height / 2); }
    if (preview) preview.owlTransform = ctx.getTransform();
    const owlInPlay = (gameActive || waitingFirstTap) && !isStartMenuOpen;   // в меню, его окнах и на экране поражения сову не рисуем
    const owlBehind = shazamOwlBehind() && owlInPlay;   // ШАЗАМ: сова пролетает за трубой — рисуем её до труб
    if (owlBehind) { drawSpeedStars(); if (!preview) owl.draw(); }
    window.__sceneDrawn = true;
    const booting = !!window.__booting;   // на экране загрузки — только фон: небо, город, облака (без труб, значков и совы)
    if (booting && window.__bootPipes && typeof drawMenuPipes === 'function') drawMenuPipes();   // тап на загрузке — трубы выезжают вокруг совы
    if (!booting) {
    drawCrystals();   // огненные шары «Опасных труб» — за трубами: выныривают из одной и скрываются в другой
    // потоки «Водонапора» — за трубами; в дождь вода рисуется один раз — поверх серой пелены (stormDrawHotFx), а не дважды
    if (!detailedStorm && typeof drawWater === 'function') drawWater();
    if (isStartMenuOpen && typeof drawMenuPipes === 'function') drawMenuPipes(); else pipes.forEach(drawPipe);   // в меню — свои декоративные трубы вокруг логотипа
    if (!isStartMenuOpen && route.current === 3 && !tutorialSession) routeGates.drawBirds();
    if (typeof crystalDrawHeat === 'function') crystalDrawHeat(0.5);   // «Опасные трубы»: трубы калятся, из устьев — красный туман
    if (typeof drawWaterFront === 'function') drawWaterFront();   // пена и водяная пыль «Водонапора» — поверх труб

    items.forEach(it => {
        if ((it.type === 'stamina' || it.type === 'infinite') && it.trail && it.trail.length > 2) {
            ctx.save();
            const ringOffsets = [
                { idx: 2, alpha: 0.45, lineWidth: 1.6 },
                { idx: 5, alpha: 0.25, lineWidth: 1.3 },
                { idx: 7, alpha: 0.12, lineWidth: 1.0 }
            ];

            const trailColor = (CATEGORIES[it.type] && CATEGORIES[it.type].color) || '#00F0FF';
            // кольца-следы со свечением — из заготовки (тень рисуется один раз, а не каждый кадр)
            const devR = tokDevScale(ctx), lowQ = gfxQuality === 'low', rad = it.radius;
            ringOffsets.forEach(cfg => {
                if (cfg.idx < it.trail.length) {
                    const pt = it.trail[cfg.idx];
                    const pad = rad + cfg.lineWidth + (lowQ ? 2 : 16 / devR);
                    const spr = tokSprite(`r|${trailColor}|${rad}|${cfg.lineWidth}|${devR}|${lowQ ? 1 : 0}`, devR, pad, pad, (g) => {
                        g.beginPath(); g.arc(0, 0, rad, 0, Math.PI * 2);
                        g.strokeStyle = trailColor; g.lineWidth = cfg.lineWidth;
                        if (!lowQ) { g.shadowColor = trailColor; g.shadowBlur = 6; }
                        g.stroke();
                    });
                    ctx.globalAlpha = cfg.alpha; ctx.shadowBlur = 0;
                    ctx.drawImage(spr.c, pt.x + spr.x, pt.y + spr.y, spr.w, spr.h);
                }
            });
            ctx.globalAlpha = 1;
            ctx.restore();
        }
    });

    if (!detailedStorm) items.forEach(encounters.drawPickup);   // в дождь значки рисуются позже, поверх серой «пелены»
    }

    if(owlInPlay && !preview) {encounters.draw();FlightRing.behindOwl(ctx)}
    drawParticleList(particles);
    if (owlInPlay && !preview && route.current===2 && !tutorialSession) NorthShots.overlay(ctx);

    if (!owlBehind && !booting && owlInPlay) {   // сова видна только в игре — на фоне меню и окон её нет
        drawSpeedStars();
        if (!preview) drawFlightOwl();
    }
    if (owlInPlay && !preview) routeFauna.overlay();
    if (owlInPlay && !preview && route.current===3 && !tutorialSession) forestLife.overlay();
    if (typeof drawShieldBubbles === 'function') drawShieldBubbles();   // пузырьки от щита
    shazamDrawFx();
    drawIceShards();
    ctx.restore();   // конец слоя камеры
    if(detailedStorm) {
        stormGrade();
        if(!booting) {
            const lk=stormGradeK();
            stormDrawHotFx(lk,lens);
            const litOwl=stormDrawLitTokens(lk,lens,!preview);
            if(!preview) stormDrawLitOwl(lk,lens,litOwl);
        }
    }
    if(owlInPlay && !preview && (routeEffects.visible() || routeEffects.scattering)){
        ctx.save();ctx.translate(width/2,height/2);ctx.scale(lens,lens);ctx.translate(-width/2,-height/2);routeEffects.overlay();ctx.restore();
    }
    if(!preview && !routeEffects.locked() && !routeEffects.napping)routeEffects.hideIceHint();
    stormDrawRain(1,lens);
    if(!gate)finishScene(output);
}

function drawFlightOwl() {
    if (currentFreezeFactor > 0.01 && owl.visible) drawFrozenOwl(tutorialIceShineOffset);
    else if(routeEffects.visible()===4)routeEffects.copies();
    else {ctx.save();routeEffects.applyRecoil();owl.draw();ctx.restore();}
}

let tutorialPausePreview = null;
let tutorialCameraDrunk = null;
let tutorialIceShineOffset = 0;
function drawTutorialPause(timestamp) {
    if (document.hidden || !gameActive || !owl.visible || !(drunkTime > 0 || freezeTime > 0 || overeatTime > 0)) return;
    const p = tutorialPausePreview || (tutorialPausePreview = {
        timestamp, time: 0, cameraDrunk: tutorialCameraDrunk ?? currentDrunkFactor,
        still: matchMedia('(prefers-reduced-motion: reduce)').matches,
        backdrop: document.createElement('canvas')
    });
    const dt = Math.max(0, Math.min(3, (timestamp - p.timestamp) / 16.666));
    p.timestamp = timestamp;
    p.time = p.still ? 0 : Math.min(65, p.time + dt);
    const changed = updateFlightEffectFactors(p.still ? 50 : dt);
    const redrawBackdrop = !p.owlTransform || p.backdrop.width !== canvas.width || p.backdrop.height !== canvas.height;
    const animateEyes = !p.still && drunkTime > 0 && dt > 0;
    const animateIce = !p.still && freezeTime > 0 && dt > 0;
    if (!redrawBackdrop && !changed && !animateEyes && !animateIce) return;
    if (animateEyes) tutorialDrunkEyePhase = (tutorialDrunkEyePhase + dt * DRUNK_EYE_ORBIT_SPEED) % (2 * Math.PI);
    if (animateIce) tutorialIceShineOffset = (tutorialIceShineOffset + dt) % 110;

    const liveDt = dtMult, liveRotation = owl.rotation, liveBlink = window.__noBlink;
    dtMult = 0;
    ctx.save();
    try {
        if (redrawBackdrop) {
            p.backdrop.width = canvas.width;
            p.backdrop.height = canvas.height;
            draw(p);
            p.backdrop.getContext('2d').drawImage(canvas, 0, 0);
        }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(p.backdrop, 0, 0);
        ctx.setTransform(p.owlTransform);
        if (!p.still && drunkTime > 0) {
            const fade = Math.min(1, (65 - p.time) / 12);
            owl.rotation += Math.sin(p.time * 0.09) * 0.12 * currentDrunkFactor * fade;
        }
        window.__noBlink = true;
        drawFlightOwl();
    } finally {
        dtMult = liveDt;
        owl.rotation = liveRotation;
        window.__noBlink = liveBlink;
        ctx.restore();
    }
}

// ?qa=pause показывает только сводку после остановки. Без сети и записи.
const flightMeterMode = new URLSearchParams(location.search).get('qa');
let flightMeter = ['1','pause'].includes(flightMeterMode) ? createFlightMeter(flightMeterMode) : null;
function createFlightMeter(mode) {
    const panel = document.createElement('div');
    panel.style.cssText = 'position:fixed;left:8px;top:calc(10% + 10px);z-index:1999;pointer-events:none;background:#160b32df;color:white;padding:5px;border-radius:6px;white-space:pre;font:11px/1.35 monospace';
    panel.id = 'flightMeter';
    panel.setAttribute('aria-hidden','true');
    panel.hidden = true;
    document.body.appendChild(panel);
    let elapsed = 0, frames = 0, worst = 0, flash = 0, wasFlash = false;
    // Сводка только в диагностике. Одна гистограмма на сценарий, без списка кадров.
    const groups = new Map();
    let previous = '', paused = false;
    function align() {
        const right = document.documentElement.classList.contains('hud-ll');
        panel.style.left = right ? 'auto' : '8px';
        panel.style.right = right ? '8px' : 'auto';
    }
    // Суммы по миллисекундным интервалам дают 1% low без сортировки всех кадров.
    const counts=new Uint32Array(2001), sums=new Float64Array(counts.length);
    const slowest=Array.from({length:5},()=>({dt:0}));
    let total=0, duration=0, logic=0, drawing=0, touches=0, latency=0, maxTap=0;
    let pending=0, flags=0, map=0, leg=0, before=0, drawAt=0, logicMs=0, drawMs=0;
    const names=['Молния','Непогода','Опьянение','ШАЗАМ','Щит','Плохой щит','Ускорение','Замедление',
        'Лёд','Переедание','Сжатие','Перо','Галлюцинации'];
    const effects=bits=>names.filter((_,i)=>bits&(1<<i)).join(', ')||'без эффектов';
    function record(dt){
        const bin=Math.min(2000,Math.round(dt));
        counts[bin]++;sums[bin]+=dt;
        total++;duration+=dt;logic+=logicMs;drawing+=drawMs;
        if(dt<=slowest[4].dt)return;
        const entry=slowest[4];
        let i=4;
        while(i&&slowest[i-1].dt<dt){slowest[i]=slowest[i-1];i--}
        slowest[i]=entry;
        entry.dt=dt;entry.at=duration;entry.flags=flags;entry.map=map;entry.leg=leg;
        entry.logic=logicMs;entry.draw=drawMs;
    }
    function low(){
        if(total<100)return '—';
        const n=Math.ceil(total*.01);
        let rest=n,ms=0;
        for(let i=counts.length-1;i>=0&&rest;i--)if(counts[i]){
            const take=Math.min(rest,counts[i]);
            ms+=sums[i]*take/counts[i];rest-=take;
        }
        return Math.round(1000*n/ms);
    }
    function input(t){
        if(t>0&&!pending)pending=t;
    }
    function beginDraw(){
        drawAt=performance.now();
        logicMs=drawAt-before;
    }
    function showReport(summary,report){
        panel.classList.add('fps-report');
        panel.removeAttribute('aria-hidden');
        panel.innerHTML='<div class="fps-head"><strong></strong><button type="button" aria-expanded="false">Подробнее</button></div>'+
            '<div class="fps-brief"></div><pre hidden></pre><button type="button" class="fps-copy">Скопировать отчёт</button>';
        const details=panel.querySelector('pre'), toggle=panel.querySelector('button'), copy=panel.querySelector('.fps-copy');
        panel.querySelector('strong').textContent=summary;
        const brief=panel.querySelector('.fps-brief');
        brief.textContent=report.slice(1,3).join('\n');
        const text=report.join('\n');
        details.textContent=text;
        function expand(on){
            details.hidden=!on;brief.hidden=on;
            toggle.textContent=on?'Свернуть':'Подробнее';
            toggle.setAttribute('aria-expanded',String(on));
        }
        toggle.onclick=()=>expand(details.hidden);
        copy.onclick=async()=>{
            try{
                if(!navigator.clipboard?.writeText)throw Error();
                await navigator.clipboard.writeText(text);
                copy.textContent='Скопировано ✓';
            }catch{
                if(!copy.isConnected)return;
                expand(true);
                const range=document.createRange(),selection=window.getSelection();
                range.selectNodeContents(details);
                selection.removeAllRanges();selection.addRange(range);
                let ok=false;
                try{ok=document.execCommand('copy')}catch{}
                if(ok)selection.removeAllRanges();
                copy.textContent=ok?'Скопировано ✓':'Скопируй выделенный текст';
            }
        };
        panel.hidden=false;
    }
    function summarize() {
        if(menuStart)reset();
        if(paused||!total)return;
        paused=true;
        const fps=Math.round(total*1000/duration);
        let p=0,needed=Math.ceil(total*.95);
        while(needed>counts[p])needed-=counts[p++];
        const summary=fps+' FPS · 1% Low '+low();
        const standalone=navigator.standalone||matchMedia('(display-mode: standalone)').matches;
        const rows=[
            document.title+' · '+CITIES[map].name,
            'Пик '+Math.round(slowest[0].dt)+' мс · p95 '+p+(p===2000?'+':'')+' мс · '+(duration/1000).toFixed(1)+' с',
            'Логика '+(logic/total).toFixed(1)+' мс · Рисование '+(drawing/total).toFixed(1)+' мс',
            summary+' · Кадры '+total,
            'Касание → отправка кадра, мс: '+(touches?(latency/touches).toFixed(1)+' сред., '+Math.round(maxTap)+' макс. ('+touches+')':'—'),
            'Эффекты: '+effects(flags),
            'Экран '+innerWidth+'×'+innerHeight+' · DPR '+devicePixelRatio,
            'Холст '+canvas.width+'×'+canvas.height+' · '+gfxQuality,
            (standalone?'С иконки':'Браузер')+' · '+(navigator.userAgentData?.platform||navigator.platform||'')+' · '+navigator.userAgent,
            '', 'Сцены · FPS · p95 мс · >33 мс'
        ];
        for(const [label,g] of groups){
            let count=Math.ceil(g.n*.95),p95=0;
            while(count>g.hist[p95])count-=g.hist[p95++];
            rows.push(label+'  '+Math.round(g.n*1000/g.ms)+' · '+p95+(p95===500?'+':'')+' · '+Math.round(100*g.slow/g.n)+'%');
        }
        rows.push('','Долгие кадры · время в полёте');
        for(const f of slowest)if(f.dt){
            rows.push((f.at/1000).toFixed(1)+' с · '+Math.round(f.dt)+' мс · '+CITIES[f.map].name+
                (f.leg===3?' · Блиц':f.leg?' · Небо '+(f.leg===4?3:f.leg):'')+' · '+effects(f.flags)+
                ' (логика '+f.logic.toFixed(1)+', рисование '+f.draw.toFixed(1)+' мс)');
        }
        showReport(summary,rows);
    }
    function reset() {
        menuStart = menuFrames = 0;
        if (!gameActive && (total || touches)) {
            groups.clear();counts.fill(0);sums.fill(0);
            for(const f of slowest)f.dt=0;
            total=duration=logic=drawing=touches=latency=maxTap=0;
        }
        if(paused){
            panel.classList.remove('fps-report');
            panel.setAttribute('aria-hidden','true');
            panel.replaceChildren();
        }
        pending=0;
        paused = false;
        previous = '';
        panel.hidden = true;
        elapsed = frames = worst = flash = 0;
        wasFlash = false;
    }
    function sample(dt) {
        if (!gameActive) return;
        before=performance.now();
        if (document.hidden || waitingFirstTap || flightHeld) return reset();
        if (paused || menuStart) {const tap=pending;reset();pending=tap}
        if (!(dt > 0)) { previous = ''; return; }
        if (previous) {
            record(dt);
            let g = groups.get(previous);
            if (!g) {
                g = {n:0,ms:0,slow:0,hist:new Uint32Array(501)};
                groups.set(previous,g);
            }
            g.n++; g.ms += dt;
            if (dt>33.34) g.slow++;
            g.hist[Math.min(500,Math.round(dt))]++;
        }
        if (mode === 'pause') return;
        // Интервал относится к предыдущему нарисованному кадру.
        if (wasFlash) flash = Math.max(flash,dt);
        worst = Math.max(worst,dt);
        elapsed += dt;
        frames++;
        if (elapsed < 1000) return;
        align();
        const timer = document.querySelector('#buffBar .buff-tag:not([data-leaving]):not(.in-flight)');
        const gap = timer ? Math.round(timer.getBoundingClientRect().top -
            document.getElementById('topHudStats').getBoundingClientRect().bottom) : null;
        panel.textContent = Math.round(frames*1000/elapsed)+' FPS · '+Math.round(worst)+' мс' +
            '\nМолния макс. '+(flash ? Math.round(flash)+' мс' : '—') +
            '\nЗазор '+(gap == null ? '—' : gap+' px');
        panel.hidden = false;
        elapsed = frames = worst = 0;
    }
    document.addEventListener('visibilitychange',reset);
    function painted() {
        const end=performance.now();
        drawMs=end-drawAt;
        if(pending){
            const ms=end-pending;
            if(ms>=0){latency+=ms;touches++;maxTap=Math.max(maxTap,ms)}
            pending=0;
        }
        map=route.current;
        leg=SkyFlight.current()?.leg||0;
        wasFlash = STORM.flash > .01;
        const tipsy = currentDrunkFactor>.01;
        flags=(wasFlash?1:0)|(stormCover>.1?2:0)|(tipsy?4:0)|(shazamBusy()?8:0)|
            (shieldTime>0?16:0)|(badShieldTime>0?32:0)|(speedBoostTime>0?64:0)|(slowMotionTime>0?128:0)|
            (freezeTime>0?256:0)|(overeatTime>0?512:0)|(compressionTime>0?1024:0)|
            (infiniteStaminaTime>0?2048:0)|(routeEffects.pickupVision()>0?4096:0);
        previous = leg ? 'Небо' : wasFlash ? (tipsy?'Вспышка + эффект':'Вспышка') : tipsy ? 'Опьянение' : stormCover>.1 ? 'Непогода' : 'Полёт';
    }
    // Вне полёта считаем кадры меню отдельно от полёта и его сводки.
    let menuStart = 0, menuFrames = 0;

    function menu(now) {
        if (mode === 'pause') return;
        if (!menuStart) {
            reset();
            menuStart = now;
            align();
            panel.textContent = 'FPS · …';
            panel.hidden = false;
        } else {
            menuFrames++;
            if (now - menuStart < 1000) return;
            panel.textContent = Math.round(1000 * menuFrames / (now - menuStart)) + ' FPS · Меню';
            menuStart = now;
            menuFrames = 0;
        }
    }
    function dispose() {
        document.removeEventListener('visibilitychange',reset);
        panel.remove();
    }
    return {sample,reset,summarize,painted,menu,dispose,input,beginDraw};
}
function toggleFlightMeter() {
    flightMeter?.dispose();
    flightMeter = flightMeter ? null : createFlightMeter('1');
    const note = document.createElement('div');
    note.id = 'meterNotice';
    document.getElementById(note.id)?.remove();
    note.style.cssText = 'position:fixed;top:calc(18% + 28px);left:50%;transform:translateX(-50%);z-index:10001;padding:7px 13px;border-radius:14px;background:#160b32ed;color:white;pointer-events:none;white-space:nowrap;font:700 13px Onest,sans-serif';
    note.textContent = flightMeter ? 'FPS включён' : 'FPS выключен';
    document.body.appendChild(note);
    setTimeout(()=>note.remove(),950);
}

// Совет в меню, без изменения выбора игрока. Считаем время между игровыми
// кадрами, а не физический шаг, который сглаживается и замедляется.
const graphicsAdvice=(()=>{
    let warmup,elapsed,frames,slowWindows,pending=false,shown=false;
    function reset(){
        warmup=1000;
        elapsed=frames=slowWindows=0;
    }
    reset();
    return {
        reset,
        selected(){pending=false;reset()},
        sample(dt){
            if(shown||pending||gfxQuality==='low')return;
            if(!(dt>0)||dt>500){reset();return}
            if(warmup>0){warmup-=dt;return}
            // Стабильные 30 кадров/с допустимы. Два медленных окна подряд
            // отличают устойчивую нагрузку от короткого сбоя.
            elapsed+=Math.min(100,dt);frames++;
            if(elapsed<3000)return;
            slowWindows=frames*1000<28*elapsed?slowWindows+1:0;
            elapsed=frames=0;
            if(slowWindows>=2)pending=true;
        },
        get ready(){return pending&&!shown&&gfxQuality!=='low'},
        shown(){pending=false;shown=true}
    };
})();
// Одиночный подвисший кадр не догоняем. В серии медленных кадров
// сохраняем обычный предел шага (100 мс), не сбрасывая время до 1/60.
let previousFrameMs = 0;
function flightFrameInterval(ms, previous) {
    if (ms >= 0 && ms <= 100) return ms;
    return ms > 100 && ms <= 400 && previous >= 70 && previous <= 400 ? 100 : 16.666;
}
let dtEma = 0, dtDebt = 0, dtOut = 0;   // сглаженная длительность кадра, накопленная разница со временем, счётчик выбившихся кадров
const touchDisplay=navigator.maxTouchPoints>0 || matchMedia('(pointer:coarse)').matches;
const continueFlightText=touchDisplay?'Тапни, чтобы продолжить':'Нажми, чтобы продолжить';
const sceneMenu=document.getElementById('startScreen');
let backdropHeld=false;
// В отличие от выхода в меню оставляем сцену и физику в памяти как есть.
let flightHeld = false;
let heldAt = 0;
function setFlightButton(showPause) {
    const button = document.getElementById('homeBtn');
    button.setAttribute('aria-label',showPause ? 'Пауза' : 'В главное меню');
    button.classList.toggle('show-pause',showPause);
}
const hazardWarnings={
    penguin:'Пингвин замахнулся! Увернись от броска. Снежок и лёд могут разбить значок.',
    orchid:'От сонной орхидеи я могу уснуть на следующей колонне.',
    laser:'Возьмёшь значок — взлетит красный дрон. Он крадёт значки и стреляет лазером. Увернись, чтобы не потерять полсердца!',
    ram:'Возьмёшь значок — взлетит жёлтый дрон. Он сбивает значки и идёт на таран. Увернись, чтобы не потерять полсердца!',
    hive:routeEffects.names[3]+'! Облети улей и пчёл рядом с ним, иначе они погонятся за мной!',
    web:'Паутина задержит тебя. Быстро взмахивай крыльями, чтобы выбраться!',
    monkey:'Лови бананы и уворачивайся от камней! Злая обезьянка может утащить значок или швырнуть его вбок.',
    cobra:'Кобра меняет облик предметов. Подожди, пока спадут чары!',
    crystal:'Подберёшь огонёк — из труб полетят шары. Каждый сбивает значок или отнимает 0,5 жизни.',
    water:'Капля включает водонапор. Струя смывает значок и сносит сову вниз.',
};
let warnedItem=null,hazardUnlockAt=0;
let approachingHint=null,hintResumeMs=0;
function hintSpeed(ms) {
    if (!gameActive || waitingFirstTap || deathFreeze || tutorialSession ||
        routeEffects.locked() || routeEffects.napping || shazamBusy()) {
        approachingHint=null;
        hintResumeMs=0;
        return 1;
    }
    const ease=t=>t*t*(3-2*t);
    if (approachingHint) {
        const h=approachingHint;
        h.elapsed+=ms;
        if (h.elapsed<h.duration) return 1-ease(h.elapsed/h.duration);
        approachingHint=null;
        showHazardHint(h);
        return flightHeld ? 0 : 1;
    }
    if (hintResumeMs>0) {
        hintResumeMs=Math.max(0,hintResumeMs-ms);
        return .18+.82*ease(1-hintResumeMs/320);
    }
    return 1;
}
// После чтения подходит всё свободное игровое поле. При захвате указателя
// target остаётся прежним, поэтому при отпускании проверяем точку под пальцем.
function canAcknowledgeHint(e) {
    const prompt = document.getElementById('tapToStartMsg');
    if (!e || document.hidden || !hazardUnlockAt || performance.now() < hazardUnlockAt ||
        !prompt.classList.contains('hazard-hint') || prompt.classList.contains('reading') ||
        prompt.classList.contains('hidden')) return false;
    if (sceneUnavailable || flightInputTime(e) < Math.max(hazardUnlockAt,sceneRestoredAt)) return false;
    if (e.keyboard) return true;
    if (!e.isPrimary || e.button !== 0) return false;
    const target = document.elementFromPoint(e.clientX, e.clientY);
    return container.contains(target) && !target.closest('button, a, input, select, textarea, [role="button"], dialog');
}
function startHintRing(prompt){
    const panel=prompt.querySelector('.glass-panel');
    const ring=document.createElement('span');
    ring.className='hint-ring';
    ring.setAttribute('aria-hidden','true');
    panel.append(ring);
    // Вторая такая же рамка открывается от середины верхней грани по часовой стрелке.
    const corners=['50% 0','100% 0','100% 100%','0 100%','0 0','50% 0'];
    const w=panel.offsetWidth,h=panel.offsetHeight;
    const offsets=[0,w/2,w/2+h,w*1.5+h,w*1.5+h*2,2*(w+h)];
    const frames=corners.map((point,i)=>({
        clipPath:'polygon(50% 50%,'+corners.map((p,j)=>j<i?p:point).join(',')+')',
        offset:offsets[i]/offsets[5]
    }));
    const progress=ring.animate(frames,{duration:3000,fill:'both'});
    hazardUnlockAt=performance.now()+3000;
    progress.onfinish=()=>{if(ring.isConnected){prompt.classList.remove('reading')}};
}
// Центр экрана, при пересечении с совой — над ней. Снизу только у верхней панели.
function continuePromptY(h,cy,gap,min,max){
    if(max<=min)return (min+max)/2;
    const center=Math.max(min,Math.min(max,h/2));
    if(Math.abs(center-cy)>=gap)return center;
    if(cy-gap>=min)return cy-gap;
    if(cy+gap<=max)return cy+gap;
    return cy-min>=max-cy?min:max;
}
function placeFlightPrompt(){
    const hint=document.getElementById('hazardHint');
    const returning=document.querySelector('#fqLayer.returning:not([hidden]) .fq-panel[data-view=resume]');
    const prompt=returning||hint.parentElement, body=hint.firstElementChild;
    const waking=prompt.classList.contains('after-nap');
    if(prompt.classList.contains('hidden'))return;
    if(!returning&&hint.hidden&&!prompt.matches('.flight-held,.flight-resume'))return;
    const scale=prompt.clientWidth/width, h=prompt.clientHeight;
    const x=owl.x*scale, y=owl.y*scale;
    const lowerHud=document.getElementById('bottomHud');
    // Во время вопроса нижняя панель неба уже за экраном.
    const floor=returning&&lowerHud.matches('.in-clouds:not(.above-clouds)')?h:
        lowerHud.getBoundingClientRect().top-prompt.getBoundingClientRect().top;
    const hud=document.getElementById('topHud').getBoundingClientRect().bottom-prompt.getBoundingClientRect().top;
    const half=prompt.querySelector('.glass-panel').getBoundingClientRect().height/2;
    if(returning||hint.hidden){
        const phase=collected.quiz?.sky?.phase;
        const zoom=phase&&phase!=='gate'&&phase!=='down'?1:camZoom;
        const cy=h/2+(y-h/2)*zoom;
        const dy=(waking?35:43)*scale*zoom+half+15;
        const top=Math.max(hud,...['buffBar','skyClock'].map(id=>
            document.getElementById(id).getBoundingClientRect().bottom-prompt.getBoundingClientRect().top));
        const min=top+half+10,max=floor-half-10;
        const tap=continuePromptY(h,cy,dy,min,max);
        prompt.style.setProperty('--hint-tap',(100*tap/h)+'%');
        return;
    }
    const offset=25*scale+15;
    function fit(edge){
        fitFlightSpeech(body,Math.min(230,edge-16));
        const w=body.offsetWidth,bh=body.offsetHeight;
        const left=Math.max(8,Math.min(edge-w-8,x-Math.min(25,w/4)));
        const below=y-offset-bh<hud+2;
        const bottom=below?y+offset+bh:y-offset;
        return {left,w,below,bottom,top:bottom-bh};
    }
    let pos=fit(prompt.clientWidth);
    const reach=warnedItem.key==='monkey'?52:36;
    const edge=(warnedItem.x-reach)*scale,iy=warnedItem.y*scale;
    if(edge>=128 && pos.left+pos.w+8>edge && pos.top<iy+36*scale && pos.bottom>iy-(warnedItem.key==='monkey'?43:36)*scale)pos=fit(edge);
    const {left,w,below,bottom}=pos;
    hint.classList.toggle('below',below);
    hint.style.left=left+'px';
    hint.style.top=bottom+'px';
    body.style.setProperty('--tx',Math.max(12,Math.min(w-12,x-left))+'px');
    const lower=(below?bottom+16:y+30*scale+12)+half;
    // Сначала ищем место под совой, включая запас на плавание панели.
    const upper=(below?y-30*scale-12:pos.top-16)-half;
    const clearance=36*scale+half+8;
    const fits=t=>t-half>=hud+8 && t+half<=floor-8;
    const free=t=>Math.abs(t-iy)>=clearance-.01;
    const tap=fits(lower)
        ? (free(lower) || !fits(iy+clearance) ? lower : iy+clearance)
        : (free(upper) || !fits(iy-clearance) ? upper : iy-clearance);
    const safe=fits(tap)?tap:(hud+floor)/2;
    prompt.style.setProperty('--hint-tap',(100*safe/h)+'%');
}
// Предупреждаем до контакта, когда значок или сама опасность видны целиком.
function warnHazard(key,source,x,y){
    if(approachingHint?.source===source){
        approachingHint.x=x;
        approachingHint.y=y;
        return;
    }
    if(approachingHint || source.warnChecked || !Object.hasOwn(hazardWarnings,key) || flightHeld || deathFreeze ||
        waitingFirstTap || !gameActive || tutorialSession || shazamBusy())return;
    if(x>Math.min(width*.82,width-42))return;
    source.warnChecked=true;
    if(x-owl.x<owl.radius+46)return;
    const p=pfGet();
    if(!p || p.hazardsSeen?.[key] || (key==='crystal' && p.fireHintSeen))return;
    // На близкой опасности оставляем запас до столкновения даже при ускорении.
    const duration=Math.min(420,Math.max(0,(x-owl.x-owl.radius-46)*4));
    approachingHint={source,x,y,key,elapsed:0,duration};
}
function showHazardHint({key,x,y}) {
    const p=pfGet();
    if (!p) return;
    holdFlight(true);
    if(!flightHeld)return;
    warnedItem={x,y,key};
    const hint=document.getElementById('hazardHint');
    hint.querySelector('span').textContent=formatOwlSpeech(hazardWarnings[key]);
    hint.hidden=false;
    const prompt=hint.parentElement;
    prompt.classList.add('reading','hazard-hint');
    startHintRing(prompt);
    hint.firstElementChild.classList.add('v');
    placeFlightPrompt();
    p.hazardsSeen={...p.hazardsSeen,[key]:true};
    pfStore(PF_KEY,p);
}
function holdFlight(on,reason='') {
    if(window.FlightQuiz?.frozen)return;
    if (flightHeld === on) return;
    if (on && (!gameActive || waitingFirstTap || tutorialSession)) return;
    flightHeld = on;
    if(on){ AudioFX.stopLake(); Haptics.cancel(); }
    window.FlightWallet?.hold(on);
    if(SkyFlight.current())SkyFlight.hud();
    lastTime = 0;
    if (on) {
        routeEffects.hideIceHint();
        AudioFX.stopSingers();
        heldAt = performance.now();
        renderCollectionHUD();
    }
    else FlightWorld.shift(heldAt);
    const prompt = document.getElementById('tapToStartMsg');
    // На остановке сразу после взлёта подсказка уже стоит под совой.
    prompt.classList.toggle('hidden', !on || SkyFlight.current()?.phase==='ready');
    prompt.classList.toggle('flight-held', on);
    prompt.classList.toggle('after-nap',on&&reason==='wake');
    if(!on && prompt.classList.contains('hazard-hint')){
        prompt.querySelector('.hint-ring')?.remove();hazardUnlockAt=0;
        prompt.classList.remove('hazard-hint','reading');
        const hint=document.getElementById('hazardHint');
        warnedItem=null;
        hint.hidden=true;
        hint.firstElementChild.classList.remove('v');
    }
    prompt.style.setProperty('--city',CITIES[route.current].color);
    document.getElementById('tapToStartLabel').textContent = on ? continueFlightText : 'ТАПНИ, ЧТОБЫ ЛЕТЕТЬ!';
    if(on)placeFlightPrompt();
    setFlightButton(!on);
    for (const control of document.querySelectorAll('#invBar,#shazamBtn')) control.inert = on;
}
function pauseOrHome() {
    if(window.FlightQuiz?.frozen)return;
    if(tutorialSession?.lesson){tutorialSession.lesson.pauseManually();return}
    if (gameActive && !flightHeld && !tutorialSession) holdFlight(true);
    else returnToHome();
}

// Камера и наклон влияют на броски и точку удара. Один шаг на кадр мира,
// даже если освещение, лёд или предпросмотр требуют нарисовать сову повторно.
function advanceSceneMotion(){
    if(!tutorialSession && route.current) routeClock+=dtMult/60;
    if(gameActive)owl.advancePose();
    // камера: при эффекте ускорения чуть отдаляется (видно больше), при замедлении чуть приближается; от уровня сложности не зависит
    {
        const zt = (gameActive && (speedBoostTime > 0 || shazamActive())) ? 0.95 : ((gameActive && slowMotionTime > 0) ? 1.07 : 1);
        camZoom += (zt - camZoom) * Math.min(1, 0.02 * dtMult);
        if (Math.abs(zt - camZoom) < 0.0005) camZoom = zt;
    }
}

// Пока графика недоступна, gameLoop не двигает мир, а handleTap не принимает ввод.
// На коротком сбросе восстанавливаем тот же кадр без лишнего окна. При долгом
// перерыве, как после сворачивания, игрок сам выбирает момент продолжения.
let sceneUnavailable=false,sceneLostAt=null,sceneRestoredAt=0;
canvas.addEventListener('contextlost',()=>{
    sceneUnavailable=true;
    window.FlightWallet?.hold(true);
    lastTime=0;
    if(gameActive&&!tutorialSession&&!waitingFirstTap&&!flightHeld&&!window.FlightQuiz?.frozen)
        sceneLostAt??=performance.now();
});
// При возврате 2D-контекста размеры холстов сохраняются, а рисунки
// на них могут исчезнуть. Следующий кадр заново создаст только нужные
// слои. Координаты, физика, генераторы маршрута и выплаты не меняются.
function releaseFlightPictures(){
    clearSkyBand=null;
    mistBands=new WeakMap();
    forestLayers.vision=forestLayers.tilt=null;
    SkyArt.release();
    OutfitArt.release();
    invalidateCityLayers();
    cityPictures.clear();activeNight=null;
    nightPark.release();routeGates.release();routeMotion.releasePictures();
    moonSprite=moonSpriteW=null;moonRendered=-1;
    parkPlanetSprite.image=null;parkPlanets.length=0;
    cloudSprite=null;STORM.cloudSpr=null;STORM.glows=null;sandFx.plume=null;
    __owlLitCv=__owlShCv=null;
    snowDust=snowFlake=null;snowCaps.length=0;
    window.__starGlow=null;
    __flapSnow=__flapBubble=null;
    __wDrop=__wBub=__wBlob=__wMist=__wStreak=null;
    __orbSpr=__cMistSpr=__cHeatSpr=null;
    for(const group of [fwSpriteCache,fwFlashCache,winGlowCache,__tokenHalo]){
        for(const k of Object.keys(group))delete group[k];
    }
    __tokSpr.clear();
    for(const it of items){
        delete it.__bs;delete it.__gs;
    }
    if(tutorialPausePreview)tutorialPausePreview.owlTransform=null;
}
canvas.addEventListener('contextrestored',()=>{
    sceneUnavailable=false;
    lastTime=0;
    canvas.__resized=true;
    releaseFlightPictures();
    // Повторная потеря во время паузы не меняет момент остановки таймера ШАЗАМа.
    sceneRestoredAt=performance.now();
    const longBreak=sceneLostAt!=null&&sceneRestoredAt-sceneLostAt>=250;
    if(longBreak&&!flightHeld)FlightWorld.shift(sceneLostAt);
    sceneLostAt=null;
    // Не снимаем ручную паузу, подсказку или паузу скрытой вкладки.
    if(longBreak&&!flightHeld)holdFlight(true);
    window.FlightWallet?.hold(flightHeld);
});
// На время итогов оставляем основной холст в небе. При смене размера или
// восстановлении контекста достаточно заново нарисовать фон, без игрового мира.
let blitzFrame=null;
function holdBlitzFrame(k){
    const {leg,phase,t,air,elapsed,lastTap,distance,coast,windTravel}=k;
    blitzFrame={leg,phase,t,air,elapsed,lastTap,distance,coast,windTravel};
    container.classList.add('keep-blitz-sky');
}
function gameLoop(timestamp) {
    if (flightMeter) {
        if (document.hidden) flightMeter.reset();
        else if (!gameActive && (sceneMenu.classList.contains('menu-under-pop') || sceneMenu.classList.contains('hidden'))) flightMeter.reset();
        else if (flightHeld) {
            try { flightMeter.summarize(); }
            catch(error) { console.warn('FPS',error); flightMeter.dispose(); flightMeter=null; }
        }
    }
    if(BuboStorage.stopped)return;
    if(!lastTime||canvas.__resized||flightHeld||document.hidden||window.FlightQuiz?.frozen)graphicsAdvice.reset();
    if(sceneUnavailable||!width||!height){lastTime=0;requestAnimationFrame(gameLoop);return}
    if(blitzFrame){
        if(window.FlightQuiz?.frozen || !document.getElementById('winModal').classList.contains('hidden')){
            if(canvas.__resized&&!document.hidden){
                canvas.__resized=false;
                const z=viewScale*renderScale*WORLD_K;
                ctx.save();
                try{ctx.setTransform(z,0,0,z,0,0);SkyArt.drawFinalSky(ctx,blitzFrame)}
                finally{ctx.restore()}
            }
            lastTime=0;requestAnimationFrame(gameLoop);return;
        }
        blitzFrame=null;
        container.classList.remove('keep-blitz-sky');
        SkyArt.release();
    }
    if(window.FlightQuiz?.frozen){
        // Поворот очищает холст. В отсчёте снова виден сам полёт под карточкой.
        if(canvas.__resized&&!document.hidden&&(!tutorialSession||FlightQuiz.returning)){
            canvas.__resized=false;
            const step=dtMult;
            try{
                dtMult=0;
                if(tutorialSession)tutorialSession.lesson.previewSky();
                else draw();
                placeFlightPrompt();
            }finally{dtMult=step}
        }
        lastTime=0;
        requestAnimationFrame(gameLoop);return;
    }
    if(window.FlightWorld?.waiting&&waitingFirstTap&&!tutorialSession){
        lastTime=0;
        if(canvas.__resized&&!document.hidden){canvas.__resized=false;FlightWorld.preview();placeFlightPrompt()}
        requestAnimationFrame(gameLoop);return;
    }
    if (flightHeld) {
        if (canvas.__resized && !document.hidden) {
            canvas.__resized = false;
            dtMult = 0;
            placeFlightPrompt();
            draw();
        }
        requestAnimationFrame(gameLoop);
        return;
    }
    // За окнами меню оставляем последний кадр. После поворота экрана
    // или смены качества один раз заполняем новый холст.
    const menu=!gameActive && !tutorialSession && !window.__booting && !sceneMenu.classList.contains('hidden');
    const covered=menu && sceneMenu.classList.contains('menu-under-pop');
    if (document.hidden || (covered && backdropHeld && !canvas.__resized)) {
        lastTime=0;
        requestAnimationFrame(gameLoop);
        return;
    }
    // Не привязываем расход энергии к максимальной герцовке телефона.
    // Движение и таймеры по-прежнему используют весь интервал между кадрами.
    // Сохраняем частоту заставки до завершения подъёма труб.
    // При 90 и 165 Гц прежний порог 14,5 мс оставлял 45 и 55 кадров/с.
    // В полёте принимаем интервалы 11,1 и 12,1 мс, на 120 Гц — каждый второй кадр.
    const minStep = menu && window.__logoDrop ? 14.5 :
        menu || window.__bootIdle ? 29 : window.__booting ? 14.5 : touchDisplay ? 10.5 : 0;
    if (lastTime && !covered && !backdropHeld && !canvas.__resized &&
        !tutorialSession && timestamp-lastTime<minStep) {
        requestAnimationFrame(gameLoop);
        return;
    }
    backdropHeld=covered;
    canvas.__resized=false;
    if (container.inert || tutorialSession?.lesson?.paused) {
        if (!container.inert && tutorialSession && !tutorialSession.lesson?.paintSky(timestamp)) drawTutorialPause(timestamp);
        lastTime = 0;
        requestAnimationFrame(gameLoop);
        return;
    }
    if (tutorialPausePreview?.owlTransform) tutorialCameraDrunk = tutorialPausePreview.cameraDrunk;
    tutorialPausePreview = null;
    if (tutorialIceShineOffset && currentFreezeFactor <= 0.01) tutorialIceShineOffset = 0;
    if (!lastTime) { lastTime = timestamp; previousFrameMs = dtDebt = dtEma = dtOut = 0; }
    let dt = timestamp - lastTime;
    lastTime = timestamp;

    const rawDt = dt;
    flightMeter?.sample(rawDt);
    dt = flightFrameInterval(rawDt, previousFrameMs);
    previousFrameMs = rawDt;
    // Одиночный пропуск кадра не должен за один шаг переносить сову и трубы
    // на двойное расстояние. Возвращаем пропущенное время небольшими долями.
    if (!dtEma) dtEma = dt;
    if (Math.abs(dt - dtEma) <= dtEma * .25) {
        dtOut = 0;
        dtEma += (dt - dtEma) * .05;
    } else if (++dtOut >= 3) {
        dtEma = dt;
        dtOut = 0;
    }
    const available = dt + dtDebt;
    const target = dtEma + Math.max(-dtEma * .12, Math.min(dtEma * .12, (available - dtEma) * .12));
    const step = Math.min(available, Math.max(available - Math.min(32, 2 * dtEma), dt * .5, target));
    dtDebt = available - step;
    dt = Math.min(100, step);
    dtMult = dt / 16.666;
    if (!tutorialSession&&window.FlightQuiz)dtMult*=FlightQuiz.scale(dt);
    if (tutorialSession?.lesson) dtMult *= tutorialSession.lesson.timeScale(dt);
    else if (approachingHint || hintResumeMs) {
        dtMult *= hintSpeed(dt);
        if (flightHeld) {
            requestAnimationFrame(gameLoop);
            return;
        }
    }
    if(gameActive&&!tutorialSession&&!waitingFirstTap&&!deathFreeze&&!approachingHint&&!hintResumeMs&&!document.hidden)
        graphicsAdvice.sample(rawDt);
    else graphicsAdvice.reset();

    dtMult=routeFauna.pull(dtMult);
    if(routeEffects.locked()){routeEffects.refreeze(dtMult);dtMult=0;}
    dtMult=routeEffects.sleepFrame(dtMult);
    if(!routeEffects.napping && dtMult>0){
        window.FlightQuiz?.step(dtMult);
        FlightRing.tick(dtMult);
        update();
    }
    advanceSceneMotion();
    if(gameActive&&!tutorialSession)FlightRing.paint(dtMult);
    if (tutorialDrunkEyePhase && currentDrunkFactor <= 0) tutorialDrunkEyePhase = 0;
    if (typeof updateShieldBubbles === 'function') updateShieldBubbles(dtMult);
    flushHud();
    if (tutorialCameraDrunk !== null) {
        const delta = currentDrunkFactor - tutorialCameraDrunk;
        const step = Math.max(0, dtMult) * 0.02;
        tutorialCameraDrunk = Math.abs(delta) <= step ? null : tutorialCameraDrunk + Math.sign(delta) * step;
    }
    if (!blitzFrame) {
        flightMeter?.beginDraw();
        draw();
        if (flightMeter && gameActive && !waitingFirstTap) flightMeter.painted();
        else if (flightMeter && menu && !covered) flightMeter.menu(timestamp);
    }
    if(!tutorialSession&&gameActive)window.FlightQuiz?.check();
    if (tutorialSession) tutorialSession.lesson?.afterFrame();
    requestAnimationFrame(gameLoop);
}

function initMenuScenery() {
    pipes = [];
    items = [];
    owl.visible = true;
    // в меню сова стоит ровно там же, где начнёт полёт
    owl.x = getOwlStartX();
    owl.baseY = height * 0.38;
    owl.y = height * 0.38;
    owl.vy = 0;
    waitingFirstTap = true;
    gameActive = false;
}

function startOrResumeFlight(briefedTopic=null,confirmedRestart=null) {
    medals.sync(true);
    if (container.inert || document.documentElement.classList.contains('needs-tutorial')) return;
    if (!tutorialSession && (route.pending || route.draw)) { openRoulette({}); return; }
    if(!tutorialSession){
        checkDailyReset();
        if(!PairBook.open(route.current)){openCities();return}
        if(!AttemptDialog.enter(confirmedRestart))return;
    }
    medals.leaveMenu();
    if (typeof menuFxLeave === 'function') menuFxLeave();   // эффекты меню убираем (фейерверки тоже), эффекты паузы возвращаем
    try { if (typeof window.logoAnimStop === 'function') window.logoAnimStop(); } catch (e) {}   // анимация логотипа и облачко-подсказка совы — сразу прочь
    window.__bootMoon = false;   // луна с экрана загрузки держится в меню до первого полёта, дальше — луна игры
    // Если после изменения цели коллекция уже полна, финиш доступен даже без попыток.
    if (!tutorialSession && !hasWonGame && getTotalCollectedThemes() === TOTAL_THEMES) {
        FlightQuiz.finish();
    }
    if(!tutorialSession){
        const current=FlightRing.state();
        SkyFlight.init(current);
        if(qzBankReady)FlightQuestions.refresh(current);
        if(FLIGHT_GOAL>=70&&!current.practice)pfAwards.prepare();
        StarBook.check();
        FlightDice.init(current);SHZ.count=current.boosts||0;
        if(!collected.rest){
            encounters.seed(FlightDice.draw('meet')*4294967296);
            routeEffects.seed(FlightDice.draw('freeze')*4294967296);
            routeGates.seed(FlightDice.draw('wild')*4294967296);
            for(const k of Object.keys(__lastPick))delete __lastPick[k];
        }
    }
    snapProgressVisuals();
    AudioFX.resume();
    AudioFX.setMode('game');
    const startScreen = document.getElementById('startScreen');
    const rulesModal = document.getElementById('rulesModal');
    const gameOverModal = document.getElementById('gameOverModal');
    const victoryModal = document.getElementById('rouletteModal');
    const tapMsg = document.getElementById('tapToStartMsg');
    const topHud = document.getElementById('topHud');
    const bottomHud = document.getElementById('bottomHud');

    if (startScreen) startScreen.classList.add('hidden');
    if (rulesModal) rulesModal.classList.add('hidden');
    if (gameOverModal) gameOverModal.classList.add('hidden');
    if (victoryModal) victoryModal.classList.add('hidden');
    if (tapMsg) {
        const intro = document.getElementById('flightCity');
        const resuming=!tutorialSession&&!!collected.rest;
        tapMsg.classList.toggle('flight-resume',resuming);
        document.getElementById('tapToStartLabel').textContent=resuming?continueFlightText:'ТАПНИ, ЧТОБЫ ЛЕТЕТЬ!';
        if (intro && !tutorialSession) {
            const city=CITIES[route.current];
            tapMsg.style.setProperty('--city',city.color);
            intro.innerHTML=cityLettering(route.current);
        }
        tapMsg.classList.remove('hidden');
    }

    if (topHud) topHud.classList.remove('hidden');
    if (bottomHud) bottomHud.classList.remove('hidden');

    hasStartedCampaign = true;
    try { currentDifficultySqueeze = getDifficultyMultipliers().targetSqueeze || 0; } catch (e) {}   // трубы сразу такой ширины, как на текущем уровне (без сжатия на глазах)
    // После гибели остаются вопросы. Купленные между попытками сердца уже учтены.
    if (lives <= 0) { lives = startLives; stamina = maxStamina; }

    if (!isFlightPaused) {
        if(!collected.rest)medals.endFlight();
        lastHeartArt.reset();
        badShieldTime=0;
        flightCoinBalance = 0;
        flightStartingCoins = coinsGet();
        // новый полёт (не продолжение паузы): сова сухая, без льда; эффекты труб прошлого полёта не продолжаются
        try { if (typeof waterReset === 'function') waterReset(); if (typeof crystalReset === 'function') crystalReset(); owl._wWet = 0; owl._wb = []; owl._wbb = []; if (typeof STORM !== 'undefined') STORM.ice = 0; } catch (e) {}
        invulnerableTime = 0; if (typeof shazamReset === 'function') shazamReset(); shieldTime = 0; shieldAppearAnim = 0; infiniteStaminaTime = 0; compressionTime = 0; currentCompressionFactor = 0; speedBoostTime = 0; slowMotionTime = 0; AudioFX._lastSpeedState = 'normal';
        lastBuffStateKey = '';
        resetOvereatDrunk();
        camZoom=1;
        owl.lean=owl.boostK=owl.speedSquint=owl.shzRelax=0;
        owl.__shzWas=false;
        lowStaminaSoundTimer = 0;
        lastKnownDiffIdx = getDifficultyIndex();
        pausedSnapshot = null;
        speedStars = [];
        frame = 0;
        pipesSinceTheme = 0; resetSpecialTimers();
        pipeDistanceTracker = 0;
        owl.visible = true;
        owl.x = getOwlStartX(); 
        owl.y = height * 0.38; 
        owl.baseY = height * 0.38; 
        owl.vy = 0; 
        owl.wing = 0; 
        hoverAngle = 0;
        pipes = []; items = []; particles = [];
        if(tutorialSession||(!collected.rest&&!collected.quiz?.sky?.retry))spawnInitialPipes();
    } else {
        owl.visible = true;
        owl.x = getOwlStartX();
        owl.vy = 0;
        owl.wing = 0;
        if (pausedSnapshot) {
            // продолжаем ровно с того места, где поставили паузу
            pipes = pausedSnapshot.pipes;
            items = pausedSnapshot.items;
            particles = [];
            owl.x = pausedSnapshot.owlX;
            owl.y = pausedSnapshot.owlY;
            owl.baseY = pausedSnapshot.owlY;
            owl.rotation = pausedSnapshot.owlRot;
            pipeDistanceTracker = pausedSnapshot.tracker;
            frame = pausedSnapshot.frame;
            fitFlightToScreen(pausedSnapshot.width,pausedSnapshot.height);
            hoverAngle = 0;
            pausedSnapshot = null;
        }
        isFlightPaused = false;
    }

    lastTime = 0;
    FlightWorld.reset();FlightQuiz.reset();
    if(!tutorialSession)SkyFlight.retry();
    if(!tutorialSession && collected.rest)FlightWorld.restore();
    if (briefedTopic && !confirmedRestart && briefedTopic===selectedTopic()) collected.goalsSeen=true;
    updateHUDAll(); StorageManager.save();
    gameActive = false;
    waitingFirstTap = true;
    setFlightButton(false);
    if (!tutorialSession && (!STORM.cloudSpr || STORM.palette!==cityCloudPalette())) requestAnimationFrame(() => {
        if (waitingFirstTap) stormBuildClouds();
    });
    if(!tutorialSession){
        FlightQuiz.restore();FlightWorld.preview();
        if(collected.quiz?.sky)SkyFlight.hud(collected.quiz.sky);
        FlightRing.paint();
        if(FlightWorld.waiting){
            updateBuffHUD();alignBuffBar();placeFlightPrompt();
        }
        if (!FlightQuiz.frozen&&!collected.goalsSeen)showFlightGoals('start');
        if(!qzBankReady){
            const f=collected;
            qzLoadBank().then(()=>{
                if(f!==collected||!f.quiz)return;
                FlightQuestions.refresh(f.quiz);
                if(f.quiz.sky)SkyFlight.hud(f.quiz.sky);
                FlightRing.paint();
            }).catch(()=>{});
        }
    }
    if (typeof prewarmTokenSprites === 'function') prewarmTokenSprites();   // заготовки значков — заранее, пока сова ждёт первого касания
}

// При смене темы сразу выставляем нужную сложность и фазу луны.
// Луна, музыка и скорость сразу встают в положение текущего прогресса: ничего не «откатывается» и не разгоняется на глазах
function snapProgressVisuals() {
    try { moonPhase = moonPhaseTarget(); moonRendered = -1; moonSprite = null; } catch (e) {}
    try { AudioFX.snapSpeedFactor(); } catch (e) {}
    try { currentDifficultySqueeze = getDifficultyMultipliers().targetSqueeze || 0; } catch (e) {}   // трубы сразу сжаты по текущему уровню
    try { gameSpeedFactor = gameSpeedFrom = gameSpeedTarget = 1; gameSpeedT = 1; spacingFactor = spacingFrom = spacingTarget = 1; spacingT = 1; prevDistMult = 1; } catch (e) {}
}

function resetTopicRun(flight) {
    SkyFlight.renew(flight);
    flight.goalsSeen=false;
    delete flight.quiz;delete flight.rest;delete flight.newOutfit;delete flight.keyBest;
    delete flight.goalOrigin;
    delete flight.medalRun;
    delete flight.relicLuck;
    Object.assign(flight, {question:0, mushroomCount:0, nextMushroom:5, fireworksTour:0, run:3, points:FlightScore.restore(), hazard:null, coins:Array(ROUND_GOAL).fill(0)});
}

function startNewQuestKeepScore() {
    // Перезапускаем только выбранную тему. Бонусы за попытку и дневной счёт остаются.
    hasWonGame=false;
    resetTopicRun(topicFlight());
    pipesSinceTheme=0;
    crystalPending=false;
    lastKnownDiffIdx=0;
    stamina=maxStamina;
    resetSpecialTimers();
    try { currentDifficultySqueeze = getDifficultyMultipliers().targetSqueeze || 0; } catch (e) {}   // трубы сразу такой ширины, как на текущем уровне (без сжатия на глазах)
    snapProgressVisuals();
    StorageManager.save();
    updateHUDAll();
}

// Полный сброс. keepAttempts — сохранить текущее число попыток (ручной «Начать заново»); attempts — сколько попыток дать (ежедневный сброс: 1)
function resetEntireGame(opts) {
    approachingHint=null;hintResumeMs=0;
    const o = opts || {};
    badShieldTime=0;
    if(!o.keepAttempts)paidAttempts=0;
    attempts = o.keepAttempts ? attempts : (typeof o.attempts === 'number' ? o.attempts : MAX_ATTEMPTS); score = 0; heartOverflow = 0; zeroDay = failedTopic = ''; startLives = 3.0; maxLives = ADMIN_CFG.maxLives; lives = startLives; hasStartedCampaign = false;
    if (o.keepCity) stamina = maxStamina;
    else { resetRunStamina(); runHelp=restoreRunHelp({breath:runHelp.breath==='ready'?'ready':null}); }
    sixHeartRun = o.hearts > 0;
    if (sixHeartRun) { maxLives = Math.max(maxLives, 6); lives = o.hearts; }
    else if (o.extraLives > 0) lives = Math.min(maxLives, startLives + o.extraLives);
    if (!o.keepCity) {
        hasWonGame = false;
        resetTopicRun(topicFlight());
    }
    crystalPending = false;
    isFlightPaused = false;
    owl.visible = true;
    // Новая игра: сложность сбрасывается, и трубы СРАЗУ становятся стандартной ширины
    // (а не расширяются на глазах у игрока из сжатого состояния прошлой игры)
    lastKnownDiffIdx = 0;
    currentDifficultySqueeze = 0;
    pipesSinceTheme = 0;
    resetSpecialTimers();
    if (typeof shazamReset === 'function') shazamReset(); shieldTime = 0; shieldAppearAnim = 0; infiniteStaminaTime = 0; compressionTime = 0; currentCompressionFactor = 0; speedBoostTime = 0; slowMotionTime = 0; AudioFX._lastSpeedState = 'normal'; invulnerableTime = 0;
    if (typeof stormClearNow === 'function') stormClearNow();   // новая игра — с ясного неба
    if (typeof STORM !== 'undefined') STORM.pausedWx = null;
    // новая игра — с чистого листа: сова сухая, без льда, без воды и огня прошлой игры, погода прошлой не вспоминается
    try { if (typeof waterReset === 'function') waterReset(); if (typeof crystalReset === 'function') crystalReset(); owl._wWet = 0; owl._wb = []; owl._wbb = []; if (typeof STORM !== 'undefined') STORM.ice = 0; if (typeof MFX !== 'undefined') MFX.stash = null; BuboStorage.removeItem('bubo_wx'); } catch (e) {}
    resetOvereatDrunk();
    pipes = []; items = []; particles = [];
    snapProgressVisuals();
    updateHUDAll(); StorageManager.save();
}

// Новый день обновляет попытки и счёт. Запас сил и бонус шести сердец не зависят от даты.
function checkDailyReset() {
    const t = todayKey();
    if (playDay === t) return false;
    const fresh = !playDay;
    playDay = t;
    if (!fresh) {
        // Полночь меняет дневной лимит. Путь каждой пары, её мир и награды живут до финиша.
        attempts=Math.min(99,MAX_ATTEMPTS+paidAttempts+savedGiftAttempt());zeroDay=failedTopic='';score=0;
        if(lives<=0){lives=startLives;stamina=maxStamina}
    }
    try { StorageManager.save(); updateHUDAll(); } catch (e) {}
    if (!fresh && !tutorialSession && typeof pfAwardBadge === 'function') {
        pfAwardBadge();
        document.querySelector('.shop-info-modal[open]')?.close();
        AttemptDialog.refresh();
        shopSyncBtn();
        if (shRoot && !shRoot.classList.contains('hidden')) {
            shSure = null;
            shopRender();
        }
        const loss=document.getElementById('gameOverModal');
        if(!loss.classList.contains('hidden')){
            if(loss.classList.contains('go-none'))returnToHome();
            else syncLossAttempts();
        }
    }
    return !fresh;
}
setInterval(() => { try { if (!gameActive && playDay && playDay !== todayKey()) { checkDailyReset(); updateMenuVisibility(); } } catch (e) {} }, 30000);

// Пауза: запоминаем, где именно были сова, трубы и предметы (только до закрытия вкладки)
let pausedSnapshot = null;
// Все звуки эффектов идут через AudioFX.sfxGain одноразовыми узлами, отдельной «остановки» у них нет:
// ставим новую шину эффектов, старую (со всеми ещё звучащими хвостами) за 0,12 с уводим в тишину и отключаем.
// Погода (дождь/ветер) подключена к шине постоянно — её переносим на новую шину.
function cutGameSfx() {
    AudioFX.stopLake();
    routeFauna.silence();
    try {
        const A = AudioFX, ac = A.ctx, old = A.sfxGain;
        if (!ac || !old || !A.master) return;
        const nb = ac.createGain();
        nb.gain.setValueAtTime(A.isSfxMuted ? 0 : A.sfxVolume, ac.currentTime);
        nb.connect(A.master);
        const W = A._wx;
        if (W) [W.rg, W.wg, W.sand?.out].forEach(n => { try { if (n) { n.disconnect(); n.connect(nb); } } catch (e) {} });
        A.sfxGain = nb;
        const t = ac.currentTime;
        old.gain.cancelScheduledValues(t); old.gain.setValueAtTime(old.gain.value, t); old.gain.linearRampToValueAtTime(0, t + 0.12);
        setTimeout(() => { try { old.disconnect(); } catch (e) {} }, 400);
    } catch (e) {}
}
function returnToHome() {
    FlightWorld.reset();
    approachingHint=null;hintResumeMs=0;
    holdFlight(false);
    if (tutorialSession) { tutorialSession.exit(); return; }
    const pausing = !!gameActive;   // пауза посреди полёта; иначе игра закончилась (победа, поражение) — в следующую ничего не переносим
    try { if (!pausing && typeof STORM !== 'undefined') STORM.pausedWx = null; } catch (e) {}
    // погода замирает вместе с игрой: запоминаем грозу как есть и вернём её при продолжении
    try { if (typeof WX !== 'undefined' && WX.left >= 0 && pausing) STORM.pausedWx = { on: WX.on, left: WX.left, peak: WX.peak, cover: stormCover, si: Math.max(0, stormIntensity), fade: STORM.fade || 0, wet: STORM.wet || 0, ice: STORM.ice || 0 }; } catch (e) {}
    if (gameActive) {
        FlightWorld.capture();
        isFlightPaused = true;
        pausedSnapshot = {
            pipes: pipes, items: items, width, height,
            owlX: owl.x, owlY: owl.y, owlRot: owl.rotation,
            tracker: pipeDistanceTracker, frame: frame
        };
        clearBuffBar();
    } else {
        clearAllBuffs();
    }

    gameActive = false; waitingFirstTap = true;
    SkyFlight.hide();
    cutGameSfx();   // длинные звуки эффектов игры (ускорение, замедление, ШАЗАМ, вода…) обрываем мягко, в меню их не слышно
    AudioFX.setMode('menu');
    StorageManager.save(); updateMenuVisibility();
    const startScreen = document.getElementById('startScreen');
    const rulesModal = document.getElementById('rulesModal');
    const gameOverModal = document.getElementById('gameOverModal');
    const victoryModal = document.getElementById('rouletteModal');
    const tapMsg = document.getElementById('tapToStartMsg');
    const topHud = document.getElementById('topHud');
    const bottomHud = document.getElementById('bottomHud');

    if (startScreen) startScreen.classList.remove('hidden');
    if (rulesModal) rulesModal.classList.add('hidden');
    if (gameOverModal) gameOverModal.classList.add('hidden');
    if (victoryModal) victoryModal.classList.add('hidden');
    if (tapMsg) tapMsg.classList.add('hidden');

    if (topHud) topHud.classList.add('hidden');
    clearBonusBanners();
    if (bottomHud) bottomHud.classList.add('hidden');

    initMenuScenery();
    if (typeof menuFxEnter === 'function') menuFxEnter(pausing);   // эффекты паузы — в сторону, в меню свои
}

// Запуск сохранения/интерфейса после загрузки всех файлов игры
applyCityTopics();
StorageManager.init();
try { checkDailyReset(); } catch (e) {}
