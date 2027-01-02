// Деньги уже записаны в профиль. До прилёта скрываем только сумму самих
// подобранных монет. Награды за задания и изменения от кубика видны сразу.
window.FlightWallet=(()=>{
    const panel=document.getElementById('flightTopic');
    const wallet=document.getElementById('walletTotal');
    const box=document.querySelector('#skyPanel .sky-earned');
    const icon=box.querySelector('i'), number=document.getElementById('skyCoins');
    const flights=new Set(), pending=new Map(), effects=new Set(), nodes=new Set();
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
        flights.clear();effects.clear();nodes.clear();pending.clear();shift=null;paused=false;
    }
    // Сумма уже в кошельке. При спуске только показываем её у новой панели.
    let transfer=null;
    function clearDeposit(){
        if(!transfer)return;
        const current=transfer;
        transfer=null;
        for(const a of current.animations)a.cancel();
        for(const el of current.nodes)el.remove();
        if(normal())paint(coinsGet());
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
        const anchor=area.querySelector('i');
        const waves=still?0:Math.min(amount,3);
        const state=transfer={animations:[],nodes:[el],remaining:waves?amount:0};
        const arrive=wave=>{
            if(transfer!==state)return;
            const last=wave===waves;
            const left=last?0:amount-Math.round(amount*wave/waves);
            if(!still&&left>=state.remaining)return;
            state.remaining=left;
            paint(Math.max(0,coinsGet()-left));
            const glow=wallet.animate([{filter:'none'},
                {filter:'brightness(1.34) drop-shadow(0 0 4px #ffbd51)',transform:still?'none':last?'scale(1.08)':'scale(1.045)',offset:.3},
                {filter:'none'}],{duration:last?420:170});
            state.animations.push(glow);
            if(!still){
                const ring=document.createElement('span');
                ring.className='deposit-impact';
                anchor.append(ring);state.nodes.push(ring);
                const flash=ring.animate([
                    {opacity:0,transform:'scale(.55)'},
                    {opacity:1,transform:'scale(1)',offset:.18},
                    {opacity:0,transform:'scale('+(last?2:1.55)+')'}
                ],{duration:last?370:215,fill:'both',easing:'ease-out'});
                state.animations.push(flash);
                flash.onfinish=()=>ring.remove();
            }
            AudioFX.playCoin(last,last?1:.42);
        };
        // Координаты отсчитываются от значка кошелька. При повороте экрана
        // цель переезжает вместе с монетами, без нового измерения на каждый кадр.
        const first=1000, spacing=200, duration=880;
        if(still)arrive(0);
        else {
            paint(Math.max(0,coinsGet()-amount));
            const pos=anchor.getBoundingClientRect();
            const zoom=pos.height/anchor.offsetHeight||1;
            const height=(pos.top+pos.height/2+24)/zoom;
            const power=document.getElementById('staminaBadge').getBoundingClientRect();
            const pause=document.getElementById('homeBtn').getBoundingClientRect();
            const [left,right]=power.left<pause.left?[power,pause]:[pause,power];
            const gap=right.left-left.right;
            const entry=(left.right+right.left)/2;
            const spread=Math.max(0,Math.min(9,gap/2-12));
            const width=Math.min(innerWidth,520);
            const straight=Math.min(.32,(Math.max(power.bottom,pause.bottom)+38)/(height*zoom));
            for(let w=1;w<=waves;w++){
                const count=Math.min(w===2?3:2,Math.round(amount*w/waves)-Math.round(amount*(w-1)/waves));
                for(let j=0;j<count;j++){
                    const coin=document.createElement('span');
                    coin.className='deposit-coin';
                    anchor.append(coin);state.nodes.push(coin);
                    const lane=j-(count-1)/2;
                    const start=(entry+spread*lane-pos.left-pos.width/2)/zoom;
                    const sweep=width*(.145+.028*(w-2)-lane*.047)/zoom;
                    const path=[];
                    for(let i=0;i<=44;i++){
                        const t=i/44, u=1-t, arc=Math.sin(t*Math.PI);
                        // Единая дуга. У самой стопки монета замедляется и ложится плашмя.
                        const p=Math.max(0,Math.min(1,(t-straight)/(.82-straight)));
                        const dx=start*(1-p*p*(3-2*p))-sweep*Math.sin(Math.PI*p)**2;
                        const dy=-height*u*u*(1+1.32*t+.8*t*t);
                        const scale=.9+.18*arc-.18*t*t*t;
                        const spin=.24+.76*Math.abs(Math.cos(u*Math.PI*(2.2+lane*.25+w*.1)));
                        path.push({opacity:Math.min(1,t*18),
                            transform:'translate('+dx+'px,'+dy+'px) rotate('+(-22+arc*46+lane*24*u+22*t)+'deg) scale('+scale*spin+','+scale*(1-.53*t**12)+')'});
                    }
                    const delay=first-duration+(w-1)*spacing-(count-1-j)*60;
                    const a=coin.animate(path,{duration,delay,fill:'both'});
                    state.animations.push(a);
                    a.onfinish=()=>{coin.remove();if(j===count-1)arrive(w)};
                }
            }
        }
        const motion=el.animate(still?[{opacity:1},{opacity:1,offset:.87},{opacity:0}]:[
            {opacity:0,transform:'translateY(17px) scale(.92)'},
            {opacity:1,transform:'translateY(-3px)',offset:.2},
            {opacity:1,transform:'translateY(-9px)',offset:.7},
            {opacity:0,transform:'translateY(-20px)'}
        ],{delay:waves?first+(waves-1)*spacing:0,duration:1380,fill:'both',easing:'ease-out'});
        state.animations.push(motion);
        motion.onfinish=()=>{if(transfer===state)clearDeposit()};
    }
    function sync(){
        const active=normal(),k=sky();
        panel.classList.toggle('normal-mode',active);
        if(active&&typeof coinsGet==='function'){
            const incoming=transfer?.remaining??(k?.phase==='down'&&k.leg!==3?k.pickedCoins||0:0);
            paint(Math.max(0,coinsGet()-incoming));
        }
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
            for(const a of transfer.animations){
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
        const old=duration?getComputedStyle(number).width:null;
        if(duration)clearShift();
        const sample=box.cloneNode(true);
        sample.querySelectorAll('.wallet-glow').forEach(el=>el.remove());
        sample.classList.add('wallet-measure');
        sample.setAttribute('aria-hidden','true');
        const next=sample.querySelector('b');
        next.removeAttribute('id');
        next.textContent=n.toLocaleString('ru-RU');
        box.after(sample);
        const size=duration?getComputedStyle(next).width:null;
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
    function retarget(){
        if(!flights.size||!icon.getClientRects().length)return;
        const host=container.getBoundingClientRect();
        for(const update of flights)update(host);
    }
    function flyCoin(x,y,total,duration,credit){
        const z=viewScale*WORLD_K,cx=x*z,cy=y*z;
        const host=container.getBoundingClientRect(),to=target(total,duration);
        let dx=to.left+to.width/2-host.left-cx,dy=to.top+to.height/2-host.top-cy;
        const transform=(x,y,s)=>'translate('+x+'px,'+y+'px) scale('+s+')';
        const smooth=u=>u*u*(3-2*u);
        const points=Array.from({length:36},(_,i)=>{
            const u=i/35,t=smooth(u);
            return {x:(dx+110)*t-110*t*t,y:(dy-200)*t+200*t*t,u};
        });
        const frames=j=>points.map(({x,y,u})=>{
            const t=smooth(u);
            return {transform:transform(x,y,.95+.14*Math.sin(Math.PI*t)-.26*t),
                opacity:j==null?Math.min(1,.75+u*6):Math.sin(Math.PI*u)*(.85-.105*j)};
        });
        const coin=make('i','wallet-flight fa-solid fa-coins',container,cx-13,cy-13);
        const trail=[];
        for(let j=0;j<7;j++){
            const dot=make('div','wallet-trail',container,cx-2,cy-2);
            trail.push(animate(dot,frames(j),{duration,delay:13*j,fill:'both'},()=>remove(dot)));
        }
        const motion=animate(coin,frames(),{duration,fill:'both'},()=>{
            flights.delete(update);
            if(!credit()){remove(coin);return}
            animate(coin,[{transform:transform(dx,dy,.69),opacity:1},{transform:transform(dx,dy,.24),opacity:0}],
                {duration:130,fill:'forwards'},()=>remove(coin));
            light();
        });
        // Сохраняем текущий отрезок дуги и все предыдущие точки для следа.
        // Время и пауза остаются у исходной анимации, начисление не перезапускается.
        function update(bounds){
            const now=motion.currentTime||0;
            if(now>=duration)return;
            const r=target(total,0);
            const x=r.left+r.width/2-bounds.left-cx,y=r.top+r.height/2-bounds.top-cy;
            const distance=Math.hypot(x-dx,y-dy);
            if(distance<.1)return;
            const step=duration/(points.length-1);
            const segment=Math.ceil(now/step);
            // При позднем изменении высоты оставляем время на мягкий доворот,
            // кроме перехода к вопросу с уже назначенным временем открытия.
            const extra=Math.min(140,distance*.9)-(duration-now);
            if(extra>0&&sky()?.phase!=='unlock'){
                const count=Math.ceil(extra/step);
                for(let i=0;i<count;i++)points.push({...points.at(-1)});
                duration=step*(points.length-1);
                for(const a of [motion,...trail])a.effect.updateTiming({duration});
            }
            const first=Math.min(points.length-2,segment);
            for(let i=first+1;i<points.length;i++){
                const k=smooth((i-first)/(points.length-1-first));
                points[i].x+=(x-dx)*k;
                points[i].y+=(y-dy)*k;
            }
            dx=x;dy=y;
            motion.effect.setKeyframes(frames());
            trail.forEach((a,j)=>a.effect.setKeyframes(frames(j)));
        }
        flights.add(update);
        return motion;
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
    return {retarget,sync,changed,collect,launch,flyCoin,hold,clear,skyTotal,deposited,remaining};
})();
