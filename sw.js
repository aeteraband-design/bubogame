// Повторяем только неудачные запросы к коду и стилям игры. Своего кэша нет.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
    const req = event.request;
    if (req.method !== 'GET' || !['script','style'].includes(req.destination)) return;
    const url = new URL(req.url);
    if (!url.href.startsWith(self.registration.scope) || !url.searchParams.has('v')) return;
    if (!/^(js|css)\//.test(url.href.slice(self.registration.scope.length))) return;
    event.respondWith((async () => {
        try {
            const response = await fetch(req);
            if (response.status < 500 && response.status !== 408) return response;
        } catch (error) {
            if (req.signal.aborted) throw error;
        }
        // Тот же адрес и порядок исполнения. Не перезапускаем уже работающие скрипты.
        return fetch(req, { cache: 'reload' });
    })());
});
