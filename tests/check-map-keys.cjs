const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ids = ['a','b','c','d','e','f'];
const route = {ids,unlocked:0};
const keys = vm.runInNewContext(fs.readFileSync('js/map-keys.js','utf8')+'\nMapKeys',{
    CITIES:ids.map(id=>({id})),route,tutorialSession:null,gameActive:false,FLIGHT_GOAL:100,
    hasWonGame:false,BuboStorage:{transaction:f=>f()},medals:{sync(){}},
    StorageManager:{saveLocal:()=>true},FlightScore:{result:f=>f},FlightRing:{state:f=>f}
});
for (const i of ids.keys()){
    keys.load();
    assert.equal(keys.summary().keys,1);
    assert.equal(keys.count(),0);
    assert(keys.unlock(i));
    assert(!keys.unlock(i));
    assert.equal(keys.summary().keys,0);
    assert.equal(keys.count(),1);
    const flight={total:19999};
    keys.credit(flight);
    assert.equal(keys.summary().remaining,1);
    flight.total++;
    keys.credit(flight);
    assert.equal(keys.summary().keys,1);
    assert.equal(flight.keyCount,1);
    assert.equal(keys.credit(flight),0);
    keys.load(structuredClone(route));
    assert(keys.open(i));
    assert.equal(keys.summary().keys,1);
}
for (const lesson of [false,true]){
    keys.load({keys:{version:1,total:8700,opened:['e'],lesson}});
    for(let n=0;n<3;n++){
        assert(keys.open(0)&&keys.open(4));
        assert.equal(keys.count(),2);
        assert.equal(keys.summary().keys,1+Number(lesson));
        assert.equal(keys.summary().progress,700);
        keys.load(structuredClone(route));
    }
}
console.log('Шесть стартовых карт, порог ключа и сохранение прежних прав OK');
