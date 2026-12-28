// Заставка над замершим кадром. Момент показа и отсчёт вопроса задаёт FlightQuiz.
const BlitzIntro=(()=>{
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    const duration=()=>motion.matches?400:1440;
    // Четыре самостоятельных контура. Один и тот же рисунок остаётся
    // на экране после посадки, поэтому при блике нет смены метрик текста.
    const letters=[
        'M4 0H63Q67 0 67 4V15Q67 19 63 19H22V30H40C60 30 71 39 71 57S60 85 40 85H4Q0 85 0 81V4Q0 0 4 0ZM22 48V66H38C52 66 52 48 38 48Z',
        'M20 0H73Q77 0 77 4V81Q77 85 73 85H58Q54 85 54 81V20H37L35 53Q33 85 6 85H3Q0 85 0 81V68Q0 65 4 64Q12 63 13 48L16 4Q16 0 20 0Z',
        'M4 0H18Q22 0 22 4V46L50 3Q52 0 56 0H71Q75 0 75 4V81Q75 85 71 85H57Q53 85 53 81V39L25 82Q23 85 19 85H4Q0 85 0 81V4Q0 0 4 0Z',
        'M4 0H19Q23 0 23 4V65H49V4Q49 0 53 0H68Q72 0 72 4V65H78Q82 65 82 69V95Q82 99 78 99H65Q61 99 61 95V85H4Q0 85 0 81V4Q0 0 4 0Z'
    ];
    const glyphs=letters.map((d,i)=>`<path id="biGlyph${i}" fill-rule="evenodd" d="${d}"/>`).join('');
    const parts=[31,108,193,277].map((x,i)=>`
        <g transform="translate(${x} 150)">
            <g class="bi-letter" style="--delay:${35+i*118}ms" stroke-linejoin="round">
                <use href="#biGlyph${i}" fill="#761538" stroke="#53113b" stroke-width="10" y="7"/>
                <use href="#biGlyph${i}" fill="#ed3930" stroke="#eb392f" stroke-width="7" y="4"/>
                <use href="#biGlyph${i}" fill="url(#biFace)" stroke="#ff903f" stroke-width="5" paint-order="stroke"/>
                <use href="#biGlyph${i}" fill="none" stroke="#fff4bd" stroke-width="1.5"/>
                <g clip-path="url(#biCut${i})"><path class="bi-sweep" d="M-45 100L-12 -5H24L-9 100Z" fill="url(#biSweep)"/></g>
            </g>
        </g>`).join('');
    let layer;
    function hide(){layer?.remove();layer=null}
    function show(aerial=false){
        hide();
        const ms=duration();
        layer=document.createElement('div');
        layer.id='blitzIntro';
        if(aerial)layer.classList.add('aerial');
        layer.setAttribute('role','status');
        layer.setAttribute('aria-label','Блиц');
        layer.style.setProperty('--bi-ms',ms+'ms');
        if(motion.matches)layer.classList.add('still');
        // Звёзды вдали и разлетающиеся к краям искры имеют отдельные траектории.
        let stars='';
        for(let i=0;i<114;i++){
            const x=(i*89+11)%127,y=(i*43+i*i+9)%113;
            if(i%6===0)stars+='<circle cx="'+x+'" cy="'+y+'" r="1.25" fill="url(#biGlow)"/>';
            stars+='<circle cx="'+x+'" cy="'+y+'" r="'+(i%6 ? .14 : .23)+'" opacity="'+(.25+i%5*.11)+'"/>';
        }
        layer.innerHTML=`<div class="bi-frame">
            <svg class="bi-sky" aria-hidden="true" viewBox="0 0 128 114" preserveAspectRatio="xMidYMin slice" fill="#fff2dc">
                <defs><radialGradient id="biGlow"><stop stop-color="#fffdd5" stop-opacity=".46"/><stop offset="1" stop-color="#ffd4ac" stop-opacity="0"/></radialGradient></defs>
                ${stars}</svg>
            <svg class="bi-clouds" aria-hidden="true" viewBox="0 0 780 382" preserveAspectRatio="none">
                <defs>
                    <linearGradient id="biFar" x2="0" y2="1">
                        <stop stop-color="#ffc788"/><stop offset=".38" stop-color="#d54966"/><stop offset="1" stop-color="#682266"/>
                    </linearGradient>
                    <linearGradient id="biNear" x2="0" y2="1">
                        <stop stop-color="#ff8876"/><stop offset=".48" stop-color="#841f63"/><stop offset="1" stop-color="#34134d"/>
                    </linearGradient>
                    <linearGradient id="biLow" x2="0" y2="1">
                        <stop stop-color="#a73365"/><stop offset=".59" stop-color="#4d185e"/><stop offset="1" stop-color="#1c0c3f"/>
                    </linearGradient>
                </defs>
                <g stroke-linejoin="round" stroke-width="1.7">
                    <path fill="url(#biFar)" stroke="#ffddad" d="M-10 67Q34 25 80 53C91 16 145 6 169 53Q200 34 218 66C245 52 274 65 274 95Q294 89 302 110C323 105 341 122 343 135Q365 124 389 145Q413 128 443 131Q451 110 476 113Q476 89 506 88Q514 65 539 68C550 24 598 23 618 36Q650 13 669 44C694 33 745 19 793 44V410H-10Z"/>
                    <path fill="url(#biNear)" stroke="#ffb99f" d="M-12 118Q12 91 45 100C47 60 102 53 130 82Q149 65 177 89C201 78 230 96 235 123Q264 116 278 148Q297 131 315 156Q342 150 359 182Q385 166 410 190Q433 156 457 165Q462 136 497 148C500 120 534 118 547 125Q554 99 581 107C595 80 624 79 651 93Q688 54 721 71Q763 57 791 82V419H-12Z"/>
                    <path fill="url(#biLow)" stroke="#eb6484" d="M-15 196Q39 141 88 159Q122 135 170 171Q192 147 222 164Q245 138 273 177Q317 169 330 216Q363 203 374 230Q416 205 443 249Q452 214 490 218Q492 185 523 190C529 146 566 142 590 156Q620 126 643 149Q676 120 713 160Q751 129 796 147V440H-15Z"/>
                </g>
            </svg>
            <svg class="bi-art" aria-hidden="true" viewBox="0 0 390 390">
                <defs>
                    <linearGradient id="biFace" x2="0" y2="1">
                        <stop stop-color="#fff"/><stop offset=".49" stop-color="#fff6d8"/><stop offset="1" stop-color="#ffb952"/>
                    </linearGradient>
                    <linearGradient id="biSweep">
                        <stop stop-color="#fff" stop-opacity="0"/><stop offset=".6" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
                    </linearGradient>
                    <path id="biGem" fill="#fff5c3" d="M0 -12Q1 -1 9 0Q1 1 0 12Q-1 1 -9 0Q-1 -1 0 -12Z"/>
                    ${glyphs}
                    ${letters.map((_,i)=>`<clipPath id="biCut${i}"><use href="#biGlyph${i}"/></clipPath>`).join('')}
                </defs>
                <g class="bi-word">
                    <g transform="translate(195 195) rotate(-4) skewX(-9) translate(-195 -195)">${parts}</g>
                </g>
                <g class="bi-sparks">
                    <use href="#biGem" x="68" y="126"/>
                    <use href="#biGem" transform="translate(312 267) scale(.8)"/>
                    <use href="#biGem" transform="translate(28 284) scale(.55)"/>
                </g>
            </svg></div>`;
        container.appendChild(layer);
        return ms;
    }
    return {show,hide,get duration(){return duration()}};
})();
