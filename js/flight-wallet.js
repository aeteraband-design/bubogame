// Деньги уже записаны в профиль. До прилёта скрываем только сумму самих
// подобранных монет. Награды за задания и изменения от кубика видны сразу.
window.FlightWallet=(()=>{
    const panel=document.getElementById('flightTopic');
    const wallet=document.getElementById('walletTotal');
    const box=document.querySelector('#skyPanel .sky-earned');
    const icon=box.querySelector('i'), number=document.getElementById('skyCoins');
    const pending=new Map(), effects=new Set(), nodes=new Set();
    let shown, scheduled=false, paused=false, shift=null;
    const normal=()=>!tutorialSession&&!panel.classList.contains('sky-flight');
    const sky=()=>gameActive&&!tutorialSession&&collected?.quiz?.sky;
    const visible=k=>k&&(k.phase==='fly'||k.phase==='unlock')&&!normal()&&
        !document.hidden&&!goalMotion.matches&&!window.__quiet019;
    const grouped=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'\u202f');
    const compact=new Intl.NumberFormat('ru-RU',{notation:'compact',maximumFractionDigits:1});
    const label=n=>n<1e9?grouped(n):n>=1e15?'>999\u202fтрлн':compact.format(n);
    const extra=n=>Math.min(43,Math.max(0,String(n).length-4)*9.5);

    function paint(n){
        if(shown===n)return;
        shown=n;
        panel.style.setProperty('--cash-extra',extra(n)+'px');
        wallet.textContent=label(n);
        wallet.title=n>=1e9?grouped(n):'';
    }
    function skyTotal(includeFlying=false){
        let n=collected?.quiz?.sky?.pickedCoins||0;
        for(const entry of pending.values()){
            if(!includeFlying||!entry.flying)n-=entry.amount;
        }
        return Math.max(0,n);
    }
    function stop(){
        for(const animation of effects)animation.cancel();
        for(const node of nodes)node.remove();
        effects.clear();nodes.clear();pending.clear();shift=null;paused=false;
    }
    // Сумма уже в кошельке. При спуске только показываем её у новой панели.
    let transfer=null;
    function clearDeposit(){
        if(!transfer)return;
        transfer.motion.cancel();transfer.glow.cancel();transfer.el.remove();transfer=null;
    }
    function deposited(amount){
        clearDeposit();
        if(!(amount>0)||window.__quiet019||!gameActive||document.hidden)return;
        const el=document.createElement('span');
        el.className='wallet-deposit';el.setAttribute('aria-hidden','true');
        el.textContent='+'+grouped(amount);
        const badge=document.createElement('span');
        badge.className='fa-solid fa-coins';
        el.prepend(badge);
        const area=document.getElementById('normalCoins');
        area.append(el);
        const still=goalMotion.matches;
        const motion=el.animate(still?[{opacity:1},{opacity:1,offset:.87},{opacity:0}]:[
            {opacity:0,transform:'translateY(17px) scale(.92)'},
            {opacity:1,transform:'translateY(-3px)',offset:.2},
            {opacity:1,transform:'translateY(-9px)',offset:.7},
            {opacity:0,transform:'translateY(-20px)'}
        ],{duration:1380,fill:'both',easing:'ease-out'});
        const glow=area.animate([{filter:'none'},
            {filter:'brightness(1.34) drop-shadow(0 0 4px #ffbd51)',transform:still?'none':'scale(1.08)',offset:.3},
            {filter:'none'}],{duration:420});
        transfer={motion,glow,el};
        AudioFX.playCoin(true);
        motion.onfinish=()=>{el.remove();if(transfer?.motion===motion)transfer=null};
    }
    function sync(){
        const active=normal(),k=sky();
        panel.classList.toggle('normal-mode',active);
        if(active&&typeof coinsGet==='function')paint(coinsGet());
        if(!pending.size&&!effects.size)return;
        if(!visible(k)){stop();return}
        // На подлёте к карточке подбор уже оплачен, но сжатие предметов
        // заморожено. Заканчиваем анимацию, пока плашка ещё на месте.
        if(k.phase==='unlock'){
            for(const [item,entry] of pending){
                if(!entry.flying)launch(item,item.x,item.y);
            }
        }
    }
    // coinsSet срабатывает внутри транзакции. Подбор и сопутствующие
    // начисления завершаются в одном такте до пересчёта видимой суммы.
    function changed(){
        if(scheduled)return;
        scheduled=true;
        queueMicrotask(()=>{scheduled=false;sync()});
    }
    function clear(){
        clearDeposit();
        if(!effects.size&&!pending.size)return;
        stop();
        const k=sky();
        if(k&&k.phase==='fly')SkyFlight.hud(k);
    }
    function hold(on){
        if(transfer){
            for(const a of [transfer.motion,transfer.glow]){
                if(on&&a.playState==='running')a.pause();
                if(!on&&a.playState==='paused')a.play();
            }
        }
        if(paused===on||!effects.size)return;
        paused=on;
        for(const animation of effects){
            if(on&&animation.playState==='running')animation.pause();
            if(!on&&animation.playState==='paused')animation.play();
        }
    }
    function animate(el,frames,options,finish){
        const animation=el.animate(frames,options);
        effects.add(animation);
        animation.onfinish=()=>{
            if(!effects.delete(animation))return;
            animation.cancel();
            finish?.();
        };
        return animation;
    }
    function make(tag,cls,parent,x,y){
        const el=document.createElement(tag);
        el.className=cls;
        el.setAttribute('aria-hidden','true');
        if(x!=null){el.style.left=x+'px';el.style.top=y+'px'}
        nodes.add(el);parent.append(el);
        return el;
    }
    function remove(el){nodes.delete(el);el.remove()}
    function pulse(el,scale,color){
        animate(el,[{transform:'scale(1)',filter:'none'},
            {transform:'scale('+scale+')',filter:'drop-shadow(0 0 4px '+color+')',offset:.27},
            {transform:'scale(1)',filter:'none'}],{duration:360,easing:'ease-out'});
    }
    function light(){
        const glow=make('span','wallet-glow',number.parentElement);
        animate(glow,[{opacity:0,transform:'scale(.42)'},{opacity:1,transform:'scale(1.05)',offset:.22},
            {opacity:0,transform:'scale(1.13)'}],{duration:480},()=>remove(glow));
        pulse(icon,1.19,'#ffb937aa');
        pulse(number,1.04,'#ffcd7199');
    }
    function clearShift(){
        if(!shift)return;
        effects.delete(shift);shift.cancel();shift=null;
    }
    // К моменту приземления иконка сдвинется при переходе через десяток
    // или сотню. Примеряем итог без входной анимации плашки.
    function target(n,duration){
        const old=getComputedStyle(number).width;
        clearShift();
        const sample=box.cloneNode(true);
        sample.querySelectorAll('.wallet-glow').forEach(el=>el.remove());
        sample.classList.add('wallet-measure');
        sample.setAttribute('aria-hidden','true');
        const next=sample.querySelector('b');
        next.removeAttribute('id');
        next.textContent=n.toLocaleString('ru-RU');
        box.after(sample);
        const size=getComputedStyle(next).width;
        const rect=sample.querySelector('i').getBoundingClientRect();
        sample.remove();
        if(old!==size){
            shift=number.animate([{width:old},{width:size}],
                {duration:duration*.42,delay:duration*.35,easing:'ease-in-out',fill:'both'});
            effects.add(shift);
        }
        return rect;
    }
    function collect(item,amount){
        const k=sky();
        if(!item.sky||!k)return false;
        SkyPanel.pickup(k,amount,item.x,item.y);
        if(visible(k)&&icon.animate&&icon.getClientRects().length){
            pending.set(item,{amount,flying:false});
        }
        return true;
    }
    function launch(item,x,y){
        const entry=pending.get(item);
        if(!entry||entry.flying)return;
        const k=sky();
        if(!visible(k)||!icon.getClientRects().length){stop();return}
        entry.flying=true;
        const duration=k.phase==='unlock'?Math.max(100,Math.min(460,((k.arcTime??.46)-k.t)*1000-45)):460;
        entry.motion=flyCoin(x,y,skyTotal(true),duration,()=>{
            pending.delete(item);
            if(!Array.from(pending.values()).some(p=>p.flying))clearShift();
            if(!visible(k)||sky()!==k){stop();return false}
            SkyFlight.hud(k);
            return true;
        });
    }
    function flyCoin(x,y,total,duration,credit){
        const z=viewScale*WORLD_K,cx=x*z,cy=y*z;
        const host=container.getBoundingClientRect(),to=target(total,duration);
        const dx=to.left+to.width/2-host.left-cx,dy=to.top+to.height/2-host.top-cy;
        const path=(t,scale)=>'translate('+((dx+110)*t-110*t*t)+'px,'+((dy-200)*t+200*t*t)+'px) scale('+scale+')';
        const frames=Array.from({length:36},(_,i)=>{
            const u=i/35,t=u*u*(3-2*u);
            return {transform:path(t,.95+.14*Math.sin(Math.PI*t)-.26*t),opacity:Math.min(1,.75+u*6)};
        });
        const coin=make('i','wallet-flight fa-solid fa-coins',container,cx-13,cy-13);
        for(let j=0;j<7;j++){
            const dot=make('div','wallet-trail',container,cx-2,cy-2);
            animate(dot,frames.map((f,i)=>({...f,opacity:Math.sin(Math.PI*i/35)*(.85-.105*j)})),
                {duration,delay:13*j,fill:'both'},()=>remove(dot));
        }
        return animate(coin,frames,{duration,fill:'both'},()=>{
            if(!credit())return;
            animate(coin,[{transform:path(1,.69),opacity:1},{transform:path(1,.24),opacity:0}],
                {duration:130,fill:'forwards'},()=>remove(coin));
            light();
        });
    }
    document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});
    window.addEventListener('pagehide',clear);
    goalMotion.addEventListener('change',clear);
    function remaining(){
        let ms=0;
        for(const {motion} of pending.values()){
            if(motion)ms=Math.max(ms,motion.effect.getTiming().duration-(motion.currentTime||0));
        }
        return ms/1000;
    }
    return {sync,changed,collect,launch,flyCoin,hold,clear,skyTotal,deposited,remaining};
})();
