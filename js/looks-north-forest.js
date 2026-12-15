// Награды за темы. Фронтальный вид для витрины, у очков отдельная оправа в профиль.
(() => {
    const ink='#1c0c39', cream='#fff8c4';
    const p=(d,c,s=ink,w=3.1)=>`<path d="${d}" fill="${c}" stroke="${s}" stroke-width="${w}"/>`;
    const f=(d,c)=>p(d,c,'none');
    const l=(d,c='#fff',w=1.8)=>p(d,'none',c,w);
    const o=(x,y,r,c,h=r,s=ink,w=2.8)=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${h}" fill="${c}" stroke="${s}" stroke-width="${w}"/>`;
    const b=(d,c,w)=>l(d,ink,w+3.4)+l(d,c,w);
    const star=(x,y,r,c='#fff')=>`<path transform="translate(${x} ${y}) scale(${r/10})" d="M0 -10L2 -2 9 0 2 2 0 10 -2 2 -9 0 -2 -2Z" fill="${c}"/>`;
    const each=(a,fn)=>a.map(fn).join('');
    const colors={
        gold:['#fffbb0','#ffc331','#cc551c'], brass:['#b5572a','#ffda7a','#f4872e'],
        pearl:['#fff','#e6fbff','#778bd6'], ocean:['#4dcfff','#355bce','#271656'],
        navy:['#7984d9','#363978','#161234'], plasma:['#ccffff','#38f4fc','#007cde'],
        teal:['#58ffe1','#018d92','#003055'], leafy:['#bcff8a','#35f1b6','#048679'],
        scarlet:['#ffbe88','#ff4566','#a20f4e'], cherry:['#ff759b','#c92660','#530e50'],
        violet:['#e59bff','#8d59f7','#381999'], lemon:['#fffcd6','#fff941','#ff9c14'],
        glass:['#8de6ff56','#c2efff06','#4698ff59'], aqua:['#91fff568','#09ffd309','#0084d95e']
    };
    function paint(id,html) {
        const use=new Set();
        const art=html.replace(/"(\w+)"/g,(src,k)=>{
            if (!Object.hasOwn(colors,k))return src;
            use.add(k);
            return '"url(#lookNF'+id+k+')"';
        });
        const defs=each([...use],k=>{
            const [hi,mid,lo]=colors[k];
            return `<linearGradient id="lookNF${id+k}" x1="30%" y1="0%" x2="53%" y2="100%"><stop stop-color="${hi}"/><stop offset=".48" stop-color="${mid}"/><stop offset="1" stop-color="${lo}"/></linearGradient>`;
        });
        return `<defs>${defs}</defs><g stroke-linecap="round" stroke-linejoin="round">${art}</g>`;
    }

    // Мягкая тулья набок, короткий хвостик из фетра, кисть за кромкой.
    function frenchBeret(id,side) {
        return paint(id,
            p('M10 73Q48 53 82 56L84 70Q48 67 15 83Q11 84 10 73Z','navy')+
            '<g transform="translate(-1 12) scale(1 .79)">'+
            p('M34 34Q33 28 27 24Q24 19 31 18Q38 19 41 31Z','cherry',ink,2.7)+
            l('M30 21L34 24','#ff9e95',1.8)+
            p('M12 85C0 77 0 63 9 50Q18 38 37 29C52 24 81 33 91 45C100 58 87 65 77 64Q44 64 23 83Q16 89 12 85Z','scarlet')+
            f('M6 66Q16 38 41 32Q28 39 29 44Q31 38 53 31Q43 38 41 43Q19 45 6 66Z','#ffb390')+
            f('M8 78Q11 63 23 56L17 68Q30 56 48 53L40 58C49 56 72 58 92 47Q99 63 72 62Q41 60 22 82Q15 88 8 78Z','cherry')+
            f('M18 80Q32 61 54 62Q37 66 22 80Z','#6e1547')+
            l('M14 54Q19 46 27 43M47 31L57 32','#ffe6c5',2.1)+
            l('M8 69Q11 63 15 60M88 51Q84 57 70 57','#bc174a',1.8)+
            l('M13 77Q17 65 30 61M23 77L32 71','#fe6a83',1.7)+
            '</g><g transform="rotate('+(side?1:-4)+' 52 57) translate(42 62) scale(.76) translate(-42 -62)">'+
            p('M25 69Q20 76 29 75L79 42 71 32Z','gold',ink,2.4)+
            f('M25 72L70 38 73 42 30 74Z','#de651d')+
            l('M26 70L66 41',cream,2.1)+
            p('M59 40L71 28 84 41 68 51Z','pearl',ink,2.4)+
            f('M68 45L80 36 83 40 69 49Z','#687ac0')+
            l('M63 40L70 47M67 36L74 43','#485599',1.8)+l('M70 34L75 39','#fff',1.7)+
            p('M70 29C67 13 88 20 88 4C100 16 99 35 82 40Z','violet',ink,2.7)+
            f('M72 29C71 17 89 18 89 9Q99 26 89 28Q79 23 79 32Z','plasma')+
            l('M76 24Q78 20 86 18','#deffff',2.3)+l('M85 35Q91 32 92 28','#b998ff',1.7)+
            p('M33 59L42 71 53 64 44 52Z','cherry',ink,2.4)+
            l('M36 59L43 55','#ff8a86',1.8)+o(43,62,2.6,'gold',2.6,ink,.9)+'</g>'+l('M18 80Q41 67 78 66','#ffbc58',1.8)
        );
    }

    // Завитые перья расходятся от затылка. Светлая сердцевина подхватывает разряд.
    const electric=paint('zap',
        p('M17 90Q15 79 5 78Q12 71 22 73Q20 64 4 57Q14 53 24 55Q13 42 17 25Q29 41 41 39Q27 23 43 7Q41 21 65 29Q88 34 85 56Q91 47 97 49Q88 56 85 73Q46 69 17 90Z','ocean')+
        f('M20 85Q25 80 20 76L31 79Q27 64 13 59Q29 59 38 67Q22 48 21 36Q35 48 50 46Q32 26 41 15Q42 29 66 34Q82 38 81 58Q80 66 84 70Q42 69 20 85Z','plasma')+
        f('M36 72Q34 61 24 55Q42 58 47 65Q39 50 28 44Q41 49 58 49Q44 35 45 26Q52 36 66 39Q81 44 77 63L72 56Q74 66 79 69Q55 64 36 72Z','#daffff')+
        f('M25 82Q33 74 28 70Q41 75 54 68Q60 65 61 60Q60 71 75 70Q49 70 25 82Z','#1146a3')+
        l('M37 67Q27 57 23 47M54 46Q41 37 40 27M79 50Q74 38 59 34','#fff',1.8)+
        '<g transform="translate(-3 -2) rotate(-2 57 56)">'+p('M49 73L55 58 44 58 61 39 73 38 59 51 71 51Z','lemon',ink,2.1)+
        l('M51 55L63 41H68',cream,2.1)+'</g>'+
        l('M21 27L10 19 18 17 12 10M77 23L88 26 84 32 94 33','#7ffeff',2.4)+
        star(13,42,5,cream)+star(62,17,7)+star(34,59,4)
    );

    // Круглая оправа с пружинящей переносицей, заушников нет.
    const pince=paint('lit',
        b('M43 42C42 24 58 24 57 42','#ffd363',2.4)+
        each([25,75],x=>o(x,50,20,'glass',20,ink,4.7)+o(x,50,20,'none',20,'#ef9c2c',2.9)+
            l('M'+(x-18)+' 42q6 -13 21 -12M'+(x-14)+' 64q14 11 28 0','#fff3ab',1.8)+
            l('M'+(x-14)+' 47q2 -9 11 -11','#fff',2.6)+l('M'+(x+6)+' 62l5 -5','#acefff',1.8))+
        p('M44 31L50 24 56 31 50 38Z','gold',ink,1.8)+p('M47 31L50 27 53 31 50 35Z','leafy',ink,1)+
        b('M8 62Q3 76 16 81','#eb9324',1.3)+
        each([[8,67],[9,74],[14,79]],([x,y])=>o(x,y,2,'gold',2,ink,.9))+
        p('M17 76L24 83 21 94 12 86Z','leafy',ink,1.8)+l('M17 80L16 84',cream)+star(13,36,6)
    );
    const pinceSide=paint('litSide',
        // Цепочка провисает между застёжкой на перьях и верхней петлёй линзы.
        l('M18 40Q23 56 42 39',ink,4)+l('M18 40Q23 56 42 39','#e08427',2.3)+
        each([[21,44],[26,47],[31,46],[36,43]],([x,y])=>o(x,y,1.9,'gold',1.6,ink,.7)+o(x-.4,y-.6,.55,cream,.55,'none'))+
        p('M17 33L24 40 18 47 11 41Z','gold',ink,1.7)+p('M17 36L21 40 18 44 14 41Z','leafy',ink,1.1)+l('M16 40L17 39',cream,1.3)+
        o(68,50,27,'glass',27,ink,5.6)+o(68,50,27,'none',27,'#eb9024',3.6)+
        l('M42 43Q47 24 66 23M48 68Q66 85 85 70M73 24Q86 26 92 38','#fff4a8',2.4)+
        p('M40 34L45 37 44 45 39 48 36 42Z','gold',ink,1.4)+
        l('M50 41Q54 33 63 32M79 67Q84 64 86 59','#fff',2.6)+star(51,29,5)
    );

    const goggles=paint('lab',
        b('M45 45Q50 39 56 45','#5effcd',5)+
        each([6,55],x=>'<g transform="translate('+x+' 0)">'+
            p('M7 30H33Q39 30 39 36V64Q39 70 33 70H7Q1 70 1 64V36Q1 30 7 30Z','aqua',ink,6)+
            l('M7 30H33Q39 30 39 36V64Q39 70 33 70H7Q1 70 1 64V36Q1 30 7 30Z','#00cbb0',3.6)+
            l('M2 36Q2 31 7 31H32M12 69H32Q37 69 38 65','#98ffe5',2.2)+
            l('M16 37L9 51M23 37L18 47M33 53L28 63','#cbfffc',2.9)+'</g>')+
        p('M4 39H10V57H4ZM90 39H96V57H90Z','navy',ink,1.9)+l('M7 44V52M93 44V52',cream,2.4)+star(79,30,6)
    );
    const gogglesSide=paint('labSide',
        p('M7 38Q22 32 40 35L40 53Q22 50 1.4 57Q2 49 7 38Z','navy',ink,2.4)+
        l('M8 44Q19 40 36 41M6 50Q19 46 36 47','#58ebba',2.4)+
        p('M52 24H88Q96 24 96 32V68Q96 76 88 76H52Q44 76 44 68V32Q44 24 52 24Z','aqua',ink,7.5)+
        l('M52 24H88Q96 24 96 32V68Q96 76 88 76H52Q44 76 44 68V32Q44 24 52 24Z','#04ac9e',4.7)+
        l('M45 32Q45 24 52 24H88Q96 24 96 32M54 76H87Q96 76 96 66','#77ffbf',2.5)+
        l('M48 34Q48 28 54 28H82M62 72H86Q92 72 92 66','#215674',1.8)+
        p('M31 33L42 31 48 39 47 57 42 61 30 58 26 53V39Z','navy',ink,2.4)+
        p('M32 35H39L42 40V52L39 55H32L30 52V40Z','leafy',ink,1.6)+
        l('M33 41H39M33 46H39M33 51H39',ink,2.5)+
        l('M60 33L51 48M67 33L62 41M89 56L82 68','#f5ffff',3.2)+
        p('M62 21H80V28H62Z','navy',ink,2)+l('M66 24H76',cream,2)+star(51,25,5)
    );

    Object.assign(window.collectionFit ||= {},{
        chem:[-1,-4,31],lit:[-.4,-4,31],
        phys:[-1.7,-14.8,21.5],art:[-1.9,-15,24.5]
    });
    Object.assign(window.relicLooks ||= {},{
        phys:['Электрическая причёска','hat',electric],
        chem:['Лабораторные очки','glasses',goggles,gogglesSide],
        lit:['Пенсне','glasses',pince,pinceSide],
        art:['Берет с кисточкой','hat',frenchBeret('art',false),frenchBeret('artSide',true)]
    });
})();
