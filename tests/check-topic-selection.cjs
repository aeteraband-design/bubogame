// Одноразовый профиль сразу после первого выбора карты, меню открыто. Chromium с hasTouch.
module.exports=async function checkTopicSelection(page){
    const assert=require('node:assert/strict');
    const cdp=await page.context().newCDPSession(page);
    const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{
        type,touchPoints:type==='touchEnd'?[]:[{x,y,id:0}]
    });
    const read=()=>page.evaluate(()=>({
        topic:selectedTopic(),slider:route.slider,
        active:document.querySelector('#topicChoices [aria-pressed=true]')?.dataset.topic||null,
        popup:!!document.querySelector('dialog[open]')
    }));
    async function swipe(direction){
        const {x,y,width,height}=await page.locator('#topicViewport').boundingBox();
        const start=x+width*(direction===1?.85:.15),row=y+height*.25;
        await touch('touchStart',start,row);
        for(let i=1;i<=5;i++)await touch('touchMove',start-direction*width*.13*i,row);
        await touch('touchEnd');
    }
    const selected=(topic,slider)=>({topic,slider,active:topic,popup:false});
    async function reopen(topic,slider){
        // В том числе старые записи, где хранилась последняя просмотренная страница.
        assert.ok(await page.evaluate(()=>StorageManager.saveLocal()));
        await page.reload();
        await page.tap('#blGo.ready');
        await page.waitForSelector('#startBtn:visible');
        assert.deepEqual(await read(),selected(topic,slider));
    }
    try{
        assert.deepEqual(await read(),selected('all',0));
        await swipe(1);
        assert.deepEqual(await read(),{...selected('all',1),active:null});
        // Касание во время доводки. Отдельный click после pointerup приходит не всегда.
        const geo=page.locator('#topicChoices [data-topic="geo"]');
        await page.waitForFunction(()=>{
            const b=document.querySelector('#topicChoices [data-topic="geo"]').getBoundingClientRect();
            return b.right<innerWidth;
        });
        const b=await geo.boundingBox();
        await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);
        assert.deepEqual(await read(),selected('geo',1));
        await geo.tap();
        await page.tap('#goalsDialog[open] .win-x');
        await swipe(-1);
        assert.deepEqual(await read(),{...selected('geo',0),active:null});
        await reopen('geo',1);
        await swipe(-1);
        await page.tap('#topicChoices [data-topic="all"]');
        assert.deepEqual(await read(),selected('all',0));
        await swipe(1);
        await reopen('all',0);
    }finally{
        await cdp.detach();
    }
};
