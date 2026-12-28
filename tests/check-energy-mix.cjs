// Run in a disposable game page after the tutorial.
module.exports=function checkEnergyMix(){
 const check=(v,m)=>{if(!v)throw Error(m)}
 const native=Math.random
 try{
  gameActive=false;route=freshRoute();collected=topicFlight();route.unlocked=5
  items=[];pipes=[];waterReset();infiniteStaminaTime=0
  for(let city=0;city<6;city++){
   chooseCity(city,false,CITIES[city].topics[0])
   check(route.current===city,'city')
   stamina=1
   resetPickupHistory()
   Math.random=()=>.33999
   check(rollPipeItemType(false)==='infinite','critical magic')
   Math.random=()=>.34
   check(rollPipeItemType(false)!=='infinite','magic boundary')
   resetPickupHistory()
   recordPickup('stamina')
   Math.random=()=>.99
   check(['mocktail','drink','icecream'].includes(rollPipeItemType(false)),'repeated feather')
   check(rollPipeItemType(false,true)===null,'water')
   let seed=298193
   Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
   const counts={}
   for(let i=0;i<600;i++){
    const t=rollPipeItemType(false)
    check(t!=='stamina'||lastSpawnedItemType!==t,'streak')
    check(city!==2||t!=='icecream','north')
    check(pickupAllowed(t),'history '+t)
    counts[t]=(counts[t]||0)+1
    recordPickup(t)
   }
   for(const k of ['stamina','infinite','drink','mocktail'])check(counts[k]>0,'missing '+k)
   resetPickupHistory()
   Math.random=()=>0
   recordPickup(null)
   check(rollPipeItemType(true)==='drink','shorten pause')
   for(let i=0;i<7;i++)recordPickup('question')
   check(rollPipeItemType(true)===null,'forced pause')
   resetPickupHistory();recordPickup('drink');recordPickup('mocktail')
   check(energyTreat()===null,'two risky items')
  }
  return true
 }finally{Math.random=native}
}
