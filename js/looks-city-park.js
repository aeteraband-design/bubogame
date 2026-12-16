// Награды за собранные коллекции. Передний край справа, под сову в полёте.
// Каждая вещь содержит свои краски, чтобы стоящие рядом примерки не влияли друг на друга.
(() => {
    const ink='#1c0c36', pearl='#fffdef', lemon='#fff6a8';
    const palette={
        gold:['#fff8b6','#ffce45','#ec651d'], cyan:['#c2fffb','#36e3ff','#2555c4'],
        berry:['#ffc2ed','#ff57b9','#991366'], red:['#ffce94','#ff5546','#ac1248'],
        violet:['#eebeff','#ab62ff','#4a1baf'], silver:['#fffef8','#badcfa','#5958a0'],
        leather:['#ffc570','#b96032','#572039'], black:['#634887','#312152','#120925'],
        glass:['#38559d','#162256','#140734'], green:['#faff94','#7aea65','#128789']
    };
    const looks={};
    const p=(d,c=ink,s=ink,w=3)=>'<path d="'+d+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'"/>';
    const f=(d,c=ink)=>p(d,c,'none');
    const l=(d,c=pearl,w=2)=>p(d,'none',c,w);
    const e=(x,y,r,c,yR=r,s=ink,w=3)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+r+'" ry="'+yR+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'"/>';
    const dot=(x,y,r,c=pearl)=>e(x,y,r,c,r,'none');
    const box=(x,y,w,h,r,c,s=ink,b=3)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+b+'"/>';
    const rot=(a,art,x=50,y=50)=>'<g transform="rotate('+a+' '+x+' '+y+')">'+art+'</g>';
    const row=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
    const shine=(x,y,k=1)=>'<g transform="translate('+x+' '+y+') scale('+k+')">'+f('M0 -7L1.4 -1.5 6 0 1.4 1.5 0 7 -1.4 1.5 -6 0 -1.4 -1.5Z',pearl)+'</g>';
    function add(id,name,kind,draw){
        const defs=[];
        const colors={};
        for(const [key,[a,b,c]] of Object.entries(palette)){
            const label='cp-look-'+id+'-'+key;
            colors[key]='url(#'+label+')';
            defs.push('<linearGradient id="'+label+'" x2="20%" y2="100%"><stop stop-color="'+a+'"/><stop offset=".48" stop-color="'+b+'"/><stop offset="1" stop-color="'+c+'"/></linearGradient>');
        }
        const art=draw(colors);
        looks[id]=[name,kind,'<defs>'+defs.filter((g,i)=>art.includes(Object.values(colors)[i])).join('')+'</defs><g stroke-linecap="round" stroke-linejoin="round">'+art+'</g>'];
    }

    function popcornHat(profile){
        const kernels=profile?[[20,42,.86],[34,30,1],[51,24,1.05],[70,26,.88],[79,36,.75],[60,37,.9],[42,41,1],[28,49,.7]]:[[31,31,1],[47,20,1],[64,27,1.1],[76,37,.9],[20,38,.85],[38,39,1],[57,36,.94],[68,45,.8]];
        const crown=kernels.map(([x,y,k],i)=>'<g transform="translate('+x+' '+y+') scale('+k+') rotate('+(i*79)+')"><path d="M-11 0Q-16 -9 -6 -10C0 -18 10 -12 10 -6Q18 1 9 6Q6 16 -3 10Q-15 12 -11 0" fill="url(#cream)" stroke="#401539" stroke-width="2.7"/>'+
            '<path d="M-4 3Q-7 -4 0 -2Q3 -6 6 0Q0 -2 -1 5Z" fill="#fcb337"/></g>').join('');
        const defs='<defs><linearGradient id="red" x2="1" y2=".1"><stop stop-color="#a51547"/><stop offset=".45" stop-color="#ff5441"/><stop offset=".95" stop-color="#da133b"/></linearGradient><linearGradient id="cream" x2=".2" y2="1"><stop stop-color="#fff"/><stop offset=".65" stop-color="#fff3c9"/><stop offset="1" stop-color="#ffbe47"/></linearGradient></defs>';
        const rim=profile?'<path d="M8 49Q32 21 85 34L86 46L17 61Z" fill="#9e233d" stroke="#200b37" stroke-width="3"/>':'<path fill="#9e233d" stroke="#200b37" stroke-width="3" d="M14 37Q50 22 86 37V53H14Z"/>';
        const stripes=profile
            ? '<path d="M7 51Q45 32 91 35L85 60Q85 64 81 64Q44 61 22 80Q17 84 15 77Z" fill="url(#red)"/>'+
            '<path d="M15 49L23 45L30 74L23 79ZM35 42L47 39L52 65L43 68ZM61 38L72 37L72 63L63 64ZM82 36H88L83 63H79Z" fill="#fff3dc"/>'+
            '<path d="M7 51Q45 32 91 35L85 60Q85 64 81 64Q44 61 22 80Q17 84 15 77Z" fill="none" stroke="#200b37" stroke-width="3.3"/>'+
            '<path d="M6 48Q9 41 16 44Q21 46 25 40Q29 36 36 38Q42 40 46 34Q50 30 57 33Q62 36 68 31Q73 28 79 31Q84 34 92 30L91 38Q84 42 79 39Q73 36 68 40Q63 44 57 41Q51 38 47 42Q42 48 36 46Q30 44 26 49Q22 54 16 52Q11 50 8 56Z" stroke="#290f38" stroke-width="2.6" fill="#fff9ed"/>'+
            '<path d="M15 74Q40 52 83 56C90 56 90 65 83 65Q45 61 21 81C15 86 9 78 15 74Z" fill="url(#red)" stroke="#200b37" stroke-width="3.3"/>'+
            '<path d="M18 76Q34 63 58 60" fill="none" stroke="#ff9867" stroke-width="2"/>'
            : '<path d="M13 40Q50 48 87 40L77 88Q50 95 23 88Z" fill="url(#red)"/>'+
            '<path d="M21 41L30 43L37 91L30 90ZM43 43H55L54 92H45ZM68 43L78 42L70 90L62 91Z" fill="#fff3dc"/>'+
            '<path d="M22 80Q50 87 78 80L77 88Q50 95 23 88Z" fill="#7d1548" opacity=".32"/>'+
            '<path d="M13 40Q50 48 87 40L77 88Q50 95 23 88Z" fill="none" stroke="#200b37" stroke-width="3.6"/>'+
            '<path d="M12 37Q18 31 25 38Q32 44 38 39Q44 34 50 40Q57 46 64 39Q70 34 76 38Q82 41 88 35L87 44Q81 50 75 46Q70 42 64 47Q57 53 50 48Q44 42 38 47Q31 52 24 46Q18 41 13 46Z" stroke="#290f38" stroke-width="2.4" fill="#fff9ed"/>';
        const star='M-1 -13Q0 -15 1 -13L5 -6L13 -5Q15 -5 14 -3L8 3L9 12Q9 14 7 13L0 9L-7 13Q-9 14 -9 12L-8 3L-14 -3Q-15 -5 -13 -5L-5 -6Z';
        const badge='<g transform="'+(profile?'translate(52 48.5) rotate(-12) scale(.99 1.04)':'translate(50 66)')+'">'+
            f(star,'#ffcb36')+'<path fill="#fff6af" d="M0 -13L0 0L-5 -6ZM-13 -4L0 0L-8 3Z"/>'+
            '<path fill="#ff9628" d="M0 0L13 -4L8 3L8 12L0 9L-8 12Z"/>'+
            '<path fill="#ffbd29" d="M0 0L0 -13L5 -6L13 -4ZM0 0L-8 12L-8 3Z"/>'+
            '<path fill="#fff193" d="M0 0L8 12L0 9Z"/>'+
            '<path fill="#e9781f" d="M0 0L8 3L8 12Z"/>'+
            l(star,'#51162c',3.1)+'</g>';
        return defs+rim+crown+stripes+badge;
    }
    add('kino','Шляпа-попкорн','hat',()=>popcornHat(false));

    // Глубокие экраны с полосой цветной синхронизации, горизонтальными срывами и отражениями.
    const bars=['#e6fcff','#ffdb39','#3df4eb','#6eec68','#f450c8','#f3244c','#4551d3'];
    const tuning=(x,y,w,h)=>row(7,i=>box(x+i*w,y-(i%3)*1.3,w+.1,h+(i%3)*1.3,0,bars[i],'none'));
    add('series','Очки с помехами','glasses',({black,cyan,glass})=>
        box(2,37,96,10,3,black,ink,2.4)+
        p('M39 42Q50 34 61 42V49Q50 42 39 49Z',cyan,ink,2.4)+
        [25,75].map(x=>
            box(x-21,31,42,38,12,cyan,ink,2.8)+
            box(x-17.5,35,35,30,9,glass,ink,1.9)+
            tuning(x-14,45,4,9)+
            f('M'+(x-15)+' 51h14v-2h15v3h-14v2h-15Z','#0a052a')+
            l('M'+(x-11)+' 59h9m5 -2h8M'+(x-12)+' 47l7 -8m-2 10l8 -9',pearl,1.9)+
            l('M'+(x-15)+' 36q3 -4 12 -3',pearl,1.5)
        ).join('')+shine(87,33,.85));

    add('transport','Шлем пилота','hat',({leather,gold,cyan,black})=>
        p('M9 58C8 3 92 3 91 58V78Q91 95 75 84L66 70Q50 65 34 70L25 84Q9 95 9 78Z',leather)+
        l('M31 38Q32 24 43 20M69 38Q68 24 57 20','#702336',2)+
        l('M19 36Q24 24 36 21','#ffe0a2',2.4)+
        l('M15 65L14 76Q14 86 23 81M85 65L86 76Q86 86 77 81M36 65Q50 60 64 65','#ffc277',1.65)+
        box(6,43,88,15,4,black)+box(37,43,26,10,4,gold,ink,2)+
        [29,71].map(x=>rot(x<50?8:-8,box(x-19,34,38,32,12,gold,ink,2.9)+box(x-15,38,30,24,9,cyan,ink,2.2),x,50)+
            l('M'+(x-10)+' 49l7 -7m-1 10l8 -9',pearl,2.7)).join('')+
        [18,82].map(x=>e(x,76,5,gold,5,ink,2)+dot(x-1,75,1.5)).join('')+shine(82,38,.85));

    // Бархатные заячьи ушки с золотым сердечком.
    add('cartoons','Мультяшные ушки','hat',({berry,gold,silver})=>
        p('M52 57C40 22 75 4 93 23Q100 36 83 48Q75 51 77 35Q66 39 69 56Z',silver)+
        f('M56 55Q54 28 75 27Q60 36 64 55Z',berry)+
        p('M21 77C8 61-4 12 17 7C31 2 43 20 41 68Q30 72 21 77Z',silver)+
        p('M28 66C21 55 7 15 20 15Q32 17 34 63Z',berry,'#874274',2)+
        l('M19 21Q18 32 23 43','#ffdbed',3)+
        '<g transform="translate(25 -1)">'+
        p('M31 70Q5 78 8 61Q7 48 30 58Q46 37 51 54Q61 71 31 70Z',berry)+
        l('M15 59L20 60M43 52L38 57','#ffddda')+
        p('M32 73Q14 61 23 57Q27 55 30 59Q36 49 40 60Q40 65 32 73',gold,ink,2.4)+shine(15,55,.7)+'</g>');

    add('games','VR-очки','glasses',({silver,black,cyan,glass})=>
        box(2,37,96,23,5,black,ink,2.6)+l('M5 42V54M95 42V54','#8af8ff',2.4)+
        p('M9 42Q9 24 24 23Q50 20 76 23Q91 24 91 42V56Q91 75 75 77H64Q58 77 54 71Q50 65 46 71Q42 77 36 77H25Q9 75 9 56Z',silver)+
        p('M13 44Q13 30 26 29Q50 26 74 29Q87 30 87 44V56Q87 71 74 71H65C58 71 58 63 50 63C42 63 42 71 35 71H26Q13 71 13 56Z',glass,ink,2.4)+
        f('M16 53Q14 32 30 32Q53 29 76 32Q47 37 16 53Z','#414486')+
        l('M19 43Q19 35 30 34Q50 32 70 34M76 35Q81 37 81 43','#99ffff',2.2)+
        p('M36 42H44L50 49L56 42H64L50 58Z',cyan,'#31ecff',1.45)+
        l('M23 63H33M67 63H77','#fc77f8',2.6)+shine(75,34,.83));

    // Тёмная ступенчатая оправа, пиксельные блики и тонкий холодный кант.
    add('memes','Пиксельные очки','glasses',({black,glass,cyan,violet})=>
        p('M5 38Q8 31 19 31H94V54H89V62H83V67H69V62H63V54H59V43H52V55H47V62H40V68H25V62H18V55H12V43H6Q4 42 5 38Z',black,'#100923',3)+
        f('M15 37H49V53H44V59H37V64H28V59H21V53H15ZM62 37H91V53H86V59H81V63H71V59H66V52H62Z',glass)+
        f('M15 38H49V53H44V59H37V64H28V59H21V53H15ZM62 38H91V53H86V59H81V63H71V59H66V52H62Z','#040416c9')+
        f('M12 32H89V35H12Z',violet)+
        f('M19 46h5v5h-5Z M24 41h5v5h-5Z M29 46h5v5h-5Z M34 41h5v5h-5Z M39 46h5v5h-5Z M24 51h5v5h-5Z M34 51h5v5h-5Z M64 46h5v5h-5Z M69 41h5v5h-5Z M74 46h5v5h-5Z M79 41h5v5h-5Z M84 46h5v5h-5Z M69 51h5v5h-5Z M79 51h5v5h-5Z',pearl)+
        l('M20 59V61H26V66H39V63M65 58V61H70V65H82',cyan,2)+shine(45,33,.6));

    // Два мягких рожка уходят за спину, передний закручен над глазом.
    function jester({red,violet,green,gold,black},profile=false){
        function bell(x,y,angle){
            return rot(angle,
                e(x,y,6.7,gold,7.2,ink,2.4)+
                l('M'+(x-5)+' '+(y-.8)+'q5 2 10 0','#9c4815',1.2)+
                dot(x,y+3.1,1.35,'#702536')+l('M'+x+' '+(y+3.5)+'v2.6','#702536',1.5)+
                dot(x-2,y-3.1,1.65),x,y);
        }
        const diamond=(x,y,angle)=>rot(angle,
            p('M'+x+' '+(y-3.9)+'l5 3.9-5 3.9-5-3.9Z',red,'#7c183b',1.3)+
            f('M'+x+' '+(y-3.4)+'v3.4h-3.5Z',lemon),x,y);
        // Одинаковые рожки и бубенцы в гардеробе и на сове.
        const horns=p('M17 72Q23 34 8 52C6 25 27 24 43 39L50 57Q59 26 81 30L80 73Z',red)+
                p('M51 67C59 15 95 18 92 51Q76 31 83 73Z',green)+
                p('M31 70Q59 27 36 26L26 30Q37 6 55 18Q71 28 65 69Z',violet)+
                l('M42 20Q53 16 58 26M15 38L22 35M71 37L78 34',pearl,2.1)+
                f('M39 57Q53 36 45 29Q57 36 46 54L54 49L45 57Z','#dbadff')+
                f('M17 50Q26 42 20 37Q32 41 24 58L18 60ZM72 57Q69 44 81 38Q74 45 80 61Z','#410c585c')+
                bell(8,52,8)+bell(29,29,18)+bell(92,52,-8);
        if(!profile){
            return horns+
                p('M15 64Q50 56 85 64L84 82Q50 75 16 82Z',gold)+
                l('M21 66Q50 60 79 66',lemon,1.8)+
                diamond(28,71,-5)+diamond(50,69,0)+diamond(72,71,5);
        }
        const band=(profile?'<clipPath id="end-cut"><path d="M-5 45H100V110H23L13.5 62L-5 62Z"/></clipPath><g clip-path="url(#end-cut)">':'')+
            p('M11 73Q39 48 78 53Q82 55 82 66Q45 62 4.5 96L11 73Z',black,ink,2.9)+
            p('M11 73Q39 48 78 53Q81 55 81 64Q44 60 5.3 93Z',gold,ink,2.3)+
            l('M15 73Q43 52 75 55',lemon,1.7)+
            (profile?'</g><path d="M14.9 69.7L18.03 85.18" fill="none" stroke="#1c0c36" stroke-width="2.75" stroke-linecap="round"/>':'')+
            diamond(24,71.5,-31)+diamond(47,61,-14)+diamond(69,58,0)+shine(76,54,.52);
        return '<g transform="translate(45 60) rotate(-14) scale(.96 .86) translate(-50 -60)">'+horns+'</g>'+band;
    }
    add('humor','Шутовской колпак','hat',jester);

    // Один видимый глаз в полёте. Центр линзы (63,50).
    function side(id,draw){
        const art=looks[id][2];
        const defs=art.slice(0,art.indexOf('</defs>')+7);
        const colors=Object.fromEntries(Object.keys(palette).map(k=>[k,'url(#cp-look-'+id+'-'+k+')']));
        looks[id].push(defs+'<g stroke-linecap="round" stroke-linejoin="round">'+draw(colors)+'</g>');
    }
    // Сбоку виден глаз через полупрозрачную линзу. Тестовая таблица срывается
    // на две горизонтальные полосы, оставляя зрачок и блик открытыми.
    side('series',({black,cyan,glass})=>
        p('M9 55Q13 38 48 36L49 45Q23 45 12 57Q8 60 9 55Z',black,'#140822',2.8)+
        l('M14 50Q26 41 41 40','#64f7ff',2.1)+l('M24 48L38 44','#fc7def',1.5)+
        p('M39 44C34 28 56 28 70 25Q96 21 95 39C95 62 84 76 66 76Q44 76 39 44Z','none',ink,7)+
        p('M43 43Q41 35 56 33L80 29Q92 29 91 41Q89 70 67 71Q47 72 43 43Z','none','#80eaff',3.3)+
        p('M44 43Q42 35 57 33L80 30Q92 29 90 42Q88 69 67 70Q48 71 44 43Z','#2a319587',ink,2)+
        '<g opacity=".46">'+f('M46 41Q47 36 58 34L80 31Q92 31 88 47Q73 43 48 53Z',glass)+'</g>'+
        tuning(53,56,4.4,4)+tuning(51,37,5,4)+
        l('M48 45H62M75 48H88M55 51H60M58 62H67M73 63H80','#cafeff',1.8)+
        l('M50 41L54 37M51 47L61 36M81 36L85 34',pearl,2.3)+
        l('M47 32Q68 25 84 26M57 71Q69 77 80 70',pearl,1.9)+
        box(36,36,7,10,2,black,ink,1.8)+dot(39.5,40,1.6)+shine(80,26,.76));
    Object.assign(window.collectionFit ||= {},{series:[-1,-4,32.5]});
    side('memes',({black,glass,violet,cyan})=>
        '<g transform="rotate(-5 42 39)" stroke-linejoin="miter">'+
        p('M8 54L9 45H13V40H18V36Q26 34 46 35V42L25 42Q17 42 13 54Q10 58 8 54Z',black,'#110822',2.3)+
        f('M10 46H14V41H19V37Q30 35 41 36V38H20V42H15V47H10Z','#937aff')+
        f('M23 40H40V41H23Z','#3c2875')+'</g>'+
        '<g transform="translate(18 10) scale(.8)">'+rot(-5,
            p('M31 22H94V55H88V64H82V72H74V78H49V72H41V64H35V55H30V24Z',black,'#130925',3.3)+
            f('M34 29H91V54H85V62H79V69H72V74H51V69H44V62H38V54H34Z',glass)+
            f('M34 29H91V54H85V62H79V69H72V74H51V69H44V62H38V54H34Z','#010116ca')+
            f('M33 23H92V26H33Z',violet)+
            f('M57 33h8v8h-8Z M73 33h8v8h-8Z M49 41h8v8h-8Z M65 41h8v8h-8Z M41 49h8v8h-8Z M57 49h8v8h-8Z','#fffdf5')+
            l('M37 58V63H43V71H50V76H74V71H80V68',cyan,2.4)+
            l('M47 24H63M85 24H90','#fffaff',1.8)+
            p('M25 29H34V40H25Z',black,ink,1.8)+f('M27 31H32V33H27Z',violet)+dot(29,36,1.3,pearl)+shine(81,26,.76),62,50)+'</g>');
    Object.assign(window.collectionFit ||= {},{memes:[-1,-4,32.5]});
    // Профиль VR-визора. Двойной изгиб ремня, мягкая прокладка снизу и боковая пряжка.
    side('games',({silver,black,cyan,glass})=>
        p('M37 50Q36 26 55 25L81 26Q91 32 91 51C91 69 84 76 63 77C45 77 37 67 37 50Z',black,ink,2.7)+
        p('M39 48C39 29 44 24 61 24L81 26Q91 33 88 55C86 70 82 73 66 74C48 76 39 69 39 48Z',silver,ink,2.2)+
        f('M42 43Q44 29 58 28Q48 42 57 70Q42 67 42 43Z','#464387')+
        p('M9 56Q14 36 44 38L45 54Q26 52 13 59Q9 61 9 56Z',black,ink,2.6)+
        l('M14 53Q22 41 42 42','#58eaff',2.5)+
        p('M39 40Q39 35 43 35H49L51 57H44Q39 57 39 53Z',black,ink,1.8)+
        l('M45 42L46 52','#a0faff',2.4)+l('M45 32Q52 25 64 26',pearl,1.9)+
        p('M51 47C51 32 56 26 72 26Q93 24 95 39C98 58 94 71 81 72L70 73C56 73 51 66 51 47Z',glass,ink,2.3)+
        f('M54 52Q52 30 71 30Q86 28 91 36Q72 37 54 52Z','#414486')+
        l('M56 42Q59 31 70 31L80 31M86 32L90 36','#99ffff',2.2)+
        p('M63 45L70 45 74 50 79 43H86L74 60Z',cyan,'#31ecff',1.45)+
        l('M63 66Q72 69 83 65','#fc77f8',2.4)+shine(85,33,.6));
    Object.assign(window.collectionFit ||= {},{games:[-1,-4,32.5]});
    // В профиль видны только ближнее стекло и кожаный наушник с кнопкой.
    side('transport',({leather,gold,cyan,black})=>
        p('M8 84C10 54 25 35 54 29C74 25 86 34 88 50Q91 67 79 66Q60 64 48 73C36 81 37 94 18 92Q8 91 8 84Z',leather,ink,3.4)+
        f('M17 59C26 40 51 28 66 31Q39 34 26 56Z','#ffde99')+
        f('M39 71Q48 61 86 58Q84 63 78 63Q47 65 36 83Z','#723047')+
        l('M65 58Q74 56 82 57','#ed975b',1.8)+
        l('M44 47Q49 36 62 31M33 59Q37 60 39 68','#692b3e',2.4)+
        l('M51 43L53 40M57 37L60 35M38 40Q43 37 47 36','#fff0bc',1.8)+
        p('M12 67Q31 51 64 43L68 55Q36 62 12 78Z',black,ink,2.7)+
        l('M17 69Q33 57 56 51',gold,2.5)+
        p('M11 70Q17 61 28 60C41 58 40 77 31 88C26 96 10 95 8 85Q7 76 11 70Z',leather,ink,2.8)+
        l('M13 78Q17 66 28 65','#ffdb93',2.4)+
        '<path d="M11 81Q12 91 23 90Q30 89 34 77" stroke="#e8a464" fill="none" stroke-width=".85" stroke-dasharray="1.8 2"/>'+
        p('M14 85Q24 93 30 82L36 66Q39 73 32 86Q23 97 14 85Z','#6a2b3c','none')+
        e(23,78,8,black,8,ink,1.7)+e(23,78,5.5,gold,5.5,ink,2.5)+dot(22,76,1.7)+
        '<g transform="translate(-1 4)">'+box(52,39,13,16,3,gold,ink,2.4)+l('M56 43V51',ink,2.6)+
        rot(-18,box(57,28,38,32,13,black)+box(60,29,35,30,12,gold,ink,2.6)+
            box(65,33,26,22,9,cyan,ink,2.2)+
            f('M67 47Q78 57 90 43Q88 53 80 54Q71 55 67 47Z','#2956a8')+
            l('M69 43L77 36M75 46L86 37',pearl,2.8)+
            l('M66 33Q69 30 82 30',pearl,1.7),76,44)+
        dot(59,46,1.5,pearl)+'</g>');
    Object.assign(window.collectionFit ||= {},{transport:[-1.6,-13.3,25.2]});
    side('kino',()=>popcornHat(true));
    Object.assign(window.collectionFit ||= {},{kino:[-2,-14.7,26]});
    // Запас слева для бубенца, с компенсацией 5% ширины в посадке.
    side('humor',colors=>'<g transform="translate(5 0)">'+jester(colors,true)+'</g>');
    Object.assign(window.collectionFit ||= {},{humor:[-2.8,-14.9,27]});
    Object.assign(window.relicLooks ||= {},looks);
})();
