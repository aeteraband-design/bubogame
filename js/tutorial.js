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
        opener = e?.currentTarget || document.getElementById('menuTutorialBtn');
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
        function canChooseMap() {
            const profile = currentOwner();
            return completed && profile && !profile.tutorialPending && !gameActive &&
                !BuboStorage.stopped && !route.pending && !route.draw;
        }
        const preferences = [[GFX_KEY, gfxQuality], [HUD_SWAP_KEY, hudSwapGet() ? '1' : '0'], [TIMER_SIDE_KEY, timerSideGet() ? '1' : '0']];
        frame.buboTutorial = {
            goal: FLIGHT_GOAL,
            preferences,
            questionColor: CATEGORIES.question.color,
            portions: {
                drink: DRUNK_TRIGGER + skTrig('drunk'),
                food: OVEREAT_TRIGGER + skTrig('food'),
                ice: FREEZE_TRIGGER + skTrig('cold')
            },
            sound: { sfx: AudioFX.sfxVolume, vibration: Haptics.enabled },
            resuming: savedStep !== null,
            get step() { return step; },
            get hitExplained() { return hitExplained; },
            get exhaustionExplained() { return exhaustionExplained; },
            get canStartFlight() { return flightFrame === frame && !!canChooseMap(); },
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
            playQuestionSound(kind) {
                if (flightFrame === frame && !completed) SkyArt.sound(kind);
            },
            reward: null,
            complete() {
                if (flightFrame !== frame || completed || step !== 'blitz' || BuboStorage.stopped) return false;
                let reward = null;
                try {
                    const ok = BuboStorage.transaction(() => {
                        if (!editOwner(profile => {
                            delete profile.tutorialPending;
                            delete profile.tutorialSkipped;
                            delete profile.tutorialStep;
                            delete profile.tutorialStepVersion;
                            delete profile.tutorialHitExplained;
                            delete profile.tutorialExhaustionExplained;
                            return true;
                        })) return false;
                        if (initial) {
                            // Опыт урока может перевести на 4-й уровень. Сохраняем
                            // только уже заработанную сегодня цену на попытку.
                            if(attemptDiscount()?.earned)pfTodayXp().lessonDeal=true;
                            coinsAdd(PF_XP.tutorialCoins);
                            pfXpAdd(PF_XP.tutorial);
                            reward = { xp: PF_XP.tutorial, coins: PF_XP.tutorialCoins, key: MapKeys.summary().first };
                            if (!StorageManager.saveLocal()) throw Error('Не удалось сохранить урок');
                        }
                        return true;
                    });
                    if (!ok) return false;
                } catch (e) {
                    if (!BuboStorage.stopped) throw e;
                    return false;
                }
                this.reward = reward;
                completed = true;
                updateMenuVisibility();
                window.__owlSayNext = { id: 'tutorial-complete', text: reward?.key ?
                    'Ключ у тебя! Открой любую карту и выбери тему.' : 'Теперь можно лететь! Выбери карту и тему.' };
                return true;
            },
            playFinishSound() {
                if (flightFrame === frame && completed) AudioFX.playTutorialFinish();
            },
            startFlight() {
                if (flightFrame !== frame || !canChooseMap()) return;
                closeLesson();
                openCities();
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
    document.getElementById('resumeLesson').addEventListener('click', openLesson);
    document.getElementById('dismissLesson').addEventListener('click', e => {
        e.stopPropagation();
        const p = pfGet();
        if (!p || flightFrame || container.inert) return;
        pfSet({...p, lessonReminderHidden:true});
        document.getElementById('startBtn').focus({preventScroll:true});
    });
    document.getElementById('rulesTutorialBtn').addEventListener('click', openLesson);
    document.getElementById('skipLesson').addEventListener('click', e => {
        e.stopPropagation();
        const p = pfGet();
        if (!p?.tutorialPending || flightFrame || container.inert) return;
        // Первую карту выбирает сам игрок. Просмотр не занимает попытку.
        pfSet({...p, tutorialSkipped:true});
        updateMenuVisibility();
        if(MapKeys.summary().first)openCities();
        else showFlightGoals('menu');
    });
    window.BuboTutorial = {
        resumeSkipped() {
            if (pfGet()?.tutorialPending && !gameActive) openLesson();
        },
        get musicActive() { return flightFrame?.classList.contains('ready') === true; },
        back() {
            if (!flightFrame) return false;
            closeLesson();
            return true;
        }
    };
})();

function startLesson() {
    document.documentElement.dataset.flightMap='0';
    CATEGORIES.question.color = tutorialSession.questionColor;
    const overlay = document.getElementById('tutorialOverlay');
    const controls = document.getElementById('tutorialControls');
    const bubble = overlay.querySelector('.lg-say'), bubbleBody = bubble.firstElementChild;
    const status = document.getElementById('tutorialProgress');
    const cue = document.getElementById('lessonCue');
    const rewardRow = document.getElementById('lessonReward');
    let cueTimer;
    const progressBar = document.getElementById('tutorialBar');
    const launch = document.getElementById('tutorialLaunch');
    const prompt = document.getElementById('tapToStartMsg');
    const home = document.getElementById('tutorialHome');
    const startFlight = document.getElementById('tutorialStartFlight');
    const bubbleText = bubbleBody.querySelector('span');
    const chapters = {
        flap: 'Взмах', gate: 'Широкие проёмы', heart: 'Сердце', music: 'Значок темы', drink: 'Коктейль', drunk: 'Опьянение',
        food: 'Еда', overeat: 'Переедание', icecream: 'Мороженое', freeze: 'Замерзание', feather: 'Перо сил',
        exhaust: 'Истощение', skills: 'Навыки', practice: 'Обычные проёмы', narrow: 'Узкие проёмы', blitz: 'Блиц'
    };
    const keys = Object.keys(chapters);
    const units = [
        ['Управление','hand-pointer',['flap','gate']],
        ['Жизни и значки','heart',['heart','music']],
        ['Опьянение','face-dizzy',['drink','drunk']],
        ['Переедание','burger',['food','overeat']],
        ['Замерзание','snowflake',['icecream','freeze']],
        ['Запас сил','feather-pointed',['feather','exhaust']],
        ['Навыки','graduation-cap',['skills','practice']],
        ['Финиш','flag-checkered',['narrow','blitz']]
    ];
    const chapter = document.getElementById('lessonChapter');
    const portions = tutorialSession.portions;
    const pickups = {
        heart: { itemType:'heart', intro:'Лови сердце! Оно вернёт жизнь. Удар о трубу отнимает одну.', retry:'Лови следующее сердце!' },
        // Сохраняем ключ шага для продолжения начатого урока.
        music: { itemType:'question', intro:'Лови шапочку! Значки темы открывают путь в небо.', retry:'Лови следующую шапочку!' },
        drink: { itemType:'drink', intro:'Коктейль пополняет силы. Поймай его и следи за зелёным пером вверху.', retry:'Лови следующий коктейль!' },
        drunk: { itemType:'drink', intro:`Обычно меня качает с ${portions.drink}‑го напитка. В уроке начнёт уже сейчас. Держись в центре!`, retry:'Лови следующий коктейль!', timer:()=>drunkTime },
        food: { itemType:'burger', intro:'Бургер вернёт до 0,5 жизни!', retry:'Лови следующий бургер!' },
        overeat: { itemType:'hotdog', intro:`Переедание с ${portions.food}‑й порции. В уроке — с этого хот-дога. Стану тяжелее и быстрее устану.`, retry:'Лови следующий хот-дог!', timer:()=>overeatTime },
        icecream: { itemType:'icecream', intro:'Мороженое пополняет силы. Лови, пока не растаяло!', retry:'Лови следующее мороженое!' },
        freeze: { itemType:'icecream', intro:`С ${portions.ice}‑й порции крылья замёрзнут. В уроке хватит этой. Нажимай чаще!`, retry:'Лови следующее мороженое!', timer:()=>freezeTime },
        feather: { itemType:'stamina', intro:'Лови перо! Оно вернёт до 40% сил.', retry:'Лови следующее перо!' }
    };
    const gapOffsets = { drink: 32, drunk: 32, food: 22, overeat: 22, icecream: 12, freeze: 12, feather: 0, exhaust: 32, skills: 0, practice: 0 };
    const practicePasses = 2;
    const lateDialogueGap = 156;
    const narrowIntro = 'К финишу проходы сужаются. Пролети три подряд без касаний. Поток из трубы поднимет нас в небо!';
    let step = keys.includes(tutorialSession.step) ? tutorialSession.step : 'flap';
    let mode = 'talk', started = false, hitExplained = tutorialSession.hitExplained;
    let exhaustionExplained = tutorialSession.exhaustionExplained, exhaustionDemo = false;
    if (step === 'exhaust' && exhaustionExplained) step = 'skills';
    let group = 0, issued = 0, clean = 0, pickupTag = null, pickupCaught = false, pickupExplained = false;
    let totalIssued = 0, lastSupportIssued = 0, loss = null, currentNotice = null;
    let dialogueAfter = 0, narrowIntroPending = false;
    let practiceFeatherPlanned = false, heartsRestoredPending = false, heartsRestoredExplained = false;
    let braking = null, ramp = 1;
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const ease = t => t*t*(3-2*t);
    let previousSize = null;

    // Одна строка над игровым полем для всех пропусков. Финиш остаётся до выбора игрока.
    function hideCue() {
        clearTimeout(cueTimer);
        cue.classList.remove('visible');
    }

    function showCue(text, icon, color, final = false) {
        clearTimeout(cueTimer);
        cue.style.setProperty('--accent', color);
        cue.querySelector('i').className = 'fa-solid ' + icon;
        cue.querySelector('strong').textContent = text;
        const reward = final && tutorialSession.reward;
        rewardRow.hidden = !reward;
        if (reward) {
            const [xp, coins, key] = rewardRow.querySelectorAll('b');
            xp.parentElement.hidden = !reward.xp;
            coins.parentElement.hidden = !reward.coins;
            key.parentElement.hidden = !reward.key;
            xp.textContent = '+' + reward.xp + ' опыта';
            coins.textContent = '+' + reward.coins + ' монет';
        }
        cue.classList.add('visible');
        if (!final) cueTimer = setTimeout(hideCue, 1800);
    }

    function progress() {
        const done = step === 'done';
        const unit = done ? units.length-1 : units.findIndex(u=>u[2].includes(step));
        const [title, icon, steps] = units[unit];
        const fraction = done ? 1 : (unit + steps.indexOf(step) / steps.length) / units.length;
        // Последняя наземная серия уже идёт при полной луне.
        tutorialSession.lunarPhase=.06+.94*Math.min(1,fraction*units.length/(units.length-1));
        progressBar.style.transform = 'scaleX(' + fraction + ')';
        status.setAttribute('aria-valuenow', String(Math.round(fraction * 100)));
        let detail = '';
        if (step === 'gate') detail = `. Чистых ${Math.min(clean, 2)} из 2`;
        if (step === 'skills' || step === 'practice') detail = `. Чистых ${Math.min(clean, practicePasses)} из ${practicePasses}`;
        if (step === 'narrow') detail = `. Чистых подряд ${clean} из 3`;
        status.setAttribute('aria-valuetext', done ? 'Обучение пройдено' : `Этап ${unit + 1} из ${units.length}. ${chapters[step]}${detail}`);
        chapter.firstElementChild.className='fa-solid fa-'+(done?'circle-check':icon);
        chapter.querySelector('strong').textContent=step==='narrow' ? 'Пройдено подряд '+clean+' из 3' : title;
        chapter.querySelector('span').textContent=(unit+1)+' / '+units.length;
        chapter.style.setProperty('--tone',['#FFB36B','#FF839E','#54E6D1','#FFB36B','#82E6FF','#71ECB4','#D5ACFF','#FFD36A'][unit]);
        overlay.dataset.step = step;
        if(step!=='music')container.classList.remove('lesson-ring');
    }

    function place() {
        const area = overlay.getBoundingClientRect();
        const scale = area.width / width;
        if (!scale || !overlay.classList.contains('speaking')) return;
        const x = (owl.x + 5) * scale, y = owl.y * scale;
        const item = pickupPipe()?.tutorialItem;
        const head = y - 25 * scale;
        const hudBottom = document.getElementById('topHud').getBoundingClientRect().bottom - area.top;
        const footerTop = (container.classList.contains('lesson-ring')?collection:controls).getBoundingClientRect().top - area.top;
        function fit(rightEdge) {
            fitFlightSpeech(bubbleBody, Math.min(step === 'skills' ? 254 : 230, rightEdge - 16));
            const w = bubbleBody.offsetWidth, h = bubbleBody.offsetHeight;
            const left = Math.max(8, Math.min(rightEdge - w - 8, x - Math.min(25, w / 4)));
            const below = head - h - 17 < hudBottom;
            const bottom = Math.min(below ? y + 25 * scale + 15 + h : head - 15, footerTop - 12);
            return { w, left, below, bottom, top: bottom - h };
        }
        let placement = fit(area.width);
        if (item && !item.collected && item.x > owl.x + owl.radius * 2) {
            const halo = (item.radius + 6) * scale, itemY = item.y * scale, itemLeft = item.x * scale - halo;
            if (itemLeft >= 128 && itemLeft < area.width && placement.left + placement.w + 8 > itemLeft &&
                placement.top < itemY + halo && placement.bottom > itemY - halo) {
                placement = fit(itemLeft);
            }
        }
        const { w, left, below, bottom } = placement;
        const half = prompt.querySelector('.glass-panel').getBoundingClientRect().height/2;
        let tap = (below ? bottom + 20 : y + 32*scale + 14) + half;
        if (item && !item.collected && Math.abs(tap-item.y*scale)<half+36*scale)
            tap = item.y*scale + 38*scale + half;
        if (tap + half > footerTop - 8) tap = (below ? head : placement.top) - 18 - half;
        prompt.style.setProperty('--hint-tap', 100 * tap / area.height + '%');
        bubble.classList.toggle('below', below);
        bubble.style.left = left + 'px';
        bubble.style.top = bottom + 'px';
        bubbleBody.style.setProperty('--tx', Math.max(12, Math.min(w - 12, x - left)) + 'px');
    }

    function speak(text, acknowledge) {
        if (mode === 'flying' && gameActive && step !== 'done' && !document.hidden && !reducedMotion.matches) {
            braking = {text, acknowledge, elapsed:0, speed:ease(ramp)};
            return;
        }
        showSpeech(text, acknowledge);
    }

    function showSpeech(text, acknowledge) {
        hideCue();
        const speech = currentNotice ? bubbleText.textContent + ' ' + text : text;
        const formatted = formatOwlSpeech(speech);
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
        prompt.classList.remove('hidden');
        prompt.classList.add('flight-held','hazard-hint','reading');
        prompt.style.setProperty('--city',CITIES[0].color);
        document.getElementById('tapToStartLabel').textContent = continueFlightText;
        place();
        startHintRing(prompt);
        void bubbleBody.offsetWidth;
        bubbleBody.classList.add('v');
        canvas.focus({ preventScroll: true });
    }

    function awaitFlight() {
        mode = 'ready';
        overlay.classList.remove('speaking');
        const tap = matchMedia('(pointer: coarse)').matches ? 'Тапни' : 'Нажми';
        launch.textContent = tap + (waitingFirstTap ? ', чтобы взлететь' : ', чтобы продолжить');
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
        overlay.classList.remove('speaking');
        prompt.classList.add('hidden');
        prompt.classList.remove('flight-held','hazard-hint','reading');
        prompt.querySelector('.hint-ring')?.remove();
        hazardUnlockAt=0;
        acknowledge?.();
        if (currentNotice || mode==='example') return;
        mode = 'ready';
    }

    function freeze() {
        if (mode !== 'flying') return;
        const note = braking;
        braking = null;
        showSpeech(note?.text || 'Полёт на паузе. Продолжим отсюда.', note?.acknowledge);
    }

    function resetGroup() {
        group++;
        issued = clean = 0;
        pickupTag = null;
        pickupCaught = pickupExplained = false;
        progress();
    }

    function change(nextStep) {
        hideCue();
        step = nextStep;
        resetGroup();
        if (step !== 'done') tutorialSession.checkpoint(step);
    }

    // Финиш появляется вместо вопроса только после Блица.
    function drawFinishFlag(time){
        ctx.save();
        ctx.rotate(reducedMotion.matches?0:.045*Math.sin(time*5));
        ctx.font='900 38px "Font Awesome 6 Free"';
        ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.fillStyle='#ffe28a';ctx.shadowColor='#46123e';ctx.shadowBlur=6;
        ctx.fillText('\uf11e',0,0);
        ctx.restore();
    }
    // Рамка и кольцо рисуются как в полёте.
    function showLessonRing(){
        container.classList.add('lesson-ring');
        const panel=document.getElementById('flightTopic');
        panel.style.setProperty('--topic',CATEGORIES.question.color);
        panel.style.setProperty('--stage',CITIES[0].color);
        document.getElementById('flightTopicIcon').className='fa-solid fa-graduation-cap';
        document.getElementById('flightTopicName').textContent='Учебный полёт';
        document.getElementById('flightCollected').textContent='0';
        document.getElementById('flightGoal').textContent=FLIGHT_GOAL;
        updateDifficultyHUD();
        FlightRing.paint(0,100-FlightRing.config.progress);
    }
    // Учебный подъём не создаёт полёт и не расходует вопросы профиля.
    let skyDemo=null;
    const practiceCards=[
        {lvl:'s',question:'Что вернёт целую жизнь?',
            options:{A:'Бургер',B:'Перо',C:'Сердце',D:'Коктейль'},correct:'C',
            why:'Сердце вернёт целую жизнь, а бургер — половину.'},
        {lvl:'s',question:'Что собирать на карте, чтобы взлететь над облаками?',
            options:{A:'Значки темы',B:'Перья',C:'Сердца',D:'Монеты'},correct:'A',
            why:'На карте собирай значки темы. В небе знаки вопроса открывают карточку с вопросом.'},
        {lvl:'s',question:'За что дают ключи от карт?',
            options:{A:'За перья',B:'За очки',C:'За сердца',D:'За монеты'},correct:'B',
            why:'Каждые '+pfFmt(MapKeys.price)+' очков полёта дают ключ. Его можно потратить на любую закрытую карту.'}
    ];
    function blitzIntro(){
        mode='example';
        hideCue();
        launch.classList.add('hidden');
        const k={phase:'gate',leg:3,t:0,clock:0,air:0,elapsed:0,distance:0,lastTap:-10,color:CATEGORIES.question.color,
            initX:owl.x/width,startX:owl.x/width,initY:owl.y/height,initV:owl.vy,
            initWing:owl.wing,initTilt:owl.rotation,rustled:reducedMotion.matches};
        skyDemo={k,last:performance.now(),index:0,right:0,marks:0,coins:0,x:.76,y:.49,
            panel:{phase:'fly',leg:3,opened:0,limit:practiceCards.length,lessonAnswers:[],color:k.color,pickedCoins:0,clock:0}};
    }
    // Три отрезка чистого игрового времени. Чтение и карточки время не расходуют.
    const segmentSeconds=15,signGoal=12;
    function skyControls(visible){
        container.classList.toggle('lesson-ring',visible);
        const timer=document.getElementById('skyClock');
        timer.hidden=!visible;
        if(!visible){SkyPanel.hide();return}
        timer.style.setProperty('--sky-accent','#ff785f');
        positionHudTimers(document.getElementById('topHud'),container.getBoundingClientRect());
        document.querySelector('#skyPanel .sky-earned span').textContent='В уроке';
    }
    function skyProgress(){
        const d=skyDemo,{index,marks}=d;
        const left=Math.max(0,Math.ceil((practiceCards.length-index)*segmentSeconds-d.k.elapsed));
        const title=index===practiceCards.length?'Лови флажок!':
            'Вопрос '+(index+1)+' из 3 · '+(marks===signGoal?'Бонусы':'Знаки '+marks+'/'+signGoal);
        const clock='0:'+String(left).padStart(2,'0');
        const timer=document.getElementById('skyClock');
        if(index<practiceCards.length){
            d.panel.clock=d.k.clock;d.panel.pickedCoins=d.coins;d.panel.opened=index;
            SkyPanel.update(d.panel,marks,signGoal,index+Number(marks===signGoal));
            if(timer.lastElementChild.textContent!==clock){
                timer.lastElementChild.textContent=clock;
                timer.classList.toggle('last',left<=10);
            }
        }
        if(d.label===title+clock+d.coins)return;
        d.label=title+clock+d.coins;
        chapter.querySelector('strong').textContent=title;
        chapter.querySelector('span').textContent=index===practiceCards.length?'8 / 8':clock;
        status.setAttribute('aria-valuetext',title+' · '+clock);
    }
    function skyRoad(d){
        d.road=[];
        for(let i=0;i<23;i++){
            const at=i===22?14.84:.95+i*.62;
            d.road.push({at,y:.46+.105*Math.sin(i*.65+d.index*2),i});
            if(i%5===2)d.road.push({at:at+.28,y:.46+.105*Math.sin(i*.65+d.index*2)+(i%2?.13:-.13),coin:true});
        }
    }
    function collectSky(d,dt){
        const {k}=d;
        for(const m of d.road){
            const until=m.at-k.elapsed;
            if(m.hit||until<-.32||until>2.8)continue;
            const x=owl.x+until*width*.53;
            if(x>width+36)continue;
            const left=23-m.i;
            // После промахов помогаем раньше. Последние нужные знаки следуют за совой.
            const must=!m.coin&&left<=signGoal-d.marks;
            const pull=must?ease(Math.min(1,Math.max(0,1-until/.72))):0;
            const y=m.y*height*(1-pull)+owl.y*pull;
            const bonus=m.coin||d.marks>=signGoal-1&&m.i!==22;
            if(Math.hypot(x-owl.x,y-owl.y)<(bonus?38:44)||must&&until<=0){
                m.hit=true;
                if(bonus){d.coins++;AudioFX.playCoin()}
                else{d.marks++;playQuestionSound(d.marks===signGoal?'unlock':'readyMark')}
                continue;
            }
            if(bonus)drawToken({type:'coin',coins:1,sky:true,x,y,baseY:y,radius:20,floatOffset:k.clock,scale:.8});
            else SkyArt.mark(ctx,k,m.i,x,y,1,d.marks===signGoal-1);
        }
        skyProgress();
        if(k.elapsed>=segmentSeconds-.45&&d.warnedIndex!==d.index){
            d.warnedIndex=d.index;
            Haptics.vibrate(14);
        }
        if(k.elapsed<segmentSeconds)return;
        mode='example';
        d.panel.phase='question';SkyPanel.stage(d.panel);
        FlightQuiz.example(practiceCards[d.index],d.index,practiceCards.length,d.right,(right,result)=>{
            d.panel.lessonAnswers.push(result);
            d.panel.phase='fly';
            d.right=right;d.index++;d.marks=0;
            d.x=1.08;d.y=.49;k.elapsed=0;d.last=performance.now();
            if(d.index===practiceCards.length)skyControls(false);
            owl.vy=0;mode='sky';skyRoad(d);skyProgress();canvas.focus({preventScroll:true});
        });
    }
    function skyFlap(){
        const energy=stamina;
        owl.flap();
        stamina=energy;
        updateStaminaHUD();
    }
    function skyStep(d,dt,b){
        const {k}=d;
        k.elapsed+=dt;k.distance+=dt*182;
        const speed=reducedMotion.matches?1:.18+.82*ease(Math.min(1,k.elapsed/.32));
        const frames=dt*60*speed;
        if(!d.index)owl.x=width*(.5-.24*ease(Math.min(1,k.elapsed/.65)));
        owl.vy=Math.min(6,owl.vy+owl.gravity*frames);
        owl.y+=owl.vy*frames;
        if(owl.y>b.floor){owl.y=b.floor;owl.vy=owl.jump}
        if(owl.y<b.top){owl.y=b.top;owl.vy=0}
        owl.rotation=owl.vy*.055;
        owl.wing=.5+.5*Math.sin(k.clock*14);
        if(d.index<practiceCards.length)return;
        d.x-=Math.min(175,width*.52)*dt*speed/width;
        const tug=ease(Math.min(1,Math.max(0,(.72-d.x)/.38)));
        d.y=.49+(owl.y/height-.49)*tug;
        if(Math.hypot(d.x*width-owl.x,d.y*height-owl.y)<24){
            d.finishX=owl.x/width;d.finishY=owl.y/height;d.end=k.clock;
            d.tilt=owl.rotation;
            mode='landing';
        }
    }
    function paintSky(now){
        if(!skyDemo)return false;
        const d=skyDemo,{k}=d;
        const dt=Math.max(0,Math.min(.06,(now-d.last)/1000));
        d.last=now;
        if(document.hidden||FlightQuiz.frozen)return true;
        k.clock+=dt;
        const stop=mode==='landing'?Math.min(1,(k.clock-d.end)/.5):mode==='done'?1:0;
        k.air+=dt*(1-ease(stop));
        if(mode==='landing')k.distance+=dt*182*(1-ease(stop));
        const b={gateY:height*.64,restY:height*.49,top:height*.19,floor:height*.74};
        const z=viewScale*renderScale*WORLD_K,old=dtMult;
        ctx.save();
        try{
            dtMult=k.phase==='gate'?dt*60:0;
            ctx.setTransform(z,0,0,z,0,0);
            if(k.phase==='gate'){
                const u=reducedMotion.matches?1:Math.min(1,k.clock/1.35);
                k.x=width*(1.15+(k.startX-1.15)*u);
                owl.y=height*(k.initY+(.5-k.initY)*ease(u));
                if(u===1){k.phase='up';k.initY=.5;k.initV=0;SkyArt.sound('up')}
            }
            if(k.phase==='up'){
                k.t=reducedMotion.matches?2.65:Math.min(2.65,k.t+dt);
                SkyFlight.lessonPose(k,b);
                if(k.t>=2.65){
                    k.phase='question';
                    skyControls(true);skyRoad(d);skyProgress();
                    showSpeech('Лови «?», чтобы заполнить кольцо внизу. Каждые 12 знаков откроют вопрос. В уроке их три!',()=>{
                        mode='example';k.phase='practice';skyFlap();
                    });
                }
            }
            if(k.phase==='practice'&&mode==='example'&&!FlightQuiz.frozen)mode='sky';
            if(mode==='sky')skyStep(d,dt,b);
            if(mode==='landing'||mode==='done'){
                const u=reducedMotion.matches?1:ease(stop);
                owl.x=width*(d.finishX+(.5-d.finishX)*u);
                owl.y=height*(d.finishY+(.51-d.finishY)*u);
                owl.rotation=d.tilt*(1-u);
                if(mode==='landing'&&u===1){
                    if(!tutorialSession.complete()){tutorialSession.exit();return true}
                    finishLesson();
                }
            }
            SkyArt.draw(ctx,k,b,()=>{},[]);
            if(mode==='landing'||mode==='done'){
                const fade=reducedMotion.matches?0:Math.max(0,1-(k.clock-d.end)/.18);
                if(fade){
                    ctx.globalAlpha=fade;
                    ctx.translate(width*d.x,height*d.y);
                    ctx.scale(fade,fade);
                    drawFinishFlag(k.clock);
                }
            }else if(mode==='sky'&&d.index<practiceCards.length){
                collectSky(d,dt);
            }else if(k.phase==='practice'||k.phase==='question'){
                ctx.translate(width*d.x,height*d.y);
                if(d.index===practiceCards.length)drawFinishFlag(k.clock);
                else SkyArt.questionMark(ctx,k.color,k.clock);
            }
        }finally{ctx.restore();dtMult=old}
        return true;
    }
    function finishLesson() {
        startFlight.hidden = !tutorialSession.canStartFlight;
        change('done');
        chapter.querySelector('strong').textContent='Финиш · Верно '+skyDemo.right+' из 3';
        showCue('Обучение пройдено!', 'fa-flag-checkered', '#FFD36A', true);
        mode = 'done';
        overlay.prepend(document.getElementById('vicConfetti'));
        vicConfetti(true);
        tutorialSession.playFinishSound();
        if (!matchMedia('(pointer: coarse)').matches) (startFlight.hidden ? home : startFlight).focus({ preventScroll: true });
    }

    function pickupLesson() {
        return pickups[step];
    }

    function pickupPipe() {
        return pickupTag && pipes.find(p => p.tutorialTag === pickupTag);
    }

    const narrowGap = (gap,index) => gap - [24,48,72][Math.min(2,index)];
    function pipePlan({ gap }) {
        const tag = { group, entered: false, counted: false };
        const pickup = pickupLesson();
        const spacer = (step === 'music' || step === 'drink') && issued === 0 &&
            !pipes.some(p => !p.tutorialItem && p.x > owl.x + 2 * owl.radius);
        const practice = step === 'skills' || step === 'practice';
        const opening = spacer ? gap : step === 'narrow' ? narrowGap(gap, issued) : gap + (gapOffsets[step] ?? 40);
        const plan = { gap: opening, lane: [0.46, 0.53, 0.49, 0.55][issued % 4], tag };
        const readyForPickup = step !== 'feather' || stamina <= maxStamina * 0.8;
        if (pickup && !spacer && readyForPickup && !pickupTag && !pickupCaught) {
            pickupTag = tag;
            plan.itemType = pickup.itemType;
            if (pickup.timer) plan.demo = true;
            if (step === 'feather') {
                plan.stationary = true;
                lastSupportIssued = totalIssued;
            }
        } else if (step === 'practice' && issued >= 2 && !practiceFeatherPlanned) {
            practiceFeatherPlanned = true;
            tag.support = true;
            plan.itemType = 'stamina';
            plan.stationary = true;
            lastSupportIssued = totalIssued;
        } else if ((!practice || practiceFeatherPlanned) && keys.indexOf(step) > keys.indexOf('exhaust') &&
                   (step !== 'narrow' || issued < 3) &&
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
        speak('В меню нажми на сову и открой «Навыки». Для улучшений нужны монеты и очки обучения. Очки дают за новые уровни.', () => {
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
        speak('Покажу, что будет, когда закончатся силы. Следи за пером!', () => {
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

    }

    // Если браузер не разрешил звук во фрейме, используем уже активное аудио игры.
    function playQuestionSound(kind) {
        if (document.hidden || AudioFX.isSfxMuted || !AudioFX.sfxVolume) return;
        if (AudioFX.ctx?.state === 'running' && AudioFX.sfxGain) SkyArt.sound(kind);
        else tutorialSession.playQuestionSound(kind);
    }

    function checkPickup(pickup, ahead) {
        if (pickupCaught) {
            if(step==='music'){
                FlightRing.paint(dtMult,100);
                const p=pickupPipe();
                if(frame>=dialogueAfter&&(!p||p.x+p.width<owl.x-owl.radius-4)){
                    FlightRing.paint(0,100);
                    nextPickupStage();
                }
                return;
            }
            if (pickup.timer() <= 0) nextPickupStage();
            return;
        }
        const item = pickupPipe()?.tutorialItem;
        if (!item) return;
        if (item.collected) {
            if(step==='music'){
                pickupCaught=true;
                dialogueAfter=frame+31;
                document.getElementById('flightCollected').textContent='1';
                collected.question=1;
                updateDifficultyHUD();
                FlightRing.paint(1,100);
            } else if (pickup.timer) {
                pickupCaught = true;
                // После подбора даём испытать эффект в полёте без второй паузы.
            } else {
                nextPickupStage();
            }
        } else if (item.x + item.radius < owl.x - owl.radius) {
            pickupTag = null;
            const category = CATEGORIES[pickup.itemType];
            if (category && pickup.retry) showCue(pickup.retry, category.faClass, category.color);
        } else if (pickup.intro && !pickupExplained && item.x <= ahead && item.x + item.radius < width &&
                   (frame >= dialogueAfter || item.x <= owl.x + owl.radius + item.radius + 90)) {
            pickupExplained = true;
            if(step==='music')showLessonRing();
            speak(pickup.intro);
        } else if (item.tutorialSign && pickupExplained && item.bubbleFrame==null &&
                   item.x + item.radius <= width && !document.hidden) {
            // Подсказка и торможение уже закончились. У повторной попытки свой знак.
            item.bubbleFrame = frame;
            playQuestionSound('readyMark');
        }
    }

    function countPasses() {
        const r = owl.radius;
        for (const p of pipes) {
            const tag = p.tutorialTag;
            if (tag?.group !== group || tag.counted) continue;
            if (p.x <= owl.x + r && p.x + p.width > owl.x - r) tag.entered = true;
            // Обычное касание уже отмечено в update(). При неуязвимости проверяем ту же маску без урона.
            if (invulnerableTime > 0 && !p.tutorialTouched) {
                const squeeze = currentDifficultySqueeze + currentCompressionFactor * compressionMaxForLevel();
                if (routeGates.contact(p, squeeze, false)) p.tutorialTouched = true;
            }
            if (p.x + p.width >= owl.x - r) continue;
            tag.counted = true;
            if (tag.entered && !p.tutorialTouched) clean++;
            else if (step === 'narrow') clean = 0;
            if (step === 'gate' || step === 'skills' || step === 'practice' || step === 'narrow') progress();
        }
    }

    // Движок уже обработал столкновения и подборы. Новую цель создаст следующая труба за правой границей.
    function afterFrame() {
        if (!gameActive || mode !== 'flying') return;
        if (braking) {
            if (braking.elapsed >= 1) {
                const note = braking;
                braking = null;
                showSpeech(note.text, note.acknowledge);
            }
            return;
        }
        updateLesson();
        if (heartsRestoredPending && !braking && mode === 'flying') {
            heartsRestoredPending = false;
            heartsRestoredExplained = true;
            speak('В обычном полёте потеря последнего сердца стоит одной попытки.\nВ обучении я вернул сердца.');
        }
    }

    function updateLesson() {
        const ahead = owl.x + Math.min(235, (width - owl.x) * 0.65);
        const pickup = pickupLesson();
        countPasses();
        const staminaLoss = loss === 'stamina' || loss === 'stamina-refill';
        const shrinking = overeatTime === 0 && currentOvereatFactor > 0.04;
        if (loss && !(staminaLoss && shrinking)) {
            if (staminaLoss) {
                const text = loss === 'stamina'
                    ? 'Без сил я теряю сердце. Запас сил снова полный! Лови перья и напитки, чтобы пополнять его в пути.'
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
            if (mode !== 'flying' || braking) {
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
            // Уже созданные проёмы впереди тоже входят в упражнение.
            for (const p of pipes) {
                if (p.x <= owl.x + owl.radius) continue;
                const center = p.top + p.gap/2;
                p.gap = Math.min(p.gap,narrowGap(pipeGapForLevel(),issued++));
                p.top = center-p.gap/2;
                p.bottom = height-center-p.gap/2;
                p.tutorialTag = {group, entered:false, counted:false};
            }
            narrowIntroPending = true;
        } else if (step === 'narrow' && narrowIntroPending && frame >= dialogueAfter) {
            narrowIntroPending = false;
            speak(narrowIntro);
        } else if (step === 'narrow' && clean >= 3) {
            change('blitz');
            blitzIntro();
        }
    }

    function resizeScene() {
        if (!previousSize) return;
        const dx = getOwlStartX() - owl.x, ky = height / previousSize.height;
        if (width !== previousSize.width || ky !== 1) {
            if(skyDemo)owl.x*=width/previousSize.width;else owl.x+=dx;
            owl.y *= ky; owl.baseY *= ky;
            for (const pipe of pipes) { pipe.x += dx; pipe.top = (pipe.top + pipe.gap / 2) * ky - pipe.gap / 2; pipe.bottom = height - pipe.top - pipe.gap; }
            for (const item of items) {
                item.x += dx; item.y *= ky; item.baseY *= ky;
                if (item.centerX !== undefined) { item.centerX += dx; item.centerY *= ky; }
                for (const point of item.trail || []) { point.x += dx; point.y *= ky; }
            }
            for (const point of particles) { point.x += dx; point.y *= ky; }
            previousSize = { width, height };
        }
        if(skyDemo&&!document.getElementById('skyClock').hidden)positionHudTimers(document.getElementById('topHud'),container.getBoundingClientRect());
        if (mode !== 'flying' && !skyDemo) { const dt = dtMult; dtMult = 0; draw(); dtMult = dt; }
        place();
    }

    tutorialSession.lesson = {
        playQuestionSound,
        // Один коэффициент для совы, труб, предметов и таймеров. Длительность в реальном времени.
        timeScale(ms) {
            if (braking) {
                braking.elapsed = Math.min(1, braking.elapsed+Math.max(0,ms)/420);
                return braking.speed*(1-ease(braking.elapsed));
            }
            ramp = Math.min(1, ramp+Math.max(0,ms)/320);
            return .18+.82*ease(ramp);
        },
        paintSky,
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
        interceptTap(e) {
            if(mode==='sky'){skyFlap();return true}
            // Подтверждение даёт один взмах, если реплика действительно вернула полёт.
            const resume = mode === 'talk' && !waitingFirstTap;
            if (mode === 'talk') {
                if (!currentNotice || !canAcknowledgeHint(e)) return true;
                advance();
            }
            if (mode === 'ready') {
                ramp = started && !waitingFirstTap && !reducedMotion.matches ? 0 : 1;
                mode = 'flying';
                tutorialSession.resumeMusic();
                if (resume && AudioFX.ctx?.state !== 'running') AudioFX.resume();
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
            hideCue();
            if (mode === 'done') vicConfetti(false);
            if (AudioFX.ctx && AudioFX.ctx.state !== 'closed') AudioFX.ctx.close().catch(() => {});
        }
    };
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
    // Реплика висит над совой. Сдвигаем только старт первого урока, до взмаха.
    if (step === 'flap' || step === 'gate') owl.y = owl.baseY = height * .43;
    document.getElementById('tapToStartMsg').classList.add('hidden');
    overlay.classList.remove('hidden');
    previousSize = { width, height };
    progress();
    document.fonts.ready.then(() => {
        draw();
        tutorialSession.ready();
        if (step === 'skills' || pickups[step]) awaitFlight();
        else if (step === 'exhaust' && canShowExhaustion()) exhaustionIntro();
        else if (step === 'flap' || step === 'gate') {
            const input = matchMedia('(pointer: coarse)').matches ? 'Касайся экрана' : 'Щёлкай по экрану или нажимай пробел';
            speak(`${input} для взмаха. Без взмахов я снижаюсь. Пролети через два проёма, не касаясь труб.`);
        } else if (step === 'practice') {
            speak('Пройди два обычных проёма без касаний.');
        } else if (step === 'narrow') {
            speak(narrowIntro);
        } else if (step === 'blitz') {
            blitzIntro();
        } else {
            speak('Продолжим с последнего этапа. Следи за предметом впереди.');
        }
    });
}
