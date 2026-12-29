/* node tests/check-launch-retry.cjs · сбои до появления заставки */
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

async function run(){
    const html = fs.readFileSync('app.html','utf8');
    const current = JSON.parse(fs.readFileSync('version.json','utf8'));
    const script = fs.readFileSync('index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
    const retry = {hidden:true}, calls = [], events = {}, writes = [];
    let release, timer;
    const queue = [
        {ok:false}, {ok:false}, current, {ok:false}, current, {ok:false},
        {v:'older'}, html, {v:'older'}, html,
        current, html.slice(0, -32), current, html.slice(0, -32), current, 'hang', current, html
    ];
    vm.runInNewContext(script, {
        navigator:{}, AbortController,
        setTimeout(fn){timer=fn;return 1},
        clearTimeout(){timer=null},
        window:{
            addEventListener(name,fn){events[name]=fn},
            removeEventListener(name,fn){if(events[name]===fn)delete events[name]}
        },
        document:{
            getElementById(id){assert.equal(id,'retry');return retry},
            open(){}, write(text){writes.push(text)}, close(){}
        },
        async fetch(url,options){
            calls.push([url,options.cache]);
            const data = queue.shift();
            if(data==='hang')return new Promise((resolve,reject)=>{
                release=reject;options.signal.addEventListener('abort',()=>reject(Error('timeout')));
            });
            return {ok:data.ok!==false, text:()=>data, json:()=>data};
        }
    });
    const tick = () => new Promise(resolve=>setImmediate(resolve));
    await tick();
    for(let i=0;i<4;i++){
        assert.ok(!retry.hidden && !retry.disabled && retry.textContent.includes('Повторить'));
        assert.equal(writes.length,0);
        const load=retry.onclick();
        await tick();
        if(i===3){
            assert.equal(typeof release,'function');
            assert.ok(retry.disabled);
            await events.online();
            assert.equal(calls.length,16);
            timer();
        }
        await load;
    }
    assert.equal(writes.length,0);
    await events.online();
    assert.equal(events.online,undefined);
    assert.deepEqual(writes,[html]);
    assert.ok(calls.every(([,cache])=>cache==='no-store'));
    assert.equal(calls.at(-1)[0],'app.html?v='+current.v);
    assert.equal(queue.length,0);
    console.log('Загрузка после ошибки версии, ошибки HTML, несовпадения версий, обрыва и таймаута OK');
}
async function checkWorker(){
    const scope='https://example.test/bubogame/';
    let handler, calls, failure;
    vm.runInNewContext(fs.readFileSync('sw.js','utf8'),{
        URL, self:{registration:{scope},addEventListener(name,fn){if(name==='fetch')handler=fn}},
        async fetch(req,opts){
            calls.push([req.url,opts?.cache]);
            if(failure==='offline'&&calls.length===1)throw Error('offline');
            return {status:calls.length===1?failure:200};
        }
    });
    async function request(path,destination,status,count){
        calls=[];failure=status;
        const url=new URL(path,scope).href;
        let result;
        handler({request:{method:'GET',destination,url,signal:{}},respondWith(p){result=p}});
        await result;
        assert.equal(calls.length,count,path);
        if(count===2)assert.deepEqual(calls[1],[url,'reload']);
    }
    await request('js/render.js?v=1','script',200,1);
    await request('js/render.js?v=1','script',503,2);
    await request('css/boot.css?v=1','style','offline',2);
    await request('js/render.js?v=1','script',404,1);
    await request('quiz-new/music.js?v=1','script',503,0);
    await request('https://outside.test/js/render.js?v=1','script',503,0);
}
run().then(checkWorker).catch(error=>{console.error(error);process.exitCode=1});
