// Артефакты «Ночного города» и «Парка будущего». Рисунок каждого предмета автономен.
// Координаты 0…100. Палитры общие, SVG-градиенты создаются только для выбранных цветов.
(() => {
    const ink='#25113d', ice='#fffdef', lemon='#fff6a8';
    const palette={
        gold:['#fff59c','#ffbe38','#ec6221'], blue:['#adffff','#49baff','#3f46ca'],
        pink:['#ffc2ed','#ff57b9','#ab258a'], red:['#ffbd91','#ff5546','#b61c53'],
        mint:['#caffc9','#34efcd','#0679a2'], plum:['#edc3ff','#ac6aff','#522abc'],
        steel:['#ffffff','#b7d6ff','#6760b0'], dark:['#6a5fa0','#372664','#100c32'],
        tan:['#ffe6ad','#da8c45','#884432'], lime:['#f5ff99','#a1ea45','#269c70']
    };
    const sets={};
    let prefix, used;
    function color(c){
        if(!palette[c])return c;
        used.add(c);
        return 'url(#'+prefix+c+')';
    }
    const p=(d,c=ink,s=ink,w=3.5)=>'<path d="'+d+'" fill="'+color(c)+'" stroke="'+s+'" stroke-width="'+w+'"/>';
    const f=(d,c=ink)=>p(d,c,'none');
    const l=(d,c=ice,w=3)=>p(d,'none',c,w);
    const e=(x,y,r,c,yR=r,s=ink,w=3.5)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+r+'" ry="'+yR+'" fill="'+color(c)+'" stroke="'+s+'" stroke-width="'+w+'"/>';
    const dot=(x,y,r,c=ice)=>e(x,y,r,c,r,'none');
    const box=(x,y,w,h,r,c,s=ink,b=3.5)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+color(c)+'" stroke="'+s+'" stroke-width="'+b+'"/>';
    const rot=(a,art,x=50,y=50)=>'<g transform="rotate('+a+' '+x+' '+y+')">'+art+'</g>';
    const row=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
    const spark=(x,y,r=8,c=lemon)=>f('M'+x+' '+(y-r)+'l'+[r*.25,r*.78,r*.7,r*.22,-r*.7,r*.21,-r*.25,r*.79,-r*.25,-r*.79,-r*.7,-r*.21,r*.7,-r*.22].join(' ')+'Z',c);
    function topic(id,make){
        const list=sets[id]=[];
        make((name,hue,draw)=>{
            prefix='cp-'+id+'-'+list.length+'-';
            used=new Set();
            const drawing=draw();
            const defs=[...used].map(c=>{
                const [a,b,z]=palette[c];
                return '<linearGradient id="'+prefix+c+'" x2="30%" y2="100%"><stop stop-color="'+a+'"/><stop offset=".5" stop-color="'+b+'"/><stop offset="1" stop-color="'+z+'"/></linearGradient>';
            }).join('');
            list.push([name,palette[hue][1],'<defs>'+defs+'</defs><g stroke-linecap="round" stroke-linejoin="round">'+drawing+'</g>']);
        });
    }

    topic('kino',add=>{
        add('Кресло','red',()=>l('M23 56L74 90M77 56L26 90',ink,12)+l('M23 56L74 90M77 56L26 90','#ffa544',6)+box(18,12,64,34,6,'red')+box(11,42,78,19,6,'tan')+box(24,43,52,16,5,'red')+l('M25 19H61')+spark(73,24));
        add('Катушка','plum',()=>p('M31 59Q57 65 64 77T91 68L90 82Q73 97 56 85L30 77Z','plum')+
            e(44,45,34,'steel')+e(44,45,29,'plum')+row(5,i=>rot(i*72,e(44,27,7.5,'dark',7.5,ice,1.4),44,45))+
            e(44,45,7,'gold')+spark(78,20,10)+l('M71 83l6-1'));
        add('3D-очки','blue',()=>rot(-10,box(7,25,86,51,9,'steel')+box(13,32,33,36,6,'red')+box(54,32,33,36,6,'blue')+l('M19 54L32 39M60 54L73 39',ice,5))+spark(77,20));
        add('Камера','blue',()=>rot(-7,e(32,32,17,'steel')+e(64,31,15,'steel')+
            [32,64].map(x=>e(x,31,8,'dark')+dot(x-2,28,2.5)).join('')+
            p('M65 52L88 43V78L65 67Z','blue')+box(12,44,55,36,8,'blue')+box(20,53,28,16,5,'dark')+
            dot(58,54,4,'red')+l('M27 59h12M82 53V64'))+spark(19,79));
        add('Билет','gold',()=>rot(-30,p('M10 28H90V42C80 42 80 58 90 58V72H10V58C20 58 20 42 10 42Z','gold')+
            box(24,34,32,32,6,'red','#fff3ad',2)+f('M40 37l4 9 10 1-8 7 2 9-8-5-9 5 2-9-7-7 10-1Z',lemon)+
            l('M63 32v5m0 9v8m0 9v5M72 38V62M77 41V59','#8a3722',3))+spark(22,21)+spark(76,80,6));
        add('Софит','mint',()=>l('M46 63V77M31 88L46 77 63 88',ink,10)+l('M46 63V77M31 88L46 77 63 88','#a3c8ed',4)+
            rot(-24,box(12,28,58,39,9,'mint')+p('M60 28L82 18V77L60 67Z','dark')+
            e(79,47,10,'gold',29)+e(80,46,5,ice,20,'none')+l('M20 37H46M21 45H31')+e(39,59,9,'gold'))+spark(25,19,10));
        add('Премия','gold',()=>box(26,73,48,13,4,'dark')+box(34,63,32,11,3,'gold')+
            p('M45 70L38 44 14 30Q44 37 50 14Q56 37 86 30L62 44 55 70Z','gold')+
            p('M50 8l8 17 19 2-14 13 4 18-17-9-17 9 4-18-14-13 19-2Z','gold')+
            f('M50 15V37L31 30 45 29Z',ice)+l('M43 79H57',lemon)+spark(18,55)+spark(80,16,7));
    });

    topic('series',add=>{
        add('Экран','plum',()=>l('M31 12L49 31 68 13','#a1b9ff',5)+dot(31,12,4,'gold')+dot(68,13,4,'gold')+
            box(20,71,13,15,4,'gold')+box(68,71,13,15,4,'gold')+box(10,26,80,53,10,'plum')+box(17,33,49,38,10,'blue')+
            f('M35 41L54 52 35 63Z',ice)+e(78,42,6,'gold')+l('M74 56H82M74 64H82','#eab5ff',4)+spark(14,28));
        add('Пульт','red',()=>rot(27,box(29,9,42,82,11,'dark')+l('M35 29V20Q35 15 42 15','#cda7ff')+
            dot(58,22,6,'red')+e(50,46,14,'blue')+e(50,46,6,'plum')+
            row(6,i=>box(36+(i%3)*10,66+Math.floor(i/3)*9,8,6,2,['red','gold','mint','steel','steel','steel'][i],'none')))+spark(19,27)+spark(81,66,9));
        add('Диван','pink',()=>box(19,24,62,47,12,'pink')+l('M27 42V37Q27 30 36 30M50 31V52','#ffe1ec')+
            rot(18,box(55,35,22,21,5,'gold'),65,46)+box(18,69,12,13,4,'tan')+box(70,69,12,13,4,'tan')+
            box(17,53,66,21,6,'red')+box(9,44,17,30,7,'pink')+box(74,44,17,30,7,'pink')+l('M33 59H67','#ffb8ce')+spark(61,16,9));
        add('Кассета','mint',()=>rot(-16,box(10,24,80,55,7,'dark')+box(16,30,68,31,6,'mint')+
            box(21,35,58,20,10,'dark')+e(32,45,7,'steel')+e(68,45,7,'steel')+dot(32,45,3,ink)+dot(68,45,3,ink)+
            box(44,38,12,14,2,'pink','none')+l('M23 69H77','#d7ecff',5))+spark(20,18)+spark(77,80,7));
        add('Антенна','blue',()=>p('M30 82L42 55H55L65 82Z','plum')+box(22,79,51,10,5,'steel')+
            p('M14 22C-1 75 55 91 80 66Z','blue')+rot(34,e(47,44,39,'steel',13),47,44)+
            l('M46 46L61 24',ink,9)+l('M46 46L61 24',ice,4)+e(62,23,8,'gold')+
            l('M67 11Q78 14 78 25M83 11L89 19','#85f9ff',4)+spark(17,56));
        add('Будильник','red',()=>l('M35 69L25 85M65 69L75 85','#ffb742',7)+
            rot(-37,e(24,24,16,'red',10),24,24)+rot(37,e(76,24,16,'red',10),76,24)+
            e(50,51,31,'red')+e(50,51,24,'steel')+l('M50 33V51L62 57',ink,5)+dot(50,51,4,'gold')+
            l('M15 12L9 20M85 12L91 20',lemon,4)+spark(78,68));
        add('Спойлер','gold',()=>e(49,50,36,'gold')+l('M25 42Q31 32 39 40M58 40Q66 32 72 42',ink,5)+
            box(22,54,55,14,7,'dark')+row(5,i=>l('M'+(31+9*i)+' 58v6',lemon,4))+
            rot(-24,box(67,58,12,23,4,'steel')+dot(73,74,3,ink),73,58)+spark(80,22)+spark(18,73,6));
    });

    topic('music',add=>{
        add('Винил','pink',()=>e(49,50,39,'dark')+e(49,50,31,'none',31,'#69569c',2)+
            f('M19 30Q28 17 42 15L49 50ZM79 69Q70 83 56 85L49 50Z','#a597f1')+
            e(49,50,17,'pink')+e(49,50,6,'gold')+dot(49,50,2,ink)+spark(76,23)+spark(14,64,7));
        add('Наушники','mint',()=>p('M9 65V47A41 41 0 0 1 91 47V65H78V47A28 28 0 0 0 22 47V65Z','plum')+box(9,43,27,42,10,'mint')+box(64,43,27,42,10,'mint')+l('M17 53V70M72 53V70')+spark(72,20));
        add('Гитара','red',()=>p('M23 52Q28 31 44 43L59 57Q69 74 47 77Q35 98 18 82Q2 66 23 52','red')+
            p('M35 57L68 20L78 30L45 67Z','tan')+p('M62 19L80 8L91 19L80 37Z','gold')+
            e(39,61,9,'dark')+l('M76 22L29 71','#ffeabf',2.4)+l('M23 67L32 77',ink,5)+l('M16 66Q16 62 20 59')+spark(27,25)+spark(77,65));
        add('Барабан','plum',()=>p('M14 39H86V74Q50 94 14 74Z','plum')+l('M18 45L33 76 50 51 67 76 82 45','#ffdf77',5)+
            e(50,39,36,'steel',13)+l('M22 39Q32 32 51 32')+l('M20 14L45 40M82 12L60 37','#ffb936',6)+
            e(42,38,7,'gold')+e(61,36,7,'gold')+spark(86,68,7));
        add('Клавиши','blue',()=>rot(-24,box(10,25,80,50,6,'blue')+box(15,37,70,33,3,'steel')+
            row(4,i=>l('M'+(29+14*i)+' 39v29',ink,2.5))+
            [25,39,67].map(x=>box(x,37,8,19,1,'dark',ink,2)).join('')+
            dot(21,31,3,'red')+dot(29,31,3,lemon)+l('M61 31H78'))+spark(21,21)+spark(76,77));
        add('Микрофон','pink',()=>rot(36,p('M38 43H62L58 89H42Z','plum')+e(50,32,22,'steel')+
            l('M33 21L63 47M45 13L69 33M56 14L32 37M66 21L38 46','#5e4d93',3)+
            box(30,44,40,12,5,'pink')+box(46,62,8,15,4,'dark')+dot(50,66,2.6,lemon))+spark(20,34)+spark(74,76));
        add('Труба','gold',()=>rot(-19,p('M25 42H62L84 26V67L62 53H36C19 53 24 65 34 65H56V76H31C6 76 10 46 25 42','gold')+
            e(84,46,6,'red',21)+row(3,i=>box(29+i*12,32,8,28,2,'gold',ink,2.6)+l('M'+(28+i*12)+' 31h9',lemon,5))+
            box(10,39,11,15,3,'gold')+l('M64 45l10-6'))+spark(17,30)+spark(79,72));
    });

    const wheel=(x,y,r=11)=>e(x,y,r,'dark')+dot(x,y,r*.54,'steel')+dot(x,y,2,ink);
    topic('transport',add=>{
        add('Самолёт','blue',()=>rot(41,p('M44 32L9 54V65L43 54 41 73 30 81V88L50 84 70 88V81L59 73 57 54 91 65V54L56 32Z','blue')+
            p('M43 69C38 21 44 9 50 9S62 21 57 69L50 83Z','steel')+
            l('M45 27Q50 23 55 27',ink,5)+l('M48 34V54')+
            l('M15 54v7M85 54v7','#ff5865',6))+spark(22,25)+spark(79,76));
        add('Велосипед','mint',()=>e(24,63,20,'dark',20,'#b4ceff',5)+e(76,63,20,'dark',20,'#b4ceff',5)+l('M24 63L39 35H64L47 63H24M47 63L34 23M76 63L60 18H73',ink,9)+l('M24 63L39 35H64L47 63H24M47 63L34 23M76 63L60 18H73','#58ffee',5)+box(23,18,23,9,4,'gold')+dot(47,63,6,lemon));
        add('Экспресс','red',()=>p('M37 67L16 88H26L50 69 75 88H85L64 67Z','steel')+
            box(21,10,58,66,14,'red')+box(27,22,46,24,7,'blue')+l('M34 34L39 29M44 38L53 29')+
            box(42,14,16,5,2,lemon,'none')+l('M26 50H74',ice,4)+e(34,61,6,'gold')+e(66,61,6,'gold')+
            l('M44 68H56',ink,4)+spark(79,18));
        add('Пароход','mint',()=>box(40,13,16,28,3,'red')+l('M42 20H54',ice,4)+box(24,33,52,25,6,'steel')+
            row(3,i=>box(30+15*i,39,10,10,3,'blue',ink,2))+
            p('M9 55L50 49 91 55 73 80H27Z','blue')+f('M50 52L88 57 72 78H50Z','#4542a9')+
            e(50,65,10,'red')+e(50,65,5,ice)+l('M12 80Q22 90 31 80Q40 90 50 80Q60 90 69 80Q79 90 88 80','#6ffff6',6)+spark(74,19));
        add('Цеппелин','plum',()=>rot(-17,box(39,59,25,18,5,'tan')+l('M46 69H56',lemon,5)+
            p('M31 37L9 22V72L31 57Z','plum')+e(54,46,36,'pink',23)+
            p('M19 46Q53 28 90 46Q53 63 19 46Z','gold',ink,2.5)+l('M34 35Q45 28 61 30'))+spark(26,18)+spark(77,70));
        add('Скутер','pink',()=>wheel(23,69,13)+wheel(76,69,13)+p('M9 61Q14 39 36 45L49 59H61L56 27H68L80 60L65 69H37Q36 59 9 61','pink')+
            box(16,37,29,10,5,'dark')+l('M47 22H64',ink,7)+e(69,25,11,'gold')+l('M19 51H28M64 35L69 51')+spark(32,21));
        add('Вертолёт','lime',()=>l('M32 79H84M47 79L53 60M70 79L64 60M57 35V19M25 19H89','#cfe6ff',5)+
            p('M36 42L18 39 10 26V52L42 61Z','lime')+e(59,51,29,'lime',21)+
            p('M57 30Q85 30 88 54H60Z','blue')+l('M67 37L72 39')+e(15,41,7,'gold')+dot(44,52,5,ink)+spark(19,72));
    });

    const eye=(x,y,r=5)=>dot(x,y,r,ink)+dot(x+1,y-2,r*.33);
    topic('cartoons',add=>{
        add('Эскиз','gold',()=>rot(42,p('M37 67L50 90 63 67Z','tan')+f('M44 79H56L50 90Z')+
            box(37,12,26,56,3,'gold')+l('M44 26V61',lemon,4)+box(37,8,26,16,5,'pink')+box(35,19,30,9,3,'steel'))+
            spark(24,22)+l('M27 86Q35 76 48 81T75 73','#ff99ee',4));
        add('Радуга','blue',()=>['#271236','#fa5381','#ffca45','#6bf4cf','#9e69fc','#271236'].map((c,i)=>
            l('M'+(13+i*5)+' 64a'+(37-i*5)+' '+(37-i*5)+' 0 0 1 '+(74-10*i)+' 0',c,i===0||i===5?4:7)).join('')+
            [0,53].map(x=>p('M'+(x+17)+' 78c-12 0-13-16-3-18 2-13 19-13 20 1 11 1 10 17-2 17Z','steel',ink,3)).join('')+spark(28,19)+spark(76,24,6));
        add('Бант','pink',()=>p('M49 37Q3 0 10 47Q2 97 49 63Q97 97 90 47Q97 0 49 37Z','pink')+l('M25 43L46 50L26 58M76 43L54 50L75 58','#8a235e',4)+e(50,50,14,'gold')+l('M16 39Q14 24 31 32')+spark(74,29));
        add('Замок','plum',()=>box(30,38,40,45,2,'pink')+p('M27 38L50 10 73 38Z','plum')+dot(50,30,4,lemon)+
            [10,68].map(x=>box(x,49,22,34,2,'steel')+p('M'+(x-1)+' 49l12-22 12 22Z','blue')+box(x+8,56,6,14,3,ink,'none')).join('')+
            p('M40 84V67Q50 51 60 67V84Z','dark')+spark(71,16)+spark(33,46,6));
        add('Шарик','gold',()=>l('M49 68Q60 78 44 91',ice,4)+p('M48 59L41 75H58Z','red')+e(50,36,29,'red',31)+l('M30 34Q31 20 44 16',ice,6)+spark(76,30));
        add('Облако','mint',()=>p('M38 74C18 82 7 65 16 53C1 39 13 24 30 25C35 7 59 8 66 23C84 15 98 36 85 48C99 67 79 80 63 73L39 89L44 72Z','mint')+
            l('M29 36Q21 35 20 42')+p('M46 30H57L54 52H48Z','dark')+dot(51,62,5,ink)+spark(77,32));
        add('Кадр','plum',()=>rot(-14,box(20,19,61,65,6,'plum')+box(15,13,61,65,6,'steel')+
            row(4,i=>box(20+i*14,18,8,6,1,ink,'none'))+
            p('M29 53Q22 27 39 34Q48 18 58 34Q74 30 65 52Q64 68 47 68T29 53Z','gold')+
            eye(40,49,4)+eye(55,49,4)+l('M43 58Q48 63 53 58',ink))+spark(83,27));
    });

    topic('games',add=>{
        add('Консоль','plum',()=>rot(-12,box(20,8,60,84,11,'plum')+box(27,16,46,38,5,'dark')+box(32,21,36,28,2,'mint')+l('M38 37L47 28')+l('M30 69H46M38 61V77',ink,6)+dot(61,74,5,lemon)+dot(70,64,5,lemon))+spark(76,19));
        add('Ботинок','red',()=>p('M18 15H54V46Q87 44 90 68V82H10V53H18Z','red')+p('M10 69H90V83H10Z','gold')+l('M32 29H53M32 41H53M44 52L57 59',ice,5)+spark(74,36));
        add('Джойстик','blue',()=>p('M10 60L47 43 90 56V71L51 89 10 75Z','plum')+
            p('M10 60L47 43 90 56 51 73Z','blue')+e(45,58,14,'dark',7)+
            rot(-15,box(39,23,11,38,3,'steel')+e(44,23,16,'red')+dot(39,18,5),44,58)+
            e(70,56,7,'gold',5)+spark(74,29));
        add('Аркада','mint',()=>p('M18 11H82L76 56 85 62V88H15V62L24 56Z','plum')+
            box(25,18,50,10,3,'gold')+box(28,30,44,25,4,'dark')+
            f('M37 43h5v-6h16v6h5v7h-5v-3H42v3h-5Z','#83ffe3')+l('M18 64H82','#e3befe',5)+
            box(39,71,22,10,2,'dark')+dot(30,60,4,'red')+spark(81,36));
        add('Модуль','gold',()=>rot(12,p('M17 14H83V33H89V65H83V85H17V65H11V33H17Z','plum')+
            box(25,21,50,42,4,'dark')+p('M51 25L35 45H48L43 59 65 37H52L59 25Z','gold',ink,2)+
            row(5,i=>box(29+9*i,71,6,12,1,lemon,'none')))+spark(18,21));
        add('Флажок','mint',()=>rot(-10,
            box(17,14,8,77,4,'steel')+
            p('M25 19Q42 8 58 18Q76 26 89 15L86 57Q72 67 55 58Q41 52 25 61Z','mint')+
            f('M26 21L41 17V31L26 35ZM41 31L56 35V49L41 45ZM56 20L71 24V38L56 35ZM71 38L86 33V47L71 52Z','dark')+
            e(21,13,7,'gold'))+spark(77,69));
        add('Портал','blue',()=>rot(18,
            e(50,50,33,'plum',43)+e(50,50,25,'dark',35)+
            l('M24 35Q33 10 54 12M76 65Q67 90 46 88','#a1fcff',4)+
            l('M61 27C35 19 24 72 51 72C67 72 71 42 57 42Q46 42 46 55','#71f6ff',5))+
            spark(74,21)+spark(21,75));
    });

    topic('memes',add=>{
        add('Лайк','blue',()=>p('M23 45C52 39 39 10 54 11Q69 12 61 39L82 39C95 39 87 78 76 82L23 80Z','gold')+
            l('M53 19Q53 36 42 43')+l('M78 50H86M76 61H84M74 71H80','#a33d3a')+box(11,42,21,44,4,'blue')+dot(21,75,4)+spark(76,23));
        add('Котик','gold',()=>p('M16 48L19 13 42 29Q50 27 58 29L81 13 84 48C102 101-3 101 16 48','gold')+
            f('M23 39L25 24 35 33ZM65 33L75 24 77 39Z','#ee6078')+eye(34,52,7)+eye(66,52,7)+
            f('M45 59H55L50 65Z')+l('M40 66Q45 73 50 65Q55 73 60 66M11 59L26 63M74 63L89 59',ink)+spark(54,16));
        add('Хайп','red',()=>rot(-19,p('M26 50H46V86H26Z','plum')+p('M11 30H36L76 9V73L36 54H11Z','red')+box(8,28,24,28,5,'gold')+l('M42 35L67 22M85 28L91 24M85 42H94M85 56L91 60',ice,4)));
        add('Капибара','gold',()=>e(26,39,11,'tan')+e(66,36,10,'tan')+
            p('M17 61C15 24 67 21 76 48Q95 56 90 74C87 95 8 97 17 61Z','tan')+
            e(71,68,19,'dark',16)+eye(45,53)+l('M63 63l3 2M77 63l-2 2M66 74H76','#ffc49b')+
            e(44,23,13,'gold',11)+p('M46 13Q52 4 62 12Q56 19 46 13','lime',ink,2.4)+spark(19,21));
        add('Чат','mint',()=>p('M23 20H78Q90 20 90 32V62Q90 74 78 74H47L24 89V74Q10 74 10 62V32Q10 20 23 20','mint')+
            l('M18 37Q16 27 29 27')+row(3,i=>dot(31+19*i,48,6,ink))+spark(77,19));
        add('Репост','blue',()=>p('M11 79Q10 38 51 34L49 13 91 45 51 81V61Q26 60 11 79Z','blue')+
            l('M23 54Q31 42 57 40L56 28 76 43')+spark(21,26)+spark(80,76));
        add('Хештег','gold',()=>rot(10,p('M27 10H42V30H61V10H76V30H90V44H76V58H90V72H76V90H61V72H42V90H27V72H10V58H27V44H10V30H27ZM42 44V58H61V44Z','gold')+l('M31 16V35H16M66 15V33'))+spark(82,73));
    });

    topic('humor',add=>{
        add('Дудка','mint',()=>rot(-33,p('M10 45H86V56H10Z','gold')+p('M28 42L66 25V75L28 58Z','mint')+
            l('M36 40L42 61M47 36L55 67',ice,5)+box(62,23,10,54,4,'pink')+e(81,50,12,'pink')+dot(81,49,5,'gold'))+
            spark(16,26)+spark(82,73)+l('M69 13V8M82 17L88 11','#ff91da',4));
        add('Подушка','pink',()=>rot(-18,p('M11 30L8 16L26 19Q50 12 74 19L92 16L89 30Q96 50 89 70L92 84L74 81Q50 88 26 81L8 84L11 70Q4 50 11 30Z','pink')+l('M19 34Q22 26 38 26')+l('M32 42L40 46L32 50M68 42L60 46L68 50M39 59Q50 72 61 59',ink,4)));
        add('Челюсти','red',()=>rot(-9,
            p('M10 43Q9 17 49 17Q90 17 90 43V65Q90 86 50 86Q10 86 10 65Z','red')+
            box(13,37,74,34,11,'dark')+
            row(5,i=>box(15+14*i,35,14,15,4,'steel',ink,2)+box(15+14*i,58,14,15,4,'steel',ink,2))+
            l('M22 30Q31 24 45 24'))+spark(78,22));
        add('Маска','gold',()=>rot(12,p('M15 17Q50 31 85 17Q89 71 50 89Q11 71 15 17','gold')+
            f('M23 38Q34 34 44 45Q28 52 23 38M77 38Q66 34 56 45Q72 52 77 38')+
            p('M31 56Q50 65 69 56Q51 89 31 56','red')+l('M25 25L45 30')+dot(25,51,4,'pink')+dot(75,51,4,'pink'))+spark(79,71));
        add('Сюрприз','red',()=>box(16,48,68,38,5,'red')+box(41,49,18,37,2,'gold')+rot(-13,box(12,21,76,15,4,'pink')+
            p('M50 24C10 22 28 -3 50 19C69 -3 90 22 50 24Z','gold')+box(42,19,16,17,2,'gold'),50,26)+
            spark(50,41,12)+spark(21,43,6)+spark(80,37,7)+l('M24 55V68'));
        add('Грим','pink',()=>l('M37 44Q50 36 63 44',ink,6)+
            [29,71].map(x=>e(x,45,17,'blue',17,ink,6)+l('M'+(x-8)+' 46l8-8')).join('')+
            l('M15 20L40 25M60 25L85 20',ink,9)+
            p('M50 67C31 51 28 82 13 67Q23 92 50 78Q77 92 87 67C72 82 69 51 50 67','dark')+
            e(50,58,14,'red')+dot(46,53,4));
        add('Усы','plum',()=>p('M50 41Q68 17 81 48Q90 57 94 37Q99 82 50 65Q1 82 6 37Q10 57 19 48Q32 17 50 41Z','plum')+l('M24 49Q32 35 42 43M57 43Q66 35 74 49')+spark(52,30));
    });
    Object.assign(window.relicArtSets ||= {},sets);
})();
