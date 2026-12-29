// node tests/check-question-substitutions.cjs
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const api=vm.createContext({});
vm.runInContext(fs.readFileSync('js/photo-quiz.js','utf8'),api);
const cases=new Map([[3097,['ИКС','ИКС','ИКС']],[3101,['БЕТА','БЕТУ']],
    [3116,['ИКС','ИГРЕК']],[777,['ЭТОМУ']],[3113,['ПРОПУСКОМ']]]);
let total=0,marked=0;
function check(question,expected){
    const text=api.qzPrompt(question);
    const marks=Array.from(text.matchAll(/<em class="fq-word">([^<]+)<\/em>/gu),m=>m[1]);
    assert.equal(text.replace(/<em class="fq-word">([^<]+)<\/em>/gu,'$1'),api.qzText(question));
    if(expected)assert.deepEqual(marks,expected,question);
    return marks.length>0;
}
for(const name of fs.readdirSync('quiz-new').filter(n=>n.endsWith('.js'))){
    const source=fs.readFileSync('quiz-new/'+name,'utf8');
    if(!source.trimStart().startsWith('QZ_SET('))continue;
    vm.runInNewContext(source,{QZ_SET(topic,rows){
        for(const q of rows){
            total++;
            if(check(q.question,cases.get(q.number)))marked++;
            cases.delete(q.number);
        }
    }});
}
assert.equal(cases.size,0);
check('Назовите X в Cygnus X-1.',[]);
check('АЛЬФА и ГАММА. Назовите ГАММУ.',['ГАММА','ГАММУ']);
check('ИКС ИГРЕК',[]);
console.log({total,marked});
