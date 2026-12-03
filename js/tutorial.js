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
                    if (next <= PF_TUTORIAL_STEPS.indexOf(pfTutorialStep(profile))) return false;
                    profile.tutorialStep = step;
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
                if (flightFrame !== frame || completed || step !== 'solo') return;
                completed = true;
                editOwner(profile => {
                    delete profile.tutorialPending;
                    delete profile.tutorialStep;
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
    const home = document.getElementById('tutorialHome');
    const startBanner = document.getElementById('tapToStartMsg');
    const chapters = { flap: 'Взмах', gate: 'Между трубами', feather: 'Запас сил', music: 'Тема', solo: 'Самостоятельный полёт' };
    const keys = Object.keys(chapters);
    let step = keys.includes(tutorialSession.step) ? tutorialSession.step : 'flap';
    let target = null, introduced = false, retried = false, hitExplained = tutorialSession.hitExplained;
    let mode = 'start', exitTimer = 0, soloAt = 0, soloPassed = 0;
    let previousSize = null;

    function progress() {
        const done = step === 'done';
        const number = done ? keys.length : keys.indexOf(step) + 1;
        status.setAttribute('aria-valuenow', String(done ? keys.length : number - 1));
        status.setAttribute('aria-valuetext', done ? 'Обучение пройдено' : 'Шаг ' + number + ' из ' + keys.length + '. ' + chapters[step] + (step === 'solo' ? '. Трубы: ' + soloPassed + ' из 2' : ''));
        progressBar.firstElementChild.style.width = (done ? 100 : (number - 1) / keys.length * 100) + '%';
        overlay.dataset.step = step;
    }

    function place() {
        const area = overlay.getBoundingClientRect();
        const scale = area.width / width;
        if (!scale || !overlay.classList.contains('speaking')) return;
        const x = (owl.x + 5) * scale, y = owl.y * scale;
        const item = target?.tutorialItem;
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
        overlay.classList.remove('dismissing');
        overlay.classList.add('speaking');
        bubbleBody.querySelector('span').textContent = text;
        bubbleBody.classList.remove('h', 'v');
        place();
        void bubbleBody.offsetWidth;
        bubbleBody.classList.add('v');
    }

    function resumeFlight() {
        mode = 'flying';
        overlay.classList.remove('speaking', 'dismissing');
        lastTime = 0;
        canvas.focus({ preventScroll: true });
    }

    function advance() {
        if (mode === 'start') {
            tutorialSession.checkpoint(step);
            startBanner.classList.add('hidden');
            AudioFX.resume();
            if (step === 'flap') {
                speak(matchMedia('(pointer: coarse)').matches
                    ? 'Касайся экрана, чтобы взмахивать крыльями. Между касаниями я опускаюсь.'
                    : 'Щёлкай по экрану или нажимай пробел, чтобы взмахивать крыльями. Без взмахов я опускаюсь.');
            } else {
                resumeFlight();
            }
            return;
        }
        if (mode !== 'talk') return;
        mode = 'dismissing';
        overlay.classList.add('dismissing');
        bubbleBody.classList.replace('v', 'h');
        AudioFX.resume();
        exitTimer = setTimeout(() => {
            if (document.hidden) freeze();
            else resumeFlight();
        }, 460);
    }

    function freeze() {
        if (mode !== 'flying' && mode !== 'dismissing') return;
        clearTimeout(exitTimer);
        speak('Полёт на паузе. Продолжим отсюда.');
    }

    function change(nextStep) {
        step = nextStep;
        introduced = false;
        retried = false;
        target = null;
        if (step !== 'done') tutorialSession.checkpoint(step);
        progress();
    }

    function finishLesson() {
        change('done');
        speak('Обучение пройдено! В настоящем полёте собирай темы и береги силы.');
        mode = 'done';
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches) vicConfetti(true);
        tutorialSession.complete();
        home.focus({ preventScroll: true });
    }

    function miss(message) {
        target = null;
        if (!retried) { retried = true; speak(message); }
    }

    function itemFor(pipe) {
        if (target || step === 'solo' || step === 'done') return null;
        target = pipe;
        if (step === 'feather') return 'stamina';
        if (step === 'music') return 'music';
        return null;
    }

    // Called after the actual game has moved, collided, awarded its pickup and drawn
    // this frame. Only a new offscreen pipe can become a replacement target.
    function afterFrame() {
        if (!gameActive || mode !== 'flying') return;
        const r = owl.radius;
        for (const pipe of pipes) {
            if (pipe.x < owl.x + r && pipe.x + pipe.width > owl.x - r &&
                (owl.y - r < pipe.top || owl.y + r > height - pipe.bottom)) pipe.tutorialTouched = true;
        }
        const ahead = owl.x + Math.min(235, (width - owl.x) * 0.65);
        if ((step === 'flap' || step === 'gate') && !introduced && target && target.x <= ahead) {
            if (step === 'flap') {
                step = 'gate';
                tutorialSession.checkpoint(step);
                progress();
            }
            introduced = true;
            speak('Пролети в просвет между трубами. Взмахни, когда нужно подняться.');
            return;
        }
        if (step === 'gate' && target && target.x + target.width < owl.x - r) {
            if (target.tutorialTouched) miss('Попробуй следующий просвет. Учебные попытки не тратятся.');
            else change('feather');
            return;
        }
        if ((step === 'feather' || step === 'music') && target?.tutorialItem) {
            const item = target.tutorialItem, feather = step === 'feather';
            if (item.collected) {
                change(feather ? 'music' : 'solo');
                if (!feather) soloAt = frame + 100;
            } else if (item.x + item.radius < owl.x - r) {
                miss(feather ? 'Перо пролетело. Лови следующее — оно летит волной.' : 'Значок пролетел. Лови следующую ноту в просвете.');
            } else if (!introduced && item.x <= ahead && item.x + item.radius < width) {
                introduced = true;
                speak(feather ? 'Взмахи тратят силы. Поймай летящее перо — оно вернёт до 50% сил.' : 'Поймай ноту. В обычном полёте такие значки попадают в коллекцию тем.');
            }
            return;
        }
        if (step === 'solo') {
            if (!introduced) {
                if (frame < soloAt) return;
                introduced = true;
                for (const p of pipes) if (p.x < owl.x + r) p.tutorialCounted = true;
                speak('Теперь пройди ещё две трубы самостоятельно. Дальше полёт будет усложняться.');
                return;
            }
            for (const p of pipes) {
                if (p.tutorialCounted || p.x + p.width >= owl.x - r) continue;
                p.tutorialCounted = true;
                if (!p.tutorialTouched) { soloPassed++; progress(); }
                if (soloPassed === 2) {
                    finishLesson();
                    return;
                }
            }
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
        itemFor,
        afterFrame,
        onPipeHit() {
            if (hitExplained || mode !== 'flying') return;
            speak('Задели трубу и потеряли сердце. В настоящем полёте береги сердца и держись в проёме.');
            hitExplained = true;
            tutorialSession.markHitExplained();
        },
        interceptTap() {
            if (mode === 'flying') return false;
            advance();
            return true;
        },
        freeze,
        pauseManually: tutorialSession.exit,
        dispose() {
            clearTimeout(exitTimer);
            if (mode === 'done') vicConfetti(false);
            if (AudioFX.ctx && AudioFX.ctx.state !== 'closed') AudioFX.ctx.close().catch(() => {});
        }
    };
    home.addEventListener('click', () => tutorialSession.exit());
    window.addEventListener('keydown', e => {
        if (e.key === 'Escape' && !e.repeat) {
            e.preventDefault();
            e.stopImmediatePropagation();
            tutorialSession.exit();
        } else if (e.repeat && (e.code === 'Space' || e.code === 'ArrowUp')) {
            e.preventDefault();
            e.stopImmediatePropagation();
        } else if (e.key === 'Enter' && !e.repeat && mode !== 'flying' && mode !== 'done' && !e.target.closest?.('button')) {
            e.preventDefault();
            advance();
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
    document.getElementById('tapToStartLabel').textContent = tutorialSession.resuming || step !== 'flap'
        ? 'Тапни, чтобы продолжить обучение' : 'Тапни, чтобы начать обучение';
    overlay.classList.remove('hidden');
    previousSize = { width, height };
    progress();
    document.fonts.ready.then(() => {
        draw();
        tutorialSession.ready();
        canvas.focus({ preventScroll: true });
    });
}
