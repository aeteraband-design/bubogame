// Актуальный пакет вопросов. Состав проверяем при загрузке каждой темы.
const QZ_THEMES = [
    { id: 'all', name: 'Обо всём', icon: 'fa-brain', col: '#4ADE80' },
    { id: 'internet', name: 'Интернет', icon: 'fa-globe', col: '#6BD7EB' },
    { id: 'logic', name: 'Логика', icon: 'fa-puzzle-piece', col: '#FBBF24' },
    { id: 'transport', name: 'Транспорт', icon: 'fa-car', col: '#67E8F9' },
    { id: 'math', name: 'Математика', icon: 'fa-calculator', col: '#F9A8D4' },
    { id: 'russian', name: 'Русский язык', icon: 'fa-pen-nib', col: '#5EEAD4' },
    { id: 'myth', name: 'Мифология', icon: 'fa-ankh', col: '#C4B5FD' },
    { id: 'geometry', name: 'Геометрия', icon: 'fa-shapes', col: '#FFAE73' },
    { id: 'music', name: 'Музыка', icon: 'fa-music', col: '#E056FD' },
    { id: 'kino', name: 'Кино', icon: 'fa-film', col: '#00D2FF' },
    { id: 'series', name: 'Сериалы', icon: 'fa-clapperboard', col: '#F43F5E' },
    { id: 'cartoons', name: 'Мультфильмы', icon: 'fa-paw', col: '#38BDF8' },
    { id: 'games', name: 'Игры', icon: 'fa-gamepad', col: '#A3E635' },
    { id: 'memes', name: 'Мемы', icon: 'fa-face-laugh-squint', col: '#FACC15' },
    { id: 'hp', name: 'Гарри Поттер', icon: 'fa-hat-wizard', col: '#C084FC' },
    { id: 'lit', name: 'Литература', icon: 'fa-book-open', col: '#FB923C' },
    { id: 'history', name: 'История', icon: 'fa-landmark', col: '#E0A458' },
    { id: 'geo', name: 'География', icon: 'fa-earth-europe', col: '#34D399' },
    { id: 'chem', name: 'Химия', icon: 'fa-flask', col: '#2DD4BF' },
    { id: 'phys', name: 'Физика', icon: 'fa-atom', col: '#60A5FA' },
    { id: 'space', name: 'Космос', icon: 'fa-rocket', col: '#818CF8' },
    { id: 'nature', name: 'Природа', icon: 'fa-hippo', col: '#16A34A' },
    { id: 'sport', name: 'Спорт', icon: 'fa-basketball', col: '#F87171' },
    { id: 'food', name: 'Еда', icon: 'fa-burger', col: '#FDBA74' },
    { id: 'art', name: 'Искусство', icon: 'fa-palette', col: '#F0ABFC' },
    { id: 'humor', name: 'Юмор', icon: 'fa-face-grin-squint-tears', col: '#FB7185' }
];
// уровни сложности и монеты за верный ответ
const QZ_LEVELS = [
    { id: 's', seconds: 10, name: 'Суперлайт', coins: 3, col: '#4ADE80' },
    { id: 'l', seconds: 15, name: 'Лайт', coins: 5, col: '#A3E635' },
    { id: 'm', seconds: 20, name: 'Средне', coins: 7, col: '#FACC15' },
    { id: 'x', seconds: 25, name: 'Сложно', coins: 10, col: '#F87171' }
];

// Сохранённые старые номера остаются числами. Новые ID имеют вид NEW-…
function qzId(value) {
    return typeof value==='string'&&/^\d+$/.test(value)?Number(value):value;
}
function qzValidId(id) {
    return Number.isSafeInteger(id)&&id>0||typeof id==='string'&&/^NEW-[A-Z0-9._-]+$/i.test(id);
}
const QZ_COUNTS = {"art":164,"cartoons":170,"chem":161,"food":173,"games":170,"geo":172,"geometry":153,"history":171,"hp":163,"humor":159,"internet":161,"kino":171,"lit":176,"logic":174,"math":164,"memes":141,"music":160,"myth":162,"nature":171,"phys":166,"russian":180,"series":171,"space":160,"sport":164,"transport":160};
const QZ_TOTAL = Object.values(QZ_COUNTS).reduce((a,b)=>a+b,0);
const QZ_BANK = Object.create(null);
// Скрипт после тайм-аута уже удалён загрузчиком, но браузер ещё может
// исполнить его. Не заполняем временный банк запоздавшими данными.
function qzSourceExpired() {
    return globalThis.document?.currentScript?.isConnected === false;
}
function QZ_SET(theme, rows) {
    if (!qzSourceExpired()) QZ_BANK[theme] = rows;
}
