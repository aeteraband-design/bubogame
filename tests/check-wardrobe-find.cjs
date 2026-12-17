// Запуск из корня проекта через node tests/check-wardrobe-find.cjs
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

function session(profile,points,loss,random) {
    const saved={...profile};
    const app=vm.createContext({
        FLIGHT_TOPICS:['art','kino'],selectedTopic:()=> 'art',tutorialSession:false,
        cityPipesActive:()=>false,waterTime:0,lastSpawnedItemType:'',
        collected:{question:90,wins:0,run:loss?1:3,points},
        items:[],owl:{x:50,radius:12},gameActive:true,
        pfGet:()=>structuredClone(saved),pfStore:(_,p)=>Object.assign(saved,p),PF_KEY:'profile',
        collectionGear:{theme:key=>({id:key,name:key})},ownsLook:(p,item)=>p.ownedLooks.includes(item.id),
        receiveClothes:(p,ids)=>p.ownedLooks.push(...ids),
        StorageManager:{saveLocal(){}},pfPlateSync(){},AudioFX:{playStarCollect(){}},Haptics:{powerup(){}},
        showFlightCue:event=>assert.equal(event.detail,'art'),matchMedia:()=>({}),
        document:{getElementById:()=>({addEventListener(){}})}
    });
    for(const name of ['flight-score','flight-goals'])
        vm.runInContext(fs.readFileSync('js/'+name+'.js','utf8'),app);
    vm.runInContext('collected.points=FlightScore.restore(collected.points,90);Math.random=()=>'+random,app);
    return app;
}
const old={ownedLooks:[]};
// 90*25 + 82*17 + 81*26 + 5*100 = 6250
const exact={first:82,clean:81,bonuses:{energy:31}};
for(const [points,loss,rand,expected] of [
    [exact,false,.24999,true],[exact,false,.25,false],
    [exact,true,.10,false],[exact,true,.09999,true],
    [{...exact,first:81},false,.10,false]
]){
    const a=session(old,points,loss,rand);
    a.rollWardrobeFind();
    assert.equal(a.wardrobeFindReady(),expected);
    const b=session(a.pfGet(),points,loss,0);
    b.rollWardrobeFind();
    assert.equal(b.wardrobeFindReady(),expected);
    const stats=b.wardrobeFindStats().art;
    assert.equal(stats.normal+stats.strong,1);
}
const a=session(old,exact,false,0);
a.collected.question=89;a.rollWardrobeFind();
assert.equal(a.wardrobeFindStats().art.strong,0);
a.collected.question++;a.rollWardrobeFind();
// Водонапор откладывает выдачу майки, сохраняя уже выигранную награду.
const city=session(a.pfGet(),exact,false,0);
city.cityPipesActive=()=>true;
city.waterTime=420;
assert.notEqual(city.flightGoalToken(),'wardrobeFind');
assert.equal(city.wardrobeFindReady(),true);
city.waterTime=0;
assert.equal(city.flightGoalToken(),'wardrobeFind');
const token={type:a.flightGoalToken(),x:100,radius:25};
assert.equal(token.type,'wardrobeFind');
a.items.push(token);a.markWardrobeFind(token);
assert.equal(a.wardrobeFindStats().art.missed,0);
token.x=0;assert.equal(a.wardrobeFindStats().art.missed,1);
const b=session(a.pfGet(),exact,false,0);
b.rollWardrobeFind();assert.equal(b.wardrobeFindReady(),false);
b.collected.wins++;b.rollWardrobeFind();assert.equal(b.wardrobeFindReady(),true);
const item={};b.markWardrobeFind(item);b.pickWardrobeFind(item);b.pickWardrobeFind(item);
assert.deepEqual(b.pfGet().ownedLooks,['art']);
assert.equal(b.wardrobeFindStats().art.picked,1);
assert.equal(b.wardrobeFindStats().art.missed,1);
assert.equal(b.wardrobeFindStats().kino.shown,0);
const already=session({ownedLooks:['art']},exact,false,0);
already.rollWardrobeFind();assert.equal(already.wardrobeFindStats().art.strong,0);
console.log('Wardrobe find checks passed');
