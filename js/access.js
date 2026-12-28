// Локальная демонстрация пробного периода. Не выдаёт платный доступ и не блокирует игру.
const TRIAL_MS = 7 * 24 * 60 * 60 * 1000;
const ACCESS_PLANS = [
    { name: 'Неделя', price: 49, note: '7 дней' },
    { name: 'Месяц', price: 149, note: '1 месяц' },
    { name: 'Полгода', price: 699, note: '≈ 117 ₽ в месяц' },
    { name: 'Год', price: 1190, note: '≈ 99 ₽ в месяц' }
];

function startTrial() {
    const profile = pfGet();
    if (!profile || (profile.tutorialPending && !profile.tutorialSkipped) || profile.trialStart || tutorialSession) return;
    profile.trialStart = Date.now();
    pfStore(PF_KEY, profile);
    updateTrial();
}

function updateTrial() {
    const start = pfGet()?.trialStart;
    const end = start && start + TRIAL_MS;
    const mins = end ? Math.ceil((end - Date.now()) / 60000) : 0;
    const days = Math.floor(mins / 1440), hours = Math.floor(mins / 60) % 24;
    const rest = days ? `${days} дн. ${hours} ч` : `${hours} ч ${mins % 60} мин`;
    const label = !start ? '7 дней бесплатно · Тарифы'
        : mins > 0 ? 'Пробный доступ · ' + rest : 'Пробный срок истёк · Тарифы';
    const text = document.getElementById('accessTime');
    if (text.textContent !== label) text.textContent = label;
    const status = document.getElementById('accessStatus');
    if (!status) return;
    const format = { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' };
    status.textContent = !start ? '7 дней бесплатно с первого обычного полёта'
        : mins > 0 ? 'Бесплатно до ' + new Date(end).toLocaleString('ru-RU', format)
        : 'Пробная неделя закончилась. Тестовый доступ сохранён.';
}

if (!tutorialSession) {
    const open = document.getElementById('accessBtn');
    const modal = document.createElement('div');
    modal.id = 'accessModal';
    modal.className = 'hidden';
    const plans = ACCESS_PLANS.map((plan, i) => `<button type="button" class="pw-pl" data-plan="${i}" aria-pressed="false">
        <i class="fa-solid fa-circle-check k"></i><span class="n">${plan.name}</span>
        <span class="p">${pfFmt(plan.price)}&nbsp;₽</span><span class="d">${plan.note}</span></button>`).join('');
    modal.innerHTML = `<div id="pwWin" role="dialog" aria-modal="true" aria-labelledby="accessTitle">
        <button type="button" id="closeAccessBtn" class="pw-x" aria-label="Закрыть"><i class="fa-solid fa-xmark"></i></button>
        <div class="pw-top"><div class="pw-emb"><div class="pw-glow"></div><div class="pw-ring"></div>
            <div class="pw-core"><i class="fa-solid fa-crown"></i></div></div></div>
        <div class="pw-title"><b id="accessTitle">ПОДПИСКА НА ИГРУ</b><span id="accessStatus"></span></div>
        <div class="pw-plans" role="group" aria-label="Срок подписки">${plans}</div>
        <div class="pw-note">Одна подписка на всю игру. Сложность вопросов в полёте зависит от тура.</div>
        <div class="pw-note"><b>Тестовая версия</b><br>Оплата пока недоступна. После пробной недели можно продолжать играть бесплатно.</div>
        <button type="button" class="btn-bubo pw-btn" id="accessHome"><i class="fa-solid fa-house"></i>В меню</button>
    </div>`;
    document.getElementById('gameContainer').appendChild(modal);
    const panel=document.getElementById('pwWin');
    panel.addEventListener('scroll',()=>panel.classList.toggle('pw-condensed',panel.scrollTop>Math.max(1,panel.querySelector('.pw-top').offsetHeight-38)),{passive:true});
    const close = document.getElementById('closeAccessBtn');
    const menu = document.getElementById('startScreen');
    function selectPlan(index) {
        modal.querySelectorAll('[data-plan]').forEach((el, i) => {
            el.classList.toggle('on', i === index);
            el.setAttribute('aria-pressed', String(i === index));
        });
    }
    selectPlan(1);
    open.addEventListener('click', e => {
        e.stopPropagation();
        updateTrial();
        menu.inert = true;
        modal.classList.remove('hidden');
        document.getElementById('pwWin').scrollTop = 0;
        close.focus({ preventScroll: true });
    });
    modal.addEventListener('click', e => {
        e.stopPropagation();
        if (e.target === modal || e.target.closest('#closeAccessBtn, #accessHome')) {
            modal.classList.add('hidden');
            menu.inert = false;
            open.focus({ preventScroll: true });
            return;
        }
        const plan = e.target.closest('[data-plan]');
        if (plan) selectPlan(Number(plan.dataset.plan));
    });
    for (const event of ['pointerdown', 'touchstart']) modal.addEventListener(event, e => e.stopPropagation());
    updateTrial();
    setInterval(() => { if (!document.hidden && !menu.classList.contains('hidden')) updateTrial(); }, 30000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) updateTrial(); });
    new MutationObserver(() => { if (!menu.classList.contains('hidden')) updateTrial(); })
        .observe(menu, { attributes: true, attributeFilter: ['class'] });
}
