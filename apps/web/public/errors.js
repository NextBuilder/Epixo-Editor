// Tells the site that something broke in this browser: the kind of fault, the place in Epixo's own code and which part of
// the site. Never what the fault said, what was being made, or the full address.
(() => {
  const PAGE = 5, DAY = 20, KEY = 'epixo.errors', seen = new Set();
  const count = () => {
    const day = new Date().toISOString().slice(0, 10);
    try {
      const had = JSON.parse(localStorage.getItem(KEY) || 'null'), n = had && had.day == day ? had.n + 1 : 1;
      if (n <= DAY) localStorage.setItem(KEY, JSON.stringify({day, n}));
      return n <= DAY;
    } catch (e) { return true; }
  };
  const place = text => { const m = String(text || '').split(location.origin).slice(1).map(s => /^[^\s?#:]*?([\w.-]{1,60}\.m?js)[^\s:]*:(\d{1,7})(?::(\d{1,7}))?/.exec(s)).find(Boolean); return m ? m.slice(1).filter(Boolean).join(':') : ''; };
  window.epixoError = (e, at) => {
    const kind = e && /^[A-Z][A-Za-z]{2,40}$/.test(e.name) ? e.name : 'Error', where = place(e && e.stack) || place(at), key = kind + where;
    // A fault with no place in our code comes from an add-on in the browser.
    if (!where || seen.has(key) || seen.size >= PAGE || !count()) return;
    seen.add(key);
    fetch('/api/errors', {method: 'POST', keepalive: true, headers: {'content-type': 'application/json'}, body: JSON.stringify({page: location.pathname.split('/')[1].toLowerCase() || 'home', kind, at: where})}).catch(() => {});
  };
  addEventListener('error', e => { if (e.message && !/ResizeObserver/.test(e.message)) window.epixoError(e.error, `${e.filename}:${e.lineno}:${e.colno}`); });
  addEventListener('unhandledrejection', e => window.epixoError(e.reason));
})();
