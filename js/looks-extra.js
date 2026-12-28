// Оба приза имеют отдельные изображения для плитки и для совы в профиль.
(() => {
    const fit=(svg,size,x,y)=>`<g transform="translate(50 50) scale(${100/size}) translate(${-x} ${-y})">${svg}</g>`;
    // Дужка идёт вверх от чашки, как у наушников «Музыки».
    const emerald=`
        <defs>
        <linearGradient id="g" x2="0.16" y2="1">
        <stop offset="0" stop-color="#fffcd0"/>
        <stop offset="0.25" stop-color="#ffda4a"/>
        <stop offset="0.5" stop-color="#ff9815"/>
        <stop offset="0.75" stop-color="#cf5620"/>
        <stop offset="1" stop-color="#ffbb1b"/>
        </linearGradient>
        <linearGradient id="e" x2="0.18" y2="1">
        <stop offset="0" stop-color="#caffee"/>
        <stop offset="0.25" stop-color="#23ec9e"/>
        <stop offset="0.5" stop-color="#00a569"/>
        <stop offset="0.75" stop-color="#006061"/>
        <stop offset="1" stop-color="#003342"/>
        </linearGradient>
        <linearGradient id="m" x2="0.3" y2="1">
        <stop offset="0" stop-color="#194659"/>
        <stop offset="0.5" stop-color="#0b1830"/>
        <stop offset="1" stop-color="#194568"/>
        </linearGradient>
        <linearGradient id="q" x2="0.23" y2="1">
        <stop offset="0" stop-color="#fffed4"/>
        <stop offset="0.5" stop-color="#ffed47"/>
        <stop offset="1" stop-color="#ff9623"/>
        </linearGradient>
        </defs>`;
    const band=`
        <path d="M-9.60-10.23L-9.88-14.25C-10.14-17.71-4.77-17.71-5.01-14.25L-5.32-10.23Z" fill="url(#e)" stroke="#160932" stroke-width=".89"/>
        <path d="M-8.75-11.82L-8.88-14.17Q-8.95-15.72-7.58-15.72" fill="none" stroke="#dcffe4" stroke-width=".61"/>
        <path d="M-9.81-11.76Q-7.4-12.14-5.05-11.76C-4.97-10.94-4.3-9.64-3.85-8.73L-11.13-8.62Q-9.93-10-9.81-11.76Z" fill="url(#g)" stroke="#160932" stroke-width=".61"/>
        <path d="M-8.9-11.03H-6.75" stroke="#fffacc" stroke-width=".45"/>
        <path d="M-4.9-2.27C-3.1 3.75 2.4 7.07 12.35 4.44" fill="none" stroke="#160932" stroke-width="1.72"/>
        <path d="M-4.9-2.45C-3.1 3.57 2.4 6.89 12.35 4.26" fill="none" stroke="url(#g)" stroke-width=".81"/>
        <path d="M1.99 4.31Q4.42 5.16 8.82 4.72" fill="none" stroke="#fffabc" stroke-width=".27"/>`;
    const cup=`
        <g transform="translate(-7.68 -4.8) rotate(-8)">
        <rect x="-5.44" y="-5.20" width="10.88" height="10.9" rx="4.65" fill="url(#m)" stroke="#160932" stroke-width=".81"/>
        <rect x="-4.25" y="-4.85" width="9.5" height="10.06" rx="4.2" fill="url(#g)" stroke="#160932" stroke-width=".43"/>
        <circle cx=".52" cy=".03" r="4.16" fill="url(#e)" stroke="#160932" stroke-width=".5"/>
        <path d="M-3.07-.28Q-2.67-3.43.64-3.52" fill="none" stroke="#eefff5" stroke-width=".38"/>
        <path d="M-1.1-1.15C-1.04-2.84 2.9-2.91 2.31-.8C2.02.19.46-.02.46 1.05" fill="none" stroke="#00383d" stroke-width="1.78"/>
        <path d="M-1.1-1.32C-1.04-3.01 2.9-3.08 2.31-.97C2.02.02.46-.16.46 .88" fill="none" stroke="url(#q)" stroke-width="1.28"/>
        <circle cx=".46" cy="2.36" r=".72" fill="#ffdf4d" stroke="#035457" stroke-width=".22"/>
        </g>`;
    const mic=`
        <g transform="translate(13.71 4.08) rotate(-13)">
        <rect x="-3.88" y="-1.44" width="2.6" height="2.88" rx=".7" fill="url(#e)" stroke="#160932" stroke-width=".66"/>
        <rect x="-2.64" y="-1.99" width="5.64" height="4.07" rx="1.89" fill="url(#g)" stroke="#160932" stroke-width=".7"/>
        <path d="M-.9-1.5V1.46M.1-1.52V1.54M1.1-1.45V1.44" stroke="#983f15" stroke-width=".35"/>
        <path d="M-1.75-.91Q-.85-1.52 1.47-1.07" fill="none" stroke="#fffdd5" stroke-width=".41"/>
        </g>`;
    const headset=`
        <path d="M12 56V42C12 0 88 0 88 42V56H77V43C77 14 23 14 23 43V56Z" fill="url(#e)" stroke="#160932" stroke-width="3"/>
        <path d="M15 42C16 9 74 1 84 36" fill="none" stroke="#adffcb" stroke-width="1.7"/>
        <path d="M20 60Q23 88 59 81" fill="none" stroke="#160932" stroke-width="7"/>
        <path d="M20 60Q23 87 59 80" fill="none" stroke="url(#g)" stroke-width="3"/>
        <g transform="translate(43.2 69.5) scale(3.11)">${cup}</g>
        <g transform="translate(63.5 69.5) scale(2.9)">
        <rect x="-.5" y="-10" width="10.9" height="10.85" rx="4" fill="url(#m)" stroke="#160932" stroke-width="1"/>
        <rect x="3" y="-10.4" width="7.5" height="11.5" rx="3.5" fill="url(#e)" stroke="#160932" stroke-width=".92"/>
        <path d="M7.4-9.85V.52" fill="none" stroke="url(#g)" stroke-width="1.76"/>
        </g>
        <g transform="translate(9.4 65) scale(3.58)">${mic}</g>`;
    window.relicLooks.all=['Гарнитура ведущего','hat',emerald+headset,fit(emerald+band+cup+mic,37,1,-5)];
    window.collectionFit.all=[1,-5,37];

    const blue=`
        <defs>
        <linearGradient id="b" x2="0.14" y2="1">
        <stop offset="0" stop-color="#f2ffff"/>
        <stop offset="0.25" stop-color="#62faff"/>
        <stop offset="0.5" stop-color="#12cffa"/>
        <stop offset="0.75" stop-color="#1573ef"/>
        <stop offset="1" stop-color="#1641ad"/>
        </linearGradient>
        <linearGradient id="l" x2="0.3" y2="1">
        <stop offset="0" stop-color="#0c4889"/>
        <stop offset="0.3333333333333333" stop-color="#109aff"/>
        <stop offset="0.6666666666666666" stop-color="#77e3ff"/>
        <stop offset="1" stop-color="#1ecaff"/>
        </linearGradient>
        <clipPath id="w">
        <path d="M.03-12.15H11.4V-10.65H13.14V-8.93H14.46V.1H12.95V1.99H11.07V3.71H.24V2.05H-1.69V.18H-3.52V-9.08H-1.86V-10.61H.03Z"/>
        </clipPath>
        </defs>`;
    const arm=`
        <path d="M-10.8-4.8Q-10.88-6.65-9-6.72H-2.68V-3.28H-9.5Z" fill="url(#b)" stroke="#160932" stroke-width="1.01"/>
        <path d="M-10.58-4.94H-3.82" fill="none" stroke="#0857bd" stroke-width=".7"/>`;
    const lens=`
        <path d="M.03-12.15H11.4V-10.65H13.14V-8.93H14.46V.1H12.95V1.99H11.07V3.71H.24V2.05H-1.69V.18H-3.52V-9.08H-1.86V-10.61H.03Z" fill="#112170" fill-opacity=".09" stroke="#0f1637" stroke-width="2.85" stroke-linejoin="round"/>
        <g clip-path="url(#w)">
        <path d="M.03-12.15H11.4V-10.65H13.14V-8.93H14.46V.1H12.95V1.99H11.07V3.71H.24V2.05H-1.69V.18H-3.52V-9.08H-1.86V-10.61H.03Z" fill="url(#l)" opacity=".28"/>
        <path d="M2-13L-5-3.21V-.01L5-13ZM6-13L-4.12.82L-3.76 1.68L7-13Z" fill="white" opacity=".6"/>
        <path d="M15-8L6.03 4.32H9.85L16.95-5Z" fill="#9cf9ff" opacity=".45"/>
        </g>
        <path d="M.03-12.15H11.4V-10.65H13.14V-8.93H14.46V.1H12.95V1.99H11.07V3.71H.24V2.05H-1.69V.18H-3.52V-9.08H-1.86V-10.61H.03Z" fill="none" stroke="url(#b)" stroke-width="1.72"/>
        <path d="M-3.55-6V-9H-1.84V-10.61H.04V-12.16H9.27M13.04-9H14.41V-6" fill="none" stroke="#fff" stroke-width=".53"/>
        <path d="M.57 3.32H10.71M11.24 1.74H12.78V.35" fill="none" stroke="#41ecff" stroke-width=".54"/>`;
    const cursor=`
        <path d="M-11.5-9L-4.2-5L-7.13-4.48L-5.56-1.42L-7.28-.52L-8.94-3.74L-10.74-1.57Z" stroke="#0a1136" stroke-width="1.16" fill="#fff"/>
        <path d="M-11.5-9L-4.2-5L-7.13-4.48L-5.56-1.42L-7.28-.52L-8.94-3.74L-10.74-1.57Z" fill="#fff"/>
        <path d="M-11-7.75L-10.48-2.6L-9-4.24Z" fill="#8de5fa"/>`;
    const pair=`
        <path d="M41.4 47Q50 42 58.6 47" fill="none" stroke="#160932" stroke-width="8"/>
        <path d="M41.4 46Q50 41 58.6 46" fill="none" stroke="url(#b)" stroke-width="4"/>
        <g transform="translate(15 59.5) scale(2.27)">${lens}</g>
        <g transform="translate(62 59.5) scale(2.27)">${lens}</g>
        <g transform="translate(34 49) scale(2.65)">${cursor}</g>`;
    // Чашка наушников закрывает дужку. При совместной примерке стрелка переходит на угол оправы.
    function profile(compact){
        const offset=compact?'translate(4 -5.48) scale(.71)':'translate(-.95 -1.32) scale(.96 .93)';
        const badge=`<g transform="${offset}">${cursor}</g>`;
        const glass=blue+(compact?'':arm)+lens+badge;
        return fit(`<g transform="translate(.04 -.3) scale(.93 .935)">${glass}</g>`,32,1,-4);
    }
    window.relicLooks.internet=['Очки «Курсор»','glasses',blue+pair,profile(false),profile(true)];
    window.collectionFit.internet=[1,-4,32];
})();
