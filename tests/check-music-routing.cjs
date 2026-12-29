// Одноразовый профиль после пропуска урока. Отключаем только выход музыки,
// а эффекты оставляем слышимыми. Ноты ШАЗАМа не должны попадать в эффекты.
module.exports=async function checkMusicRouting(){
    const a=Object.create(AudioFX);
    const c=a.ctx=new OfflineAudioContext(1,24000*4,24000);
    a.musicGain=c.createGain();a.musicGain.gain.value=0;a.musicGain.connect(c.destination);
    a.sfxGain=c.createGain();a.sfxGain.connect(c.destination);
    a.step=0;a._skyLeg=1;a._shK=0;a._noiseBuf=null;a._windBuf=null;
    const saved={state:SHZ.state,left:SHZ.left};
    try{
        SHZ.state='active';SHZ.left=580;
        for(let i=0;i<16;i++){a._skyStep(.01+i*.2);a.step++}
        if(!(a._shK>.8))throw Error('Не вступила партия ШАЗАМа');
        a.snapSpeedFactor();
        if(a.speedFactor!==1.3)throw Error('При продолжении потерян темп ШАЗАМа');
        SHZ.state='idle';
        a.snapSpeedFactor();
        if(a._shK!==0)throw Error('Новый полёт унаследовал музыку ШАЗАМа');
    }finally{Object.assign(SHZ,saved)}
    const buf=await c.startRendering();
    let peak=0;
    for(const sample of buf.getChannelData(0))peak=Math.max(peak,Math.abs(sample));
    if(peak!==0)throw Error('Музыка попала в канал эффектов, пик '+peak);
    return {peak};
};
