// Одноразовый профиль после пропуска урока. page.evaluate(require('./tests/check-graphics-choice.cjs'))
module.exports=function checkGraphicsChoice(){
    const slider=document.getElementById('gfxSlider');
    function select(level){
        slider.value=level;
        slider.dispatchEvent(new Event('input',{bubbles:true}));
    }
    function expect(quality,ready){
        if(gfxQuality!==quality||BuboStorage.getItem(GFX_KEY)!==quality||
            GFX_LEVELS[Number(slider.value)]!==quality||graphicsAdvice.ready!==ready)
            throw Error('Качество или совет не совпадают с выбором '+quality);
    }
    function frames(count,ms){
        for(let i=0;i<count;i++)graphicsAdvice.sample(ms);
    }
    select(0);frames(300,60);expect('low',false);
    select(1);frames(200,50);expect('medium',true);
    select(2);expect('high',false);
    for(const hz of [30,60,90,120]){
        frames(10*hz,1000/hz);expect('high',false);
    }
    frames(75,50);graphicsAdvice.reset();
    frames(100,50);expect('high',false);
    frames(1,800);frames(120,50);expect('high',false);
    frames(20,50);expect('high',true);
    graphicsAdvice.shown();
    frames(300,50);expect('high',false);
    return gfxQuality;
};
