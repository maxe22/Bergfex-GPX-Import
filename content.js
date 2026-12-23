(() => {
  'use strict';
  if (window.top !== window) return;
  if (window.__bfxGpxImport) return;
  window.__bfxGpxImport = true;

  // ---------------------------------------------------------------- Konstanten
  const KEY = 'bfxState';
  const PREFS = 'bfxPrefs';
  const SPORTS = 'bfxSports3'; // Map: „Host|Sprache“ -> Liste
  const VISLBL = 'bfxVisLabels2';
  const LASTKEY = 'bfxLastKey'; // „Host|Sprache“ der zuletzt auf der Aktivitätenliste eingelesenen Optionen
  const PENDING = 'bfxPendingRefresh'; // ↻ wurde auf einer anderen Seite gedrückt -> auf der Liste einlesen // Map: „Host|Sprache“ -> {private,friends,public}
  const NET = 'bfxNet';
  const HIST = 'bfxHistory';
  const SEED_ID = '31543209'; // Beispiel-Aktivität, aus deren Bearbeiten-Formular die Sportarten gelesen werden können
  // Sprachen der Bergfex-Website
  const LANGS = {
    de: 'Deutsch', fr: 'Français', es: 'Español', sv: 'Svenska', da: 'Dansk', hu: 'Magyar', sk: 'Slovenčina', hr: 'Hrvatski',
    ru: 'Русский', en: 'English', it: 'Italiano', nl: 'Nederlands', no: 'Norsk', fi: 'Suomi', cs: 'Čeština', pl: 'Polski',
    sl: 'Slovenščina', ro: 'Română'
  };
  // Beschriftungen der Sichtbarkeit je Sprache (Anzeige im Panel; echte Beschriftungen werden bevorzugt aus der Seite gelesen)
  const VIS_LABELS = {
    de: { private: 'Privat', friends: 'Freunde', public: 'Öffentlich' },
    fr: { private: 'Privé', friends: 'Amis', public: 'Public' },
    es: { private: 'Privado', friends: 'Amigos', public: 'Público' },
    sv: { private: 'Privat', friends: 'Vänner', public: 'Offentlig' },
    da: { private: 'Privat', friends: 'Venner', public: 'Offentlig' },
    hu: { private: 'Privát', friends: 'Barátok', public: 'Nyilvános' },
    sk: { private: 'Súkromné', friends: 'Priatelia', public: 'Verejné' },
    hr: { private: 'Privatno', friends: 'Prijatelji', public: 'Javno' },
    ru: { private: 'Личное', friends: 'Друзья', public: 'Публичное' },
    en: { private: 'Private', friends: 'Friends', public: 'Public' },
    it: { private: 'Privato', friends: 'Amici', public: 'Pubblico' },
    nl: { private: 'Privé', friends: 'Vrienden', public: 'Openbaar' },
    no: { private: 'Privat', friends: 'Venner', public: 'Offentlig' },
    fi: { private: 'Yksityinen', friends: 'Ystävät', public: 'Julkinen' },
    cs: { private: 'Soukromé', friends: 'Přátelé', public: 'Veřejné' },
    pl: { private: 'Prywatne', friends: 'Znajomi', public: 'Publiczne' },
    sl: { private: 'Zasebno', friends: 'Prijatelji', public: 'Javno' },
    ro: { private: 'Privat', friends: 'Prieteni', public: 'Public' }
  };
  // Wortstämme zum Wiedererkennen im Dialog (Rückfall, falls Symbol/Position nicht greifen)
  const VIS = {
    public: ['öffentlich', 'oeffentlich', 'public', 'für alle', 'jeder', 'everyone', 'publique', 'pubblico', 'público', 'publico', 'openbaar',
      'publiczn', 'offentlig', 'nyilvános', 'nyilvanos', 'verejn', 'javno', 'julkinen', 'veřejn', 'публичн', 'открыт', 'общедоступ', 'всем'],
    friends: ['freunde', 'friends', 'amis', 'amici', 'amigos', 'vrienden', 'znajomi', 'vänner', 'vanner', 'venner', 'barát', 'barat',
      'priatelia', 'prijatelji', 'ystävät', 'ystavat', 'přátel', 'pratel', 'друзь', 'prieteni'],
    private: ['privat', 'private', 'nur ich', 'nur für mich', 'only me', 'privé', 'privato', 'privado', 'prive', 'prywatn', 'privát',
      'súkrom', 'sukrom', 'yksityi', 'soukrom', 'zasebn', 'личн', 'частн', 'приват']
  };
  // Eigene Domains: bergfex.de/.at/.ch (Deutsch), .com (Englisch), .fr, .es. Alle anderen Sprachen: Subdomain von bergfex.com (z. B. dk.bergfex.com)
  const TLD_LANG = { de: 'de', at: 'de', ch: 'de', com: 'en', fr: 'fr', es: 'es', cz: 'cs', sk: 'sk', si: 'sl', pl: 'pl' };
  const SUB_LANG = { www: 'en', en: 'en', de: 'de', fr: 'fr', es: 'es', dk: 'da', da: 'da', se: 'sv', sv: 'sv', hu: 'hu', sk: 'sk', hr: 'hr',
    ru: 'ru', it: 'it', nl: 'nl', no: 'no', nb: 'no', fi: 'fi', cz: 'cs', cs: 'cs', pl: 'pl', si: 'sl', sl: 'sl', ro: 'ro' };
  function hostLang(host) {
    const parts = (host || location.hostname).toLowerCase().split('.');
    const tld = parts[parts.length - 1];
    if (tld === 'com') return parts.length >= 3 ? (SUB_LANG[parts[parts.length - 3]] || null) : 'en';
    return TLD_LANG[tld] || null;
  }
  // Automatische Erkennung: zuerst die Domain (eindeutig), dann <html lang>, <meta og:locale>
  function detectLang() {
    const h = hostLang();
    if (h) return h;
    const ogm = document.querySelector('meta[property="og:locale"]');
    for (const c of [document.documentElement.lang, ogm && ogm.content]) {
      let l = (c || '').toLowerCase().replace('_', '-').slice(0, 2);
      if (l === 'nb' || l === 'nn') l = 'no';
      if (LANGS[l]) return l;
    }
    return 'en';
  }
  const siteLang = detectLang;
  const langKey = () => location.hostname + '|' + siteLang();
  // Oberflächentexte (i18n.js): Sprache der Website -> Englisch -> Deutsch
  const I18N = globalThis.BFX_I18N || {};
  function t(key, p) {
    const lang = detectLang();
    let str = I18N[lang] && I18N[lang][key];
    if (str == null) str = I18N.en && I18N.en[key];
    if (str == null) str = I18N.de && I18N.de[key];
    if (str == null) str = key;
    return p ? str.replace(/\{(\w+)\}/g, (m, k) => (p[k] == null ? '' : p[k])) : str;
  }
  const VIS_KEYS = ['private', 'friends', 'public']; // feste Reihenfolge der Optionen im Dialog (Privat, Freunde, Öffentlich)
  const VIS_MENU_RE = /sichtbar|visib|privacy|privatsph|vie privée|privacidad|zichtbaar|widoczn|synlig|láthatós|viditeľ|viditeln|vidljiv|видим|näkyvyy|vizibil|vidnost|datenschutz|freigabe/;
  const DEL_RE = /lösch|delet|supprim|elimin|verwijder|usuń|usun|cancella|borrar|radera|slet|törl|odstr|vymaz|izbriš|izbris|obriš|obris|удал|poista|șterg|sterg|smaz|slett/;
  const TEXT = i => 'bfxText_' + i;
  const FALLBACK_SPORTS = ['Skifahren', 'Snowboard', 'Skitour', 'Langlauf', 'Schneeschuhwandern',
    'Rodeln', 'Wandern', 'Bergsteigen', 'Radfahren', 'Mountainbike', 'Laufen'];
  // Datum am Ende des Namens, z. B. "Silvretta Montafon 2015-03-28" oder "... (28.03.2015)"
  const DATE_RE = /[\s_,\-–—]*\(?(?:\d{4}[-./]\d{1,2}[-./]\d{1,2}|\d{1,2}[-./]\d{1,2}[-./]\d{2,4})(?:[ T]\d{1,2}[:.]\d{2}(?:[:.]\d{2})?Z?)?\)?\s*$/;

  // ---------------------------------------------------------------- Helfer
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const norm = s => (s || '').replace(/\s+/g, ' ').trim().toLowerCase();
  const visible = el => !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length));
  const getKey = async k => (await chrome.storage.local.get(k))[k];
  const setKey = (k, v) => chrome.storage.local.set({ [k]: v });
  let chain = Promise.resolve();
  const locked = fn => { const r = chain.then(fn); chain = r.catch(() => {}); return r; };
  function patch(fields) {
    return locked(async () => {
      const st = (await getKey(KEY)) || {};
      Object.assign(st, fields);
      await setKey(KEY, st);
      return st;
    });
  }
  function log(msg) {
    console.log('[Bergfex-GPX]', msg);
    return locked(async () => {
      const st = (await getKey(KEY)) || {};
      st.log = [...(st.log || []), `${new Date().toLocaleTimeString()}  ${msg}`].slice(-200);
      await setKey(KEY, st);
    });
  }
  async function waitFor(fn, timeout = 3000, step = 250) {
    const end = Date.now() + timeout;
    for (;;) {
      const v = fn();
      if (v) return v;
      if (Date.now() > end) return null;
      await sleep(step);
    }
  }
  // Der Import läuft ausschließlich auf der Aktivitätenliste
  const LIST_PATH_RE = /^\/mybergfex\/activities\.list\/?$/;
  const onListPage = () => LIST_PATH_RE.test(location.pathname);
  const listUrl = () => location.origin + '/mybergfex/activities.list/';
  const elText = el => norm([el.textContent, el.value, el.title, el.getAttribute && el.getAttribute('aria-label')].join(' '));

  // ---------------------------------------------------------------- Import-Verlauf
  async function sha256(text) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  const histKeys = j => [j.hash, j.sig ? 's:' + j.sig : null].filter(Boolean);
  function markImported(job, id) {
    return locked(async () => {
      const h = (await getKey(HIST)) || {};
      const entry = { name: job.title, id: id || null, t: Date.now() };
      for (const k of histKeys(job)) h[k] = entry;
      await setKey(HIST, h);
    });
  }

  // ---------------------------------------------------------------- GPX verarbeiten
  function cleanName(n, strip) {
    const t = (n || '').trim();
    if (!strip) return t;
    const c = t.replace(DATE_RE, '').trim();
    return c || t;
  }

  function processGpx(text, fileName, strip) {
    const doc = new DOMParser().parseFromString(text, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('Kein gültiges XML');
    const root = doc.documentElement;
    if (!root || root.localName !== 'gpx') throw new Error('Keine GPX-Datei');
    const ns = root.namespaceURI;
    const baseFile = cleanName(fileName.replace(/\.gpx$/i, ''), strip);
    let title = null;

    const holders = ['metadata', 'trk', 'rte'].flatMap(tag => [...doc.getElementsByTagNameNS('*', tag)]);
    for (const h of holders) {
      const nameEl = [...h.children].find(c => c.localName === 'name');
      if (nameEl) {
        const nn = cleanName(nameEl.textContent, strip);
        nameEl.textContent = nn;
        if (!title && h.localName === 'trk') title = nn;
      }
    }
    // Spuren ohne Namen bekommen den (bereinigten) Dateinamen
    for (const trk of doc.getElementsByTagNameNS('*', 'trk')) {
      if (![...trk.children].some(c => c.localName === 'name')) {
        const n = doc.createElementNS(ns, 'name');
        n.textContent = baseFile;
        trk.insertBefore(n, trk.firstChild);
        if (!title) title = baseFile;
      }
    }
    // Signatur: Startzeit + Anzahl Trackpunkte (erkennt dieselbe Aufzeichnung auch bei anderem Dateiinhalt)
    let sig = null;
    const pts = doc.getElementsByTagNameNS('*', 'trkpt');
    if (pts.length) {
      const tm = pts[0].getElementsByTagNameNS('*', 'time')[0];
      if (tm && tm.textContent.trim()) sig = tm.textContent.trim() + '|' + pts.length;
    }
    let out = new XMLSerializer().serializeToString(doc);
    if (!/^\s*<\?xml/.test(out)) out = '<?xml version="1.0" encoding="UTF-8"?>\n' + out;
    return { text: out, fname: baseFile + '.gpx', title: title || baseFile, sig };
  }

  // ---------------------------------------------------------------- Seiten-Elemente finden
  function findFileInput() {
    const all = [...document.querySelectorAll('input[type=file]')];
    return all.find(i => !i.accept || /gpx|xml|\*\/\*|\.\*/i.test(i.accept)) || all[0] || null;
  }

  function findImportTrigger() {
    const cands = [...document.querySelectorAll('a,button,[role=button],label,input[type=button]')].filter(visible);
    let best = null, bestScore = 0;
    for (const el of cands) {
      const t = elText(el);
      const href = el.getAttribute('href') || '';
      if (/^mailto:|logout|abmelden/.test(href + t)) continue;
      let score = 0;
      if (/gpx/.test(t + ' ' + href)) score += 3;
      if (/import/.test(t + ' ' + href)) score += 2;
      if (/hochladen|upload/.test(t + ' ' + href)) score += 1;
      if (score > bestScore) { best = el; bestScore = score; }
    }
    return best;
  }

  // ---- Auswahlfelder im Bearbeiten-Formular (Select, Radio oder Klick-Element)
  const stripCount = x => norm(x).replace(/\s*\(\d+\)\s*$/, '');
  const matches = (txt, targets) => {
    const t = stripCount(txt);
    return targets.some(x => t === x || t.startsWith(x + ' '));
  };
  const SPORT_WORDS = /ski|wander|snowboard|lauf|rad|berg|schnee|rodel|hik|run|cycl|walk|síel|lyž|лыж|schi|narciar|smuč|laskett|sci\b|esqu|senderis|randon|escursion|wandel|hardlop|fiets|vandr|løb|cykl|retk|pěš|turist|pješ|planin|бег|вело|ходьб|поход/;
  const DEFAULT_SKI_RE = /^skifahren|ski|síel|lyž|лыж|schi|narciar|smuč|laskett|\bsci\b|esqu/i;
  const NOT_ALPINE_RE = /tour|cross|langlauf|nordic|rando|fond|snowboard|travesía|travesia|scialpin|skating|běž|bež|bieg|längd|langrenn|langrend|hiihto/i;
  const AUTO_SKI = '__ski__'; // „Skifahren (automatisch erkennen)“, falls keine Sportartenliste lesbar ist
  // Bekannte Bezeichnungen für „Skifahren“ (alpin) in den Bergfex-Sprachen
  const SKI_NAMES = ['skifahren', 'ski alpin', 'alpiner skilauf', 'skiing', 'alpine skiing', 'downhill skiing', 'ski', 'esquí', 'esqui', 'esquí alpino',
    'sci', 'sci alpino', 'skidåkning', 'alpin skidåkning', 'skiløb', 'skikjøring', 'alpint', 'síelés', 'lyžovanie', 'lyžování', 'skijanje',
    'горные лыжи', 'лыжи', 'skiën', 'laskettelu', 'narciarstwo', 'narciarstwo zjazdowe', 'smučanje', 'schi', 'schi alpin'];
  // Rangfolge: 1. bekannter Name  2. beginnt wie „Skifahren/Skiing/Ski …“  3. Ski-Muster ohne Langlauf/Tour  4. irgendein Ski-Muster
  function defaultSport(list) {
    const n = x => stripCount(x);
    return list.find(x => SKI_NAMES.includes(n(x))) ||
      list.find(x => /^(skifahren|skiing|ski\b|esqu|sci\b|schi\b)/.test(n(x)) && !NOT_ALPINE_RE.test(x)) ||
      list.find(x => DEFAULT_SKI_RE.test(x) && !NOT_ALPINE_RE.test(x)) ||
      list.find(x => DEFAULT_SKI_RE.test(x)) || null;
  }
  let defInfo = '';

  function labelOf(inp, doc) {
    let t = '';
    if (inp.labels && inp.labels.length) t = inp.labels[0].textContent;
    if (!t && inp.id) { const l = doc.querySelector(`label[for="${inp.id.replace(/"/g, '\\"')}"]`); if (l) t = l.textContent; }
    if (!t && inp.closest('label')) t = inp.closest('label').textContent;
    return (t || inp.value || '').replace(/\s+/g, ' ').trim();
  }
  // Selects ohne Filter-Auswahl der Aktivitätenliste („Alle Sportarten“)
  const formSelects = doc => [...doc.querySelectorAll('select')]
    .filter(sel => ![...sel.options].some(o => /alle sportarten/.test(norm(o.textContent))));

  function findChoice(doc, targets, live, loose, hint) {
    const ok = txt => {
      const t = stripCount(txt);
      if (targets instanceof RegExp) return t.length < 40 && targets.test(t) && !NOT_ALPINE_RE.test(t);
      return loose ? targets.some(x => t === x || t.includes(x)) : matches(txt, targets);
    };
    const order = arr => hint
      ? [...arr.filter(e => hint.test(e.name || e.id || '')), ...arr.filter(e => !hint.test(e.name || e.id || ''))]
      : arr;
    for (const sel of order(formSelects(doc))) {
      const opt = [...sel.options].find(o => ok(o.textContent));
      if (opt) return { type: 'select', el: sel, opt };
    }
    for (const r of order([...doc.querySelectorAll('input[type=radio]')])) {
      if (ok(labelOf(r, doc))) return { type: 'radio', el: r };
    }
    if (live) {
      const els = [...doc.querySelectorAll('form li,form a,form label,form button,form span,form div')]
        .filter(el => visible(el) && el.children.length <= 2 && ok(el.textContent));
      if (els[0]) return { type: 'custom', el: els[0] };
    }
    return null;
  }

  // Textbericht über die Formulare einer Seite (für Diagnose und Fehlersuche)
  function formsReport(doc) {
    const out = [];
    [...doc.forms].forEach((f, n) => {
      if (/\/suchen\//.test(f.getAttribute('action') || '')) return;
      const fields = [...f.elements].filter(e => e.name || e.id).slice(0, 40).map(e => {
        let d = `${e.tagName.toLowerCase()}${e.type ? ':' + e.type : ''} ${e.name || e.id}`;
        if (e.tagName === 'SELECT') d += ` [${[...e.options].slice(0, 14).map(o => o.textContent.trim()).join(' | ')}]`;
        if (e.type === 'radio' || e.type === 'checkbox') d += ` = „${labelOf(e, doc)}“${e.checked ? ' (an)' : ''}`;
        return '  • ' + d;
      });
      const btns = [...f.querySelectorAll('button,input[type=submit]')].map(b => (b.textContent || b.value || '').trim()).filter(Boolean);
      out.push(`Formular ${n + 1}: action=${f.getAttribute('action') || '-'} method=${f.method}\n${fields.join('\n')}\n  Buttons: ${btns.join(' | ') || '-'}`);
    });
    return out.join('\n') || 'keine Formulare';
  }

  function sportOptions(doc) {
    const texts = sel => [...sel.options].map(o => o.textContent.trim()).filter(Boolean);
    const clean = t => t.map(x => x.replace(/\s*\(\d+\)\s*$/, ''));
    const sels = formSelects(doc).filter(sel => texts(sel).length >= 3);
    const hinted = sels.filter(sel => /sport|type|typ|activity/i.test((sel.name || '') + ' ' + (sel.id || '')));
    for (const sel of [...hinted, ...sels]) {
      if (texts(sel).some(x => SPORT_WORDS.test(norm(x)))) return clean(texts(sel));
    }
    if (hinted[0]) return clean(texts(hinted[0]));
    const groups = {};
    for (const r of doc.querySelectorAll('input[type=radio]')) (groups[r.name] = groups[r.name] || []).push(labelOf(r, doc));
    for (const g of Object.values(groups)) {
      if (g.length >= 3 && g.some(x => SPORT_WORDS.test(norm(x)))) return g;
    }
    return [];
  }
  // Sportarten aus dem Filter der Aktivitätenliste (immer in der Sprache der Seite; nur Sportarten mit eigenen Aktivitäten)
  function filterSports() {
    const sel = document.querySelector('select#typ, select[name=type]');
    if (!sel) return [];
    let opts = [...sel.options];
    const withValue = opts.filter(o => (o.value || '').trim() !== '');
    opts = withValue.length && withValue.length < opts.length ? withValue : opts.slice(1);
    return opts.map(o => o.textContent.replace(/\s*\(\d+\)\s*$/, '').trim()).filter(Boolean);
  }

  async function applyChoice(c) {
    if (c.type === 'select') {
      c.el.value = c.opt.value;
      c.opt.selected = true;
      c.el.dispatchEvent(new Event('input', { bubbles: true }));
      c.el.dispatchEvent(new Event('change', { bubbles: true }));
    } else {
      c.el.click();
      if (c.type === 'radio') { c.el.checked = true; c.el.dispatchEvent(new Event('change', { bubbles: true })); }
    }
  }

  function findSaveButton(scope) {
    const re = /speichern|übernehmen|änderungen|aktualisieren|\bsave\b|enregistrer|salvare|guardar|opslaan|zapisz/;
    for (const p of [scope, document].filter(Boolean)) {
      const all = [...p.querySelectorAll('button,input[type=submit],input[type=button],a.button,a.btn,[role=button]')].filter(visible);
      const b = all.find(x => re.test(norm(x.textContent || x.value))) ||
        (p === scope ? all.find(x => x.type === 'submit') : null);
      if (b) return b;
    }
    return null;
  }

  async function cacheSports() {
    if (!/activities\.edit/.test(location.pathname)) return;
    const opts = sportOptions(document);
    if (!opts.length) return;
    const last = await getKey(LASTKEY);
    if (last) await saveSports(opts, last); // Sprache wird nur auf der Aktivitätenliste erkannt
  }

  async function saveSports(list, key) {
    const map = (await getKey(SPORTS)) || {};
    if (JSON.stringify(map[key]) !== JSON.stringify(list)) { map[key] = list; await setKey(SPORTS, map); }
  }
  // IDs eigener Aktivitäten (zuletzt importierte zuerst), um Bearbeiten-/Detailseiten auszulesen
  async function knownActivityIds() {
    const hist = (await getKey(HIST)) || {};
    const fromHist = Object.values(hist).map(e => e.id).filter(Boolean).reverse();
    const fromPage = [...idsFromText(document.documentElement.innerHTML, new Set())];
    return [...new Set([...fromHist, ...fromPage, SEED_ID].map(String))];
  }
  async function loadSports(force, key) {
    const map = (await getKey(SPORTS)) || {};
    if (!force && map[key] && map[key].length) return map[key];
    for (const id of (await knownActivityIds()).slice(0, 4)) {
      const opts = await sportsFromEditPage(id);
      if (opts.length) { await saveSports(opts, key); return opts; }
    }
    const fl = filterSports();
    if (fl.length) { await saveSports(fl, key); return fl; }
    return [];
  }
  // Beschriftungen der Sichtbarkeit aus dem Dialog der Aktivitätsseite (Symbolklassen icon-state-…)
  async function loadVisLabels(force, key) {
    const map = (await getKey(VISLBL)) || {};
    if (!force && key in map) return map[key] || null;
    for (const id of (await knownActivityIds()).slice(0, 3)) {
      try {
        const r = await fetch(`${location.origin}/mybergfex/ski-activities/${id}/`, { credentials: 'include' });
        const doc = new DOMParser().parseFromString(await r.text(), 'text/html');
        const found = {};
        for (const i of doc.querySelectorAll('[class*="icon-state-"]')) {
          const k = iconKey(i);
          const c = i.closest(OPT_SEL) || i.parentElement;
          const t = ((c && c.textContent) || '').replace(/\s+/g, ' ').trim();
          if (k && t && t.length < 30 && !found[k]) found[k] = t;
        }
        if (found.private && found.friends && found.public) {
          map[key] = found;
          await setKey(VISLBL, map);
          return found;
        }
      } catch (e) { /* nächste ID */ }
    }
    map[key] = 0;
    await setKey(VISLBL, map);
    return null;
  }

  async function sportsFromEditPage(id) {
    try {
      const r = await fetch(`${location.origin}/mybergfex/activities.edit/?id_activity=${id}`, { credentials: 'include' });
      const doc = new DOMParser().parseFromString(await r.text(), 'text/html');
      const opts = sportOptions(doc);
      return opts;
    } catch (e) { return []; }
  }

  // ---- Aktivitäts-IDs (um die neu importierte Aktivität zu finden)
  const ID_RE = /id_activity[=":\s]+(\d{5,})/g;
  const LINK_RE = /mybergfex|activit/i;
  function idsFromText(t, set) { for (const m of t.matchAll(ID_RE)) set.add(m[1]); return set; }
  function linkIds(doc, set) {
    for (const a of doc.querySelectorAll('a[href]')) {
      const h = a.getAttribute('href') || '';
      if (LINK_RE.test(h)) for (const m of h.matchAll(/\d{6,}/g)) set.add(m[0]);
    }
    return set;
  }
  function domIds() { return linkIds(document, idsFromText(document.documentElement.innerHTML, new Set())); }
  async function collectIds(urls) {
    const ids = domIds();
    for (const u of urls) {
      try {
        const r = await fetch(u, { credentials: 'include' });
        const t = await r.text();
        idsFromText(t, ids);
        linkIds(new DOMParser().parseFromString(t, 'text/html'), ids);
      } catch (e) { /* ignorieren */ }
    }
    return ids;
  }
  const dialogs = () => [...document.querySelectorAll('.modal,[role=dialog],dialog,.swal2-popup,.bootbox,.mfp-content,.fancybox-content')].filter(visible);
  function describeDialog(d) {
    const txt = (d.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 300);
    const ctr = [...d.querySelectorAll('a,button,input[type=submit]')].filter(visible).slice(0, 12).map(x =>
      `„${(x.textContent || x.value || x.title || '').replace(/\s+/g, ' ').trim().slice(0, 40)}“${x.getAttribute('href') ? ' href=' + x.getAttribute('href') : ''}`);
    return `Text: ${txt}\n  Schaltflächen: ${ctr.join('   ') || '-'}`;
  }
  const listUrls = s => [...new Set([s.uploadUrl, location.origin + '/mybergfex/activities/', location.origin + '/mybergfex/'].filter(Boolean))];
  const editUrl = id => `${location.origin}/mybergfex/activities.edit/?id_activity=${id}`;

  // ---------------------------------------------------------------- Ablauf-Engine
  let busy = false;

  async function nextJob(s, status, msg) {
    s.jobs[s.idx].status = status;
    await log(msg);
    await patch({ jobs: s.jobs, idx: s.idx + 1, phase: 'upload', phaseStart: Date.now(), attempts: 0, activityId: null, editNav: 0, visTries: 0, delNav: 0, delUrls: null, doneMsg: null, listNav: 0 });
    if (s.idx + 1 < s.jobs.length && !onListPage()) {
      location.href = listUrl();
      return 'navigating';
    }
    return 'continue';
  }

  // Abschluss einer Datei: ggf. zuerst die alte (überschriebene) Aktivität löschen
  async function finishJob(s, job, msg) {
    if (job.oldId && String(job.oldId) !== String(s.activityId)) {
      await log(t('delStart', { id: job.oldId }));
      await patch({ phase: 'delete', phaseStart: Date.now(), doneMsg: msg, delNav: 0, delUrls: null });
      return 'continue';
    }
    return nextJob(s, 'done', msg);
  }

  async function finish(s) {
    const ok = s.jobs.filter(j => j.status === 'done').length;
    const bad = s.jobs.length - ok;
    await log(t('summary', { ok, n: s.jobs.length, bad: bad ? t('summaryBad', { b: bad }) : '' }));
    await chrome.storage.local.remove(s.jobs.map((_, i) => TEXT(i)));
    await patch({ running: false, phase: 'done' });
  }

  // „Einträge pro Seite“ auf 100 stellen (Select oder Zahlen-Schaltfläche); Rückgabe: 'ok' | 'changed' | null
  async function setPageSize(n) {
    for (const sel of document.querySelectorAll('select')) {
      const num = o => (/^\s*\d+\s*$/.test(o.value) ? parseInt(o.value, 10) : /^\s*\d+\s*$/.test(o.textContent) ? parseInt(o.textContent, 10) : NaN);
      const nums = [...sel.options].map(num).filter(x => !isNaN(x));
      if (nums.length >= 3 && nums.includes(n)) {
        const opt = [...sel.options].find(o => num(o) === n);
        if (sel.value === opt.value) return 'ok';
        sel.value = opt.value;
        opt.selected = true;
        sel.dispatchEvent(new Event('input', { bubbles: true }));
        sel.dispatchEvent(new Event('change', { bubbles: true }));
        return 'changed';
      }
    }
    const els = [...document.querySelectorAll('a,button,li,span,label')].filter(visible)
      .filter(e => !e.children.length && norm(e.textContent) === String(n));
    for (const e of els) {
      if (/\b(10|20|25|50)\b/.test(norm(e.parentElement && e.parentElement.textContent))) {
        e.click();
        return 'changed';
      }
    }
    return null;
  }

  async function ensurePageSize(s) {
    if (s.pageSizeJob === s.idx) return;
    await patch({ pageSizeJob: s.idx });
    const r = await setPageSize(100);
    if (r === 'changed') {
      await log(t('pageSize'));
      await sleep(2500);
    } else if (!r && !s.pageSizeWarned) {
      await patch({ pageSizeWarned: true });
      await log(t('pageSizeWarn'));
    }
  }

  async function phaseUpload(s, job) {
    if (!onListPage()) {
      if ((s.listNav || 0) >= 2) {
        return nextJob(s, 'failed', t('listUnreach', { f: job.fname }));
      }
      await patch({ listNav: (s.listNav || 0) + 1 });
      await log(t('goList'));
      location.href = listUrl();
      return 'navigating';
    }
    await ensurePageSize(s);
    let input = await waitFor(findFileInput, 1500);
    if (!input) {
      const trig = findImportTrigger();
      if (trig && (s.attempts || 0) < 4) {
        await patch({ attempts: (s.attempts || 0) + 1 });
        await log(t('openImport', { x: (trig.textContent || trig.value || '').trim().slice(0, 40) }));
        trig.click();
        input = await waitFor(findFileInput, 5000);
      }
    }
    if (!input) {
      return nextJob(s, 'failed', t('noUpload', { f: job.fname }));
    }
    const text = await getKey(TEXT(s.idx));
    if (!text) return nextJob(s, 'failed', t('noContent', { f: job.fname }));

    // Ist das Feld versteckt (Modal), zuerst den Import-Dialog öffnen
    if (!visible(input)) {
      const trig = findImportTrigger();
      if (trig) { trig.click(); await sleep(800); }
    }
    const uploadUrl = location.href.split('#')[0];
    const tmp = { uploadUrl };
    const before = [...(await collectIds(listUrls(tmp)))];
    await setKey(NET, []);
    await log(t('uploading', { i: s.idx + 1, n: s.jobs.length, f: job.fname, t: job.title }));
    // Phase VOR dem Upload sichern, falls die Seite danach navigiert
    await patch({ phase: 'afterUpload', phaseStart: Date.now(), uploadUrl, beforeIds: before });

    const dt = new DataTransfer();
    dt.items.add(new File([text], job.fname, { type: 'application/gpx+xml' }));
    input.files = dt.files;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));

    await sleep(2000);
    if (location.href.split('#')[0] === uploadUrl) {
      const form = input.form || input.closest('form');
      if (form) {
        const btns = [...form.querySelectorAll('button,input[type=submit]')];
        const b = btns.find(x => /hochladen|import|upload|senden|absenden|speichern|weiter/.test(elText(x))) ||
          btns.find(x => x.type === 'submit');
        if (b) { await log(t('confirm', { x: (b.textContent || b.value || 'Submit').trim() })); b.click(); }
        else if (form.requestSubmit) { await log('Sende Upload-Formular ab.'); form.requestSubmit(); }
      }
    }
    return 'continue';
  }

  // Neu importierte Aktivität finden (ID), dann deren Bearbeiten-Seite öffnen
  async function phaseAfterUpload(s, job) {
    const before = new Set(s.beforeIds || []);
    const deadline = s.phaseStart + 90000;
    let lastDump = 0, clicked = false;
    for (;;) {
      let id = null, src = '';
      const urlId = new URLSearchParams(location.search).get('id_activity');
      if (urlId && !before.has(urlId)) { id = urlId; src = 'URL'; }
      if (!id) {
        const net = ((await getKey(NET)) || []).filter(x => !before.has(x)).sort((a, b) => Number(b) - Number(a));
        if (net.length) { id = net[0]; src = 'upload'; }
      }
      if (!id) {
        const now = await collectIds(listUrls(s));
        const fresh = [...now].filter(x => !before.has(x)).sort((a, b) => Number(b) - Number(a));
        if (fresh.length) { id = fresh[0]; src = 'list'; }
      }
      if (id) {
        await log(t('foundNew', { id, src }));
        await markImported(job, id);
        await patch({ activityId: id, phase: 'edit', phaseStart: Date.now(), editNav: 0 });
        return 'continue';
      }
      const dl = dialogs();
      if (dl.length && Date.now() - lastDump > 25000) {
        lastDump = Date.now();
        await log('Dialog nach dem Upload:\n  ' + dl.map(describeDialog).join('\n  '));
      }
      if (dl.length && !clicked && Date.now() - s.phaseStart > 8000) {
        const ctl = [...dl[0].querySelectorAll('a,button')].filter(visible)
          .find(x => /bearbeiten|zur aktivität|aktivität (öffnen|ansehen|anzeigen)|details|anzeigen|ansehen/.test(elText(x)));
        if (ctl) {
          clicked = true;
          await log(`Klicke im Dialog: „${(ctl.textContent || '').trim().slice(0, 40)}“`);
          ctl.click();
        }
      }
      if (Date.now() > deadline) {
        return nextJob(s, 'failed', t('noNew', { f: job.fname }));
      }
      await sleep(3000);
    }
  }

  async function phaseEdit(s, job) {
    const onEdit = /activities\.edit/.test(location.pathname) &&
      new URLSearchParams(location.search).get('id_activity') === String(s.activityId);
    if (!onEdit) {
      if ((s.editNav || 0) >= 2) return nextJob(s, 'failed', t('editFail', { f: job.fname }));
      await patch({ editNav: (s.editNav || 0) + 1 });
      location.href = editUrl(s.activityId);
      return 'navigating';
    }
    const sportT = s.sport === AUTO_SKI ? DEFAULT_SKI_RE : [stripCount(s.sport)];
    const deadline = s.phaseStart + 45000;
    for (;;) {
      await cacheSports();
      let sc = findChoice(document, sportT, true);
      if (!sc && s.sportLen) {
        // Fallback bei Sprachwechsel: gleiche Listenlänge -> gleiche Position
        const opts = sportOptions(document);
        if (opts.length === s.sportLen && opts[s.sportIdx]) sc = findChoice(document, [stripCount(opts[s.sportIdx])], true);
      }
      if (sc) {
        await applyChoice(sc);
        const chosen = sc.type === 'select' ? sc.opt.textContent.trim() : sc.type === 'radio' ? labelOf(sc.el, document) : (sc.el.textContent || '').trim();
        await log(t('sportSet', { s: chosen.replace(/\s+/g, ' ').slice(0, 40), auto: s.sport === AUTO_SKI ? t('autoDet') : '' }));
        await sleep(300);
        await sleep(500);
        const form = sc.el.closest('form');
        const btn = findSaveButton(form);
        let viewUrl = null;
        try {
          const nx = document.querySelector('input[name=next]');
          if (nx && nx.value) viewUrl = new URL(nx.value, location.origin).href;
        } catch (e) { /* ignorieren */ }
        await patch({ phase: 'saving', phaseStart: Date.now(), viewUrl });
        if (btn) {
          await log(t('saving', { x: (btn.textContent || btn.value || '').trim() }));
          btn.click();
        } else if (form && form.requestSubmit) {
          await log('Speichern-Button nicht gefunden, sende Formular ab.');
          form.requestSubmit();
        } else {
          await log('⚠ Kein Speichern-Button gefunden.');
        }
        return 'continue';
      }
      if (Date.now() > deadline) {
        return nextJob(s, 'failed', t('sportMiss', { f: job.fname, s: s.sport }));
      }
      await sleep(800);
    }
  }

  async function phaseSaving(s, job) {
    await sleep(2500);
    if (/activities\.edit/.test(location.pathname)) {
      if (s.viewUrl && !/activities\.edit/.test(s.viewUrl)) {
        await log(t('openView'));
        await patch({ phase: 'vis', phaseStart: Date.now() });
        location.href = s.viewUrl;
        return 'navigating';
      }
      return finishJob(s, job, t('savedWarn', { t: job.title, id: s.activityId, m: t('wEditStay') }));
    }
    await patch({ phase: 'vis', phaseStart: Date.now() });
    return 'continue';
  }

  // ---- Sichtbarkeit über das Pfeil-Menü neben „Bearbeiten“ auf der Aktivitätsseite
  const MENU_SEL = '.dropdown-menu,[role=menu],ul.dropdown';
  const TOGGLE_SEL = '.dropdown-toggle,[data-toggle=dropdown],[data-bs-toggle=dropdown],[aria-haspopup=true],[aria-haspopup=menu]';
  function menuOf(t) {
    const n = t.nextElementSibling;
    if (n && n.matches && n.matches(MENU_SEL)) return n;
    const c = t.getAttribute('aria-controls');
    if (c && document.getElementById(c)) return document.getElementById(c);
    return (t.parentElement && t.parentElement.querySelector(MENU_SEL)) || null;
  }
  function findVisToggle() {
    const edit = [...document.querySelectorAll('a,button')].filter(visible)
      .find(el => /activities\.edit/.test(el.getAttribute('href') || '') || /^bearbeiten$/.test(norm(el.textContent)));
    const scopes = [];
    if (edit) { let p = edit.parentElement; for (let i = 0; i < 3 && p; i++) { scopes.push(p); p = p.parentElement; } }
    scopes.push(document);
    for (const sc of scopes) {
      const ts = [...sc.querySelectorAll(TOGGLE_SEL)].filter(visible).filter(x => x !== edit);
      const withGpx = ts.find(t => { const m = menuOf(t); return m && /gpx/.test(norm(m.textContent)); });
      if (withGpx) return withGpx;
      if (ts.length && sc !== document) return ts[0];
    }
    // Fallback: Schaltfläche direkt neben „Bearbeiten“ (Pfeil-Symbol)
    if (edit) {
      let n = edit.nextElementSibling;
      for (let i = 0; i < 2 && n; i++, n = n.nextElementSibling) {
        if (n.matches('a,button') && visible(n) && norm(n.textContent).length <= 3) return n;
      }
    }
    return null;
  }
  const leafItems = root => [...root.querySelectorAll('a,button,li,label,[role=menuitem],.dropdown-item')]
    .filter(visible)
    .filter(el => !el.querySelector('a,button,li,label,[role=menuitem],.dropdown-item'));
  const looseMatch = (el, targets) => { const t = stripCount(el.textContent); return targets.some(x => t === x || t.includes(x)); };
  const openMenuRoot = t => {
    const m = menuOf(t);
    if (m && visible(m)) return m;
    return [...document.querySelectorAll('.dropdown-menu.show,.show > .dropdown-menu,[role=menu]')].filter(visible)[0] || m || document;
  };

  // ---- robuste Menü-Erkennung: ein Menü gilt als geöffnet, wenn ein neuer „GPX …“-Eintrag sichtbar wird
  const findEditBtn = () => [...document.querySelectorAll('a,button')].filter(visible)
    .find(el => /activities\.edit/.test(el.getAttribute('href') || '') || /^bearbeiten$/.test(norm(el.textContent))) || null;
  const gpxEls = () => [...document.querySelectorAll('a,button,li,label,div,span,[role=menuitem],[class*="icon-download"]')].filter(visible).filter(el => {
    if (el.matches('[class*="icon-download"]')) return true; // sprachunabhängig
    const t = norm(el.textContent);
    return /gpx/.test(t) && t.length < 40 && !el.querySelector('a,button,li,div');
  });
  function itemsGeneric(root) {
    const seen = new Set(), out = [];
    for (const el of root.querySelectorAll('*')) {
      if (el.children.length || !visible(el) || !norm(el.textContent)) continue;
      let c = el.closest('a,button,li,label,[role=menuitem]');
      if (!c || !root.contains(c)) c = el;
      if (seen.has(c)) continue;
      seen.add(c); out.push(c);
    }
    return out;
  }
  function climbRoot(el) {
    let r = el.parentElement;
    for (let i = 0; i < 4 && r; i++, r = r.parentElement) if (itemsGeneric(r).length >= 2) return r;
    return el.parentElement || el;
  }
  const DENY = /merken|favorit|bookmark|save|enregistr|salvare|guardar|opslaan|teilen|share|partag|condivid|compartir|lösch|delet|supprim|elimin|entfern|melden|report|profil/;
  const hasClickAttr = el => el.getAttributeNames().some(n => /^(@click|x-on:click)/.test(n) && !/outside|away/.test(n));
  function neighborCandidates() {
    const edit = findEditBtn();
    if (!edit) return [];
    const ok = el => {
      if (el === edit || edit.contains(el) || el.contains(edit) || !visible(el)) return false;
      if (DENY.test(norm(el.textContent) + ' ' + norm(el.getAttribute('aria-label') || '') + ' ' + (el.getAttribute('href') || ''))) return false;
      const href = el.getAttribute('href');
      if (el.tagName === 'A' && href && !/^#|^javascript/.test(href)) return false; // keine Navigation auslösen
      return true;
    };
    const out = [];
    const add = el => { if (ok(el) && !out.includes(el)) out.push(el); };
    // 1. Geschwister des Bearbeiten-Buttons samt Unterelementen
    for (const sib of [edit.nextElementSibling, edit.previousElementSibling]) {
      if (!sib) continue;
      add(sib);
      [...sib.querySelectorAll('*')].slice(0, 8).forEach(add);
    }
    // 2. Elemente mit Alpine-Klick-Handler (@click / x-on:click) in der Umgebung
    let p = edit.parentElement;
    for (let i = 0; i < 4 && p; i++, p = p.parentElement) {
      for (const el of p.querySelectorAll('*')) if (hasClickAttr(el)) add(el);
    }
    // 3. klassische Schaltflächen
    p = edit.parentElement;
    for (let i = 0; i < 3 && p; i++, p = p.parentElement) {
      for (const el of p.querySelectorAll('a,button,[role=button],[tabindex]')) add(el);
    }
    return out.slice(0, 12);
  }
  const descEl = el => {
    const attrs = el.getAttributeNames().filter(n => /^(@|x-)/.test(n)).slice(0, 3).join(',');
    const cls = typeof el.className === 'string' ? el.className.slice(0, 40) : '';
    return `<${el.tagName.toLowerCase()} class="${cls}"${attrs ? ' ' + attrs : ''}> „${(el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 20)}“`;
  };
  function editContextHtml() {
    const e = findEditBtn();
    if (!e) return '(kein Bearbeiten-Button sichtbar)';
    let box = e.parentElement || e;
    for (let i = 0; i < 3 && box.parentElement && box.outerHTML.length < 600; i++) box = box.parentElement;
    const c = box.cloneNode(true);
    c.querySelectorAll('svg').forEach(v => v.replaceWith(document.createTextNode('[svg]')));
    c.querySelectorAll('picture,img').forEach(v => v.remove());
    c.querySelectorAll('*').forEach(el => {
      for (const n of ['src', 'srcset', 'd', 'style', 'viewBox']) el.removeAttribute(n);
      const k = el.getAttribute('class');
      if (k && k.length > 40) el.setAttribute('class', k.slice(0, 40) + '…');
    });
    return c.outerHTML.replace(/\s+/g, ' ').slice(0, 2800);
  }

  // Menüeintrag über sein Symbol finden (icon-visibility, icon-trash, icon-download …) – unabhängig von der Sprache
  const itemByIcon = (root, re) => {
    const i = [...root.querySelectorAll('[class*="icon-"]')].find(x => re.test(x.getAttribute('class') || ''));
    return i ? (i.closest('button,a,[role=menuitem],.cursor-pointer') || i.parentElement) : null;
  };
  function sanitizedHtml(el, max) {
    const c = el.cloneNode(true);
    c.querySelectorAll('svg').forEach(v => v.replaceWith(document.createTextNode('[svg]')));
    c.querySelectorAll('picture,img').forEach(v => v.remove());
    c.querySelectorAll('*').forEach(e => {
      for (const n of ['src', 'srcset', 'd', 'style', 'viewBox']) e.removeAttribute(n);
      const k = e.getAttribute('class');
      if (k && k.length > 40) e.setAttribute('class', k.slice(0, 40) + '…');
    });
    return c.outerHTML.replace(/\s+/g, ' ').slice(0, max);
  }
  function freshHtml(snap) {
    const fresh = [...document.querySelectorAll('body *')].filter(visible).filter(e => !snap.all.has(e));
    const set = new Set(fresh);
    const tops = fresh.filter(e => !set.has(e.parentElement)).sort((a, b) => b.outerHTML.length - a.outerHTML.length);
    return tops[0] ? sanitizedHtml(tops[0], 2500) : '(keine neuen sichtbaren Elemente)';
  }

  // ---- Optionen im Sichtbarkeits-Dialog (Privat / Freunde / Öffentlich) – sprachunabhängig
  const VIS_LABEL_RE = new RegExp(Object.values(VIS).flat().map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'));
  const OPT_SEL = 'label,button,a,li,[role=radio],[role=option]';
  const BTN_SEL = 'button,a,[role=button],input[type=submit]';
  const CANCEL_RE = /abbrech|cancel|schließ|close|annul|zurück|\bback\b|^nein$|^no$|sluit|anuluj|cerrar|chiudi|fermer/;
  const visElems = () => [...document.querySelectorAll('label,button,a,li,div,span,p,[role=radio],[role=option],[role=menuitem]')]
    .filter(visible)
    .filter(el => {
      const t = norm(el.textContent);
      return t.length < 60 && VIS_LABEL_RE.test(t) && !el.querySelector('label,button,a,li,div,p');
    });
  const optLike = () => [...document.querySelectorAll(OPT_SEL)].filter(visible)
    .filter(el => !el.querySelector(OPT_SEL) && (norm(el.textContent) || el.querySelector('[class*="icon-state-"]')));
  const iconsNow = () => [...document.querySelectorAll('[class*="icon-state-"]')].filter(visible);
  const allBtns = () => new Set([...document.querySelectorAll(BTN_SEL)].filter(visible));
  const freshBtns = (base, exclude = []) => [...document.querySelectorAll(BTN_SEL)].filter(visible)
    .filter(b => !base.has(b) && norm(b.textContent || b.value) && !CANCEL_RE.test(norm(b.textContent || b.value)) &&
      !exclude.some(o => o === b || o.contains(b) || b.contains(o)));
  const snapshot = () => ({ els: new Set(visElems()), icons: new Set(iconsNow()), opts: new Set(optLike()), btns: allBtns(),
    all: new Set([...document.querySelectorAll('body *')].filter(visible)) });

  // Symbolklasse (icon-state-…) → Sichtbarkeit; „friends“ ist von Bergfex bekannt, die anderen sind Annahmen
  function iconKey(el) {
    const i = el.matches('[class*="icon-state-"]') ? el : el.querySelector('[class*="icon-state-"]');
    const m = i && (i.getAttribute('class') || '').match(/icon-state-([\w-]+)/);
    if (!m) return null;
    const k = m[1].toLowerCase();
    if (/friend/.test(k)) return 'friends';
    if (/priv|\bme\b|self|only|lock/.test(k)) return 'private';
    if (/pub|all|every|open|world|global/.test(k)) return 'public';
    return null;
  }
  function pickOption(list, targets) {
    const exact = list.filter(e => targets.includes(stripCount(e.textContent)));
    const pool = exact.length ? exact : list.filter(e => looseMatch(e, targets));
    return pool.sort((a, b) => norm(a.textContent).length - norm(b.textContent).length)[0] || null;
  }
  // 1. Beschriftung (de/en/fr/it/es/nl/pl)  2. Symbolklasse  3. Position: genau drei neue gleichrangige Optionen
  function pickDialogOption(base, key, targets) {
    const fresh = visElems().filter(e => !base.els.has(e));
    const byText = pickOption(fresh, targets);
    if (byText) return { el: byText, how: 'Text', group: fresh };
    const icons = iconsNow().filter(i => !base.icons.has(i));
    const ic = icons.find(i => iconKey(i) === key);
    if (ic) return { el: ic.closest(OPT_SEL) || ic.closest('[class*="cursor-pointer"]') || ic.parentElement, how: 'Symbol', group: icons };
    const opts = optLike().filter(o => !base.opts.has(o));
    for (let level = 1; level <= 2; level++) {
      const groups = new Map();
      for (const o of opts) {
        let a = o;
        for (let i = 0; i < level && a.parentElement; i++) a = a.parentElement;
        groups.set(a, [...(groups.get(a) || []), o]);
      }
      for (const g of groups.values()) if (g.length === 3) return { el: g[VIS_KEYS.indexOf(key)], how: 'Position', group: g };
    }
    return null;
  }

  async function phaseVis(s, job) {
    const targets = [...(VIS[s.vis] || VIS.public), norm(s.visLabel || '')].filter(Boolean);
    const warn = m => finishJob(s, job, t('savedWarn', { t: job.title, id: s.activityId, m }));
    if ((s.visTries || 0) >= 2) return warn(t('wVisLoop'));
    await patch({ visTries: (s.visTries || 0) + 1 });

    const edit = await waitFor(findEditBtn, 20000, 500);
    if (!edit) {
      await log('HTML der Seite (Ausschnitt): ' + editContextHtml());
      return warn(t('wEditBtn', { p: location.pathname }));
    }
    await sleep(800);
    const cands = [...new Set([findVisToggle(), ...neighborCandidates()].filter(Boolean))];
    await log(`Menü-Kandidaten: ${cands.map(descEl).join('  ') || 'keine'}`);
    let root = null;
    for (const c of cands) {
      const base = new Set(gpxEls());
      c.click();
      await sleep(600);
      const g = gpxEls().filter(e => !base.has(e));
      if (g.length) { root = climbRoot(g[0]); break; }
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    }
    if (!root) {
      await log('Kein Menü mit „GPX“-Eintrag geöffnet. HTML um „Bearbeiten“: ' + editContextHtml());
      return warn(t('wMenu'));
    }
    const items = itemsGeneric(root);
    const names = list => list.map(i => '„' + (i.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40) + '“').join(' | ') || '-';
    await log(`Menü-Einträge: ${names(items)}`);
    let hit = items.find(i => looseMatch(i, targets));
    let viaDialog = false, snap = null, dlg = null;
    if (!hit) {
      // Untermenü „Sichtbarkeit anpassen“: per Beschriftung, sonst Position (direkt nach „GPX Download“)
      const gpxIdx = items.findIndex(i => /gpx/.test(norm(i.textContent)));
      const after = gpxIdx >= 0 ? items[gpxIdx + 1] : null;
      const sub = itemByIcon(root, /icon-visibility/) || items.find(i => VIS_MENU_RE.test(norm(i.textContent))) ||
        (after && !DEL_RE.test(norm(after.textContent)) ? after : null);
      if (sub) {
        snap = snapshot();
        await log(t('openSub', { x: sub.textContent.replace(/\s+/g, ' ').trim().slice(0, 40) }));
        (sub.querySelector('a,button') || sub).click();
        const end = Date.now() + 5000;
        while (Date.now() < end) {
          await sleep(300);
          dlg = pickDialogOption(snap, s.vis, targets);
          if (dlg) break;
        }
        await log(dlg ? `Sichtbarkeits-Dialog erkannt (${dlg.how}): ${names(dlg.group)}` : 'Neue Optionen im Dialog: keine erkannt. Neu sichtbarer HTML-Teil: ' + freshHtml(snap));
        hit = dlg && dlg.el;
        viaDialog = !!hit;
      }
    }
    if (!hit) return warn(t('wVisMiss', { v: targets[0] }));

    if (viaDialog) {
      // Phase VOR dem Speichern sichern: „Speichern“ lädt die Seite neu, danach darf der Dialog nicht erneut geöffnet werden
      await patch({ phase: 'visDone', phaseStart: Date.now() });
      await log(t('chooseVis', { v: `${s.vis} [${dlg.how}]`, x: hit.textContent.trim() ? '“' + hit.textContent.replace(/\s+/g, ' ').trim().slice(0, 40) + '”' : '' }));
      (hit.closest('label') || hit).click();
      await sleep(800);
      const fb = freshBtns(snap.btns, [...dlg.group, hit]);
      const btn = fb[fb.length - 1];
      if (btn) {
        await log(t('confirm', { x: (btn.textContent || btn.value).trim().slice(0, 30) }));
        btn.click();
      } else {
        await log('Kein Bestätigen-Button im Dialog gefunden (evtl. wird sofort gespeichert).');
      }
      await sleep(1500);
      return finishJob(s, job, t('done', { t: job.title, id: s.activityId }));
    }

    // Phase vorher sichern: der Klick kann die Seite neu laden
    await patch({ phase: 'visDone', phaseStart: Date.now() });
    await log(t('setVis', { x: hit.textContent.replace(/\s+/g, ' ').trim().slice(0, 40) }));
    (hit.querySelector('a,button') || hit).click();
    return 'continue';
  }

  async function phaseVisDone(s, job) {
    await sleep(1000);
    // evtl. Bestätigungsdialog
    const dl = dialogs();
    if (dl.length) {
      const ok = [...dl[0].querySelectorAll('a,button,input[type=submit]')].filter(visible)
        .find(x => /^(ok|ja|bestätigen|speichern|übernehmen|ändern)/.test(norm(x.textContent || x.value)));
      if (ok) { await log(t('confirm', { x: (ok.textContent || ok.value).trim() })); ok.click(); }
      else await log('Dialog nach Sichtbarkeits-Änderung:\n  ' + dl.map(describeDialog).join('\n  '));
    }
    await sleep(1500);
    return finishJob(s, job, t('done', { t: job.title, id: s.activityId }));
  }

  // ---- Alte Aktivität löschen (bei „Bereits importierte Dateien überschreiben“)
  async function oldActivityUrls(oldId) {
    const urls = [];
    try {
      const r = await fetch(`${location.origin}/mybergfex/activities.edit/?id_activity=${oldId}`, { credentials: 'include' });
      const t = await r.text();
      const m = t.match(new RegExp(`/mybergfex/[\\w.-]*activit[\\w.-]*/${oldId}[^"'\\s<>]*`));
      if (m) urls.push(location.origin + m[0]);
      const nx = new DOMParser().parseFromString(t, 'text/html').querySelector('input[name=next]');
      if (nx && nx.value && nx.value.includes(oldId)) urls.push(new URL(nx.value, location.origin).href);
    } catch (e) { /* ignorieren */ }
    urls.push(`${location.origin}/mybergfex/ski-activities/${oldId}`);
    return [...new Set(urls)].filter(u => !/activities\.edit/.test(u));
  }

  async function phaseDelete(s, job) {
    const oldId = String(job.oldId);
    const base = s.doneMsg || '';
    const fail = m => nextJob(s, 'done', `${base} – ⚠ ${m}`);
    if (oldId === String(s.activityId)) return fail(t('dSame'));
    const onOld = () => location.pathname.includes(oldId) && !/activities\.edit/.test(location.pathname);
    const goNext = async urls => {
      const i = s.delNav || 0;
      if (i >= urls.length) return null;
      await patch({ delUrls: urls, delNav: i + 1 });
      await log(t('delOpen', { id: oldId }));
      location.href = urls[i];
      return 'navigating';
    };
    if (!onOld()) {
      const urls = s.delUrls || await oldActivityUrls(oldId);
      return (await goNext(urls)) || fail(t('dUnreach', { id: oldId }));
    }
    const eb = await waitFor(findEditBtn, 8000, 500);
    if (!eb) {
      return (await goNext(s.delUrls || [])) || fail(t('dNoPage', { id: oldId }));
    }
    const href = eb.getAttribute('href') || '';
    if (/id_activity=\d+/.test(href) && !href.includes('id_activity=' + oldId)) {
      return fail(t('dWrongPage'));
    }
    await sleep(800);
    const cands = [...new Set([findVisToggle(), ...neighborCandidates()].filter(Boolean))];
    let root = null;
    for (const c of cands) {
      const baseG = new Set(gpxEls());
      c.click();
      await sleep(600);
      const g = gpxEls().filter(e => !baseG.has(e));
      if (g.length) { root = climbRoot(g[0]); break; }
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    }
    if (!root) return fail(t('dMenu', { id: oldId }));
    const items = itemsGeneric(root);
    const lastItem = items[items.length - 1];
    const del = itemByIcon(root, /icon-trash/) || items.find(i => DEL_RE.test(norm(i.textContent))) ||
      (items.length >= 4 && lastItem && !/teilen|share|tour|gpx|sichtbar|visib/.test(norm(lastItem.textContent)) ? lastItem : null);
    if (!del) return fail(t('dItem', { id: oldId }));
    const baseBtns = allBtns();
    await patch({ phase: 'deleteDone', phaseStart: Date.now() });
    await log(t('click', { x: del.textContent.replace(/\s+/g, ' ').trim().slice(0, 30) }));
    (del.querySelector('a,button') || del).click();
    let btn = null;
    const end = Date.now() + 5000;
    while (Date.now() < end) {
      await sleep(300);
      const fb = freshBtns(baseBtns);
      btn = fb.find(b => DEL_RE.test(norm(b.textContent || b.value))) || fb[fb.length - 1];
      if (btn) break;
    }
    if (btn) {
      await log(t('confirm', { x: (btn.textContent || btn.value).trim().slice(0, 30) }));
      btn.click();
    } else {
      await log('Kein Bestätigungs-Button erschienen (evtl. wurde direkt gelöscht).');
    }
    await sleep(2000);
    return nextJob(s, 'done', `${base} ${t('delDone', { id: oldId })}`);
  }

  async function phaseDeleteDone(s, job) {
    await sleep(1500);
    return nextJob(s, 'done', `${s.doneMsg || ''} ${t('delDone', { id: job.oldId })}`);
  }

  async function resume() {
    if (busy) return;
    busy = true;
    try {
      for (;;) {
        const s = await getKey(KEY);
        if (!s || !s.running) return;
        const job = s.jobs[s.idx];
        if (!job) { await finish(s); return; }
        let r;
        try {
          if (s.phase === 'upload') r = await phaseUpload(s, job);
          else if (s.phase === 'afterUpload') r = await phaseAfterUpload(s, job);
          else if (s.phase === 'edit') r = await phaseEdit(s, job);
          else if (s.phase === 'saving') r = await phaseSaving(s, job);
          else if (s.phase === 'vis') r = await phaseVis(s, job);
          else if (s.phase === 'visDone') r = await phaseVisDone(s, job);
          else if (s.phase === 'delete') r = await phaseDelete(s, job);
          else if (s.phase === 'deleteDone') r = await phaseDeleteDone(s, job);
          else { await patch({ running: false }); return; }
        } catch (e) {
          r = await nextJob(s, 'failed', t('error', { f: job.fname, e: e.message }));
        }
        if (r === 'navigating') return;
      }
    } finally {
      busy = false;
    }
  }

  // ---------------------------------------------------------------- Oberfläche
  const host = document.createElement('div');
  host.id = 'bfx-gpx-host';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `
  <style>
    :host { all: initial; }
    * { box-sizing: border-box; font-family: system-ui, -apple-system, Segoe UI, sans-serif; }
    #tog { position: fixed; right: 16px; bottom: 16px; z-index: 2147483647; background: #1d6fb8; color: #fff;
      border: 0; border-radius: 22px; padding: 10px 16px; font-size: 14px; cursor: pointer; box-shadow: 0 2px 8px rgba(0,0,0,.3); }
    #panel { position: fixed; right: 16px; bottom: 64px; z-index: 2147483647; width: 350px; max-height: 80vh; overflow: auto;
      background: #fff; color: #222; border: 1px solid #ccc; border-radius: 10px; padding: 14px; font-size: 13px;
      box-shadow: 0 4px 16px rgba(0,0,0,.3); }
    #panel[hidden] { display: none; }
    h3 { margin: 0 0 10px; font-size: 15px; display: flex; align-items: center; gap: 8px; }
    img { width: 20px; height: 20px; vertical-align: middle; }
    #tog img { margin-right: 4px; }
    h3 img { width: 26px; height: 26px; }
    label { display: block; margin: 8px 0 3px; font-weight: 600; }
    select, input[type=file] { width: 100%; font-size: 13px; }
    .chk { font-weight: 400; display: flex; gap: 6px; align-items: flex-start; margin: 6px 0; }
    .row { display: flex; gap: 6px; margin-top: 10px; flex-wrap: wrap; }
    button.b { border: 1px solid #1d6fb8; background: #1d6fb8; color: #fff; border-radius: 6px; padding: 6px 12px; cursor: pointer; font-size: 13px; }
    button.b.sec { background: #fff; color: #1d6fb8; }
    #log { margin-top: 10px; background: #f4f4f4; border-radius: 6px; padding: 8px; max-height: 220px; overflow: auto;
      white-space: pre-wrap; font: 11.5px/1.4 ui-monospace, Consolas, monospace; }
    small { color: #666; }
    .pickrow { display: flex; align-items: center; gap: 8px; }
    #picked { color: #555; font-size: 12px; }
    h3 .ttl { flex: 1; }
    .badge { flex: none; min-width: 30px; text-align: center; font-size: 12px; font-weight: 700; color: #1d6fb8; background: #e8f1fa; border: 1px solid #b9d4ee; border-radius: 6px; padding: 3px 6px; cursor: help; }
    button.b.sm { padding: 3px 9px; font-size: 11.5px; }
    button.b.busy { background: #1d6fb8; color: #fff; cursor: progress; animation: bfxGlow 1s ease-in-out infinite; }
    @keyframes bfxGlow {
      0%, 100% { box-shadow: 0 0 3px 1px rgba(29, 111, 184, .55); }
      50% { box-shadow: 0 0 11px 4px rgba(29, 111, 184, .85); }
    }
    button.ico { padding: 3px 10px; font-size: 17px; line-height: 1.2; }
  </style>
  <button id="tog"><img id="logoTog" alt=""> <span data-i18n="toggle"></span></button>
  <div id="panel" hidden>
    <h3><img id="logoHead" alt=""><span class="ttl" data-i18n="title"></span><span id="lang" class="badge">–</span><button class="b sec ico" id="refresh">↻</button></h3>
    <label for="files" data-i18n="files"></label>
    <input id="files" type="file" accept=".gpx,application/gpx+xml,text/xml" multiple hidden>
    <div class="pickrow"><button class="b sec" id="pick" data-i18n="pick"></button><span id="picked"></span></div>
    <label for="sport" data-i18n="sport"></label>
    <select id="sport"></select>
    <label for="vis" data-i18n="vis"></label>
    <select id="vis">
      <option value="public">Public</option>
      <option value="friends">Friends</option>
      <option value="private">Private</option>
    </select>
    <label class="chk"><input id="strip" type="checkbox" checked><span><span data-i18n="strip"></span><br><small>Silvretta Montafon 2015-03-28 → Silvretta Montafon</small></span></label>
    <label class="chk" data-i18n-title="skipTip"><input id="skipDup" type="checkbox" checked><span data-i18n="skip"></span></label>
    <label class="chk" data-i18n-title="overTip"><input id="overwrite" type="checkbox"><span><span data-i18n="over"></span><br><small data-i18n="overSub"></small></span></label>
    <div class="row">
      <button class="b sec sm" id="mark" data-i18n="mark" data-i18n-title="markTip"></button>
      <button class="b sec sm" id="clearHist" data-i18n="hist" data-i18n-title="histTip"></button>
    </div>
    <div class="row">
      <button class="b" id="start" data-i18n="start"></button>
      <button class="b sec" id="stop" data-i18n="stop"></button>
    </div>
    <div class="row">
      <button class="b sec sm" id="clear" data-i18n="clear"></button>
      <button class="b sec sm" id="diag" data-i18n="diag"></button>
    </div>
    <div id="log"></div>
  </div>`;
  document.documentElement.appendChild(host);
  try { const u = chrome.runtime.getURL('icons/icon48.png'); root.getElementById('logoTog').src = u; root.getElementById('logoHead').src = u; } catch (e) { /* ohne Logo weiter */ }
  const $ = id => root.getElementById(id);

  function updatePicked() {
    const n = $('files').files.length;
    $('picked').textContent = n ? t('nFiles', { n }) : t('noFile');
  }
  function applyI18n() {
    root.querySelectorAll('[data-i18n]').forEach(e => { e.textContent = t(e.dataset.i18n); });
    root.querySelectorAll('[data-i18n-title]').forEach(e => { e.title = t(e.dataset.i18nTitle); });
    updatePicked();
  }
  function setInfo(text) {
    $('refresh').title = t('refreshTip') + '\n\n' + text;
    $('sport').title = text + '\n' + defInfo;
    $('vis').title = text;
  }
  function setBadge(lang, tip) {
    $('lang').textContent = lang ? lang.toUpperCase() : '–';
    $('lang').title = tip;
  }
  function renderOptions(prefs, list, labels) {
    const sel = $('sport');
    sel.innerHTML = '';
    const def = defaultSport(list);
    // Ohne erkennbaren Ski-Eintrag: „Skifahren (automatisch erkennen)“ voranstellen und wählen
    const shown = def || list.includes(AUTO_SKI) ? list : [AUTO_SKI, ...list];
    for (const sp of shown) {
      const o = document.createElement('option');
      o.value = sp;
      o.textContent = sp === AUTO_SKI ? t('autoSki') : sp;
      sel.appendChild(o);
    }
    sel.value = def || AUTO_SKI;
    defInfo = t('defSport', { name: def && def !== AUTO_SKI ? '“' + def + '”' : t('autoSki') });
    const vs = $('vis');
    vs.innerHTML = '';
    for (const k of ['public', 'friends', 'private']) {
      const o = document.createElement('option');
      o.value = k;
      o.textContent = labels[k];
      vs.appendChild(o);
    }
    vs.value = prefs.vis || 'public';
    if (prefs.strip === false) $('strip').checked = false;
    if (prefs.skipDup === false) $('skipDup').checked = false;
    if (prefs.overwrite) { $('overwrite').checked = true; $('skipDup').checked = false; }
  }

  // Nur auf der Aktivitätenliste: Sprache erkennen und Optionen in dieser Sprache einlesen
  async function fillSports(force) {
    const prefs = (await getKey(PREFS)) || {};
    const lang = detectLang();
    const key = langKey();
    setBadge(lang, t('badgeReading'));
    setInfo(t('badgeReading'));
    let list = await loadSports(force, key);
    const read = list.length > 0;
    if (!read) list = lang === 'de' ? FALLBACK_SPORTS : [AUTO_SKI];
    const fromPage = await loadVisLabels(force, key);
    await setKey(LASTKEY, key);
    renderOptions(prefs, list, fromPage || VIS_LABELS[lang] || VIS_LABELS.en);
    setBadge(lang, t('badgeOk', { lang: LANGS[lang], code: lang.toUpperCase() }));
    setInfo(`${t('lblSports')}: ${read ? t('spRead') : (list.length ? t('spProv') : t('spNone'))}\n` +
      `${t('vis')}: ${fromPage ? t('viPage') : t('viTr', { code: lang.toUpperCase() })}`);
  }

  // Auf allen anderen Seiten: nichts neu erkennen, zuletzt eingelesene Optionen anzeigen
  async function fillFromCache() {
    const prefs = (await getKey(PREFS)) || {};
    const last = await getKey(LASTKEY);
    if (!last || last.split('|')[0] !== location.hostname) {
      renderOptions(prefs, [AUTO_SKI], VIS_LABELS.de);
      setBadge(null, t('badgeNone'));
      setInfo(t('infoNone'));
      return;
    }
    const lang = last.split('|')[1];
    const sports = ((await getKey(SPORTS)) || {})[last] || [];
    const vl = ((await getKey(VISLBL)) || {})[last];
    renderOptions(prefs, sports.length ? sports : (lang === 'de' ? FALLBACK_SPORTS : [AUTO_SKI]), vl || VIS_LABELS[lang] || VIS_LABELS.en);
    setBadge(lang, t('badgeCached', { lang: LANGS[lang], code: lang.toUpperCase() }));
    setInfo(t('infoCached'));
  }
  const refreshPanel = () => { applyI18n(); return onListPage() ? fillSports(false) : fillFromCache(); };

  async function renderLog() {
    const s = await getKey(KEY);
    const el = $('log');
    const lines = (s && s.log) || [];
    el.textContent = lines.join('\n');
    el.scrollTop = el.scrollHeight;
    $('start').disabled = !!(s && s.running);
  }

  $('refresh').addEventListener('click', async () => {
    if (onListPage()) { await fillSports(true); return; }
    await setKey(PENDING, true);
    await log(t('goListRead'));
    location.href = listUrl();
  });

  $('pick').addEventListener('click', () => $('files').click());
  $('files').addEventListener('change', updatePicked);
  $('overwrite').addEventListener('change', () => { if ($('overwrite').checked) $('skipDup').checked = false; });
  $('skipDup').addEventListener('change', () => { if ($('skipDup').checked) $('overwrite').checked = false; });

  $('tog').addEventListener('click', async () => {
    const p = $('panel');
    p.hidden = !p.hidden;
    if (!p.hidden) { await refreshPanel(); await renderLog(); }
  });

  $('start').addEventListener('click', async () => {
    const files = [...$('files').files];
    if (!files.length) { await log(t('pickFiles')); return; }
    const sport = $('sport').value;
    if (!sport) { await log(t('noSport')); return; }
    const strip = $('strip').checked;
    const vis = $('vis').value;
    await patch({ log: [], running: false });
    const overwrite = $('overwrite').checked;
    const skipDup = $('skipDup').checked && !overwrite;
    await setKey(PREFS, { sport, strip, vis, skipDup, overwrite });
    const hist = (await getKey(HIST)) || {};
    const seen = new Set();
    const jobs = [];
    let i = 0, skipped = 0;
    for (const f of files) {
      try {
        const text = await f.text();
        const p = processGpx(text, f.name, strip);
        const job = { fname: p.fname, title: p.title, status: 'pending', hash: await sha256(text), sig: p.sig };
        const keys = histKeys(job);
        const known = keys.find(k => hist[k]);
        if ((skipDup || overwrite) && keys.some(k => seen.has(k))) {
          await log(t('skipSel', { f: f.name }));
          skipped++;
          continue;
        }
        if (known && overwrite) {
          const h = hist[known];
          job.oldId = h.id || null;
          await log(h.id ? t('overNew', { f: f.name, id: h.id }) : t('overNoId', { f: f.name }));
        } else if (known && skipDup) {
          await log(t('skipKnown', { f: f.name, d: new Date(hist[known].t).toLocaleDateString(), id: hist[known].id ? ' (ID ' + hist[known].id + ')' : '' }));
          skipped++;
          continue;
        }
        keys.forEach(k => seen.add(k));
        await setKey(TEXT(i), p.text);
        jobs.push(job);
        i++;
      } catch (e) {
        await log(t('skipErr', { f: f.name, e: e.message }));
      }
    }
    if (!jobs.length) { await log(skipped ? t('nothing', { n: skipped }) : t('noValid')); return; }
    if (skipped) await log(t('skipCount', { n: skipped }));
    await log(t('prepared', { n: jobs.length, sport: $('sport').selectedOptions[0].textContent, vis: $('vis').selectedOptions[0].textContent }));
    await patch({ running: true, jobs, idx: 0, phase: 'upload', phaseStart: Date.now(), attempts: 0, sport, sportIdx: $('sport').selectedIndex, sportLen: $('sport').options.length, vis, visLabel: $('vis').selectedOptions[0].textContent, activityId: null, editNav: 0, listNav: 0, pageSizeJob: -1, pageSizeWarned: false });
    resume();
  });

  $('mark').addEventListener('click', async () => {
    const files = [...$('files').files];
    if (!files.length) { await log(t('pickFiles')); return; }
    const btn = $('mark');
    if (btn.disabled) return;
    btn.disabled = true;
    btn.classList.add('busy');               // blau leuchten, solange die Funktion läuft
    const started = Date.now();
    let n = 0;
    try {
      for (const f of files) {
        try {
          const text = await f.text();
          const p = processGpx(text, f.name, $('strip').checked);
          await markImported({ title: p.title, hash: await sha256(text), sig: p.sig }, null);
          n++;
        } catch (e) { await log(t('error', { f: f.name, e: e.message })); }
      }
      await log(t('marked', { n }));
    } finally {
      // bei sehr schnellen Läufen kurz sichtbar lassen
      const rest = 700 - (Date.now() - started);
      if (rest > 0) await new Promise(r => setTimeout(r, rest));
      btn.classList.remove('busy');
      btn.disabled = false;
    }
  });

  $('clearHist').addEventListener('click', async () => {
    const h = (await getKey(HIST)) || {};
    const n = new Set(Object.values(h).map(e => e.t + e.name)).size;
    if (!confirm(t('confirmHist', { n }))) return;
    await chrome.storage.local.remove(HIST);
    await log(t('histCleared'));
  });

  $('stop').addEventListener('click', async () => {
    const s = await getKey(KEY);
    if (s && s.jobs) await chrome.storage.local.remove(s.jobs.map((_, i) => TEXT(i)));
    await patch({ running: false });
    await log(t('cancelled'));
  });

  $('clear').addEventListener('click', async () => { await patch({ log: [] }); });

  $('diag').addEventListener('click', async () => {
    await log(`--- Diagnose: ${location.pathname}${location.search} ---`);
    const inputs = [...document.querySelectorAll('input[type=file]')];
    await log(`Datei-Felder: ${inputs.length}` + inputs.map(i => `\n  • id=${i.id || '-'} name=${i.name || '-'} accept=${i.accept || '-'} multiple=${i.multiple} sichtbar=${visible(i)}`).join(''));
    const imp = findImportTrigger();
    await log(`Import-Auslöser: ${imp ? `<${imp.tagName.toLowerCase()}> „${(imp.textContent || imp.value || '').trim().slice(0, 50)}“ href=${imp.getAttribute('href') || '-'}` : 'keiner'}`);
    await log(formsReport(document));
    const sportOpts = sportOptions(document);
    await log(`Sportarten im Formular: ${sportOpts.length ? sportOpts.join(', ') : 'keine erkannt'}`);
    const sv = findSaveButton(document);
    await log(`Speichern-Button: ${sv ? `„${(sv.textContent || sv.value).trim()}“` : 'keiner'}`);
    const ids = [...idsFromText(document.documentElement.innerHTML, new Set())];
    await log(`Aktivitäts-IDs auf dieser Seite: ${ids.length ? ids.slice(0, 12).join(', ') : 'keine'}`);
    if (findEditBtn()) await log('HTML um „Bearbeiten“: ' + editContextHtml());
    const dl = dialogs();
    await log(`Sichtbare Dialoge: ${dl.length ? '\n  ' + dl.map(describeDialog).join('\n  ') : 'keine'}`);
    const links = [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')).filter(h => LINK_RE.test(h || ''));
    await log(`Links mit „mybergfex/activit“: ${links.length}${links.length ? '\n  ' + [...new Set(links)].slice(0, 15).join('\n  ') : ''}`);
    const sizeSel = [...document.querySelectorAll('select')].filter(sel =>
      [...sel.options].filter(o => /^\s*\d+\s*$/.test(o.value) || /^\s*\d+\s*$/.test(o.textContent)).length >= 3)
      .map(sel => `name=${sel.name || sel.id || '-'} [${[...sel.options].map(o => o.textContent.trim()).join('|')}]`);
    await log(`„Einträge pro Seite“-Auswahl: ${sizeSel.join('; ') || 'keine'}`);
    const numBtns = [...document.querySelectorAll('a,button,li,span')].filter(visible)
      .filter(e => !e.children.length && /^\s*(10|20|25|50|100)\s*$/.test(e.textContent)).slice(0, 8).map(descEl);
    await log(`Zahlen-Schaltflächen (Seitengröße?): ${numBtns.join('  ') || 'keine'}`);
    const ic = iconsNow().map(i => (i.getAttribute('class') || '').match(/icon-state-[\w-]+/)).filter(Boolean).map(m => m[0]);
    await log(`Sichtbarkeits-Symbole auf der Seite: ${ic.join(', ') || 'keine'}`);
    await cacheSports();
  });

  window.addEventListener('bfx-net', async ev => {
    try {
      const st = await getKey(KEY);
      if (!st || !st.running || (st.phase !== 'upload' && st.phase !== 'afterUpload')) return;
      const d = JSON.parse(ev.detail);
      if (d.ids && d.ids.length) {
        const cur = (await getKey(NET)) || [];
        await setKey(NET, [...new Set([...cur, ...d.ids])]);
      }
      await log(`Netz: ${d.method} ${d.url} → ${d.status}${d.ids.length ? ' IDs ' + d.ids.join(',') : ''}  ${d.snippet.slice(0, 120)}`);
    } catch (e) { /* ignorieren */ }
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[KEY] && !$('panel').hidden) renderLog();
  });

  // ---------------------------------------------------------------- Start
  applyI18n();
  setTimeout(async () => {
    await cacheSports();
    const s = await getKey(KEY);
    if (onListPage() && (await getKey(PENDING))) {
      // ↻ wurde auf einer anderen Seite gedrückt: jetzt auf der Liste einlesen
      await chrome.storage.local.remove(PENDING);
      $('panel').hidden = false;
      await fillSports(true);
      await renderLog();
    }
    if (s && s.running) {
      $('panel').hidden = false;
      await refreshPanel();
      await renderLog();
      resume();
    }
  }, 800);
})();
