// Иллюстрации для архива в профиле и просмотра базы.
function qzEscape(s) {
    return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
// Только прописные слова-подстановки. Латинская X в названиях и на схемах — обычный текст.
function qzPrompt(question){
    const line=qzText(question);
    if(!question||question===question.toUpperCase())return line;
    const token=/(^|[^\p{L}\p{N}_])((?:ИКС|ИГРЕК|ЗЕТ|ПРОПУСК)(?:АМИ|АМ|АХ|ОМ|ОВ|Ы|А|У|Е)?|(?:АЛЬФ|БЕТ|ГАММ)(?:ОЙ|ОЮ|АМИ|АМ|АХ|А|Ы|У|Е)|ЭТО(?:МУ|ГО|М|Й|Т)?|ЭТИ(?:М|Х|МИ)?|ЭТА|ЭТУ|BUBO)(?![\p{L}\p{N}_])/gu;
    const base=word=>word.match(/^(ИКС|ИГРЕК|ЗЕТ|ПРОПУСК|АЛЬФ|БЕТ|ГАММ|ЭТ|BUBO)/u)[0];
    const ask=question.trim().split(/[.?!…]\s+/u).pop();
    const targets=new Set(Array.from(ask.matchAll(token),m=>base(m[2])));
    return line.replace(token,(match,space,word)=>targets.size&&!targets.has(base(word))?
        match:space+'<em class="fq-word">'+word+'</em>');
}
// Перенос в карточках и истории. Длинная последняя пара может разойтись по словам.
function qzText(t,compact=false){
    const units=t=>t.replace(/(\d) +(?=(?:млн|млрд|трлн|тыс\.?|кг|км|мм|см|км\/ч|м\/с|кВт|ч|мин|сек|м|с|г|л|%|°C|лет|год|года|век|века|рублей|рубля|°F|м³|см³|км²|г\/см³|км\/с|К|Гц|мг|нм|монет|баллов)(?![\p{L}\d]))/giu,'$1\u00a0');
    const line=units((t||'').replace(/ (—|-)(?=\s)/g,'\u00a0$1'))
        .replace(/(а|и|в|во|к|ко|с|со|у|о|об|от|до|за|по|из|на|для|без|над|под|при|про|через|перед|между|после|из-за|из-под) +(?=[«„“"−+\p{L}\p{N}])/giu,
            (m,w,i,s)=>i&&/[\p{L}\p{N}_]/u.test(s[i-1])?m:w+'\u00a0');
    if(compact)return qzEscape(line);
    const safe=qzEscape(line.replace(/([.!?] )([«„“"\p{L}][^ \u00a0]*) +(?=\S)/gu,'$1$2\u00a0'));
    return safe.replace(/ ([^ ]*[^ .!?] [^ ]+)$/u,' <span class="qz-pair">$1</span>');
}
// Вопросы в полёте и архив используют одни и те же строки из банка.
function qzAnagram(rows,ink){
    const longest=Math.max(...rows.map(r=>Array.from(r).length));
    const color=ink?';--ink:'+qzEscape(ink):'';
    const tiles=rows.map(row=>'<div class="fq-letter-row">'+Array.from(row,
        letter=>'<span>'+qzEscape(letter)+'</span>').join('')+'</div>').join('');
    return '<div class="fq-anagram" role="img" aria-label="Перемешанные буквы: '+
        qzEscape(rows.join(' / '))+'" style="--letters:'+longest+color+'">'+tiles+'</div>';
}
function qzPhoto(q, preview=false) {
    if(q.anagramRows?.length)return qzAnagram(q.anagramRows,qzTheme(q.theme).col);
    const f=q.photo;
    if (!f) return '';
    const img='<img alt="Иллюстрация к вопросу" '+(preview?'loading="lazy" ':'')+'src="'+f.src+'">';
    const backdrop=f.fit==='blur'?'<span class="qp-blur" aria-hidden="true" style="background-image:url('+f.src+')"></span>':'';
    if (preview) return '<div class="qp-shot '+f.fit+'">'+backdrop+img+'</div>';
    return '<button type="button" class="qp-shot '+f.fit+'" data-zoom="'+f.code+'" aria-label="Увеличить изображение">'+backdrop+img+
        '<i class="fa-solid fa-magnifying-glass-plus"></i></button>';
}
function qzWhy(q) {
    if (!q.why) return '';
    return '<div class="qp-why">'+qzText(q.why)+'</div>';
}
function qzPhotoZoom(q) {
    const dialog=document.createElement('dialog');
    dialog.id='qpZoom';dialog.className=q.photo.fit;
    dialog.setAttribute('aria-label','Увеличенная фотография');
    dialog.innerHTML='<img src="'+(q.photo.zoomSrc||q.photo.src)+'" alt="Иллюстрация к вопросу"><button aria-label="Закрыть фото"><i class="fa-solid fa-xmark"></i></button>';
    if(q.photo.fit==='blur')dialog.style.setProperty('--photo','url("'+new URL(q.photo.src,document.baseURI).href+'")');
    dialog.onclick=e=>{e.stopPropagation();dialog.close()};
    for (const event of ['pointerdown','touchstart','keydown']) dialog.addEventListener(event,e=>e.stopPropagation());
    dialog.onclose=()=>dialog.remove();
    document.body.append(dialog);
    dialog.showModal();
}
