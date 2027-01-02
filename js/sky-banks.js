/* «Над крышами». Ярусы облаков при подъёме, виртуальный кадр 390 × 844. */
(() => {
    const tau = Math.PI * 2;
    const stops = (r, list) => {
        for (const [at, colour] of list) r.addColorStop(at, colour);
        return r;
    };
    function light(g, x, y, rx, ry, colour, power, angle=0) {
        g.save();
        g.translate(x, y); g.rotate(angle); g.scale(rx, ry);
        g.globalAlpha *= power;
        g.fillStyle = stops(g.createRadialGradient(0,0,0,0,0,1),
            [[0,colour],[.42,colour+'94'],[.76,colour+'26'],[1,colour+'00']]);
        g.fillRect(-1,-1,2,2);
        g.restore();
    }
    function disk(g, x, y, r, colour) {
        g.fillStyle=colour; g.beginPath(); g.arc(x,y,r,0,tau); g.fill();
    }
    function moon(g,x,y,phase) {
        light(g,x+15,y,128,128,'#9581fc',.28);
        light(g,x+22,y,67,67,'#ffdea2',.22);
        disk(g,x,y,32,'#43357633');
        g.save(); g.translate(x,y);
        // Берём ту же текущую фазу, которую игрок видел на карте.
        phase??=moonPhase<0?moonPhaseTarget():moonPhase;
        const edge=1-2*phase;
        const crescent = new Path2D();
        crescent.arc(0,0,32,-tau/4,tau/4);
        crescent.ellipse(0,0,Math.max(.01,Math.abs(edge)*32),32,0,tau/4,-tau/4,edge>0);
        crescent.closePath();
        g.shadowColor='#ffe8a3c4'; g.shadowBlur=14;
        g.fillStyle=stops(g.createLinearGradient(0,-32,7,32),
            [[0,'#ffecb3'],[.42,'#fff9d6'],[.73,'#ffe3a0'],[1,'#ffbc91']]);
        g.fill(crescent); g.shadowBlur=0; g.clip(crescent);
        for (const [a,b,r] of [[-15,-10,5.4],[-6,-18,2],[-16,11,3.8],[11,-8,4.2],[15,-14,1.5],[6,9,7.3],[19,20,1.7],[20,12,.9]])
            disk(g,a,b,r,'#c98e6240');
        g.strokeStyle='#fffee2'; g.lineWidth=1.6;
        g.beginPath(); g.arc(0,0,32,-tau/4,phase>.995?3*tau/4:tau/4); g.stroke();
        g.restore();
    }

    // Неизменные координаты, разные фазы свечения, разреженная зона манёвра.
    let seed=127015;
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const stars=[];
    for (let i=0;i<240;i++) {
        const x=rnd()*408-9, y=rnd()*657;
        const quiet=Math.hypot((x-180)/134,(y-376)/173);
        if (Math.hypot(x-296,y-127)<40 || (quiet<1 && rnd()>.32)) continue;
        stars.push([x,y,.29+Math.pow(rnd(),3)*1.01,rnd()*tau,1.2+rnd()*2.2,rnd()]);
    }
    const beacons=[[46,154,5.1],[237,71,3.8],[160,212,3.6],[340,271,5.7],
        [76,321,4.1],[118,86,3.2],[269,454,3.9],[221,527,5.3],[24,248,3.3]];
    // Дополнительные звёзды для широких экранов. Поле не копирует центральное.
    const extra=[];
    const sparkle=new Path2D('M0 -1Q.09 -.08 1 0Q.09 .08 0 1Q-.09 .08 -1 0Q-.09 -.08 0 -1Z');
    function wideStars(g,t,rise,margin){
        if(!margin)return;
        if(!extra.length){
            for(let i=0;i<535;i++){
                const x=i%2?-9-rnd()*830:399+rnd()*830;
                extra.push([x,636*rnd(),.35+1.12*rnd()**3,1+2.6*rnd(),tau*rnd()]);
            }
        }
        const start=g.globalAlpha;
        for(const [x,y,r,f,s] of extra){
            const a=x-t*(.29+r*.31),b=y-(1-rise)*36;
            if(a<-margin-6||a>390+margin+6)continue;
            g.globalAlpha=start*(.41+.25*Math.sin(t*f+s));
            if(r>1.17)light(g,a,b,r*4,r*4,'#cccaff',.78);
            disk(g,a,b,r,'#eff3ff');
        }
        g.globalAlpha=start;
    }
    function starlight(g,t,rise) {
        const start=g.globalAlpha;
        for (const [x,y,r,p,f,h] of stars) {
            const a=x-t*(.31+h*.51), b=y-(1-rise)*(32+13*h);
            g.globalAlpha=start*(.52+.25*Math.sin(t*f+p))*(.48+.43*h);
            if(r>1)light(g,a,b,4*r,4*r,'#adcaff',.66);
            disk(g,a,b,r,h>.82?'#ffeac9':h>.34?'#fffaff':'#b8caff');
        }
        let i=0;
        for (const [x,y,s] of beacons) {
            const k=.74+.24*Math.cos((i++*.78+2.6*t));
            g.save(); g.translate(x-.62*t,y-(1-rise)*36);
            g.globalAlpha=start*k;
            const r=s*(.76+k*.34);
            light(g,0,0,r*2.7,r*2.7,i%3?'#a2bbff':'#ffe4b9',.65);
            g.scale(.74*r,r); g.rotate(.085);
            g.fillStyle=i%3?'#ffffff':'#ffecd3';
            g.fill(sparkle);
            g.restore();
        }
        g.globalAlpha=start;
    }
    // Срезаем у каждой кубической или квадратичной дуги только несколько
    // пикселей у стыка. Сопряжение по касательным сохраняет исходные вершины.
    function roundedCloud(data, radius) {
        const path=new Path2D(), chunks=data.match(/[MCQL][^MCQL]*/g);
        const point=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
        const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
        const split=(points,t)=>{
            const l=[],r=[];
            while(points.length){
                l.push(points[0]);r.unshift(points.at(-1));
                points=points.slice(1).map((b,j)=>point(points[j],b,t));
            }
            return [l,r];
        };
        let start;
        for(let i=0;i<chunks.length;i++){
            const command=chunks[i][0], nums=chunks[i].slice(1).trim().split(/\s+/).map(Number);
            if(command==='M'){start=nums;path.moveTo(...start);continue}
            const p=[start];
            for(let j=0;j<nums.length;j+=2)p.push([nums[j],nums[j+1]]);
            const n=p.length-1;
            const a=i===1?0:Math.min(.26,radius/(n*distance(p[0],p[1])+.01));
            const b=i===chunks.length-1?0:Math.min(.26,radius/(n*distance(p[n],p[n-1])+.01));
            const q=split(split(p,a)[1],1-b/(1-a))[0];
            if(i>1)path.quadraticCurveTo(...start,...q[0]);
            if(n===3)path.bezierCurveTo(...q[1],...q[2],...q[3]);
            if(n===2)path.quadraticCurveTo(...q[1],...q[2]);
            if(n===1)path.lineTo(...q[1]);
            start=p[n];
        }

        return path;
    }

    // Один оборот гряды. Правая дуга приходит к левой с той же касательной.
    // Декоративные складки внутри каждой гряды тоже образуют непрерывную линию.
    const period=840;
    const ridges=[
        {
            top:400,bottom:682,colors:['#f9b9ff','#cd9ef9','#a769da','#7849b1'],
            outline:'M-68 490 C-33 438 -5 463 12 494 C25 480 48 488 53 509 Q68 503 77 521 Q97 513 108 544 C123 533 136 548 135 554 Q157 548 169 566 Q193 558 218 563 Q230 540 248 545 Q249 523 281 529 Q279 512 303 505 C303 477 321 464 345 471 C356 434 403 431 421 450 Q435 439 457 447 C479 449 497 464 498 490 Q524 475 544 508 Q576 492 590 518 Q617 501 642 521 C647 484 689 467 704 497 Q718 486 731 508 C740 498 759 509 772 490',
            lights:[[104,536,77,52,.51],[209,581,140,68,.88],[330,486,115,72,.59],[501,495,98,93,.59],[626,544,110,93,.77],[735,501,62,54,.43]],
        },{
            top:361,bottom:705,colors:['#ffe0f4','#c9afff','#815bd0','#56349c'],
            outline:'M-67 449 C-23 396 25 435 23 466 C44 464 58 492 44 513 Q55 510 68 524 Q91 526 91 565 C117 552 147 573 142 590 Q169 577 185 603 Q204 591 221 605 Q232 570 262 578 C261 552 277 524 307 534 Q302 496 325 489 C316 465 329 432 361 433 C366 399 421 385 451 428 C468 452 461 471 457 485 Q492 480 497 518 C533 495 560 524 560 542 Q589 539 598 561 Q612 538 638 543 C624 497 657 478 674 482 Q681 456 712 478 Q719 459 743 463 C758 468 763 461 773 449',
            inside:'M-67 541 C-50 528 -38 519 -23 522 Q-19 500 5 494 Q25 490 36 513 C51 514 59 527 54 544 C85 534 102 575 83 594 C102 586 155 587 175 626 Q214 590 250 639 Q255 600 286 592 Q281 558 324 544 Q308 500 351 492 C365 468 402 467 415 498 Q443 495 452 530 C469 521 501 518 511 562 Q534 546 554 586 Q569 563 587 582 Q605 555 632 588 C659 531 673 548 684 549 C686 520 727 494 746 548 Q759 550 773 541',
            lights:[[28,481,43,57,.48],[79,547,51,60,.75],[141,595,62,47,.87],[253,590,77,54,.96],[302,547,69,67,.77],[336,464,67,71,.52],[445,466,64,69,.65],[551,569,126,64,.77],[713,494,99,51,.74]],
        },{
            top:459,bottom:791,colors:['#ffc9fc','#ad9afc','#6043ae','#392477'],
            outline:'M-67 575 C-48 551 -29 547 -18 554 C6 506 62 516 77 554 C83 570 79 581 76 586 C106 581 121 601 118 629 C131 622 159 635 158 659 Q179 653 188 673 C198 657 228 650 243 666 Q249 632 286 633 Q285 575 337 566 C328 526 373 500 393 519 Q421 486 457 533 Q475 515 496 535 C530 486 594 530 574 574 Q589 569 603 586 Q612 564 633 561 C641 519 685 522 699 544 Q721 533 745 563 C748 580 761 590 773 575',
            inside:'M-67 650 C-58 620 -32 604 -11 609 C-10 581 35 563 57 590 Q82 590 86 617 Q108 618 116 652 Q145 645 141 694 Q157 681 176 701 Q186 667 214 686 C230 672 253 679 261 694 Q265 666 299 662 C291 633 322 606 342 609 Q352 569 393 571 C394 548 422 545 454 561 Q479 553 490 596 C498 571 527 570 545 586 Q571 590 586 625 Q615 597 633 623 C645 556 720 574 718 604 Q740 594 752 616 C761 628 770 660 773 650',
            lights:[[69,564,86,63,.68,-.35],[100,602,51,42,.66],[144,646,55,49,.86],[197,672,99,58,.69],[279,632,66,69,.81],[338,542,67,73,.56],[459,544,76,65,.53],[539,537,57,99,.48],[635,595,102,97,.68],[739,555,47,45,.46]],
        },{
            top:552,bottom:845,colors:['#bcafff','#7d75e2','#392687','#21134f'],
            outline:'M-67 679 C-22 623 30 613 43 669 Q61 663 69 686 C102 660 149 690 148 721 C167 715 182 729 181 746 Q196 735 208 745 C220 706 260 702 280 717 Q290 690 310 692 C301 651 350 630 374 646 Q380 610 420 608 Q443 602 457 630 C488 611 519 642 519 674 Q538 653 561 666 C576 644 615 653 620 679 Q640 668 657 683 Q696 636 725 671 C738 662 743 670 750 680 Q759 697 773 679',
            inside:'M-67 751 C-42 700 4 677 28 693 Q46 695 46 718 C87 696 119 737 108 751 Q155 744 170 817 Q192 808 219 818 Q226 787 242 794 Q249 749 290 748 Q301 723 336 742 C332 675 394 667 423 700 C441 680 483 688 490 713 Q526 697 534 723 C556 696 596 689 606 727 Q642 699 672 744 C678 719 721 696 743 754 Q764 769 773 751',
            lights:[[33,664,59,51,.6],[134,694,64,76,.56],[181,744,61,51,.49],[277,711,83,73,.58],[350,652,86,61,.38],[453,641,74,63,.53],[562,677,87,68,.61],[665,696,98,70,.47],[744,689,61,49,.5]],
        },{
            top:646,bottom:931,colors:['#ad9af5','#7768bd','#322062','#1a123e'],
            outline:'M-67 747 C-33 702 22 693 45 741 C63 731 87 746 84 771 Q102 755 124 780 C128 770 148 771 159 789 C187 761 222 776 233 792 Q250 773 268 790 C262 759 286 730 318 737 C321 694 367 692 386 714 Q405 681 446 702 C467 712 471 732 468 750 Q502 736 514 767 C544 732 584 742 596 764 Q599 744 623 745 C621 709 673 681 696 721 Q717 713 730 740 Q742 734 749 751 C757 762 766 756 773 747',
            inside:'M-67 813 C-32 754 9 768 21 787 Q34 773 58 804 C79 786 112 826 111 840 C144 815 170 827 184 867 C204 844 226 831 257 854 Q258 790 309 806 C331 725 384 747 393 776 C422 746 452 770 455 779 Q479 761 488 805 C519 781 543 799 555 823 Q570 790 596 821 C612 788 626 780 649 789 Q686 747 718 784 C745 767 757 840 773 813',
            lights:[[21,732,74,49,.57],[80,753,49,60,.27],[182,787,82,56,.51],[286,762,64,71,.55],[378,724,92,81,.63],[495,764,69,46,.45],[585,788,73,71,.49],[686,721,69,63,.49]],
        }
    ];
    // Соседние периоды строятся в одном контуре. Сглаживание и рассеянный
    // свет захватывают обе стороны стыка без отражения гребня на шве.
    function contour(text,round) {
        const shift=(line,dx)=>line.replace(/(-?\d+) (-?\d+)/g,(_,x,y)=>(Number(x)+dx)+' '+y);
        const tail=text.slice(text.indexOf(' C'));
        return roundedCloud(shift(text,-period)+tail+shift(tail,period),round);
    }
    function under(arc,bottom) {
        const p=new Path2D(arc);
        p.lineTo(2*period,bottom+30);p.lineTo(-period-100,bottom+30);
        p.closePath();return p;
    }
    function stroke(g,path,col,w) {
        g.strokeStyle=col;g.lineWidth=w;g.stroke(path);
    }
    const density=1.5;
    // У Блица тот же рельеф. От освещённой дали к зрителю
    // блики остывают, а тени переходят в ночной фиолетовый.
    // Во втором пролёте те же гряды. Вечернее тепло заметнее на вершинах,
    // чем в глубине. Основной переход в красный остаётся на Блиц.
    const duskBanks=[
        ['#ffd0e8','#f4aaca','#ce709f','#934285'],
        ['#ffe2de','#ed9fcd','#ae579c','#753783'],
        ['#ffd3e3','#d98cca','#8845a0','#4c2577'],
        ['#ebace0','#ab6fc2','#602d89','#301b5e'],
        ['#cf9bdf','#925eb2','#48266b','#1c1042']
    ];
    const roseBanks=[
        ['#ffe0cb','#fab49e','#e0707b','#a43a71'],
        ['#ffdeba','#f69797','#c24d7c','#7e2d71'],
        ['#ffcdb7','#eb7e98','#9b397f','#522167'],
        ['#f5a3b0','#c15d94','#6a2874','#341856'],
        ['#e68eb3','#9d4f91','#4b2163','#1c0e41']
    ];
    const blitzBanks=[
        ['#fff0ae','#ffbe72','#f17057','#b5315c'],
        ['#ffda96','#ff8f61','#d5425b','#87225e'],
        ['#ffc68a','#fc7065','#ad2c5e','#571c57'],
        ['#ff997f','#d64b66','#74235f','#38144d'],
        ['#fc8087','#a73f70','#4e1b5b','#1c0c3f']
    ];
    const night=[
        [0,'#100d39'],[.21,'#21165b'],[.42,'#432593'],[.58,'#8244c7'],
        [.73,'#d47bd9'],[.81,'#f3a5cc'],[1,'#6f429e']];
    const dusk=[
        [0,'#120d39'],[.21,'#281559'],[.41,'#552087'],[.57,'#943da5'],
        [.71,'#e472af'],[.81,'#ffb3af'],[1,'#803885']];
    const rose=[
        [0,'#150b39'],
        [0.215,'#301456'],
        [0.385,'#5f1a6b'],
        [0.545,'#a62e76'],
        [0.675,'#f0637a'],
        [0.775,'#ffb387'],
        [1,'#892d6f']
    ];
    const sunset=[
        [0,'#170939'],[.22,'#381352'],[.36,'#68144f'],[.52,'#b81e46'],
        [.64,'#fc5444'],[.74,'#ffb35e'],[1,'#922258']];
    function bank(level,colors) {
        const {outline,inside,top,bottom,lights}=ridges[level];
        const [rim,edge,half,deep]=colors;
        const c=document.createElement('canvas');
        c.width=period*density;c.height=Math.ceil((bottom-top)*density);
        const g=c.getContext('2d',{willReadFrequently:true});
        g.scale(density,density);g.translate(0,-top);
        g.lineJoin=g.lineCap='round';
        const crest=contour(outline,level<2?2.45:1.75),body=under(crest,bottom);
        // Восходящий свет даёт разную ширину блика на верхушках и боках.
        const y=[444,399,508,619,690][level],depth=[250,302,272,237,239][level];
        const gradient=list=>stops(g.createLinearGradient(0,y,0,y+depth),list);
        g.save();
        g.fillStyle=gradient([[0,edge],[.57,rim],[1,edge]]);
        g.shadowColor=edge+'96';g.shadowBlur=12*density;
        g.fill(body);g.shadowBlur=0;g.clip(body);
        const inset=[1.2,.5,-2.5,4,2][level];
        g.save();g.translate(inset*.29,1.6);
        g.fillStyle=gradient([[0,edge],[.67,rim],[1,edge]]);g.fill(body);g.restore();
        g.save();g.translate(inset,5.7);
        g.fillStyle=gradient([[0,edge],[.31,half],[.78,deep],[1,deep]]);
        g.fill(body);g.restore();
        for (const [x,y,w,h,a,turn] of lights){
            for(let off=-period;off<=period;off+=period) {
                if(x+off+w<0||x+off-w>period)continue;
                light(g,x+off,y,w,h,edge,a,turn);
            }
        }
        if(inside){
            const fold=contour(inside,1.85);
            const base=[0,478,556,679,756][level];
            g.fillStyle=stops(g.createLinearGradient(0,base,0,base+190),
                [[0,half+'bb'],[.64,deep+'97'],[1,deep+'00']]);
            g.fill(under(fold,bottom));
            stroke(g,fold,stops(g.createLinearGradient(0,base,0,base+145),
                [[0,edge+'99'],[.72,edge+'54'],[1,edge+'00']]),1.45);
        }
        // Тонкая связующая линия не даёт оборваться блику на крутом скате.
        stroke(g,crest,gradient([[0,rim+'9e'],[.55,rim+'ad'],[1,edge+'33']]),1.55);
        g.fillStyle=stops(g.createLinearGradient(0,bottom-41,0,bottom-1),[[0,deep+'00'],[1,deep]]);
        g.fillRect(0,bottom-42,period,45);
        g.restore();
        return c;
    }
    // Координаты основания, масштаб, ветровой снос, скорость при движении, плотность.
    const veils=[
        [-23,240,.82,.85,3.8,5.1,.10],[429,293,.84,.76,4.6,6.1,.12],
        [ 14,368,1.00,1.04,6.4,8.5,.20],[367,400,.9,.98,7.9,10.6,.24],
        [573,235,.73,.77,4.3,6.6,.13],[681,375,.74,.87,6.5,13.2,.23],
        [517,446,.98,1.14,7.2,14.2,.24],[103,448,.68,.71,7.4,13.8,.14]
    ];
    const banks=[];
    function distantClouds(g,t,travel,k,lift,open,margin,leg) {
        const alpha=g.globalAlpha;
        for(let i=0;i<veils.length;i++){
            const [a,b,xs,ys,wind,speed,opacity]=veils[i];
            const origin=a-wind*(t-3.85)-speed*travel;
            const y=b+Math.sin(.36*t+i)*2.5-lift*42+k*9;
            const first=Math.ceil((-margin-266-origin)/850);
            for(let j=first;origin+850*j<390+margin+266;j++){
                const v=Math.sin(6.76*i+4.41*j), d=Math.cos(5.2*i+1.93*j);
                // Каждая дальняя группа имеет собственные высоту и размер.
                const cx=origin+850*j+(j?69*v:0), cy=y+(j?43*d:0);
                const w=xs*(j?1+.24*d:1),h=ys*(j?.91+.26*v:1);
                if(cx< -margin-130*w||cx>390+margin+130*w)continue;
                const sprite=skyPuff((i+j)&1,(i+2)%3,leg);
                g.globalAlpha=alpha*opacity*1.12*(.65+.35*open)*(j?.87+.19*v:1);
                g.drawImage(sprite,cx-w*121,cy-h*75,242*w,101*h);
            }
        }
        g.globalAlpha=alpha;
    }
    const speed=[17,34,72,120,164],wind=[1.8,3.7,5.8,8.3,11.3];
    const altitude=[54,95,148,210,265], sink=[15,26,21,20,19];
    function cloudBand(g,i,t,travel,lift,k,slip,open,margin,tints,windTravel){
        const {top}=ridges[i];
        const colors=tints?tints[i]:ridges[i].colors;
        if(banks[i]?.colors!==colors)banks[i]={colors,canvas:bank(i,colors)};
        const tex=banks[i].canvas;
        const scroll=((travel+windTravel*i*i/16)*speed[i]+(t-3.7)*wind[i])%period;
        const y=top-altitude[i]*lift+Math.sin(.9*t+2*i)*(i+.5)+sink[i]*k+Math.sin(travel*1.3+i)*k*(i+3);
        const wide=Math.min(1,margin/450);
        const sx=1-(1-open)*(.20+.029*i)+slip*(.055+.059*i)+wide*(.11+.065*i);
        const sy=1+slip*(.024+.008*i);
        g.save();
        g.translate(195,598);g.scale(sx,sy);g.translate(-195,-598);
        // Рисуем только видимые отрезки. Одна заготовка на гряду без повторяющейся маски.
        const height=Math.ceil((ridges[i].bottom-top)*density);
        const half=(195+margin)/sx+2;
        g.fillStyle=colors[3];
        if(y+height/density<849)g.fillRect(195-half,y+(height-3)/density,2*half,880);
        const left=195-half,right=195+half;
        for(let x=Math.floor((left+scroll)/period)*period-scroll;x<right;x+=period){
            g.drawImage(tex,x,y,period+.12,height/density);
        }
        g.restore();
    }
    // Четыре неподвижных заливки под звёздами. В промежуточных кадрах высота
    // света меняется, поэтому там по-прежнему рисуем исходные градиенты.
    let base;
    function skyBase(g,lift,margin,leg,lightColors){
        g.fillStyle=stops(g.createLinearGradient(0,-28*lift,0,794-28*lift),leg===3?sunset:leg===4?rose:leg===2?dusk:night);
        g.fillRect(-margin,0,390+2*margin,844);
        light(g,5-margin*.67,158-24*lift,254+margin*.57,376,lightColors[0],.34,-.53);
        light(g,367+margin*.62,396-56*lift,191+margin*.5,303,lightColors[1],.32,.37);
        light(g,200,600-52*lift,310+margin*.82,149,lightColors[2],.81);
    }
    function paintBase(g,span,margin,leg,lightColors){
        // Размер мира не меняем. Только мягкий фон без деталей хранится
        // в координатах неба. На малом холсте прямые заливки быстрее.
        if(g.canvas.height<=1200 || span>600)return false;
        const m=g.getTransform();
        if(m.b||m.c){
            // При сильном крене сияние выходит за границу неба. Не обрезаем его.
            const inv=m.inverse();
            const x=inv.a*g.canvas.width, y=inv.c*g.canvas.height;
            if(inv.e+Math.min(0,x)+Math.min(0,y)<-margin ||
               inv.e+Math.max(0,x)+Math.max(0,y)>390+margin)return false;
        }
        if(!base || base.span!==span || base.leg!==leg){
            const c=document.createElement('canvas');
            c.width=Math.ceil(span);c.height=844;
            const layer=c.getContext('2d',{alpha:false});
            if(!layer || layer.isContextLost?.())return false;
            c.addEventListener('contextrestored',()=>{if(base?.c===c)base=null});
            layer.scale(c.width/span,1);
            layer.translate(margin,0);
            skyBase(layer,0,margin,leg,lightColors);
            base={c,span,leg,layer};
        }
        if(base.layer.isContextLost?.()){base=null;return false}
        g.drawImage(base.c,-margin,0,span,844);
        return true;
    }
    window.releaseSkyBanks=()=>{banks.length=0;base=null};
    // Небо и маска света используют одну точку. Ожидание тапа не уводит луну.
    // Координаты в виртуальном небе. Ограничиваем диаметр по ширине,
    // чтобы на узких экранах край колец оставался внутри кадра.
    window.skyMoon={
        planet(span,travel){
            const size=Math.min(182.4,width*844/height*.52);
            return {x:Math.min(this.x(span,travel),span/2+width*844/height/2-size*.39),y:this.y(span),size};
        },
        x:(span,travel)=>span*.74-6*(1-Math.exp(-travel/34)),
        y:span=>149+Math.min(19,(span-390)*.22)
    };
    // Порядок в полёте: первый, второй, третий, Блиц. У Блица прежний ID 3.
    const lighting=[
        ['#443ec8','#a54bcb','#ffa6d8','#ffc6eb','#ffa8ee','#ffa6d7','#908ffc'],
        ['#5933b9','#d04eac','#ffb1ba','#ffceca','#ff9fc4','#ff9e99','#b576ca'],
        ['#592ba1','#e85971','#ffc7a1','#ffd7aa','#ff9c8d','#ffa67e','#cd6fa8'],
        ['#582388','#ff6436','#ffdd88','#ffdf8a','#ff9855','#ffad62','#e46885']
    ];
    window.highSide=(g,t,rise,travel=0,slip=0,city=0,leg=1,open=1,span=390,windTravel=0,phase)=>{
        const margin=Math.max(0,(span-390)*.5);
        const lift=1-Math.max(0,Math.min(1,rise));
        const f=Math.max(0,Math.min(1,travel/1.1)),k=f*f*(3-2*f);
        g.save();g.translate(margin,0);
        const lightColors=lighting[leg===3?3:leg===4?2:leg===2?1:0];
        const tints=leg===3?blitzBanks:leg===4?roseBanks:leg===2?duskBanks:null;
        if(!clipSpriteMargins||lift||g.globalAlpha!==1||!paintBase(g,span,margin,leg,lightColors))
            skyBase(g,lift,margin,leg,lightColors);
        starlight(g,t,rise);wideStars(g,t,rise,margin);
        if(!tutorialSession&&city!==1)moon(g,skyMoon.x(span,travel)-margin,skyMoon.y(span)-lift*32,phase);
        distantClouds(g,t,travel,k,lift,open,margin,leg);
        for(let i=0;i<ridges.length;i++){
            cloudBand(g,i,t,travel,lift,k,slip,open,margin,tints,windTravel);
            if(i===0)light(g,188,590-lift*62,240,111,lightColors[3],.48);
            if(i===1)light(g,213,638-lift*105,185,76,lightColors[4],.33);
            if(i===2 && margin>0){
                light(g,258+margin*.74,593-lift*121,155+margin*.21,152,lightColors[5],.23);
                light(g,57-margin*.56,536-lift*122,169+margin*.27,184,lightColors[6],.24);
            }
        }
        g.restore();
    };
})();
