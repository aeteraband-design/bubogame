// Чистый профиль с hasTouch после пропуска урока. await require("./check-mobile-recovery.cjs")(page)
const assert=require("node:assert/strict")
module.exports=async function checkRecovery(p){
 await p.evaluate(()=>{
 const card=FlightCard; const q={lvl:'l',question:'Сколько сторон у квадрата?',options:{A:'Две',B:'Четыре',C:'Шесть',D:'Восемь'},correct:'B'}
 const ev={tour:1,blitz:0,order:'ABCD',phase:'ask',prize:5,open:10000,ready:15000,deadline:25000}
 const s={queue:[ev],blitz:{size:5,target:4},blitzRight:3,blitzAsked:4}
 window.picks=[];window.realPick=FlightQuiz.pick;FlightQuiz.pick=i=>picks.push(i)
 card.open();card.question(s,ev,q);card.timer(ev,15100);window.ev=ev
 })
 await p.waitForTimeout(600)
 const opts=p.locator('#fqLayer [data-pick]:visible')
 const n=await opts.count();assert.ok(n>=4)
 for(let i=0;i<n;i++)await opts.nth(i).tap()
 assert.deepEqual(await p.evaluate(()=>picks),await opts.evaluateAll(bs=>bs.map(b=>+b.dataset.pick)))
 await p.evaluate(()=>{
 const b=[...FlightCard.el.querySelectorAll('[data-pick="1"]')].find(e=>e.offsetWidth)
 const r=b.getBoundingClientRect()
 const e=t=>b.dispatchEvent(new PointerEvent(t,{bubbles:true,isPrimary:true,pointerType:'touch',pointerId:8,clientX:r.x+r.width/2,clientY:r.y+r.height/2}))
 e('pointerdown');e('pointercancel');e('pointerup');e('pointerdown');e('pointerup')
 FlightCard.timer(ev,11000);e('pointerdown');e('pointerup')
 FlightCard.close();FlightQuiz.pick=realPick
 })
 let picks=await p.evaluate(()=>window.picks);assert.equal(picks.length,n+1);assert.equal(picks.at(-1),1)
 await p.route('**/assets/figures/studio/**',r=>r.abort())
 let list=await p.evaluate(async()=>{
 let rows=[]
 for(const id of FIGURE_TOPICS){
  const stage=prepareStage(id);await whenFigureVisible(stage)
  const im=stage.node.querySelector('img.figure');rows.push([id,im?.naturalWidth||0])
 }
 return rows})
 assert.ok(list.length);assert.ok(list.every(x=>x[1]))
 await p.unroute('**/assets/figures/studio/**')
 return {buttons:n,figures:list.length}
}
