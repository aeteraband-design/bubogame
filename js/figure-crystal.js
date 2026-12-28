// Сверху остаётся тёмная огранка. Ниже кромки цвета проступают сквозь матовую поверхность.
// Рисуем только при смене темы или доли. В полётный цикл холст не входит.
const CrystalFigure=(()=>{
    const size=512;
    const points=[];
    const rng=cityRng(927091);
    for(let row=0;row<12;row++){
        const line=[];
        for(let col=0;col<11;col++)line.push([col*60-45+(row%2)*30+rng()*23,row*51-26+rng()*28]);
        points.push(line);
    }
    function fetchArt(id,open){
        const src=goalFigureUrl(id,open);
        let im=goalImages.get(src);
        if(!im){im=new Image();im.src=src;goalImages.set(src,im)}
        return im.decode().then(()=>im);
    }
    function polygon(g,pts,fill,edge){
        g.beginPath();for(const [x,y] of pts)g.lineTo(x,y);g.closePath();
        g.fillStyle=fill;g.fill();
        if(edge){g.strokeStyle=edge;g.lineWidth=.85;g.stroke()}
    }
    function gem(g,x,y,w,c){
        g.save();g.translate(x,y);g.scale(w,w);g.rotate(.15);
        const b=[0,1.04],l=[-.95,-.22],m=[-.46,-.22],r=[.95,-.22],u=[.46,-.22];
        polygon(g,[l,[-.6,-.69],[.53,-.69],r],'#e9ffff');
        polygon(g,[l,m,b],'#76bfff');polygon(g,[m,u,b],c);polygon(g,[u,r,b],'#77d8ff');
        polygon(g,[m,[0,-.69],u],'#a2edff');
        g.restore();
    }
    // Два прохода размытия, без зависимости от поддержки Canvas.filter.
    // Два общих буфера 96×96. Оригинал целиком появляется только при открытии.
    const frost=document.createElement('canvas'),crystal=document.createElement('canvas');
    frost.width=frost.height=crystal.width=crystal.height=96;
    const kernel=[1,8,28,56,70,56,28,8,1];
    function diffuse(target,source,x,y){
        const g=target.getContext('2d');
        g.clearRect(0,0,96,96);
        g.globalCompositeOperation='lighter';
        for(let i=0;i<kernel.length;i++){
            g.globalAlpha=kernel[i]/256;
            g.drawImage(source,(i-4)*x,(i-4)*y);
        }
        g.globalCompositeOperation='source-over';g.globalAlpha=1;
    }
    function frostArt(g,edge,art,tone,lens){
        const src=frost.getContext('2d');
        src.fillStyle='#242044';src.fillRect(0,0,96,96);
        src.imageSmoothingQuality='high';src.drawImage(art,0,0,96,96);
        // Под узкой полоской света чуть яснее виден цвет, но резкой картинки здесь нет.
        diffuse(crystal,frost,.79,0);
        diffuse(frost,crystal,0,.79);
        if(lens){
            const l=lens.getContext('2d');
            l.clearRect(0,0,192,192);
            l.drawImage(frost,0,0,192,192);
        }
        diffuse(crystal,frost,1.04,0);
        diffuse(frost,crystal,0,1.04);
        g.save();
        g.beginPath();g.moveTo(0,size);
        for(const [x,y] of edge)g.lineTo(x,y);
        g.lineTo(size,size);g.closePath();g.clip();
        g.fillStyle='#23234b';g.fillRect(0,0,size,size);
        g.drawImage(frost,0,0,size,size);
        // У кромки лёд плотнее, к подставке прозрачнее.
        const level=edge[0][1];
        const haze=g.createLinearGradient(0,level-22,0,level+145);
        haze.addColorStop(0,'#e1fbffbc');haze.addColorStop(.24,'#c7e7ff80');haze.addColorStop(1,'#bcddff00');
        diffuse(crystal,frost,2.4,0);diffuse(frost,crystal,0,2.4);
        const srcHaze=frost.getContext('2d');
        srcHaze.save();srcHaze.scale(96/size,96/size);
        srcHaze.globalCompositeOperation='destination-in';srcHaze.fillStyle=haze;
        srcHaze.fillRect(0,0,size,size);srcHaze.restore();
        g.drawImage(frost,0,0,size,size);
        g.globalAlpha=.1;g.fillStyle=tone;g.fillRect(0,0,size,size);
        const light=g.createLinearGradient(98,356,448,158);
        light.addColorStop(0,'#26214e52');light.addColorStop(.33,'#c7e9ff35');
        light.addColorStop(.55,'#9b93fa14');light.addColorStop(1,'#23164366');
        g.globalAlpha=1;g.fillStyle=light;g.fillRect(0,0,size,size);
        g.restore();
    }
    // Блик идёт под углом 112°. Пик блеска каждой искры следует за полосой света.
    function glitter(){
        const rng=cityRng(248891),dust=[],stars=[];
        for(let row=0;row<11;row++)for(let col=0;col<8;col++){
            const x=Math.round(58+col*52+rng()*43),y=Math.round(17+row*44+rng()*39);
            const r=rng()>.74?5+Math.round(rng()*6):1+Math.round(rng()*2);
            const a=+(r*.16).toFixed(1),b=+(r*.78).toFixed(1);
            const d='M'+x+' '+(y-r)+'Q'+(x+a)+' '+(y-a)+' '+(x+b)+' '+y+
              'Q'+(x+a)+' '+(y+a)+' '+x+' '+(y+r)+'Q'+(x-a)+' '+(y+a)+' '+(x-b)+' '+y+
              'Q'+(x-a)+' '+(y-a)+' '+x+' '+(y-r)+'Z';
            if(r<5){dust.push(d);continue}
            const t=(.5+(x+.404*(y-256))/size)*2.12;
            stars.push('<path style="--delay:'+(t-.55).toFixed(3)+'s" d="'+d+'"/>');
        }
        const points='<path class="gem-dust" d="'+dust.join('')+'"/>';
        return {points,stars:stars.join('')};
    }
    const flecks=glitter();
    function shine(canvas,mask,edge,ratio){
        let light=canvas.parentElement.querySelector('.gem-sheen');
        if(!ratio){light?.remove();return null}
        if(!light){
            light=document.createElement('span');light.className='gem-sheen';
            light.setAttribute('aria-hidden','true');
            const small=!!canvas.closest('.book');
            light.innerHTML=(small?'':'<canvas class="gem-lens" width="192" height="192"></canvas>')+
                '<svg viewBox="0 0 512 512">'+flecks.points+(small?'':flecks.stars)+'</svg>';
            canvas.after(light);
        }
        light.style.setProperty('--shape','url("'+mask.src+'")');
        const pct=n=>(100*n/size).toFixed(2)+'%';
        light.style.clipPath='polygon(0 100%,'+edge.map(([x,y])=>pct(x)+' '+pct(y+3)).join(',')+',100% 100%)';
        return light.querySelector('.gem-lens');
    }
    const facets=[];
    for(let j=0;j<points.length-1;j++){
        const l=points[j],r=points[j+1];
        for(let i=0;i<l.length-1;i++){
            if(j%2)facets.push([l[i],r[i],r[i+1]],[r[i+1],l[i],l[i+1]]);
            else facets.push([l[i],r[i],l[i+1]],[r[i+1],r[i],l[i+1]]);
        }
    }
    // У масок разная высота. Для последнего процента берём верхний срез с видимой шириной.
    const crownByMask=new WeakMap();
    function crown(mask){
        if(crownByMask.has(mask))return crownByMask.get(mask);
        const sample=document.createElement('canvas');
        sample.width=sample.height=96;
        const g=sample.getContext('2d',{willReadFrequently:true});
        g.drawImage(mask,0,0,96,96);
        const alpha=g.getImageData(0,0,96,96).data;
        let y=0;
        for(;y<48;y++){
            let span=0;
            for(let x=0;x<96;x++)if(alpha[4*(96*y+x)+3]>=128)span++;
            if(span>=10)break;
        }
        const top=y*size/96+14;
        crownByMask.set(mask,top);
        return top;
    }
    function paint(canvas,mask,art,ratio,tone){
        const g=canvas.getContext('2d');
        const pixels=canvas.closest('.book')?256:size;
        canvas.width=canvas.height=pixels;
        g.scale(pixels/size,pixels/size);
        g.fillStyle='#160f2e';g.fillRect(0,0,size,size);
        const grad=g.createLinearGradient(380,0,180,512);
        grad.addColorStop(0,tone);grad.addColorStop(.52,'#382759');grad.addColorStop(1,'#302859');
        g.globalAlpha=.23;g.fillStyle=grad;g.fillRect(0,0,size,size);g.globalAlpha=1;
        const random=cityRng(927121);
        const edge=[];
        const base=ratio>0?505-(505-crown(mask))*ratio:505;
        for(let x=0;x<=528;x+=24){
            edge.push([x,base+(random()-.5)*29+Math.sin(x*.027)*7]);
        }
        for(const tri of facets){
            const a=random();
            const colour=a<.39?'#09021e':a<.65?'#dcefff':a<.85?tone:'#84cfff';
            g.globalAlpha=(a<.39?.075:.038)+random()**3*.17;
            polygon(g,tri,colour,'#b1daff7d');
        }
        g.globalAlpha=1;
        const lens=shine(canvas,mask,edge,ratio);
        if(ratio>0&&art){
            frostArt(g,edge,art,tone,lens);
            g.save();g.beginPath();for(const [x,y] of edge)g.lineTo(x,y);
            g.lineJoin='round';g.lineCap='round';g.shadowColor='#69d9ff';g.shadowBlur=14*pixels/size;
            g.strokeStyle='#80e1ff80';g.lineWidth=9;g.stroke();
            g.strokeStyle='#e2ffff';g.lineWidth=2.6;g.stroke();
            for(const i of [6,9,13,16])gem(g,edge[i][0],edge[i][1]-4,i===9?14:10,'#4eafff');
            g.restore()
        }
        g.globalCompositeOperation='destination-in';g.drawImage(mask,0,0,size,size);
        g.globalCompositeOperation='source-over';canvas.dataset.drawn='true';
    }
    async function show(el,id,ratio=GemBook.ratio(id),preparing=false){
        const cv=el.querySelector('canvas.gem-art');
        if(!cv||ratio>=1)return;
        try{
            const [mask,art]=await Promise.all([fetchArt(id,false),ratio>0?fetchArt(id,true):null]);
            if(!preparing&&!cv.isConnected)return;
            paint(cv,mask,art,ratio,flightColor(qzTheme(id)));
        }catch{
            if(preparing||cv.isConnected)cv.classList.add('unavailable');
        }
    }
    return {show};
})();
