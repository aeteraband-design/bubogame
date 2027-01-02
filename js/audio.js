// BUBO Quiz Owl Flight — звук, музыка и вибрация (грузится первым)

function progressFeedback(key,level){
    if(document.hidden)return;
    try { AudioFX.playProgressReward(key,level); } catch {}
    Haptics.vibrate(key ? (level ? [22,44,14,100,30] : [22,44,14]) : [23,24,32],true);
}

const Haptics = {
    _enabled: true,
    get enabled() { return this._enabled; },
    set enabled(on) {
        this._enabled = !!on;
        if (!this._enabled) this.cancel();
    },
    _timers: new Set(),
    _until: 0,
    _priority: 0,
    _lastCollect: -Infinity,
    _lastMark: -Infinity,
    _flapUntil: 0,
    schedule(pattern, delayMs, valid) {
        if (!this.enabled || document.hidden) return;
        const play = () => {
            if (!valid || valid()) this.vibrate(pattern, true);
        };
        if (!(delayMs > 0)) { play(); return; }
        const id = setTimeout(() => {
            this._timers.delete(id);
            play();
        }, delayMs);
        this._timers.add(id);
    },
    cancel() {
        this._down = this._pending = this._batch = null;
        for (const id of this._timers) clearTimeout(id);
        this._timers.clear();
        if (this._until > performance.now()) {
            try { navigator.vibrate?.(0); } catch (e) {}
        }
        this._until = this._priority = this._flapUntil = 0;
        this._lastCollect = this._lastMark = -Infinity;
    },
    vibrate(pattern, immediate = false) {
        if (!this.enabled || document.hidden || navigator.userActivation?.hasBeenActive === false) return;
        const pulse = Array.isArray(pattern) ? pattern : [pattern];
        // Подбор и его эффект, удар и поражение могут произойти в одном шаге.
        // Отдаём самый заметный сигнал один раз, до следующего кадра.
        if (this._batch) {
            if (pulse[0] > this._batch.pulse[0]) this._batch.pulse = pulse;
            return;
        }
        const batch = this._batch = {pulse};
        const emit = () => {
            if (batch !== this._batch) return;
            this._batch = null;
            if (!this.enabled || document.hidden) return;
            try {
                if (typeof navigator.vibrate !== 'function') { this.iosVibrate(batch.pulse); return; }
                // Новый вызов заменяет весь предыдущий рисунок. Взмах не должен
                // обрывать удар, ответ или второй импульс награды.
                const now = performance.now(), strength = batch.pulse[0];
                if (now < this._until && strength < this._priority) return;
                if (navigator.vibrate(batch.pulse) !== false) {
                    this._until = now + batch.pulse.reduce((a,b) => a+b,0);
                    this._priority = strength;
                }
            } catch (e) {}
        };
        // Не задерживаем синхронный со звоном импульс до конца тяжёлого кадра.
        if (immediate) emit(); else queueMicrotask(emit);
    },
    iosVibrate(pattern) {
        if (!this.enabled || document.hidden) return;
        // Не повторяем игровое событие при следующем касании. Для взмаха
        // ждём только завершения этого же короткого касания.
        if (!this._down) { this.iosPlay(pattern); return; }
        if (!this._pending || pattern[0] > this._pending[0]) this._pending = pattern;
    },
    iosPlay() {
        let label;
        try {
            const input = document.createElement('input');
            if (!('switch' in input)) return;
            input.type = 'checkbox';
            input.setAttribute('switch', '');
            label = document.createElement('label');
            label.ariaHidden = 'true';
            // Системный switch должен участвовать в раскладке WebKit.
            input.tabIndex = -1;
            label.style.cssText = 'position:fixed;left:-32px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
            label.appendChild(input);
            for (const t of ['click', 'change']) label.addEventListener(t, e => e.stopPropagation());
            document.body.appendChild(label);
            label.click();
        } catch (e) {}
        finally { label?.remove(); }
    },
    // Один лёгкий отклик на близкие касания и знаки. Сильные сигналы не задерживаем.
    flap(immediate = false) {
        const now=performance.now();
        const native=typeof navigator.vibrate==='function';
        // На Android объединяем только практически одновременные знак и взмах.
        // В WebKit оставляем прежнее окно одного отклика на жест.
        if(now-this._lastMark<(native?20:100))return;
        this._flapUntil=now+(native?20:48);
        this.vibrate(native&&immediate?10:8, immediate);
    },
    skyMark() {
        const now=performance.now();
        const native=typeof navigator.vibrate==='function';
        if(now-this._lastMark<(native?40:100)||now<this._flapUntil||now<this._until||!this.enabled||document.hidden)return;
        this._lastMark=now;
        this.vibrate(11,native);
    },
    collectTheme(isTopic=false, immediate=false) {
        const now = performance.now();
        if (!this.enabled || document.hidden) return;
        // В одной серии значок темы важнее обычной монеты.
        const native=typeof navigator.vibrate==='function';
        const gap=native ? (this._lastWasTopic ? 58 : 40) : 110;
        if (now - this._lastCollect < gap && (!isTopic || this._lastWasTopic)) return;
        if (native && now<this._until && this._priority>(isTopic?19:13)) return;
        this._lastWasTopic = isTopic;
        this._lastCollect = now;
        this.vibrate(isTopic ? [19, 29, 10] : 13, native && immediate);
    },
    answer(ok) { this.vibrate(ok ? 17 : [15, 32, 13]); },
    powerup() { this.vibrate([23, 24, 32]); },
    hit() { this.vibrate([37, 26, 55]); },
    death() { this.vibrate([60, 42, 90]); }
};

// На устройствах без Vibration API переключатель может дать один системный щелчок.
// Отменённое касание, второй палец или уход в фон сбрасывают ожидание.
document.addEventListener('pointerdown', e => {
    Haptics._pending = null;
    Haptics._down = e.isPrimary === false ? null : {id:e.pointerId, time:performance.now()};
}, true);
document.addEventListener('pointerup', e => {
    const down = Haptics._down, pending = Haptics._pending;
    Haptics._pending = Haptics._down = null;
    if (pending && down && e.pointerId === down.id && performance.now() - down.time < 350 &&
        Haptics.enabled && !document.hidden) Haptics.iosPlay(pending);
}, true);
for (const name of ['pointercancel','touchcancel','visibilitychange']) {
    document.addEventListener(name, () => Haptics.cancel(), true);
}
window.addEventListener('pagehide', () => Haptics.cancel(), true);
window.addEventListener('blur', () => Haptics.cancel());

const TUTORIAL_NOTE_STEP = 60 / 128 / 4;

// Баланс существующих партий меню. Высота, длительность и сетка нот общие для всех тем.
//              мелодия, обертоны, бас, аккорды, ударные, срез фильтра и время атаки мелодии
const MENU_MIX = {
    all:       [1,    1,    1,    1,    1,    1,    1],
    internet:  [.87,  1.98, .98,  .50,  1.05, 1.58, .50],
    logic:     [1.15, .38,  .84,  .74,  .92,  .44,  .60],
    transport: [.82,  .56,  1.18, .79,  1.08, .70,  1.32],
    math:      [1.07, 1.31, .87,  .71,  .79,  1.14, .56],
    russian:   [1.08, .59,  .91,  1.34, .82,  .54,  2.45],
    myth:      [.94,  1.48, .84,  1.27, .73,  .74,  3.32],
    geometry:  [.84,  .50,  .96,  1.58, 1.04, 1.24, .56],
    music:     [1.13, 1.51, 1.08, .90,  .76,  1.18, 1.44],
    kino:      [.96,  .76,  1.08, 1.42, .78,  .62,  3.83],
    series:    [1.16, .64,  .74,  1.08, 1.03, .83,  1.56],
    cartoons:  [.89,  1.81, .78,  1.18, .86,  1.54, .67],
    games:     [.82,  2.04, 1.10, 1.42, .96,  1.38, .74],
    memes:     [.78,  1.24, 1.17, .54,  1.02, 1.14, 1.78],
    hp:        [.94,  1.84, .83,  1.22, .71,  1.16, 2.85],
    lit:       [1.14, .36,  .95,  1.21, .71,  .48,  3.54],
    history:   [.98,  .49,  1.13, 1.29, .89,  .46,  1.84],
    geo:       [1.03, 1.09, .87,  1.32, .94,  .83,  2.14],
    chem:      [1.01, 1.69, .77,  .94,  .81,  1.18, 1.93],
    phys:      [.88,  .50,  1.21, .88,  .79,  1.16, .76],
    space:     [.88,  1.68, .94,  1.38, .62,  .82,  4.12],
    nature:    [1.10, .71,  .86,  1.29, .75,  .46,  2.72],
    sport:     [.87,  1.17, 1.04, .55,  1.13, 1.45, .64],
    food:      [1.01, .49,  1.09, 1.22, .84,  .61,  1.17],
    art:       [.98,  1.41, .76,  1.39, .79,  1.27, 2.68],
    humor:     [.81,  1.22, .81,  1.47, 1.07, 1.18, 1.86]
};

const AudioFX = {
    ctx: null,
    musicGain: null,
    sfxGain: null,
    _keepAliveGain: null,
    isMusicMuted: false,
    isSfxMuted: false,
    musicVolume: 0.38,
    sfxVolume: 1.0,
    lastMusicVolume: 0.38,
    lastSfxVolume: 1.0,
    mode: 'menu',
    musicTimer: null,
    step: 0,
    ready: false,
    primed: false,

    victoryMelody: [523.25, 659.25, 783.99, 1046.50, 783.99, 880.00, 1046.50, 1318.51, 1174.66, 1046.50, 880.00, 783.99, 880.00, 1046.50, 1174.66, 1046.50],
    victoryBass: [130.81, 130.81, 174.61, 174.61, 196.00, 196.00, 130.81, 196.00],
    // правила — «библиотека»: тихая арфа-шкатулка по аккордам Dmaj7 – Bm7 – Gmaj7 – A, тёплый бас и редкий колокольчик
    libChords: [[293.66, 369.99, 440.00, 554.37], [246.94, 293.66, 369.99, 440.00], [196.00, 246.94, 293.66, 369.99], [220.00, 277.18, 329.63, 493.88]],
    libArp: [0, 1, 2, 3, 2, 3, 1, 2],
    shopMelody:  [523.25, 659.25, 783.99, 659.25, 880.00, 783.99, 659.25, 0, 698.46, 880.00, 1046.50, 880.00, 783.99, 659.25, 587.33, 0],
    shopMelody2: [659.25, 783.99, 880.00, 783.99, 659.25, 587.33, 523.25, 0, 587.33, 698.46, 880.00, 783.99, 698.46, 659.25, 587.33, 523.25],
    shopBass:    [130.81, 196.00, 110.00, 164.81, 174.61, 130.81, 196.00, 146.83],
    quizMelody:  [329.63, 0, 392.00, 0, 440.00, 0, 392.00, 329.63, 349.23, 0, 329.63, 0, 261.63, 0, 293.66, 0],
    quizMelody2: [329.63, 0, 392.00, 0, 523.25, 0, 440.00, 392.00, 329.63, 0, 293.66, 0, 261.63, 0, 246.94, 0],
    quizBass:    [110.00, 87.31, 130.81, 98.00],
    menuMelody: [293.66, 349.23, 440.00, 349.23, 523.25, 440.00, 392.00, 329.63, 440.00, 523.25, 587.33, 523.25, 440.00, 392.00, 349.23, 329.63],
    // меню: весёлый трек 140 BPM, 4 такта по 16 шестнадцатых (Dm – B♭ – F – C). Мотивы собраны из игры:
    // 1-й такт — арпеджио полёта, 2-й — его ответ, 3-й — прыгающая «магазинная» фраза, 4-й — спуск к началу с барабанной сбивкой
    menuLead: [
        [293.66, 0, 349.23, 0, 440.00, 0, 587.33, 0, 523.25, 0, 440.00, 0, 349.23, 392.00, 440.00, 0],
        [466.16, 0, 587.33, 0, 698.46, 0, 587.33, 0, 523.25, 0, 466.16, 440.00, 466.16, 0, 523.25, 0],
        [698.46, 0, 880.00, 698.46, 0, 523.25, 0, 587.33, 698.46, 0, 659.25, 0, 587.33, 523.25, 0, 440.00],
        [523.25, 0, 659.25, 0, 783.99, 0, 659.25, 523.25, 587.33, 0, 523.25, 0, 440.00, 392.00, 349.23, 329.63]
    ],
    menuRoots: [146.83, 116.54, 174.61, 130.81],
    menuChords: [[293.66, 349.23, 440.00], [293.66, 349.23, 466.16], [261.63, 349.23, 440.00], [261.63, 329.63, 392.00]],
    // Обучение: 128 BPM, восемь тактов с двумя фразами (D – G – Bm – A – D/F♯ – G – Em7 – A).
    tutorialLead: [
        [587.33, 0, 739.99, 0, 880.00, 0, 0, 739.99, 659.25, 0, 587.33, 0, 739.99, 0, 880.00, 0],
        [987.77, 0, 0, 880.00, 783.99, 0, 587.33, 0, 783.99, 0, 880.00, 0, 987.77, 0, 0, 0],
        [880.00, 0, 739.99, 0, 587.33, 0, 0, 659.25, 739.99, 0, 880.00, 0, 987.77, 0, 880.00, 0],
        [659.25, 0, 0, 739.99, 880.00, 0, 1108.73, 0, 987.77, 0, 880.00, 0, 659.25, 0, 554.37, 0],
        [587.33, 0, 739.99, 880.00, 0, 0, 1174.66, 0, 1108.73, 0, 880.00, 0, 739.99, 0, 659.25, 0],
        [783.99, 0, 0, 880.00, 987.77, 0, 1174.66, 0, 987.77, 0, 880.00, 0, 783.99, 0, 0, 0],
        [659.25, 0, 783.99, 0, 987.77, 0, 0, 1174.66, 987.77, 0, 783.99, 0, 739.99, 0, 659.25, 0],
        [880.00, 0, 0, 659.25, 554.37, 0, 659.25, 0, 739.99, 0, 880.00, 0, 987.77, 880.00, 659.25, 554.37]
    ],
    tutorialRoots: [146.83, 98.00, 123.47, 110.00, 92.50, 98.00, 82.41, 110.00],
    tutorialChords: [
        [293.66, 369.99, 440.00], [293.66, 392.00, 493.88], [293.66, 369.99, 493.88], [277.18, 329.63, 440.00],
        [293.66, 369.99, 440.00], [293.66, 392.00, 493.88], [293.66, 329.63, 392.00], [277.18, 329.63, 440.00]
    ],
    tutorialBassPulse: [1, 0, 0, 1.5, 0, 0, 2, 0, 1, 0, 0, 1.5, 0, 1, 0, 0],
    gameBass:   [146.83, 146.83, 174.61, 146.83, 196.00, 174.61, 130.81, 164.81],
    gameArp:    [293.66, 349.23, 440.00, 587.33, 523.25, 440.00, 349.23, 392.00],
    // вопросы — своя музыка «на подумать» для каждого уровня: Суперлайт и Лайт — мягкая колыбельная, Средне — живее, Сложно — напряжённее, но дружелюбно
    thinkLv: 's',
    _thinkSet() {
        const lv = this.thinkLv;
        if (lv === 'x') return { d: 0.21, roots: [146.83, 116.54, 98.00, 110.00], ch: [[293.66, 349.23, 440.00], [233.08, 293.66, 349.23], [196.00, 233.08, 293.66], [220.00, 277.18, 329.63]] };
        if (lv === 'm') return { d: 0.25, roots: [110.00, 87.31, 130.81, 98.00], ch: [[220.00, 261.63, 329.63], [174.61, 220.00, 261.63], [261.63, 329.63, 392.00], [196.00, 246.94, 293.66]] };
        return { d: lv === 'l' ? 0.28 : 0.31, roots: [130.81, 110.00, 87.31, 98.00], ch: [[261.63, 329.63, 392.00], [220.00, 261.63, 329.63], [174.61, 220.00, 261.63], [196.00, 246.94, 293.66]] };
    },
    _thinkD() { return this._thinkSet().d; },
    // настройки — «мастерская»: весёлый грув Am – F – G – Em, маримба, щелчки трещотки ключа, лязг металла и вздохи поршня
    wsRoots: [110.00, 87.31, 98.00, 82.41],
    wsChords: [[220.00, 261.63, 329.63], [174.61, 220.00, 261.63], [196.00, 246.94, 293.66], [164.81, 196.00, 246.94]],
    wsLead: [
        [440.00, 0, 523.25, 659.25, 0, 587.33, 523.25, 0],
        [349.23, 0, 440.00, 523.25, 0, 440.00, 349.23, 392.00],
        [392.00, 0, 493.88, 587.33, 0, 659.25, 587.33, 0],
        [329.63, 0, 392.00, 493.88, 0, 440.00, 392.00, 329.63]
    ],
    // игра: фраза из 4 тактов, как в меню (Dm – B♭ – F – C), 1-й такт — исходное арпеджио полёта
    gameArp4: [
        [293.66, 349.23, 440.00, 587.33, 523.25, 440.00, 349.23, 440.00],   // Dm: ре-фа-ля, проходящая «до»
        [293.66, 349.23, 466.16, 587.33, 698.46, 587.33, 466.16, 440.00],   // B♭: ре-фа-си♭, в конце «ля» ведёт к F
        [349.23, 440.00, 523.25, 698.46, 523.25, 440.00, 349.23, 392.00],   // F: фа-ля-до, «соль» ведёт к C
        [261.63, 329.63, 392.00, 523.25, 659.25, 523.25, 392.00, 329.63]    // C: до-ми-соль, «ми» ведёт обратно к ре
    ],
    gameBass4: [
        [146.83, 146.83, 220.00, 146.83, 174.61, 220.00, 146.83, 130.81],
        [116.54, 116.54, 174.61, 116.54, 146.83, 174.61, 116.54, 130.81],
        [174.61, 174.61, 130.81, 174.61, 220.00, 174.61, 130.81, 196.00],
        [130.81, 130.81, 196.00, 130.81, 164.81, 196.00, 130.81, 110.00]
    ],
    // Варианты мелодии для высоких уровней сложности: всё напряжённее и суровее
    gameArpTense: [293.66, 349.23, 466.16, 587.33, 554.37, 466.16, 349.23, 415.30],
    gameArpHard:  [293.66, 349.23, 415.30, 587.33, 554.37, 415.30, 349.23, 311.13],
    gameBassHard: [146.83, 146.83, 155.56, 146.83, 138.59, 146.83, 130.81, 123.47],
    // Хард: вариант мелодии строго в тональности ре минор (без «фальшивых» хроматических нот Хард+)
    gameArpHardSoft: [293.66, 349.23, 440.00, 587.33, 523.25, 466.16, 440.00, 349.23],
    deathMelody: [440.00, 329.63, 392.00, 293.66, 349.23, 261.63, 329.63, 246.94, 293.66, 220.00, 261.63, 196.00, 220.00, 164.81, 196.00, 146.83],
    deathBass:   [110.00, 87.31, 98.00, 82.41],

    init() {
        try {
            if (!this.ctx) {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (AudioCtx) {
                    this.ctx = new AudioCtx();
                    this.sfxGain = this.ctx.createGain();
                    this.prepareCoins();
                    this.sfxGain.gain.setValueAtTime(this.isSfxMuted ? 0 : this.sfxVolume, this.ctx.currentTime);
                    this.master = this.ctx.createDynamicsCompressor();
                    this.master.threshold.setValueAtTime(-18, this.ctx.currentTime);
                    this.master.knee.setValueAtTime(20, this.ctx.currentTime);
                    this.master.ratio.setValueAtTime(3, this.ctx.currentTime);
                    this.master.attack.setValueAtTime(0.012, this.ctx.currentTime);
                    this.master.release.setValueAtTime(0.3, this.ctx.currentTime);
                    // общий регулятор громкости для плавного затухания при сворачивании
                    this.fadeGain = this.ctx.createGain();
                    this.fadeGain.gain.value = document.hidden ? 0 : 1;
                    // после компрессора: небольшое общее усиление и лимитер, чтобы громкие наложения звуков не хрипели
                    this.makeup = this.ctx.createGain();
                    this.makeup.gain.value = 1.45;
                    this.limiter = this.ctx.createDynamicsCompressor();
                    this.limiter.threshold.setValueAtTime(-3, this.ctx.currentTime);
                    this.limiter.knee.setValueAtTime(0, this.ctx.currentTime);
                    this.limiter.ratio.setValueAtTime(20, this.ctx.currentTime);
                    this.limiter.attack.setValueAtTime(0.003, this.ctx.currentTime);
                    this.limiter.release.setValueAtTime(0.12, this.ctx.currentTime);
                    this.master.connect(this.makeup);
                    this.makeup.connect(this.limiter);
                    this.questionGain=this.ctx.createGain();
                    this.questionGain.gain.value=window.FlightQuiz?.frozen?.38:1;
                    this.limiter.connect(this.questionGain);
                    this.questionGain.connect(this.fadeGain);
                    this.fadeGain.connect(this.ctx.destination);
                    // Едва слышный фоновый шум (около −70 дБ) не даёт звуковой карте ноутбука/колонок «засыпать» между звуками,
                    // из-за этого начало звука иногда обрезалось и слышались щелчки
                    try {
                        const kaSrc = this.ctx.createOscillator(); kaSrc.type = 'sine'; kaSrc.frequency.value = 18;   // ниже порога слышимости — без шипения
                        const kaGain = this._keepAliveGain = this.ctx.createGain();
                        kaGain.gain.value = 0;
                        this._syncKeepAlive();
                        kaSrc.connect(kaGain); kaGain.connect(this.fadeGain); kaSrc.start();
                        setTimeout(() => { try { this._ensureWindBuf(); } catch (e) {} }, 700);   // общий шум для «ветра» готовим заранее, а не в момент подбора
                    } catch (e) {}
                    this.sfxGain.connect(this.master);

                    this.musicGain = this.ctx.createGain();
                    this.musicGain.gain.setValueAtTime(this.isMusicMuted ? 0 : this.musicVolume, this.ctx.currentTime);
                    this.connectFlightMix();
                    this.ctx.onstatechange = () => {
                        if (this.ctx && this.ctx.state === 'running') {
                            this.ready = true;
                            if (!document.hidden) this.fadeTo(1, 1.0);
                            if (!this.musicTimer) this.startMusicLoop();
                        }
                    };
                }
            }
            if (this.ctx && this.ctx.state === 'suspended') {
                this.ctx.resume().catch(() => {});
            }
            if (!this.musicTimer) {
                this.startMusicLoop();
            }
        } catch(e) {}
    },

    // Вызывается из любого касания / клика / клавиши: браузер разрешает звук только после действия пользователя
    resume() {
        this.init();
        try {
            if (this.ctx && this.ctx.state !== 'running') {
                const p = this.ctx.resume();
                if (p && p.then) {
                    p.then(() => {
                        this.ready = (this.ctx.state === 'running');
                        if (this.ready && !this.musicTimer) this.startMusicLoop();
                    }).catch(() => {});
                }
            }
            if (this.ctx && !this.primed) {
                this.primed = true;
                const b = this.ctx.createBuffer(1, 1, 22050);
                const s = this.ctx.createBufferSource();
                s.buffer = b; s.connect(this.ctx.destination); s.start(0);
            }
        } catch (e) {}
    },

    // Та же мелодия и тот же музыкальный такт. Вверху приподнимается
    // верхняя середина, отступает бас и слышны два ранних отражения.
    connectFlightMix() {
        const c=this.ctx, output=this.master||c.destination;
        this._skyBass=c.createBiquadFilter();this._skyBass.type='lowshelf';
        this._skyBass.frequency.value=355;this._skyBass.gain.value=0;
        this._skyAir=c.createBiquadFilter();this._skyAir.type='peaking';
        this._skyAir.frequency.value=2300;this._skyAir.Q.value=.58;this._skyAir.gain.value=0;
        this.musicGain.connect(this._skyBass);this._skyBass.connect(this._skyAir);
        this._skyAir.connect(output);
        this._reflections=c.createGain();this._reflections.gain.value=0;
        this._reflections.connect(output);
        const cut=c.createBiquadFilter();cut.type='highpass';cut.frequency.value=570;
        this._skyAir.connect(cut);
        for(const [t,p] of [[.073,-.64],[.119,.64]]){
            const d=c.createDelay(.15);d.delayTime.value=t;cut.connect(d);
            if(c.createStereoPanner){
                const pan=c.createStereoPanner();pan.pan.value=p;d.connect(pan);pan.connect(this._reflections);
            }else d.connect(this._reflections);
        }
        this.skyMix(this._inSky);
    },
    skyMix(on) {
        this._inSky=!!on;
        const leg=collected?.quiz?.sky?.leg;
        if(on&&leg)this._skyLeg=leg;
        const mode=this._pendMode||this.mode;
        if(!this._inQuestion&&(mode==='game'||mode==='sky')&&on!==(mode==='sky')){
            this.setMode(on?'sky':'game');
        }
        if(!this.ctx||!this._skyBass)return;
        const now=this.ctx.currentTime;
        const finalSky=on&&this._skyLeg===3;
        for(const [param,value] of [[this._skyBass.gain,finalSky?-2.5:-8],[this._skyAir.gain,finalSky?2.1:1.8],[this._reflections.gain,finalSky ? .082 : .126]]){
            param.cancelScheduledValues(now);
            param.setTargetAtTime(on?value:0,now,on?.42:.31);
        }
    },
    updateMusicUI() {
        const icon = document.getElementById('musicToggleIcon');
        const slash = document.getElementById('musicMuteSlash');
        if (!icon) return;
        if (this.isMusicMuted) {
            icon.classList.remove('text-purple-200');
            icon.classList.add('text-red-400');
            if (slash) slash.classList.remove('hidden');
        } else {
            icon.classList.remove('text-red-400');
            icon.classList.add('text-purple-200');
            if (slash) slash.classList.add('hidden');
        }
    },

    // Служебный тон идёт мимо каналов музыки и эффектов. Оба выключены — убираем и его.
    _syncKeepAlive() {
        if (!this._keepAliveGain) return;
        const enabled = (!this.isMusicMuted && this.musicVolume > 0) || (!this.isSfxMuted && this.sfxVolume > 0);
        const gain = this._keepAliveGain.gain, now = this.ctx.currentTime;
        const current = gain.value;
        gain.cancelScheduledValues(now);
        gain.setValueAtTime(current, now);
        gain.linearRampToValueAtTime(enabled ? 0.0005 : 0, now + 0.02);
    },

    setMuted(muted) {
        this.isMusicMuted = muted;
        this._syncKeepAlive();
        if (this.musicGain && this.ctx) {
            // плавно и заметно: затихает и набирает громкость за 1,2 с (без резкого обрыва); новые ноты продолжают звучать, пока громкость не упала почти до нуля
            const now = this.ctx.currentTime, g = this.musicGain.gain;
            const target = this.isMusicMuted ? 0 : this.musicVolume;
            g.cancelScheduledValues(now);
            g.setValueAtTime(g.value, now);
            g.linearRampToValueAtTime(target, now + 1.2);
        }
        this.updateMusicUI();
    },

    setMusicVolume(vol) {
        this.musicVolume = Math.max(0, Math.min(1, vol));
        if(this.musicVolume>0)this.lastMusicVolume=this.musicVolume;
        this._syncKeepAlive();
        if (this.musicGain && this.ctx && !this.isMusicMuted) {
            const now = this.ctx.currentTime;
            this.musicGain.gain.cancelScheduledValues(now);
            this.musicGain.gain.setValueAtTime(this.musicVolume, now);
        }
    },

    setSfxVolume(vol) {
        this.sfxVolume = Math.max(0, Math.min(1, vol));
        if(this.sfxVolume>0)this.lastSfxVolume=this.sfxVolume;
        this.isSfxMuted = (this.sfxVolume === 0);
        if(this.isSfxMuted)this.stopLake();
        else if(typeof gameActive!=='undefined'&&gameActive)this.prepareLake();
        this._syncKeepAlive();
        if (this.sfxGain && this.ctx) {
            const now = this.ctx.currentTime;
            this.sfxGain.gain.cancelScheduledValues(now);
            this.sfxGain.gain.setValueAtTime(this.isSfxMuted ? 0 : this.sfxVolume, now);
        }
    },

    toggleMusic() {
        this.resume();
        if(this.isMusicMuted&&!this.musicVolume)this.setMusicVolume(this.lastMusicVolume);
        this.setMuted(!this.isMusicMuted);
    },

    // Продолжаем общую сетку. При быстрой прокрутке берём последний выбор.
    menuTarget() {
        try {
            const base=[140,134,116,124,144,128][route.current] || 140;
            return base + 2 * getDifficultyIndex();
        } catch { return 140; }
    },
    menuPulse() {
        const map = route.current, topic = selectedTopic();
        const target = this.menuTarget();
        if (!this.step || !this.menuMix) {
            this.menuMap = this.menuCandidate = map;
            this.menuTopic = this.menuNextTopic = topic;
            this.menuSince = this.step;
            this.menuBpm = target;
            this.menuMix = MENU_MIX[topic] || MENU_MIX.all;
            this.menuBlend = 0;
            return;
        }
        // Выбор должен продержаться долю. Листание не ставим в очередь.
        if (map !== this.menuCandidate || topic !== this.menuNextTopic) {
            this.menuCandidate = map;
            this.menuNextTopic = topic;
            this.menuSince = this.step;
        }
        if (this.step % 4 === 0 && this.step - this.menuSince >= 4) {
            if(this.menuMap!==map&&!this._pendMode&&!this.isMusicMuted){
                const t=this.ctx.currentTime,g=this.musicGain.gain;
                g.cancelScheduledValues(t);
                g.setValueAtTime(g.value,t);
                g.linearRampToValueAtTime(.68*this.musicVolume,t+.095);
                g.linearRampToValueAtTime(this.musicVolume,t+.58);
            }
            this.menuMap = map;
            if (topic !== this.menuTopic) {
                this.menuTopic = topic;
                this.menuFrom = this.menuMix;
                this.menuBlend = 4;
            }
        }
        // За одну четверть переносим акценты. Уже звучащие ноты затухают сами.
        if (this.menuBlend) {
            const to = MENU_MIX[this.menuTopic] || MENU_MIX.all;
            this.menuBlend--;
            const t = 1 - this.menuBlend / 4, k = t * t * (3 - 2 * t);
            this.menuMix = this.menuBlend ? this.menuFrom.map((v, i) => v + (to[i] - v) * k) : to;
        }
        if (this.menuMap !== map || this.menuTopic !== topic) return;
        const delta = target - this.menuBpm;
        this.menuBpm += Math.sign(delta) * Math.min(Math.abs(delta), 1.5);
    },

    // Смена музыки: плавное затухание старой и мягкое вступление новой
    setMode(newMode, opts) {
        if(newMode==='game'&&this._inSky)newMode='sky';
        const eff = this._pendMode || this.mode;
        if(eff===newMode&&(!this._pendMode||this._pendMode!==this.mode))return;
        // При быстрой смене экрана сброс таймера не отменяет поставленные
        // в очередь удары. Снимаем только те, которые ещё не прозвучали.
        if(this._bridge){
            const now=this.ctx.currentTime;
            for(const [source,start] of this._bridge)if(start>now)source.stop(now);
            this._bridge=null;
        }
        clearTimeout(this._fadeT);
        if(eff===newMode){
            this._pendMode=null;this._stopAt=0;this._fadeIn();
            return;
        }
        const smooth = this.ctx && this.musicGain && this.ctx.state === 'running' && !this.isMusicMuted;
        if (!smooth) {
            const wasFading = !!this._pendMode; this._pendMode = null; this._stopAt = 0;
            this.mode = newMode; this.step = 0; this.stopMusic(); this.startMusicLoop();
            if (wasFading) this._fadeIn();
            return;
        }
        // музыкальная смена «в долю»: старая музыка доигрывает до ближайшей сильной доли (не дольше ~0,6 с),
        // в энергичных режимах — короткая барабанная сбивка, на долю — мягкая тарелка; новая музыка вступает
        // ровно в эту долю, без паузы, и за ~0,6 с набирает полную громкость. Хвосты старых нот звучат естественно.
        const ac = this.ctx, nowT = ac.currentTime, from = this.mode;
        const d = this._modeStep(from).d, per = d > 0.25 ? 1 : (d > 0.15 ? 2 : 4);
        let T = Math.max(this.nextNoteTime || nowT, nowT + 0.02), st = this.step;
        while (st % per !== 0) { T += d; st++; }
        if (T - nowT < 0.09) T += d * per;
        if (T - nowT > 0.65) T = nowT + 0.65;
        const energetic = (m) => m === 'sky' || m === 'menu' || m === 'game' || m === 'shop' || m === 'victory' || m === 'tutorial';
        const calm = (m) => m === 'profile' || m === 'library' || m === 'quiz' || m === 'death';
        const kind = newMode === 'workshop' || from === 'workshop' ? 'ws' : (energetic(from) && energetic(newMode) ? 'ee' : (energetic(from) && calm(newMode) ? 'ec' : (calm(from) && energetic(newMode) ? 'ce' : 'cc')));
        this._pendMode = newMode; this._stopAt = T;
        const g = this.musicGain.gain, vol = this.musicVolume;
        // громкость: в спокойную музыку — старая уходит глубже и новая вступает мягче и дольше; в бодрую — короткий провал
        const dip = { ee: 0.55, ws: 0.5, ec: 0.3, ce: 0.5, cc: 0.35 }[kind], back = { ee: 0.6, ws: 0.7, ec: 1.3, ce: 0.7, cc: 1.2 }[kind];
        g.cancelScheduledValues(nowT); g.setValueAtTime(Math.max(0.0001, g.value), nowT);
        g.linearRampToValueAtTime(vol * Math.max(dip, kind === 'ee' ? 0.8 : dip + 0.1), T); g.linearRampToValueAtTime(vol * dip, T + 0.05); g.linearRampToValueAtTime(vol, T + back);
        try {
            const out = this.musicGain, bridge=this._bridge=[];
            const hit = (t, type, freq, v, dur, q, f2) => {   // шумовой удар (малый барабан / тарелка / «вжух»)
                const ns = ac.createBufferSource(), fl = ac.createBiquadFilter(), gg = ac.createGain();
                ns.buffer = this._iceNoise(); fl.type = type; fl.frequency.value = freq; fl.frequency.setValueAtTime(freq, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
                if (q) { fl.Q.value = q; fl.Q.setValueAtTime(q, t); }
                gg.gain.value = 0.0001; gg.gain.setValueAtTime(0.0001, t); gg.gain.linearRampToValueAtTime(v, t + 0.004); gg.gain.exponentialRampToValueAtTime(0.001, t + dur);
                ns.connect(fl); fl.connect(gg); gg.connect(out); ns.start(t); ns.stop(t + dur + 0.02); bridge.push([ns,t]);
            };
            const tone = (t, type, fr, v, att, dur, f2) => {
                const o = ac.createOscillator(), gg = ac.createGain();
                o.type = type; o.frequency.value = fr; o.frequency.setValueAtTime(fr, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur * 0.8);
                gg.gain.value = 0.0001; gg.gain.setValueAtTime(0.0001, t); gg.gain.linearRampToValueAtTime(v, t + att); gg.gain.exponentialRampToValueAtTime(0.001, t + dur);
                o.connect(gg); gg.connect(out); o.start(t); o.stop(t + dur + 0.02); bridge.push([o,t]);
            };
            const kick = (t, v) => tone(t, 'sine', 120, v, 0.004, 0.24, 45);
            const swell = (t, v) => {   // мягкий аккорд в тональности новой музыки — «мостик» между мелодиями
                const r = this._rootOf(newMode) * 2;
                [[r, 1], [r * 1.5, 0.6], [r * 2, 0.45]].forEach(([f, k]) => tone(t, 'sine', f, v * k, 0.18, 1.6));
                let fn = this._firstNote(newMode, 1) * 2; while (fn > 1100) fn /= 2; tone(t + 0.05, 'sine', fn, v * 0.35, 0.01, 0.9);   // первая нота новой мелодии — колокольчиком
            };
            if (kind === 'ee') {
                const sd = Math.min(d, 0.11);
                for (let k = 3; k >= 1; k--) { const t = T - k * sd; if (t > nowT + 0.005) hit(t, 'bandpass', 1800, 0.08 + (3 - k) * 0.05, 0.09, 0.9); }   // сбивка
                hit(T, 'highpass', 5200, 0.16, 0.9);   // тарелка в долю
                kick(T, 0.5);
            } else if (kind === 'ws') {
                // мастерская: трещотка ключа перед долей, «тук» и лёгкий лязг в долю
                for (let k = 0; k < 4; k++) { const t = T - 0.2 + k * 0.045; if (t > nowT + 0.005) hit(t, 'bandpass', 3200 + k * 150, 0.1, 0.025, 6); }
                kick(T, 0.42); tone(T, 'sine', 1530, 0.03, 0.002, 0.35); tone(T, 'sine', 2390, 0.02, 0.002, 0.25);
                hit(T, 'highpass', 6000, 0.07, 0.6);
            } else if (kind === 'ec') {
                hit(Math.max(nowT + 0.01, T - 0.35), 'bandpass', 900, 0.05, 0.4, 0.7, 4000);   // лёгкий «вжух» вверх
                hit(T, 'highpass', 6500, 0.07, 1.4);   // мягкая тарелка
                swell(T, 0.07);
            } else if (kind === 'ce') {
                hit(Math.max(nowT + 0.01, T - 0.5), 'bandpass', 600, 0.06, 0.5, 0.8, 5000);   // «вжух» разгона
                kick(T, 0.45); hit(T, 'highpass', 5200, 0.12, 0.8);
            } else {
                hit(T, 'highpass', 6500, 0.06, 1.3);
                swell(T, 0.06);
            }
        } catch (e) {}
        this._fadeT = setTimeout(() => {
            this._bridge=null;
            const m = this._pendMode; this._pendMode = null; this._stopAt = 0; if (!m) return;
            this.mode = m; this.step = 0; this._nextStartAt = T; this.stopMusic(); this.startMusicLoop();
        }, Math.max(0, (T - nowT) * 1000 - 70));
    },
    // длина шага и высота музыки режима (в игре — с учётом сложности, ускорения и замедления)
    _quizBeat() { return collected?.quiz?.blitz ? .255 : .30; },
    _modeStep(m) {
        if (m === 'sky') return {d:this._skyBeat(),p:1};
        if (m === 'profile') return { d: 60 / 96 / 2, p: 1 };
        if (m === 'tutorial') return { d: TUTORIAL_NOTE_STEP, p: 1 };
        let d = m === 'game' ? 0.185 : (m === 'death' ? 0.56 : (m === 'victory' ? 0.2 : (m === 'quiz' ? this._quizBeat() : (m === 'shop' ? 0.19 : (m === 'library' ? 0.34 : (m === 'menu' ? 15 / (this.menuBpm || this.menuTarget()) : (m === 'workshop' ? 0.2 : (m === 'think' ? this._thinkD() : 0.29)))))))), p = 1;
        if (m === 'game') {
            try { const diff = getDifficultyMultipliers(); if (diff.musicTempoMult) { const rate=this._tmS || diff.musicTempoMult; d /= rate; p *= rate; } } catch (e) {}
            const sf = this.speedFactor || 1; d /= sf; p *= sf;
        }
        return { d, p };
    },
    // нота мелодии режима на шаге s (0 — пауза)
    // У вступлений остаётся исходная мелодия. Меняем только ответы на следующих кругах.
    victoryAnswers: [
        [523.25,659.25,783.99,0,880,783.99,698.46,0,587.33,659.25,783.99,0,659.25,0,587.33,0],
        [523.25,659.25,783.99,1046.5,880,0,698.46,880,783.99,587.33,493.88,587.33,523.25,659.25,783.99,0],
        [523.25,0,659.25,783.99,880,0,783.99,698.46,587.33,0,493.88,587.33,523.25,0,392,0]
    ],
    _victoryNote(s) {
        const turn = Math.floor(s / 16) % 4;
        return (turn ? this.victoryAnswers[turn - 1] : this.victoryMelody)[s % 16];
    },
    shopReply: [659.25,783.99,880,0,1046.5,880,659.25,0,698.46,880,783.99,698.46,587.33,0,493.88,0],
    shopChime: [783.99,659.25,880,587.33],
    _shopNote(s) {
        const turn = Math.floor(s / 16) % 4;
        return (turn === 3 ? this.shopReply : turn === 1 ? this.shopMelody2 : this.shopMelody)[s % 16];
    },
    libReply: [0,1,2,3,1,2,0,1],
    _libraryNote(s) {
        const arp = s % 64 >= 40 && s % 16 >= 8 ? this.libReply : this.libArp;
        return this.libChords[Math.floor(s / 8) % 4][arp[s % 8]];
    },
    wsReply: [329.63,0,392,493.88,587.33,493.88,392,0],
    _workshopNote(s) {
        return (s % 64 >= 56 ? this.wsReply : this.wsLead[Math.floor(s / 8) % 4])[s % 8];
    },
    menuReply: [523.25,0,659.25,0,783.99,0,659.25,523.25,587.33,0,783.99,0,659.25,0,329.63,0],
    _menuNote(s) {
        return (s % 128 >= 112 ? this.menuReply : this.menuLead[Math.floor(s / 16) % 4])[s % 16];
    },
    cityReply: [261.63,329.63,392,523.25,587.33,523.25,329.63,261.63],
    cityTurn: [349.23,440,523.25,698.46,783.99,698.46,523.25,392],
    _cityBar(s) {
        if (s % 128 >= 112 && s % 128 < 120) return this.cityTurn;
        if (s % 64 >= 56) return this.cityReply;
        return this.gameArp4[Math.floor(s / 8) % 4];
    },
    _melodyAt(m, s, p) {
        const s16 = s % 16, ph = Math.floor(s / 16) % 2;
        let f = 0;
        if (m === 'menu') f = routeScore.note(s,true) ?? this._menuNote(s);
        else if (m === 'tutorial') f = this.tutorialLead[Math.floor(s / 16) % this.tutorialLead.length][s16];
        else if (m === 'profile') f = this.profileLead[s % 64];
        else if (m === 'shop') f = this._shopNote(s);
        else if (m === 'sky') f = this._skyNote(s);
        else if (m === 'quiz') f = (ph ? this.quizMelody2 : this.quizMelody)[s16];
        else if (m === 'library') f = this._libraryNote(s);
        else if (m === 'victory') f = this._victoryNote(s);
        else if (m === 'death') f = this.deathMelody[s % this.deathMelody.length];
        else if (m === 'game') f = routeScore.note(s,false) ?? this._cityBar(s)[s % 8];
        else if (m === 'workshop') f = this._workshopNote(s);
        else if (m === 'think') { const T = this._thinkSet(); f = T.ch[Math.floor(s / 8) % 4][[0, 2, 1, 2][s % 4]] * 2; }
        return f ? f * (p || 1) : 0;
    },
    _firstNote(m, p) {
        for (let s = 0; s < 4; s++) { const f = this._melodyAt(m, s, p); if (f) return f; }
        return 440;
    },
    _rootOf(m) { return { sky: this._skyLeg===3?110:146.83, profile: 98, think: 130.81, workshop: 110.00, library: 146.83, menu: 146.83, game: 146.83, shop: 130.81, victory: 130.81, tutorial: this.tutorialRoots[0], quiz: 110.00, death: 110.00 }[m] || 130.81; },
    _modeTone(m) { return { sky:'bell', profile: 'soft', library: 'soft', shop: 'pluck', game: 'pluck', victory: 'brass', tutorial: 'pluck', quiz: 'soft', death: 'soft' }[m] || 'tri'; },
    _transNote(t, f, dur, tone, last) {
        const ctx = this.ctx;
        if (!this._stingGain) { this._stingGain = ctx.createGain(); this._stingGain.connect(this.master || ctx.destination); }
        this._stingGain.gain.setValueAtTime(this.isMusicMuted ? 0 : this.musicVolume, ctx.currentTime);
        const mk = (type, fr, vol, d, att) => {
            const o = ctx.createOscillator(), gg = ctx.createGain(), lp = ctx.createBiquadFilter();
            o.type = type; o.frequency.setValueAtTime(fr, t); lp.type = 'lowpass'; lp.frequency.setValueAtTime(tone === 'brass' ? 3200 : 2400, t);
            gg.gain.setValueAtTime(0.0001, t); gg.gain.linearRampToValueAtTime(vol, t + att); gg.gain.exponentialRampToValueAtTime(0.001, t + d);
            o.connect(lp); lp.connect(gg); gg.connect(this._stingGain); o.start(t); o.stop(t + d + 0.03);
        };
        const v = last ? 1.1 : 1;
        if (tone === 'brass') { mk('triangle', f, 0.3 * v, dur, 0.012); mk('square', f, 0.045 * v, dur * 0.8, 0.012); }
        else if (tone === 'pluck') { mk('triangle', f, 0.3 * v, dur, 0.006); mk('sine', f * 2, 0.07 * v, dur * 0.5, 0.006); }
        else if (tone === 'tri') { mk('triangle', f, 0.42 * v, dur, 0.03); }
        else if (tone === 'soft') { mk('triangle', f, 0.28 * v, dur * 1.3, 0.04); }
        else { mk('sine', f, 0.28 * v, dur * 1.2, 0.008); mk('triangle', f * 2, 0.06 * v, dur * 0.7, 0.008); mk('sine', f * 3.01, 0.025 * v, dur * 0.4, 0.004); }   // колокольчик
    },
    _transSparkle(t, p) {   // россыпь искорок поверх последней ноты (лавка, рулетка)
        [1567.98, 2093.00, 2637.02, 3135.96].forEach((f, i) => this._transNote(t + 0.05 + i * 0.045, f * p, 0.18, 'bell', false));
    },
    // какая музыка должна звучать по тому, что сейчас на экране (null — не трогаем: открыто окно со своей музыкой)
    _wantMode() {
        if (window.BuboTutorial?.musicActive) return 'tutorial';
        const vis = (id) => { const el = document.getElementById(id); return !!(el && !el.classList.contains('hidden') && el.offsetParent !== null); };
        if (['shopModal', 'rouletteModal', 'rulesModal', 'settingsModal', 'gameOverModal', 'winModal', 'bootLoader'].some(vis)) return null;
        const ss = document.getElementById('startScreen');
        if (ss && !ss.classList.contains('hidden')) return 'menu';
        if(this._inQuestion)return 'quiz';
        return this._inSky?'sky':'game';
    },
    // страховка от «застревания»: потерянный таймер перехода, не та музыка для экрана, громкость, упавшая в ноль
    _watchdog() {
        try {
            if (!this.ctx || this.ctx.state !== 'running') return;
            const t = this.ctx.currentTime;
            // Часы контекста не идут, пока вкладка спит. Дожидаемся затухания
            // погоды и выключаем оба шума и модуляторы до следующей грозы.
            const wx=this._wx;
            if(wx?.retireAt && t>=wx.retireAt){
                clearTimeout(wx.dropTimer);
                for(const source of wx.sources)source.stop();
                wx.rg.disconnect();wx.wg.disconnect();
                this._wx=null;
            }
            if (this._stopAt && !this._pendMode) this._stopAt = 0;
            if (this._pendMode && this._stopAt && t > this._stopAt + 1.5) {   // таймер перехода потерялся (вкладка спала) — доводим переход сами
                clearTimeout(this._fadeT);
                this._bridge=null;
                const m = this._pendMode; this._pendMode = null; this._stopAt = 0;
                this.mode = m; this.step = 0; this.stopMusic(); this.startMusicLoop(); this._fadeIn();
                return;
            }
            if (this._pendMode) return;
            if (performance.now() < (this._silentUntil || 0)) return;   // пауза после крушения — так задумано
            if (!this.musicTimer && !(window.__musicHold && document.getElementById('bootLoader'))) { this.startMusicLoop(); return; }   // музыка остановилась и не запустилась снова
            const want = this._wantMode();
            if (want && this.mode !== want && (this.mode === 'sky' || this.mode === 'menu' || this.mode === 'game' || this.mode === 'library' || this.mode === 'workshop' || this.mode === 'quiz' || this.mode === 'shop' || this.mode === 'tutorial')) {
                this.setMode(want, { fade: true });
                return;
            }
            const g = this.musicGain && this.musicGain.gain;
            if (g && !this.isMusicMuted && this.musicVolume > 0.03 && g.value < this.musicVolume * 0.05) {
                this._lowN = (this._lowN || 0) + 1;
                if (this._lowN >= 2) { this._lowN = 0; this._fadeIn(); }   // громкость «залипла» внизу — плавно возвращаем
            } else this._lowN = 0;
        } catch (e) {}
    },
    _fadeIn() {
        try {
            const now = this.ctx.currentTime, g = this.musicGain.gain;
            g.cancelScheduledValues(now); g.setValueAtTime(Math.max(0.0001, g.value), now); g.linearRampToValueAtTime(this.isMusicMuted ? 0 : this.musicVolume, now + 0.8);
        } catch (e) {}
    },

    stopMusic() {
        this.stopSingers();
        if (this.musicTimer) {
            clearTimeout(this.musicTimer);
            this.musicTimer = null;
        }
    },

    // Шумовой «свист» с плавным движением частоты — основа звуков ускорения, замедления и сжатия труб (идёт по шине эффектов, музыка ни при чём)
    _whoosh(t, dur, f0, f1, vol) {
        const ctx = this.ctx;
        // белый шум готовим один раз (3 с) и берём из него случайный кусок — раньше шум генерировался заново на каждый подбор
        if (!this._whiteBuf || this._whiteBuf.sampleRate !== ctx.sampleRate) {
            const wb = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 3), ctx.sampleRate), wd = wb.getChannelData(0);
            for (let i = 0; i < wd.length; i++) wd[i] = Math.random() * 2 - 1;
            this._whiteBuf = wb;
        }
        const src = ctx.createBufferSource(); src.buffer = this._whiteBuf;
        const wOff = Math.random() * Math.max(0, 3 - dur - 0.05);
        const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.3;
        bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + dur);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.25);
        g.gain.exponentialRampToValueAtTime(0.001, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.01);
        src.connect(bp); bp.connect(g); g.connect(this.sfxGain || ctx.destination);
        src.start(t, wOff); src.stop(t + dur + 0.02);
    },
    _glide(t, dur, f0, f1, vol, type) {
        const ctx = this.ctx, osc = ctx.createOscillator(), g = ctx.createGain();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(f0, t); osc.frequency.exponentialRampToValueAtTime(f1, t + dur);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.01);
        osc.connect(g); g.connect(this.sfxGain || ctx.destination);
        osc.start(t); osc.stop(t + dur + 0.02);
    },
    // Мягкий звук перехода скорости: два чуть расстроенных треугольных тона + тихая октава ниже, всё за фильтром низких частот.
    // Плавно нарастает, тон медленно едет вверх или вниз всё время, пока меняется скорость игры, и мягко затихает
    _sweepPad(t, dur, f0, f1, vol, cut) {
        const ctx = this.ctx;
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.4;
        lp.frequency.setValueAtTime(cut, t);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + Math.min(0.4, dur * 0.25));
        g.gain.setValueAtTime(vol, t + dur * 0.55);
        g.gain.linearRampToValueAtTime(0.0001, t + dur);
        lp.connect(g); g.connect(this.sfxGain || ctx.destination);
        [[1, 'triangle', 1], [1.007, 'triangle', 0.8], [0.5, 'sine', 0.7]].forEach(([m, type, k]) => {
            const osc = ctx.createOscillator(), og = ctx.createGain();
            osc.type = type; og.gain.value = k;
            osc.frequency.setValueAtTime(f0 * m, t);
            osc.frequency.exponentialRampToValueAtTime(f1 * m, t + dur * 0.85);
            osc.connect(og); og.connect(lp);
            osc.start(t); osc.stop(t + dur + 0.05);
        });
    },
    _ensureWindBuf() {
        const ctx = this.ctx;
        if (!ctx) return;
        if (!this._windBuf || this._windBuf.sampleRate !== ctx.sampleRate) {
            const nb = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 4), ctx.sampleRate), dd = nb.getChannelData(0);
            for (let i = 0; i < dd.length; i++) dd[i] = Math.random() * 2 - 1;
            this._windBuf = nb;
        }
    },
    // Полоса шума с плавным движением частоты — «ветер»: мягкое нарастание, удержание и затухание без щелчков
    _noiseBand(t, dur, f0, f1, q, vol, att, output = this.sfxGain) {
        const ctx = this.ctx;
        this._ensureWindBuf();
        const src = ctx.createBufferSource(); src.buffer = this._windBuf; src.loop = true;
        const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q;
        bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + dur);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * att);
        g.gain.setValueAtTime(vol, t + Math.max(dur * att, dur * 0.7)); g.gain.linearRampToValueAtTime(0.0001, t + dur);
        src.connect(bp); bp.connect(g); g.connect(output || ctx.destination);
        src.start(t, Math.random() * 3); src.stop(t + dur + 0.04);
    },
    // Тон с одновременным сдвигом высоты и тембра (фильтр открывается/закрывается) — «гул оборотов» или «тормозящая плёнка»
    _toneSweep(t, dur, f0, f1, cut0, cut1, vol, type, att) {
        const ctx = this.ctx, osc = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
        osc.type = type || 'sawtooth';
        osc.frequency.setValueAtTime(f0, t); osc.frequency.exponentialRampToValueAtTime(f1, t + dur);
        lp.type = 'lowpass'; lp.Q.value = 0.7;
        lp.frequency.setValueAtTime(cut0, t); lp.frequency.exponentialRampToValueAtTime(cut1, t + dur);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * att);
        g.gain.setValueAtTime(vol, t + Math.max(dur * att, dur * 0.65)); g.gain.linearRampToValueAtTime(0.0001, t + dur);
        osc.connect(lp); lp.connect(g); g.connect(this.sfxGain || ctx.destination);
        osc.start(t); osc.stop(t + dur + 0.05);
    },
    rotorPulse(t,pitch,volume,strong) {
        this._ensureWindBuf();
        const c=this.ctx, noise=c.createBufferSource(), hum=c.createOscillator(), bp=c.createBiquadFilter();
        const dur=.21;
        noise.buffer=this._windBuf;
        bp.type='bandpass';bp.Q.value=1.1;bp.frequency.value=310*pitch;
        hum.frequency.value=99*pitch;
        noise.connect(bp);
        for(const [src,level] of [[bp,.031],[hum,strong?.007:.004]]){
            const g=c.createGain();
            g.gain.setValueAtTime(0,t);
            g.gain.linearRampToValueAtTime(level*volume,t+.055);
            g.gain.linearRampToValueAtTime(0,t+dur);
            src.connect(g);g.connect(this.sfxGain);
        }
        noise.start(t,Math.random()*Math.max(0,noise.buffer.duration-dur-.01),dur);
        hum.start(t);hum.stop(t+dur+.01);
    },
    playPipesHeat() {     // «Опасные трубы» включились: глухой «вух» поджига газа, короткая тревожная двухнотная сирена и треск огня
        try {
            if (!this.ctx || this.ctx.state !== 'running') return; const t = this.ctx.currentTime + 0.02;
            this._noiseBand(t, 0.45, 180, 1100, 0.8, 0.13, 0.12);               // поджиг: «вух»
            this._toneSweep(t, 0.38, 120, 42, 500, 160, 0.09, 'sine', 0.05);     // низкий удар пламени
            this._toneSweep(t + 0.16, 0.16, 622, 622, 2200, 1600, 0.035, 'triangle', 0.15);   // тревога: «ти-ту»
            this._toneSweep(t + 0.34, 0.24, 466, 440, 2000, 900, 0.035, 'triangle', 0.12);
            this._crackle(t + 0.2, 0.6, 2200, 3600, 0.05, 1.5);                 // потрескивание огня
        } catch (e) {}
    },
    playPipesCool() {     // эффект кончился: короткое «пшш» пара и мягкий светлый звон облегчения
        try {
            if (!this.ctx || this.ctx.state !== 'running') return; const t = this.ctx.currentTime + 0.02;
            this._noiseBand(t, 0.55, 3400, 1400, 1.2, 0.06, 0.08);
            this._toneSweep(t + 0.18, 0.3, 523, 523, 2600, 1800, 0.03, 'triangle', 0.1);
            this._toneSweep(t + 0.32, 0.5, 784, 784, 3000, 1800, 0.028, 'triangle', 0.08);
        } catch (e) {}
    },
    playQuizFeedback(ok) {
        if (this.ctx?.state !== 'running' || this.isSfxMuted || !this.sfxVolume || document.hidden) return;
        const t = this.ctx.currentTime;
        if (ok) {
            this._toneSweep(t,.115,659,659,2800,1850,.11,'sine',.006);
            this._toneSweep(t+.071,.18,988,988,3200,2100,.094,'sine',.008);
        } else {
            this._toneSweep(t,.16,392,293.66,1450,840,.11,'triangle',.012);
        }
    },
    // Синтезированные звуки монет и кассы.
    // Два фрагмента в одном WAV. Загрузка не блокирует старт и не запускает звук.
    prepareCoins() {
        const c = this.ctx;
        if (!c || this._coinBuffer || this._coinLoading || performance.now() < this._coinRetry) return;
        this._coinLoading = true;
        fetch('assets/audio/coins.wav?v=metal-1')
            .then(r => { if (!r.ok) throw Error('coins'); return r.arrayBuffer(); })
            .then(data => c.decodeAudioData(data))
            .then(buffer => { this._coinBuffer = buffer; })
            .catch(() => { this._coinRetry = performance.now() + 5000; })
            .finally(() => { this._coinLoading = false; });
    },
    playCoin(deposit = false, volume = 1) {
        const c = this.ctx;
        if (c?.state !== 'running' || this.isSfxMuted || !this.sfxVolume || document.hidden) return;
        const t = c.currentTime;
        if (!deposit) {
            const gap = t - this._lastCoin;
            if (gap >= 0 && gap < .085) return;
            this._lastCoin = t;
        }
        if (!this._coinBuffer) {
            this.prepareCoins();
            this._toneSweep(t, .09, 1950, 1740, 3100, 2200, .037*volume, 'sine', .003);
            return;
        }
        const src = c.createBufferSource(), gain = c.createGain();
        src.buffer = this._coinBuffer;
        gain.gain.value = (deposit ? .67 : .72)*volume;
        src.connect(gain);
        gain.connect(this.sfxGain);
        src.start(t, deposit ? .25 : 0, deposit ? .57 : .25);
    },
    // Загружаем короткие записи только на нужной карте. Загрузка никогда
    // не запускает звук сама. Иначе при медленной сети крякнет уже в меню.
    _lakeBuffers:new Map(),
    _lakeVoices:new Set(),
    prepareLake(){
        const c=this.ctx;
        if(!c||tutorialSession||this.isSfxMuted||!this.sfxVolume)return;
        const names=route.current===0?['cat','siren','heli']:route.current===3?['duck','owl','lake','wolf']:route.current===2?['lake']:[];
        for(const name of names){
            if(this._lakeBuffers.has(name))continue;
            this._lakeBuffers.set(name,null);
            fetch('assets/audio/'+name+'.wav?v=0.21.3')
                .then(r=>{if(!r.ok)throw Error('audio');return r.arrayBuffer()})
                .then(data=>c.decodeAudioData(data))
                .then(buffer=>this._lakeBuffers.set(name,buffer))
                .catch(()=>this._lakeBuffers.delete(name));
        }
    },
    stopLake(){
        for(const voice of this._lakeVoices){
            const {src,gain}=voice;
            voice.interrupted=true;
            const t=src.context.currentTime;
            gain.gain.cancelScheduledValues(t);
            gain.gain.setTargetAtTime(0,t,.009);
            src.stop(t+.055);
        }
        this._lakeVoices.clear();
    },
    _catTake: -1,
    playLake(kind,offset=0,patrol=null,replyAt=0) {
        const c=this.ctx;
        if(c?.state!=='running'||this.isSfxMuted||!this.sfxVolume||document.hidden||
            !gameActive||waitingFirstTap||flightHeld||tutorialSession||deathFreeze)return;
        const sky=SkyFlight.current();
        if(sky&&!SkyArt.mapVisible(sky))return;
        if(kind==='cat'||kind==='siren'||kind==='heli'){if(route.current!==0)return}
        else if(route.current!==3&&!(route.current===2&&kind==='splash'))return;
        const name=kind==='reply'?'duck':kind==='splash'?'lake':kind;
        const buffer=this._lakeBuffers.get(name);
        if(!buffer){this.prepareLake();return}
        const src=c.createBufferSource(),gain=c.createGain(),v={src,gain};
        src.buffer=buffer;
        // Кряканье совпадает с двумя поворотами клюва. Второй зов тише и ниже.
        const level={duck:.073,reply:.052,owl:.042,splash:.095,cat:replyAt ? .029 : .041,wolf:.049,siren:.019,heli:.054}[kind];
        const rate=kind==='reply'?.89:1;
        src.playbackRate.value=(kind==='heli'||kind==='siren')?1:rate*(.974+Math.random()*.052);
        if(kind==='cat'){
            // Та же запись в трёх интонациях. Ответ планируем на аудиочасах:
            // он тоже принадлежит _lakeVoices и снимается при паузе.
            if(replyAt)src.playbackRate.value=.945;
            else{
                this._catTake=(this._catTake+1)%3;
                if(this._catTake===1){
                    src.playbackRate.setValueAtTime(.94,c.currentTime);
                    src.playbackRate.linearRampToValueAtTime(1.025,c.currentTime+.56);
                    src.playbackRate.linearRampToValueAtTime(.89,c.currentTime+1.24);
                }else if(this._catTake===2){
                    src.playbackRate.value=1.095;
                    this.playLake('cat',0,null,c.currentTime+buffer.duration/1.095+.26);
                }
            }
        }
        if(offset>0){
            gain.gain.setValueAtTime(0,c.currentTime);
            gain.gain.linearRampToValueAtTime(level,c.currentTime+.14);
        }else gain.gain.value=level;
        if(kind==='siren'){
            const path=patrol||[[0,0,1],[buffer.duration,1,1]];
            const pan=c.createStereoPanner?.(),now=c.currentTime;
            // После паузы находим позицию в записи по уже сыгранным участкам.
            let played=0;
            for(let i=1;i<path.length;i++){
                const [a,x,r]=path[i-1],[b,y,s]=path[i];
                const dt=Math.max(0,Math.min(b-a,offset-a)),u=dt/(b-a);
                const rate=r+(s-r)*u;
                played+=dt*(r+rate)/2;
                if(offset>=b)continue;
                if(offset>=a){
                    src.playbackRate.setValueAtTime(rate,now);
                    pan?.pan.setValueAtTime(-.67+1.34*(x+(y-x)*u),now);
                }
                src.playbackRate.linearRampToValueAtTime(s,now+b-offset);
                pan?.pan.linearRampToValueAtTime(-.67+1.34*y,now+b-offset);
            }
            offset=played;
            if(pan){src.connect(pan);pan.connect(gain)}else src.connect(gain);
        }else src.connect(gain);
        gain.connect(this.sfxGain);
        // Два приглушённых отражения от фасадов. Общая громкость гасит и хвост при паузе.
        const city=kind==='cat'||kind==='siren';
        if(city){
            const wall=c.createBiquadFilter();
            wall.type='lowpass';wall.frequency.value=1850;
            src.connect(wall);
            for(const [delay,amount] of [[.107,.17],[.218,.078]]){
                const path=c.createDelay(.3),wet=c.createGain();
                path.delayTime.value=delay;wet.gain.value=amount;
                wall.connect(path);path.connect(wet);wet.connect(gain);
            }
        }
        src.onended=()=>{
            const release=()=>{this._lakeVoices.delete(v);src.disconnect();gain.disconnect()};
            if(city)setTimeout(release,260);else release();
        };
        this._lakeVoices.add(v);
        src.start(replyAt,offset);
        return v;
    },
    playFrost(kind,hit=0) {
        if(this.ctx?.state!=='running'||this.isSfxMuted||this.sfxVolume===0)return;
        const t=this.ctx.currentTime;
        const chime=(d,p,v,len)=>{
            const o=this.ctx.createOscillator(),a=this.ctx.createGain();
            o.type='sine';o.frequency.value=p;
            a.gain.setValueAtTime(.0001,t+d);
            a.gain.linearRampToValueAtTime(v,t+d+.006);
            a.gain.exponentialRampToValueAtTime(.0001,t+d+len);
            o.connect(a);a.connect(this.sfxGain||this.ctx.destination);
            o.start(t+d);o.stop(t+d+len+.01);
        };
        if(kind==='ready'){
            chime(0,587,.056,.23);chime(.09,880,.046,.24);
        }else if(kind==='snow'){
            this._noiseBand(t,.135,1460,310,1,.132,.065);
            this._toneSweep(t,.115,230,97,1350,420,.065,'sine',.10);
            chime(.045,1175,.046,.41);chime(.08,1760,.024,.37);
        }else if(kind==='tap'){
            const p=hit===1?784:988;
            chime(0,p,.061,.27);chime(.008,p*2.013,.028,.14);
            this._noiseBand(t,.054,1930,620,1.15,.095,.07);
        }else if(kind==='crack'){
            this._noiseBand(t,.063,2390,950,1.35,.112,.062);
            this._toneSweep(t,.083,961,631,3200,1300,.048,'triangle',.04);
            chime(.024,1175,.045,.36);
        }else if(kind==='burst'){
            this._noiseBand(t,.123,3120,1140,1.55,.085,.08);
            [1568,2349,1976,1175,3136].forEach((p,i)=>chime(i*.034,p,.046-i*.005,.51-i*.032));
        }
    },
    playIceChip() {
        if (this.ctx?.state !== 'running' || this.isSfxMuted) return;
        const t = this.ctx.currentTime;
        this._noiseBand(t,.045,4100,850,1,.32,.025);
        this._noiseBand(t+.032,.055,6200,2200,2,.17,.04);
        this._toneSweep(t,.07,1700,940,3800,1700,.042,'triangle',.02);
    },
    playIceHeartbeat() {
        if (this.ctx?.state !== 'running' || this.isSfxMuted) return;
        this._toneSweep(this.ctx.currentTime,.13,175,70,480,165,.23,'triangle',.06);
    },
    playTokenContact(kind) {
        if(this.ctx?.state!=='running'||this.isSfxMuted||this.sfxVolume===0)return;
        const t=this.ctx.currentTime;
        if(kind==='sink'){
            this._toneSweep(t,.16,440,156,1850,640,.046,'sine',.065);
            this._toneSweep(t+.06,.135,263,112,1440,510,.029,'sine',.075);
        }else if(kind==='rim'){
            this._toneSweep(t,.071,281,173,1240,670,.064,'triangle',.04);
            this._toneSweep(t+.022,.123,523,795,2300,1600,.047,'sine',.065);
        }else if(kind==='fire'){
            this._noiseBand(t,.133,2100,450,1.25,.12,.046);
            this._toneSweep(t,.105,270,99,1300,550,.084,'triangle',.046);
            this._noiseBand(t+.041,.06,3100,1520,1.42,.057,.03);
        }else{
            this._toneSweep(t,.094,432,740,1900,2400,.067,'sine',.05);
            this._toneSweep(t+.052,.105,626,1030,2100,3200,.042,'sine',.06);
        }
    },
    playJetCharge(seconds) {
        if (!this.ctx || this.ctx.state!=='running') return;
        const t=this.ctx.currentTime;
        this._noiseBand(t,seconds,145,890,1.5,.085,.8);
        this._toneSweep(t,seconds,100,260,1900,2400,.022,'sine',.72);
    },
    playWaterStart() {    // «Водонапор» включился: в трубах зашумела вода — нарастающий плеск и бульканье
        try {
            if (!this.ctx || this.ctx.state !== 'running') return; const t = this.ctx.currentTime + 0.02;
            this._noiseBand(t, 1.2, 350, 1300, 0.9, 0.12, 0.5);
            for (let i = 0; i < 6; i++) { const tt = t + 0.15 + i * 0.12 + Math.random() * 0.05, f = 300 + Math.random() * 500; this._toneSweep(tt, 0.09, f, f * 1.9, 1800, 2600, 0.035, 'sine', 0.2); }
        } catch (e) {}
    },
    playWaterEnd() {      // вода стихает: шум уходит вниз, последние капли
        try {
            if (!this.ctx || this.ctx.state !== 'running') return; const t = this.ctx.currentTime + 0.02;
            this._noiseBand(t, 1.1, 1300, 300, 0.9, 0.08, 0.1);
            for (let i = 0; i < 3; i++) { const tt = t + 0.5 + i * 0.22, f = 900 + Math.random() * 600; this._toneSweep(tt, 0.07, f, f * 1.6, 2400, 3000, 0.03, 'sine', 0.2); }
        } catch (e) {}
    },
    playLevelShift() {    // смена уровня сложности: короткий мягкий «разгон» (вместе с обычным звуком нового уровня)
        try {
            if (!this.ctx || this.ctx.state !== 'running') return;
            const t = this.ctx.currentTime + 0.05; this._noiseBand(t, 0.95, 300, 750, 0.9, 0.08, 0.4); this._toneSweep(t, 0.95, 70, 95, 280, 450, 0.05, 'sawtooth', 0.4);
        } catch (e) {}
    },
    playSlowMoStart() {   // замедление: звук «останавливающегося» времени — частота плавно падает
        try {
            if (!this.ctx || this.ctx.state !== 'running') return;
            const t = this.ctx.currentTime;
            this._toneSweep(t, 3.6, 180, 38, 1800, 160, 0.15, 'sawtooth', 0.25); this._toneSweep(t, 3.6, 90, 30, 400, 90, 0.14, 'sine', 0.25); this._noiseBand(t, 2.8, 1600, 220, 0.8, 0.07, 0.3);   // «плёнка тормозит», низкий гул, воздух уходит
        } catch (e) {}
    },
    playSlowMoEnd() {     // время снова набирает ход
        try {
            if (!this.ctx || this.ctx.state !== 'running') return;
            const t = this.ctx.currentTime;
            this._toneSweep(t, 3.0, 40, 170, 160, 1500, 0.12, 'sawtooth', 0.5); this._toneSweep(t, 3.0, 32, 90, 90, 400, 0.11, 'sine', 0.5); this._noiseBand(t, 3.0, 250, 1400, 0.8, 0.06, 0.55);   // время снова разгоняется
        } catch (e) {}
    },
    playSpeedUpStart() {
        const c=this.ctx;
        if(!c || c.state!=='running' || this.isSfxMuted)return;
        const t=c.currentTime, duration=SPEED_RAMP_FRAMES/60;
        const bus=c.createGain();
        bus.connect(this.sfxGain || c.destination);
        const gain=bus.gain;
        gain.setValueAtTime(0,t);
        gain.linearRampToValueAtTime(.8,t+.05);
        gain.linearRampToValueAtTime(1,t+duration*.54);
        gain.linearRampToValueAtTime(0,t+duration);
        // Высота повторяет плавный набор скорости в update(). Дыхание потока шире тона.
        const osc=c.createOscillator(),level=c.createGain();
        osc.type='triangle';
        const curve=new Float32Array(55);
        for(let i=0;i<curve.length;i++){
            const u=i/(curve.length-1);
            curve[i]=155*Math.pow(3.55,u*u*(3-2*u));
        }
        osc.frequency.setValueCurveAtTime(curve,t,duration);
        level.gain.value=.185;
        osc.connect(level);level.connect(bus);
        osc.start(t);osc.stop(t+duration+.01);
        this._noiseBand(t,duration,320,2280,1.1,.24,.48,bus);
        this._noiseBand(t+.07,duration-.07,580,3140,3.8,.064,.55,bus);
        this._boostEnvelope=bus;
        osc.onended=()=>{if(this._boostEnvelope===bus)this._boostEnvelope=null;bus.disconnect()};
    },
    playSpeedUpEnd() {    // скорость возвращается к обычной
        try {
            if (!this.ctx || this.ctx.state !== 'running') return;
            const t = this.ctx.currentTime;
            this._noiseBand(t, 3.0, 1000, 260, 0.9, 0.12, 0.25); this._noiseBand(t, 3.0, 1900, 600, 3.0, 0.025, 0.25); this._toneSweep(t, 3.0, 150, 70, 700, 300, 0.06, 'sawtooth', 0.25);   // ветер стихает, обороты падают
        } catch (e) {}
    },
    onSpeedChanged() {
        // звуки смены скорости — отдельные эффекты, не зависят от музыки
        try {
            const st = (typeof speedBoostTime !== 'undefined' && speedBoostTime > 0) ? 'boost' : ((typeof slowMotionTime !== 'undefined' && slowMotionTime > 0) ? 'slow' : 'normal');
            const prev = this._lastSpeedState || 'normal';
            if (st !== prev) {
                this._lastSpeedState = st;
                if(prev==='boost' && this._boostEnvelope){
                    const a=this._boostEnvelope.gain,now=this.ctx.currentTime;
                    const value=a.value;
                    a.cancelScheduledValues(now);a.setValueAtTime(value,now);
                    a.linearRampToValueAtTime(0,now+.03);
                }
                if(st==='boost' && !shazamBusy())this.playSpeedUpStart();
                else if(st==='slow')this.playSlowEnter();
                else if(prev==='slow' && !shazamBusy())this.playSlowExit();
            }
        } catch (e) {}
        this.updateSpeedFactor(); // фиксируем начало плавного разгона/торможения
        // Темп и высота подхватятся на следующем шаге сами — музыку не перезапускаем,
        // иначе нота играется дважды подряд и слышны щелчки.
        if (this.mode === 'game' && !this.musicTimer && !this._pendMode) {
            this.startMusicLoop();
        }
    },

    // Планировщик играет с опережением. Для анимации нужна доля, слышимая сейчас.
    flightNotes: [],
    singers: new Set(),
    trackSinger(os) {
        this.singers.add(os);
        os.onended=()=>this.singers.delete(os);
    },
    stopSingers() {
        for(const os of this.singers)os.stop();
        this.singers.clear();
    },
    _soundingStep(now) {
        // Планировщик уже ушёл вперёд. Берём шаг, слышимый сейчас.
        for (let i=this.flightNotes.length-1;i>=0;i--) {
            const n=this.flightNotes[i];
            if(n.start<=now && now<n.start+n.duration)return n;
        }
        return null;
    },
    flightBeat() {
        if (this.mode !== 'game' || this.isMusicMuted || !this.musicVolume || this.ctx?.state !== 'running') return null;
        const now = this.ctx.currentTime;
        const n=this._soundingStep(now);
        return n ? (n.step+(now-n.start)/n.duration)/4 : null;
    },

    startMusicLoop() {
        if (typeof tutorialSession !== 'undefined' && tutorialSession) return;
        if (this._pendMode) return;   // идёт музыкальный переход — новая музыка вступит сама после связки
        if (window.__musicHold && document.getElementById('bootLoader')) return;   // экран загрузки ещё на месте — музыка не играет, она начнётся только в меню
        this.stopMusic();
        this.flightNotes.length = 0;
        this.nextNoteTime = (this._nextStartAt && this.ctx && this._nextStartAt > this.ctx.currentTime) ? this._nextStartAt : 0;   // после связки — точно в долю
        this._nextStartAt = 0;
        const pump = () => {
            try {
                if (this.ctx && this.ctx.state === 'running') {
                    const t = this.ctx.currentTime;
                    if (!this.nextNoteTime || this.nextNoteTime < t - 0.05) this.nextNoteTime = t + 0.03;
                    // ноты ставятся заранее (на 0.35 с вперёд) точно по времени аудио — подвисания игры музыку не рвут
                    while (this.nextNoteTime < t + 0.35 && !(this._stopAt && this.nextNoteTime >= this._stopAt - 0.001)) {
                        this.playMusicStep(this.nextNoteTime);
                        if (this.mode === 'profile'||this.mode === 'sky') {
                            this.nextNoteTime += this._modeStep(this.mode).d;
                            continue;
                        }
                        if (this.mode === 'tutorial') {
                            this.nextNoteTime += TUTORIAL_NOTE_STEP;
                            continue;
                        }
                        let d = (this.mode === 'game') ? 0.185 : (this.mode === 'death' ? 0.56 : (this.mode === 'victory' ? 0.2 : (this.mode === 'quiz' ? this._quizBeat() : (this.mode === 'shop' ? 0.19 : (this.mode === 'library' ? 0.34 : (this.mode === 'menu' ? this._modeStep('menu').d : (this.mode === 'workshop' ? 0.2 : (this.mode === 'think' ? this._thinkD() : 0.29))))))));
                        if (this.mode !== 'death' && this.mode !== 'victory' && this.mode !== 'menu' && this.mode !== 'quiz' && this.mode !== 'shop' && this.mode !== 'library' && this.mode !== 'workshop' && this.mode !== 'think') {   // в меню отдельная сетка
                            const diff = getDifficultyMultipliers();
                            if (diff.musicTempoMult) d /= (this._tmS || diff.musicTempoMult);
                            d /= this.updateSpeedFactor();
                        }
                        if (this.mode === 'game' && !this.isMusicMuted) {
                            this.flightNotes.push({start:this.nextNoteTime, duration:d, step:this.step - 1, pitch:this._flightPitch});
                            if (this.flightNotes.length > 10) this.flightNotes.shift();
                        }
                        this.nextNoteTime += d;
                    }
                }
            } catch (e) {}
            this.musicTimer = setTimeout(pump, 40);
        };
        pump();
    },

    // На карте молния и ШАЗАМ сохраняют прежний темп. В небе у них две ступени.
    musicSpeedTarget() {
        if (typeof shazamActive === 'function' && shazamActive()) return 1.3;
        if (typeof speedBoostTime !== 'undefined' && speedBoostTime > 0) return this._inSky ? 1.15 : 1.3;
        return typeof slowMotionTime !== 'undefined' && slowMotionTime > 0 ? 0.88 : 1;
    },
    updateSpeedFactor() {
        const now = performance.now();
        const target = this.musicSpeedTarget();
        if (this.factorTarget !== target) {
            this.factorFrom = (this.speedFactor === undefined) ? 1 : this.speedFactor;
            this.factorTarget = target;
            this.factorStart = now;
        }
        const t = Math.min(1, (now - this.factorStart) / 900);
        this.speedFactor = this.factorFrom + (target - this.factorFrom) * (t * t * (3 - 2 * t));
        return this.speedFactor;
    },

    // Мгновенно ставит темп музыки в нужное положение (без плавного разгона/торможения) — при старте новой игры и при загрузке прогресса
    snapSpeedFactor() {
        const target = this.musicSpeedTarget();
        this._shK = typeof shazamActive === 'function' && shazamActive() ? Math.min(1,SHZ.left/300) : 0;
        this.speedFactor = this.factorFrom = this.factorTarget = target;
        this.factorStart = performance.now() - 2000;
    },

    // Профиль. Восемь тактов, 96 BPM. Мягкое пиано и короткий ответ колокольчика.
    profileLead: [
        493.88,0,587.33,659.25,0,587.33,440,0, 392,0,0,329.63,493.88,0,440,0,
        392,440,493.88,0,587.33,0,659.25,0, 554.37,0,440,0,369.99,0,0,0,
        493.88,0,587.33,659.25,0,783.99,739.99,0, 659.25,0,587.33,0,493.88,0,392,0,
        440,493.88,587.33,0,440,0,369.99,0, 392,0,0,293.66,0,0,0,440
    ],
    profileChords: [
        [98,246.94,293.66,369.99],[82.41,196,246.94,293.66],
        [130.81,196,246.94,329.63],[146.83,220,277.18,329.63],
        [98,246.94,293.66,369.99],[130.81,196,246.94,329.63],
        [146.83,220,293.66,369.99],[98,196,246.94,293.66]
    ],
    _profileStep(now) {
        const s=this.step%64, beat=s%8, chord=this.profileChords[Math.floor(s/8)];
        const note=(hz,amp,len,type='sine',delay=0)=>{
            const o=this.ctx.createOscillator(), env=this.ctx.createGain(), t=now+delay;
            o.type=type; o.frequency.value=hz;
            env.gain.setValueAtTime(.0001,t);
            env.gain.linearRampToValueAtTime(amp,t+.014);
            env.gain.exponentialRampToValueAtTime(.0001,t+len);
            o.connect(env);env.connect(this.musicGain);o.start(t);o.stop(t+len+.02);
        };
        if(beat===0||beat===4)note(chord[0]*(beat?2:1),.23,1.23,'triangle');
        if(beat===0||beat===3||beat===6)chord.slice(1).forEach((hz,i)=>note(hz,.084,1.37,'sine',i*.029));
        const f=this.profileLead[s];
        if(f){note(f,.195,.92);note(f*2,.048,.31,'triangle');}
        if(beat===7&&!f)note(chord[3]*2,.064,.84);
    },
    // Используем мелодии самой BUBO. Наверху звучит арфа, на последнем
    // подъёме — более быстрый мотив мастерской без бытовых шумов.
    _skyBeat() {
        const step=this._skyLeg===3 ? .205 : this._skyLeg===4 ? .215 : this._skyLeg===2 ? .225 : .240;
        return step/(this.speedFactor||1);
    },
    _skyNote(s) {
        return this._skyLeg===3?this._workshopNote(s):this._libraryNote(s)*2;
    },
    _band(now){
        const out = this.musicGain;
        const tone = (type, f, vol, dur, f2) => {
            const os = this.ctx.createOscillator(), g = this.ctx.createGain();
            os.type = type;
            os.frequency.value = f; os.frequency.setValueAtTime(f, now);
            if (f2) os.frequency.exponentialRampToValueAtTime(f2, now + dur * 0.8);
            g.gain.value = 0.0001; g.gain.setValueAtTime(0.0001, now);
            g.gain.linearRampToValueAtTime(vol, now + 0.006);
            g.gain.exponentialRampToValueAtTime(0.001, now + dur);
            g.gain.linearRampToValueAtTime(0, now + dur + 0.01);
            os.connect(g); g.connect(out);
            os.start(now); os.stop(now + dur + 0.02);
        };
        const noise = (fType, freq, vol, dur, q) => {
            if (!this._noiseBuf) {
                const nb = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * 0.7), this.ctx.sampleRate);
                const d = nb.getChannelData(0);
                for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
                this._noiseBuf = nb;
            }
            const ns = this.ctx.createBufferSource(), fl = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
            ns.buffer = this._noiseBuf;
            fl.type = fType; fl.frequency.value = freq; fl.frequency.setValueAtTime(freq, now); if (q) { fl.Q.value = q; fl.Q.setValueAtTime(q, now); }
            g.gain.value = vol; g.gain.setValueAtTime(vol, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + dur);
            ns.connect(fl); fl.connect(g); g.connect(out);
            ns.start(now); ns.stop(now + dur + 0.02);
        };
        return {tone,noise,out};
    },
    _shazamLayer(now,s8,bar,len,lvl,chord,band){
        // ===== ШАЗАМ: свой слой поверх музыки уровня — плавно вступает, а за 5 с до конца так же плавно стихает =====
        let tgt = 0;
        try { if (typeof shazamActive === 'function' && shazamActive()) tgt = Math.max(0, Math.min(1, SHZ.left / 300)); } catch (e) {}
        this._shK = (this._shK || 0) + (tgt - (this._shK || 0)) * (tgt > (this._shK || 0) ? 0.14 : 0.25);
        const k = this._shK;
        if (k > 0.02) {
            const {tone,noise,out}=band||this._band(now);
            const ch = chord();
            // ШАЗАМ — геройская «электро-фанфара»: мягкая «медь» (квадрат + треугольник через фильтр, без «пилы»),
            // скачущий бас октавами, марш-барабан и редкие электрические разряды. Без высоких «пиков» — не путается со звуком сбора
            const brass = (f, vol, dur) => {
                const os = this.ctx.createOscillator(), o2 = this.ctx.createOscillator(), lp = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
                os.type = 'square'; os.frequency.setValueAtTime(f, now);
                o2.type = 'triangle'; o2.frequency.setValueAtTime(f / 2, now);
                lp.type = 'lowpass'; lp.Q.value = 0.7; lp.frequency.setValueAtTime(500, now); lp.frequency.linearRampToValueAtTime(1500, now + 0.06); lp.frequency.exponentialRampToValueAtTime(800, now + dur);
                g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(vol, now + 0.03); g.gain.setValueAtTime(vol, now + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
                os.connect(lp); o2.connect(lp); lp.connect(g); g.connect(out);
                os.start(now); o2.start(now); os.stop(now + dur + 0.02); o2.stop(now + dur + 0.02);
            };
            // ритм фанфары на такт: ТАА — та-ТАА — та-та (как у героев в кино); ноты — звуки аккорда, через такт мотив поднимается
            const up = bar % 2;
            const FAN = { 0: [ch[0], 0.42], 3: [ch[2], 0.14], 4: [up ? ch[0] * 2 : ch[1] * 2, 0.5], 6: [ch[2], 0.14], 7: [up ? ch[1] * 2 : ch[0] * 2, 0.16] };
            const fn = FAN[s8];
            if (fn) { const v = (lvl >= 5 ? 0.05 : 0.04) * k; brass(fn[0], v, fn[1] * len); if (s8 === 0 || s8 === 4) brass(fn[0] * 1.498, v * 0.6, fn[1] * len); }   // на сильных долях — с квинтой, звучит мощно
            // скачущий бас: корень — октава выше, восьмыми
            tone('triangle', s8 % 2 ? ch[0] : ch[0] / 2, 0.07 * k, 0.12 * len);
            // марш: «малый барабан» на 2 и 4 долю, в конце чётного такта — короткая дробь
            if (s8 === 2 || s8 === 6) noise('bandpass', 1700, 0.07 * k, 0.12 * len, 0.9);
            if (s8 === 7 && bar % 2 === 0) noise('bandpass', 1700, 0.04 * k, 0.05, 0.9);
            // электричество: в конце нечётного такта — треск разряда, уходящий вниз; в начале фразы — гул набегающего тока
            if (s8 === 7 && bar % 2 === 1) this._crackle(now, 0.22 * len, 5200, 1200, 0.07 * k, 1.4, out);
            if (s8 === 0 && bar % 4 === 0) this._noiseBand(now, 0.5 * len, 300, 2400, 1.1, 0.04 * k, 0.2, out);
            // Хард и выше: глухой силовой удар в начале такта
            if (lvl >= 5 && s8 === 0) noise('lowpass', 220, 0.12 * k, 0.25 * len);
        }
    },
    _skyStep(now) {
        this.updateSpeedFactor();
        const s=this.step,beat=s%8,bar=Math.floor(s/8)%4;
        const final=this._skyLeg===3,upper=this._skyLeg===2||this._skyLeg===4||final;
        const chord=final?this.wsChords[bar]:this.libChords[bar];
        const bass=final?this.wsRoots[bar]:chord[0]/2;
        const span=this._skyBeat(),f=this._skyNote(s);
        this._shazamLayer(now,beat,bar,1/Math.max(.6,this.speedFactor||1),getDifficultyIndex(),()=>chord);
        const note=(type,hz,vol,len,rise,delay=0,end=0)=>{
            const o=this.ctx.createOscillator(),env=this.ctx.createGain(),t=now+delay;
            o.type=type;o.frequency.setValueAtTime(hz,t);
            if(end)o.frequency.exponentialRampToValueAtTime(end,t+len*.77);
            env.gain.setValueAtTime(.0001,t);
            env.gain.linearRampToValueAtTime(vol,t+rise);
            env.gain.exponentialRampToValueAtTime(.0001,t+len);
            o.connect(env);env.connect(this.musicGain);
            o.start(t);o.stop(t+len+.012);
        };
        if(!beat){
            chord.slice(0,3).forEach((v,i)=>note('sine',v,.081,span*9,.11,i*.047));
        }
        if(!(beat%4)||final&&beat===6){
            note('triangle',bass,final ? .24:.28,span*4,.014);
            note('sine',118,final ? .34:.24,.21,.006,0,49);
        }
        if(f){
            note('triangle',f,final ? .166:.121,span*2.8,.016);
            note('sine',f,.088,span*3.1,.021);
            if(!beat||beat===4||upper&&beat===6)note('sine',2*f,.042,span*3.4,.009);
        }
        if(upper&&beat%2)note('sine',bass*2,final ? .122:.084,span*1.6,.01);
    },
    playMusicStep(when) {
        if (!this.ctx || !this.musicGain) return;
        if (this.isMusicMuted && this.musicGain.gain.value < 0.02) {
            // После тишины сразу начинаем с выбранной темы, сохраняя позицию в такте.
            if (this.mode === 'menu') this.menuMix = null;
            return;
        }
        if (this.ctx.state !== 'running') return;
        const now = when || this.ctx.currentTime;
        if (this.mode === 'sky') {
            this._skyStep(now);
            this.step++;
            return;
        }
        if (this.mode === 'profile') {
            this._profileStep(now);
            this.step++;
            return;
        }
        if (this.mode === 'tutorial') {
            this._playTutorialMusicStep(now);
            this.step++;
            return;
        }
        let pitchMultiplier = 1.0;

        if (this.mode !== 'menu' && this.mode !== 'quiz' && this.mode !== 'shop' && this.mode !== 'library' && this.mode !== 'workshop' && this.mode !== 'think') {   // в меню сохраняем строй
            const diff = getDifficultyMultipliers();
            if (diff.musicTempoMult) {   // темп и высота нового уровня меняются плавно (≈4 такта), а не рывком
                if (this.step === 0 || !this._tmS) this._tmS = diff.musicTempoMult;
                else this._tmS += (diff.musicTempoMult - this._tmS) * 0.04;
                pitchMultiplier *= this._tmS;
            }

            pitchMultiplier *= this.updateSpeedFactor();
        }

        if (this.mode === 'death') {
            // Музыка экрана поражения: медленная, грустная, спускающаяся мелодия
            const dFreq = this.deathMelody[this.step % this.deathMelody.length];
            const lead = this.ctx.createOscillator();
            const leadGain = this.ctx.createGain();
            lead.type = 'triangle';
            lead.frequency.value = dFreq; lead.frequency.setValueAtTime(dFreq, now);
            lead.frequency.linearRampToValueAtTime(dFreq * 0.985, now + 0.9);
            leadGain.gain.value = 0.0001; leadGain.gain.setValueAtTime(0.0001, now);
            leadGain.gain.linearRampToValueAtTime(0.42, now + 0.05);
            leadGain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
            leadGain.gain.linearRampToValueAtTime(0, now + 0.96);
            lead.connect(leadGain); leadGain.connect(this.musicGain);
            lead.start(now); lead.stop(now + 0.97);
            if (this.step % 2 === 0) {
                const bFreq = this.deathBass[(this.step / 2) % this.deathBass.length];
                const bass = this.ctx.createOscillator();
                const bassGain = this.ctx.createGain();
                bass.type = 'sine';
                bass.frequency.value = bFreq; bass.frequency.setValueAtTime(bFreq, now);
                bassGain.gain.value = 0.0001; bassGain.gain.setValueAtTime(0.0001, now);
                bassGain.gain.linearRampToValueAtTime(0.5, now + 0.08);
                bassGain.gain.exponentialRampToValueAtTime(0.001, now + 1.9);
                bassGain.gain.linearRampToValueAtTime(0, now + 1.92);
                bass.connect(bassGain); bassGain.connect(this.musicGain);
                bass.start(now); bass.stop(now + 1.93);
            }
        } else if (this.mode === 'victory') {
            // Торжественные фанфары: яркая мажорная мелодия, бас и лёгкие барабаны
            const vt = (type, f, vol, dur) => {
                const os = this.ctx.createOscillator(), g = this.ctx.createGain();
                os.type = type; os.frequency.value = f; os.frequency.setValueAtTime(f, now);
                g.gain.value = 0.0001; g.gain.setValueAtTime(0.0001, now);
                g.gain.linearRampToValueAtTime(vol, now + 0.01);
                g.gain.exponentialRampToValueAtTime(0.001, now + dur);
                os.connect(g); g.connect(this.musicGain);
                os.start(now); os.stop(now + dur + 0.02);
            };
            const mf = this._victoryNote(this.step);
            const fanfare = this.step % 64 < 16;
            if (mf) {
                vt('triangle', mf, fanfare ? 0.3 : 0.24, fanfare ? 0.22 : 0.31);
                if (fanfare) vt('square', mf, 0.04, 0.18);
            }
            if (this.step % 2 === 0) vt('triangle', this.victoryBass[(this.step / 2) % this.victoryBass.length], 0.32, 0.35);
            if (this.step % 4 === 0) { vt('sine', mf * 2, 0.08, 0.5); vt('sine', 130, 0.4, 0.15); }
            if (this.step % 8 === 4) {
                const ns = this.ctx.createBufferSource(), fl = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
                ns.buffer = this._iceNoise(); fl.type = 'bandpass'; fl.frequency.value = 1900; fl.frequency.setValueAtTime(1900, now);
                g.gain.value = 0.18; g.gain.setValueAtTime(0.18, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
                ns.connect(fl); fl.connect(g); g.connect(this.musicGain); ns.start(now); ns.stop(now + 0.14);
            }
        } else if (this.mode === 'shop') {
            // лавка: весёлая «магазинная» мелодия — щипковые нотки, прыгающий бас и лёгкий шейкер (C – Am – F – G)
            const s = this.step;
            const f = this._shopNote(s);
            const pl = (type, fr, vol, dur) => {
                const o = this.ctx.createOscillator(), g = this.ctx.createGain(), lp = this.ctx.createBiquadFilter();
                o.type = type; o.frequency.value = fr; o.frequency.setValueAtTime(fr, now); lp.type = 'lowpass'; lp.frequency.value = 2600; lp.frequency.setValueAtTime(2600, now);
                g.gain.value = 0.0001; g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(vol, now + 0.008); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
                o.connect(lp); lp.connect(g); g.connect(this.musicGain); o.start(now); o.stop(now + dur + 0.02);
            };
            if (f) { pl('triangle', f, 0.3, 0.24); pl('sine', f * 2, 0.06, 0.12); }
            if (s % 2 === 0) pl('triangle', this.shopBass[Math.floor(s / 2) % this.shopBass.length], 0.34, 0.3);
            if (s % 4 === 2) { pl('sine', this.shopChime[Math.floor(s / 4) % 4], 0.05, 0.18); }   // лёгкий аккордный «плинк» на слабую долю
            {   // шейкер
                const ns = this.ctx.createBufferSource(), fl = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
                ns.buffer = this._iceNoise(); fl.type = 'highpass'; fl.frequency.value = 7000; fl.frequency.setValueAtTime(7000, now);
                g.gain.value = s % 2 ? 0.05 : 0.025; g.gain.setValueAtTime(s % 2 ? 0.05 : 0.025, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
                ns.connect(fl); fl.connect(g); g.connect(this.musicGain); ns.start(now); ns.stop(now + 0.06);
            }
        } else if (this.mode === 'library') {
            // правила — тихая «библиотечная» музыка: арфа-шкатулка перебором, тёплый бас на каждый аккорд, редкий колокольчик сверху
            const s = this.step, ch = this.libChords[Math.floor(s / 8) % 4], f = this._libraryNote(s);
            const tone = (type, fr, vol, dur, att, cut) => {
                const o = this.ctx.createOscillator(), g = this.ctx.createGain(), lp = this.ctx.createBiquadFilter();
                o.type = type; o.frequency.value = fr; o.frequency.setValueAtTime(fr, now); lp.type = 'lowpass'; lp.frequency.value = cut || 2200; lp.frequency.setValueAtTime(cut || 2200, now);
                g.gain.value = 0.0001; g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(vol, now + (att || 0.01)); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
                o.connect(lp); lp.connect(g); g.connect(this.musicGain); o.start(now); o.stop(now + dur + 0.02);
            };
            tone('triangle', f * 2, 0.17, 1.1, 0.006, 2600);   // арфа
            tone('sine', f * 4, 0.035, 0.6, 0.004, 5000);       // лёгкий звон шкатулки
            if (s % 8 === 0) { tone('sine', ch[0] / 2, 0.3, 2.6, 0.08, 900); tone('sine', ch[2] / 2, 0.08, 2.4, 0.3, 900); }   // тёплый бас аккорда
            if (s % 16 === 4 || s % 16 === 14) tone('sine', ch[3] * 4, 0.05, 1.6, 0.005, 6000);   // редкий колокольчик
        } else if (this.mode === 'quiz') {
            // вопросы: спокойный «лоу-фай» — мягкая мелодия, тёплый бас, приглушённая бочка и тихие хэты (Am – F – C – G)
            const s = this.step, s16 = s % 16, ph = Math.floor(s / 16) % 2;
            const mel = ph ? this.quizMelody2 : this.quizMelody;
            const f = mel[s16];
            const tone = (type, fr, vol, dur, att) => {
                const o = this.ctx.createOscillator(), g = this.ctx.createGain(), lp = this.ctx.createBiquadFilter();
                o.type = type; o.frequency.value = fr; o.frequency.setValueAtTime(fr, now); lp.type = 'lowpass'; lp.frequency.value = 1500; lp.frequency.setValueAtTime(1500, now);
                g.gain.value = 0.0001; g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(vol, now + (att || 0.03)); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
                o.connect(lp); lp.connect(g); g.connect(this.musicGain); o.start(now); o.stop(now + dur + 0.02);
            };
            if (f) tone('triangle', f, 0.26, 0.55, 0.04);
            if (s % 4 === 0) tone('sine', this.quizBass[Math.floor(s / 4) % this.quizBass.length], 0.34, 1.0, 0.05);
            if (s % 8 === 0 || s % 8 === 5) {   // мягкая бочка
                const o = this.ctx.createOscillator(), g = this.ctx.createGain();
                o.type = 'sine'; o.frequency.value = 110; o.frequency.setValueAtTime(110, now); o.frequency.exponentialRampToValueAtTime(42, now + 0.16);
                g.gain.value = 0.32; g.gain.setValueAtTime(0.32, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
                o.connect(g); g.connect(this.musicGain); o.start(now); o.stop(now + 0.22);
            }
            if (s % 2 === 1) {   // тихий хэт
                const ns = this.ctx.createBufferSource(), fl = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
                ns.buffer = this._iceNoise(); fl.type = 'highpass'; fl.frequency.value = 6500; fl.frequency.setValueAtTime(6500, now);
                g.gain.value = s % 4 === 3 ? 0.05 : 0.03; g.gain.setValueAtTime(s % 4 === 3 ? 0.05 : 0.03, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
                ns.connect(fl); fl.connect(g); g.connect(this.musicGain); ns.start(now); ns.stop(now + 0.08);
            }
        } else if (this.mode === 'think') {
            // «на подумать»: электропиано перебором, тёплый бас, тихие «часики»; на Сложно — пульс баса и двойной тик
            const T = this._thinkSet(), lv = this.thinkLv, s = this.step, st = s % 8, bar = Math.floor(s / 8) % 4, pass = Math.floor(s / 32) % 2;
            const ac = this.ctx, out = this.musicGain, d = T.d;
            const tone = (type, fr, vol, dur, att, cut, at) => {
                const t = now + (at || 0), o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter();
                o.type = type; o.frequency.value = fr; o.frequency.setValueAtTime(fr, t);
                lp.type = 'lowpass'; lp.frequency.value = cut || 2400; lp.frequency.setValueAtTime(cut || 2400, t);
                g.gain.value = 0.0001; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + (att || 0.008)); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
                o.connect(lp); lp.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
            };
            const tick = (vol, at) => {
                const t = now + (at || 0), ns = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
                ns.buffer = this._iceNoise(); fl.type = 'bandpass'; fl.frequency.value = 5200; fl.frequency.setValueAtTime(5200, t); fl.Q.value = 3; fl.Q.setValueAtTime(3, t);
                g.gain.value = vol; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
                ns.connect(fl); fl.connect(g); g.connect(out); ns.start(t); ns.stop(t + 0.05);
            };
            const ch = T.ch[bar], r = T.roots[bar], pool = [ch[0], ch[1], ch[2], ch[0] * 2];
            const pat = pass ? [0, 2, 1, 3, 2, 1, 3, 2] : [0, 1, 2, 3, 2, 1, 2, 1];
            const f = pool[pat[st]];
            tone('sine', f, 0.23, d * 2.6, 0.006, 3000); tone('triangle', f * 2, 0.04, d * 1.2, 0.004, 4000);   // электропиано
            if (st === 0) { tone('sine', r, 0.34, d * 7, 0.05, 700); ch.forEach(c => tone('triangle', c, 0.045, d * 7.5, 0.25, 1300)); }   // бас и мягкий аккорд
            if (lv !== 's' && st === 4) tone('sine', r * 1.5, 0.12, d * 3, 0.03, 700);
            if (lv === 'x' && st % 2 === 1) tone('triangle', r * 2, 0.05, d * 0.8, 0.004, 900);   // пульс баса на Сложно
            if ((st === 0 || st === 5) && pass) tone('sine', ch[2] * 4, 0.03, d * 4, 0.003, 7000);   // колокольчик
            // «часики»: Суперлайт — на доли, Лайт и Средне — каждый шаг, Сложно — ещё и между шагами
            if (lv === 's') { if (st % 2 === 0) tick(st % 4 === 0 ? 0.045 : 0.03); }
            else { tick(st % 2 === 0 ? 0.045 : 0.028); if (lv === 'x') tick(0.02, d / 2); }
            if ((lv === 'm' || lv === 'x') && (st === 0 || st === 4)) tone('sine', 100, lv === 'x' ? 0.3 : 0.22, 0.18, 0.003, 600);   // мягкая бочка
        } else if (this.mode === 'workshop') {
            // мастерская: 8 шагов на такт, 4 такта; каждый второй проход — маримба на октаву выше с колокольчиком
            const s = this.step, st = s % 8, bar = Math.floor(s / 8) % 4, pass = Math.floor(s / 32) % 2;
            const ac = this.ctx, out = this.musicGain;
            const tone = (type, fr, vol, dur, att, cut, f2, at) => {
                const t = now + (at || 0), o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter();
                o.type = type; o.frequency.value = fr; o.frequency.setValueAtTime(fr, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur * 0.8);
                lp.type = 'lowpass'; lp.frequency.value = cut || 3000; lp.frequency.setValueAtTime(cut || 3000, t);
                g.gain.value = 0.0001; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + (att || 0.005)); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
                o.connect(lp); lp.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
            };
            const noise = (type, freq, vol, dur, q, at, f2) => {
                const t = now + (at || 0), ns = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
                ns.buffer = this._iceNoise(); fl.type = type; fl.frequency.value = freq; fl.frequency.setValueAtTime(freq, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
                if (q) { fl.Q.value = q; fl.Q.setValueAtTime(q, t); }
                g.gain.value = 0.0001; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
                ns.connect(fl); fl.connect(g); g.connect(out); ns.start(t); ns.stop(t + dur + 0.02);
            };
            const r = this.wsRoots[bar];
            // мягкая бочка на доли и «деревянный» щелчок на слабые
            if (st === 0 || st === 4 || (st === 6 && bar === 3)) tone('sine', 115, 0.45, 0.2, 0.003, 700, 46);
            if (st === 2 || st === 6) tone('triangle', 820, 0.07, 0.05, 0.002, 2400);
            // бас — пружинистый, с квинтой и октавой
            const bp = [1, 0, 2, 0, 1, 1.5, 0, 2][st];
            if (bp) tone('triangle', r * bp, 0.32, 0.17, 0.004, 800);
            // аккорд-подложка в начале такта
            if (st === 0) this.wsChords[bar].forEach((f) => tone('triangle', f, 0.045, 1.3, 0.06, 1400));
            // маримба
            const f = this._workshopNote(s);
            if (f) {
                const up = pass ? 2 : 1;
                tone('sine', f * up, pass ? 0.16 : 0.22, 0.28, 0.003, 4000);
                tone('sine', f * up * 4, 0.03, 0.07, 0.002, 8000);   // «деревянная» атака
                if (pass && st % 4 === 0) tone('sine', f * 4, 0.035, 0.5, 0.003, 9000);   // колокольчик
            }
            // ===== звуки мастерской =====
            // трещотка гаечного ключа: несколько быстрых щелчков в конце 1-го и 3-го такта
            if (st === 7 && (bar === 0 || (!pass && bar === 2))) for (let k = 0; k < 4; k++) noise('bandpass', 3200 + k * 150, 0.09, 0.025, 6, k * 0.045);
            // лязг металла (неровные обертоны) — на 2-ю долю 2-го такта
            if (!pass && st === 4 && bar === 1) { tone('sine', 1530, 0.035, 0.35, 0.002, 9000); tone('sine', 2390, 0.025, 0.25, 0.002, 9000); tone('sine', 3710, 0.015, 0.18, 0.002, 9000); }
            // поршень: «пш-ш» вниз и глухой «тук» — в 4-м такте
            if (st === 2 && bar === 3) { noise('bandpass', 2400, 0.07, 0.32, 1.2, 0, 500); tone('sine', 90, 0.25, 0.14, 0.004, 500, 60, 0.3); }
            // подкручивание: короткая «пружинка» вверх через проход
            if (pass && st === 5 && bar === 2) tone('triangle', 600, 0.05, 0.16, 0.003, 3000, 1300);
        } else if (this.mode === 'menu') {
            // Одна партия карты и один планировщик. Тема меняет только её микс.
            this.menuPulse();
            const [lead, detail, bass, chords, beat, color, onset] = this.menuMix;
            const s = this.step, st = s % 16, bar = Math.floor(s / 16) % 4, loop = Math.floor(s / 64) % 2;
            const ac = this.ctx, out = this.musicGain;
            const tone = (type, fr, vol, dur, att, cut, f2) => {
                const o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter();
                o.type = type; o.frequency.value = fr; o.frequency.setValueAtTime(fr, now); if (f2) o.frequency.exponentialRampToValueAtTime(f2, now + dur * 0.8);
                lp.type = 'lowpass'; lp.frequency.value = cut || 3000; lp.frequency.setValueAtTime(cut || 3000, now);
                g.gain.value = 0.0001; g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(vol, now + (att || 0.006)); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
                o.connect(lp); lp.connect(g); g.connect(out); o.start(now); o.stop(now + dur + 0.02);
            };
            const noise = (type, freq, vol, dur, q) => {
                const ns = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
                vol *= beat;
                ns.buffer = this._iceNoise(); fl.type = type; fl.frequency.value = freq; fl.frequency.setValueAtTime(freq, now); if (q) { fl.Q.value = q; fl.Q.setValueAtTime(q, now); }
                g.gain.value = vol; g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(0.001, now + dur);
                ns.connect(fl); fl.connect(g); g.connect(out); ns.start(now); ns.stop(now + dur + 0.02);
            };
            const phrase=routeScore.phrase(s,true,this.menuMap);
            const kick = this.menuMap < 2 && (st === 0 || st === 8 || (st === 6 && bar % 2 === 1) || (st === 10 && bar === 2));
            // Мягче вступаем на бочке, чтобы её пики не складывались с мелодией.
            const soften = kick && this.menuTopic !== 'all';
            const attack = soften ? (this.menuMap === 1 ? 4.5 : Math.max(2.6, onset)) : onset;
            if(phrase && this.menuMap>1){
                const map=this.menuMap, k=st>>1;
                // На Севере оставляем место для послезвучия колокольчиков.
                if(st===0 || (map===2 && st===8)){
                    phrase.chord.forEach(f=>tone('sine',f/2,chords*(map===2?.083:.048),1.42,.16,980));
                }
                if(st%2===0){
                    const strength=phrase.gates[k];
                    if(strength>.25)tone(map===2?'sine':'triangle',phrase.bass[k],.245*strength*bass,map===2?.79:.32,.02,680);
                    if(map===3 && k%2===1)tone('triangle',phrase.chord[(k>>1)%3],.09*chords,.29,.008,1600);
                }
            }else{
                // барабаны
                const fill = bar === 3 && st >= 12;
                if (kick) tone('sine', 120, 0.62 * beat, 0.22, soften && this.menuMap === 1 ? .006 : .003, 800, 44);   // бочка
                if (st === 4 || st === 12) { noise('bandpass', 1700, 0.3, 0.14, 0.8); tone('triangle', 210, 0.12 * beat, 0.08, 0.002, 1500, 160); }   // хлопок
                if (fill && st !== 12) noise('bandpass', 1900, 0.12 + (st - 12) * 0.05, 0.08, 0.9);   // сбивка в конце фразы
                if (!fill) noise('highpass', 7500, st % 2 ? 0.035 : (st % 4 === 2 ? 0.075 : 0.04), st === 14 ? 0.16 : 0.045);   // хэты, открытый — на 14
                // бас: корень с прыжком на октаву
                const r = phrase?.bass[0] || this.menuRoots[bar];
                const bp = [1, 0, 2, 0, 1, 1, 0, 2, 1, 0, 2, 0, 1, 0, 1.5, 2][st];
                if (bp) tone('triangle', r * bp, 0.36 * bass, 0.17, 0.005, 900);
                // аккорды-«чопы» на слабые доли
                if (st % 4 === 2) (phrase?.chord || this.menuChords[bar]).forEach((f) => tone('square', f, 0.035 * chords, 0.09, 0.004, 2200));
            }
            // мелодия
            const f = this._menuNote(s);
            if (phrase) {
                if (st % 2 === 0) {
                    const voice = level => (type, f, v, d, end) => tone(type, f, v * level, d, .005 * attack, 3600 * color, end);
                    const drum = (type, f, v, d, end) => tone(type, f, v * beat, d, .005, 3600, end);
                    routeScore.voice(this.menuMap, voice(lead), noise, st/2, phrase.lead[st/2], .97*phrase.level, 1, loop, 0, voice(detail), drum);
                }
            } else if (f) {
                const up = loop ? 2 : 1;
                tone('triangle', f * up, (loop ? 0.2 : 0.26) * lead, 0.2, 0.006 * attack, 3200 * color);
                // В городе у мелодии тихий второй тембр. Сильнее подчёркиваем его в ярких темах.
                tone('square', f * up, 0.025 * detail ** 1.8, 0.12, 0.004 * attack, 2600 * color);
                if (loop && st % 4 === 0) tone('sine', f * 4, 0.04 * detail, 0.4, 0.003 * attack, 7000 * color);   // колокольчик
            }
        } else {
            const len = 1 / Math.max(0.6, this.speedFactor || 1); // ноты растягиваются вместе с темпом
            // У каждой карты своя мелодия. С каждым уровнем добавляются барабаны и «нотки» сложности
            let lvl = 0;
            try { lvl = getDifficultyIndex(); } catch (e) {}
            // смена уровня — не скачком: новые партии плавно «въезжают» примерно за 4 такта (а при откате уровня — уходят)
            if (this.step === 0 || this._lvS === undefined) this._lvS = lvl;
            else this._lvS += Math.sign(lvl - this._lvS) * Math.min(Math.abs(lvl - this._lvS), 0.03);
            const W = (n) => Math.max(0, Math.min(1, this._lvS - n + 1));
            const s16 = this.step % 16;
            // Фраза — 4 такта (Dm – B♭ – F – C), как в меню; на Хард+ — 8 тактов: вторая половина тёмная, с «нотками опасности».
            const bar = Math.floor(this.step / 8), i8 = this.step % 8, c4 = bar % 4, pass = Math.floor(bar / 4) % 2;
            if(this.mode==='game')this._flightPitch=pitchMultiplier;
            const phrase=routeScore.phrase(this.step), harmony=phrase?.chord||this.menuChords[c4];
            let arpArr = phrase?.lead||this._cityBar(this.step), bassArr = phrase?.bass||this.gameBass4[c4], aMul = 1, lead = false, dark = false, warn = false;
            if (lvl === 5) {
                if (c4 === 1 && i8 >= 6) aMul = 2;                       // ответ фразы — окончание на октаву выше
                if (c4 >= 2) lead = true;                                // вторая половина — верхний голос
                if (c4 === 3 && i8 >= 6 && pass) aMul = 2;               // через раз конец фразы взлетает
            } else if (lvl >= 6) {
                // Хард+: тот же мотив, что на Хард (4 такта фразы), — но вторая половина восьмёрки не уходит в чужую мелодию:
                // те же ноты, верхний голос в концах фраз и тревожный низкий гул («опасность») поверх
                const c = bar % 8;
                if (c % 4 === 1 && i8 >= 6) aMul = 2;                    // ответ фразы — на октаву выше
                if (c % 4 === 3 && i8 >= 6) aMul = 2;                    // конец фразы взлетает
                if (c % 4 >= 2) lead = true;                             // вторая половина фразы — верхний голос
                if (c >= 4) warn = true;                                 // вторая половина восьмёрки — с «опасностью»
                if (c === 7 && i8 >= 6) aMul = 0.5;                      // финал проваливается вниз — и снова светлое начало
            }
            const s8 = this.step % 8;
            // дождь: музыка становится задумчивее — в тактах F и C терция уходит в минор (Dm – B♭ – Fm – Cm), темп прежний
            let rainK = 0; try { if (typeof stormSmooth === 'function' && typeof stormCover === 'number') rainK = stormSmooth(0.2, 1, stormCover); } catch (e) {}
            if (s8 === 0 || this._rainBar === undefined) this._rainBar = rainK > 0.45;   // решаем в начале такта — без фальши посреди фразы
            const RM = null;   // в дождь гармонию не меняем — только мягче и задумчивее звучание (см. ниже)
            const rm = (f) => { if (RM) for (const [a0, b0] of RM) if (Math.abs(f - a0) < 0.5) return b0; return f; };
            const bFreq = rm(bassArr[s8 % bassArr.length]) * pitchMultiplier;
            const aFreq = rm(arpArr[i8 % arpArr.length] || harmony[0]) * pitchMultiplier * aMul;
            if (this.mode === 'game' && route.current === 2 && arpArr[i8] && !this.isMusicMuted && this.musicVolume > 0) {
                const d = 0.185 / pitchMultiplier;
                const voice = visitorArt.sing(this.step, now, d);
                if (voice === 3) {
                    const start = now + d * .56, duration = d * 1.35;
                    const os = this.ctx.createOscillator(), env = this.ctx.createGain();
                    os.type = 'triangle';
                    const pitch = aFreq * (this.step % 4 < 2 ? .958 : 1.042);
                    os.frequency.setValueAtTime(pitch * .83, start);
                    for (const [t, k] of [[.18, 1.075], [.32, .967], [.47, 1.036], [.61, .962], [.75, 1.019], [1, .84]]) {
                        os.frequency.exponentialRampToValueAtTime(pitch * k, start + duration * t);
                    }
                    env.gain.setValueAtTime(0, start);
                    env.gain.linearRampToValueAtTime(.043, start + duration * .14);
                    env.gain.linearRampToValueAtTime(.026, start + duration * .62);
                    env.gain.linearRampToValueAtTime(0, start + duration);
                    os.connect(env); env.connect(this.musicGain);
                    os.start(start); os.stop(start + duration);
                    this.trackSinger(os);
                } else if (voice) {
                    const right = voice === 2, duration = d * 1.35;
                    const os = this.ctx.createOscillator(), env = this.ctx.createGain();
                    os.type = right ? 'triangle' : 'sine';
                    os.frequency.setValueAtTime(aFreq * (right ? 1.11 : .91), now);
                    os.frequency.exponentialRampToValueAtTime(aFreq, now + duration * .23);
                    os.frequency.exponentialRampToValueAtTime(aFreq * (right ? .89 : .97), now + duration);
                    env.gain.setValueAtTime(0, now);
                    env.gain.linearRampToValueAtTime(right ? .049 : .045, now + duration * .12);
                    env.gain.linearRampToValueAtTime(.027, now + duration * .6);
                    env.gain.linearRampToValueAtTime(0, now + duration);
                    os.connect(env); env.connect(this.musicGain);
                    os.start(now); os.stop(now + duration);
                    this.trackSinger(os);
                }
            }
            const {tone,noise,out}=this._band(now);
            const kick = (vol) => { tone('sine', 130, vol, 0.17, 42); tone('triangle', 190, vol * 0.6, 0.09, 70); noise('lowpass', 2600, vol * 0.25, 0.03); };
            const snare = (vol) => { noise('bandpass', 1900, vol, 0.13, 0.8); tone('triangle', 190, vol * 0.7, 0.08, 140); };
            const hat = (vol, dur) => noise('bandpass', 8500, vol * 0.5, Math.min(dur || 0.03, 0.08), 1.4);   // чистый короткий «цик» без шипения

            // Бас — исходный; на Хард+ становится плотнее и грубее
            const oscB = this.ctx.createOscillator();
            const gainB = this.ctx.createGain();
            oscB.type = lvl >= 6 ? 'sawtooth' : 'triangle';
            oscB.frequency.value = bFreq; oscB.frequency.setValueAtTime(bFreq, now);
            gainB.gain.value = 0.0001; gainB.gain.setValueAtTime(0.0001, now);
            const gate=phrase ? phrase.gates[i8]+(1-phrase.gates[i8])*.48*W(3) : 1;
            gainB.gain.linearRampToValueAtTime((lvl >= 6 ? 0.22 : 0.3)*gate, now + 0.006);
            gainB.gain.exponentialRampToValueAtTime(0.001, now + 0.18 * len);
            gainB.gain.linearRampToValueAtTime(0, now + 0.19 * len);
            if (lvl >= 6) {
                const lp = this.ctx.createBiquadFilter();
                lp.type = 'lowpass'; lp.frequency.value = 700; lp.frequency.setValueAtTime(700, now);   // бас Хард+ — темнее, без жужжания
                oscB.connect(lp); lp.connect(gainB);
            } else {
                oscB.connect(gainB);
            }
            gainB.connect(out);
            oscB.start(now);
            oscB.stop(now + 0.19 * len);
            if (W(4) > 0.01) tone('sine', bFreq / 2, 0.18 * W(4), 0.17 * len);          // Хард: низкая подложка
            // Хард: новый элемент — быстрый басовый арпеджио на каждую вторую восьмую (тихо, «пульс» под мелодией)
            if (W(4) > 0.01 && this.step % 2 === 1) tone('triangle', bFreq * 2, 0.03 * W(4), 0.06 * len);

            // С Лайт плотнее звучат слабые доли.
            if(phrase){
                const weight = i8%2===0 ? 1 : .45+.55*W(1);
                routeScore.voice(route.current,tone,noise,i8,arpArr[i8]?aFreq:0,weight*phrase.level,len,pass,rainK);
                if(i8===0 && (route.current===2||route.current===3))
                    harmony.forEach(f=>tone('sine',f*pitchMultiplier,.044,1.45*len));
            }else if (this.step % 2 === 0) tone('sine', aFreq, 0.24, 0.15 * len);
            else if (W(1) > 0.01) tone('sine', aFreq, 0.24 * W(1), 0.15 * len);
            // Ответ на мотив полёта звучит в промежутках между взмахами мелодии.
            if (!phrase && pass && c4===1 && (i8===1 || i8===3 || i8===5)) {
                const reply = harmony[i8===3 ? 2 : 1];
                tone('triangle', reply * 2 * pitchMultiplier, .052 * (1 - .7*W(3)), .24*len);
            }
            // Хард: высокая «нотка»-отголосок в начале каждого такта
            if (W(4) > 0.01 && this.step % 8 === 0) tone('triangle', aFreq * 2, 0.1 * W(4), 0.3 * len);
            // Хард+: тёмный второй голос под мелодией (тревожная гармония)
            if (W(5) > 0.01) {   // Хард+: второй голос — ближайшая нота аккорда ниже мелодии (всегда в лад)
                const pc = dark ? [aFreq / 1.1892] : harmony.map(f => f * pitchMultiplier);
                let lo = 0; for (const b0 of pc) for (let o = 0.25; o <= 2; o *= 2) { const v = b0 * o; if (v < aFreq * 0.97 && v > lo) lo = v; }
                if (lo) tone('triangle', lo, 0.09 * W(5), 0.14 * len);
            }
            if (lead && this.step % 2 === 0) tone('square', aFreq * 2, 0.03, 0.12 * len);   // верхний голос во второй половине фразы — на Хард+ так же тихо, как на Хард (не перекрывает мелодию)

            this._shazamLayer(now,s8,bar,len,lvl,()=>dark ? [aFreq / 2, aFreq / 2 * 1.189, aFreq / 2 * 1.498] : harmony.map(f => rm(f) * pitchMultiplier),{tone,noise,out});

            // дождь: тихая подложка-«вздох» на корне аккорда и редкая грустная нотка сверху
            if (rainK > 0.05 && s8 === 0 && !dark) {   // дождь: тихий «струнный» аккорд из нот такта и редкий колокольчик — всё в тональности
                harmony.forEach((f, k) => tone('sine', f * pitchMultiplier, (k ? 0.035 : 0.05) * rainK, 1.5 * len));
                tone('sine', bassArr[0] * pitchMultiplier, 0.06 * rainK, 1.5 * len);
                if (c4 % 2 === 1) tone('sine', harmony[2] * 2 * pitchMultiplier, 0.035 * rainK, 1.1 * len);
            }

            // ===== «Весёлые» нотки из музыки меню: с Медиум — лёгкие аккорды-чопы, с Медиум+ — колокольчик в начале такта =====
            if (W(2) > 0.01 && !dark && this.step % 4 === 2) harmony.forEach((f) => tone('square', rm(f) * pitchMultiplier, (lvl >= 5 ? 0.02 : 0.016) * W(2), 0.07 * len));
            if (W(3) > 0.01 && !dark && this.step % 8 === 0 && (pass || lvl >= 5)) tone('sine', aFreq * 4, 0.035 * W(3), 0.35 * len);
            if (lvl >= 6 && warn && this.step % 8 === 0) tone('sawtooth', aFreq / 4, 0.04, 0.6 * len, aFreq / 4 * 0.94);
            // Хард+: та же музыка, что на Хард, плюс «опасность»: низкий гул во второй половине восьмёрки и в самом её конце —
            // короткий хроматический подъём баса на полтона за шаг («сейчас что-то будет»), после чего фраза начинается снова
            if (lvl >= 6 && bar % 8 === 7 && s8 >= 5) tone('triangle', bFreq * 2 * Math.pow(1.0595, s8 - 4), 0.06, 0.13 * len);

            // ===== Барабаны: с каждым уровнем больше =====
            if (W(1) > 0.01 && this.step % 2 === 1) hat(0.1 * W(1));                              // Лайт: хай-хэт «цик» на слабые доли
            if (W(2) > 0.01 && this.step % 4 === 0) kick((lvl >= 6 ? 0.62 : 0.55) * W(2));          // Медиум: бочка
            if (W(3) > 0.01 && this.step % 8 === 4) noise('bandpass', 1200, 0.12 * W(3), 0.06, 1.2); // Медиум+: «хлопок» вместе с рабочим
            if (W(4) > 0.01 && this.step % 4 === 2) tone('square', bFreq * 2, 0.05 * W(4), 0.08);    // Хард: короткий щипок баса
            if (W(3) > 0.01 && this.step % 8 === 4) snare((lvl >= 6 ? 0.32 : 0.28) * W(3));
            // Лайт: лёгкий шейкер на доли; Медиум+: прыгающий бас на октаву выше, как в музыке меню
            if (W(1) > 0.01 && this.step % 2 === 0) noise('highpass', 6000, 0.03 * W(1) * (lvl >= 6 ? 0.5 : 1), 0.04);
            if (W(3) > 0.01 && this.step % 4 === 3) tone('triangle', bFreq * 2, 0.07 * W(3), 0.09 * len);         // Медиум+: малый (рабочий) барабан
            if (lvl === 5 && W(4) > 0.01 && this.step % 8 === 6) hat(0.05 * W(5), 0.12);                       // Хард: лёгкий открытый хай-хэт из Хард+
            const w5 = W(6);
            if (w5 > 0.01) {                                                             // Хард+: хай-хэт на каждый шаг
                if (this.step % 2 === 0) hat(0.08 * w5);
                if (this.step % 8 === 6) hat(0.07 * w5, 0.16);                           // + открытый хай-хэт
                if (this.step % 8 === 6) kick(0.42 * w5);                                // + дополнительная бочка
                if (s16 === 3 || s16 === 11) kick(0.45 * w5);                            // полный бит
                if (s16 === 12) snare(0.24 * w5);
                if (s16 === 14 || s16 === 15) snare((0.2 + (s16 - 14) * 0.08) * w5);    // сбивка в конце фразы
                if (this.step % 32 === 0) noise('bandpass', 6500, 0.035 * w5, 0.32, 0.9);  // тарелка-«крэш»
                if (this.step % 16 === 0) {                                              // тревожный аккорд
                    [aFreq / 2, aFreq / 2 * 1.4983].forEach(f => tone('square', f, 0.05 * w5, 0.35 * len));
                }
            }
        }
        this.step++;
    },

    _tutorialTone(out, type, frequency, start, volume, duration, endFrequency) {
        const osc = this.ctx.createOscillator(), envelope = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(frequency, start);
        if (endFrequency) osc.frequency.exponentialRampToValueAtTime(endFrequency, start + duration * 0.7);
        envelope.gain.setValueAtTime(0.0001, start);
        envelope.gain.linearRampToValueAtTime(volume, start + 0.006);
        envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
        osc.connect(envelope);
        envelope.connect(out);
        osc.start(start);
        osc.stop(start + duration + 0.01);
    },

    _playTutorialMusicStep(now) {
        const sixteenth = this.step % 16;
        const bar = Math.floor(this.step / 16) % this.tutorialLead.length;
        const embellished = Math.floor(this.step / (16 * this.tutorialLead.length)) % 2 !== 0;
        const tone = (type, f, volume, duration, endFrequency) =>
            this._tutorialTone(this.musicGain, type, f, now, volume, duration, endFrequency);
        const noise = (type, frequency, volume, duration) => {
            const src = this.ctx.createBufferSource(), filter = this.ctx.createBiquadFilter(), envelope = this.ctx.createGain();
            src.buffer = this._iceNoise();
            filter.type = type;
            filter.frequency.setValueAtTime(frequency, now);
            filter.Q.value = 0.8;
            envelope.gain.setValueAtTime(volume, now);
            envelope.gain.exponentialRampToValueAtTime(0.001, now + duration);
            src.connect(filter);
            filter.connect(envelope);
            envelope.connect(this.musicGain);
            src.start(now);
            src.stop(now + duration + 0.01);
        };
        if (sixteenth === 0 || sixteenth === 8 || (bar === 7 && sixteenth === 10)) {
            tone('sine', 100, 0.36, 0.17, 47);
        }
        if (sixteenth === 4 || sixteenth === 12) noise('bandpass', 2400, 0.12, 0.10);
        if (sixteenth % 2 === 0) noise('highpass', 7100, sixteenth % 4 === 2 ? 0.054 : 0.023, sixteenth === 14 ? 0.095 : 0.045);

        const bass = this.tutorialBassPulse[sixteenth];
        if (bass) tone('triangle', this.tutorialRoots[bar] * bass, 0.24, sixteenth % 4 === 0 ? 0.23 : 0.15);
        if (sixteenth % 4 === 2) {
            this.tutorialChords[bar].forEach((f, index) => {
                tone(index === 0 ? 'triangle' : 'sine', f, 0.046, 0.13);
            });
        }
        const f = this._melodyAt('tutorial', this.step, 1);
        if (f) {
            tone('triangle', f, 0.24, sixteenth % 4 === 0 ? 0.26 : 0.16);
            tone('sine', f * 2, 0.045, 0.085);
            if (embellished && (sixteenth === 0 || sixteenth === 8)) tone('sine', f * 3, 0.029, 0.38);
        }
    },

    playTutorialFinish() {
        try {
            if (!this.ctx || this.ctx.state !== 'running' || this.isSfxMuted || this.sfxVolume <= 0) return;
            const now = this.ctx.currentTime, out = this.sfxGain || this.ctx.destination;
            [587.33, 880.00, 1108.73, 1174.66].forEach((f, i) => {
                this._tutorialTone(out, 'triangle', f, now + i * 0.084, 0.15, i === 3 ? 0.34 : 0.14);
                this._tutorialTone(out, 'sine', f * 2, now + i * 0.084, 0.045, 0.16);
            });
            this._tutorialTone(out, 'sine', 739.99, now + 0.252, 0.095, 0.30);
            this._tutorialTone(out, 'sine', 880.00, now + 0.252, 0.060, 0.30);
        } catch (e) {}
    },

    playFlap() {
        try {
            if (!this.ctx || this.ctx.state !== 'running') return;
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(280, now);
            osc.frequency.exponentialRampToValueAtTime(160, now + 0.1);
            gain.gain.setValueAtTime(0.18, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
            gain.gain.linearRampToValueAtTime(0, now + 0.1);
            osc.connect(gain);
            gain.connect(this.sfxGain || this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.1);
        } catch(e) {}
    },
    playCollect(isSpecial) {
        try {
            if (!this.ctx || this.ctx.state !== 'running') return;
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = isSpecial ? 'triangle' : 'sine';
            osc.frequency.setValueAtTime(isSpecial ? 540 : 440, now);
            osc.frequency.exponentialRampToValueAtTime(isSpecial ? 880 : 660, now + 0.15);
            gain.gain.setValueAtTime(0.2, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
            gain.gain.linearRampToValueAtTime(0, now + 0.15);
            osc.connect(gain);
            gain.connect(this.sfxGain || this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.15);
        } catch(e) {}
    },
    playThemeLose() {     // тема потеряна: тот же перелив, что при сборе темы, но наоборот — вниз, в миноре, с лёгким «сдуванием»
        try {
            if (!this.ctx || this.ctx.state !== 'running') return;
            const now = this.ctx.currentTime;
            [783.99, 622.25, 523.25, 392.0].forEach((freq, index) => {
                const t = now + index * 0.07, osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(freq, t); osc.frequency.exponentialRampToValueAtTime(freq * 0.94, t + 0.22);
                gain.gain.setValueAtTime(0.13, t);
                gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
                osc.connect(gain); gain.connect(this.sfxGain || this.ctx.destination);
                osc.start(t); osc.stop(t + 0.28);
            });
        } catch(e) {}
    },
    // Короткий стеклянный удар с быстро затухающим верхним обертоном.
    playCrystalChime(shard = -1, after = 0) {
        const ctx=this.ctx;
        if (ctx?.state!=='running' || this.isSfxMuted) return;
        const t=ctx.currentTime+after;
        const bell=(delay,hz,level,life)=>{
            const osc=ctx.createOscillator(), gain=ctx.createGain(), start=t+delay;
            osc.frequency.value=hz;
            gain.gain.setValueAtTime(.0001,start);
            gain.gain.linearRampToValueAtTime(level,start+.006);
            gain.gain.exponentialRampToValueAtTime(.0001,start+life);
            osc.connect(gain);gain.connect(this.sfxGain);
            osc.start(start);osc.stop(start+life+.01);
        };
        if (shard>=0) {
            bell(0,[988,1175,1319,1480,1760,1976,2349][shard%7],.034,.19);
        } else {
            bell(0,587.33,.16,.56);
            bell(0,1556,.038,.14);
            bell(.05,880,.106,.54);
            bell(.092,1174.66,.08,.56);
        }
    },
    playThemeCollect() {
        try {
            if (!this.ctx || this.ctx.state !== 'running') return;
            const now = this.ctx.currentTime;
            [523.25, 659.25, 783.99].forEach((freq, index) => {
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, now + index * 0.05);
                gain.gain.setValueAtTime(0.15, now + index * 0.05);
                gain.gain.exponentialRampToValueAtTime(0.001, now + index * 0.05 + 0.24);
                gain.gain.linearRampToValueAtTime(0, now + index * 0.05 + 0.25);
                osc.connect(gain);
                gain.connect(this.sfxGain || this.ctx.destination);
                osc.start(now + index * 0.05);
                osc.stop(now + index * 0.05 + 0.25);
            });
        } catch(e) {}
    },
    playUnlock(reduced=false) {
        const ctx=this.ctx;
        if(ctx?.state!=='running'||!this.sfxGain||this.isSfxMuted)return;
        // Короткое касание язычка, затем лёгкое созвучие при подъёме дужки.
        const open=reduced ? .06 : .32;
        for(const [delay,hz,vol,duration] of [[0,360,.052,.054],[.023,735,.021,.062],
            [open,523.25,.085,.38],[open+.055,784,.067,.43],[open+.12,1046.5,.043,.47]]){
            const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+delay;
            o.type=duration<.1?'triangle':'sine';
            o.frequency.setValueAtTime(hz,t);
            g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.006);
            g.gain.exponentialRampToValueAtTime(.0001,t+duration);
            o.connect(g);g.connect(this.sfxGain);o.start(t);o.stop(t+duration+.01);
        }
    },
    playFinishStar(index) {
        const ctx=this.ctx;
        if(!ctx || ctx.state!=='running' || !this.sfxGain) return;
        const root=[523.25,659.26,783.99][index], now=ctx.currentTime;
        // Короткий удар, звон и тихий верхний призвук. Третья звезда завершает аккорд.
        const notes=[[.5,.07,.14,0],[1,.14,.42,0],[2,.06,.36,.025],[3,.024,.24,.055]];
        if(index===2)notes.push([4/3,.095,.58,.095],[8/3,.045,.36,.12]);
        for(const [ratio,volume,length,offset] of notes){
            const o=ctx.createOscillator(), gain=ctx.createGain(), t=now+offset;
            o.type=ratio===1?'triangle':'sine';
            o.frequency.setValueAtTime(root*ratio,t);
            gain.gain.setValueAtTime(0,t);
            gain.gain.linearRampToValueAtTime(volume,t+.008);
            gain.gain.exponentialRampToValueAtTime(.0001,t+length);
            o.connect(gain);gain.connect(this.sfxGain);o.start(t);o.stop(t+length+.01);
        }
    },
    playStarCollect() {
        try {
            if (!this.ctx || this.ctx.state !== 'running') return;
            const now = this.ctx.currentTime;
            [783.99, 987.77, 1174.66].forEach((freq, index) => {
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(freq, now + index * 0.06);
                gain.gain.setValueAtTime(0.18, now + index * 0.06);
                gain.gain.exponentialRampToValueAtTime(0.001, now + index * 0.06 + 0.19);
                gain.gain.linearRampToValueAtTime(0, now + index * 0.06 + 0.2);
                osc.connect(gain);
                gain.connect(this.sfxGain || this.ctx.destination);
                osc.start(now + index * 0.06);
                osc.stop(now + index * 0.06 + 0.2);
            });
        } catch(e) {}
    },
    playMaxStaminaChime() {   // бывший звук щита — теперь звук увеличения максимума сил
        try {
            if (!this.ctx || this.ctx.state !== 'running') return;
            const now = this.ctx.currentTime;
            [587.33, 783.99, 1046.50, 1567.98].forEach((freq, index) => {
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(freq, now + index * 0.05);
                gain.gain.setValueAtTime(0.001, now + index * 0.05);
                gain.gain.linearRampToValueAtTime(0.24, now + index * 0.05 + 0.01);
                gain.gain.exponentialRampToValueAtTime(0.001, now + index * 0.05 + 0.21);
                gain.gain.linearRampToValueAtTime(0, now + index * 0.05 + 0.23);
                osc.connect(gain);
                gain.connect(this.sfxGain || this.ctx.destination);
                osc.start(now + index * 0.05);
                osc.stop(now + index * 0.05 + 0.23);
            });
        } catch(e) {}
    },
    playOverEat() {
        // Забавный звук надувающегося шарика / набора веса
        try {
            if (!this.ctx || this.ctx.state !== 'running') return;
            const now = this.ctx.currentTime;
            const out = this.sfxGain || this.ctx.destination;

            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            const lfo = this.ctx.createOscillator();
            const lfoGain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(130, now);
            osc.frequency.exponentialRampToValueAtTime(460, now + 0.8);
            lfo.type = 'sine';
            lfo.frequency.setValueAtTime(11, now);
            lfoGain.gain.setValueAtTime(14, now);
            lfo.connect(lfoGain);
            lfoGain.connect(osc.frequency);
            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.linearRampToValueAtTime(0.2, now + 0.1);
            gain.gain.setValueAtTime(0.2, now + 0.7);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.86);
            osc.connect(gain);
            gain.connect(out);
            osc.start(now); lfo.start(now);
            osc.stop(now + 0.88); lfo.stop(now + 0.88);

            // шипение воздуха
            const len = Math.floor(this.ctx.sampleRate * 0.7);
            const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
            const data = buf.getChannelData(0);
            for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
            const noise = this.ctx.createBufferSource();
            noise.buffer = buf;
            const bp = this.ctx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.setValueAtTime(2200, now);
            const ng = this.ctx.createGain();
            ng.gain.setValueAtTime(0.09, now);
            ng.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
            noise.connect(bp); bp.connect(ng); ng.connect(out);
            noise.start(now);

            // финальный писк «шарика»
            const sq = this.ctx.createOscillator();
            const sg = this.ctx.createGain();
            sq.type = 'sine';
            sq.frequency.setValueAtTime(700, now + 0.78);
            sq.frequency.exponentialRampToValueAtTime(1150, now + 0.95);
            sg.gain.setValueAtTime(0.0001, now + 0.78);
            sg.gain.linearRampToValueAtTime(0.12, now + 0.8);
            sg.gain.exponentialRampToValueAtTime(0.001, now + 0.96);
            sq.connect(sg); sg.connect(out);
            sq.start(now + 0.78); sq.stop(now + 0.97);
        } catch(e) {}
    },
    playDrunk() {
        // Забавная икота + «плывущий» звук
        try {
            if (!this.ctx || this.ctx.state !== 'running') return;
            const now = this.ctx.currentTime;
            const out = this.sfxGain || this.ctx.destination;

            const hic = (t, base) => {
                const o = this.ctx.createOscillator();
                const g = this.ctx.createGain();
                o.type = 'square';
                o.frequency.setValueAtTime(base, t);
                o.frequency.exponentialRampToValueAtTime(base * 2.0, t + 0.04);
                o.frequency.exponentialRampToValueAtTime(base * 0.8, t + 0.16);
                g.gain.setValueAtTime(0.0001, t);
                g.gain.linearRampToValueAtTime(0.13, t + 0.015);
                g.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
                o.connect(g); g.connect(out);
                o.start(t); o.stop(t + 0.18);
            };
            hic(now, 210);
            hic(now + 0.3, 185);

            // «плывущее» пьяное вибрато
            const w = this.ctx.createOscillator();
            const wg = this.ctx.createGain();
            const lfo = this.ctx.createOscillator();
            const lg = this.ctx.createGain();
            w.type = 'sine';
            w.frequency.setValueAtTime(520, now + 0.55);
            w.frequency.exponentialRampToValueAtTime(240, now + 1.25);
            lfo.type = 'sine';
            lfo.frequency.setValueAtTime(7, now + 0.55);
            lg.gain.setValueAtTime(34, now + 0.55);
            lfo.connect(lg); lg.connect(w.frequency);
            wg.gain.setValueAtTime(0.0001, now + 0.55);
            wg.gain.linearRampToValueAtTime(0.16, now + 0.65);
            wg.gain.exponentialRampToValueAtTime(0.001, now + 1.25);
            w.connect(wg); wg.connect(out);
            w.start(now + 0.55); lfo.start(now + 0.55);
            w.stop(now + 1.27); lfo.stop(now + 1.27);
        } catch(e) {}
    },
    _iceNoise() {
        if (!this._sfxNoiseBuf) {
            const nb = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * 0.3), this.ctx.sampleRate);
            const d = nb.getChannelData(0);
            for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
            this._sfxNoiseBuf = nb;
        }
        return this._sfxNoiseBuf;
    },
    _iceCrack(t, freq, vol, dur) {
        const ns = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
        ns.buffer = this._iceNoise();
        f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); f.Q.setValueAtTime(3, t);
        g.gain.setValueAtTime(vol, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + dur);
        ns.connect(f); f.connect(g); g.connect(this.sfxGain || this.ctx.destination);
        ns.start(t); ns.stop(t + dur + 0.02);
    },
    playFreeze() {
        try {
            if (!this.ctx || this.ctx.state !== 'running') return;
            const now = this.ctx.currentTime;
            // хруст нарастающего льда
            for (let i = 0; i < 7; i++) this._iceCrack(now + i * 0.045, 2500 + Math.random() * 3500, 0.22, 0.05);
            [2093.0, 1760.0, 1567.98, 1318.51, 1046.5].forEach((f, i) => {
                const o = this.ctx.createOscillator(), g = this.ctx.createGain();
                o.type = 'sine';
                o.frequency.setValueAtTime(f, now + i * 0.06);
                g.gain.setValueAtTime(0.0001, now + i * 0.06);
                g.gain.linearRampToValueAtTime(0.16, now + i * 0.06 + 0.01);
                g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.4);
                o.connect(g); g.connect(this.sfxGain || this.ctx.destination);
                o.start(now + i * 0.06); o.stop(now + i * 0.06 + 0.42);
            });
        } catch (e) {}
    },
    playFreezeEnd() {
        try {
            if (!this.ctx || this.ctx.state !== 'running') return;
            const now = this.ctx.currentTime;
            // лёд трескается и осыпается звонкими осколками
            this._iceCrack(now, 900, 0.4, 0.12);
            for (let i = 0; i < 9; i++) this._iceCrack(now + 0.05 + i * 0.04 + Math.random() * 0.02, 3000 + Math.random() * 4000, 0.18, 0.06);
            [1046.5, 1318.51, 1567.98].forEach((f, i) => {
                const o = this.ctx.createOscillator(), g = this.ctx.createGain();
                o.type = 'triangle';
                o.frequency.setValueAtTime(f, now + i * 0.05);
                g.gain.setValueAtTime(0.0001, now + i * 0.05);
                g.gain.linearRampToValueAtTime(0.12, now + i * 0.05 + 0.01);
                g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.25);
                o.connect(g); g.connect(this.sfxGain || this.ctx.destination);
                o.start(now + i * 0.05); o.stop(now + i * 0.05 + 0.27);
            });
        } catch (e) {}
    },
    playDrunkEnd() {
        // Короткий «обратный» звук входа в опьянение: плывущий тон вверх
        try {
            if (!this.ctx || this.ctx.state !== 'running') return;
            const now = this.ctx.currentTime;
            const out = this.sfxGain || this.ctx.destination;
            const w = this.ctx.createOscillator();
            const wg = this.ctx.createGain();
            const lfo = this.ctx.createOscillator();
            const lg = this.ctx.createGain();
            w.type = 'sine';
            w.frequency.setValueAtTime(240, now);
            w.frequency.exponentialRampToValueAtTime(520, now + 0.45);
            lfo.type = 'sine';
            lfo.frequency.setValueAtTime(7, now);
            lg.gain.setValueAtTime(30, now);
            lfo.connect(lg); lg.connect(w.frequency);
            wg.gain.setValueAtTime(0.0001, now);
            wg.gain.linearRampToValueAtTime(0.15, now + 0.3);
            wg.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
            w.connect(wg); wg.connect(out);
            w.start(now); lfo.start(now);
            w.stop(now + 0.52); lfo.stop(now + 0.52);
        } catch(e) {}
    },
    playOverEatEnd() {
        // Сова «сдувается»: обратный звук надувающегося шарика
        try {
            if (!this.ctx || this.ctx.state !== 'running') return;
            const now = this.ctx.currentTime;
            const out = this.sfxGain || this.ctx.destination;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            const lfo = this.ctx.createOscillator();
            const lfoGain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(460, now);
            osc.frequency.exponentialRampToValueAtTime(120, now + 0.6);
            lfo.type = 'sine';
            lfo.frequency.setValueAtTime(13, now);
            lfoGain.gain.setValueAtTime(16, now);
            lfo.connect(lfoGain); lfoGain.connect(osc.frequency);
            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.linearRampToValueAtTime(0.2, now + 0.04);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
            osc.connect(gain); gain.connect(out);
            osc.start(now); lfo.start(now);
            osc.stop(now + 0.64); lfo.stop(now + 0.64);

            const len = Math.floor(this.ctx.sampleRate * 0.55);
            const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
            const data = buf.getChannelData(0);
            for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
            const noise = this.ctx.createBufferSource();
            noise.buffer = buf;
            const bp = this.ctx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.setValueAtTime(2400, now);
            bp.frequency.exponentialRampToValueAtTime(900, now + 0.55);
            const ng = this.ctx.createGain();
            ng.gain.setValueAtTime(0.1, now);
            ng.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
            noise.connect(bp); bp.connect(ng); ng.connect(out);
            noise.start(now);
        } catch(e) {}
    },
    playSlowEnter() {   // вход в замедление: тон мягко «оседает» вниз (раньше это был звук сжатия труб)
        try {
            if (!this.ctx || this.ctx.state !== 'running') return;
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(380, now);
            osc.frequency.exponentialRampToValueAtTime(100, now + 0.34);
            gain.gain.setValueAtTime(0.20, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.33);
            gain.gain.linearRampToValueAtTime(0, now + 0.34);
            osc.connect(gain);
            gain.connect(this.sfxGain || this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.34);
        } catch(e) {}
    },
    // Трубы сжимаются — тяжёлый гидравлический пресс, ровно на время, пока трубы съезжаются (dur, сек):
    // низкий гул механизма нарастает, шипит гидравлика, тикает храповик — и в конце металлический лязг фиксатора.
    // В стиле звуков «Водонапора»: шумовые полосы и гул, без мультяшных тонов
    playCompressStart(dur) {
        try {
            if (!this.ctx || this.ctx.state !== 'running') return;
            const D = Math.max(0.45, Math.min(2.6, dur || 0.72)), t = this.ctx.currentTime + 0.02;
            this._toneSweep(t, D + 0.08, 46, 69, 220, 520, 0.07, 'sawtooth', 0.35);       // гул механизма поднимается
            this._toneSweep(t, D + 0.08, 92, 138, 300, 700, 0.025, 'square', 0.4);         // обертон — «металл под нагрузкой»
            this._noiseBand(t, D, 420, 1900, 1.1, 0.075, 0.25);                            // гидравлика: шипение растёт
            const n = Math.max(3, Math.round(D / 0.16));                                   // храповик: щелчки по ходу сжатия
            for (let i = 1; i < n; i++) this._noiseBand(t + D * i / n, 0.035, 3200, 2600, 4, 0.05, 0.2);
            this._compressClank(t + D, 1);
        } catch (e) {}
    },
    // Трубы расходятся — фиксатор отщёлкивается, гидравлика стравливает давление, гул механизма уходит вниз (dur — время разжатия)
    playCompressEnd(dur) {
        try {
            if (!this.ctx || this.ctx.state !== 'running') return;
            const D = Math.max(0.45, Math.min(2.6, dur || 0.72)), t = this.ctx.currentTime + 0.02;
            this._compressClank(t, 0.6);
            this._noiseBand(t + 0.03, D, 2000, 380, 1.0, 0.08, 0.12);                      // сброс давления: «пшшш» вниз
            this._toneSweep(t + 0.03, D + 0.05, 69, 41, 520, 200, 0.06, 'sawtooth', 0.15);  // гул опускается
            this._toneSweep(t + 0.03, D + 0.05, 138, 82, 700, 280, 0.02, 'square', 0.15);
        } catch (e) {}
    },
    // металлический лязг фиксатора: глухой удар + короткий звон металла (k — сила)
    _compressClank(t, k) {
        const ctx = this.ctx, out = this.sfxGain || ctx.destination;
        this._noiseBand(t, 0.09, 2600, 1400, 1.4, 0.09 * k, 0.05);
        const th = ctx.createOscillator(), tg = ctx.createGain();
        th.type = 'sine'; th.frequency.setValueAtTime(120, t); th.frequency.exponentialRampToValueAtTime(48, t + 0.18);
        tg.gain.setValueAtTime(0.0001, t); tg.gain.linearRampToValueAtTime(0.16 * k, t + 0.008); tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
        th.connect(tg); tg.connect(out); th.start(t); th.stop(t + 0.25);
        [[587, 0.02], [881, 0.014], [1318, 0.008]].forEach(([f, v]) => {   // звон — ре, ля, ми (в тональности игры)
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.type = 'triangle'; o.frequency.value = f;
            g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * k, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
            o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.5);
        });
    },
    playSlowExit() {   // выход из замедления: тон «поднимается» обратно (раньше это был звук разжатия труб)
        try {
            if (!this.ctx || this.ctx.state !== 'running') return;
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(100, now);
            osc.frequency.exponentialRampToValueAtTime(380, now + 0.34);
            gain.gain.setValueAtTime(0.20, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.33);
            gain.gain.linearRampToValueAtTime(0, now + 0.34);
            osc.connect(gain);
            gain.connect(this.sfxGain || this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.34);
        } catch(e) {}
    },
    playSkyScatter(drone, large) {
        if (this.ctx?.state !== 'running' || this.isSfxMuted || !this.sfxVolume || document.hidden) return;
        try {
            const t = this.ctx.currentTime;
            if (drone) {
                this._noiseBand(t,.09,5150,1150,1.3,.19,.04);
                this._crackle(t+.034,.21,3900,1200,.12,1.6);
                return;
            }
            // Короткий хлопок крыла и два более тихих взмаха вслед за перьями.
            const pitch = large ? .77 : 1;
            this._noiseBand(t,.078,3300*pitch,780*pitch,.95,.19,.08);
            this._noiseBand(t+.062,.10,700*pitch,2450*pitch,.9,.14,.32);
            this._noiseBand(t+.142,.13,2200*pitch,530*pitch,1.12,.09,.13);
        } catch(e) {}
    },
    playHit(pipe=false) {
        try {
            if (!this.ctx || this.ctx.state !== 'running') return;
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'square';
            osc.frequency.setValueAtTime(140, now);
            osc.frequency.exponentialRampToValueAtTime(40, now + 0.2);
            // Прежний тембр удара. Короткая атака убирает щелчок на старте.
            gain.gain.setValueAtTime(pipe ? .0001 : .3, now);
            if(pipe)gain.gain.linearRampToValueAtTime(.28,now+.004);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
            gain.gain.linearRampToValueAtTime(0, now + 0.2);
            osc.connect(gain);
            gain.connect(this.sfxGain || this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.2);
        } catch(e) {}
    },
    // Плавно меняет общую громкость (0 — тишина, 1 — обычная) за sec секунд
    fadeTo(v, sec) {
        if (!this.ctx || !this.fadeGain) return;
        const g = this.fadeGain.gain, t = this.ctx.currentTime;
        g.cancelScheduledValues(t);
        g.setValueAtTime(g.value, t);
        g.linearRampToValueAtTime(v, t + sec);
    },
    // Игру не видно (свернули приложение, ушли на другую вкладку): звук за секунду уходит в ноль
    onHidden() {
        if (!this.ctx) return;
        this.stopLake();
        this.fadeTo(0, 1.0);
        clearTimeout(this._suspT);
        this._suspT = setTimeout(() => {
            if (document.hidden && this.ctx.state === 'running') this.ctx.suspend().catch(() => {});
        }, 1150);
    },
    // Игра снова на экране: звук за секунду плавно возвращается
    onVisible() {
        if (!this.ctx || !this.fadeGain) return;
        clearTimeout(this._suspT);
        if (this.ctx.state !== 'running') {
            this.fadeGain.gain.setValueAtTime(0, this.ctx.currentTime);
            this.ctx.resume().then(() => this.fadeTo(1, 1.0)).catch(() => {});
        } else {
            this.fadeTo(1, 1.0);
        }
    },
    // ===== Погода: ветер и дождь (постоянный фон, громкость по силе грозы) и далёкий гром =====
    _weatherInit() {
        if (this._wx || !this.ctx) return;
        const ctx = this.ctx;
        this._ensureWindBuf();
        const out = this.sfxGain || ctx.destination;
        // дождь: шум без низов и верхов — ровный шелест
        const rs = ctx.createBufferSource(); rs.buffer = this._windBuf; rs.loop = true;
        const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1100;
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6500;
        const rg = ctx.createGain(); rg.gain.value = 0;
        rs.connect(hp); hp.connect(lp); lp.connect(rg); rg.connect(out);
        // ветер: низкая полоса шума, частота и громкость медленно «гуляют» — порывы
        const ws = ctx.createBufferSource(); ws.buffer = this._windBuf; ws.loop = true;
        const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 360; bp.Q.value = 0.9;
        const gust = ctx.createGain(); gust.gain.value = 0.75;
        const wg = ctx.createGain(); wg.gain.value = 0;
        ws.connect(bp); bp.connect(gust); gust.connect(wg); wg.connect(out);
        const l1 = ctx.createOscillator(); l1.frequency.value = 0.11; const l1g = ctx.createGain(); l1g.gain.value = 140; l1.connect(l1g); l1g.connect(bp.frequency);
        const l2 = ctx.createOscillator(); l2.frequency.value = 0.17; const l2g = ctx.createGain(); l2g.gain.value = 0.25; l2.connect(l2g); l2g.connect(gust.gain);
        const t = ctx.currentTime;
        rs.start(t, 0.37); ws.start(t, 2.1); l1.start(t); l2.start(t);
        this._wx = { rg, wg, lp, sources:[rs,ws,l1,l2] };
    },
    // отдельные капли: короткий звонкий щелчок (полоса шума с быстрым затуханием), высота и громкость случайные
    _rainDrop(t, vol) {
        const ctx = this.ctx, src = ctx.createBufferSource(); src.buffer = this._windBuf;
        const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400 + Math.random() * 4200; bp.Q.value = 2.5 + Math.random() * 4;
        const g = ctx.createGain(), d = 0.02 + Math.random() * 0.05;
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        src.connect(bp); bp.connect(g); g.connect(this.sfxGain || ctx.destination);
        src.start(t, Math.random() * 1.5, d + 0.02);
    },
    _rainDropsLoop() {
        const W = this._wx; if (!W || !this.ctx) return;
        W.rain = W.rain == null ? 0 : W.rain + ((W.rainTarget || 0) - W.rain) * (W.quick ? 0.35 : 0.06);   // выход в меню — капли стихают за ~1 с   // частота капель меняется плавно (~2 с)
        const r = W.rain;
        if (r < 0.008 && (W.rainTarget || 0) < 0.01) { W.dropTimer = 0; W.rain = 0; return; }
        if (this.ctx.state === 'running') {
            const now = this.ctx.currentTime, span = 0.1, rate = 2.5 + 75 * Math.pow(r, 1.3);   // капель в секунду
            let n = 0; const lam = rate * span; let p = Math.exp(-lam), s = p, u = Math.random(); while (u > s && n < 30) { n++; p *= lam / n; s += p; }
            const vol = 0.035 + 0.03 * Math.min(1, r * 2);
            for (let i = 0; i < n; i++) this._rainDrop(now + 0.02 + Math.random() * span, vol * (0.35 + Math.random() * 0.65));
        }
        W.dropTimer = setTimeout(() => this._rainDropsLoop(), 100);
    },
    // Один комплект фильтров на бурю. Шум низкого фронта, свист и сухие удары песчинок.
    _sandWind(power, gust, quick) {
        const c = this.ctx, w = this._wx, now = c.currentTime;
        if (!w.sand && !power) return;
        if (!w.sand) {
            const out = c.createGain(), sources = [];
            out.gain.value = 0;
            out.connect(this.sfxGain || c.destination);
            const band = (hz, q, level, rate, offset, buffer=this._windBuf) => {
                const s=c.createBufferSource(), f=c.createBiquadFilter(), g=c.createGain();
                s.buffer=buffer; s.loop=true; s.playbackRate.value=rate;
                f.type='bandpass'; f.frequency.value=hz; f.Q.value=q;
                g.gain.value=level;
                s.connect(f); f.connect(g); g.connect(out);
                s.start(now,offset); sources.push(s);
                return f.frequency;
            };
            const front=band(190,.8,.29,.86,.27);
            const whistle=band(760,4.4,.083,1.14,1.4);
            // Одна короткая дорожка вместо отдельного аудиоузла на каждую песчинку.
            if (!this._sandGrains || this._sandGrains.sampleRate!==c.sampleRate) {
                this._sandGrains=c.createBuffer(1,Math.floor(c.sampleRate*3.7),c.sampleRate);
                const data=this._sandGrains.getChannelData(0), rnd=cityRng(80375);
                for (let i=0;i<740;i++) {
                    const len=Math.floor(c.sampleRate*(.003+rnd()*.017));
                    const start=Math.floor(rnd()*(data.length-len)), k=rnd()*.52;
                    for(let j=0;j<len;j++) data[start+j]+=(rnd()*2-1)*k*(1-j/len)**2;
                }
            }
            const grit=band(3100,1.3,.12,1,0,this._sandGrains);
            w.sand={out,sources,front,whistle,grit};
        }
        const {out,sources,front,whistle,grit}=w.sand;
        if (!power) {
            const fade=quick?.14:.24;
            out.gain.setTargetAtTime(0,now,fade);
            sources.forEach(s=>s.stop(now+fade*6));
            w.sand=null;
            return;
        }
        front.setTargetAtTime(120+125*gust,now,.28);
        whistle.setTargetAtTime(420+410*gust+130*power,now,.42);
        grit.setTargetAtTime(1900+2050*gust,now,.15);
        out.gain.setTargetAtTime(power*(.26+.78*gust),now,.15);
    },
    weatherSet(rain, wind, fast, quick, sand=0, gust=0) {   // quick — выход в меню: дождь и ветер стихают за ~1 с
        if (!this.ctx) return;
        if (!this._wx) { if (rain <= 0 && wind <= 0 && !sand) return; this._weatherInit(); }
        const t = this.ctx.currentTime;
        this._sandWind(sand, gust, quick);
        this._wx.rg.gain.cancelScheduledValues(t); this._wx.wg.gain.cancelScheduledValues(t);
        // дождь из отдельных капель: сначала редкие «кап… кап», потом всё чаще, и только в сильный дождь их перекрывает сплошной шум ливня
        const W = this._wx; W.rainTarget = rain; W.quick = !!quick; if (fast) W.rain = rain;
        // Новая погода отменяет остановку. Через десять постоянных времени
        // даже с максимального уровня остаётся меньше 0,005% громкости.
        const fade=quick ? 0.22 : fast ? 0.15 : 1.6;
        W.retireAt=rain>0||wind>0||sand ? 0 : t+10*Math.max(.2,fade);
        if (!W.dropTimer && rain > 0.01) this._rainDropsLoop();
        const wash = rain < 0.2 ? 0 : Math.pow(Math.min(1, (rain - 0.2) / 0.8), 1.5);
        this._wx.rg.gain.setTargetAtTime(0.1 * wash, t, fade);   // игра началась в дождь — шум сразу
        this._wx.lp.frequency.cancelScheduledValues(t); this._wx.lp.frequency.setTargetAtTime(2400 + 4400 * rain, t, 1.2);
        this._wx.wg.gain.setTargetAtTime(wind < 0.015 ? 0 : wind * 0.11, t, fast&&!quick ? 0.2 : fade);
    },
    // далёкий гром: глухой низкий раскат с запаздыванием после вспышки (чем дальше, тем позже и тише)
    playThunder(delay, power) {
        const ctx = this.ctx; if (!ctx) return;
        this._ensureWindBuf();
        const t = ctx.currentTime + delay, v = 0.32 * power, dur = 3.6 + Math.random() * 1.2;
        const src = ctx.createBufferSource(); src.buffer = this._windBuf; src.loop = true;
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.6;
        lp.frequency.setValueAtTime(260 + 160 * power, t); lp.frequency.exponentialRampToValueAtTime(70, t + dur);
        const lp2 = ctx.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = 420;
        const g = ctx.createGain(), G = g.gain;
        G.setValueAtTime(0.0001, t);
        G.linearRampToValueAtTime(v * 0.6, t + 0.18);
        G.linearRampToValueAtTime(v, t + 0.42);
        G.linearRampToValueAtTime(v * 0.5, t + 0.8);
        G.linearRampToValueAtTime(v * 0.85, t + 1.1);
        G.linearRampToValueAtTime(v * 0.38, t + 1.7);
        G.linearRampToValueAtTime(v * 0.5, t + 2.1);
        G.exponentialRampToValueAtTime(0.001, t + dur); G.linearRampToValueAtTime(0, t + dur + 0.02);
        src.connect(lp); lp.connect(lp2); lp2.connect(g); g.connect(this.sfxGain || ctx.destination);
        src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
    },
    // ===== ШАЗАМ: электрические звуки =====
    // треск: полоса шума, громкость которой скачет случайными ступеньками (как искрение)
    _crackle(t, dur, f0, f1, vol, q, output = this.sfxGain) {
        const ctx = this.ctx;
        this._ensureWindBuf();
        const src = ctx.createBufferSource(); src.buffer = this._windBuf; src.loop = true;
        const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q || 1.4;
        bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + dur);
        const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t);
        let tt = t;
        while (tt < t + dur) {
            const k = (tt - t) / dur, env = Math.sin(Math.PI * Math.min(1, k * 1.15)) ;
            g.gain.setValueAtTime(Math.max(0.0001, vol * env * (Math.random() < 0.35 ? 0.08 : 0.4 + Math.random() * 0.6)), tt);
            tt += 0.012 + Math.random() * 0.03;
        }
        g.gain.setValueAtTime(0.0001, t + dur);
        src.connect(bp); bp.connect(g); g.connect(output || ctx.destination);
        src.start(t, Math.random() * 3); src.stop(t + dur + 0.03);
    },
    // гудящий разряд: пила с быстрым дрожанием высоты
    _buzz(t, dur, f0, f1, vol, cut) {
        const ctx = this.ctx, o = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
        lfo.type = 'square'; lfo.frequency.value = 37; lg.gain.value = f0 * 0.08; lfo.connect(lg); lg.connect(o.frequency);
        lp.type = 'lowpass'; lp.frequency.value = cut || 1800; lp.Q.value = 3;
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.05, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
        o.connect(lp); lp.connect(g); g.connect(this.sfxGain || ctx.destination);
        o.start(t); lfo.start(t); o.stop(t + dur + 0.03); lfo.stop(t + dur + 0.03);
    },
    playShazamArm() {     // первое нажатие: кнопка «заряжена» — короткий щелчок-искра
        try { if (!this.ctx || this.ctx.state !== 'running') return; const t = this.ctx.currentTime; this._crackle(t, 0.16, 2600, 4200, 0.12, 2); this._buzz(t, 0.14, 420, 640, 0.05, 2200); } catch (e) {}
    },
    playShazamCharge() {  // зарядка (1,6 с): треск нарастает, гул поднимается
        try {
            if (!this.ctx || this.ctx.state !== 'running') return; const t = this.ctx.currentTime;
            this._crackle(t, 1.6, 900, 5200, 0.16, 1.2); this._buzz(t, 1.6, 70, 260, 0.07, 900); this._toneSweep(t, 1.6, 110, 440, 300, 2400, 0.05, 'square', 0.85);
        } catch (e) {}
    },
    playShazamZap() {     // удар щита о трубу во время зарядки
        try { if (!this.ctx || this.ctx.state !== 'running') return; const t = this.ctx.currentTime; this._crackle(t, 0.1, 3000, 1800, 0.14, 2.5); } catch (e) {}
    },
    playShazamLaunch() {  // рывок вперёд: удар разряда и свист
        try {
            if (!this.ctx || this.ctx.state !== 'running') return; const t = this.ctx.currentTime;
            this._buzz(t, 0.5, 220, 55, 0.14, 2600); this._crackle(t, 0.45, 5000, 900, 0.2, 1); this._noiseBand(t, 0.9, 500, 2400, 1.2, 0.1, 0.15);
        } catch (e) {}
    },
    playShazamWarn(n) {   // ШАЗАМ скоро кончится: короткий электрический «дзинь», с каждым разом ниже и тише (n = 3, 2, 1)
        try {
            if (!this.ctx || this.ctx.state !== 'running') return; const t = this.ctx.currentTime;
            const f = 560 + 90 * n, v = 0.03 + 0.008 * n;   // n = 5…1: каждый следующий ниже
            this._toneSweep(t, 0.16, f, f * 0.92, 3200, 1800, v, 'square', 0.06);
            this._crackle(t, 0.12, 3600, 2400, 0.05, 2);
        } catch (e) {}
    },
    playShazamPowerDown() {   // заряд ШАЗАМа иссяк: гул уходит вниз, как выключающийся мотор
        try {
            if (!this.ctx || this.ctx.state !== 'running') return; const t = this.ctx.currentTime;
            this._buzz(t, 0.9, 340, 55, 0.07, 1400); this._toneSweep(t, 0.9, 520, 90, 2200, 300, 0.035, 'sawtooth', 0.05);
        } catch (e) {}
    },
    playShazamEnd() {     // эффект закончился: разряд стихает
        try { if (!this.ctx || this.ctx.state !== 'running') return; const t = this.ctx.currentTime; this._crackle(t, 0.6, 3200, 600, 0.1, 1.2); this._buzz(t, 0.6, 260, 60, 0.06, 900); } catch (e) {}
    },
    // Один короткий дальний хлопок. Два отражения и рассеянный хвост
    // запекаются в тот же буфер, чтобы пауза гасила весь звук сразу.
    _fireworkBuffer(c){
        const rate=c.sampleRate;
        if(this._salute?.sampleRate===rate)return this._salute;
        const buffer=c.createBuffer(1,Math.ceil(rate*.72),rate);
        const data=buffer.getChannelData(0),rand=cityRng(39721);
        const k=hz=>1-Math.exp(-2*Math.PI*hz/rate);
        const body=k(235),air=k(2450),floor=k(55),wall=k(790);
        let low=0,mid=0,bass=0,blur=0;
        const d1=Math.round(rate*.112),d2=Math.round(rate*.209);
        for(let i=0;i<data.length;i++){
            const t=i/rate,n=rand()*2-1;
            low+=body*(n-low);mid+=air*(n-mid);bass+=floor*(low-bass);
            const attack=1-Math.exp(-t*630);
            const thud=Math.sin(2*Math.PI*(84*t+1.6*(1-Math.exp(-t*48))));
            const dry=attack*((low-bass)*2.6*Math.exp(-t*7.8)+
                .83*(mid-low)*Math.exp(-t*45)+thud*.37*Math.exp(-t*24));
            blur+=wall*((i>=d1 ? .23*data[i-d1]:0)+(i>=d2 ? .115*data[i-d2]:0)-blur);
            data[i]=(dry+blur)*Math.min(1,(data.length-i)/(.06*rate));
        }
        return this._salute=buffer;
    },
    // Каждый тур повторяет начало той же фразы и добавляет один звук.
    // Моно-сэмплы строятся по одному при старте ракеты, без загрузки файлов.
    _saluteNotes:[],
    _saluteHz(index){
        return 440*2**(([66,73,71,68,70,75,78][index]-69)/12);
    },
    saluteTravel(frames,dt){
        // Подгоняем оставшийся путь ракеты под уже назначенный музыкальный шаг.
        // Вспышка, нота и хлопок по-прежнему запускаются одним кадром.
        if(this.mode!=='game'||this.isMusicMuted||this.isSfxMuted||!this.musicVolume||
            !this.sfxVolume||this.ctx?.state!=='running')return frames;
        const now=this.ctx.currentTime, target=now+(frames-dt)/60;
        let best=frames, error=.095;
        for(const n of this.flightNotes){
            const diff=Math.abs(n.start-target);
            if(diff<error && n.start>now+.08){
                best=(n.start-now)*60+dt;
                error=diff;
            }
        }
        return best;
    },
    _saluteRate(index,now){
        const n=this.mode==='game' && this._soundingStep(now);
        const step=n ? n.step : 0;
        const phrase=routeScore.phrase(step);
        const chord=phrase?.chord || this.menuChords[Math.floor(step/8)%4];
        const lead=(phrase?.lead || this._cityBar(step))[step%8];
        // Сохраняем контур фразы, избегая тесного диссонанса с ведущим голосом.
        const hz=this._saluteHz(index);
        let shift=0, best=Infinity;
        for(const tone of chord){
            const oct=Math.log2(tone/hz);
            const delta=oct-Math.round(oct);
            const interval=lead ? Math.abs(Math.round(12*Math.log2(tone/lead)))%12 : 0;
            const clash=interval===1||interval===11||interval===6;
            const cost=Math.abs(delta)*12+(clash ? 4 : 0);
            if(cost<best){best=cost;shift=delta}
        }
        return 2**shift*(n?.pitch || 1);
    },
    _saluteNote(index){
        if(this._saluteNotes[index])return this._saluteNotes[index];
        const hz=this._saluteHz(index);
        const rate=24000,n=rate*1.5,buffer=this.ctx.createBuffer(1,n,rate),data=buffer.getChannelData(0);
        const length=index===6?1.28:1;
        for(const [ratio,level,decay,attack] of [[1,1,.215,.008],[2.004,.27,.12,.005],
            [3.01,.094,.084,.004],[4.18,.042,.049,.004],[.5,.32,.115,.008],[1.004,.27,.255,.014]]){
            const fall=Math.exp(-1/(rate*decay*length)),rise=Math.exp(-1/(rate*attack));
            const w=2*Math.PI*hz*ratio;
            let amp=level*(370/hz)**.28,on=1;
            for(let i=0;i<rate*1.2&&amp>.0001;i++){
                const t=i/rate;
                data[i]+=Math.sin(w*(t+.000094*(1-Math.exp(-63*t))))*amp*(1-on);
                amp*=fall;on*=rise;
            }
        }
        // Короткие отражения улицы. Обратный проход не даёт повторного эха.
        for(let i=n-1;i>=2880;i--){
            data[i]+=.142*data[i-2880]+(i>=5496 ? .067*data[i-5496] : 0);
        }
        return this._saluteNotes[index]=buffer;
    },
    playFirework(index=0,count=1,x=.5){
        const c=this.ctx;
        if(c?.state!=='running'||!this.sfxGain||this.isSfxMuted||!this.sfxVolume||document.hidden)return;
        const src=c.createBufferSource(),gain=c.createGain(),now=c.currentTime;
        src.buffer=this._fireworkBuffer(c);
        const accent=[1,.87,.79,.94,.80,.85,1.03][index]??1;
        src.playbackRate.value=[.96,1.10,1.04,.92,1.02,1.13,.89][index]??1;
        const close=now-this._lastSalute<.105;
        this._lastSalute=now;
        gain.gain.value=accent*(close ? .044 : .078);
        if(c.createStereoPanner){
            const pan=c.createStereoPanner();
            pan.pan.value=Math.max(-.35,Math.min(.35,(x-.5)*.8));
            src.connect(pan);pan.connect(gain);
        }else src.connect(gain);
        gain.connect(this.sfxGain);
        const voice={src,gain};
        this._lakeVoices.add(voice);
        src.onended=()=>{this._lakeVoices.delete(voice);src.disconnect();gain.disconnect()};
        if(index<7&&this.musicGain&&!this.isMusicMuted&&this.musicVolume>0){
            const note=c.createBufferSource(),level=c.createGain();
            note.buffer=this._saluteNote(index);
            note.playbackRate.value=this._saluteRate(index,now);
            level.gain.value=.105*accent*Math.sqrt(Math.min(1,this.sfxVolume));
            note.connect(level);level.connect(this.musicGain);
            const tail={src:note,gain:level};
            this._lakeVoices.add(tail);
            note.onended=()=>{this._lakeVoices.delete(tail);note.disconnect();level.disconnect()};
            note.start(now);
        }
        src.start(now);
    },
    playShieldEnd(red) {
        if(this.ctx?.state!=='running'||this.isSfxMuted||!this.sfxVolume||document.hidden)return;
        const t=this.ctx.currentTime,k=red ? .79 : 1;
        // Короткий хлопок плёнки и два более тихих пузырька.
        this._toneSweep(t,.071,392*k,858*k,2450,1600,.155,'sine',.055);
        this._toneSweep(t+.006,.085,285*k,163*k,1080,620,.076,'triangle',.06);
        this._toneSweep(t+.062,.053,674*k,1240*k,3200,2100,.075,'sine',.09);
        this._toneSweep(t+.134,.044,885*k,1520*k,3600,2400,.037,'sine',.12);
    },
    playShieldBump() {
        try {
            if (!this.ctx || this.ctx.state !== 'running') return;
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(260, now);
            osc.frequency.exponentialRampToValueAtTime(120, now + 0.14);
            g.gain.setValueAtTime(0.0001, now);
            g.gain.linearRampToValueAtTime(0.32, now + 0.008);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
            osc.connect(g); g.connect(this.sfxGain || this.ctx.destination);
            osc.start(now); osc.stop(now + 0.2);
        } catch (e) {}
    },
    playMaxUp() {
        try {
            if (!this.ctx || this.ctx.state !== 'running') return;
            const now = this.ctx.currentTime;
            // восходящий «заряд» и яркий аккорд
            const sw = this.ctx.createOscillator(), sg = this.ctx.createGain();
            sw.type = 'sawtooth';
            sw.frequency.setValueAtTime(220, now);
            sw.frequency.exponentialRampToValueAtTime(880, now + 0.45);
            const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(1800, now);
            sg.gain.setValueAtTime(0.0001, now);
            sg.gain.linearRampToValueAtTime(0.12, now + 0.05);
            sg.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
            sw.connect(lp); lp.connect(sg); sg.connect(this.sfxGain || this.ctx.destination);
            sw.start(now); sw.stop(now + 0.52);
            [523.25, 659.25, 783.99, 1046.50].forEach((f) => {
                const o2 = this.ctx.createOscillator(), g2 = this.ctx.createGain();
                o2.type = 'triangle';
                o2.frequency.setValueAtTime(f, now + 0.42);
                g2.gain.setValueAtTime(0.0001, now + 0.42);
                g2.gain.linearRampToValueAtTime(0.14, now + 0.45);
                g2.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
                o2.connect(g2); g2.connect(this.sfxGain || this.ctx.destination);
                o2.start(now + 0.42); o2.stop(now + 1.22);
            });
        } catch (e) {}
    },
    playShieldCollect(red = false) {
        // возникновение энергетического щита: мягкий низкий «пузырь» надувается, гудит и растворяется (~0.4 с)
        try {
            if (!this.ctx || this.ctx.state !== 'running') return;
            const now = this.ctx.currentTime, out = this.sfxGain || this.ctx.destination;
            // У красного щита мягче атака, ниже гул и нисходящее мерцание.
            const th = this.ctx.createOscillator(), thg = this.ctx.createGain();
            th.type = 'sine';
            th.frequency.setValueAtTime(150, now);
            th.frequency.exponentialRampToValueAtTime(65, now + 0.16);
            thg.gain.setValueAtTime(0.0001, now);
            thg.gain.linearRampToValueAtTime(red ? 0.13 : 0.3, now + (red ? 0.055 : 0.015));
            thg.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
            th.connect(thg); thg.connect(out); th.start(now); th.stop(now + 0.22);
            // 2) мягкий гул поля: два тона с лёгкой расстройкой, тёмный фильтр, нарастание и спад
            const lp = this.ctx.createBiquadFilter();
            lp.type = 'lowpass'; lp.Q.setValueAtTime(2.5, now);
            lp.frequency.setValueAtTime(260, now);
            lp.frequency.exponentialRampToValueAtTime(900, now + 0.22);
            lp.frequency.exponentialRampToValueAtTime(420, now + 0.42);
            const hg = this.ctx.createGain();
            hg.gain.setValueAtTime(0.0001, now);
            hg.gain.linearRampToValueAtTime(red ? 0.18 : 0.15, now + 0.1);
            hg.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
            const field = red ? [[118, 167], [121, 174]] : [[130.8, 196], [131.6, 197.5]];
            field.forEach(([f0, f1]) => {
                const os = this.ctx.createOscillator();
                os.type = 'triangle';
                os.frequency.setValueAtTime(f0, now);
                os.frequency.exponentialRampToValueAtTime(f1, now + 0.2);
                os.connect(lp); os.start(now); os.stop(now + 0.46);
            });
            lp.connect(hg); hg.connect(out);
            // 3) нежное мерцание поля — низкий звон с медленной дрожью, без резкости
            const sh = this.ctx.createOscillator(), shg = this.ctx.createGain();
            const lfo = this.ctx.createOscillator(), lfoG = this.ctx.createGain();
            sh.type = 'sine';
            sh.frequency.setValueAtTime(red ? 580 : 520, now + 0.05);
            sh.frequency.exponentialRampToValueAtTime(red ? 395 : 780, now + 0.25);
            lfo.frequency.setValueAtTime(14, now); lfoG.gain.setValueAtTime(red ? 23 : 14, now);
            lfo.connect(lfoG); lfoG.connect(sh.frequency);
            shg.gain.setValueAtTime(0.0001, now + 0.05);
            shg.gain.linearRampToValueAtTime(red ? 0.092 : 0.06, now + 0.14);
            shg.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
            sh.connect(shg); shg.connect(out);
            sh.start(now + 0.05); sh.stop(now + 0.44); lfo.start(now + 0.05); lfo.stop(now + 0.44);
        } catch (e) {}
    },
    playAttemptBonus() {
        // приятный золотой «звон»: быстрое восходящее арпеджио колокольчиков и мягкий хвост
        try {
            if (!this.ctx || this.ctx.state !== 'running') return;
            const now = this.ctx.currentTime, out = this.sfxGain || this.ctx.destination;
            [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => {
                const t0 = now + i * 0.07;
                [[f, 0.16], [f * 2, 0.05], [f * 3.01, 0.025]].forEach(([fr, vol]) => {
                    const o1 = this.ctx.createOscillator(), g1 = this.ctx.createGain();
                    o1.type = 'sine'; o1.frequency.setValueAtTime(fr, t0);
                    g1.gain.setValueAtTime(0.0001, t0);
                    g1.gain.linearRampToValueAtTime(vol, t0 + 0.008);
                    g1.gain.exponentialRampToValueAtTime(0.001, t0 + (i === 3 ? 0.9 : 0.4));
                    o1.connect(g1); g1.connect(out); o1.start(t0); o1.stop(t0 + (i === 3 ? 0.92 : 0.42));
                });
            });
        } catch (e) {}
    },
    playPrizeLift(){
        const ctx=this.ctx;
        if(!ctx||ctx.state!=='running'||!this.sfxGain||document.hidden||this.isSfxMuted)return;
        const t=ctx.currentTime;
        // Шелест переворота и лёгкий, растущий по высоте выдох на отрыве.
        this._whoosh(t+.125,.28,1650,490,.11);
        this._whoosh(t+.435,.41,490,4850,.26);
        this._glide(t+.527,.32,392,1244,.031);
    },
    playCredit(gold=false){
        const ctx=this.ctx;
        if(!ctx||ctx.state!=='running'||!this.sfxGain||document.hidden||this.isSfxMuted)return;
        const t=ctx.currentTime;
        const ring=(delay,f,amp,length,fall=1)=>{
            const o=ctx.createOscillator(),g=ctx.createGain(),a=t+delay;
            o.type='sine';o.frequency.setValueAtTime(f,a);
            o.frequency.exponentialRampToValueAtTime(f*fall,a+length);
            g.gain.setValueAtTime(.0001,a);
            g.gain.linearRampToValueAtTime(amp,a+.004);
            g.gain.exponentialRampToValueAtTime(.0001,a+length);
            o.connect(g);g.connect(this.sfxGain);o.start(a);o.stop(a+length+.005);
        };
        // Защёлка, две разные монеты и короткий отклик колокольчика кассы.
        this._whoosh(t,.048,1540,400,.29);ring(0,395,.18,.082,.48);
        this._whoosh(t+.059,.063,2700,889,.19);ring(.059,825,.09,.062,.77);
        for(const [delta,pitch,volume,len] of [[.078,1046.5,.10,.26],[.152,1567.98,.12,.43],[.222,2093,.08,.51]]){
            ring(delta,pitch,volume,len);
            ring(delta+.002,pitch*2.013,volume*.24,len*.44);
            ring(delta+.003,pitch*.5,volume*.6,len*.78);
        }
        if(gold){ring(.302,2637,.052,.58);ring(.316,1318.5,.056,.55)}
    },
    playRouletteTick() {
        try {
            if (!this.ctx || this.ctx.state !== 'running') return;
            const now = this.ctx.currentTime, os = this.ctx.createOscillator(), g = this.ctx.createGain();
            os.type = 'square'; os.frequency.setValueAtTime(1500, now); os.frequency.exponentialRampToValueAtTime(700, now + 0.03);
            g.gain.setValueAtTime(0.05, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
            os.connect(g); g.connect(this.sfxGain || this.ctx.destination); os.start(now); os.stop(now + 0.05);
        } catch (e) {}
    },
    playRouletteWin() {
        try {
            if (!this.ctx || this.ctx.state !== 'running') return;
            const now = this.ctx.currentTime, out = this.sfxGain || this.ctx.destination;
            [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
                const t0 = now + i * 0.09;
                const os = this.ctx.createOscillator(), g = this.ctx.createGain();
                os.type = 'triangle'; os.frequency.setValueAtTime(f, t0);
                g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(0.2, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.8);
                os.connect(g); g.connect(out); os.start(t0); os.stop(t0 + 0.82);
            });
        } catch (e) {}
    },
    playMoonLaugh() {
        // тихий неспешный смех луны: три мягких «хе» с падающим тоном
        try {
            if (!this.ctx || this.ctx.state !== 'running') return;
            const now = this.ctx.currentTime, out = this.sfxGain || this.ctx.destination;
            for (let i = 0; i < 3; i++) {
                const t0 = now + 1.1 + i * 0.6;
                const os = this.ctx.createOscillator(), lp = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
                os.type = 'triangle';
                os.frequency.setValueAtTime(170 - i * 18, t0); os.frequency.exponentialRampToValueAtTime(100 - i * 8, t0 + 0.34);
                lp.type = 'lowpass'; lp.frequency.setValueAtTime(420, t0); lp.Q.setValueAtTime(2, t0);
                g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(0.05, t0 + 0.08); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.4);
                os.connect(lp); lp.connect(g); g.connect(out); os.start(t0); os.stop(t0 + 0.42);
            }
        } catch (e) {}
    },
    // Короткое касание металла и ответ кольца ключа. Для уровня — мягкий
    // восходящий перелив. На общем финише хвост ключа переходит в перелив.
    playProgressReward(key,level) {
        const ctx=this.ctx, out=this.sfxGain;
        if(!ctx||ctx.state!=='running'||!out||this.isSfxMuted||document.hidden)return;
        const now=ctx.currentTime;
        const ping=(delay,hz,end,volume,length,attack=.004)=>{
            const t=now+delay, osc=ctx.createOscillator(), env=ctx.createGain();
            osc.frequency.setValueAtTime(hz,t);
            osc.frequency.exponentialRampToValueAtTime(end,t+length*.64);
            env.gain.setValueAtTime(0,t);
            env.gain.linearRampToValueAtTime(volume,t+attack);
            env.gain.exponentialRampToValueAtTime(.0001,t+length);
            env.gain.linearRampToValueAtTime(0,t+length+.012);
            osc.connect(env);env.connect(out);
            osc.start(t);osc.stop(t+length+.014);
        };
        if(key){
            ping(0,1220,930,.087,.06);
            ping(.002,2860,2780,.027,.08);
            ping(.066,1766,1760,.099,.32);
            ping(.067,2356,2349,.046,.23);
            ping(.072,3810,3804,.013,.13);
        }
        if(level){
            const t=key ? .18 : 0;
            // Объёмный удар, светлый металлический край и два тихих отражения.
            ping(t,175,79,.112,.42,.009);
            ping(t,314,183,.063,.34,.007);
            ping(t+.006,1910,1530,.018,.105);
            ping(t+.015,2890,2460,.012,.09);
            ping(t+.015,244,365,.044,.48,.073);
            ping(t+.034,490,732,.025,.42,.086);
            for(const [delay,gain] of [[0,1],[.137,.22],[.283,.09]]){
                const start=t+.094+delay;
                ping(start,366,368,.083*gain,.92,.035);
                ping(start,732,736,.049*gain,.82,.023);
                ping(start,1107,1102,.037*gain,.68,.018);
                ping(start,1525,1519,.019*gain,.49,.011);
                ping(start,2368,2362,.009*gain,.32,.007);
            }
        }
    },
    playLevelUp() {
        try {
            if (!this.ctx || this.ctx.state !== 'running') return;
            const now = this.ctx.currentTime;
            [392.00, 523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(freq, now + i * 0.075);
                gain.gain.setValueAtTime(0.001, now + i * 0.075);
                gain.gain.linearRampToValueAtTime(0.22, now + i * 0.075 + 0.015);
                gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.075 + 0.32);
                gain.gain.linearRampToValueAtTime(0, now + i * 0.075 + 0.34);
                osc.connect(gain);
                gain.connect(this.sfxGain || this.ctx.destination);
                osc.start(now + i * 0.075);
                osc.stop(now + i * 0.075 + 0.34);
            });
        } catch(e) {}
    },
    playLowStaminaAlert() {
        try {
            if (!this.ctx || this.ctx.state !== 'running') return;
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(440, now);
            osc.frequency.exponentialRampToValueAtTime(330, now + 0.08);
            gain.gain.setValueAtTime(0.001, now);
            gain.gain.linearRampToValueAtTime(0.14, now + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
            gain.gain.linearRampToValueAtTime(0, now + 0.08);
            osc.connect(gain);
            gain.connect(this.sfxGain || this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.08);
        } catch(e) {}
    }
};

// Выравнивание громкости эффектов относительно друг друга и друг к другу/музыке + 6 мс плавного нарастания в начале каждого звука (убирает щелчки)
(function () {
    const TRIM = {
        playFlap: 1.25, playCollect: 1.2, playThemeCollect: 1.15, playStarCollect: 1.15, playMaxStaminaChime: 0.85,
        playOverEat: 1.0, playDrunk: 1.15, playFreeze: 0.9, playFreezeEnd: 1.15, playDrunkEnd: 1.25, playOverEatEnd: 1.2,
        playCompressStart: 1.0, playCompressEnd: 1.0, playSlowEnter: 1.2, playSlowExit: 1.2, playHit: 0.85, playShieldBump: 0.8, playMaxUp: 0.6, playShieldCollect: 0.85,
        playAttemptBonus: 0.85, playRouletteTick: 2.2, playRouletteWin: 0.8, playLevelUp: 1.0, playLowStaminaAlert: 1.6,
        playSlowMoStart: 0.14, playSlowMoEnd: 0.19, playSpeedUpStart: 0.38, playSpeedUpEnd: 0.38, playLevelShift: 0.37
    };
    Object.keys(TRIM).forEach((name) => {
        const f = AudioFX[name];
        if (typeof f !== 'function') return;
        AudioFX[name] = function (...args) {
            const ctx = this.ctx, bus = this.sfxGain;
            if (!ctx || !bus || ctx.state !== 'running') return f.apply(this, args);
            const now = ctx.currentTime;
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.0001, now);
            g.gain.linearRampToValueAtTime(TRIM[name], now + 0.006);
            g.connect(bus);
            this.sfxGain = g;
            try { return f.apply(this, args); } finally { this.sfxGain = bus; }
        };
    });
})();
// страховка музыки: раз в секунду проверяем, что она играет и та, что нужна экрану
setInterval(() => { try { AudioFX._watchdog(); } catch (e) {} }, 1000);
