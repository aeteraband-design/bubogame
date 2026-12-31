// Одноразовый профиль после пропуска урока. Бонус из кубика прилетает во время подсказки.
module.exports=async function checkTopicPulse(page){
    const reduced=await page.evaluate(()=>goalMotion.matches);
    try{
        await page.emulateMedia({reducedMotion:'no-preference'});
        await page.evaluate(async()=>{
            const check=(v,why)=>{if(!v)throw Error(why)};
            check(!gameActive&&pfGet()?.tutorialSkipped&&!FlightAttempts.occupied().length,'Нужен новый профиль');
            route.unlocked=5;
            chooseCity(4,false,'hp');
            startOrResumeFlight(selectedTopic());
            handleTap({keyboard:true});
            const icon=document.getElementById('flightTopicIcon'),ring=icon.parentElement;
            const centered=()=>{
                const r=ring.getBoundingClientRect(),i=icon.getBoundingClientRect();
                check(i.width&&getComputedStyle(icon).display==='grid','Нарушена центровка шляпы');
                check(Math.abs(r.left+r.right-i.left-i.right)<1&&Math.abs(r.top+r.bottom-i.top-i.bottom)<1,'Сдвиг в кольце');
            };
            centered();
            const bonus=applySecretChange(1);
            spawnFlyingArrivalFX(owl.x,owl.y,bonus.target,bonus.label,bonus.color,bonus.icon);
            showHazardHint({key:'monkey',x:width*.74,y:height*.32});
            check(flightHeld&&!ring.getAnimations().length,'Пульсация до прилёта');
            const deadline=performance.now()+3000;
            while(!ring.getAnimations().length&&performance.now()<deadline)await new Promise(r=>setTimeout(r,16));
            centered();
            const pulse=ring.getAnimations()[0];
            check(pulse,'Нет пульсации при прилёте');
            const rock=icon.getAnimations().find(a=>a.effect.getKeyframes().some(k=>k.rotate==='15deg'));
            check(rock,'Нет покачивания у значка темы');
            await Promise.all([pulse.finished,rock.finished]);
            centered();
            holdFlight(false);
            FlightRing.launch(owl.x,owl.y,collected.points.peak);
            FlightRing.tick(27);
            // Имитируем смещение нижней панели после появления искр.
            const panel=document.getElementById('bottomHud'),original=panel.style.translate;
            try {
                panel.style.translate='11px -23px';
                FlightRing.tick(10);
                const r=ring.getBoundingClientRect();
                const layers=document.querySelectorAll('.route-pickup');
                check(layers.length===2,'Потерян значок или искры');
                for(const layer of layers){
                    const b=layer.getBoundingClientRect();
                    check(Math.hypot(b.x+b.width/2-r.x-r.width/2,b.y+b.height/2-r.y-r.height/2)<3,'Промах мимо кольца');
                }
            } finally { panel.style.translate=original; }
            check(!ring.getAnimations().length,'Кольцо вспыхнуло раньше прилёта');
            check(!icon.getAnimations().length,'Ранний поворот');
            FlightRing.tick(1);
            check(icon.getAnimations().length===1,'Нет поворота при подборе');
            check(ring.getAnimations().length,'Нет вспышки при обычном подборе');
            holdFlight(true);
            centered();
        });
        await page.emulateMedia({reducedMotion:'reduce'});
        await page.waitForFunction(()=>goalMotion.matches&&!document.querySelector('#flightTopic .topic-ring').getAnimations({subtree:true}).some(a=>a.effect.getKeyframes().some(k=>k.rotate==='15deg'||Number(k.scale)===1.16)));
        await page.evaluate(()=>{
            triggerBadgeAnimation('question');
            if(document.querySelector('#flightTopic .topic-ring').getAnimations({subtree:true}).some(a=>a.effect.getKeyframes().some(k=>k.rotate==='15deg'||Number(k.scale)===1.16)))throw Error('Анимация при reduced motion');
        });
    }finally{await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'})}
};
