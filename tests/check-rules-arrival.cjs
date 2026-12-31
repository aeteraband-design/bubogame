// Чистый профиль после пропуска урока. await require('./tests/check-rules-arrival.cjs')(page).
// Удерживаем промежуточный кадр въезда, чтобы кнопку гарантированно сдвинуть между касанием и отпусканием.

module.exports=async function checkRulesArrival(page){
    return page.evaluate(()=>{
        const b=document.getElementById('openRulesBtn'),modal=document.getElementById('rulesModal');
        if(!b.getClientRects().length||!modal.classList.contains('hidden'))throw Error('Нужно главное меню');
        let opened=0;
        const count=()=>opened++;
        b.addEventListener('click',count);
        const out=[];
        try{
            for(const mode of ['drag','cancel','regular','arriving']){
                const rect=b.getBoundingClientRect();
                const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
                const gesture=mode==='regular'?null:b.animate([{translate:'0 0'},{translate:'0 -80px'}],{id:'menu-arrive',duration:1000,fill:'both'});
                const send=(type,dx=0)=>{
                    // WebKit не везде разрешает создавать Touch. Передаём координаты
                    // тем же обработчикам без зависимости от конструктора браузера.
                    const t={identifier:1,target:b,clientX:x+dx,clientY:y};
                    const event=Object.assign(new Event(type,{bubbles:true,cancelable:true}),
                        {touches:type==='touchstart'?[t]:[],changedTouches:[t]});
                    return b.dispatchEvent(event);
                };
                try{
                    send('touchstart');
                    if(gesture)gesture.currentTime=1000;
                    const native=send(mode==='cancel'?'touchcancel':'touchend',mode==='drag'?40:0);
                    const expected=mode==='arriving';
                    if(native===expected||opened!==Number(expected)||modal.classList.contains('hidden')===expected)
                        throw Error('Неверная обработка касания '+mode);
                    out.push(mode);
                }finally{gesture?.cancel()}
            }
        }finally{
            b.removeEventListener('click',count);
            if(!modal.classList.contains('hidden'))document.getElementById('closeRulesBtn').click();
        }
        return out;
    });
};
