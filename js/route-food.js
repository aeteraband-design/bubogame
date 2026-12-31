// Роль предмета задаёт механику, карта — внешний вид. Формат сохранений прежний.
const routeFood = (() => {
 const roles=['pizza','burger','hotdog','drink','mocktail','icecream','honey','egyptBeer','oasisWine'];
 const menu=[
   [],
   ['pop','donut','candy','shake','lemon','volt'],
   [null,'steak','bun','wine','cocoa'],
   ['berry','nut','berry','mead','juice','cap','comb'],
   ['banana','pine','mango','punch','coco','orchid'],
   ['dates','bread','fig','mint','water','pear',null,'egyptBeer','oasisWine']
 ];
 const art={};
 const spots='M13.3 9a2.7 2.7 0 1 0 5.4 0a2.7 2.7 0 1 0 -5.4 0M5.45 12a1.55 1.55 0 1 0 3.1 0a1.55 1.55 0 1 0 -3.1 0M23.45 12a1.55 1.55 0 1 0 3.1 0a1.55 1.55 0 1 0 -3.1 0';
 const spotPath=new Path2D(spots);
 // Единый силуэт для игры, подсказок и правил. Центр поправлен по видимой массе.
 function add(id,name,color,body,cut='',x=0,y=0){
    art[id]={id,name,color,faClass:'meal-'+id,body,cut,x,y,paths:[new Path2D(body),new Path2D(cut)]};
 }
 function glyph(id,name,color,icon,code){
    art[id]={id,name,color,faClass:'fa-'+icon,iconCode:String.fromCodePoint(code)};
 }
 const disk=(x,y,r)=>'M'+(x-r)+' '+y+'a'+r+' '+r+' 0 1 0 '+2*r+' 0a'+r+' '+r+' 0 1 0 '+(-2*r)+' 0';
 const leaf='M16 7Q16 0 26 1Q24 8 16 7Z';
 add('pop','Попкорн','#FFBE50','M3 11Q1 7 6 6Q6 1 12 4Q16 -2 20 4Q26 2 26 7Q31 7 28 12Q24 9 20 12Q16 9 12 12Q8 9 3 11ZM5 14Q8 12 12 15Q16 12 20 15Q24 12 27 14L24 29Q16 32 8 29Z','M11 16L12 27M17 16V28M23 16L22 27',0,.6);
 add('donut','Пончик','#FF79AD',disk(16,16,14)+disk(16,16,5.1),'M2.18 18.2C5.7 16 6.3 23.8 10.1 22.9S14.7 26.4 18.8 24.2S21.5 19.2 24.7 20.25S27.9 18.45 29.84 18.1M8 11L10 10M15 6L17 7M23 11L24 13');
 add('candy','Сладкая вата','#DA8DFF','M16 1A7 7 0 0 1 23 7A6 6 0 0 1 26 16A6 6 0 0 1 20 23H12A6 6 0 0 1 6 16A6 6 0 0 1 9 7A7 7 0 0 1 16 1ZM14.6 24.5H17.4V30A1.4 1.4 0 0 1 14.6 30Z','M9 10Q11 8 15 8M9 17Q15 18 22 13',0,2);
 add('shake','Молочный коктейль','#FF95C1','M7 11Q5 7 10 7Q11 2 17 4Q21 4 22 7Q27 8 25 11ZM20 5L23 0H30V3H25L23 7ZM5 13H27L23 28Q22 31 16 31T9 28Z','M13 17L14 26M19 17L18 26',-.5,.2);
 add('lemon','Лимонад','#C7F04B','M2 14A8 8 0 1 1 15 7H4L5 14ZM17 7L20 1L28 0L29 3L22 4L20 7ZM6 9H27L23 29Q16 31 10 29Z','M8 15Q12 13 16 15T26 15',1.25,1.15);
 add('volt','Энергетик','#54F5FC','M9 1H23A1.5 1.5 0 0 1 23 4H9A1.5 1.5 0 0 1 9 1ZM9 5.5H23L25 8Q26 9 26 11V27Q26 31 22 31H10Q6 31 6 27V11Q6 9 7 8Z M18 9Q20 8 19.5 10L17.6 15.8H22Q23 15.8 22 17L13 27Q11.5 28 12 26.3L14 20H10Q8.5 20 10 18.5Z','',0,-.55);
 add('steak','Стейк','#F45657','M1 18C1 11 7 10 12 7C17 4 19 1 25 3C32 5 33 14 28 18C25 20 24 20 23 24C21 30 14 32 8 29C3 27 1 23 1 18Z'+disk(20.85,12.2,6.1)+disk(20.85,12.2,2.55),'',.1,-.25);
 add('bun','Булочка с корицей','#FFB755','M2 14C3 1 28 1 30 14V21C28 31 4 31 2 21Z','M3 16C7 24 27 23 27 14S6 6 7 14C8 19 22 18 21 14Q20 12 15 13',0,-.8);
 glyph('cocoa','Горячий шоколад','#FFAF79','mug-hot',0xf7b6);
 glyph('wine','Глинтвейн','#FF789B','wine-glass',0xf4e3);
 add('berry','Лесные ягоды','#FF619C','M16 8Q7 9 5 2Q12 1 16 8Q20 1 27 2Q25 9 16 8Z'+disk(7.5,13,3.15)+disk(16,12,3.15)+disk(24.5,13,3.15)+disk(11.8,19.5,3.12)+disk(20.2,19.5,3.12)+disk(16,26.5,3.12),'',0,1.4);
 add('nut','Орехи','#FFB95D','M5 15Q13 11 26 15Q27 26 16 31Q4 26 5 15ZM2 12Q2 6 13 5L12 1H16L18 5Q29 5 29 12Q16 9 2 12Z','M10 18Q10 22 14 25');
 add('mead','Медовуха','#FFC04A','M11 1H21Q22 1 22 2V4Q22 5 21 5H11Q10 5 10 4V2Q10 1 11 1ZM11 6.5H21V10C21 13 27 12 27 19V26Q27 30 23 30H9Q5 30 5 26V19C5 12 11 13 11 10Z M13 16H19L22 21L19 26H13L10 21Z','',0,-1);
 add('juice','Морс','#FF719B','M7 3Q7 1 9 1H23Q25 1 25 3V5.5H7ZM9 7H23Q27 9 27 13V27Q27 31 23 31H9Q5 31 5 27V13Q5 9 9 7Z'+disk(12,21,3.1)+disk(20,23,3.1),'M6 11.5Q11 9.5 16 11.5T26 11.5M12 18Q16 17 17 14Q16 18 20 20',0,-.9);
 const hex=(x,y)=>'M'+(x-5.6)+' '+y+'l2.8 -4.8h5.6l2.8 4.8l-2.8 4.8h-5.6Z';
 add('comb','Медовые соты','#FFC635',hex(5.5,16)+hex(16,9.7)+hex(16,22.3)+hex(26.5,16));
 add('banana','Банан','#FFE358','M20.5 5.5L19 3Q18.6 2 19.6 1.6L22 1Q23 .7 23.4 2L24.1 4.7C31.5 13 27.2 24.4 17.2 28.1Q10 31 3.2 27.8L1 26Q0 24 2.5 23.5C13.6 22.4 21.3 16.4 20.5 5.5Z','M6 26Q22 25 24 10',-.65,-1.8);
 add('pine','Ананас','#FFC739','M11 9C10 6 7 4 6 3Q10 2 13.5 5Q14 2 16 0Q18 2 18.5 5Q22 2 26 3Q22 6 21 9Q16 7 11 9ZM6.5 19A9.5 9.5 0 0 1 25.5 19V22A9.5 9.5 0 0 1 6.5 22Z','M9 16L21 27M14 13L23 21M23 16L11 27M18 13L9 21',0,-.9);
 add('mango','Манго','#FF9B42','M15 7Q16 0 26 1Q24 7 15 7ZM17 9C31 10 29 24 18 29Q3 34 3 28C9 21 3 9 17 9Z','M11 18Q12 13 17 12',0,-2);
 add('punch','Тропик','#FF7D9E','M14 7Q20 -3 30 3L24 5L22 10H20L22 5ZM8 10L4 3H1V1H6L11 10ZM6 11H24C19 16 28 24 17 26V29H21Q23 29 23 31H7Q7 29 9 29H13V26C2 24 11 16 6 11Z','M9 15Q12 13 15 15T21 15',.5,-.35);
 add('coco','Кокосовая вода','#5EF0B5','M16 12L20 2L28 0L29 3L22 5L20 12ZM2 15L9 10H15L14 13H21L22 10L30 15C31 35 1 36 2 15Z','M3 15Q17 19 29 15M9 20Q10 24 13 26',-.4,-1.85);
 add('orchid','Сонная орхидея','#EE94EA','M16 12C9 6 13 1 16 1S23 6 16 12ZM13 14C8 16 1 16 1 10S9 4 13 14ZM19 14C23 4 31 4 31 10S24 16 19 14ZM12 17Q6 16 4 20C0 29 10 29 12 17ZM20 17Q26 16 28 20C32 29 22 29 20 17ZM16 18C17 23 25 26 19 30Q16 32 13 30C7 26 15 23 16 18Z'+disk(16,15,2.4),'M6 10L10 12M26 10L22 12M16 24V27');
 add('cap','Мухомор','#FF494E','M3 16C-3 13 6 2 15 2C27 2 34 14 29 16Q17 20 3 16ZM11 19H21Q21 23 24 27Q22 32 10 30Q6 29 8 26Z'+disk(16,9,2.7)+disk(7,12,1.55)+disk(25,12,1.55),'',0,.4);
 add('dates','Финики','#FF9960','M14 7Q5 10 2 3Q10 1 14 7ZM15 7Q19 -1 29 3Q26 9 15 7ZM13 9C19 12 12 27 7 28S0 23 3 17Q7 8 13 9ZM20 9C25 7 28 12 30 19C33 31 22 33 19 23Q15 12 20 9Z','M10 13Q6 17 6 23M22 13Q26 17 26 25',0,-.2);
 add('bread','Лепёшка','#FFCA71','M1 17C1 11 8 7 16 7S31 11 31 17V19C31 24 25 27 16 27S1 24 1 19Z','M2 18C7 24 25 24 30 18M10 13L11 12M14 18L15 17M19 12L20 11M22 17L23 16M7 17L8 16',0,-1);
 add('fig','Инжир','#C199FF','M14 2Q16 0 18 2C17 10 29 11 29 21C29 34 3 34 3 21C3 11 15 10 14 2Z','M16 11C12 15 7 17 8 22C9 28 23 28 24 22Q25 18 16 11ZM16 17V18M12 21H13M19 21H20',0,-2.2);
 add('mint','Мятный чай','#76EAA4','M2 12H24V15Q35 13 30 22Q28 25 22 25Q20 31 9 30Q2 29 2 21ZM24 18V22Q31 20 27 18ZM14 10Q14 1 25 2Q23 10 14 10ZM13 10Q4 10 3 3Q12 2 13 10Z','',1,-1);
 add('water','Вода из оазиса','#65DBFF',
     'M11 1Q11 0 12 0H20Q21 0 21 1V5H11ZM12 6.5H20V9C26 10 28 14 28 21Q28 31 19 31H13Q4 31 4 21C4 14 6 10 12 9ZM16 12C14 15 11 18 11 21A5 5 0 1 0 21 21C21 18 18 15 16 12Z',
     'M14 2V3M18 2V3M8 16Q9 13 12 12M9 26Q11 29 18 28',0,-1.7);
 add('pear','Плод кактуса','#87DC54','M12 30V23C5 23 2 19 2 13V10a3 3 0 0 1 6 0v4q0 3 4 3V5a4 4 0 0 1 8 0v15q4 0 4-3v-4a3 3 0 0 1 6 0v4q0 9-10 9v4Z');
 // Египетский пивной кувшин и запретное вино. Одинаковые слои для холста и интерфейса.
 add('egyptBeer','Египетское пиво','#FFB546',
     'M4 12H25Q31 12 31 18V20Q31 26 21 26Q21 30 16 30H10Q5 30 5 26ZM21 16V22Q27 22 27 19T21 16Z'+
     'M4 10C0 10 1 4 5 4Q7 0 11 2Q16 -1 19 4C24 3 26 10 21 10Z');
 add('oasisWine','Вино оазиса','#FF6399',
     'M10 1H22Q24 1 23 3L20 6V8C31 4 34 15 26 20Q25 23 20 27L22 29Q23 31 21 31H11Q9 31 10 29L12 27Q7 23 6 20C-2 15 1 4 12 8V6L9 3Q8 1 10 1Z'+
     'M9 10Q2 9 6 16ZM23 10Q30 9 26 16Z'+
     'M11 13L14 10C22 8 24 16 18 18C14 19 13 21 20 24C10 24 8 18 16 15Q20 13 16 13L14 15Z');
 const city=()=>tutorialSession?0:route.current;
 function get(type,i=city()){
    const n=roles.indexOf(type);
    return art[menu[i]?.[n]]||CATEGORIES[type];
 }
 function svg(key,w=16){
    const a=art[key.slice(5)];
    return '<svg aria-hidden="true" width="'+w+'" height="'+w+'" viewBox="0 0 32 32" style="flex:none;display:block" stroke-linecap="round" stroke-linejoin="round"><g transform="translate('+a.x+','+a.y+')"><path d="'+a.body+'" fill="'+a.color+'" fill-rule="evenodd"/><path d="'+a.cut+'" fill="none" stroke="#1b102d" opacity=".45" stroke-width="1.38"/>'+(a.id==="cap"?'<path fill="#fff0d7" d="'+spots+'"/>':'')+'</g></svg>';
 }
 function paint(g,a){
    const k=({berry:.86,comb:.87,pine:.85,candy:.85,banana:.85,pear:.85,fig:.83,mango:.84,volt:.79})[a.id]||.81;
    g.scale(k,k);g.translate(a.x-16,a.y-16);
    g.lineJoin=g.lineCap='round';
    g.fillStyle=a.color;g.fill(a.paths[0],'evenodd');g.shadowBlur=0;
    if(a.id==='cap'){
       g.fillStyle='#FFF0D7';g.fill(spotPath);
    }
    g.strokeStyle='#12092773';g.lineWidth=1.38;g.stroke(a.paths[1]);
 }
 function drinkMotion(a,t){
    // На кружке пар уже есть. У остальных горячих напитков оставляем только сам рисунок.
    if(!['volt','lemon','punch','shake'].includes(a.id))return;
    const x=a.id==='lemon'?2:0;
    ctx.save();ctx.shadowBlur=0;ctx.lineWidth=.85;ctx.strokeStyle=a.color;
    for(let i=0;i<4;i++){
       const v=(t*.016+i*.25)%1;
       ctx.globalAlpha=.73*Math.sin(v*Math.PI);
       ctx.beginPath();
       ctx.arc(x+2.35*Math.sin(v*5+i*4),-9-v*15,.62+.7*v,0,Math.PI*2);
       ctx.stroke();
    }
    ctx.restore();
 }
 function intoxicating(type){
    const map=city();
    // Одинаковая роль даёт силы на всех картах, но напитки у них разные.
    if(map===0)return type==='drink'||type==='mocktail'; // коктейль и пиво
    if(map===5)return type==='egyptBeer'||type==='oasisWine';
    return type==='drink'&&(map===2||map===3||map===4); // глинтвейн, медовуха, «Тропик»
 }
 return {intoxicating,get,svg,paint,drinkMotion,roles,art,city};
})();