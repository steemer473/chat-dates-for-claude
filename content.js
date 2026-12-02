// Chat Dates for claude.ai: shows each chat's created date in the sidebar and in search results.
//
// Where the dates come from, in order:
//   1. Chat records in the JSON claude.ai already loads (passed on by sniff.js): no extra requests.
//   2. claude.ai's chat list, read with your existing sign-in:
//        /api/organizations/{org}/chat_conversations?starred=true        (pinned chats)
//        /api/organizations/{org}/chat_conversations?limit=100&offset=N  (newest first)
//   3. A single chat's record, for the rare chat found in neither.
// Nothing leaves claude.ai. Dates are cached in this extension's local storage.
//
// Built to survive claude.ai updates: rows are found by their /chat/<id> links (not internal
// class names), dates by the shape of the data (not its address), and anything unexpected
// turns the extension off for that page and shows "!" on its icon instead of breaking the page.

(() => {
  'use strict';
  if (window.__ccdLoaded) return;
  window.__ccdLoaded = true;

  const DEFAULTS = { enabled: true, show: 'created', layout: 'below', timeZone: '' }; // '' = this computer's zone
  const PAGE = 100;
  const MAX_PAGES = 10;
  const UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
  const CHAT_LINK_RE = /\/chat\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i;
  const MAX_CACHE = 20000;

  const hasExt = typeof chrome !== 'undefined' && !!(chrome.storage && chrome.storage.local);
  let settings = { ...DEFAULTS };
  const cache = new Map(); // chat id -> { c: created ISO, u: updated ISO }
  let effectiveLayout = null; // set to 'right' if "below" would overlap rows on this page
  let killed = false;

  // ---------- health: shown as a badge on the extension icon ----------
  const health = { ok: true, reason: '', rows: 0, drawn: 0, apiFailures: 0, errors: [] };
  let lastHealthSent = '';
  function report() {
    const state = killed ? 'error'
      : health.apiFailures >= 3 && health.rows && !health.drawn ? 'no-data'
      : health.rows && !health.drawn && cache.size ? 'no-match'
      : 'ok';
    const reasons = {
      ok: '',
      error: 'Turned itself off on this page after repeated errors. claude.ai probably changed; a fix is needed.',
      'no-data': "Can't read chat dates from claude.ai. Its data format may have changed.",
      'no-match': "Found chats but couldn't place their dates. claude.ai's layout may have changed.",
    };
    const msg = { type: 'ccd-health', state, reason: reasons[state], rows: health.rows, drawn: health.drawn,
      layout: effectiveLayout || settings.layout };
    const key = JSON.stringify(msg);
    if (key === lastHealthSent) return;
    lastHealthSent = key;
    if (hasExt) { try { chrome.runtime.sendMessage(msg).catch(() => {}); } catch { /* extension reloaded */ } }
  }

  function fail(where, e) {
    const now = Date.now();
    health.errors = health.errors.filter((t) => now - t < 60000);
    health.errors.push(now);
    console.debug('[Chat Dates]', where, e);
    if (health.errors.length >= 5 && !killed) {
      killed = true;
      removeAll();
      report();
    }
  }

  // ---------- formatting ----------
  let fmt = null;
  function formatters() {
    if (fmt && fmt.tz === settings.timeZone) return fmt;
    const tz = settings.timeZone || undefined;
    let date, time;
    try {
      date = new Intl.DateTimeFormat('en-US', { timeZone: tz, month: 'short', day: 'numeric', year: 'numeric' });
      time = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit' });
    } catch {
      date = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });
    }
    fmt = { tz: settings.timeZone, date, time };
    return fmt;
  }
  const d = (iso) => formatters().date.format(new Date(iso));
  const dt = (iso) => `${d(iso)} · ${formatters().time.format(new Date(iso))}`;

  function labelFor(rec) {
    if (settings.show === 'both' && rec.u) {
      return { rest: `${d(rec.c)} · upd ${d(rec.u)}`, hover: `Created ${dt(rec.c)}\nUpdated ${dt(rec.u)}`, both: true };
    }
    return { rest: d(rec.c), hover: dt(rec.c), both: false };
  }

  // ---------- data ----------
  function toIso(v) {
    if (v == null) return undefined;
    if (typeof v === 'number') return new Date(v < 1e12 ? v * 1000 : v).toISOString();
    const t = Date.parse(v);
    return Number.isNaN(t) ? undefined : new Date(t).toISOString();
  }

  let saveTimer = 0;
  function remember(list) {
    if (!Array.isArray(list)) return false;
    let changed = false;
    for (const x of list) {
      if (!x || typeof x !== 'object') continue;
      const id = String(x.uuid || x.id || '').toLowerCase();
      const c = toIso(x.created_at ?? x.createdAt ?? x.create_time ?? x.c);
      if (!UUID_RE.test(id) || !c) continue;
      const u = toIso(x.updated_at ?? x.updatedAt ?? x.update_time ?? x.u);
      const prev = cache.get(id);
      if (!prev || prev.c !== c || prev.u !== u) { cache.set(id, { c, u }); changed = true; }
    }
    if (changed) {
      if (cache.size > MAX_CACHE) {
        const extra = cache.size - MAX_CACHE;
        let i = 0;
        for (const k of cache.keys()) { if (i++ >= extra) break; cache.delete(k); }
      }
      if (hasExt) {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => chrome.storage.local.set({ ccdCache: Object.fromEntries(cache) }), 1000);
      }
      schedule();
    }
    return changed;
  }

  // Records from the page's own data (sniff.js).
  window.addEventListener('message', (ev) => {
    if (ev.source !== window || !ev.data || ev.data.__ccd !== 1 || !Array.isArray(ev.data.items)) return;
    remember(ev.data.items);
  });

  let orgList = null;
  async function orgIds() {
    const fromCookie = (document.cookie.match(/(?:^|;\s*)lastActiveOrg=([0-9a-f-]{36})/i) || [])[1];
    if (!orgList) {
      try {
        const r = await fetch('/api/organizations', { credentials: 'include' });
        const orgs = r.ok ? await r.json() : [];
        orgList = (Array.isArray(orgs) ? orgs : [])
          .filter((o) => (o.capabilities || []).includes('chat') || !o.capabilities)
          .map((o) => o.uuid).filter(Boolean);
      } catch { orgList = []; }
    }
    return [...new Set([fromCookie, ...orgList].filter(Boolean))];
  }

  let goodOrg = null;
  async function api(path) {
    const orgs = goodOrg ? [goodOrg] : await orgIds();
    for (const org of orgs) {
      try {
        const r = await fetch(`/api/organizations/${org}/${path}`, { credentials: 'include' });
        if (!r.ok) continue;
        const j = await r.json();
        goodOrg = org;
        health.apiFailures = 0;
        return j;
      } catch { /* try the next org */ }
    }
    health.apiFailures++;
    return null;
  }

  // Lists may come back as an array or wrapped in an object; accept either.
  const asList = (j) => (Array.isArray(j) ? j : j && (j.data || j.conversations || j.items || j.results)) || [];

  let starredLoaded = false;
  let lastTopRefresh = 0;
  let lastDeepScan = 0;
  const singleTried = new Map();
  let busy = false;
  let again = false;

  async function ensure(ids) {
    if (busy) { again = true; return; }
    busy = true;
    try {
      const missing = () => ids.filter((id) => !cache.has(id));
      const now = Date.now();
      if (!starredLoaded) {
        starredLoaded = true;
        remember(asList(await api('chat_conversations?starred=true')));
      }
      if (missing().length || (settings.show === 'both' && now - lastTopRefresh > 30000)) {
        lastTopRefresh = now;
        remember(asList(await api(`chat_conversations?limit=${PAGE}&offset=0`)));
      }
      if (missing().length && now - lastDeepScan > 60000) {
        lastDeepScan = now;
        for (let p = 1; p < MAX_PAGES && missing().length; p++) {
          const page = asList(await api(`chat_conversations?limit=${PAGE}&offset=${p * PAGE}`));
          remember(page);
          if (page.length < PAGE) break;
        }
      }
      for (const id of missing().slice(0, 6)) {
        if (now - (singleTried.get(id) || 0) < 60000) continue;
        singleTried.set(id, now);
        const one = await api(`chat_conversations/${id}?tree=False&rendering_mode=messages&render_all_tools=false`);
        if (one) remember([one]);
      }
    } catch (e) {
      fail('ensure', e);
    } finally {
      busy = false;
      schedule();
      if (again) { again = false; setTimeout(schedule, 3000); }
    }
  }

  // ---------- finding rows ----------
  // Sidebar: every link to /chat/<id> outside the main content and outside dialogs.
  function sidebarLinks() {
    const root = document.querySelector('[data-testid="sidebar"]') || document.querySelector('nav') || document.querySelector('aside');
    const scope = root || document;
    const out = [];
    for (const a of scope.querySelectorAll('a[href*="/chat/"]')) {
      if (a.closest('[role="dialog"], main, [data-ccd-skip]')) continue;
      if (!root) { const r = a.getBoundingClientRect(); if (r.left > window.innerWidth * 0.4) continue; }
      const m = (a.getAttribute('href') || '').match(CHAT_LINK_RE);
      if (m) out.push({ el: a, id: m[1].toLowerCase() });
    }
    return out;
  }

  // Search: options in the search dialog whose id carries a chat id.
  function searchOptions() {
    const out = [];
    for (const o of document.querySelectorAll('[role="dialog"] [role="option"]')) {
      const type = o.getAttribute('data-item-type');
      if (type && type !== 'conversation') continue;
      const m = (o.id || '').match(UUID_RE) || (o.querySelector('a[href*="/chat/"]')?.getAttribute('href') || '').match(UUID_RE);
      if (!m) continue;
      out.push({ el: o, id: m[0].toLowerCase(), known: type === 'conversation' });
    }
    return out;
  }

  // The child of `a` that holds the title: the one with the most text.
  function titleBlock(a) {
    let best = null; let len = -1;
    for (const c of a.children) {
      if (c.classList.contains('ccd-date')) continue;
      const n = (c.textContent || '').trim().length;
      if (n > len) { best = c; len = n; }
    }
    return best;
  }

  // ---------- drawing ----------
  function makeLabel(rec, layout, kind) {
    const { rest, hover, both } = labelFor(rec);
    const el = document.createElement('span');
    el.className = kind === 'search' ? 'ccd-date ccd-search' : 'ccd-date';
    const r = document.createElement('span'); r.className = 'ccd-rest'; r.textContent = rest;
    const h = document.createElement('span'); h.className = 'ccd-hover';
    if (both && layout === 'below' && kind !== 'search') { h.style.whiteSpace = 'pre'; h.textContent = hover; }
    else h.textContent = hover.replace('\n', ' · ');
    el.append(r, h);
    el.dataset.key = `${kind}|${layout}|${rest}|${hover}`;
    return el;
  }

  function drawRow(a, rec) {
    const layout = effectiveLayout || settings.layout;
    const block = titleBlock(a);
    if (!block) return false;
    const flexRow = /flex/.test(getComputedStyle(a).display);
    const v = flexRow ? 'flex' : 'block';
    const want = makeLabel(rec, layout, 'row');
    let el = a.querySelector(':scope .ccd-date');
    const placed = () => (v === 'flex' && layout === 'below') ? el.parentElement === block && block.lastElementChild === el
      : v === 'flex' ? el.parentElement === a && el.previousElementSibling === block
      : el.parentElement === a && a.lastElementChild === el;

    if (el && el.dataset.key === want.dataset.key && a.dataset.ccd === layout && a.dataset.ccdV === v && placed()) return true;
    if (el) el.remove();
    el = want;
    a.dataset.ccd = layout;
    a.dataset.ccdV = v;
    if (a.parentElement) a.parentElement.setAttribute('data-ccd-row', layout);
    if (v === 'flex' && layout === 'below') block.append(el);
    else if (v === 'flex') block.after(el);
    else a.append(el);
    return true;
  }

  function drawOption(o, rec) {
    const block = o.firstElementChild;
    if (!block) return false;
    const want = makeLabel(rec, 'right', 'search');
    const el = o.querySelector('.ccd-date');
    if (el && el.dataset.key === want.dataset.key && el.parentElement === block) return true;
    if (el) el.remove();
    block.append(want);
    return true;
  }

  function clearRow(a) {
    a.querySelectorAll('.ccd-date').forEach((n) => n.remove());
    delete a.dataset.ccd;
    delete a.dataset.ccdV;
    if (a.parentElement && a.parentElement.hasAttribute('data-ccd-row')) a.parentElement.removeAttribute('data-ccd-row');
  }

  function removeAll() {
    document.querySelectorAll('.ccd-date').forEach((n) => n.remove());
    document.querySelectorAll('[data-ccd],[data-ccd-v]').forEach((n) => { delete n.dataset.ccd; delete n.dataset.ccdV; });
    document.querySelectorAll('[data-ccd-row]').forEach((n) => n.removeAttribute('data-ccd-row'));
  }

  // If the row didn't grow with its new second line, the date would overlap the next row.
  function overlaps(a) {
    const p = a.parentElement;
    if (!p) return false;
    return a.getBoundingClientRect().bottom > p.getBoundingClientRect().bottom + 2;
  }

  function scan() {
    if (killed) return;
    try {
      if (!settings.enabled) { removeAll(); health.rows = 0; health.drawn = 0; report(); return; }
      const rows = sidebarLinks();
      const opts = searchOptions();
      const want = [];
      let drawn = 0;
      let checkedOverlap = false;

      for (const { el, id } of rows) {
        const rec = cache.get(id);
        if (!rec) { if (el.dataset.ccd) clearRow(el); want.push(id); continue; }
        if (drawRow(el, rec)) drawn++;
        if (!checkedOverlap && !effectiveLayout && settings.layout === 'below' && el.offsetParent) {
          checkedOverlap = true;
          if (overlaps(el)) { effectiveLayout = 'right'; schedule(); }
        }
      }
      for (const { el, id, known } of opts) {
        const rec = cache.get(id);
        if (rec) drawOption(el, rec);
        else if (known) want.push(id); // only look up results the page says are chats
      }

      health.rows = rows.length;
      health.drawn = drawn;
      report();
      if (want.length || (settings.show === 'both' && Date.now() - lastTopRefresh > 30000)) ensure([...new Set(want)]);
    } catch (e) {
      fail('scan', e);
    }
  }

  let pending = 0;
  function schedule() {
    if (pending || killed) return;
    pending = requestAnimationFrame(() => { pending = 0; scan(); });
  }

  // ---------- start ----------
  async function start() {
    if (hasExt) {
      const [{ ccdCache }, stored] = await Promise.all([
        chrome.storage.local.get('ccdCache'),
        chrome.storage.sync.get(DEFAULTS),
      ]);
      if (ccdCache) for (const [k, v] of Object.entries(ccdCache)) cache.set(k, v);
      settings = { ...DEFAULTS, ...stored };
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area !== 'sync') return;
        for (const k of Object.keys(DEFAULTS)) if (changes[k]) settings[k] = changes[k].newValue;
        if (changes.layout) effectiveLayout = null;
        if (changes.enabled && changes.enabled.newValue) { killed = false; health.errors = []; }
        schedule();
      });
    }
    new MutationObserver(schedule).observe(document.body, {
      childList: true, subtree: true, attributes: true, attributeFilter: ['href', 'aria-selected'],
    });
    setInterval(schedule, 30000);
    schedule();
    // Test hook, only when this file is pasted into a page by hand (no extension storage).
    if (!hasExt) window.__ccd = { cache, health, set: (k, v) => { settings[k] = v; if (k === 'layout') effectiveLayout = null; schedule(); } };
  }

  start().catch((e) => fail('start', e));
})();
