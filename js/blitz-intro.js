// Заставка над замершим кадром. Момент показа и отсчёт вопроса задаёт FlightQuiz.
const BlitzIntro=(()=>{
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    const duration=()=>motion.matches?400:1440;
    const word='БЛИЦ';
    const lettering='style="font:900 90px/1 Onest,sans-serif;letter-spacing:.015em"';
    const glyphs=[...word].map((c,i)=>`<text id="biGlyph${i}" ${lettering} y="270">${c}</text>`).join('');
    const face=id=>`
                    <use href="#${id}" stroke="#741135" stroke-width="13" transform="translate(0 6)"/>
                    <use href="#${id}" stroke="#e9273c" stroke-width="10" transform="translate(0 4)"/>
                    <use href="#${id}" stroke="#ff6543" stroke-width="9"/>
                    <use href="#${id}" stroke="#ffedb9" stroke-width="1.8" fill="url(#biFace)"/>`;
    const parts=[...word].map((_,i)=>`<g class="bi-letter bi-letter-${i}">${face('biGlyph'+i)}</g>`).join('');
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
        let stars='',rays='';
        for(let i=0;i<114;i++){
            const x=(i*89+11)%127,y=(i*43+i*i+9)%113;
            if(i%6===0)stars+='<circle cx="'+x+'" cy="'+y+'" r="1.25" fill="url(#biGlow)"/>';
            stars+='<circle cx="'+x+'" cy="'+y+'" r="'+(i%6 ? .14 : .23)+'" opacity="'+(.25+i%5*.11)+'"/>';
        }
        for(let i=0;i<30;i++){
            const n=i*12+Math.sin(i*7)*4, x=103+i*17%53;
            rays+='<path transform="rotate('+n+' 195 195)" opacity="'+(.24+(i%6)*.086)+'" d="M'+(195+x)+' 195l'+(25+i*37%75)+' -1.6v3.2Z"/>';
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
                    <linearGradient id="biGold" x2=".28" y2="1">
                        <stop stop-color="#ffffca"/><stop offset=".48" stop-color="#ffda40"/><stop offset="1" stop-color="#ff8426"/>
                    </linearGradient>
                    <linearGradient id="biSweep">
                        <stop stop-color="#fff" stop-opacity="0"/><stop offset=".6" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
                    </linearGradient>
                    <path id="biGem" fill="#fff5c3" d="M0 -12Q1 -1 9 0Q1 1 0 12Q-1 1 -9 0Q-1 -1 0 -12Z"/>
                    <path id="biZap" d="M198 94H224L202 129H228L174 187L188 145H164Z"/>
                    <text ${lettering} id="biWord" x="193" dx="0 3.5" y="270" text-anchor="middle">${word}</text>
                    ${motion.matches?'':glyphs}
                    <clipPath id="biCut"><use href="#biWord"/></clipPath>
                </defs>
                <g class="bi-rays" fill="#ffd7a1">${rays}</g>
                <g class="bi-bolt" stroke-linejoin="round">
                    <g transform="translate(-1 -8)">
                    <use href="#biZap" stroke="#951340" stroke-width="10" transform="translate(0 4)"/>
                    <use href="#biZap" stroke="#ff7c2d" stroke-width="8" transform="translate(0 2)"/>
                    <use href="#biZap" stroke="#fff9cd" stroke-width="5" fill="url(#biGold)"/>
                    <path fill="#fff8b6" d="M198 94H224L196 105L164 145Z"/>
                    <path fill="#ff951a" d="M196 105L224 94L202 129L193 134Z"/>
                    <path fill="#fff4b7" d="M193 134L202 129H228L190 140Z"/>
                    <path fill="#ff981a" d="M190 140L228 129L174 187Z"/>
                    </g>
                </g>
                <g class="bi-word" stroke-linejoin="round">
                    ${motion.matches?'':'<g class="bi-parts">'+parts+'</g>'}
                    <g class="bi-whole">${face('biWord')}</g>
                    <g clip-path="url(#biCut)" class="bi-foil">
                        <path class="bi-sweep" d="M-49 289L-7 182H63L21 289Z" fill="url(#biSweep)"/>
                    </g>
                </g>
                <g class="bi-sparks">
                    <use href="#biGem" x="118" y="121"/><use href="#biGem" x="288" y="135"/>
                    <use href="#biGem" transform="translate(342,181) scale(.65)"/>
                    <use href="#biGem" transform="translate(262,106) scale(.49)"/>
                    <use href="#biGem" transform="translate(66,180) scale(.75)"/>
                    <use href="#biGem" transform="translate(125,309) scale(.83)"/>
                    <use href="#biGem" transform="translate(239,305) scale(.61)"/>
                </g>
            </svg></div>`;
        container.appendChild(layer);
        if(!motion.matches){
            // Точки посадки берём с цельной надписи с её кернингом и сдвигом второй буквы.
            const title=layer.querySelector('#biWord');
            const letters=layer.querySelectorAll('.bi-letter');
            if(title.getNumberOfChars()===letters.length){
                const x=Array.from(letters,(_,i)=>title.getStartPositionOfChar(i).x);
                x.forEach((v,i)=>layer.querySelector('#biGlyph'+i).setAttribute('x',v));
            }else layer.classList.add('still');
        }
        return ms;
    }
    return {show,hide,get duration(){return duration()}};
})();
