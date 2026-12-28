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
                            reward = { xp: PF_XP.tutorial, coins: PF_XP.tutorialCoins, key: MapKeys.learn() };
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
        // Сначала показываем цели. Просмотр не занимает попытку, награда за урок остаётся доступна.
        pfSet({...p, tutorialSkipped:true});
        updateMenuVisibility();
        showFlightGoals('menu');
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
        flap: 'Взмах', gate: 'Широкие проёмы', heart: 'Сердце', music: 'Знак вопроса', drink: 'Коктейль', drunk: 'Опьянение',
        food: 'Еда', overeat: 'Переедание', icecream: 'Мороженое', freeze: 'Замерзание', feather: 'Перо сил',
        exhaust: 'Истощение', skills: 'Навыки', practice: 'Обычные проёмы', narrow: 'Узкие проёмы', blitz: 'Блиц'
    };
    const keys = Object.keys(chapters);
    const units = [
        ['Управление','hand-pointer',['flap','gate']],
        ['Жизни и значки','heart',['heart','music']],
        ['Опьянение','martini-glass-citrus',['drink','drunk']],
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
        music: { itemType:'question', intro:'Лови знак вопроса! Сначала читай, потом отвечай. В игре значки темы ждут на карте, а «?» и монеты — в небе.', retry:'Лови следующий знак вопроса!' },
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
    const narrowIntro = 'К финишу проходы сужаются. Пролети три подряд без касаний. За флажком — Блиц!';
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
        progressBar.style.transform = 'scaleX(' + fraction + ')';
        status.setAttribute('aria-valuenow', String(Math.round(fraction * 100)));
        let detail = '';
        if (step === 'gate') detail = `. Чистых ${Math.min(clean, 2)} из 2`;
        if (step === 'skills' || step === 'practice') detail = `. Чистых ${Math.min(clean, practicePasses)} из ${practicePasses}`;
        if (step === 'narrow') detail = `. Чистых подряд ${clean} из 3`;
        status.setAttribute('aria-valuetext', done ? 'Обучение пройдено' : `Этап ${unit + 1} из ${units.length}. ${chapters[step]}${detail}`);
        chapter.firstElementChild.className='fa-solid fa-'+icon;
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

    // Флажок отмечает третье чистое прохождение. Подбирать его и менять траекторию не нужно.
    function drawFinishFlag(){
        if(step!=='narrow'||clean!==2)return;
        const p=pipes.find(p=>p.tutorialTag?.group===group&&!p.tutorialTag.counted&&!p.tutorialTouched&&p.x+p.width>=owl.x-owl.radius);
        if(!p||p.x>width+22)return;
        const clock=reducedMotion.matches?0:frame*.09;
        const stem=p.x+p.width/2-18,base=p.top+(p.tutorialItem? -51:p.gap/2);
        ctx.save();
        ctx.translate(stem,base);
        const halo=ctx.createRadialGradient(18,0,10,18,0,51);
        halo.addColorStop(0,'#ffb32673');halo.addColorStop(1,'#ffb32600');
        ctx.fillStyle=halo;ctx.fillRect(-34,-52,105,104);
        ctx.lineJoin='round';ctx.lineCap='round';
        const path=(x,y)=>[x*40,-19+28*y+4*x+Math.sin(x*5-clock)*x*4.4];
        const patch=(x,y,w,h)=>{
            ctx.beginPath();ctx.moveTo(...path(x,y));
            for(let s=1;s<=12;s++)ctx.lineTo(...path(x+w*s/12,y));
            for(let s=12;s>=0;s--)ctx.lineTo(...path(x+w*s/12,y+h));
            ctx.closePath();
        };
        patch(0,0,1,1);ctx.strokeStyle='#2e1145';ctx.lineWidth=7;ctx.stroke();
        ctx.strokeStyle='#fff4a8';ctx.lineWidth=3.5;ctx.stroke();
        ctx.fillStyle='#ffdd5b';ctx.fill();
        ctx.fillStyle='#501f73';
        for(let i=0;i<5;i++)for(let j=0;j<4;j++)if((i+j)%2===0){
            patch(i/5,j/4,1/5,1/4);ctx.fill();
        }
        patch(0,0,1,1);const shine=ctx.createLinearGradient(0,0,40,0);
        shine.addColorStop(0,'#fff5');shine.addColorStop(.38,'#4c13282a');shine.addColorStop(.75,'#feffd744');shine.addColorStop(1,'#8023330a');
        ctx.fillStyle=shine;ctx.fill();
        ctx.beginPath();ctx.moveTo(-2,22);ctx.lineTo(-2,-22);
        ctx.lineWidth=8;ctx.strokeStyle='#361346';ctx.stroke();
        ctx.lineWidth=4;ctx.strokeStyle='#ffe898';ctx.stroke();
        ctx.beginPath();ctx.arc(-2,-23,3.8,0,Math.PI*2);ctx.fillStyle='#fff6bb';ctx.fill();
        drawSparkleStar(45,-18,4,4+Math.sin(clock),1.25,'#fff5ae',.95);
        drawSparkleStar(22,20,4,3.5-Math.sin(clock),1,'#ffdf69',.9);
        ctx.restore();
    }
    // Два локальных примера без чтения банка. Рамка и кольцо рисуются как в полёте.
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
    function lessonQuestion(){
        mode='example';
        hideCue();
        FlightQuiz.example({
            lvl:'s',question:'Что вернёт целую жизнь?',
            options:{A:'Бургер',B:'Перо',C:'Сердце',D:'Коктейль'},correct:'C',
            why:'Сердце вернёт целую жизнь, бургер — половину. После отсчёта продолжишь с того же места.'
        },false,()=>{
            change('drink');
            ramp=0;lastTime=0;
            canvas.focus({preventScroll:true});
            mode='flying';
        });
    }
    function blitzIntro(){
        const n=FlightQuestions.plan().length;
        speak('В Блице снова лови «?» над облаками. Цель для третьей звезды — '+(n-1)+' из '+n+'. Попробуй последний вопрос!',()=>{
            mode='example';
            FlightQuiz.example({
                lvl:'s',question:'За что дают ключи от карт?',
                options:{A:'За перья',B:'За очки',C:'За сердца',D:'За монеты'},correct:'B',
                why:'Каждые '+pfFmt(MapKeys.price)+' очков полёта дают ключ. Его можно потратить на любую закрытую карту.'
            },true,()=>{
                if(tutorialSession.complete())finishLesson();
                else tutorialSession.exit();
            });
        });
    }
    function finishLesson() {
        startFlight.hidden = !tutorialSession.canStartFlight;
        change('done');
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
                    lessonQuestion();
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
        } else if (item.tutorialQuestionMark && pickupExplained && item.bubbleFrame==null &&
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
        drawFinishFlag,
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
            // После чтения продолжаем прежнее движение. Только старту нужен первый взмах.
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
            return resume || mode !== 'flying';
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
