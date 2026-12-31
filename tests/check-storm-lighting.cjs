// Запускать через page.evaluate на отдельном локальном профиле после пропуска урока.
// По окончании закрыть страницу. Проверяем дождь, не меняя частоту игрового цикла.
module.exports = function checkStormLighting() {
    if (!['localhost','127.0.0.1','[::1]'].includes(location.hostname) ||
        BuboStorage.activeVkId || !pfGet()?.tutorialSkipped || PG.xp || gameActive)
        throw Error('Нужен новый локальный профиль после пропуска урока');
    const slider=document.querySelector('#gfxSlider');
    slider.value=2;
    slider.dispatchEvent(new Event('input'));
    chooseCity(0,false,'all');
    topicFlight().goalsSeen=true;
    startOrResumeFlight(selectedTopic());
    handleTap({keyboard:true});
    const scale=viewScale, original=owl.draw;
    let calls=0;
    const rows=[];
    try {
        dtMult=1;
        owl.visible=true;
        owl.y=height*.5;
        invulnerableTime=0;
        WX.on=true;
        WX.left=120;
        WX.peak=stormIntensity=stormCover=STORM.wet=STORM.fade=1;
        stormStrike(1);
        owl.draw=function(...args){calls++;return original.apply(this,args)};
        for(const zoom of [scale,1]) {
            viewScale=zoom;
            for(const near of [false,true])for(const shield of [false,true]){
                items.length=0;
                shieldTime=shield?300:0;
                if(near)items.push({type:'stamina',x:owl.x+75,y:owl.y,scale:1,radius:14});
                const drop={x:-6,y:0,r:1,v:.01,age:10};
                owl._wbb=[drop];
                calls=0;
                draw();
                const offset=40*zoom*renderScale;
                const aligned=Math.abs(offset-Math.round(offset))<1e-6;
                const expected=near&&shield&&!aligned?3:near||shield?2:1;
                if(drop.age!==11 || calls!==expected)
                    throw Error(JSON.stringify({near,shield,zoom,calls,expected,age:drop.age}));
                rows.push({zoom,near,shield,calls});
            }
        }
        return rows;
    }finally{viewScale=scale;owl.draw=original}
};
