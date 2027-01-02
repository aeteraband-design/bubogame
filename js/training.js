// Шаги обучения. Индекс внутри таблицы на единицу меньше номера ступени.
const PF_SK_MAX=10;
// Цены до повышения нужны для возврата по старым профилям.
const PF_SK_COST_V7={
    minor:{levels:[2,3,4,5,7,9,11,14,17,20],coins:[10,20,45,65,85,105,125,155,190,235]},
    major:{levels:[4,5,8,11,14,18,22,26,30,35],coins:[40,50,80,120,150,185,225,250,310,360]}
};
const PF_SK_COST=Object.fromEntries(Object.entries(PF_SK_COST_V7).map(([tier,list])=>[
    tier,{...list,coins:list.coins.map((price,i)=>i<5?price:Math.round(price*1.25/5)*5)}
]));
const PF_SHORTER=[0,2,5,7,10,12,15,17,20,25,30];
const PF_SK=[
    {k:'cold',tier:'minor',name:'Стойкость',icon:'fa-shield-heart',col:'#7DD3FC',short:'Время действия эффектов',topS:'порция',fx:r=>'время эффектов −'+PF_SHORTER[r]+'%'},
    {k:'drunk',tier:'minor',name:'Ясная голова',icon:'fa-martini-glass-citrus',col:'#2DD4BF',short:'Сила качки и видений',topS:'напиток',fx:r=>'качка и видения −'+PF_SHORTER[r]+'%'},
    {k:'food',tier:'minor',name:'Крепкий желудок',icon:'fa-burger',col:'#FB923C',short:'Переедание',topS:'порция',fx:r=>'переедание −'+PF_SHORTER[r]+'%'},
    {k:'stam',tier:'major',name:'Выносливость',icon:'fa-feather-pointed',col:'#22D3EE',short:'Силы тратятся медленнее',fx:r=>'расход сил −'+r*2+'%'},
    {k:'shield',tier:'major',name:'Крепкий щит',icon:'fa-shield-halved',col:'#4ADE80',short:'Щит держится дольше',fx:r=>'щит +'+skDecimal(r/2)+' с'},
    {k:'coins',tier:'major',name:'Монетный нюх',icon:'fa-coins',col:'#FFC53D',short:'Больше монет в полёте',fx:r=>'монеты +'+r*2+'%'},
    {k:'focus',tier:'major',name:'Концентрация',icon:'fa-bullseye',col:'#D791FF',short:'Экономия при 25% сил и меньше',fx:r=>'при 25% сил и меньше расход −'+r*2+'%'},
    {k:'reach',tier:'major',name:'Ловкость',icon:'fa-hand-sparkles',col:'#FF97BF',short:'Проще собирать значки',fx:r=>'подбор +'+r+'%'}
];
const Training=(()=>{
    const cap=PF_SK.length*PF_SK_MAX*(PF_SK_MAX+1)/2;
    function points(level){
        const L=Math.max(1,Math.min(89,level));
        if(L<=10)return (L-1)*5;
        if(L<50)return 45+(L-10)*7;
        return 323+(L-50)*3;
    }
    function spent(sk){
        return PF_SK.reduce((sum,item)=>{
            const n=sk[item.k]||0;
            return sum+n*(n+1)/2;
        },0);
    }
    function grant(profile,level){
        return Math.max(0,Math.min(pfPtsFor(level),cap-spent(profile.sk)-profile.pts));
    }
    const legacy={minor:[30,120,200,300,450],major:[100,220,350,500,700],early:[50,100,200,350,500]};
    const cost=(item,rank)=>{
        const list=PF_SK_COST[item.tier];
        return {level:list.levels[rank],pts:rank+1,coins:list.coins[rank]};
    };
    const total=(prices,n)=>prices.slice(0,n).reduce((a,v)=>a+v,0);
    function upgrade(old,earnedLevel,xp){
        if(old.v===7)return {profile:old,back:0};
        const lvl=Math.min(99,Math.max(1,old.lvl|0,earnedLevel));
        const {profile,back}=toSix(old,lvl);
        const used=spent(profile.sk);
        // Учтём купленные ступени и уже выданные очки, включая старые компенсации.
        const pts=Math.min(cap-used,Math.max(0,profile.pts||0,points(lvl)-used));
        return {profile:{...profile,v:7,lvl,xp,pts},back};
    }
    function toSix(old,earnedLevel){
        if(old.v===6)return {profile:old,back:0};
        if(old.v>6)throw Error('Новая версия навыков');
        if(old.v===5){
            // В первой пробе «Ясная голова» сокращала также галлюцинации и миражи.
            const saved=old.sk?.drunk||0;
            return {profile:{...old,v:6,drinkFloor:saved,visionFloor:Math.max(old.visionFloor||0,saved)},back:0};
        }
        const lvl=Math.min(99,Math.max(1,old.lvl|0,earnedLevel));
        const profile={...old,v:6,lvl,sk:{}};
        if(old.v===3&&old.daily)profile.daily={...old.daily,previousThemes:old.daily.theme};
        let used=0,back=0,steps=0;
        const early=!(old.v>=2);
        for(const [key,value] of Object.entries(old.sk||{})){
            const rank=Math.min(5,Math.max(0,value|0));
            if(!rank)continue;
            const item=PF_SK.find(s=>s.k===key&&s.k!=='focus'&&s.k!=='reach');
            if(!item){
                if(early)back+=total(legacy.early,rank);
                continue;
            }
            const n=rank*2;
            profile.sk[key]=n;
            steps+=rank;
            used+=n*(n+1)/2;
            const oldCost=total(early?legacy.early:legacy[item.tier],rank);
            back+=Math.max(0,oldCost-total(PF_SK_COST_V7[item.tier].coins,n));
        }
        // Уже купленное сокращение хмеля остаётся у игрока. При прокачке берём
        // лучший результат, не умножаем две скидки на один и тот же таймер.
        if(profile.sk.drunk)profile.drinkFloor=profile.sk.drunk;
        if(profile.sk.cold)profile.visionFloor=profile.sk.cold;
        profile.pts=Math.min(cap-used,Math.max(0,points(lvl)-used,old.pts|0));
        if(steps||back||lvl>1)profile.trainingChange={steps,back,oldPoints:Math.max(0,old.pts|0),points:profile.pts};
        return {profile,back};
    }
    return Object.freeze({cap,cost,upgrade,points,grant});
})();
function pfSkCost(item,rank){return Training.cost(item,rank)}
function pfPtsFor(level){return Training.points(level)-Training.points(level-1)}
function skDecimal(n){return n.toLocaleString('ru-RU',{maximumFractionDigits:2})}
function skRank(k){return Math.max(0,Math.min(PF_SK_MAX,PG.sk?.[k]|0))}
// «Стойкость» меняет длительность. «Ясная голова» меняет порог напитков
// и силу качки и видений. Старые покупки дают нижнюю границу защиты.
function skVision(){return PG.visionFloor===PF_SK_MAX?PF_SK_MAX:skRank('drunk')}
function skVisionScale(){return 1-PF_SHORTER[skVision()]/100}
function skSway(){return tutorialSession?1:1-PF_SHORTER[skRank('drunk')]/100}
function skSpecial(id){
    const rank=skRank('cold');
    return id===4||id===5?Math.max(rank,Math.min(PF_SK_MAX,PG.visionFloor|0)):rank;
}
function skDur(k){
    const r=k==='drunk'?Math.max(skRank('cold'),Math.min(PF_SK_MAX,PG.drinkFloor|0)):skRank(k);
    return 1-PF_SHORTER[r]/100;
}
function skTreatLimit(map=route.current){return pfExtraPortions('cold',map===3||map===5?skSpecial(4):skRank('cold'))}
function skTrig(k){return pfExtraPortions(k,skRank(k))}
function pfExtraPortions(k,r){return r<6||!['cold','drunk','food'].includes(k)?0:(k==='drunk'&&r>=10?2:1)}
function pfPortionLabel(s,rank){return pfExtraPortions(s.k,rank)===2?'напитка':s.topS}
function skFocusMul(energy,sky){return tutorialSession||sky||energy>25?1:1-.02*skRank('focus')}
function skStamMul(){return 1-.02*skRank('stam')}
function shieldSecs(){return ADMIN_CFG.shieldSec+skRank('shield')/2}
function skShieldText(){return 'Щит '+skDecimal(shieldSecs())+' с'}
const skBonuses=new Set(['question','coin','heart','stamina','infinite','shield','compress','wardrobeFind']);
function skPickupRadius(it){
    const base=owl.radius+it.radius;
    const rank=tutorialSession?0:skRank('reach');
    if(!rank||!(skBonuses.has(it.type)||it.type.startsWith('relic')))return base;
    return base*(1+rank*.01);
}
