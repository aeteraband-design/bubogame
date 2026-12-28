// Внешность хранится вместе с профилем. В полёте используем готовую палитру без чтения хранилища.
const LOOKS = {
    plumage: [
        { id:'classic', name:'Классика', ink:'#1D0542', spot:'#481387', colors:['#9248FB','#6A20D4','#30066B','#9A46FF'] },
        { id:'lagoon', name:'Лагуна', ink:'#03243E', spot:'#065973', price:450, level:3, colors:['#71FFED','#03A9BB','#09336A','#2BFFF3'] },
        { id:'berry', name:'Малина', ink:'#390E32', spot:'#8D1C53', price:850, level:6, colors:['#FF94CA','#E42A82','#670D56','#FF92D6'] },
        { id:'dawn', name:'Заря', ink:'#47142C', spot:'#983930', goal:'wins', count:1, reward:'Победи в городе', colors:['#FFF48C','#FF8A1C','#AE2250','#FFE672'] }
    ],
    hat: [
        { id:'bare', name:'Без шапки' },
        { id:'cap', name:'Зефир', price:100, level:2 },
        { id:'dj', name:'Диджей', exclusive:true,wardrobeOnly:true },
        { id:'crown', name:'Корона', annual:true,wardrobeOnly:true }
    ],
    glasses: [
        { id:'clear', name:'Без очков' },
        { id:'pilot', name:'Пилот', price:75, level:1 },
        { id:'sunset', name:'Закат', price:125, level:4 },
        { id:'scholar', name:'Знаток', goal:'qzOk', count:100, reward:'Верные ответы в полёте и Блице' }
    ]
};
// Комплекты карт не продаются. Для сохранения используем постоянные id карты,
// а не её место в маршруте. Оперение и головной убор можно сочетать отдельно.
const MAP_LOOKS = [
    ['city','Неон','Федора','#ba9dff','#5135c5','#130943','#43edff','#271263','#05c2ff'],
    ['harbour','Капитан','Фуражка','#84daff','#256ab5','#0b2346','#54ffff','#0d2044','#017ab1'],
    ['north','Аврора','Льдинки','#dbfffd','#04bab7','#343691','#b9ffff','#162960','#7852e8'],
    ['forest','Лесной страж','Лесник','#e4fd94','#5fa537','#123c44','#deff87','#1e331f','#597225'],
    ['jungle','Солнечное перо','Перья','#ffdd68','#ff605a','#912057','#ffbe65','#4f0e2b','#ffa326'],
    ['desert','Фараон','Немес','#ffd883','#db833f','#612649','#fff79e','#381435','#efb22d']
].map(([id,name,hat,a,b,c,d,ink,spot])=>({
    city:CITIES.find(city=>city.id===id), name,
    plumage:{id:'coat-'+id, name, ink, spot, colors:[a,b,c,d], map:id},
    hat:{id:'hat-'+id, name:hat, map:id}
}));
const HAIR_COLORS = {
    coral:['Коралл','#ff475f','#ffb467','#af1060','#490e28'],
    gold: ['Янтарь','#ef923b','#ffe49a','#c04326','#4c210b'],
    mint: ['Мята','#21dfae','#baffdd','#00757e','#033637'],
    ice:  ['Лёд','#19d9f4','#92faff','#2654cc','#042749'],
    lilac:['Сирень','#a166ff','#efd1ff','#5818ba','#270950'],
    rose: ['Роза','#ff61af','#ffcfed','#a1156e','#470e35'],
    silver:['Серебро','#d2d2d2','#ffffff','#818181','#494949']
};
function hairStyle(id,name,tone,shape,shine){return {id,name,tone,shape:new Path2D(shape),shine:new Path2D(shine)};}
const fringe=hairStyle('short','Мягкий срез','mint','M-12.15 -8.15Q-13.7 -8 -13.26 -9.83Q-12.43 -13.35 -10 -15.5C-3 -21.5 6 -18.8 8.15 -10.18L3.23 -11.05L1.48 -13.46L1.4 -10.7Q-5 -10.3 -12.15 -8.15Z','M-11 -10.44Q-9 -15 -4 -16M.5 -16Q3 -15.3 4.32 -13.43')
const back={...fringe}
for(const key of ['shape','shine']){back[key]=new Path2D();back[key].addPath(fringe[key],new DOMMatrix().translate(2.53,0))}
LOOKS.hair=[
        {id:'natural',name:'Классика'},
        {id:'mohawk',name:'Ирокез',tone:'coral',
            shape:new Path2D('M-11 -7L-13 -12L-8 -11L-12 -16.3L-5.7 -14.6L-8.3 -20.6L-2 -17.3L-2 -23.5Q6 -19.8 6 -9Q1 -12 -3 -9.5Q-7 -7 -11 -7Z'),
            shine:new Path2D('M-.6 -20.9 Q2.8 -18.4 3.8 -14.9 M-5.7 -18 L-3.1 -15.5 M-9 -14.3 L-7 -12.8')},
    hairStyle('pomp','Помпадур','gold','M-11 -7Q-10 -15 -3 -18C4 -21 12 -20.5 12 -14.6C12 -10.1 7 -9.3 5.2 -10.8Q1 -11.2 -4 -9.45Q-8 -7.5 -11 -7Z','M-6 -14.1Q0 -19.3 7 -17.5M7 -13.1Q10 -12 9.7 -15'),
    hairStyle('swift','На скорости','ice','M-10.9 -6.7Q-15 -7 -17 -11L-11.4 -10.9Q-16 -12.3 -18 -16.3L-10 -14.6Q-13 -16.3 -14 -20.4C-8 -17.6 2 -21 5.5 -11.2Q-1 -12.4 -10.9 -6.7Z','M-10.2 -17.1Q-2.6 -16.9 .1 -14.8M-13.6 -14L-8 -13M-13.3 -9.5L-11.3 -9.3'),
    {...back,price:75,level:1},
    {...hairStyle('cloud','Кудри','rose','M-11 -6.6C-16 -6 -17 -12 -13 -13.7C-15 -17 -11 -20 -8 -18.8C-7 -23 -1 -23 1 -19.4C5 -21 8 -18 7 -15.5C11.3 -14.8 9 -9.4 5.3 -10.6Q1 -12.5 -2 -10.5Q-4 -8 -6.4 -9Q-8 -6 -11 -6.6Z','M-12 -15Q-11.8 -17.5 -9.4 -17.1M-6 -18.5Q-4.8 -21 -2.4 -19.7M1 -17Q3 -18.8 4.65 -17M-9 -11Q-8 -13.7 -5.7 -13.2'),price:125,level:4}
];
LOOKS.hat.splice(2,0,
    {id:'bowler',name:'Котелок',styleNo:2,price:125,level:3},
    {id:'boater',name:'Канотье',styleNo:3,price:150,level:5},
    {id:'fez',name:'Феска',styleNo:4,price:200,level:7},
    {id:'topHat',name:'Цилиндр',styleNo:1,price:250,level:9});
LOOKS.glasses.splice(2,0,{id:'frame0',name:'Лагуна',price:100,level:2});
LOOKS.glasses.splice(4,0,{id:'frame1',name:'Сердце',price:150,level:6},{id:'frame2',name:'Звёзды',price:200,level:8});
LOOKS.neck=[{id:'noNeck',name:'Снять'}, ...['Галстук','Бабочка'].flatMap((label,bow)=>
    [50,75,100,125,150].map((price,i)=>({id:(bow?'bow':'tie')+(i+1),name:label+' '+(i+1),styleNo:i+1,bow:!!bow,price,level:[3,4,5,7,9][i]})))];
LOOKS.pants=[{id:'noPants',name:'Без брюк'},...['Полосатые','Спортивные','Джинсы','Карго','Клетчатые'].map((name,i)=>
    ({id:'pants'+i,name,styleNo:[1,3,2,4,5][i],price:[100,125,150,200,250][i],level:[4,5,6,8,10][i]}))];
LOOKS.shoes=[{id:'noShoes',name:'Без обуви'},...['Сандалии','Кеды','Кроссовки','Ботинки','Туфли'].map((name,i)=>
    ({id:'shoes'+i,name,styleNo:i+1,price:[75,100,125,150,200][i],level:[5,6,7,8,10][i]}))];
const WARDROBE = {
    hair:LOOKS.hair,neck:LOOKS.neck,pants:LOOKS.pants,shoes:LOOKS.shoes,
    plumage:LOOKS.plumage.concat(MAP_LOOKS.map(set=>set.plumage),{id:'diamond',name:'Алмазное',exclusive:true,ink:'#061b4c',spot:'#267bc0',colors:['#efffff','#62ddfc','#3848ca','#bdfbff']}),
    hat:LOOKS.hat.concat(MAP_LOOKS.map(set=>set.hat),{id:'royal',name:'Золотая корона',exclusive:true},{id:'wizard',name:'Волшебная шляпа',exclusive:true}),
    glasses:LOOKS.glasses.concat({id:'bullion',name:'Золотые',exclusive:true}),
};
collectionGear.register(WARDROBE);
// Цвет остаётся частью образа. Отсутствие цвета у наушников означает подбор под оправу.
const ACCESSORY_COLORS={
    ice:   ['Лёд','#55e9fa','#d3ffff','#3661ee','#100f38','#234170','#14274f'],
    mint:  ['Мята','#57f2b9','#d5fff3','#00a6a6','#081536','#145758','#133044'],
    lilac: ['Сирень','#c099ff','#f2dfff','#7731ec','#210e40','#532774','#321653'],
    rose:  ['Роза','#ff79b5','#ffe1ec','#c92a79','#3c0c30','#77204c','#531336'],
    coral: ['Коралл','#ff966e','#fff4ba','#e03e57','#360e2a','#843039','#501835'],
    gold:  ['Золото','#ffe095','#fffbc5','#fe9727','#270f2c','#753c3e','#422038']
};
const defaultRim = {frame0:'mint',frame1:'rose',frame2:'gold',pilot:'ice',sunset:'coral',scholar:'gold',bullion:'gold'};
function rimTone(item) { return item.tone || defaultRim[item.id] || 'ice'; }
function tintItem(it,tone) {
    if (it.shape) return Object.hasOwn(HAIR_COLORS,tone) ? {...it,tone} : it;
    const base=it.id==='dj'?LOOKS.hat.find(h=>h.id==='dj'):LOOKS.glasses.find(g=>g.id===it.id);
    if (!base || it.id==='clear') return it;
    return Object.hasOwn(ACCESSORY_COLORS,tone) && tone!==defaultRim[it.id] ? {...base,tone}:base;
}
function lookIds(look) {
    return {hat:look.hat.id,glasses:look.glasses.id,plumage:look.plumage.id,
        neck:look.neck.id,pants:look.pants.id,shoes:look.shoes.id,
        hair:look.hair.id, hairTone:look.hair.tone, rim:look.glasses.tone, cup:look.hat.tone};
}
const samePiece=(a,b)=>a.id===b.id && a.tone===b.tone;

function newClothes(p) {
    const fresh=Array.isArray(p?.newClothes)?p.newClothes:[];
    return fresh.filter(id=>p.ownedLooks?.includes(id) && Object.values(WARDROBE).some(items=>items.some(it=>it.id===id)));
}
function receiveClothes(p,ids) {
    const owned=new Set(p.ownedLooks||[]);
    const fresh=ids.filter(id=>!owned.has(id));
    p.newClothes=[...fresh,...newClothes(p)];
    p.ownedLooks=[...owned,...fresh];
    return fresh.length>0;
}
function markLookSeen(p,ids) {
    const fresh=newClothes(p);
    if (!fresh.some(id=>ids.includes(id))) return;
    p.newClothes=fresh.filter(id=>!ids.includes(id));
    pfStore(PF_KEY,p);
    pfRenderTabs();
}
function hasMapLook(set) {
    const record=route.records[CITIES.indexOf(set.city)];
    return !!record?.earnedLook||record?.three>=StarBook.mapGoal;
}
function grantMapLook(set) {
    const p=pfGet();
    if (!p || !hasMapLook(set) || tutorialSession) return;
    if (!receiveClothes(p,[set.plumage.id,set.hat.id])) return false;
    pfStore(PF_KEY,p);
    return true;
}
function savedLook(p) {
    const look = {};
    for (const [slot, items] of Object.entries(WARDROBE))
        look[slot] = items.find(it => it.id === p?.look?.[slot] && ownsLook(p,it)) || items[0];
    look.hair=tintItem(look.hair,p?.look?.hairTone);
    look.hat=tintItem(look.hat,p?.look?.cup);
    look.glasses=tintItem(look.glasses,p?.look?.rim);
    return look;
}
let owlLook = savedLook(null);
const featherGradients = new Map();
function owlFeathers() {
    const {id,colors:[light,mid,dark,shine]} = owlLook.plumage;
    if (!featherGradients.has(id)) {
        const gradients = {};
        if (id !== 'classic') {
            const stops = [[0,light],[.5,mid],[1,dark]];
            gradients.body = mkGrad('r',[-3,-10,2,-3,-10,28],stops);
            gradients.tail = mkGrad('l',[-8,7,-17,13],stops);
            gradients.wing = mkGrad('l',[6,-4,-22,4],[[0,mid],[1,dark]]);
            gradients.innerWing = mkGrad('l',[3,-2,-10,2],[[0,shine],[.6,mid],[1,dark]]);
        }
        featherGradients.set(id,gradients);
    }
    return featherGradients.get(id);
}

function drawOwlHair(g, hair) {
    if (!hair?.shape) return;
    const [,mid,light,dark,ink]=HAIR_COLORS[hair.tone];
    const gradient=g.createLinearGradient(0,hair.id==='mohawk'?-23:-20,0,-9);
    gradient.addColorStop(0,light);
    gradient.addColorStop(.52,mid);
    gradient.addColorStop(1,dark);
    g.save();
    g.lineJoin=g.lineCap='round';
    g.fillStyle=gradient;
    g.strokeStyle=ink;
    g.lineWidth=1;
    g.fill(hair.shape);
    g.stroke(hair.shape);
    g.strokeStyle='#ffffffaa';
    g.lineWidth=.85;
    g.stroke(hair.shine);
    g.restore();
}

const hatPaths = new Map();
// Рисуем в координатах головы, чтобы украшения повторяли наклон совы.
function drawOwlHat(g, id, standalone=false, previewTone, time) {
    if(g.maskId===id)return rareMask.stamp(g,id,layer=>drawOwlHat(layer,id,false,previewTone,0));
    if(uniqueArt.draw(g,id,standalone))return;
    const scholar=id==='treasure-russian';
    if(scholar)id='academic';
    const neon=id==='treasure-music';
    if(neon)id='dj';
    if(id.startsWith('treasure-'))return collectionGear.worn(g,id);
    if (id === 'bare') return;
    g.save();
    g.lineJoin = g.lineCap = 'round';
    const ink = standalone ? '#15062f' : owlLook.plumage.ink;
    function path(d,fill,stroke=ink,width=.85) {
        if (!hatPaths.has(d)) hatPaths.set(d,new Path2D(d));
        const p=hatPaths.get(d);
        if (fill) {g.fillStyle=fill;g.fill(p);if(id==="cap")OutfitArt.finish(g,p,"knit");}
        if (stroke) {g.strokeStyle=stroke;g.lineWidth=width;g.stroke(p);}
    }
    function dot(x,y,r,fill,stroke=ink) {
        g.beginPath(); g.arc(x,y,r,0,Math.PI*2); g.fillStyle=fill;g.fill();
        if (stroke) {g.strokeStyle=stroke;g.lineWidth=.65;g.stroke();}
    }
    function shade(top,bottom,y=-21,h=12) {
        const grad=g.createLinearGradient(0,y,0,y+h);
        grad.addColorStop(0,top);grad.addColorStop(1,bottom);return grad;
    }
    if (id === 'dj') {
        // Вид в профиль. Видимая часть дужки поднимается строго над чашкой.
        const tone=standalone?(previewTone || 'ice'):owlLook.hat.tone || rimTone(owlLook.glasses);
        const colors=neon?['Спектр','#b065ff','#78ffff','#ff41bc','#160837','#621c9d','#281344']:ACCESSORY_COLORS[tone];
        const [,accent,shine,,outline]=colors;
        if(neon && standalone){
            g.translate(-5.25,-8.22);
            // Анфас для коллекции. Мягкие амбушюры обращены друг к другу.
            g.translate(0,.42);
            g.scale(.62,.62);
            const arch='M-11 3V-1C-11 -15 11 -15 11 -1V3';
            path(arch,null,outline,5.6);
            path(arch,null,shade('#d08aff','#6230da',-12,13),3.7);
            path('M-11.7 -1C-11.7 -16 11.7 -16 11.7 -1',null,shine,.72);
            path('M-6.7 -6.9Q0 -11.8 6.7 -6.9',null,outline,2.4);
            path('M-6.7 -6.9Q0 -11.8 6.7 -6.9',null,'#703bc0',1.1);
            path('M-9.2 -8.7Q-7 -11.1 -3.1 -11.9',null,'#fff',.78);
            const beat=performance.now()*.005;
            for(const sign of [-1,1]){
                g.save();
                g.scale(sign,1);
                g.translate(10,5);
                g.rotate(.19);
                path('M-1 -5H1Q5.4 -5 5.4 0T1 5H-1Z',shade('#9efaff','#e635ce',-5,10),outline,1.05);
                path('M0 -3.8H1Q4.2 -3.8 4.2 0T1 3.8H0Z','#241141',outline,.45);
                path('M-1 -6Q.6 -6 .6 -4V4Q.6 6 -1 6H-3Q-5 6 -5 3V-3Q-5 -6 -3 -6Z',shade('#9b6aff','#311968',-6,11),outline,1.1);
                path('M-3.6 -2.6Q-3.6 -4.65 -2.3 -4.65',null,'#ffbaff',.65);
                path('M-3.5 .2V3',null,'#7346c5',.65);
                g.lineWidth=.62;
                for(let i=0;i<3;i++){
                    const x=1.36+i*.86,h=.6+(.55+.55*Math.sin(beat+i))*(i===1?1.55:.85);
                    g.strokeStyle=i===1?'#ff8ef6':shine;
                    g.beginPath();g.moveTo(x,-h);g.lineTo(x,h);g.stroke();
                }
                g.restore();
            }
            g.restore();return;
        }
        g.translate(-5.25,-6.05);
        if(neon){
            // В профиль видны торец обода и короткий шарнир над чашкой.
            path('M-2.1 -6.8L-2.38 -10.12C-2.59 -13.46 2.59 -13.46 2.38 -10.12L2.1 -6.8Z',shade('#d08aff','#6230da',-12.6,6),outline,.82);
            path('M-1.08 -7.5L-1.26 -10Q-1.33 -11.46 0 -11.46',null,shine,.62);
            path('M-1.99 -6.98Q0 -7.34 1.99 -6.98C2.18 -5.69 5.12 -5.41 5.28 -2.12H-5.28C-5.12 -5.41 -2.18 -5.69 -1.99 -6.98Z',shade('#9358ee','#311968',-7.3,2.4),outline,.64);
            g.scale(.95,.95);
        }else{
            const band='M0 -3 V-8.65';
            path(band,null,outline,3.9);
            path(band,null,accent,2.35);
            path('M-.56 -6.1 V-8.32',null,shine,.63);
        }
        drawDjCup(g,colors,neon);
    } else if (id === 'academic') {
        function featherBadge(){
            path('M-3.34 .18Q-2.5 -1.73 .17 -1.44L3.55 -.66L2.62 .27L1.35 .27L1.97 .77Q.1 1.84 -3.34 .18Z',shade('#fff7ad','#ff9815',-1.42,2.77),ink,.34);
            path('M-4.05 .31Q-1.54 -.12 1.72 -.42',null,'#fffada',.32);
        }
        if(scholar && standalone){
            g.translate(-2.6,-12.4);
            // Ракурс в три четверти. Шнур перекинут через левое ребро доски.
            const velvet=g.createLinearGradient(-8,0,8,0);
            for(const [x,c] of [[0,'#0b1944'],[.25,'#10547a'],[.65,'#0e939f'],[1,'#064066']])velvet.addColorStop(x,c);
            path('M-8 -5H8V5.7C8 8.5 -8 8.5 -8 5.7Z',velvet,ink,.96);
            path('M-7.5 -4H7.5V.1L-2.8 1.8L-7.5 .2Z','#07143d80',null);
            path('M-7.54 3.75C-6.64 6.2 6.64 6.2 7.54 3.75V5.63C7.2 7.96 -7.2 7.96 -7.54 5.63Z',shade('#ffe263','#ff9618',4.1,3),null);
            path('M-5.8 5.26Q-3.1 6.08 1.5 5.82',null,'#fff6af',.39);
            path('M-15 -6L15 -4.7V-3.55L-3 0L-15 -4.9Z','#094775',ink,.88);
            path('M-14.55 -6L-3 -1.6V-.46L-14.55 -5.15Z','#0aadb7',null);
            const satin=g.createLinearGradient(-2,-10,1,-1);
            satin.addColorStop(0,'#bafff9');satin.addColorStop(.38,'#30f2df');
            satin.addColorStop(.67,'#12bbcd');satin.addColorStop(1,'#1173a6');
            path('M-15 -6.3L3 -9.85L15 -4.95L-3 -1.4Z',satin,ink,.89);
            path('M-12 -6.19L2.95 -9.12L11 -5.85',null,'#e1fff9',.48);
            path('M-2.6 -2.13L11 -4.83',null,'#78fff0',.32);
            g.save();g.translate(.24,3.09);g.scale(1.29,1.12);
            featherBadge();g.restore();
            const cord='M0 -5.65L-9.74 -3.84Q-10.65 -3.65 -10.87 -2.47';
            path(cord,null,ink,1.56);path(cord,null,'#ffb32a',.84);
            path('M-2 -5.46L-9.73 -4.04',null,'#fffac4',.3);
            dot(0,-5.65,1.12,'#ffc442',ink,.5);dot(-.29,-6,.41,'#fffbd9',null);
            g.translate(-10.87,-2.47);g.rotate(.195);
            path('M0 0V6.6',null,ink,1.82);path('M0 -.53V6.6',null,'#ffd64e',.89);
            path('M0 5.9Q-2.15 7.5 -2.15 11.6Q0 12.6 2.15 11.6Q2.15 7.5 0 5.9Z',shade('#ffe87c','#fe7820',7,5),ink,.83);
            path('M-.55 8.1L-.94 10.77',null,'#fff8ae',.47);
            path('M.41 8.9L.66 11.65',null,'#cf581d',.36);
            dot(0,6.53,1.3,'#ffbe30');dot(-.34,6.18,.43,'#fffacd',null);
            g.restore();return;
        }
        // Профессор в логотипе. Плоский верх и шнур от центральной пуговицы.
        const capInk='#1D0B3C';
        path('M-12.1 -13.6 L5.55 -17.5 L6.9 -9.32 L-10.93 -6.38 Z',
            scholar?shade('#102443','#088e90',-15,9):shade('#372063','#7653CC',-15,9),capInk,.93);
        if(scholar){
            // Золотая окантовка и перо на колодке выпускника.
            path('M-10.25 -7.65L5.98 -10.35',null,'#ffce54',.55);
            g.save();g.translate(-3.48,-11.33);g.rotate(-.164);featherBadge();g.restore();
        }
        path('M-17.15 -14.4 L11.6 -19.16 Q12.3 -19.28 12.35 -18.58 L12.55 -17.22 Q12.62 -16.7 12.08 -16.6 L-16.76 -11.87 Q-17.46 -11.74 -17.53 -12.37 L-17.76 -13.6 Q-17.86 -14.27 -17.15 -14.4Z',
            scholar?shade('#49ffe9','#007a92',-18,6):shade('#9C79F9','#5332AB',-18,6),capInk,.92);
        path('M-16.29 -13.64 L11.19 -18.19',null,'#E5D9FF',.66);
        const cx=-2.72,cy=-17.32;
        const cord=`M${cx} ${cy} Q-8.5 -15.85 -14.62 -14.93 Q-15.31 -14.82 -15.31 -13.74`;
        // Шнур идёт от пуговицы через ближний край. Качается свободная часть.
        path(cord,null,capInk,1.95);
        path(cord,null,'#FFD04B',1.06);
        dot(cx,cy,1.27,'#FFE070',capInk);
        if(scholar)dot(cx,cy,.74,'#0fadb8',null);
        dot(cx-.31,cy-.29,.46,'#FFF8CD',null);
        g.translate(-15.31,-13.74);
        g.rotate(.02+.075*Math.sin(frame/10));
        path('M0 -.05 V3.35',null,capInk,1.86);
        path('M0 -.94 V3.35',null,'#FFD04B',1.06);
        path('M0 3 Q-1.6 4.77 -1.66 8.16 Q0 8.92 1.66 8.16 Q1.6 4.77 0 3Z',
            shade('#FFED7E','#FF931C',4,4.7),capInk,.82);
        dot(0,3.54,1.16,'#FFCF49',capInk);
        const glint=Math.max(0,Math.cos(frame*.05));
        g.globalAlpha*=glint*glint*glint*.86;
        path('M-.42 1.56 Q-.2 3.08 1 3.2 Q-.2 3.41 -.42 4.89 Q-.62 3.41 -1.79 3.2 Q-.62 3.08 -.42 1.56Z','#FFFBE0',null);
    } else if (id.startsWith('hat-')) {
        const gold=shade('#fffbc1','#ffa01b',-18,10);
        if (id==='hat-city') {
            // Фетровая шляпа с более длинным передним полем
            path('M-11 -10 L-10.3 -18 Q-10 -21 -7 -21 Q-4 -21 -2.6 -20.3 Q-.9 -19.7 2 -20.5 Q6 -21.8 6.3 -18 L7.7 -11 Z',shade('#8360ed','#321f77',-21,10));
            path('M-9.2 -16 Q-9 -19.8 -7.1 -19.6 L-4.9 -19.1',null,'#cebaff',.78);
            path('M-10.8 -14 Q-3 -16.3 7 -15 L7.4 -11.9 Q-3 -13 -10.8 -10 Z',shade('#59ffff','#00a1f2',-15,4));
            path('M-16 -9 Q-16.5 -10 -15 -10 Q-10.2 -9.9 -6 -11.6 Q3 -14.6 13 -13 Q16 -12 12.5 -11.6 Q-2.6 -11.5 -10 -7 Q-14 -7 -16 -9Z',shade('#a487ff','#5232b0',-14,6));
            path('M-13 -8.7 Q-11 -8.6 -7 -10 M3 -12.4 L11 -12.4',null,'#dfadff',.6);
            path('M1 -17 L2.1 -15 4.5 -14.6 2.8 -13 3.2 -10.8 1 -11.9 -1.2 -10.8 -.8 -13 -2.5 -14.6 -.1 -15Z',gold,ink,.55);
        } else if (id==='hat-harbour') {
            // Козырёк выступает над клювом, его задний край скрыт под околышем.
            if (!standalone) path('M-1 -12.7 L6.3 -13.1 Q6.6 -11.2 9.1 -8.75 L2 -7 Z',owlFeathers().body,null);
            path('M-10.7 -10.8 Q-16 -16 -10.4 -18.3 Q-5 -20.8 5 -21.2 Q11.2 -21.9 10.1 -18.1 L7.5 -14.4 Q-3 -14.7 -10.7 -10.8Z',shade('#ffffff','#91c5f9',-19,9));
            path('M-10.2 -16.2 Q-6.2 -18.6 .1 -18.8',null,'#ffffff',1);
            path('M-10.7 -11.7 Q-4 -16.3 7.6 -15.5 L8.3 -12.9 Q-2 -13.1 -10.6 -7.3Z','#223e76');
            path('M-9.7 -9.1 Q-3.8 -12.9 5 -13.6',null,'#ffd44e',.76);
            path('M6 -13.4 Q8.7 -14 11.6 -13.15 Q13.7 -12.55 13.7 -11.55 Q13.55 -10.9 11.55 -11.72 Q9 -12.8 6 -12.9Z',shade('#4564a0','#0d2044',-13.4,2.9));
            path('M9.55 -13.26 Q11.15 -13.09 12.34 -12.35',null,'#92c4ff',.46);
            dot(-6.3,-11.8,.89,gold);
            g.save();g.translate(5.9,-16.85);
            dot(0,0,3.55,'#142d5b');dot(0,0,3.02,'#152c56','#ffda67');
            dot(0,-1.35,.53,'#ffec9d',null);
            path('M0 -1 V1.8 M-1.75 .6 Q0 2.8 1.75 .6 M-1.3 -.2 H1.3',null,'#ffda57',.62);
            g.restore();
        } else if (id==='hat-north') {
            // Три кристалла растут из общей дуги.
            path('M-10.7 -9 L-12.5 -19 L-6.4 -15.9 L-2 -23 L2.8 -16.7 L8.1 -20 L6.1 -11.7 Z',shade('#eaffff','#63dbea',-20,10));
            path('M-12 -18.3 L-7 -15.6 L-8 -12 Z M7.6 -19.2 L6 -13 L3.6 -15.9Z','#8295ff',null);
            path('M-6.4 -15.9 L-2 -23 L2.8 -16.7 L-1 -11 Z',shade('#f4ffff','#67e4ff',-22,9),ink,.64);
            path('M-2 -21.6 L2.25 -16.6 L-1 -12.5Z','#9688ff',null);
            path('M-11.3 -11.9 Q-3 -16.5 6.7 -14.7 L6 -10.5 Q-3 -11.7 -10.9 -7.1Z',shade('#f0ffff','#409de4',-15,7));
            path('M-10.2 -11.2 Q-4 -14.6 4.8 -14',null,'#fff',.58);
            path('M-1 -16.5 L2.5 -13 L-1 -9.6 L-4.5 -13Z','#ffffff',ink,.65);
            path('M-1 -15 L.9 -13 L-1 -11.1 L-2.9 -13Z','#7265ed',null);
        } else if (id==='hat-forest') {
            // Лесной колпак
            path('M-11 -7 Q-13 -13 -18 -11 Q-15 -15.5 -9 -17.7 C-1 -21 3 -18 6 -12 L-4 -10Z',shade('#ceef63','#357955',-19,10));
            path('M-14 -12 Q-8 -15 -3 -15 L-11 -9Z','#6eae35',ink,.58);
            path('M-10.8 -10.4 Q-4 -14.6 6 -14 L7 -10.7 Q-3 -12 -10.8 -6.8Z','#ae582e');
            path('M-10 -9.7 Q-2 -14 5.2 -13.1',null,'#fdb458',.53);
            path('M-5.8 -11 Q-5.8 -20 -14 -22 Q-14 -13 -5.8 -11Z',gold);
            path('M-6.1 -11 L-11.4 -18.3',null,'#b14b24',.54);
            dot(-5.9,-11.2,2,gold);dot(-6.3,-11.7,.67,'#fffebe',null);
        } else if (id==='hat-jungle') {
            // У перьев одна точка схождения за камнем. Крайние направлены наружу.
            path('M-10 -10 Q-4 -16 5 -13 L4 -11Z','#ffd459',null);
            for (const [r,color,h] of [[-.99,'#40e2bd',10.7],[.99,'#40e2bd',10.7],[-.50,'#ff5178',11.5],[.50,'#ff5178',11.5],[0,'#ffad38',12.15]]) {
                g.save();
                g.translate(-2.2,-11.5);
                g.rotate(r-.07);
                path('M0 1 Q-5.3 -4.5 0 -'+h+' Q5.3 -4.5 0 1Z',color,ink,.68);
                path('M0 -1 V'+(2.4-h),null,'#fffab8cc',.63);
                g.restore();
            }
            path('M-11 -11.1 Q-3.6 -15.6 6.2 -14.1 L6.8 -10.6 Q-2 -12 -11 -6.8Z',gold);
            path('M-10 -9.7 Q-3.3 -13.3 5.1 -12.6',null,'#c83f50',.7);
            dot(-2.7,-12.1,2.67,gold);dot(-2.7,-12.1,1.58,'#e02d67',ink);dot(-3.1,-12.6,.57,'#ffe9a1',null);
        } else {
            // Немес. Кобра закрывает передний шов повязки.
            path('M-13.7 -2 Q-13 -6 -12.4 -13 C-12 -20 -4 -21.4 3 -20 Q6 -19.2 6 -14 L4.9 -10 Q-6 -12 -9 -2Z',gold);
            path('M-11.6 -14 Q-9 -18.5 4.5 -18 L5.3 -16 Q-6.5 -16.6 -11.6 -11Z M-12 -9.3 L-7 -13.2 L-6 -11 L-12.3 -6.5Z M-12.4 -5.2 L-8 -8 L-8 -5.6 L-12.8 -3.2Z','#0363ad',null);
            path('M-10 -11 L-6.3 -12.9 L-7 -3.5 L-10.3 -2.1Z',gold,ink,.58);
            path('M-11.9 -10.6 Q-5 -14.6 5.6 -14.4 L6.5 -10.3 Q-3.8 -11.5 -11.8 -6.5Z',gold);
            path('M3.3 -12.4 C4.8 -15 1.5 -17.5 3.8 -20 Q6.2 -22.5 10 -19.6 Q10.8 -17.9 7.6 -18 Q6.4 -17.9 7.2 -15.5 Q7.8 -13 7 -11.3Z',gold);
            dot(7.7,-19.5,.61,'#a31e37',null);
            path('M4 -16.2 L6.3 -13.6 L4 -10.8 L1.7 -13.6Z','#2bcce3',ink,.62);
        }
    } else if (id === 'cap') {
        // Отворот спускается по затылку. Справа он уходит под оправу.
        path('M-11 -8 C-14 -14 -12 -19 -7.5 -20 C-3 -21 .1 -18 2 -14 Z',shade('#ffafcf','#bf146c',-20,11));
        path('M-10 -11 Q-12 -16 -8.3 -19 M-7.5 -12 Q-9.5 -16 -7.5 -19 M-5 -13 Q-6 -17 -7 -19 M-2.5 -14 Q-3 -17 -6 -19',null,'#ffbedd',.58);
        dot(-8,-20.3,2.52,'#fff0ed');
        dot(-8.5,-20.9,1.15,'#fff',null);
        path('M-11.9 -9 Q-7.4 -15 .9 -16.3 Q3.4 -16.6 3.8 -12.1 Q-3.1 -12.5 -10.6 -6.2 Q-12.4 -6.2 -11.9 -9Z',shade('#fffaf6','#fc8cbd',-15,8));
        path('M-8.5 -12.3 L-6.1 -13.8 L-4.9 -10.45 L-7 -9.1 Z','#fc417b',ink,.42);
    } else if (id==='royal') {
        g.translate(-2,-11.5);g.rotate(-.16);
        path('M-10 -8 L-5 -5 L-4 -10 L0 -6 L4 -11 L5 -5 L10 -9 L7 1 Q0 -1 -7 1 Z',shade('#fff392','#fa8417',-9,10));
        path('M-8 -2 Q0 -4 8 -2 L7 1 Q0 -1 -7 1 Z',shade('#fffac3','#ffad25',-3,4));
        for(const [x,y] of [[-10,-8],[-4,-10],[4,-11],[10,-9]])dot(x,y,1,'#ffec86');
        path('M0 -7L2.3 -4L0 -.8L-2.3 -4Z','#62f8ff',ink,.65);
        dot(-.4,-4.55,.65,'white',null);
    } else if (id === 'crown') {
        g.translate(-1.6,-11.2); g.rotate(-.2);
        path('M-8.15 -7.1 L-3.6 -4.5 L0 -9.5 L3.1 -4.6 L6.9 -7.1 L5.25 .4 Q-1 -1.6 -6.95 0 Z',shade('#fff981','#ff9e14',-9,8));
        path('M-7.15 -2.42 Q-1.2 -3.8 5.4 -1.9 L5.25 .75 Q-1.2 -1.12 -6.95 0 Z',shade('#fff9a4','#ff9708',-3,4));
        for(const [x,y] of [[-8.15,-7.1],[0,-9.5],[6.9,-7.1]]) dot(x,y,.99,'#ffee83');
        path('M0 -5.5 L1.7 -3 L0 -.85 L-1.7 -3Z','#ff386a',ink,.55);
        dot(-.35,-3.55,.47,'#fff',null);
    }
    g.restore();
}

// У оправы и маски наушников общий контур, включая несимметричные линзы.
const owlLenses = new Map();
function owlLens(id) {
    if (owlLenses.has(id)) return owlLenses.get(id);
    const lens = new Path2D();
    if(id==='bullion'){
        lens.moveTo(-8,-4);lens.lineTo(-4,-7);lens.lineTo(5,-7);lens.lineTo(8,-3.5);
        lens.lineTo(7,3);lens.lineTo(3,7);lens.lineTo(-4,7);lens.lineTo(-8,3);
    } else if (id==='scholar') lens.arc(0,0,7.85,0,Math.PI*2);
    else if (id==='pilot') {
        lens.moveTo(-8,-4.8); lens.bezierCurveTo(-7,-7.6,7,-8.1,8,-5.2);
        lens.bezierCurveTo(9,1,6.1,7.6,1,7.5); lens.bezierCurveTo(-5.4,7,-8.7,1,-8,-4.8);
    } else {
        lens.moveTo(-8.7,-5.45); lens.quadraticCurveTo(-1,-7.95,8.5,-6.1);
        lens.lineTo(7.7,1); lens.quadraticCurveTo(7,7,1.3,6.9);
        lens.bezierCurveTo(-5,7,-7.5,4,-8.7,-5.45);
    }
    lens.closePath();
    const outside=new Path2D(lens);
    outside.rect(-36,-32,64,64);
    const paths={lens,outside};
    owlLenses.set(id,paths);
    return paths;
}
function drawHeadphones(g, glasses, eyeS, id) {
    if (glasses==='clear') return drawOwlHat(g,id);
    // Вырезаем линзу в масштабе глаза, а саму чашку рисуем в координатах головы.
    g.save();
    g.translate(5.2,-4);
    g.scale(eyeS,eyeS);
    g.clip(owlLens(glasses).outside,'evenodd');
    g.scale(1/eyeS,1/eyeS);
    g.translate(-5.2,4);
    drawOwlHat(g,id);
    g.restore();
}

// Только для совы с подсказками. Цвет и посадка не зависят от экипировки игрока.
const professorArm = new Path2D('M-7.9 -1.32 Q-12.4 -1.96 -19.5 .35');
function drawProfessorGlasses(g) {
    const ink='#1B103A';
    const brass=g.createLinearGradient(0,-8,0,8);
    brass.addColorStop(0,'#FFF1A4');
    brass.addColorStop(.38,'#FFB237');
    brass.addColorStop(.72,'#FFEA87');
    brass.addColorStop(1,'#E8841F');
    const {lens}=owlLens('scholar');
    g.save();
    g.translate(5.2,-4);
    g.lineJoin=g.lineCap='round';
    function line(path,color,size) {g.strokeStyle=color;g.lineWidth=size;g.stroke(path);}
    line(professorArm,ink,2.14);
    line(professorArm,brass,.89);
    const glass=g.createLinearGradient(0,-7,0,7);
    glass.addColorStop(0,'#4BC3F855');
    glass.addColorStop(.5,'#DAFAFF0B');
    glass.addColorStop(1,'#5BB8EF52');
    g.fillStyle=glass;g.fill(lens);
    line(lens,ink,2.34);
    line(lens,brass,1.01);
    g.beginPath();g.arc(-8.28,-1.23,.91,0,2*Math.PI);
    g.fillStyle='#FFE495';g.fill();g.strokeStyle=ink;g.lineWidth=.46;g.stroke();
    g.beginPath();g.arc(0,0,5.75,3.39,4.14);
    g.lineWidth=.86;g.strokeStyle='#FFFFFF';g.stroke();
    g.restore();
}

// Сова в профиль. Дужка уходит за голову, а линза повторяет масштаб глаза.
function drawOwlGlasses(g, id, standalone=false, previewTone) {
    if(g.maskId===id){
        const key=id==='treasure-internet'?id+'/'+owlLook.hat.id:id;
        return rareMask.stamp(g,key,layer=>drawOwlGlasses(layer,id,false,previewTone));
    }
    if(id.startsWith('treasure-'))return collectionGear.worn(g,id);
    if (id === 'clear') return;
    if (id==='professor') return drawProfessorGlasses(g);
    if(id.startsWith('frame')){
        const tone=standalone?previewTone:owlLook.glasses.tone;
        return OutfitArt.frames(g,Number(id.slice(-1)),tone!==defaultRim[id]?ACCESSORY_COLORS[tone]?.[1]:null,standalone);
    }
    const gold = id==='scholar'||id==='bullion', blue = id==='pilot';
    const ink = standalone ? '#15062f' : owlLook.plumage.ink;
    const rim=ACCESSORY_COLORS[standalone?(previewTone || defaultRim[id]):rimTone(owlLook.glasses)][1];
    g.save();
    g.translate(5.2,-4);
    g.lineJoin=g.lineCap='round';
    const {lens}=owlLens(id);
    function line(path,color,size) {g.strokeStyle=color;g.lineWidth=size;g.stroke(path);}
    if (standalone || owlLook.hat.id !== 'dj') {
        const arm=new Path2D(!standalone && owlLook.hat.id==='hat-desert' ?
            'M-7 -2.7 Q-10.5 -3.2 -13.8 -2.45' : 'M-7 -2.7 Q-12 -3.4 -17.5 -1.6');
        if(!gold)OutfitArt.clipTemple(g,lens);
        line(arm,ink,standalone?3:2.4); line(arm,rim,standalone?1.5:.92);
        if(!gold)g.restore();
    }
    const tint=g.createLinearGradient(0,-6,0,7);
    if (standalone) {
        const colors=gold?['#fff6bc','#b98954','#ffe398']:blue?['#132e75','#0469ca','#54f6ff']:['#7e115f','#f63577','#ffbd42'];
        colors.forEach((c,i)=>tint.addColorStop(i/2,c));
    } else {
        tint.addColorStop(0,gold?'#ffeb9a3d':blue?'#122366de':'#820e69e8');
        tint.addColorStop(.63,gold?'#ffffff08':blue?'#017cd79e':'#ff3576b3');
        tint.addColorStop(1,gold?'#ffbb4929':blue?'#52fff4cc':'#ffb635eb');
    }
    g.fillStyle=tint;g.fill(lens);
    line(lens,ink,standalone?2.8:gold?1.9:2.4); line(lens,rim,id==='bullion'?1.55:standalone?1.42:gold ? .8:1.04);
    if(!gold)OutfitArt.finish(g,lens,"glass");
    g.clip(lens);
    line(new Path2D('M-6 2 L.8 -7'), '#ffffff83',gold ? .54:1.34);
    if (!gold) line(new Path2D('M-4.8 4 L2.8 -6'),'#ffffff99',.5);
    g.restore();
}

function drawDjCup(g,[,accent,shine,shade,ink,band,pad],neon=false) {
    g.save();
    function disc(radius,fill) {
        g.beginPath();
        g.arc(0,0,radius,0,Math.PI*2);
        g.fillStyle=fill;
        g.fill();
    }
    const rim=g.createLinearGradient(-1,-5,1,5);
    rim.addColorStop(0,shine);
    rim.addColorStop(.48,accent);
    rim.addColorStop(1,shade);
    disc(6.26,ink);
    disc(5.42,band);
    disc(4.95,rim);
    const cup=g.createLinearGradient(-2,-4,1,4);
    cup.addColorStop(0,band);
    cup.addColorStop(.58,pad);
    cup.addColorStop(1,ink);
    disc(3.84,cup);
    if(neon){
        const beat=performance.now()*.005;
        g.lineWidth=.52;g.lineCap='round';
        for(let i=0;i<2;i++){
            const start=beat*.57+i*Math.PI;
            g.strokeStyle=i?'#fffbd9':'#abffff';
            g.beginPath();g.arc(0,0,4.52,start,start+1.6);g.stroke();
        }
        g.shadowColor='#c75bff';g.shadowBlur=5;
        g.lineWidth=.78;
        for(let i=-2;i<=2;i++){
            const h=.55+(2.2-.58*Math.abs(i))*(.55+.45*Math.sin(beat*1.7+i*1.8));
            g.strokeStyle=i%2?'#ff8ef6':'#9efaff';
            g.beginPath();g.moveTo(i*1.21,-h);g.lineTo(i*1.21,h);g.stroke();
        }
        g.restore();return;
    }
    g.strokeStyle=shine;
    g.lineWidth=.96;
    g.lineCap='round';
    g.beginPath();
    for(const [x,h] of [[-1.83,.63],[0,2],[1.83,1.08]]) {
        g.moveTo(x,-h);
        g.lineTo(x,h);
    }
    g.stroke();
    g.restore();
}

// Все миниатюры рисуются в одном масштабе для лавки и гардероба.
// Головные уборы и наушники рисуются по тому же контуру, что и на сове.
// Один масштаб для награды в кольце и в гардеробе. Поля SVG в размер не входят.
// Коэффициенты оптического размера в кольце.
const rewardLayout={
    kino:.97,transport:.86,cartoons:.91,games:.97,humor:.90,space:.84,phys:.94,chem:.97,math:.84,
    lit:.94,russian:.91,hp:.96,nature:.92,geo:.96,sport:.96,food:.90,history:.94,myth:.96,geometry:.96,logic:.94
};
const rewardBounds=new WeakMap();
const rewardSource=document.createElement('canvas');
rewardSource.width=320;
rewardSource.height=256;
function paintRewardIcon(canvas,item,clock=0,conceal=false){
    if(item.sprite&&!item.sprite.naturalWidth){
        item.sprite.addEventListener('load',()=>paintRewardIcon(canvas,item,clock,conceal),{once:true});
        return;
    }
    const source=rewardSource.getContext('2d',{willReadFrequently:true});
    source.silhouette=conceal;
    source.resetTransform();
    source.clearRect(0,0,320,256);
    if(item.sprite)collectionGear.draw(source,item,160,128,240,clock);
    else paintWardrobeItem(rewardSource,item.slot,item);
    let bounds=rewardBounds.get(item);
    if(!bounds){
        const pixels=source.getImageData(0,0,320,256).data;
        let l=320,r=0,t=256,b=0,area=0;
        for(let i=3;i<pixels.length;i+=4){
            if(pixels[i]<96)continue;
            const x=(i>>2)%320,y=Math.floor(i/1280);
            l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);area++;
        }
        if(!area)return;
        bounds={cx:(l+r+1)/2,cy:(t+b+1)/2,w:r-l+1,h:b-t+1,area};
        rewardBounds.set(item,bounds);
    }
    const {cx,cy,w,h,area}=bounds;
    const g=canvas.getContext('2d'),width=canvas.width,height=canvas.height;
    const tile=canvas.closest('.reward-tile')!==null || canvas.classList.contains('rw-gear');
    // Широким оправам даём больше места по горизонтали, высоким уборам оставляем зазор до текста.
    const factor=tile ? 1 : (rewardLayout[item.collection] || 1);
    const scale=factor*Math.min(width*(tile ? .93 : .81)/w,height*(tile ? .89 : .76)/h,
        Math.sqrt(width*height*(tile ? .42 : .395)/area));
    g.save();
    g.clearRect(0,0,width,height);
    g.imageSmoothingQuality='high';
    // Сдвигаем рисунок и подпись вместе с учётом видимой высоты награды.
    const ratio=h*scale/height;
    const shift=(ratio-.6)*.28;
    const bottom=.864+shift;
    if(!tile && canvas.parentElement && canvas.rewardItem!==item){
        canvas.parentElement.style.setProperty('--caption-y',(-30+shift*280)+'%');
        // Центрируем видимую группу награды. Холст занимает 36% высоты
        // кольца. Прежний сдвиг на .28 уже учтён в рисунке и подписи.
        const oneLine=canvas.parentElement.querySelectorAll('svg text').length===1;
        const offset=(ratio-.645)*(.5-.28)*36 + (oneLine ? 2.7 : 0)
            - (item.collection==='history' ? .5 : 0);
        canvas.parentElement.style.setProperty('--reward-offset',offset+'%');
        canvas.rewardItem=item;
    }
    g.translate(width/2,height*(tile ? .5 : bottom-ratio/2));
    g.scale(scale,scale);
    g.drawImage(rewardSource,-cx,-cy);
    g.restore();
}

function emptyPiece(item) {
    return ['bare','clear','natural','noNeck','noPants','noShoes'].includes(item.id);
}
function paintWardrobeItem(canvas,slot,item,look) {
    if(emptyPiece(item)) return;
    if(item.sprite){
        const paint=()=>collectionGear.draw(canvas.getContext('2d'),item,canvas.width/2,canvas.height/2,Math.min(canvas.width,canvas.height)*1.02);
        if(item.sprite.naturalWidth)paint();else item.sprite.addEventListener('load',paint,{once:true});
        return;
    }
    const g=canvas.getContext('2d'), ink='#15062f';
    if(slot==='hair'){
        const sample={...savedLook(null),[slot]:item};
        paintFitting(g,sample,canvas.width/2,canvas.height*.49,canvas.height*1.38,10);return;
    }
    const scale=Math.min(canvas.width/38,canvas.height/31);
    g.save();
    g.translate(canvas.width/2,canvas.height/2);
    g.scale(scale,scale);
    g.lineCap=g.lineJoin='round';
    const shape=(d,fill,edge=ink,weight=1)=>{
        const p=new Path2D(d);
        if(fill){g.fillStyle=fill;g.fill(p);}
        if(edge){g.lineWidth=weight;g.strokeStyle=edge;g.stroke(p);}
    };
    const gradient=(colors,y,h)=>{
        const t=g.createLinearGradient(0,y,0,y+h);
        colors.forEach((v,i)=>t.addColorStop(i/(colors.length-1),v));
        return t;
    };
    if(item.styleNo){
        // Optical centres in flight sprite coordinates.
        const [x,y,k]=({
            hat:({bowler:[3.3,13.9,1.19],boater:[3.3,13.4,1.19],fez:[6.35,13.4,1.32],topHat:[3.8,14.8,1.12]})[item.id],
            pants:[.8,-10.8,1],neck:item.bow?[-7.2,-2.6,2.5]:[-6.9,-5.95,2.17],
            shoes:[[-1.1,-1.45,-1.62,-1.46,-1.46][item.styleNo-1],[-1.2,-.32,-.48,.15,-.55][item.styleNo-1],[3.17,2.73,2.64,2.51,2.7][item.styleNo-1]]
        })[slot];
        g.scale(k,k);g.translate(x,y);OutfitArt.draw(g,slot,item);
        if(item.bow)OutfitArt.draw(g,slot,item,true);
    } else if (slot==='plumage') {
        const [light,mid]=item.colors;
        g.translate(-.7,.45);
        g.rotate(.79);
        g.scale(item.collection ? .91 : 1.15,1.12);
        shape('M0 10 Q-6.6 8 -7 3 L-4 3.8 L-7.4 1 C-8.3 -6.8 -3 -13.1 0 -14.1 Q6 -11.2 7 -4 L4 -1 L7.2 -2 Q7.4 8 0 10Z',gradient([light,mid],-14,17),item.ink,.78);
        shape('M0 -13 Q-5.8 -9 -6 -2 Q-4 4 0 8Z','#ffffff30',null);
        if(item.collection){
            shape('M-1 13 Q1 4 .25 -2',null,'#fffae8',1.1);
            shape('M-5 3.8 -1.1 6 M-5 1 -1.4 3 M1.9 5 5.2 2.4 M2 2.5 4.3 .8',null,'#d7faffb8',.59);
            g.save();
            g.translate(0,-5);g.rotate(-.96);g.scale(.76,.76);g.translate(3,-.6);
            collectionGear.wing(g,item.collection);
            g.restore();
        }else shape('M-1 13 Q1 4 .3 -8',null,'#fffae8',1.22);
    } else if (slot==='hat') {
        const pos={
            'find-space':[1,11,1],'treasure-history':[2,14,.95],'treasure-transport':[2,13,1.1],'treasure-music':[5.25,8.22,1.35],'treasure-russian':[2.6,12.4,.91],wizard:[1.5,17,1.06],royal:[1.9,17,1.3],cap:[4.35,14.45,1.32],crown:[3.55,15.65,1.53],dj:[5.25,8.22,1.48],
            'hat-city':[.65,14,1.03],'hat-harbour':[-.35,14.3,1.09],
            'hat-north':[1.95,15,1.29],'hat-forest':[5.5,14.6,1.18],
            'hat-jungle':[2.7,15.2,1.23],'hat-desert':[1.9,11.7,1.04]
        };
        const [x,y,k]=pos[item.id]||[0,13,1];
        g.scale(k,k);
        g.translate(x,y);
        drawOwlHat(g,item.id,true,look?.hat.id===item.id ? look.hat.tone || rimTone(look.glasses):null);
    } else {
        g.translate(item.id==='frame2'?-1.75:-.6,item.id==='frame2'?4.7:4);
        drawOwlGlasses(g,item.id,true,look?.glasses.id===item.id ? rimTone(look.glasses):null);
    }
    g.restore();
}

const LOOK_ICONS = {neck:'fa-user-tie',pants:'fa-person',shoes:'fa-shoe-prints',treasures:'fa-shirt',hair:'fa-scissors',plumage:'fa-feather',hat:'fa-hat-wizard',glasses:'fa-glasses'};
function lookTabLabel(slot, name) {
    if (slot==='sets') return `<svg width="16" height="14" viewBox="0 0 32 28" fill="currentColor" aria-hidden="true">
        <path d="M6 12 9 3Q10 1 13 2L16 3 20 2Q23 1 24 4L26 12H6ZM2 12H30a1.5 1.5 0 0 1 0 3H2a1.5 1.5 0 0 1 0-3Z"/>
        <path d="M3 18Q9 16 15 18H17Q23 16 29 18L28 23C27 28 19 28 18 23L17 21H15L14 23C13 28 5 28 4 23Z"/>
    </svg>${name}`;
    return `<i class="fa-solid ${LOOK_ICONS[slot]}"></i>${name}`;
}
const LOOK_TABS = {plumage:'Оперение',hair:'Причёски',hat:'На голову',glasses:'Очки',neck:'Галстуки и бабочки',pants:'Брюки',shoes:'Обувь'};
let fitting, fitSlot, fitConfirm, fitFrame;
function resetFitting() {
    cancelAnimationFrame(fitFrame);
    fitSlot = 'plumage';
    fitConfirm = '';
    fitting = {...owlLook};
}
function ownsLook(p,it) {
    if (p?.ownedLooks?.includes(it.id)) return true;
    if (it.map) return !!p && hasMapLook(MAP_LOOKS.find(set=>set.city.id===it.map));
    return !(it.price || it.goal || it.annual || it.exclusive);
}
function lookLock(it) {
    if (it.id==='wizard') return 'Ищи в полёте по теме «Гарри Поттер»';
    if (it.exclusive) return 'Редкая вещь';
    if (it.annual) return 'Корона за годовую подписку · Пока только примерка';
    if (it.goal && !ownsLook(pfGet(),it)) return 'Награда прошлых версий';
    if (it.level > PG.lvl) return it.name + ' · С ' + it.level + '-го уровня совы';
    return '';
}
function fitTotal(p) {
    const buy = Object.values(fitting).filter(it => !ownsLook(p,it));
    const total = buy.reduce((sum,it) => sum + (it.price || 0), 0);
    const current = fitting[fitSlot];
    const lock = (buy.includes(current) && lookLock(current)) || buy.map(lookLock).find(Boolean);
    const saved = savedLook(p);
    const dirty = Object.keys(fitting).some(slot => !samePiece(fitting[slot],saved[slot]));
    return {buy,total,lock,dirty};
}
function fitAction(value) {
    const p = pfGet();
    let message = '', received=false;
    if (value==='wardrobe') {
        closeShop();
        openProfile('owl');
        personalWardrobe.open();
        return;
    }
    if (value === 'undo') fitting = {...owlLook};
    else if (value === 'reset-look') {
        // Только примерка. До явного подтверждения в профиль ничего не записываем.
        fitting = savedLook(null);
        fitConfirm = 'reset-look';
        renderFitting(document.getElementById('shGrid'));
        return;
    }
    else if (value in LOOK_TABS) {
        fitSlot = value;
        if (fitConfirm==='reset-look') {
            renderFitting(document.getElementById('shGrid'));
            return;
        }
    }
    else if (value === 'save') {
        const {buy,total,lock,dirty} = fitTotal(p);
        const balance = coinsGet();
        if (!p || !dirty || lock || balance < total) return;
        const key = buy.map(it => it.id).join(',');
        if (total && fitConfirm !== key) {
            fitConfirm = key;
            renderFitting(document.getElementById('shGrid'));
            return;
        }
        receiveClothes(p,buy.map(it=>it.id));
        p.look = {...p.look, ...lookIds(fitting)};
        try {
            if (total) BuboStorage.setItem(COINS_KEY,String(balance - total));
            BuboStorage.setItem(PF_KEY, JSON.stringify(p));
            received=buy.length>0;
            message = !received?'':buy.length>1?'Новые вещи в гардеробе':
                '«'+buy[0].name+'» в гардеробе';
        } catch (e) {
            if (total) coinsSet(balance);
            message = 'Не удалось сохранить облик';
        }
        pfPlateSync();
        shopSyncBtn();
        fitting = {...owlLook};
    } else {
        const item = LOOKS[fitSlot].find(it => !it.wardrobeOnly && it.id === value);
        if (!item) return;
        if(fitSlot==='hair'&&item.shape)fitting.hat=LOOKS.hat[0];
        if(fitSlot==='hat'&&item.id!=='bare'&&!ownsLook(p,fitting.hair))fitting.hair=savedLook(p).hair;
        if (fitting[fitSlot].id!==item.id) fitting[fitSlot] = item;
    }
    fitConfirm = '';
    if (value==='save') document.getElementById('shCoinsN').textContent=String(coinsGet());
    renderFitting(document.getElementById('shGrid'),message,received);
}

function renderFitting(g,message='',received=false) {
    const p = pfGet(), {buy,total,lock,dirty} = fitTotal(p);
    const coin = '<i class="fa-solid fa-coins"></i>';
    const missing = total - coinsGet();
    const clearing = fitConfirm==='reset-look' && dirty;
    const action = lock ? '<i class="fa-solid fa-lock"></i> Закрыто'
        : !dirty ? '<i class="fa-solid fa-check"></i> Надето'
        : missing > 0 ? 'Не хватает ' + coin + ' ' + pfFmt(missing)
        : clearing ? 'Подтвердить сброс'
        : total ? (fitConfirm ? 'Подтвердить' : 'Купить и надеть') + ' ' + coin + ' ' + pfFmt(total)
        : buy.length ? 'Получить и надеть' : 'Надеть';
    const item=fitting[fitSlot];
    const condition=ownsLook(p,item)?'':lookLock(item);
    const bundle = fitConfirm && buy.length>1;
    const note = message || (clearing ? 'Вернуть исходный облик?' :
        lock || (bundle ? 'Покупка навсегда' : fitConfirm && buy.length ? 'Покупка навсегда · ' + buy[0].name : condition || item.name));
    const foot=shRoot.querySelector('.sh-foot');
    if(!foot.querySelector('.fit-acts')){
        foot.insertAdjacentHTML('beforeend', `<div class="fit-acts">
            <span id="fitOrder" hidden></span>
            <button type="button" class="btn-bubo" data-fit="save"></button>
            <button type="button" class="sh-back" data-sh="close">Закрыть</button></div>`);
    }
    const order=foot.querySelector('#fitOrder');
    order.hidden=!bundle;
    order.textContent=bundle?buy.map(it=>it.name).join(' + '):'';
    const save=foot.querySelector('.fit-acts [data-fit]');
    save.dataset.fit=received?'wardrobe':'save';
    save.disabled=!received&&(!p || !!lock || !dirty || missing>0);
    save.innerHTML=received?'<i class="fa-solid fa-shirt"></i> В гардероб':action;
    shRoot.querySelector('.sh-title span').textContent='Примерка не влияет на полёт';
    if (!g.querySelector('.fit-stage')) {
        const tabs = Object.entries(LOOK_TABS).map(([k,name]) =>
            `<button type="button" class="ru-tab" data-fit="${k}">${lookTabLabel(k,name)}</button>`).join('');
        g.innerHTML = `<div class="fit-stage"><div class="closet-sky" aria-hidden="true"></div><canvas width="640" height="312" aria-label="Примерка"></canvas>
            <button type="button" data-fit="undo" aria-label="Отменить примерку" title="Отменить примерку"><i class="fa-solid fa-rotate-left"></i></button>
            <span id="fitNote" role="status"></span>
            <button type="button" data-fit="reset-look" aria-label="Примерить исходный облик" title="Примерить исходный облик"><i class="fa-solid fa-eraser"></i></button></div>
            <div class="ru-nav"><div class="fit-tabs ru-tabs" role="group" id="fitTabs" aria-label="Категории примерки">${tabs}</div></div>
            <div class="fit-list" role="group" aria-label="Ассортимент"></div>`;
        const shelf=g.querySelector('.fit-list');
        const fade=()=>{
            shelf.style.setProperty('--fit-top',shelf.scrollTop>1?'14px':'0px');
            shelf.style.setProperty('--fit-end',shelf.scrollHeight-shelf.clientHeight-shelf.scrollTop>1?'18px':'0px');
        };
        shelf.addEventListener('scroll',fade,{passive:true});
        new ResizeObserver(fade).observe(shelf);
        shelf.syncFade=fade;
    }
    const preview=g.querySelector('.fit-stage');
    preview.style.setProperty('--glow',fitting.plumage.colors[0]+'55');
    preview.querySelector('[data-fit=undo]').disabled=!dirty;
    const base=savedLook(null);
    preview.querySelector('[data-fit=reset-look]').disabled=Object.keys(fitting).every(slot=>samePiece(fitting[slot],base[slot]));
    preview.querySelector('#fitNote').textContent=shopText(note);
    const list=g.querySelector('.fit-list'), items=LOOKS[fitSlot].filter(it=>!it.wardrobeOnly && (!it.goal || ownsLook(p,it)));
    const key=items.map(it=>it.id).join(',');
    if (list.dataset.items!==key) {
        list.dataset.items=key;
        list.innerHTML=items.map(it=>`<div class="fit-entry"><button type="button" class="fit-item ${emptyPiece(it)?'empty-piece':''}" data-fit="${it.id}">
            <i class="fa-solid fa-lock"></i><canvas width="160" height="132"></canvas>
            <b>${it.name}</b><span></span></button></div>`).join('');
        list.scrollTop=0;
        const tabs=g.querySelector('.fit-tabs');
        for(const tab of tabs.querySelectorAll('button'))tab.setAttribute('aria-pressed',String(tab.dataset.fit===fitSlot));
        syncSectionTabs(tabs);
    }
    // Не пересоздаём окно, ленту разделов или карточки на каждом касании.
    list.querySelectorAll('.fit-item').forEach((button,i)=>{
        const it=items[i], owned=ownsLook(p,it);
        const status = emptyPiece(it) ? '' : owned ? (it.id===owlLook[fitSlot].id ? 'Надето' : 'Моё')
            : it.annual ? 'За год' : it.goal ? 'Награда' : coin + ' ' + pfFmt(it.price);
        button.setAttribute('aria-pressed',String(it.id===item.id));
        button.querySelector('.fa-lock').hidden=owned||!lookLock(it);
        const label=button.querySelector('span');
        if (label.innerHTML!==status) label.innerHTML=status;
        paintWardrobeItem(button.querySelector('canvas'),fitSlot,it,fitting);
    });
    list.syncFade();
    const stage = preview.querySelector('canvas'), ctx = stage.getContext('2d');
    cancelAnimationFrame(fitFrame);
    let last = -Infinity;
    function frame(t) {
        if (!stage.isConnected || shRoot.classList.contains('hidden')) return;
        if (t-last > 45) {
            last=t;
            ctx.clearRect(0,0,640,312);
            const y = 119 + Math.sin(t*.003)*4;
            paintFitting(ctx,fitting,320,y,366,t);
        }
        fitFrame = requestAnimationFrame(frame);
    }
    fitFrame = requestAnimationFrame(frame);
}
// Силуэт строится отдельно. На экран никогда не отправляем цветную
// закрытую вещь, даже на один кадр. Геометрия та же, что в полёте.
const rareMask=(()=>{
    const cache=new Map();
    function buffer(w,h){
        const c=document.createElement('canvas');
        c.width=w;c.height=h;
        return c;
    }
    function seal(g,flat=false){
        const c=g.canvas,w=c.width,h=c.height;
        g.save();g.resetTransform();
        g.globalCompositeOperation='source-in';
        const shade=g.createLinearGradient(0,h*.14,0,h*.76);
        shade.addColorStop(0,flat?'#110927':'#3e226b');
        shade.addColorStop(1,'#100923');
        g.fillStyle=shade;g.fillRect(0,0,w,h);g.restore();
    }
    // Стекло у пенсне почти прозрачно посередине. Заполняем даже эти
    // пиксели, иначе внутренняя часть градиента выдаёт материал линзы.
    function solid(g){
        const {width:w,height:h}=g.canvas;
        const a=g.getImageData(0,0,w,h);
        let count=0;
        for(let i=3;i<a.data.length;i+=4){
            const alpha=a.data[i];
            a.data[i]=alpha>=4?255:alpha*64;
            if(alpha>=4)count++;
        }
        g.putImageData(a,0,0);
        return count;
    }
    function silhouette(key,paint){
        if(cache.has(key))return cache.get(key);
        const c=buffer(324,324),g=c.getContext('2d',{willReadFrequently:true});
        g.silhouette=true;
        g.setTransform(6,0,0,6,162,210);
        paint(g);
        const count=solid(g);
        seal(g);
        // Пустой кадр до загрузки изображения не кэшируем.
        if(!count)return c;
        const out=buffer(324,324),rim=out.getContext('2d');
        for(const [x,y] of [[-2,0],[0,-2],[2,0],[0,2]])rim.drawImage(c,x,y);
        rim.globalCompositeOperation='source-in';
        rim.fillStyle='#bd91ffe8';rim.fillRect(0,0,324,324);
        rim.globalCompositeOperation='source-over';rim.drawImage(c,0,0);
        cache.set(key,out);
        return out;
    }
    function stamp(g,key,paint){
        const layer=silhouette(key,paint);
        g.save();
        g.shadowColor='#cca0ff';g.shadowBlur=5;
        g.drawImage(layer,-27,-35,54,54);
        g.restore();
    }
    function tile(canvas,item){
        if(item.sprite&&!item.sprite.naturalWidth){
            item.sprite.addEventListener('load',()=>{if(canvas.isConnected)tile(canvas,item)},{once:true});
            return;
        }
        const key='tile:'+item.id;
        if(!cache.has(key)){
            const image=buffer(canvas.width,canvas.height);
            image.className='rw-gear';
            const g=image.getContext('2d',{willReadFrequently:true});
            paintRewardIcon(image,item,0,true);
            if(!solid(g))return;
            seal(g,true);
            cache.set(key,image);
        }
        canvas.getContext('2d').drawImage(cache.get(key),0,0);
    }
    let work;
    function clear(){cache.clear();work=null}
    function preview(g,look,item,t){
        const y=182+Math.sin(t*.003)*4;
        if(!item){paintFitting(g,look,320,y,473,t);return}
        work??=buffer(640,360).getContext('2d');
        work.clearRect(0,0,640,360);
        work.maskId=item.id;
        try{
            paintFitting(work,look,320,y,473,t);
            work.save();
            work.globalCompositeOperation='source-atop';
            work.fillStyle='#280e564e';work.fillRect(0,0,640,360);work.restore();
            g.drawImage(work.canvas,0,0);
        }finally{work.maskId=null}
    }
    return {stamp,tile,preview,clear};
})();


// Личная коллекция. До нажатия «Надеть» примерка меняет только локальный черновик.
const personalWardrobe = (() => {
    let root, draft, slot, frameId, owner, editing, newAtOpen, scrollObserver, hiddenItem;
    function animatePreview(){
        cancelAnimationFrame(frameId);
        if(!root)return;
        drawPreview(performance.now());
        if(goalMotion.matches)return;
        let last=performance.now();
        function paint(t){
            if(!root||!root.isConnected)return;
            if(t-last>45){
                drawPreview(t);last=t;
            }
            frameId=requestAnimationFrame(paint);
        }
        frameId=requestAnimationFrame(paint);
    }
    function drawPreview(t){
        const g=root.querySelector('.closet-stage canvas').getContext('2d');
        g.clearRect(0,0,640,360);
        rareMask.preview(g,draft,hiddenItem,goalMotion.matches?340:t);
    }
    const tabs = {sets:'Образы',treasures:'Редкости',...LOOK_TABS};
    const identity = p=>JSON.stringify([BuboStorage.activeVkId,p?.created]);
    const same = (a,b)=>samePiece(a.hat,b.hat) && a.plumage===b.plumage;
    const matches = (a,b)=>same(a,b) && samePiece(a.hair,b.hair) && samePiece(a.glasses,b.glasses) && ['neck','pants','shoes'].every(k=>samePiece(a[k],b[k]));
    function canSaveOutfit(look) {
        return Object.keys(look).filter(k=>WARDROBE[k] && look[k].id!==WARDROBE[k][0].id &&
            (k!=='hair' || look.hat.id==='bare')).length>=2;
    }
    function outfits(p) {
        if (!Array.isArray(p.outfits)) return [];
        return p.outfits.flatMap((entry,index)=>{
            if (!entry?.look || typeof entry.name!=='string') return [];
            const look=savedLook({...p,look:entry.look});
            if (!Object.keys(look).every(k=>look[k].id===(entry.look[k]??WARDROBE[k][0].id))) return [];
            return [{id:'custom-'+index,index,name:entry.name,look}];
        });
    }
    function open() {
        const profile=pfGet();
        if (!profile || root) return;
        owner=identity(profile);
        draft=savedLook(profile);
        newAtOpen=newClothes(profile);
        const first=newAtOpen[0];
        slot=Object.keys(WARDROBE).find(k=>WARDROBE[k].some(it=>it.id===first)) || 'sets';
        if (isRarity(first)) slot='treasures';
        previewKey=null;baseLook={...draft};
        editing=outfits(profile).find(o=>matches(draft,o.look));
        const win=document.getElementById('pfWin');
        win.scrollTop=0;
        root=document.createElement('section');
        root.className='closet';
        root.setAttribute('aria-label','Гардероб');
        root.innerHTML=`
            <header><button type="button" class="closet-back win-back" aria-label="Назад в профиль"><i class="fa-solid fa-arrow-left"></i></button><span class="closet-caption">Гардероб</span></header>
            <div class="closet-scroll">
            <div class="closet-stage"><img alt="" hidden><div class="closet-sky" aria-hidden="true"><span></span></div><canvas width="640" height="360" aria-label="Примерка"></canvas>
                <strong></strong></div>
            <nav class="ru-nav" aria-label="Категории гардероба"><div class="ru-tabs" id="closetTabs">${Object.entries(tabs).map(([id,name])=>`<button class="ru-tab" data-slot="${id}">${lookTabLabel(id,name)}</button>`).join('')}</div></nav>
            <div class="closet-grid"></div>
            <div class="closet-tools"><div class="closet-palette" hidden></div><div class="closet-note" role="status"></div></div>
            </div>
            <footer><button data-dress="reset" aria-label="Отменить примерку" title="Отменить примерку"><i class="fa-solid fa-rotate-left"></i></button>
                <button data-dress="save"></button><button data-dress="wear"></button></footer>
            <dialog class="outfit-dialog" aria-labelledby="outfitTitle">
                <form>
                    <h3 id="outfitTitle"></h3>
                    <canvas width="360" height="210" aria-hidden="true"></canvas>
                    <input type="text" aria-label="Название образа" placeholder="Название образа" maxlength="24" autocomplete="off">
                    <p role="status"></p>
                    <button type="submit"></button>
                    <button type="button" data-copy>Сохранить как новый</button>
                    <button type="button" data-delete>Удалить образ</button>
                    <button type="button" data-cancel>Отмена</button>
                </form>
            </dialog>`;
        win.classList.add('in-closet');
        root.classList.toggle('short-list',Math.max(...Object.values(WARDROBE).map(items=>items.filter(it=>ownsLook(profile,it)).length),1+outfits(profile).length+MAP_LOOKS.filter(set=>ownsLook(profile,set.hat)).length)<=4);
        win.append(root);
        const scroller=root.querySelector('.closet-grid');
        const syncEdges=()=>{
            scroller.classList.toggle('more',scroller.scrollHeight-scroller.clientHeight-scroller.scrollTop>1);
            scroller.classList.toggle('scrolled',scroller.scrollTop>1);
        };
        scroller.onscroll=syncEdges;
        scrollObserver=new ResizeObserver(syncEdges);
        scrollObserver.observe(scroller);
        root.addEventListener('click',action);
        root.querySelector('dialog').addEventListener('keydown',e=>e.stopPropagation());
        root.addEventListener('keydown',e=>{ if (e.key==='Escape') close(); });
        render();
        root.querySelector('.closet-back').focus({preventScroll:true});
        goalMotion.addEventListener('change',animatePreview);
    }
    function close() {
        goalMotion.removeEventListener('change',animatePreview);
        if (!root) return false;
        cancelAnimationFrame(frameId);
        scrollObserver.disconnect();
        root.remove();
        root=editing=draft=newAtOpen=previewKey=baseLook=hiddenItem=null;
        rareMask.clear();
        document.getElementById('pfWin').classList.remove('in-closet');
        document.getElementById('pfWin').scrollTop=0;
        document.querySelector('#pfPane [data-pf="wardrobe"]')?.focus({preventScroll:true});
        return true;
    }
    function back() {
        const dialog=root?.querySelector('dialog[open]');
        if (!dialog) return close();
        dialog.close();
        return true;
    }
    let previewKey=null,baseLook=null;
    const isRarity=id=>FIGURE_TOPICS.some(key=>collectionGear.theme(key).id===id);
    function treasures(p) {
        const list=FIGURE_TOPICS.map(key=>{
            const item=collectionGear.theme(key);
            return {id:item.id,key,item,unlock:ownsLook(p,item),label:qzTheme(key).name,
                look:{...(baseLook||draft),[item.slot]:item}};
        });
        // Порядок не меняется при снятии отметки «Новое» во время примерки.
        const priority=o=>newAtOpen.includes(o.id)?2:Number(o.unlock);
        return list.sort((a,b)=>priority(b)-priority(a));
    }
    function renderTreasures(grid,list,current,fresh){
        const top=grid.scrollTop;
        grid.innerHTML=list.map(({id,key,item,unlock,label})=>{
            const on=current[item.slot].id===id;
            const status=on?'Надето':fresh.includes(id)?'Новое':unlock?'Открыто':'Закрыто';
            return `<button data-pick="${id}" aria-pressed="${previewKey===key}" class="reward-tile ${unlock?'lit':''} ${on?'worn':''}"
                style="--shine:${flightColor(qzTheme(key))}" aria-label="${label}, ${status}">
                <canvas width="240" height="168" aria-hidden="true"></canvas>
                <b>${label}</b>
                ${!unlock?'<small><i class="fa-solid fa-lock"></i></small>':!on&&fresh.includes(id)?'<span class="look-new">Новое</span>':''}
            </button>`;
        }).join('');
        grid.querySelectorAll('canvas').forEach((el,i)=>{
            const {unlock,item}=list[i];
            if(unlock)paintRewardIcon(el,item);else rareMask.tile(el,item);
        });
        grid.scrollTop=top;
    }
    function options(p) {
        if(slot==='treasures')return treasures(p);
        if (slot==='sets') {
            const classic=savedLook(null);
            const earned=MAP_LOOKS.filter(set=>ownsLook(p,set.hat) && ownsLook(p,set.plumage));
            return [
                ...outfits(p),
                {name:'Классика',id:'classic',look:classic},
                ...earned.map(set=>({
                    name:set.name,id:set.city.id,set,
                    look:{...classic,hair:WARDROBE.hair[0],plumage:set.plumage,hat:set.hat,glasses:draft.glasses}
                }))
            ];
        }
        return WARDROBE[slot].filter(it=>ownsLook(p,it)).map(it=>({
            name:it.name,id:it.id,look:{...draft,hat:slot==='hair'?LOOKS.hat[0]:draft.hat,[slot]:it.id===draft[slot].id?draft[slot]:it}
        }));
    }
    function editOutfit(p) {
        const dialog=root.querySelector('dialog'), form=dialog.querySelector('form');
        const input=form.querySelector('input'), note=form.querySelector('p');
        const save=form.querySelector('[type=submit]'), copy=form.querySelector('[data-copy]');
        const remove=form.querySelector('[data-delete]'), cancel=form.querySelector('[data-cancel]');
        const original=JSON.stringify(p.outfits);
        let source=outfits(p).find(o=>matches(draft,o.look)) || editing;
        const changed=source && !matches(source.look,draft);
        let deleting=false;
        function layout() {
            form.querySelector('h3').textContent=deleting?'Удалить образ?':!source?'Новый образ':changed?'Обновить образ':'Изменить название';
            input.hidden=deleting;
            note.textContent=deleting?'«'+source.name+'» исчезнет из списка. Все вещи останутся у тебя.':'';
            save.textContent=deleting?'Удалить':changed && source?'Обновить':'Сохранить';
            save.classList.toggle('danger',deleting);
            copy.hidden=deleting || !changed || !source;
            remove.hidden=deleting || !source || changed;
            const g=form.querySelector('canvas').getContext('2d');
            g.clearRect(0,0,360,210);
            paintFitting(g,draft,180,105,300,0);
        }
        input.value=source?.name||'';
        layout();
        dialog.showModal();
        input.select();
        cancel.onclick=()=>dialog.close();
        copy.onclick=()=>{
            source=null;
            input.value='';
            layout();
            input.focus();
        };
        remove.onclick=()=>{ deleting=true; layout(); cancel.focus(); };
        form.onsubmit=e=>{
            e.preventDefault();
            const profile=pfGet();
            if (!profile || identity(profile)!==owner) {close();return;}
            if (JSON.stringify(profile.outfits)!==original || !Object.values(draft).every(it=>ownsLook(profile,it))) {
                note.textContent='Гардероб изменился. Открой его заново.';
                return;
            }
            const list=Array.isArray(profile.outfits)?profile.outfits:[];
            if (deleting) list.splice(source.index,1);
            else {
                const name=input.value.trim().replace(/\s+/g,' ');
                if (!name) {note.textContent='Придумай название образа';input.focus();return;}
                if (list.some((item,i)=>i!==source?.index && item?.name?.toLowerCase()===name.toLowerCase())) {
                    note.textContent='Такое название уже есть';
                    input.select();
                    return;
                }
                const record={name,look:lookIds(draft)};
                if (source) list[source.index]=record;
                else list.unshift(record);
            }
            profile.outfits=list;
            try { BuboStorage.setItem(PF_KEY, JSON.stringify(profile)); }
            catch { note.textContent='Не удалось сохранить изменения';return; }
            dialog.close();
            slot='sets';
            editing=outfits(profile).find(o=>matches(draft,o.look));
            render(deleting?'Образ удалён. Вещи остались в гардеробе.':'Образ «'+editing.name+'» сохранён');
            const grid=root.querySelector('.closet-grid');
            grid.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
        };
    }
    function action(e) {
        const button=e.target.closest('button');
        if (!button || button.disabled || button.closest('dialog')) return;
        const p=pfGet();
        if (!p || identity(p)!==owner || button.classList.contains('closet-back')) { close(); return; }
        const {slot:tab,pick,dress,tone}=button.dataset;
        let msg='';
        if (tone) {
            if (slot==='hair') draft.hat=LOOKS.hat[0];
            draft={...draft,[slot]:tintItem(draft[slot],tone)};
            markLookSeen(p,[draft[slot].id]);
        } else if (tab) {
            if (slot===tab) return;
            if(slot==='treasures'&&previewKey&&!ownsLook(p,collectionGear.theme(previewKey)))draft={...baseLook};
            if(tab==='treasures')baseLook={...draft};
            previewKey=null;
            root.querySelector('.closet-grid').scrollTop=0;
            slot=tab;
            document.getElementById('pfWin').scrollTop=0;
        } else if (pick) {
            const item=options(p).find(o=>o.id===pick);
            if (!item) return;
            // Примерка меняет только черновик. Сохранение и надевание проверяют владельца.
            draft=item.look;
            if(slot==='treasures')previewKey=item.key;
            markLookSeen(p,item.set?[item.set.plumage.id,item.set.hat.id]:slot==='sets'?[]:[pick]);
            if (slot==='sets') editing=item.index!=null?item:null;
        } else if (dress==='reset') {
            draft=savedLook(p);
            baseLook={...draft};previewKey=null;
            editing=outfits(p).find(o=>matches(draft,o.look));
        } else if (dress==='save') {
            if(!Object.values(draft).every(it=>ownsLook(p,it)))return;
            editOutfit(p);
            return;
        } else if (dress==='wear') {
            if (!Object.values(draft).every(it=>ownsLook(p,it))) return;
            markLookSeen(p,Object.values(draft).map(it=>it.id));
            p.look={...p.look,...lookIds(draft)};
            try {
                BuboStorage.setItem(PF_KEY, JSON.stringify(p));
                pfPlateSync();
                pfRenderHero();
                if(slot==='treasures')baseLook={...draft};
                msg=slot==='treasures' && previewKey ? 'Редкая вещь надета' : 'Образ надет';
            } catch { msg='Не удалось надеть образ'; }
        }
        render(msg);
        if (tone && !e.detail) root.querySelector('[data-tone="'+tone+'"]')?.focus({preventScroll:true});
        if (pick && !e.detail) root.querySelector('[data-pick="'+pick+'"]')?.focus({preventScroll:true});
    }
    function renderPalette(look) {
        const panel=root.querySelector('.closet-palette');
        const dj=slot==='hat' && look.hat.id==='dj';
        const hair=slot==='hair' && look.hair.shape;
        const colors=hair?HAIR_COLORS:ACCESSORY_COLORS;
        panel.hidden=!hair && !dj && !(slot==='glasses' && look.glasses.id!=='clear' && look.glasses.id!=='bullion' && !look.glasses.collection);
        if (panel.hidden) {panel.replaceChildren();return;}
        const active=hair?look.hair.tone:dj?look.hat.tone||'auto':rimTone(look.glasses);
        const swatch=(key,name,color)=>`<button type="button" data-tone="${key}" aria-label="${name}"
            aria-pressed="${active===key}" title="${name}" style="--dye:${color}${key==='auto'?'':`;--pick:${colors[key][hair?2:1]}`}">
            ${key==='auto'?'<i class="fa-solid fa-link"></i>':''}</button>`;
        panel.innerHTML=`<div><b>Цвет ${hair?'причёски':dj?'наушников':'оправы'}</b>
            <span>${active==='auto'?'В тон очкам':colors[active][0]}</span></div>
            <div class="dyes">${dj?swatch('auto','В тон очкам','#592698'):''}
            ${Object.entries(colors).map(([key,[name,color,light,dark]])=>swatch(key,name,hair?`linear-gradient(155deg,${light},${color} 52%,${dark})`:color)).join('')}</div>`;
    }
    function rarityHint(key){
        const {due,count,left,needed}=StarBook.progress(key);
        if(due)return '100/100 звёзд · '+(left?'До майки '+left+' '+ruPlural(left,['проём','проёма','проёмов']):'Поймай майку в полёте!');
        return count+'/100 звёзд · Ещё '+needed+' '+ruPlural(needed,['звезда','звезды','звёзд'])+' до майки';
    }
    function render(msg) {
        const p=pfGet(), current=savedLook(p), look=draft;
        const dirty=!matches(current,look);
        const custom=outfits(p).find(o=>matches(look,o.look));
        const selected=MAP_LOOKS.find(set=>same(set,look));
        const title=selected ? [selected.name] : [look.plumage.name,look.hat!==LOOKS.hat[0] && look.hat.name];
        if (look.hat.id==='bare' && look.hair.shape) title.push(look.hair.name);
        if (look.glasses!==LOOKS.glasses[0]) title.push(look.glasses.name);
        const stage=root.querySelector('.closet-stage');
        const preview=slot==='treasures'&&previewKey?collectionGear.theme(previewKey):null;
        const locked=preview&&!ownsLook(p,preview);
        hiddenItem=locked?preview:null;
        animatePreview();
        for(const piece of Object.values(look)){
            const image=piece.profile||piece.sprite;
            if(image&&!image.complete)image.addEventListener('load',()=>{
                if(root&&draft===look)drawPreview(performance.now());
            },{once:true});
        }
        stage.querySelector('strong').textContent=locked?'Редкость · '+qzTheme(previewKey).name:preview?.name || custom?.name || (look[slot]?.name || title.filter(Boolean).slice(0,2).join(' · '));
        stage.style.setProperty('--glow',look.plumage.colors[0]+'55');
        const image=stage.querySelector('img');
        image.hidden=!selected || slot==='treasures';
        if (!image.hidden) cityPreview(stage,CITIES.indexOf(selected.city));
        const fresh=newClothes(p);
        const isNew=set=>fresh.includes(set.plumage.id)||fresh.includes(set.hat.id);
        root.querySelectorAll('[data-slot]').forEach(b=>{
            const key=b.dataset.slot;
            b.setAttribute('aria-pressed',String(key===slot));
            b.classList.toggle('has-new',key==='treasures'?fresh.some(isRarity):key==='sets'?MAP_LOOKS.some(isNew):WARDROBE[key].some(it=>fresh.includes(it.id)));
        });
        const tabsList=root.querySelector('#closetTabs');
        if(tabsList.dataset.activeSlot!==slot){
            tabsList.dataset.activeSlot=slot;
            syncSectionTabs(tabsList,true);
        }
        renderPalette(look);
        const grid=root.querySelector('.closet-grid'), list=options(p);
        grid.classList.toggle('sets',slot==='sets');
        grid.classList.toggle('hair',slot==='hair');
        grid.classList.toggle('compact',list.length>6);
        grid.classList.toggle('few',list.length<=2);
        grid.classList.toggle('treasures',slot==='treasures');
        if(slot==='treasures')renderTreasures(grid,list,current,fresh);
        else{
            const freshCard=o=>o.set?isNew(o.set):slot!=='sets' && fresh.includes(o.id);
            if (slot==='sets') {
                const priority=o=>o.id==='classic'?2:o.set && (newAtOpen.includes(o.set.hat.id)||newAtOpen.includes(o.set.plumage.id))?1:0;
                list.sort((a,b)=>priority(b)-priority(a));
            }
            const worn=slot==='sets' && list.find(o=>matches(current,o.look));
            const picked=slot==='sets' && list.find(o=>matches(look,o.look));
            grid.innerHTML=list.map(o=>{
                const label=slot==='sets'?o.name:o.name
                    .replace('путешественника','путешествен\u00adника')
                    .replace('Кибернетическое','Кибернети\u00adческое')
                    .replace('Геометрические','Геометри\u00adческие');
                const active=slot==='sets'?o===picked:look[slot].id===o.look[slot].id;
                const on=slot==='sets'?o===worn:current[slot].id===o.look[slot].id;
                const status=on?'Надето':o.index!=null?'Мой образ':o.set?'<span class="look-goal"><span>За ' + StarBook.mapGoal + ' побед</span> <span>на 3 <i class="fa-solid fa-star" aria-label="звезды"></i></span></span>':'Базовый';
                return `<button class="${slot!=='sets'&&emptyPiece(o.look[slot])?'empty-piece':''}" data-pick="${o.id}" aria-pressed="${active}">
                    ${freshCard(o)?'<span class="look-new">Новое</span>':''}
                    <canvas width="180" height="150"></canvas><b>${pfEsc(label)}</b>
                    ${slot!=='sets'&&!on?'':`<small class="${on?'wearing':'owned'}">${status}</small>`}
                </button>`;
            }).join('');
            grid.querySelectorAll('canvas').forEach((canvas,i)=>{
                if (slot!=='sets' && emptyPiece(list[i].look[slot]))return;
                if (slot==='hair') paintFitting(canvas.getContext('2d'),list[i].look,90,74,212,10);
                else if (slot==='sets') paintFitting(canvas.getContext('2d'),list[i].look,90,81,209,10);
                else paintWardrobeItem(canvas,slot,list[i].look[slot],look);
            });
        }
        const btn=root.querySelector('[data-dress="wear"]');
        btn.disabled=!dirty||!!locked;
        btn.textContent=locked?'Закрыто':dirty?'Надеть':'Надето';
        root.querySelector('[data-dress="save"]').disabled=!!locked || (!custom && !canSaveOutfit(look));
        root.querySelector('[data-dress="reset"]').disabled=!dirty;
        root.querySelector('[data-dress="save"]').textContent=custom?'Изменить':'Сохранить образ';
        const note=root.querySelector('.closet-note');
        note.hidden=!msg && !root.querySelector('.closet-palette').hidden;
        const hint=slot!=='treasures'?'':!preview?
            'Собери 100 звёзд в одной теме на любых картах. Поймай майку в полёте!':
            !locked?'Можно сочетать с другими вещами.':
            rarityHint(previewKey);
        note.textContent=msg || (hint&&formatOwlSpeech(hint)) || (slot==='sets' ?
            (custom ? 'Выбери другие вещи, чтобы обновить образ или сохранить новый.' :
             selected ? 'Образ карты «'+selected.city.name+'». Очки выбирай отдельно.' :
             'Собери свой образ или финишируй 5 раз на три звезды на одной карте.') :
            slot==='hair'?'Выбери причёску и её цвет. Под шапкой причёска скрыта.':
            'Здесь твои вещи из лавки и награды. Менять их можно бесплатно.');
    }
    return {open,close,back};
})();

function paintFitting(g,look,x,y,size,t) {
    const previous = owlLook;
    try {
        owlLook = look;
        window.__owlPortrait(g,1,x,y,size,'normal',.5+.45*Math.sin(t*.005),false,t,0,0);
    } finally { owlLook = previous; }
}
