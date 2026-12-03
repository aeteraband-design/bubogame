// VK ID returns an identifier for the save slot. Tokens are needed only during this callback.
window.BuboVkAuth = (() => {
    'use strict';

    const APP_ID = 54941144;
    const GAME_URL = 'https://aeteraband-design.github.io/bubogame/';
    const REDIRECT_URL = GAME_URL + 'vk-auth-test.html';
    const SDK_URL = 'https://unpkg.com/@vkid/sdk@2.6.10/dist-sdk/umd/index.js';
    const supported = [GAME_URL, GAME_URL + 'index.html', GAME_URL + 'app.html']
        .includes(location.origin + location.pathname);
    let sdkLoading;

    function loadSdk() {
        if (window.VKIDSDK) return Promise.resolve(window.VKIDSDK);
        if (sdkLoading) return sdkLoading;

        sdkLoading = new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = SDK_URL;
            script.referrerPolicy = 'no-referrer';
            const fail = () => {
                clearTimeout(timeout);
                script.remove();
                reject(new Error('VK SDK unavailable'));
            };
            const timeout = setTimeout(fail, 15000);
            script.addEventListener('load', () => {
                clearTimeout(timeout);
                if (window.VKIDSDK) resolve(window.VKIDSDK);
                else fail();
            }, { once: true });
            script.addEventListener('error', fail, { once: true });
            document.head.append(script);
        }).catch(error => {
            sdkLoading = null;
            throw error;
        });
        return sdkLoading;
    }

    async function slotId(sdk, payload) {
        const { code, device_id: deviceId } = payload ?? {};
        if (typeof code !== 'string' || !code.trim() || typeof deviceId !== 'string' || !deviceId.trim()) throw new Error();
        const { access_token: accessToken } = await sdk.Auth.exchangeCode(code, deviceId);
        if (typeof accessToken !== 'string' || !accessToken.trim()) throw new Error();

        const info = await sdk.Auth.userInfo(accessToken);
        const rawId = info?.user?.user_id;
        const id = Number.isSafeInteger(rawId) ? String(rawId) : rawId;
        if (typeof id !== 'string' || !/^[1-9][0-9]{0,19}$/.test(id)) throw new Error();

        const input = new TextEncoder().encode(`bubo-game:vk-id:${APP_ID}:${id}`);
        const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', input));
        return Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('');
    }

    function render(container, onStatus, onSuccess) {
        if (!supported) return () => {};
        let closed = false, confirming = false, widget, confirmTimeout;
        function close() {
            if (closed) return;
            closed = true;
            clearTimeout(confirmTimeout);
            try { widget?.close(); } catch {}
            container.replaceChildren();
        }
        function fail(message) {
            if (closed) return;
            close();
            onStatus(message, true);
        }

        onStatus('Загружаем VK ID…');
        loadSdk().then(sdk => {
            if (closed) return;
            sdk.Config.init({
                app: APP_ID,
                redirectUrl: REDIRECT_URL,
                responseMode: sdk.ConfigResponseMode.Callback,
                scope: ''
            });
            widget = new sdk.OneTap();
            widget.on(sdk.WidgetEvents.ERROR, () => {
                if (!confirming) fail('Не удалось войти через VK ID.');
            });
            widget.on(sdk.OneTapInternalEvents.LOGIN_SUCCESS, async payload => {
                if (closed || confirming) return;
                confirming = true;
                container.hidden = true;
                onStatus('Подтверждаем вход…');
                confirmTimeout = setTimeout(() => fail('VK ID не подтвердил вход вовремя.'), 15000);
                try {
                    const id = await slotId(sdk, payload);
                    if (closed) return;
                    close();
                    onSuccess(id);
                } catch {
                    fail('Не удалось подтвердить вход через VK ID.');
                }
            });
            onStatus('Нажми кнопку VK ID для входа.');
            container.hidden = false;
            widget.render({ container, styles: { height: 48 } });
        }).catch(() => fail('Не удалось загрузить VK ID.'));
        return close;
    }

    return Object.freeze({ supported, render });
})();
