// Восемь тактов на карту. Ноты MIDI, ноль — пауза. Темп ведёт общий планировщик AudioFX.
const routeScore=(()=>{
 const hz=n=>n?440*2**((n-69)/12):0;
 const tracks=[null];
 function track(bars,bass,gates,answers){
    // Два куплета и тихий отыгрыш. В каждом четвёртом такте меняем ответ,
    // сохраняя затакт и первую половину основного мотива.
    const sequence=[];
    for(let turn=0;turn<4;turn++){
       bars.forEach(([r,third,fifth,...melody],i)=>{
          if(i===3 && turn%2)melody.splice(4,4,...answers[0]);
          if(i===7 && turn>=2)melody.splice(4,4,...answers[1]);
          if(turn===2 && (i===1||i===5))melody.fill(0,4);
          sequence.push({
             chord:[r+24,r+24+third,r+24+fifth].map(hz),
             lead:melody.map(hz),bass:bass.map(n=>hz(r+(n===7?fifth:n))),gates,
             level:(turn===2?.84:1)*(i%2?.85:1)
          });
       });
    }
    tracks.push(sequence);
 }
 // Парк. Синкопированный бас, короткие ответы верхнего синтезатора.
 track([
    [40,3,7,76,76,0,83,79,76,74,0],[36,4,7,76,67,72,0,79,76,0,71],
    [43,4,7,74,0,71,74,79,81,79,0],[38,4,7,78,74,69,0,74,0,78,81],
    [40,3,7,76,76,0,83,79,74,71,0],[36,4,7,79,76,0,72,76,79,83,0],
    [33,3,7,81,76,72,76,69,72,0,71],[35,4,7,75,0,78,83,78,75,71,0]
 ],[0,12,0,7,0,12,7,12],[1,.68,.82,1,.75,.9,1,.65],[[81,78,74,0],[78,0,75,0]]);
 // Север. Высокая стеклянная мелодия с паузами и длинным хвостом.
 track([
    [38,3,7,81,0,86,0,84,81,74,0],[34,4,7,72,0,74,0,77,0,81,0],
    [41,4,7,84,81,0,79,77,0,76,0],[36,4,7,79,0,76,0,72,0,0,76],
    [38,3,7,81,0,86,0,84,81,77,0],[34,4,7,74,0,77,79,81,0,77,0],
    [43,3,7,79,0,74,0,70,0,74,77],[33,3,7,76,0,72,0,69,0,0,0]
 ],[0,7,12,7,0,7,12,7],[1,.12,.28,.12,.64,.12,.3,.12],[[74,0,76,0],[72,0,76,0]]);
 // Лес. Щипковое остинато и ответ флейты.
 track([
    [33,3,7,69,72,76,0,83,79,76,0],[41,4,7,69,72,77,0,76,0,72,69],
    [36,4,7,67,72,76,79,84,0,79,0],[43,4,7,83,81,79,0,74,0,71,0],
    [33,3,7,69,72,76,0,83,81,79,76],[38,3,7,74,77,81,84,81,0,77,0],
    [41,4,7,76,77,79,81,77,76,72,0],[40,4,7,71,0,76,0,80,0,71,0]
 ],[0,7,12,0,7,12,7,12],[1,.22,.33,.74,.18,.38,.72,.24],[[79,74,71,0],[80,76,71,0]]);
 // Джунгли. Маримба и деревянные акценты 3+3+2.
 track([
    [38,3,7,74,0,69,77,0,74,81,0],[38,3,7,72,74,0,69,0,65,69,72],
    [43,4,7,71,0,74,79,0,74,71,0],[36,4,7,72,67,0,76,0,79,76,72],
    [38,3,7,74,0,69,77,0,74,72,0],[41,4,7,77,0,72,69,0,72,77,79],
    [43,4,7,79,0,74,71,74,0,71,69],[33,3,7,72,0,76,69,0,67,69,0]
 ],[0,7,12,7,0,12,0,7],[1,.15,.4,.94,.18,.52,.9,.18],[[0,67,72,0],[0,76,72,0]]);
 // Пустыня. Ре, ми-бемоль, фа-диез, соль, ля, си-бемоль, до.
 track([
    [38,4,7,62,63,66,67,69,0,67,66],[39,4,7,67,0,63,67,70,69,67,0],
    [38,4,7,69,70,69,67,66,63,62,0],[36,3,7,60,63,67,0,72,70,67,63],
    [38,4,7,62,63,66,67,69,70,74,0],[43,3,7,70,0,67,69,70,72,74,0],
    [39,4,7,75,74,70,0,67,69,67,63],[38,4,7,66,67,69,66,63,0,62,0]
 ],[0,7,12,7,0,12,0,7],[1,.2,.3,.62,.86,.27,.68,.16],[[70,0,67,63],[67,66,62,0]]);
 function phrase(step,menu=false,map=typeof route==='undefined'?0:route.current){
    if(!tracks[map])return null;
    return tracks[map][Math.floor(step/(menu?16:8))%tracks[map].length];
 }
 function note(step,menu){
    const bar=phrase(step,menu);
    return bar?.lead[menu?(step>>1)%8:step%8];
 }
 // В полёте все слои по-прежнему используют основной инструмент.
 function voice(map,tone,noise,n,f,w,len,pass,wet,detail=tone,drum=tone){
    const v=w*(1-.18*wet);
    if(map===4){
       if(n===0||n===3||n===6)drum('sine',n===0?176:244,.16,.135*len,99);
       if(n===2||n===7)noise('highpass',5200,.052,.09,1);
    }
    if(map===5&&(n===0||n===3||n===6)){
       drum('sine',n===0?130:255,.16,.18*len,n===0?59:145);
       noise('bandpass',n===0?620:2700,.064,.11,1.3);
    }
    if(!f||v<.005)return;
    if(map===1){
       tone('triangle',f,.20*v,.17*len,f*.997);
       detail('square',f*1.005,.041*v,.095*len);
       if(n===3||n===6)detail('sine',f*2,.056*v,.23*len);
    }else if(map===2){
       tone('sine',f,.16*v,.68*len);
       detail('sine',f*2.008,.055*v,.34*len);
       if(f<2500)detail('sine',f*3.94,.014*v,.12*len);
    }else if(map===3){
       tone('sine',f,.19*v,.34*len,f*1.004);
       detail('triangle',f*.5,.082*v,.22*len);
       if(n===0||pass&&n===4)detail('sine',f*2,.044*v,.42*len);
    }else if(map===4){
       tone('sine',f,.255*v,.19*len);
       if(f<2500)detail('sine',f*3.95,.055*v,.06*len);
       noise('bandpass',1250,.036*v,.028,2);
    }else if(map===5){
       tone('triangle',f,.214*v,.275*len,f*.997);
       detail('sine',f*2.009,.073*v,.165*len);
       if(n===2||n===6)detail('sine',f*.945,.064*v,.077*len,f);
    }
 }
 // Короткие фразы подключаются к общей шине игровых звуков.
 function cue(a,id,exit=false,now=a.ctx?.currentTime){
    if(!a.sfxGain||!a.ctx||a.isSfxMuted)return;
    const sweep=(delay,duration,x,y,v,type='sine')=>a._glide(now+delay,duration,exit?y:x,exit?x:y,v,type);
    if(id===1){
       sweep(0,.24,147,588,.088,'triangle');
       sweep(.08,.26,294,1176,.059);
       a._crackle(now,.14,4700,1200,.037,1.3);
    }else if(id===3){
       for(let j=0;j<3;j++){
          const base=163+31*j;
          a._buzz(now+j*.064,.63,exit?base*1.5:base,exit?base*.7:base*1.5,.052,1180);
       }
    }else if(id===4){
       // Высоты расходятся в начале и сходятся в одну ноту при выходе.
       for(const [j,f] of [220,330,440,554.37].entries()){
          sweep(j*.079,.81,294,f,.055,'triangle');
          sweep(.16+j*.079,.68,294,f*1.017,.035);
       }
       a._noiseBand(now,.73,exit?3100:430,exit?430:3100,3,.035,.28);
    }else if(id===6){
       sweep(0,.54,660,494,.048);
       sweep(.17,.69,494,330,.036);
    }else if(id===5){
       a._noiseBand(now,1.05,exit?1650:330,exit?330:1650,2,.08,.28);
       sweep(0,.62,293.66,311.13,.07);
       sweep(.13,.74,440,466.16,.045);
    }
 }
 // Короткое «ой» с переходом между гласными. Меняем высоту при каждом укусе.
 let voiceContext,voiceWave;
 function owlYelp(a,t,bites){
    const c=a.ctx,ratio=[1,.87,1.08][(bites-1)%3];
    if(voiceContext!==c){
       const harmonics=new Float32Array(14);
       for(let n=1;n<harmonics.length;n++)harmonics[n]=1/Math.pow(n,1.23);
       voiceWave=c.createPeriodicWave(new Float32Array(14),harmonics);
       voiceContext=c;
    }
    const o=c.createOscillator(),g=c.createGain();
    o.setPeriodicWave(voiceWave);
    o.connect(g);
    o.frequency.setValueAtTime(344*ratio,t);
    for(const [x,hz] of [[.037,640],[.071,605],[.138,446],[.20,374],[.245,398]])
       o.frequency.exponentialRampToValueAtTime(hz*ratio,t+x);
    g.gain.setValueAtTime(0,t);
    for(const [x,k] of [[.015,.11],[.054,.104],[.105,.082],[.175,.064],[.22,.026],[.265,0]])
       g.gain.linearRampToValueAtTime(k*.52,t+x);
    const dry=c.createGain();
    dry.gain.value=.42;
    g.connect(dry).connect(a.sfxGain);
    for(const [from,to,q,volume] of [[606,369,3,.6],[1080,2410,5,1.12],[2850,3180,5,.36]]){
       const f=c.createBiquadFilter(),gain=c.createGain();
       f.type='bandpass';f.Q.value=q;
       f.frequency.setValueAtTime(from,t+.07);
       f.frequency.setValueAtTime(from,t);
       f.frequency.exponentialRampToValueAtTime(to,t+.198);
       gain.gain.value=volume;
       g.connect(f).connect(gain).connect(a.sfxGain);
    }
    o.start(t);o.stop(t+.28);
 }
 function accent(a,id,blocked=false,bites=1){
    if(!a.ctx||!a.sfxGain||a.isSfxMuted)return;
    const t=a.ctx.currentTime;
    if(id===3){
       a._buzz(t,.152,226,392,.042,1280);
       if(blocked){
          a._glide(t+.065,.15,780,1420,.049,'sine');
          a._glide(t+.076,.18,1370,1720,.017,'sine');
       }else owlYelp(a,t+.064,bites);
    }
    if(id===4){
       a._glide(t,.58,440,329.63,.028,'sine');
       a._glide(t+.12,.54,445,330,.018,'sine');
    }
 }
 return {phrase,note,voice,cue,accent};
})();