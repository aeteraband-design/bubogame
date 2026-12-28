// await page.evaluate(require('./tests/check-topic-tokens.cjs'))
// Чистое локальное меню. Тема меняется только в памяти для рендера.
module.exports = async function checkTopicTokens() {
    const check = (v, why) => { if (!v) throw Error(why); };
    check(!gameActive && !tutorialSession && !BuboStorage.stopped &&
        pfGet()?.tutorialSkipped && !FlightAttempts.occupied().length && !PG.xp, 'Нужен новый профиль');
    await document.fonts.load('900 23px "Font Awesome 6 Free"');
    const before = {topic:selectedTopic(),quality:gfxQuality};
    const scale=7, size=48*scale, rows=[], codes=new Set(), shapes=new Set();
    function surface(){
        const c=document.createElement('canvas');
        c.width=c.height=size;
        return c.getContext('2d',{willReadFrequently:true});
    }
    const scene=surface(), mask=surface();
    scene.setTransform(scale,0,0,scale,size/2,size/2);
    // Один предмет повторно рисуется при смене темы. В маске оставляем только
    // реальный глиф с его текущим масштабом, без круга и ореола.
    const item={type:'question',x:0,y:0,radius:26,preview:true,collected:true};
    const draw=scene.drawImage.bind(scene);
    scene.drawImage=(img,...args)=>{
        if(img===item.__gs?.c){
            mask.setTransform(scene.getTransform());
            mask.drawImage(img,...args);
        }
        draw(img,...args);
    };
    function measure(){
        mask.resetTransform();
        mask.clearRect(0,0,size,size);
        paintToken(scene,item);
        const pixels=mask.getImageData(0,0,size,size).data;
        let l=size,r=0,t=size,b=0,area=0,mx=0,my=0,shape=0;
        for(let i=0;i<size*size;i++){
            const a=pixels[i*4+3]/255;
            if(!a)continue;
            const x=i%size+.5,y=Math.floor(i/size)+.5;
            area+=a;mx+=a*x;my+=a*y;
            if(a<.45)continue;
            l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
            shape=(Math.imul(shape,31)+i)>>>0;
        }
        // Преимущественно габариты, частично видимая масса асимметричных рисунков.
        const delta=(a,b,m)=>(.72*(a+b)/2+.28*m/area-size/2)/scale;
        return {dx:delta(l,r,mx),dy:delta(t,b,my),width:(r-l)/scale,height:(b-t)/scale,shape};
    }
    try {
        gfxQuality='low';
        for(const theme of QZ_THEMES){
            route.selected[route.current]=theme.id;
            applyCityTopics();
            const {iconCode,faClass,color}=CATEGORIES.question;
            check(faClass===theme.icon && color===flightColor(theme),theme.id+' — другой значок или цвет');
            check(iconCode && iconCode!=='\uf128' && !codes.has(iconCode),theme.id+' — отсутствует глиф');
            codes.add(iconCode);
            const m=measure();
            check(!shapes.has(m.shape),theme.id+' — повтор силуэта');
            shapes.add(m.shape);
            check(Math.max(Math.abs(m.dx),Math.abs(m.dy))<.65,theme.id+' — сдвиг рисунка');
            check(Math.min(m.width,m.height)>14 && Math.max(m.width,m.height)<29,theme.id+' — размер');
            if(theme.id==='space')check(faClass==='fa-rocket' && iconCode==='\uf135','В Космосе нужна ракета');
            rows.push({topic:theme.id,faClass,color,...m});
        }
        check(rows.length===26,'Проверены не все 26 тем');
        return rows;
    } finally {
        gfxQuality=before.quality;
        route.selected[route.current]=before.topic;
        applyCityTopics();
    }
};
