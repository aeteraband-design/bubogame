// Playwright. Одноразовый профиль с пропущенным уроком. Закрыть после прогона.
module.exports=async function checkMobileTimers(p){
 const wait=ms=>p.waitForTimeout(ms)
 await p.evaluate(async()=>{if(gameActive||!pfGet()?.tutorialSkipped||PG.xp)throw Error("Нужен новый профиль");await qzLoadBank();topicFlight().goalsSeen=true;startOrResumeFlight(selectedTopic());handleTap({keyboard:true})
 const raf=requestAnimationFrame;window.requestAnimationFrame=cb=>cb.name==='gameLoop'?0:raf.call(window,cb)})
 await wait(500)
 const out=[]
 for(const [w,h] of [[440,894],[393,659],[393,852],[320,568],[375,667],[390,844],[412,839],[393,759],[393,852]]){
 await p.evaluate(left=>{
 document.documentElement.classList.toggle('hud-ll',left)
 document.getElementById('topHud').classList.toggle('hud-swap',left)
 },w===440||w===320)
 await p.setViewportSize({width:w,height:h});await wait(300)
 const a=await p.evaluate(()=>{
 draw()
 const rect=n=>{const r=n.getBoundingClientRect();return [r.left,r.top,r.width,r.height].map(x=>+x.toFixed(1))}
 const bar=document.querySelector('#buffBar')
 bar.replaceChildren()
 const list=['shield','drunk','speed'].map((key,i)=>({key,color:['#55dd88','#ffaa55','#ffaa00'][i],text:String(9-i),icon:['fa-shield','fa-wine-glass','fa-bolt'][i]}))
 renderBuffBar(bar,list)
 const tags=Array.from(bar.children)
 const before=tags.map(rect)
 const hearts=rect(document.getElementById('livesContainer'))
 if(document.documentElement.classList.contains('hud-ll')&&
    (Math.abs(before[0][0]-hearts[0])>1 || before[0][1]<hearts[1]+hearts[3]+3))throw Error('Таймер заходит на жизни '+JSON.stringify({hearts,before}))
 const hud=['#topHudStats','#staminaBadge','#bottomHud','#flightTopic .topic-ring'].map(s=>rect(document.querySelector(s)))
 renderBuffBar(bar,[list[2]])
 const after=tags.map(rect)
 const shifts=after.map((r,i)=>Math.abs(r[1]-before[i][1]))
 return {hud,before,after,shifts}
 })

 const [top,feather,bottom,ring]=a.hud
 if(a.before.length!==3||Math.max(...a.shifts)>1||a.before[0][1]<top[1]+top[3]+2||
    Math.abs(top[3]-feather[3])>1||ring[1]<bottom[1]||ring[1]+ring[3]>bottom[1]+bottom[3]+1||
    top[0]<0||top[0]+top[2]>w||bottom[1]+bottom[3]>h+1)throw Error(JSON.stringify({w,h,a}))
 out.push({w,h,...a})
 }
 return out
}
