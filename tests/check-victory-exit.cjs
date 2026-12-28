// На чистом профиле из меню после закрытия вводного окна.
// await page.evaluate(require('./tests/check-victory-exit.cjs'))
// Подставляется состояние перехода, звуковая дорожка и время не нужны.
module.exports = function checkVictoryExit() {
    const modal=document.getElementById('winModal');
    const home=document.getElementById('vicHomeBtn');
    const saved={mode:AudioFX.mode, pending:AudioFX._pendMode, setMode:AudioFX.setMode,
        closeFlightDetails, closeVictoryModal, updateMenuVisibility, lock:modal.__lockUntil};
    const states=[];
    const assert=(ok,label)=>{if(!ok)throw Error(label);};
    assert(!gameActive && modal.classList.contains('hidden') && !document.querySelector('dialog[open]'),
        'Нужно главное меню без окон');
    const esc=()=>window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',cancelable:true}));
    let details=false, changes=[], updates=0, closed=0;
    try {
        closeFlightDetails=()=>{
            if(!details)return false;
            details=false;
            return true;
        };
        closeVictoryModal=()=>{closed++;modal.classList.add('hidden');};
        updateMenuVisibility=()=>{updates++;};
        AudioFX.setMode=next=>changes.push(next);
        for (const [mode,pending,expected] of [
            ['game','victory','menu'],['sky','victory','menu'],['menu','victory','menu'],
            ['victory',null,'menu'],['victory','menu',null],['menu',null,null]
        ]) {
            for (const source of ['escape','button']) {
                const label=[source,mode,pending].join('/');
                changes=[];updates=0;closed=0;
                AudioFX.mode=mode;AudioFX._pendMode=pending;
                modal.__lockUntil=performance.now()+1000;
                modal.classList.remove('hidden');
                if (source==='escape') {
                    details=true;
                    esc();
                    assert(!details&&!closed&&!updates&&!changes.length,label+' — сначала закрывается только разбор');
                    esc();
                } else {
                    home.click();
                    assert(!closed&&!updates&&!changes.length,label+' — защита от случайного нажатия');
                    modal.__lockUntil=0;
                    home.click();
                }
                assert(modal.classList.contains('hidden')&&closed===1&&updates===1,label+' — выход в меню');
                assert(expected ? changes.length===1&&changes[0]===expected : !changes.length,
                    label+' — неверный переход после выхода');
                states.push(label);
            }
        }
        return states;
    } finally {
        modal.classList.add('hidden');
        modal.__lockUntil=saved.lock;
        closeFlightDetails=saved.closeFlightDetails;
        closeVictoryModal=saved.closeVictoryModal;
        updateMenuVisibility=saved.updateMenuVisibility;
        AudioFX.mode=saved.mode;
        AudioFX._pendMode=saved.pending;
        AudioFX.setMode=saved.setMode;
    }
};
