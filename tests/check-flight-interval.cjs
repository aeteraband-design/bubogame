// После пропуска обучения. Проверяем лимит времени и сброс на границе паузы.
// await page.evaluate(require('./tests/check-flight-interval.cjs'))
module.exports=function checkFlightInterval(){
    const check=(v,m)=>{if(!v)throw Error(m)};
    const rows=[];
    for(const hz of [120,60,30,15,10,8,5]){
        const ms=1000/hz, n=hz*3;
        let spent=0;
        for(let i=0;i<n;i++){
            const step=flightFrameInterval(ms,i?ms:0);
            check(step>=0 && step<=100,'Скачок физики');
            spent+=step;
        }
        const expected=ms<=100?3000:16.666+(n-1)*100;
        check(Math.abs(spent-expected)<.001,'Неверный ход времени '+hz);
        rows.push({hz,ms:Math.round(spent)});
    }
    for(const [delta,previous] of [[250,16],[150,0],[150,2800],[5000,100],[-1,95]]){
        check(flightFrameInterval(delta,previous)===16.666,'Рывок после паузы');
    }
    return rows;
};
