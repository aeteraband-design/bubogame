// Предметы коллекций имеют отдельные id. Комплекты за 12 звёзд остаются независимыми.
const collectionGear = (() => {
    const sets=window.relicArtSets, designs=window.relicLooks, gear=new Map(), images=new Map();
    const feathers={
        space:['Оперение «Млечный Путь»','#44dbff','#3935ad','#100c40','#702cd1'],
        math:['Оперение с формулами','#ffe1f1','#f451aa','#892071','#fff1fd'],
        city:['Неоновое оперение','#82fff8','#5044d3','#211164','#ff5beb'],
        harbour:['Кибернетическое оперение','#a3fffd','#2079b6','#0c193e','#59ffe6'],
        forest:['Магическое оперение','#e3baff','#7333d6','#240949','#392188'],
        jungle:['Радужное оперение','#ffff91','#04cdaa','#6540e7','#ff6572']
    };
    const iceDefs=`<defs>
        <linearGradient id="ice" x2=".15" y2="1"><stop stop-color="#fff"/><stop offset=".43" stop-color="#8efaff"/><stop offset="1" stop-color="#3360ea"/></linearGradient></defs>`;
    const crownSide=iceDefs+`
        <path d="M6 48 26 56 24 28 43 48 58 13 68 42 86 23 84 47 95 39 88 64 Q50 62 15 83Z" fill="url(#ice)" stroke="#171e62" stroke-width="3.6"/>
        <path fill="#fff" d="M58 18 55 56 45 49Z M27 34 39 50 31 58Z M84 28 78 49 69 44Z M10 52 21 61 15 64Z"/>
        <path fill="#2860d9" d="M58 18 65 44 55 56Z M27 34 31 58 28 55Z M84 29 82 48 78 49Z"/>
        <path d="M12 69 Q47 46 89 51L88 64Q49 63 15 83Z" fill="url(#ice)" stroke="#171e62" stroke-width="3.3"/>
        <path d="M16 71Q49 52 86 54" stroke="#fff" stroke-width="2.2" fill="none"/>
        <path d="M64 34 78 53 66 70 48 58Z" fill="#70faff" stroke="#17225e" stroke-width="3"/>
        <path d="M64 38 63 55 52 57Z" fill="white"/><path d="M63 55 74 53 66 67 52 57Z" fill="#2a66ce"/><path d="M63 55 74 53 66 67Z" fill="#164099"/>
        <path fill="#ffffdb" d="M40 47 42 55 49 57 42 59 40 66 38 59 31 57 38 55Z"/>`;
    const crownFront=iceDefs+`
        <g stroke="#171e62" stroke-width="3.5">
          <path d="M12 73L6 34L24 48L27 25L40 44L50 12L60 44L73 25L76 48L94 34L88 73Z" fill="url(#ice)"/>
          <path d="M11 62Q50 54 89 62L87 79Q50 71 13 79Z" fill="url(#ice)"/>
          <path d="M50 44L64 65L50 83L36 65Z" fill="#68faff"/>
        </g>
        <path d="M50 48L39 65H50ZM50 20L43 44L50 39ZM29 32L29 47L36 45ZM71 32L64 45L71 47Z" fill="white"/>
        <path d="M50 65H61L50 80L39 65Z" fill="#2066cc"/>`;
    designs.north=['Ледяная корона','hat',crownFront,crownSide];
    function image(key,svg) {
        if(!images.has(key)){
            const im=new Image();
            im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 100 100" stroke-linejoin="round" stroke-linecap="round">'+svg+'</svg>');
            images.set(key,im);
        }
        return images.get(key);
    }
    function register(wardrobe){
        for(const key of [...FLIGHT_TOPICS,...CITIES.map(c=>c.id)]){
            let item;
            if(key==='hp')item=wardrobe.hat.find(it=>it.id==='wizard');
            else if(key==='russian'||key==='music')item={name:key==='music'?'Светящиеся наушники':'Академическая шапочка',slot:'hat'};
            else if(feathers[key]){
                const [name,...colors]=feathers[key];
                item={name,colors,ink:'#1a113f',spot:colors[1],slot:'plumage'};
            }else{
                const [name,slot,svg,profile]=designs[key];
                const side=profile?image('profile-'+key,profile):null;
                item={name,slot,sprite:image('look-'+key,svg),profile:side};
            }
            if(key==='hp')item.slot='hat';
            else{
                item.id='treasure-'+key;
                item.exclusive=true;
                wardrobe[item.slot].push(item);
            }
            item.collection=key;
            gear.set(key,item);
        }
    }
    function sprite(key,i){return image(key+i,sets[key][i][2])}
    function award(key){
        const p=pfGet();
        if(!p||route.flights[key].relics!==127||tutorialSession)return;
        const city=CITIES.find(c=>c.topics.includes(key));
        const ids=[gear.get(key).id];
        if(city.topics.every(id=>route.flights[id].relics===127))ids.push(gear.get(city.id).id);
        if(receiveClothes(p,ids)){pfStore(PF_KEY,p);pfPlateSync()}
    }
    const sparkleAt={
        sport:[26,-5],geo:[17,5],logic:[-2,-16],desert:[-5,4],food:[7,15],
        history:[18,-7],north:[1,9],nature:[12,10],myth:[0,15],transport:[28,-7]
    };
    function draw(g,item,x,y,size,clock=0,im=item.sprite){
        if(!im?.naturalWidth)return;
        g.save();
        g.translate(x,y);
        g.scale(size/100,size/100);
        g.drawImage(im,-50,-50,100,100);
        const t=clock*3, key=item.collection, side=im===item.profile;
        if(key==='series'){
            const screens=side?[[51,39,34,16]]:[[11,42,28,14],[61,42,28,14]];
            for(const [x,y,w,h] of screens){
                g.save();g.translate(x-50,y-50);
                g.beginPath();g.rect(0,0,w,h);g.clip();
                for(let k=0;k<3;k++){
                    g.fillStyle=['#ff88ff9a','#9effff98','#ffffffbb'][k];
                    g.fillRect(((Math.floor(t*4)+k*13)%(w+10))-10,h*(.18+.31*k),w*.42,1.3);
                }
                g.restore();
            }
        }else if(key==='memes'||item.slot==='hat'){
            const r=1.5+1.5*Math.sin(t);
            const [dx,dy]=key==='memes'?(side?[31,-22]:[6,-22])
                :side && key!=='logic' && key!=='geo' && key!=='food' && key!=='desert'?[22,-13]
                :sparkleAt[key]||[22,-13];
            g.translate(dx,dy);g.fillStyle='#fffee3';
            g.scale(r,r);
            g.beginPath();g.moveTo(0,-1.7);g.lineTo(.25,-.25);g.lineTo(1.3,0);
            g.lineTo(.25,.25);g.lineTo(0,1.7);g.lineTo(-.25,.25);g.lineTo(-1.3,0);g.lineTo(-.25,-.25);g.fill();
        }
        g.restore();
    }
    function worn(g,id){
        const key=id.slice(9),item=gear.get(key);
        const [x,y,size]=window.collectionFit?.[key] || positions[key] || (item.slot==='hat'?[-1,-17,24]:[2,-4,25]);
        draw(g,item,x,y,size,performance.now()/1000,item.profile||item.sprite);
    }
    const positions={north:[-1.5,-14.1,22.5],food:[-.35,-16.3,21.4],geo:[-1,-18.3,28],cartoons:[0,-16,26],humor:[0,-16,29]};
    const rainbow=[
        new Path2D('M-12 1 Q-6 -2 3 -1.6 Q-5 .3 -12 1'),
        new Path2D('M-11 2.4 Q-4 -.6 4 -.6 Q-2 2 -11 2.4'),
        new Path2D('M-8 3.8 Q-1 1 4 .9 Q1 3.7 -8 3.8')];
    const stripe=new Path2D('M-12 1 Q-5 -2 4 -1 M-10 2 Q-4 .2 3 1 M-6 3 Q-1 2 2 3');
    const circuit=new Path2D('M-12 2 L-7 1 -5 -1 1 -1 M-7 3 L-3 2 -1 .5 4 .5 M-1 3 L2 2');
    const crescent=new Path2D('M.65 -1.84A1.95 1.95 0 1 0 1.9 .46Q.84 1.18 -.02 .21Q-.7 -.8 .65 -1.84Z');
    const galaxy=new Path2D('M-11.5 1.85C-6.2 2.7 -5.3 -1.55 -1 -.75Q.6 -.4 -2.8 .4M3.3 -1.3C.4 1 -3.2 3.2 -5 1.65Q-6.1 .65 -2.8 .4');
    const twinkle=new Path2D('M0 -1.25Q.1 -.1 1 0Q.1 .1 0 1.25Q-.1 .1 -1 0Q-.1 -.1 0 -1.25');
    function wing(g,key){
        g.save();
        g.lineWidth=.63;g.lineCap='round';g.strokeStyle='#92fff9';
        if(key==='space'){
            for(const [w,c] of [[2.2,'#8954ff88'],[1.36,'#d764ffc0'],[.65,'#86eaff'],[.24,'#fff']]){
                g.strokeStyle=c;g.lineWidth=w;g.stroke(galaxy);
            }
            for(const [x,y,r] of [[-9,.1,.76],[-6.9,2.55,.46],[-2.8,.4,1.32],[1.2,2,.82],[3.3,.5,.5],[-5.7,-1.3,.46],[-7.6,.05,.22],[-10.5,1.15,.24],[-4.3,2.9,.26],[.4,1.56,.25],[2.25,1.55,.22],[-1.3,-1.64,.27]]){
                g.save();g.translate(x,y);g.scale(r,r);g.fillStyle='#fffee4';g.fill(twinkle);g.restore();
            }
        }else if(key==='math'){
            g.translate(-3.3,.76);g.rotate(-.1);
            g.strokeStyle='#651344';g.lineWidth=.78;g.fillStyle='#fffaff';
            g.font='bold 3.35px sans-serif';g.textAlign='center';
            g.strokeText('a²+b²=c²',0,1.15,13.7);g.fillText('a²+b²=c²',0,1.15,13.7);
        }else if(key==='forest'){
            const t=performance.now()*.003;
            g.save();g.translate(-3.35,.76);g.rotate(-.16);
            const moon=g.createLinearGradient(0,-2,0,2);
            moon.addColorStop(0,'#fffada');moon.addColorStop(1,'#ffb733');
            g.fillStyle=moon;g.fill(crescent);g.restore();
            for(const [x,y,size] of [[-9.75,1.22,.42],[-7.55,.18,.84],[-6.85,1.8,.4],[-2.15,-.25,.52],[.55,1.68,.94],[2.43,-.45,.49]]){
                const r=size*(1+.12*Math.sin(t+x));
                g.save();g.translate(x,y);g.scale(r,r);
                g.fillStyle=size>.7?'#ffdb68':'#fffae5';g.fill(twinkle);g.restore();
            }
        }else if(key==='harbour'){
            g.stroke(circuit);g.fillStyle='#fff';for(const [x,y] of [[1,-1],[-7,3],[2,2]]){g.beginPath();g.arc(x,y,.76,0,Math.PI*2);g.fill()}
        }else{
            if(key==='jungle'){
                rainbow.forEach((v,i)=>{
                    g.fillStyle=['#fff072','#ff8771','#a255ff'][i];g.fill(v);
                    g.strokeStyle=['#fc9e27','#fd4a81','#5926d6'][i];g.lineWidth=.25;g.stroke(v)
                });
                g.restore();return;
            }
            const grad=g.createLinearGradient(-10,1,3,1);
            const colors=['#ff5dfd','#fbebff','#00eaff'];
            colors.forEach((v,i)=>grad.addColorStop(i/(colors.length-1),v));
            g.lineWidth=1.35;g.strokeStyle='#5e28c0';g.stroke(stripe);
            g.lineWidth=.7;g.strokeStyle=grad;g.stroke(stripe);
        }
        g.restore();
    }
    return {register,award,draw,worn,wing,sprite,sets,get:key=>gear.get(key)};
})();
