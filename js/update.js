function updateFlightEffectFactors(dt) {
    const fStep = 0.025 * dt, dStep = 0.02 * dt;
    const fDelta = Math.max(-fStep, Math.min(fStep, (freezeTime > 0 ? 1 : 0) - currentFreezeFactor));
    const oDelta = Math.max(-dStep, Math.min(dStep, (overeatTime > 0 ? 1 : 0) - currentOvereatFactor));
    const sway=drunkTime>0||currentDrunkFactor>0?skSway():1;
    const dDelta = Math.max(-dStep*sway, Math.min(dStep*sway, (drunkTime > 0 ? sway : 0) - currentDrunkFactor));
    currentFreezeFactor += fDelta;
    currentOvereatFactor += oDelta;
    currentDrunkFactor += dDelta;
    if(SHZ.state==='intro' && SHZ.outgoing){
        const alpha=Math.max(0,1-SHZ.t/24);
        currentFreezeFactor=SHZ.outgoing.freeze*alpha;
        currentDrunkFactor=SHZ.outgoing.drunk*alpha;
        currentOvereatFactor=SHZ.outgoing.food*alpha;
    }
    return !!(fDelta || oDelta || dDelta);
}

// Показываем изменение шкалы с тем же округлением, что и в HUD.
function restoreFlightEnergy(it,units,art=routeFood.get(it.type)) {
    const before=Math.round(stamina);
    stamina=Math.min(maxStamina,stamina+units);
    const gain=Math.round(stamina)-before;
    const toppedUp=it.type==='stamina' && gain>0 && gain<units && stamina===maxStamina;
    const text=toppedUp?'Силы '+Math.round(maxStamina)+'%':gain?'+'+gain+'% сил':'Силы полные';
    it.pendingFX={target:gain?'stamina':'other',text,color:art.color,icon:art.faClass};
    updateStaminaHUD();
}
// Вся анимация настоящей цели идёт через её игровую координату.
// Обычный полёт, урок, броски, смыв и находки сохраняют свою траекторию.
function pickupAltitude(it,squeeze,vision){
    if(it.tutorialStationary)return it.baseY;
    if(it.sky&&it.type==='coin')return it.baseY+Math.sin(frame*.07+it.floatOffset);
    const flying=it.isMoving,phase=frame*(flying?it.waveSpeed:.07)+it.floatOffset;
    const base=flying?it.waveAmp:3.5;
    const sway=currentDrunkFactor;
    if(!(sway||vision)||tutorialSession||it.findTopic||it.kick||it.pipeFall||it.drift||it.inPaw)
        return it.baseY+Math.sin(phase)*base;
    // У каждого предмета своя фаза. Вход и выход зависят от силы эффекта.
    const delta=vision?vision*(1.55*Math.sin(it.floatOffset*2.7)+.62*Math.sin(frame*.042+it.floatOffset)):0;
    let amplitude=base+(flying?4*sway+3*vision:11.5*sway+8.5*vision);
    for(const p of pipes){
        if(it.x<p.x-it.radius-9||it.x>p.x+p.width+it.radius+9)continue;
        const space=Math.min(it.baseY-p.top,height-p.bottom-it.baseY)-squeeze-it.radius-6;
        // Перо может обогнать свой проём. Не переносим его в центр следующего.
        amplitude=Math.min(amplitude,Math.max(0,space));
    }
    return it.baseY+Math.sin(phase+delta)*amplitude;
}

function pickupShieldRadius(it){
    return Math.max(skPickupRadius(it),owlShieldRadius()*owlBodyScale()+it.radius);
}
// Скорость отражаем относительно движущейся поверхности. Короткие шаги
// сохраняют столкновения с тонкими краями даже при пропуске кадра.
function advanceRicochet(pt,dt,speed,squeeze,r=pt.token.radius,shifted=false,shield=badShieldTime>0){
    const steps=Math.max(1,Math.ceil(dt*(Math.hypot(pt.vx,pt.vy)+speed)/6));
    const h=dt/steps;
    function bounce(nx,ny,depth,surfaceX,surfaceY,minOut=0){
        pt.x+=nx*(depth+.05);pt.y+=ny*(depth+.05);
        const inward=(pt.vx-surfaceX)*nx+(pt.vy-surfaceY)*ny;
        if(inward>=0)return;
        // Даже медленный значок должен отлететь, а не дрожать на верхушке щита.
        const impulse=Math.max(-1.79*inward,minOut-inward);
        pt.vx+=impulse*nx;pt.vy+=impulse*ny;
        if(pt.spin)pt.spin=-pt.spin;
    }
    const reach=shield?(pt.rebound?pickupShieldRadius(pt.rebound):owlShieldRadius()*owlBodyScale()+r):0;
    function reflectShield(){
        const dx=pt.x-owl.x,dy=pt.y-owl.y,d=Math.hypot(dx,dy);
        if(d>=reach)return;
        // После возврата из меню центры иногда совпадают.
        bounce(d?dx/d:1,d?dy/d:0,reach-d,0,owl.vy,pt.rebound?2:0);
    }
    // Сова уже сдвинулась в этом кадре. Проверяем касание до движения значка.
    if(shield&&pt.rebound)reflectShield();
    for(let i=1;i<=steps;i++){
        pt.vy+=.155*h;
        pt.vx=(pt.vx+speed)*Math.pow(.996,h)-speed;
        pt.x+=pt.vx*h;pt.y+=pt.vy*h;
        if(pt.spin)pt.angle+=pt.spin*h;
        if(shield)reflectShield();
        for(const p of pipes){
            const hit=routeGates.discContact(p,pt.x+speed*(i*h-(shifted?dt:0)),pt.y,r,squeeze);
            if(hit)bounce(hit.nx,hit.ny,hit.depth,-speed,0);
        }
        const pad=r*2+8;
        if(pt.x< -pad||pt.x>width+pad||pt.y< -pad||pt.y>height+pad)return false;
    }
    return true;
}
function advanceFlightParticles() {
    let hasRicochet=false;
    for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        if(pt.kind==='ricochet'){
            // На входе в небо основной шаг труб уже не выполняется.
            if(!SkyFlight.current())hasRicochet=true;
            else if(!advanceRicochet(pt,dtMult,0,0))discardBounce(i);
            continue;
        }
        pt.x += pt.vx * dtMult; 
        pt.y += pt.vy * dtMult; 
        if (pt.kind === 'snow' || pt.kind === 'glass') pt.angle += pt.vAngle * dtMult;   // снежинка лишь чуть поворачивается
        if (pt.isFeather) {
            pt.vy += 0.12 * dtMult;
            pt.vx *= Math.pow(0.97, dtMult);
            pt.angle = (pt.angle || 0) + ((pt.vAngle || 0.05) * dtMult);
        }
        if (pt.grav) pt.vy += pt.grav * dtMult;   // брызги воды падают
        pt.alpha -= (pt.decay || 0.025) * dtMult;
        // Волна подбора рисуется по радиусу, прочие частицы — по размеру.
        if (pt.grow) {
            if (pt.isRing) {
                // Поздний подбор за спиной совы. У края камеры кольцо
                // замедляет рост, чтобы вся окружность осталась в кадре.
                const room = Math.max(0, Math.min(
                    width / (2 * camZoom) - Math.abs(pt.x - width / 2),
                    height / (2 * camZoom) - Math.abs(pt.y - height / 2)
                ) - 2);
                const step = Math.min(pt.grow, Math.max(0, room - pt.radius) * .3);
                pt.radius = Math.min(room, pt.radius + step * dtMult);
            } else pt.size += pt.grow * dtMult;
        }
        if (pt.alpha <= 0) {
            particles.splice(i, 1);
        }
    }
    return hasRicochet;
}

function update() {
    if (deathFreeze > 0) {
        deathFreeze -= dtMult;
        if (deathFreeze <= 0) { deathFreeze = 0; handleRunFailure(deathFreezeReason); }
        return;
    }
    if (routeEffects.locked()) return;
    if(SkyFlight.transition()){
        advanceFlightParticles();
        return;
    }
    const sky=SkyFlight.current();
    const wasFlying = gameActive;
    // Переходы вышли выше. В управляемом небе продолжаем остаток эффекта.
    routeEffects.tick(dtMult);
    // Прерываем только кадр поражения. В следующих кадрах перья ещё разлетаются.
    if (wasFlying && !gameActive) return;
    owl.update();
    updateSpeedStars();
    updateIceShards();

    const hasRicochet=advanceFlightParticles();

    shazamUpdate();
    if (!gameActive) return;
    frame += dtMult;

    if (infiniteStaminaTime > 0) {
        infiniteStaminaTime -= dtMult;
        stamina = maxStamina;
    } else {
        stamina = Math.max(0, stamina - 0.0462 * staminaDrainMult() * skStamMul() * skFocusMul(stamina,sky) * dtMult);
    }
    if (staminaHudChanged()) updateStaminaHUD();

    // Воздушный поток удерживает сову на последнем сердце даже без сил.
    // После спуска шанс поймать настоящее перо, без автоматического лечения.
    const gliding=lives<=1&&(sky||items.some(it=>it.skyRescue&&!it.collected&&it.x>=owl.x-owl.radius-it.radius));
    if (stamina <= 25 && infiniteStaminaTime <= 0 && !(gliding&&stamina===0)) {
        lowStaminaSoundTimer += dtMult;
        const alertInterval = stamina <= 12 ? 85 : 120;
        if (lowStaminaSoundTimer >= alertInterval) {
            lowStaminaSoundTimer = 0;
            AudioFX.playLowStaminaAlert();
            Haptics.vibrate(12);
        }
    } else {
        lowStaminaSoundTimer = 0;
    }

    if (!gliding && stamina <= 0 && infiniteStaminaTime <= 0) {
        handleStaminaDepletion();
        return;
    }

    advanceShield(dtMult);

    if (speedBoostTime > 0) {
        speedBoostTime -= dtMult;
        if (speedBoostTime <= 0) AudioFX.onSpeedChanged();
    }
    if (slowMotionTime > 0) {
        slowMotionTime -= dtMult;
        if (slowMotionTime <= 0) AudioFX.onSpeedChanged();
    }

    if (overeatTime > 0) {
        overeatTime -= dtMult;
        if (overeatTime <= 0) { overeatTime = 0; AudioFX.playOverEatEnd(); }
    }
    if (drunkTime > 0) {
        // вода отрезвляет: под дождём опьянение проходит быстрее, под струёй «Водонапора» — намного быстрее
        let sob = 0;
        try { if (typeof stormSmooth === 'function' && typeof stormCover === 'number') sob = stormSmooth(0.3, 1, stormCover); } catch (e) {}
        const inW = (window.__owlInWater || 0) > 0 && typeof waterTime !== 'undefined' && waterTime > 0;
        // дождь — время идёт в 1,5 раза быстрее, под струёй — вдвое; скорость меняется плавно
        const tgt = 1 + 0.5 * sob + (inW ? 0.5 : 0);
        window.__sobRate = (window.__sobRate || 1) + (tgt - (window.__sobRate || 1)) * Math.min(1, 0.06 * dtMult);
        const rate = window.__sobRate;
        drunkTime -= dtMult * rate;
        const lv = rate > 1.6 ? 2 : (rate > 1.15 ? 1 : 0);
        if (lv !== window.__soberLv) {   // таймер опьянения «смывается»: светится голубым, при струе — сильнее
            window.__soberLv = lv;
            try { const el = document.querySelector('#buffBar .buff-tag[data-key="drunk"]'); if (el) { el.classList.toggle('sober1', lv === 1); el.classList.toggle('sober2', lv === 2); } } catch (e) {}
        }
        if (drunkTime <= 0) {
            if (!tutorialSession && !topicFlight().points.drunkHit) FlightScore.event('cool');
            if (!tutorialSession) {if(lives>0)medals.add(29);FlightRing.add("effect",4)}
            drunkTime = 0; window.__sobRate=1; window.__soberLv = -1; AudioFX.playDrunkEnd(); }
    }
    if (freezeTime > 0) {
        freezeTime -= dtMult;
        if (freezeTime <= 0) {
            if (!tutorialSession && !topicFlight().points.freezeHit) FlightScore.event('cool');
            freezeTime = 0; AudioFX.playFreezeEnd(); spawnIceBurst('thaw'); Haptics.hit(); }
    }
    // заморозка в дождь: капли на сове тоже замерзают — лёд налипает со временем (за 10 с — до максимума), сова тяжелеет
    if (typeof STORM !== 'undefined') {
        const iceWet = Math.max(STORM.wet || 0, owl._wWet || 0);   // мокрая от дождя или от «Водонапора» — замёрзшая сова обрастает льдом; щит прикрывает — новый лёд не налипает
        if (freezeTime > 0 && iceWet > 0.1 && shieldTime <= 0) STORM.ice = Math.min(1, (STORM.ice || 0) + dtMult / (owl._wWet > 0.1 ? 300 : 600) * Math.min(1, iceWet * 1.3));
        else if (freezeTime <= 0) STORM.ice = Math.max(0, (STORM.ice || 0) - 0.05 * dtMult);
    }
    updateFlightEffectFactors(dtMult);

    if (compressionTime > 0) {
        compressionTime -= dtMult;
        currentCompressionFactor = Math.min(1.0, currentCompressionFactor + COMPRESS_STEP * dtMult);   // трубы съезжаются ≈0,7 с — столько же звучит сжатие
        if (compressionTime <= 0) {
            AudioFX.playCompressEnd(currentCompressionFactor / COMPRESS_STEP / 60);
            Haptics.powerup();
        }
    } else {
        currentCompressionFactor = Math.max(0.0, currentCompressionFactor - COMPRESS_STEP * dtMult);
    }

    const diffInfo = getDifficultyMultipliers();
    if (currentDifficultySqueeze < diffInfo.targetSqueeze) {
        currentDifficultySqueeze = Math.min(diffInfo.targetSqueeze, currentDifficultySqueeze + 0.4 * dtMult);
    } else if (currentDifficultySqueeze > diffInfo.targetSqueeze) {
        currentDifficultySqueeze = Math.max(diffInfo.targetSqueeze, currentDifficultySqueeze - 0.4 * dtMult);
    }

    if (invulnerableTime > 0) invulnerableTime -= dtMult;
    if(window.FlightQuiz?.guarded)invulnerableTime=Math.max(1,invulnerableTime);
    if (tutorialSession && invulnerableTime <= 0 && lives <= 1 && startLives > lives) {
        const previousLives = lives;
        lives = Math.min(startLives, maxLives);
        updateLivesHUD();
        if (lives > previousLives) tutorialSession.lesson?.onHeartsRestored?.();
    }

    updateBuffHUD();

    // Ограничение полёта (потолок и пол)
    if (!sky && owl.y + owl.radius > height) {
        if (!shazamBusy() && shieldTime>0) FlightScore.hit();
        owl.y = height - owl.radius;
        if (shieldTime <= 0 && invulnerableTime <= 0 && !shazamBusy()) {
            handleHit('Сова упала на землю');
        } else {
            if (shieldTime > 0 && owl.vy > 0.5) shieldBump(Math.PI / 2, owl.vy / 8);
            owl.vy = -3.8; // Пружиним вверх
        }
    } else if (!sky && owl.y - owl.radius < 0) {
        if (!shazamBusy() && shieldTime>0) FlightScore.hit();
        owl.y = owl.radius;
        if (shieldTime <= 0 && invulnerableTime <= 0 && !shazamBusy()) {
            handleHit('Сова вылетела за верхний край экрана');
            owl.vy = 2.0; // Отталкиваем вниз
        } else {
            if (shieldTime > 0 && owl.vy < -0.5) shieldBump(-Math.PI / 2, -owl.vy / 8);
            owl.vy = 2.0; // Пружиним вниз
        }
    }

    if (!gameActive) return;

    const baseSpeed = FLIGHT_BASE_SPEED * diffInfo.speedMult;

    let currentSpeed = baseSpeed;
    // Плавный разгон/торможение игры (~0.9 с), синхронно с музыкой
    const gsTarget = shazamGsTarget() || (speedBoostTime > 0 ? 1.30 : (slowMotionTime > 0 ? 0.70 : 1.0));
    if (gsTarget !== gameSpeedTarget) { gameSpeedFrom = gameSpeedFactor; gameSpeedTarget = gsTarget; gameSpeedT = 0; }
    gameSpeedT = Math.min(1, gameSpeedT + dtMult / (shazamBusy() ? 100 : SPEED_RAMP_FRAMES));   // в ШАЗАМ разгон плавный, начинается ещё на зарядке
    gameSpeedFactor = gameSpeedFrom + (gsTarget - gameSpeedFrom) * (gameSpeedT * gameSpeedT * (3 - 2 * gameSpeedT));
    currentSpeed *= gameSpeedFactor * shazamSpeedMul();   // ШАЗАМ: на зарядке игра почти замирает
    const spTarget = shazamBusy() ? 1.0 : gsTarget;   // в ШАЗАМе трубы не расходятся шире — скорость чувствуется
    if (spTarget !== spacingTarget) { spacingFrom = spacingFactor; spacingTarget = spTarget; spacingT = 0; }
    spacingT = Math.min(1, spacingT + dtMult / SPACING_RAMP_FRAMES);
    spacingFactor = spacingFrom + (spTarget - spacingFrom) * (spacingT * spacingT * (3 - 2 * spacingT));

    if(sky){SkyFlight.advance(sky);return}
    pipeDistanceTracker += currentSpeed * dtMult;
    cityOffset += currentSpeed * dtMult;   // ночной город уезжает назад вместе с полётом (медленнее — он далеко)
    
    // Расстояние между трубами меняется плавно: +14% при полном ускорении, -25% при полном замедлении (базовое расстояние чуть меньше: 262 вместо 275)
    const distMult = spacingFactor >= 1 ? 1 + (spacingFactor - 1) * (0.14 / 0.30) : 1 - (1 - spacingFactor) * (0.25 / 0.30);
    const practiceSpacing = tutorialSession?.lesson?.pipeSpacing;
    const basePipeDistance = Number.isFinite(practiceSpacing) ? Math.max(180, Math.min(560, practiceSpacing)) : FLIGHT_PIPE_STEP;
    const targetPipeDistance = basePipeDistance * distMult;

    // Трубы, которые уже летят на экране, плавно сдвигаются ближе (замедление) или дальше (ускорение):
    // не нужно ждать, пока долетят новые трубы из-за края экрана
    const dRatio = distMult / prevDistMult;
    prevDistMult = distMult;
    if (gameActive && Math.abs(dRatio - 1) > 1e-6 && Math.abs(dRatio - 1) < 0.05) {
        for (const it of items) {
            if(it.frost||it.kick||it.pipeFall||it.inPaw)continue;
            for (const p of pipes) {
                if (p.x > owl.x && (p.exitFind===it || it.findTopic&&p.pickup===it || Math.abs(it.x - (p.x + p.width / 2)) < 60)) { it.x += (p.x - owl.x) * (dRatio - 1); break; }
            }
        }
        let newestX = -1e9;
        for (const p of pipes) {
            if (p.x > owl.x) p.x += (p.x - owl.x) * (dRatio - 1);
            if (p.x > newestX) newestX = p.x;
        }
        // без обрезки до нуля: если трубу растянуло за край экрана, следующая должна подождать (раньше из-за этого трубы налезали друг на друга)
        if (newestX > -1e8) pipeDistanceTracker = pipeSpawnX() - newestX;
    }

    if (pipeDistanceTracker >= targetPipeDistance && !tutorialSession?.lesson?.lastApproach && !SkyFlight.pending()) {
        // страховка: новая труба никогда не появляется слишком близко к предыдущей
        let newestPipeX = -1e9;
        for (const q of pipes) if (q.x > newestPipeX) newestPipeX = q.x;
        const realGap = pipeSpawnX() - newestPipeX;
        if (realGap >= targetPipeDistance * 0.9) {
            spawnPipe();
            pipeDistanceTracker = 0;
        } else {
            pipeDistanceTracker = realGap;
        }
    }

    const activeSqueeze = currentDifficultySqueeze + (currentCompressionFactor * compressionMaxForLevel());

    if(hasRicochet)for(let i=particles.length-1;i>=0;i--){
        const pt=particles[i];
        if(pt.kind==='ricochet'&&!advanceRicochet(pt,dtMult,currentSpeed,activeSqueeze))discardBounce(i);
    }
    const obstacle = ['трубу','башню','льдину','пень','колонну','колонну'][tutorialSession?0:route.current];
    for (let i = pipes.length - 1; i >= 0; i--) {
        const p = pipes[i];
        p.x -= currentSpeed * dtMult;

        if (shazamBusy()) {
            // ШАЗАМ: сова пролетает трубы насквозь (то за трубой, то перед ней)
        } else if (shieldTime <= 0 && invulnerableTime <= 0 && !p.shzPass) {   // shzPass — труба, которую облетали в ШАЗАМе
            if (routeGates.contact(p,activeSqueeze,false)) {
                p.touched=true;
                if (tutorialSession) p.tutorialTouched = true;
                handleHit('Сова задела '+obstacle, 'pipe');
                if (!gameActive) return;
            }
        } else if (shieldTime > 0 && invulnerableTime <= 0 && !p.shieldPass) {
            // Щит: сердца не теряются, но сквозь трубу не пролететь — сова отскакивает, щит прогибается
            const hit=routeGates.contact(p,activeSqueeze,true);
            if (hit) {
                p.touched=true;
                FlightScore.hit();
                const {upper:hitTop,back:penSide,shift:penV}=hit;
                if (owl.x < p.x+p.width/2 && penSide < penV) {
                    // удар в торец трубы: труба толкает сову назад, сова отскакивает к проходу
                    const pw = 0.5 + Math.min(0.5, Math.abs(owl.vy) * 0.05 + (penSide > 3 ? 0.2 : 0));
                    owl.x -= penSide;
                    owl.vy = hitTop ? Math.max(owl.vy, 2.6) : Math.min(owl.vy, -3.4);
                    shieldBump(0, pw);
                } else if (hitTop) {
                    const pw = Math.abs(owl.vy) / 8;
                    owl.y += penV; owl.vy = Math.max(owl.vy, 2.2);
                    shieldBump(-Math.PI / 2, pw);
                } else {
                    const pw = Math.abs(owl.vy) / 8;
                    owl.y -= penV; owl.vy = Math.min(owl.vy, -3.4);
                    shieldBump(Math.PI / 2, pw);
                }
                // если трубой прижало к самому краю экрана — щит всё же проталкивает сову сквозь неё
                if (owl.x - owl.radius < 4) p.shieldPass = true;
            }
        }
        FlightScore.gate(p);
        if (p.x + p.width < -40 - width * 0.03) pipes.splice(i, 1);
    }

    // Сова плавно возвращается на своё место, если труба её оттолкнула
    {
        const sx = getOwlStartX();
        if (owl.x < sx) owl.x = Math.min(sx, owl.x + 0.9 * dtMult);
        else if (owl.x > sx && !routeFauna.held()) owl.x = Math.max(sx, owl.x - 0.82 * dtMult);
        shieldDent *= Math.pow(0.925, dtMult);   // распрямляется медленнее — прогиб дольше виден
        shieldHitPower *= Math.pow(0.9, dtMult);
        shieldWob *= Math.pow(0.94, dtMult);
        for (let i = shieldTouches.length - 1; i >= 0; i--) { shieldTouches[i].p *= Math.pow(0.9, dtMult); if (shieldTouches[i].p < 0.02) shieldTouches.splice(i, 1); }
    }

    routeFauna.tick(currentSpeed,activeSqueeze,dtMult);
    if (!gameActive) return;
    encounters.tick(currentSpeed,activeSqueeze,dtMult);
    if (gameActive && !tutorialSession && route.current===2 && !deathFreeze) {
        NorthShots.tick(dtMult,currentSpeed);
        if (flightHeld || routeEffects.locked() || deathFreeze || !gameActive) return;
        visitorArt.tickLake(dtMult,currentSpeed);
        if (flightHeld) return;
    }
    if (!gameActive) return;
    crystalUpdate(currentSpeed, activeSqueeze);   // эффект «Опасные трубы»
    if (!gameActive) return;
    pipePickups.advance(currentSpeed);
    if (typeof waterUpdate === 'function') waterUpdate(currentSpeed, activeSqueeze);
    updateFlightItems(currentSpeed,activeSqueeze);
}

// И в небе, и под облаками предмет использует один обработчик подбора и подсказок.
function discardBounce(i){
    const it=particles[i].rebound;
    particles.splice(i,1);
    if(!it)return;
    if(it.type==='question'&&!it.missed){it.missed=true;FlightScore.miss()}
    if(it.afterGate)StarBook.depart(it);
}
// Даже после паузы и повторного контакта значок доступен только без красного щита.
function catchBounce(pt){
    return badShieldTime<=0&&Math.hypot(pt.x-owl.x,pt.y-owl.y)<skPickupRadius(pt.rebound);
}
function deflectPickup(it,speed){
    if(!badShieldTime||tutorialSession||it.recovered||it.collected||it.type==='phantom')return false;
    const dx=it.x-owl.x,dy=it.y-owl.y,d=Math.hypot(dx,dy);
    const radius=pickupShieldRadius(it);
    if(d>radius)return false;
    const angle=Math.atan2(dy,dx),nx=Math.cos(angle),ny=Math.sin(angle);
    const vx=-Math.max(2.4,speed+(it.isMoving?it.speedX||1.2:0)),vy=-owl.vy;
    const impulse=Math.max(2,-(vx*nx+vy*ny));
    const spin=ny>.01?1:-1;
    particles.push({kind:'ricochet',rebound:it,token:{type:it.type,radius:it.radius,floatOffset:it.floatOffset||0,cubeTime:it.cubeTime,droneKind:it.droneKind},
        x:owl.x+nx*radius,y:owl.y+ny*radius,
        vx:vx+nx*(impulse*1.7+2.35),vy:ny*(impulse*1.7+2.35)-2.5,
        spin:spin*.044,angle:0,alpha:1});
    shieldBump(angle,.76);
    it.x=-100;
    return true;
}
function updateFlightItems(currentSpeed,activeSqueeze,settling=false) {
    const pickupVision=settling?0:routeEffects.pickupVision();
    for(let i=settling?-1:particles.length-1;i>=0;i--){
        const pt=particles[i],it=pt.rebound;
        if(!it||it.type==='skySign'||!!it.sky!==!!SkyFlight.current()||!catchBounce(pt))continue;
        particles.splice(i,1);
        Object.assign(it,{x:pt.x,y:pt.y,baseY:pt.y,centerX:pt.x,centerY:pt.y,recovered:true,isMoving:false});
        items.push(it);
    }
    for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        if(settling&&!it.isCollecting)continue;

        if (!it.centerX) {
            it.centerX = it.x;
            it.centerY = it.y;
        }

        if (it.isCollecting) {
            // При выходе из дрёмы разгоняется полёт, а собранный значок исчезает сразу в обычном темпе.
            it.shrinkStep = (it.shrinkStep || 0) + (settling?dtMult:routeEffects.pickupTime);
            
            // Пузырёк уже летит к кольцу. Срок очистки сохраняем для перехода в небо.
            if(it.ringFlight){
                if(it.shrinkStep>=7)items.splice(i,1);
                continue;
            }
            if (it.shrinkStep <= 2) {
                it.scale = 1.0 + it.shrinkStep * 0.07;
            } else {
                const progress = (it.shrinkStep - 2) / 5;
                it.scale = Math.max(0, 1.14 * (1 - progress * progress));
            }

            if (it.shrinkStep >= 7 || it.scale <= 0.02) {
                const burstX = it.centerX;
                const burstY = it.centerY;
                const itemCat = routeFood.get(it.type) || CATEGORIES.question;

                if (!it.healedLastHalf) spawnCollectionStarBurst(burstX, burstY, it.type==='secret'?tokenAccent(it):itemCat.color);

                if (it.type === 'coin') window.FlightWallet?.launch(it,burstX,burstY);
                if (it.pendingFX) {
                    const pair=it.extraFX ? [] : null;
                    const named = it.type==='apple' || it.type==='stamina' || routeFood.roles.includes(it.type);
                    spawnFlyingArrivalFX(burstX, burstY, it.pendingFX.target, it.pendingFX.text, it.pendingFX.color, it.pendingFX.icon, pair, named ? itemCat.name : null);
                    if (it.pendingFX.preHeld) hudPending[it.pendingFX.preHeld] = Math.max(0, (hudPending[it.pendingFX.preHeld] || 0) - 1);
                    if (it.extraFX) { spawnFlyingArrivalFX(burstX, burstY, it.extraFX.target, it.extraFX.text, it.extraFX.color, it.extraFX.icon, pair); if (it.extraFX.onShow) it.extraFX.onShow(); }
                }

                items.splice(i, 1);
                continue;
            }

            it.centerX -= currentSpeed * dtMult;
            it.x = it.centerX;
            it.y = it.centerY;
            continue;
        }

        if(!it.recovered){
            if(it.inPaw&&it.pawFrame===frame){
                // Координаты уже заданы рукой либо полётом после броска.
            }else if(it.frost){
                if(NorthFrost.step(it,currentSpeed,activeSqueeze,dtMult)){
                    items.splice(i,1);
                    continue;
                }
            }else {
                it.x -= (currentSpeed + (it.isMoving?(it.speedX||1.2):0)) * dtMult;
                it.y = pickupAltitude(it,activeSqueeze,pickupVision);
                it.centerX = it.x;
                it.centerY = it.y;
            }
            if ((cityPipesActive() || it.fireHit) && pipePickups.step(it,currentSpeed,activeSqueeze)) {
                items.splice(i,1);
                continue;
            }
            if (it.fadeAway || it.pipeFall || pipePickups.reserved(it)) continue;
            if(it.charm && encounters.reveal(it,currentSpeed)){
                items.splice(i,1);
                continue;
            }
            if(it.type==='phantom')continue;
            if(deflectPickup(it,currentSpeed)){
                items.splice(i,1);
                continue;
            }
            if(!it.collected && route.current===4 && it.type==='icecream'){
                warnHazard('orchid',it,it.x,it.y);
                if(flightHeld)return;
            }
            if(!it.collected && (it.type==='drone' || (cityPipesActive() && PIPE_HAZARDS.includes(it.type)))){
                warnHazard(it.type==='drone'?it.droneKind:it.type,it,it.x,it.y);
            }
            if(it.type==='drone' && shazamBusy()){items.splice(i,1);continue}
            if(it.type==='secret' && it.x-it.radius<=width){
                it.cubeTime=(it.cubeTime||0)+dtMult;
                if(it.cubeLight || it.x-owl.x<=skPickupRadius(it)+33*(currentSpeed+(it.isMoving?(it.speedX||1.2):0))){
                    it.cubeLight=Math.min(22,(it.cubeLight||0)+dtMult);
                }
            }
            if(it.type==='shield'&&!it.shieldSeen&&!tutorialSession&&!it.sky&&it.x<=width-it.radius){
                it.shieldSeen=true;
                const s=collected.quiz;
                if(s&&s.routeShieldAt==null)s.greenShieldsSeen=Math.min(3,(s.greenShieldsSeen||0)+1);
            }
            if(it.type==='badShield'){
                // За краем экрана встреча ещё не состоялась. Пауза сохранит сам значок.
                if(!tutorialSession&&!it.sky&&it.x<=width-it.radius)collected.quiz.routeShieldAt??=collected.quiz.seconds;
                if(it.sky||!canStartBadShield()){
                    if(it.x< -40)items.splice(i,1);
                    continue;
                }
            }
            shazamMagnet(it);   // ШАЗАМ: значки притягиваются к сове
            if (it.isMoving) {
                it.trail ??= [];
                it.trail.unshift({x:it.x,y:it.y});
                if (it.trail.length>8) it.trail.pop();
            }
        }
        if (Math.hypot(owl.x - it.x, owl.y - it.y) < skPickupRadius(it) && !it.collected) {
            it.collected = true;
            it.pipeFall=null;
            if(it.frost)it.frost=null;
            it.isCollecting = true;
            it.shrinkStep = 0;
            it.scale = 1.0;
            if(!it.findTopic&&!it.type.startsWith('relic'))Haptics.collectTheme(it.type==='question',it.type==='question'||it.type==='coin'||it.type==='stamina');

            if (tutorialSession && it.type === 'tutorialFinish') {
                AudioFX.playCollect(false);
                continue;
            }

            if(!it.findTopic)FlightRing.pickup(it);
            const collectX = it.x;
            const collectY = it.y;

            const wasLastHalf = lives === .5;
            const oldDiffLevel = getDifficultyMultipliers().level;

            const shzBlock = shazamBusy() && ['shield', 'slowmo', 'compress', 'infinite'].includes(it.type);
            if (it.type==='drone') {
                encounters.launch(it,activeSqueeze);
            } else if (shzBlock) {
                AudioFX.playCollect(true);   // в ШАЗАМе эффект не включается
                if(it.type==='infinite')restoreFlightEnergy(it,maxStamina,{color:'#00F0FF',faClass:'fa-feather-pointed'});
            } else if (it.type==='wardrobeFind') {
                StarBook.collect(it);
            } else if (it.type.startsWith('relic')) {
                collectFlightExtra(it);
                items.splice(i,1); // Вспышка и осколки заменяют стандартное сжатие.
                if (checkVictoryCondition()) return;
                continue;
            } else if (it.type === 'question') {
                if (it.tutorialSign) tutorialSession.lesson.playQuestionSound('unlock');
                else AudioFX.playThemeCollect();
                const before=collected.question,peak=Math.max(before,collected.points?.peak||0);
                collectFlightQuestion();
                if(tutorialSession)it.pendingFX={target:'question',text:'+1 вопрос',color:CATEGORIES.question.color,icon:CATEGORIES.question.faClass};
                else if(collected.question>before&&FlightRing.launch(collectX,collectY,peak,it)){
                    it.ringFlight=true;
                    it.scale=0;
                }
                if (checkVictoryCondition()) return;
            } else if (it.type === 'stamina') {
                AudioFX.playCollect(true);
                restoreFlightEnergy(it,40,{color:'#67E8F9',faClass:'fa-feather-pointed'});StorageManager.save();
            } else if (it.type === 'infinite') {
                AudioFX.playStarCollect();
                infiniteStaminaTime = ADMIN_CFG.infiniteSec * 60;
                magicFeathersCaught++;
                let maxUp = false;
                if (magicFeathersCaught % FEATHERS_FOR_MAX_UP === 0) {
                    maxStamina += MAX_STAMINA_STEP; featherMaxBonus += MAX_STAMINA_STEP; maxUp = true;
                    setTimeout(triggerMaxStaminaUp, 650);   // блеск плашки, когда долетит шарик
                }
                stamina = maxStamina;
                updateStaminaHUD();
                StorageManager.save();
                Haptics.powerup();
                it.pendingFX = { target: 'stamina', text: `Макс. силы ${ADMIN_CFG.infiniteSec}с`, color: '#00F0FF', icon: 'svg-infinite-feather' };
                if (maxUp) setTimeout(() => showFlightCue({title:'Запас сил вырос!',detail:`+${MAX_STAMINA_STEP}% к максимуму`,icon:'fa-feather-pointed',color:'#75F5B8'}), 900);   // уведомление внизу, над панелью тем
            } else if (it.type === 'drink') {
                AudioFX.playCollect(true);
                restoreFlightEnergy(it,15);StorageManager.save();
                if (!tutorialSession || it.tutorialDemo) it.extraFX = registerDrink(it.tutorialDemo);
            } else if (it.type === 'oasisWine') {
                if(!shazamBusy()){
                    const loss=Math.min(10,stamina);
                    stamina=Math.max(0,stamina-loss);
                    it.extraFX=registerDrink(false,it.type);
                    const wine=routeFood.get(it.type);
                    it.pendingFX={target:'stamina',text:'−'+(Math.round(loss)||'<1')+'% сил',color:wine.color,icon:wine.faClass};
                    updateStaminaHUD();StorageManager.save();
                }
            } else if (it.type === 'mocktail' || it.type === 'egyptBeer') {
                AudioFX.playCollect(true);
                restoreFlightEnergy(it,10);StorageManager.save();
                it.extraFX=registerDrink(false,it.type);
            } else if (it.type === 'coin') {
                const n = pfFlightCoins(it.coins || COIN_PATH_VALUES[0]);
                AudioFX.playCoin();
                if(n&&!window.FlightWallet?.collect(it,n))it.pendingFX = {target:'other',text:'+'+n+' '+ruPlural(n,['монета','монеты','монет']),color:'#FFC53D',icon:'fa-coins'};
            } else if (it.type === 'water') {
                pipePickups.prime(it,currentSpeed);   // Из труб льётся вода
            } else if (it.type === 'crystal') {
                registerCrystal();
            } else if (it.type === 'icecream' || it.type === 'honey') {
                collectMeal(it);
            } else if (it.type === 'heart') {
                AudioFX.playStarCollect();
                // максимум сердец фиксирован (5); 6 — только из рулетки. Полный запас — сердце не копится
                const beforeHeart = lives;
                lives = Math.min(maxLives, Math.round((lives + 1.0) * 10) / 10);
                if(lives>beforeHeart)FlightSupply.credit();
                updateLivesHUD(); StorageManager.save();
                // при прокачке максимума маленькой подсказки нет — только крупное уведомление внизу
                it.pendingFX = { target: 'heart', text: it.__maxUp ? '' : lifeChangeText(lives - beforeHeart), color: '#EF4444', icon: 'fa-heart' };
            } else if (CATEGORIES[it.type]?.portion) {
                collectMeal(it);
            } else if (it.type === 'badShield') {
                it.pendingFX=startBadShield();
            } else if (it.type === 'shield') {
                AudioFX.playShieldCollect();
                shieldTime = Math.max(shieldTime, shieldSecs() * 60);
                shieldAppearAnim = 12;
                Haptics.powerup();
                it.pendingFX = { target: 'other', text: skShieldText(), color: '#22C55E', icon: 'fa-shield-halved' };
            } else if (it.type === 'compress') {
                AudioFX.playCompressStart((1 - currentCompressionFactor) / COMPRESS_STEP / 60);
                compressionTime = ADMIN_CFG.compressSec * 60;
                Haptics.powerup();
                it.pendingFX = { target: 'other', text: `Сжатие ${ADMIN_CFG.compressSec}с`, color: '#D946EF', icon: 'svg-compress' };
            } else if (it.type === 'speedup') {
                if(speedBoostTime>0)AudioFX.playStarCollect();
                slowMotionTime = 0;
                const shzWas = shazamBusy();
                speedBoostTime = ADMIN_CFG.speedSec * 60; const shz = shazamOnSpeedup();
                AudioFX.onSpeedChanged();
                Haptics.powerup();
                if (!shzWas) it.pendingFX = shz ? { target: 'other', text: `ШАЗАМ ${Math.round((SHZ.DUR + SHZ.FADE) / 60)}с`, color: '#FF7A00', icon: 'fa-bolt-lightning' }
                                   : { target: 'other', text: `Ускорение ${ADMIN_CFG.speedSec}с`, color: '#FACC15', icon: 'fa-bolt' };
            } else if (it.type === 'slowmo') {
                AudioFX.playStarCollect();
                speedBoostTime = 0;
                slowMotionTime = ADMIN_CFG.slowSec * 60;
                AudioFX.onSpeedChanged();
                Haptics.powerup();
                it.pendingFX = { target: 'other', text: `Замедление ${ADMIN_CFG.slowSec}с`, color: '#38BDF8', icon: 'fa-hourglass-half' };
            } else if (it.type === 'secret') {
                medals.add(7);
                const rouletteResult = handleSecretRoulette(collectX, collectY);
                if (!gameActive) return;
                if (rouletteResult.target === 'question' && checkVictoryCondition()) return;
                if (!rouletteResult.skip) {
                    it.pendingFX = { target: rouletteResult.target || 'other', text: rouletteResult.label, color: rouletteResult.color, icon: rouletteResult.icon };
                    if (rouletteResult.target === 'heart' || rouletteResult.target === 'stamina') {   // жизнь/силы засчитаются в плашке, когда долетит шарик
                        const hg = hudGroup(rouletteResult.target);
                        hudPending[hg] = (hudPending[hg] || 0) + 1;
                        it.pendingFX.preHeld = hg;
                    }
                }
                StorageManager.save();
            }

            if (['drink','mocktail','egyptBeer'].includes(it.type) || (it.type==='oasisWine' && !shazamBusy())) medals.meal(it);
            if (wasLastHalf && lives >= 1) it.healedLastHalf = true;
            const newDiffLevel = getDifficultyMultipliers().level;
            if (oldDiffLevel !== newDiffLevel) {
                AudioFX.onSpeedChanged();
            }

            continue;
        }
        if (it.type==='question' && !it.pipeFall && !it.kick && !it.frost && !it.collected && !it.missed && it.x+it.radius<owl.x-owl.radius) {
            it.missed=true;
            FlightScore.miss();
        }
        if (it.afterGate) StarBook.depart(it);
        if (!it.frost && it.x < -40) items.splice(i, 1);
    }
}

// Подсказка эффекта с отсчётом («Щит 10с», «Замедление 10с»…) после появления улетает в свой таймер вверху
// и превращается в него: текст меняется на «Щит: 10с», ширина плавно подстраивается, таймер проявляется на её месте
const buffArrive = {};
let lastBuffKeySet = new Set();
const lastBuffLeft = {};
const buffRefreshed = {};
function pulseBuff(key) {
    const t = document.querySelector(`#buffBar [data-key="${key}"]`);
    if (!t) return;
    restartClass(t, ['buff-pulse'], 'buff-pulse');
    setTimeout(() => t.classList.remove('buff-pulse'), 520);
}
// есть ли у какого-то подобранного предмета ещё не показанная подсказка для этого таймера
function buffTagPending(key) {
    try {
        for (const it of items) {
            if (it.pendingFX && buffKeyForLabel(it.pendingFX.text) === key) return true;
            if (it.extraFX && buffKeyForLabel(it.extraFX.text) === key) return true;
        }
    } catch (e) {}
    return false;
}
function buffKeyForLabel(t) {
    t = String(t || '');
    if (t==='Плохой щит') return 'badShield';
    if (/^Щит \d+(?:,\d+)?[ \u00a0]?с$/i.test(t)) return 'shield';
    if (/^Макс\. силы \d+с$/i.test(t)) return 'infinite';
    if (/^Сжатие \d+с$/i.test(t)) return 'compress';
    if (/^Ускорение \d+с$/i.test(t)) return shazamBusy() ? 'shazam' : 'speed';   
    if (/^ШАЗАМ \d+с$/i.test(t)) return 'shazam';   // в ШАЗАМе подсказка улетает в таймер ШАЗАМа
    if (/^Замедление \d+с$/i.test(t)) return 'slow';
    if (/^Опасные трубы \d+с$/i.test(t)) return 'crystal';
    if (/^Водонапор \d+с$/i.test(t)) return 'water';
    if (/переели/i.test(t)) return 'overeat';
    if (/замёрзли|замерзли/i.test(t)) return 'freeze';
    if (/вы опьянели/i.test(t)) return 'drunk';
    return null;
}
function sendTagToTimer(tag, key) {
    tag.__toTimer = true;
    const pending = buffArrive[key] = performance.now() + 2500;
    lastBuffStateKey = '';
    updateBuffHUD();
    const timer = document.querySelector(`#buffBar [data-key="${key}"]:not([data-leaving])`);
    tag.style.animation = 'buffTagIntro 0.45s linear forwards';

    const fly = () => {
        // При паузе, замене эффекта или повторном подборе не трогаем новый таймер.
        if (buffArrive[key] !== pending) { tag.remove(); return; }
        delete buffArrive[key];
        if (!timer?.isConnected || timer.dataset.leaving) { tag.remove(); return; }

        // Продолжает движение сам таймер. Не сдвигаем подсказку ради замера
        // и не подменяем цифры в конце полёта, когда уже сменилась секунда.
        // Перед подлётом перепроверяем панель после смены высоты Safari.
        alignBuffBar();
        const from = tag.getBoundingClientRect();
        const transition = timer.style.transition;
        timer.style.transition = 'none';
        timer.style.opacity = '1';
        const to = timer.getBoundingClientRect();
        timer.style.transition = transition;
        tag.remove();
        if (!from.width || !to.width) return;
        const z = uiFx();
        const dx = (from.left - to.left + (from.width - to.width) / 2) / z;
        const dy = (from.top - to.top + (from.height - to.height) / 2) / z;
        // Отдельный translate не конфликтует с transform при перестановке таймеров.
        // Не запускаем прокрутку цифр поверх движения всей плашки.
        // В WebKit смена 10 → 09 приходится ещё на подлёт к панели.
        if(goalMotion.matches)return;
        const path=[{translate:`${dx}px ${dy}px`,scale:`${from.width / to.width} 1`,offset:0}];
        // У верхнего таймера подлёт идёт сбоку от уже читаемых строк.
        const lower=Array.from(timer.parentElement.children)
            .filter(r=>r!==timer&&!r.dataset.leaving&&r.style.opacity!=='0')
            .map(r=>r.getBoundingClientRect()).filter(r=>r.top>=to.bottom-1&&r.top<from.bottom);
        if(lower.length&&dy>0){
            const box=container.getBoundingClientRect();
            const left=to.left+to.width/2<box.left+box.width/2;
            const edge=left?Math.max(...lower.map(r=>r.right)):Math.min(...lower.map(r=>r.left));
            const room=(left?box.right-edge:edge-box.left)-12*z;
            const k=Math.min(1,room/to.width);
            const sx=(edge+(left?1:-1)*(6*z+to.width*k/2)-to.left-to.width/2)/z;
            const below=(Math.max(...lower.map(r=>r.bottom))+6*z-to.top)/z;
            if(k<.63||dy<below)return;
            path.push({translate:`${sx}px ${Math.max(below,dy*.28)}px`,scale:String(k),offset:.5},
                      {translate:`${sx}px 0px`,scale:String(k),offset:.7});
        }
        path.push({translate:'0px 0px',scale:'1 1',offset:1});
        const arrival = timer.animate(path, { delay: 20, fill: 'backwards', duration: 650, easing: 'cubic-bezier(.42,0,.22,1)' });
        timer.classList.add('in-flight');
        timer.__arrival = arrival;
        arrival.onfinish = arrival.oncancel = () => {
            if (timer.__arrival === arrival) { timer.__arrival = null; timer.classList.remove('in-flight'); }
        };
    };
    // Один непрерывный перелёт вместо двух разгонов и смены координат посередине.
    setTimeout(() => requestAnimationFrame(fly), 510);
}

let lastBuffSig = -1;
function updateBuffHUD() {
    const bar = document.getElementById('buffBar');
    if (!bar) return;
    const drone=encounters.drone;
    if (!drone && !routeEffects.active() && !lastBuffStateKey && !bar.childElementCount && shieldTime<=0 && infiniteStaminaTime<=0 &&
        compressionTime<=0 && speedBoostTime<=0 && slowMotionTime<=0 && overeatTime<=0 &&
        freezeTime<=0 && drunkTime<=0 && crystalTime<=0 && waterTime<=0 && !shazamBusy()) return;
    const sig = (badShieldTime>0?'red|':'normal|') + (Math.ceil(shieldTime / 60) + Math.ceil(infiniteStaminaTime / 60) * 31 + Math.ceil(compressionTime / 60) * 961 + Math.ceil(speedBoostTime / 60) * 29791 +
                Math.ceil(slowMotionTime / 60) * 923521 + Math.ceil(overeatTime / 60) * 28629151 + Math.ceil(freezeTime / 60) * 887503681 + Math.ceil(drunkTime / 60) * 27512614111 + Math.ceil(crystalTime / 60) * 3571 + Math.ceil(((typeof waterTime !== 'undefined') ? waterTime : 0) / 60) * 7919 ) + '|' + shazamSecLeft() + (shazamBusy() ? 'b' : '') + '|' + routeEffects.status + (drone?drone.kind+Math.ceil((600-drone.age)/60):'');
    if (sig === lastBuffSig && lastBuffStateKey !== '') return;   // ни одна секунда не сменилась — нечего перерисовывать
    // (при продлении эффекта секунда подскакивает вверх — это тоже смена, проверка ниже сработает сразу)
    lastBuffSig = sig;

    const activeBuffs = [];
    if(drone)activeBuffs.push({key:'drone',left:600-drone.age,text:'Дрон · '+(drone.ram?'Таран':'Лазер')+' '+Math.ceil((600-drone.age)/60)+'с',color:DRONE_COLORS[drone.kind],icon:'fa-robot'});
    const special = routeEffects.buff();
    if (special) activeBuffs.push(special);
    if (shazamBusy()) activeBuffs.push({ key: 'shazam', left: SHZ.state === 'active' ? SHZ.left : SHZ.DUR + SHZ.FADE, text: `ШАЗАМ: ${shazamSecLeft()}с`, color: '#FF7A00', icon: 'fa-bolt-lightning' });
    if(badShieldTime>0){
        activeBuffs.push({key:'badShield',left:badShieldTime,text:'ПЛОХОЙ ЩИТ: '+Math.ceil(badShieldTime/60)+'с',
            color:'#FF758B',icon:'fa-shield-halved'});
    }else if (shieldTime > 0) {
        activeBuffs.push({
            key: 'shield', left: shieldTime, text: `ЩИТ: ${Math.ceil(shieldTime / 60)}с`,
            color: '#22C55E',
            icon: 'fa-shield-halved'
        });
    }
    if (infiniteStaminaTime > 0) {
        activeBuffs.push({
            key: 'infinite', left: infiniteStaminaTime, text: `МАКС. СИЛЫ: ${Math.ceil(infiniteStaminaTime / 60)}с`,
            color: '#00F0FF',
            svgIcon: infiniteFeatherIcon()
        });
    }
    if (compressionTime > 0) {
        activeBuffs.push({
            key: 'compress', left: compressionTime, text: `СЖАТИЕ: ${Math.ceil(compressionTime / 60)}с`,
            color: '#D946EF',
            svgIcon: `<svg class="w-2.5 h-2.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="#D946EF" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v7.5m-4-3.5L12 9.5l4-3.5M12 22v-7.5m-4 3.5L12 14.5l4 3.5"/></svg>`
        });
    }
    if (speedBoostTime > 0 && !shazamBusy()) {   // в ШАЗАМе вместо ускорения в таймере ШАЗАМ
        activeBuffs.push({
            key: 'speed', left: speedBoostTime, text: `УСКОРЕНИЕ: ${Math.ceil(speedBoostTime / 60)}с`,
            color: '#FACC15',
            icon: 'fa-bolt'
        });
    }
    if (slowMotionTime > 0) {
        activeBuffs.push({
            key: 'slow', left: slowMotionTime, text: `ЗАМЕДЛЕНИЕ: ${Math.ceil(slowMotionTime / 60)}с`,
            color: '#38BDF8',
            icon: 'fa-hourglass-half'
        });
    }

    if (overeatTime > 0) {
        activeBuffs.push({
            key: 'overeat', left: overeatTime, text: `ПЕРЕЕДАНИЕ: ${Math.ceil(overeatTime / 60)}с`,
            color: '#FB923C',
            icon: 'fa-burger'
        });
    }
    if (crystalTime > 0) {
        activeBuffs.push({
            key: 'crystal', left: crystalTime, text: `ОПАСНЫЕ ТРУБЫ: ${Math.ceil(crystalTime / 60)}с`,
            color: '#FF4A3D',   // тот же красный, что у подсказки при взятии
            icon: 'fa-fire'
        });
    }
    if (typeof waterTime !== 'undefined' && waterTime > 0) {
        activeBuffs.push({
            key: 'water', left: waterTime, text: `ВОДОНАПОР: ${Math.ceil(waterTime / 60)}с`,
            color: '#7DD3FC',
            icon: 'fa-droplet'
        });
    }
    if (freezeTime > 0) {
        activeBuffs.push({
            key: 'freeze', left: freezeTime, text: `ЗАМЕРЗАНИЕ: ${Math.ceil(freezeTime / 60)}с`,
            color: '#B5E4FF',
            icon: 'fa-snowflake'
        });
    }
    if (drunkTime > 0) {
        activeBuffs.push({
            key: 'drunk', left: drunkTime, text: `ОПЬЯНЕНИЕ: ${Math.ceil(drunkTime / 60)}с`,
            color: '#2DD4BF',
            icon: 'fa-face-dizzy'
        });
    }

    // Новый таймер, к которому вот-вот полетит подсказка, не показываем заранее: он проявится, когда подсказка долетит
    {
        const keysNow = activeBuffs.map(b => b.key);
        for (const b of activeBuffs) {
            const k = b.key;
            const refreshed = lastBuffLeft[k] !== undefined && b.left > lastBuffLeft[k] + 30;   // эффект взяли ещё раз — время подскочило
            if (!lastBuffKeySet.has(k) && !buffArrive[k] && buffTagPending(k)) buffArrive[k] = performance.now() + 1600;
            if (refreshed && lastBuffKeySet.has(k)) buffRefreshed[k] = performance.now() + 1500;   // продление: подсказку не создаём, таймер пульсирует
            lastBuffLeft[k] = b.left;
        }
        for (const k in lastBuffLeft) if (!keysNow.includes(k)) {
            delete lastBuffLeft[k];
            delete buffArrive[k];
            delete buffRefreshed[k];
            delete buffRefreshed[k + ':p'];
        }
        lastBuffKeySet = new Set(keysNow);
    }
    activeBuffs.sort((a, b) => b.left - a.left);   // у кого больше времени — выше
    const stateKey = activeBuffs.map(b => b.key + ':' + b.text).join('|');
    if (stateKey === lastBuffStateKey) return;
    lastBuffStateKey = stateKey;
    renderBuffBar(bar, activeBuffs);
    for (const k in buffRefreshed) { if (performance.now() < buffRefreshed[k] && !buffRefreshed[k + ':p']) { buffRefreshed[k + ':p'] = 1; pulseBuff(k); } }
}

function makeBuffEl(b) {
    const el = document.createElement('div');
    el.dataset.key = b.key;
    el.className = 'buff-tag text-[10px] font-black rounded-xl shadow-lg flex items-center' + (b.key === 'shazam' ? ' buff-shazam' : '') + (b.key === 'drunk' && window.__soberLv > 0 ? ' sober' + window.__soberLv : '');
    el.style.cssText = `transition: opacity 0.2s; padding: 3px 6px 3px 6px; gap: 3px; background-color: rgba(20, 3, 38, 0.95); border: 1.5px solid ${b.color}; box-shadow: 0 0 12px ${b.color}88; color: ${b.color};`;
    el.innerHTML = `<span style="display:inline-flex;min-width:11px;height:14px;justify-content:center;align-items:center;flex-shrink:0">${b.svgIcon ? b.svgIcon : `<i class="fa-solid ${b.icon}" style="color: ${b.color};"></i>`}</span><span class="buff-txt" style="font-weight:900!important;">${buffTxtHtml(b.text)}</span>`;
    return el;
}
function renderBuffBar(bar, list) {
    if (typeof alignBuffBar === 'function' && !bar.children.length) alignBuffBar();   // первый таймер — выравниваем по краю панели
    const z = uiFx();   // панель таймеров масштабируется transform: scale(--fx)
    const els = new Map();
    [...bar.children].forEach(el => { if (!el.dataset.leaving) els.set(el.dataset.key, el); });
    // те же таймеры в том же порядке — меняются только секунды: обновляем текст и ничего не меряем и не переставляем
    {
        const cur = [...els.keys()];
        if (cur.length === list.length && list.every((b, i) => b.key === cur[i])) {
            list.forEach((b) => {
                const el = els.get(b.key);
                buffTxtSet(el.querySelector('.buff-txt'), b.text);
                const hidden = !!(buffArrive[b.key] && performance.now() < buffArrive[b.key]);
                if (hidden) { el.style.transition = 'opacity 0.12s'; el.style.opacity = '0'; } else if (el.style.opacity === '0') el.style.opacity = '1';
            });
            return;
        }
    }
    const before = new Map();
    els.forEach((el, k) => before.set(k, el.getBoundingClientRect().top));
    const keep = new Set(list.map(b => b.key));
    // Если несколько эффектов закончились одновременно, замеряем каждый
    // таймер до удаления соседей из потока. Иначе второй прыгает на место первого.
    const leaving = [];
    const left = document.documentElement.classList.contains('hud-ll');
    els.forEach((el, k) => {
        if (keep.has(k)) return;
        const edge = left ? el.offsetLeft : bar.clientWidth - el.offsetLeft - el.offsetWidth;
        leaving.push({el, edge, top:el.offsetTop});
    });
    for (const {el, edge, top} of leaving) {
        el.dataset.leaving = '1';
        el.style.transition = 'none';
        el.style.position = 'absolute';
        el.style.top = top + 'px';
        el.style.left = left ? edge + 'px' : 'auto';
        el.style.right = left ? 'auto' : edge + 'px';
    }
    // обновляем / добавляем в нужном порядке
    list.forEach((b, index) => {
        let el = els.get(b.key);
        if (!el) el = makeBuffEl(b);
        buffTxtSet(el.querySelector('.buff-txt'), b.text);
        const hidden = !!(buffArrive[b.key] && performance.now() < buffArrive[b.key]);
        if (hidden) { el.style.transition = 'opacity 0.12s'; el.style.opacity = '0'; } else if (el.style.opacity === '0') el.style.opacity = '1';
        // Не вынимаем летящую плашку из DOM, если её место не изменилось.
        const current = bar.children[index];
        if (el !== current) bar.insertBefore(el, current || null);
    });
    // Сначала измеряем всю колонку, затем запускаем переходы за один пересчёт.
    const moves = [];
    els.forEach((el,k)=>{
        if (!keep.has(k)) return;
        const dy = (before.get(k) - el.getBoundingClientRect().top) / z;
        if (Math.abs(dy) >= .5) moves.push({el,dy});
    });
    for (const {el,dy} of moves) {
        el.style.transition = 'none';
        el.style.transform = `translateY(${dy}px)`;
    }
    if (moves.length || leaving.length) void bar.offsetWidth;
    if (leaving.length) {
        const busy = shazamBusy();
        for (const {el} of leaving) {
            el.style.transition = busy ? 'opacity .4s ease' : 'opacity 0.22s ease';
            el.style.opacity = '0';
            setTimeout(() => el.remove(), busy ? 420 : 270);
        }
    }
    for (const {el} of moves) {
        el.style.transition = 'transform 0.38s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s';
        el.style.transform = '';
    }
}

// Угощения из лап животных и предметы на пути используют одну порцию и один счётчик.
function collectMeal(it) {
    if (it.type==='icecream'||it.type==='honey') {
        AudioFX.playCollect(true);
        restoreFlightEnergy(it,20);
        if (it.type==='icecream' && (!tutorialSession || it.tutorialDemo)) {
            it.extraFX = registerIceCream(it.tutorialDemo,it.thrown,it);
            if(routeEffects.active()===6 && !iceCreamCount)it.triggeredSleep=true;
        }
    } else {
        const food = CATEGORIES[it.type], art = routeFood.get(it.type);
        AudioFX.playCollect(true);
        const healed = lives < maxLives;
        lives = Math.min(maxLives, Math.round((lives + 0.5) * 10) / 10);
        updateLivesHUD();
        let text = healed ? lifeChangeText(0.5) : '';
        if (healed)FlightSupply.credit();
        if (it.thrown && healed) pickupHistory.dry=0;
        const energy=art.id==='banana' ? (it.thrown?10:5) : food.energy;
        if (energy) {
            const before = stamina;
            stamina = Math.min(maxStamina, stamina + energy);
            updateStaminaHUD();
            const delta = stamina-before;
            if(delta>0){
                const gain=delta<.5?Math.round(delta*10)/10:Math.round(delta);
                text+=(healed?' · ':'')+(gain?'+'+String(gain).replace('.',','):'<0,1')+'% сил';
            }
        }
        const full = it.type==='apple' ? 'Жизни и силы полны' : 'Здоровье полное';
        it.pendingFX = { target: healed ? 'heart' : energy && text ? 'stamina' : 'other', text: text || full, color: art.color, icon: art.faClass };
        if (!tutorialSession || it.tutorialDemo) it.extraFX = registerFood(food.portion, it.tutorialDemo);
    }
    medals.meal(it);
    StorageManager.save();
}
function catchMeal(type,x,y) {
    const it={type,thrown:true}, art=routeFood.get(type);
    const before = lives;
    collectMeal(it);
    if (before !== .5 || lives < 1) spawnCollectionStarBurst(x,y,art.color);
    const pair=it.extraFX?[]:null, fx=it.pendingFX;
    spawnFlyingArrivalFX(x,y,fx.target,fx.text,fx.color,fx.icon,pair,art.name);
    if(it.extraFX){
        const extra=it.extraFX;
        spawnFlyingArrivalFX(x,y,extra.target,extra.text,extra.color,extra.icon,pair);
    }
}
function registerFood(portion, tutorialDemo = false) {
    if (shazamBusy()) return null;   // в ШАЗАМе не считается
    const threshold = OVEREAT_TRIGGER + (window.skTrig ? skTrig('food') : 0);
    const demo = tutorialSession && tutorialDemo;
    if (demo) foodPortions = threshold - portion;
    foodPortions += portion;
    if (foodPortions >= threshold) {
        foodPortions -= threshold;   // лишняя половинка идёт в следующий счёт
        overeatTime = demo ? TUTORIAL_EFFECT_FRAMES : ADMIN_CFG.overeatSec * 60 * (window.skDur ? skDur('food') : 1);
        AudioFX.playOverEat();
        Haptics.powerup();
        return { target: 'other', text: 'Вы переели!', color: '#FB923C', icon: 'fa-burger' };
    }
    return null;
}

function registerDrink(tutorialDemo = false,type='drink') {
    if (!routeFood.intoxicating(type)) return null;
    if (shazamBusy()) return null;   // в ШАЗАМе не пьянеем и не считаем
    const threshold = DRUNK_TRIGGER + (window.skTrig ? skTrig('drunk') : 0);
    const demo = tutorialSession && tutorialDemo;
    if (demo || type==='oasisWine') drinkCount = threshold - 1;
    drinkCount++;
    if (drinkCount >= threshold) {   // навык «Ясная голова»
        drinkCount = 0;
        if (!tutorialSession && drunkTime<=0) {
            topicFlight().points.drunkHit=false;
        }
        drunkTime = demo ? TUTORIAL_EFFECT_FRAMES : ADMIN_CFG.drunkSec * 60 * (window.skDur ? skDur('drunk') : 1);
        AudioFX.playDrunk();
        Haptics.powerup();
        return { target: 'other', text: 'Вы опьянели!', color: '#2DD4BF', icon: 'fa-face-dizzy' };
    }
    return null;
}

function resetOvereatDrunk() {
    routeEffects.reset();
    routeFauna.reset();
    NorthShots.reset();
    visitorArt.resetLake();
    encounters.reset();
    foodPortions = 0; drinkCount = 0;
    window.__sobRate=1; window.__soberLv=-1;
    overeatTime = 0; drunkTime = 0;
    currentOvereatFactor = 0; currentDrunkFactor = 0;
    iceCreamCount = route.current===3 ? (topicFlight()?.mushroomCount||0) : 0; freezeTime = 0; currentFreezeFactor = 0;
    crystalReset();
    if (typeof waterReset === 'function') waterReset();
    owl.spinAngle = 0; owl.spinVel = 0;
    owl.drunkOffset = 0;
    owl.radius = owl.baseRadius;
    gameSpeedFactor = gameSpeedFrom = gameSpeedTarget = 1; gameSpeedT = 1;
    spacingFactor = spacingFrom = spacingTarget = 1; spacingT = 1; prevDistMult = 1;
}

function clearBuffBar() {
    lastBuffStateKey = '';
    lastBuffKeySet.clear();
    for (const map of [lastBuffLeft, buffRefreshed, buffArrive]) {
        for (const key of Object.keys(map)) delete map[key];
    }
    document.getElementById('buffBar')?.replaceChildren();
    fxLayer?.querySelectorAll('.fly-label-tag[data-key]').forEach(tag => tag.remove());
}

function clearAllBuffs() {
    if (typeof shazamReset === 'function') shazamReset();
    resetOvereatDrunk();
    shieldTime = badShieldTime = 0;
    shieldAppearAnim = 0;
    infiniteStaminaTime = 0;
    compressionTime = 0;
    currentCompressionFactor = 0;
    speedBoostTime = 0;
    slowMotionTime = 0;
    invulnerableTime = 0;
    clearBuffBar();
    if (AudioFX && AudioFX.onSpeedChanged) {
        AudioFX.onSpeedChanged();
    }
}

// секретный кубик не даёт один и тот же штраф два раза подряд (например, «−1 жизнь» и снова «−1 жизнь»)
const __lastPick = {};
function pickWeightedNoRepeat(tag, options) {
    // сравниваем по виду эффекта (kind), а не по номеру варианта: «−35% сил» и «−25% сил» — один и тот же штраф
    const kindOf = (o) => (typeof o.kind === 'function' ? o.kind() : (o.kind || options.indexOf(o)));
    const prev = __lastPick[tag];
    const pool = options.filter((o) => kindOf(o) !== prev);
    const o = pickWeighted(pool.length ? pool : options);
    __lastPick[tag] = kindOf(o);
    return o;
}
function pickWeighted(options) {
    let r = FlightDice.draw('secret') * options.reduce((sum, o) => sum + o.w, 0);
    for (const o of options) { if ((r -= o.w) < 0) return o; }
    return options[options.length - 1];
}

// Из 400 равновероятных долей 58 зарезервированы под монеты и знаки.
// Если списать нечего или штраф повторяется, разыгрываем обычный эффект тура.
function secretChange(roll) {
    if (roll<40 && (FLIGHT_GOAL<70||collected.quiz?.practice))return 0;
    if (roll < 20) return 5;
    if (roll < 40) return __lastPick.neg !== 'coins' && flightCoinBalance >= 5 &&
        collected.points.coins >= 5 && coinsGet() >= flightStartingCoins + 5 ? -5 : 0;
    if (roll < 50) return collected.question < FLIGHT_GOAL ? 1 : 0;
    if (roll >= 58 || __lastPick.neg === 'question') return 0;
    const cost = roll < 57 ? 1 : 3;
    return collected.question >= cost ? -cost : 0;
}
function applySecretChange(delta) {
    const coins = Math.abs(delta) === 5, loss = delta < 0;
    __lastPick.neg = loss ? (coins ? 'coins' : 'question') : null;
    if (coins) {
        // Кошелёк и уже подобранный кубик должны пережить выгрузку вкладки вместе.
        saveFlightReward(()=>{
            flightCoinBalance += delta;
            collected.points.coins += delta;
            coinsAdd(delta);
        });
    } else if (loss) {
        collected.question += delta;
        updateCollectionHUD();
    } else {
        collectFlightQuestion(true);
    }
    if (loss) { AudioFX.playHit(); Haptics.hit(); }
    else { AudioFX.playStarCollect(); Haptics.powerup(); }
    const noun = coins ? 'монет' : delta === -3 ? 'значка' : 'значок';
    return {
        label: (loss ? 'Штраф: −' : 'Бонус: +') + Math.abs(delta) + ' ' + noun,
        target: coins ? 'other' : 'question',
        color: loss ? '#F43F5E' : coins ? '#FFC53D' : CATEGORIES.question.color,
        icon: coins ? 'fa-coins' : CATEGORIES.question.faClass
    };
}
function canStartBadShield(){
    return !tutorialSession&&!SkyFlight.current()&&shieldTime<=0&&!shazamBusy();
}
function startBadShield(){
    const s=FlightRing.state();
    s.lastBadShield=s.seconds;
    shieldTime=badShieldTime=BAD_SHIELD_FRAMES;
    shieldAppearAnim=12;
    AudioFX.playShieldCollect(true);Haptics.powerup();
    return {target:'other',text:'Плохой щит',color:'#FF758B',icon:'fa-shield-halved'};
}
// Секретный кубик: шанс штрафа зависит от уровня сложности (см. DIFF_LEVELS).
// Все подсказки: «Штраф: ...» — плохо, «Бонус: ...» — хорошо.
function handleSecretRoulette(originX, originY) {
    if (!tutorialSession) {
        const delta = secretChange(Math.floor(FlightDice.draw('secret') * 400));
        if (delta) return applySecretChange(delta);
    }
    // Берём тот же список несовместимых эффектов, что у предметов на пути.
    const allowed = option => !shazamBlockedType(option.type) && (!option.healing || needsHealing());
    const negativeChance = getDifficultyMultipliers().negChance;

    if (FlightDice.draw('secret') < negativeChance) {
        // Внутри прежнего шанса штрафа. Действующий щит не заменяем.
        const s=collected.quiz;
        const red=canStartBadShield()&&(s?.routeShieldAt==null||s.seconds-s.routeShieldAt>=20)&&
            !items.some(it=>it.type==='badShield'&&!it.collected&&it.x>owl.x);
        return pickWeightedNoRepeat('neg', [
            { w: 25, kind: 'life', run() {
                const label = 'Штраф: ' + lifeChangeText(-Math.min(1, lives));
                if (lives <= 1) {
                    lives = 0;
                    updateLivesHUD();
                    AudioFX.playHit();
                    Haptics.hit();
                    try { spawnFlyingArrivalFX(originX, originY, 'other', label, '#EF4444', 'fa-heart-crack'); } catch (e) {}
                    handleRunFailure('Секретный кубик забрал последнее сердце', { delay: 1500 });
                    return { skip: true, label: '', color: '#EF4444', icon: 'fa-heart-crack' };
                }
                cityMarkDamage();
                lives = Math.round((lives - 1.0) * 10) / 10;
                AudioFX.playHit();
                Haptics.hit();
                updateLivesHUD();
                triggerTopHUDPop('heart');
                return { label, color: '#EF4444', icon: 'fa-heart-crack' };
            } },
            { w: 22, kind: 'stamina', run() {
                // Действующее перо на следующем такте заполнит шкалу до максимума.
                const penalty = { label: infiniteStaminaTime > 0 ? 'Перо вернёт все силы' : 'Штраф: −35% сил', color: '#F43F5E', icon: 'fa-feather-pointed' };
                stamina = Math.max(0, stamina - 35);
                if (stamina === 0 && infiniteStaminaTime <= 0) {
                    // Истощение уже учтено, показываем потерю жизни вместо расхода сил.
                    const before = lives;
                    handleStaminaDepletion();
                    penalty.label = 'Без сил · ' + lifeChangeText(lives - before);
                    penalty.icon = 'fa-heart-crack';
                    if (!gameActive) {
                        spawnFlyingArrivalFX(originX, originY, 'other', penalty.label, penalty.color, penalty.icon);
                        return { ...penalty, skip: true };
                    }
                } else {
                    updateStaminaHUD();
                    AudioFX.playHit();
                }
                triggerTopHUDPop('stamina');
                return penalty;
            } },
            { w: 13, kind: 'compress', type: 'compress', run() {
                AudioFX.playCompressStart((1 - currentCompressionFactor) / COMPRESS_STEP / 60);
                compressionTime = ADMIN_CFG.compressSec * 60;
                Haptics.powerup();
                return { label: `Сжатие ${ADMIN_CFG.compressSec}с`, color: '#D946EF', icon: 'svg-compress' };
            } },
            { w: 14, kind: 'speed', type: 'speedup', run() {
                if(speedBoostTime>0)AudioFX.playStarCollect();
                slowMotionTime = 0;
                speedBoostTime = ADMIN_CFG.speedSec * 60;
                if (shazamOnSpeedup()) { AudioFX.onSpeedChanged(); Haptics.powerup(); return { label: `ШАЗАМ ${Math.round((SHZ.DUR + SHZ.FADE) / 60)}с`, color: '#FF7A00', icon: 'fa-bolt-lightning' }; }
                AudioFX.onSpeedChanged();
                Haptics.powerup();
                return { label: `Ускорение ${ADMIN_CFG.speedSec}с`, color: '#FACC15', icon: 'fa-bolt' };
            } },
            ...(red?[{w:6,kind:'badShield',run(){
                const fx=startBadShield();
                return {label:fx.text,color:fx.color,icon:fx.icon};
            }}]:[]),
        ].filter(allowed)).run();
    }

    __lastPick.neg = null;   // выпал бонус — серия штрафов прервалась
    return pickWeighted([
        { w: 14, run() {
            stamina = maxStamina;
            updateStaminaHUD();
            Haptics.powerup();
            AudioFX.playCollect(true);
            return { label: `Бонус: Силы ${maxStamina}%`, color: '#67E8F9', icon: 'fa-feather-pointed', target: 'stamina' };
        } },
        { w: 5, healing: true, run() {
            const before = lives;
            if (lives < maxLives) {
                lives = Math.min(maxLives, Math.round((lives + 1.0) * 10) / 10);
                updateLivesHUD();
                triggerTopHUDPop('heart');
            }
            AudioFX.playStarCollect();
            return { label: 'Бонус: ' + lifeChangeText(lives - before), color: '#EF4444', icon: 'fa-heart', target: 'heart' };
        } },
        { w: 6, healing: true, run() {
            const before = lives;
            if (lives < maxLives) {
                lives = Math.min(maxLives, Math.round((lives + 0.5) * 10) / 10);
                updateLivesHUD();
            }
            AudioFX.playCollect(true);
            return { label: 'Бонус: ' + lifeChangeText(lives - before), color: '#F97316', icon: 'fa-pizza-slice', target: 'heart' };
        } },
        { w: 18, type: 'shield', run() {
            shieldTime = Math.max(shieldTime, shieldSecs() * 60);
            shieldAppearAnim = 12;
            AudioFX.playShieldCollect();
            Haptics.powerup();
            return { label: skShieldText(), color: '#22C55E', icon: 'fa-shield-halved' };
        } },
        { w: 17, type: 'slowmo', run() {
            speedBoostTime = 0;
            slowMotionTime = ADMIN_CFG.slowSec * 60;
            AudioFX.playStarCollect();
            AudioFX.onSpeedChanged();
            Haptics.powerup();
            return { label: `Замедление ${ADMIN_CFG.slowSec}с`, color: '#38BDF8', icon: 'fa-hourglass-half' };
        } },
    ].filter(allowed)).run();
}

// Короткая подпись без задержки панели жизней и перехода к итогу попытки.
function showFlightLoss(amount, color = '#ff667a') {
    if (amount > 0) spawnFlyingArrivalFX(owl.x, owl.y, 'other', lifeChangeText(-amount), color, 'fa-heart-crack');
}

function handleHit(cause = 'Сова врезалась в трубу', source) {
    AudioFX.playHit(source==='pipe');
    Haptics.hit();

    if (lives <= 1 && !tutorialSession) {
        if (source === 'bottle') showFlightLoss(lives);
        lives = 0;
        updateLivesHUD();
        handleRunFailure(cause);
        return;
    }

    cityMarkDamage();
    const previousLives = lives;
    lives = Math.max(tutorialSession ? 1 : 0, Math.round((lives - 1.0) * 10) / 10);
    invulnerableTime = 130;
    owl.vy = -3.8;
    updateLivesHUD(); StorageManager.save();
    triggerTopHUDPop('heart');
    if(source==='bottle')spawnFlyingArrivalFX(owl.x,owl.y,'heart',lifeChangeText(-1),'#ff667a','fa-heart-crack',null,'Бутылка');
    if (source === 'pipe' && previousLives > lives) tutorialSession?.lesson?.onPipeHit?.();
}

function handleStaminaDepletion() {
    if (!tutorialSession) topicFlight().points.exhausted=true;
    AudioFX.playHit();
    Haptics.hit();

    if (lives <= 1 && !tutorialSession) {
        lives = 0;
        updateLivesHUD();
        handleRunFailure('У совы закончились силы');
        return;
    }

    cityMarkDamage();
    const previousLives = lives;
    lives = Math.max(tutorialSession ? 1 : 0, Math.round((lives - 1.0) * 10) / 10);
    stamina = maxStamina;
    invulnerableTime = 130;
    updateLivesHUD(); updateStaminaHUD(); StorageManager.save();
    triggerTopHUDPop('heart');
    tutorialSession?.lesson?.onStaminaDepleted?.(previousLives > lives);
}

function triggerOwlFeatherExplosion() {
    owl.visible = false;
    const wing = owlLook.plumage.colors;
    const highlight = [wing[3], wing[0], wing[1], '#fff'];
    const chest = ['#ffffff', '#ede5f8', '#af98ce', '#fff'];
    const tones = [wing, wing, highlight, chest];
    for (let i = 0; i < 34; i++) {
        const speed = 2.0 + Math.random() * 5.0;
        const angle = Math.random() * Math.PI * 2;
        particles.push({
            x: owl.x + (Math.random() - 0.5) * 16,
            y: owl.y + (Math.random() - 0.5) * 16,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 1.5,
            tone: tones[Math.floor(Math.random() * tones.length)],
            alpha: 1.0,
            size: 5.5 + Math.random() * 4.5,
            decay: 0.013 + Math.random() * 0.009,
            isFeather: true,
            angle: Math.random() * Math.PI * 2,
            vAngle: (Math.random() - 0.5) * 0.22
        });
    }
}

function handleRunFailure(reason, opts) {
    if (!gameActive || tutorialSession) return;
    FlightRing.clear();window.FlightWallet?.clear();
    AudioFX.stopLake();
    SkyFlight.loss();
    delete collected.rest;
    runHelp=restoreRunHelp({breath:runHelp.breath==='ready'?'ready':null,seeker:runHelp.seeker && !GemBook.eligible()});
    cityMarkDamage(true);
    gameActive = false;
    waitingFirstTap = false;
    isFlightPaused = false;
    lives = 0;
    if (sixHeartRun) {
        sixHeartRun = false;
        maxLives = ADMIN_CFG.maxLives;
    }
    resetRunStamina();
    FlightAttempts.loss();
    // Вне полёта save() сразу записывает результат, даже если закрыть игру во время анимации.
    StorageManager.save();
    updateLivesHUD();
    updateStaminaHUD();
    clearAllBuffs();
    triggerOwlFeatherExplosion();
    Haptics.death();
    const lossDay = playDay;
    const delay = (opts && opts.delay) || 750;
    AudioFX._silentUntil = performance.now() + delay + 1500;   // тишина до экрана поражения — страховка музыки её не прерывает
    AudioFX.stopMusic();

    setTimeout(() => {
        if (gameActive || waitingFirstTap) return;
        if (lossDay !== playDay || checkDailyReset()) { returnToHome(); return; }
        // Если за это время игрок уже вышел в главное меню — экран поражения не показываем
        const startScreenEl = document.getElementById('startScreen');
        if (startScreenEl && !startScreenEl.classList.contains('hidden')) {
            updateMenuVisibility();
            return;
        }

        AudioFX.setMode('death');
        showGameOverScreen(reason);
    }, delay);
}

// Обновляем число и действие вместе, в том числе у открытого окна в полночь.
function syncLossAttempts(){
    const free=FlightAttempts.free(), paused=FlightAttempts.occupied().length>0;
    const has=attempts>0||paused, occupied=has&&!free;
    document.getElementById('finalAttempts').innerText=String(free);
    document.getElementById('finalAttemptsLabel').textContent=ruPlural(free,['Попытка','Попытки','Попыток']);
    document.getElementById('continueAttemptTitle').textContent=occupied?'ПОЛЁТЫ НА ПАУЗЕ':'ПРОДОЛЖИТЬ ПОЛЁТ';
    document.getElementById('gameOverSave').textContent=occupied?'Значки сохранены · Все попытки заняты':'Прогресс сохранён · '+qzTheme(selectedTopic()).name;
    return has;
}

// Экран смерти: понятная причина и что будет с попытками и прогрессом
function showGameOverScreen(reason) {
    clearBonusBanners();
    const $ = (id) => document.getElementById(id);
    const tone=flightColor(qzTheme(selectedTopic()));
    const tour=DIFF_LEVELS[getDifficultyIndex()].ink;
    $('finalTokens').closest('.go-st').style.setProperty('--c',tone);
    $('finalRounds').closest('.go-st').style.setProperty('--c','color-mix(in srgb,'+tour+' 88%,'+tone+')');
    $('finalTokens').textContent = collected.question;
    $('finalTokens').nextElementSibling.textContent = '/' + FLIGHT_GOAL;
    $('finalRounds').textContent = completedRounds(collected);
    const has=syncLossAttempts();
    $('gameOverReason').textContent = reason;
    $('gameOverSave').closest('.go-stats').style.setProperty('--saved-topic',tone);
    $('gameOverSave').closest('.go-stats').style.setProperty('--saved-map',CITIES[route.current].color);
    $('attemptResetTime').textContent='В 00:00 '+(MAX_ATTEMPTS===1?'появится ещё одна попытка':'снова '+MAX_ATTEMPTS+' '+ruPlural(MAX_ATTEMPTS,['попытка','попытки','попыток']));
    const spin=$('gameOverSpinBtn'), n=availableSpins();
    spin.querySelector('b').textContent=n;
    spin.classList.remove('btn-bubo');spin.classList.add('btn-secondary');
    spin.classList.toggle('hidden',!n);
    spin.setAttribute('aria-label','В рулетку. '+n+' '+ruPlural(n,['вращение','вращения','вращений']));
    if ($('gameOverTitle')) $('gameOverTitle').innerText = has ? 'ПОПЫТКА ПОТЕРЯНА' : 'ПОПЫТКИ ЗАКОНЧИЛИСЬ!';
    const modalEl = $('gameOverModal');
    if (modalEl) modalEl.classList.toggle('go-none', !has);
    if ($('goIcon')) $('goIcon').className = 'fa-solid ' + (has ? 'fa-heart-crack' : 'fa-hourglass-end');
    for(const id of ['gameOverOkBtn','gameOverHomeBtn']){
        $(id).querySelector('span').textContent=n&&(has||attemptNext().afford)?'В меню':'В главное меню';
    }
    const contBtn = $('continueAttemptBtn'), restartBtn = $('restartFromGameOverBtn'), homeBtn = $('gameOverHomeBtn'), okBtn = $('gameOverOkBtn');
    if (contBtn) contBtn.classList.toggle('hidden', !has);
    if (restartBtn) restartBtn.classList.add('hidden');
    if (homeBtn) homeBtn.classList.toggle('hidden', !has);
    if (okBtn) okBtn.classList.toggle('hidden', has);
    if ($('earnAttemptBtn')) $('earnAttemptBtn').classList.toggle('hidden', has);   // попыток нет — можно купить в лавке
    if (!has) renderAttemptExit();
    updateMenuVisibility();
    if (modalEl) {
        modalEl.classList.remove('hidden');
        medals.defer(modalEl);
    }
}
