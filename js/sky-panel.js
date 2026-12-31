// Нижняя панель над облаками. Только отображение: вопросы и начисления принадлежат полёту.
const SkyPanel=(()=>{
    const id=name=>document.getElementById(name);
    const hud=id('bottomHud'),road=id('flightTopic'),panel=id('skyPanel');
    const coins=id('skyCoins'),heading=id('skyHeading'),results=id('skyResults'),ring=id('skyScore');
    const caption=panel.querySelector('.sky-earned span'),normalCaption=caption.textContent;
    function pickup(k,amount,x,y){
        if(!k||amount<=0)return;
        spawnFlyingArrivalFX(x,y,'other','+'+amount+' '+ruPlural(amount,['монета','монеты','монет']),'#FFC53D','fa-coins');
    }
    const canvas=ring.querySelector('canvas'),g=canvas.getContext('2d');
    const still=()=>goalMotion.matches||window.__quiet019;
    let phase='',view='',previous=-1,lastCoins=-1,display=0,target=0,stamp=0,hit=-1;
    let label='',color='',dirty=false,flight=null;
    const motions=new Set();
    function animate(el,frames,options){
        if(still())return;
        const motion=el.animate(frames,options);
        motions.add(motion);
        motion.onfinish=motion.oncancel=()=>motions.delete(motion);
    }
    function cancel(){
        for(const a of motions)a.cancel();
        motions.clear();
    }
    function hide(landed=false){
        if(!flight){cancel();return}
        cancel();
        panel.hidden=true;
        hud.classList.remove('in-clouds','above-clouds');
        road.inert=false;
        if(landed)animate(road,[{transform:'translateY(115%)'},{transform:'none'}],
            {duration:280,easing:'ease-out'});
        flight=null;phase=view=label=color='';
        previous=lastCoins=hit=-1;
        display=target=stamp=0;
    }
    function reveal(back){
        panel.hidden=false;
        hud.classList.add('above-clouds');
        animate(ring,[
            {transform:'translateY(148px) scale(.85)',easing:'cubic-bezier(.2,.82,.22,1)'},
            {transform:'translateY(-3px) scale(1.025)',offset:.75,easing:'ease-in-out'},
            {transform:'none'}
        ],{duration:back?348:470});
        for(const side of [panel.firstElementChild,panel.lastElementChild]){
            const x=side===panel.firstElementChild?80:-80;
            animate(side,[{transform:'translateX('+x+'px) scaleX(.32)',opacity:0},
                {opacity:1,offset:.46},{transform:'none',opacity:1}],
                {duration:back?260:355,delay:back?80:150,fill:'backwards',easing:'cubic-bezier(.19,.62,.15,1)'});
        }
        dirty=true;
    }
    function stage(k){
        if(flight!==k){hide();flight=k;caption.textContent=k.lessonAnswers?'В уроке':normalCaption}
        const next=k.phase;
        // На третьем подъёме дождаться окончания заставки Блица.
        if(phase===next){
            if(next==='up'&&k.leg!==3&&k.t>=1.94&&panel.hidden){reveal(false);paint(k)}
            return;
        }
        const back=phase==='question';
        phase=next;
        if(next==='gate')return;
        road.inert=true;
        hud.classList.add('in-clouds');
        if(next==='up'){
            animate(road,[{transform:'none',visibility:'visible'},{transform:'translateY(125%)',visibility:'visible'}],
                {duration:210,easing:'cubic-bezier(.36,.1,.76,.45)'});
        }else if(next==='question'||next==='down'){
            if(!panel.hidden){
                // На финише выезжаем вниз целиком, до появления окна победы.
                const finish=!!k.finishFlag?.caught;
                cancel();
                hud.classList.remove('above-clouds');
                animate(panel,[{opacity:1,transform:'none',visibility:'visible'},
                    {opacity:0,transform:finish?'translateY(155%)':'translateY(110%)',visibility:'visible'}],{duration:finish?340:235,easing:'ease-in'});
            }
        }else if(panel.hidden||back)reveal(back);
    }
    function answers(k){
        const {leg,opened,limit}=k;
        const key=leg+'/'+opened+'/'+limit+'/'+!!k.finishFlag;
        if(view===key)return;
        view=key;
        panel.dataset.size=limit;
        heading.textContent=leg===3?'Блиц':'Ответы';
        const list=k.lessonAnswers??collected.quiz.answers;
        const names=[];
        results.replaceChildren();
        for(let i=0;i<limit;i++){
            // В журнале предыдущего подъёма свои ответы. Не переносим их в новый ряд.
            const a=i<opened?list[list.length-opened+i]:null;
            const icon=document.createElement('i');
            icon.className='fa-solid '+(a?a.ok?'fa-circle-check':a.timeout?'fa-clock':'fa-circle-xmark':
                k.finishFlag?'fa-minus':i===opened?'fa-question current':'fa-question');
            icon.setAttribute('aria-hidden','true');
            results.append(icon);
            names.push(a?a.ok?'верно':a.timeout?'время вышло':'ошибка':k.finishFlag?'не открыт':i===opened?'следующий':'впереди');
            if(i===opened-1&&previous>=0&&opened>previous)
                animate(icon,[{transform:'scale(.42)'},{transform:'scale(1.19)',offset:.68},{transform:'scale(1)'}],
                    {duration:265,delay:300,easing:'ease-out',fill:'backwards'});
        }
        if(!limit)results.textContent='—';
        results.setAttribute('aria-label',limit?names.join(', '):'Нет доступных вопросов');
    }
    function update(k,n,wanted,credits){
        stage(k);
        if(k.phase==='gate'||k.phase==='down')return;
        const value=k.lessonAnswers?k.pickedCoins:window.FlightWallet?.skyTotal?.()??k.pickedCoins??0;
        if(value!==lastCoins){
            coins.textContent=value.toLocaleString('ru-RU');
            lastCoins=value;
        }
        answers(k);
        const total=!!k.finishFlag||k.opened>=k.limit;
        const ready=credits>k.opened;
        const text=k.finishFlag?'Финиш':total?String(n):ready?'Готово':'Ещё '+(wanted-n);
        const fill=total?Number(!!k.limit):ready?1:n/wanted;
        const tint=k.color||flightColor(qzTheme(selectedTopic()));
        if(text!==label||tint!==color||target!==fill||previous!==k.opened){
            if(color!==tint){
                color=tint;
                panel.style.setProperty('--lit',color);
            }
            if(previous!==k.opened||still()||!stamp)display=fill;
            else if(n&&text!==label)hit=k.clock||0;
            previous=k.opened;target=fill;label=text;
            const signs=total||ready?'Собрано знаков '+n:'До вопроса '+n+' из '+wanted;
            ring.setAttribute('aria-label',signs+(k.limit?'. Открыто вопросов '+credits+' из '+k.limit:''));
            dirty=true;
        }
        paint(k);
    }
    // Берём неподвижную рамку HUD. Анимации входа и выхода не должны смещать
    // цель летящих знаков даже при повороте экрана.
    const markOffset = -8.5;
    let geometry=0;
    if(typeof ResizeObserver!=='undefined'){
        const resize=new ResizeObserver(()=>{geometry++});
        resize.observe(hud);resize.observe(ring);
    }
    function center(){
        const r=hud.getBoundingClientRect();
        const scale=r.width/(hud.offsetWidth||1);
        if(!panel.hidden && ring.offsetWidth && ring.offsetParent===panel){
            // offset* не включает временный сдвиг при выезде кольца.
            const p=panel.getBoundingClientRect();
            return {x:p.left+(ring.offsetLeft+ring.offsetWidth/2)*scale,
                    y:p.top+(ring.offsetTop+ring.offsetHeight/2+markOffset)*scale};
        }
        return {x:r.left+r.width/2,y:r.top+r.height/2+markOffset*scale};
    }
    const {sin,cos,abs,PI}=Math,tau=2*PI;
    const smooth=(a,b,t)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)};
    const spark=new Path2D('M0 -1.23Q.15 -.13 1 0Q.15 .14 0 1.23Q-.12 .16 -1 0Q-.1 -.15 0 -1.23');
    // Декоративные частицы не касаются генераторов раскладки полёта.
    const stars=Array.from({length:15},(_,i)=>{
        const rnd=n=>{const s=sin(245.173*n+7.13)*8341.523;return s-Math.floor(s)};
        return {speed:.4+.66*rnd(i),radius:44+8*rnd(i),size:1.9+rnd(i+5)*2.1};
    });
    function gleam(x,y,r,c){
        g.save();g.fillStyle=c;g.translate(x,y);g.scale(r,r);g.fill(spark);g.restore();
    }
    function disc(radius,ink){
        g.fillStyle=ink;g.beginPath();g.arc(0,0,radius,0,tau);g.fill();
    }
    let glow,glowSize,glowTint,inner,innerTint;
    const metrics=new Map(); // последняя подпись каждого из двух шрифтов
    document.fonts?.addEventListener('loadingdone',()=>metrics.clear());
    function text(s,y,font,c){
        g.font=font;g.fillStyle=c;
        let entry=metrics.get(font);
        if(entry?.s!==s){
            entry={s,m:g.measureText(s)};
            metrics.set(font,entry);
        }
        const m=entry.m;
        g.fillText(s,(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,
            y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);
    }
    function paint(k){
        if(panel.hidden)return;
        const t=k.clock||0,quiet=still(),dt=t-stamp;
        if(!dirty&&(quiet||dt<=0||display===target&&target<=.36&&t-hit>.32))return;
        stamp=t;dirty=false;
        display+=Math.min(1,Math.max(0,dt)/.09)*(target-display);
        if(quiet||Math.abs(target-display)<.0008||k.phase==='question')display=target;
        const f=display,pulse=quiet?0:Math.exp(-(((t-hit)/.115)**2));
        g.setTransform(2,0,0,2,274,152);
        g.clearRect(-137,-76,274,152);
        g.save();g.scale(1.45,.79);
        g.globalAlpha=.18+f*.42+smooth(.58,1,f)*(.18+.09*cos(t*9))+.16*pulse;
        const size=64+29*f;
        if(size!==glowSize||color!==glowTint){
            glowSize=size;glowTint=color;
            glow=g.createRadialGradient(0,0,0,0,0,size);
            glow.addColorStop(0,color+'b9');glow.addColorStop(.5,color+'52');glow.addColorStop(1,color+'00');
        }
        disc(size,glow);g.restore();
        g.save();g.scale(1+.04*pulse,1+.04*pulse);
        disc(42,'#110729e8');disc(40,color+'80');disc(39.2,'#24133f');disc(37.5,'#160d31');
        g.lineCap='round';
        const start=-PI/2;
        g.beginPath();g.arc(0,0,34,0,tau);g.lineWidth=5.8;g.strokeStyle='#594477';g.stroke();
        if(f>0){
            g.shadowColor=color;g.shadowBlur=5+16*f;g.lineWidth=5.5;g.strokeStyle=color;
            const a=start+tau*f;
            g.beginPath();g.arc(0,0,34,start,a);g.stroke();
            g.shadowBlur=0;g.strokeStyle='#ffffff9e';g.lineWidth=.85;
            g.beginPath();g.arc(0,0,32.15,start,a);g.stroke();
            gleam(34*cos(a),34*sin(a),4.4+pulse*2.3,'white');
        }
        g.strokeStyle='#221237ac';g.lineWidth=.96;
        for(let i=1;i<=16;i++){
            const a=start+tau*i/16;
            g.beginPath();g.moveTo(31*cos(a),31*sin(a));g.lineTo(37*cos(a),37*sin(a));g.stroke();
        }
        if(innerTint!==color){
            innerTint=color;
            inner=g.createLinearGradient(0,-29,0,29);
            inner.addColorStop(0,color+'47');inner.addColorStop(1,color+'09');
        }
        disc(29,inner);
        // Знак из игрового атласа. Его центр совпадает с концом дуги.
        const side=50+5*pulse;
        if(k.finishFlag)text('\uf11e',-9,'900 19px "Font Awesome 6 Free"','#ffe28a');
        else g.drawImage(SkyArt.token(color),-side/2,markOffset-side/2,side,side);
        text(label,11.2,'830 11.5px Onest','#fff');
        g.restore();
        // Звёздочки огибают кольцо поверх заполненной шкалы.
        if(f>.36&&!quiet){
            for(let i=0;i<stars.length;i++){
                const s=stars[i],angle=i*2.39+t*s.speed,r=s.radius+12*sin(i*7+t*2.3);
                const x=r*cos(angle);
                if(abs(x)>=47)continue;
                const z=smooth(.3,1,f)*(1-smooth(41,47,abs(x)))*(.5+.5*cos(angle*4+i));
                gleam(x,r*sin(angle),z*s.size,i%3?color:'#fff');
            }
        }
    }
    return {update,stage,hide,center,pickup,get geometry(){return geometry}};
})();
