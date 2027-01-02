// ===== МОНЕТЫ И ЛАВКА =====
// Монеты не сгорают. Цены для лавки и правил берём из SHOP_ITEMS.
const COINS_KEY = 'bubo_coins', SHOP_PEND_KEY = 'bubo_shop_pending';
function coinsGet() { try { return Math.max(0, parseInt(BuboStorage.getItem(COINS_KEY), 10) || 0); } catch (e) { return 0; } }
function coinBadge(id) {
    return `<div class="sh-coins" id="${id}"><i class="fa-solid fa-coins sh-cg"></i><i class="mc-tw" style="left:7px;top:4px;--s:7px;--d:0s">✦</i><i class="mc-tw" style="left:27px;top:24px;--s:6px;--d:1.3s">✦</i><span id="${id}N">${coinsGet()}</span></div>`;
}
function coinsSet(n) { try { BuboStorage.setItem(COINS_KEY, String(Math.max(0, Math.round(n)))); } catch (e) {} shopSyncBtn(); window.FlightWallet?.changed(); }
function coinsAdd(n) { coinsSet(coinsGet() + n); }

// бонусы «на старт полёта»: купил — сработают, когда полетишь в следующий раз
function shopPend() { try { return JSON.parse(BuboStorage.getItem(SHOP_PEND_KEY)) || {}; } catch (e) { return {}; } }
function shopSetPend(p) { try { BuboStorage.setItem(SHOP_PEND_KEY, JSON.stringify(p)); } catch (e) {} }
function shopOnFlightStart() {
    const p = shopPend(); if (!p.shield && !p.slow && !p.shazam) return;
    shopSetPend({});
    setTimeout(() => {
        try {
            if (p.shield) { endBadShield(); shieldTime = Math.max(shieldTime, shieldSecs() * 60); shieldAppearAnim = 12; AudioFX.playShieldCollect(); }
            if (p.slow) { speedBoostTime = 0; slowMotionTime = ADMIN_CFG.slowSec * 60; AudioFX.onSpeedChanged(); }
            if (p.shazam && typeof shazamStart === 'function' && SHZ.state === 'idle') shazamStart();
            Haptics.powerup();
            showFlightCue({title:'Бонус из лавки!',detail:'Бонус активирован',icon:'fa-store',color:'#FFB957'});
        } catch (e) {}
    }, 400);
}

// товары. can() — можно ли купить сейчас (false → кнопка «нельзя» с пояснением why)
const SHOP_ITEMS = [
    { key: 'a1', name: '+1 попытка', desc: 'Не сгорит в полночь', icon: 'fa-rotate-right', col: '#FE7600', price: 300,
      can() { return attempts >= 99 ? 'Максимум' : ''; },
      buy() { if(attempts<99){attempts++;paidAttempts++} zeroDay = failedTopic = ''; } },
    { key: 'life', name: '+1 жизнь', desc: 'Ещё одно сердце', icon: 'fa-heart-circle-plus', col: '#EC4899', price: 80,
      can() { return lives < maxLives ? '' : 'Сердца полные'; },
      buy() { grantHeartBonus('life'); } },
    { key: 'hearts', name: '6 жизней', desc: 'До конца попытки', icon: 'fa-heart', col: '#F43F5E', price: 250,
      can() { return canGrantSixHearts() ? '' : 'Уже есть'; },
      buy() { grantHeartBonus('hearts'); } },
    { key:'wings', name:'Лёгкие крылья', desc:'−20% к расходу сил', icon:'fa-feather', col:'#69DEFF', price:220, help:true,
      can(){return runHelp.wings?'Активно':'';}, buy(){runHelp.wings=true;} },
    { key:'seeker', name:'Искатель сокровищ', desc:'Шанс находки ×2', icon:'fa-compass', col:'#FFC652', price:150, help:true,
      can(){return !hasTopicFigure(selectedTopic())?'Выбери тему':GemBook.full()?'Всё собрано':runHelp.seeker?'Активно':'';}, buy(){runHelp.seeker=true;} },
    { key:'breath', name:'Второе дыхание', desc:'Все сердца на паузе', icon:'fa-heart-pulse', col:'#CA8AFF', price:160, help:true,
      can(){
          // При смене темы пропадает экранная пауза, но сохраняется сам полёт.
          const paused = isFlightPaused || (FlightAttempts.held(collected) && collected.rest);
          if (gameActive || !paused || lives<=0 || deathFreeze>0) return 'На паузе';
          if (runHelp.breath==='used') return 'Использовано';
          return lives>=maxLives?'Сердца полные':'';
      },
      buy(){lives=maxLives;runHelp.breath='used';} },
    // эффекты в запас (до 3 каждого): в полёте — кнопкой сбоку, когда нужно
    { key: 'shield', name: 'Щит', desc: 'В запас — включишь в полёте', icon: 'fa-shield-halved', col: '#4ADE80', price: 120, inv: true,
      can() { return invCount('shield') >= INV_MAX ? 'Запас полон' : ''; } },
    { key: 'speed', name: 'Ускорение', desc: 'В запас — включишь в полёте', icon: 'fa-bolt', col: '#FACC15', price: 50, inv: true,
      can() { return invCount('speed') >= INV_MAX ? 'Запас полон' : ''; } },
    { key: 'slow', name: 'Замедление', desc: 'В запас — включишь в полёте', icon: 'fa-hourglass-half', col: '#38BDF8', price: 75, inv: true,
      can() { return invCount('slow') >= INV_MAX ? 'Запас полон' : ''; } },
    { key: 'shazam', name: 'ШАЗАМ', desc: 'В запас — включишь в полёте', icon: 'fa-bolt-lightning', col: '#FF7A00', price: 240, inv: true,
      can() { return invCount('shazam') >= INV_MAX ? 'Запас полон' : ''; } }
];

// Покупки профиля. Рулетка и применение выигрышей не тратят остаток лавки.
const SHOP_STOCK_KEY = 'bubo_shop_stock';
const SHOP_LIMITS = {a1:2,life:3,hearts:1,wings:1,seeker:1,breath:1,shield:2,speed:3,slow:3,shazam:1};
function shopStock() {
    const saved = pfLoad(SHOP_STOCK_KEY, {}) || {};
    const day = todayKey();
    const sold = saved.day === day ? {...saved.sold} : {};
    delete sold.spin; // Устаревший товар в старых сохранениях.
    return {day,sold,heartUsed:saved.day === day && !!saved.heartUsed,attemptUsed:!!saved.attemptUsed};
}
function shopLeft(key, stock) {
    return Math.max(0, SHOP_LIMITS[key] - (stock.sold[key] || 0));
}
const attemptItem = () => SHOP_ITEMS.find(item => item.key === 'a1');
function beginnerShop() {
    return !tutorialSession && PG.lvl <= 3 && !!pfGet();
}
const FIRST_ATTEMPT_PRICE = 60;
const attemptRules={early:true};
// В старом дневнике оплачены только завершённые подходы. Читаем их один
// день, без запуска старого квиза, новых выплат и повторной записи ответов.
function settledAttempts(now){
    const old=pfLoad('bubo_quiz_day10',null);
    const date=now.getFullYear()+'-'+(now.getMonth()+1)+'-'+now.getDate();
    if(old?.d!==date||!Array.isArray(old.ids)||!Array.isArray(old.res)||old.ids.length!==old.res.length)return [];
    const size=old.limit??10, start=old.start??0;
    if(!Number.isSafeInteger(size)||size<=0||!Number.isSafeInteger(start)||start<0||start>old.ids.length)return [];
    const end=old.ids.length>=start+size?start+size:start;
    return old.ids.slice(0,end).flatMap((id,i)=>qzValidId(qzId(id))?
        [[qzId(id),old.res[i]===1||old.res[i]===true]]:[]);
}
function attemptAnswerStats() {
    const now=new Date(),day=now.setHours(0,0,0,0);
    const credited=new Map(settledAttempts(now));
    const next=now.setHours(24,0,0,0);
    let seen=0;
    for(const id in route.journal){
        const it=route.journal[id];
        if(!it?.practice&&it?.result&&it.answered>=day&&it.answered<next){
            seen++;
            if(!credited.has(qzId(id)))credited.set(qzId(id),it.result.ok===true);
        }
    }
    let right=0;
    for(const ok of credited.values())if(ok)right++;
    return {seen,right};
}
function attemptDiscount(stock=shopStock()) {
    if(attempts>0 || FlightAttempts.occupied().length || stock.attemptUsed || !shopLeft('a1',stock) || playDay!==stock.day ||
        zeroDay!==playDay || tutorialSession || !pfGet())return null;
    const daily=pfTodayXp();
    if(daily.wins || (PG.lvl>3&&!daily.lessonDeal))return null;
    const {seen,right}=attemptAnswerStats();
    const early=!!(attemptRules.early&&daily.shortStart&&right<4);
    return {earned:right>=4||early,early,right,seen,need:Math.max(0,4-right)};
}
function attemptPrice(stock=shopStock()){
    return attemptDiscount(stock)?.earned?FIRST_ATTEMPT_PRICE:attemptItem().price;
}
function secondWindHint(){
    if(route.pending||tutorialSession||lives<=0||lives>2||shopReserved('breath'))return null;
    const item=SHOP_ITEMS.find(it=>it.key==='breath');
    if(item.can())return null;
    const stock=shopStock(), price=shopPrice(item,stock);
    if(price&&(!shopLeft(item.key,stock)||coinsGet()<price))return null;
    return {id:'second-wind',target:'openShopBtn',text:price?
        'В лавке «Второе дыхание» восстановит все сердца за '+price+' монет.':
        'В лавке есть «Второе дыхание» из запаса. Восстанови все сердца бесплатно!'};
}
function attemptGuide(stock) {
    if(route.pending||document.documentElement.classList.contains('needs-tutorial'))return null;
    const discount=attemptDiscount(stock);
    if(!discount?.earned)return null;
    const n=FIRST_ATTEMPT_PRICE-coinsGet();
    if(n<=0)return {id:'na-deal',target:'openShopBtn',text:'Есть скидка! Возьми попытку в лавке за '+FIRST_ATTEMPT_PRICE+' монет.'};
    return {id:'na-short',target:null,text:'Прогресс сохранён. Бесплатные попытки вернутся в полночь.'};
}
function shopPrice(it,stock) {
    if (it.key === 'a1') return attemptPrice(stock);
    if (it.key === 'life' && !stock.heartUsed && beginnerShop()) return 30;
    if (it.key === 'breath' && runHelp.breath === 'ready') return 0;
    return it.price;
}
function attemptCostText(price) {
    return price + ' ' + ruPlural(price, ['монета','монеты','монет']);
}
function attemptNext(){
    const stock=shopStock(), price=attemptPrice(stock), soldOut=!shopLeft('a1',stock);
    const afford=!soldOut&&coinsGet()>=price;
    return {afford,soldOut,price,sale:price<attemptItem().price};
}
function openAttemptNext(){
    if(checkDailyReset()||attempts>0){updateMenuVisibility();return}
    if(route.draw||route.pending||(!attemptNext().afford&&availableSpins()))openRoulette({gold:!rouletteSpins});
    else if(attemptNext().afford)openShop();
    else showGameOverScreen('Полёт можно продолжить с новой попыткой');
}
function shopRemaining(key, left) {
    return `Осталось&nbsp;${left}<small class="sh-total">/${SHOP_LIMITS[key]}</small>`;
}
function attemptDealPrices(price) {
    const full = attemptItem().price;
    const percent = 100 * (full - price) / full;
    const discount = percent >= 99.5 ? percent.toFixed(1).replace('.', ',') : Math.round(percent);
    return `<div class="deal-prices" aria-label="Было ${full}, сейчас ${attemptCostText(price)}">
            <b>${price}<i class="fa-solid fa-coins"></i></b><strong>−${discount}%</strong><s>${full}</s>
        </div>`;
}
function attemptDeal(price, button) {
    return `<div class="attempt-deal" data-it="a1" data-price="${price}">
        <div class="deal-heading">
            <span class="deal-title"><i class="fa-solid fa-rotate-right"></i>+1 попытка</span>
            ${shopInfoButton(attemptItem())}
        </div>
        ${attemptDealPrices(price)}
        <div class="deal-deadline"><b>${shopRemaining('a1',shopLeft('a1',shopStock()))}</b> <span>Скидка до 00:00</span></div>
        ${button}
    </div>`;
}

// В окне поражения показываем условную цену только при доступном задании.
function renderAttemptExit() {
    const button = document.getElementById('earnAttemptBtn');
    const next = attemptNext(), balance = coinsGet();
    const sale=next.sale,lesson=sale&&!next.afford&&!!pfGet()?.tutorialPending;
    const home=!next.afford&&!lesson;
    const coin = '<i class="fa-solid fa-coins" aria-hidden="true"></i>';
    const caption = sale ? 'Попытка со скидкой' : 'Попытка в лавке';
    const cost = next.soldOut ? '<b class="sold">Раскуплено</b>' :
        sale ? attemptDealPrices(FIRST_ATTEMPT_PRICE) : `<b>${coin}${next.price}</b>`;
    const amount = pfFmt(balance);
    const offer = document.getElementById('attemptOffer');
    offer.classList.toggle('regular',!sale);
    offer.innerHTML =
        `<div class="balance"><span class="caption">У вас</span><b class="${amount.length>7?'large':amount.length>4?'medium':''}">${coin}${amount}</b></div>
        <div class="${sale?'attempt-deal':'balance'}"><span class="caption">${caption}</span>${cost}</div>`;
    const missing=next.price-balance;
    const canSpin=availableSpins()>0;
    const advice=next.soldOut?'Все попытки в лавке раскуплены.':
        next.afford?'Купи попытку и продолжи с того же тура.':
        'До покупки не хватает <b class="missing-coins">'+missing+'&nbsp;'+ruPlural(missing,['монеты','монет','монет'])+'</b>.';
    const spinAdvice=rouletteSpins?'В рулетке можно выиграть попытку.':'В золотой рулетке можно выиграть монеты.';
    document.getElementById('attemptAdvice').innerHTML=advice+(canSpin&&home?'<br>'+spinAdvice:'');
    button.dataset.action=lesson?'lesson':home?'home':'shop';
    button.querySelector('i').className='fa-solid '+(lesson?'fa-graduation-cap':home?'fa-house':'fa-store');
    button.querySelector('span').textContent=lesson?'Обучение · +'+PF_XP.tutorialCoins+' монет':home?'В главное меню':'В лавку за попыткой';
    button.classList.toggle('hidden',home&&canSpin);
    const spin=document.getElementById('gameOverSpinBtn');
    spin.classList.toggle('btn-bubo',home&&canSpin);
    spin.classList.toggle('btn-secondary',!home||!canSpin);
    document.getElementById('gameOverOkBtn').classList.toggle('hidden',home&&!canSpin);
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
 background:radial-gradient(110% 45% at 50% -8%,rgba(255,197,61,.2),transparent 62%),radial-gradient(80% 40% at 0% 105%,rgba(45,212,191,.13),transparent 60%),rgba(33,13,61,.97);border:1.5px solid rgba(255,197,61,.35);box-shadow:0 10px 40px rgba(0,0,0,.5)}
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
#qzWin .sh-coins.bump{animation:shBump .5s ease}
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
#shWin .sh-it .sh-summary{align-content:start;margin-bottom:auto}
#shWin #shGrid .sh-it .sh-info{right:3px;top:3px}
/* Монеты и выход находятся на самом окне. При прокрутке между ними остаётся название. */
#shScroll{isolation:isolate}
#shopModal:not(.fitting) #shScroll{--ru-offset:-2px;scroll-padding-top:60px}
#shopModal:not(.fitting) .sh-title{display:contents}
#shopModal:not(.fitting) .sh-heading{margin-top:-4px;flex:none}
#shWin #shGrid .sh-total{font:inherit;opacity:.58}
#shWin #shGrid .sh-ds{display:grid;gap:5px}
#shWin #shGrid .sh-it .sh-buy:has(.sh-sale){gap:clamp(4px,1.4vw,7px);font-size:clamp(13px,3.7vw,15px);white-space:nowrap;letter-spacing:0;padding-inline:0}
#shWin .sh-sale{padding:4px clamp(4px,1.5vw,7px);border-radius:6px;color:white;background:linear-gradient(115deg,#ff4b78,#f44527);box-shadow:0 2px 6px #fb354b4a,inset 0 1px #ffffff42;font:900 clamp(11px,3.1vw,13px)/1 Onest,sans-serif}
#shWin .sh-buy s{font:800 clamp(11px,3.1vw,13px) Onest,sans-serif;opacity:.76}
#shopModal #shWin .sh-title .sh-arrival{box-sizing:border-box;display:flex;align-items:center;flex:none;gap:8px;margin:0;width:100%;padding:8px 12.25px 8px 13px;border:1px solid #ffc96a42;border-radius:12px;background:linear-gradient(100deg,#ffc04a0c,#ffb8451a);font-weight:700;color:#fff0d6;white-space:nowrap}
#shWin .sh-arrival i{font-size:14px;color:#ffbe52}
#shWin .sh-arrival .sh-caption{transform:translateY(-.5px)}
#shWin .sh-arrival time{margin-left:auto;display:flex;align-items:center;gap:2px;font-size:17px;color:#ffbf54;font-weight:900;line-height:1.15}
#shWin .sh-arrival em{font:900 17px/1.15 Onest,sans-serif!important;font-variant-numeric:tabular-nums!important;min-width:1.33em;text-align:right}
#shWin .sh-title span{font-variant-numeric:tabular-nums;display:block;margin-top:6px;font-weight:600;font-size:12px;color:#C4B5FD}
#shWin .sh-grid{display:grid;gap:9px;min-height:0;padding:4px 3px;margin:-4px -3px}
/* Две карточки в ряд, одиночная последняя по центру. */
#shWin #shGrid:is(.help,.stock){grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:auto}
#shWin #shGrid .sh-it{grid-column:span 2;min-width:0;padding:15px 8px 8px;gap:11px}
#shWin #shGrid.help:has(.attempt-deal) .sh-it:last-child{grid-column:2/span 2}
#shWin .sh-info{position:absolute;right:0;top:0;width:26px;height:26px;display:grid;place-items:center;z-index:2;color:color-mix(in srgb,var(--c,#bf99ff) 55%,white);font-size:13px;cursor:pointer;border-radius:50%}
#shWin .sh-info:active{transform:scale(.92)}
#shWin .sh-buy.no{overflow-wrap:anywhere}
#shWin button.sh-buy.no[data-shortfall]{cursor:pointer}
#shWin .fit-entry{position:relative;display:grid;min-width:0}

.shop-info-modal{box-sizing:border-box;margin:auto;width:min(330px,92vw);max-height:92dvh;overflow:hidden;padding:0 18px 16px;border:1px solid #ae82f87a;border-radius:24px;color:white;text-align:center;background:radial-gradient(ellipse 85% 140px at 50% 0,color-mix(in srgb,var(--tone) 23%,#190731),#190731);font-family:Onest,sans-serif}
.shop-info-modal::backdrop{background:#09031aba;backdrop-filter:blur(6px)}
.shop-info-modal[open]{display:flex;flex-direction:column;--section-emblem:94px;border-color:color-mix(in srgb,var(--tone) 44%,transparent);--accent:color-mix(in srgb,var(--tone) 64%,white)}
.shop-info-modal .sh-info-body{min-height:0;overflow:auto;overscroll-behavior:contain;padding:14px 0 2px;scrollbar-width:thin}
.shop-info-modal .sh-info-body.more{mask-image:linear-gradient(black calc(100% - 28px),transparent)}
.shop-info-modal .city-compass span{color:var(--accent);text-shadow:0 0 7px var(--tone)}
.shop-info-modal .city-compass{margin-bottom:8px}
.shop-info-modal h2{margin:0 0 12px;font:900 24px/1.08 Onest,sans-serif}
.shop-info-modal p{font-size:14px;line-height:1.5;color:#e5dbff;font-weight:600;text-wrap:pretty}
.shop-info-modal p+p{margin-top:12px}
.shop-info-modal button{flex:none;width:100%;margin-top:16px;padding:12px;border-radius:14px;font-weight:900}
.shop-info-modal .sh-attempt-facts{display:grid;grid-template-columns:1fr 1.2fr 1fr;align-items:center;margin-bottom:12px;padding:9px 0;border-radius:14px;background:#fff1;border:1px solid #fff2}
.sh-attempt-facts span{display:grid;gap:4px;justify-items:center;min-width:0;font:700 12px/1.2 Onest,sans-serif;color:#e5dbff}
.sh-attempt-facts span+span{border-left:1px solid #fff2}
.sh-attempt-facts b{display:flex;align-items:center;gap:5px;font:900 17px/1.15 Onest,sans-serif;color:#ffda76}
.sh-attempt-facts i{font-size:.82em}
.sh-attempt-facts span:last-child b{color:var(--accent)}
.shop-info-modal .sh-attempt-note{margin-top:-2px;margin-bottom:9px;color:#ffbfac;font-weight:800}
.shop-info-modal.attempt-info p+p{color:#ffd4ab}
#shWin .sh-it[data-it=a1] .sh-buy.sure{color:#06391c;gap:4px}
#shWin .sh-it[data-it=a1] .sh-buy.sure .sh-cg{background:none;color:inherit}
@media(max-height:650px){
 .shop-info-modal.attempt-info[open]{--section-emblem:72px}
 .shop-info-modal.attempt-info p,.shop-info-modal .sh-attempt-note{font-size:13px;line-height:1.4}
}
#shWin #shGrid.help .attempt-deal{grid-column:1/-1}
#shScroll{position:relative;display:flex;flex-direction:column;gap:12px;padding:18px 16px 12px}
#shWin .sh-summary{display:grid;align-content:center;min-height:36px;gap:5px;text-wrap-style:auto}
#shWin .sh-nm{font:850 13px/1.2 Onest,sans-serif}
#shWin .sh-ds{font:550 11.5px/1.25 Onest,sans-serif;color:rgba(221,214,254,.8)}
#shWin #shGrid .sh-ds b{color:color-mix(in srgb,var(--c) 78%,white);font-weight:800}
#shWin #shGrid .sh-buy{min-height:37px;padding:4px 2px;line-height:1.15;display:flex;align-items:center;justify-content:center}
#shWin #shGrid .sh-buy .sh-cg{font-size:1em;line-height:1}
#shWin #shGrid .sh-buy .sh-price{font:inherit;font-weight:900!important;line-height:1;display:block;transform:translateY(.045em)}
#shWin #shGrid .sh-buy:has(.sh-price){font-size:14px}
#shWin #shGrid .sh-buy.sure .sh-confirm{font:inherit!important}
#shWin #shGrid .sh-buy.sure :is(.sh-price,.sh-confirm){text-box:trim-both cap alphabetic;line-height:1;transform:none}
#shWin #shGrid .sh-buy.sure .sh-cg{translate:0 .4px}
@supports (-webkit-nbsp-mode:space){
    #shWin #shGrid .sh-buy.sure .sh-cg{translate:none}
}
#shScroll>*{flex-shrink:0}
#shWin .sh-earn.gone{display:none}
#shWin .sh-earn b{color:#ff9f31;font-weight:850}
#shWin .sh-earn .sh-ex{position:absolute;top:-8px;right:-8px;width:22px;height:22px;padding:0;display:flex;align-items:center;justify-content:center;border-radius:50%;background:#182448;border:1px solid #38bdf87a;color:#99e1ff;font-size:10px;cursor:pointer}
#shWin .sh-earn .sh-go i{margin-left:5px}
#shWin .sh-it{position:relative;display:flex;flex-direction:column;align-items:center;gap:7px;padding:12px 6px 9px;border-radius:16px;text-align:center;
 background:linear-gradient(180deg,color-mix(in srgb,var(--c) 14%,transparent),rgba(20,3,38,.65) 70%);border:1px solid color-mix(in srgb,var(--c) 45%,transparent)}
#shWin .sh-ic{
    position:relative;width:42px;height:42px;border-radius:50%;display:grid;place-items:center;
    font-size:19px;color:#fff;isolation:isolate;
}
#shWin .sh-ic::before{
    content:"";position:absolute;inset:0;z-index:-1;border-radius:inherit;
    background:radial-gradient(circle at 35% 30%,color-mix(in srgb,var(--c) 78%,#fff),color-mix(in srgb,var(--c) 82%,#000) 62%,color-mix(in srgb,var(--c) 55%,#000));
    box-shadow:0 0 10px color-mix(in srgb,var(--c) 47%,transparent);
}
#shWin .sh-ic>i{color:white;line-height:1}
#shWin .sh-buy{margin-top:auto;width:100%;display:flex;align-items:center;justify-content:center;gap:5px;padding:7px 4px;border-radius:11px;font-weight:900;font-size:12.5px;cursor:pointer;
 color:#4A2600;background:linear-gradient(180deg,#FFD66B,#FFB020);border:1px solid rgba(255,240,190,.8);box-shadow:0 0 10px rgba(255,197,61,.35);transition:filter .12s}
#shWin .sh-buy .sh-coin{width:16px;height:16px;font-size:7.5px}
#shWin .sh-buy:active{filter:brightness(.92)}
#shWin .sh-buy.sure{background:linear-gradient(180deg,#4ADE80,#16A34A);color:#fff;border-color:#BBF7D0;box-shadow:0 0 12px rgba(34,197,94,.55)}
#shWin .sh-buy.no{cursor:default;font-size:10.5px;color:rgba(255,255,255,.6);background:rgba(255,255,255,.07);border-color:rgba(255,255,255,.15);box-shadow:none}
#shWin .sh-buy.active-help{color:#a0f4ce;border-color:#50d49f5c;background:#12554761}
#shWin .sh-buy.no .sh-coin{filter:grayscale(1);opacity:.6}
#shWin .sh-buy.own{cursor:default;color:#BBF7D0;background:rgba(34,197,94,.15);border-color:rgba(34,197,94,.5);box-shadow:none;font-size:10.5px}
/* Цена и рамка стоят на месте во время подтверждения. */
@media(prefers-reduced-motion:no-preference){
 #shWin .sh-it.bought{animation:shBought .7s ease}
 #shWin .sh-coins.bump{animation:shPaid .5s ease}
}
@keyframes shBought{35%{box-shadow:0 0 16px color-mix(in srgb,var(--c) 55%,transparent)}}
@keyframes shPaid{40%{filter:brightness(1.4)}}
#shWin .sh-earn{flex:none;margin-inline:16px;position:relative;display:flex;align-items:center;gap:10px;padding:10px 10px 10px 12px;border-radius:14px;background:rgba(20,3,38,.6);border:1px solid rgba(56,189,248,.35)}
#shWin .sh-earn>i{color:#38BDF8;font-size:18px;flex:0 0 22px;text-align:center}
#shWin .sh-earn span{flex:1;min-width:0;font-weight:650;font-size:clamp(10.5px,3.2vw,12px);line-height:1.3;color:#DDD6FE}
#shWin .sh-earn .sh-go{flex:0 0 auto;display:flex;align-items:center;padding:9px 12px;border-radius:11px;font-weight:900;font-size:11px;letter-spacing:.04em;color:#fff;background:rgba(56,189,248,.24);border:1px solid rgba(56,189,248,.65);cursor:pointer;white-space:nowrap}
#shWin .sh-foot{flex:none;padding-inline:16px}
#shWin .sh-back{width:100%;display:flex;align-items:center;justify-content:center;gap:8px;padding:12px 10px;border-radius:16px;font-weight:900;font-size:12px;letter-spacing:.06em;color:#fff;cursor:pointer;background:rgba(45,14,82,.9);border:1px solid rgba(168,85,247,.5)}
#shWin .sh-back i{color:#FE7600}
/* Круг товара и «Куплено!» имеют общий центр. Надпись не участвует в раскладке. */
#shWin .sh-toast{
    position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);pointer-events:none;
    display:flex;align-items:center;justify-content:center;gap:4px;white-space:nowrap;z-index:1;
    width:86px;height:32px;--reach:27px;font:800 11px/14px Onest,sans-serif
}
#shWin .sh-toast:has(small){height:42px}
#shWin .sh-toast.applied{width:102px;--reach:34px}
#shWin .sh-toast::before{
    content:"";position:absolute;z-index:-1;box-sizing:border-box;width:100%;height:100%;
    border-radius:12px;background:#166534;border:1px solid #4ade80;box-shadow:0 0 16px #22c55e61
}
#shWin .sh-toast i{font-size:12px;translate:.5px 1px}
#shWin .sh-toast strong{font:inherit;translate:.5px -1px}
#shWin .sh-toast small{display:block;color:#ceffdf;font:600 10.5px/14px Onest,sans-serif}
#shWin .sh-ic:has(.sh-toast)::before,#shWin .sh-ic:has(.sh-toast)>i{opacity:0}
@media(prefers-reduced-motion:no-preference){
 #shWin .sh-ic:has(.sh-toast)::before{animation:shTint 1.9s linear both}
 #shWin .sh-ic:has(.sh-toast)>i{animation:shReturn 1.9s ease-in-out both}
 #shWin .sh-toast::before{animation:shShape 1.9s cubic-bezier(.36,.03,.24,1) both}
 #shWin .sh-toast i{animation:shTick 1.9s ease-in-out both}
 #shWin .sh-toast strong{animation:shText 1.9s ease both}
}
@keyframes shTint{0%,4%,96%,100%{opacity:1}8%,91%{opacity:0}}
@keyframes shReturn{0%,1%,98%,100%{opacity:1;transform:none}6%,92%{opacity:0;transform:scale(.72)}}
@keyframes shShape{
 0%,100%{width:42px;height:42px;opacity:0;border-radius:21px}
 6%,92%{width:42px;height:42px;opacity:1;border-radius:21px}
 18%,79%{width:100%;height:100%;opacity:1;border-radius:12px}
}
@keyframes shTick{
 0%,1%,98%,100%{opacity:0;transform:translateX(var(--reach)) scale(.65)}
 6%,92%{opacity:1;transform:translateX(var(--reach)) scale(1.25)}
 15%,83%{opacity:1;transform:none}
}
@keyframes shText{0%,12%,85%,100%{opacity:0}18%,79%{opacity:1}}
/* У попытки подтверждение остаётся в круге товара. */
#shWin [data-it=a1] .sh-toast{width:42px;height:42px}
#shWin [data-it=a1] .sh-toast::before{
    animation:none;border-radius:50%;background:radial-gradient(circle at 35% 20%,#126445,#073c30 85%);
    border:1.6px solid #4ade92;box-shadow:0 0 12px #22c55e51,inset 0 0 9px #26cc732f
}
#shWin [data-it=a1] .sh-toast strong{animation:none;position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
#shWin [data-it=a1] .sh-toast i{translate:0 .4px;color:#62ffa6;font-size:21px}
@media(prefers-reduced-motion:no-preference){
    #shWin [data-it=a1] .sh-ic:has(.sh-toast)::before{animation:shIconHide 1.9s ease-in-out both}
    #shWin [data-it=a1] .sh-ic:has(.sh-toast)>i{animation:shArrowHide 1.9s ease-in-out both}
    #shWin [data-it=a1] .sh-toast{animation:shRoundIn 1.9s ease-in-out both}
    #shWin [data-it=a1] .sh-toast i{animation:shTickIn 1.9s ease-in-out both}
}
@keyframes shIconHide{0%,100%{opacity:1;scale:1}10%,89%{opacity:0;scale:.76}}
@keyframes shArrowHide{0%,100%{opacity:1;scale:1}5%,95%{opacity:0;scale:.63}}
@keyframes shRoundIn{0%,100%{opacity:0;scale:.86}9%,91%{opacity:1;scale:1}}
@keyframes shTickIn{0%,5%,95%,100%{scale:.68;opacity:0}12%{scale:1.1;opacity:1}18%,88%{scale:1;opacity:1}}
/* Используется в профиле. */
@keyframes shToast{0%{opacity:0;transform:translate(-50%,calc(-50% + 5px))}15%{opacity:1;transform:translate(-50%,-50%)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,calc(-50% - 5px))}}
`;
        document.head.appendChild(st);
    } catch (e) {}
})();

const SHOP_GROUPS = [
    { name: 'Помощь', color: '#ff77ad', icon: 'fa-heart', keys: ['a1', 'life', 'hearts', 'wings', 'seeker', 'breath'] },
    { name: 'В запас', color: '#ffcf59', icon: 'fa-box-open', keys: ['shield', 'speed', 'slow', 'shazam'] },
    { name: 'Облик', color: '#c084fc', icon: 'fa-shirt', fitting: true, keys: [] }
];
let supplyClock;
let shRoot = null, shSure = null, shSureT = 0, shGroup = 0, syncShopFade;
const SHOP_INFO = {
    a1:'Купленная попытка не сгорит в полночь.',
    life:'Добавляет одно сердце, пока есть пустые. Между попытками добавляет сердце к стартовому запасу.',
    hearts:'Заполняет все шесть сердец и повышает максимум до шести на эту попытку.',
    wings:'На полёт и взмахи уходит на 20% меньше сил до конца попытки. Разовые штрафы за препятствия остаются прежними.',
    seeker:'Вдвое повышает шанс встретить кристалл. Действует до потери попытки в теме с неполной коллекцией или до последней находки.',
    breath:'Поставь полёт на паузу и вернись в меню. Купи здесь, чтобы сразу восстановить все сердца. Один раз за попытку. Если выиграл в рулетке, нажми «Из запаса» — монеты не спишутся.',
    shield:'Защищает от ударов. Истощение, штрафы кубика и паутина действуют как обычно.',
    speed:'На время ускоряет полёт. Препятствия по-прежнему опасны.',
    slow:'Ненадолго замедляет полёт, чтобы было проще пройти сложный участок.',
    shazam:'Позволяет пролетать сквозь препятствия, разрезает паутину и притягивает значки. До конца действия вернись в проём.'
};
function shopInfoButton(it) {
    return `<button type="button" class="sh-info" data-info="${it.key||it.id}" aria-label="Подробнее о товаре «${it.name}»"><i class="fa-solid fa-circle-info"></i></button>`;
}
function shopShortfall(missing){
    return 'Не хватает '+missing+' '+ruPlural(missing,['монеты','монет','монет']);
}
function showShopInfo(key) {
    const it=SHOP_ITEMS.find(item=>item.key===key);
    if (!it) return;
    if (shSure) {clearTimeout(shSureT);shSure=null;shopRefreshItems();}
    const d=document.createElement('dialog');
    d.className='shop-info-modal';
    d.setAttribute('aria-labelledby','shopInfoTitle');
    d.style.setProperty('--tone',it.col||it.colors?.[0]||'#cca6ff');
    const note=SHOP_INFO[key]+(it.inv?' В полёте нажми на значок сбоку, чтобы включить эффект.':'');
    d.innerHTML=`<div class="sh-info-body">${windowEmblem(it.icon)}<h2 id="shopInfoTitle"></h2><p></p></div><button class="btn-bubo" type="button"><span>ПОНЯТНО</span></button>`;
    d.querySelector('h2').textContent=shopText(it.name);
    const stock = shopStock();
    let extra = '', offer = '';
    extra = ` В лавке осталось ${shopLeft(key,stock)}. Новый завоз в 00:00.`;
    if (it.inv) extra = ' Новый завоз в 00:00.';
    if (beginnerShop() && key==='life') extra += ' До конца 3-го уровня первое сердце каждый день стоит 30 монет.';
    if (key==='a1' && !stock.attemptUsed) {
        const deal=attemptDiscount(stock);
        if(deal?.earned){
            offer='Разовая скидка до полуночи.';
        }else if(beginnerShop()&&shopLeft(key,stock)&&!pfTodayXp().wins){
            offer='Верные ответы могут открыть разовую скидку на попытку.';
        }
    }
    const description=d.querySelector('p');
    const price=shopPrice(it,stock),balance=coinsGet(),left=shopLeft(key,stock),missing=price-balance;
    const coin='<i class="fa-solid fa-coins" aria-hidden="true"></i>';
    const statusLine=text=>{
        const status=document.createElement('div');
        status.className='sh-attempt-note';
        status.textContent=formatItemDescription(text);
        description.before(status);
    };
    if(key==='a1'){
        d.classList.add('attempt-info');
        const reason=shopReserved(key)?'Попытка уже ждёт в рулетке':!left?'Сегодня всё раскупили':it.can()?'Достигнут лимит попыток':
            missing>0?shopShortfall(missing):'';
        extra=left?'':' Новый завоз в 00:00.';
        const free=FlightAttempts.free();
        const facts=document.createElement('div');
        facts.className='sh-attempt-facts';
        facts.innerHTML='<span>Цена<b aria-label="'+attemptCostText(price)+'">'+coin+price+'</b></span>'+
            '<span>На счету<b aria-label="'+attemptCostText(balance)+'">'+(balance<100000?coin:'')+pfFmt(balance)+'</b></span>'+
            '<span>Попытки<b>'+free+(reason?'':' → '+(free+1))+'</b></span>';
        description.before(facts);
        if(reason)statusLine(reason);
    }else{
        if(it.inv){
            const facts=document.createElement('div');
            facts.className='sh-attempt-facts';
            facts.innerHTML='<span>Цена<b aria-label="'+attemptCostText(price)+'">'+coin+price+'</b></span>'+
                '<span>В лавке<b>'+left+' из '+SHOP_LIMITS[key]+'</b></span>'+
                '<span>Твой запас<b>'+invCount(key)+' из '+INV_MAX+'</b></span>';
            description.before(facts);
        }
        if(missing>0&&left&&!shopReserved(key)&&!it.can?.())statusLine(shopShortfall(missing));
    }
    description.textContent=formatItemDescription(note+extra);
    if (offer) {
        const terms=document.createElement('p');
        terms.textContent=formatItemDescription(offer);
        description.after(terms);
    }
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
    shRoot.innerHTML = `<div id="shWin">
        <div id="shViewport"><div id="shScroll">
        ${coinBadge("shCoins")}
        <button type="button" class="sh-x" data-sh="close" aria-label="Закрыть"><i class="fa-solid fa-xmark"></i></button>
        <div class="sh-top">
            <div class="sh-emb"><div class="sh-glow"></div><div class="sh-ring"></div><div class="sh-core"><i class="fa-solid fa-store"></i></div>${tw}</div></div>
        <div class="sh-title"><div class="sh-heading"><b>ЛАВКА</b></div><span>Помощь в полёте и образы для совы</span></div>
        <div class="ru-nav"><div id="shTabs" class="sh-tabs ru-tabs" role="group" aria-label="Разделы лавки">${SHOP_GROUPS.map((group,i) => `<button type="button" class="ru-tab" style="--c:${group.color}" data-group="${i}" aria-controls="shGrid"><i class="fa-solid ${group.icon}"></i>${group.name}</button>`).join('')}</div></div>
        <div class="sh-grid" id="shGrid"></div>
        </div></div>
        <div class="sh-earn" id="shEarn"><i class="fa-solid fa-circle-question"></i><span>Собирай <b>монеты</b> в&nbsp;небе и&nbsp;отвечай на&nbsp;вопросы, чтобы накопить на&nbsp;товары.</span><button type="button" class="sh-ex" data-sh="hideearn" aria-label="Скрыть"><i class="fa-solid fa-xmark"></i></button></div>
        <div class="sh-foot">
        <button type="button" class="sh-back" data-sh="close"><i class="fa-solid fa-house"></i>В ГЛАВНОЕ МЕНЮ</button></div>
    </div>`;
    host.appendChild(shRoot);
    shRoot.addEventListener('animationend',e=>{
        if(e.animationName==='shBought')e.target.classList.remove('bought');
    });
    const balance = shRoot.querySelector('#shCoins');
    balance.addEventListener('animationend', e => {
        if (e.animationName === 'shPaid') balance.classList.remove('bump');
    });
    const scroll=shRoot.querySelector('#shScroll');
    const viewport=scroll.parentElement;
    let lastTop=-1,lastBottom=-1;
    syncShopFade=()=>{
        const y=scroll.scrollTop;
        const top=Math.max(0,Math.min(10,y));
        const bottom=Math.max(0,Math.min(24,scroll.scrollHeight-scroll.clientHeight-y));
        if(top===lastTop&&bottom===lastBottom)return;
        if(top!==lastTop)viewport.style.setProperty('--shop-top',top+'px');
        if(bottom!==lastBottom)viewport.style.setProperty('--shop-fade',bottom+'px');
        viewport.toggleAttribute('data-fade',top+bottom>0);
        lastTop=top;lastBottom=bottom;
    };
    scroll.addEventListener('scroll',syncShopFade,{passive:true});
    const tabs=scroll.querySelector('.ru-nav'),grid=scroll.querySelector('#shGrid');
    const layout=new ResizeObserver(()=>{
        if(!shRoot.classList.contains('fitting'))fitTabScroll(scroll,tabs,grid);
        syncShopFade();syncPinnedTabs(scroll);
    });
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
            const changed=shGroup!==Number(tab.dataset.group);
            shGroup = Number(tab.dataset.group);
            resetFitting();
            shopRender();
            if(changed) shopScrollHome();
            return;
        }
        const short=e.target.closest('[data-shortfall]');
        if(short){showShopInfo(short.dataset.shortfall);return}
        const choice = e.target.closest('[data-fit]');
        if (choice && SHOP_GROUPS[shGroup].fitting) { fitAction(choice.dataset.fit); return; }
        const b = e.target.closest('[data-sh]'); if (!b) return;
        const a = b.dataset.sh;
        if (a === 'close') closeShop();
        else if (a === 'hideearn') { try { BuboStorage.setItem('bubo_shop_earn_hidden', '1'); } catch (er) {} const el = document.getElementById('shEarn'); if (el) el.classList.add('gone'); shopFit(); }
        else if (shSure === a && navigator.locks) {
            b.disabled = true;
            navigator.locks.request(SHOP_STOCK_KEY, () => {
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
    earn.classList.toggle('gone', hidden);
}
// Для обычного текста карточек, до вставки разметки.
function shopText(text) {
    return text.replace(/(^|\s)(в|во|к|ко|о|об|от|до|за|на|по|с|со|у|из|для|под|над|без|при|про|через) +/gi,'$1$2\u00a0');
}
function formatItemDescription(text) {
    return shopText(text)
        .replace(/(осталось|запасе) (\d+)/gi,'$1\u00a0$2')
        .replace(/([.!?] +\S+?) +/g,'$1\u00a0')
        .replace(/ +(\S+)$/,'\u00a0$1');
}
// За уже выигранный заряд, помощь или сердце нельзя повторно списать монеты.
function shopReserved(key) {
    const prize=route.draw?.key;
    if(!prize)return false;
    if(['life','hearts','breath'].includes(prize)&&['life','hearts','breath'].includes(key))return true;
    return key===prize;
}
function shopRender() {
    const g = document.getElementById('shGrid'); if (!g) return;
    const c = coinsGet();
    shopEarnVisibility();
    document.getElementById('shCoinsN').textContent = String(c);
    // Сбрасываем отступ предыдущего раздела до измерения нового. Иначе в WebKit
    // короткий список меняет высоту окна ещё раз внутри ResizeObserver.
    if (!shRoot.querySelector('#shTabs [data-group="' + shGroup + '"][aria-pressed="true"]')) g.style.removeProperty('--tab-end');
    shRoot.querySelectorAll('[data-group]').forEach((tab, i) => tab.setAttribute('aria-pressed', String(i === shGroup)));
    syncSectionTabs(shRoot.querySelector('.sh-tabs'),true);
    g.classList.toggle('help', shGroup === 0);
    g.classList.toggle('stock', shGroup === 1);
    const group = SHOP_GROUPS[shGroup];
    shRoot.classList.toggle('fitting', !!group.fitting);
    clearTimeout(supplyClock);
    const subtitle = shRoot.querySelector('.sh-title span');
    subtitle.classList.toggle('sh-arrival',!group.fitting);
    if (group.fitting) {
        subtitle.textContent='Помощь в полёте и образы для совы';
        renderFitting(g);
        return;
    }
    subtitle.innerHTML='<i class="fa-solid fa-hourglass-half" aria-hidden="true"></i><strong class="sh-caption">Новый завоз через</strong> <time role="timer"><em></em>:<em></em>:<em></em></time>';
    const digits=subtitle.querySelectorAll('em');
    const stock = shopStock();
    const tick = () => {
        if (stock.day !== todayKey()) {
            shSure = null;
            if (!checkDailyReset()) shopRender();
            return;
        }
        const left = Math.ceil((new Date().setHours(24,0,0,0)-Date.now())/1000);
        [Math.floor(left/3600),Math.floor(left/60)%60,left%60].forEach((value,i)=>{
            const text=String(value).padStart(2,'0');
            if(digits[i].textContent!==text) digits[i].textContent=text;
        });
        supplyClock = setTimeout(tick,1000);
    };
    tick();
    shopUpdateItems(g, group, stock, c, false);
}

// При подтверждении и покупке сохраняем вкладки, часы и неизменившиеся карточки.
// Доступность соседних товаров тоже зависит от остатка монет и купленной помощи.
const shopMarkup = new WeakMap();
function shopRefreshItems() {
    const g = document.getElementById('shGrid');
    if (!g || shRoot.classList.contains('hidden') || SHOP_GROUPS[shGroup].fitting) return;
    const c = coinsGet();
    const balance = document.getElementById('shCoinsN');
    if (balance.textContent !== String(c)) balance.textContent = String(c);
    shopUpdateItems(g, SHOP_GROUPS[shGroup], shopStock(), c, true);
}
function shopUpdateItems(g, group, stock, c, partial) {
    const pend = shopPend();
    const cards = group.keys.map(key => {
        const it = SHOP_ITEMS.find(item => item.key === key);
        const price = shopPrice(it,stock);
        const left = shopLeft(key,stock);
        const why = shopReserved(key) ? 'В рулетке' : price && !left ? 'Раскуплено' : it.can ? it.can() : (it.pend && pend[it.key] ? 'own' : '');
        const sale = key==='life' && price<it.price;
        const badge = sale ? `<strong class="sh-sale">−${Math.round(100*(1-price/it.price))}%</strong><s>${it.price}</s>` : '';
        const cost = `<i class="fa-solid fa-coins sh-cg"></i><span class="sh-price">${price}</span>${badge}`;
        const shortfall=label=>`<button type="button" class="sh-buy no" data-shortfall="${key}" aria-label="${it.name}. Узнать, сколько монет не хватает">${label}</button>`;
        let btn;
        if (why === 'own') btn = `<div class="sh-buy own"><i class="fa-solid fa-check"></i>Ждёт полёта</div>`;
        else if (why) btn = `<div class="sh-buy no${it.help && why==='Активно'?' active-help':''}">${why}</div>`;
        else if (c < price) btn = shortfall(cost);
        else if (shSure === it.key) btn = `<button type="button" class="sh-buy sure" data-sh="${it.key}"><span class="sh-confirm">КУПИТЬ?</span>${key==='a1'?cost:''}</button>`;
        else btn = `<button type="button" class="sh-buy" data-sh="${it.key}">${cost}</button>`;
        if (key==='breath' && !price && !why)
            btn='<button class="sh-buy" data-sh="breath">'+(shSure===key?'ПРИМЕНИТЬ?':'ИЗ ЗАПАСА')+'</button>';
        if (key==='a1' && price < it.price && !why) {
            const action = c < price ? shortfall(`Не хватает ${price - c} мон.`)
                : `<button type="button" class="sh-buy${shSure === key ? ' sure' : ''}" data-sh="a1"><span>${shSure === key ? 'ПОДТВЕРДИТЬ ПОКУПКУ?' : 'КУПИТЬ ПОПЫТКУ'}</span></button>`;
            return {html:attemptDeal(price, action)};
        }
        const desc = key === 'life' && lives <= 0 ? 'К началу новой попытки' : it.desc;
        const supply = left ? shopRemaining(key,left) : 'Завоз в полночь';
        const ds = (it.inv ? '' : `<span>${shopText(desc)}</span>`) + `<b>${supply}</b>`;
        const html=`<div class="sh-it" data-it="${it.key}" data-price="${price}" style="--c:${it.col}">${shopInfoButton(it)}<div class="sh-ic"><i class="fa-solid ${it.icon}"></i></div><div class="sh-summary"><div class="sh-nm">${shopText(it.name)}</div><div class="sh-ds">${ds}</div></div>${btn}</div>`;
        return {html,price,btn,ds,key};
    });
    if (!partial || g.children.length !== cards.length) {
        g.innerHTML = cards.map(card=>card.html).join('');
        cards.forEach((card, i) => shopMarkup.set(g.children[i], card));
        return;
    }
    cards.forEach((card,i)=>{
        const node=g.children[i],prev=shopMarkup.get(node);
        if(prev?.html===card.html)return;
        // При подтверждении и изменении доступности сохраняем плитку, её иконку и эффекты.
        // Скидка на попытку имеет другую структуру и заменяется целиком.
        if(card.key&&prev?.key===card.key&&!node.querySelector('.sh-toast')){
            if(prev.price!==card.price)node.dataset.price=card.price;
            if(prev.ds!==card.ds)node.querySelector('.sh-ds').innerHTML=card.ds;
            if(prev.btn!==card.btn)node.querySelector('.sh-buy').outerHTML=card.btn;
        }else node.outerHTML=card.html;
        shopMarkup.set(g.children[i],card);
    });
}
// первое нажатие — «Купить?», второе (в течение 3 с) — покупка
function shopTap(key, button) {
    const it = SHOP_ITEMS.find(x => x.key === key); if (!it) return;
    try { AudioFX.resume(); } catch (e) {}
    const stock = shopStock();
    {
        const shown = Number(button?.closest('[data-price]')?.dataset.price);
        if (checkDailyReset() || shopReserved(key) || shown !== shopPrice(it,stock) || (shown && !shopLeft(key,stock))) {
            shSure = null;
            shopRender();
            return;
        }
    }
    if (shSure !== key) { shSure = key; clearTimeout(shSureT); shSureT = setTimeout(() => { shSure = null; shopRefreshItems(); }, 3000); shopRefreshItems(); try { Haptics.flap(); } catch (e) {} return; }
    shSure = null; clearTimeout(shSureT);
    const price = shopPrice(it,stock);
    const c = coinsGet(); if (c < price) { shopRender(); return; }
    if (it.can && it.can()) { shopRender(); return; }
    const before = {attempts,paidAttempts,zeroDay,failedTopic,lives,maxLives,sixHeartRun,stamina,help:{...runHelp}};
    try {
        BuboStorage.transaction(()=>{
            if (price) {
                stock.sold[key] = (stock.sold[key] || 0)+1;
                if (key==='life') stock.heartUsed = true;
                if (key==='a1' && price<it.price) stock.attemptUsed = true;
                BuboStorage.setItem(SHOP_STOCK_KEY,JSON.stringify(stock));
                BuboStorage.setItem(COINS_KEY,String(c-price));
            }
            if (it.inv) {
                const inv=invGet();
                inv[key]=invCount(key)+1;
                BuboStorage.setItem(INV_KEY,JSON.stringify(inv));
            } else {
                it.buy();
                if (!StorageManager.saveLocal()) throw new Error('Покупка не сохранена');
            }
        });
    } catch (error) {
        ({attempts,paidAttempts,zeroDay,failedTopic,lives,maxLives,sixHeartRun,stamina,help:runHelp}=before);
        shopRender();
        return;
    }
    if (it.inv) invRender();
    shopSyncBtn();
    // Скрытое меню обновляется в closeShop. В лавке меняем только видимые счётчики.
    try { AudioFX.playAttemptBonus(); Haptics.powerup(); } catch (e) {}
    shopRefreshItems();
    const tile = document.querySelector(`#shGrid [data-it="${key}"]`); if (tile) tile.classList.add('bought');
    const cn = document.getElementById('shCoins');
    if (cn) {
        if (cn.classList.contains('bump')) {
            const pulse = cn.getAnimations().find(a => a.animationName === 'shPaid');
            if (pulse) pulse.currentTime = 0;
        } else cn.classList.add('bump');
    }
    // Подтверждение на месте иконки оставляет цену и остаток видимыми.
    const icon = tile?.querySelector('.sh-ic');
    if (icon) {
        const t = document.createElement('span');
        t.className = price ? 'sh-toast' : 'sh-toast applied';
        t.setAttribute('role', 'status');
        const count = it.inv ? invCount(key) : null;
        t.innerHTML = '<i class="fa-solid fa-check" aria-hidden="true"></i><strong>' +
            (price?'Куплено!':'Применено!') + (count===null?'':'<small>В запасе '+count+'</small>') + '</strong>';
        icon.appendChild(t);
        setTimeout(() => t.remove(), 1900);
    }
}
// В скрытом окне WebKit может проигнорировать сброс и открыть лавку в конце списка.
function shopScrollHome(){
    const scroll=shRoot.querySelector('#shScroll');
    scroll.scrollTop=0;
    // В коротком разделе scroll может не прийти, если WebKit уже сбросил позицию.
    syncShopFade();
    syncPinnedTabs(scroll);
}
function openShop(e, group = 0) {
    if (e) e.stopPropagation();
    try { AudioFX.resume(); } catch (er) {}
    shopBuild(); clearTimeout(shSureT); shGroup = group; shSure = null; resetFitting(); shopRender();
    shRoot.classList.remove('hidden');
    shopFit();
    shopScrollHome();
    try { AudioFX.setMode('shop', { fade: true }); } catch (er) {}
}
function closeShop(e) {
    clearTimeout(supplyClock);
    if (e) e.stopPropagation();
    resetFitting();
    if (shRoot) shRoot.classList.add('hidden');
    shSure = null; shopSyncBtn();
    try { if (AudioFX.mode === 'shop' || AudioFX._pendMode === 'shop') AudioFX.setMode('menu', { fade: true }); } catch (er) {}
    try { updateHUDAll(); } catch (er) {}
}
function shopSyncBtn() {
    const c = coinsGet(), mc = document.getElementById('menuCoinsN');
    if (mc && mc.textContent !== String(c)) mc.textContent = String(c);
    const b = document.getElementById('openShopBtn'); if (!b || typeof pfLoad !== 'function') return;
    const stock = shopStock();
    const guide = attemptGuide(stock);
    b.classList.toggle('attempt-guide',guide?.target===b.id);
    b.classList.toggle('has-c', SHOP_ITEMS.some(it => shopLeft(it.key,stock) && c >= shopPrice(it,stock)));
}
(function () {
    const b = document.getElementById('openShopBtn'); if (b) b.addEventListener('click', openShop);
    const g = document.getElementById('earnAttemptBtn');
    if (g) g.addEventListener('click', (e) => {
        e.stopPropagation();
        const action=g.dataset.action;
        returnToHome();
        if(action==='lesson') BuboTutorial.resumeSkipped();
        else if(action!=='home') openAttemptNext();
    });
    shopSyncBtn();
})();

// Пока открыто окно из главного меню (вопросы, лавка, рулетка, правила, настройки, админка…), само меню прячется —
// остаётся только фон, кнопки не светятся сквозь окно. Закрыли окно — меню плавно возвращается.
(function () {
    const st = document.createElement('style');
    st.textContent = '#startScreen > *{transition:opacity .25s ease}#startScreen.menu-under-pop > *{opacity:0!important;pointer-events:none!important}#startScreen.menu-under-pop *,#startScreen.menu-under-pop *::before,#startScreen.menu-under-pop *::after{animation-play-state:paused!important}';
    document.head.appendChild(st);
    const POPS = ['cityModal', 'accessModal', 'authModal', 'profModal', 'rouletteModal', 'shopModal', 'rulesModal', 'settingsModal', 'adminModal', 'admLogin', 'resetConfirmModal', 'winModal'];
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
    setInterval(() => { if (!document.hidden && !gameActive) sync(); }, 500);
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
    const openAdm = () => { const b = document.getElementById('openAdminBtn'); if (b) b.click(); };
    const ss = document.getElementById('startScreen');
    // Пока меню закрыто, изменения кошелька и покупки сами вызывают shopSyncBtn.
    setInterval(() => {
        if (!document.hidden && !ss?.classList.contains('hidden')) shopSyncBtn();
    }, 2000);
    // Считаем максимальное число одновременных касаний. Третий палец
    // при жесте диагностики не должен успеть открыть админку.
    let peak = 0, menuTouch = false;
    function clearGesture() { peak = 0; menuTouch = false; }
    window.addEventListener('touchstart', e => {
        if (e.touches.length === e.changedTouches.length) clearGesture();
        if (!peak) menuTouch = !!ss?.contains(e.target);
        peak = Math.max(peak, e.touches.length);
        if (peak >= 3 && e.cancelable) e.preventDefault();
    }, {capture:true, passive:false});
    window.addEventListener('touchend', e => {
        if (peak >= 3 && e.cancelable) e.preventDefault();
        if (e.touches.length) return;
        const fingers = peak, admin = menuTouch && !ss?.classList.contains('hidden');
        clearGesture();
        if (fingers === 4 && typeof toggleFlightMeter === 'function') toggleFlightMeter();
        else if (fingers === 3 && admin) openAdm();
    }, {capture:true, passive:false});
    window.addEventListener('touchcancel', clearGesture, true);
    document.addEventListener('visibilitychange', clearGesture);
    window.addEventListener('keydown', (e) => { if (e.ctrlKey && e.shiftKey && (e.code === 'KeyA')) { e.preventDefault(); openAdm(); } });
})();
window.addEventListener('resize', () => { try { if (shRoot && !shRoot.classList.contains('hidden')) shopFit(); } catch (e) {} });
