// Run in a disposable profile with all prizes still available.
module.exports = function checkReelOrder(){
    const report=[];
    const type=k=>{
        if(k.startsWith('coins'))return 'coins';
        if(k.startsWith('treasure-'))return 'gear';
        if(['pass','pass4','passTeam','discTeam'].includes(k))return 'ticket';
        if(['speed','shazam'].includes(k))return 'bolt';
        if(['wings','stamina'].includes(k))return 'feather';
        if(['hearts','life','breath'].includes(k))return 'heart';
        return k;
    };
    function run(pool,count){
        const modes=new Set(), totals={};
        const expected=pool.slice().sort().join();
        for(const key of pool)totals[type(key)]=(totals[type(key)]||0)+1;
        const minimum=Math.max(0,2*Math.max(...Object.values(totals))-pool.length);
        for(let i=0;i<count;i++){
            const seq=rwShuffle(pool);
            if(seq.slice().sort().join()!==expected)throw Error('prize list changed');
            const pairs=seq.filter((k,j)=>type(k)===type(seq[(j+1)%seq.length])).length;
            if(pairs!==minimum)throw Error('neighbours '+seq.join());
            modes.add(seq.join());
        }
        if(count>=500&&modes.size<450)throw Error('too few variations');
        report.push([pool.length,count,modes.size,minimum]);
    }
    openRoulette({});
    const normal=RL_PATTERN.slice();
    const tab=g=>document.querySelector('#wheelModes [data-wheel="'+g+'"]').click();
    tab('gold');
    const gold=RL_PATTERN.slice();
    const other=document.querySelector('#wheelModes [data-wheel]:not([data-wheel=gold])').dataset.wheel;
    tab(other);
    if(normal.join()===RL_PATTERN.join())throw Error('normal tab');
    tab('gold');
    if(gold.join()===RL_PATTERN.join())throw Error('gold tab');
    run(normal,500);
    run(gold,500);
    for(let gear=0;gear<=6;gear++)for(let tickets=0;tickets<=4;tickets++)for(let bars=0;bars<=1;bars++){
        let g=0,t=0;
        run(gold.filter(k=>type(k)==='gear'?++g<=gear:type(k)==='ticket'?++t<=tickets:k!=='bar'||bars),10);
    }
    closeRoulette();
    return [report.slice(0,2),report.length-2];
};
