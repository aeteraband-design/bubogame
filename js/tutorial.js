// The menu keeps its actual flight (including a paused scene) while a second instance
// of the same game runs against an in-memory save slot.
(() => {
    if (tutorialSession) {
        startLesson();
        return;
    }

    const appUrl = new URL('app.html', document.baseURI);
    appUrl.search = new URL(document.currentScript.src).search;
    const rulesPanel = document.getElementById('rulesModal');
    let flightFrame = null, opener = null, loadTimer = 0;

    function setLoading(button, busy) {
        button.disabled = busy;
        if (busy) button.setAttribute('aria-busy', 'true');
        else button.removeAttribute('aria-busy');
        const icon = button.querySelector('i');
        icon.classList.toggle('fa-graduation-cap', !busy);
        icon.classList.toggle('fa-spinner', busy);
        icon.classList.toggle('fa-spin', busy);
    }

    function closeLesson() {
        if (!flightFrame) return;
        const old = flightFrame;
        flightFrame = null;
        clearTimeout(loadTimer);
        old.buboTutorial.lesson?.dispose();
        old.remove();
        container.inert = false;
        rulesPanel.inert = false;
        setLoading(opener, false);
        if (!document.hidden) AudioFX.onVisible();
        const homeAction = document.documentElement.classList.contains('needs-tutorial') ? 'menuTutorialBtn' : 'startBtn';
        (opener.offsetParent ? opener : document.getElementById(homeAction)).focus({ preventScroll: true });
    }

    function openLesson(e) {
        if (flightFrame) return;
        opener = e.currentTarget;
        setLoading(opener, true);
        container.inert = true;
        rulesPanel.inert = true;
        const frame = document.createElement('iframe');
        frame.id = 'tutorialFrame';
        frame.title = 'Учебный полёт';
        frame.allow = 'autoplay';
        flightFrame = frame;
        const owner = pfGet();
        const ownerVkId = BuboStorage.activeVkId;
        const initial = !!owner?.tutorialPending;
        const savedStep = pfTutorialStep(owner);
        let step = savedStep || 'flap';
        let hitExplained = owner?.tutorialHitExplained === true;
        let completed = false;
        function editOwner(edit) {
            if (flightFrame !== frame || !owner || BuboStorage.activeVkId !== ownerVkId) return;
            const profile = pfGet();
            if (!profile || !!profile.tutorialPending !== initial) return;
            const sameProfile = owner.created == null
                ? profile.created == null && profile.nick === owner.nick
                : profile.created === owner.created;
            if (sameProfile && edit(profile)) pfSet(profile);
        }
        const preferences = [[GFX_KEY, gfxQuality], [HUD_SWAP_KEY, hudSwapGet() ? '1' : '0'], [TIMER_SIDE_KEY, timerSideGet() ? '1' : '0']];
        frame.buboTutorial = {
            preferences,
            sound: { music: AudioFX.musicVolume, sfx: AudioFX.sfxVolume, muteMusic: AudioFX.isMusicMuted, vibration: Haptics.enabled },
            resuming: savedStep !== null,
            get step() { return step; },
            get hitExplained() { return hitExplained; },
            checkpoint(nextStep) {
                if (flightFrame !== frame || completed) return;
                const next = PF_TUTORIAL_STEPS.indexOf(nextStep);
                if (next < 0 || next < PF_TUTORIAL_STEPS.indexOf(step)) return;
                step = nextStep;
                editOwner(profile => {
                    const saved = PF_TUTORIAL_STEPS.indexOf(pfTutorialStep(profile));
                    if (next < saved || (next === saved && profile.tutorialStepVersion === PF_TUTORIAL_STEP_VERSION)) return false;
                    profile.tutorialStep = step;
                    profile.tutorialStepVersion = PF_TUTORIAL_STEP_VERSION;
                    return true;
                });
            },
            markHitExplained() {
                if (flightFrame !== frame || completed || hitExplained) return;
                hitExplained = true;
                editOwner(profile => {
                    if (profile.tutorialHitExplained === true) return false;
                    profile.tutorialHitExplained = true;
                    return true;
                });
            },
            ready() {
                if (flightFrame !== frame) return;
                clearTimeout(loadTimer);
                rulesPanel.classList.add('hidden');
                window.logoAnimStop?.();
                AudioFX.fadeTo(0, 0.15);
                frame.classList.add('ready');
                frame.contentWindow.focus();
            },
            complete() {
                if (flightFrame !== frame || completed || step !== 'narrow') return;
                completed = true;
                editOwner(profile => {
                    delete profile.tutorialPending;
                    delete profile.tutorialStep;
                    delete profile.tutorialStepVersion;
                    delete profile.tutorialHitExplained;
                    return true;
                });
            },
            exit: closeLesson
        };
        function loadFailed() {
            if (flightFrame !== frame || frame.classList.contains('ready')) return;
            closeLesson();
            pfToast(opener.closest('#rlWin, #startScreen'), 'Не удалось открыть обучение. Попробуй ещё раз.', 'bad');
        }
        frame.addEventListener('error', loadFailed, { once: true });
        frame.addEventListener('load', () => { if (!frame.buboTutorial.lesson) loadFailed(); }, { once: true });
        loadTimer = setTimeout(loadFailed, 18000);
        frame.src = appUrl.href;
        document.body.appendChild(frame);
    }

    document.getElementById('menuTutorialBtn').addEventListener('click', openLesson);
    document.getElementById('rulesTutorialBtn').addEventListener('click', openLesson);
    window.BuboTutorial = {
        back() {
            if (!flightFrame) return false;
            closeLesson();
            return true;
        }
    };
})();

function startLesson() {
    const overlay = document.getElementById('tutorialOverlay');
    const controls = document.getElementById('tutorialControls');
    const bubble = overlay.querySelector('.lg-say'), bubbleBody = bubble.firstElementChild;
    const status = document.getElementById('tutorialProgress');
    const progressBar = document.getElementById('tutorialBar');
    const launch = document.getElementById('tutorialLaunch');
    const next = document.getElementById('tutorialContinue');
    const home = document.getElementById('tutorialHome');
    const chapters = {
        flap: 'Взмах', gate: 'Широкие проёмы', music: 'Музыка', feather: 'Запас сил', drunk: 'Опьянение',
        freeze: 'Замерзание', overeat: 'Переедание', skills: 'Навыки', practice: 'Обычные проёмы', narrow: 'Узкие проёмы'
    };
    const keys = Object.keys(chapters);
    const pickups = {
        music: { itemType: 'music', intro: 'Поймай фиолетовую ноту. В обычном полёте такие значки попадают в коллекцию тем.', retry: 'Нота пролетела мимо. Поймай следующую.' },
        feather: { itemType: 'stamina', intro: 'В полёте и при взмахах тратятся силы. Поймай летящее волной перо: оно вернёт до 50% сил.', retry: 'Перо пролетело мимо. Поймай следующее.' },
        drunk: { itemType: 'drink', intro: 'В игре сову качает после нескольких напитков. Сейчас для опьянения хватит одного. Поймай напиток.', retry: 'Напиток пролетел мимо. Поймай следующий.', timer: () => drunkTime },
        freeze: { itemType: 'icecream', intro: 'Поймай мороженое, чтобы вернуть силы. В игре несколько порций замораживают сову и ослабляют взмахи. Здесь хватит одной.', retry: 'Мороженое пролетело мимо. Поймай следующее.', timer: () => freezeTime },
        overeat: { itemType: 'burger', intro: 'Бургер даёт полсердца. После нескольких порций сова быстрее падает и тратит больше сил. Здесь хватит одного бургера.', retry: 'Бургер пролетел мимо. Поймай следующий.', timer: () => overeatTime }
    };
    const practicePasses = 2;
    let step = keys.includes(tutorialSession.step) ? tutorialSession.step : 'flap';
    let mode = 'talk', started = false, hitExplained = tutorialSession.hitExplained;
    let group = 0, issued = 0, passed = 0, clean = 0, pickupTag = null, pickupCaught = false, pickupExplained = false;
    let recoverAfter = null;
    let previousSize = null;

    function progress() {
        const done = step === 'done';
        const number = done ? keys.length : keys.indexOf(step) + 1;
        status.setAttribute('aria-valuenow', String(done ? keys.length : number - 1));
        let detail = '';
        if (step === 'gate') detail = `. Пройдено ${Math.min(passed, 3)} из 3. Чистых ${Math.min(clean, 2)} из 2`;
        if (step === 'practice') detail = `. Чистых ${clean} из ${practicePasses}`;
        if (step === 'narrow') detail = `. Чистых ${clean} из 3`;
        status.setAttribute('aria-valuetext', done ? 'Обучение пройдено' : `Шаг ${number} из ${keys.length}. ${chapters[step]}${detail}`);
        progressBar.firstElementChild.style.width = (done ? 100 : (number - 1) / keys.length * 100) + '%';
        overlay.dataset.step = step;
    }

    function place() {
        const area = overlay.getBoundingClientRect();
        const scale = area.width / width;
        if (!scale || !overlay.classList.contains('speaking')) return;
        const x = (owl.x + 5) * scale, y = owl.y * scale;
        const item = pickupPipe()?.tutorialItem;
        // Keep the actual pickup and its halo clear of the speech bubble.
        const itemLeft = item && !item.collected && item.x > owl.x + owl.radius * 2 ? (item.x - item.radius - 9) * scale : area.width;
        const rightEdge = itemLeft >= 128 ? Math.min(itemLeft, area.width) : area.width;
        const maxWidth = Math.min(230, rightEdge - 16);
        bubbleBody.style.maxWidth = maxWidth + 'px';
        const w = bubbleBody.offsetWidth, h = bubbleBody.offsetHeight;
        const left = Math.max(8, Math.min(rightEdge - w - 8, x - Math.min(25, w / 4)));
        const head = y - 25 * scale;
        const below = head - h - 17 < document.getElementById('topHud').getBoundingClientRect().bottom - area.top;
        bubble.classList.toggle('below', below);
        bubble.style.left = left + 'px';
        const footerTop = controls.getBoundingClientRect().top - area.top;
        const bottom = below ? y + 25 * scale + 15 + h : head - 15;
        bubble.style.top = Math.min(bottom, footerTop - 12) + 'px';
        bubbleBody.style.setProperty('--tx', Math.max(12, Math.min(w - 12, x - left)) + 'px');
    }

    function speak(text) {
        mode = 'talk';
        launch.classList.add('hidden');
        overlay.classList.add('speaking');
        bubbleBody.querySelector('span').textContent = text;
        bubbleBody.classList.remove('h', 'v');
        place();
        void bubbleBody.offsetWidth;
        bubbleBody.classList.add('v');
        next.focus({ preventScroll: true });
    }

    function resumeFlight() {
        mode = 'flying';
        overlay.classList.remove('speaking');
        launch.classList.toggle('hidden', !waitingFirstTap);
        lastTime = 0;
        canvas.focus({ preventScroll: true });
    }

    function advance() {
        if (mode !== 'talk' || document.hidden) return;
        if (!started) {
            started = true;
            tutorialSession.checkpoint(step);
        }
        if (step === 'skills') change('practice');
        AudioFX.resume();
        resumeFlight();
    }

    function freeze() {
        if (mode !== 'flying') return;
        speak('Полёт на паузе. Продолжим отсюда.');
    }

    function resetGroup() {
        group++;
        issued = passed = clean = 0;
        pickupTag = null;
        pickupCaught = pickupExplained = false;
        recoverAfter = null;
        progress();
    }

    function change(nextStep) {
        step = nextStep;
        resetGroup();
        if (step !== 'done') tutorialSession.checkpoint(step);
    }

    function finishLesson() {
        change('done');
        speak('Обучение пройдено! В настоящем полёте собирай темы и береги силы.');
        mode = 'done';
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches) vicConfetti(true);
        tutorialSession.complete();
        home.focus({ preventScroll: true });
    }

    function pickupLesson() {
        return pickups[step];
    }

    function pickupPipe() {
        return pickupTag && pipes.find(p => p.tutorialTag === pickupTag);
    }

    function pipePlan({ gap }) {
        const tag = { group, entered: false, counted: false };
        const pickup = pickupLesson();
        const warmup = step === 'music' || step === 'feather' ? 2 : 1;
        const ordinary = step === 'practice' || (pickup && !pickup.timer && issued < warmup);
        const plan = { gap: step === 'narrow' ? gap - 20 : ordinary ? gap : gap + 40, lane: [0.46, 0.53, 0.49, 0.55][issued % 4], tag };
        if (pickup && issued >= warmup && !pickupTag && !pickupCaught) {
            pickupTag = tag;
            plan.itemType = pickup.itemType;
        }
        issued++;
        return plan;
    }

    function skillsIntro() {
        speak('За опыт растёт уровень. Очки обучения и монеты трать во вкладке «Навыки». «Крепкая голова», «Морозостойкость» и «Крепкий желудок» сокращают эффекты. Пройди два обычных проёма без касаний.');
    }

    function nextPickupStage() {
        change(keys[keys.indexOf(step) + 1]);
        if (step === 'skills') skillsIntro();
    }

    function checkPickup(pickup, ahead) {
        if (pickupCaught) {
            if (pickup.timer() > 0) return;
            recoverAfter ??= passed + 3;
            if (passed >= recoverAfter) nextPickupStage();
            return;
        }
        const item = pickupPipe()?.tutorialItem;
        if (!item) return;
        if (item.collected) {
            if (pickup.timer) pickupCaught = true;
            else nextPickupStage();
        } else if (item.x + item.radius < owl.x - owl.radius) {
            pickupTag = null;
            pickupExplained = false;
            speak(pickup.retry);
        } else if (!pickupExplained && item.x <= ahead && item.x + item.radius < width) {
            pickupExplained = true;
            speak(pickup.intro);
        }
    }

    function countPasses() {
        const r = owl.radius;
        for (const p of pipes) {
            const tag = p.tutorialTag;
            if (tag?.group !== group || tag.counted) continue;
            if (p.x <= owl.x + r && p.x + p.width > owl.x - r) {
                tag.entered = true;
                if (owl.y - r < p.top || owl.y + r > height - p.bottom) p.tutorialTouched = true;
            }
            if (p.x + p.width >= owl.x - r) continue;
            tag.counted = true;
            passed++;
            if (tag.entered && !p.tutorialTouched) clean++;
            if (step === 'gate' || step === 'practice' || step === 'narrow') progress();
        }
    }

    // Движок уже обработал столкновения и подборы. Новую цель создаст следующая труба за правой границей.
    function afterFrame() {
        if (!gameActive || mode !== 'flying') return;
        const ahead = owl.x + Math.min(235, (width - owl.x) * 0.65);
        const pickup = pickupLesson();
        countPasses();
        if (step === 'gate' && passed >= 3 && clean >= 2) {
            change('music');
        } else if (pickup) {
            checkPickup(pickup, ahead);
        } else if (step === 'practice' && clean >= practicePasses) {
            change('narrow');
            speak('Теперь три проёма чуть уже. Пройди их без касаний.');
        } else if (step === 'narrow' && clean >= 3) {
            finishLesson();
        }
    }

    function resizeScene() {
        if (!previousSize) return;
        const dx = getOwlStartX() - owl.x, ky = height / previousSize.height;
        if (width !== previousSize.width || ky !== 1) {
            owl.x += dx; owl.y *= ky; owl.baseY *= ky;
            for (const pipe of pipes) { pipe.x += dx; pipe.top = (pipe.top + pipe.gap / 2) * ky - pipe.gap / 2; pipe.bottom = height - pipe.top - pipe.gap; }
            for (const item of items) {
                item.x += dx; item.y *= ky; item.baseY *= ky;
                if (item.centerX !== undefined) { item.centerX += dx; item.centerY *= ky; }
                for (const point of item.trail || []) { point.x += dx; point.y *= ky; }
            }
            for (const point of particles) { point.x += dx; point.y *= ky; }
            previousSize = { width, height };
        }
        if (mode !== 'flying') { const dt = dtMult; dtMult = 0; draw(); dtMult = dt; }
        place();
    }

    tutorialSession.lesson = {
        get paused() { return mode !== 'flying'; },
        get pipeSpacing() { return 540; },
        pipePlan,
        afterFrame,
        onPipeHit() {
            if (mode !== 'flying') return;
            if (!hitExplained) {
                speak('Задели трубу и потеряли сердце. Держись в проёме между трубами.');
                hitExplained = true;
                tutorialSession.markHitExplained();
            } else {
                speak('Минус сердце. Целься в середину проёма.');
            }
        },
        interceptTap() {
            if (mode !== 'flying') return true;
            if (waitingFirstTap) {
                launch.classList.add('hidden');
                if (step === 'flap') {
                    step = 'gate';
                    tutorialSession.checkpoint(step);
                    progress();
                }
            }
            return false;
        },
        freeze,
        pauseManually: tutorialSession.exit,
        dispose() {
            if (mode === 'done') vicConfetti(false);
            if (AudioFX.ctx && AudioFX.ctx.state !== 'closed') AudioFX.ctx.close().catch(() => {});
        }
    };
    next.addEventListener('click', advance);
    home.addEventListener('click', () => tutorialSession.exit());
    window.addEventListener('keydown', e => {
        if (e.key === 'Escape' && !e.repeat) {
            e.preventDefault();
            e.stopImmediatePropagation();
            tutorialSession.exit();
        } else if (e.repeat && (e.code === 'Space' || e.code === 'ArrowUp')) {
            e.preventDefault();
            e.stopImmediatePropagation();
        }
    }, true);
    canvas.tabIndex = -1;
    window.addEventListener('resize', () => requestAnimationFrame(resizeScene));
    const sound = tutorialSession.sound;
    AudioFX.setMusicVolume(sound.music); AudioFX.setSfxVolume(sound.sfx);
    AudioFX.setMuted(sound.muteMusic); Haptics.enabled = sound.vibration;
    window.__musicHold = false;
    container.classList.add('tutorial-flight');
    const collection = document.getElementById('bottomHud');
    collection.inert = true;
    collection.setAttribute('aria-hidden', 'true');
    startOrResumeFlight();
    document.getElementById('tapToStartMsg').classList.add('hidden');
    overlay.classList.remove('hidden');
    previousSize = { width, height };
    progress();
    document.fonts.ready.then(() => {
        draw();
        tutorialSession.ready();
        if (step === 'skills') skillsIntro();
        else if (step === 'flap' || step === 'gate') {
            const input = matchMedia('(pointer: coarse)').matches ? 'Касайся экрана' : 'Щёлкай по экрану или нажимай пробел';
            speak(`${input}, чтобы взмахивать. Пройди три широких проёма, хотя бы два — без касаний.`);
        } else if (step === 'practice') {
            speak('Пройди два обычных проёма без касаний.');
        } else if (step === 'narrow') {
            speak('Пройди три проёма чуть уже без касаний.');
        } else {
            speak('Продолжим с последнего этапа. Следи за предметом впереди.');
        }
    });
}
