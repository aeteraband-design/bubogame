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
        pfAwards.menuReady();
        setLoading(opener, false);
        if (!toFlight && old.classList.contains('ready')) AudioFX.setMode('menu', { fade: true });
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
                            reward = { xp: PF_XP.tutorial, coins: PF_XP.tutorialCoins };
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
                return true;
            },
            playFinishSound() {
                if (flightFrame === frame && completed) {
                    Haptics.powerup();
                    AudioFX.playTutorialFinish();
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
        pfSet({...p, tutorialSkipped:true});
        updateMenuVisibility();
        document.getElementById('startBtn').focus({preventScroll:true});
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
        drink: { itemType:'drink', intro:'Поймай коктейль, чтобы восстановить силы. Перо вверху показывает, сколько сил осталось.', retry:'Лови следующий коктейль!' },
        drunk: { itemType:'drink', intro:`Обычно меня качает с ${portions.drink}‑го напитка. В уроке начнёт уже сейчас. Держись в центре!`, retry:'Лови следующий коктейль!', timer:()=>drunkTime },
        food: { itemType:'burger', intro:'Бургер вернёт до 0,5 жизни!', retry:'Лови следующий бургер!' },
        overeat: { itemType:'hotdog', intro:`Переедание с ${portions.food}‑й порции. В уроке — с этого хот-дога. Стану тяжелее и быстрее устану.`, retry:'Лови следующий хот-дог!', timer:()=>overeatTime },
        icecream: { itemType:'icecream', intro:'Мороженое пополняет силы. Лови, пока не растаяло!', retry:'Лови следующее мороженое!' },
        freeze: { itemType:'icecream', intro:`С ${portions.ice}‑й порции крылья замёрзнут. В уроке хватит этой. Нажимай чаще!`, retry:'Лови следующее мороженое!', timer:()=>freezeTime },
        feather: { itemType:'stamina', intro:'Лови перо! Оно вернёт до 40% сил.', retry:'Лови следующее перо!' }
    };
    const gapOffsets = { drink: 32, drunk: 32, food: 22, overeat: 22, icecream: 12, freeze: 12, feather: 0, exhaust: 32, skills: 0, practice: 0 };
    const practicePasses = 2;
    const lateDialogueGap = 105;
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
            const [xp, coins] = rewardRow.querySelectorAll('b');
            xp.parentElement.hidden = !reward.xp;
            coins.parentElement.hidden = !reward.coins;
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
        const head = y - (skyDemo ? 36 : 29) * scale;
        const hudBottom = document.getElementById('topHud').getBoundingClientRect().bottom - area.top;
        const footerTop = (container.classList.contains('lesson-ring')?collection:controls).getBoundingClientRect().top - area.top;
        function fit(rightEdge) {
            fitFlightSpeech(bubbleBody, Math.min(step === 'skills' ? 254 : 230, rightEdge - 16));
            const w = bubbleBody.offsetWidth, h = bubbleBody.offsetHeight;
            const left = Math.max(8, Math.min(rightEdge - w - 8, x - Math.min(skyDemo ? 43 : 25, w / 4)));
            const below = head - h - 17 < hudBottom;
            const bottom = Math.min(below ? y + 25 * scale + 15 + h : head - 15, footerTop - 12);
            return { w, left, below, bottom, top: bottom - h };
        }
        let placement = fit(area.width - (skyDemo ? 16 : 0));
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
        setFlightButton(false);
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
        setFlightButton(true);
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
        if(skyDemo){skyDemo.paid=skyDemo.coins;pauseLesson();return}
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
        {lvl:'s',question:'Что поймать, чтобы вернуть целую жизнь?',
            options:{A:'Бургер',B:'Перо',C:'Сердце',D:'Коктейль'},correct:'C',
            why:'Сердце возвращает одну жизнь, а бургер — до половины.'},
        {lvl:'s',question:'Что открывает путь в небо?',
            options:{A:'Значки темы',B:'Перья',C:'Сердца',D:'Монеты'},correct:'A',
            why:'На карте собирай значки темы, а в небе лови знаки вопроса.'},
        {lvl:'s',question:'Что показывает перо вверху экрана?',
            options:{A:'Время полёта',B:'Запас сил',C:'Число жизней',D:'Счёт'},correct:'B',
            why:'Перо показывает, сколько сил осталось. Лови перья и напитки, чтобы пополнить запас.'}
    ];
    function blitzIntro(resuming=false){
        mode='example';
        hideCue();
        launch.classList.add('hidden');
        const k={phase:'gate',leg:3,t:0,clock:0,air:0,elapsed:0,distance:0,lastTap:-10,color:CATEGORIES.question.color,
            initX:owl.x/width,startX:owl.x/width,initY:owl.y/height,initV:owl.vy,
            initWing:owl.wing,initTilt:owl.rotation,rustled:reducedMotion.matches};
        // До появления потока оставляем свободный участок за последней трубой.
        k.runout=Math.max(0,...pipes.map(p=>p.x+p.width+32))/180+.32;
        items.length=particles.length=0;
        k.exitPipes=true;k.x=width+128;
        setFlightButton(true);
        skyDemo={k,last:performance.now(),index:0,right:0,marks:0,coins:0,paid:0,trail:[],road:[],x:1.08,y:.49,
            panel:{phase:'fly',leg:3,opened:0,limit:practiceCards.length,lessonAnswers:[],color:k.color,pickedCoins:0,clock:0}};
        if(resuming){
            k.phase='up';k.t=2.65;k.rustled=true;k.startX=(owl.x+42)/width;
            pipes.length=0;
        }
    }
    // Три отрезка чистого игрового времени. Чтение и карточки время не расходуют.
    const segmentSeconds=10,signGoal=12;
    const resumeLabel=document.getElementById('skyContinue');
    let heldMode=null,heldY=0;
    function placeResumeLabel(){
        const area=container.getBoundingClientRect();
        if(!area.height||!area.width)return;
        const pill=resumeLabel.getBoundingClientRect();
        // В альбомном режиме часы стоят сбоку. Зазор по вертикали нужен только под пересекающейся панелью.
        let upper=0;
        for(const id of ['topHud','skyClock','buffBar']){
            const box=document.getElementById(id).getBoundingClientRect();
            if(box.right>pill.left-5&&box.left<pill.right+5)upper=Math.max(upper,box.bottom-area.top);
        }
        const lower=(container.classList.contains('lesson-ring')?collection:controls).getBoundingClientRect().top-area.top;
        const inset=pill.height/2+12;
        const y=owl.y*area.width/width;
        const top=upper+inset,bottom=(lower>upper?lower:area.height)-inset;
        const tap=continuePromptY(area.height,y,43*area.width/width+inset,top,bottom);
        resumeLabel.style.top=100*tap/area.height+'%';
    }
    function pauseLesson(){
        if(heldMode||mode==='done'||mode==='talk'||mode==='ready'||FlightQuiz.frozen)return;
        heldMode=mode;heldY=owl.y/height;
        mode='held';
        resumeLabel.style.setProperty('--city',CITIES[0].color);
        resumeLabel.querySelector('.prompt-text').textContent=continueFlightText;
        resumeLabel.hidden=false;
        placeResumeLabel();
        setFlightButton(false);
        FlightWallet.hold(true);
    }
    function resumeLesson(){
        mode=heldMode;heldMode=null;resumeLabel.hidden=true;
        setFlightButton(true);lastTime=0;
        FlightWallet.hold(false);tutorialSession.resumeMusic();
        if(skyDemo){
            skyDemo.last=performance.now();skyDemo.ramp=0;
            if(skyDemo.k.phase==='gate')SkyFlight.gateTap(skyDemo.k,true);
            else if(mode==='sky')skyFlap(true);
        }else{
            ramp=0;
            if(mode==='flying'&&!braking)owl.flap(true);
        }
    }
    function skyControls(visible){
        container.classList.toggle('lesson-ring',visible);
        const timer=document.getElementById('skyClock');
        timer.hidden=!visible;
        if(!visible){SkyPanel.hide();return}
        timer.style.setProperty('--sky-accent','#ff785f');
        positionHudTimers(document.getElementById('topHud'),container.getBoundingClientRect());
    }
    function skyProgress(){
        const d=skyDemo,{index}=d;
        const marks=d.marks-d.trail.filter(p=>d.k.clock-p.born<p.travel).length;
        const left=Math.max(0,Math.ceil((practiceCards.length-index)*segmentSeconds-d.elapsed));
        const title=index===practiceCards.length?'Лови флажок!':
            'Вопрос '+(index+1)+' из 3 · '+(marks===signGoal?'Вопрос готов':'Знаки '+marks+'/'+signGoal);
        const clock='0:'+String(left).padStart(2,'0');
        const timer=document.getElementById('skyClock');
        if(index<practiceCards.length){
            d.panel.clock=d.k.clock;d.panel.pickedCoins=d.paid;d.panel.opened=index;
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
        d.road=[];d.trail=[];d.elapsed=0;d.ramp=0;
        // После карточки первые знаки уже видны, пары монет приходят в прежнее время.
        const at=i=>1.7+i*.51-(d.index?Math.max(0,4-i)*.21:0);
        const lane=i=>d.index&&i===0 ? .33 : .46+.105*Math.sin(i*.62+d.index*2);
        // Пары монет идут параллельно знакам на расстоянии одного взмаха.
        for(let i=0;i<16;i++){
            d.road.push({at:at(i),lane:lane(i),i});
            if(i===4||i===5||i===10||i===11){
                d.road.push({at:at(i),lane:lane(i),side:i<6?-1:1,coin:true,i});
            }
        }
    }
    function collectSky(d,b,preview=false){
        const {k}=d;
        d.trail=d.trail.filter(p=>k.clock-p.born<p.travel+.19);
        d.visible=[];
        const pace=Math.max(156,width*.52),start=getOwlStartX();
        let highlighted=false;
        for(const m of d.road){
            const until=m.at-d.elapsed;
            const x=start+until*pace;
            if(m.hit||x< -38||x>width+38)continue;
            const last=d.marks===signGoal-1;
            // Запас на промахи. Последние недостающие знаки мягко тянутся к сове.
            const must=!m.coin&&16-m.i<=signGoal-d.marks;
            const pull=must?ease(Math.max(0,Math.min(1,1-until/.74))):0;
            const lane=b.top+(b.floor-b.top)*m.lane+(m.side||0)*58;
            const y=lane+(owl.y-lane)*pull;
            if(m.coin){
                if(!preview&&Math.hypot(x-owl.x,y-owl.y)<owl.radius+19){
                    m.hit=true;d.coins++;
                    Haptics.collectTheme(false,true);
                    SkyPanel.pickup(d.panel,1,x,y);
                    AudioFX.playCoin();
                    if(reducedMotion.matches)d.paid=d.coins;
                    else FlightWallet.flyCoin(x,y,d.coins,460,()=>{
                        d.paid=Math.min(d.coins,d.paid+1);return true;
                    });
                }else d.visible.push({type:'coin',coins:1,sky:true,x,y,baseY:y,radius:26,floatOffset:m.i*2.7});
                continue;
            }
            if(!preview&&(Math.hypot(x-owl.x,y-owl.y)<owl.radius+12||must&&until<=0)){
                m.hit=true;d.marks++;
                if(!reducedMotion.matches)d.trail.push({x,y,born:k.clock,turn:m.i%2?1:-1,last,travel:.36});
                playQuestionSound(last?'unlock':signGoal-d.marks<=2?'nearMark':'mark');
                if(!last)Haptics.skyMark();
                if(last){d.unlockAt=d.elapsed;Haptics.vibrate(14);k.phase='unlock';k.t=0;k.arcTime=.48;break}
            }else{
                const target=last&&!highlighted&&until>=0;
                if(target){highlighted=true;k.first=m.i}
                d.visible.push({i:m.i,x,y,last:target});
            }
        }
        if(!preview)skyProgress();
    }
    function previewSky(){
        const d=skyDemo;
        if(!d||d.index+1>=practiceCards.length)return;
        const next={index:d.index+1,k:{...d.k,phase:'fly',t:0},marks:0};
        skyRoad(next);
        const b=SkyFlight.lessonBounds();
        collectSky(next,b,true);
        const oldItems=items,z=viewScale*renderScale*WORLD_K;
        ctx.save();
        try{
            items=next.visible.filter(m=>m.type==='coin');
            ctx.setTransform(z,0,0,z,0,0);
            SkyArt.draw(ctx,next.k,b,(_,paint)=>{
                for(const m of next.visible)if(!m.type)paint(m.i,m.x,m.y,m.last);
            },[]);
        }finally{items=oldItems;ctx.restore()}
    }
    function askLesson(d){
        const {k}=d;
        mode='example';k.phase='question';
        d.panel.phase='question';SkyPanel.stage(d.panel);
        FlightQuiz.example(practiceCards[d.index],d.index,practiceCards.length,d.right,(right,result)=>{
            d.panel.lessonAnswers.push(result);
            d.panel.phase='fly';
            d.right=right;d.index++;d.marks=0;
            d.x=1.08;d.y=.49;d.last=performance.now();
            k.phase='fly';k.t=0;delete k.bounceAt;particles.length=0;
            if(d.index===practiceCards.length)skyControls(false);
            owl.vy=0;mode='sky';skyRoad(d);d.visible=[];if(d.index<practiceCards.length)collectSky(d,SkyFlight.lessonBounds(),true);skyProgress();
            pauseLesson();canvas.focus({preventScroll:true});
        },d.panel.lessonAnswers);
    }
    function skyFlap(soft=false){
        const energy=stamina;
        owl.flap(soft);
        stamina=energy;
        updateStaminaHUD();
    }
    function skyStep(d,dt,b){
        const {k}=d;
        d.ramp=Math.min(1,d.ramp+dt/.42);
        const speed=reducedMotion.matches?1:.18+.82*ease(d.ramp);
        const move=dt*speed;
        k.elapsed+=move;k.distance+=move*182;d.elapsed+=move;
        const frames=move*60;
        if(!d.index)owl.x=width*.5+(getOwlStartX()-width*.5)*ease(Math.min(1,k.elapsed/.65));
        owl.vy=Math.min(8,owl.vy+owl.gravity*frames);
        owl.y+=owl.vy*frames;
        SkyFlight.bounce(k,b);
        owl.rotation=owl.vy*.055;
        owl.wing=.5+.5*Math.sin(k.clock*14);
        if(d.index<practiceCards.length)return;
        d.x-=.52*move;
        const tug=ease(Math.min(1,Math.max(0,(.72-d.x)/.38)));
        d.y=.49+(owl.y/height-.49)*tug;
        if(d.x*width<=owl.x+20){
            d.finishX=owl.x/width;d.finishY=owl.y/height;d.end=k.clock;
            d.tilt=owl.rotation;
            mode='landing';setFlightButton(false);
        }
    }
    function paintSky(now){
        if(!skyDemo)return false;
        const d=skyDemo,{k}=d;
        const dt=heldMode?0:Math.max(0,Math.min(.06,(now-d.last)/1000));
        d.last=now;
        if(document.hidden||FlightQuiz.frozen)return true;
        k.clock+=dt;
        const stop=mode==='landing'?Math.min(1,(k.clock-d.end)/.5):mode==='done'?1:0;
        k.air+=dt*(1-ease(stop));
        if(mode==='landing')k.distance+=dt*182*(1-ease(stop));
        const b=SkyFlight.lessonBounds();
        const z=viewScale*renderScale*WORLD_K,old=dtMult;
        ctx.save();
        try{
            dtMult=dt*60;
            advanceFlightParticles();
            if(k.phase!=='gate'&&k.phase!=='up')dtMult=0;
            ctx.setTransform(z,0,0,z,0,0);
            if(!heldMode&&SkyArt.mapVisible(k))frame+=dtMult;
            if(k.phase==='gate'&&!heldMode){
                const flight=Math.max(0,k.clock-k.runout);
                const span=(width+128-owl.x-42)/166.2;
                const u=Math.min(1,flight/span);
                const end=owl.x+42;
                k.x=width+128+(end-width-128)*u;
                for(const pipe of pipes)pipe.x-=dt*180;
                cityOffset+=dt*139;
                const caught=SkyFlight.approach(k,dtMult,b,166.2/60);
                if(!k.vent&&k.x-owl.x<=134){k.vent=true;playQuestionSound('vent')}
                if(caught||u===1){
                    k.phase='up';k.startX=k.x/width;k.initX=owl.x/width;k.initY=owl.y/height;
                    k.initTilt=owl.rotation;k.initWing=owl.wing;k.initV=owl.vy;k.t=0;
                    pipes.length=0;playQuestionSound('up');
                }
            }
            if(k.phase==='up'&&!heldMode){
                k.t=reducedMotion.matches?2.65:Math.min(2.65,k.t+dt);
                SkyFlight.lessonPose(k,b);
                if(k.t>=2.65){
                    k.phase='question';
                    skyControls(true);skyRoad(d);skyProgress();SkyFlight.lessonBounds(true);
                    showSpeech('Собери 12 знаков «?» — откроется вопрос. В Блице их три. От облаков можно отскакивать!',()=>{
                        mode='example';k.phase='fly';skyFlap(true);
                    });
                }
            }
            if(k.phase==='fly'&&mode==='example')mode='sky';
            if(mode==='sky'){
                if(k.phase==='unlock'){
                    k.t+=dt;
                    d.elapsed=d.unlockAt+(segmentSeconds-d.unlockAt)*Math.min(1,k.t/k.arcTime);
                    skyProgress();
                }else{
                    skyStep(d,dt,b);
                    if(d.index<practiceCards.length){
                        collectSky(d,b);
                        if(!d.index&&!d.coinHint&&d.elapsed>=2.1){
                            d.coinHint=true;showCue('Лови монеты парами','fa-coins','#ffdc81');
                        }
                    }
                }
            }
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
            const visible=d.visible||[];
            items=visible.filter(m=>m.type==='coin');
            SkyArt.draw(ctx,k,b,(_,drawMark)=>{
                for(const m of visible)if(!m.type)drawMark(m.i,m.x,m.y,m.last);
            },d.trail);
            if(k.phase==='unlock'&&k.t>=k.arcTime&&!heldMode)askLesson(d);
            if(mode==='landing'||mode==='done'){
                const fade=reducedMotion.matches?0:Math.max(0,1-(k.clock-d.end)/.18);
                if(fade){
                    ctx.globalAlpha=fade;
                    ctx.translate(width*d.x,height*d.y);
                    ctx.scale(fade,fade);
                    SkyArt.drawFinishFlag(ctx,k.clock);
                }
            }else if(d.index===practiceCards.length){
                ctx.translate(width*d.x,height*d.y);
                SkyArt.drawFinishFlag(ctx,k.clock);
            }
        }finally{ctx.restore();dtMult=old}
        return true;
    }
    function finishLesson() {
        change('done');
        chapter.querySelector('strong').textContent='Верно '+skyDemo.right+' из '+practiceCards.length;
        const tally=chapter.querySelector('span');
        tally.className='lesson-coins';
        tally.innerHTML='В уроке <i class="fa-solid fa-coins" aria-hidden="true"></i><b></b>';
        tally.querySelector('b').textContent='+'+skyDemo.coins+' '+ruPlural(skyDemo.coins,['монета','монеты','монет']);
        showCue('Обучение пройдено!', 'fa-flag-checkered', '#FFD36A', true);
        mode = 'done';
        overlay.prepend(document.getElementById('vicConfetti'));
        vicConfetti(true);
        tutorialSession.playFinishSound();
        if (!matchMedia('(pointer: coarse)').matches) home.focus({ preventScroll: true });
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
        const readyForPickup = step !== 'feather' || (pickupExplained && !braking && stamina <= maxStamina * 0.8);
        if (pickup && !spacer && readyForPickup && !pickupTag && !pickupCaught) {
            pickupTag = tag;
            plan.itemType = pickup.itemType;
            if (pickup.timer) plan.demo = true;
            if (step === 'feather') {
                lastSupportIssued = totalIssued;
            }
        } else if (step === 'practice' && issued >= 2 && !practiceFeatherPlanned) {
            practiceFeatherPlanned = true;
            tag.support = true;
            plan.itemType = 'stamina';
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
        } else if (step==='feather'&&!pickupExplained&&frame>=dialogueAfter&&stamina<=maxStamina*.8) {
            pickupExplained=true;
            speak(pickup.intro);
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
        if(skyDemo){
            const bounds=SkyFlight.lessonBounds(true);
            // При повороте нижняя панель может подняться выше прежнего места совы.
            if(heldMode==='sky')owl.y=Math.min(heldY*height,bounds.floor);
        }
        if(skyDemo&&!document.getElementById('skyClock').hidden)positionHudTimers(document.getElementById('topHud'),container.getBoundingClientRect());
        if(heldMode)placeResumeLabel();
        if(heldMode==='sky'&&skyDemo?.k.phase==='fly'&&skyDemo.index<practiceCards.length)collectSky(skyDemo,SkyFlight.lessonBounds(),true);
        if (mode !== 'flying' && !skyDemo) { const dt = dtMult; dtMult = 0; draw(); dtMult = dt; }
        place();
    }

    tutorialSession.lesson = {
        playQuestionSound,previewSky,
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
        // При промахе clean обнуляется, и появление труб сразу возобновляется.
        get lastApproach(){
            return step==='narrow' && clean+pipes.filter(p=>p.tutorialTag?.group===group&&!p.tutorialTag.counted).length>=3;
        },
        get pipeSpacing() { return pickupLesson() && !pickupTag && !pickupCaught ? 280 : 320; },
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
            if(heldMode){resumeLesson();return true}
            if(skyDemo?.k.phase==='gate'){SkyFlight.gateTap(skyDemo.k);return true}
            if(mode==='sky'){if(skyDemo.k.phase==='fly')skyFlap();return true}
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
        pauseManually(){
            if(mode==='landing')return;
            if(heldMode||mode==='done'||mode==='ready'||mode==='talk')tutorialSession.exit();
            else pauseLesson();
        },
        dispose() {
            hideCue();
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
            blitzIntro(true);
        } else {
            speak('Продолжим с последнего этапа. Следи за предметом впереди.');
        }
    });
}
