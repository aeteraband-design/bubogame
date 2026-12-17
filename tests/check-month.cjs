const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const code=fs.readFileSync('js/month.js','utf8')
const test=code.slice(code.indexOf('function goldMaps'),code.indexOf('function goldLimit'))
const CITIES=[{id:'one',topics:['a','b','c','d']}], FLIGHT_TOPICS=CITIES[0].topics
const route={gold:{month:'2026-12',topics:[...FLIGHT_TOPICS],completed:['one'],stock:3,spent:2,offer:true,pending:false}}
const ctx={route,CITIES,FLIGHT_TOPICS,goldStamp:()=> '2027-01'}
const expected=vm.runInNewContext(test+';goldRestore(route.gold)',ctx)
vm.runInNewContext('goldMonth()',ctx)
console.log(route.gold)
assert.deepEqual(JSON.parse(JSON.stringify(route.gold)),JSON.parse(JSON.stringify(expected)))
assert.equal(vm.runInNewContext('goldMaps()',ctx),0)
route.gold.topics.push('a')
assert.equal(vm.runInNewContext('goldMonth().topics.length',ctx),1)
