// node tests/check-build.cjs — проверка статической сборки без сервера и сети.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const errors = [];
const check = (ok, message) => { if (!ok) errors.push(message); };
const {v} = JSON.parse(read('version.json'));
const app = read('app.html').replace(/<!--[\s\S]*?-->/g, '');
const index = read('index.html');
const resources = new Set();
const scripts = new Set();
const styles = new Set();
const folderContents = new Map();
const base = new URL('http://localhost/bubo/');

// Pages учитывает регистр. На Windows одной проверки existsSync недостаточно.
function local(file, ref) {
    if (!ref || ref.startsWith('#') || /^(?:data:|blob:|https?:|\/\/)/i.test(ref)) return;
    const url = new URL(ref, new URL(file, base));
    if (!url.href.startsWith(base.href)) return errors.push(file + ' → вне проекта ' + ref);
    const name = decodeURIComponent(url.pathname.slice(base.pathname.length));
    if (resources.has(name)) return name;
    let here = root;
    for (const part of name.split('/')) {
        if (!folderContents.has(here)) folderContents.set(here, new Set(fs.readdirSync(here)));
        if (!folderContents.get(here).has(part)) {
            errors.push(file + ' → отсутствует файл или отличается регистр ' + ref);
            return;
        }
        here = path.join(here, part);
    }
    const stat = fs.statSync(here);
    check(stat.isFile() && stat.size > 0, 'Нет содержимого ' + name);
    resources.add(name);
    return name;
}

check(/^\d+\.\d+\.\d+$/.test(v), 'Неверная версия в version.json');
check(app.includes('<title>BUBOGAME v' + v + '</title>'), 'Проверь title');
check(app.match(/id="buildTag"[^>]*>([^<]*)</)?.[1] === 'v' + v, 'Проверь buildTag');
check(read('README.md').split(/\r?\n/)[0] === '# BUBOGAME ' + v, 'Проверь версию README');
check(read('CHANGELOG.md').split(/\r?\n/).some(s => s.startsWith(v + ' · ')), 'Нет версии в журнале');
check(index.includes('version.json') && index.includes('app.html?v='), 'Проверь загрузчик в index.html');

for (const [file, text] of [['index.html', index], ['app.html', app]]) {
    for (const [,ref] of text.matchAll(/<(?:script|img|link|source)\b[^>]*?\s(?:href|src)=["']([^"']+)["']/gi)) {
        const name = local(file, ref);
        if (!name || !/\.(js|css)$/.test(name)) continue;
        const list = name.endsWith('.js') ? scripts : styles;
        check(!list.has(name), 'Повторное подключение ' + name);
        list.add(name);
        check(new URL(ref, base).searchParams.get('v') === v, 'Нет версии ' + v + ' в ' + ref);
    }
}
for (const file of styles) {
    const css = read(file).replace(/\/\*[\s\S]*?\*\//g, '');
    for (const [,ref] of css.matchAll(/\burl\(\s*["']?([^"')\s]+)/gi)) local(file, ref);
}
for (const {src} of JSON.parse(read('manifest.webmanifest')).icons) local('manifest.webmanifest', src);
for (const file of ['sw.js','assets/figures/case-mist.svg']) local('index.html', file);
check(styles.has('css/showcase.css') && app.indexOf('css/showcase.css')>app.indexOf('css/figure-gallery.css'), 'Порядок стилей витрины');
for(const name of ['lake','owl','duck','cat','siren','wolf','heli','coins'])local('js/audio.js','../assets/audio/'+name+'.wav');
// Превью маршрута подключаются динамически, в app.html их нет.
for (const variant of ['', 'webkit/']) {
    for (let i=0; i<6; i++) local('app.html', 'assets/route-previews/'+variant+i+'.png');
}
for(const id of ['all','internet'])local('app.html','assets/figures/preview/'+id+'.webp');
const cities=read('js/cities.js');
const figures=vm.runInNewContext(cities.slice(0,cities.indexOf('function freshRoute()'))+'\nFIGURE_TOPICS');
check(figures.length===26 && new Set(figures).size===26, 'Должно быть 26 разных фигурок');
for(const id of figures){
    local('app.html','assets/figures/studio/'+id+'.webp');
    local('app.html','assets/figures/thumb/'+id+'.webp');
    local('app.html','assets/figures/thumb/'+id+'-mask.webp');
    check(read('css/showcase.css').includes('[data-topic='+id+']'), 'Не найден стиль витрины '+id);
}

const bank = app.match(/<template id="qzSources">([\s\S]*?)<\/template>/)?.[1];
check(!!bank, 'Нет шаблона qzSources');
const questions = fs.readdirSync(path.join(root, 'quiz-new')).filter(name => name.endsWith('.js') && name !== 'check.js');
for (const name of questions) check(bank?.includes('quiz-new/' + name + '?'), 'В qzSources нет ' + name);

for (const name of ['save-storage', 'flight-attempts', 'attempt-dialog', 'cities', 'game-core', 'render', 'ui', 'flight-world', 'daily-routes', 'daily-tasks', 'daily-progress', 'achievements']) {
    check(scripts.has('js/' + name + '.js'), 'Не загружается js/' + name + '.js');
}
for (const file of [...scripts, 'sw.js']) {
    try { new vm.Script(read(file), {filename:file}); }
    catch (e) { errors.push(file + ' → ' + e.message); }
}

if (errors.length) {
    console.error(errors.join('\n'));
    process.exitCode = 1;
} else {
    console.log('BUBOGAME ' + v + ' OK — JS ' + scripts.size + ', CSS ' + styles.size +
        ', файлов в qzSources ' + questions.length + ', локальных ресурсов ' + resources.size);
}
