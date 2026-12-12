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

    function closeLesson(toFlight = false) {
        if (!flightFrame) return;
        const old = flightFrame;
        flightFrame = null;
        clearTimeout(loadTimer);
        old.buboTutorial.lesson?.dispose();
        old.remove();
        container.inert = false;
        rulesPanel.inert = false;
        setLoading(opener, false);
        if (!toFlight && old.classList.contains('ready')) AudioFX.setMode('menu', { fade: true });
        if (window.__owlSayNext?.id === 'tutorial-complete') window.logoAnimPlay?.('normal');
        if (!document.hidden) AudioFX.onVisible();
        const homeAction = document.documentElement.classList.contains('needs-tutorial') ? 'menuTutorialBtn' : 'startBtn';
        (opener.offsetParent ? opener : document.getElementById(homeAction)).focus({ preventScroll: true });
    }

    function openLesson(e) {
        if (flightFrame) return;
        AudioFX.resume();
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
        let exhaustionExplained = owner?.tutorialExhaustionExplained === true;
        let completed = false;
        function currentOwner() {
            if (!owner || BuboStorage.activeVkId !== ownerVkId) return null;
            const profile = pfGet();
            if (!profile) return null;
            const sameProfile = owner.created == null
                ? profile.created == null && profile.nick === owner.nick
                : profile.created === owner.created;
            return sameProfile ? profile : null;
        }
        function editOwner(edit) {
            if (flightFrame !== frame) return false;
            const profile = currentOwner();
            if (!profile || !!profile.tutorialPending !== initial || !edit(profile)) return false;
            pfSet(profile);
            return true;
        }
        function flightButton() {
            const profile = currentOwner();
            if (!completed || !profile || profile.tutorialPending || !(attempts > 0) ||
                document.documentElement.classList.contains('needs-tutorial')) return null;
            const button = document.getElementById('startBtn');
            return button && !button.disabled ? button : null;
        }
        const preferences = [[GFX_KEY, gfxQuality], [HUD_SWAP_KEY, hudSwapGet() ? '1' : '0'], [TIMER_SIDE_KEY, timerSideGet() ? '1' : '0']];
        frame.buboTutorial = {
            preferences,
            sound: { sfx: AudioFX.sfxVolume, vibration: Haptics.enabled },
            resuming: savedStep !== null,
            get step() { return step; },
            get hitExplained() { return hitExplained; },
            get exhaustionExplained() { return exhaustionExplained; },
            get canStartFlight() { return flightFrame === frame && !!flightButton(); },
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
            markExhaustionExplained() {
                if (flightFrame !== frame || completed || exhaustionExplained) return;
                exhaustionExplained = true;
                editOwner(profile => {
                    if (profile.tutorialExhaustionExplained === true) return false;
                    profile.tutorialExhaustionExplained = true;
                    return true;
                });
            },
            ready() {
                if (flightFrame !== frame) return;
                clearTimeout(loadTimer);
                frame.classList.add('ready');
                rulesPanel.classList.add('hidden');
                window.logoAnimStop?.();
                if (!document.hidden) AudioFX.onVisible();
                AudioFX.setMode('tutorial', { fade: true });
                frame.contentWindow.focus();
            },
            resumeMusic() {
                if (flightFrame === frame && !document.hidden) AudioFX.resume();
            },
            rewardText: '',
            complete() {
                if (flightFrame !== frame || completed || step !== 'narrow') return;
                completed = true;
                if (editOwner(profile => {
                    delete profile.tutorialPending;
                    delete profile.tutorialStep;
                    delete profile.tutorialStepVersion;
                    delete profile.tutorialHitExplained;
                    delete profile.tutorialExhaustionExplained;
                    return true;
                })) {
                    if (initial) {
                        coinsAdd(PF_XP.tutorialCoins);
                        pfXpAdd(PF_XP.tutorial);
                        this.rewardText = `+${PF_XP.tutorial} опыта и +${PF_XP.tutorialCoins} монет`;
                    }
                    window.__owlSayNext = { id: 'tutorial-complete', text: 'Теперь можно лететь! Собирай темы и копи опыт.' };
                }
            },
            playFinishSound() {
                if (flightFrame === frame && completed) AudioFX.playTutorialFinish();
            },
            startFlight() {
                if (flightFrame !== frame || !flightButton()) return;
                closeLesson(true);
                const button = flightButton();
                if (container.inert || !button) {
                    AudioFX.setMode('menu', { fade: true });
                    return;
                }
                button.click();
                if (document.getElementById('startScreen')?.classList.contains('hidden')) {
                    canvas.tabIndex = -1;
                    canvas.focus({ preventScroll: true });
                }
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
        get musicActive() { return flightFrame?.classList.contains('ready') === true; },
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
    const startFlight = document.getElementById('tutorialStartFlight');
    const bubbleText = bubbleBody.querySelector('span');
    const chapters = {
        flap: 'Взмах', gate: 'Широкие проёмы', heart: 'Сердце', music: 'Музыка', drink: 'Коктейль', drunk: 'Опьянение',
        food: 'Еда', overeat: 'Переедание', icecream: 'Мороженое', freeze: 'Замерзание', feather: 'Перо сил',
        exhaust: 'Истощение', skills: 'Навыки', practice: 'Обычные проёмы', narrow: 'Узкие проёмы'
    };
    const keys = Object.keys(chapters);
    const pickups = {
        heart: { itemType: 'heart', retry: 'Сердце пролетело мимо. Поймай следующее.' },
        music: { itemType: 'music', intro: 'Нота — значок «Музыки». Собери все значки города, чтобы открыть шесть тем и крутить рулетку.', retry: 'Нота пролетела мимо. Поймай следующую.' },
        drink: { itemType: 'drink', intro: 'Коктейли пополняют силы.\nПоймай первый.', retry: 'Коктейль пролетел мимо. Поймай следующий.' },
        drunk: { itemType: 'drink', effect: 'Ух, меня качает! После нескольких коктейлей я пьянею, и управлять полётом труднее.', retry: 'Коктейль пролетел мимо. Поймай следующий.', timer: () => drunkTime },
        food: { itemType: 'burger', intro: 'Еда добавляет полсердца.\nПоймай бургер.', retry: 'Бургер пролетел мимо. Поймай следующий.' },
        overeat: { itemType: 'hotdog', effect: 'Хот-дог возвращает полсердца. При переедании я тяжелее, быстрее падаю и трачу больше сил.', retry: 'Хот-дог пролетел мимо. Поймай следующий.', timer: () => overeatTime },
        icecream: { itemType: 'icecream', retry: 'Мороженое пролетело мимо. Поймай следующее.' },
        freeze: { itemType: 'icecream', effect: `Бр-р, крылья замёрзли! Мороженое вернуло силы, но теперь взмахи слабее. ${matchMedia('(pointer: coarse)').matches ? 'Тапай чаще.' : 'Нажимай чаще.'}`, retry: 'Мороженое пролетело мимо. Поймай следующее.', timer: () => freezeTime },
        feather: { itemType: 'stamina', intro: 'Поймай перо.\nОно возвращает до\u00a050% сил.', retry: 'Перо пролетело мимо. Поймай следующее.' }
    };
    const finishPickup = { itemType: 'tutorialFinish' };
    const gapOffsets = { drink: 32, drunk: 32, food: 22, overeat: 22, icecream: 12, freeze: 12, feather: 0, exhaust: 32, skills: 0, practice: 0 };
    const practicePasses = 2;
    const lateDialogueGap = 156;
    const narrowIntro = 'Проёмы будут сужаться. Пройди три без касаний, затем финиш.';
    let step = keys.includes(tutorialSession.step) ? tutorialSession.step : 'flap';
    let mode = 'talk', started = false, hitExplained = tutorialSession.hitExplained;
    let exhaustionExplained = tutorialSession.exhaustionExplained, exhaustionDemo = false;
    if (step === 'exhaust' && exhaustionExplained) step = 'skills';
    let group = 0, issued = 0, clean = 0, pickupTag = null, pickupCaught = false, pickupExplained = false;
    let totalIssued = 0, lastSupportIssued = 0, loss = null, currentNotice = null;
    let dialogueAfter = 0, narrowIntroPending = false, finishReady = false, finishAt = null;
    let practiceFeatherPlanned = false, heartsRestoredPending = false, heartsRestoredExplained = false;
    let previousSize = null, previousPercent = null;

    function progress() {
        const done = step === 'done';
        const number = done ? keys.length : keys.indexOf(step) + 1;
        status.setAttribute('aria-valuenow', String(done ? keys.length : number - 1));
        let detail = '';
        if (step === 'gate') detail = `. Чистых ${Math.min(clean, 2)} из 2`;
        if (step === 'skills' || step === 'practice') detail = `. Чистых ${Math.min(clean, practicePasses)} из ${practicePasses}`;
        if (step === 'narrow') detail = finishReady ? '. Пересеки финиш' : `. Чистых ${clean} из 3`;
        status.setAttribute('aria-valuetext', done ? 'Обучение пройдено' : `Шаг ${number} из ${keys.length}. ${chapters[step]}${detail}`);
        const percent = done ? 100 : (number - 1) / keys.length * 100;
        if (percent !== previousPercent) {
            const fraction = percent / 100;
            status.style.setProperty('--tutorial-progress', String(fraction));
            status.style.setProperty('--tutorial-glow-strength', String(Math.pow(fraction, 0.85)));
            if (previousPercent !== null && percent > previousPercent) {
                progressBar.classList.remove('progressing');
                void progressBar.offsetWidth;
                progressBar.classList.add('progressing');
            }
            previousPercent = percent;
        }
        overlay.dataset.step = step;
    }

    function place() {
        const area = overlay.getBoundingClientRect();
        const scale = area.width / width;
        if (!scale || !overlay.classList.contains('speaking')) return;
        const x = (owl.x + 5) * scale, y = owl.y * scale;
        const item = pickupPipe()?.tutorialItem;
        const head = y - 25 * scale;
        const hudBottom = document.getElementById('topHud').getBoundingClientRect().bottom - area.top;
        const footerTop = controls.getBoundingClientRect().top - area.top;
        function fit(rightEdge) {
            bubbleBody.style.maxWidth = Math.min(step === 'skills' ? 254 : 230, rightEdge - 16) + 'px';
            const w = bubbleBody.offsetWidth, h = bubbleBody.offsetHeight;
            const left = Math.max(8, Math.min(rightEdge - w - 8, x - Math.min(25, w / 4)));
            const below = head - h - 17 < hudBottom;
            const bottom = Math.min(below ? y + 25 * scale + 15 + h : head - 15, footerTop - 12);
            return { w, left, below, bottom, top: bottom - h };
        }
        let placement = fit(area.width);
        if (item && !item.collected && item.x > owl.x + owl.radius * 2) {
            const halo = (item.radius + 9) * scale, itemY = item.y * scale, itemLeft = item.x * scale - halo;
            if (itemLeft >= 128 && itemLeft < area.width && placement.left + placement.w + 8 > itemLeft &&
                placement.top < itemY + halo && placement.bottom > itemY - halo) {
                placement = fit(itemLeft);
            }
        }
        const { w, left, below, bottom } = placement;
        bubble.classList.toggle('below', below);
        bubble.style.left = left + 'px';
        bubble.style.top = bottom + 'px';
        bubbleBody.style.setProperty('--tx', Math.max(12, Math.min(w - 12, x - left)) + 'px');
    }

    function speak(text, acknowledge) {
        const speech = currentNotice ? bubbleText.textContent + ' ' + text : text;
        const formatted = speech.replace(/(^|[^\p{L}\p{N}_])((?:(?:а|и|в|во|к|ко|с|со|у|о|об|от|до|за|по|из|на|для|без|над|под|при|про)(?: +|\u00a0))+)(?=[«„“"\p{L}\p{N}])/giu,
            (_, delimiter, words) => delimiter + words.replace(/ +/g, '\u00a0'));
        if (currentNotice) {
            bubbleText.textContent = formatted;
            if (acknowledge) currentNotice.acknowledge = acknowledge;
            place();
            return;
        }
        currentNotice = { acknowledge };
        mode = 'talk';
        launch.classList.add('hidden');
        overlay.classList.add('speaking');
        bubbleText.textContent = formatted;
        bubbleBody.classList.remove('h', 'v');
        place();
        void bubbleBody.offsetWidth;
        bubbleBody.classList.add('v');
        if (!matchMedia('(pointer: coarse)').matches) next.focus({ preventScroll: true });
    }

    function awaitFlight() {
        mode = 'ready';
        overlay.classList.remove('speaking');
        launch.textContent = waitingFirstTap ? 'Тапни, чтобы взлететь' : 'Тапни, чтобы лететь';
        launch.classList.remove('hidden');
        canvas.focus({ preventScroll: true });
    }

    function advance() {
        if (mode !== 'talk' || document.hidden) return;
        if (!started) {
            started = true;
            tutorialSession.checkpoint(step);
        }
        const acknowledge = currentNotice?.acknowledge;
        currentNotice = null;
        acknowledge?.();
        if (currentNotice) return;
        AudioFX.resume();
        tutorialSession.resumeMusic();
        awaitFlight();
    }

    function freeze() {
        if (mode !== 'flying') return;
        speak('Полёт на паузе. Продолжим отсюда.');
    }

    function resetGroup() {
        group++;
        issued = clean = 0;
        pickupTag = null;
        pickupCaught = pickupExplained = false;
        progress();
    }

    function change(nextStep) {
        step = nextStep;
        resetGroup();
        if (step !== 'done') tutorialSession.checkpoint(step);
    }

    function finishLesson() {
        startFlight.hidden = !tutorialSession.canStartFlight;
        change('done');
        speak(tutorialSession.rewardText ? 'Обучение пройдено!\n' + tutorialSession.rewardText : 'Обучение пройдено! Отличный полёт. Дальше собирай темы и береги силы.');
        mode = 'done';
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches) vicConfetti(true);
        tutorialSession.playFinishSound();
        if (!matchMedia('(pointer: coarse)').matches) (startFlight.hidden ? home : startFlight).focus({ preventScroll: true });
    }

    function pickupLesson() {
        return finishReady ? finishPickup : pickups[step];
    }

    function pickupPipe() {
        return pickupTag && pipes.find(p => p.tutorialTag === pickupTag);
    }

    function pipePlan({ gap }) {
        const tag = { group, entered: false, counted: false };
        const pickup = pickupLesson();
        const spacer = (step === 'music' || step === 'drink') && issued === 0 &&
            !pipes.some(p => !p.tutorialItem && p.x > owl.x + 2 * owl.radius);
        const practice = step === 'skills' || step === 'practice';
        const opening = finishReady || spacer ? gap : step === 'narrow' ? gap - 10 * Math.min(issued, 2) : gap + (gapOffsets[step] ?? 40);
        const plan = { gap: opening, lane: [0.46, 0.53, 0.49, 0.55][issued % 4], tag };
        const readyForPickup = step !== 'feather' || stamina <= maxStamina * 0.8;
        if (pickup && !spacer && readyForPickup && !pickupTag && !pickupCaught && finishAt === null) {
            pickupTag = tag;
            plan.itemType = pickup.itemType;
            if (pickup.timer) plan.demo = true;
            if (step === 'feather') {
                plan.stationary = true;
                lastSupportIssued = totalIssued;
            }
        } else if (practice && issued >= 1 && !practiceFeatherPlanned) {
            practiceFeatherPlanned = true;
            tag.support = true;
            plan.itemType = 'stamina';
            plan.stationary = true;
            lastSupportIssued = totalIssued;
        } else if (!finishReady && (!practice || practiceFeatherPlanned) && keys.indexOf(step) > keys.indexOf('exhaust') &&
                   (stamina <= 35 || totalIssued - lastSupportIssued >= 3)) {
            const supportAhead = pipes.some(p => {
                const item = p.tutorialItem;
                return p.tutorialTag?.support && item && !item.collected && item.x + item.radius >= owl.x - owl.radius;
            });
            if (!supportAhead) {
                tag.support = true;
                plan.itemType = 'stamina';
                lastSupportIssued = totalIssued;
            }
        }
        issued++;
        totalIssued++;
        return plan;
    }

    function skillsIntro() {
        speak('Опыт повышает уровень. Во вкладке «Навыки» трать очки обучения и монеты. «Крепкая голова», «Морозостойкость» и «Крепкий желудок» сокращают эффекты.', () => {
            // Первый обычный проём уже прошли до реплики о навыках.
            step = 'practice';
            tutorialSession.checkpoint(step);
            progress();
        });
    }

    function enterSkills() {
        change('skills');
        dialogueAfter = Math.max(dialogueAfter, frame + lateDialogueGap);
    }

    function canShowExhaustion() {
        return lives > 1 && !pipes.some(p => p.x < owl.x + 225 && p.x + p.width > owl.x - owl.radius);
    }

    function exhaustionIntro() {
        speak('Учебный пример. Оставлю чуть сил и покажу, что будет, когда они закончатся.', () => {
            stamina = Math.min(stamina, maxStamina * 0.05);
            updateStaminaHUD();
            exhaustionDemo = true;
        });
    }

    function nextPickupStage() {
        if (step === 'feather' && exhaustionExplained) {
            enterSkills();
            return;
        }
        if (step === 'feather') dialogueAfter = Math.max(dialogueAfter, frame + lateDialogueGap);
        change(keys[keys.indexOf(step) + 1]);
        if (step === 'music') speak(`Сердце возвращает одну жизнь.\nНа старте ${startLives}, максимум ${maxLives}.`);
    }

    function checkPickup(pickup, ahead) {
        if (pickupCaught) {
            if (pickup.timer() <= 0) nextPickupStage();
            return;
        }
        const item = pickupPipe()?.tutorialItem;
        if (!item) return;
        if (item.collected) {
            if (pickup.timer) {
                pickupCaught = true;
                speak(pickup.effect);
            } else {
                nextPickupStage();
            }
        } else if (item.x + item.radius < owl.x - owl.radius) {
            pickupTag = null;
            const category = CATEGORIES[pickup.itemType];
            if (category) showEffectHint('Учебный полёт', pickup.retry, category.color, category.faClass, 1250);
        } else if (pickup.intro && !pickupExplained && item.x <= ahead && item.x + item.radius < width &&
                   (frame >= dialogueAfter || item.x <= owl.x + owl.radius + item.radius + 16)) {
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
            if (tag.entered && !p.tutorialTouched) clean++;
            if (step === 'gate' || step === 'skills' || step === 'practice' || step === 'narrow') progress();
        }
    }

    // Движок уже обработал столкновения и подборы. Новую цель создаст следующая труба за правой границей.
    function afterFrame() {
        if (!gameActive || mode !== 'flying') return;
        updateLesson();
        if (heartsRestoredPending) {
            heartsRestoredPending = false;
            heartsRestoredExplained = true;
            speak('В обычном полёте потеря последнего сердца стоит одной попытки.\nВ обучении я вернул сердца.');
        }
    }

    function updateLesson() {
        if (finishAt !== null) {
            if (frame >= finishAt) finishLesson();
            return;
        }
        const flag = finishReady ? pickupPipe()?.tutorialItem : null;
        if (flag && (flag.collected || flag.x + flag.radius <= owl.x - owl.radius)) {
            finishAt = frame + 48;
            tutorialSession.complete();
            return;
        }
        const ahead = owl.x + Math.min(235, (width - owl.x) * 0.65);
        const pickup = pickupLesson();
        countPasses();
        const staminaLoss = loss === 'stamina' || loss === 'stamina-refill';
        const shrinking = overeatTime === 0 && currentOvereatFactor > 0.04;
        if (loss && !(staminaLoss && shrinking)) {
            if (staminaLoss) {
                const text = loss === 'stamina'
                    ? 'Силы закончились. Я потерял часть здоровья, зато запас сил снова полный. Лови перья по пути.'
                    : 'Силы закончились. Обычно это стоит сердца. Здесь я оставлю тебе последнее и восстановлю запас сил.';
                if (!exhaustionExplained || step === 'exhaust') speak(text, step === 'exhaust' ? enterSkills : undefined);
                if (!exhaustionExplained) {
                    exhaustionExplained = true;
                    tutorialSession.markExhaustionExplained();
                }
            } else if (!hitExplained) {
                speak('У-у, задели трубу. При ударе теряешь здоровье. Лети в просвет.');
                hitExplained = true;
                tutorialSession.markHitExplained();
            }
            loss = null;
            if (mode !== 'flying') {
                if (pickup && pickupPipe()?.tutorialItem?.collected) checkPickup(pickup, ahead);
                return;
            }
        }
        if (step === 'gate' && clean >= 2) {
            change('heart');
        } else if (pickup) {
            checkPickup(pickup, ahead);
        } else if (step === 'exhaust' && !exhaustionDemo && frame >= dialogueAfter && canShowExhaustion()) {
            exhaustionIntro();
        } else if (step === 'skills' && clean >= 1 && frame >= dialogueAfter) {
            skillsIntro();
        } else if (step === 'practice' && clean >= practicePasses) {
            change('narrow');
            narrowIntroPending = true;
        } else if (step === 'narrow' && narrowIntroPending && frame >= dialogueAfter) {
            narrowIntroPending = false;
            speak(narrowIntro);
        } else if (step === 'narrow' && clean >= 3) {
            finishReady = true;
            resetGroup();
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
        get pipeSpacing() { return pickupLesson() && !pickupTag && !pickupCaught ? 310 : 360; },
        pipePlan,
        afterFrame,
        onPipeHit() {
            if (mode === 'flying') loss = 'pipe';
        },
        onStaminaDepleted(lifeLost) {
            if (mode === 'flying') loss = lifeLost ? 'stamina' : 'stamina-refill';
        },
        onHeartsRestored() {
            if (!heartsRestoredExplained) heartsRestoredPending = true;
        },
        interceptTap() {
            if (mode === 'ready') {
                mode = 'flying';
                tutorialSession.resumeMusic();
                launch.classList.add('hidden');
                const gap = keys.indexOf(step) >= keys.indexOf('feather') ? lateDialogueGap : 84;
                dialogueAfter = Math.max(dialogueAfter, frame + gap);
                lastTime = 0;
                if (step === 'flap') {
                    step = 'gate';
                    tutorialSession.checkpoint(step);
                    progress();
                }
            }
            return mode !== 'flying';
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
    startFlight.addEventListener('click', () => {
        if (mode !== 'done') return;
        if (tutorialSession.canStartFlight) tutorialSession.startFlight();
        else {
            startFlight.hidden = true;
            home.focus({ preventScroll: true });
        }
    });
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
    AudioFX.setSfxVolume(sound.sfx);
    Haptics.enabled = sound.vibration;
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
        if (step === 'skills' || step === 'music' || step === 'drink') awaitFlight();
        else if (step === 'exhaust' && canShowExhaustion()) exhaustionIntro();
        else if (step === 'flap' || step === 'gate') {
            const input = matchMedia('(pointer: coarse)').matches ? 'Касайся экрана' : 'Щёлкай по экрану или нажимай пробел';
            speak(`${input}, чтобы лететь. Следи за силами и пройди два широких проёма без касаний.`);
        } else if (step === 'practice') {
            speak('Пройди два обычных проёма без касаний.');
        } else if (step === 'narrow') {
            speak(narrowIntro);
        } else {
            speak('Продолжим с последнего этапа. Следи за предметом впереди.');
        }
    });
}
