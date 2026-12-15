// Артефакты «Ночных джунглей» и «Ночной пустыни». Координаты в сетке 100 × 100.
(() => {
    const ink='#24153d', white='#fffde9', sun='#fff59a';
    const palette={
        gold:['fff6a2','ffbd33','d66717'], red:['ffb2a1','ff505a','a3145c'],
        citrus:['ffed8b','ff9247','c73532'], green:['cbff73','45df7b','07816e'],
        sea:['b0fff9','3ae6e4','1673a8'], blue:['affcff','46b9ff','4246c8'],
        violet:['eac2ff','a877ff','5633b7'], pink:['ffd3ec','ff73b9','c33585'],
        ice:['ffffff','c7e4ff','7990d6'], bronze:['ffe9a8','d58b41','783853'],
        dark:['8074b8','50427b','201f4d'], cream:['fffddc','ffdb92','ef8b4e']
    };
    const paint=c=>palette[c]?'@'+c:c;
    const p=(d,c,s=ink,w=3.6)=>`<path d="${d}" fill="${paint(c)}" stroke="${s}" stroke-width="${w}"/>`;
    const f=(d,c)=>p(d,c,'none',0);
    const l=(d,s=white,w=3.3)=>p(d,'none',s,w);
    const o=(x,y,r,c,s=ink,w=3.6,h=r)=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${h}" fill="${paint(c)}" stroke="${s}" stroke-width="${w}"/>`;
    const dot=(x,y,r,c=white,h=r)=>o(x,y,r,c,'none',0,h);
    const turn=(a,body,x=50,y=50)=>`<g transform="rotate(${a} ${x} ${y})">${body}</g>`;
    const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
    const spark=(x,y,r,c=sun)=>`<path transform="translate(${x} ${y}) scale(${r/10})" d="M0 -12Q2 -2 10 0Q2 2 0 12Q-2 2 -10 0Q-2 -2 0 -12" fill="${c}"/>`;
    function item(id,label,color,art,x,y) {
        const used=new Set();
        // У повёрнутых объектов выступают углы. Оставляем свободный край для рамки.
        const scale={wing:.92,bar:.86,scroll:.86,square:.85,angle:.88,puzzle:.86,domino:.88,knot:.86}[id];
        if(scale) art=`<g transform="translate(50 50) scale(${scale}) translate(-50 -50)">${art}</g>`;
        const body=art.replace(/@([a-z]+)/g,(_,key)=>{
            used.add(key);
            return 'url(#jd-'+id+'-'+key+')';
        });
        const defs=[...used].map(key=>{
            const [a,b,c]=palette[key];
            return `<linearGradient id="jd-${id}-${key}" x1="20%" y1="0%" x2="70%" y2="100%"><stop stop-color="#${a}"/><stop offset=".54" stop-color="#${b}"/><stop offset="1" stop-color="#${c}"/></linearGradient>`;
        }).join('');
        return [label,color,`<defs>${defs}</defs><g stroke-linejoin="round" stroke-linecap="round">${body}${spark(x,y,7)}</g>`];
    }
    const nature=[
        item('leaf','Лист','#87f471',
            p('M17 69C-2 25 57 29 81 9C97 74 61 95 27 79Z','green')+
            f('M25 76Q62 53 81 9Q85 79 25 76','#108571')+
            l('M11 89Q47 64 71 30M29 73L27 51M45 60L45 40M46 59L67 57M29 73L52 72',ink,6)+
            l('M11 88Q46 63 71 29M29 72L27 51M45 59V40M46 58L67 56M29 72L52 71',sun,3)+
            l('M20 50Q26 38 47 34'),19,21),
        item('beetle','Жук','#ff6655',turn(24,l('M43 23L32 10M57 23L68 10M12 38L27 48M88 38L73 48M11 68L29 62M89 68L71 62',ink,5)+o(50,30,19,'dark')+o(50,57,33,'red',ink,4,34)+l('M50 25V89',ink,4)+dot(36,45,7,ink)+dot(64,45,7,ink)+dot(35,68,6,ink)+dot(65,68,6,ink)+l('M25 47Q28 35 40 33')),82,17),
        item('wing','Бабочка','#cd95ff',
            [1,-1].map(s=>`<g transform="translate(${s<0?100:0} 0) scale(${s} 1)">`+
                p('M51 47C31 10 1 4 9 34Q13 57 27 55C4 70 27 94 41 80Q51 72 51 60Z','violet')+
                f('M39 49Q17 49 16 26Q30 29 39 49M42 59Q39 77 25 71Q23 61 42 59','sea')+
                dot(24,38,4)+dot(32,66,4,sun)+l('M49 40Q49 24 40 19',white,3)+'</g>').join('')+
            o(50,56,6,'gold',ink,3.5,23)+o(50,37,6,'cream'),49,14),
        item('bloom','Цветок','#ff82cb',
            repeat(6,i=>turn(i*60,p('M50 54Q19 27 39 12C63 -3 77 23 50 54Z','pink')+l('M41 24Q41 17 48 16')))+
            o(50,50,18,'gold')+dot(45,45,6)+spark(57,54,5),83,16),
        item('snail','Улитка','#ffb04e',p('M10 80Q23 77 35 61L64 63V42Q65 27 79 32Q97 37 84 54L81 72Q76 86 55 86H14Z','green')+l('M70 38L66 21M81 37L89 18',sun,4)+o(65,19,6,'ice')+o(89,16,6,'ice')+o(38,51,29,'citrus')+l('M41 78C8 67 19 29 44 37C63 43 48 67 36 57Q31 51 39 48','#872b54',5)+l('M16 46Q19 33 32 30'),46,16),
        item('coral','Коралл','#ff80af',p('M36 88L41 63Q10 59 11 36Q10 29 19 30L23 43L34 47L29 18Q30 8 40 15L46 37Q56 34 56 15Q61 5 68 14Q71 38 53 49L55 61Q75 59 77 35Q82 26 89 35Q90 67 58 76L61 88Z','pink')+l('M35 21L39 36M80 48Q77 59 68 62')+p('M19 90Q22 76 34 81Q49 70 60 81Q76 79 79 90Z','sea'),16,16),
        item('shell','Ракушка','#ffabbb',
            p('M15 59Q0 41 17 32Q16 15 33 20Q50 -2 67 20Q84 16 84 32Q101 41 85 59L70 74L74 85Q63 91 50 84Q37 91 26 85L30 74Z','pink')+
            l('M18 35L41 71L33 23M50 17V69M67 23L59 71L82 35','#a54a92',4)+
            l('M24 33L37 55M57 25L54 53',white,4)+o(50,70,15,'ice')+dot(46,66,5),83,15)
    ];
    const geo=[
        item('pin','Метка','#ff7555',p('M50 94C44 81 15 62 15 41A35 35 0 0 1 85 41Q85 59 50 94Z','red')+o(50,41,17,'ice')+l('M24 33Q28 20 43 15'),84,73),
        item('compass','Компас','#ffa361',o(50,50,41,'gold')+o(50,50,33,'dark')+
            repeat(8,i=>turn(i*45,l('M50 20V25',sun,3)))+
            p('M71 23L61 59L28 78L39 41Z','ice')+f('M71 23L60 57L40 42Z','red')+o(50,50,6,'gold'),20,20),
        item('atlas','Атлас','#9be9ac',
            p('M8 24L35 11L62 23L91 12V75L62 88L35 76L8 88Z','cream')+
            f('M36 15L61 25V84L36 74Z','green')+l('M14 69Q23 40 34 49T66 55L79 33','#3179ba',6)+
            l('M68 26L84 42M84 26L68 42','#ca2433',6)+dot(16,69,5),18,17),
        item('volcano','Вулкан','#ff8052',
            p('M8 84L27 57L40 30H62L73 58L92 84Z','dark')+
            p('M24 64L39 30H63L77 67L62 54L56 73L46 46Z','citrus')+
            l('M42 35H61M49 40L55 55',sun,4)+l('M48 22L40 10M57 18L65 10M31 28L24 22','#ff733c',6),81,36),
        item('isle','Остров','#97ed77',
            o(49,78,40,'sea',ink,3.5,12)+p('M15 78Q45 50 83 78Z','cream')+
            p('M35 72Q55 50 49 24L59 29Q64 56 48 73Z','bronze')+
            p('M52 25Q29 5 13 34L40 30Q19 37 31 54L53 34L74 51Q81 36 65 29L91 34Q82 5 60 22Q51 4 34 10Z','green')+dot(52,37,5,'bronze'),18,56),
        item('falls','Водопад','#8bf5ff',
            p('M13 68L17 17H74L86 67Z','green')+p('M27 21H67Q59 52 77 78H19Q40 52 27 21Z','blue')+
            l('M40 29Q44 48 36 63M56 39L58 57',white,5)+
            p('M13 85Q1 65 25 68Q30 54 46 68Q61 51 71 70Q96 63 89 85Z','ice'),84,23),
        item('peak','Вершина','#c7e9ff',
            l('M50 12V47',white,4)+p('M52 9L86 20L52 33Z','red')+
            p('M7 86L27 52L32 57L50 31L69 59L75 54L93 86Z','blue')+
            p('M30 60L50 31L70 61L54 56L47 67L42 56Z','ice')+f('M51 67L67 83H54Z','#4952b2'),19,29)
    ];
    const sport=[
        item('cup','Кубок','#ffcf54',
            l('M34 22H12Q12 50 35 50M66 22H88Q88 50 65 50','#ffc441',8)+
            p('M23 13H77Q75 52 56 59V73L70 79V87H30V79L44 73V59Q25 52 23 13Z','gold')+
            l('M33 20L37 36',white,5)+spark(55,34,11),79,66),
        item('whistle','Свисток','#ffbc48',turn(-24,p('M37 32H89V54H62A27 27 0 1 1 37 32Z','gold')+o(36,58,16,'bronze')+o(36,58,10,'gold')+p('M52 32H66V42H52Z','dark')+l('M29 36H42M74 38H84'))+l('M26 27L17 19M39 22L37 10M15 39H6',sun,4),78,76),
        item('racket','Ракетка','#fc81ba',
            turn(39,p('M37 48L44 69V94H56V69L63 48Z','blue')+o(50,30,22,'pink',ink,4,27)+o(50,30,15,'ice',ink,3,20)+l('M44 15V45M56 15V45M38 24H62M38 36H62','#777cbd',2.6))+
            o(68,73,14,'green')+l('M59 66Q74 67 72 84'),19,25),
        item('medal','Медаль','#ffbe55',p('M15 11H39L62 52L44 64Z','red')+p('M85 11H61L38 52L56 64Z','blue')+o(50,61,29,'gold')+o(50,61,21,'gold','#d3771f',3)+l('M43 58L51 50V72M43 72H59',white,6),84,50),
        item('skate','Конёк','#90d5ff',
            l('M27 62V82M65 62V82M11 83H78Q89 83 89 74','#a7d6fa',6)+
            p('M17 13H50Q44 42 79 46Q92 48 86 66H14Z','blue')+
            p('M14 10H54V25H14Z','ice')+l('M40 36L52 30M47 45L59 38M58 53L69 45',white,4),76,21),
        item('bar','Гантель','#ca98ff',turn(-38,
            p('M1 43H99V57H1Z','ice')+repeat(2,i=>turn(180*i,
                p('M17 20H32V80H17Z','violet')+p('M6 29H18V71H6Z','blue')+l('M24 27V36')))+
            l('M41 47V53M50 47V53M59 47V53','#48427d',3)),22,17),
        item('timer','Таймер','#6ceafa',p('M37 8H63V19H55V29H45V19H37Z','red')+o(50,55,36,'sea')+o(50,55,28,'ice')+
            repeat(8,i=>turn(i*45,l('M50 31V35',ink,3),50,55))+l('M50 39V55L68 62','#e62c4a',6)+o(50,55,5,'gold'),81,18)
    ];
    const food=[
        item('roll','Ролл','#ff996f',
            turn(-13,p('M13 39V62C13 97 87 97 87 62V39Z','dark')+
            l('M22 56V70M34 61V75','#a7a5e0',4)+o(50,38,37,'ice',ink,5,26)+
            o(50,38,22,'citrus',ink,3.5,15)+p('M31 33L50 37L43 51Q24 47 31 33Z','green')+
            l('M55 27L66 34M49 32L67 45',white,3)),81,77),
        item('avo','Авокадо','#c8ef62',
            turn(25,p('M29 30C35 -2 65 0 71 30L83 57C96 102 4 102 17 57Z','green')+
            p('M35 29C38 7 62 8 65 29L76 56C83 90 17 90 24 56Z','#effe92','#44833c',2.4)+
            o(50,59,17,'bronze','#733634',3,19)+dot(44,53,5)+l('M41 32L45 22',white,5)),17,24),
        item('croissant','Круассан','#ffac54',
            p('M32 22Q-3 32 12 70L25 83Q31 86 31 73L37 53H63L69 73Q69 86 75 83L88 70Q103 32 68 22Z','cream')+
            p('M27 21Q6 28 14 49L28 63L49 53L40 22Z M73 21Q94 28 86 49L72 63L51 53L60 22Z','citrus')+
            p('M24 28Q24 9 50 10Q76 9 76 28L64 57Q49 63 36 57Z','cream')+
            l('M36 23Q44 16 58 20M22 35L23 43M80 34L79 42',white,4)+
            l('M40 43L46 55M59 42L56 55','#e28638',3),50,77),
        item('taco','Тако','#ffbf44',turn(-12,p('M10 68Q2 43 18 42Q11 25 32 31Q39 9 55 27Q71 16 75 37Q96 33 86 65Z','green')+o(27,48,12,'red')+o(61,38,12,'red')+p('M8 74C11 25 83 11 92 74Q92 82 82 82H16Q8 82 8 74Z','gold')+l('M19 65Q27 46 49 43')+dot(50,65,4,'#c66429')+dot(70,56,3,'#c66429')+dot(75,70,3,'#c66429')),78,21),
        item('cake','Кекс','#ffa8dd',
            p('M16 53H84L73 88Q50 96 27 88Z','violet')+l('M33 62L38 82M50 63V85M67 62L62 82','#f3d9ff',4)+
            p('M20 42Q17 32 32 29Q41 29 43 15Q69 14 69 29Q88 32 80 43C98 50 88 72 68 60Q50 72 33 60Q5 70 11 49Z','pink')+
            l('M25 42Q55 39 61 29M41 53Q58 54 74 42',white,5)+o(50,16,10,'red')+dot(47,13,3),86,22),
        item('noodle','Лапша','#ff6f63',
            l('M54 46L79 9M65 46L92 18','#ffa34e',5)+o(49,45,41,'cream',ink,3.5,16)+
            o(35,37,16,'ice',ink,3.4,14)+dot(36,38,8,'gold')+l('M55 41L59 29M63 44L67 36','#459e60',5)+
            p('M8 45Q19 79 32 80V88H66V80Q81 78 90 45Z','red')+l('M17 56H80',white,4)+spark(50,69,9),16,17),
        item('waffle','Вафля','#ffd866',turn(14,p('M14 14H86V86H14Z','gold')+repeat(3,i=>repeat(3,j=>p('M'+(21+i*21)+' '+(21+j*21)+'h16v16h-16Z','citrus','#b35c28',2)))+l('M18 45V18H48')),81,17)
    ];
    const history=[
        item('scroll','Свиток','#ffcd8b',
            turn(18,p('M17 18Q16 6 29 9H75L83 22H72L67 83H23Z','cream')+
            l('M32 23L58 23M33 34H57M33 45H62M32 55H47','#945238',4)+
            p('M66 23Q64 9 76 9Q85 9 83 23Z M14 72H71Q84 82 72 91H24Q11 90 14 72Z','bronze')+
            p('M42 67L41 94L52 86L63 94L60 67Z','red')+o(51,68,12,'red')+spark(51,68,7)),83,66),
        item('urn','Амфора','#ff9055',
            l('M31 24Q7 19 13 43Q19 61 30 55M69 24Q93 19 87 43Q81 61 70 55','#ffae4b',7)+
            p('M30 10H70V18H63V28C94 43 74 71 60 81L66 91H34L40 81C26 71 6 43 37 28V18H30Z','citrus')+
            f('M24 43H76V60H24Z','#653453')+l('M29 50L36 56L44 48L52 56L60 48L69 55',sun,3)+
            l('M35 64L43 74M43 22V31',white,4),79,74),
        item('stele','Стела','#91ddff',p('M26 81V31Q50 -8 74 31V81Z','ice')+p('M16 79H84L90 91H10Z','bronze')+l('M38 43H62M38 54H62M38 65H53',ink,5)+o(50,28,7,'gold'),81,20),
        item('pyramid','Пирамида','#ffda7d',
            dot(28,28,16,'citrus')+p('M6 77L53 14L94 74L59 88Z','gold')+
            p('M53 14L94 74L59 88Z','bronze')+
            l('M34 42L55 46L72 42M21 59L57 65L84 59','#ad532d',3)+
            f('M38 81L42 65L52 67L53 84Z',ink)+l('M32 51L50 26',sun,4),80,17),
        item('sealring','Перстень','#ffd667',turn(-25,o(50,61,31,'gold')+o(50,62,18,'dark')+p('M23 18L50 9L77 18V42L50 51L23 42Z','gold')+p('M32 23L50 16L68 23V36L50 43L32 36Z','red')+l('M37 26L49 21')),81,65),
        item('column','Колонна','#a6cfff',
            p('M25 21H75L69 77H78V89H22V77H31Z','ice')+
            l('M39 37L42 72M50 36V72M61 37L58 72','#6c67af',4)+
            p('M15 10H85V23Q83 38 66 29H34Q17 39 15 23Z','cream')+
            dot(26,21,5,'bronze')+dot(74,21,5,'bronze')+l('M31 78H69','#8676a2',3),84,56),
        item('crown','Корона','#fdbd4a',
            p('M10 28L33 48L50 14L68 48L91 28L80 79Q50 89 21 79Z','gold')+
            p('M19 64Q49 73 82 64L80 79Q51 89 21 79Z','citrus')+
            o(12,28,6,'red')+o(88,28,6,'red')+o(50,15,7,'red')+
            p('M50 37L61 51L50 65L39 51Z','blue')+dot(33,74,4)+dot(67,74,4),72,21)
    ];
    const myth=[
        item('dragon','Дракон','#8cff98',
            p('M26 48L8 30L30 31L24 9L46 26L71 10L63 37Z','gold')+
            p('M14 83Q16 62 25 51Q18 20 57 23Q73 25 75 43L89 47L91 63L80 72L55 70L47 90Z','green')+
            f('M46 69L58 70L47 88L34 86Z','cream')+
            p('M33 37L60 43Q46 59 33 37Z','gold',ink,3)+l('M48 44L49 48M77 57L81 55',ink,5)+
            l('M25 67L32 56',white,4)+p('M56 69L66 82L71 70Z','ice',ink,2.4),84,25),
        item('pegasus','Крыло','#86ddff',p('M12 88Q9 45 37 35Q76 25 87 9Q93 30 72 43L83 40Q79 57 59 61L71 62Q61 77 39 75L30 88Z','ice')+l('M28 66Q32 51 52 46L74 34M32 68L59 57','#5465a9',4)+p('M10 85L15 69L38 78L32 93Z','gold'),24,26),
        item('unicorn','Единорог','#ff91de',
            p('M55 32Q53 13 24 17L31 24Q7 30 12 55L22 49Q8 71 27 88L48 72Z','pink')+
            p('M52 31L84 6L68 42Z','gold')+l('M64 24L72 30','#b15b25',3)+
            p('M36 38L31 15L51 28Q67 23 73 43L89 57Q92 72 75 74L55 65L52 90H26Q28 69 37 58Q43 48 36 38Z','ice')+
            dot(61,44,5,ink)+dot(62,42,1.8)+dot(80,61,2.4,ink)+l('M21 39L28 34'),16,65),
        item('firebird','Феникс','#ff815d',
            p('M49 45Q65 11 91 13L78 25L91 24L76 42L87 41Q79 55 58 57L68 88L50 74L32 88L42 57Q21 55 13 41L24 42L9 24L22 25L9 13Q35 11 49 45Z','red')+
            f('M44 54L24 29L45 42L56 42L76 29L56 54L50 76Z','gold')+
            p('M48 51Q48 25 37 15Q52 16 58 27L69 32L59 37L54 58L45 65L38 49Z','citrus')+
            dot(54,30,3,ink)+l('M19 21L32 30M80 21L67 30',sun,3),78,72),
        item('nectar','Нектар','#ffb884',
            p('M39 10H61V32L73 42C99 79 74 90 50 90C26 90 1 79 27 42L39 32Z','violet')+
            f('M22 58Q39 42 57 53Q66 60 76 53C99 96 4 99 22 58Z','gold')+
            p('M31 19H69V31H31Z','cream')+p('M42 8H58V20H42Z','bronze')+
            l('M34 48Q24 62 33 71',white,5)+spark(57,66,10,white),80,19),
        item('sandal','Сандалия','#b0e5ff',
            p('M15 49L40 40Q51 56 77 57Q90 57 90 72Q56 90 15 74Z','bronze')+
            p('M11 68Q60 78 90 66V78Q59 88 12 80Z','gold')+
            l('M55 54L65 69M77 57L74 68','#ffed82',6)+
            p('M36 58Q14 53 9 23L26 32L27 12L43 31L57 16Q57 46 36 58Z','ice')+
            l('M36 49L19 34M36 49L34 26','#589bdf',3),76,28),
        item('harp','Арфа','#ffe872',l('M40 29V75M53 37V69M65 41V59',white,3)+p('M20 14Q44 10 55 24Q70 38 83 19Q90 70 30 87H15V78L24 74L19 28Z M34 28L37 72Q66 62 73 39Q58 44 47 33Z','gold')+o(25,18,9,'red'),80,74)
    ];
    const geometry=[
        item('divider','Циркуль','#83d9ff',
            p('M43 24L12 87L29 78L52 41L71 78L88 87L57 24Z','ice')+
            p('M44 9H56V28H44Z','violet')+o(50,30,12,'blue')+dot(50,30,4)+
            l('M20 53Q50 68 80 53','#ffcd46',5)+o(50,60,5,'gold',ink,2.4),77,25),
        item('square','Угольник','#ffca62',
            turn(-9,p('M18 5V83H95Z M34 43L58 67H34Z','gold')+
            f('M34 43L58 67H34Z','#4a396f')+
            l('M20 32H27M20 45H25M20 58H27M20 71H25M38 81V75M51 81V75M64 81V75','#a34a24',3)+
            l('M28 23L74 69',white,3)),72,23),
        item('cone','Конус','#bf9cff',
            p('M50 8L90 74C89 96 11 96 10 74Z','violet')+
            f('M50 15L36 68L19 72Z','#e7c7ff')+
            o(50,74,40,'sea',ink,3.5,14)+l('M23 75Q35 82 54 81'),76,28),
        item('torus','Тор','#ff95dc',
            turn(-27,p('M7 51Q7 17 50 17Q93 17 93 51Q93 85 50 85Q7 85 7 51ZM32 51Q32 61 50 61Q68 61 68 51Q68 41 50 41Q32 41 32 51Z','pink')+
            l('M16 42Q22 26 48 26',white,5)+l('M18 64Q52 95 84 60','#b7318b',5)+
            l('M58 19Q73 29 58 41M64 58Q83 56 81 72M35 58Q19 68 28 79','#943d88',3)),20,16),
        item('cube','Куб','#78e7ff',
            p('M12 26L49 9L88 26V72L50 91L12 72Z','blue')+
            p('M12 26L49 9L88 26L50 45Z','ice')+p('M50 45L88 26V72L50 91Z','violet')+
            l('M22 41V65L39 74M60 49L79 39',white,4)+l('M32 25L49 17','#a6faff',3),81,13),
        item('sphere','Сфера','#52fff0',
            turn(25,o(50,50,40,'sea')+
            o(50,50,19,'none','#0f688d',3,40)+o(50,50,39,'none','#0f688d',3,15)+
            l('M12 43Q47 64 88 43M50 10V89',white,3)+l('M20 33Q26 21 37 19',white,5)),81,20),
        item('angle','Угломер','#ffbb81',
            turn(-13,p('M7 70C6 3 94 3 93 70V79H7ZM25 64H75C74 25 26 25 25 64Z','citrus')+
            repeat(9,i=>turn(i*18-72,l('M50 23V31','#6e3b51',3),50,66))+
            l('M82 34L50 70H87',sun,4)+o(50,70,6,'blue',ink,3)),22,17),
    ];
    const logic=[
        item('sudoku','Судоку','#75eecc',p('M13 13H87V87H13Z','sea')+l('M38 14V86M62 14V86M14 38H86M14 62H86',ink,3)+l('M21 22L26 19V31M44 48Q51 38 55 46L45 56H56M69 69H80L74 81',ink,3.8),80,20),
        item('knight','Конь','#c9deff',
            p('M19 80Q16 48 42 27L34 10L55 16L65 9L69 26L89 47L78 61L57 53L64 78Z','ice')+
            p('M20 78Q12 50 37 27L31 16L44 25Q27 48 33 78Z','violet')+
            p('M18 74H68L79 90H11Z','blue')+
            dot(62,34,4,ink)+l('M78 47L83 44',ink,3)+l('M26 80H55M43 47L47 37',white,4),17,20),
        item('maze','Лабиринт','#83e4ff',
            p('M10 10H90V90H10Z','dark')+
            l('M12 66V12H88V88H12M30 12V47H48M47 29H71V66H51M31 66V88M49 66V88','#69f1ff',6)+
            dot(15,77,5,'gold')+o(52,47,8,'red',ink,2)+spark(53,45,5),79,18),
        item('domino','Домино','#e4c1ff',
            turn(32,p('M26 14Q26 5 35 5H65Q74 5 74 14V86Q74 95 65 95H35Q26 95 26 86Z','ice')+
            l('M28 50H72',ink,4)+dot(40,20,5,ink)+dot(60,37,5,ink)+
            dot(40,62,5,ink)+dot(60,62,5,ink)+dot(40,83,5,ink)+dot(60,83,5,ink)+dot(50,73,4,ink)),16,29),
        item('knot','Узел','#f6a0d8',
            turn(-15,l('M50 68C-34 51 39 -5 53 58C70 130 131 15 50 68Z',ink,18)+
            l('M50 68C-34 51 39 -5 53 58C70 130 131 15 50 68Z','#ff86cd',11)+
            l('M28 76Q42 2 66 21Q87 35 51 66',ink,18)+l('M28 76Q42 2 66 21Q87 35 51 66','#7de6ff',11)+
            l('M47 31L55 24',white,3)),79,15),
        item('tangram','Танграм','#62edbb',
            p('M12 12H88V88H12Z','gold')+
            p('M12 12L50 50L12 88Z','sea')+p('M12 12H88L50 50Z','pink')+
            p('M50 50L69 31L88 50L69 69Z','violet')+
            p('M31 69L50 50L88 88H50Z','green')+l('M19 30V57'),70,21),
        item('scales','Весы','#ffd175',
            l('M50 16V81M13 30L87 30','#ffcf5c',6)+
            l('M6 57L24 30L40 57M60 57L76 30L94 57',white,3)+
            p('M6 56H40Q23 88 6 56ZM60 56H94Q77 88 60 56Z','gold')+
            p('M27 89L41 77H59L73 89Z','bronze')+o(50,30,9,'violet')+o(50,14,6,'gold'),81,12)
    ];
    Object.assign(window.relicArtSets ||= {},{nature,geo,sport,food,history,myth,geometry,logic});
})();
