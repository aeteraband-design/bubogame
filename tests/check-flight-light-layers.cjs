// await page.evaluate(require('./tests/check-flight-light-layers.cjs'))
// Чистый локальный профиль после пропуска обучения. Закрыть страницу после теста.
module.exports=function checkFlightLightLayers(){
    if(!['localhost','127.0.0.1','[::1]'].includes(location.hostname) ||
       BuboStorage.activeVkId || !pfGet()?.tutorialSkipped || PG.xp || gameActive)
        throw Error('Нужен новый локальный профиль после пропуска урока');
    const slider=document.querySelector('#gfxSlider');
    slider.value=2;
    slider.dispatchEvent(new Event('input'));
    chooseCity(0,false,'all');
    topicFlight().goalsSeen=true;
    startOrResumeFlight(selectedTopic());
    handleTap({keyboard:true});
    WX.on=true;
    WX.left=120;
    WX.peak=stormIntensity=stormCover=STORM.wet=STORM.fade=1;
    stormStrike(1);
    draw();
    const main=ctx, mist=drawCity.mist;
    const surface=document.createElement('canvas');
    const g=surface.getContext('2d',{alpha:false});
    let checks=0;
    try{
        ctx=g;
        for(const [w,h] of [[320,568],[555,1200],[canvas.width,canvas.height]]){
            surface.width=w;
            surface.height=h;
            function compare(name,paint){
                let expected;
                for(const original of [true,false]){
                    g.save();
                    g.drawImage(canvas,0,0,w,h);
                    g.setTransform(w/width,0,0,h/height,0,0);
                    paint(original);
                    g.restore();
                    const pixels=new Uint32Array(g.getImageData(0,0,w,h).data.buffer);
                    if(original)expected=pixels;
                    else for(let i=0;i<pixels.length;i++)if(pixels[i]!==expected[i])
                        throw Error(name+' '+w+'×'+h+' — отличие в точке '+(i%w)+', '+Math.floor(i/w));
                }
                checks++;
            }
            for(const [name,gradient,y,alpha] of [
                ['sky',mist.sky,.43,1],['far',mist.far,.44,1],['near',mist.near,.64,1],
                ['rain',STORM.cityGrad,.3,.28],['ramp',STORM.cityGrad,.3,.136],['repeat',STORM.cityGrad,.3,.136]
            ]){
                compare(name,original=>{
                    g.globalAlpha=alpha;
                    const top=height*y,span=name==='sky'?height*.57:height-top;
                    if(original){g.fillStyle=gradient;g.fillRect(0,top,width,span)}
                    else fillMist(gradient,top,span);
                });
                if(clipSpriteMargins && mistBands.get(gradient)?.height!==h)throw Error('Не использована полоса '+name);
            }
            for(const cover of [.137,.724,1])compare('grade '+cover,original=>{
                stormCover=cover;
                if(cover===.724)g.rotate(.04);
                if(!original)return stormGrade();
                const k=stormGradeK();
                g.globalCompositeOperation='saturation';
                g.fillStyle='rgba(128,128,128,'+(.42*k).toFixed(3)+')';
                g.fillRect(0,0,width,height);
                g.globalCompositeOperation='multiply';
                g.fillStyle='rgba(156,164,185,'+(.5*k).toFixed(3)+')';
                g.fillRect(0,0,width,height);
            });
        }
        return checks;
    }finally{ctx=main}
};
