const flapColors = ['#A855F7','#C084FC','#E9D5FF','#782CE9'];

function spawnFlapParticles(x, y, flapKind, list) {
    if (flapKind) {
        // 'both' — замёрзшая и пьяная одновременно: вылетают и снежинки, и пузырьки (по 3 каждого)
        const kinds = flapKind === 'both' ? ['snow', 'bubble'] : [flapKind], per = flapKind === 'both' ? 3 : 4;
        for (const kd of kinds) {
            for (let i = 0; i < per; i++) {
                list.push({ kind: kd, x: x - 14 - Math.random() * 6, y: y + 7 + Math.random() * 6,
                    vx: -1.0 - Math.random() * 1.4, vy: 0.4 + Math.random() * 1.1, alpha: 0.75, decay: 0.038,
                    size: kd === 'snow' ? (3.4 + Math.random() * 2.8) : (2.4 + Math.random() * 2.8), grow: kd === 'bubble' ? 0.02 : 0,   // крупнее и разного размера
                    angle: Math.random() * Math.PI, vAngle: (Math.random() - 0.5) * 0.12 });
            }
        }
        return;
    }
    for (let i = 0; i < 4; i++) {
        const col = flapColors[i % flapColors.length];
        const isMote = i===0;
        list.push({
            x: x - 14 - Math.random() * 6,
            y: y + 7 + Math.random() * 6,
            vx: -0.75 - Math.random() * 1.05,   // обычные кружочки разлетаются ближе к сове
            vy: 0.3 + Math.random() * 0.8,
            color: col,
            alpha: 0.75,
            size: isMote ? 3.2 : 4.0,
            decay: 0.038,
            grow: isMote ? 0 : 0.04,
            isStar: isMote,
            isWisp: !isMote
        });
    }
}

// Постоянные градиенты совы (в её собственных координатах): создаются один раз, а не на каждый кадр

function mkGrad(kind, a, stops) {
    const g = kind === 'r' ? ctx.createRadialGradient(a[0], a[1], a[2], a[3], a[4], a[5]) : ctx.createLinearGradient(a[0], a[1], a[2], a[3]);
    for (const st of stops) g.addColorStop(st[0], st[1]);
    return g;
}
const DRUNK_EYE_ORBIT_SPEED = 0.17;
let tutorialDrunkEyePhase = 0;
// Центр рисунка и радиус щита общие для отрисовки и контакта с паутиной.
const OWL_CX = -1.1, OWL_CY = 2.7;
function owlSandLean(){
    return gameActive && citySand() && shieldTime<=0 && currentFreezeFactor<.01
            ? stormSmooth(.12,1,stormCover)*(.105+.044*Math.sin(routeClock*2.7)+.018*Math.sin(routeClock*13)) : 0;
}
function owlBodyScale(shz) {
    return 1.29 * (1 + 0.16 * easeFactor(currentOvereatFactor)) * (shz ? (1 - 0.2 * shz.depthBack + 0.06 * shz.depthFront) : 1);
}
// Два мигания и восстановление яркости перед разрывом. Фаза зависит от остатка
// времени щита, поэтому при паузе или восстановлении не перескакивает.
function shieldOpacity(left,still){
    if(left>=120)return 1;
    if(left<=0)return 0;
    const tail=Math.min(1,left/19);
    const fade=tail*tail*(3-2*tail);
    if(still)return fade;
    const pulse=(center,width)=>{
        const x=(left-center)/width;
        return Math.abs(x)<1 ? .5+.5*Math.cos(Math.PI*x):0;
    };
    return 1-.64*pulse(64,17)-.76*pulse(24,13);
}
function owlShieldRadius() {
    return 2.5 + 25 * (1 - .9 * Math.max(0, shieldAppearAnim) / 12);
}
// Рисуем только в полёте. Часы и палитра общие для всех отражений совы.
// Смена позы не влияет на физику, радиус и генератор случайных чисел полёта.
const lastHeartArt = (() => {
    const ink2='#1c083b'
    function shape(g,d,c,w=0){
        let a=new Path2D(d);g.fillStyle=c;g.fill(a);if(w){g.lineJoin='round';g.strokeStyle=ink2;g.lineWidth=w;g.stroke(a)}
    }
    function line(g,d,c,w){g.lineCap='round';g.lineJoin='round';g.lineWidth=w;g.strokeStyle=c;g.stroke(new Path2D(d))}
    function dot(g,x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
    function ramp(g,a,b,...colors){let f=g.createLinearGradient(0,a,0,b);colors.forEach((c,i)=>f.addColorStop(i/(colors.length-1),c));return f}
    function jaw(g, breath) {
        g.save()
        let v=breath, h=1.12+v*1.46,x=15.9-v*.55
        shape(g,'M8 -2 L13 -1 Q12.4 0 13.15 '+(h-.39)+' L8 2Z',ink2,.68)
        shape(g,'M9 -.3 Q12.35 '+(.38+v*.54)+' '+x+' '+h+' Q13.05 '+(h+1.88)+' 9 2Z','#ef690f',.82)
        shape(g,'M8 -3.8 Q14 -4.1 17.1 -.7 Q15.5 -.9 13.6 -.07 Q11 .9 8 .8Z',ramp(g,-3,.5,'#ffb229','#ff6d00'),1)
        line(g,'M11.5 -2.72 Q13 -2.5 14.2 -1.86','#ffe298',.54)
        g.restore()
    }
    function patchHead(g) {
        g.save()
        g.translate(-5.65,-6.6);g.rotate(-.8);g.scale(.69,.69)
        for (const a of [0, Math.PI/2]) {
            g.rotate(a);
            g.beginPath();
            g.roundRect(-4.4,-1.55,8.8,3.1,1);
            g.fillStyle = a ? '#ffe5ae' : '#ffb270';
            g.fill();
            g.strokeStyle = ink2;
            g.lineWidth = .72;
            g.stroke();
            for (const x of [-3,3]) dot(g,x,0,.37,'#cc714c');
        }
        g.restore()
    }
    const scuffs=g=>line(g,'M2.4 7.3L1.4 9.7 M3.8 7.3L2.8 9.7','#e77889',.58)
    function face(g, z, breath, tired) {g.save();g.translate(5.2,-4);g.scale(z,z)
        let k=Math.min(1,Math.max(0,(tired-.72)/.215))
        g.scale(.94,.93-k*.072)
        dot(g,0,0,7.8,ink2)
        g.beginPath();g.arc(0,0,6.72,0,7);g.clip()
        dot(g,0,0,7,ramp(g,-4,3,'#ff848b','#ffe6d9','#ff999e'))
        line(g,'M-7 -1.6 Q-5.8 -.6 -5.2 -.8 L-4.25 -.25 L-3.5 -.45 M-5.2 -.8L-4.75 -1.55 M-6.7 2 L-5.4 1.1 L-4.25 1.1 L-3.65 .55 M-5.4 1.1 L-5.15 .5 M6.8 .2L6 .5L5.65 1.4','#df455c',.23)
        dot(g,1.35,-.1,3.35,'#19092e')
        dot(g,.55,-.84,.96,'#fff')
        dot(g,2.77,.72,.44,'#fff')
        let b=2.15-.6*breath-k*.9,a=-3.6+.8*breath
        let seam=y=>'M-7 '+(y-.55)+' Q-.8 '+(y+1.48)+' 7 '+(y-.35)
        let low=seam(b)
        shape(g,low+' L7 8H-7Z',ramp(g,b,6.6,'#8665db','#4544b8','#30247f'))
        line(g,low,ink2,.66)
        line(g,'M-3.8 3.75 Q-2.7 4.65 -.7 4.75','#9891ec',.5)
        let top=seam(a+(b-a)*k)
        shape(g,top+' L7 -8H-7Z',ramp(g,-7,0,...owlLook.plumage.colors.slice(0,3)))
        line(g,top,ink2,.91)
        line(g,'M-3.9 -4.6 Q-2.7 -5.65 -.8 -5.8',owlLook.plumage.colors[3],.7)
        g.restore()
    }

    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const recoveryFrames = 66, release = .28;
    let age = 0, recovering = 0, patch = null;
    const loose = [];
    const shedding = [12,122,139];
    function reset() { age = recovering = 0; patch = null; loose.length = 0; }

    // Координаты мира и импульс сохраняем один раз, в момент отрыва.
    function shed(i, shake, elapsed) {
        if (still.matches || routeEffects.napping) return;
        const speed = shazamBusy() || speedBoostTime > 0 ? 1.3 : 1;
        const scale = owlBodyScale(SHZ);
        const angle = owl.rotation + (owl.lean || 0);
        const back = (shake ? 14 : 18)*scale;
        loose.push({
            x: owl.x + SHZ.dx - back*Math.cos(angle),
            y: owl.y - 2 - back*Math.sin(angle),
            vx: -(shake ? 2.15 + .18*i : 1.65 + .12*i)*speed,
            vy: Math.max(-.55,Math.min(.55,owl.vy*.12)) + (shake ? .48*(i-1)-.35 : -.28),
            size: (shake ? [.21,.255,.18] : [.23,.25,.17])[i]*scale,
            duration: (shake ? 36 : 49)/speed,
            phase: i*2, spin: i===1 ? -4 : 3.4, elapsed
        });
    }
    function tick(dt) {
        if (!gameActive || waitingFirstTap || tutorialSession) return;
        for (let i=loose.length-1; i>=0; i--) {
            const f = loose[i];
            f.elapsed += dt;
            if (f.elapsed >= f.duration || still.matches) loose.splice(i,1);
        }
        if (lives === .5) {
            const rate = shazamBusy() || speedBoostTime > 0 ? 1.3 : 1;
            const prev = age;
            age += dt * rate;
            for (let i=0; i<shedding.length; i++) {
                const since = (age + 240 - shedding[i]) % 240;
                if (since < age-prev) shed(i,false,since/rate);
            }
            recovering = 0;
            patch = null;
        } else {
            const prev = recovering;
            if (age && lives >= 1 && !still.matches) recovering = recoveryFrames;
            else recovering = Math.max(0, recovering-dt);
            age = 0;
            if (prev > recovering) {
                for (let i=0; i<3; i++) {
                    const at = recoveryFrames*(1-release-i*.055);
                    if (prev > at && recovering <= at) shed(i,true,at-recovering);
                }
            }
            if (!recovering) patch = null;
            else if (!patch && recovering <= recoveryFrames*(1-release)) {
                // Отлепившийся пластырь больше не следует за взмахами совы.
                patch = { x:owl.x + SHZ.dx, y:owl.y, scale:owlBodyScale(SHZ),
                    angle:owl.rotation + (owl.lean || 0), speed:shazamBusy() || speedBoostTime>0 ? 1.25 : 1 };
            }
        }
    }

    function smooth(t, a, b) {
        const v = Math.max(0, Math.min(1, (t-a)/(b-a)));
        return v*v*(3-2*v);
    }
    function recovery() {
        if (lives < 1 || still.matches || (!age && !recovering)) return null;
        const t = age ? 0 : 1 - recovering/recoveryFrames;
        // Приседание, взмах, два затухающих поворота и раскрытие глаз.
        const tuck = smooth(t,0,.17) - smooth(t,.17,.34);
        const flap = smooth(t,.16,.34) - smooth(t,.34,.65);
        const settle = smooth(t,.30,.50) - smooth(t,.50,.73);
        const shake = smooth(t,.18,.32) * (1-smooth(t,.32,.82));
        return {
            t, released: t >= release, injured: t < .55,
            relax: 1-smooth(t,.14,.42),
            blink: smooth(t,.06,.26) * (1-smooth(t,.58,.82)),
            tilt: .13*tuck - .16*flap + .15*shake*Math.sin((t-.35)*Math.PI*8),
            wing: -.22*tuck + .55*flap - .15*settle,
            squash: .06*tuck - .045*flap + .02*settle
        };
    }

    function drawFeather(g, tone = owlLook.plumage.colors) {
        const [light,mid,dark,shine] = tone;
        shape(g,'M0 13 Q-15 0 0 -19 Q8 -12 8 -4 L4 0 L8 -1 Q8 8 0 13',ramp(g,-19,13,light,mid,dark),2.4);
        shape(g,'M-1 18 Q2 5 0 -11 Q5 1 1 18',shine);
    }

    function flyingPatch(g, t) {
        if (!patch) return;
        const u = (t-release)/(1-release);
        if (u<=0 || u>=1) return;
        g.save();
        g.translate(patch.x-owl.x-SHZ.dx - 62*u*patch.speed,
            patch.y-owl.y - 115*u + 150*u*u);
        g.rotate(patch.angle);
        const size = patch.scale*(1 + .26*Math.sin(u*Math.PI));
        g.scale(size,size);
        g.translate(-5.65,-6.6);
        g.rotate(-5.6*u);
        g.translate(5.65,6.6);
        g.globalAlpha *= 1-smooth(u,.57,.97);
        patchHead(g);
        g.restore();
    }

    function pose(heal) {
        const t = frame * Math.PI / 120;
        const breath = .5 + .5 * Math.sin(3*t);
        const blink = Math.max(0, Math.cos(t-3));
        const sleep = routeEffects.sleepiness();
        const strength = heal ? heal.relax : 1;
        return {
            breath,
            lid: Math.max(.665 + .05*Math.sin(3*t) + .285*blink**38, .62 + .315*sleep, heal ? .72 + .215*heal.blink : 0),
            tilt: strength * (.18 + .065*Math.sin(3*t) + .12*blink**14) * (1-routeEffects.perched()),
            wing: strength * (-.34 + .055*Math.sin(t*17))
        };
    }

    function feathers(g) {
        for (const f of loose) {
            const t = f.elapsed, u = t/f.duration;
            // Сопротивление замедляет полёт, лёгкая тяга вниз и покачивание.
            const drift = t*(1-.18*u);
            const flutter = 2.4*(Math.sin(8*u+f.phase)-Math.sin(f.phase));
            g.save();
            g.translate(f.x+f.vx*drift, f.y+f.vy*drift+.005*t*t+flutter);
            g.rotate(-.8+f.phase+f.spin*u+.55*Math.sin(9*u+f.phase));
            g.scale(f.size,f.size);
            g.globalAlpha *= smooth(u,0,.1)*(1-smooth(u,.58,1));
            drawFeather(g);
            g.restore();
        }
    }
    return { drawFeather, jaw, patchHead, scuffs, face, pose, tick, reset, recovery, feathers, flyingPatch };
})();

const owl = {
    x: 90,
    y: 260,
    baseY: 260,
    radius: 25,
    baseRadius: 25,
    drunkOffset: 0,
    vy: 0,
    gravity: 0.26,
    jump: -5.2,
    rotation: 0,
    wing: 0,
    visible: true,
    flap(soft=false, pulseSent=false) {
        if(!pulseSent)Haptics.flap(true);
        const previous=this.vy;
        this.vy = this.jump * ((typeof SHZ !== 'undefined' && SHZ.state === 'active') ? 0.9 : 1);   // в ШАЗАМе взмах мягче — управлять приятнее на скорости
        if (currentFreezeFactor > 0) {
            // замёрзшие крылья слушаются с трудом: взмах слабее и непредсказуемее, сова раскручивается
            const weak = (FlightDice.draw('freeze') < 0.3 ? 0.55 : 0.75) + (!tutorialSession && (route.current===0 || route.current===2) && skRank('cold')>=PF_SK_MAX ? .12 : 0);
            this.vy = this.jump * (1 - (1 - weak) * currentFreezeFactor);
            this.spinVel = Math.max(-0.2, Math.min(0.2, (this.spinVel || 0) + ((FlightDice.draw('spin') - 0.5) * 0.14 + 0.03 * Math.sign(this.spinVel || 1)) * currentFreezeFactor));
        }
        // После паузы первый взмах поднимает примерно на 18 вместо 50 единиц.
        if(soft)this.vy*=.6;
        routeEffects.flap(previous);
        this.wing = 1.0;
        AudioFX.playFlap();

        // взмах тратит силы: чем чаще тапаешь, тем быстрее они уходят; объевшейся и замёрзшей сове каждый взмах даётся тяжелее
        stamina = Math.max(0, stamina - 0.399 * staminaDrainMult() * (1 + 0.5 * currentOvereatFactor + 0.5 * currentFreezeFactor));   // взмах чуть дороже; объевшейся и замёрзшей сове — заметно тяжелее
        updateStaminaHUD();

        // замёрзшая сова роняет снежинки, опьяневшая — пузырьки коктейля; в обычном состоянии — привычные кружочки
        // вылетают так же, как обычные кружочки (то же место, скорость и время жизни) — меняется только вид частиц
        const isSnow = (currentFreezeFactor > 0.3 || (freezeTime > 0 && currentFreezeFactor > 0.05)), isBubble = drunkTime > 0;
        const flapKind = (isSnow && isBubble) ? 'both' : (isSnow ? 'snow' : (isBubble ? 'bubble' : null));
        spawnFlapParticles(this.x, this.y, flapKind, particles);
        if (typeof SHZ !== 'undefined' && SHZ.state === 'active') {
            const wk = 1 - 0.55 * (SHZ.warn || 0);   // к концу ШАЗАМа искры мельче и их меньше
            for (let i = 0; i < (wk > 0.7 ? 3 : 2); i++) particles.push({ x: this.x - 12, y: this.y + 6 + Math.random() * 6, vx: -2 - Math.random() * 1.5, vy: 0.4 + Math.random() * 0.8, color: i ? '#FF9A3C' : '#FFD08A', alpha: 0.85, size: (2.6 + Math.random() * 1.4) * wk, decay: 0.05, isStar: true });
        }
    },
    update() {
        lastHeartArt.tick(dtMult);
        const oe = easeFactor(currentOvereatFactor);
        this.radius = this.baseRadius * (1 + 0.16 * oe);
        if (routeFauna.held()) return;
        if (waitingFirstTap) {
            this.drunkOffset = 0;
            hoverAngle += 0.055 * dtMult;
            this.y = this.baseY + Math.sin(hoverAngle) * 7.5;
            this.rotation = Math.sin(hoverAngle) * 0.05;
            if (this.wing > 0) this.wing -= 0.04 * dtMult;
            return;
        }
        // «Тяжёлая» сова: гравитация сильнее на 30% при переедании
        const fall = this.gravity * (1 + routeEffects.sleepGravity) * (1 + 0.3 * oe) * (1 + 0.15 * currentFreezeFactor + 0.22 * ((typeof STORM !== 'undefined' && STORM.ice) || 0)) * ((typeof SHZ !== 'undefined' && SHZ.state === 'active') ? 0.82 : 1) * dtMult;
        this.vy += fall;
        routeEffects.glide(dtMult,fall);
        this.y += this.vy * dtMult;
        this.rotation = Math.min(0.48, Math.max(-0.38, this.vy * 0.055));
        // Замерзание: сова кувыркается, как брошенная ледышка
        if (freezeTime > 0) {
            this.spinVel = (this.spinVel || 0.07) * Math.pow(0.997, dtMult);
            this.spinAngle = (this.spinAngle || 0) + this.spinVel * dtMult;
        } else if (this.spinAngle) {
            // эффект прошёл — плавно встаёт ровно (к ближайшему полному обороту)
            const target = Math.round(this.spinAngle / (Math.PI * 2)) * Math.PI * 2;
            this.spinAngle += (target - this.spinAngle) * Math.min(1, 0.08 * dtMult);
            this.spinVel = 0;
            if (Math.abs(target - this.spinAngle) < 0.002) this.spinAngle = 0;
        }
        if (this.spinAngle || currentFreezeFactor > 0) {
            this.rotation = this.rotation * (1 - currentFreezeFactor) + (this.spinAngle || 0);
        }

        // Опьянение: сову водит по высоте по синусоиде
        const dr = currentDrunkFactor;
        const off = dr > 0 ? (Math.sin(frame * 0.045) * 20 + Math.sin(frame * 0.11) * 6) * dr : 0;
        this.y += off - this.drunkOffset;
        this.drunkOffset = off;
        if (dr > 0) this.rotation += Math.sin(frame * 0.09) * 0.12 * dr;
        if (this.wing > 0) this.wing -= 0.055 * dtMult;
    },
    advancePose() {
        const shz=typeof SHZ!=='undefined'?SHZ:null;
        // Наклон вперёд: чуть-чуть с каждым уровнем сложности (к Хард+ около 6°) и ещё немного при ускорении (до ~14° вместе)
        {
            let lvl = 0;
            try { lvl = getDifficultyIndex() / Math.max(1, DIFF_LEVELS.length - 1); } catch (e) {}
            const shzOn = typeof shazamBusy === 'function' && shazamBusy();
            const boostOn = (typeof speedBoostTime !== 'undefined' && (speedBoostTime > 0 || shzOn) && gameActive && (currentFreezeFactor || 0) < 0.05) ? (shzOn ? 1.3 : 1) : 0;   // в ШАЗАМе поза ускорения ещё сильнее   // замёрзшая сова застывает как есть: без наклона, взгляда и клюва «вперёд»
            const boostLean = Math.min(0.42, 0.13 + 0.035 * lvl);   // устремление вперёд: сильнее на высоких уровнях, но без перебора
            const leanT = gameActive ? (0.11 * lvl + boostLean * Math.min(1, boostOn) + (shz ? 0.07 * shz.k : 0)) * (1 - (currentFreezeFactor || 0)) : 0;   // в ШАЗАМе сова сильнее устремлена вперёд
            // после ШАЗАМа сова выходит из сильного наклона медленно и плавно (около 1,5 с), а не «выпрямляется» рывком
            if (this.__shzWas && !shzOn) this.shzRelax = 100;
            this.__shzWas = shzOn;
            if (this.shzRelax > 0) this.shzRelax -= dtMult;
            const relax = this.shzRelax > 0 ? 0.022 : 0;
            this.lean = (this.lean || 0) + (leanT - (this.lean || 0)) * Math.min(1, (relax && leanT < this.lean ? relax : 0.05) * dtMult);
            // Прищур повторяет разгон, но не усиливается от позы ШАЗАМа.
            const squint = this.speedSquint || 0;
            const target = boostOn && !shzOn ? .535 : 0;
            this.speedSquint = gameActive ? squint + (target - squint) * Math.min(1, .07 * dtMult) : 0;
            if (!target && this.speedSquint < .001) this.speedSquint = 0;
            this.boostK = (this.boostK || 0) + (boostOn - (this.boostK || 0)) * Math.min(1, (relax && boostOn < this.boostK ? relax : 0.07) * dtMult);
        }
    },
    draw(hat = owlLook.hat.id) {
        if (!this.visible) return;
        ctx.save();
        const shz = (typeof SHZ !== 'undefined') ? SHZ : null;
        if (gameActive && !tutorialSession) lastHeartArt.feathers(ctx);
        ctx.translate(this.x + (shz ? shz.dx : 0), this.y);
        // Эскизы вне полёта продолжают реагировать на состояние меню.
        if(!gameActive)this.advancePose();
        const inFlight = !tutorialSession && (gameActive || (waitingFirstTap && lives === .5 && document.getElementById('startScreen').classList.contains('hidden')));
        const heal = inFlight && lastHeartArt.recovery();
        const hurt = inFlight && (lives === .5 || heal?.injured) ? lastHeartArt.pose(heal) : null;
        if (heal) lastHeartArt.flyingPatch(ctx, heal.t);
        const bodyScale = owlBodyScale(shz);
        ctx.translate(OWL_CX * bodyScale, OWL_CY * bodyScale);
        const sandLean=owlSandLean();
        ctx.rotate((heal?.tilt || 0) + (hurt ? hurt.tilt : 0) + this.rotation + this.lean + sandLean + (gameActive?routeEffects.sway():0));
        if (heal) ctx.scale(1+heal.squash, 1-heal.squash);
        ctx.translate(-OWL_CX * bodyScale, -OWL_CY * bodyScale);
        ctx.scale(bodyScale, bodyScale);
        const seated=gameActive?routeEffects.perched():0;
        // Прижимаем к камню только нижнюю дугу грудки и живота.
        if(seated)ctx.translate(0,2.4*seated);

        if (shz && shz.k > 0.02) {   // ШАЗАМ: тёплое оранжевое свечение вокруг совы
            ctx.save(); ctx.translate(OWL_CX, OWL_CY);
            const gp = 0.85 + 0.15 * Math.sin(frame * 0.2), gR = 34 * gp;
            const gg = ctx.createRadialGradient(0, 0, 6, 0, 0, gR);
            gg.addColorStop(0, 'rgba(255, 196, 120, 0.55)'); gg.addColorStop(0.45, 'rgba(255, 122, 0, 0.28)'); gg.addColorStop(1, 'rgba(255, 122, 0, 0)');
            ctx.globalAlpha = shz.k; ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(0, 0, gR, 0, Math.PI * 2); ctx.fill();
            shazamDrawShieldBolts(22, 1, 0);   // молнии вокруг совы
            ctx.restore();
        }
        const fade=gameActive && SHZ.state==='intro' && SHZ.outgoing ? Math.max(0,1-SHZ.t/24) : 0;
        const shieldVisual=shieldTime || (fade && SHZ.outgoing.shield);
        const featherVisual=infiniteStaminaTime || (fade && SHZ.outgoing.feather);
        if (shieldVisual > 0) {
            // Логотип и примерка рисуют ту же сову, пока полёт стоит на паузе.
            const redShield = typeof badShieldTime === 'number' && badShieldTime > 0 && !tutorialSession &&
                !isFlightPaused && (gameActive || (waitingFirstTap && document.getElementById('startScreen')?.classList.contains('hidden')));
            const auraAlpha=shieldOpacity(shieldVisual,typeof goalMotion!=='undefined'&&goalMotion.matches);

            ctx.save();
            ctx.translate(OWL_CX, OWL_CY); // щит по визуальному центру совы
            ctx.globalAlpha = auraAlpha*(shieldTime?1:fade);

            const shTsec = Math.max(0, (redShield ? BAD_SHIELD_FRAMES - badShieldTime : ADMIN_CFG.shieldSec * 60 - shieldVisual) / 60);
            const numNotches = 14;
            const notchAngle = (Math.PI * 2) / numNotches;
            // круг щита остаётся на месте, а штрихи плавно удлиняются и сжимаются (от коротких до чуть более длинных), цикл около 2.4 секунды
            const arcMax = notchAngle * 0.50 + 0.02, arcMin = notchAngle * 0.50 - 0.07;   // штрихи плавно короче — длиннее   // сжимаются до точки (круглые концы дают точку) и раскрываются обратно
            const notchArc = arcMin + (arcMax - arcMin) * (0.5 + 0.5 * Math.sin(shTsec * Math.PI * 2 / 2.4));
            const rotAngle = frame * 0.028 * (1 + (shz ? 2.2 * shz.shieldK : 0));
            const notchRadius = owlShieldRadius();

            const shK = (shz && shz.shieldK > 0.01) ? shz.shieldK : 0;
            const shCol = redShield ? '#FF394B' : shK ? shazamShieldColor() : '#22C55E';   // в ШАЗАМе щит рыжеет
            drawShieldSphere(notchRadius, shieldDentAng - this.rotation, -this.rotation, shK, shCol, this.rotation + (this.lean || 0), redShield);

            ctx.restore();
        } else if (invulnerableTime > 0 && !window.__noBlink && Math.floor(frame / 5) % 2 === 0) {   // в логотипе меню сова не мигает
            // На переходах в небо игровой кадр остановлен. Не оставляем сову полупрозрачной до тапа.
            const sky = typeof SkyFlight === 'undefined' ? null : SkyFlight.current();
            if (!sky || sky.phase === 'fly') ctx.globalAlpha = 0.4;
        }

        if (featherVisual > 0) {
            ctx.save();
            ctx.translate(OWL_CX, OWL_CY); // свечение пера — по визуальному центру совы
            const totalFeatherTime = ADMIN_CFG.infiniteSec * 60;
            const elapsedFeather = totalFeatherTime - featherVisual;
            let featherFadeMultiplier = 1.0;
            const fadeDuration = 30; // 0.5 секунды на появление и исчезновение
            if (elapsedFeather < fadeDuration) {
                featherFadeMultiplier = elapsedFeather / fadeDuration;
            } else if (featherVisual < fadeDuration) {
                featherFadeMultiplier = featherVisual / fadeDuration;
            }
            featherFadeMultiplier = (infiniteStaminaTime?1:fade)*Math.max(0, Math.min(1, featherFadeMultiplier));

            const glowPulse = (Math.sin(frame * 0.12) + 1) / 2;
            const glowRadius = 24 + glowPulse * 6;

            const glowGrad = ctx.createRadialGradient(0, 0, 8, 0, 0, glowRadius);
            glowGrad.addColorStop(0, 'rgba(204, 251, 255, 0.65)');
            glowGrad.addColorStop(0.5, 'rgba(0, 240, 255, 0.3)');
            glowGrad.addColorStop(1, 'rgba(0, 240, 255, 0)');

            ctx.fillStyle = glowGrad;
            ctx.globalAlpha = (0.6 + glowPulse * 0.4) * featherFadeMultiplier;
            ctx.beginPath();
            ctx.arc(0, 0, glowRadius, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        ctx.save();
        ctx.translate(-8.5, 7.5); ctx.scale(1.04, 1.04); ctx.translate(8.5, -7.5);   // хвостик чуть меньше, чем был
        ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
        ctx.shadowBlur = 2.5;

        const OWL_G = owlFeathers();
        const { ink, spot } = owlLook.plumage;
        const tailGrad = OWL_G.tail || (OWL_G.tail = mkGrad('l', [-8.5, 7.0, -16.5, 13.5], [[0, '#782CE9'], [0.55, '#5216BD'], [1, '#2B0762']]));
        ctx.fillStyle = tailGrad;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.0 / 1.04;   // с учётом масштаба хвоста — контур такой же, как на теле

        ctx.beginPath();
        ctx.moveTo(-8.5, 7.0);
        ctx.quadraticCurveTo(-13.0, 8.5, -16.5, 11.8);
        ctx.quadraticCurveTo(-16.0, 13.5, -13.5, 13.5);
        ctx.quadraticCurveTo(-10.0, 13.0, -6.5, 11.8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = 'rgba(233, 213, 255, 0.33)';
        ctx.lineWidth = 0.9; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-9.03, 8.25);
        ctx.quadraticCurveTo(-11.72, 9.28, -14.01, 11.00);   // вплотную к верхнему контуру хвоста, до края не доходит
        ctx.stroke();
        ctx.restore();

        // Переедание: тело слегка «раздувается» (шире и круглее)
        const puff = easeFactor(currentOvereatFactor);
        const puffX = 1 + 0.08 * puff, puffY = 1 + 0.04 * puff;
        ctx.translate(-3, 3);
        ctx.scale(puffX, puffY);
        ctx.translate(3, -3);
        const bodyGrad = OWL_G.body || (OWL_G.body = mkGrad('r', [-3, -10, 2, -3, -10, 28], [[0, '#9248FB'], [0.5, '#6A20D4'], [1, '#30066B']]));
        ctx.fillStyle = bodyGrad;

        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.0;

        ctx.beginPath();
        owlSmoothClosed(ctx, OWL_BODY_PTS, seated);
        ctx.closePath();
        ctx.fill();
        ctx.lineJoin = 'round';
        ctx.stroke(); 

        ctx.save();
        ctx.strokeStyle = 'rgba(235, 215, 255, 0.85)';
        ctx.lineWidth = 1.0; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(1.14, -13.46);
        ctx.lineTo(3.34, -10.73);   // прямой блик вплотную к контуру хохолка
        ctx.stroke();

        // блик на спине — такой же, как на крыле: тонкая светлая линия с круглыми концами вплотную к контуру, не длинная
        ctx.save();
        ctx.strokeStyle = 'rgba(235, 215, 255, 0.41)';
        ctx.lineWidth = 1.0; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-5.04, -10.82);
        ctx.quadraticCurveTo(-9.37, -8.51, -11.44, -4.50);
        ctx.stroke();
        ctx.restore();


        ctx.restore();

        if (hurt) {
            lastHeartArt.jaw(ctx, hurt.breath);
            ctx.save();
            ctx.translate(0,16);
            ctx.scale(1+.043*hurt.breath,1+.012*hurt.breath);
            ctx.translate(0,-16);
        }
        const breastGrad = OWL_G.breast || (OWL_G.breast = mkGrad('l', [0, -3, 2, 17], [[0, '#FFFFFF'], [0.65, '#FFFDF8'], [1, '#EDE5F8']]));
        ctx.fillStyle = breastGrad;

        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.0;

        ctx.beginPath();
        owlSmoothClosed(ctx, OWL_BREAST_PTS, seated);   // верх грудки скрыт под головой, замыкается прямой линией, как раньше
        ctx.closePath();
        ctx.fill();
        ctx.lineJoin = 'round';
        ctx.stroke(); 

        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 1.0; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(3.5, -1.5);
        ctx.quadraticCurveTo(12.5, 3.0, 9.5, 12.0);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = spot;
        const breastDots = [
            { x: 9.0, y: 4.3, rx: 0.95, ry: 0.65 },     // все точки на ~1 пиксель ближе к правому краю пузика
            { x: 10.2, y: 7.0, rx: 1.05, ry: 0.70 },
            { x: 6.4, y: 6.6, rx: 0.90, ry: 0.60 },
            { x: 9.6, y: 9.6, rx: 1.00, ry: 0.68 },     // третья справа
            { x: 6.0, y: 10.0, rx: 0.88, ry: 0.60 },
            { x: 7.8, y: 12.6, rx: 0.92, ry: 0.62 }
        ];
        breastDots.forEach(dot => {
            ctx.beginPath();
            ctx.ellipse(dot.x, dot.y, dot.rx, dot.ry, 0, 0, Math.PI * 2);
            ctx.fill();
        });

        if (hurt) {
            ctx.restore();
            ctx.save();
            if (heal) ctx.globalAlpha *= heal.relax;
            lastHeartArt.scuffs(ctx);
            ctx.restore();
        }
        const shoes=owlLook.shoes, dressed=!!shoes?.styleNo;
        if(!dressed) OutfitArt.draw(ctx,'pants',owlLook.pants);
        OutfitArt.draw(ctx,'neck',owlLook.neck);
        const footX = 0.5 - 3.1 * (this.boostK || 0);          // обычно лапка чуть левее прежней (0,5 вместо 1,0); при ускорении поджата назад, к левому краю белого овала (-2,6)
        const footBaseY = 17.6 - 2.6 * (this.boostK || 0)*(1-seated) - 2.35*seated;   // …и чуть вверх
        ctx.save();
        // При ускорении лапка остаётся на месте, но передняя часть чуть опускается вперёд (поворот по часовой вокруг задней части)
        const footTurn = 0.22 * (this.boostK || 0), footPivX = footX - 1.1;
        if(!dressed||shoes.styleNo===1){
            ctx.translate(footPivX, footBaseY); ctx.rotate(footTurn);
            if(dressed) ctx.translate(0,1.25*(this.boostK||0));
            ctx.translate(-footPivX, -footBaseY);

            // Лапка сбоку: пальчики смотрят вперёд, по направлению полёта
            ctx.fillStyle = '#FE7600';
            ctx.beginPath();
            ctx.ellipse(footX + 1.6, footBaseY + 0.2, 2.5, 1.05, 0.12, 0, Math.PI * 2);   // передний палец
            ctx.ellipse(footX + 0.9, footBaseY + 0.9, 2.1, 0.95, 0.38, 0, Math.PI * 2);   // второй палец, чуть ниже
            ctx.ellipse(footX - 1.1, footBaseY + 0.4, 1.2, 0.85, -0.2, 0, Math.PI * 2);   // маленький задний палец
            // тонкий тёмный контур, как у всего тела: сначала обводка, поверх заливка — остаётся только внешний край без линий внутри
            ctx.strokeStyle = ink; ctx.lineWidth = 2.0; ctx.lineJoin = 'round';
            ctx.stroke();
            ctx.fill();

            ctx.fillStyle = '#FFB870';
            ctx.beginPath();
            ctx.ellipse(footX + 0.9, footBaseY - 0.15, 1.1, 0.4, 0.12, 0, Math.PI * 2);   // блик
            ctx.fill();

            ctx.fillStyle = '#7A2C00';
            ctx.beginPath();
            ctx.arc(footX + 4.0, footBaseY + 0.55, 0.45, 0, Math.PI * 2);                  // коготки
            ctx.arc(footX + 2.8, footBaseY + 1.75, 0.42, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
        if(dressed){
            const speed=this.boostK||0;
            ctx.save();ctx.translate(footPivX,footBaseY);ctx.rotate(footTurn);
            ctx.translate(1.55,shoes.styleNo===1?.26+1.25*speed:.75+1.59*speed);
            OutfitArt.draw(ctx,'shoes',shoes);
            ctx.restore();
            OutfitArt.draw(ctx,'pants',owlLook.pants);
        }

        // конец «раздутого» тела: снимаем только масштаб, остальные настройки рисования не трогаем
        ctx.translate(-3, 3); ctx.scale(1 / puffX, 1 / puffY); ctx.translate(3, -3);
        ctx.save();
        if (hurt && !heal?.released) lastHeartArt.patchHead(ctx);
        const armId=owlLook.glasses.id
        // Дужки обычных очков проходят за чашкой гарнитуры. У «Курсора» есть отдельный профиль.
        const behindCup=hat==='treasure-all'&&armId!=='clear'&&armId!=='treasure-internet'
        const layered=behindCup||['treasure-games','treasure-memes','treasure-geometry'].includes(armId)
        const split=behindCup?-3.45:armId==='treasure-geometry'?-5.75:-5.05
        if(layered&&hat!=='academic'){
            const z=(gameActive && routeEffects.active()===4 ? 1.17 : 1) * .9 * (0.95 + 0.05 * puff) * (1 - 0.07 * (this.boostK || 0) * (1 - (currentFreezeFactor || 0)))
            ctx.save();ctx.translate(5.2,-4);ctx.scale(z,z);ctx.translate(-5.2,4)
            ctx.beginPath();ctx.rect(-40,-30,40+split,60);ctx.clip();drawOwlGlasses(ctx,armId);ctx.restore()
        }
        ctx.translate(-4.0, 1.5);
        const wingAng = -.12*seated + 0.52 * Math.max(0, this.wing) + (waitingFirstTap ? Math.sin(hoverAngle * 2) * 0.05 : 0) - 0.16 * (this.boostK || 0);   // при ускорении крыло машет под углом, отведено назад
        ctx.rotate((heal?.wing || 0) + (hurt ? hurt.wing : 0) + wingAng + sandLean*(.68+Math.sin(routeClock*19)));
        ctx.translate(5.0, -1.0); ctx.rotate(-0.1); ctx.translate(-5.0, 1.0);   // крыло чуть опущено слева (естественнее): поворот вокруг плеча

        const wingGrad = OWL_G.wing || (OWL_G.wing = mkGrad('l', [6, -4, -22, 4], [[0, '#7C2CE8'], [0.5, '#5216AC'], [1, '#2E0868']]));
        ctx.fillStyle = wingGrad;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.0 / 1.02;   // контур такой же тонкий, как на теле
        ctx.save();
        ctx.translate(-5.0, 0.8); ctx.scale(1.016, 1.03); ctx.translate(5.0, -0.8);   // крыло чуть шире по краю — внешний силуэт остаётся прежним
        ctx.beginPath();
        // гладкий контур крыла без изломов (плавно у «подмышки»)
        ctx.moveTo(5.0, -3.6);
        ctx.bezierCurveTo(-1.5, -5.0, -10.5, -2.6, -15.2, 1.0);
        ctx.bezierCurveTo(-16.4, 2.0, -15.4, 3.5, -13.4, 3.9);
        ctx.bezierCurveTo(-8.8, 5.0, -3.5, 6.6, 1.2, 5.6);
        ctx.bezierCurveTo(4.6, 4.9, 6.6, 2.4, 6.5, -0.4);
        ctx.bezierCurveTo(6.5, -1.6, 6.3, -3.32, 5.0, -3.6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        const innerWingGrad = OWL_G.innerWing || (OWL_G.innerWing = mkGrad('l', [3, -2, -10, 2], [[0, '#9A46FF'], [0.55, '#6F1CDA'], [1, '#450F96']]));
        ctx.fillStyle = innerWingGrad;
        ctx.beginPath();
        ctx.moveTo(3.6, -2.3);
        ctx.bezierCurveTo(-1.5, -3.3, -7.5, -1.6, -11.0, 1.4);
        ctx.bezierCurveTo(-7.0, 3.6, -2.0, 4.1, 1.8, 3.4);
        ctx.bezierCurveTo(4.4, 2.9, 4.8, 0.6, 4.5, -0.9);
        ctx.bezierCurveTo(4.3, -1.8, 4.1, -2.1, 3.6, -2.3);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(235, 215, 255, 0.68)';
        ctx.lineWidth = 1.0; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(3.60, -2.91);
        ctx.quadraticCurveTo(-4.84, -3.66, -12.59, 0.47);   // вплотную к верхнему контуру крыла
        ctx.stroke();

        ctx.strokeStyle = ink + 'B3';
        ctx.lineWidth = 1.0; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-0.8, 0.5); ctx.lineTo(-9.5, 2.0);
        ctx.moveTo(0.8, 2.3);  ctx.lineTo(-6.8, 3.2);
        if(owlLook.plumage.collection)collectionGear.wing(ctx,owlLook.plumage.collection);
        else ctx.stroke();
        ctx.restore();

        // Клюв чуть меньше (масштаб от основания у лица)
        if (!hurt) {
            const beakK = 0.78;
            // при ускорении клюв поворачивается от основания так, чтобы смотреть вперёд по горизонтали, как и глаза
            const boostEff = (this.boostK || 0) * (1 - (currentFreezeFactor || 0));   // ускорение без заморозки: при льде все «вперёд»-эффекты плавно сходят на нет
            const beakT = 0;   // клюв при ускорении больше не поворачивается — всегда как обычно (без косяков при заморозке)   // клюв полностью выравнивается вперёд — смотрит по горизонтали, как глаза
            this.beakAimS = (this.beakAimS || 0) + (beakT - (this.beakAimS || 0)) * Math.min(1, 0.12 * dtMult);   // и плавно, без рывков
            const beakAim = this.beakAimS;
            ctx.save();
            ctx.translate(0.45 * puff, -0.35 * puff);   // при переедании голова чуть крупнее — клюв сдвигается за её краем, и его контур не наезжает на белую грудку
            ctx.translate(11.5, -0.8); ctx.rotate(beakAim); ctx.scale(beakK, beakK); ctx.translate(-11.5, 0.8);
            const beakGrad = OWL_G.beak || (OWL_G.beak = mkGrad('l', [11.5, -3.4, 18, 1.8], [[0, '#FE881C'], [0.5, '#FE7600'], [1, '#D95B00']]));
            ctx.fillStyle = beakGrad;
            ctx.beginPath();
            ctx.moveTo(11.2, -4.0);                           // основание у мордочки чуть шире
            ctx.quadraticCurveTo(15, -3.3, 18.3, -0.6);
            ctx.quadraticCurveTo(14.6, 1.8, 11.2, 2.4);
            ctx.closePath();
            ctx.fill();
            // тонкий контур клюва в тон контуру тела (без линии у основания, где клюв примыкает к голове)
            ctx.strokeStyle = ink; ctx.lineWidth = 1.0 / beakK; ctx.lineJoin = 'round'; ctx.lineCap = 'butt';   // без круглых концов у основания — не налезает на контур
            ctx.beginPath();
            ctx.moveTo(11.2, -4.0);
            ctx.quadraticCurveTo(15, -3.3, 18.3, -0.6);
            ctx.quadraticCurveTo(14.6, 1.8, 11.2, 2.4);
            ctx.stroke();

            ctx.strokeStyle = '#FFD29D';
            ctx.lineWidth = 1.0; ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(11.94, -2.58);
            ctx.quadraticCurveTo(13.58, -2.16, 15.13, -1.30);   // вплотную к верхнему контуру клюва, повторяет его изгиб, не доходит до кончика
            ctx.stroke();
            ctx.restore();

        }
        if (hat===owlLook.hat.id && (owlLook.hat.styleNo||hat==='cap')) OutfitArt.draw(ctx,'hat',owlLook.hat);
        else if (hat === 'bare') drawOwlHair(ctx, owlLook.hair);
        else if (hat !== 'dj' && hat !== 'treasure-music') drawOwlHat(ctx, hat);
        // Глаз целиком (обводка, белок, зрачок) чуть меньше обычного; при переедании плавно вырастает до прежнего размера
        // У профессора в логотипе своя оправа. Выбор игрока остаётся прежним.
        const glasses = hat === 'academic' ? 'professor' : owlLook.glasses.id;
        const lensScale = glasses === 'clear' ? 1 : .9;
        ctx.save();
        const eyeS = (gameActive && routeEffects.active()===4 ? 1.17 : 1) * lensScale * (0.95 + 0.05 * puff) * (1 - 0.07 * (this.boostK || 0) * (1 - (currentFreezeFactor || 0)));   // при ускорении глаз чуть меньше (плавно, гаснет при заморозке)
        if (hurt) {
            lastHeartArt.face(ctx, lensScale, hurt.breath, Math.max(hurt.lid, .62 + .17*this.speedSquint));
        } else {
            const sleepy=gameActive?routeEffects.sleepiness():0;
            const close=Math.max(heal?.blink || 0, sleepy*sleepy*(3-2*sleepy), routeEffects.napping?0:this.speedSquint*(1-(currentFreezeFactor||0)));
            // Веки движутся внутри контура глаза.
            ctx.translate(5.2,-4);
            ctx.scale(eyeS*(1-.12*close),eyeS*(1-.16*close));
            ctx.translate(-5.2,4);
            ctx.fillStyle = ink;
            ctx.beginPath(); ctx.arc(5.2, -4.0, 7.8, 0, Math.PI * 2); ctx.fill();

            ctx.fillStyle = '#FFF8E1';
            ctx.beginPath(); ctx.arc(5.2, -4.0, 6.7, 0, Math.PI * 2); ctx.fill();

            // Опьянение: зрачок вместе с бликами двигается по орбите внутри белка
            const eyeAng = frame * DRUNK_EYE_ORBIT_SPEED + tutorialDrunkEyePhase;
            // При ускорении зрачок смотрит строго вперёд (по горизонтали экрана), даже когда сова наклонена вниз/вверх:
            // его цель задаётся в мировых координатах и пересчитывается обратно в систему совы
            const gazeT = (this.rotation || 0) + (this.lean || 0), gb = (this.boostK || 0) * (1 - (currentFreezeFactor || 0));
            const cgT = Math.cos(-gazeT), sgT = Math.sin(-gazeT);
            const tgtX = 1.4 + 0.7 * gb, tgtY = 0.0;                // мировая цель: ровно на уровне центра белка и чуть правее — взгляд вперёд, с запасом от контура (не сливается с краем)
            const locX = (1 - gb) * 1.4 + gb * (cgT * tgtX - sgT * tgtY);
            const locY = (1 - gb) * -0.2 + gb * (sgT * tgtX + cgT * tgtY);
            // Зрачок вращается по орбите только при опьянении (в том числе и замёрзшей пьяной сове); просто замёрзшая — глаз неподвижен
            const orbitK = currentDrunkFactor;
            const eyeDx = (Math.cos(eyeAng) * 1.6 - 1.4) * orbitK + (locX - 1.4);
            const eyeDy = (Math.sin(eyeAng) * 1.6 + 0.2) * orbitK + (locY + 0.2);
            // Переедание: чуть-чуть увеличивается только чёрный зрачок с бликами («глаза навыкате»)
            const eyeK = gameActive && routeEffects.startled ? 1.17 : 1;
            const pcx = 6.6 + eyeDx, pcy = -4.2 + eyeDy + (routeEffects.landing?1.45:0);
            ctx.translate(pcx, pcy); ctx.scale(eyeK, eyeK); ctx.translate(-pcx, -pcy);
            ctx.fillStyle = '#150226';
            ctx.beginPath(); ctx.arc(6.6 + eyeDx, -4.2 + eyeDy, 3.7, 0, Math.PI * 2); ctx.fill();

            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath(); ctx.arc(5.6 + eyeDx, -5.6 + eyeDy, 1.3, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(8.0 + eyeDx, -3.2 + eyeDy, 0.75, 0, Math.PI * 2); ctx.fill();
            if(gameActive)routeEffects.spiral(5.2,-4);
            ctx.translate(pcx, pcy); ctx.scale(1 / eyeK, 1 / eyeK); ctx.translate(-pcx, -pcy); // конец увеличенного зрачка
            if(close>0){
                ctx.save();ctx.translate(5.2,-4);
                ctx.beginPath();ctx.arc(0,0,6.72,0,2*Math.PI);ctx.clip();
                // Верхнее веко опускается первым, нижнее догоняет его перед закрытием.
                const top=-7.6+8.25*close, bottom=7.6-7.05*close*close;
                // Свет сверху и тёмная нижняя кромка повторяют оперение.
                const lid=ctx.createRadialGradient(-2,-6,1,-2,-6,14);
                lid.addColorStop(0,'#A261FF');lid.addColorStop(.54,'#8036ED');lid.addColorStop(1,'#5316A8');
                ctx.fillStyle=lid;
                ctx.beginPath();ctx.moveTo(-7,-8);ctx.lineTo(-7,top);
                ctx.lineTo(7,top);ctx.lineTo(7,-8);ctx.fill();
                ctx.beginPath();ctx.moveTo(-7,8);ctx.lineTo(-7,bottom);
                ctx.lineTo(7,bottom);ctx.lineTo(7,8);ctx.fill();
                ctx.save();ctx.beginPath();ctx.rect(-7,-8,14,8+top);ctx.clip();
                ctx.beginPath();ctx.arc(0,0,5.85,3.76,4.63);
                ctx.strokeStyle='#EBD7FFBD';ctx.lineCap='round';ctx.lineWidth=1;ctx.stroke();
                ctx.restore();
                ctx.lineWidth=1.05;ctx.strokeStyle=ink;
                ctx.beginPath();ctx.moveTo(-7,top);ctx.lineTo(7,top);ctx.stroke();
                ctx.restore();
            }
        }
        ctx.restore();
        // Чашка лежит на краю глаза, но за оправой. Её размер не зависит от масштаба глаза.
        if(hat==='find-space'){
            if(ctx.maskId===hat)rareMask.stamp(ctx,'visor',g=>uniqueArt.visor(g));
            else uniqueArt.visor(ctx);
        }
        if(owlLook.neck?.bow) OutfitArt.draw(ctx,'neck',owlLook.neck,true);
        if (hat === 'dj'||hat === 'treasure-music') drawHeadphones(ctx, glasses, eyeS,hat);
        if (glasses !== 'clear') {
            ctx.save();
            ctx.translate(5.2, -4); ctx.scale(eyeS, eyeS); ctx.translate(-5.2, 4);
            if(layered&&hat!=='academic'){ctx.beginPath();ctx.rect(split-.08,-30,50,60);ctx.clip()}
            drawOwlGlasses(ctx, glasses);
            ctx.restore();
        }

        // Замерзание: сова в ледяной корочке и с сосулькой на клюве
        if (currentFreezeFactor > 0.01) {
            const fz = currentFreezeFactor;
            ctx.save();
            ctx.globalAlpha = fz;
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';            // грани льда
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(-12, -14); ctx.lineTo(-6, -17);
            ctx.moveTo(-15, -6); ctx.lineTo(-10, -12);
            ctx.moveTo(9, 14); ctx.lineTo(14, 9);
            ctx.stroke();
            ctx.fillStyle = '#FFFFFF';                                  // искорки инея
            [[-9, -16, 1.1], [13, -12, 0.9], [-16, 4, 0.8], [6, 17, 0.9]].forEach(([sx, sy, sr]) => {
                ctx.beginPath(); ctx.arc(sx, sy, sr * (0.7 + 0.3 * Math.sin(frame * 0.2 + sx)), 0, Math.PI * 2); ctx.fill();
            });
            const icG = ctx.createLinearGradient(14.3, 0.3, 14.3, 6.5);  // сосулька под клювом
            icG.addColorStop(0, '#FFFFFF'); icG.addColorStop(1, 'rgba(125, 211, 252, 0.9)');
            ctx.fillStyle = icG;
            ctx.beginPath();
            ctx.moveTo(13.2, 0.6); ctx.lineTo(15.4, 0.4); ctx.lineTo(14.5, 0.5 + 6.0 * fz);
            ctx.closePath(); ctx.fill();
            // в дождь или под струёй «Водонапора» замёрзшая сова обрастает льдом
            const cloudIce=typeof SkyFlight==='undefined'?0:SkyFlight.current()?.cloudIce||0;
            const ice=Math.min(1,(typeof STORM==='undefined'?0:STORM.ice||0)+cloudIce);
            const P = (typeof OWL_BODY_PTS !== 'undefined') ? OWL_BODY_PTS.p : null;
            if (ice > 0.02 && P) {
                // Лёд облепляет сову целиком: льдинки-треугольники разных ледяных оттенков, под разными углами,
                // по всему телу и по краю; чем дольше сова мокрая на морозе, тем их больше (до ~80 штук)
                if (!this._iceSlots3) {
                    const s = []; let seed = 41; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
                    const n = P.length, inside = (x, y) => { let c = false; for (let i = 0, j = n - 1; i < n; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
                    const COL = [['#F4FBFF', '#C9E9FF'], ['#BFE3FF', '#8CC8F2'], ['#D9F2FF', '#9FD7F0'], ['#E2E4FF', '#AEB7F2'], ['#C8F4F0', '#86D3D8'], ['#A9D4F7', '#6FAEE3']];
                    let guard = 0;
                    while (s.length < 46 && guard++ < 4000) {   // внутри тела (глаз не закрываем)
                        const x = -15 + rnd() * 28, y = -15.5 + rnd() * 33;
                        if (!inside(x, y) || Math.hypot(x - 5.2, y + 4) < 6.8) continue;
                        s.push({ x, y, a: rnd() * 6.283, L: 1.0 + rnd() * 1.5, k1: 0.6 + rnd() * 0.5, k2: 0.5 + rnd() * 0.6, d: 1.8 + rnd() * 1.6, c: COL[Math.floor(rnd() * COL.length)] });
                    }
                    for (let k = 0; k < 34; k++) {   // по краю — торчат наружу
                        const t = (k + rnd() * 0.8) / 34 * n, i0 = Math.floor(t) % n, i1 = (i0 + 1) % n, f = t - Math.floor(t);
                        const x = P[i0][0] + (P[i1][0] - P[i0][0]) * f, y = P[i0][1] + (P[i1][1] - P[i0][1]) * f;
                        let nx = -(P[i1][1] - P[i0][1]), ny = P[i1][0] - P[i0][0]; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
                        if (nx * (x + 1) + ny * (y - 3) < 0) { nx = -nx; ny = -ny; }
                        s.push({ x: x + nx * 0.6, y: y + ny * 0.6, a: Math.atan2(ny, nx) + (rnd() - 0.5) * 1.4, L: 1.4 + rnd() * 1.4, k1: 0.45 + rnd() * 0.3, k2: 0.45 + rnd() * 0.3, d: 2.4 + rnd() * 1.2, c: COL[Math.floor(rnd() * COL.length)], edge: 1 });
                    }
                    for (let k = s.length - 1; k > 0; k--) { const q = Math.floor(rnd() * (k + 1)); [s[k], s[q]] = [s[q], s[k]]; }
                    this._iceSlots3 = s;
                }
                const S = this._iceSlots3, cnt = S.length * ice;
                for (let k = 0; k < S.length && k < cnt; k++) {
                    const sl = S[k], gr = Math.min(1, (cnt - k) * 1.5), L = sl.L * (0.35 + 0.65 * gr);
                    ctx.save(); ctx.translate(sl.x, sl.y); ctx.rotate(sl.a);
                    // треугольник: острая вершина вперёд, две задние — под разными углами
                    const ax = L, ay = 0, bx = -L * 0.5, by = -L * sl.k1, cx = -L * 0.35, cy = L * sl.k2;
                    ctx.globalAlpha = fz * (sl.edge ? 0.95 : 0.8);
                    ctx.fillStyle = sl.c[1]; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(cx, cy); ctx.closePath(); ctx.fill();
                    ctx.fillStyle = sl.c[0]; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo((ax + bx + cx) / 3, (ay + by + cy) / 3); ctx.closePath(); ctx.fill();   // светлая грань
                    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 0.25; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(cx, cy); ctx.closePath(); ctx.stroke();
                    ctx.restore();
                }
                ctx.globalAlpha = fz;
            }
            ctx.restore();
        }
        if (typeof stormDrawOwlWet === 'function' && currentFreezeFactor < 0.5 && (!SkyFlight.current()||SkyFlight.current().phase==='gate')) stormDrawOwlWet(ctx, this);   // мокрая сова в дождь

        ctx.restore();

        if (invulnerableTime > 0) {
            ctx.save();
            ctx.translate(this.x, this.y - 18);

            let starAlpha = 1.0;
            const maxInvuln = 130;
            if (invulnerableTime > maxInvuln - 20) {
                starAlpha = (maxInvuln - invulnerableTime) / 20;
            } else if (invulnerableTime < 30) {
                starAlpha = invulnerableTime / 30;
            }
            starAlpha = Math.max(0, Math.min(1, starAlpha));

            const numStars = 3;
            const orbitRadiusX = 24;
            const orbitRadiusY = 8;
            for (let i = 0; i < numStars; i++) {
                const angle = frame * 0.025 + (i * (Math.PI * 2 / numStars));
                const sx = Math.cos(angle) * orbitRadiusX;
                const sy = Math.sin(angle) * orbitRadiusY;
                const scale = 1.0 + Math.sin(angle) * 0.35;

                ctx.save();
                ctx.translate(sx, sy);
                ctx.scale(scale, scale);

                ctx.shadowColor = 'rgba(255, 215, 0, 0.8)';
                ctx.shadowBlur = 6;

                drawSparkleStar(0, 0, 5, 2.5, 1.6, '#FFD700', starAlpha);
                ctx.shadowBlur = 0;
                drawSparkleStar(0, 0, 5, 1.2, 0.6, '#FFFFFF', starAlpha);

                ctx.restore();
            }
            ctx.restore();
        }
    }
};

// ===== Щит — зелёная переливающаяся сфера вокруг совы =====
// R — радиус (как у прежнего пунктира), dentLocal — куда вмят щит (в повёрнутых координатах совы),
// rot0 — поворот «мира» относительно совы (блик и касания держатся на месте при наклоне совы), shK — доля ШАЗАМа (щит рыжеет и вытягивается)
const SHS = { pts: new Float32Array(2 * 64) };
function shAngD(a, b) { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }
// Один и тот же упругий контур у сферы совы и задетого значка.
function shapeShieldRing(P,N,R,dentLocal,dent,wob,t,shK,shzRot,breath,red=false) {
    // форма: вмятина от удара, упругая рябь после удара, еле заметное «дыхание»
    for (let i = 0; i < N; i++) {
        const a = i / N * Math.PI * 2, d = shAngD(a, dentLocal);
        let rr = R * (1 - 0.5 * dent * Math.exp(-(d * d) / 0.55));
        rr *= 1 + 0.035 * wob * Math.sin(4 * a + t * 22) + breath * Math.sin(3 * a + t * 1.7);
        if(red)rr*=1+.023*Math.sin(8*a-4*t)+.012*Math.sin(13*a+5*t);
        if (shK) rr = shazamShieldR(rr, a + shzRot);
        P[i * 2] = Math.cos(a) * rr; P[i * 2 + 1] = Math.sin(a) * rr;
    }
}
function traceShieldRing(ctx,P,N) {
        ctx.beginPath();
        let mx = (P[(N - 1) * 2] + P[0]) / 2, my = (P[(N - 1) * 2 + 1] + P[1]) / 2;
        ctx.moveTo(mx, my);
        for (let i = 0; i < N; i++) {
            const j = (i + 1) % N, x = P[i * 2], y = P[i * 2 + 1];
            ctx.quadraticCurveTo(x, y, (x + P[j * 2]) / 2, (y + P[j * 2 + 1]) / 2);
        }
        ctx.closePath();

 }
function drawShieldSphere(R, dentLocal, rot0, shK, shCol, shzRot, redShield = false) {
    const N = 64, P = SHS.pts, t = frame / 60;
    const dent = typeof shieldDent === 'number' ? shieldDent : 0, wob = typeof shieldWob === 'number' ? shieldWob : 0;
    shapeShieldRing(P,N,R,dentLocal,dent,wob,t,shK,shzRot,.012,redShield);
    const path=()=>traceShieldRing(ctx,P,N);
    const wave = Math.sin(t * 0.9);
    const hue = redShield ? 356 + 7 * wave : shK ? 28 : 140 + 18 * wave;
    const hsl = (h, s, l, a) => `hsla(${h.toFixed(1)},${s}%,${l}%,${a.toFixed(3)})`;
    ctx.save();
    // тело сферы: почти прозрачная середина, к краю — плотнее
    const body = ctx.createRadialGradient(-R * 0.25, -R * 0.3, R * 0.1, 0, 0, R * 1.02);
    body.addColorStop(0, hsl(hue, 90, 75, 0.05));
    body.addColorStop(0.62, hsl(hue, 85, 55, 0.10));
    body.addColorStop(0.9, hsl(hue, 85, 50, 0.26));
    body.addColorStop(1, hsl(hue, 90, 60, 0.42));
    path(); ctx.fillStyle = body; ctx.fill();
    // общая вспышка сферы при ударе
    const fl = typeof shieldFlash === 'number' ? shieldFlash : 0;
    if (fl > 0.02) { ctx.save(); ctx.globalAlpha *= Math.min(1, fl); const fg = ctx.createRadialGradient(0, 0, R * 0.3, 0, 0, R * 1.08); fg.addColorStop(0, hsl(hue, 90, 80, 0)); fg.addColorStop(0.75, hsl(hue, 95, 75, 0.28)); fg.addColorStop(1, hsl(hue, 100, 85, 0.6)); ctx.fillStyle = fg; path(); ctx.fill(); ctx.restore(); }
    // Перелив движется с одинаковой скоростью во всех трёх палитрах.
    let rim;
    const ra = rot0 + t * 0.9;
    if (ctx.createConicGradient) {
        rim = ctx.createConicGradient(ra, 0, 0);
        const C = redShield ? ['#FF4B57', '#FFAB90', '#FF4267', '#FF7059', '#FFABA7', '#FF4B57'] :
            shK ? ['#FFB45C', '#FFE2B8', '#FF7A00', '#FFD27A', '#FFB45C'] :
            ['#4ADE80', '#5EEAD4', '#BEF264', '#22D3EE', '#86EFAC', '#4ADE80'];
        C.forEach((c, i) => rim.addColorStop(i / (C.length - 1), c));
    } else rim = shCol;
    ctx.shadowColor = shCol; ctx.shadowBlur = 14;
    ctx.lineWidth = 1.8 + 1.2 * dent;
    ctx.strokeStyle = rim; path(); ctx.stroke();
    ctx.shadowBlur = 0;
    // тонкий светлый внутренний ободок — объём
    ctx.save(); ctx.scale(0.86, 0.86); ctx.globalAlpha *= 0.35; ctx.lineWidth = 1; ctx.strokeStyle = hsl(hue, 90, 85, 0.6); path(); ctx.stroke(); ctx.restore();
    // блики: большой мягкий сверху-слева и маленький снизу-справа (держатся на месте при наклоне совы)
    ctx.save(); ctx.rotate(rot0);
    const hx = -R * 0.42, hy = -R * 0.5;
    const sp = ctx.createRadialGradient(hx, hy, 0, hx, hy, R * 0.42);
    sp.addColorStop(0, 'rgba(255,255,255,0.55)'); sp.addColorStop(0.5, redShield ? 'rgba(255,235,230,0.18)' : 'rgba(230,255,240,0.18)');
    sp.addColorStop(1, redShield ? 'rgba(255,235,230,0)' : 'rgba(230,255,240,0)');
    ctx.fillStyle = sp; ctx.beginPath(); ctx.ellipse(hx, hy, R * 0.42, R * 0.28, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.ellipse(R * 0.48, R * 0.5, R * 0.12, R * 0.06, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // места касаний: ярче светится и сам край, и пятно возле него
    const T = (typeof shieldTouches !== 'undefined') ? shieldTouches : [];
    for (const tc of T) {
        if (tc.p < 0.03) continue;
        const la = tc.a + rot0;   // угол касания в координатах совы
        const i = ((Math.round(la / (Math.PI * 2) * N) % N) + N) % N;
        const gx = P[i * 2], gy = P[i * 2 + 1];
        const gr = R * (0.55 + 0.6 * tc.p);   // пятно касания — крупная яркая вспышка
        const hg = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
        hg.addColorStop(0, hsl(hue, 100, 95, Math.min(1, 1.1 * tc.p))); hg.addColorStop(0.4, hsl(hue, 95, 65, 0.55 * tc.p)); hg.addColorStop(1, hsl(hue, 90, 50, 0));
        ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(gx, gy, gr, 0, Math.PI * 2); ctx.fill();
        // яркий отрезок края возле касания
        ctx.save();
        ctx.lineWidth = 2.2 + 3.4 * tc.p; ctx.lineCap = 'round';
        ctx.strokeStyle = hsl(hue, 100, 88, Math.min(1, 0.95 * tc.p)); ctx.shadowColor = hsl(hue, 100, 70, 1); ctx.shadowBlur = 16 * tc.p;
        ctx.beginPath();
        const span = Math.round(N * (0.06 + 0.08 * tc.p));
        for (let k = -span; k <= span; k++) { const j = ((i + k) % N + N) % N; if (k === -span) ctx.moveTo(P[j * 2], P[j * 2 + 1]); else ctx.lineTo(P[j * 2], P[j * 2 + 1]); }
        ctx.stroke(); ctx.restore();
    }
    ctx.restore();
}
