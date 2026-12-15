// Артефакты Северного сияния и Ночного леса. Координаты в поле 100 × 100.
(() => {
    const ink='#24123e', milk='#fffee6', sun='#ffdb62';
    const paints={
        gold:['#fff9a6','#ffc849','#e46415'], ice:['#e4fffe','#67e3ff','#1e67d9'],
        jade:['#c9ffba','#45edba','#008f9b'], pink:['#ffd4f7','#ff70bd','#b02489'],
        fire:['#ffda82','#ff6857','#b61b55'], violet:['#ead7ff','#b985ff','#5726b9'],
        pearl:['#ffffff','#d8eaff','#7780cc'], wood:['#ffdf95','#d57c48','#81304e'],
        night:['#9170dc','#504391','#23184f']
    };
    const path=(d,c,s=ink,w=3.6)=>`<path d="${d}" fill="${c}" stroke="${s}" stroke-width="${w}"/>`;
    const fill=(d,c)=>path(d,c,'none');
    const line=(d,c=milk,w=3)=>path(d,'none',c,w);
    const oval=(x,y,r,c,h=r,s=ink,w=3.6)=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${h}" fill="${c}" stroke="${s}" stroke-width="${w}"/>`;
    const dot=(x,y,r,c=milk)=>oval(x,y,r,c,r,'none');
    const box=(x,y,w,h,r,c,s=ink,t=3.6)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${s}" stroke-width="${t}"/>`;
    const rot=(a,html,x=50,y=50)=>`<g transform="rotate(${a} ${x} ${y})">${html}</g>`;
    const spark=(x,y,r=8,c=milk)=>`<path transform="translate(${x} ${y}) scale(${r/10})" d="M0 -10L2.6 -2.6 9 0 2.6 2.6 0 10 -2.6 2.6 -9 0 -2.6 -2.6Z" fill="${c}"/>`;
    const each=(arr,fn)=>arr.map(fn).join('');
    const band=(d,c,w)=>line(d,ink,w+6)+line(d,c,w);
    // Встраиваем только нужные краски. Ссылки не пересекаются при сборке атласа.
    let seq=0;
    const icon=(name,color,body)=>{
        const id='nf'+(++seq)+'-', used=new Set();
        body=body.replace(/"(\w+)"/g,(src,k)=>{
            if(!Object.hasOwn(paints,k))return src;
            used.add(k);
            return '"url(#'+id+k+')"';
        });
        const defs=each([...used],k=>{
            const [a,b,c]=paints[k];
            return `<linearGradient id="${id+k}" x1="20%" y1="0%" x2="70%" y2="100%"><stop stop-color="${a}"/><stop offset=".54" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
        });
        return [name,paints[color][1],`<defs>${defs}</defs><g stroke-linecap="round" stroke-linejoin="round">${body}</g>`];
    };

    const space=[
        icon('Марсоход','gold',box(16,39,68,29,6,'gold')+band('M50 39V24',milk,5)+box(30,10,40,19,6,'pearl')+dot(41,20,6,ink)+dot(59,20,6,ink)+each([22,50,78],x=>oval(x,73,13,'night')+dot(x,73,6,sun))+line('M25 47H52')+spark(83,24)),
        icon('Сатурн','gold',rot(-24,
            oval(50,50,45,'none',11,ink,11)+oval(50,50,45,'none',11,'#cc80ff',6)+
            oval(50,50,31,'gold')+line('M27 35Q48 45 75 40','#fff3b1',5)+line('M36 72Q55 77 72 66','#df6438',6)+
            band('M5 50C5 65 95 65 95 50','#f3acff',6)+line('M11 53Q25 60 58 59'))+spark(20,19)+spark(81,74,7,sun)),
        icon('Комета','ice',
            path('M56 77Q76 58 86 13L64 32 69 14 39 40 42 27Q14 44 14 66Q30 100 56 77Z','ice')+
            fill('M26 56L55 34 48 53 76 29 54 68Z',milk)+oval(35,65,21,'violet')+
            path('M16 66L30 48 43 51 35 61 24 61Z','#e7c7ff','none')+dot(43,70,6,'#733bb7')+spark(19,31,9,sun)+spark(77,68)),
        icon('Спутник','violet',rot(37,
            band('M13 54H86','#bbbbed',6)+each([8,68],x=>box(x,37,24,34,4,'violet')+line('M'+(x+12)+' 39v30m-10 -15h20','#ebdbff',2.6))+
            box(36,31,28,47,7,'gold')+box(36,57,28,13,3,'pearl')+
            path('M24 24H76Q50 56 24 24Z','pearl')+line('M50 11V26',ink,4)+oval(50,11,5,'fire')+line('M43 40V51'))+spark(17,21)+spark(82,80,7,sun)),
        icon('Месяц','gold',path('M49 10A40 40 0 1 0 90 53Q40 85 49 10Z','gold')+
            line('M17 56Q14 34 34 21',milk,5)+dot(33,69,6,'#dc7738')+dot(46,76,3,'#ec9237')+
            path('M71 14L76 27 89 31 76 36 71 50 66 36 53 31 66 27Z','ice')+spark(70,30,7)+spark(48,49,6)),
        icon('Телескоп','ice',band('M27 84L45 51 65 84M45 51V84','#e8c180',6)+
            rot(-26,box(9,36,49,17,3,'violet')+box(25,31,54,27,5,'ice')+box(34,30,8,29,2,'gold')+
            box(70,26,13,37,4,'gold')+oval(83,44,6,'night',16)+line('M45 37H64'))+oval(44,55,7,'gold')+spark(24,22,9,sun)),
        icon('НЛО','jade',rot(-12,
            path('M21 57L13 75Q50 97 87 75L79 57Z','jade')+
            oval(50,52,42,'violet',17)+path('M22 46C23 4 77 4 78 46Q50 60 22 46Z','ice')+
            path('M33 48C31 23 69 23 67 48Q50 55 33 48Z','jade')+dot(43,41,3,ink)+dot(57,41,3,ink)+
            line('M34 30Q38 22 50 21')+each([21,40,60,79],x=>dot(x,x<30||x>70?54:60,4,sun)))+spark(17,25))
    ];

    const phys=[
        icon('Магнит','fire',rot(37,
            path('M17 16H38V55A12 12 0 0 0 62 55V16H83V55A33 33 0 0 1 17 55Z','fire')+
            each([17,62],x=>box(x,14,21,21,3,'pearl'))+line('M23 41V55Q23 70 39 78','#ffd484',4))+
            fill('M48 9L35 25H45L42 36 59 17H50L56 9Z',sun)+spark(82,68)),
        icon('Лампа','gold',path('M35 68C33 55 18 52 18 35A32 28 0 0 1 82 35C82 52 67 55 65 68Z','gold')+
            line('M45 68L38 39 50 49 62 39 55 68','#cb5031',5)+line('M27 33Q31 18 48 16',milk,5)+
            box(34,65,32,23,9,'violet')+line('M35 75L65 70M37 84L63 79','#e8d9ff',3)+spark(13,57)+spark(87,15,7,sun)),
        icon('Призма','ice',line('M9 49H39',milk,7)+
            path('M47 13L15 79 74 83 86 69 60 15Z','ice')+fill('M47 16L20 76 72 80Z','#7861e9')+line('M47 17L72 79')+
            line('M30 49L61 45',milk,5)+each(['#ff5463',sun,'#6bffb5','#55cbff'],(c,i)=>line('M60 '+(41+3*i)+'L91 '+(25+12*i),c,6))+spark(35,68,7)),
        icon('Маятник','jade',band('M15 81H85M22 78V31Q22 18 33 18H69Q78 18 78 30V78','#ffd675',6)+
            line('M33 21V56M51 21V56M69 21L84 41','#dedcff',3)+
            oval(33,59,10,'jade')+oval(53,59,10,'ice')+oval(84,45,10,'violet')+dot(30,55,3)+dot(81,41,3)+spark(10,31,6,sun)),
        icon('Камертон','ice',rot(24,path('M23 10H36V42Q36 58 50 58Q64 58 64 42V10H77V43Q77 64 56 70V92H44V70Q23 64 23 43Z','pearl')+line('M30 14V42M70 14V42')+line('M10 19V37M90 19V37','#66eeff',5))),
        icon('Вольт','gold',rot(-13,box(36,9,28,12,4,'pearl')+box(22,18,56,69,11,'jade')+box(28,25,44,55,7,'night')+
            path('M51 29L33 57H46L41 76 68 45H54L64 29Z','gold')+line('M34 32V42','#9bf4ff'))+spark(84,19)),
        icon('Пружина','pink',rot(26,
            band('M24 24L76 32 24 42 76 50 24 60 76 68 24 77','#9949b7',9)+
            each([24,42,60,77],y=>band('M24 '+y+'l52 -9','#ff87cc',8)+line('M24 '+(y-2)+'l35 -6','#ffdbf3',3)))+spark(15,29,8,sun)+spark(78,75))
    ];
    const chem=[
        icon('Очки','jade',path('M8 28Q50 19 92 28V56Q90 83 63 72L50 57L37 72Q10 83 8 56Z','jade')+box(15,34,29,27,8,'ice')+box(56,34,29,27,8,'ice')+line('M22 51L32 40M63 51L73 40',milk,5)+spark(76,24)),
        icon('Пробирка','pink',rot(32,path('M34 17H66V75A16 16 0 0 1 34 75Z','pearl')+
            path('M39 42Q52 53 61 42V74A11 11 0 0 1 39 74Z','pink','none')+box(29,10,42,13,4,'violet')+
            line('M42 28V67',milk,4)+line('M57 33H65M55 47H65M57 61H65',ink,3))+
            oval(22,31,8,'pink')+dot(33,14,5,'#ffb4f1')+spark(72,73,9,sun)),
        icon('Кристалл','ice',path('M27 81L10 51 18 33 34 41 36 22 56 8 69 25 64 54 80 39 91 56 70 83 44 91Z','ice')+
            fill('M56 9L53 39 43 88 34 41 37 22Z','#a0fdff')+fill('M53 39L67 26 61 71 44 88Z','#575aee')+
            line('M37 24L52 39 66 26M20 45L33 76M76 58L66 74')+spark(56,24,10)+spark(20,19,6,sun)),
        icon('Горелка','fire',path('M25 42Q17 28 42 11Q39 25 50 27L58 7Q94 38 59 51H38Z','fire')+
            fill('M42 47Q30 41 43 30L50 37 60 24Q72 44 56 47Z',sun)+
            box(36,47,28,35,3,'ice')+box(32,44,36,11,3,'gold')+box(18,76,64,13,5,'violet')+oval(50,65,6,'night')+spark(81,58)),
        icon('Молекула','jade',band('M26 23L45 56 77 30M44 55L24 75M45 55L70 78','#c5f8ff',9)+
            each([[26,23,14,'fire'],[77,30,15,'gold'],[24,75,11,'pearl'],[70,78,11,'violet'],[45,55,19,'jade']],([x,y,r,c])=>oval(x,y,r,c)+dot(x-r*.28,y-r*.35,r*.26))+spark(52,14)),
        icon('Пипетка','ice',rot(39,path('M40 31H60V72L50 92L40 72Z','pearl')+fill('M44 48H56V71L50 82L44 71Z','jade')+box(37,6,26,32,12,'violet')+box(29,29,42,12,5,'pink')+line('M44 21V16'))+spark(23,26)),
        icon('Ступка','violet',box(28,76,44,12,4,'gold')+oval(49,43,38,'night',12)+
            path('M39 51L66 12Q78 2 87 17Q90 26 57 53Z','pearl')+line('M58 34L73 15')+
            path('M11 44Q46 61 87 44Q82 82 49 81Q15 79 11 44Z','violet')+line('M18 57Q45 70 80 58',sun,4)+spark(24,22))
    ];

    const math=[
        icon('Счёты','gold',rot(-10,
            box(13,15,74,70,6,'wood')+box(20,22,60,56,2,'night')+
            each([31,50,69],(y,i)=>line('M21 '+y+'H79','#d1d9ff',3)+
                each([[28,40,70],[28,58,70],[28,40,52,70]][i],(x,j)=>box(x-6,y-8,12,16,5,['gold','jade','pink'][i],ink,2.4)+dot(x-2,y-3,2)))
            +line('M20 18H65','#ffe6ab',2))+spark(14,32,8)),
        icon('Корень','jade',band('M10 51L23 48L38 78L54 21H90','#64ffcd',9)+line('M58 48L81 72M81 48L58 72',milk,7)+spark(18,22)),
        icon('Пи','gold',path('M12 41Q14 17 39 17H89L84 34H74L69 63Q68 73 84 61C87 84 49 95 50 66L56 34H44L33 75Q29 88 17 80Q10 75 20 64Q28 54 29 34L22 35Z','gold')+
            line('M25 25H79M37 39L30 63M62 43L58 65',milk,4)+spark(83,48,7)+spark(45,76,6,'#89f6ff')),
        icon('Процент','pink',band('M21 84L79 16','#ff9fe4',12)+line('M29 70L70 22','#ffeafa',3)+
            each([[27,29],[73,71]],([x,y])=>oval(x,y,18,'pink')+oval(x,y,7,'night',7,ink,2)+line('M'+(x-12)+' '+y+'q2 -12 13 -12'))),
        icon('График','jade',band('M15 16V84H87','#a0b6ff',6)+
            each([29,49,69],(x,i)=>box(x,[60,69,41][i],12,[19,10,38][i],3,['ice','violet','jade'][i],ink,2))+
            band('M22 51L38 35 54 47 79 21','#93ffc7',7)+path('M60 14L88 11 86 37Z','gold')+line('M70 17H82')+spark(39,14)),
        icon('Дробь','ice',rot(-7,band('M20 50H80','#fdaaff',9)+
            path('M33 26L45 10H59V35H65V43H35V35H46V25L39 32Z','pearl')+
            path('M30 69Q33 54 50 56C75 56 74 73 54 80H69V90H30V81Q61 68 51 66Q45 64 42 71Z','ice'))+spark(81,27,7,sun)+spark(17,69,7)),
        icon('Интеграл','violet',path('M13 68Q22 78 30 71Q37 66 40 34Q45 2 77 10Q92 14 84 29Q79 35 72 26Q62 19 59 35L52 68Q47 94 22 89Q7 84 13 68Z','violet')+
            line('M61 15Q48 18 46 40L42 61Q39 78 24 79','#f6e5ff',4)+spark(25,27,13,sun)+spark(74,62,11,'#96fcff'))
    ];
    const lit=[
        icon('Машинка','gold',
            box(13,31,74,16,5,'night')+box(8,33,12,12,3,'gold')+box(81,33,12,12,3,'gold')+
            path('M27 39L25 9H65L74 18V39Z','pearl')+path('M64 9V20H74Z','ice',ink,2)+
            line('M34 19H55M34 28H65','#7256ab',3.3)+
            path('M19 38H81L91 75Q94 88 82 88H18Q6 88 9 75Z','jade')+
            path('M21 57H79L85 79H15Z','night',ink,3)+
            each([28,39,50,61,72],x=>dot(x,63,3.8))+each([22,33,44,55,66,77],x=>dot(x,73,3.8,'#ffde81'))+
            box(29,80,42,7,3,'gold',ink,2.4)+line('M28 46H72',ink,5)+
            path('M43 40H57L50 51Z','gold',ink,2)+spark(85,23,7,sun)),
        icon('Чернила','violet',box(33,11,34,22,5,'wood')+line('M40 18H53','#ffe2ab')+
            path('M30 29H70V42L86 52 81 82Q50 94 19 82L14 52 30 42Z','ice')+
            path('M21 56Q42 47 79 56L75 77Q50 86 25 77Z','night')+box(26,24,48,13,5,'gold')+
            line('M23 56L27 68M32 49L40 46',milk,4)+spark(51,66,12,sun)+spark(72,18)),
        icon('Ручка','gold',rot(38,
            path('M39 10H61V32H39Z','night')+box(29,25,42,12,4,'fire')+
            path('M32 37H68L79 59L50 93L21 59Z','gold')+
            line('M50 59V89',ink,4)+oval(50,57,6,'night')+line('M36 44L29 58'))+spark(77,65)),
        icon('Лупа','ice',rot(42,
            box(42,56,16,40,5,'wood')+box(39,57,22,10,3,'gold')+
            oval(50,33,30,'gold')+oval(50,33,23,'ice')+
            line('M33 35Q33 21 47 17',milk,5))+spark(78,48)),
        icon('Лира','gold',each([32,41,50,59,68],x=>line('M'+x+' 29V69','#c0f7ff',3))+
            band('M19 27H81','#ed8c46',7)+path('M38 74Q5 67 18 40Q25 23 13 20Q16 4 30 13C50 26 10 60 50 60C90 60 50 26 70 13Q84 4 87 20Q75 23 82 40Q95 67 62 74L72 86H28Z','gold')+
            line('M24 18Q34 22 26 42Q21 61 39 65',milk,4)+oval(50,72,8,'jade')+spark(73,51)),
        icon('Закладка','pink',rot(15,
            path('M27 20H73V89L50 71 27 89Z','pink')+line('M34 28V73L50 61 66 73V28','#ffe699',3)+
            box(21,14,58,14,6,'gold')+path('M50 8L62 21 50 34 38 21Z','violet')+spark(50,20,7)+
            path('M55 36Q43 51 62 48A13 13 0 1 1 55 36Z','gold',ink,2))+spark(82,51,9)),
        icon('Печать','fire',path('M29 48L11 83 28 80 35 92 50 62 67 91 73 78 89 83 71 47Z','gold')+
            path('M16 33Q7 20 29 19Q39 0 51 14Q67 5 74 22Q95 25 83 44Q94 58 74 64Q68 81 50 70Q33 80 25 61Q6 57 16 33Z','fire')+
            oval(49,42,23,'fire',23,'#9b1d49',4)+path('M31 34L43 41 50 27 57 41 68 34 62 53H37Z','gold',ink,2)+
            line('M24 33Q30 19 42 20','#ffdfb6')+spark(81,23))
    ];

    const russian=[
        icon('Буква Ё','jade',path('M21 31H80V45H41V53H73V65H41V74H80V88H21Z','jade')+
            line('M29 37V78M39 37H70',milk,4)+oval(35,17,9,'gold')+oval(65,17,9,'gold')+spark(78,60)),
        icon('Словарь','violet',rot(-13,
            box(17,11,65,79,9,'violet')+box(18,68,61,19,7,'pearl')+
            line('M28 78H76','#8873af',2.2)+path('M55 75H68V94L61 89 55 94Z','fire',ink,2.4)+
            path('M17 79V20Q17 10 28 10H82V70H28Q17 70 17 79Z','violet')+
            line('M30 14V67','#4e2889',4)+line('M23 20V64','#ebcbff',3)+
            line('M38 52L46 29 54 52M41 44H51M71 52V29H65C56 29 56 43 65 43H71M65 43L59 52',milk,4.7)+
            line('M41 60H71',sun,2.6))+spark(78,17,9)),
        icon('Литеры','gold',
            rot(-12,box(6,39,32,41,5,'fire')+line('M13 69L22 48 30 69M16 62H27',milk,4.7),22,59)+
            rot(12,box(62,39,32,41,5,'ice')+line('M72 70V48H79C88 48 87 59 79 59H72M79 59C89 59 89 70 79 70H72',milk,4.4),78,59)+
            box(33,18,34,45,5,'gold')+line('M58 28H43V53H50C62 53 62 39 50 39H43',ink,4.7)+spark(69,18,8)+spark(47,78,8,sun)),
        icon('Тетрадь','jade',rot(11,
            box(19,15,62,75,7,'violet')+box(19,10,62,74,7,'jade')+
            box(34,24,39,24,4,'pearl',ink,2.5)+line('M41 32H66M41 41H58','#518cd9',3)+
            each([22,38,54,70],y=>box(13,y,16,7,3,'gold',ink,2.5))+line('M38 61H70M38 70H61','#046d80',3))+spark(77,62,9)),
        icon('Ластик','pink',rot(37,
            box(29,9,42,82,9,'pink')+box(29,9,42,37,8,'pearl')+box(26,35,48,30,3,'ice')+
            line('M37 18H59M32 41H68',milk,4)+line('M43 59L51 41M55 59L63 41','#3c63c7',5)+line('M36 72V81','#ffcef9'))+spark(19,32,8,sun)+spark(74,76,6)),
        icon('Доска','jade',rot(-5,
            box(7,17,86,63,6,'wood')+box(13,23,74,50,3,'#12585e',ink,2.5)+
            line('M18 37L24 45 18 54M24 37V54M30 37L24 45 30 54M35 37V54L44 37V54M48 46H52M56 37V54H68V37M62 37V54M73 37V54L82 37V54',milk,2.9)+
            line('M20 62Q45 57 74 61',sun,2.6)+
            box(5,73,90,9,3,'gold')+box(52,66,21,7,2,'pearl',ink,1.8))+spark(88,19,8)),
        icon('Маркер','ice',rot(41,
            path('M37 29V15L63 8V29Z','gold')+box(33,24,34,19,4,'night')+box(30,37,40,52,6,'ice')+
            path('M36 44H64V61L36 79Z','violet',ink,2.5)+line('M38 68L57 49M43 17L51 15')+
            line('M43 82H59','#145aac',3))+spark(22,25,11,sun)+spark(73,72,8))
    ];
    const art=[
        icon('Кисть','pink',rot(40,
            path('M43 48H57L54 89Q50 102 46 89Z','wood')+path('M52 5Q91 47 50 49Q19 37 52 5Z','violet')+
            fill('M52 7Q76 34 56 26Q44 21 37 35Q33 25 52 7Z','#ff8ecc')+
            box(36,39,28,21,5,'gold')+line('M42 45H57M43 24L50 15M48 66V82'))+dot(27,30,7,'#ffb35a')+spark(72,73,9)),
        icon('Валик','pink',line('M74 25H90V49H50V69',ink,10)+line('M74 25H90V49H50V69',milk,5)+box(9,12,69,28,8,'pink')+box(40,59,20,34,6,'violet')+line('M17 20H61')+spark(27,39)),
        icon('Мольберт','jade',band('M22 87L50 11 78 87M50 61V82','#eb8858',7)+
            box(16,23,68,46,3,'ice')+oval(64,39,9,'gold',9,ink,2)+
            path('M16 58L36 36 55 56 69 47 84 60V69H16Z','jade',ink,2.5)+fill('M29 46L36 38 43 46 37 44Z',milk)+
            box(11,64,78,10,4,'wood')+box(41,17,18,11,3,'gold',ink,3)+spark(15,18,7)),
        icon('Бюст','ice',path('M40 49L36 63 17 71 12 86H83L77 71 57 64 58 51Z','pearl')+
            path('M37 51L34 32 48 16 69 22 67 32 75 43 69 45Q68 68 48 58Z','pearl')+
            path('M31 56Q16 49 24 40Q12 30 25 23Q22 11 39 13Q48 3 58 13Q73 8 74 25L54 23 45 35Q29 28 40 50Z','ice')+
            line('M30 22L37 19M23 78L32 73')+line('M55 32H62M57 37H60M61 49H67M43 55L50 59','#493264',3)+
            path('M26 69L35 64 66 86H39Z','gold',ink,2.5)+spark(82,60)),
        icon('Рама','gold',rot(-7,box(16,11,68,78,8,'wood')+box(19,13,62,72,6,'gold')+
            box(28,24,44,50,5,'violet')+oval(50,49,17,'night',21,'#ffd965',3)+
            path('M37 60Q40 52 47 51C36 32 64 32 54 51Q63 53 63 60Q50 70 37 60Z','pearl',ink,2)+
            each([20,78],x=>each([17,81],y=>oval(x,y,7,'gold',7,ink,2.4))))+spark(29,26,10)),
        icon('Краска','fire',rot(28,
            box(38,9,24,18,4,'violet')+path('M39 23H61L73 33 67 83H33L27 33Z','pearl')+
            path('M29 41Q41 52 71 40L68 66Q49 76 32 65Z','fire',ink,2.5)+box(28,78,44,11,3,'ice')+
            line('M44 13V18M51 13V18M58 13V18','#e5cbff',3)+line('M36 35H61','#a294d4',3)+spark(48,56,11))+dot(79,61,7,'#ff6458')+spark(18,34)),
        icon('Витраж','violet',path('M17 86V43Q17 22 50 9Q83 22 83 43V86Z','violet')+
            path('M50 10L32 45 50 85 68 45Z','pink')+path('M17 43L50 55 17 85ZM83 43L50 55 83 85Z','ice')+
            path('M32 45L50 24 68 45 50 67Z','gold')+path('M37 86L50 67 63 86Z','jade')+
            line('M25 35L33 24M72 30L77 39')+spark(50,44,12))
    ];
    Object.assign(window.relicArtSets ||= {},{space,phys,chem,math,lit,russian,art});
})();
