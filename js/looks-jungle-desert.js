// Награды за коллекции. Низ головных уборов расположен у отметки 90.
(() => {
    const ink='#1c1236', snow='#fffde9';
    const colors={
        leaf:['f4ff99','69e244','146245'], jade:['a1fff1','17cd98','185871'],
        rose:['fff4b8','ff88aa','ad286c'], gold:['fffac3','ffca45','c86710'],
        copper:['ffd88a','c2682c','762939'], sand:['fffbca','f1bd76','a85235'],
        aqua:['ccffff','44dbe5','106ca4'], ruby:['ffb982','fc374b','900749'],
        ice:['ffffff','e4faff','8e9bde'], navy:['599aff','3254da','130f5b'],
        violet:['e5dcff','b16bff','4126a3'], cloth:['ffbe9c','b96348','582444']
    };
    const paint=c=>colors[c]?'@'+c:c;
    const p=(d,c,s=ink,w=3.4)=>`<path d="${d}" fill="${paint(c)}" stroke="${s}" stroke-width="${w}"/>`;
    const f=(d,c)=>p(d,c,'none',0);
    const l=(d,s=snow,w=2.7)=>p(d,'none',s,w);
    const o=(x,y,r,c,s=ink,w=3.2,h=r)=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${h}" fill="${paint(c)}" stroke="${s}" stroke-width="${w}"/>`;
    const glint=(x,y,r)=>o(x,y,r,snow,'none',0);
    const turn=(a,x,y,art)=>`<g transform="rotate(${a} ${x} ${y})">${art}</g>`;
    const mirror=art=>art+`<g transform="translate(100 0) scale(-1 1)">${art}</g>`;
    const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
    const flash=(x,y,r)=>`<path transform="translate(${x} ${y}) scale(${r/10})" d="M0 -12Q2 -2 10 0Q2 2 0 12Q-2 2 -10 0Q-2 -2 0 -12" fill="${snow}"/>`;
    function art(id,body) {
        const used=new Set();
        const svg=body.replace(/@([a-z]+)/g,(_,key)=>{
            used.add(key);
            return 'url(#gear-'+id+'-'+key+')';
        });
        const defs=[...used].map(key=>{
            const [a,b,c]=colors[key];
            return `<linearGradient id="gear-${id}-${key}" x1=".26" y1="0" x2=".58" y2="1"><stop stop-color="#${a}"/><stop offset=".48" stop-color="#${b}"/><stop offset="1" stop-color="#${c}"/></linearGradient>`;
        }).join('');
        return `<defs>${defs}</defs><g stroke-linejoin="round" stroke-linecap="round">${svg}</g>`;
    }
    const flower=(x,y,r,color='rose')=>`<g transform="translate(${x} ${y}) scale(${r/20})">`+
        repeat(5,i=>turn(i*72,0,0,
            p('M0 3C-18 -9 -6 -27 5 -19Q13 -15 5 -4Z',color,ink,2.1)+
            f('M-3 -5L-2 -13L2 -6Z','#ffffff92')))+
        o(0,0,6,'gold',ink,2)+glint(-2,-2,2.5)+'</g>';
    function sprig(x,y,a,s=1,c='leaf'){
        return `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">`+
            p('M0 0Q7 -16 29 -6Q16 10 0 0Z',c,ink,2.5)+
            f('M2 -1Q13 -1 26 -6Q14 5 2 -1Z',c==='leaf'?'#13965c':'#09647b')+
            l('M7 -2Q14 -4 20 -4',c==='leaf'?'#dbff86':'#91fff2',1.8)+'</g>';
    }
    const wreath=art('wreath',
        p('M6 48Q13 17 51 24Q91 19 94 48L85 54Q82 30 50 34Q18 32 14 53Z','jade',ink,3.2)+
        mirror(sprig(14,39,-28,.91,'jade')+sprig(30,31,10,.81)+
            sprig(14,52,-77,.8)+sprig(22,62,-117,.84,'jade')+
            sprig(32,64,-146,.97)+sprig(44,63,-54,.73,'jade')+
            sprig(43,63,167,.79,'jade'))+
        p('M10 44Q51 72 88 46L86 62Q52 81 13 61Z','jade',ink,2.8)+
        sprig(39,59,40,.92)+sprig(40,61,-130,.8)+sprig(62,57,38,.78)+
        flower(14,51,10,'gold')+flower(31,60,16)+flower(55,63,10,'ice')+
        flower(75,54,13)+flower(88,42,8,'gold')+flash(42,45,5));
    const wreathSide=art('flower-band',
        p('M13 68Q22 38 57 34L65 40L38 53L21 69Z','jade')+
        p('M17 61Q48 32 82 39L90 49Q57 44 20 73Z','leaf',ink,2.8)+
        sprig(28,57,-113,.85,'jade')+sprig(26,56,-146,.78)+
        sprig(28,60,169,.79,'jade')+sprig(31,59,52,.76)+
        sprig(30,50,-68,.88)+sprig(36,47,-25,.8,'jade')+sprig(46,45,-44,.84)+
        sprig(59,38,-17,.95)+sprig(73,40,9,.78,'jade')+
        sprig(37,53,28,.57,'jade')+sprig(46,49,6,.86)+sprig(63,40,27,.99,'jade')+
        flower(29,55,16)+flower(48,46,8.5,'gold')+
        flower(65,36,9.5,'ice')+flower(83,42,7)+flash(40,40,4));
    Object.assign(window.collectionFit ||= {},{nature:[-1.85,-11.2,32]});
    const bucket=art('bucket',turn(-6,50,59,'<g transform="translate(1 11) scale(.98 .85)">'+
        p('M16 65Q21 39 29 36Q52 28 72 33Q80 35 86 63Z','sand')+
        f('M22 51Q24 38 32 37Q51 31 69 34Q45 36 42 48Z','#fff2bc')+
        l('M49 35L47 46M70 36L76 46','#a96939',2)+
        o(31,43,2.4,'copper',ink,1.5)+o(38,42,2.4,'copper',ink,1.5)+
        p('M17 51Q46 41 83 48L87 64L15 69Z','jade')+
        l('M22 55Q41 49 61 50','#9affdb',3)+
        p('M6 72Q47 47 93 62Q101 70 92 77Q54 69 12 89Q2 87 6 72Z','sand')+
        f('M8 73Q42 54 88 63Q52 60 8 80Z','#fff0b8')+
        l('M11 83Q46 66 90 72','#ad663d',2)+
        '</g><g transform="translate(10 11) scale(.85)">'+o(67,54,13,'gold')+o(67,54,9,'navy',ink,2)+
        p('M74 46L69 57L60 62L64 51Z','ice',ink,1.3)+f('M74 46L69 57L64 51Z','#ff5250')+flash(75,44,5)+'</g>'));
    Object.assign(window.collectionFit,{geo:[-1.85,-16.15,25.5]});
    // Лента облегает макушку и уходит за контур глаза. Концы ленты уходят назад по полёту.
    const bandFront=art('sprint-front',
        p('M20 45Q14 34 3 35L8 42L4 46Q10 45 18 55Z','ruby',ink,2.8)+
        p('M21 51Q11 55 5 77L13 72L16 79Q18 64 25 59Z','ruby',ink,2.8)+
        l('M11 68Q13 61 17 59M10 39L14 41','#ffd6ab',2)+
        p('M20 42C25 21 89 15 96 40L93 59C82 39 41 42 24 56Z','#87173f')+
        l('M31 32Q53 21 81 29','#ff745f',2.5)+
        p('M21 41C36 53 81 52 96 40L94 63C81 79 32 78 19 61Z','ruby')+
        f('M22 48C39 60 79 58 94 47L93 53C77 65 37 66 22 54Z',snow)+
        l('M33 65Q51 72 74 67','#ff8b70',2.2)+
        p('M16 43Q19 37 26 39L31 57Q27 64 19 62L14 56Z','ruby',ink,3)+
        l('M18 45L23 43','#ffe3aa',2.3)+
        p('M63 44H77L69 56H78L56 80L60 65H51Z','gold',ink,2.7)+
        f('M64 46H72L63 57L58 59Z',snow)+flash(76,45,4));
    const band=art('sprint',
        p('M34 51Q19 35 4 42L11 47L6 52Q15 49 28 58Z','ruby',ink,2.7)+
        l('M12 44Q21 43 28 49','#ffdda3',2.4)+
        p('M32 52Q11 56 5 73L14 68L16 72Q20 65 32 62Z','ruby',ink,2.7)+
        l('M13 65Q16 62 24 59',snow,2.2)+
        p('M29 47Q47 27 70 29Q80 28 83 39L85 59Q60 47 27 66Q24 54 29 47Z','ruby',ink,3.2)+
        f('M29 51Q51 30 80 37L81 43Q56 35 29 57Z','ice')+
        l('M38 57Q54 48 64 48M76 49L81 51','#ff9c6c',2.6)+
        p('M24 49Q30 42 36 44L41 58Q35 65 28 65L21 57Z','ruby',ink,2.7)+
        l('M27 51L32 48M29 60L35 57','#ffcf92',2.3)+
        p('M65 28L77 28L70 38L78 38L59 55L63 44H55Z','gold',ink,2.8)+
        f('M66 30L73 30L66 37L61 40Z','#fffbc4')+flash(76,29,3));
    Object.assign(window.collectionFit ||= {},{sport:[-4,-11,36]});
    // На витрине колпак стоит прямо. В полёте его край повторяет дугу лба.
    const toque=(id,profile)=>art(id,turn(profile?-21:0,50,50,
        p('M21 54C-6 48 4 14 29 21C37 2 65 3 72 21C96 14 105 48 79 54L78 80Q50 76 22 80Z','ice',ink,3.8)+
        f('M10 37Q8 23 30 24Q49 1 69 24Q87 19 91 35Q80 28 71 38Q55 48 45 39Q32 47 10 37Z','#fff')+
        l('M29 22Q25 30 31 37M72 22Q76 31 70 37','#a1b5df',3)+
        l('M31 50L33 60M50 46V59M69 50L67 60','#fff',3.6)+
        p(profile?'M19 63Q50 53 81 63V81Q50 71 19 81Z':'M20 64Q50 57 80 64V80Q50 74 20 80Z','ruby',ink,3.4)+
        l(profile?'M24 66Q35 62 44 62':'M25 67Q38 64 48 65','#ffbc9b',2.2)+
        '<g transform="translate('+(profile?8:0)+' 0)">'+
            p('M50 56L54 64L63 65L56 72L58 81L50 77L42 81L44 72L37 65L46 64Z','gold',ink,2.4)+
            f('M50 60V69L43 66L48 66Z',snow)+'</g>'));
    const chef=toque('chef',false);
    const chefSide=toque('chef-worn',true);
    Object.assign(window.collectionFit,{food:[-1.85,-16.3,16.3]});
    const galea=art('galea',
        p('M11 45C3 20 24 6 50 6S97 20 89 45L70 38H30Z','ruby')+
        mirror(l('M19 30L26 35M30 16L35 25M43 10L45 20','#a11e45',3))+
        l('M22 18Q31 10 47 10','#ffd2a3',2.4)+
        p('M17 59Q18 23 50 23Q82 23 83 59Z','gold')+
        mirror(p('M12 52L35 58L39 84L22 91L14 76Z','copper')+
            p('M19 61L29 64L33 80L24 83L20 74Z','gold',ink,2)+l('M25 42Q28 34 36 32'))+
        p('M9 49Q50 43 91 49L93 62Q75 55 59 60L50 81L41 60Q25 55 7 62Z','gold')+
        o(50,49,12,'copper',ink,2.4)+p('M50 39L58 49L50 59L42 49Z','violet',ink,2)+flash(46,45,5));
    const galeaSide=art('galea-side',
        // Гребень уходит назад, спереди виден только отворот над бровью.
        '<g transform="translate(3 6) scale(.93 .87)">'+
        p('M9 49Q4 36 10 25L16 25L14 19Q27 5 45 7L48 12L51 7Q66 9 75 19L65 32Q39 19 24 48Z','ruby',ink,3.2)+
        f('M12 32L19 28L19 22Q27 13 42 11L43 17Q58 13 69 21Q41 14 26 33L23 30L15 41Z','#ff8169')+
        l('M28 34L22 27M38 27L34 20M52 24L54 19M60 26L64 21','#a11e45',2.4)+
        l('M22 18Q29 12 38 12M53 12L57 13','#ffd2a3',2.4)+
        f('M15 37L21 43L12 44ZM42 23L41 16L46 23Z','#b71b44')+'</g>'+
        p('M33 35Q45 21 68 27L66 35L41 40Z','copper',ink,2.8)+
        p('M16 72C17 43 40 28 62 32Q82 35 87 55L65 52Q43 60 41 72Z','gold',ink,3.3)+
        f('M23 63Q29 36 57 35Q38 41 35 60Z','#fff2ab')+
        f('M44 52Q52 42 63 43L80 49L79 54Z','#f19823')+
        l('M61 36Q72 37 77 44',snow,2.8)+
        p('M17 60L42 56Q64 41 88 50L96 59L86 60Q60 47 47 70L15 78L8 74Z','gold',ink,3)+
        l('M16 69L38 64M51 55Q65 48 85 54',snow,2.4)+
        p('M27 67L46 62L48 77L54 86L41 91L28 81Z','copper',ink,3.1)+
        p('M32 69L41 67L43 78L48 84L42 86L33 79Z','gold',ink,1.9)+
        o(36,60,11,'copper',ink,2.7)+
        p('M36 51L44 59L36 68L28 60Z','violet',ink,1.9)+
        f('M36 54L36 60L30 60Z',snow)+f('M36 60L41 60L36 66Z','#5233b0')+flash(28,53,4));
    Object.assign(window.collectionFit,{history:[-1.65,-12.55,30.5]});
    // Заострённые листья с чеканной жилкой. Левый и правый ряды направлены вдоль обода.
    function bay(x,y,degrees,scale=1,reverse=false){
        return `<g transform="translate(${x} ${y}) rotate(${degrees}) scale(${scale} ${reverse?-scale:scale})">`+
            p('M0 0Q7 -11 26 -6Q18 9 0 0Z','gold',ink,2.4)+
            f('M2 0Q12 -1 23 -5Q15 5 2 0Z','#e68017')+
            l('M7 -3L15 -5','#fffbd0',2.2)+'</g>';
    }
    function emerald(x,y,size){
        return `<g transform="translate(${x} ${y}) scale(${size})">`+
            p('M-12 0L0 -12L12 0L0 12Z','gold',ink,2.7)+
            p('M-7 0L0 -7L7 0L0 7Z','jade',ink,1.6)+
            f('M-5 0L0 -5V0Z',snow)+'</g>';
    }
    const laurels=art('laurel',
        p('M8 49C10 10 90 10 92 49L84 51C80 23 20 23 16 51Z','copper',ink,3)+
        l('M25 29Q44 19 70 27','#ffdd71',2.4)+
        mirror(
            p('M50 72Q7 71 8 42Q22 59 50 61Z','gold',ink,3)+
            bay(11,49,-98,.84)+bay(12,48,-39,.85)+
            bay(17,58,-116,.86)+bay(19,58,-59,.83)+
            bay(30,65,-140,.92)+bay(32,65,-84,.9)+
            bay(46,68,-178,.91)+bay(47,66,-107,.95))+
        emerald(50,67,1)+flash(16,29,5)+flash(76,51,5));
    const laurelsSide=art('laurel-side',
        p('M13 68Q22 41 47 37Q37 42 34 49L21 70Z','copper',ink,2.5)+
        p('M11 68Q44 33 81 40L88 50Q47 47 17 74Z','gold',ink,2.7)+
        bay(15,66,-106,.73)+bay(18,65,-75,.83)+
        bay(19,64,-39,1)+bay(18,66,14,.86,true)+
        bay(30,58,-43,1.07)+bay(32,58,9,.98,true)+
        bay(44,50,-36,1.05)+bay(46,51,7,1,true)+
        bay(60,45,-22,1)+bay(62,45,6,.98,true)+
        bay(72,44,-4,.71)+
        emerald(21,65,.93)+flash(41,40,4)+flash(78,36,5));
    Object.assign(window.collectionFit,{myth:[-1,-10.65,32]});
    // Шестигранная оправа, полупрозрачные фацеты и чистый центр линзы.
    function lens(x,y,r,portrait=false){
        const edge='M-26 -14L0 -29L26 -14V14L0 29L-26 14Z';
        return `<g transform="translate(${x} ${y}) scale(${r/30})">`+
            p(edge,portrait?'#3ceaf82b':'#44beff80',ink,9)+
            p(edge,'none','#5448ae',5.4)+
            l('M-26 13V-14L0 -29L26 -14V12','#5df4ff',5.4)+
            l('M-25 14L0 28L24 15','#6487ff',3)+
            l('M-23 -14L0 -27L15 -19',snow,2.1)+
            f('M-23 -12L-1 -25L19 -13L-3 -18L-21 -6Z','#ffffff88')+
            f('M-23 13L-23 1L0 23L23 -1V12L0 25Z','#3c88ff55')+
            f('M-22 -8L-11 -17L-3 -18L-22 2Z','#ffffffa8')+
            l('M-19 6L-12 -1',snow,2.1)+
            f('M21 7L7 19L22 11Z','#85ffff')+flash(18,-18,4)+'</g>';
    }
    const frames=art('prismatic',
        mirror(p('M5 47Q11 19 29 20Q35 20 38 28L33 32Q28 19 13 44Z','violet',ink,2.7)+l('M14 32Q20 24 26 24','#e4caff',1.8))+
        lens(26,52,21)+lens(74,52,21)+
        p('M43 46Q50 40 57 46V53Q50 49 43 53Z','gold',ink,2.7)+
        mirror(p('M3 42L13 47L4 53Z','gold',ink,2)));
    const side=art('oblique',
        p('M2 57Q4 44 14 42L45 40L44 48L17 49Q12 49 10 55Z','navy',ink,3.0)+
        l('M7 52Q10 46 16 46L34 44','#72f7ff',2.2)+
        lens(63,50,24.2,true)+
        p('M32 39L46 45L33 52Z','gold',ink,2.4)+
        f('M35 42L41 45L35 46Z',snow));
    Object.assign(window.collectionFit,{geometry:[.65,-4,35]});
    const bucketFront=art('bucket-front',
        p('M14 62L23 29Q24 21 50 21Q76 21 77 29L86 62Z','sand')+
        l('M50 26V43','#a96939',2)+l('M29 30Q34 26 44 26')+
        p('M18 45Q50 40 82 45L87 61H13Z','jade')+
        p('M6 62Q50 51 94 62Q101 71 91 78Q50 70 9 78Q0 71 6 62Z','sand')+
        l('M12 69Q35 62 55 64','#fff4ba',3)+
        o(67,50,12,'gold')+o(67,50,8.5,'navy',ink,2)+
        p('M73 43L69 53L61 57L65 47Z','ice',ink,1.3)+f('M73 43L69 53L65 47Z','#ff5250')+flash(75,41,4));
    const detectiveFront=art('sleuth-front',
        p('M12 58Q15 23 50 23Q85 23 88 58Z','sand')+
        mirror(f('M23 52L32 29L40 26L34 52Z','#a55743')+
            p('M7 48Q13 41 22 44L25 75L10 80Z','cloth')+
            l('M14 48L17 74M11 58L21 55M13 69L22 66','#ffba7d',2.5)+o(15,55,4,'gold',ink,2))+
        l('M24 42Q50 38 76 42M50 24V52','#78334a',2.5)+
        p('M20 57Q50 46 80 57L87 73Q50 89 13 73Z','cloth')+
        l('M21 71Q50 82 79 71','#ffd18a',3)+
        p('M50 20C19 1 17 30 50 26C83 30 81 1 50 20Z','cloth')+o(50,23,6,'gold')+glint(48,21,2));
    const detective=art('sleuth',
        p('M19 61Q8 62 3 75L18 86L41 69Z','cloth')+
        p('M13 74C9 27 80 13 86 66Q57 79 13 74Z','sand')+
        f('M18 55Q42 48 80 49L82 57Q41 55 16 63ZM36 39L46 36Q39 50 39 70L27 71Q28 51 36 39ZM58 36L67 39Q75 49 73 66H65Q68 46 58 36Z','#af5542')+
        l('M25 49Q52 42 74 46M21 65L82 60M52 36Q58 47 55 64','#78334a',2.2)+
        p('M39 62L83 56Q104 63 92 77Q65 78 46 89L32 80Z','cloth')+
        f('M46 66L83 61L92 65Q61 66 44 80Z','#ffcf80')+
        l('M49 83Q61 74 87 73','#ffcd88',2.4)+
        p('M13 55Q25 47 43 56L39 82L17 91Q9 72 13 55Z','cloth')+
        l('M20 57V85M34 58L31 81M15 64L39 62M16 77L37 74','#ffba7d',3)+
        p('M45 37Q22 38 22 27Q27 21 47 31Q65 17 70 24Q73 34 50 37Z','cloth')+
        l('M28 29L39 33M56 31L65 26','#ffc58d',2.4)+
        l('M35 41Q31 44 29 49M42 40L40 44M64 44L68 52','#fde1a2',1.8)+
        o(48,34,6,'gold')+glint(46,32,1.8)+o(27,65,6,'gold',ink,2.4)+glint(26,63,2.3));
    Object.assign(window.collectionFit,{logic:[-.7,-15.2,23.5]});
    // Немес. Синий платок с золотыми складками и налобным уреем.
    const nemes=art('nemes',
        p('M6 48Q13 13 50 14Q87 13 94 48L85 59L93 91L65 86L61 65H39L35 86L7 91L15 59Z','navy')+
        mirror(
            f('M10 45Q14 29 32 22Q20 30 18 42ZM11 49L28 45L33 52L15 56ZM16 61L35 58L34 64L15 67ZM14 72L34 68L32 75L12 78ZM11 82L33 79L32 84L10 87Z','gold')+
            f('M16 40Q26 20 41 18L36 24Q26 26 23 38Z','gold')+
            l('M15 50L24 48M17 74L24 73',snow,2))+
        p('M19 48L31 34L43 21L57 21L69 34L81 48L69 66Q50 60 31 66Z','gold',ink,3.2)+
        mirror(f('M25 47L39 26L44 24L33 45Z','navy'))+
        p('M18 45Q50 39 82 45L78 62Q50 57 22 62Z','gold')+
        l('M26 52Q50 48 74 52','#a85321',4)+
        p('M46 40C43 29 32 25 38 15Q50 4 62 15C68 25 57 29 54 40Z','gold',ink,2.8)+
        f('M40 19Q40 26 46 29L44 19ZM60 19Q60 26 54 29L56 19Z','navy')+
        p('M46 34L45 21Q39 9 50 7Q61 9 55 21L54 34Z','gold',ink,2)+
        l('M47 24H53M47 28H53','#b6561d',1.5)+
        f('M45 14L49 16L48 18L46 17ZM55 14L51 16L52 18L54 17Z',ink)+
        o(50,9,3,'ruby',ink,1.4)+
        p('M50 30L67 49L50 69L33 49Z','gold',ink,3)+
        p('M50 37L61 49L50 61L39 49Z','aqua',ink,2)+
        f('M50 39V49H41Z',snow)+f('M50 49H60L50 59Z','#3054c7')+
        flash(58,43,5));
    const nemesSide=art('nemes-profile',
        p('M5 53Q18 19 51 21Q76 21 86 47L55 52L43 73L40 86L9 80L19 64Z','navy',ink,3.6)+
        f('M22 35Q42 14 67 28Q45 21 22 35ZM15 42Q37 24 70 30L73 34Q39 29 14 45ZM10 50Q35 33 75 37L77 41Q36 39 10 54Z','gold')+
        p('M7 51Q32 61 47 50L43 72L40 86L8 80L18 64Z','navy',ink,3)+
        f('M14 56L42 57L42 62L18 61ZM20 66L41 68L39 74L17 71ZM15 75L39 79L38 83L12 78Z','gold')+
        l('M21 57L36 58M19 77L32 80M23 39L32 35',snow,2.3)+
        p('M35 48Q58 35 86 39L90 55Q68 47 40 63Z','gold',ink,3)+
        l('M51 48Q65 42 82 45','#a64f1a',2.4)+
        // Урей в профиль. Капюшон за головой, шея изгибается к околышу.
        '<g transform="translate(74 43) scale(.8) translate(-74 -43)">'+
        p('M66 42Q75 39 68 33C54 23 62 8 76 10L82 17Q74 22 79 29Q88 41 80 44Z','gold',ink,2.7)+
        f('M69 31Q56 19 72 13Q65 22 73 32Z','navy')+
        l('M74 29L77 28M76 34L79 33M76 39L80 38','#ad541c',1.45)+
        l('M88 20L94 21L98 19M94 21L97 24','#ff5168',1.5)+
        p('M68 19Q68 9 78 9Q85 8 91 15Q94 19 90 21L79 22Q73 22 71 25Z','gold',ink,2.3)+
        f('M74 13L84 14Q80 21 75 17Z',ink)+glint(78,15,1)+
        l('M83 19H91',ink,1.3)+o(88,15.8,.72,ink,'none',0)+
        o(71,9,3.8,'ruby',ink,1.6)+glint(70,8,1.15)+'</g>'+
        p('M42 38L58 52L44 69L28 55Z','gold',ink,2.8)+
        p('M42 44L52 52L44 63L34 55Z','aqua',ink,2.3)+
        f('M42 46L43 54L36 55Z',snow)+f('M43 54L51 53L44 60Z','#1752b4')+
        flash(35,47,5));
    Object.assign(window.collectionFit,{desert:[-1.9,-12.3,34]});
    Object.assign(window.relicLooks ||= {},{
        nature:['Венок из листьев','hat',wreath,wreathSide],
        geo:['Панама путешественника','hat',bucketFront,bucket],
        sport:['Спортивная повязка','hat',bandFront,band],
        food:['Колпак повара','hat',chef,chefSide],
        history:['Шлем древнего полководца','hat',galea,galeaSide],
        myth:['Лавровый венок','hat',laurels,laurelsSide],
        geometry:['Геометрические очки','glasses',frames,side],
        logic:['Детективная кепка','hat',detectiveFront,detective],
        desert:['Золотой головной убор фараона','hat',nemes,nemesSide]
    });
})();
