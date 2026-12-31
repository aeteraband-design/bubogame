// Прорыв облачной гряды. Все фазы зависят от координаты подъёма, а не от частоты кадров.
(() => {
    const smooth = (lo, hi, n) => {
        const f = Math.max(0, Math.min(1, (n - lo)/(hi - lo)));
        return f*f*(3 - 2*f);
    };
    const colours = [
        ['#dfc4f4','#a59be8','#7778d2','#5045a5','#3e347d'],
        ['#ffdaaf','#f9b9ce','#a9a4f6','#727ee3','#6453bb'],
        ['#ffe9b6','#ffcebf','#e3c2ee','#abbafe','#8086e8']
    ];
    const dusk = [
        ['#f5c5df','#c38dd0','#975fbb','#6b4094','#48286f'],
        ['#ffdaaf','#ffafbc','#c689ca','#9069bf','#6243a9'],
        ['#ffe9b6','#ffc6ac','#f3acbe','#c187cc','#9a69cf']
    ];
    const rose=[
        ['#fabab2','#ce719b','#97438d','#642d79','#3f1e5f'],
        ['#ffd79f','#ff9b8f','#d36890','#9b4a8e','#622e82'],
        ['#ffedb3','#ffc291','#f9988b','#d56892','#9b4894']
    ];
    const sunset = [
        ['#ffae84','#d95465','#96265e','#5d1a5e','#35144e'],
        ['#ffd38f','#ff8762','#df4755','#a52b5d','#62185a'],
        ['#fff0b0','#ffbe75','#ff8357','#e94957','#9b2659']
    ];
    // Гребни, полутень снизу и освещённые ободки принадлежат одному силуэту.
    const forms = [
        [
            'M-143 16 C-145 -3 -126 -21 -105 -18 C-101 -39 -81 -47 -63 -41 C-50 -81 14 -81 30 -39 C60 -53 91 -37 94 -11 C126 -20 151 7 141 26 C134 41 114 42 100 39 C82 59 49 53 39 48 C18 71 -27 65 -43 50 C-72 60 -100 48 -105 37 Q-139 41 -143 16Z',
            'M-141 16 C-145 -3 -126 -21 -105 -18 C-101 -39 -81 -47 -63 -41 C-50 -81 14 -81 30 -39 C60 -53 91 -37 94 -11 C126 -20 151 7 141 26',
            'M-92 21 C-98 -5 -74 -26 -51 -18 C-40 -46 -3 -40 9 -20 C-14 -34 -35 -26 -48 -11 Q-81 -17 -92 21Z M25 19 Q46 -26 81 -9 Q51 -14 25 19Z',
            'M-163 3 C-147 30 -115 30 -97 14 C-88 38 -34 40 -16 8 C-6 34 31 34 47 17 C57 41 108 34 118 16 Q145 19 155 2 V90 H-163Z'
        ],[
            'M-141 10 C-135 -8 -119 -13 -108 -12 C-106 -42 -67 -54 -48 -35 C-36 -50 -21 -55 -8 -51 C12 -80 64 -69 73 -33 C100 -42 116 -21 116 -5 C150 -2 152 39 120 40 C110 52 82 56 70 48 C47 68 13 63 0 49 C-22 60 -46 53 -58 43 C-89 59 -113 44 -115 34 Q-149 37 -141 10Z',
            'M-141 10 C-135 -8 -119 -13 -108 -12 C-106 -42 -67 -54 -48 -35 C-36 -50 -21 -55 -8 -51 C12 -80 64 -69 73 -33 C100 -42 116 -21 116 -5 C150 -2 152 39 120 40',
            'M-99 4 Q-79 -28 -52 -12 Q-80 -20 -99 4Z M-34 25 C-31 -5 -13 -17 10 -16 C17 -44 58 -48 72 -15 C53 -36 24 -34 13 -9 Q-21 -12 -34 25Z',
            'M-157 8 Q-136 27 -112 16 C-104 44 -42 31 -41 7 C-32 31 4 25 18 12 C32 38 79 42 90 14 Q124 27 162 1 V94 H-157Z'
        ]
    ];
    const sprites = [];
    function sprite(shape, light, leg=1) {
        const idx = shape*3+light;
        const tint = (leg===3 ? sunset : leg===4 ? rose : leg===2 ? dusk : colours)[light];
        if (sprites[idx]?.tint===tint) return sprites[idx].image;
        const image = document.createElement('canvas');
        image.width = 640; image.height = 336;
        const c = image.getContext('2d',{willReadFrequently:true});
        c.setTransform(2,0,0,2,320,168);
        const [body, crest, folds, shade] = forms[shape].map(p=>new Path2D(p));
        const [sun, edge, lit, mid, deep] = tint;
        const grad = c.createLinearGradient(-6,-65,8,66);
        grad.addColorStop(0,edge); grad.addColorStop(.24,lit);
        grad.addColorStop(.68,mid); grad.addColorStop(1,deep);
        c.shadowBlur=14; c.shadowColor=deep+'58';
        c.fillStyle=grad; c.fill(body); c.shadowBlur=0; c.clip(body);
        const bounce = c.createRadialGradient(31,-26,4,30,-25,108);
        bounce.addColorStop(0,edge+'77'); bounce.addColorStop(1,edge+'00');
        c.fillStyle=bounce; c.fill(body);
        c.fillStyle=deep+'5c'; c.fill(shade);
        c.lineCap='round';
        c.strokeStyle=edge+'63'; c.lineWidth=19; c.stroke(crest);
        c.strokeStyle=sun+'a0'; c.lineWidth=7; c.stroke(crest);
        c.strokeStyle=sun; c.lineWidth=2; c.stroke(crest);
        c.fillStyle=sun+'77'; c.fill(folds);
        sprites[idx]={image,tint};
        return image;
    }

    // На дальнем плане продолжаются те же облака, сквозь которые прошла сова.
    window.skyPuff=sprite;
    window.releaseSkyPuffs=()=>{sprites.length=0};
    // За совой лежит одна сплошная масса даже в просветах между клубами.
    const bank = new Path2D(
        'M-110 -495 Q-19 -595 63 -512 Q117 -576 181 -526 Q224 -539 252 -505 Q328 -594 382 -513 Q443 -552 490 -487 L490 474 Q441 550 358 512 Q311 582 237 524 Q199 567 156 529 Q77 566 48 489 Q-29 532 -110 471Z'
    );
    // x, y, ширина и высота в долях спрайта, ракурс, освещение, оптическая плотность.
    const banks = [
        [ 63, 485, 1.18, 1.20,0,0,1], [298, 487,-1.23,1.58,1,0,1],
        [146, 373,-1.29,1.59,1,0,.67], [388, 324,1.14,1.5,0,0,.75],
        [-13, 184, 1.40, 1.69,1,0,.9], [295, 141,-1.48,1.65,0,0,.78],
        [163,  14,-1.64, 2.15,1,1,.42],
        [ -8,-117, 1.51, 1.93,0,1,.67], [295,-175,-1.50,2.1,1,1,.54],
        [177,-303,-1.29, 1.54,0,1,.72], [403,-351,1.17,1.35,1,1,.87],
        [  7,-463, 1.16, 1.24,1,1,1], [177,-497, .87, .87,0,2,1],
        [364,-501,-1.26, 1.55,0,2,1]
    ];
    // Порядок в полёте: первый, второй, третий, Блиц. У Блица прежний ID 3.
    const lighting=[
        ['#ffd3c2','#c7beff','#968ee7','#7264bf','#51448f'],
        ['#ffd1ad','#ebb0dc','#a474c0','#8257ae','#542f80'],
        ['#ffcf99','#f59aa1','#b6588d','#853e87','#55246a'],
        ['#ffcd85','#ff8366','#c73c59','#88255f','#551853']
    ];
    window.cloudBurst = (g,t,x,y,rise,front,leg=1,ascending=false) => {
        if (rise<=.14 || rise>=1) return;
        const p=rise, z=p-.5;
        const cy=422+3880*z;
        const a=g.globalAlpha;
        function puff(cx,cy,sx,sy,shape,light,alpha,turn=0) {
            if(alpha<.005 || cy+110*sy<0 || cy-110*sy>844 ||
               cx+170*Math.abs(sx)<0 || cx-170*Math.abs(sx)>390) return;
            g.save();
            g.translate(cx,cy); g.rotate(turn); g.scale(sx,sy);
            g.globalAlpha=a*alpha;
            g.drawImage(sprite(shape,light,leg),-160,-84,320,168);
            g.restore();
        }
        g.save();
        if (!front) {
            if(cy<1510) {
                g.save(); g.translate(0,cy);
                const depth = g.createLinearGradient(0,-557,0,562);
                const lightColors=lighting[leg===3?3:leg===4?2:leg===2?1:0];
                depth.addColorStop(0,lightColors[0]);
                depth.addColorStop(.16,lightColors[1]);
                depth.addColorStop(.5,lightColors[2]);
                depth.addColorStop(.86,lightColors[3]);
                depth.addColorStop(1,lightColors[4]);
                g.fillStyle=depth; g.fill(bank); g.restore();
                banks.forEach(([cx,dy,sx,sy,shape,light,alpha],i)=>{
                    const drift=Math.sin(t*1.6+i*2.7);
                    puff(cx-41*z+8*drift,cy+dy+5*drift,sx,sy,shape,light,alpha,.05*drift);
                });
            }
            // Оторвавшиеся от гребня клочки тянутся за крыльями при выходе.
            for(let i=0;i<13;i++) {
                const f=(p-.50-.012*i)/(.24+.025*(i%4));
                if(f<=0||f>=1)continue;
                const d=i%2?-1:1, u=1-(1-f)**2;
                const k=(.045+.023*(i%4))*(.77+.53*f);
                const ox=d*(13+(38+21*(i%5))*u)-42*f;
                const oy=22+f*(116+18*(i%4))+310*f*f;
                puff(x+ox,y+oy,d*k,k*(1+1.5*f),i%2,2,Math.sin(Math.PI*f)*.91,d*(.34-f*.85));
            }
        } else {
            // До пробоя гребни закрывают центр, затем расходятся по дугам к краям.
            // При подъёме сова проходит сквозь гребень до расхождения облаков.
            const turn=ascending?smooth(.482,.683,p):smooth(.476,.626,p);
            const shell=y+z*(ascending?1160+14800*z*z:4240);
            for(const d of [-1,1]){
                const side=d===1;
                puff(x+d*203,shell+248+(side?2:-53),d*1.29,1.43,+side,0,.86,-d*.22);
                puff(x+d*(98+turn*163),shell+(side?31:4)-turn*183,d*1.35,1.63,+!side,1,.99,-d*(.11+.22*turn));
                puff(x+d*(73+turn*147),shell-(side?149:117)-turn*194,d*1.15,1.24,+side,2,.97,d*(.16-.46*turn));
            }
            // Пара более лёгких вихрей поднимается выше основного фронта.
            for(let i=0;i<6;i++) {
                const f=(p-.476-i*.008)/(.29+i*.016);
                if(f<=0||f>=1)continue;
                const d=i%2?-1:1, lift=Math.sin(f*Math.PI);
                const cx=x+d*(9+14*i+(147+i*10)*Math.sin(f*1.93));
                const yy=y-6+(i%3)*20 -lift*(158+i*18) +470*f*f;
                const k=(.20+i*.032)*(1+.25*lift);
                puff(cx,yy,k*d,k*1.1,i%2,2,lift*.94,-d*(.88-1.42*f));
            }
        }
        g.restore();
    };
})();
