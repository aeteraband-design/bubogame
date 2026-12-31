// Одноразовый профиль после пропуска урока и закрытия подсказки.
// await require('./tests/check-flight-wallet.cjs')(page)
module.exports=async function checkFlightWallet(page){
    const original=await page.evaluate(()=>goalMotion.matches);
    try{
        await page.emulateMedia({reducedMotion:'no-preference'});
        const report=await page.evaluate(async()=>{
            const check=(v,why)=>{if(!v)throw Error(why)};
            check(!gameActive&&!tutorialSession&&!BuboStorage.stopped&&pfGet()?.tutorialSkipped&&
                !FlightAttempts.occupied().length&&!PG.xp,'Нужен новый профиль');
            const wait=ms=>new Promise(r=>setTimeout(r,ms));
            const shown=()=>Number(document.getElementById('walletTotal').textContent.replace(/\s/g,''));
            const flies=()=>[...document.querySelectorAll('.wallet-flight')];
            const empty=()=>!document.querySelector('.wallet-flight,.wallet-trail,.wallet-glow');
            // WebKit может завершить кадр позже таймера. До следующей монеты
            // ждём также исчезновения следа и вспышки предыдущего подбора.
            const settled=async()=>{
                const until=performance.now()+3000;
                while(!empty()&&performance.now()<until)await wait(20);
                check(empty(),'Остались частицы');
            };
            const tap=()=>{
                container.inert=false;
                startOrResumeFlight(selectedTopic());
                handleTap({keyboard:true});
                check(gameActive&&!waitingFirstTap,'Не начался полёт');
                // Останавливаем автопрокрутку, подбор выполняют обычные шаги игры.
                container.inert=true;dtMult=1;
            };
            await qzLoadBank();
            tap();
            const report={};
            const main=document.querySelector('#normalCoins i');
            const icon=document.querySelector('#skyPanel .sky-earned i');
            const total=()=>Number(document.getElementById('skyCoins').textContent.replace(/\s/g,''));
            const oldCoins=n=>{coinsSet(n);FlightWallet.sync();check(shown()===n,'Стартовый баланс '+n)};
            oldCoins(1234567);
            oldCoins(9996);
            applySecretChange(5);
            await Promise.resolve();
            check(empty()&&shown()===10001&&coinsGet()===10001,'Кубик на земле');
            applySecretChange(-5);
            await Promise.resolve();
            check(empty()&&shown()===9996&&coinsGet()===9996,'Штраф кубика');
            const state=FlightRing.state();
            state.skyDone=0;state.queue.length=0;
            pipes.length=items.length=0;
            collected.points.coins=196;
            collected.points.peak=collected.question=SkyFlight.goal(1);
            SkyFlight.transition();
            check(state.sky?.phase==='gate'&&empty()&&shown()===9996,'Ворота подъёма');
            state.sky.x=owl.x+40;
            SkyFlight.transition();
            check(state.sky.phase==='up'&&empty(),'Лишние эффекты при взлёте');
            const phase=name=>{
                const k=SkyFlight.current();
                k.phase=name;k.t=0;
                SkyFlight.hud(k);
            };
            for(let i=0;i<600&&state.sky.phase!=='ready';i++)SkyFlight.transition();
            check(state.sky.phase==='ready'&&SkyFlight.tap(),'Полёт над облаками');
            check(state.sky.pickedCoins===0&&total()===0,'В новый подъём перенесён прежний доход');
            state.sky.pickedCoins=96;
            SkyFlight.hud();
            await wait(570);
            check(!main.getClientRects().length&&icon.getClientRects().length&&total()===96,'Счётчик в небе');
            const step=()=>{
                for(let i=0;i<8;i++)updateFlightItems(0,0);
                SkyFlight.hud();
            };
            const credit=(n,burst=true)=>{
                items.push({type:'coin',coins:n,sky:true,x:owl.x,y:owl.y,baseY:owl.y,radius:14,floatOffset:-frame*.07});
                updateFlightItems(0,0);
                SkyFlight.hud();
                if(burst)step();
            };
            credit(4,false);
            check(document.querySelector('.coin-pickup')?.textContent.includes('+4')&&!document.querySelector('.sky-earned span').textContent.includes('+'),'Номинал в подсказке');
            await Promise.resolve();
            check(coinsGet()===10000&&total()===96&&collected.points.coins===200&&state.sky.pickedCoins===100,'Зачисление до вылета');
            step();
            check(flies().length===1,'Ожидалась одна дуга');
            const node=flies()[0],arc=node.getAnimations()[0];
            holdFlight(true);
            // Убралась панель браузера, пока монета на полпути к счётчику.
            const saved=container.style.cssText, height=container.clientHeight;
            const relativeY=el=>{
                const r=el.getBoundingClientRect();
                return r.top+r.height/2-container.getBoundingClientRect().top;
            };
            try{
                arc.currentTime=220;
                const at=relativeY(node),goal=relativeY(icon);
                container.style.setProperty('height',height-80+'px','important');
                resize();
                await wait(550);
                check(Math.abs(relativeY(icon)-goal)>40,'Не изменилась высота поля');
                check(node.isConnected&&Math.abs(relativeY(node)-at)<1,'Скачок монеты при смене высоты');
            }finally{
                container.style.cssText=saved;
                resize();
            }
            check(arc.playState==='paused'&&total()===96,'Пауза не удержала прилёт');
            holdFlight(false);
            await arc.finished;
            await wait(36);
            const arrived=node.getBoundingClientRect(),to=icon.getBoundingClientRect();
            const offset=Math.hypot((arrived.left+arrived.right-to.left-to.right)/2,
                (arrived.top+arrived.bottom-to.top-to.bottom)/2);
            report.landingOffset=node.isConnected?offset:null;
            check(!node.isConnected||offset<1.5,'Дуга промахнулась на '+offset);
            check(total()===100&&coinsGet()===10000,'Неверный итог прилёта');
            await settled();
            // После resize замороженный кадр отрисован с нулевым шагом.
            dtMult=1;
            credit(3);credit(6);
            await Promise.resolve();
            check(flies().length===2&&total()===100&&coinsGet()===10009,'Два одновременных подбора');
            coinsAdd(25);
            await Promise.resolve();
            check(total()===100&&state.sky.pickedCoins===109,'Задание изменило подбор или раскрыло летящие монеты');
            await settled();
            check(total()===109&&coinsGet()===10034&&collected.points.coins===209,'Дубли или потеря начислений');
            report.balance=coinsGet();
            credit(3,false);
            phase('unlock');
            check(flies().length===1&&total()===109,'Дуга у карточки');
            phase('question');
            check(empty()&&total()===112&&coinsGet()===10037,'Очистка на открытии вопроса');
            phase('fly');step();
            check(empty()&&total()===112,'Повторный эффект после карточки');
            credit(3);
            returnToHome();
            check(empty(),'Дуга осталась в меню');
            tap();SkyFlight.hud();
            check(total()===115&&SkyFlight.current().pickedCoins===115&&coinsGet()===10040&&!flies().length,'Восстановление после паузы');
            credit(3,false);
            returnToHome();
            tap();SkyFlight.hud();step();
            await Promise.resolve();
            check(empty()&&coinsGet()===10043&&total()===118&&SkyFlight.current().pickedCoins===118,'Повторный подбор из снимка мира');
            return report;
        });
        await page.emulateMedia({reducedMotion:'reduce'});
        await page.waitForFunction(()=>goalMotion.matches);
        report.reduced=await page.evaluate(async()=>{
            const old=coinsGet(),before=SkyFlight.current().pickedCoins;
            items.push({type:'coin',coins:3,sky:true,x:owl.x,y:owl.y,baseY:owl.y,radius:14,floatOffset:-frame*.07});
            for(let i=0;i<9;i++)updateFlightItems(0,0);
            SkyFlight.hud();
            await Promise.resolve();
            if(!goalMotion.matches||document.querySelector('.wallet-flight,.wallet-trail,.wallet-glow')||
                coinsGet()!==old+3||Number(document.getElementById('skyCoins').textContent.replace(/\s/g,''))!==before+3)
                throw Error('Сокращение движения');
            return true;
        });
        await page.emulateMedia({reducedMotion:'no-preference'});
        await page.waitForFunction(()=>!goalMotion.matches);
        const ended=await page.evaluate(async()=>{
            const check=(v,why)=>{if(!v)throw Error(why)};
            const shown=()=>Number(document.getElementById('walletTotal').textContent.replace(/\s/g,''));
            const empty=()=>!document.querySelector('.wallet-flight,.wallet-trail,.wallet-glow');
            items.push({type:'coin',coins:4,sky:true,x:owl.x,y:owl.y,baseY:owl.y,radius:14,floatOffset:-frame*.07});
            for(let i=0;i<9;i++)updateFlightItems(0,0);
            SkyFlight.hud();
            check(!empty(),'Нет эффекта после возврата обычного движения');
            const s=FlightRing.state();
            const k=s.sky;
            check(k.pickedCoins===125&&coinsGet()===10050&&collected.points.coins===225,'Доход первого неба');
            // Вопрос даёт монеты за ответ, отдельные от подобранных в небе.
            k.phase='question';
            SkyFlight.hud();
            const ev={key:s.uid+'/q'+(++s.serial),tour:getDifficultyIndex()+1,lvl:'l',sky:1};
            s.queue.push(ev);
            const q=FlightQuestions.reserve(s,ev);
            FlightQuestions.show(ev);
            const pick=ev.order.indexOf(q.correct);
            check(FlightQuestions.decide(s,ev,pick,ev.ready)&&ev.result.coins>0,'Награда за ответ');
            const paid=coinsGet();
            check(!FlightQuestions.decide(s,ev,pick,ev.ready)&&coinsGet()===paid,'Повторная выплата');
            FlightQuestions.advance(s);SkyFlight.afterCard(s);SkyFlight.hud();
            check(paid>=10050+ev.result.coins&&collected.points.coins===225+ev.result.coins&&
                k.pickedCoins===125&&FlightWallet.skyTotal()===125,'Ответ попал в счётчик подбора');
            // Завершаем подъём обычным спуском. На кошельке только подсказка, без выдачи.
            k.elapsed=59.995;k.cool=0;k.first=k.bonus=1000;
            const coinSound=AudioFX.playCoin;
            let jingles=0;
            AudioFX.playCoin=deposit=>{check(deposit===true,'Сигнал кассы');jingles++};
            try{
                dtMult=1;SkyFlight.advance(k);
                check(k.phase==='down'&&coinsGet()===paid,'Начало спуска');
                for(let i=0;i<160&&s.sky;i++)SkyFlight.transition();
            }finally{AudioFX.playCoin=coinSound}
            check(jingles===1,'Один сигнал зачисления при спуске');
            check(coinsGet()===paid,'Спуск');
            check(!s.sky&&s.skyDone===1&&shown()===paid&&document.querySelector('#normalCoins i').getClientRects().length,
                'При возврате нужен фактический баланс');
            const deposit=()=>document.querySelectorAll('.wallet-deposit');
            await new Promise(resolve=>requestAnimationFrame(resolve));
            check(deposit().length===1&&deposit()[0].textContent.trim().replace(/\s/g,' ')==='+125','Отдельная сумма подбора');
            const motion=deposit()[0].getAnimations()[0];
            const glow=document.getElementById('normalCoins').getAnimations().find(a=>
                a.effect.getKeyframes().some(frame=>frame.filter?.includes('brightness')));
            check(motion&&glow,'Нет движения суммы или подсветки кошелька');
            const prompt=document.getElementById('tapToStartMsg');
            check(flightHeld&&prompt.classList.contains('flight-held')&&!prompt.classList.contains('reading')&&
                document.getElementById('tapToStartLabel').textContent===continueFlightText,'Нет паузы после спуска');
            await new Promise(resolve=>requestAnimationFrame(resolve));
            check(motion.playState==='running'&&glow.playState==='running','Итог не показан при приземлении');
            container.inert=false;
            handleTap({keyboard:true});
            container.inert=true;
            check(!flightHeld&&owl.vy===owl.jump*.6&&FlightQuiz.scale(0)<1,'Нет взмаха с разгоном после спуска');
            FlightWallet.sync();
            check(deposit().length===1&&coinsGet()===paid&&shown()===paid,'Повторный показ или зачисление');
            const afterSky=shown();
            await Promise.all([motion.finished,glow.finished]);
            await new Promise(resolve=>requestAnimationFrame(resolve));
            check(!deposit().length&&coinsGet()===paid&&shown()===paid,'Осталась подсказка или изменилась сумма');
            handleRunFailure('Проверка полёта',{delay:80});
            returnToHome();
            container.inert=false;
            startOrResumeFlight(selectedTopic());
            handleTap({keyboard:true});
            container.inert=true;
            check(gameActive&&!waitingFirstTap&&shown()===afterSky&&coinsGet()===afterSky&&empty(),'Повторный старт');
            return {afterSky,restart:shown()};
        });
        Object.assign(report,ended);
        return report;
    }finally{
        await page.evaluate(()=>{if(container.inert&&gameActive){container.inert=false;returnToHome()}});
        await page.emulateMedia({reducedMotion:original?'reduce':'no-preference'});
    }
};
