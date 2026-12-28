// Одноразовый профиль после пропуска урока. page.evaluate(require('./tests/check-ricochet.cjs'))
module.exports=async function checkRicochet(){
    const check=(v,msg)=>{if(!v)throw Error(msg)};
    check(!gameActive&&pfGet()?.tutorialSkipped&&!FlightAttempts.occupied().length,'Нужен новый профиль');
    await qzLoadBank();
    startOrResumeFlight(selectedTopic());
    handleTap({keyboard:true});
    const rows=[];
    dtMult=1;
    const pipe={x:width/2-43,width:86,top:height*.32,bottom:height*.32,gap:height*.36,artVariant:0};
    pipes=[pipe];items=[];particles=[];
    const original=route.current;
    try{
        for(let city=0;city<6;city++){
            route.current=city;
            for(const r of [6,26]){
                const body={x:width/2,y:height/2,vx:0,vy:-8};
                let bounce=0;
                for(let i=0;i<100;i++){
                    const before=body.vy;
                    if(!advanceRicochet(body,1,0,0,r,false,false))break;
                    if(Math.abs(body.vy-before)>1)bounce++;
                }
                check(bounce>0,'Нет отскока '+city+'/'+r);
                rows.push([city,r,bounce]);
            }
        }
    }finally{route.current=original}
    const item={type:'question',x:width/2,y:height/2,baseY:height/2,radius:26,floatOffset:0};
    items=[item];
    pipePickups.fire({x:item.x-3,y:item.y,d:1});
    check(item.kick,'Нет удара огнём');
    let back=false;
    for(let i=0;i<90;i++){
        const v=item.kick.vy;
        if(pipePickups.step(item,0,0))break;
        if(v>0&&item.kick.vy<0){back=true;break}
    }
    check(back,'Предмет не отразился от нижней трубы');
    pipes=[];items=[];owl.y=height/2;owl.vy=0;
    badShieldTime=shieldTime=600;
    const mark={...item,fireHit:false,kick:null,x:owl.x+30,y:owl.y};
    check(deflectPickup(mark,2),'Нет удара щитом');
    const p=particles.find(t=>t.kind==='ricochet');
    for(let i=0;i<36;i++)check(advanceRicochet(p,1,2,0),'Раннее исчезновение');
    check(p.alpha===1&&p.token.radius===26&&p.x>owl.x,'Размер или прозрачность');
    let visible=true;
    for(let i=0;i<400&&visible;i++)visible=advanceRicochet(p,1,2,0);
    check(!visible,'Остался за экраном');
    // Отбитый огонёк не гаснет по прежнему таймеру даже в узком проёме.
    const ball={x:owl.x+30,y:owl.y,d:1,vy:1,ph:0,age:0};
    crystals.push(ball);
    crystalUpdate(0,0);
    check(ball.kn&&ball.reflected,'Щит не отбил огонёк');
    ball.x=width/2;ball.y=height/2;ball.kvx=0;ball.kvy=-7;
    pipes=[pipe];
    for(let i=0;i<70;i++)crystalUpdate(0,0);
    check(crystals.includes(ball)&&ball.y>pipe.top&&ball.y<height-pipe.bottom,'Огонёк погас или пролетел сквозь трубу');
    // Красный щит отправляет знак в бок движущейся раскалённой трубы.
    particles=[];crystals.length=0;crystalTime=300;
    const hot={...pipe,x:owl.x+160,top:owl.y+46,bottom:height-owl.y-246,gap:200};
    pipes=[hot];
    items=[{type:'question',x:owl.x+32,y:owl.y,baseY:owl.y,radius:26,floatOffset:0}];
    const count=collected.question;
    updateFlightItems(2,0);
    const reflected=particles.find(t=>t.kind==='ricochet');
    check(reflected&&reflected.vx>0&&!items.length,'Знак не отлетел от красного щита');
    for(let i=0;i<32&&reflected.vx>0;i++){
        check(advanceRicochet(reflected,1,2,0),'Знак исчез до контакта');
        hot.x-=2;
        crystalUpdate(2,0);
    }
    check(crystalTime>0&&reflected.vx<0&&reflected.x<hot.x,'Нет обратного отскока от опасной трубы');
    check(reflected.alpha===1&&reflected.token.radius===26&&collected.question===count,'Изменился размер или начислена награда');
    return rows;
};
