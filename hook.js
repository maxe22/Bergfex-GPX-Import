// Läuft im Seitenkontext (MAIN world): meldet Antworten von POST-/Upload-Anfragen an das Content-Script,
// damit die ID der neu importierten Aktivität erkannt werden kann.
(() => {
  if (window.__bfxHook) return;
  window.__bfxHook = true;
  const emit = d => { try { window.dispatchEvent(new CustomEvent('bfx-net', { detail: JSON.stringify(d) })); } catch (e) {} };
  const interesting = (method, url) => /^post|put|patch$/i.test(method || '') || /activit|upload|import/i.test(String(url));
  const scan = (url, method, status, text) => {
    try {
      if (!interesting(method, url)) return;
      const t = String(text || '');
      const ids = [...t.matchAll(/(?:id_activity|idActivity|activity_id|activityId|"id")["'\s:=]+"?(\d{6,})/g)].map(m => m[1]);
      emit({ url: String(url).slice(0, 160), method: method || 'GET', status, ids, snippet: t.replace(/\s+/g, ' ').slice(0, 240) });
    } catch (e) {}
  };
  const oOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (m, u) {
    this.__bfx = { m, u };
    this.addEventListener('loadend', () => {
      try {
        const t = (this.responseType === '' || this.responseType === 'text') ? this.responseText : '';
        scan(this.__bfx.u, this.__bfx.m, this.status, t);
      } catch (e) {}
    });
    return oOpen.apply(this, arguments);
  };
  const oFetch = window.fetch;
  window.fetch = function (...a) {
    const p = oFetch.apply(this, a);
    p.then(r => {
      try {
        const method = (a[1] && a[1].method) || (a[0] && a[0].method) || 'GET';
        r.clone().text().then(t => scan(r.url, method, r.status, t)).catch(() => {});
      } catch (e) {}
    }).catch(() => {});
    return p;
  };
})();
