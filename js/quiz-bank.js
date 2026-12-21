// ===== БАЗА ВОПРОСОВ ПО ТЕМАМ =====
// Формат строки: [уровень, вопрос, ВЕРНЫЙ ответ, неверный, неверный, неверный, пояснение, постоянный ID] — варианты в игре перемешиваются.
// Уровни: 's' — суперлайт, 'l' — лайт, 'm' — средне, 'x' — сложно (уровень без вопросов в игре не показывается). Если ID не указан, он вычисляется из темы и текста вопроса. При правке опубликованного вопроса сохраняйте его ID.
// Темы и их цвета — QZ_THEMES ниже; тема «Обо всём» берёт вопросы из всех тем сразу.

const QZ_THEMES = [
    { id: 'all', name: 'Обо всём', icon: 'fa-brain', col: '#4ADE80' },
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

const QZ_BANK = Object.create(null);
function QZ_SET(theme, rows) { QZ_BANK[theme] = rows; }
