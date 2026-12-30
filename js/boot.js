        (function () {
            if (window.__bootSourceFailed) return;
            if (tutorialSession) { document.getElementById('bootLoader').remove(); return; }
            // Экран загрузки: по центру крупно проценты, над ними сова, которая по ходу загрузки плавно меняется — пьяная, замёрзшая, объевшаяся.
            // Сову рисует сама игра (те же функции, что в полёте). В конце внизу пульсирует надпись; нажать можно в любом месте —
            // экран исчезает и включается музыка (браузеры разрешают звук только после нажатия)
            var el = document.getElementById('bootLoader'), fill = document.getElementById('blFill'), pct = document.getElementById('blPct'),
                go = document.getElementById('blGo'), logo = document.getElementById('blLogo'), label = document.getElementById('blLabel'),
                oc = document.getElementById('blOwlCv'), octx = oc.getContext('2d');
            document.documentElement.classList.add('booting');   // пока идёт загрузка, меню скрыто: за экраном загрузки виден только фон игры (небо, город, облака)
            window.__booting = true;
            var shown = 0, target = 12, t0 = performance.now(), ready = false, lastT = t0, loFrame = 0;
            // При пропавшем скрипте ждать первого кадра бесполезно.
            var loadFailed = false;
            function assetError(e) {
                if (e.target?.tagName !== 'SCRIPT' || !e.target.src || e.target.async || ready) return;
                loadFailed = true;
                go.textContent = 'Сбой загрузки. Повторить';
                go.classList.add('ready');
                el.querySelector('.bl-foot').classList.add('done');
                window.removeEventListener('resize', initStars);
                window.removeEventListener('error', assetError, true);
            }
            window.addEventListener('error', assetError, true);
            function set(t) { if (t > target) target = t; }
            document.addEventListener('DOMContentLoaded', function () { set(45); }, {once:true});
            if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { set(75); });
            window.addEventListener('load', function () { set(92); }, {once:true});
            window.__bootDone = function () { set(100); };
            setTimeout(function () { set(100); }, 7000);   // страховка
            function ph(a, b) { var t = Math.max(0, Math.min(1, (shown - a) / (b - a))); return t * t * (3 - 2 * t); }
            // owl.js появляется раньше контура, глаз и эффектов из следующих скриптов.
            var owlOk = false, fontsOk = !document.fonts;
            if (document.fonts) {
                // Ждём только шрифты первого кадра, параллельно с кодом игры.
                Promise.allSettled(['900 30px Onest','800 20px Onest','900 18px "Font Awesome 6 Free"']
                    .map(function (font) { return document.fonts.load(font); }))
                    .then(function () { fontsOk = true; });
            }
            document.addEventListener('DOMContentLoaded', function () { owlOk = true; }, {once:true});
            // звёзды на фоне — такие же, как в игре: белые точки разного размера, мерцают, у крупных мягкое свечение
            var sc = document.getElementById('blStars'), sctx = sc.getContext('2d'), bgStars = [], starGlow = null, sdpr = 1;
            var starsUntil = Infinity;
            function initStars() {
                sdpr = Math.min(2, window.devicePixelRatio || 1);
                var w = sc.clientWidth || window.innerWidth, h = sc.clientHeight || window.innerHeight;   // звёзды — по размеру колонки
                sc.width = Math.round(w * sdpr); sc.height = Math.round(h * sdpr);
                bgStars.length = 0;
                for (var i = 0, n = Math.round(75 * Math.max(1, (w * h) / 356000)); i < n; i++) {
                    bgStars.push({ x: Math.random() * w, y: Math.random() * h, size: Math.random() * 1.15 + 0.4, alpha: Math.random() * 0.8 + 0.2 });
                }
            }
            function drawStars(k) {
                if (!starGlow) {
                    starGlow = document.createElement('canvas'); starGlow.width = starGlow.height = 32;
                    var g = starGlow.getContext('2d'), rg = g.createRadialGradient(16, 16, 0, 16, 16, 16);
                    rg.addColorStop(0, 'rgba(255,255,255,0.75)'); rg.addColorStop(0.35, 'rgba(255,255,255,0.28)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
                    g.fillStyle = rg; g.fillRect(0, 0, 32, 32);
                }
                sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.clearRect(0, 0, sc.width, sc.height);
                sctx.setTransform(sdpr, 0, 0, sdpr, 0, 0); sctx.fillStyle = '#FFFFFF';
                for (var i = 0; i < bgStars.length; i++) {
                    var st = bgStars[i];
                    st.alpha += (Math.random() - 0.5) * 0.05 * k; st.alpha = Math.max(0.2, Math.min(0.95, st.alpha));
                    sctx.globalAlpha = st.alpha;
                    if (st.size > 1.2) sctx.drawImage(starGlow, st.x - 6, st.y - 6, 12, 12);
                    sctx.beginPath(); sctx.arc(st.x, st.y, st.size, 0, Math.PI * 2); sctx.fill();
                }
                sctx.globalAlpha = 1;
            }
            initStars(); window.addEventListener('resize', initStars);
            var owlBox = el.querySelector('.bl-owlbox'), owlCssW = 0, owlCssH = 0;
            var LS = { stars: [], acc: 0 };   // звёздочки ускорения для финального вида совы на загрузке
            var MV = { x: 0, y: 0, rot: 0, wing: -1, half: 200 };   // движение совы: прилёт слева прыжками и улёт вправо
            function drawOwl(now, d, fz, ov, fin, stepDt) {   // рисуем сову игры в нужном состоянии (значения игры возвращаем на место сразу после)
                if (!entryT0) return;
                try {
                    if (typeof owl === 'undefined' || typeof ctx === 'undefined' || !owl.draw) return;
                    var dpr = Math.min(2, window.devicePixelRatio || 1);
                    var zz = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--menu-zoom')) || 1;
                    var cssW = Math.max(360, Math.ceil(window.innerWidth / (zz * 0.88)));   // холст на всю ширину экрана (с учётом масштаба): звёздочки улетают до самого края
                    if (cssW !== owlCssW) { owlCssW = cssW; oc.style.width = cssW + 'px'; owlBox.style.width = cssW + 'px'; owlBox.style.marginLeft = (-cssW / 2) + 'px'; }
                    // холст совы — на всю высоту экрана (сова по центру как прежде): осколки льда падают до самого низа и нигде не обрезаются
                    var cssH = ready && !exitT0 && !LS.shards?.length ? 360 : Math.max(360, Math.ceil(window.innerHeight / (zz * 0.88)) + 60);
                    if (cssH !== owlCssH) { owlCssH = cssH; oc.style.height = cssH + 'px'; oc.style.marginTop = ((360 - cssH) / 2) + 'px'; }
                    var W = Math.round(cssW * dpr), H = Math.round(cssH * dpr);
                    if (oc.width !== W || oc.height !== H) { oc.width = W; oc.height = H; }
                    octx.setTransform(1, 0, 0, 1, 0, 0); octx.clearRect(0, 0, W, H);
                    var k = (170 * dpr) / 68; MV.half = (W / 2) / k; octx.setTransform(k, 0, 0, k, W / 2 + 1.8 * k, H / 2 - 5.6 * k);   // сама сова — прежнего размера   // по визуальному центру совы (центр «массы» рисунка), а не по габаритам с длинным крылом   // сова ровно по центру (центр её силуэта), запас по краям — при объедании лапки не обрезаются
                    var main = ctx, sx = owl.x, sy = owl.y, sr = owl.rotation, sv = owl.visible, sl = owl.lean, sb = owl.boostK, sp = owl.spinAngle, sw = owl.wing,
                        sd = currentDrunkFactor, sf = currentFreezeFactor, so = currentOvereatFactor, sfr = frame;
                    fin = fin || 0;
                    var ha = now * 0.0033, hv = 0.5;   // покачивание на всей загрузке с амплитудой, как в финальной позе (7,5 единиц × 0,5), период около 1,9 с
                    owl.x = MV.x; owl.y = Math.sin(ha) * 7.5 * hv + MV.y; owl.rotation = Math.sin(ha) * 0.05 * hv + MV.rot; owl.visible = true; owl.lean = 0.3 * fin; owl.boostK = fin; owl.spinAngle = 0; owl.wing = MV.wing >= 0 ? MV.wing : Math.max(0, Math.sin(now / 150)) * (1 - fz) * (1 - fin);   // финал: наклон вперёд и устремление, как при ускорении
                    currentDrunkFactor = d; currentFreezeFactor = fz; currentOvereatFactor = ov; frame = loFrame;
                    ctx = octx;
                    var svs = viewScale, srs = renderScale;
                    if (fz > 0.01) { viewScale = k; renderScale = 1; }   // ледяной слой рисуется в масштабе холста — чётко
                    if (fin > 0.01 && typeof updateSpeedStars === 'function') {   // звёздочки ускорения вылетают из-за совы (те же функции, что в игре)
                        var starsDt = dtMult, ss_ = speedStars, sr_ = speedRamp, sa_ = speedStarAcc, sbt_ = speedBoostTime, sg_ = gameActive;
                        speedStars = LS.stars; speedRamp = fin; speedStarAcc = LS.acc; speedBoostTime = 9999; gameActive = true;
                        try { dtMult = stepDt; updateSpeedStars(); drawSpeedStars(); }
                        finally { dtMult = starsDt; LS.stars = speedStars; LS.acc = speedStarAcc; speedStars = ss_; speedRamp = sr_; speedStarAcc = sa_; speedBoostTime = sbt_; gameActive = sg_; }
                    }
                    var wft_ = waitingFirstTap, dtm_ = dtMult;
                    waitingFirstTap = false; dtMult = 1;   // поза совы на загрузке не зависит ни от «покачивания ожидания» из игры, ни от длительности кадра — без дрожания
                    var shzK_ = (typeof SHZ !== 'undefined') ? SHZ.k : 0;
                    if (typeof SHZ !== 'undefined') SHZ.k = MV.shz || 0;   // свечение и молнии ШАЗАМа рисует сама сова
                    try {
                        if (MV.charge > 0) {   // зарядка: искры со всех сторон стягиваются к сове
                            octx.save(); octx.globalCompositeOperation = 'lighter';
                            for (var ci = 0; ci < 14; ci++) {
                                var cu = (MV.charge * 2.2 + ci / 14) % 1, ca = ci * 2.39, cr = 70 * (1 - cu) + 8;
                                octx.globalAlpha = Math.sin(cu * Math.PI);
                                octx.fillStyle = ci % 2 ? '#FFD08A' : '#FF7A00';
                                octx.beginPath(); octx.arc(owl.x + Math.cos(ca) * cr, owl.y + Math.sin(ca) * cr * 0.8, 1.6, 0, Math.PI * 2); octx.fill();
                            }
                            octx.restore();
                        }
                        if (MV.exit > 0) {   // улёт как в ШАЗАМе: огненно-фиолетовые полосы и тающие копии совы позади
                            var q = MV.exit;
                            octx.save(); octx.globalCompositeOperation = 'lighter';
                            for (var si = 0; si < 7; si++) {
                                var yy = owl.y - 22 + si * 7.5, ln = (60 + (si % 3) * 40) * Math.min(1, q * 3);
                                var gr = octx.createLinearGradient(owl.x - ln, 0, owl.x, 0);
                                gr.addColorStop(0, 'rgba(255, 122, 0, 0)'); gr.addColorStop(1, si % 2 ? 'rgba(255, 196, 138, 0.8)' : 'rgba(255, 140, 40, 0.75)');
                                octx.fillStyle = gr; octx.fillRect(owl.x - ln - 8, yy, ln, 1.6);
                            }
                            octx.restore();
                            var ox = owl.x;
                            for (var gi = 3; gi >= 1; gi--) { octx.globalAlpha = 0.18 * (4 - gi) / 3; owl.x = ox - gi * 16 * Math.min(1, q * 4); owl.draw(); }
                            owl.x = ox; octx.globalAlpha = 1;
                        }
                        if (fz > 0.01 && typeof drawFrozenOwl === 'function') drawFrozenOwl(); else owl.draw();
                        // оттаивание: лёд разлетается осколками — те же, что в игре
                        if (typeof iceShards !== 'undefined' && typeof spawnIceBurst === 'function') {
                            var is_ = iceShards; iceShards = LS.shards || (LS.shards = []);
                            try {
                                if (MV.thaw) {
                                    MV.thaw = false;
                                    spawnIceBurst('thaw');
                                    // Осколки сразу видны по краю ледяной оболочки.
                                    for (const shard of iceShards) {
                                        shard.x = owl.x + (shard.x - owl.x) * 1.8;
                                        shard.y = owl.y + (shard.y - owl.y) * 1.8;
                                    }
                                    LS.thawAt = now;
                                    LS.shardTicks = 0;
                                    sfx('ft', 'playFreezeEnd');
                                }
                                if (iceShards.length) {
                                    // Здесь dtMult = 1. Считаем шаги от момента раскола независимо от FPS.
                                    const ticks = Math.floor((now - LS.thawAt) * 0.06);
                                    while (LS.shardTicks < ticks && iceShards.length) {
                                        updateIceShards();
                                        for (const shard of iceShards) shard.size *= 0.985;
                                        LS.shardTicks++;
                                    }
                                    drawIceShards();
                                }
                            }
                            finally { LS.shards = iceShards; iceShards = is_; }
                        }
                    }
                    finally { if (typeof SHZ !== 'undefined') SHZ.k = shzK_; waitingFirstTap = wft_; dtMult = dtm_; viewScale = svs; renderScale = srs; ctx = main; owl.x = sx; owl.y = sy; owl.rotation = sr; owl.visible = sv; owl.lean = sl; owl.boostK = sb; owl.spinAngle = sp; owl.wing = sw; currentDrunkFactor = sd; currentFreezeFactor = sf; currentOvereatFactor = so; frame = sfr; }
                } catch (e) {}
            }
            var clone = null, cloneWrap = null, natW = 0, natH = 0, lastKey = '', stable = 0, shownLogo = false;
            logo.style.visibility = 'hidden';   // свой логотип загрузки не показываем — сразу точная копия логотипа меню, без прыжков
            function syncLogo() {   // копия логотипа главного меню того же размера, вверху экрана; появляется плавно, когда место уже не меняется
                var ic = document.querySelector('#startScreen .fa-gamepad');
                var m = ic && ic.parentElement && ic.parentElement.parentElement;
                if (!m) return;
                var r = m.getBoundingClientRect();
                if (!r.width || !r.height) return;
                if (!clone) {
                    cloneWrap = document.createElement('div');
                    cloneWrap.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;transform-origin:0 0;opacity:0;transition:opacity .35s ease;z-index:2;';
                    clone = m.cloneNode(true); clone.removeAttribute('id');
                    clone.style.transform = 'none'; clone.style.margin = '0';
                    // размеры частей — как у логотипа в меню (правила меню на копию вне меню не действуют)
                    var oBox = ic.parentElement, oTx = m.querySelector('.tracking-tight'), cBox = clone.querySelector('.shrink-0'), cIc = clone.querySelector('.fa-gamepad'), cTx = clone.querySelector('.tracking-tight');
                    var csB = getComputedStyle(oBox), csI = getComputedStyle(ic), csT = oTx && getComputedStyle(oTx);
                    if (cBox) { cBox.style.width = csB.width; cBox.style.height = csB.height; cBox.style.borderRadius = csB.borderRadius; cBox.style.border = csB.border; }
                    if (cIc) { cIc.style.fontSize = csI.fontSize; cIc.style.lineHeight = '1'; cIc.style.transform = 'none'; }
                    if (cTx && csT) { cTx.style.fontSize = csT.fontSize; cTx.style.marginLeft = csT.marginLeft; }
                    cloneWrap.appendChild(clone); el.appendChild(cloneWrap);
                    var cr = clone.getBoundingClientRect(); natW = cr.width; natH = cr.height;
                }
                natW = clone.offsetWidth || natW; natH = clone.offsetHeight || natH;   // шрифт мог догрузиться — ширину копии меряем каждый кадр
                if (clone && window.__logoOwlPut) { var ct = clone.querySelector('.shrink-0'); if (ct && !ct.querySelector('.lg-owl')) window.__logoOwlPut(ct); }   // в копии — тоже сова
                if (!natW) return;
                // размер — как у логотипа в меню, место — вверху экрана по центру (над совой)
                var sc = r.width / natW, z = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--menu-zoom')) || 1;
                var x = (window.innerWidth - r.width) / 2, y = Math.round(Math.min(46 * z, x));   // отступ сверху — как слева и справа (на ПК не больше прежнего)
                if (exitT0) {   // тап: логотип чуть приседает и улетает вверх за край экрана (~0,7 с)
                    var lp = Math.min(1, (performance.now() - exitT0) / 700), dip = 14 * z;
                    if (lp < 0.3) { var e1 = lp / 0.3; y += dip * e1 * (2 - e1); }
                    else { var e2 = (lp - 0.3) / 0.7; y += dip - (dip + y + natH * sc + 40) * e2 * e2; }
                }
                cloneWrap.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + sc.toFixed(4) + ')';
                var key = Math.round(x) + ',' + y + ',' + Math.round(r.width) + ',' + Math.round(natW);
                stable = key === lastKey ? stable + 1 : 0; lastKey = key;
                if (!shownLogo && revealed) { shownLogo = true; cloneWrap.style.opacity = '1'; }
            }
            var dismissed = false, exitT0 = 0, entryT0 = 0, revealed = false;
            // Длительности под исходные звуки. Анимация ждёт реальных этапов загрузки.
            var entryMs = 990, introMs = 0;
            var stages = [[16, entryMs], [38, 1180], [58, 640], [64, 390], [87, 930], [100, 240]];
            // звуки загрузки — те же, что в игре. Пока по экрану ни разу не нажимали, браузер звук не пускает: тогда они просто молчат
            // Пик исходного звука зарядки приходится на 85% от 1,6 с.
            var chargeMs = 1360, SND = {}, touched = false, cueId = 0;
            function cue(name, pulse) {
                try { signal(name, pulse); } catch (e) { /* Заставка работает и без аудиоустройства. */ }
            }
            function signal(name, pulse) {
                var id = ++cueId;
                if (document.hidden) return;
                if (touched && pulse && typeof Haptics !== 'undefined') Haptics.vibrate(pulse, true);
                if (typeof AudioFX === 'undefined' || !AudioFX.ctx) return;
                var c = AudioFX.ctx;
                function play() {
                    if (id === cueId && !document.hidden && el.isConnected && !AudioFX.isSfxMuted && AudioFX.sfxVolume > 0) {
                        AudioFX[name]();
                    }
                }
                if (c.state === 'running') { play(); return; }
                if (!touched) return;
                // resume() завершается асинхронно. Ждём только текущий короткий сигнал.
                var until = performance.now() + (name === 'playShazamCharge' ? 200 : 80);
                function clear() { c.removeEventListener('statechange', onReady); }
                function onReady() {
                    if (c.state !== 'running') return;
                    clear();
                    if (performance.now() <= until) play();
                }
                c.addEventListener('statechange', onReady);
                setTimeout(clear, 210);
            }
            function sfx(key, name) {
                if (SND[key]) return;
                SND[key] = 1;
                cue(name, key === 'f' ? 16 : key === 'ft' ? 9 : key === 'o' || key === 'd' ? 12 : 8);
            }
            function dismiss() {
                if (dismissed || !ready) return; dismissed = true; window.__bootIdle = false;
                exitT0 = performance.now();   // сова улетает вправо, как в ШАЗАМе; экран гаснет следом
                // При тапе трубы сразу обрамляют сову.
                if (typeof menuPipesBootStart === 'function') {
                    menuPipesBootStart();
                    window.__bootPipes = true;
                }
                el.classList.add('departing');
                cue('playShazamCharge', [23, 24, 32]);
            }
            function finishDismiss() {
                window.removeEventListener('resize', initStars);
                window.__bootIdle = false;
                var exitSpeed = window.__bgSpeed || 1;
                document.documentElement.classList.remove('booting'); window.__booting = false; try { if (window.__exitArm) window.__exitArm(); } catch (e) {}
                el.classList.add('handoff');   // свечение совы и логотип дальше показывает само меню — точно там же, поэтому без вспышек и рывков
                // Фаза луны и цвет труб плавно переходят к оформлению выбранной карты.
                try {
                    var D = window.__logoDrop = { kp: 0, t0: performance.now(), liftMs: 720 };
                    // Сохраняем инерцию рывка для труб, города и облаков.
                    (function glide() {
                        var v = Math.min(1, (performance.now() - D.t0) / 800);
                        D.kp = v * v * (3 - 2 * v);
                        window.__bgSpeed = 1 + (exitSpeed - 1) * (1 - D.kp);
                        if (v < 1) requestAnimationFrame(glide);
                        else window.__logoDrop = null;
                    })();
                    window.__logoAnimHold = performance.now() + 2800;   // логотип прилетает (~0,8 с) и 2 с стоит джойстиком   // сначала джойстик, сова в логотипе — потом
                    var lw = document.querySelector('#startScreen > .menu-logo-wrap'), tl = lw && lw.querySelector('.fa-gamepad'), tile = tl && tl.parentElement;
                    var words = lw ? lw.querySelectorAll('.tracking-tight > span') : [];
                    if (tile && tile.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
                        // Тень за GAME появляется только с самим словом.
                        if (words.length > 1) {
                            var wordmark = words[1].parentElement;
                            wordmark.classList.add('boot-wordmark');
                            setTimeout(function () { wordmark.classList.remove('boot-wordmark'); }, 1500);
                        }
                        tile.animate([{ transform: 'scale(0) rotate(-25deg)', opacity: 0 }, { transform: 'scale(1.18) rotate(6deg)', opacity: 1, offset: 0.6 }, { transform: 'scale(0.96) rotate(-2deg)', offset: 0.8 }, { transform: 'scale(1) rotate(0)', opacity: 1 }],
                            { duration: 650, delay: 500, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'backwards' });
                        for (var wi = 0; wi < words.length; wi++) {
                            words[wi].animate([{ clipPath: 'inset(-30px 100% -30px -30px)', transform: 'translateX(-10px)', opacity: 0 }, { clipPath: 'inset(-30px -30px -30px -30px)', transform: 'translateX(0)', opacity: 1 }],
                                { duration: 520, delay: 650 + wi * 260, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'backwards' });
                        }
                    }
                } catch (e) {}
                if (cloneWrap) { cloneWrap.style.transition = 'none'; cloneWrap.style.opacity = '0'; }
                window.__musicHold = false;   // загрузка закончилась и игрок тапнул — теперь можно включать музыку меню
                try { if (typeof AudioFX !== 'undefined') { AudioFX.resume(); setTimeout(function () { try { if (!AudioFX.musicTimer) AudioFX.startMusicLoop(); } catch (e2) {} }, 60); } } catch (e) {}   // нажатие разрешает звук: включаем музыку меню
                el.style.pointerEvents = 'none';
                el.style.transition = 'opacity 0.45s ease';   // без улетания: экран плавно растворяется, открывая главное меню
                el.style.opacity = '0';
                setTimeout(function () {
                    el.remove();
                    oc.width = oc.height = 0;
                    window.__bootDone = null;
                    // Загружаем витрину выбранного профиля после ухода заставки.
                    if (typeof prepareGoalFigures === 'function') prepareGoalFigures();
                    if(!tutorialSession && collected.quiz?.unseen && hasWonGame){
                        AudioFX.setMode('victory');openVictoryModal();
                    }
                }, 480);
            }
            el.addEventListener('click', function (e) { e.stopPropagation();
                if (loadFailed) { location.reload(); return; }
                if (dismissed) return;
                if (e.isTrusted) touched = true;
                if (typeof AudioFX !== 'undefined') AudioFX.resume();
                // Касание подтверждаем вибрацией, взмах звучит только в кадре прыжка.
                if (!ready && e.isTrusted && typeof Haptics !== 'undefined') Haptics.vibrate(8, true);
                dismiss(); });
            (function tick() {
                if (loadFailed || !el.parentNode) return;
                var now = performance.now();
                if (document.hidden) lastT = now;
                if (document.hidden || (ready && !exitT0 && now - lastT < 29)) {
                    requestAnimationFrame(tick);
                    return;
                }
                // Не перескакиваем взмах или смену позы при подвисании кадра.
                var elapsed = Math.min(200, now - lastT) / 16.7;
                var k = Math.min(3, Math.max(0.3, elapsed)); lastT = now;
                // Логотип и город открываем одним переходом. Медленный шрифт не блокирует игру.
                if (!revealed && owlOk && window.__sceneDrawn && typeof owl !== 'undefined' && owl.draw &&
                    (fontsOk || now - t0 > 1600)) {
                    syncLogo();
                    if (stable >= 1 || now - t0 > 1800) {
                        entryT0 = now;
                        revealed = true;
                        starsUntil = now + 380;
                        el.classList.add('reveal');
                    }
                }
                if (entryT0 && !ready && now > entryT0) {
                    var ms = elapsed * 16.7;
                    introMs = Math.min(entryMs, introMs + ms);
                    for (var i = 0; i < stages.length && ms > 0 && shown < target; i++) {
                        var end = stages[i][0];
                        if (shown >= end) continue;
                        var rate = (end - (i ? stages[i-1][0] : 0)) / stages[i][1];
                        var next = Math.min(target, end, shown + rate * ms);
                        ms -= (next - shown) / rate;
                        shown = next;
                    }
                }
                var ep = introMs / entryMs;
                // движение: прилетает слева тремя прыжками, как в игре (взмах — подскок — снижение), и садится в центр
                if (entryT0 && ep < 1) {
                    var ex = 1 - Math.pow(1 - ep, 1.6), hp = ep * 3, u = hp % 1, amp = 23 * (1 - ep * 0.55);
                    MV.x = -(MV.half + 50) * (1 - ex); MV.y = -(Math.sin(u * Math.PI) ** 2) * amp; MV.rot = -0.23 * Math.sin(u * 2 * Math.PI);
                    MV.wing = u < 0.42 ? Math.sin(Math.PI * u / 0.42) : 0;
                    sfx('hop' + Math.floor(hp), 'playFlap');   // каждый прыжок — взмах
                } else if (exitT0) {
                    // как ШАЗАМ в игре: сова заряжается до пика звука (оранжевое свечение, молнии вокруг, искры стягиваются), потом рывок вправо
                    var ct = (now - exitT0) / chargeMs;
                    MV.shz = Math.min(1, ct * 1.4);
                    if (ct < 1) { MV.exit = 0; MV.x = -4 * Math.sin(ct * Math.PI); MV.y = 0; MV.rot = 0; MV.wing = -1; MV.charge = ct; }
                    else {
                        if (!MV.flapped) { MV.flapped = true; cue('playShazamLaunch', 18); }
                        var q = Math.min(1, (now - exitT0 - chargeMs) / 450); MV.exit = q; MV.charge = 0;
                        MV.x = (MV.half + 90) * q * q; MV.y = -6 * q; MV.rot = -0.05; MV.wing = 0;
                    }
                } else { MV.x = 0; MV.y = 0; MV.rot = 0; MV.wing = -1; }
                if (!ready) {
                    fill.style.width = shown.toFixed(1) + '%';
                    pct.textContent = Math.round(shown) + '%';
                }
                loFrame += k;
                if (now < starsUntil) drawStars(k);
                else if (sc.width) {
                    window.removeEventListener('resize', initStars);
                    sc.width = sc.height = 0;
                }
                // состояния идут по очереди и плавно перетекают друг в друга: пьяная → замёрзшая → толстая → в конце обычная
                var d = ph(16, 22) * (1 - ph(36, 42)), fz = ph(38, 44) * (1 - ph(58, 60.5)), ov = ph(64, 71) * (1 - ph(80, 87));
                var fin = ready || exitT0 ? 1 : ph(88, 100);
                if (shown > 58 && !SND.thaw) { SND.thaw = 1; MV.thaw = true; }   // заморозка кончается — лёд осыпается
                if (d > .01) sfx('d', 'playDrunk');
                if (fz > .01) sfx('f', 'playFreeze');
                if (ov > .01) sfx('o', 'playOverEat');   // звука ускорения на загрузке нет — он только у ШАЗАМа
                // фон показывает скорость совы: в ускорении небо и дома плывут быстрее, при рывке ШАЗАМа — мчатся
                var bgT = 1 + 2.4 * fin;
                if (exitT0) { var et = (now - exitT0) / chargeMs; bgT = et < 1 ? 3.6 : 9; }
                if (window.__booting) window.__bgSpeed = (window.__bgSpeed || 1) + (bgT - (window.__bgSpeed || 1)) * Math.min(1, 0.06 * k);
                drawOwl(now, d, fz, ov, fin, k);
                // свечение — всегда за совой: прилетает с ней, а при ШАЗАМе улетает вместе с ней за край и тает
                if (owlBox) { owlBox.style.setProperty('--hx', (MV.x * 2.5).toFixed(1) + 'px'); owlBox.style.setProperty('--hy', (MV.y * 2.5).toFixed(1) + 'px'); owlBox.style.setProperty('--ho', Math.max(0, 1 - (MV.exit || 0) * 1.1).toFixed(3)); }
                if (revealed) syncLogo();
                // Сначала показываем последний кадр вылета через открытый проём.
                if (exitT0 && MV.exit === 1) {
                    requestAnimationFrame(finishDismiss);
                    return;
                }
                if (!ready) {
                    if (shown >= 100 && ep >= 1) { window.removeEventListener('error', assetError, true); ready = true; window.__bootIdle = true; go.classList.add('ready'); el.querySelector('.bl-foot').classList.add('done'); }
                }
                requestAnimationFrame(tick);
            })();
        })();
    
