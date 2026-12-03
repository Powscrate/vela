import type { WebClient } from '../settings';

export const WEB_CLIENTS: Record<
  WebClient,
  { label: string; hint: string; url: string }
> = {
  a: {
    label: 'Web A',
    hint: 'Newest client, cleanest layout',
    url: 'https://web.telegram.org/a/',
  },
  k: {
    label: 'Web K',
    hint: 'Classic client, folders & extras',
    url: 'https://web.telegram.org/k/',
  },
};

/** Hosts that are part of the Telegram web app and may load in the WebView. */
const INTERNAL_HOSTS = [
  'web.telegram.org',
  'telegram.org',
  't.me',
  'telegram.me',
  'telegram.dog',
];

/** URL schemes that should be handed to the operating system. */
const OS_SCHEMES = ['tg:', 'mailto:', 'tel:', 'sms:', 'geo:'];

export type NavigationKind = 'internal' | 'scheme' | 'external';

export function classifyUrl(raw: string): NavigationKind {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return 'internal';
  }

  if (OS_SCHEMES.includes(url.protocol)) return 'scheme';
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return 'internal';

  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  const isInternal = INTERNAL_HOSTS.some(
    (candidate) => host === candidate || host.endsWith(`.${candidate}`),
  );
  return isInternal ? 'internal' : 'external';
}

/**
 * The URL the WebView opens. A user-set start page wins over the client home,
 * which is how folders and bookmarked chats are pinned to a specific client.
 */
export function webClientUrl(client: WebClient, startUrl = ''): string {
  const custom = startUrl.trim();
  if (custom) return custom;
  return WEB_CLIENTS[client].url;
}

/** Strips the trailing slash so hash routes can be appended. */
function clientBase(client: WebClient): string {
  return WEB_CLIENTS[client].url.replace(/\/+$/, '');
}

/**
 * Hosts that carry a shareable link to a chat. `telegram.org` is deliberately
 * absent: it serves the blog and documentation, not chats, so turning it into a
 * hash route would send people to a nonsense page.
 */
const SHARE_HOSTS = ['t.me', 'telegram.me', 'telegram.dog'];

function isShareHost(host: string): boolean {
  return SHARE_HOSTS.some(
    (candidate) => host === candidate || host.endsWith(`.${candidate}`),
  );
}

/**
 * Translates a Telegram share link into the matching Telegram Web URL.
 *
 * `t.me/<username>` and `tg://resolve?domain=<username>` become a hash route on
 * the selected web client; private invite links keep their `joinchat/` segment.
 * Anything Vela does not recognise returns `null` so the caller can fall back
 * to its normal link handling instead of guessing.
 */
export function telegramLinkToWebUrl(
  raw: string,
  client: WebClient,
): string | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }

  const protocol = url.protocol.toLowerCase();
  const host = url.hostname.toLowerCase().replace(/^www\./, '');

  if (host === 'web.telegram.org') return url.href;

  if (protocol === 'tg:') {
    if (url.hostname === 'resolve') {
      const domain = url.searchParams.get('domain');
      return domain ? `${clientBase(client)}/#${encodeURIComponent(domain)}` : null;
    }
    if (url.hostname === 'joinchat') {
      const hash = url.pathname.replace(/^\/+/, '');
      return hash ? `${clientBase(client)}/#/joinchat/${hash}` : null;
    }
    return null;
  }

  if (protocol !== 'http:' && protocol !== 'https:') return null;
  if (!isShareHost(host)) return null;

  const parts = url.pathname.split('/').filter(Boolean);
  if (!parts.length) return null;

  const [first, second] = parts;

  if (first === 'joinchat' && second) {
    return `${clientBase(client)}/#/joinchat/${second}`;
  }
  if (first.startsWith('+') && first.length > 1) {
    return `${clientBase(client)}/#/joinchat/${first.slice(1)}`;
  }
  if (first === 's' || first === 'share' || first === 'addstickers') {
    return null;
  }

  return `${clientBase(client)}/#${encodeURIComponent(first)}`;
}

/**
 * Polls Telegram Web's unread counters and reports the total to the native
 * layer. Selectors that match nothing are simply skipped, so on a client where
 * the markup differs the pill stays hidden rather than showing a wrong number.
 */
export function unreadCountScript(enabled: boolean): string {
  return `
(function () {
  var state = window.__VELA_UNREAD__ || (window.__VELA_UNREAD__ = {});

  // Tearing down first keeps repeated injections from stacking timers and
  // visibilitychange handlers.
  if (state.timer) { clearInterval(state.timer); state.timer = null; }
  if (state.onVisibility) {
    document.removeEventListener('visibilitychange', state.onVisibility);
    state.onVisibility = null;
  }

  if (!${enabled ? 'true' : 'false'}) return true;

  var SELECTORS = '.peer-counter,.chat-counter,.peer-counter-badge,.bubble-counter,.unread-counter,.badge-count';
  var post = function (payload) {
    try { window.ReactNativeWebView.postMessage(JSON.stringify(payload)); } catch (e) {}
  };

  var collect = function () {
    var total = 0;
    var nodes;
    try { nodes = document.querySelectorAll(SELECTORS); } catch (e) { return 0; }
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      if (node.offsetParent === null) continue;
      var text = (node.textContent || '').trim();
      var match = /^(\\d{1,4})\\+?$/.exec(text);
      if (match) total += parseInt(match[1], 10);
    }
    return total;
  };

  var report = function () {
    if (document.hidden) return;
    post({ type: 'unread', count: collect() });
  };

  state.onVisibility = report;
  document.addEventListener('visibilitychange', report);
  report();
  state.timer = setInterval(report, 5000);
})();
true;
`;
}

export function desktopUserAgent(): string {
  return (
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ' +
    'AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
  );
}

/**
 * Runs at document start. Sets a mobile viewport, removes browser-ish visual
 * artifacts and routes outbound links to the native layer.
 */
export function bridgeScript(openLinksExternally: boolean): string {
  return `
(function () {
  if (window.__VELA_BRIDGE__) {
    window.__VELA_OPEN_LINKS__ = ${openLinksExternally ? 'true' : 'false'};
    return;
  }
  window.__VELA_BRIDGE__ = true;
  window.__VELA_OPEN_LINKS__ = ${openLinksExternally ? 'true' : 'false'};

  var post = function (payload) {
    try { window.ReactNativeWebView.postMessage(JSON.stringify(payload)); } catch (e) {}
  };

  var isTelegramHost = function (host) {
    host = host.toLowerCase().replace(/^www\\./, '');
    var hosts = ['web.telegram.org', 'telegram.org', 't.me', 'telegram.me', 'telegram.dog'];
    for (var i = 0; i < hosts.length; i++) {
      if (host === hosts[i] || host.slice(-(hosts[i].length + 1)) === '.' + hosts[i]) return true;
    }
    return false;
  };

  var route = function (raw) {
    if (!raw) return false;
    var url;
    try { url = new URL(raw, location.href); } catch (e) { return false; }
    var protocol = url.protocol.toLowerCase();
    if (protocol === 'tg:' || protocol === 'mailto:' || protocol === 'tel:' || protocol === 'sms:' || protocol === 'geo:') {
      post({ type: 'open-url', url: url.href, external: false });
      return true;
    }
    if (protocol !== 'http:' && protocol !== 'https:') return false;
    if (isTelegramHost(url.hostname)) return false;
    if (window.__VELA_OPEN_LINKS__ === false) return false;
    post({ type: 'open-url', url: url.href, external: true });
    return true;
  };

  var originalOpen = window.open;
  window.open = function (url) {
    if (route(url)) return null;
    try { return originalOpen.apply(window, arguments); } catch (e) { return null; }
  };

  document.addEventListener('click', function (event) {
    var node = event.target;
    while (node && node.tagName !== 'A') node = node.parentElement;
    if (!node) return;
    var href = node.getAttribute && node.getAttribute('href');
    if (href && route(href)) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);

  var ensureMeta = function (name, content, attr) {
    var meta = document.querySelector('meta[' + attr + '="' + name + '"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute(attr, name);
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', content);
  };

  try {
    ensureMeta('viewport', 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover', 'name');
    ensureMeta('theme-color', '#070B12', 'name');
    ensureMeta('color-scheme', 'dark light', 'name');
    ensureMeta('apple-mobile-web-app-capable', 'yes', 'name');
    var style = document.createElement('style');
    style.textContent = 'html,body{overscroll-behavior:none;-webkit-tap-highlight-color:transparent;-webkit-text-size-adjust:100%;text-size-adjust:100%;}';
    document.documentElement.appendChild(style);
  } catch (e) {}
})();
true;
`;
}

export function setOpenLinksScript(enabled: boolean): string {
  return `window.__VELA_OPEN_LINKS__ = ${enabled ? 'true' : 'false'}; true;`;
}

/**
 * Wipes the local Telegram Web session (storage, IndexedDB and caches) and
 * reloads the client. The account itself is untouched.
 */
export function clearSessionScript(client: WebClient): string {
  const url = webClientUrl(client);
  return `
(async function () {
  var clearStores = function () {
    try { localStorage.clear(); } catch (e) {}
    try { sessionStorage.clear(); } catch (e) {}
  };
  clearStores();
  try {
    if (indexedDB.databases) {
      var dbs = await indexedDB.databases();
      await Promise.all(dbs.map(function (db) {
        return new Promise(function (resolve) {
          if (!db.name) return resolve();
          var request = indexedDB.deleteDatabase(db.name);
          request.onsuccess = request.onerror = request.onblocked = function () { resolve(); };
        });
      }));
    } else {
      ['tt-global-state', 'GramJs', 'telegram', 'TT', 'tt-user-auth'].forEach(function (name) {
        try { indexedDB.deleteDatabase(name); } catch (e) {}
      });
    }
  } catch (e) {}
  try {
    if (window.caches && caches.keys) {
      var keys = await caches.keys();
      await Promise.all(keys.map(function (key) { return caches.delete(key); }));
    }
  } catch (e) {}
  try {
    document.cookie.split(';').forEach(function (cookie) {
      document.cookie = cookie.replace(/^ +/, '').replace(/=.*/, '=;expires=' + new Date(0).toUTCString() + ';path=/');
    });
  } catch (e) {}
  clearStores();
  location.replace(${JSON.stringify(url)});
})();
true;
`;
}
