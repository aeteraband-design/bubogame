// Одноразовый профиль после пропуска урока. page.evaluate(require('./tests/check-forest-layers.cjs'))
module.exports=async function checkForestLayers(){
    await qzLoadBank();
    if(gameActive||!pfGet()?.tutorialSkipped||FlightAttempts.occupied().length)throw Error('Нужен новый профиль');
    route.unlocked=5;chooseCity(3,false,'all');
    topicFlight().goalsSeen=true;startOrResumeFlight(selectedTopic());handleTap({keyboard:true});
    const main=ctx,scenes=[],check=(v,msg)=>{if(!v)throw Error(msg)};
    function paint(mode){
        const vision=mode.includes('vision'),tipsy=mode.includes('tipsy');
        routeEffects.reset();
        if(vision){routeEffects.start();routeEffects.tick(90)}
        currentDrunkFactor=tipsy?1:0;drunkTime=tipsy?500:0;
        frame++;draw();
        check(ctx===main&&gameActive&&route.current===3,'Смена контекста');
        const layer=vision?forestLayers.vision:tipsy?forestLayers.tilt:main.canvas;
        check(layer&&layer.width>0&&layer.height>0&&layer.width<=canvas.width&&layer.height<=canvas.height,'Размер слоя');
        const sample=new Set();
        for(const x of [.2,.5,.8])for(const y of [.2,.5,.8]){
            sample.add(main.getImageData(x*canvas.width,y*canvas.height,1,1).data.join(','));
        }
        check(sample.size>1,'Пустой кадр '+mode);
        scenes.push([mode,layer.width,layer.height]);
    }
    paint('plain');paint('tipsy');paint('vision');
    const {vision,tilt}=forestLayers;
    check(vision!==tilt&&tilt!==canvas&&vision!==canvas,'Слои смешались');
    paint('tipsy+vision');paint('tipsy');paint('plain');
    check(vision===forestLayers.vision&&tilt===forestLayers.tilt,'Потерян буфер');
    return scenes;
};
