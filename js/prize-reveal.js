// Из ленты раскрываем реальный выигрыш. Результат розыгрыша уже сохранён.
const PrizeReveal=(()=>{
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    let scene,burst;
    const rect=el=>el.getBoundingClientRect();
    const cx=r=>r.left+r.width/2,cy=r=>r.top+r.height/2;

    function finish(){
        if(!scene)return;
        const {anims,layer,source,button,art,shield,rimLight}=scene;
        scene.lift?.remove();scene.trail?.remove();scene=null;
        for(const a of anims)a.cancel();
        rimLight?.remove();layer?.remove();shield?.remove();
        if(source)source.style.removeProperty('visibility');
        if(button)button.disabled=false;
        if(art)art.style.removeProperty('overflow');
    }
    function clear(keepBurst=false){
        finish();
        if(keepBurst!==true){burst?.remove();burst=null}
        rwEl('rwResult').classList.remove('unfold','pr-golden');
    }
    function origin(key,source){
        const live=source&&!reduce.matches&&!document.hidden&&source._key===key;
        clear(!!live);
        if(!live)return;
        const face=source.querySelector('.rw-front'),img=face?.querySelector('.rw-ico,.rw-gear');
        if(!img||!face.checkVisibility())return;
        const from=rect(face),glyph=rect(img);
        if(!from.width||!glyph.width)return;
        rwEl('rwResult').classList.add('unfold');
        return {source,from,glyph};
    }
    function rim(parent,r,color,mode,play){
        const layer=document.createElement('span');
        layer.className='pr-rim';layer.setAttribute('aria-hidden','true');
        parent.appendChild(layer);
        const box=rect(layer),z=box.width/layer.offsetWidth;
        const w=r.width/z,h=r.height/z,x=(r.left-box.left)/z,y=(r.top-box.top)/z;
        const N=typeof gfxQuality!=='undefined'&&gfxQuality==='low'?10:22;
        const pieces=document.createDocumentFragment(),params=[];
        for(let i=0;i<N;i++){
            const item=document.createElement('b');
            const side=i%4,t=(Math.floor(i/4)+.48)/(Math.ceil((N-side)/4));
            const dx=side===1?1:side===3?-1:0,dy=side===0?-1:side===2?1:0;
            const size=i%4===0||i%5===0?13:6+Math.random()*5;
            const left=x+w*(dx?(dx+1)/2:side===2?1-t:t),top=y+h*(dy?(dy+1)/2:side===3?1-t:t);
            item.style.cssText='left:'+(left-size/2)+'px;top:'+(top-size/2)+'px;width:'+size+'px;height:'+size+'px;color:'+(i%3?color:'#fffde5');
            pieces.appendChild(item);
            const d=(mode?10:17)+Math.random()*(mode?24:48),slip=Math.random()*32-16;
            const mx=dx?dx*d:slip,my=dy?dy*d:slip-7;
            params.push([item,[{transform:'scale(0)',opacity:0},{transform:'scale(1.25) rotate(34deg)',opacity:1,offset:.21},
                {transform:'translate('+mx*.5+'px,'+my*.5+'px) rotate(100deg) scale(.8)',opacity:.91,offset:.55},
                {transform:'translate('+mx+'px,'+my+'px) rotate(190deg) scale(.02)',opacity:0}],
                {duration:(mode?500:420)+Math.random()*260,delay:(mode?1230:0)+t*(mode?220:105),easing:'ease-out',fill:'both'}]);
        }
        layer.appendChild(pieces);
        const animations=params.map(set=>play(...set));
        const last=animations.reduce((a,b)=>a.effect.getComputedTiming().endTime>b.effect.getComputedTiming().endTime?a:b);
        last.onfinish=()=>layer.remove();
        return layer;
    }
    function highlight(source,key){
        if(!source||source._key!==key||reduce.matches||document.hidden)return;
        const v=rwEl('rwWindow'),box=rect(v),r=rect(source);
        // Лента темнеет вокруг выбранной карточки. Она остаётся светлой до самого взлёта.
        const shade=document.createElement('span');
        shade.className='pr-dim';shade.setAttribute('aria-hidden','true');
        v.appendChild(shade);
        const ratio=v.offsetWidth/box.width;
        shade.style.cssText='left:'+(r.x-box.x)*ratio+'px;top:'+(r.y-box.y)*ratio+'px;width:'+r.width*ratio+'px;height:'+r.height*ratio+'px';
        const fade=shade.animate([{opacity:0},{opacity:1}],{duration:298,easing:'ease-out',fill:'both'});
        setTimeout(()=>{fade.cancel();shade.remove()},314);
        const face=source.querySelector('.rw-front'),color=RL_PRIZES[key].col;
        if(!face)return;
        face.animate([{filter:'brightness(1)'},{filter:'brightness(1.48)',offset:.28},{filter:'brightness(1)'}],{duration:376});
        rim(rwEl('rouletteModal'),rect(face),color,false,(el,frames,opts)=>el.animate(frames,opts));
        confetti(rw.gold);
    }
    function confetti(gilded){
        // Один сквозной слой перед лентой и окном. Пока летит приз, не перезапускаем падение.
        if(burst||reduce.matches||document.hidden)return;
        burst=document.createElement('div');
        burst.className='pr-burst'+(gilded?' pr-golden':'');
        burst.setAttribute('aria-hidden','true');
        rwEl('rouletteModal').appendChild(burst);
        vicConfetti(true,burst,gilded);
    }
    function open(o,key){
        if(!o)return;
        const {from,glyph,source}=o,res=rwEl('rwResult'),card=rwEl('rwResCard');
        const art=card.querySelector('.pr-art'),img=art?.querySelector(':scope > i,.rw-gear');
        const button=card.querySelector('.pr-action');
        if(!img||!button||document.hidden||reduce.matches){clear();return}
        const s=scene={anims:[],button,source,art};
        const paint=(el,frames,options)=>{
            const a=el.animate(frames,options);s.anims.push(a);return a;
        };
        try{
            const to=rect(card),z=to.width/card.offsetWidth;
            const rbox=rect(res),scale=res.offsetWidth/rbox.width;
            const lift=s.lift=document.createElement('div');
            lift.className='pr-lift';lift.setAttribute('aria-hidden','true');
            const face=source.cloneNode(true),style=getComputedStyle(source);
            lift.style.cssText='left:'+(from.left-rbox.x)*scale+'px;top:'+(from.top-rbox.y)*scale+
                'px;width:'+from.width*scale+'px;height:'+from.height*scale+'px';
            for(const prop of ['--cw','--cwd','--ch'])lift.style.setProperty(prop,parseFloat(style.getPropertyValue(prop))*from.width*scale/source.offsetWidth+'px');
            face.style.removeProperty('transform');
            face.style.removeProperty('transition');
            face.style.removeProperty('visibility');
            face.classList.remove('rw-focus','rw-flipped');
            const emblem=face.querySelector('.rw-back-face');
            emblem.innerHTML='<span class="pr-seal"><i class="fa-solid fa-gamepad"></i></span>';
            const gilded=card.dataset.wheel==='gold';
            res.classList.toggle('pr-golden',gilded);
            if(gilded)emblem.querySelector('i').className='fa-solid fa-crown';
            lift.style.setProperty('--seal',gilded?'#ffcd49':'#ddb0ff');
            lift.appendChild(face);res.appendChild(lift);
            if(RL_PRIZES[key].item)rwPaintGear(lift);
            button.disabled=true;source.style.visibility='hidden';
            paint(res,[{backgroundColor:'#09031877',backdropFilter:'blur(0px)'},{backgroundColor:'#08021be6',backdropFilter:'blur(6px)'}],{duration:346,easing:'ease-out'});
            const flightMs=820,entryMs=862;
            const trail=s.trail=document.createElement('span');
            trail.className='pr-wake';trail.setAttribute('aria-hidden','true');
            res.appendChild(trail);
            const path=[];
            const flip=[];
            const smooth=t=>t*t*(3-2*t);
            const off=(from.bottom-rbox.y+44)*scale;
            for(let i=0;i<=64;i++){
                const t=i/64,u=smooth(Math.min(1,t/.88)),dx=Math.sin(t*Math.PI)*8;
                const y=7*Math.sin(t*5)-off*(.09*t+.91*t*t*t);
                const k=1+.13*Math.sin(t*3.6)-.06*t;
                path.push({transform:'translate3d('+dx+'px,'+y+'px,0) rotate('+(Math.sin(t*4)*-5)+'deg) scale('+k+')'});
                flip.push({transform:'rotateY('+(u*180)+'deg) rotateX('+(-Math.sin(t*3.14)*11)+'deg)'});
            }
            paint(lift,path,{duration:flightMs,fill:'both'});
            paint(face.querySelector('.rw-flip'),flip,{duration:flightMs,fill:'both'});
            const glow=gilded?'#ffcc39':RL_PRIZES[key].col;
            for(let i=0;i<(typeof gfxQuality!=='undefined'&&gfxQuality==='low'?5:15);i++){
                const v=i/15,phase=.33+.6*v,t=phase*phase*phase;
                const line=trail.appendChild(document.createElement('i'));
                const x=(cx(from)-rbox.left)*scale+(Math.sin(i*8)*.25+.06)*from.width;
                const y=(from.bottom-rbox.top)*scale-off*(.09*phase+.91*t)-19;
                line.style.cssText='left:'+x+'px;top:'+y+'px;--glint:'+(i%3===0?'#ffe9a3':glow)+';height:'+(12+24*v)+'px';
                paint(line,[{transform:'scaleY(.06)',opacity:0},{transform:'translateY(-13px) scaleY(1)',opacity:.43,offset:.36},{transform:'translateY(-42px) scaleY(.1)',opacity:0}],{duration:225,delay:phase*flightMs,fill:'both'});
            }
            AudioFX.playPrizeLift();
            const startY=(rbox.bottom-to.top+60)/z;
            const rise=paint(card,[
                {transform:'translate3d(0,'+startY+'px,0)',easing:'cubic-bezier(.22,.57,.23,1)'},
                {transform:'translate3d(0,-6px,0)',offset:.74,easing:'ease-in-out'},
                {transform:'translate3d(0,0,0)'}
            ],{delay:entryMs,duration:656,fill:'both'});
            paint(art,[
                {transform:'scale(.64) translateY(28px)',opacity:.15,easing:'cubic-bezier(.18,.7,.25,1)'},
                {transform:'scale(1.075) translateY(-2px)',opacity:1,offset:.71,easing:'ease-out'},
                {transform:'scale(1) translateY(0)',opacity:1}
            ],{duration:516,delay:entryMs+98,fill:'both'});
            for(const [i,el] of [...card.querySelectorAll('.pr-kicker,#prTitle,.pr-note,.pr-rarity,.pr-meta,.pr-action')].entries()){
                paint(el,[{opacity:.05,translate:'0 '+(i?12:-9)+'px'},{opacity:1,translate:'0 0'}],{delay:entryMs+148+38*i,duration:266,easing:'ease-out',fill:'both'});
            }
            const gleam=s.shield=document.createElement('span');
            gleam.className='pr-gleam';gleam.setAttribute('aria-hidden','true');card.appendChild(gleam);
            const streak=gleam.appendChild(document.createElement('i'));
            if(gilded){
                const edge=gleam.appendChild(document.createElement('em'));
                paint(edge,[{opacity:0,backgroundPosition:'140% 0'},{opacity:1,offset:.21},{opacity:.95,offset:.72},{opacity:0,backgroundPosition:'-50% 0'}],{duration:1060,delay:entryMs+245,fill:'both'});
            }
            paint(streak,[{transform:'translateX(-1%) skewX(-17deg)',opacity:0},{opacity:1,offset:.36},{transform:'translateX(560%) skewX(-17deg)',opacity:0}],{duration:710,delay:entryMs+132,fill:'both'});
            s.rimLight=rim(res,to,RL_PRIZES[key].col,true,paint);
            confetti(gilded);
            const unlock=()=>{if(scene===s){button.disabled=false;button.focus({preventScroll:true})}};
            const last=s.anims.reduce((a,b)=>a.effect.getComputedTiming().endTime>b.effect.getComputedTiming().endTime?a:b);
            rise.onfinish=unlock;
            last.onfinish=()=>{if(scene===s)finish()};
        }catch(e){finish();throw e}
    }
    for(const ev of ['resize','pagehide'])window.addEventListener(ev,finish);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)finish()});
    reduce.addEventListener('change',clear);
    return {origin,open,clear,highlight,get active(){return !!scene}};
})();
