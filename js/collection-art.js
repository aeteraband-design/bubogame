// Предметы коллекций имеют отдельные id. Комплекты за пять финишей на три звезды остаются независимыми.
const collectionGear = (() => {
    const designs=window.relicLooks, gear=new Map(), images=new Map();
    const goldKeys=['city','harbour','forest','jungle','space','north'], themes=new Map();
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
    // Зубцы наклонены на 8° назад относительно обруча.
    const crownSide=iceDefs+`
        <path d="M2.717 48 25.245 56 19.189 28 41.969 48 52.535 13 66.797 42 82.186 23 83.570 47 93.331 39 88.000 64 Q50.000 62 15.000 83Z" fill="url(#ice)" stroke="#171e62" stroke-width="3.6"/>
        <path fill="#fff" d="M53.237 18 55.000 56 44.188 49Z M23.212 34 38.079 50 30.808 58Z M80.899 28 77.857 49 68.090 44Z M7.595 52 20.638 61 14.652 64Z"/>
        <path fill="#2860d9" d="M53.237 18 64.033 44 55.000 56Z M23.212 34 30.808 58 27.221 55Z M81.040 29 81.717 48 77.857 49Z"/>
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
        for(const key of [...FIGURE_TOPICS,...CITIES.map(c=>c.id)]){
            let item;
            if(key==='hp')item=wardrobe.hat.find(it=>it.id==='wizard');
            else if(key==='russian'||key==='music')item={name:key==='music'?'Светящиеся наушники':'Академическая шапочка',slot:'hat'};
            else if(key==='transport')item={name:'Шлем гонщика',slot:'hat'};
            else if(feathers[key]){
                const [name,...colors]=feathers[key];
                item={name,colors,ink:'#1a113f',spot:colors[1],slot:'plumage'};
            }else{
                const [name,slot,svg,profile,compactProfile]=designs[key];
                const side=profile?image('profile-'+key,profile):null;
                item={name,slot,sprite:image('look-'+key,svg),profile:side};
                if(compactProfile)item.compactProfile=image('compact-'+key,compactProfile);
            }
            if(key==='hp')item.slot='hat';
            else{
                item.id='treasure-'+key;
                item.exclusive=true;
                wardrobe[item.slot].push(item);
            }
            item.collection=key;
            gear.set(key,item);
            if(!hasTopicGear(key))continue;
            // У старых очков и оперения остаются их id и слоты в сохранённых образах.
            const name={space:'Шлем космонавта',math:'Кепка π',chem:'Кепка с атомом'}[key];
            if(name){
                item={id:'find-'+key,slot:'hat',name,exclusive:true,collection:key};
                wardrobe.hat.push(item);
            }
            if(key==='history'){
                item.name='Шлем легионера';
                delete item.sprite;
                delete item.profile;
            }
            themes.set(key,item);
        }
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
        if(g.silhouette){g.restore();return}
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
        }else if(key==='memes'||(item.slot==='hat'&&key!=='all')){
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
    // Чашки и боковые детали шлема занимают место стрелки на дужке.
    const coveredTemple=new Set(['dj','treasure-music','treasure-all','find-space','treasure-transport',
        'treasure-history','treasure-myth','treasure-logic','treasure-desert','hat-desert']);
    function worn(g,id){
        const key=id.slice(9),item=gear.get(key);
        const [x,y,size]=window.collectionFit?.[key] || positions[key] || (item.slot==='hat'?[-1,-17,24]:[2,-4,25]);
        const compact=item.compactProfile&&coveredTemple.has(owlLook.hat.id);
        const sprite=compact?item.compactProfile:item.profile||item.sprite;
        draw(g,item,x,y,size,performance.now()/1000,sprite);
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
    return {register,draw,worn,wing,goldKeys,gold:key=>goldKeys.includes(key)?gear.get(key):null,theme:key=>themes.get(key),get:key=>themes.get(key)||gear.get(key)};
})();

// Уникальные предметы рисуются в системе координат головы совы.
const uniqueArt=(()=>{
    function wizardHat(g){
        const ink='#1d0e35',dark='#582432',light='#ffcb81'
        function grad(y,a,b,c){let t=g.createLinearGradient(0,y,2,y+7);[a,b,c].forEach((v,i)=>t.addColorStop(i/2,v));return t}
        function p(d,f,b=ink,w=.82){let a=new Path2D(d);if(f){g.fillStyle=f;g.fill(a)}if(b){g.strokeStyle=b;g.lineWidth=w;g.stroke(a)}}
        g.lineJoin=g.lineCap='round'
        p('M-13 -10C-14 -13 -10 -14 -11 -16Q-12 -17 -10 -19L-8 -22Q-12 -21 -15 -23Q-16 -24 -14 -24C-10 -24 -7 -29 -4 -25L-1 -21Q1 -20 .4 -18L4 -13Z',grad(-24,'#e79a54','#b35c34','#743041'))
        p('M-14 -23.6Q-11 -22.9 -7 -25Q-8 -23 -11 -22.6Z','#ffbf75',null)
        p('M-8 -22Q-6 -23.4 -4.4 -23Q-6 -22.9 -7 -21Z','#773137',null)
        function shade(x,y,dx,dy,...colors){let t=g.createLinearGradient(x,y,x+dx,y+dy);colors.forEach((v,i)=>t.addColorStop(i/(colors.length-1),v));return t}
        p('M-9.83 -19.38Q-7.7 -22.96 -3.64 -19.45Q-7.8 -21.2 -9.83 -19.38Z',shade(-7,-21.8,0,2.1,'#8e422600','#ffbe71','#b45a38'),null)
        p('M-9.98 -19.46Q-8.5 -18 -3.1 -18.65Q-8.4 -16.3 -9.98 -19.46ZM-2.7 -18.68Q-.8 -20 -.68 -19.9Q-.24 -18.56 -2.7 -18.68Z',shade(-6,-19.2,0,1.8,'#512137','#8b392e','#f2a05c'),null)
        p('M-3.64 -20.64Q-3.26 -19.98 -2.86 -19.7Q-2.76 -21.57 -2.07 -21.66Q-3.14 -21.5 -3.64 -20.64Z','#813631',null)
        p('M-9.9 -19.3C-8.2 -21 -6.2 -20.6 -3.2 -18.6Q-7 -17 -9.9 -19.3ZM-2.6 -18.8Q-2.4 -20.8 -1.55 -21.2Q.4 -19.2 -2.6 -18.8Z',shade(-7,-20.3,-.24,2.55,'#361b28','#40202a','#50232b','#77372e'),null)
        p('M-8.92 -20.42Q-7.32 -21.48 -4.59 -19.98M-3.1 -20Q-2.9 -21.1 -2.3 -21.6',null,'#ffbe7b',.32)
        p('M-10.4 -16Q-7.6 -18 -5.2 -17.25Q-8.5 -16.9 -10.4 -15Z','#df874e',null)
        p('M-9.9 -19.3C-8.2 -21 -6.2 -20.6 -3.2 -18.6Q-7.8 -20.42 -9.9 -19.3Z','#2e1625',null)
        p('M-9.48 -18.62Q-7.86 -17.51 -5.76 -17.92Q-8.1 -17 -9.48 -18.62Z','#f4ac6a',null)
        p('M-2.69 -18.56Q-1.6 -18.9 -.96 -19.68Q-1.2 -18.69 -2.69 -18.56Z','#d6834e',null)
        p('M-10.38 -16.81Q-9.54 -17.84 -8.13 -17.36Q-9.65 -17.39 -10.38 -16.81Z','#753035',null)
        p('M-6.64 -16.18Q-4 -17.27 -3.41 -18.47L-2.64 -17.82Q-4.01 -17.01 -6.64 -16.18Z',shade(-4,-18.48,.5,1.5,'#ffb96e','#cf7344','#833831'),null)
        p('M-7.85 -15.75Q-4.1 -13.1 -2.13 -15.1L.18 -17.5Q-3.52 -14.82 -7.85 -15.75Z',shade(-4,-16.4,.4,2.1,'#3a1625','#75302c','#dc854e'),null)
        p('M-7.85 -15.75C-6.7 -16.35 -5.3 -15.95 -4.25 -16.49C-2.95 -17.18 -1.75 -17.86 .18 -17.5C-1.6 -16.84 -2.02 -14.78 -4.15 -14.88Q-6.35 -15.13 -7.85 -15.75Z',shade(-4.3,-16.55,.45,1.7,'#301625','#3c1b28','#58252e','#90432f'),null)
        p('M-7.7 -16.26Q-6 -16.45 -5.1 -16.7M-6.3 -14.9Q-5.35 -14.55 -4.74 -14.55',null,'#e99858',.29)
        p('M-14 -10Q-4 -16 4 -14Q8 -13 10 -15C12 -14 10 -10 6 -10.6Q-3 -12.6 -12.6 -6.3Q-17 -4 -18 -9Q-18 -10 -17 -9Q-16 -8 -14 -10Z',grad(-15,'#ffb661','#b75d36','#743041'))
        p('M-13 -9Q-9 -11.5 -6 -12',null,light,.62)
    }
    function hat(g,key){
        g.save();g.lineJoin=g.lineCap='round'
        const ink='#1d0e35',sun='#ffce42',milk='#fff8dc',cyan='#75ffff',pink='#ff5a78'
        function grad(a,b,y=-21,h=10){let f=g.createLinearGradient(-5,y,-3,y+h);f.addColorStop(0,a);f.addColorStop(1,b);return f}
        const blue=grad('#638cda','#142559'),gold=grad('#fff496','#ff9d21',-16,6),red=grad('#ff7b51','#b51649'),teal=grad('#72ffda','#018799'),purple=grad('#ce93ff','#6334bc'),white=grad('#fffefa','#a5bdee'),black=grad('#526489','#151333')
        function p(d,f,b=ink,w=.78){let a=typeof d==='string'?new Path2D(d):d;if(f){g.fillStyle=f;g.fill(a)}if(b){g.strokeStyle=b;g.lineWidth=w;g.stroke(a)}}
        function l(d,b=milk,w=.52){p(d,null,b,w)}
        function e(x,y,r,f,b=ink,w=.5,ry=r){let a=new Path2D();a.ellipse(x,y,r,ry,0,0,7);p(a,f,b,w)}
        if(key==='transport'){
            p('M-12.65 -5.3C-16 -14 -10 -21.3 -2.35 -21Q5 -21.3 8.3 -14L6.9 -11.2Q-3.6 -12.1 -7 -5.5Z',red)
            p('M-12.98 -11.6Q-10 -19.6 -2.5 -20.6L.7 -20.33Q-8 -17 -11 -9Z',milk,null)
            p('M-5 -14Q1 -17.7 7.4 -15.86L9 -12Q-1.1 -11.9 -5 -9.45Z',black,ink,.72)
            l('M-2.6 -13.75Q1.5 -15.3 5.5 -14.89',cyan,.65)
            e(-5,-11.66,1.52,white);e(-5,-11.66,.56,ink,null)
            for(let k=0;k<4;k++)p('M'+(-12.2+1.12*k)+' '+(-8.4-.35*k+(k%2)*1.12)+'l1.12 -.35 .35 1.12 -1.12 .35Z',milk,null)
        }
        const steel=grad('#edffff','#68a5d9'),brass=grad('#fff29d','#e88820',-19,9),wine=grad('#ff7656','#a20f42',-26,11)
        function star(x,y,r){g.save();g.translate(x,y);g.scale(r,r);p('M0 -1Q.1 -.1 .85 0Q.1 .1 0 1Q-.1 .1 -.85 0Q-.1 -.1 0 -1Z',milk,null);g.restore()}
        if(key==='space'){
            p('M-12.9 -8.13C-17.38 -15.36 -10.5 -22.86 -1.15 -22.2C3.85 -21.94 7.08 -19.03 9.18 -15.15L-4.4 -14.42L-5.26 -10.2L-9 -9.7L-12.9 -8.13Z',white)
            p('M-14 -14L-16.32 -14.19V-7.6L-13.32 -7Z',teal)
            e(-9.57,-9.7,4.55,steel,ink,.76);e(-9.57,-9.7,3.01,blue);e(-9.57,-9.7,1.72,cyan,null)
            l('M-10.61 -15.64Q-8.55 -19.04 -5.62 -19.54',milk,.91)
            l('M-12.92 -16.3L-15.35 -21.35',ink,.8);e(-15.53,-21.65,1.31,red)
        }else if(key==='history'){
            p('M-14.41 -13.27C-16.7 -22.84 -6.6 -29.72 3.5 -25.22L3.43 -23.76L5 -24.21Q7.74 -22.62 8.44 -20.48L4.49 -17.48Q-5.8 -23.35 -10.82 -13.18Z',wine)
            l('M-13.57 -16.02L-11.34 -15.79M-12.48 -19.67L-9.83 -18.33M-9.47 -23.04L-7.9 -20.17M-4.39 -24.51L-3.98 -21.23M1.3 -24.32L.5 -21.44M5.16 -22.07L3.62 -20.4','#a22045',.64)
            l('M-11.35 -21.86Q-7.57 -26.44 -1.42 -25.62','#ffc797',.75)
            p('M-9.94 -15.7Q-5 -22.82 3.66 -18.98L2.5 -16Z',brass)
            p('M-13.11 -6.68Q-12.52 -18.64 -2.17 -18.93Q7.05 -19.31 8.75 -11.83Q2.27 -12 -3 -9.4L-9.81 -7.17Z',brass)
            l('M-10.57 -11.26Q-8.38 -16 -3.91 -16.95',milk,.96)
            p('M-14.43 -7.38Q-9.52 -9.72 -4 -12Q4.38 -16.52 10.76 -11.02L9.22 -10.44Q3 -12.91 -.81 -8.89L-6.3 -6.54L-14.74 -4.43L-16 -5.18Z',gold)
            l('M-2.3 -11.89Q2 -13.94 6.46 -12.44M-13.48 -6.33L-9.4 -7.55',milk,.57)
            p('M-7.33 -8.67L-4.1 -9.55Q-.92 -10.38 1.86 -10.86L.29 -4.09L-1.42 -1.41L-4.98 -.65L-7.08 -3.1Z',grad('#ffca62','#a04919',-8,7))
            p('M-5.73 -6.97L-2.37 -8.11L-2.72 -3.09L-4.65 -2.04L-5.66 -3.2Z',grad('#fff7ab','#ffb627',-7,5),'#893e27',.37)
            l('M-5.04 -5.41L-4.95 -3.42L-4.46 -2.93',milk,.43)
            g.save();g.translate(-5.43,-8.66)
            e(0,0,3.37,grad('#fff497','#b45b20',-3,6),ink,.72)
            g.rotate(-.16)
            p('M0 -2.41L2.11 0L0 2.37L-2.11 0Z','#a785ff',ink,.48)
            p('M0 -2.04L-.1 .04L-1.74 0Z','#fff6fe',null)
            p('M-.1 .04L1.77 0L0 1.99Z','#48208f',null)
            p('M-.1 .04L-1.74 0L0 1.99Z','#7c4cce',null)
            g.restore();star(-7.49,-10.96,1.31)
        }
        g.restore()}
    function visor(g){
        g.save();g.lineCap=g.lineJoin='round'
        const ink='#1d0e35',ice='#a9ffff'
        function path(d,f,b=ink,w=.78){let a=new Path2D(d);if(f){g.fillStyle=f;g.fill(a)}if(b){g.strokeStyle=b;g.lineWidth=w;g.stroke(a)}}
        function line(d,b,w){path(d,null,b,w)}
        function star(x,y,r){g.save();g.translate(x,y);g.scale(r,r);path('M0 -1Q.1 -.1 .85 0Q.1 .1 0 1Q-.1 .1 -.85 0Q-.1 -.1 0 -1Z','#ffffea',null);g.restore()}
        let d='M-4.08 -7.9C-3.82 -13.27 -1.45 -17.87 3.89 -17.39C7.19 -17.08 9.77 -15.5 11.295 -12.27C12.56 -9.59 13.34 -7.19 13.34 -4.78Q6 -4.26 -3.12 -5.46Q-4.03 -5.74 -4.08 -7.9Z'
        let f=g.createLinearGradient(0,-17.5,1,3)
        for(let [n,color] of [[0,'#427de1'],[.29,'#1c2166'],[.39,'#27397ba8'],[.64,'#398ceb42'],[1,'#71ffff96']])f.addColorStop(n,color)
        path(d,f,ink,.78)
        line('M-2.37 -11.55Q-.93 -16.04 3.15 -16.12',ice,.76)
        star(6.91,-12.58,1.52);star(2.49,-12.38,.75)
        line('M-1.76 -6.09Q4 -5.39 11.8 -5.49',ice,.32)
        g.restore()}
    function capArt(g,key){
        g.save();g.lineJoin=g.lineCap='round'
        const ink='#1d0e35',sun='#ffce42',milk='#fff8dc',cyan='#75ffff',pink='#ff5a78'
        function grad(a,b,y=-21,h=10){let f=g.createLinearGradient(-5,y,-3,y+h);f.addColorStop(0,a);f.addColorStop(1,b);return f}
        const blue=grad('#638cda','#142559'),gold=grad('#fff496','#ff9d21',-16,6),red=grad('#ff7b51','#b51649'),teal=grad('#72ffda','#018799'),purple=grad('#ce93ff','#6334bc'),white=grad('#fffefa','#a5bdee'),black=grad('#526489','#151333')
        function p(d,f,b=ink,w=.78){let a=typeof d==='string'?new Path2D(d):d;if(f){g.fillStyle=f;g.fill(a)}if(b){g.strokeStyle=b;g.lineWidth=w;g.stroke(a)}}
        function l(d,b=milk,w=.52){p(d,null,b,w)}
        function e(x,y,r,f,b=ink,w=.5,ry=r){let a=new Path2D();a.ellipse(x,y,r,ry,0,0,7);p(a,f,b,w)}
        const cap='M-11.18 -6.68C-14.9 -14.55 -9.72 -21.17 -3.4 -21.25Q4.2 -21.72 5.2 -11.52Q-3.1 -12.45 -11.18 -6.68Z'
        function crown(f){p(cap,f);l('M-10.43 -12.26Q-10.21 -17.08 -6.4 -18.84','#ffffffaf',.84)}
        function atom(){
            g.save();g.translate(-2.2,-16.01);g.rotate(-.27)
            for(let j=0;j<3;j++){g.save();g.rotate(j*Math.PI/3);e(0,0,4.89,null,'#191743',1.09,1.67);e(0,0,4.89,null,j===0?sun:cyan,.52,1.67);e(4.79,.16,.71,milk,ink,.24);g.restore()}
            e(0,0,1.48,pink,ink,.47);e(-.28,-.38,.42,milk,null);g.restore()}
        if(key==='chem'){e(-4.3,-21.04,1.15,teal,ink,.55,1)
            crown(grad('#4968bc','#181849'))
            l('M-4.1 -20.91Q-8.6 -17.9 -7.52 -10.26','#212048',.54)
            p('M-10.95 -7Q-5.8 -12.1 3.8 -13.1Q9.14 -13.7 11.6 -11.68Q12.7 -10.42 10.77 -10.25Q.14 -12.8 -10.95 -7Z',teal,ink,.72)
            l('M3.3 -12.3Q7 -12.77 9.2 -11.84',cyan,.48)
            g.save();g.translate(.88,-1.87);g.scale(.92,.92);atom();g.restore()
        }else if(key==='math'){
            e(-4.42,-21.01,1.44,gold,ink,.62,1.05);crown(grad('#ff7456','#b61948'))
            l('M-4 -20.83Q-8 -16.6 -6.6 -10.36','#8e1940',.46)
            p('M-8.8 -8.2Q2 -15.2 10.06 -12.63Q12.4 -11.66 11.6 -10.52Q11.1 -9.94 8.66 -10.47Q2 -12.1 -8.8 -8.2Z',blue,ink,.71)
            l('M3.3 -12.28Q7 -12.68 9.26 -11.91','#9fcdff',.46)
            g.save();g.translate(-.86,-16.45);g.rotate(-.19)
            let pi='M-3.28 -1.12Q-2.86 -2.02 -1.8 -2.02H2.93M-1.24 -1.67Q-1.26 .92 -2.06 2.45M.99 -1.66V1.46Q1.14 2.87 2.85 1.8'
            l(pi,'#711332',2.03);l(pi,milk,1.24);g.restore()
        }
        g.restore()}
    function draw(g,id,standalone){
        if(id!=='wizard'&&!id.startsWith('treasure-')&&!id.startsWith('find-'))return false
        g.save()
        switch(id){
            case 'wizard':wizardHat(g);break
            case 'treasure-history':hat(g,'history');break
            case 'treasure-transport':g.translate(-12.65,-5.3);g.rotate(.042);g.translate(12.65,5.3);hat(g,'transport');break
            case 'find-space':
                g.save();g.translate(1.34,2.38);g.rotate(.052);hat(g,'space');g.restore()
            if(standalone)visor(g)
            break
            case 'find-math':capArt(g,'math');break
            case 'find-chem':capArt(g,'chem');break
            case 'treasure-phys':
                g.translate(4.43,-10.48);g.rotate(.128);g.translate(-5.84,10.48)
                collectionGear.worn(g,id);break
            case 'treasure-food':
                g.translate(-10,-8);g.rotate(3.5*Math.PI/180);g.translate(10,8)
                g.translate(-1,-23);g.rotate(7*Math.PI/180);g.translate(1,23)
                g.drawImage(collectionGear.get('food').profile,-13.9,-26.55,21,21);break
            case 'treasure-north':
                g.translate(7.05,-10.95);g.rotate(6*Math.PI/180);g.translate(-7.05,10.95)
                collectionGear.worn(g,id);break
            case 'treasure-humor':
                g.translate(7.19,-10.58);g.rotate(7.5*Math.PI/180);g.translate(-7.19,10.58)
                collectionGear.worn(g,id);break
            default:g.restore();return false
        }
        g.restore();return true
    }
    return {draw,visor}
})();
