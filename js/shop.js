// ===== МОНЕТЫ И ЛАВКА =====
// Монеты не сгорают. Цены для лавки и правил берём из SHOP_ITEMS.
const COINS_KEY = 'bubo_coins', SHOP_PEND_KEY = 'bubo_shop_pending';
function coinsGet() { try { return Math.max(0, parseInt(BuboStorage.getItem(COINS_KEY), 10) || 0); } catch (e) { return 0; } }
function coinBadge(id) {
    return `<div class="sh-coins" id="${id}"><i class="fa-solid fa-coins sh-cg"></i><i class="mc-tw" style="left:7px;top:4px;--s:7px;--d:0s">✦</i><i class="mc-tw" style="left:27px;top:24px;--s:6px;--d:1.3s">✦</i><span id="${id}N">${coinsGet()}</span></div>`;
}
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
      buy() { attempts = Math.min(99, attempts + 1); zeroDay = failedTopic = ''; } },
    { key: 'spin', name: 'Золотое вращение', desc: 'В запас золотой рулетки', icon: 'fa-dice', col: '#FFBE35', price: 1500,
      can() { return goldCount() >= goldLimit() ? 'Запас полон' : ''; },
      buy() { goldMonth().stock++; } },
    { key: 'life', name: '+1 жизнь', desc: 'Ещё одно сердце', icon: 'fa-heart-circle-plus', col: '#EC4899', price: 80,
      can() { return lives < maxLives ? '' : 'Сердца полные'; },
      buy() { grantHeartBonus('life'); } },
    { key: 'hearts', name: '6 жизней', desc: 'До конца попытки', icon: 'fa-heart', col: '#F43F5E', price: 250,
      can() { return canGrantSixHearts() ? '' : 'Уже есть'; },
      buy() { grantHeartBonus('hearts'); } },
    { key:'wings', name:'Лёгкие крылья', desc:'−20% к расходу сил', icon:'fa-feather', col:'#69DEFF', price:220, help:true,
      can(){return runHelp.wings?'Активно':'';}, buy(){runHelp.wings=true;} },
    { key:'seeker', name:'Искатель сокровищ', desc:'Шанс находки ×2', icon:'fa-compass', col:'#FFC652', price:150, help:true,
      can(){return route.flights.hp.relics===127?'Всё собрано':runHelp.seeker?'Активно':'';}, buy(){runHelp.seeker=true;} },
    { key:'breath', name:'Второе дыхание', desc:'Вернёт все сердца', icon:'fa-heart-pulse', col:'#CA8AFF', price:420, help:true,
      can(){return runHelp.breath==='ready'?'Активно':runHelp.breath==='used'?'Уже спасло':'';}, buy(){runHelp.breath='ready';} },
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
    const label = quiz ? 'К вопросам за монетами' : afford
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
            ${shopInfoButton(attemptItem())}
        </div>
        <div class="deal-prices" aria-label="Было ${full}, сейчас ${attemptCostText(price)}">
            <b>${price}<i class="fa-solid fa-coins"></i></b><strong>−${discount}%</strong><s>${full}</s>
        </div>
        <div class="deal-deadline">До&nbsp;конца скидки <span><i class="fa-regular fa-clock"></i><time role="timer"></time></span></div>
        ${button}
    </div>`;
}
// Отсчёт от местной полуночи, даже если вкладка была в фоне.
let attemptClock;
function showAttemptClock(root) {
    clearTimeout(attemptClock);
    const el = root.querySelector('.attempt-deal time');
    if (!el) return;
    const info=el.closest('.attempt-deal').querySelector('.sh-info');
    info.onclick=e=>{e.stopPropagation();showShopInfo('a1');};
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
    document.getElementById('gameOverSave').textContent = 'В 00:00 — две новые попытки';
    const nextDay = document.createElement('span');
    nextDay.textContent = 'Если в полночь попыток нет, тема начнётся заново.';
    document.getElementById('gameOverNext').replaceChildren(
        'С дополнительной попыткой полёт можно продолжить сегодня.', nextDay
    );
}

(function () {
    try {
        const st = document.createElement('style');
        st.textContent = `
#openShopBtn.rw-menu-btn{z-index:6;zoom:var(--ui-zoom,1);position:absolute!important;top:12px!important;right:102px!important;left:auto!important;width:36px!important;height:36px!important;border-radius:12px!important;font-size:13px!important;color:#E9D5FF!important;background-color:rgba(29,9,54,.72)!important;border:1px solid rgba(120,44,233,.6)!important;box-shadow:0 6px 14px rgba(0,0,0,.3)!important}
#openShopBtn.rw-menu-btn.has-c{color:#FFC53D!important;border-color:#FFC53D!important;box-shadow:0 0 12px rgba(255,197,61,.45)!important}
#shopModal{position:absolute;inset:0;z-index:45;display:flex;align-items:center;justify-content:center;padding:12px;background:rgba(20,3,38,.25);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px)}
#shopModal.hidden{display:none}
#shWin{position:relative;width:100%;max-width:380px;max-height:100%;overflow:hidden;border-radius:28px;padding:0 0 18px;display:flex;flex-direction:column;gap:12px;font-family:Onest,sans-serif;color:#fff;
 background:radial-gradient(110% 45% at 50% -8%,rgba(255,197,61,.2),transparent 62%),radial-gradient(80% 40% at 0% 105%,rgba(45,212,191,.13),transparent 60%),rgba(29,9,54,.97);border:1.5px solid rgba(255,197,61,.35);box-shadow:0 10px 40px rgba(0,0,0,.5)}
#shWin .sh-top{display:grid;grid-template-columns:1fr;justify-items:center;align-items:start;gap:6px}
:is(#shWin,#qzWin) .sh-coins{justify-self:start;position:relative;overflow:hidden;height:40px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:8px;padding:0 13px 0 11px;border-radius:13px;line-height:1;background:rgba(29,9,54,.78);border:1px solid rgba(255,197,61,.6);box-shadow:0 0 12px rgba(255,197,61,.25),0 6px 14px rgba(0,0,0,.3);font:900 16px/1 Onest,sans-serif;color:#FFD66B}
:is(#shWin,#qzWin) .sh-coins .sh-cg{font-size:18px;filter:drop-shadow(0 0 5px rgba(255,197,61,.6))}
:is(#shWin,#qzWin) .sh-coins > span{display:block;line-height:1;transform:translateY(.5px);text-shadow:0 0 8px rgba(255,197,61,.35)}
/* плашка монет в лавке — точно как в главном меню: бегущий блик по рамке и звёздочки */
:is(#shWin,#qzWin) .sh-coins::before{content:"";position:absolute;inset:0;border-radius:inherit;padding:1.5px;pointer-events:none;background:conic-gradient(from var(--mcA),transparent 0deg 200deg,#FFF3B0 250deg,#FFC53D 290deg,transparent 330deg 360deg);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude;animation:mcRun 5s linear infinite}
:is(#shWin,#qzWin) .sh-coins .mc-tw{position:absolute;font-style:normal;color:#FFF3B0;text-shadow:0 0 6px #FFC53D;font-size:var(--s);opacity:0;animation:mcTw 2.6s ease-in-out infinite;animation-delay:var(--d)}
:is(#shWin,#qzWin) .sh-cg{font-size:17px;line-height:1;background:linear-gradient(160deg,#FFF3B0 0%,#FFC53D 45%,#E08A00 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 4px rgba(255,197,61,.55))}
#shWin .sh-buy .sh-cg{font-size:13px;background:linear-gradient(160deg,#7C4A00,#4A2600);-webkit-background-clip:text;background-clip:text;filter:none}
#shWin .sh-buy.no .sh-cg{background:none;color:rgba(255,255,255,.5)}
:is(#shWin,#qzWin) .sh-coins.bump{animation:shBump .5s ease}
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
#shWin .sh-grid{display:grid;gap:9px;min-height:0;padding:4px 3px;margin:-4px -3px}
/* Товар занимает две из шести колонок. Неполный ряд центрируется. */
#shWin #shGrid:is(.help,.stock){grid-template-columns:repeat(6,minmax(0,1fr));grid-auto-rows:1fr}
#shWin #shGrid .sh-it{grid-column:span 2;min-width:0;padding:13px 7px 7px;gap:5px}
#shWin #shGrid .sh-it:nth-child(3n+1):last-child{grid-column:3/span 2}
#shWin #shGrid .sh-it:nth-child(3n+1):nth-last-child(2){grid-column:2/span 2}
#shWin #shGrid.help{grid-auto-rows:auto}
#shWin .sh-info{position:absolute;right:0;top:0;width:26px;height:26px;display:grid;place-items:center;z-index:2;color:color-mix(in srgb,var(--c,#bf99ff) 55%,white);font-size:13px;cursor:pointer;border-radius:50%}
#shWin .sh-info:active{transform:scale(.92)}
#shWin .sh-buy.no{overflow-wrap:anywhere}
#shWin .fit-entry{position:relative;display:grid;min-width:0}
#shWin .fit-entry .sh-info{top:auto;bottom:0;width:23px;height:23px;font-size:12px}
#shWin .fit-entry .fit-item span{padding-right:14px}
.shop-info-modal{box-sizing:border-box;margin:auto;width:min(330px,92vw);max-height:92dvh;overflow:hidden;padding:0 18px 16px;border:1px solid #ae82f87a;border-radius:24px;color:white;text-align:center;background:radial-gradient(ellipse 85% 140px at 50% 0,color-mix(in srgb,var(--tone) 23%,#190731),#190731);font-family:Onest,sans-serif}
.shop-info-modal::backdrop{background:#09031aba;backdrop-filter:blur(6px)}
.shop-info-modal[open]{display:flex;flex-direction:column;--section-emblem:106px;--accent:color-mix(in srgb,var(--tone) 64%,white)}
.shop-info-modal .sh-info-body{min-height:0;overflow:auto;overscroll-behavior:contain;padding:14px 0 2px;scrollbar-width:thin}
.shop-info-modal .sh-info-body.more{mask-image:linear-gradient(black calc(100% - 28px),transparent)}
.shop-info-modal .city-compass span{color:var(--accent);text-shadow:0 0 7px var(--tone)}
.shop-info-modal h2{margin:4px 0 8px;font-size:20px;font-weight:900}
.shop-info-modal p{font-size:14px;line-height:1.5;color:#e5dbff;font-weight:600;text-wrap:pretty}
.shop-info-modal button{flex:none;width:100%;margin-top:16px;padding:12px;border-radius:14px;font-weight:900}
#shWin #shGrid.help .attempt-deal{grid-column:1/-1}
#shWin #shGrid.help:has(.attempt-deal) .sh-it{padding-top:9px;gap:3px}
#shWin #shGrid.help:has(.attempt-deal) .sh-summary{min-height:54px}
#shScroll{position:relative;display:flex;flex-direction:column;gap:12px;padding:18px 16px 12px;margin-bottom:-12px}
#shWin #shGrid.help:has(.attempt-deal) .sh-it:nth-last-child(2){grid-column:2/span 2}
#shWin .sh-summary{display:grid;align-content:center;min-height:59px;gap:4px;text-wrap:balance}
#shWin .sh-nm{font:900 12px/1.2 Onest,sans-serif}
#shWin .sh-ds{font:600 10.5px/1.25 Onest,sans-serif;color:rgba(221,214,254,.8)}
#shWin #shGrid .sh-ds b{color:color-mix(in srgb,var(--c) 78%,white);font-weight:800}
#shWin #shGrid .sh-buy{min-height:37px;padding:4px 2px;line-height:1.15;display:flex;align-items:center;justify-content:center}
#shWin #shGrid .sh-buy .sh-cg{font-size:1em;line-height:1}
#shWin #shGrid .sh-buy .sh-price{font:inherit;font-weight:900!important;line-height:1;display:block;transform:translateY(.045em)}
#shWin #shGrid .sh-buy:has(.sh-price){font-size:14px}
@media(max-width:365px){
 #shWin #shGrid{gap:7px}
 #shWin #shGrid .sh-it{padding:13px 5px 5px}
 #shWin #shGrid .sh-nm{font-size:11px}
 #shWin #shGrid .sh-ds{font-size:10px}
 #shWin #shGrid .sh-ds b span{display:block}
 #shWin #shGrid .sh-buy{font-size:11px}
}
#shScroll>*{flex-shrink:0}
#shWin .sh-earn.gone{display:none}
#shWin .sh-earn b{color:#ff9f31;font-weight:850}
#shWin .sh-earn .sh-ex{position:absolute;top:-8px;right:-8px;width:22px;height:22px;padding:0;display:flex;align-items:center;justify-content:center;border-radius:50%;background:#182448;border:1px solid #38bdf87a;color:#99e1ff;font-size:10px;cursor:pointer}
#shWin .sh-earn .sh-go i{margin-left:5px}
@media(max-width:365px){
    #shWin #shEarn{gap:5px;padding-inline:6px}
    #shWin #shEarn .sh-go{padding-inline:7px;letter-spacing:0}
    #shWin #shEarn>i{flex-basis:18px}
}
#shWin .sh-it{position:relative;display:flex;flex-direction:column;align-items:center;gap:7px;padding:12px 6px 9px;border-radius:16px;text-align:center;
 background:linear-gradient(180deg,color-mix(in srgb,var(--c) 14%,transparent),rgba(20,3,38,.65) 70%);border:1px solid color-mix(in srgb,var(--c) 45%,transparent)}
#shWin .sh-ic{
    position:relative;width:42px;height:42px;border-radius:50%;display:grid;place-items:center;
    font-size:19px;color:#fff;
    background:radial-gradient(circle at 35% 30%,color-mix(in srgb,var(--c) 78%,#fff),color-mix(in srgb,var(--c) 82%,#000) 62%,color-mix(in srgb,var(--c) 55%,#000));
    box-shadow:0 0 10px color-mix(in srgb,var(--c) 47%,transparent);
}
#shWin .sh-ic>i{color:white;line-height:1}
#shWin [data-it="spin"] .sh-ic:not(:has(.sh-toast)){
    background:radial-gradient(circle at 32% 21%,#FFE695,#D58A16 42%,#9F5006 77%) padding-box,
      linear-gradient(135deg,#F1AA22,#FFF6BE 26%,#E99D16 55%,#FFF0A4 81%,#F2A21A) border-box;
    border:2px solid transparent;
    box-shadow:0 0 11px #ffb71c85,inset 0 0 0 1px #8A490BA8;
}
#shWin [data-it="spin"] .sh-ic>i{transform:translateX(-.6px);text-shadow:0 1px 2px #8b3c0477}
#shWin [data-it="spin"] .sh-ic:not(:has(.sh-toast))::before,
#shWin [data-it="spin"] .sh-ic:not(:has(.sh-toast))::after{
    pointer-events:none;animation:mcTw 2.6s ease-in-out infinite;
    content:"✦";position:absolute;right:-2px;top:-5px;color:#FFF7BB;font:900 13px/1 Onest,sans-serif;text-shadow:0 0 5px #FFC125;
}
#shWin [data-it="spin"] .sh-ic:not(:has(.sh-toast))::before{left:-3px;bottom:-3px;right:auto;top:auto;animation-delay:-1.3s}
#shWin .sh-buy{margin-top:auto;width:100%;display:flex;align-items:center;justify-content:center;gap:5px;padding:7px 4px;border-radius:11px;font-weight:900;font-size:12.5px;cursor:pointer;
 color:#4A2600;background:linear-gradient(180deg,#FFD66B,#FFB020);border:1px solid rgba(255,240,190,.8);box-shadow:0 0 10px rgba(255,197,61,.35);transition:transform .12s}
#shWin .sh-buy .sh-coin{width:16px;height:16px;font-size:7.5px}
#shWin .sh-buy:active{transform:scale(.94)}
#shWin .sh-buy.sure{background:linear-gradient(180deg,#4ADE80,#16A34A);color:#fff;border-color:#BBF7D0;box-shadow:0 0 12px rgba(34,197,94,.55)}
#shWin .sh-buy.no{cursor:default;font-size:10.5px;color:rgba(255,255,255,.6);background:rgba(255,255,255,.07);border-color:rgba(255,255,255,.15);box-shadow:none}
#shWin .sh-buy.active-help{color:#a0f4ce;border-color:#50d49f5c;background:#12554761}
#shWin .sh-buy.no .sh-coin{filter:grayscale(1);opacity:.6}
#shWin .sh-buy.own{cursor:default;color:#BBF7D0;background:rgba(34,197,94,.15);border-color:rgba(34,197,94,.5);box-shadow:none;font-size:10.5px}
#shWin .sh-it.bought{animation:shBought .7s ease}
@keyframes shBought{30%{transform:scale(1.07);box-shadow:0 0 22px var(--c)}}
#shWin .sh-earn{position:relative;display:flex;align-items:center;gap:10px;padding:10px 10px 10px 12px;border-radius:14px;background:rgba(20,3,38,.6);border:1px solid rgba(56,189,248,.35)}
#shWin .sh-earn>i{color:#38BDF8;font-size:18px;flex:0 0 22px;text-align:center}
#shWin .sh-earn span{flex:1;min-width:0;font-weight:700;font-size:12px;line-height:1.3;color:#DDD6FE}
#shWin .sh-earn .sh-go{flex:0 0 auto;display:flex;align-items:center;padding:9px 12px;border-radius:11px;font-weight:900;font-size:11px;letter-spacing:.04em;color:#fff;background:rgba(56,189,248,.24);border:1px solid rgba(56,189,248,.65);cursor:pointer;white-space:nowrap}
#shWin .sh-foot{flex:none;padding-inline:16px}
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
    { name: 'Помощь', color: '#ff77ad', icon: 'fa-heart', keys: ['a1', 'life', 'hearts', 'wings', 'seeker', 'breath'] },
    { name: 'В запас', color: '#ffcf59', icon: 'fa-box-open', keys: ['spin', 'shield', 'speed', 'slow', 'shazam'] },
    { name: 'Облик', color: '#c084fc', icon: 'fa-shirt', fitting: true, keys: [] }
];
let shRoot = null, shSure = null, shSureT = 0, shGroup = 0;
const SHOP_INFO = {
    a1:'Добавляет одну попытку на сегодня. Она пригодится, когда закончатся сердца.',
    life:'Добавляет одно сердце, пока есть пустые. Между попытками добавляет сердце к стартовому запасу.',
    hearts:'Заполняет все шесть сердец и повышает максимум до шести на эту попытку.',
    wings:'На полёт и взмахи уходит на 20% меньше сил до конца попытки. Разовые штрафы за препятствия остаются прежними.',
    seeker:'В теме «Гарри Поттер» вдвое повышает шанс встретить недостающий артефакт. Действует до потери попытки в этой теме или завершения коллекции. В других темах не расходуется.',
    breath:'При потере последнего сердца восстановит все сердца. Ты продолжишь полёт с купленными усилениями и сохранишь попытку. Сработает один раз за попытку.',
    spin:'Добавляет одно вращение в запас золотой рулетки. Открой рулетку в меню и выбери «Золотая».',
    shield:'Защищает от урона на время действия. Щит не разрезает паутину.',
    speed:'На время ускоряет полёт. Препятствия по-прежнему опасны.',
    slow:'Ненадолго замедляет полёт, чтобы было проще пройти сложный участок.',
    shazam:'Позволяет пролетать сквозь препятствия, разрезает паутину и притягивает значки. До конца действия вернись в проём.'
};
function shopInfoButton(it,look=false) {
    return `<button type="button" class="sh-info" data-info="${look?'look:':''}${it.key||it.id}" aria-label="Подробнее о товаре «${it.name}»"><i class="fa-solid fa-circle-info"></i></button>`;
}
function showShopInfo(key) {
    const look=key.startsWith('look:');
    const it=look ? LOOKS[fitSlot].find(item=>item.id===key.slice(5)) : SHOP_ITEMS.find(item=>item.key===key);
    if (!it) return;
    if (shSure) {clearTimeout(shSureT);shSure=null;shopRender();}
    if (look && fitConfirm) {fitConfirm='';shopRender();}
    const d=document.createElement('dialog');
    d.className='shop-info-modal';
    d.setAttribute('aria-labelledby','shopInfoTitle');
    d.style.setProperty('--tone',it.col||it.colors?.[0]||'#cca6ff');
    const note=look ? (ownsLook(pfGet(),it)?'Уже в гардеробе.':lookLock(it)||'После покупки останется в гардеробе навсегда.')+' Меняет внешний вид совы и не влияет на полёт.'
        : SHOP_INFO[key]+(it.inv?' Попадает в запас. Включи кнопкой сбоку во время полёта.':'');
    d.innerHTML=`<div class="sh-info-body">${windowEmblem(look?LOOK_ICONS[fitSlot]:it.icon)}<h2 id="shopInfoTitle"></h2><p></p></div><button class="btn-bubo" type="button">ПОНЯТНО</button>`;
    d.querySelector('h2').textContent=shopText(it.name);
    const offer=key==='a1' && attemptPrice()<it.price;
    d.querySelector('p').textContent=shopText(note+(offer?' Скидка действует до полуночи. После покупки следующая скидка возможна через семь дней.':''));
    d.querySelector('button').onclick=()=>d.close();
    d.onpointerdown=e=>e.stopPropagation();
    d.onkeydown=e=>e.stopPropagation();
    d.onclick=e=>{e.stopPropagation();if(e.target===d)d.close();};
    const body=d.querySelector(".sh-info-body");
    const fade=()=>body.classList.toggle("more",body.scrollHeight-body.scrollTop-body.clientHeight>1);
    const resize=new ResizeObserver(fade);
    body.onscroll=fade;
    d.onclose=()=>{resize.disconnect();d.remove();};
    document.body.append(d);
    d.showModal();
    resize.observe(body);
    fade();
}
function shopBuild() {
    if (shRoot) return shRoot;
    const host = document.getElementById('gameContainer') || document.body;
    shRoot = document.createElement('div'); shRoot.id = 'shopModal'; shRoot.className = 'hidden';
    const tw = [[-50, -18, 8, 0], [52, 10, 7, .9], [36, -40, 6, 1.7]].map(([x, y, s, d]) => `<i class="sh-tw" style="left:calc(${50 + x * 100 / 106}% - ${s / 2}px);top:calc(${50 + y * 100 / 106}% - ${s / 2}px);--s:${s}px;--d:${d}s">✦</i>`).join('');
    shRoot.innerHTML = `<div id="shWin"><div id="shScroll">
        <div class="sh-top">${coinBadge("shCoins")}
            <div class="sh-emb"><div class="sh-glow"></div><div class="sh-ring"></div><div class="sh-core"><i class="fa-solid fa-store"></i></div>${tw}</div></div>
        <button type="button" class="sh-x" data-sh="close" aria-label="Закрыть"><i class="fa-solid fa-xmark"></i></button>
        <div class="sh-title"><b>ЛАВКА</b><span>Помощь в полёте и образы для совы</span></div>
        <div class="ru-nav"><div id="shTabs" class="sh-tabs ru-tabs" role="group" aria-label="Разделы лавки">${SHOP_GROUPS.map((group,i) => `<button type="button" class="ru-tab" style="--c:${group.color}" data-group="${i}" aria-controls="shGrid"><i class="fa-solid ${group.icon}"></i>${group.name}</button>`).join('')}</div></div>
        <div class="sh-grid" id="shGrid"></div>
        <div class="sh-earn" id="shEarn"><i class="fa-solid fa-circle-question"></i><span><b>Заработать</b> монеты<br>за&nbsp;ответы на&nbsp;вопросы</span><button type="button" class="sh-go" data-sh="quiz">ПЕРЕЙТИ<i class="fa-solid fa-arrow-right"></i></button><button type="button" class="sh-ex" data-sh="hideearn" aria-label="Скрыть"><i class="fa-solid fa-xmark"></i></button></div>
        </div><div class="sh-foot">
        <button type="button" class="sh-back" data-sh="close"><i class="fa-solid fa-house"></i>В ГЛАВНОЕ МЕНЮ</button></div>
    </div>`;
    host.appendChild(shRoot);
    const scroll=shRoot.querySelector('#shScroll');
    const syncFade=()=>scroll.classList.toggle('more',scroll.scrollHeight-scroll.scrollTop-scroll.clientHeight>1);
    scroll.addEventListener('scroll',syncFade,{passive:true});
    const layout=new ResizeObserver(syncFade);
    for(const node of [scroll,...scroll.children]) layout.observe(node);
    ['click', 'pointerdown', 'touchstart'].forEach((ev) => shRoot.addEventListener(ev, (e) => e.stopPropagation()));
    shRoot.addEventListener('click', (e) => {
        if (e.target === shRoot) { closeShop(); return; }
        const info=e.target.closest('[data-info]');
        if (info) {showShopInfo(info.dataset.info);return;}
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
        if (choice && SHOP_GROUPS[shGroup].fitting) { fitAction(choice.dataset.fit); return; }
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
    w.classList.remove('full');
}
function shopEarnVisibility() {
    const earn = document.getElementById('shEarn');
    if (!earn) return;
    let hidden = false;
    try { hidden = BuboStorage.getItem('bubo_shop_earn_hidden') === '1'; } catch {}
    earn.classList.toggle('gone', hidden || !quizDayLeft());
}
// Для обычного текста карточек, до вставки разметки.
function shopText(text) {
    return text.replace(/(^|\s)(в|во|к|ко|о|об|от|до|за|на|по|с|со|у|из|для|под|над|без|при|про|через) +/gi,'$1$2\u00a0');
}
function shopRender() {
    clearTimeout(attemptClock);
    const g = document.getElementById('shGrid'); if (!g) return;
    const c = coinsGet(), pend = shopPend();
    shopEarnVisibility();
    document.getElementById('shCoinsN').textContent = String(c);
    shRoot.querySelectorAll('[data-group]').forEach((tab, i) => tab.setAttribute('aria-pressed', String(i === shGroup)));
    syncSectionTabs(shRoot.querySelector('.sh-tabs'),true);
    g.classList.toggle('help', shGroup === 0);
    g.classList.toggle('stock', shGroup === 1);
    const group = SHOP_GROUPS[shGroup];
    shRoot.classList.toggle('fitting', !!group.fitting);
    if (group.fitting) { renderFitting(g); return; }
    g.innerHTML = group.keys.map(key => {
        const it = SHOP_ITEMS.find(item => item.key === key);
        const price = key === 'a1' ? attemptPrice() : it.price;
        const why = it.can ? it.can() : (it.pend && pend[it.key] ? 'own' : '');
        let btn;
        if (why === 'own') btn = `<div class="sh-buy own"><i class="fa-solid fa-check"></i>Ждёт полёта</div>`;
        else if (why) btn = `<div class="sh-buy no${it.help && why==='Активно'?' active-help':''}">${why}</div>`;
        else if (c < price) btn = `<div class="sh-buy no"><i class="fa-solid fa-coins sh-cg"></i><span class="sh-price">${price}</span></div>`;
        else if (shSure === it.key) btn = `<button type="button" class="sh-buy sure" data-sh="${it.key}">КУПИТЬ?</button>`;
        else btn = `<button type="button" class="sh-buy" data-sh="${it.key}"><i class="fa-solid fa-coins sh-cg"></i><span class="sh-price">${price}</span></button>`;
        if (price < it.price) {
            const action = c < price ? `<div class="sh-buy no">Не хватает ${price - c} мон.</div>`
                : `<button type="button" class="sh-buy${shSure === key ? ' sure' : ''}" data-sh="a1">${shSure === key ? 'ПОДТВЕРДИТЬ ПОКУПКУ?' : 'КУПИТЬ ПОПЫТКУ'}</button>`;
            return attemptDeal(price, action);
        }
        const desc = it.key === 'life' && lives <= 0.5 ? 'К началу новой попытки' : it.desc;
        const ds = it.inv ? `<b>В&nbsp;запасе <span>${invCount(it.key)} из&nbsp;${INV_MAX}</span></b>`
            : key === 'spin' ? `<b>В&nbsp;запасе <span>${goldCount()} из&nbsp;${goldLimit()}</span></b>` : shopText(desc);
        return `<div class="sh-it" data-it="${it.key}" data-price="${price}" style="--c:${it.col}">${shopInfoButton(it)}<div class="sh-ic"><i class="fa-solid ${it.icon}"></i></div><div class="sh-summary"><div class="sh-nm">${shopText(it.name)}</div><div class="sh-ds">${ds}</div></div>${btn}</div>`;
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
    } else if (it.help) {
        const previous=restoreRunHelp(runHelp);
        try {
            BuboStorage.setItem(COINS_KEY,String(c-price));
            it.buy();
            if (!StorageManager.saveLocal()) throw new Error('Не удалось сохранить помощь');
        } catch {
            runHelp=previous;
            coinsSet(c);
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
    else if (key !== 'spin' && !it.help) { try { it.buy(); } catch (e) {} }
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
    try { const w = document.getElementById('shScroll'); if (w) w.scrollTop = 0; } catch (er) {}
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
        // Следим только за окнами. Анимации логотипа и изменения HUD не требуют проверки.
        const visibility=new MutationObserver(kick);
        function watch(el) {
            if (!el || !ids.has(el.id)) return;
            visibility.observe(el,{attributes:true,attributeFilter:['class','style']});
            kick();
        }
        POPS.forEach(id=>watch(document.getElementById(id)));
        const windows=new MutationObserver(records=>{
            for (const r of records) {
                r.addedNodes.forEach(watch);
                r.removedNodes.forEach(el=>{if(ids.has(el.id))kick()});
            }
        });
        windows.observe(document.body,{childList:true});
        windows.observe(document.getElementById('gameContainer'),{childList:true});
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
