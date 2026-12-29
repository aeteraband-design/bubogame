// The practice frame receives a fresh in-memory slot and the owner's display preferences.
const tutorialSession = window.frameElement?.buboTutorial || null;
// Прежний флаг означает одну попытку. Текущий уровень ограничивает только новую выдачу.
function giftReserveCount(value) {
    if (typeof value === 'boolean') return Number(value);
    return Number.isSafeInteger(value) && value >= 0 && value <= 3 ? value : null;
}
const BuboStorage = (() => {
    if (tutorialSession) {
        const values = new Map(tutorialSession.preferences);
        return Object.freeze({
            activeVkId: '', initialGoal: tutorialSession.goal,
            getItem(key) { return values.get(key) ?? null; },
            setItem(key, value) { values.set(key, String(value)); },
            removeItem(key) { values.delete(key); }
        });
    }
    // С 0.21.2 у всех новый старт. Вкладки со старой версией продолжают писать в свои ключи.
    // В хранилище каждого игрока ответ, история и награды сохраняются одной записью.
    const hosted=location.hostname==='aeteraband-design.github.io'&&location.pathname.startsWith('/bubogame/');
    const prefix=hosted?'bubo-clean-vk-v6:':'bubo-local-v6:';
    const selection=prefix+'active';
    const validId=id=>typeof id==='string'&&/^[a-f0-9]{64}$/.test(id);
    function accountSlot(id){
        if(!validId(id))throw new TypeError('Invalid VK save ID');
        return prefix+'account:'+id;
    }
    let activeVkId='',slot=prefix+'guest';
    let raw=null, values={}, batch=null, stopped=false, initialGoal=100;
    const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
    function preflight(data){
        if(!record(data))throw Error();
        // Не допускаем ранней перезаписи старых данных до загрузки модулей игры.
        const object=key=>{
            if(!Object.hasOwn(data,key))return;
            const obj=JSON.parse(data[key]);
            if(!record(obj))throw Error();
            return obj;
        };
        function whole(n,min=0,max=Number.MAX_SAFE_INTEGER){
            if(n!==undefined&&(!Number.isSafeInteger(n)||n<min||n>max))throw Error();
        }
        const prog=object('bubo_prog');
        if(prog){
            whole(prog.v,0,7);whole(prog.xp);whole(prog.pts);
            whole(prog.lvl,1,99);whole(prog.coinCarry,0,99);
            whole(prog.drinkFloor,0,10);whole(prog.visionFloor,0,10);
            if(prog.sk!==undefined){
                if(!record(prog.sk))throw Error();
                for(const n of Object.values(prog.sk))whole(n,0,prog.v>=5?10:5);
            }
        }
        object('bubo_stats');object('bubo_profile');object('bubo_inv');
        // Повреждённая запись не должна выглядеть как первый день и давать второй приз.
        const rewards=object('bubo_achievements');
        // История участвует в подборе вопроса до первого сохранения полёта.
        if(Object.hasOwn(data,'bubo_quiz_seen')&&!Array.isArray(JSON.parse(data.bubo_quiz_seen)))throw Error();
        // Записи без версии и v1 читаются как прежний календарь. Более новые не затираем.
        whole(rewards?.v,0,2);
        if(rewards?.v===2){
            for(const k of ['days','total']){
                if(rewards[k]===undefined)throw Error();
                whole(rewards[k]);
            }
            // В сумме дополнительных выплат нет первых 10 монет за саму цель.
            if(rewards.extra!==undefined&&![0,10,40,90].includes(rewards.extra))throw Error();
            if(!Array.isArray(rewards.paid)||rewards.paid.length!==3||rewards.paid.some(v=>typeof v!=='boolean')||
               giftReserveCount(rewards.reserve)===null||typeof rewards.triple!=='boolean'||
               typeof rewards.day!=='string'||typeof rewards.last!=='string')throw Error();
        }
        const medals=object('bubo_medals_v2');
        if(medals){
            if(!record(medals.got)||!record(medals.counts)||!record(medals.food))throw Error();
            for(const n of Object.values(medals.counts))whole(n);
            for(const menu of Object.values(medals.food))if(!Array.isArray(menu))throw Error();
            whole(medals.streak);
        }
        if(Object.hasOwn(data,'bubo_coins')){
            if(!/^\d+$/.test(data.bubo_coins))throw Error();
            whole(Number(data.bubo_coins));
        }
        const flight=object('bubo_owl_flight_progress_v4');
        if(flight){
            whole(flight.attempts,0,99);whole(flight.paidAttempts,0,flight.attempts??99);
        }
        const stock=object('bubo_shop_stock');
        if(stock?.sold!==undefined){
            if(!record(stock.sold))throw Error();
            for(const n of Object.values(stock.sold))whole(n);
        }
        if(flight?.route!==undefined&&!record(flight.route))throw Error();
        const n=flight?.route?.flightGoal;
        if(Number.isInteger(n)&&n>=10&&n<=100&&n%10===0)initialGoal=n;
    }
    try{
        const selected=localStorage.getItem(selection);
        if(validId(selected)){
            const saved=localStorage.getItem(accountSlot(selected));
            if(saved!==null){
                const profile=JSON.parse(JSON.parse(saved).bubo_profile??'null');
                if(profile?.vk&&profile.nick){
                    activeVkId=selected;
                    slot=accountSlot(selected);
                }
            }
        }
        raw=localStorage.getItem(slot);
        const data=JSON.parse(raw??'{}');
        preflight(data);
        values=data;
    }catch{freeze('Не удалось прочитать профиль. Исходные данные сохранены.')}
    // Счётчик уже виден в этой вкладке, но на диск попадёт только с миром полёта.
    const medalKey='bubo_medals_v2';
    let pendingMedals=null;
    const read=key=>key===medalKey&&pendingMedals!==null?pendingMedals:
        Object.hasOwn(batch||values,key)?(batch||values)[key]:null;
    function flightMedals(value){
        // Начисления внутри общей транзакции уже сохраняются вместе с игрой.
        if(batch){edit(medalKey,value);return}
        if(pendingMedals===null)queueMicrotask(()=>{
            if(pendingMedals!==null&&!stopped)StorageManager.saveLocal();
        });
        pendingMedals=value;
    }
    function writeFlightMedals(){
        if(batch&&pendingMedals!==null)edit(medalKey,pendingMedals);
    }
    function freeze(reason){
        if(stopped)return;
        stopped=true;
        const show=()=>{
            const warning=document.createElement('dialog');
            warning.className='save-conflict';
            const p=document.createElement('p');p.textContent=reason;
            const button=document.createElement('button');button.textContent='Загрузить сохранение';
            button.className='btn-bubo';button.onclick=()=>location.reload();
            warning.append(p,button);document.body.appendChild(warning);
            warning.oncancel=e=>e.preventDefault();
            warning.showModal();
        };
        if(document.body)show();else addEventListener('DOMContentLoaded',show,{once:true});
    }
    function commit(next){
        if(stopped)throw Error('Эта вкладка остановлена');
        try{
            if(localStorage.getItem(slot)!==raw){
                freeze('Прогресс изменился в другой вкладке. Загрузи свежие данные.');
                throw Error('Профиль обновился');
            }
            const text=JSON.stringify(next);
            if(text!==raw)localStorage.setItem(slot,text);
            raw=text;values=next;
        }catch(e){freeze('Не удалось записать прогресс. Осталось предыдущее сохранение.');throw e}
    }
    function edit(key,value){
        const next=batch||{...values};
        if(key===medalKey)pendingMedals=null;
        if(value==null)delete next[key];else next[key]=String(value);
        if(!batch)commit(next);
    }
    function transaction(fn){
        if(batch)return fn();
        const previous=pendingMedals;
        batch={...values};
        try{
            const result=fn();
            if(result?.then)throw Error('Отложенная операция при записи');
            commit(batch);return result;
        }catch(e){pendingMedals=previous;throw e}
        finally{batch=null}
    }
    addEventListener('storage',e=>{
        if(stopped||e.key!==slot&&e.key!==null)return;
        try{
            if(localStorage.getItem(slot)!==raw)
                freeze('В другой вкладке продолжили полёт. Загрузи свежие данные.');
        }catch{freeze('Не удалось проверить сохранение. Восстанови доступ и загрузи профиль.')}
    });
    function getForVk(id,key){
        const target=accountSlot(id);
        if(target===slot)return read(key);
        const saved=JSON.parse(localStorage.getItem(target)??'{}');
        if(!record(saved))throw new TypeError('Повреждено сохранение');
        return Object.hasOwn(saved,key)?saved[key]:null;
    }
    function setForVk(id,key,value){
        if(stopped)throw new Error('Эта вкладка остановлена');
        const target=accountSlot(id);
        if(target===slot)return edit(key,value);
        const previous=localStorage.getItem(target);
        const saved=JSON.parse(previous??'{}');
        if(!record(saved))throw new TypeError('Повреждено сохранение');
        // До первого входа разрешено только создание профиля с ником.
        const profile=JSON.parse(value);
        if(key!=='bubo_profile'||!profile?.nick||!profile.vk)throw new TypeError('Invalid VK profile');
        if(JSON.parse(saved.bubo_profile??'null')?.nick)return;
        if(localStorage.getItem(target)!==previous)throw new Error('Профиль обновился');
        localStorage.setItem(target,JSON.stringify({...saved,[key]:String(value)}));
    }
    function selectVk(id){
        if(stopped)throw new Error('Эта вкладка остановлена');
        if(id===''){localStorage.removeItem(selection);return}
        const profile=JSON.parse(getForVk(id,'bubo_profile'));
        if(!profile?.vk||!profile.nick)throw new Error('Не найден профиль VK');
        localStorage.setItem(selection,id);
    }
    return Object.freeze({activeVkId,initialGoal,transaction,freeze,flightMedals,writeFlightMedals,get stopped(){return stopped},
        getItem:read,setItem:(key,v)=>edit(key,String(v)),removeItem:key=>edit(key,null),
        selectVk,getForVk,setForVk
    });
})();
