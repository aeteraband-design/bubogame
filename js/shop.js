// ===== МОНЕТЫ И ЛАВКА =====
// Монеты не сгорают. Цены для лавки и правил берём из SHOP_ITEMS.
const COINS_KEY = 'bubo_coins', SHOP_PEND_KEY = 'bubo_shop_pending';
function coinsGet() { try { return Math.max(0, parseInt(BuboStorage.getItem(COINS_KEY), 10) || 0); } catch (e) { return 0; } }
function coinsSet(n) { try { BuboStorage.setItem(COINS_KEY, String(Math.max(0, Math.round(n)))); } catch (e) {} shopSyncBtn(); }
function coinsAdd(n) { coinsSet(coinsGet() + n); }

// бонусы «на старт полёта»: купил — сработают, когда полетишь в следующий раз
function shopPend() { try { return JSON.parse(BuboStorage.getItem(SHOP_PEND_KEY)) || {}; } catch (e) { return {}; } }
function shopSetPend(p) { try { BuboStorage.setItem(SHOP_PEND_KEY, JSON.stringify(p)); } catch (e) {} }
function shopOnFlightStart() {
    const p = shopPend(); if (!p.shield && !p.slow && !p.shazam) return;
    shopSetPend({});
    setTimeout(() => {
        try {
            if (p.shield) { shieldTime = Math.max(shieldTime, shieldSecs() * 60); shieldAppearAnim = 12; AudioFX.playShieldCollect(); }
            if (p.slow) { speedBoostTime = 0; slowMotionTime = ADMIN_CFG.slowSec * 60; AudioFX.onSpeedChanged(); }
            if (p.shazam && typeof shazamStart === 'function' && SHZ.state === 'idle') shazamStart();
            Haptics.powerup();
            showGoldBanner('Бонус из лавки!', 'fa-store', '#FFC53D');
        } catch (e) {}
    }, 400);
}

// товары. can() — можно ли купить сейчас (false → кнопка «нельзя» с пояснением why)
const SHOP_ITEMS = [
    { key: 'a1', name: '+1 попытка', desc: 'Ещё один полёт сегодня', icon: 'fa-rotate-right', col: '#FE7600', price: 350,
      can() { return attempts >= 99 ? 'Максимум' : ''; },
      buy() { attempts = Math.min(99, attempts + 1); zeroDay = ''; } },
    { key: 'spin', name: 'Золотое вращение', desc: 'В запас золотой рулетки', icon: 'fa-dice', col: '#FFBE35', price: 1500,
      can() { return goldCount() >= goldLimit() ? 'Запас полон' : ''; },
      buy() { goldMonth().stock++; } },
    { key: 'life', name: '+1 жизнь', desc: 'Ещё одно сердце', icon: 'fa-heart-circle-plus', col: '#EC4899', price: 80,
      can() { return lives < maxLives ? '' : 'Сердца полные'; },
      buy() { grantHeartBonus('life'); } },
    { key: 'hearts', name: '6 жизней', desc: 'До конца попытки', icon: 'fa-heart', col: '#F43F5E', price: 250,
      can() { return canGrantSixHearts() ? '' : 'Уже есть'; },
      buy() { grantHeartBonus('hearts'); } },
    { key: 'stamina', name: '+20 к запасу сил', desc: 'До конца попытки', icon: 'fa-bolt', col: '#00F0FF', price: 180,
      can() { return maxStamina < 200 ? '' : 'Максимум'; },
      buy() { maxStamina = Math.min(200, maxStamina + 20); stamina = maxStamina; } },
    // эффекты в запас (до 3 каждого): в полёте — кнопкой сбоку, когда нужно
    { key: 'shield', name: 'Щит', desc: 'В запас — включишь в полёте', icon: 'fa-shield-halved', col: '#4ADE80', price: 120, inv: true,
      can() { return invCount('shield') >= INV_MAX ? 'Запас полон' : ''; } },
    { key: 'speed', name: 'Ускорение', desc: 'В запас — включишь в полёте', icon: 'fa-bolt', col: '#FACC15', price: 75, inv: true,
      can() { return invCount('speed') >= INV_MAX ? 'Запас полон' : ''; } },
    { key: 'slow', name: 'Замедление', desc: 'В запас — включишь в полёте', icon: 'fa-hourglass-half', col: '#38BDF8', price: 75, inv: true,
      can() { return invCount('slow') >= INV_MAX ? 'Запас полон' : ''; } },
    { key: 'shazam', name: 'ШАЗАМ', desc: 'В запас — включишь в полёте', icon: 'fa-bolt-lightning', col: '#FF7A00', price: 240, inv: true,
      can() { return invCount('shazam') >= INV_MAX ? 'Запас полон' : ''; } }
];

// Помощь раз в семь суток на профиль. Цену фиксируем по итогам подхода или последнего
// полёта, а не пересчитываем после каждой покупки или награды.
const ATTEMPT_WEEK = 7 * 86400000;
const ATTEMPT_OFFER_KEY = 'bubo_attempt_offer';
const attemptItem = () => SHOP_ITEMS.find(item => item.key === 'a1');
function attemptPrice() {
    const full = attemptItem().price;
    if (attempts > 0 || tutorialSession || playDay !== todayKey() || typeof pfGet !== 'function') return full;
    try {
        const saved = pfLoad(ATTEMPT_OFFER_KEY, {});
        if (saved?.until > Date.now() || zeroDay !== playDay || !pfGet() || pfTodayXp().wins) return full;
        if (saved?.day === playDay) return Number.isInteger(saved.price) && saved.price > 0 && saved.price < full ? saved.price : full;
        const d = quizDay(), balance = coinsGet();
        const completed = qzBatchDone(d) ? d.res : d.res.slice(0, d.start);
        if (!completed.some(Boolean) || !d.earned || !balance) return full;
        const price = balance < full ? Math.ceil(balance / 2) : full;
        BuboStorage.setItem(ATTEMPT_OFFER_KEY, JSON.stringify({day:playDay, price}));
        return price;
    } catch { return full; }
}
function attemptCostText(price) {
    return price + ' ' + ruPlural(price, ['монета','монеты','монет']);
}
function attemptNext() {
    const price = attemptPrice();
    const afford = coinsGet() >= price;
    const quiz = !afford && quizDayLeft();
    const sale = price < attemptItem().price;
    const label = quiz ? 'Заработать на вопросах' : afford
        ? (sale ? 'Со скидкой · ' : 'Попытка · ') + attemptCostText(price) : 'В лавку';
    return {quiz, label, sale, afford, price};
}
function openAttemptNext() {
    if (checkDailyReset() || attempts > 0) { updateMenuVisibility(); return; }
    if (attemptNext().quiz) openQuiz();
    else openShop();
}
function attemptDeal(price, button = '') {
    const full = attemptItem().price;
    const percent = 100 * (full - price) / full;
    const discount = percent >= 99.5 ? percent.toFixed(1).replace('.', ',') : Math.round(percent);
    return `<div class="attempt-deal" data-it="a1" data-price="${price}">
        <div class="deal-heading">
            <span class="deal-title"><i class="fa-solid fa-rotate-right"></i>+1 попытка</span>
            <strong>−${discount}%</strong>
        </div>
        <div class="deal-prices" aria-label="Было ${full}, сейчас ${attemptCostText(price)}">
            <s>${full}</s><i class="fa-solid fa-arrow-right"></i><b><i class="fa-solid fa-coins"></i>${price}</b>
        </div>
        <div class="deal-deadline">До конца скидки <span><i class="fa-regular fa-clock"></i><time role="timer"></time></span></div>
        ${button}
    </div>`;
}
// Отсчёт от местной полуночи, даже если вкладка была в фоне.
let attemptClock;
function showAttemptClock(root) {
    clearTimeout(attemptClock);
    const el = root.querySelector('.attempt-deal time');
    if (!el) return;
    const end = new Date().setHours(24,0,0,0);
    const tick = () => {
        if (!el.isConnected) return;
        const remaining = end - Date.now();
        if (remaining <= 0) {
            el.closest('.attempt-deal').remove();
            checkDailyReset();
            if (root === shRoot && !shRoot.querySelector('[data-it="a1"]')) shopRender();
            return;
        }
        const s = Math.ceil(remaining / 1000);
        el.textContent = [Math.floor(s/3600), Math.floor(s/60)%60, s%60].map(n => String(n).padStart(2,'0')).join(':');
        attemptClock = setTimeout(tick, (remaining - 1) % 1000 + 1);
    };
    tick();
}

function renderAttemptExit() {
    const button = document.getElementById('earnAttemptBtn');
    const next = attemptNext();
    button.querySelector('i').className = 'fa-solid ' + (next.quiz ? 'fa-comments' : 'fa-store');
    button.querySelector('span').textContent = next.label;
    document.getElementById('gameOverNext').textContent = 'Бесплатные попытки обновятся в 00:00';
}

(function () {
    try {
        const st = document.createElement('style');
        st.textContent = `
#openShopBtn.rw-menu-btn{z-index:6;zoom:var(--ui-zoom,1);position:absolute!important;top:12px!important;right:102px!important;left:auto!important;width:36px!important;height:36px!important;border-radius:12px!important;font-size:13px!important;color:#E9D5FF!important;background-color:rgba(29,9,54,.72)!important;border:1px solid rgba(120,44,233,.6)!important;box-shadow:0 6px 14px rgba(0,0,0,.3)!important}
#openShopBtn.rw-menu-btn.has-c{color:#FFC53D!important;border-color:#FFC53D!important;box-shadow:0 0 12px rgba(255,197,61,.45)!important}
#shopModal{position:absolute;inset:0;z-index:45;display:flex;align-items:center;justify-content:center;padding:12px;background:rgba(20,3,38,.25);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px)}
#shopModal.hidden{display:none}
#shWin{position:relative;width:100%;max-width:380px;max-height:100%;overflow:hidden;border-radius:28px;padding:16px 16px 18px;display:flex;flex-direction:column;gap:16px;font-family:Onest,sans-serif;color:#fff;
 background:radial-gradient(110% 45% at 50% -8%,rgba(255,197,61,.2),transparent 62%),radial-gradient(80% 40% at 0% 105%,rgba(45,212,191,.13),transparent 60%),rgba(29,9,54,.97);border:1.5px solid rgba(255,197,61,.35);box-shadow:0 10px 40px rgba(0,0,0,.5)}
#shWin .sh-top{display:grid;grid-template-columns:1fr;justify-items:center;align-items:start;gap:6px}
#shWin .sh-coins{justify-self:start;position:relative;overflow:hidden;height:40px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:8px;padding:0 13px 0 11px;border-radius:13px;line-height:1;background:rgba(29,9,54,.78);border:1px solid rgba(255,197,61,.6);box-shadow:0 0 12px rgba(255,197,61,.25),0 6px 14px rgba(0,0,0,.3);font:900 16px/1 Onest,sans-serif;color:#FFD66B}
#shWin .sh-coins .sh-cg{font-size:18px;filter:drop-shadow(0 0 5px rgba(255,197,61,.6))}
#shWin .sh-coins #shCoinsN{display:block;line-height:1;transform:translateY(.5px);text-shadow:0 0 8px rgba(255,197,61,.35)}
/* плашка монет в лавке — точно как в главном меню: бегущий блик по рамке и звёздочки */
#shWin .sh-coins::before{content:"";position:absolute;inset:0;border-radius:inherit;padding:1.5px;pointer-events:none;background:conic-gradient(from var(--mcA),transparent 0deg 200deg,#FFF3B0 250deg,#FFC53D 290deg,transparent 330deg 360deg);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude;animation:mcRun 5s linear infinite}
#shWin .sh-coins .mc-tw{position:absolute;font-style:normal;color:#FFF3B0;text-shadow:0 0 6px #FFC53D;font-size:var(--s);opacity:0;animation:mcTw 2.6s ease-in-out infinite;animation-delay:var(--d)}
#shWin .sh-cg{font-size:17px;line-height:1;background:linear-gradient(160deg,#FFF3B0 0%,#FFC53D 45%,#E08A00 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 4px rgba(255,197,61,.55))}
#shWin .sh-buy .sh-cg{font-size:13px;background:linear-gradient(160deg,#7C4A00,#4A2600);-webkit-background-clip:text;background-clip:text;filter:none}
#shWin .sh-buy.no .sh-cg{background:none;color:rgba(255,255,255,.5)}
#shWin .sh-coins.bump{animation:shBump .5s ease}
@keyframes shBump{40%{transform:scale(1.12)}}
.sh-coin{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:50%;font-size:8.5px;color:#7C4A00;background:radial-gradient(circle at 35% 30%,#FFF3B0,#FFC53D 55%,#E08A00);box-shadow:0 0 8px rgba(255,197,61,.6),inset 0 -1.5px 0 rgba(0,0,0,.2);flex:0 0 auto}
#shWin .sh-x{position:absolute;top:10px;right:10px;z-index:2;width:32px;height:32px;border-radius:11px;display:flex;align-items:center;justify-content:center;color:rgba(233,213,255,.8);background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);font-size:14px;cursor:pointer}
#shWin .sh-x:active{transform:scale(.92)}
#shWin.full{height:100%}
#shWin .sh-emb{position:relative;width:106px;height:106px;display:flex;align-items:center;justify-content:center}
#shWin .sh-glow{position:absolute;inset:14px;border-radius:50%;background:radial-gradient(circle,rgba(255,197,61,.22),transparent 70%);animation:shPulse 3.2s ease-in-out infinite}
#shWin .sh-ring{position:absolute;inset:6px;border-radius:50%;padding:1.5px;background:conic-gradient(from var(--shA),rgba(255,197,61,0) 0deg,#FFE08A 70deg,#5EEAD4 140deg,rgba(94,234,212,0) 200deg,rgba(255,197,61,0) 360deg);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude;animation:shRing 3.6s linear infinite;opacity:.9}
@property --shA{syntax:'<angle>';inherits:false;initial-value:0deg}
#shWin .sh-core{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}
#shWin .sh-core i{font-size:44px;background:linear-gradient(110deg,#FFC53D 0%,#FFF3B0 22%,#FFC53D 40%,#5EEAD4 60%,#FFC53D 80%,#FFF3B0 100%);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 6px rgba(255,197,61,.45));animation:shFlow 4.5s linear infinite}
@keyframes shFlow{to{background-position:-250% 0}}
#shWin .sh-tw{position:absolute;color:#FFF3B0;font-style:normal;font-size:var(--s);text-shadow:0 0 8px #FFC53D;animation:shTw 2.2s ease-in-out infinite;animation-delay:var(--d)}
@keyframes shSpin{to{transform:rotate(360deg)}}
@keyframes shRing{to{--shA:360deg}}
@keyframes shPulse{0%,100%{opacity:.6;transform:scale(.95)}50%{opacity:1;transform:scale(1.05)}}
@keyframes shTw{0%,100%{opacity:.15;transform:scale(.6)}50%{opacity:1;transform:scale(1.1)}}
#shWin .sh-title{text-align:center;margin-top:-4px}
#shWin .sh-title b{display:block;font-weight:900;font-size:29px;letter-spacing:.02em;line-height:1;background:linear-gradient(90deg,#FFD66B,#FFF3B0 45%,#5EEAD4);-webkit-background-clip:text;background-clip:text;color:transparent}
#shWin .sh-title span{display:block;margin-top:6px;font-weight:600;font-size:12px;color:#C4B5FD}
#shWin .sh-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;flex:1 1 auto;min-height:0;overflow-y:auto;padding:4px 3px;margin:-4px -3px;align-content:start;-webkit-overflow-scrolling:touch;scrollbar-width:none}
#shWin .sh-grid::-webkit-scrollbar{display:none}
#shWin .sh-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
#shWin .sh-tabs button{display:flex;align-items:center;justify-content:center;gap:6px;min-height:36px;border-radius:12px;background:#2d0e52;border:1px solid #783bb3;color:#e9d5ff;font:900 11px/1.1 Onest,sans-serif}
#shWin .sh-tabs button[aria-pressed=true]{background:linear-gradient(120deg,#ffb338,#fe7600);color:#fff;border-color:#ffd79c;box-shadow:0 0 12px #fe760055}
#shWin #shGrid{grid-template-columns:repeat(3,minmax(0,1fr))!important}
#shWin #shGrid.help,#shWin #shGrid.stock{grid-template-columns:repeat(2,minmax(0,1fr))!important}
#shWin #shGrid .sh-buy{min-height:34px;line-height:1.15}
#shWin #shGrid .sh-it{min-width:0}
#shWin #shGrid .sh-ds{display:flex;flex-direction:column;justify-content:center;gap:4px}
#shWin #shGrid .sh-ds b{color:var(--c)}
#shWin #shGrid{min-height:180px!important;align-content:stretch}
#shWin #shGrid .sh-buy{padding-block:0;line-height:1;align-items:center;justify-content:center}
#shWin #shGrid .sh-buy .sh-cg{font-size:1em;line-height:1}
#shWin #shGrid .sh-buy .sh-price{font:inherit;font-weight:900!important;line-height:1;display:block;transform:translateY(.045em)}
#shWin #shGrid.help .sh-it{padding:16px 8px 11px;gap:8px}
#shWin #shGrid.help .sh-nm{font-size:14px;min-height:0}
#shWin #shGrid.help .sh-ds{font-size:11.5px;max-width:13em;min-height:2.5em;text-wrap:balance}
#shWin #shGrid.help .sh-buy{font-size:15px;min-height:37px}
#shWin #shGrid.help .sh-buy.no:not(:has(.sh-price)){font-size:11px}
#shWin #shGrid.stock .sh-ds b{font-size:12px;line-height:1.2;font-weight:800}
#shWin #shGrid.stock .sh-nm{font-size:13px;min-height:0}
#shWin #shGrid.stock .sh-it{gap:7px;padding:15px 10px 11px}
#shWin #shGrid.stock .sh-ic{margin-bottom:3px}
#shWin #shGrid.stock .sh-ds{min-height:0;margin-bottom:4px}
#shWin #shGrid.stock .sh-buy{font-size:15px;min-height:37px}
@media(max-width:819px){
 #shWin #shGrid.stock .sh-ic{width:38px;height:38px;font-size:17px}
 #shWin #shGrid.stock .sh-ds span{display:none}
}
@media(max-width:360px){#shWin #shGrid{gap:7px}#shWin #shGrid .sh-nm{font-size:11px}#shWin #shGrid .sh-buy{padding-inline:1px;font-size:11px}}
@media(max-height:760px) and (max-width:819px), (min-width:820px) and (max-height:940px){
 #shopModal #shWin{gap:9px}
 #shopModal #shWin .sh-emb{width:70px;height:70px}
 #shopModal #shWin .sh-core i{font-size:29px}
 #shopModal #shWin .sh-top{gap:2px}
 #shopModal #shWin .sh-title b{font-size:25px}
}
@media(max-height:720px) and (max-width:819px){
 #shopModal #shWin .sh-title span{display:none}
 #shopModal #shWin .sh-emb{width:60px;height:60px}
 #shopModal #shWin .sh-core i{font-size:24px}
 #shWin #shGrid.stock .sh-it{padding:12px 8px 9px;gap:6px}
 #shWin #shGrid.stock .sh-ic{width:34px;height:34px}
 #shWin #shGrid.stock .sh-buy{min-height:35px}
 #shopModal #shWin .sh-foot{gap:8px;padding-top:10px}
}
@media(min-width:820px){#shWin #shGrid.stock{grid-template-columns:repeat(4,minmax(0,1fr))!important}}
#shWin>*:not(.sh-grid){flex-shrink:0}
#shWin .sh-earn.gone{display:none}
#shWin .sh-earn b{color:#FFD66B}
#shWin .sh-earn .sh-ex{position:absolute;top:-8px;right:-8px;width:22px;height:22px;padding:0;display:flex;align-items:center;justify-content:center;border-radius:50%;background:#2a0f4d;border:1px solid rgba(255,255,255,.14);color:rgba(233,213,255,.75);font-size:10px;cursor:pointer}
#shWin .sh-earn .sh-go i{margin-left:5px}
#shWin .sh-it{position:relative;display:flex;flex-direction:column;align-items:center;gap:7px;padding:12px 6px 9px;border-radius:16px;text-align:center;
 background:linear-gradient(180deg,color-mix(in srgb,var(--c) 14%,transparent),rgba(20,3,38,.65) 70%);border:1px solid color-mix(in srgb,var(--c) 45%,transparent)}
#shWin .sh-ic{position:relative;width:42px;height:42px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:18px;color:#fff;background:radial-gradient(circle at 35% 30%,color-mix(in srgb,var(--c) 55%,#fff),var(--c) 60%,color-mix(in srgb,var(--c) 70%,#000));box-shadow:0 0 14px color-mix(in srgb,var(--c) 60%,transparent),inset 0 -3px 0 rgba(0,0,0,.2)}
#shWin .sh-nm{font-weight:900;font-size:11.5px;line-height:1.2;min-height:28px;display:flex;align-items:center}
#shWin .sh-ds{font-weight:600;font-size:9.5px;line-height:1.25;color:rgba(221,214,254,.75);min-height:24px}
#shWin .sh-buy{margin-top:auto;width:100%;display:flex;align-items:center;justify-content:center;gap:5px;padding:7px 4px;border-radius:11px;font-weight:900;font-size:12.5px;cursor:pointer;
 color:#4A2600;background:linear-gradient(180deg,#FFD66B,#FFB020);border:1px solid rgba(255,240,190,.8);box-shadow:0 0 10px rgba(255,197,61,.35);transition:transform .12s}
#shWin .sh-buy .sh-coin{width:16px;height:16px;font-size:7.5px}
#shWin .sh-buy:active{transform:scale(.94)}
#shWin .sh-buy.sure{background:linear-gradient(180deg,#4ADE80,#16A34A);color:#fff;border-color:#BBF7D0;box-shadow:0 0 12px rgba(34,197,94,.55)}
#shWin .sh-buy.no{cursor:default;font-size:10.5px;color:rgba(255,255,255,.6);background:rgba(255,255,255,.07);border-color:rgba(255,255,255,.15);box-shadow:none}
#shWin .sh-buy.no .sh-coin{filter:grayscale(1);opacity:.6}
#shWin .sh-buy.own{cursor:default;color:#BBF7D0;background:rgba(34,197,94,.15);border-color:rgba(34,197,94,.5);box-shadow:none;font-size:10.5px}
#shWin .sh-it.bought{animation:shBought .7s ease}
@keyframes shBought{30%{transform:scale(1.07);box-shadow:0 0 22px var(--c)}}
#shWin .sh-earn{position:relative;display:flex;align-items:center;gap:10px;padding:10px 10px 10px 12px;border-radius:14px;background:rgba(20,3,38,.6);border:1px solid rgba(56,189,248,.35)}
#shWin .sh-earn>i{color:#38BDF8;font-size:18px;flex:0 0 22px;text-align:center}
#shWin .sh-earn span{flex:1;min-width:0;font-weight:700;font-size:12px;line-height:1.3;color:#DDD6FE}
#shWin .sh-earn .sh-go{flex:0 0 auto;display:flex;align-items:center;padding:9px 12px;border-radius:11px;font-weight:900;font-size:11px;letter-spacing:.04em;color:#fff;background:rgba(56,189,248,.24);border:1px solid rgba(56,189,248,.65);cursor:pointer;white-space:nowrap}
#shWin .sh-back{width:100%;display:flex;align-items:center;justify-content:center;gap:8px;padding:12px 10px;border-radius:16px;font-weight:900;font-size:12px;letter-spacing:.06em;color:#fff;cursor:pointer;background:rgba(45,14,82,.9);border:1px solid rgba(168,85,247,.5)}
#shWin .sh-back i{color:#FE7600}
#shWin .sh-toast{position:absolute;left:50%;top:50%;transform:translate(-50%,0);margin-top:-15px;padding:0 6px;border-radius:12px;font:800 11px/28px Onest,sans-serif;white-space:nowrap;background:rgba(22,101,52,.95);border:1px solid #4ADE80;box-shadow:0 0 18px rgba(34,197,94,.5);pointer-events:none;animation:shToast 1.8s ease forwards;z-index:3}
#shWin .sh-ic:has(.sh-toast){background:transparent;box-shadow:none}
#shWin .sh-ic:has(.sh-toast)>i{visibility:hidden}
@keyframes shToast{0%{opacity:0;transform:translate(-50%,10px)}15%{opacity:1;transform:translate(-50%,0)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-10px)}}
`;
        document.head.appendChild(st);
    } catch (e) {}
})();

const SHOP_GROUPS = [
    { name: 'Помощь', icon: 'fa-heart', keys: ['a1', 'life'] },
    { name: 'В запас', icon: 'fa-box-open', keys: ['shield', 'speed', 'slow', 'shazam'] },
    { name: 'Бонусы', icon: 'fa-star', keys: ['hearts', 'stamina', 'spin'] },
    { name: 'Облик', icon: 'fa-shirt', keys: [] }
];
let shRoot = null, shSure = null, shSureT = 0, shGroup = 0;
function shopBuild() {
    if (shRoot) return shRoot;
    const host = document.getElementById('gameContainer') || document.body;
    shRoot = document.createElement('div'); shRoot.id = 'shopModal'; shRoot.className = 'hidden';
    const tw = [[-50, -18, 8, 0], [52, 10, 7, .9], [36, -40, 6, 1.7]].map(([x, y, s, d]) => `<i class="sh-tw" style="left:calc(50% + ${x}px - ${s / 2}px);top:calc(50% + ${y}px - ${s / 2}px);--s:${s}px;--d:${d}s">✦</i>`).join('');
    shRoot.innerHTML = `<div id="shWin">
        <div class="sh-top"><div class="sh-coins" id="shCoins"><i class="fa-solid fa-coins sh-cg"></i><i class="mc-tw" style="left:7px;top:4px;--s:7px;--d:0s">✦</i><i class="mc-tw" style="left:27px;top:24px;--s:6px;--d:1.3s">✦</i><span id="shCoinsN">0</span></div>
            <div class="sh-emb"><div class="sh-glow"></div><div class="sh-ring"></div><div class="sh-core"><i class="fa-solid fa-store"></i></div>${tw}</div>
            <div></div></div>
        <button type="button" class="sh-x" data-sh="close" aria-label="Закрыть"><i class="fa-solid fa-xmark"></i></button>
        <div class="sh-title"><b>ЛАВКА</b><span>Помощь в полёте и образы для совы</span></div>
        <div class="sh-tabs" role="group" aria-label="Разделы лавки">${SHOP_GROUPS.map((group,i) => `<button type="button" data-group="${i}" aria-controls="shGrid"><i class="fa-solid ${group.icon}"></i>${group.name}</button>`).join('')}</div>
        <div class="sh-grid" id="shGrid"></div>
        <div class="sh-foot">
        <div class="sh-earn" id="shEarn"><i class="fa-solid fa-circle-question"></i><span>Получить монеты можно, отвечая на <b>вопросы</b></span><button type="button" class="sh-go" data-sh="quiz">ЗАРАБОТАТЬ<i class="fa-solid fa-arrow-right"></i></button><button type="button" class="sh-ex" data-sh="hideearn" aria-label="Скрыть"><i class="fa-solid fa-xmark"></i></button></div>
        <button type="button" class="sh-back" data-sh="close"><i class="fa-solid fa-house"></i>В ГЛАВНОЕ МЕНЮ</button></div>
    </div>`;
    host.appendChild(shRoot);
    ['click', 'pointerdown', 'touchstart'].forEach((ev) => shRoot.addEventListener(ev, (e) => e.stopPropagation()));
    shRoot.addEventListener('click', (e) => {
        if (e.target === shRoot) { closeShop(); return; }
        const tab = e.target.closest('[data-group]');
        if (tab) {
            clearTimeout(shSureT);
            shSure = null;
            shGroup = Number(tab.dataset.group);
            resetFitting();
            shopRender();
            return;
        }
        const choice = e.target.closest('[data-fit]');
        if (choice && shGroup === 3) { fitAction(choice.dataset.fit); return; }
        const b = e.target.closest('[data-sh]'); if (!b) return;
        const a = b.dataset.sh;
        if (a === 'close') closeShop();
        else if (a === 'quiz') { closeShop(); if (typeof openQuiz === 'function') openQuiz(); }
        else if (a === 'hideearn') { try { BuboStorage.setItem('bubo_shop_earn_hidden', '1'); } catch (er) {} const el = document.getElementById('shEarn'); if (el) el.classList.add('gone'); shopFit(); }
        else if (a === 'a1' && shSure === a && navigator.locks) {
            b.disabled = true;
            navigator.locks.request(ATTEMPT_OFFER_KEY, () => {
                if (b.isConnected && !shRoot.classList.contains('hidden') && shSure === a) shopTap(a, b);
            }).finally(() => { b.disabled = false; });
        } else shopTap(a, b);
    });
    return shRoot;
}
// окно на всю высоту, если товары не помещаются: тогда список листается, а скрыли подсказку — список дотягивается до низа
function shopFit() {
    const w = document.getElementById('shWin'); if (!w || !shRoot) return;
    w.classList.remove('full');   // листается всё окно целиком (как в вопросах): эмблема, монеты и крестик уезжают вверх
}
function shopEarnVisibility() {
    const earn = document.getElementById('shEarn');
    if (!earn) return;
    let hidden = false;
    try { hidden = BuboStorage.getItem('bubo_shop_earn_hidden') === '1'; } catch {}
    earn.classList.toggle('gone', hidden || !quizDayLeft());
}
function shopRender() {
    clearTimeout(attemptClock);
    const g = document.getElementById('shGrid'); if (!g) return;
    const c = coinsGet(), pend = shopPend();
    shopEarnVisibility();
    document.getElementById('shCoinsN').textContent = String(c);
    shRoot.querySelectorAll('[data-group]').forEach((tab, i) => tab.setAttribute('aria-pressed', String(i === shGroup)));
    g.classList.toggle('help', shGroup === 0);
    g.classList.toggle('stock', shGroup === 1);
    shRoot.classList.toggle('fitting', shGroup === 3);
    if (shGroup === 3) { renderFitting(g); return; }
    g.innerHTML = SHOP_GROUPS[shGroup].keys.map(key => {
        const it = SHOP_ITEMS.find(item => item.key === key);
        const price = key === 'a1' ? attemptPrice() : it.price;
        const why = it.can ? it.can() : (it.pend && pend[it.key] ? 'own' : '');
        let btn;
        if (why === 'own') btn = `<div class="sh-buy own"><i class="fa-solid fa-check"></i>Ждёт полёта</div>`;
        else if (why) btn = `<div class="sh-buy no">${why}</div>`;
        else if (c < price) btn = `<div class="sh-buy no"><i class="fa-solid fa-coins sh-cg"></i><span class="sh-price">${price}</span></div>`;
        else if (shSure === it.key) btn = `<button type="button" class="sh-buy sure" data-sh="${it.key}">КУПИТЬ?</button>`;
        else btn = `<button type="button" class="sh-buy" data-sh="${it.key}"><i class="fa-solid fa-coins sh-cg"></i><span class="sh-price">${price}</span></button>`;
        if (price < it.price) {
            const action = c < price ? `<div class="sh-buy no">Не хватает ${price - c} мон.</div>`
                : `<button type="button" class="sh-buy${shSure === key ? ' sure' : ''}" data-sh="a1">${shSure === key ? 'ПОДТВЕРДИТЬ ПОКУПКУ?' : 'КУПИТЬ ПОПЫТКУ'}</button>`;
            return attemptDeal(price, action);
        }
        const desc = it.key === 'life' && lives <= 0.5 ? 'К началу новой попытки' : it.desc;
        const ds = it.inv ? `<span>Включи в полёте</span><b>В запасе ${invCount(it.key)} из ${INV_MAX}</b>` : desc;
        return `<div class="sh-it" data-it="${it.key}" data-price="${price}" style="--c:${it.col}"><div class="sh-ic"><i class="fa-solid ${it.icon}"></i></div><div class="sh-nm">${it.name}</div><div class="sh-ds">${ds}</div>${btn}</div>`;
    }).join('');
    showAttemptClock(shRoot);
}
// первое нажатие — «Купить?», второе (в течение 3 с) — покупка
function shopTap(key, button) {
    const it = SHOP_ITEMS.find(x => x.key === key); if (!it) return;
    try { AudioFX.resume(); } catch (e) {}
    if (key === 'a1') {
        const shown = Number(button?.closest('[data-price]')?.dataset.price);
        if (checkDailyReset() || shown !== attemptPrice()) {
            shSure = null;
            shopRender();
            return;
        }
    }
    if (shSure !== key) { shSure = key; clearTimeout(shSureT); shSureT = setTimeout(() => { shSure = null; shopRender(); }, 3000); shopRender(); try { Haptics.flap(); } catch (e) {} return; }
    shSure = null; clearTimeout(shSureT);
    const price = key === 'a1' ? attemptPrice() : it.price;
    const c = coinsGet(); if (c < price) { shopRender(); return; }
    if (it.can && it.can()) { shopRender(); return; }
    if (key === 'a1') {
        // Цену и факт покупки сохраняем до выдачи. При отказе хранилища
        // оставляем кошелёк и недельный лимит как были.
        const previous = pfLoad(ATTEMPT_OFFER_KEY, {});
        const until = price < it.price ? Date.now() + ATTEMPT_WEEK : previous?.until;
        try {
            BuboStorage.setItem(ATTEMPT_OFFER_KEY, JSON.stringify({until, day:playDay, price:it.price}));
            BuboStorage.setItem(COINS_KEY, String(c - price));
        } catch {
            pfStore(ATTEMPT_OFFER_KEY, previous);
            shopRender();
            return;
        }
        shopSyncBtn();
    } else if (key === 'spin') {
        // Кошелёк и запас хранятся отдельно. При ошибке записи отменяем покупку.
        const stock = goldMonth().stock;
        try {
            BuboStorage.setItem(COINS_KEY, String(c - price));
            it.buy();
            if (!StorageManager.saveLocal()) throw new Error('Не удалось сохранить вращение');
        } catch {
            route.gold.stock = stock;
            coinsSet(c);
            shopRender();
            return;
        }
        shopSyncBtn();
        rwUpdateUI();
    } else coinsSet(c - price);
    if (it.inv) invAdd(it.key);
    else if (it.pend) { const p = shopPend(); p[it.key] = 1; shopSetPend(p); }
    else if (key !== 'spin') { try { it.buy(); } catch (e) {} }
    try { StorageManager.save(); updateHUDAll(); } catch (e) {}
    try { AudioFX.playAttemptBonus(); Haptics.powerup(); } catch (e) {}
    shopRender();
    const tile = document.querySelector(`#shGrid [data-it="${key}"]`); if (tile) tile.classList.add('bought');
    const cn = document.getElementById('shCoins'); if (cn) { cn.classList.remove('bump'); void cn.offsetWidth; cn.classList.add('bump'); }
    // Подтверждение на месте иконки оставляет цену и остаток видимыми.
    const icon = tile?.querySelector('.sh-ic');
    if (icon) {
        const t = document.createElement('span');
        t.className = 'sh-toast';
        t.setAttribute('role', 'status');
        t.innerHTML = '<i class="fa-solid fa-check" aria-hidden="true"></i> Куплено';
        icon.appendChild(t);
        setTimeout(() => t.remove(), 1900);
    }
}
function openShop(e, group = 0) {
    if (e) e.stopPropagation();
    try { AudioFX.resume(); } catch (er) {}
    shopBuild(); clearTimeout(shSureT); shGroup = group; shSure = null; resetFitting(); shopRender();
    try { const w = document.getElementById('shWin'); if (w) w.scrollTop = 0; } catch (er) {}
    shRoot.classList.remove('hidden');
    shopFit();
    try { AudioFX.setMode('shop', { fade: true }); } catch (er) {}
}
function closeShop(e) {
    clearTimeout(attemptClock);
    if (e) e.stopPropagation();
    resetFitting();
    if (shRoot) shRoot.classList.add('hidden');
    shSure = null; shopSyncBtn();
    try { if (AudioFX.mode === 'shop' || AudioFX._pendMode === 'shop') AudioFX.setMode('menu', { fade: true }); } catch (er) {}
    try { updateHUDAll(); } catch (er) {}
}
function shopSyncBtn() {
    const mc = document.getElementById('menuCoinsN'); if (mc) mc.textContent = String(coinsGet());
    const b = document.getElementById('openShopBtn'); if (!b) return;
    const c = coinsGet(); b.classList.toggle('has-c', c >= Math.min(...SHOP_ITEMS.map(i => i.key === 'a1' ? attemptPrice() : i.price)));
}
(function () {
    const b = document.getElementById('openShopBtn'); if (b) b.addEventListener('click', openShop);
    const g = document.getElementById('earnAttemptBtn');   // Подход с вопросами или переход в лавку по текущему балансу.
    if (g) g.addEventListener('click', (e) => { e.stopPropagation(); returnToHome(); openAttemptNext(); });
    shopSyncBtn();
})();

// Пока открыто окно из главного меню (вопросы, лавка, рулетка, правила, настройки, админка…), само меню прячется —
// остаётся только фон, кнопки не светятся сквозь окно. Закрыли окно — меню плавно возвращается.
(function () {
    const st = document.createElement('style');
    st.textContent = '#startScreen > *{transition:opacity .25s ease}#startScreen.menu-under-pop > *{opacity:0!important;pointer-events:none!important}#startScreen.menu-under-pop *{animation-play-state:paused!important}';
    document.head.appendChild(st);
    const POPS = ['cityModal', 'accessModal', 'authModal', 'profModal', 'rouletteModal', 'quizModal', 'shopModal', 'rulesModal', 'settingsModal', 'adminModal', 'admLogin', 'resetConfirmModal', 'winModal'];
    const sync = () => {
        const ss = document.getElementById('startScreen'); if (!ss) return;
        const any = POPS.some((id) => { const e = document.getElementById(id); return e && !e.classList.contains('hidden') && e.style.display !== 'none' && !e.classList.contains('closing') && e.offsetParent !== null; });
        ss.classList.toggle('menu-under-pop', any);
    };
    // Реагируем только на открытие, закрытие или создание самих окон.
    let q = 0; const kick = () => { if (!q) q = requestAnimationFrame(() => { q = 0; sync(); }); };
    try {
        const ids=new Set(POPS);
        new MutationObserver(records=>{
            for (const r of records) {
                if (r.type==='attributes' ? ids.has(r.target.id) :
                    [...r.addedNodes,...r.removedNodes].some(n=>ids.has(n.id))) {
                    kick();
                    break;
                }
            }
        }).observe(document.body,{subtree:true,attributes:true,attributeFilter:['class','style'],childList:true});
    } catch (e) {}
    setInterval(sync, 500);
    sync();
})();

// Монеты в левом верхнем углу главного меню (нажатие — лавка). Админка спрятана: открывается касанием тремя пальцами
// по экрану меню (на компьютере — Ctrl+Shift+A)
(function () {
    const st = document.createElement('style');
    st.textContent = '#openAdminBtn{display:none!important}'
        + '#menuCoins{position:absolute;z-index:6;zoom:var(--ui-zoom,1);top:12px;left:14px;width:max-content;height:40px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:8px;padding:0 13px 0 11px;border-radius:13px;line-height:1;overflow:hidden;'
        + 'background:rgba(29,9,54,.78);border:1px solid rgba(255,197,61,.6);box-shadow:0 0 12px rgba(255,197,61,.25),0 6px 14px rgba(0,0,0,.3);font:900 16px/1 Onest,sans-serif;pointer-events:none;cursor:default}'
        // монетки — золотые с переливом, число — золотым градиентом; по плашке время от времени пробегает блик
        + '#menuCoins .mc-coin{font-size:18px;line-height:1;background:linear-gradient(160deg,#FFF3B0 0%,#FFC53D 45%,#E08A00 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 5px rgba(255,197,61,.6))}'
        + '#menuCoins #menuCoinsN{display:block;line-height:1;transform:translateY(.5px);color:#FFD66B;text-shadow:0 0 8px rgba(255,197,61,.35)}'
        // время от времени по рамке пробегает золотой блик (как у таймера ШАЗАМа), у монеток поблёскивают звёздочки
        + '@property --mcA{syntax:"<angle>";inherits:false;initial-value:0deg}'
        + '#menuCoins::before{content:"";position:absolute;inset:0;border-radius:inherit;padding:1.5px;pointer-events:none;background:conic-gradient(from var(--mcA),transparent 0deg 200deg,#FFF3B0 250deg,#FFC53D 290deg,transparent 330deg 360deg);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude;animation:mcRun 5s linear infinite}'
        + '@keyframes mcRun{0%{--mcA:0deg;opacity:1}28%{--mcA:360deg;opacity:1}31%{--mcA:360deg;opacity:0}100%{--mcA:360deg;opacity:0}}'
        + '#menuCoins .mc-tw{position:absolute;font-style:normal;color:#FFF3B0;text-shadow:0 0 6px #FFC53D;font-size:var(--s);opacity:0;animation:mcTw 2.6s ease-in-out infinite;animation-delay:var(--d)}'
        + '@keyframes mcTw{0%,100%{opacity:0;transform:scale(.4)}45%{opacity:1;transform:scale(1.1)}60%{opacity:.8;transform:scale(.9)}}';
    document.head.appendChild(st);
    const mc = document.getElementById('menuCoins');
    shopSyncBtn();
    setInterval(shopSyncBtn, 2000);
    const openAdm = () => { const b = document.getElementById('openAdminBtn'); if (b) b.click(); };
    const ss = document.getElementById('startScreen');
    if (ss) ss.addEventListener('touchstart', (e) => { if (e.touches && e.touches.length >= 3) { e.preventDefault(); openAdm(); } }, { passive: false });
    window.addEventListener('keydown', (e) => { if (e.ctrlKey && e.shiftKey && (e.code === 'KeyA')) { e.preventDefault(); openAdm(); } });
})();
window.addEventListener('resize', () => { try { if (shRoot && !shRoot.classList.contains('hidden')) shopFit(); } catch (e) {} });
